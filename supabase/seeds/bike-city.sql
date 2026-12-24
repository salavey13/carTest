-- Bike City crew bootstrap; idempotent and preserves unrelated metadata.
-- Platform crew owner: Djorudjov (7813830016); Pavel (413553377) is admin.
-- Crew ownership is an operational role and does not assert legal ownership of the bar.
begin;
insert into public.crews (name,description,logo_url,owner_id,slug,hq_location,metadata,created_at,updated_at)
values (
 'Bike City',
 'Небольшой рок-бар на Большой Покровской в Нижнем Новгороде. Музыка, мотоциклетный характер и встречи в центре города.',
 'https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/bike-city/bike-city-logo.png','7813830016','bike-city',
 'Большая Покровская, 20, Нижний Новгород, Россия',
 jsonb_build_object('franchize',jsonb_build_object(
  'enabled',true,'slug','bike-city','version','2026-12-19-bike-city-v1',
  'branding',jsonb_build_object('name','BIKE CITY','shortName','BIKE CITY','tagline','Рок. Мото. Свои люди.','logoUrl','https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/bike-city/bike-city-logo.png'),
  'theme',jsonb_build_object(
   'mode','auto','isAuto',true,
   'palette',jsonb_build_object('bgBase','#111012','bgCard','#1D191B','accentMain','#F04438','accentMainHover','#FF6A4F','borderSoft','#49363A','textPrimary','#FFF8F2','textSecondary','#C9B9B5'),
   'palettes',jsonb_build_object(
    'dark',jsonb_build_object('bgBase','#111012','bgCard','#1D191B','accentMain','#F04438','accentMainHover','#FF6A4F','borderSoft','#49363A','textPrimary','#FFF8F2','textSecondary','#C9B9B5'),
    'light',jsonb_build_object('bgBase','#F6F1ED','bgCard','#FFFFFF','accentMain','#B92D27','accentMainHover','#D94335','borderSoft','#E4D6D0','textPrimary','#211A19','textSecondary','#6D5B56')
   )
  ),
  'header',jsonb_build_object('title','BIKE CITY','subtitle','Рок-бар на Большой Покровской','logoUrl','https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/bike-city/bike-city-logo.png','logoHref','/franchize/bike-city/landing',
   'menuLinks',jsonb_build_array(
    jsonb_build_object('href','/franchize/bike-city/landing#technology','label','О месте'),
    jsonb_build_object('href','/franchize/bike-city/landing#capabilities','label','Атмосфера'),
    jsonb_build_object('href','/franchize/bike-city/landing#faq','label','Вопросы'),
    jsonb_build_object('href','/franchize/bike-city/landing#contacts','label','Контакты'),
    jsonb_build_object('href','/franchize/bike-city/qr','label','Проверка билетов','roles',jsonb_build_array('owner','member','admin'))
   )
  ),
  'landing',jsonb_build_object('template','crew-public-v1','sections',jsonb_build_array(
   jsonb_build_object('type','hero','enabled',true,'variant','cinematic','eyebrow','НИЖНИЙ НОВГОРОД · БОЛЬШАЯ ПОКРОВСКАЯ, 20','title','BIKE CITY — рок звучит ближе','subtitle','Небольшой рок-бар в центре города. Мотоциклетный характер, музыка и место для своих.','backgroundImage','/images/bike-city/bike-city-hero.svg','backgroundImageAlt','Авторская концептуальная иллюстрация Bike City — не фотография заведения.'),
   jsonb_build_object('type','story','enabled',true,'eyebrow','НЕ ПРОЕЗЖАЙ МИМО','title','Место с характером','subtitle','Камерный рок-бар на Большой Покровской. Здесь важны музыка, атмосфера и люди, с которыми хочется задержаться.'),
   jsonb_build_object('type','capabilities','enabled',true,'eyebrow','ФОРМАТ BIKE CITY','title','Что формирует атмосферу','subtitle','Собираем первые детали заведения и программу событий. Никаких придуманных меню, расписаний или обещаний.'),
   jsonb_build_object('type','process','enabled',true,'eyebrow','ПЛАНИРУЕШЬ ЗАЙТИ?','title','Как узнать, что происходит','subtitle','Напиши нам — уточним актуальную программу и детали визита.'),
   jsonb_build_object('type','community','enabled',true,'eyebrow','НОВОСТИ И СОБЫТИЯ','title','Следи за первыми анонсами','subtitle','Новогодняя встреча планируется. Дата, программа и условия участия будут опубликованы после подтверждения.'),
   jsonb_build_object('type','faq','enabled',true,'eyebrow','ПЕРЕД ВИЗИТОМ','title','Коротко о Bike City','items',jsonb_build_array(
    jsonb_build_object('question','Где находится Bike City?','answer','Адрес из брифа управляющего: Большая Покровская, 20, Нижний Новгород. Точный вход и ориентир добавим после подтверждения.'),
    jsonb_build_object('question','Что это за место?','answer','Небольшой рок-бар. Подробности о музыке, меню и формате вечеров уточняются.'),
    jsonb_build_object('question','Когда ближайшее событие?','answer','Планируется новогодняя встреча. Дату, время и программу опубликуем отдельно.'),
    jsonb_build_object('question','Как уточнить детали визита?','answer','Напишите команде через Telegram.')
   )),
   jsonb_build_object('type','contacts','enabled',true,'eyebrow','НАЙДИ НАС В ЦЕНТРЕ','title','Bike City · Нижний Новгород','subtitle','Большая Покровская, 20. Перед поездкой уточните актуальную программу и детали входа.'),
   jsonb_build_object('type','cta','enabled',true,'eyebrow','НА СВЯЗИ','title','Увидимся в Bike City?','subtitle','Напиши нам — расскажем о ближайших событиях и уточним детали визита.','buttonLabel','Написать в Telegram')
  )),
  'about',jsonb_build_object('heroTitle','Небольшой рок-бар. Большой характер.','capabilities',jsonb_build_array(
   jsonb_build_object('title','Рок-бар','text','Камерное пространство с музыкальным характером в центре Нижнего Новгорода.','icon','music'),
   jsonb_build_object('title','Мотоциклетная атмосфера','text','Мотоцикл станет частью визуального образа и пространства заведения; фотографии после установки добавим отдельно.','icon','bike'),
   jsonb_build_object('title','Встречи и события','text','Первая заявленная встреча — новогодняя. Программа и условия участия пока уточняются.','icon','calendar-days')
  ),'workSteps',jsonb_build_array(
   jsonb_build_object('title','Посмотри анонс','text','Проверь дату, время и программу ближайшего вечера.'),
   jsonb_build_object('title','Уточни детали','text','Напиши команде, если нужно узнать о месте, входе или свободных местах.'),
   jsonb_build_object('title','Приходи','text','Доберись до Большой Покровской, 20 после подтверждения даты и времени.')
  )),
  'contacts',jsonb_build_object('address','Большая Покровская, 20, Нижний Новгород','telegram','oneBikePlsBot','telegramBotUsername','oneBikePlsBot'),
  'footer',jsonb_build_object('socialLinks',jsonb_build_array(jsonb_build_object('href','https://t.me/oneBikePlsBot','label','Telegram'))),
  'cta',jsonb_build_object('title','Увидимся в Bike City?','description','Напиши нам — расскажем о ближайших событиях и уточним детали визита.','buttonLabel','Написать в Telegram','buttonHref','https://t.me/oneBikePlsBot/app?startapp=crew_bike-city'),
  'contentBlocks',jsonb_build_object(
   'aboutCapabilities',jsonb_build_array(
    jsonb_build_object('title','Рок-бар','text','Камерное пространство с музыкальным характером в центре Нижнего Новгорода.','icon','music'),
    jsonb_build_object('title','Мотоциклетная атмосфера','text','Мотоцикл станет частью визуального образа и пространства заведения; фотографии после установки добавим отдельно.','icon','bike'),
    jsonb_build_object('title','Встречи и события','text','Первая заявленная встреча — новогодняя. Программа и условия участия пока уточняются.','icon','calendar-days')
   ),
   'aboutWorkSteps',jsonb_build_array(
    jsonb_build_object('title','Посмотри анонс','text','Проверь дату, время и программу ближайшего вечера.'),
    jsonb_build_object('title','Уточни детали','text','Напиши команде, если нужно узнать о месте, входе или свободных местах.'),
    jsonb_build_object('title','Приходи','text','Доберись до Большой Покровской, 20 после подтверждения даты и времени.')
   )
  )
 )),
 now(),now()
)
on conflict (slug) do update set
 name=excluded.name,description=excluded.description,logo_url=excluded.logo_url,owner_id=excluded.owner_id,hq_location=excluded.hq_location,
 metadata=jsonb_set(coalesce(public.crews.metadata,'{}'::jsonb),'{franchize}',coalesce(public.crews.metadata->'franchize','{}'::jsonb)||(excluded.metadata->'franchize'),true),
 updated_at=now();

insert into public.crew_members (crew_id,user_id,role,membership_status,joined_at)
select id,'7813830016','owner','active',now() from public.crews where slug='bike-city'
on conflict (crew_id,user_id) do update set role='owner',membership_status='active';

insert into public.crew_members (crew_id,user_id,role,membership_status,joined_at)
select id,'413553377','admin','active',now() from public.crews where slug='bike-city'
on conflict (crew_id,user_id) do update set role='admin',membership_status='active';
commit;
