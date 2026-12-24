-- franchize_event_* — Bike City event ticketing schema (PR #1430).
--
-- Canonical record of the ticketing schema; moved from
-- docs/franchize-event-ticket-schema.sql during the 2026-12-24 codereview so
-- it lives with the other migrations. STATUS: the tables and RPCs below are
-- ALREADY APPLIED to production (verified 2026-12-24 via PostgREST: both
-- franchize_event_occurrences and franchize_event_tickets answer 200 with the
-- service key). The file is idempotent (`create table if not exists` /
-- `create or replace function`) and safe to re-run in any environment.
--
-- Security posture (do not weaken):
--   * RLS enabled on all four tables + all privileges revoked from
--     public/anon/authenticated — browsers can only act through the Next.js
--     route app/api/franchize/events/tickets, never directly on tables.
--   * franchize_event_register / franchize_event_checkin run as service_role
--     only; register re-checks published status + capacity + table seats
--     under a `for update` row lock; checkin re-checks crew staff rights.
--   * The QR payload embeds {id, v: created_at}; checkin compares it with the
--     live row, so reissue/revocation invalidates older printed codes.
--     KNOWN LIMITATION (pre-launch follow-up): the version is a timestamptz
--     string — any client that reformats the date breaks check-in silently.
--     Migrate to an integer version column (default 1, incremented on
--     reissue) BEFORE the first real event; needs a live-DDL migration.
--     RESOLVED 2026-12-24: 20261224110000_event_ticket_integer_version.sql
--     adds the integer `version` column, switches checkin to an integer
--     signature and adds the atomic franchize_event_cancel RPC. Applied to
--     production and verified with a rolled-back E2E — worklog Round 6.

-- Bike City / franchize event ticketing. Server-only RPC; no browser table access.
create table if not exists public.franchize_event_occurrences (
 id uuid primary key default gen_random_uuid(), crew_id uuid not null references public.crews(id),
 car_id text not null references public.cars(id), starts_at timestamptz not null, ends_at timestamptz,
 capacity integer check(capacity > 0), booking_enabled boolean not null default false,
 unique(car_id,starts_at), check(ends_at is null or ends_at > starts_at)
);
create table if not exists public.franchize_event_tables (
 id uuid primary key default gen_random_uuid(), occurrence_id uuid not null references public.franchize_event_occurrences(id),
 label text not null, x numeric not null check(x between 0 and 100), y numeric not null check(y between 0 and 100),
 seats integer not null check(seats > 0), enabled boolean not null default true,
 unique(occurrence_id,label), unique(occurrence_id,id)
);
create table if not exists public.franchize_event_tickets (
 id uuid primary key default gen_random_uuid(), occurrence_id uuid not null references public.franchize_event_occurrences(id),
 user_id text not null, table_id uuid, token_hash text not null unique check(length(token_hash)=64),
 status text not null default 'ok' check(status in ('ok','checked_in','revoked')),
 created_at timestamptz not null default now(), checked_in_at timestamptz, checked_in_by text,
 unique(occurrence_id,user_id),
 foreign key(occurrence_id,table_id) references public.franchize_event_tables(occurrence_id,id)
);
create table if not exists public.franchize_event_ticket_audit (
 id bigint generated always as identity primary key, ticket_id uuid not null references public.franchize_event_tickets(id),
 actor_id text not null, action text not null check(action in ('issued','reissued','revoked','checked_in')), created_at timestamptz not null default now()
);
alter table public.franchize_event_occurrences enable row level security;
alter table public.franchize_event_tables enable row level security;
alter table public.franchize_event_tickets enable row level security;
alter table public.franchize_event_ticket_audit enable row level security;
revoke all on public.franchize_event_occurrences,public.franchize_event_tables,public.franchize_event_tickets,public.franchize_event_ticket_audit from public,anon,authenticated;
revoke all on sequence public.franchize_event_ticket_audit_id_seq from public,anon,authenticated;
create or replace function public.franchize_event_register(p_occurrence uuid,p_user text,p_table uuid,p_hash text)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare o public.franchize_event_occurrences; t public.franchize_event_tickets; n int; seats_count int; was_reissue boolean;
begin
 if p_user !~ '^[0-9]{4,20}$' or p_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid input'; end if;
 select * into o from public.franchize_event_occurrences where id=p_occurrence for update;
 if not found or not o.booking_enabled or o.starts_at<=now() or not exists(select 1 from public.cars c where c.id=o.car_id and c.type='event' and c.specs->>'event_status'='published') then raise exception 'event unavailable'; end if;
 select * into t from public.franchize_event_tickets where occurrence_id=p_occurrence and user_id=p_user for update;
 if found and t.status<>'revoked' then return jsonb_build_object('id',t.id,'status',t.status,'table_id',t.table_id,'existing',true,'issued_at',t.created_at); end if;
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
   update public.franchize_event_tickets set table_id=p_table,token_hash=p_hash,status='ok',created_at=now(),checked_in_at=null,checked_in_by=null where id=t.id returning * into t;
 end if;
 insert into public.franchize_event_ticket_audit(ticket_id,actor_id,action) values(t.id,p_user,case when was_reissue then 'reissued' else 'issued' end);
 return jsonb_build_object('id',t.id,'status',t.status,'table_id',t.table_id,'existing',false,'issued_at',t.created_at);
end $$;
revoke all on function public.franchize_event_register(uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function public.franchize_event_register(uuid,text,uuid,text) to service_role;

create or replace function public.franchize_event_checkin(p_ticket uuid,p_version timestamptz,p_actor text)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare t public.franchize_event_tickets; o public.franchize_event_occurrences;
begin
 select * into t from public.franchize_event_tickets where id=p_ticket for update;
 if not found then return jsonb_build_object('status','unknown'); end if;
 select * into o from public.franchize_event_occurrences where id=t.occurrence_id;
 if not exists(select 1 from public.crews c where c.id=o.crew_id and c.owner_id=p_actor)
 and not exists(select 1 from public.crew_members m where m.crew_id=o.crew_id and m.user_id=p_actor and m.membership_status='active' and m.role in ('owner','member','admin')) then raise exception 'forbidden'; end if;
 if t.created_at<>p_version then return jsonb_build_object('status','revoked'); end if;
 if t.status<>'ok' then return jsonb_build_object('status',t.status); end if;
 update public.franchize_event_tickets set status='checked_in',checked_in_at=now(),checked_in_by=p_actor where id=t.id;
 insert into public.franchize_event_ticket_audit(ticket_id,actor_id,action) values(t.id,p_actor,'checked_in');
 return jsonb_build_object('status','checked_in','ticket_id',t.id,'table_id',t.table_id);
end $$;
revoke all on function public.franchize_event_checkin(uuid,timestamptz,text) from public,anon,authenticated;
grant execute on function public.franchize_event_checkin(uuid,timestamptz,text) to service_role;
