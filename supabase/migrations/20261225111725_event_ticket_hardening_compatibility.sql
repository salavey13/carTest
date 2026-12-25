-- Temporary compatibility for the previously deployed main route.
-- Remove these wrappers in a later migration after hardening deploy is live.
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
