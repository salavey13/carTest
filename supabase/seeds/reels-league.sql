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
  'Команда для тех, кто хочет чаще создавать короткие видео: идеи, челленджи, разборы, AI-инструменты и поддержка.',
  'https://v0-car-test.vercel.app/images/reels/reels-league-logo.webp',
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
      "positioning": "Творческое сообщество: челленджи, идеи, разборы и совместная практика коротких видео. Инструменты помогают участникам экспериментировать и расти."
    },
    "franchize": {
      "enabled": true,
      "slug": "reels-league",
      "version": "2026-12-02-reels-league-v1",
      "branding": {
        "name": "REELS LEAGUE",
        "shortName": "REELS",
        "tagline": "Идеи, челленджи и практика коротких видео вместе с командой.",
        "logoUrl": "/images/reels/reels-league-logo.webp"
      },
      "theme": {
        "mode": "auto",
        "isAuto": true,
        "palette": {
          "bgBase": "#100713",
          "bgCard": "#1B1020",
          "accentMain": "#D52BE8",
          "accentMainHover": "#F06AE2",
          "borderSoft": "#48264F",
          "textPrimary": "#FFF8FF",
          "textSecondary": "#C2AFC9"
        },
        "palettes": {
          "dark": {
            "bgBase": "#100713", "bgCard": "#1B1020", "accentMain": "#D52BE8", "accentMainHover": "#F06AE2", "borderSoft": "#48264F", "textPrimary": "#FFF8FF", "textSecondary": "#C2AFC9"
          },
          "light": {
            "bgBase": "#FFF7FC", "bgCard": "#FFFFFF", "accentMain": "#A91FBD", "accentMainHover": "#C42BD7", "borderSoft": "#E8D5EC", "textPrimary": "#29152D", "textSecondary": "#755F7A"
          }
        }
      },
      "header": {
        "logoUrl": "/images/reels/reels-league-logo.webp",
        "menuLinks": [
          {"href": "/reels", "label": "О лиге"},
          {"href": "/franchize/reels-league?mode=service", "label": "Направления"},
          {"href": "/franchize/reels-league/community", "label": "Команда"}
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
        "title": "Есть идея для ролика? Давай попробуем вместе.",
        "description": "Присоединяйся к команде, участвуй в челленджах и делись первыми результатами.",
        "buttonLabel": "Войти в команду",
        "buttonHref": "https://t.me/+Cm8UjLPriCwwMDEy"
      },
      "about": {
        "heroTitle": "Создавай контент вместе с командой",
        "heroSubtitle": "Идеи, челленджи, разборы и новые форматы коротких видео. ИИ — один из инструментов для экспериментов.",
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


-- Extended learning catalogue: audience research, production, publishing,
-- analytics and conversion workflows based on the additional league materials.
update public.crews
set metadata = jsonb_set(
  metadata,
  '{reelsLeague}',
  coalesce(metadata->'reelsLeague','{}'::jsonb) || jsonb_build_object(
    'platforms', jsonb_build_object(
      'scalePost', jsonb_build_object(
        'name','ScalePost',
        'website','https://scalepost.pro',
        'guide','https://scalepost.pro/guides/',
        'registration','https://scalepost.pro/r/basalt777',
        'capabilities', jsonb_build_array('trial_reels','scheduled_publishing','autopilot','cross_posting','analytics','instagram_telegram_bots','ai_assistant'),
        'pricingPage','https://scalepost.pro/'
      ),
      'scaleStudio', jsonb_build_object(
        'name','Scale Studio',
        'website','https://scalepost.pro',
        'registration','https://scalepost.pro/s/basalt777',
        'models', jsonb_build_array('Kling','Veo','Seedance','Wan','Gemini','Grok','GPT Image','ElevenLabs','Suno'),
        'pricingPage','https://scalepost.pro/s/basalt777'
      )
    ),
    'developer', jsonb_build_object(
      'name','Стивен Осенья',
      'role','Основатель ScalePost и Scale Studio (по материалам лиги)',
      'experience','11 лет в digital-маркетинге',
      'instagram','https://www.instagram.com/steven2go',
      'telegram','https://t.me/osenya_marketing',
      'scalePostInstagram','https://www.instagram.com/scalepost.pro'
    ),
    'contentMethodology', jsonb_build_array(
      'audience_research_and_customer_objections',
      'brief_before_script: niche,audience,goal,offer,key_message,tone,format,duration',
      'script_structure: hook,development,escalation,ending_cta',
      'shooting_notes,captions,alternative_hooks,self_review',
      'validate_ai_hypotheses_with_real_audience_data'
    ),
    'platformNotes', jsonb_build_object(
      'source','Материалы и методички, переданные участниками Reels League',
      'pricingAndLimits','Могут меняться; проверять на сайтах платформ перед регистрацией',
      'autoEditing','В предоставленной методичке обозначено как beta; доступность не гарантируется',
      'reachGuarantee',false
    )
  ),
  true
),
updated_at = now()
where slug = 'reels-league';

update public.crews
set metadata = jsonb_set(
  metadata,
  '{franchize,catalog,groupOrder}',
  to_jsonb(array[
    'Блог и стратегия',
    'Стратегия и ЦА',
    'Идеи и сценарии',
    'AI-инструменты',
    'AI-производство',
    'Автоматизация публикаций',
    'Аналитика',
    'Чат-боты и воронки',
    'Практика и поддержка'
  ]),
  true
),
updated_at = now()
where slug = 'reels-league';

insert into public.cars (
  id, make, model, description, image_url, daily_price, type, crew_id, specs
)
select svc.id, 'REELS LEAGUE', svc.model, svc.description, '', null, 'service', c.id, svc.specs
from public.crews c
cross join (values
  (
    'reels-league-svc-007',
    'Исследование целевой аудитории',
    'Разбираем аудиторию через её реальные задачи, боли, желания, сомнения и критерии выбора. Учимся смотреть на блог и предложение глазами потенциального клиента, формировать гипотезы и проверять их интервью, комментариями и данными — а не выдавать догадки ИИ за факты.',
    '{"service":true,"subtype":"Стратегия и ЦА","rent_price_label":"Формат уточняется","subtitle":"Понять людей, для которых создаёшь контент","learning_outcomes":["карта аудиторных сегментов","боли и возражения","гипотезы для контента"],"delivery":"Практикум"}'::jsonb
  ),
  (
    'reels-league-svc-008',
    'AI-сценарии Reels под конкретную аудиторию',
    'Практикум по созданию индивидуальных сценариев. Сначала собираем бриф: ниша, аудитория, цель ролика, продукт, главная мысль, стиль, формат и длина. Затем создаём сильный хук, развитие, усиление, финал с CTA, варианты подписей, советы по съёмке и альтернативные заходы.',
    '{"service":true,"subtype":"Идеи и сценарии","rent_price_label":"Формат уточняется","subtitle":"От подробного брифа до готового сценария","learning_outcomes":["бриф на 8 пунктов","сценарий по смысловым блокам","подписи и альтернативные хуки"],"delivery":"Практикум с ИИ"}'::jsonb
  ),
  (
    'reels-league-svc-009',
    'Пробные Reels и вариации публикаций в ScalePost',
    'Разбираем рабочий процесс ScalePost: обновление данных аккаунта, выбор ролика, создание нескольких пробных вариантов, настройка интервалов и обработки, планирование публикаций и просмотр результатов. Изучаем, зачем сервис меняет описание по смыслу и почему тестовые результаты нужно оценивать в контексте.',
    '{"service":true,"subtype":"Автоматизация публикаций","platform":"ScalePost","rent_price_label":"Формат уточняется","subtitle":"Тестирование вариантов и планирование","delivery":"Обучение работе с внешним сервисом"}'::jsonb
  ),
  (
    'reels-league-svc-010',
    'Автопилот и контент-расписание',
    'Учимся отбирать ролики, которые уже показали хороший результат, и настраивать их дальнейшие публикации через автопилот. Обсуждаем частоту, доступные лимиты, качество контента и необходимость регулярно проверять статистику и правила социальной сети.',
    '{"service":true,"subtype":"Автоматизация публикаций","platform":"ScalePost","rent_price_label":"Формат уточняется","subtitle":"Регулярность без ручного запуска каждой публикации","delivery":"Обучение работе с внешним сервисом"}'::jsonb
  ),
  (
    'reels-league-svc-011',
    'Кросспостинг и аналитика контента',
    'Разбираем перенос роликов в дополнительные социальные сети и анализируем сводки по публикациям, охватам, подписчикам и активности. Учимся сравнивать гипотезы и выбирать следующие действия на основании данных, а не обещаний гарантированного роста.',
    '{"service":true,"subtype":"Аналитика","platform":"ScalePost","rent_price_label":"Формат уточняется","subtitle":"Одна контент-система для нескольких площадок","delivery":"Практикум"}'::jsonb
  ),
  (
    'reels-league-svc-012',
    'Автоматизация комментариев и Direct',
    'Знакомимся с чат-ботами и сценариями автоматизации Instagram и Telegram: простые воронки, ответы на комментарии и сообщения, сбор обращений и переходы между площадками. Продумываем логику диалога и точки, где нужен человек.',
    '{"service":true,"subtype":"Чат-боты и воронки","platform":"ScalePost","rent_price_label":"Формат уточняется","subtitle":"От реакции на контент к диалогу и заявке","delivery":"Практикум"}'::jsonb
  ),
  (
    'reels-league-svc-013',
    'AI-видео и визуалы в Scale Studio',
    'Практикуем создание изображений и видео по описанию, оживление фотографий, разработку персонажей и рекламных концепций. Изучаем доступные модели генерации и собираем ролики из нескольких сцен с возможностью доработать отдельный фрагмент.',
    '{"service":true,"subtype":"AI-производство","platform":"Scale Studio","rent_price_label":"Формат уточняется","subtitle":"Фото, видео и сцены с помощью нейросетей","models":["Kling","Veo","Seedance","Wan","Gemini","Grok","GPT Image"],"delivery":"Практикум"}'::jsonb
  ),
  (
    'reels-league-svc-014',
    'Озвучка, музыка и субтитры для роликов',
    'Разбираем подготовку звукового слоя короткого видео: AI-озвучку, генерацию музыки, субтитры и сборку сцен. Подбираем инструменты под формат и задачу, а затем проверяем, что результат можно использовать в выбранной социальной сети.',
    '{"service":true,"subtype":"AI-производство","platform":"Scale Studio","rent_price_label":"Формат уточняется","subtitle":"Звук и финальная сборка контента","models":["ElevenLabs","Suno"],"delivery":"Практикум"}'::jsonb
  ),
  (
    'reels-league-svc-015',
    'Знакомство с AI-автомонтажом',
    'Обзор автоматического монтажа исходного видео: удаление пауз, изменение стиля, шаблоны и субтитры. В материалах лиги функция отмечена как бета-разработка, поэтому занятие посвящено знакомству с концепцией и проверке доступности, а не обещанию готового инструмента.',
    '{"service":true,"subtype":"AI-производство","platform":"ScalePost","status":"beta_as_reported_in_community_materials","rent_price_label":"Формат уточняется","subtitle":"Обзор экспериментального AI-монтажа","availability":"Не гарантируется"}'::jsonb
  )
) as svc(id, model, description, specs)
where c.slug = 'reels-league'
on conflict (id) do update
set make=excluded.make, model=excluded.model, description=excluded.description,
    image_url=excluded.image_url, daily_price=excluded.daily_price,
    type=excluded.type, crew_id=excluded.crew_id, specs=excluded.specs
where public.cars.crew_id = excluded.crew_id;

-- Reels League brand refresh: community-first positioning, logo and adaptive neon palette.
update public.crews
set logo_url = 'https://v0-car-test.vercel.app/images/reels/reels-league-logo.webp',
    metadata = jsonb_set(
      jsonb_set(
        jsonb_set(
          metadata,
          '{franchize,branding,logoUrl}',
          to_jsonb('/images/reels/reels-league-logo.webp'::text), true
        ),
        '{franchize,header,logoUrl}',
        to_jsonb('/images/reels/reels-league-logo.webp'::text), true
      ),
      '{franchize,theme}',
      '{
        "mode":"auto","isAuto":true,
        "palette":{"bgBase":"#100713","bgCard":"#1B1020","accentMain":"#D52BE8","accentMainHover":"#F06AE2","borderSoft":"#48264F","textPrimary":"#FFF8FF","textSecondary":"#C2AFC9"},
        "palettes":{
          "dark":{"bgBase":"#100713","bgCard":"#1B1020","accentMain":"#D52BE8","accentMainHover":"#F06AE2","borderSoft":"#48264F","textPrimary":"#FFF8FF","textSecondary":"#C2AFC9"},
          "light":{"bgBase":"#FFF7FC","bgCard":"#FFFFFF","accentMain":"#A91FBD","accentMainHover":"#C42BD7","borderSoft":"#E8D5EC","textPrimary":"#29152D","textSecondary":"#755F7A"}
        }
      }'::jsonb, true
    ) || jsonb_build_object('reelsLeague', coalesce(metadata->'reelsLeague','{}'::jsonb) || jsonb_build_object(
      'positioning','Творческое сообщество: челленджи, идеи, разборы и совместная практика коротких видео. Инструменты помогают участникам экспериментировать и расти.'
    )),
    updated_at = now()
where slug = 'reels-league';


-- community-first metadata copy; pricing is linked live, not frozen in seed data.
update public.crews
set     metadata = jsonb_set(
      jsonb_set(
        jsonb_set(
          jsonb_set(
            jsonb_set(
              metadata,
              '{franchize,branding,tagline}',
              to_jsonb('Идеи, челленджи и практика коротких видео вместе с командой.'::text), true
            ),
            '{franchize,cta,title}',
            to_jsonb('Есть идея для ролика? Давай попробуем вместе.'::text), true
          ),
          '{franchize,cta,description}',
          to_jsonb('Присоединяйся к команде, участвуй в челленджах и делись первыми результатами.'::text), true
        ),
        '{franchize,cta,buttonLabel}',
        to_jsonb('Войти в команду'::text), true
      ),
      '{franchize,about,heroTitle}',
      to_jsonb('Создавай контент вместе с командой'::text), true
    ),
    updated_at = now()
where slug = 'reels-league';

-- Illustrated, non-motorcycle service cards for the Reels League catalogue.
update public.cars
set image_url = case
  when specs->>'subtype' in ('Блог и стратегия','Стратегия и ЦА') then '/images/reels/reels-visual-strategy.svg'
  when specs->>'subtype' in ('Идеи и сценарии','Сценарии Reels') then '/images/reels/reels-visual-reels.svg'
  when specs->>'subtype' in ('Аналитика','Чат-боты и воронки','Автоматизация публикаций') then '/images/reels/reels-visual-growth.svg'
  else '/images/reels/reels-visual-ai.svg'
end
where crew_id = (select id from public.crews where slug = 'reels-league')
  and type = 'service';

commit;
