-- Partner CRM: add ООО «Технолига» as a researched prospect.
--
-- Facts ONLY from repo docs (dossier 2026-12-09 §ООО «Технолига»,
-- TECHNOLIGA_AGENT_ITERATION_GUIDE, SLY13 master plan):
--   * bespoke landing /technoliga + catalog /franchize/technoliga in production;
--   * contacts from hydration SQL are project values, NOT a confirmed operator;
--   * P0 before any contact: legal entity/ИНН, dealer authorization, operator,
--     actual phone, lead routing.
-- Pipeline rules: a demo landing never promotes the stage; `ready` needs a
-- confirmed channel — therefore stage stays `researched`.
-- Applied to production via REST on 2026-12-16 (account 025c03f0-bc43-4d80-9953-d347f17640ba);
-- this file mirrors that change for fresh environments.

insert into public.partner_crm_accounts
(slug,name,account_type,stage,priority,source_confidence,industry,city,contact_phone,contact_channel,current_state,hypothesis,notes,next_action,metadata)
values
('technoliga','ООО «Технолига»','prospect','researched','high','C',
 'Автосервис · безразборная обработка узлов трения (ГТМ)','Нижний Новгород',
 '+7 (920) 033-63-33','Звонок — только после закрытия P0',
 'Bespoke-лендинг /technoliga и каталог /franchize/technoliga (4 сервисные позиции) в production; лид-форма требует согласие, телефон, марку и модель автомобиля. Контакты из hydration SQL — значения проекта, оператор ООО не подтверждён; владение crew временно у platform owner.',
 'Структурировать путь от обращения и данных автомобиля к технической оценке, смете, согласованию, заказ-наряду и отчёту измерений.',
 'P0 до контакта: подтвердить юрлицо и ИНН, полномочия официального дилера ГТМ, реального оператора, актуальный телефон (второй номер из материалов 423-60-77), email и маршрутизацию заявок. Контакт из SQL не равен подтверждённому контакту владельца. Заявления о результатах технологии и гарантия 50 000 км требуют документального подтверждения — в питче не использовать.',
 'Закрыть P0 (юрлицо/ИНН, дилерские полномочия, оператор, актуальный телефон, маршрутизация заявок), затем персональное касание.',
 '{"origin":"crew_hydration_sql_and_dossier_2026-12-09","crew_slug":"technoliga","our_landing":"https://v0-car-test.vercel.app/technoliga","our_catalog":"https://v0-car-test.vercel.app/franchize/technoliga","contacts_status":"значения проекта (hydration SQL), не подтверждённый оператор","p0_before_contact":["юрлицо/ИНН","дилерские полномочия","оператор","актуальный телефон","маршрутизация заявок"],"added_by":"agent_2026-12-16"}'::jsonb)
on conflict (slug) do nothing;

-- Context activity for the account (same guard pattern as the v1 seed).
insert into public.partner_crm_activities
(account_id,activity_type,direction,outcome,subject,body,actor_user_id)
select a.id,'system','internal','imported',
 'Импорт контекста Technoliga из dossier и iteration guide',
 'Bespoke-лендинг и каталог подготовлены и находятся в production. Статус по dossier 2026-12-09: «новый клиентский crew / bespoke landing подготовлен; контакт не подтверждён как состоявшийся». До первого касания закрыть P0 (юрлицо/ИНН, дилерские полномочия, оператор, актуальный телефон, маршрутизация заявок). Этап оставлен researched сознательно: demo-лендинг не продвигает этап, канал связи не подтверждён.',
 '413553377'
from public.partner_crm_accounts a
where a.slug = 'technoliga'
  and not exists (
    select 1 from public.partner_crm_activities x
    where x.account_id = a.id and x.subject = 'Импорт контекста Technoliga из dossier и iteration guide'
  );
