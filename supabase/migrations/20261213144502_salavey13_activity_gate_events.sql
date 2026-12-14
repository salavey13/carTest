-- Expand the SLY13 activity event allowlist for the three qualification sub-gates.
alter table public.salavey13_activity_events
  drop constraint if exists salavey13_activity_events_event_type_check;

alter table public.salavey13_activity_events
  add constraint salavey13_activity_events_event_type_check
  check (event_type in (
    'visit',
    'gate_1_passed',
    'gate_2_passed',
    'gate_3_role_passed',
    'gate_4_readiness_passed',
    'gate_5_budget_passed'
  ));
