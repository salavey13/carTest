-- Free-only v1 guard (H16): no payment settlement flow exists yet.
create or replace function public.franchize_event_reject_paid_ticket()
returns trigger language plpgsql security invoker set search_path=pg_catalog,public as $$
declare v_price numeric;
begin
  select coalesce(nullif(c.specs->>'ticket_price_rub','')::numeric,0) into v_price
  from public.franchize_event_occurrences o join public.cars c on c.id=o.car_id
  where o.id=new.occurrence_id;
  if not found then raise exception 'event unavailable'; end if;
  if v_price<>0 then raise exception 'paid ticket checkout not enabled'; end if;
  return new;
end;
$$;
revoke all on function public.franchize_event_reject_paid_ticket() from public,anon,authenticated;
drop trigger if exists franchize_event_free_ticket_guard on public.franchize_event_tickets;
create trigger franchize_event_free_ticket_guard
before insert or update of occurrence_id,table_id,user_id
on public.franchize_event_tickets
for each row execute function public.franchize_event_reject_paid_ticket();

create or replace function public.franchize_event_public_layout(p_car_id text)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare v_occurrences jsonb;
begin
  if not exists(select 1 from public.cars c where c.id=p_car_id and c.type='event'
    and c.specs->>'event_status'='published'
    and coalesce(nullif(c.specs->>'ticket_price_rub','')::numeric,0)=0) then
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
