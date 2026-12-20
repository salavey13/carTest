-- Bike City Full Package CRM entry and crew role alignment.
-- Platform ownership is not a statement of legal ownership of the venue.
begin;

update public.crews
set owner_id = '7813830016', updated_at = now()
where slug = 'bike-city';

insert into public.crew_members (crew_id,user_id,role,membership_status,joined_at)
select id,'7813830016','owner','active',now()
from public.crews where slug='bike-city'
on conflict (crew_id,user_id) do update
set role='owner', membership_status='active';

insert into public.crew_members (crew_id,user_id,role,membership_status,joined_at)
select id,'413553377','admin','active',now()
from public.crews where slug='bike-city'
on conflict (crew_id,user_id) do update
set role='admin', membership_status='active';

insert into public.partner_crm_accounts
(slug,name,account_type,stage,priority,source_confidence,industry,city,contact_name,contact_role,contact_channel,current_state,hypothesis,notes,next_action,owner_user_id,created_by,updated_by,metadata)
values
(
 'bike-city','Bike City','prospect','researched','high','D',
 'Гостеприимство · рок-бар','Нижний Новгород',
 'Djorudjov','Приглашённый управляющий — роль и полномочия требуют подтверждения',
 'Внутренний контакт через Djorudjov; прямой контакт владельца/заведения не подтверждён',
 'По брифу от 19.12.2026: небольшой рок-бар на Большой Покровской, 20 в Нижнем Новгороде; Djorudjov получил приглашение стать управляющим. Обсуждалась идея мотоцикла в пространстве и новогодней встречи. Официальный владелец, полномочия управляющего, программа, дата, время, вместимость, условия входа и публичные контакты пока не подтверждены. Crew bike-city создан; Djorudjov назначен owner платформенного crew, Pavel — admin. Это не означает, что Djorudjov юридически владеет заведением.',
 'Проверить, какие задачи реально важны заведению: анонсы и события, гостевые обращения, бронирования/резервы, повторные визиты и управление контентом. Не внедрять прокатные сценарии автоматически.',
 'Бриф — внутренний пользовательский контекст, не официальный источник заведения. Концептуальная графика и landing не являются доказательством публичного запуска. Не считать подготовку сайта или seed фактическим контактом с владельцем.',
 'С Djorudjov подтвердить роль и полномочия; получить владельца/утверждающего, реальные фото и официальный Telegram-контакт; затем уточнить потребности и решить, нужны ли бронирования и event workflow.',
 '7813830016','413553377','413553377',
 jsonb_build_object(
  'origin','user_call_brief_2026-12-19',
  'crew_slug','bike-city',
  'our_landing','https://v0-car-test.vercel.app/franchize/bike-city/landing',
  'contacts_status','прямой публичный контакт заведения не подтверждён; общий oneBikePlsBot — временная точка входа',
  'business_owner_verified',false,
  'crew_roles',jsonb_build_object('owner_user_id','7813830016','admin_user_id','413553377'),
  'full_package',jsonb_build_object(
   'version','1.0',
   'framework','Vertical → pains → capability matrix → data model → customer journey → operational workflow → branded landing → automation → proof → independent handover',
   'steps',jsonb_build_array(
    jsonb_build_object('key','vertical','title','Вертикаль','status','done','note','Небольшой рок-бар / hospitality; исходный формат известен из брифа.'),
    jsonb_build_object('key','pains','title','Потребности и боли','status','in_progress','note','Гипотезы: анонсы, гостевые обращения, бронирования и повторные визиты — подтвердить с управляющим и владельцем.'),
    jsonb_build_object('key','capability_matrix','title','Матрица модулей','status','done','note','Сопоставлены существующие crew, landing, CRM, Telegram и community; booking/POS не заявлены как готовые hospitality-модули.'),
    jsonb_build_object('key','data_model','title','Модель данных','status','in_progress','note','Каталожная сущность события согласована с public.cars type=event и JSONB specs; public.rentals — кандидат на reservation row (vehicle_id ссылается на cars, есть metadata/status/payment), но createBooking/finance triggers пока bike-specific; нужен event adapter и atomic capacity lock.'),
    jsonb_build_object('key','customer_journey','title','Путь гостя','status','planned','note','Нужно уточнить путь от анонса до вопроса, резерва и повторного визита.'),
    jsonb_build_object('key','operations','title','Операционный процесс','status','planned','note','Нужны роли ответственных, правила ответа и обработка резервов/изменений.'),
    jsonb_build_object('key','landing','title','Брендированная витрина','status','in_progress','note','В PR реализован отдельный hospitality landing с AI-generated hero-концептом, stage/moto SVG, афишей и lead/Telegram CTA; реальные фото, подтверждённые владельцем факты и preview QA ещё впереди.'),
    jsonb_build_object('key','automation','title','Автоматизация','status','planned','note','Общий Telegram-вход временный; уведомления/бронь не считать внедрёнными до QA.'),
    jsonb_build_object('key','proof','title','Проверка результата','status','planned','note','Нужны подтверждение владельца, реальные сценарии и smoke-тесты.'),
    jsonb_build_object('key','handover','title','Независимая передача','status','planned','note','После согласования — отдельный fork, Supabase, Vercel, bot credentials и доступы.')
   )
  )
 )
)
on conflict (slug) do update set
 name=excluded.name,
 account_type='prospect',
 priority=excluded.priority,
 source_confidence=excluded.source_confidence,
 industry=excluded.industry,
 city=excluded.city,
 contact_name=excluded.contact_name,
 contact_role=excluded.contact_role,
 contact_channel=excluded.contact_channel,
 current_state=excluded.current_state,
 hypothesis=excluded.hypothesis,
 notes=excluded.notes,
 next_action=excluded.next_action,
 owner_user_id=excluded.owner_user_id,
 updated_by='413553377',
 metadata=coalesce(public.partner_crm_accounts.metadata,'{}'::jsonb) || excluded.metadata,
 updated_at=now();

insert into public.partner_crm_activities
(account_id,activity_type,direction,outcome,subject,body,actor_user_id)
select a.id,'system','internal','imported',
 'Bike City добавлен как бизнес-кейс Full Package',
 'Создана карточка researched по внутреннему брифу от 19.12.2026. Crew landing и роли настроены, но это не считается состоявшимся контактом с владельцем или доказательством публичного запуска. Прогресс Full Package хранится в metadata.full_package и отображается в карточке CRM.',
 '413553377'
from public.partner_crm_accounts a
where a.slug='bike-city'
and not exists (
 select 1 from public.partner_crm_activities x
 where x.account_id=a.id and x.subject='Bike City добавлен как бизнес-кейс Full Package'
);

commit;
