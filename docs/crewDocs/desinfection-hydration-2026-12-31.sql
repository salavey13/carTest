-- docs/crewDocs/desinfection-hydration-2026-12-31.sql
-- CHISTO / desinfection — production hydration, VIP_BIKE metadata-quality pattern.
-- Owner requested by operator: users.user_id = 413553377.
-- Repeatable: unique slug + stable service IDs + ON CONFLICT upserts.
-- Scope: crew, active owner membership, three consultation-only service rows,
-- canonical franchize metadata. Existing unrelated users/crews are untouched.
-- No contract defaults, bank data, price, staff roster, certifications, schedule,
-- address, phone, or payment method are invented.
-- daily_price=0 and service-specific Storage image URLs satisfy legacy public.cars constraints;
-- rent_price_label controls the visible price text. No real quote is stored.
-- Existing logo, custom Telegram contact URLs and explicit calculator rates survive replay.
-- Existing owner mismatch aborts; transfer ownership separately and explicitly.
-- 2027-01-01 fix: DO block opened with single "$" → syntax error 42601; now proper "$$"
-- dollar quoting. Light palette realigned to the shipped toxic.css skin
-- (#EEEEE3/#FFFEF4/#4B5A00/#171B10/#505746/#C8CCB5). Header menu dropped the dead
-- "Контакты" → /desinfection#contacts link (landing has no #contacts id; real ids:
-- top/services/process/business/faq). Metadata version bumped to toxic-v3.

begin;

-- Serialize hydration for this crew only.
select pg_advisory_xact_lock(hashtextextended('oneSitePls:crew:desinfection', 0));

do $$
begin
  if not exists (select 1 from public.users where user_id = '413553377') then
    raise exception 'Owner user 413553377 does not exist; refusing crew hydration';
  end if;

  -- Ownership transfer must be explicit, never an upsert side effect.
  if exists (select 1 from public.crews where slug = 'desinfection' and owner_id is distinct from '413553377') then
    raise exception 'Desinfection crew already has a different owner; refusing automatic transfer';
  end if;

  if exists (
    select 1
    from public.cars ca
    left join public.crews existing_crew on existing_crew.id = ca.crew_id
    where ca.id in (
      'desinfection-svc-insects',
      'desinfection-svc-rodents',
      'desinfection-svc-sanitation'
    )
      and (existing_crew.slug is distinct from 'desinfection')
  ) then
    raise exception 'A reserved desinfection service ID is already used by another crew; refusing to reassign it';
  end if;
end
$$;

