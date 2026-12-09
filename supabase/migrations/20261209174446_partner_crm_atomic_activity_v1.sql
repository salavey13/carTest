-- Partner CRM: atomic activity + account update.
-- Server-only RPC. Telegram identity and active-member allowlist are validated
-- by the calling server action before this function is invoked.
create or replace function public.partner_crm_record_activity(
  p_account_id uuid,
  p_activity_type text,
  p_direction text,
  p_outcome text,
  p_subject text,
  p_body text,
  p_next_follow_up_at timestamptz,
  p_stage_after text,
  p_actor_user_id text
)
returns public.partner_crm_activities
language plpgsql
security invoker
set search_path = pg_catalog
as $function$
declare
  v_activity public.partner_crm_activities;
begin
  if p_activity_type not in ('call', 'email', 'message', 'meeting', 'note') then
    raise exception 'Invalid CRM activity type';
  end if;

  if p_direction not in ('outbound', 'inbound', 'internal') then
    raise exception 'Invalid CRM activity direction';
  end if;

  if p_stage_after is not null and p_stage_after not in (
    'attempted', 'contacted', 'replied', 'qualified', 'meeting', 'proposal',
    'won', 'lost', 'nurture', 'not_a_fit', 'do_not_contact',
    'active_client', 'partner_active'
  ) then
    raise exception 'Invalid CRM stage transition';
  end if;

  insert into public.partner_crm_activities (
    account_id, activity_type, direction, outcome, subject, body,
    next_follow_up_at, stage_after, actor_user_id
  ) values (
    p_account_id, p_activity_type, p_direction, p_outcome, p_subject, p_body,
    p_next_follow_up_at, p_stage_after, p_actor_user_id
  )
  returning * into v_activity;

  update public.partner_crm_accounts
  set
    stage = coalesce(p_stage_after, stage),
    account_type = case
      when p_stage_after in ('won', 'active_client') then 'client'
      when p_stage_after = 'partner_active' then 'partner'
      else account_type
    end,
    next_follow_up_at = coalesce(p_next_follow_up_at, next_follow_up_at),
    updated_by = p_actor_user_id,
    updated_at = now()
  where id = p_account_id;

  if not found then
    raise exception 'CRM account not found';
  end if;

  return v_activity;
end;
$function$;

revoke all on function public.partner_crm_record_activity(
  uuid, text, text, text, text, text, timestamptz, text, text
) from public, anon, authenticated;

grant execute on function public.partner_crm_record_activity(
  uuid, text, text, text, text, text, timestamptz, text, text
) to service_role;
