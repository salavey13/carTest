-- Durable Telegram ticket confirmations (H03). Registration enqueues in the
-- same transaction; pg_cron + pg_net invokes the authenticated Vercel worker.
create table if not exists public.franchize_event_ticket_notification_outbox (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.franchize_event_tickets(id) on delete cascade,
  ticket_version integer not null,
  recipient_user_id text not null,
  occurrence_id uuid not null references public.franchize_event_occurrences(id) on delete cascade,
  status text not null default 'pending' check(status in ('pending','processing','sent','failed','discarded')),
  attempts integer not null default 0 check(attempts>=0),
  available_at timestamptz not null default now(),
  locked_until timestamptz,
  sent_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  unique(ticket_id,ticket_version)
);
alter table public.franchize_event_ticket_notification_outbox enable row level security;
revoke all on public.franchize_event_ticket_notification_outbox from public,anon,authenticated;
create index if not exists franchize_event_notification_due_idx
  on public.franchize_event_ticket_notification_outbox(status,available_at,created_at)
  where status in ('pending','processing');

create or replace function public.franchize_event_register(p_occurrence uuid,p_user text,p_table uuid,p_enqueue_notification boolean)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare o public.franchize_event_occurrences; t public.franchize_event_tickets; n integer; seats_count integer; was_reissue boolean;
begin
  if p_user !~ '^[0-9]{4,20}$' then raise exception 'invalid input'; end if;
  select * into o from public.franchize_event_occurrences where id=p_occurrence for update;
  if not found or not o.booking_enabled or o.starts_at<=now()
    or not exists(select 1 from public.cars c where c.id=o.car_id and c.type='event' and c.specs->>'event_status'='published')
  then raise exception 'event unavailable'; end if;
  select * into t from public.franchize_event_tickets where occurrence_id=p_occurrence and user_id=p_user for update;
  if found and t.status<>'revoked' then
    return jsonb_build_object('id',t.id,'status',t.status,'table_id',t.table_id,'version',t.version,'existing',true,'issued_at',t.created_at);
  end if;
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
    update public.franchize_event_tickets set table_id=p_table,status='ok',version=version+1,created_at=now(),
      checked_in_at=null,checked_in_by=null where id=t.id returning * into t;
  end if;
  insert into public.franchize_event_ticket_audit(ticket_id,actor_id,action)
  values(t.id,p_user,case when was_reissue then 'reissued' else 'issued' end);
  if p_enqueue_notification then
    insert into public.franchize_event_ticket_notification_outbox(ticket_id,ticket_version,recipient_user_id,occurrence_id)
    values(t.id,t.version,p_user,p_occurrence) on conflict(ticket_id,ticket_version) do nothing;
  end if;
  return jsonb_build_object('id',t.id,'status',t.status,'table_id',t.table_id,'version',t.version,'existing',false,'issued_at',t.created_at);
end;
$$;
revoke all on function public.franchize_event_register(uuid,text,uuid,boolean) from public,anon,authenticated;
grant execute on function public.franchize_event_register(uuid,text,uuid,boolean) to service_role;

-- Old route compatibility: no enqueue because it still sends synchronously.
create or replace function public.franchize_event_register(p_occurrence uuid,p_user text,p_table uuid)
returns jsonb language sql security invoker set search_path=pg_catalog,public as $$
  select public.franchize_event_register(p_occurrence,p_user,p_table,false);
$$;
revoke all on function public.franchize_event_register(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.franchize_event_register(uuid,text,uuid) to service_role;

create or replace function public.franchize_event_claim_notifications(p_limit integer default 25)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare v_jobs jsonb;
begin
  if p_limit<1 or p_limit>50 then raise exception 'invalid limit'; end if;
  update public.franchize_event_ticket_notification_outbox n
  set status='discarded',locked_until=null,last_error='ticket version/status changed before delivery'
  where n.status in ('pending','processing') and exists(
    select 1 from public.franchize_event_tickets t where t.id=n.ticket_id
    and (t.version<>n.ticket_version or t.status='revoked'));
  with candidates as (
    select n.id from public.franchize_event_ticket_notification_outbox n
    where ((n.status='pending' and n.available_at<=now()) or (n.status='processing' and n.locked_until<now()))
      and exists(select 1 from public.franchize_event_tickets t where t.id=n.ticket_id and t.version=n.ticket_version and t.status in ('ok','checked_in'))
    order by n.created_at limit p_limit for update skip locked
  ), claimed as (
    update public.franchize_event_ticket_notification_outbox n
    set status='processing',attempts=n.attempts+1,locked_until=now()+interval '5 minutes'
    from candidates c where n.id=c.id
    returning n.id,n.recipient_user_id,n.occurrence_id,n.attempts,n.created_at
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',cl.id,'chat_id',cl.recipient_user_id,'title',coalesce(c.specs->>'title',c.model,''),
    'starts_at',o.starts_at,
    'timezone',coalesce(nullif(o.timezone,''),nullif(cr.metadata #>> '{franchize,timezone}',''),'Europe/Moscow'),
    'attempts',cl.attempts
  ) order by cl.created_at),'[]'::jsonb) into v_jobs
  from claimed cl join public.franchize_event_occurrences o on o.id=cl.occurrence_id
  join public.cars c on c.id=o.car_id join public.crews cr on cr.id=o.crew_id;
  return v_jobs;
end;
$$;
revoke all on function public.franchize_event_claim_notifications(integer) from public,anon,authenticated;
grant execute on function public.franchize_event_claim_notifications(integer) to service_role;

create or replace function public.franchize_event_complete_notification(p_id uuid)
returns boolean language sql security invoker set search_path=pg_catalog,public as $$
  update public.franchize_event_ticket_notification_outbox set status='sent',sent_at=now(),locked_until=null,last_error=null
  where id=p_id and status='processing' returning true;
$$;
revoke all on function public.franchize_event_complete_notification(uuid) from public,anon,authenticated;
grant execute on function public.franchize_event_complete_notification(uuid) to service_role;

create or replace function public.franchize_event_fail_notification(p_id uuid,p_error text,p_retry_after integer default null)
returns boolean language plpgsql security invoker set search_path=pg_catalog,public as $$
begin
  update public.franchize_event_ticket_notification_outbox
  set status=case when attempts>=8 then 'failed' else 'pending' end,
      available_at=now()+make_interval(secs=>greatest(15,least(3600,coalesce(p_retry_after,(power(2,attempts)*15)::integer)))),
      locked_until=null,last_error=left(coalesce(p_error,'delivery failed'),500)
  where id=p_id and status='processing';
  return found;
end;
$$;
revoke all on function public.franchize_event_fail_notification(uuid,text,integer) from public,anon,authenticated;
grant execute on function public.franchize_event_fail_notification(uuid,text,integer) to service_role;

select cron.unschedule(jobid) from cron.job where jobname='event-ticket-notification-outbox';
select cron.schedule('event-ticket-notification-outbox','* * * * *',$job$
  select net.http_post(
    url:='https://v0-car-test.vercel.app/api/cron/event-ticket-notifications',
    headers:=jsonb_build_object('Content-Type','application/json','x-cron-secret',
      (select decrypted_secret from vault.decrypted_secrets where name='CRON_SECRET' limit 1)),
    body:='{}'::jsonb,timeout_milliseconds:=20000
  );
$job$);
