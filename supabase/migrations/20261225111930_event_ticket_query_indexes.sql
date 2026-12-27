-- Support aggregate availability and staff-statistics RPCs with partial
-- indexes that include only live tickets; cancelled rows do not consume seats.
create index if not exists franchize_event_tickets_active_occurrence_idx
  on public.franchize_event_tickets (occurrence_id)
  where status in ('ok','checked_in');

create index if not exists franchize_event_tickets_active_table_idx
  on public.franchize_event_tickets (occurrence_id, table_id)
  where status in ('ok','checked_in');

create index if not exists franchize_event_occurrences_booking_start_idx
  on public.franchize_event_occurrences (car_id, starts_at)
  where booking_enabled;

create index if not exists franchize_event_occurrences_crew_start_idx
  on public.franchize_event_occurrences (crew_id, starts_at);
