-- REELS LEAGUE: represent the umbrella account and its president in Partner CRM.
-- Facts: president Dmitry Belov; parent crew reels-league; faculties:
-- reels-ugc, reels-ai-factory, reels-mama. Operational brief dated 2026-12-18.
-- Stage remains researched: a live platform implementation is not proof of
-- commercial contact, qualification, contract, or paid engagement.

insert into public.partner_crm_accounts
  (slug, name, account_type, stage, priority, source_confidence,
   industry, city, website, contact_name, contact_role, contact_channel,
   source_url, current_state, hypothesis, notes, next_action, metadata)
values
  ('reels-league', 'REELS LEAGUE', 'prospect', 'researched', 'high',
   'user_confirmed',
   'Контентное сообщество / лига коротких видео',
   null,
   'https://v0-car-test.vercel.app/franchize/reels-league/landing',
   'Дмитрий Белов', 'Президент REELS LEAGUE',
   'Через команду REELS LEAGUE / Telegram; прямой канал президента не подтверждён',
   'https://v0-car-test.vercel.app/franchize/reels-league/landing',
   'Родительский экипаж reels-league объединяет три факультета: reels-ugc (UGC), reels-ai-factory (AI-контент), reels-mama (быт/дети/лайфхаки). На 18.12.2026 лига запущена, идут первые дни зачёта. Волна парента агрегирует публикации факультетов; ежедневки засеваются по запросу директора через агентский путь, публикация поста с публичной Instagram-ссылкой автоматически закрывает не более одной ежедневки автора за соответствующий день МСК; дневной борд считает посты, реакции на стене и закрытые ежедневки.',
   'Упаковать платформу как операционную среду лиги: управление факультетами и участниками, общая волна, приёмка доказательств, ежедневный ритм и прозрачный зачёт. Следующие приоритеты — недельные цели с прогрессом, визуальный борд и blogger-онбординг. Межфакультетские челленджи отложены.',
   'Контакт и роль президента отражены по проектному контексту. Коммерческие условия, бюджет, договор, оплата и факт состоявшегося контакта не подтверждены. Не переводить в contacted/qualified/partner_active без реального события и фиксации договорённости. Instagram API не даёт платформе достоверно считать внешние лайки; очки +1 относятся к реакциям на стене.',
   'Согласовать с Дмитрием Беловым короткий разбор первой недели лиги: что уже работает, какие показатели и ритуалы важны, и какие следующие автоматизации приоритетны.',
   jsonb_build_object(
     'origin', 'reels_league_brief_president_2026-12-18',
     'crew_slug', 'reels-league',
     'parent_crew', true,
     'president', 'Дмитрий Белов',
     'faculties', jsonb_build_array(
       jsonb_build_object('slug','reels-ugc','key','ugc','name','UGC лига','status','created 2026-12-18'),
       jsonb_build_object('slug','reels-ai-factory','key','ai','name','НЕЙРО лига','status','existing crew connected'),
       jsonb_build_object('slug','reels-mama','key','mama','name','МАМА лига','status','created 2026-12-18')
     ),
     'automation', jsonb_build_object(
       'daily_seed','agent-triggered; cron disabled',
       'proof','public Instagram URL in own faculty wall post',
       'auto_verify','max one reels_daily task per post; Moscow-time due window',
       'score', jsonb_build_object('post',5,'wall_reaction',1,'daily_done',3)
     ),
     'roadmap', jsonb_build_array('weekly goals and progress bar','parent visual leaderboard','blogger onboarding and status','cross-faculty challenges — postponed/backlog'),
     'our_landing', 'https://v0-car-test.vercel.app/franchize/reels-league/landing',
     'our_president_demo', 'https://v0-car-test.vercel.app/reels-league-main',
     'commercial_status', 'not yet confirmed',
     'instagram_likes_api_available', false
   )
 )
on conflict (slug) do update set
  name = excluded.name,
  account_type = 'prospect',
  priority = 'high',
  industry = excluded.industry,
  website = excluded.website,
  contact_name = excluded.contact_name,
  contact_role = excluded.contact_role,
  contact_channel = excluded.contact_channel,
  source_url = excluded.source_url,
  current_state = excluded.current_state,
  hypothesis = excluded.hypothesis,
  notes = excluded.notes,
  next_action = excluded.next_action,
  metadata = coalesce(public.partner_crm_accounts.metadata, '{}'::jsonb) || excluded.metadata,
  updated_at = now()
where public.partner_crm_accounts.stage in ('researched','ready','nurture');

insert into public.partner_crm_activities
  (account_id, activity_type, direction, outcome, subject, body)
select a.id, 'system', 'internal', 'imported',
  'Импорт контекста REELS LEAGUE из президентского брифа',
  'Зафиксирована структура parent/faculties и действующий агентский конвейер ежедневок. Это импорт проектного контекста, а не подтверждение коммерческого контакта.'
from public.partner_crm_accounts a
where a.slug = 'reels-league'
  and not exists (
    select 1 from public.partner_crm_activities x
    where x.account_id = a.id
      and x.subject = 'Импорт контекста REELS LEAGUE из президентского брифа'
  );
