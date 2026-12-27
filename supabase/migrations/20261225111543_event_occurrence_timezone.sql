-- Event occurrence timezone (H10): Round 1 of event-ticket hardening.
-- The merged application already selected occurrence.timezone in layout/stats
-- and used it for booking/profile/notifications, but production schema lacked
-- the column. This caused public layout + staff stats queries to fail with
-- PostgREST column-not-found errors. Nullable by design: app resolves
-- occurrence -> crew metadata -> Europe/Moscow fallback.
alter table public.franchize_event_occurrences
  add column if not exists timezone text;

comment on column public.franchize_event_occurrences.timezone is
  'IANA timezone for displaying this event occurrence; null falls back to crew timezone, then platform default.';