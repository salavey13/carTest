-- Round 1 follow-up: bound public occurrence enumeration and preserve
-- the currently deployed main-branch route until this branch is deployed.
create or replace function public.franchize_event_public_layout(p_car_id text)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare v_occurrences jsonb;
begin
  if not exists(select 1 from public.cars c where c.id=p_car_id and c.type='event' and c.specs->>'event_status'='published') then
    return jsonb_build_object('occurrences','[]'::jsonb);
  end if;
  with limited_occ as (
    select o.* from public.franchize_event_occurrences o
    where o.car_id=p_car_id and o.booking_enabled and o.starts_at>now()
    order by o.starts_at limit 20
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',o.id,'starts_at',o.starts_at,'ends_at',o.ends_at,'capacity',o.capacity,
    'timezone',coalesce(nullif(o.timezone,''),nullif(c.metadata #>> '{franchize,timezone}',''),'Europe/Moscow'),
    'remaining',case when o.capacity is null then null else greatest(0,o.capacity-(select count(*)::integer from public.franchize_event_tickets t where t.occurrence_id=o.id and t.status in ('ok','checked_in'))) end,
    'tables',coalesce((select jsonb_agg(jsonb_build_object(
      'id',et.id,'label',et.label,'x',et.x,'y',et.y,'seats',et.seats,
      'remaining',greatest(0,et.seats-(select count(*)::integer from public.franchize_event_tickets tt where tt.occurrence_id=o.id and tt.table_id=et.id and tt.status in ('ok','checked_in')))
    ) order by et.label) from public.franchize_event_tables et where et.occurrence_id=o.id and et.enabled),'[]'::jsonb)
  ) order by o.starts_at),'[]'::jsonb) into v_occurrences
  from limited_occ o join public.crews c on c.id=o.crew_id;
  return jsonb_build_object('occurrences',v_occurrences);
end;
$$;
revoke all on function public.franchize_event_public_layout(text) from public,anon,authenticated;
grant execute on function public.franchize_event_public_layout(text) to service_role;

-- Temporary compatibility wrappers for the previously deployed main route.
-- Remove after the hardening branch is merged and deployed.
create or replace function public.franchize_event_register(p_occurrence uuid,p_user text,p_table uuid,p_hash text)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
begin
  if p_hash !~ '^[0-9a-f]{64}$' then raise exception 'invalid input'; end if;
  return public.franchize_event_register(p_occurrence,p_user,p_table);
end;
$$;
revoke all on function public.franchize_event_register(uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function public.franchize_event_register(uuid,text,uuid,text) to service_role;

create or replace function public.franchize_event_checkin(p_ticket uuid,p_version integer,p_actor text)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare v_crew uuid;
begin
  select o.crew_id into v_crew from public.franchize_event_tickets t
  join public.franchize_event_occurrences o on o.id=t.occurrence_id where t.id=p_ticket;
  if v_crew is null then return jsonb_build_object('status','unknown'); end if;
  return public.franchize_event_checkin(p_ticket,p_version,p_actor,v_crew);
end;
$$;
revoke all on function public.franchize_event_checkin(uuid,integer,text) from public,anon,authenticated;
grant execute on function public.franchize_event_checkin(uuid,integer,text) to service_role;
