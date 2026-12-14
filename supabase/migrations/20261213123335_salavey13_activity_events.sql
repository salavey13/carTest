-- SLY13 activity notification cannon.
-- Stores funnel events against Telegram identities verified by the API route.
create table if not exists public.salavey13_activity_events (
  event_id uuid primary key,
  telegram_user_id text not null,
  event_type text not null check (event_type in ('visit', 'gate_1_passed', 'gate_2_passed')),
  created_at timestamptz not null default now()
);

create index if not exists salavey13_activity_events_user_created_idx
  on public.salavey13_activity_events (telegram_user_id, created_at desc);
create index if not exists salavey13_activity_events_type_created_idx
  on public.salavey13_activity_events (event_type, created_at desc);

alter table public.salavey13_activity_events enable row level security;
revoke all on table public.salavey13_activity_events from anon, authenticated;
grant select, insert on table public.salavey13_activity_events to service_role;
-- No client policies: only the server-side Telegram-verified route may write events.