insert into public.crews (
  name, description, logo_url, owner_id, slug, hq_location, metadata, created_at, updated_at
)
values (
  'ЧИСТО.',
  'Санитарные услуги в Нижнем Новгороде: обращения по насекомым, грызунам и дезинфекции помещений. Состав, метод, стоимость и время согласуются после уточнения объекта и задачи.',
  null,
  '413553377',
  'desinfection',
  'Нижний Новгород',
  jsonb_build_object(
    'slug', 'desinfection',
    'is_provider', true,
    'provider_type', 'sanitary_services',
    'contacts', jsonb_build_object(
      'city', 'Нижний Новгород',
      'telegram', 'oneBikePlsBot',
      'telegramBotUsername', 'oneBikePlsBot',
      'telegramMiniAppUrl', 'https://t.me/oneBikePlsBot/desinfection',
      'telegramShareUrl', 'https://t.me/oneBikePlsBot/desinfection'
    ),
    'franchize', $desinfection_franchize${
  "version": "2027-01-01-desinfection-toxic-v3",
  "enabled": true,
  "slug": "desinfection",
  "ui": {
    "showCreateButton": false
  },
  "branding": {
    "name": "ЧИСТО.",
    "shortName": "ЧИСТО.",
    "tagline": "Санитарные услуги для частных и коммерческих объектов · Нижний Новгород",
    "heroImageUrl": "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/desinfection/hero.png",
    "centerLogoInHeader": false
  },
  "theme": {
    "mode": "auto",
    "isAuto": true,
    "displayName": "ЧИСТО. — Toxic Clean / Acid Olive",
    "palette": {
      "bgBase": "#0B0E0B",
      "bgCard": "#151A12",
      "accentMain": "#D8FF00",
      "accentMainHover": "#E5FF5A",
      "textPrimary": "#F2F4E8",
      "textSecondary": "#A9AE9D",
      "borderSoft": "#343C24"
    },
    "palettes": {
      "dark": {
        "bgBase": "#0B0E0B",
        "bgCard": "#151A12",
        "accentMain": "#D8FF00",
        "accentMainHover": "#E5FF5A",
        "textPrimary": "#F2F4E8",
        "textSecondary": "#A9AE9D",
        "borderSoft": "#343C24"
      },
      "light": {
        "bgBase": "#EEEEE3",
        "bgCard": "#FFFEF4",
        "accentMain": "#4B5A00",
        "accentMainHover": "#2E3B00",
        "textPrimary": "#171B10",
        "textSecondary": "#505746",
        "borderSoft": "#C8CCB5"
      }
    },
    "radius": {
      "card": 12,
      "button": 999,
      "pill": 999,
      "sm": 10,
      "md": 14,
      "lg": 16,
      "hero": 24
    },
    "spacing": {
      "section": 24,
      "card": 16,
      "stackSm": 12,
      "stackMd": 16,
      "stackLg": 24
    },
    "effects": {
      "accentGlow": true,
      "cardLift": true
    }
  },
  "header": {
    "showBackButton": false,
    "title": "ЧИСТО.",
    "subtitle": "Санитарные услуги · Нижний Новгород",
    "logoHref": "/desinfection",
    "menuLinks": [
      {
        "label": "Услуги",
        "href": "/desinfection#services"
      },
      {
        "label": "Насекомые",
        "href": "/desinfection/services/insects"
      },
      {
        "label": "Грызуны",
        "href": "/desinfection/services/rodents"
      },
      {
        "label": "Дезинфекция",
        "href": "/desinfection/services/sanitation"
      },
      {
        "label": "Как это работает",
        "href": "/desinfection#process"
      },
      {
        "label": "Для бизнеса",
        "href": "/desinfection#business"
      },
      {
        "label": "FAQ",
        "href": "/desinfection#faq"
      }
    ],
    "quickActions": [
      {
        "label": "Выбрать услугу",
        "href": "/desinfection#services",
        "icon": "FaShieldAlt"
      }
    ]
  },
  "footer": {
    "columns": [
      {
        "title": "ЧИСТО.",
        "items": [
          {
            "type": "text",
            "value": "Насекомые, грызуны и дезинфекция помещений. Стоимость и дата подтверждаются после уточнения задачи."
          }
        ]
      },
      {
        "title": "НАПРАВЛЕНИЯ",
        "items": [
          {
            "type": "link",
            "label": "Насекомые",
            "href": "/desinfection/services/insects"
          },
          {
            "type": "link",
            "label": "Грызуны",
            "href": "/desinfection/services/rodents"
          },
          {
            "type": "link",
            "label": "Дезинфекция",
            "href": "/desinfection/services/sanitation"
          },
          {
            "type": "link",
            "label": "Для бизнеса",
            "href": "/desinfection#business"
          }
        ]
      },
      {
        "title": "СВЯЗЬ",
        "items": [
          {
            "type": "external",
            "label": "Telegram-бот",
            "href": "https://t.me/oneBikePlsBot",
            "icon": "FaTelegram"
          }
        ]
      }
    ],
    "copyrightTemplate": "© {{year}} ЧИСТО. · Нижний Новгород",
    "poweredBy": {
      "label": "oneSitePls",
      "href": "https://t.me/oneSitePlsBot",
      "signature": "@SALAVEY13"
    }
  },
  "about": {
    "heroTitle": "Проблема есть. Понятное решение — тоже.",
    "heroSubtitle": "Насекомые, грызуны и дезинфекция помещений в Нижнем Новгороде. Сначала уточняем задачу и объём — затем согласуем метод, стоимость и дату.",
    "features": [
      "Обработка от насекомых",
      "Работа с обращениями о грызунах",
      "Дезинфекция помещений",
      "Частные и коммерческие объекты"
    ],
    "faq": [
      {
        "q": "Сколько стоит обработка?",
        "a": "Стоимость зависит от типа помещения, площади и задачи. Точную цену нужно согласовать со специалистом до начала работ."
      },
      {
        "q": "Как быстро можно записаться?",
        "a": "Дата в заявке — пожелание. Доступность и время визита подтверждаются оператором отдельно."
      },
      {
        "q": "Что нужно подготовить?",
        "a": "Опишите задачу, тип помещения, примерную площадь и район. Дополнительные требования к подготовке уточняет специалист."
      },
      {
        "q": "Какие документы и средства используются?",
        "a": "Запросите у специалиста сведения о средствах, регламентах и документах для конкретной обработки."
      },
      {
        "q": "Есть ли гарантия?",
        "a": "Условия гарантии и повторной обработки согласовываются письменно до начала работ."
      },
      {
        "q": "Можно ли обслуживать организацию регулярно?",
        "a": "Регулярное обслуживание обсуждается отдельно после подтверждения оператором доступности такой услуги."
      }
    ]
  },
  "contacts": {
    "city": "Нижний Новгород",
    "serviceArea": "Нижний Новгород",
    "telegram": "oneBikePlsBot",
    "telegramBotUsername": "oneBikePlsBot",
    "telegramMiniAppUrl": "https://t.me/oneBikePlsBot/desinfection",
    "telegramShareUrl": "https://t.me/oneBikePlsBot/desinfection"
  },
  "cta": {
    "title": "Проблема есть?",
    "description": "Выберите направление и опишите ситуацию. Стоимость, метод обработки и время согласуются после уточнения объекта и объёма работ.",
    "buttonLabel": "Обсудить задачу",
    "buttonHref": "https://t.me/oneBikePlsBot/desinfection"
  },
  "contentBlocks": {
    "aboutCapabilities": [
      {
        "title": "Насекомые",
        "text": "Тараканы, клопы и другие насекомые? Опишите, где вы их заметили и какие помещения затронуты — специалист поможет определить следующий шаг.",
        "icon": "bug"
      },
      {
        "title": "Грызуны",
        "text": "Следы грызунов требуют оценки объекта и зон активности. Расскажите, где заметили признаки присутствия и какие помещения затронуты.",
        "icon": "shield"
      },
      {
        "title": "Дезинфекция",
        "text": "Дезинфекция помещений с учётом назначения объекта и вашей задачи. Состав и применимость обработки предварительно согласуем.",
        "icon": "spray-can"
      }
    ],
    "aboutWorkSteps": [
      {
        "title": "Опишите ситуацию",
        "text": "Выберите услугу, укажите тип помещения и район."
      },
      {
        "title": "Согласуйте условия",
        "text": "Уточните задачу, объём работ и стоимость до начала работ."
      },
      {
        "title": "Выберите удобную дату",
        "text": "Дата в заявке — пожелание. Время визита подтверждается отдельно."
      }
    ],
    "serviceModel": "consultation",
    "serviceDisclaimer": "Заявка не является подтверждённой записью или гарантией доступности."
  },
  "landing": {
    "template": "crew-public-v1",
    "sections": [
      {
        "type": "hero",
        "enabled": true,
        "variant": "cinematic",
        "eyebrow": "☣ Нижний Новгород / операция ЧИСТО",
        "title": "Проблема есть. Понятное решение — тоже.",
        "subtitle": "Насекомые, грызуны и дезинфекция помещений в Нижнем Новгороде. Сначала уточняем задачу и объём — затем согласуем метод, стоимость и дату.",
        "heroImage": "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/desinfection/hero.png",
        "heroImageAlt": "Концептуальная иллюстрация санитарного оператора"
      },
      {
        "type": "story",
        "enabled": true,
        "eyebrow": "ПОНЯТНЫЙ ПЛАН",
        "title": "От ситуации к согласованному решению",
        "subtitle": "Сначала специалист уточняет тип объекта, признаки проблемы и площадь. Объём, применимый метод, стоимость и дату подтверждают до начала работ."
      },
      {
        "type": "capabilities",
        "enabled": true,
        "eyebrow": "НАПРАВЛЕНИЯ",
        "title": "Три направления помощи",
        "subtitle": "Насекомые, грызуны и дезинфекция помещений."
      },
      {
        "type": "process",
        "enabled": true,
        "eyebrow": "КАК ЭТО РАБОТАЕТ",
        "title": "Три понятных шага",
        "subtitle": "Заявка фиксирует пожелания; доступность, метод и условия подтверждаются отдельно."
      },
      {
        "type": "services",
        "enabled": true,
        "eyebrow": "УСЛУГИ",
        "title": "Что вас беспокоит?",
        "subtitle": "Выберите направление. Стоимость и состав работ согласуются после уточнения.",
        "limit": 3
      },
      {
        "type": "faq",
        "enabled": true,
        "eyebrow": "ВОПРОСЫ И ОТВЕТЫ",
        "title": "Вопросы до выезда"
      },
      {
        "type": "contacts",
        "enabled": true,
        "eyebrow": "КОНТАКТЫ",
        "title": "ЧИСТО. · Нижний Новгород",
        "subtitle": "Свяжитесь через Telegram-бота или оставьте заявку на сайте. Телефон и график работы уточняются."
      },
      {
        "type": "cta",
        "enabled": true,
        "eyebrow": "ПЕРВЫЙ ШАГ",
        "title": "Проблема есть?",
        "subtitle": "Опишите ситуацию — специалист уточнит детали и согласует следующий шаг.",
        "buttonLabel": "Обсудить задачу"
      }
    ]
  },
  "catalog": {
    "groupOrder": [
      "Насекомые",
      "Грызуны",
      "Дезинфекция"
    ],
    "quickLinks": [
      "Насекомые",
      "Грызуны",
      "Дезинфекция"
    ],
    "showTwoColumnsMobile": false,
    "useModalDetails": true,
    "adCards": [],
    "promoBanners": [],
    "floatingCart": {
      "showOn": [],
      "showScrollTopButton": true
    },
    "consultationOnly": true,
    "showPrices": false
  },
  "order": {
    "enabled": false,
    "mode": "consultation",
    "defaultMode": "consultation",
    "allowPromo": false,
    "paymentOptions": [],
    "deliveryModes": [],
    "requiresOperatorConfirmation": true,
    "consentText": "Соглашаюсь на обработку персональных данных для ответа на обращение."
  }
}$desinfection_franchize$::jsonb
  ),
  now(), now()
)
on conflict (slug) do update
set
  name = excluded.name,
  description = excluded.description,
  logo_url = coalesce(public.crews.logo_url, excluded.logo_url),
  owner_id = excluded.owner_id,
  hq_location = excluded.hq_location,
  -- Preserve custom contact keys and URLs on reruns; refresh managed defaults.
  metadata = coalesce(public.crews.metadata, '{}'::jsonb)
    || (excluded.metadata - 'franchize' - 'contacts')
    || jsonb_build_object(
      'contacts', coalesce(excluded.metadata->'contacts', '{}'::jsonb) || coalesce(public.crews.metadata->'contacts', '{}'::jsonb),
      'franchize', coalesce(public.crews.metadata->'franchize', '{}'::jsonb)
        || coalesce(excluded.metadata->'franchize', '{}'::jsonb)
        || jsonb_build_object('contacts', coalesce(excluded.metadata->'franchize'->'contacts', '{}'::jsonb)
          || coalesce(public.crews.metadata->'franchize'->'contacts', '{}'::jsonb))
    ),
  updated_at = now();

