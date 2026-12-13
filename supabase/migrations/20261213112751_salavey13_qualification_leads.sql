-- SLY13 progressive qualification gate.
-- Stores only the Telegram identity and business qualification voluntarily submitted by the reader.
create table if not exists public.salavey13_qualification_leads (
  id text primary key,
  telegram_user_id text not null,
  telegram_username text,
  display_name text not null,
  problems jsonb not null default '[]'::jsonb,
  role text not null,
  readiness text not null,
  budget text not null,
  details text,
  status text not null default 'pending_review',
  landing_path text not null default '/salavey13',
  admin_message_id bigint,
  review_note text,
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists salavey13_qualification_leads_status_created_idx
  on public.salavey13_qualification_leads (status, created_at desc);
create index if not exists salavey13_qualification_leads_telegram_user_idx
  on public.salavey13_qualification_leads (telegram_user_id, created_at desc);

alter table public.salavey13_qualification_leads enable row level security;
revoke all on table public.salavey13_qualification_leads from anon, authenticated;
grant select, insert, update on table public.salavey13_qualification_leads to service_role;
-- No client policies: access is server-only through the service-role client.
