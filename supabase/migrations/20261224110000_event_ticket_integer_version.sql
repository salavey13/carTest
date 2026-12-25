-- franchize_event_tickets.version — integer ticket version (PR #1430, worklog TODO #3).
--
-- Resolves the KNOWN LIMITATION recorded in 20261224090000: the QR payload
-- embedded {id, v: created_at} and checkin compared the embedded timestamp
-- string against the live row — any client that reformatted the date broke
-- check-in silently. From this migration on, the payload carries an INTEGER:
--   * fresh tickets start at version = 1;
--   * reissue (register on a revoked ticket) increments it;
--   * cancellation increments it too, so a revoked ticket's printed codes
--     fail BOTH the status check and the version check;
--   * checkin(p_version integer) rejects any mismatch.
-- APPLIED TO PRODUCTION 2026-12-24 (session pooler aws-0-eu-central-1,
-- postgres.inmctohsodgdohamhzag) and verified with a synthetic, fully
-- rolled-back E2E: register → cancel → stale version rejected → reissue →
-- check-in → capacity/table-full/forbidden guards. See worklog Round 6.
-- Idempotent; safe to re-run.

alter table public.franchize_event_tickets add column if not exists version integer not null default 1;

-- Reissue bumps the version; the RPC returns it so the route signs the QR
-- payload with the exact integer the row stores.
create or replace function public.franchize_event_register(p_occurrence uuid,p_user text,p_table uuid,p_hash text)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare o public.franchize_event_occurrences; t public.franchize_event_tickets; n int; seats_count int; was_reissue boolean;
begin
 if p_user !~ '^[0-9]{4,20}$' or p_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid input'; end if;
 select * into o from public.franchize_event_occurrences where id=p_occurrence for update;
 if not found or not o.booking_enabled or o.starts_at<=now() or not exists(select 1 from public.cars c where c.id=o.car_id and c.type='event' and c.specs->>'event_status'='published') then raise exception 'event unavailable'; end if;
 select * into t from public.franchize_event_tickets where occurrence_id=p_occurrence and user_id=p_user for update;
 if found and t.status<>'revoked' then return jsonb_build_object('id',t.id,'status',t.status,'table_id',t.table_id,'version',t.version,'existing',true,'issued_at',t.created_at); end if;
 select count(*) into n from public.franchize_event_tickets where occurrence_id=p_occurrence and status<>'revoked';
 if o.capacity is not null and n>=o.capacity then raise exception 'event full'; end if;
 if p_table is not null then
   select seats into seats_count from public.franchize_event_tables where occurrence_id=p_occurrence and id=p_table and enabled;
   if not found then raise exception 'invalid table'; end if;
   select count(*) into n from public.franchize_event_tickets where occurrence_id=p_occurrence and table_id=p_table and status<>'revoked';
   if n>=seats_count then raise exception 'table full'; end if;
 end if;
 was_reissue := t.id is not null;
 if t.id is null then
   insert into public.franchize_event_tickets(occurrence_id,user_id,table_id,token_hash) values(p_occurrence,p_user,p_table,p_hash) returning * into t;
 else
   update public.franchize_event_tickets set table_id=p_table,token_hash=p_hash,status='ok',version=version+1,created_at=now(),checked_in_at=null,checked_in_by=null where id=t.id returning * into t;
 end if;
 insert into public.franchize_event_ticket_audit(ticket_id,actor_id,action) values(t.id,p_user,case when was_reissue then 'reissued' else 'issued' end);
 return jsonb_build_object('id',t.id,'status',t.status,'table_id',t.table_id,'version',t.version,'existing',false,'issued_at',t.created_at);
end $$;
revoke all on function public.franchize_event_register(uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function public.franchize_event_register(uuid,text,uuid,text) to service_role;

-- p_version becomes an integer (was timestamptz): create the new signature,
-- revoke/grant it, then drop the old one — `create or replace` with changed
-- arg types would otherwise keep both as overloads.
create or replace function public.franchize_event_checkin(p_ticket uuid,p_version integer,p_actor text)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare t public.franchize_event_tickets; o public.franchize_event_occurrences;
begin
 select * into t from public.franchize_event_tickets where id=p_ticket for update;
 if not found then return jsonb_build_object('status','unknown'); end if;
 select * into o from public.franchize_event_occurrences where id=t.occurrence_id;
 if not exists(select 1 from public.crews c where c.id=o.crew_id and c.owner_id=p_actor)
 and not exists(select 1 from public.crew_members m where m.crew_id=o.crew_id and m.user_id=p_actor and m.membership_status='active' and m.role in ('owner','member','admin')) then raise exception 'forbidden'; end if;
 if t.version<>p_version then return jsonb_build_object('status','revoked'); end if;
 if t.status<>'ok' then return jsonb_build_object('status',t.status); end if;
 update public.franchize_event_tickets set status='checked_in',checked_in_at=now(),checked_in_by=p_actor where id=t.id;
 insert into public.franchize_event_ticket_audit(ticket_id,actor_id,action) values(t.id,p_actor,'checked_in');
 return jsonb_build_object('status','checked_in','ticket_id',t.id,'table_id',t.table_id);
end $$;
revoke all on function public.franchize_event_checkin(uuid,integer,text) from public,anon,authenticated;
grant execute on function public.franchize_event_checkin(uuid,integer,text) to service_role;
drop function if exists public.franchize_event_checkin(uuid,timestamptz,text);

-- Atomic self-service cancellation (worklog TODO #4 hardening): replaces the
-- route's check-then-update, whose conditional UPDATE could match 0 rows
-- after a concurrent check-in flipped the status — PostgREST reports no
-- error for that, so the route answered «cancelled» and wrote a 'revoked'
-- audit row while the ticket stayed live. The RPC decides everything under
-- the same row lock as checkin and bumps the version so previously printed
-- codes die at the version gate as well as the status gate.
create or replace function public.franchize_event_cancel(p_ticket uuid,p_actor text)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare t public.franchize_event_tickets; o_starts timestamptz;
begin
 if p_actor !~ '^[0-9]{4,20}$' then raise exception 'invalid input'; end if;
 -- NOTE: no table alias here on purpose — prefixing with the variable name `t`
 -- would make PL/pgSQL resolve `t.user_id` as the (empty) record variable.
 select * into t from public.franchize_event_tickets where id=p_ticket and user_id=p_actor for update;
 if not found then return jsonb_build_object('status','unknown','cancelled',false); end if;
 if t.status<>'ok' then return jsonb_build_object('status',t.status,'cancelled',false); end if;
 select starts_at into o_starts from public.franchize_event_occurrences where id=t.occurrence_id;
 if o_starts<=now() then raise exception 'event started'; end if;
 update public.franchize_event_tickets set status='revoked',version=version+1 where id=t.id returning * into t;
 insert into public.franchize_event_ticket_audit(ticket_id,actor_id,action) values(t.id,p_actor,'revoked');
 return jsonb_build_object('status','revoked','cancelled',true,'ticket_id',t.id,'table_id',t.table_id);
end $$;
revoke all on function public.franchize_event_cancel(uuid,text) from public,anon,authenticated;
grant execute on function public.franchize_event_cancel(uuid,text) to service_role;
