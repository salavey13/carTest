-- Event tickets follow-up (2026-12-26 post-merge audit, finding #1 HIGH):
-- five code paths select franchize_event_occurrences.timezone (route layout/
-- stats/mine/notify, actions-runtime catalog badges) but the base migration
-- 20261224090000 never created the column — production got it via a manual
-- apply during Round 2, so any fresh env built from migrations alone 500s on
-- layout/mine/stats with "column does not exist".
-- Idempotent: safe to run on prod where the column already exists.
alter table public.franchize_event_occurrences
  add column if not exists timezone text;

-- IANA name ("Europe/Moscow"); null = operator did not specify, every
-- consumer already falls back to Europe/Moscow (see route.ts oc.timezone).
comment on column public.franchize_event_occurrences.timezone is
  'IANA timezone for door labels and calendar deep-links; null = Europe/Moscow';
