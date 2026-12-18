-- Serialize daily seed requests per Moscow calendar day.
-- Only the server-side service_role may call these functions.
create table if not exists public.reels_daily_seed_leases (
  lease_key text primary key,
  owner_token uuid not null,
  expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);

alter table public.reels_daily_seed_leases enable row level security;
revoke all on public.reels_daily_seed_leases from public, anon, authenticated;
grant all on public.reels_daily_seed_leases to service_role;

create or replace function public.claim_reels_daily_seed_lease(
  p_lease_key text,
  p_owner_token uuid,
  p_lease_seconds integer default 900
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  affected integer;
begin
  if p_lease_key is null or length(p_lease_key) > 120
     or p_owner_token is null
     or p_lease_seconds < 30 or p_lease_seconds > 3600 then
    raise exception 'invalid lease parameters';
  end if;

  insert into public.reels_daily_seed_leases
    (lease_key, owner_token, expires_at, updated_at)
  values
    (p_lease_key, p_owner_token, now() + make_interval(secs => p_lease_seconds), now())
  on conflict (lease_key) do update
    set owner_token = excluded.owner_token,
        expires_at = excluded.expires_at,
        updated_at = now()
    where public.reels_daily_seed_leases.expires_at <= now()
       or public.reels_daily_seed_leases.owner_token = excluded.owner_token;

  get diagnostics affected = row_count;
  return affected > 0;
end;
$$;

create or replace function public.release_reels_daily_seed_lease(
  p_lease_key text,
  p_owner_token uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  affected integer;
begin
  delete from public.reels_daily_seed_leases
   where lease_key = p_lease_key and owner_token = p_owner_token;
  get diagnostics affected = row_count;
  return affected > 0;
end;
$$;

revoke all on function public.claim_reels_daily_seed_lease(text, uuid, integer) from public, anon, authenticated;
revoke all on function public.release_reels_daily_seed_lease(text, uuid) from public, anon, authenticated;
grant execute on function public.claim_reels_daily_seed_lease(text, uuid, integer) to service_role;
grant execute on function public.release_reels_daily_seed_lease(text, uuid) to service_role;
