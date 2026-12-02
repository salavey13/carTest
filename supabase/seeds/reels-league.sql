-- REELS LEAGUE — initial crew hydration
-- Safe to re-run: crew is inserted once by slug; membership and service
-- catalog rows are upserted by their stable IDs.
-- Initial technical owner: salavey13 (Telegram chat ID 413553377).
-- Екатерина Быкова is recorded as the intended league president/contact,
-- not as a platform owner or member until she accepts an invitation.

begin;

insert into public.crews (
  name, description, logo_url, owner_id, slug, metadata
)
values (
  'REELS LEAGUE',
  'Reels-лига · факультет «Мастерская контента с ИИ». Идеи для Reels, развитие блога, современные форматы, AI-инструменты и командная поддержка.',
  '',
  '413553377',
  'reels-league',
  '{
    "reelsLeague": {
      "faculty": "Мастерская контента с ИИ",
      "president": {
        "name": "Екатерина Быкова",
        "telegram": "https://t.me/katyaPRO_smm",
        "role": "Президент лиги",
        "platformInviteStatus": "not_invited"
      },
      "telegram": {
        "bot": "https://t.me/mediadvizh_bot",
        "chat": "https://t.me/+Cm8UjLPriCwwMDEy"
      },
      "positioning": "Команда для тех, кто хочет развивать блог, создавать Reels и осваивать AI-инструменты на практике."
    },
    "franchize": {
      "enabled": true,
      "slug": "reels-league",
      "version": "2026-12-02-reels-league-v1",
      "branding": {
        "name": "REELS LEAGUE",
        "shortName": "REELS",
        "tagline": "Мастерская контента с ИИ — идеи, Reels и AI-инструменты для развития блога.",
        "logoUrl": ""
      },
      "theme": {
        "mode": "dark",
        "palette": {
          "bgBase": "#090711",
          "bgCard": "#151020",
          "accentMain": "#D946EF",
          "accentMainHover": "#E879F9",
          "borderSoft": "#382744",
          "textPrimary": "#F8F5FF",
          "textSecondary": "#B8ADC9"
        }
      },
      "header": {
        "menuLinks": [
          {"href": "/reels", "label": "О лиге"},
          {"href": "/franchize/reels-league?mode=service", "label": "Направления"},
          {"href": "/franchize/reels-league/community", "label": "Сообщество"}
        ]
      },
      "footer": {
        "socialLinks": [
          {"href": "https://t.me/+Cm8UjLPriCwwMDEy", "label": "Чат лиги"},
          {"href": "https://t.me/mediadvizh_bot", "label": "Бот лиги"},
          {"href": "https://t.me/katyaPRO_smm", "label": "Президент"}
        ]
      },
      "contacts": {
        "phone": "",
        "email": "",
        "address": "",
        "telegram": "https://t.me/katyaPRO_smm",
        "telegramBotUsername": "mediadvizh_bot",
        "workingHours": "По расписанию лиги"
      },
      "cta": {
        "title": "Готов создавать контент по-новому?",
        "description": "Присоединяйся к Reels-лиге: знакомься с командой, задавай вопросы и пробуй AI-инструменты на практике.",
        "buttonLabel": "Вступить в чат",
        "buttonHref": "https://t.me/+Cm8UjLPriCwwMDEy"
      },
      "about": {
        "heroTitle": "Мастерская контента с ИИ",
        "heroSubtitle": "Приручи свой блог, научись находить идеи для Reels и используй AI-инструменты с пользой.",
        "features": [
          "Развитие блога и контент-система",
          "Идеи, сценарии и актуальные форматы Reels",
          "Практика с AI-инструментами",
          "Технические приёмы и совместный поиск решений",
          "Командная поддержка и новые знакомства"
        ]
      },
      "catalog": {
        "groupOrder": [
          "Блог и стратегия",
          "Идеи и сценарии",
          "AI-инструменты",
          "Практика и поддержка"
        ]
      }
    }
  }'::jsonb
)
on conflict (slug) do nothing;

insert into public.crew_members (crew_id, user_id, role, membership_status)
select id, '413553377', 'owner', 'active'
from public.crews
where slug = 'reels-league'
on conflict (crew_id, user_id)
do update set role = 'owner', membership_status = 'active';

insert into public.cars (
  id, make, model, description, image_url, daily_price, type, crew_id, specs
)
select
  svc.id, 'REELS LEAGUE', svc.model, svc.description, '', null, 'service', c.id,
  svc.specs
from public.crews c
cross join (values
  (
    'reels-league-svc-001',
    'Разбор блога и точки роста',
    'Разбираем, для кого создаётся блог, какие темы уже работают и что можно развивать дальше. Собираем ясные приоритеты и идеи следующих публикаций.',
    '{"service":true,"subtype":"Блог и стратегия","rent_price_label":"Формат уточняется","subtitle":"Развитие блога"}'::jsonb
  ),
  (
    'reels-league-svc-002',
    'Идеи и сценарии для Reels',
    'Ищем темы, разбираем актуальные форматы и учимся собирать короткие видео из сильного начала, понятной истории и точного финала.',
    '{"service":true,"subtype":"Идеи и сценарии","rent_price_label":"Формат уточняется","subtitle":"От идеи до сценария"}'::jsonb
  ),
  (
    'reels-league-svc-003',
    'Контент с ИИ: тексты и визуалы',
    'Знакомимся с AI-инструментами для работы с идеями, текстами и визуальными концепциями. Выбираем инструмент под задачу, а не ради моды.',
    '{"service":true,"subtype":"AI-инструменты","rent_price_label":"Формат уточняется","subtitle":"AI для контент-задач"}'::jsonb
  ),
  (
    'reels-league-svc-004',
    'AI-инструменты для коротких видео',
    'Изучаем технические приёмы и AI-инструменты, которые помогают пройти путь от референса и задумки до черновика короткого ролика.',
    '{"service":true,"subtype":"AI-инструменты","rent_price_label":"Формат уточняется","subtitle":"Технологии видеоконтента"}'::jsonb
  ),
  (
    'reels-league-svc-005',
    'Контент-система и регулярность',
    'Превращаем блог из источника вечных вопросов в понятный процесс: темы, рубрики, планирование и повторяемые шаги создания публикаций.',
    '{"service":true,"subtype":"Блог и стратегия","rent_price_label":"Формат уточняется","subtitle":"Понятный процесс вместо хаоса"}'::jsonb
  ),
  (
    'reels-league-svc-006',
    'Совместные разборы и поддержка',
    'Обсуждаем сложные моменты, делимся находками, тестируем инструменты и помогаем друг другу находить решения. Здесь успех каждого усиливает общую команду.',
    '{"service":true,"subtype":"Практика и поддержка","rent_price_label":"Формат уточняется","subtitle":"Растём вместе"}'::jsonb
  )
) as svc(id, model, description, specs)
where c.slug = 'reels-league'
on conflict (id) do update
set
  make = excluded.make,
  model = excluded.model,
  description = excluded.description,
  image_url = excluded.image_url,
  daily_price = excluded.daily_price,
  type = excluded.type,
  crew_id = excluded.crew_id,
  specs = excluded.specs
where public.cars.crew_id = excluded.crew_id;

commit;
