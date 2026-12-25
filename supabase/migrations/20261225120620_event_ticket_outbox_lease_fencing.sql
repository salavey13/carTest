-- Fence notification acknowledgements to the exact claim lease.
-- A worker whose lease expired must not complete/fail a job reclaimed by another worker.
alter table public.franchize_event_ticket_notification_outbox
  add column if not exists lease_token uuid;

drop function if exists public.franchize_event_complete_notification(uuid);
drop function if exists public.franchize_event_fail_notification(uuid,text,integer);

create or replace function public.franchize_event_claim_notifications(p_limit integer default 25)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare v_jobs jsonb;
begin
  if p_limit<1 or p_limit>50 then raise exception 'invalid limit'; end if;

  update public.franchize_event_ticket_notification_outbox n
  set status='discarded',locked_until=null,lease_token=null,
      last_error='ticket version/status changed before delivery'
  where n.status in ('pending','processing') and exists(
    select 1 from public.franchize_event_tickets t where t.id=n.ticket_id
    and (t.version<>n.ticket_version or t.status='revoked'));

  with candidates as (
    select n.id
    from public.franchize_event_ticket_notification_outbox n
    where ((n.status='pending' and n.available_at<=now())
      or (n.status='processing' and n.locked_until<now()))
      and exists(
        select 1 from public.franchize_event_tickets t
        where t.id=n.ticket_id and t.version=n.ticket_version and t.status in ('ok','checked_in'))
    order by n.created_at
    limit p_limit
    for update skip locked
  ), claimed as (
    update public.franchize_event_ticket_notification_outbox n
    set status='processing',
        attempts=n.attempts+1,
        locked_until=now()+interval '5 minutes',
        lease_token=gen_random_uuid()
    from candidates c
    where n.id=c.id
    returning n.id,n.lease_token,n.recipient_user_id,n.occurrence_id,n.attempts,n.created_at
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',cl.id,
    'lease_token',cl.lease_token,
    'chat_id',cl.recipient_user_id,
    'title',coalesce(c.specs->>'title',c.model,''),
    'starts_at',o.starts_at,
    'timezone',coalesce(nullif(o.timezone,''),nullif(cr.metadata #>> '{franchize,timezone}',''),'Europe/Moscow'),
    'attempts',cl.attempts
  ) order by cl.created_at),'[]'::jsonb)
  into v_jobs
  from claimed cl
  join public.franchize_event_occurrences o on o.id=cl.occurrence_id
  join public.cars c on c.id=o.car_id
  join public.crews cr on cr.id=o.crew_id;

  return v_jobs;
end;
$$;
revoke all on function public.franchize_event_claim_notifications(integer) from public,anon,authenticated;
grant execute on function public.franchize_event_claim_notifications(integer) to service_role;

create or replace function public.franchize_event_complete_notification(p_id uuid,p_lease_token uuid)
returns boolean language sql security invoker set search_path=pg_catalog,public as $$
  update public.franchize_event_ticket_notification_outbox
  set status='sent',sent_at=now(),locked_until=null,lease_token=null,last_error=null
  where id=p_id and status='processing' and lease_token=p_lease_token
  returning true;
$$;
revoke all on function public.franchize_event_complete_notification(uuid,uuid) from public,anon,authenticated;
grant execute on function public.franchize_event_complete_notification(uuid,uuid) to service_role;

create or replace function public.franchize_event_fail_notification(
  p_id uuid,p_lease_token uuid,p_error text,p_retry_after integer default null
)
returns boolean language plpgsql security invoker set search_path=pg_catalog,public as $$
begin
  update public.franchize_event_ticket_notification_outbox
  set status=case when attempts>=8 then 'failed' else 'pending' end,
      available_at=now()+make_interval(secs=>greatest(15,least(3600,coalesce(p_retry_after,(power(2,attempts)*15)::integer)))),
      locked_until=null,
      lease_token=null,
      last_error=left(coalesce(p_error,'delivery failed'),500)
  where id=p_id and status='processing' and lease_token=p_lease_token;
  return found;
end;
$$;
revoke all on function public.franchize_event_fail_notification(uuid,uuid,text,integer) from public,anon,authenticated;
grant execute on function public.franchize_event_fail_notification(uuid,uuid,text,integer) to service_role;