-- Operator 413553377 is the active crew owner, and also the crew.owner_id.
insert into public.crew_members (crew_id, user_id, role, membership_status, live_status)
select c.id, '413553377', 'owner', 'active', 'offline'
from public.crews c
where c.slug = 'desinfection'
on conflict (crew_id, user_id) do update
set role = 'owner',
    membership_status = 'active'; -- Preserve current presence on replay.

-- Service catalogue: consultation first, no fake price or instant-booking promise.
insert into public.cars (
  id, make, model, description, image_url, daily_price, rent_link, type,
  specs, owner_id, crew_id, availability_rules, is_test_result, quantity
)
select
  s.id,
  'ЧИСТО.',
  s.title,
  s.details,
  s.image_url,
  0,
  '/franchize/desinfection?mode=service&vehicle=' || s.id,
  'service',
  jsonb_build_object(
    'service', true,
    'subtype', 'service',
    'service_code', s.code,
    'subtitle', s.summary,
    'details', s.details,
    'preparation', s.preparation,
    'booking_mode', 'consultation',
    'booking_enabled', false,
    'rent_price_label', 'Стоимость после оценки'
  ),
  '413553377',
  c.id,
  jsonb_build_object('mode', 'consultation', 'requires_operator_confirmation', true),
  false,
  1
