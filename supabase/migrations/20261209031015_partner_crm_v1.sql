-- Partner CRM v1
-- Private operational CRM for the confirmed oneSitePlsBot partners.
-- Access is mediated only by server actions after signed Telegram identity
-- resolution and an active partner_crm_members allowlist check.
-- Do not grant anon/authenticated access to these tables.

create table if not exists public.partner_crm_members (
  user_id text primary key references public.users(user_id) on delete cascade,
  member_role text not null check (member_role in ('owner','partner','manager')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.partner_crm_accounts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  account_type text not null default 'prospect' check (account_type in ('prospect','partner','client','vendor')),
  stage text not null default 'researched' check (stage in ('researched','ready','attempted','contacted','replied','qualified','meeting','proposal','won','lost','nurture','not_a_fit','do_not_contact','active_client','partner_active')),
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  source_confidence text not null default 'D' check (source_confidence in ('A','B','C','D','user_confirmed')),
  industry text,
  city text,
  website text,
  contact_name text,
  contact_role text,
  contact_phone text,
  contact_email text,
  contact_channel text,
  source_url text,
  source_checked_at timestamptz,
  current_state text,
  hypothesis text,
  notes text,
  next_action text,
  next_follow_up_at timestamptz,
  owner_user_id text references public.users(user_id) on delete set null,
  created_by text references public.users(user_id) on delete set null,
  updated_by text references public.users(user_id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.partner_crm_activities (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.partner_crm_accounts(id) on delete cascade,
  activity_type text not null check (activity_type in ('call','email','message','meeting','note','system')),
  direction text check (direction in ('outbound','inbound','internal')),
  outcome text,
  subject text not null,
  body text,
  occurred_at timestamptz not null default now(),
  next_follow_up_at timestamptz,
  stage_after text check (stage_after is null or stage_after in ('researched','ready','attempted','contacted','replied','qualified','meeting','proposal','won','lost','nurture','not_a_fit','do_not_contact','active_client','partner_active')),
  actor_user_id text references public.users(user_id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.partner_crm_tasks (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.partner_crm_accounts(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'open' check (status in ('open','done','cancelled')),
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  due_at timestamptz,
  assigned_to_user_id text references public.users(user_id) on delete set null,
  created_by text references public.users(user_id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists partner_crm_accounts_stage_idx on public.partner_crm_accounts(stage);
create index if not exists partner_crm_accounts_followup_idx on public.partner_crm_accounts(next_follow_up_at) where next_follow_up_at is not null;
create index if not exists partner_crm_activities_account_time_idx on public.partner_crm_activities(account_id, occurred_at desc);
create index if not exists partner_crm_tasks_open_due_idx on public.partner_crm_tasks(due_at) where status = 'open';

alter table public.partner_crm_members enable row level security;
alter table public.partner_crm_accounts enable row level security;
alter table public.partner_crm_activities enable row level security;
alter table public.partner_crm_tasks enable row level security;

revoke all on public.partner_crm_members from anon, authenticated;
revoke all on public.partner_crm_accounts from anon, authenticated;
revoke all on public.partner_crm_activities from anon, authenticated;
revoke all on public.partner_crm_tasks from anon, authenticated;

grant select, insert, update, delete on public.partner_crm_members to service_role;
grant select, insert, update, delete on public.partner_crm_accounts to service_role;
grant select, insert, update, delete on public.partner_crm_activities to service_role;
grant select, insert, update, delete on public.partner_crm_tasks to service_role;

-- Seed only confirmed relationships and the ten explicitly researched prospects.
-- "ready" means researched and prepared, never that outreach has been sent.
insert into public.partner_crm_members (user_id, member_role)
select user_id, case when user_id = '413553377' then 'owner' else 'partner' end
from public.users
where user_id in ('413553377','7813830016')
on conflict (user_id) do update set member_role = excluded.member_role, is_active = true, updated_at = now();

insert into public.partner_crm_accounts
(slug,name,account_type,stage,priority,source_confidence,industry,city,website,contact_name,contact_phone,contact_email,contact_channel,source_url,current_state,hypothesis,notes,metadata)
values
('vip-bike','VIP BIKE','client','active_client','high','user_confirmed','Мотопрокат и сервис','Нижний Новгород',null,null,null,null,'Внутренний рабочий контакт','https://v0-car-test.vercel.app/franchize/vip-bike','Действующий production-кейс: прокат, каталог, аренды, команда и операционные процессы.','Надёжность rental analytics, атрибуция операций и корректность начислений.','Единственная компания, подтверждённая как contacted в партнёрском плане. Текущие рабочие отношения; не включать в cold outreach.','{"origin":"dossier_2026-12-09","contact_history":"contacted_confirmed","do_not_cold_pitch":true,"our_landing":"https://v0-car-test.vercel.app/franchize/vip-bike"}'),
('djorudjov-leorus','Djorudjov / LEORUS','partner','partner_active','high','user_confirmed','Партнёрство / event-агентство','Нижний Новгород',null,'Djorudjov / Рустам Оруджов',null,null,'Партнёрский канал','https://v0-car-test.vercel.app/leorus','Полноценный партнёр oneSitePlsBot / SLY13; участвует в продвижении и REELS LEAGUE.','Совместные продажи, тёплые знакомства, передача контекста и развитие LEORUS.','Партнёр, не сотрудник и не подчинённый. /leorus — его собственная страница.','{"origin":"user_confirmed_context","public_page":"/leorus","our_landing":"https://v0-car-test.vercel.app/leorus"}'),
('moto-selection','Moto.selection','prospect','ready','high','A','Мотобизнес / подбор и сервис','Нижний Новгород','https://moto-selection.ru','Роман Лосев','+7 (987) 557-04-44','moto-selection@yandex.ru','Звонок','https://moto-selection.ru','Есть сайт и несколько направлений: обучение, подбор, эвакуация, аренда, ТО, хранение, детейлинг.','Единая обработка обращений по направлениям, запись, контроль следующего шага и повторные обращения.','Контакт и детали взяты из dossier snapshot 2026-12-09; перепроверить перед касанием.','{"outreach_channel":"call","demo_url":"https://v0-car-test.vercel.app/moto-selection"}'),
('motoprokat1-spb','МотоПрокат №1 — Санкт-Петербург','prospect','ready','high','A','Мотопрокат','Санкт-Петербург','https://motoprokat1.ru',null,'+7 (921) 884-66-60',null,'Звонок / Telegram @motorent1','https://motoprokat1.ru','Есть онлайн-бронирование, предоплата, каталог, доставка и сервис.','Операционный контур после брони: договор, залог, выдача/возврат, состояние и обслуживание парка.','Не путать с одноимёнными компаниями в других городах. Контакты перепроверить.','{"outreach_channel":"call","demo_url":"https://v0-car-test.vercel.app/motoprokat1"}'),
('enduro-gorkiy','Эндуро Горький','prospect','researched','high','B','Прокат эндуро','Нижний Новгород',null,null,'+7 (903) 060-00-56',null,'Звонок','https://yandex.ru/maps/','Прокат эндуро, инструкторы, подарочные сертификаты и несколько каналов бронирования.','Каталог доступной техники, запись на слот/маршрут, сертификаты, инструктаж и статусы брони.','Телефон найден в картографических источниках; проверить актуальность и принадлежность.','{"outreach_channel":"call","our_demo_landing":"https://v0-car-test.vercel.app/motoprokat1"}'),
('motoprokat52','Мотопрокат52','prospect','researched','medium','B','Прокат мотоциклов и питбайков','Нижний Новгород',null,null,'+7 (929) 039-39-08',null,'Звонок','https://mestam.info/','Прокат мотоциклов и питбайков; адрес из открытого каталога требует сверки.','Каталог, расписание и доступность техники, залог, договор, выдача/возврат и повторные обращения.','Контакт из каталога организаций; подтвердить до звонка.','{"outreach_channel":"call","address_hint":"ул. Зайцева, 29 к5/11"}'),
('kvadro-n','Квадро Н','prospect','ready','medium','A','Прокат квадроциклов','Нижегородская область','https://kvadro-n.ru',null,'+7 (831) 291-37-09','info@kvadro-n.ru','Звонок','https://kvadro-n.ru','Есть сайт, маршруты, цены, сертификаты и форма записи.','Доступность техники, расписание маршрутов, групповые брони, предоплата, сертификаты и документы.','Перед поездкой проверить точный адрес и актуальность контактов.','{"outreach_channel":"call","additional_phone":"+7 (952) 457-61-79"}'),
('mama-ya-na-moto','Мама Я на Мото!','prospect','ready','high','A','Электромото-прокат','Москва','https://mamayanamoto.ru',null,'+7 (901) 734-30-06','mamayanamoto@gmail.com','Email','https://mamayanamoto.ru','Есть сайт, тарифы, залог, форма заявки и бронирование по телефону/мессенджерам.','Актуальная доступность байков, синхронизация каналов, расписание доставок, договоры и залоги.','Персонализировать письмо; не утверждать, что текущие процессы неудобны.','{"outreach_channel":"email"}'),
('snegoprokat','Snegoprokat / Клуб драйва','prospect','ready','medium','A','Снегоходный прокат','Нижний Новгород','https://nn.snegoprokat.ru',null,'+7 (923) 433-07-40',null,'Форма на сайте / телефон','https://nn.snegoprokat.ru','Есть онлайн-выбор поездки, предоплата, сертификаты и расписание.','Загрузка парка и инструкторов, групповые брони, переносы и сезонная аналитика.','Проверить, кто принимает решение и является ли это сетью/франшизой.','{"outreach_channel":"email","address_hint":"Октябрьская, 33"}'),
('snowmobile-nn','Snowmobile-NN','prospect','ready','medium','A','Снегоходный прокат','Нижний Новгород','https://snowmobile-nn.ru',null,'+7 910 876-28-58',null,'Форма на сайте / телефон','https://snowmobile-nn.ru','Есть тарифы, маршруты, сертификаты и бронирование с предоплатой.','Погодные переносы, доступность каждой единицы, групповые слоты и сезонная логика сертификатов.','Контакт из dossier snapshot; перепроверить перед отправкой.','{"outreach_channel":"email"}'),
('renta-car-nn','Рента-Кар','prospect','ready','medium','A','Прокат автомобилей','Нижний Новгород','https://renta-car.su',null,'+7 (903) 053-60-00','d4136879@yandex.ru','Email','https://renta-car.su','Есть автокаталог, тарифы, залоги, условия, документы и онлайн-заявка.','Доступность авто, выдача/возврат, пробег, повреждения, залог, документы и история арендатора.','Внутренний demo crew renta-car не означает связь или интеграцию с компанией.','{"outreach_channel":"email","additional_phone":"+7 (960) 185-54-18","address_hint":"Волжская набережная, 17","demo_crew_is_not_client":true}'),
('aktivmoto','AktivMoto','prospect','ready','medium','A','Мотобизнес / прокат','Нижний Новгород','https://nnov.aktivmoto.ru',null,'8 (923) 673-88-29','info@aktivmoto.ru','Email / форма','https://nnov.aktivmoto.ru','Есть сайт, запись на катания, сертификаты и онлайн-вопросы.','Запись на слоты, инструкторы, парк, сертификаты, группы и повторные клиенты.','Персонализировать первое письмо.','{"outreach_channel":"email"}')
on conflict (slug) do nothing;

insert into public.partner_crm_activities
(account_id,activity_type,direction,outcome,subject,body,actor_user_id)
select id,'system','internal','confirmed','Импорт подтверждённого контекста','В партнёрском плане зафиксировано: это действующий клиентский / production-кейс и единственная компания, подтверждённая как contacted. Не отправлять как холодный лид.','413553377'
from public.partner_crm_accounts where slug='vip-bike'
and not exists (select 1 from public.partner_crm_activities a where a.account_id=partner_crm_accounts.id and a.subject='Импорт подтверждённого контекста');
