-- Event tickets follow-up (2026-12-26 post-merge audit, finding #2 MED):
-- duplicate scan was indistinguishable from the first scan — the RPC answered
-- 'checked_in' for both, and the door scanner showed the same green
-- «проход разрешён» + success haptic, while the go-live QA checklist
-- (docs/franchize-event-tickets.md item 4) promises a distinct
-- already-checked-in verdict. Repeat scans now return 'already_checked_in'
-- (amber warning on the scanner); the fresh scan still answers 'checked_in'.
-- Body is otherwise identical to 20261224110000 — same row lock, same
-- 3-layer staff predicate, same audit row.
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
 if t.status='checked_in' then return jsonb_build_object('status','already_checked_in','ticket_id',t.id,'table_id',t.table_id); end if;
 if t.status<>'ok' then return jsonb_build_object('status',t.status); end if;
 update public.franchize_event_tickets set status='checked_in',checked_in_at=now(),checked_in_by=p_actor where id=t.id;
 insert into public.franchize_event_ticket_audit(ticket_id,actor_id,action) values(t.id,p_actor,'checked_in');
 return jsonb_build_object('status','checked_in','ticket_id',t.id,'table_id',t.table_id);
end $$;
revoke all on function public.franchize_event_checkin(uuid,integer,text) from public,anon,authenticated;
grant execute on function public.franchize_event_checkin(uuid,integer,text) to service_role;