from public.crews c
cross join (
  values
    (
      'desinfection-svc-insects',
      'insects',
      'Насекомые',
      'Тараканы, клопы и другие насекомые? Опишите, где вы их заметили и какие помещения затронуты — специалист поможет определить следующий шаг.',
      'Укажите вид насекомых, тип помещения, примерную площадь и места обнаружения. Специалист уточнит масштаб проблемы, возможный метод обработки, стоимость и условия до начала работ.',
      'Тип помещения, примерная площадь, где замечены насекомые и как давно появилась проблема.',
      'https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/desinfection/svc-insects.png'
    ),
    (
      'desinfection-svc-rodents',
      'rodents',
      'Грызуны',
      'Следы грызунов требуют оценки объекта и зон активности. Расскажите, где заметили признаки присутствия и какие помещения затронуты.',
      'Опишите тип объекта, следы или места активности, примерную площадь и доступ к помещениям. По этим данным специалист оценит объём работ и согласует возможный подход.',
      'Тип объекта, площадь, признаки присутствия грызунов и доступ к затронутым зонам.',
      'https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/desinfection/svc-rodents.png'
    ),
    (
      'desinfection-svc-sanitation',
      'sanitation',
      'Дезинфекция',
      'Дезинфекция помещений с учётом назначения объекта и вашей задачи. Состав и применимость обработки предварительно согласуем.',
      'Укажите назначение помещения, площадь, причину обращения и особенности объекта. Специалист уточнит, какие работы уместны, какие условия потребуется соблюсти и как согласовать дату.',
      'Назначение помещения, площадь, причина обращения и желаемые сроки.',
      'https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/desinfection/svc-sanitation.png'
    )
) as s(id, code, title, summary, details, preparation, image_url)
where c.slug = 'desinfection'
on conflict (id) do update
set
  crew_id = excluded.crew_id,
  make = excluded.make,
  model = excluded.model,
  description = excluded.description,
  image_url = excluded.image_url,
  daily_price = 0,
  rent_link = excluded.rent_link,
  type = 'service',
  specs = (
    coalesce(public.cars.specs, '{}'::jsonb)
    || (excluded.specs - 'price_per_m2_rub' - 'minimum_price_rub')
    || jsonb_strip_nulls(jsonb_build_object(
      'price_per_m2_rub', public.cars.specs->'price_per_m2_rub',
      'minimum_price_rub', public.cars.specs->'minimum_price_rub'
    ))
  ),
  owner_id = '413553377',
  availability_rules = excluded.availability_rules,
  is_test_result = false,
  quantity = 1;

