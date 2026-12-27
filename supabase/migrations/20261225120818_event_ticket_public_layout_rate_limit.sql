-- Per-client and per-event throttling for the anonymous public event layout.
-- Only hashed scope keys are stored; raw client IP addresses never enter the database.
create table if not exists public.franchize_event_public_rate_limits (
  scope_key text primary key,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0),
  updated_at timestamptz not null default now()
);
alter table public.franchize_event_public_rate_limits enable row level security;
revoke all on public.franchize_event_public_rate_limits from public,anon,authenticated;
grant all on public.franchize_event_public_rate_limits to service_role;
create index if not exists franchize_event_public_rate_limits_updated_idx
  on public.franchize_event_public_rate_limits(updated_at);

create or replace function public.franchize_event_consume_rate_limit(
  p_scope_key text,
  p_window_seconds integer,
  p_max_requests integer
)
returns jsonb
language plpgsql
security invoker
set search_path=pg_catalog,public
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_count integer;
  v_started timestamptz;
  v_allowed boolean;
  v_retry integer;
begin
  if p_scope_key !~ '^(client|event):[0-9a-f]{64}$'
    or p_window_seconds not between 1 and 3600
    or p_max_requests not between 1 and 1000
  then
    raise exception 'invalid rate limit parameters';
  end if;

  insert into public.franchize_event_public_rate_limits(scope_key,window_started_at,request_count,updated_at)
  values(p_scope_key,v_now,1,v_now)
  on conflict(scope_key) do update
  set window_started_at = case
        when public.franchize_event_public_rate_limits.window_started_at <= v_now-make_interval(secs=>p_window_seconds)
        then v_now else public.franchize_event_public_rate_limits.window_started_at end,
      request_count = case
        when public.franchize_event_public_rate_limits.window_started_at <= v_now-make_interval(secs=>p_window_seconds)
        then 1 else public.franchize_event_public_rate_limits.request_count+1 end,
      updated_at = v_now
  returning request_count,window_started_at into v_count,v_started;

  -- Bound table growth without making every request scan the whole limiter table.
  if random() < 0.01 then
    with stale as (
      select scope_key
      from public.franchize_event_public_rate_limits
      where updated_at < v_now-interval '1 day'
      order by updated_at
      limit 100
    )
    delete from public.franchize_event_public_rate_limits r
    using stale s
    where r.scope_key=s.scope_key;
  end if;

  v_allowed := v_count <= p_max_requests;
  v_retry := greatest(1,ceil(extract(epoch from (v_started+make_interval(secs=>p_window_seconds)-v_now)))::integer);
  return jsonb_build_object(
    'allowed',v_allowed,
    'remaining',greatest(0,p_max_requests-v_count),
    'retry_after_seconds',case when v_allowed then 0 else v_retry end
  );
end;
$$;
revoke all on function public.franchize_event_consume_rate_limit(text,integer,integer) from public,anon,authenticated;
grant execute on function public.franchize_event_consume_rate_limit(text,integer,integer) to service_role;
