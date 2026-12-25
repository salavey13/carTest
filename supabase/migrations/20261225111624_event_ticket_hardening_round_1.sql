-- Event ticket hardening round 1. H01/H02 aggregate availability and stats
-- inside PostgreSQL; H05 binds check-in to the active scanner crew; H09/H20
-- removes the unused token_hash field (QR uses HMAC + integer version).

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

create or replace function public.franchize_event_staff_stats(p_crew_id uuid,p_since timestamptz,p_limit integer default 20)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare v_stats jsonb;
begin
  if p_limit<1 or p_limit>50 then raise exception 'invalid limit'; end if;
  select coalesce(jsonb_agg(to_jsonb(s) order by s.starts_at),'[]'::jsonb) into v_stats
  from (
    select o.id as "occurrenceId",coalesce(c.specs->>'title',c.model,'') as title,o.starts_at,
      coalesce(nullif(o.timezone,''),nullif(cr.metadata #>> '{franchize,timezone}',''),'Europe/Moscow') as timezone,
      count(t.id) filter(where t.status in ('ok','checked_in')) as issued,
      count(t.id) filter(where t.status='checked_in') as "checkedIn"
    from public.franchize_event_occurrences o
    join public.cars c on c.id=o.car_id join public.crews cr on cr.id=o.crew_id
    left join public.franchize_event_tickets t on t.occurrence_id=o.id
    where o.crew_id=p_crew_id and o.starts_at>=p_since
    group by o.id,c.specs,c.model,cr.metadata order by o.starts_at limit p_limit
  ) s;
  return jsonb_build_object('stats',v_stats);
end;
$$;
revoke all on function public.franchize_event_staff_stats(uuid,timestamptz,integer) from public,anon,authenticated;
grant execute on function public.franchize_event_staff_stats(uuid,timestamptz,integer) to service_role;

create or replace function public.franchize_event_checkin(p_ticket uuid,p_version integer,p_actor text,p_expected_crew uuid)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare t public.franchize_event_tickets; o public.franchize_event_occurrences;
begin
  select * into t from public.franchize_event_tickets where id=p_ticket for update;
  if not found then return jsonb_build_object('status','unknown'); end if;
  select * into o from public.franchize_event_occurrences where id=t.occurrence_id;
  if o.crew_id is distinct from p_expected_crew then return jsonb_build_object('status','wrong_crew'); end if;
  if not exists(select 1 from public.crews c where c.id=o.crew_id and c.owner_id=p_actor)
  and not exists(select 1 from public.crew_members m where m.crew_id=o.crew_id and m.user_id=p_actor and m.membership_status='active' and m.role in ('owner','member','admin')) then raise exception 'forbidden'; end if;
  if t.version<>p_version then return jsonb_build_object('status','revoked'); end if;
  if t.status='checked_in' then return jsonb_build_object('status','already_checked_in'); end if;
  if t.status<>'ok' then return jsonb_build_object('status','revoked'); end if;
  update public.franchize_event_tickets set status='checked_in',checked_in_at=now(),checked_in_by=p_actor where id=t.id;
  insert into public.franchize_event_ticket_audit(ticket_id,actor_id,action) values(t.id,p_actor,'checked_in');
  return jsonb_build_object('status','checked_in','ticket_id',t.id,'table_id',t.table_id);
end;
$$;
revoke all on function public.franchize_event_checkin(uuid,integer,text,uuid) from public,anon,authenticated;
grant execute on function public.franchize_event_checkin(uuid,integer,text,uuid) to service_role;
revoke all on function public.franchize_event_checkin(uuid,integer,text) from public,anon,authenticated;
drop function if exists public.franchize_event_checkin(uuid,integer,text);

drop function if exists public.franchize_event_register(uuid,text,uuid,text);
alter table public.franchize_event_tickets drop column if exists token_hash;
create or replace function public.franchize_event_register(p_occurrence uuid,p_user text,p_table uuid)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare o public.franchize_event_occurrences; t public.franchize_event_tickets; n integer; seats_count integer; was_reissue boolean;
begin
  if p_user !~ '^[0-9]{4,20}$' then raise exception 'invalid input'; end if;
  select * into o from public.franchize_event_occurrences where id=p_occurrence for update;
  if not found or not o.booking_enabled or o.starts_at<=now() or not exists(select 1 from public.cars c where c.id=o.car_id and c.type='event' and c.specs->>'event_status'='published') then raise exception 'event unavailable'; end if;
  select * into t from public.franchize_event_tickets where occurrence_id=p_occurrence and user_id=p_user for update;
  if found and t.status<>'revoked' then return jsonb_build_object('id',t.id,'status',t.status,'table_id',t.table_id,'version',t.version,'existing',true,'issued_at',t.created_at); end if;
  select count(*) into n from public.franchize_event_tickets where occurrence_id=p_occurrence and status<>'revoked';
  if o.capacity is not null and n>=o.capacity then raise exception 'event full'; end if;
  if p_table is not null then
    select seats into seats_count from public.franchize_event_tables where occurrence_id=p_occurrence and id=p_table and enabled;
    if not found then raise exception 'invalid table'; end if;
    select count(*) into n from public.franchize_event_tickets where occurrence_id=p_occurrence and table_id=p_table and status<>'revoked';
    if n>=seats_count then raise exception 'table full'; end if;
  end if;
  was_reissue:=t.id is not null;
  if t.id is null then
    insert into public.franchize_event_tickets(occurrence_id,user_id,table_id) values(p_occurrence,p_user,p_table) returning * into t;
  else
    update public.franchize_event_tickets set table_id=p_table,status='ok',version=version+1,created_at=now(),checked_in_at=null,checked_in_by=null where id=t.id returning * into t;
  end if;
  insert into public.franchize_event_ticket_audit(ticket_id,actor_id,action) values(t.id,p_user,case when was_reissue then 'reissued' else 'issued' end);
  return jsonb_build_object('id',t.id,'status',t.status,'table_id',t.table_id,'version',t.version,'existing',false,'issued_at',t.created_at);
end;
$$;
revoke all on function public.franchize_event_register(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.franchize_event_register(uuid,text,uuid) to service_role;