-- Fail closed if the final ownership/catalogue shape differs from the intent.
do $$
declare
  v_crew_id uuid;
  v_services integer;
begin
  select id into v_crew_id from public.crews where slug = 'desinfection';
  if v_crew_id is null then
    raise exception 'Desinfection crew was not created';
  end if;

  if (select owner_id from public.crews where id = v_crew_id) <> '413553377' then
    raise exception 'Desinfection owner_id does not match requested owner';
  end if;

  if not exists (
    select 1 from public.crew_members
    where crew_id = v_crew_id
      and user_id = '413553377'
      and role = 'owner'
      and membership_status = 'active'
  ) then
    raise exception 'Requested owner membership was not activated';
  end if;

  select count(*) into v_services
  from public.cars
  where crew_id = v_crew_id
    and type = 'service'
    and id in (
      'desinfection-svc-insects',
      'desinfection-svc-rodents',
      'desinfection-svc-sanitation'
    );

  if v_services <> 3 then
    raise exception 'Expected 3 consultation service rows, found %', v_services;
  end if;

  if (select count(distinct specs->>'service_code') from public.cars
      where crew_id = v_crew_id and id in ('desinfection-svc-insects','desinfection-svc-rodents','desinfection-svc-sanitation')
        and specs->>'service_code' in ('insects','rodents','sanitation')) <> 3 then
    raise exception 'Expected three distinct canonical service codes';
  end if;

  if (select metadata->'franchize'->'order'->>'enabled' from public.crews where id = v_crew_id) is distinct from 'false'
     or (select metadata->'franchize'->'order'->>'requiresOperatorConfirmation' from public.crews where id = v_crew_id) is distinct from 'true'
     or (select metadata->'franchize'->'catalog'->>'showPrices' from public.crews where id = v_crew_id) is distinct from 'false' then
    raise exception 'Crew consultation/payment guard is missing';
  end if;

  if exists (
    select 1 from public.cars
    where crew_id = v_crew_id
      and id in ('desinfection-svc-insects','desinfection-svc-rodents','desinfection-svc-sanitation')
      and (
        specs->>'booking_enabled' is distinct from 'false'
        or specs->>'booking_mode' is distinct from 'consultation'
        or availability_rules->>'requires_operator_confirmation' is distinct from 'true'
        or availability_rules->>'mode' is distinct from 'consultation'
        or nullif(trim(specs->>'rent_price_label'),'') is null
        or daily_price is distinct from 0
      )
  ) then
    raise exception 'Consultation-only service guard is missing';
  end if;
end
$$;

commit;

-- Post-commit verification:
select c.id, c.slug, c.name, c.owner_id, c.hq_location,
       c.metadata->'franchize'->>'version' as metadata_version,
       c.metadata->'franchize'->'theme'->>'mode' as theme_mode,
       c.metadata->'franchize'->'contacts' as contacts
from public.crews c
where c.slug = 'desinfection';

select cm.user_id, cm.role, cm.membership_status, cm.live_status
from public.crew_members cm
join public.crews c on c.id = cm.crew_id
where c.slug = 'desinfection'
order by cm.role, cm.user_id;

select id, model, type, daily_price, owner_id,
       specs->>'service_code' as service_code,
       specs->>'booking_mode' as booking_mode,
       specs->>'booking_enabled' as booking_enabled,
       specs->>'rent_price_label' as public_price_label,
       specs->>'price_per_m2_rub' as price_per_m2_rub,
       specs->>'minimum_price_rub' as minimum_price_rub
from public.cars
where crew_id = (select id from public.crews where slug = 'desinfection')
order by id;
