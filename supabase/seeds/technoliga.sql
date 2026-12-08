-- ООО «Технолига» — public service-business crew.
-- Prices for GTM treatment are intentionally not seeded: the client has not supplied
-- an approved service price list. Leads go through the shared crew callback flow.
begin;

insert into public.crews (
  name, description, logo_url, owner_id, slug, hq_location, metadata
)
values (
  'ООО «Технолига»',
  'Официальный дилер ГТМ-технологии в Нижнем Новгороде. Обработка поверхностей трения двигателя и трансмиссии без разборки — после оценки применимости к конкретному автомобилю.',
  '/images/technoliga/logo.svg',
  '413553377',
  'technoliga',
  'Нижний Новгород, Россия',
  jsonb_build_object(
    'provider_type', 'service_business',
    'is_provider', true,
    'franchize', jsonb_build_object(
      'enabled', true,
      'slug', 'technoliga',
      'providerType', 'service_business',
      'branding', jsonb_build_object(
        'name', 'Технолига',
        'shortName', 'Технолига',
        'logoUrl', '/images/technoliga/logo.svg',
        'tagline', 'ГТМ-технология для двигателя и трансмиссии',
        'centerLogoInHeader', true
      ),
      'header', jsonb_build_object(
        'title', 'Технолига',
        'subtitle', 'Технология восстановления и защиты узлов трения',
        'logoUrl', '/images/technoliga/logo.svg',
        'logoHref', '/technoliga',
        'showBackButton', false,
        'menuLinks', jsonb_build_array(
          jsonb_build_object('href', '#technology', 'label', 'Технология'),
          jsonb_build_object('href', '#process', 'label', 'Как проходит'),
          jsonb_build_object('href', '#faq', 'label', 'Вопросы'),
          jsonb_build_object('href', '/franchize/technoliga', 'label', 'Каталог услуг'),
          jsonb_build_object('href', '/franchize/technoliga/about', 'label', 'О компании'),
          jsonb_build_object('href', '/franchize/technoliga/contacts', 'label', 'Контакты'),
          jsonb_build_object('href', '/franchize/technoliga/cart', 'label', 'Корзина')
        )
      ),
      'theme', jsonb_build_object(
        'mode', 'auto',
        'isAuto', true,
        'displayName', 'Технолига — Burgundy Engineering',
        'palette', jsonb_build_object(
          'bgBase', '#160D11',
          'bgCard', '#24151B',
          'accentMain', '#9E3048',
          'accentMainHover', '#C04A60',
          'borderSoft', '#56313B',
          'textPrimary', '#F7F0EC',
          'textSecondary', '#C7B6B2'
        ),
        'palettes', jsonb_build_object(
          'dark', jsonb_build_object(
            'bgBase', '#160D11', 'bgCard', '#24151B',
            'accentMain', '#9E3048', 'accentMainHover', '#C04A60',
            'borderSoft', '#56313B', 'textPrimary', '#F7F0EC',
            'textSecondary', '#C7B6B2'
          ),
          'light', jsonb_build_object(
            'bgBase', '#F8F4F1', 'bgCard', '#FFFFFF',
            'accentMain', '#8B263E', 'accentMainHover', '#A8324B',
            'borderSoft', '#E6D8D5', 'textPrimary', '#24151A',
            'textSecondary', '#68565A'
          )
        ),
        'radius', jsonb_build_object('lg', 20, 'md', 14, 'sm', 10, 'card', 18, 'hero', 28, 'pill', 999, 'button', 14),
        'effects', jsonb_build_object('cardLift', true, 'accentGlow', false)
      ),
      'contacts', jsonb_build_object(
        'phone', '+7 (920) 033-63-33',
        'phoneExtra', '423-60-77',
        'address', 'Нижний Новгород',
        'telegram', '',
        'telegramBotUsername', '',
        'email', '',
        'workingHours', 'По предварительной записи'
      ),
      'about', jsonb_build_object(
        'heroTitle', 'Дайте двигателю новую жизнь',
        'heroSubtitle', 'ГТМ-технология обработки поверхностей трения двигателя и трансмиссии без разборки — после оценки состояния и применимости к вашему автомобилю.',
        'faq', jsonb_build_array(
          jsonb_build_object('question','Нужно ли разбирать двигатель?','answer','В предоставленном описании технология заявлена как обработка без разборки агрегата в процессе штатной эксплуатации. Возможность применения и подготовительные действия определяются специалистом после уточнения состояния автомобиля.'),
          jsonb_build_object('question','Это обычная присадка к маслу?','answer','В материалах ООО «Технолига» ГТМ-технология отдельно позиционируется не как обычная присадка. Точный состав, регламент применения и техническое описание должны подтверждаться документацией производителя технологии.'),
          jsonb_build_object('question','Подходит ли технология новому автомобилю?','answer','Компания заявляет о возможности применения не только на автомобилях с пробегом. Подходящий регламент и целесообразность для конкретного двигателя нужно предварительно согласовать со специалистом.'),
          jsonb_build_object('question','Какой результат я получу?','answer','Возможные изменения зависят от исходного состояния агрегата, его конструкции и соблюдения регламента. Компрессия, расход масла и топлива, давление масла, мощность, шум и вибрации могут оцениваться только по корректным замерам до и после обработки.'),
          jsonb_build_object('question','Какая гарантия предоставляется?','answer','В исходных материалах ООО «Технолига» указана гарантия 50 000 км пробега и льготное послегарантийное обслуживание. Конкретные условия, исключения и порядок обращения необходимо получить в письменном виде до начала работ.'),
          jsonb_build_object('question','Сколько стоит обработка?','answer','Стоимость зависит от автомобиля, двигателя или агрегата и выбранного регламента. Оставьте данные автомобиля — специалист уточнит применимость технологии и подготовит расчёт.')
        )
      ),
      'contentBlocks', jsonb_build_object(
        'aboutWorkSteps', jsonb_build_array(
          jsonb_build_object('title','Расскажите об автомобиле','text','Уточним марку, модель, год выпуска, двигатель, пробег и симптомы, которые вас беспокоят.'),
          jsonb_build_object('title','Оценим применимость','text','Специалист уточнит исходное состояние агрегата, доступные замеры и возможность применения ГТМ-технологии.'),
          jsonb_build_object('title','Согласуем обработку','text','До начала работ согласуем состав услуги, стоимость, регламент и ожидаемые критерии контроля.'),
          jsonb_build_object('title','Выполним и проконтролируем','text','Квалифицированный технический персонал выполнит согласованные работы и предоставит рекомендации по дальнейшей эксплуатации.')
        ),
        'aboutCapabilities', jsonb_build_array(
          jsonb_build_object('title','Компрессия и равномерность цилиндров','text','Оценка компрессии по цилиндрам и возможного изменения показателей после обработки — по результатам измерений.'),
          jsonb_build_object('title','Масляная система','text','Технология заявлена как направленная на снижение расхода масла, улучшение давления и очистку поверхностей от отложений.'),
          jsonb_build_object('title','Поверхности трения','text','Заявленный принцип — формирование защитного слоя на поверхностях трения и компенсация износа; детали механизма подтверждаются технической документацией производителя.'),
          jsonb_build_object('title','Работа двигателя','text','В исходном описании заявлены возможные изменения мощности, расхода топлива, шума и вибраций. Фактический результат индивидуален и требует замеров.'),
          jsonb_build_object('title','Выхлоп и чистота','text','Среди заявленных задач — снижение содержания CO/CH и удаление нагара с отдельных поверхностей. Результат зависит от состояния двигателя.')
        )
      ),
      'landing', jsonb_build_object(
        'template', 'crew-public-v1',
        'sections', jsonb_build_array(
          jsonb_build_object('type','hero','enabled',true,'eyebrow','ООО «ТЕХНОЛИГА» · НИЖНИЙ НОВГОРОД','title','Дайте двигателю новую жизнь','subtitle','ГТМ-технология обработки поверхностей трения двигателя и трансмиссии без разборки — после оценки применимости к вашему автомобилю.','backgroundImage','/images/technoliga/gtm-hero.svg','primaryCtaLabel','Подобрать обработку','primaryCtaHref','/franchize/technoliga'),
          jsonb_build_object('type','story','enabled',true,'eyebrow','ТЕХНОЛОГИЯ','title','Не просто присадка. Отдельный подход к поверхностям трения.','subtitle','ООО «Технолига» представляет ГТМ-технологию, предназначенную для обработки узлов трения двигателя и трансмиссии в процессе штатной эксплуатации. В предоставленном техническом описании заявлены компенсация износа поверхностей трения и формирование защитного слоя. Точный механизм, состав материалов и регламент применения должны подтверждаться документацией производителя.'),
          jsonb_build_object('type','capabilities','enabled',true,'eyebrow','ЧТО ОЦЕНИВАЕМ','title','Какие задачи может решать технология','subtitle','Это направления заявленного воздействия, а не гарантия одинакового результата на каждом автомобиле. Фактические изменения оцениваются по исходным и контрольным замерам.'),
          jsonb_build_object('type','process','enabled',true,'eyebrow','ПОНЯТНЫЙ ПОРЯДОК','title','От автомобиля к согласованному решению','subtitle','Сначала выясняем исходное состояние и применимость. Не обещаем процедуру до технической оценки.'),
          jsonb_build_object('type','faq','enabled',true,'eyebrow','ПЕРЕД ОБРАЩЕНИЕМ','title','Частые вопросы','items',jsonb_build_array(
            jsonb_build_object('question','Нужна ли разборка?','answer','Технология заявлена как обработка без разборки агрегата. Возможность применения уточняется специалистом.'),
            jsonb_build_object('question','Это присадка?','answer','В материалах компании подчёркивается, что ГТМ — не обычная присадка. Запросите техническую документацию и регламент применения.'),
            jsonb_build_object('question','Есть ли гарантия?','answer','В исходном предложении указана гарантия 50 000 км. Письменные условия и исключения необходимо согласовать до начала работ.'),
            jsonb_build_object('question','Сколько стоит?','answer','Стоимость рассчитывается по автомобилю и выбранному регламенту. Оставьте заявку для консультации и расчёта.')
          )),
          jsonb_build_object('type','contacts','enabled',true,'eyebrow','НИЖНИЙ НОВГОРОД','title','Свяжитесь с ООО «Технолига»','subtitle','Позвоните или оставьте заявку — уточним данные автомобиля и расскажем о дальнейших шагах.'),
          jsonb_build_object('type','cta','enabled',true,'eyebrow','ПЕРВЫЙ ШАГ','title','Узнайте, подходит ли ГТМ-технология вашему автомобилю','subtitle','Оставьте имя и телефон. Специалист свяжется с вами, уточнит автомобиль и симптомы, после чего можно будет обсудить применимость и стоимость. ')
        )
      ),
      'cta', jsonb_build_object(
        'title','Проверьте применимость технологии к вашему автомобилю',
        'description','Оставьте заявку на консультацию. Специалист уточнит данные автомобиля и ответит на вопросы.',
        'buttonLabel','Подобрать обработку',
        'buttonHref','/franchize/technoliga'
      ),
      'footer', jsonb_build_object(
        'columns', jsonb_build_array(
          jsonb_build_object('title','Связаться','items',jsonb_build_array(
            jsonb_build_object('type','phone','label','+7 (920) 033-63-33','href','tel:+79200336333'),
            jsonb_build_object('type','text','label','423-60-77'),
            jsonb_build_object('type','link','label','Каталог услуг','href','/franchize/technoliga')
          ))
        )
      ),
      'catalog', jsonb_build_object('groupOrder', jsonb_build_array('Обработка двигателя','Обработка трансмиссии','Комплексная обработка'))
    )
  )
)
on conflict (slug) do update
set name = excluded.name,
    description = excluded.description,
    logo_url = excluded.logo_url,
    owner_id = excluded.owner_id,
    hq_location = excluded.hq_location,
    metadata = coalesce(public.crews.metadata,'{}'::jsonb) || excluded.metadata,
    updated_at = now();

insert into public.crew_members (crew_id, user_id, role, membership_status)
select id, owner_id, 'owner', 'active'
from public.crews
where slug = 'technoliga'
on conflict do nothing;

commit;


-- Follow-up hydration (crew content + public service catalog).
-- ООО «Технолига» — production crew hydration.
-- Mirrors the proven Moto Selection service catalog shape:
-- public.cars.type='service', specs.service=true, specs.subtype='service'.
-- No invented GTM prices: daily_price remains NULL and the UI label says
-- «Стоимость после оценки».
begin;

update public.crews c
set metadata = jsonb_set(
  jsonb_set(
    jsonb_set(
      coalesce(c.metadata, '{}'::jsonb),
      '{franchize,version}',
      '"2026-12-06-technoliga-v2"'::jsonb,
      true
    ),
    '{franchize,landing}',
    '{
      "template":"crew-public-v1",
      "sections":[
        {"type":"hero","enabled":true,"variant":"cinematic","eyebrow":"ООО «ТЕХНОЛИГА» · НИЖНИЙ НОВГОРОД","title":"Дайте двигателю новую жизнь","subtitle":"ГТМ-технология обработки поверхностей трения двигателя и трансмиссии без разборки — после оценки применимости к вашему автомобилю.","backgroundImage":"/images/technoliga/gtm-hero.svg","backgroundImageAlt":"Техническая иллюстрация ГТМ-технологии для двигателя и трансмиссии","primaryCtaLabel":"Подобрать обработку","primaryCtaHref":"/franchize/technoliga"},
        {"type":"story","enabled":true,"image":"/images/technoliga/engine-cutaway-3d.svg","imageAlt":"Схематическая 3D-иллюстрация двигателя и узлов трения","eyebrow":"ТЕХНОЛОГИЯ","title":"Работа с поверхностями трения — без разборки агрегата","subtitle":"ООО «Технолига» представляет ГТМ-технологию, предназначенную для обработки узлов трения двигателя и трансмиссии в процессе штатной эксплуатации. В предоставленном описании заявлены компенсация износа поверхностей и формирование защитного слоя. Точный механизм, состав материалов и регламент применения должны подтверждаться документацией производителя."},
        {"type":"capabilities","enabled":true,"image":"/images/technoliga/friction-surface-study.svg","imageAlt":"Концептуальная схема поверхностей трения","eyebrow":"ЧТО ОЦЕНИВАЕМ","title":"Какие задачи может решать технология","subtitle":"Это направления заявленного воздействия, а не гарантия одинакового результата на каждом автомобиле. Фактические изменения оцениваются по корректным замерам до и после обработки."},
        {"type":"process","enabled":true,"image":"/images/technoliga/diagnostics-report.svg","imageAlt":"Иллюстрация контрольных измерений до и после обработки","eyebrow":"ПОНЯТНЫЙ ПОРЯДОК","title":"От автомобиля к согласованному решению","subtitle":"Сначала выясняем исходное состояние и применимость. Не обещаем процедуру до технической оценки."},
        {"type":"services","enabled":true,"eyebrow":"УСЛУГИ ТЕХНОЛИГИ","title":"Выберите направление обработки","subtitle":"Стоимость зависит от автомобиля, агрегата и согласованного регламента. Оставьте заявку — специалист подготовит расчёт.","limit":6},
        {"type":"faq","enabled":true,"eyebrow":"ПЕРЕД ОБРАЩЕНИЕМ","title":"Частые вопросы","items":[
          {"question":"Нужно ли разбирать двигатель?","answer":"В предоставленном описании технология заявлена как обработка без разборки агрегата в процессе штатной эксплуатации. Возможность применения и подготовительные действия определяются специалистом."},
          {"question":"Это обычная присадка к маслу?","answer":"В материалах ООО «Технолига» ГТМ-технология отдельно позиционируется не как обычная присадка. Точный состав, регламент применения и техническое описание должны подтверждаться документацией производителя."},
          {"question":"Подходит ли технология новому автомобилю?","answer":"Компания заявляет о возможности применения не только на автомобилях с пробегом. Целесообразность и регламент для конкретного двигателя нужно предварительно согласовать со специалистом."},
          {"question":"Какой результат я получу?","answer":"Возможные изменения зависят от исходного состояния агрегата, его конструкции и соблюдения регламента. Компрессия, расход масла и топлива, давление масла, мощность, шум и вибрации могут оцениваться только по корректным замерам."},
          {"question":"Какая гарантия предоставляется?","answer":"В исходных материалах указана гарантия 50 000 км пробега и льготное послегарантийное обслуживание. Письменные условия, исключения и порядок обращения необходимо получить до начала работ."},
          {"question":"Сколько стоит обработка?","answer":"Стоимость зависит от автомобиля, двигателя или агрегата и выбранного регламента. Оставьте данные автомобиля — специалист уточнит применимость и подготовит расчёт."}
        ]},
        {"type":"contacts","enabled":true,"eyebrow":"НИЖНИЙ НОВГОРОД","title":"Свяжитесь с ООО «Технолига»","subtitle":"Позвоните или оставьте заявку — уточним данные автомобиля и расскажем о дальнейших шагах."},
        {"type":"cta","enabled":true,"eyebrow":"ПЕРВЫЙ ШАГ","title":"Узнайте, подходит ли ГТМ-технология вашему автомобилю","subtitle":"Оставьте имя и телефон. Специалист свяжется с вами, уточнит автомобиль и симптомы, после чего можно будет обсудить применимость и стоимость.","buttonLabel":"Подобрать обработку","buttonHref":"/franchize/technoliga"}
      ]
    }'::jsonb,
    true
  ),
  '{franchize,about,faq}',
  '[
    {"q":"Нужно ли разбирать двигатель?","a":"Технология заявлена как обработка без разборки агрегата. Возможность применения уточняется специалистом."},
    {"q":"Это присадка?","a":"В материалах компании подчёркивается, что ГТМ — не обычная присадка. Запросите техническую документацию и регламент применения."},
    {"q":"Есть ли гарантия?","a":"В исходном предложении указана гарантия 50 000 км. Письменные условия и исключения необходимо согласовать до начала работ."},
    {"q":"Сколько стоит?","a":"Стоимость рассчитывается по автомобилю и выбранному регламенту. Оставьте заявку для консультации и расчёта."}
  ]'::jsonb,
  true
),
updated_at = now()
where c.slug = 'technoliga';

update public.crews c
set metadata = jsonb_set(
  coalesce(c.metadata, '{}'::jsonb),
  '{franchize,footer,columns}',
  '[
    {"title":"Связаться","items":[
      {"type":"phone","label":"+7 (920) 033-63-33","href":"tel:+79200336333"},
      {"type":"text","label":"423-60-77"},
      {"type":"link","label":"Каталог услуг","href":"/franchize/technoliga"}
    ]}
  ]'::jsonb,
  true
),
updated_at = now()
where c.slug = 'technoliga';

update public.crews c
set metadata = jsonb_set(
  jsonb_set(
    coalesce(c.metadata, '{}'::jsonb),
    '{franchize,contentBlocks,aboutWorkSteps}',
    '[
      {"title":"Расскажите об автомобиле","text":"Уточним марку, модель, год выпуска, двигатель, пробег и симптомы, которые вас беспокоят."},
      {"title":"Оценим применимость","text":"Специалист уточнит исходное состояние агрегата, доступные замеры и возможность применения ГТМ-технологии."},
      {"title":"Согласуем обработку","text":"До начала работ согласуем состав услуги, стоимость, регламент и критерии контроля."},
      {"title":"Выполним и проконтролируем","text":"Квалифицированный технический персонал выполнит согласованные работы и предоставит рекомендации по дальнейшей эксплуатации."}
    ]'::jsonb,
    true
  ),
  '{franchize,contentBlocks,aboutCapabilities}',
  '[
    {"title":"Компрессия и равномерность цилиндров","text":"Оценка компрессии по цилиндрам и возможного изменения показателей после обработки — по результатам измерений."},
    {"title":"Масляная система","text":"Среди заявленных задач — снижение расхода масла, изменение давления и очистка отдельных поверхностей от отложений."},
    {"title":"Поверхности трения","text":"Заявленный принцип — формирование защитного слоя на поверхностях трения и компенсация износа; механизм требует подтверждения документацией производителя."},
    {"title":"Работа двигателя","text":"В исходном описании заявлены возможные изменения мощности, расхода топлива, шума и вибраций. Фактический результат индивидуален и требует замеров."},
    {"title":"Выхлоп и чистота","text":"Среди заявленных задач — снижение содержания CO/CH и удаление нагара с отдельных поверхностей. Результат зависит от состояния двигателя."}
  ]'::jsonb,
  true
),
updated_at = now()
where c.slug = 'technoliga';

insert into public.cars
  (id, crew_id, make, model, description, image_url, daily_price, rent_link, type, specs, availability_rules, is_test_result, quantity)
values
  ('technoliga-svc-engine', (select id from public.crews where slug='technoliga'), '',
   'Обработка двигателя ГТМ',
   'Обработка узлов трения двигателя геотрибомодификаторами без разборки — после оценки состояния агрегата и применимости технологии. Состав работ и критерии контроля согласуются со специалистом.',
   '/images/technoliga/service-engine.svg', null, null, 'service',
   jsonb_build_object('service',true,'subtype','service','rent_price_label','Стоимость после оценки','subtitle','Двигатель','service_code','gtm-engine','service_scope','engine','booking_mode','consultation'),
   '{}'::jsonb, false, 1),
  ('technoliga-svc-transmission', (select id from public.crews where slug='technoliga'), '',
   'Обработка трансмиссии ГТМ',
   'Обработка узлов трения трансмиссии ГТМ-технологией — при наличии технической применимости к конкретному агрегату. Тип трансмиссии, регламент и состав работ предварительно согласуются.',
   '/images/technoliga/service-transmission.svg', null, null, 'service',
   jsonb_build_object('service',true,'subtype','service','rent_price_label','Стоимость после оценки','subtitle','Трансмиссия','service_code','gtm-transmission','service_scope','transmission','booking_mode','consultation'),
   '{}'::jsonb, false, 1),
  ('technoliga-svc-complex', (select id from public.crews where slug='technoliga'), '',
   'Комплексная обработка двигателя и трансмиссии',
   'Комплексная заявка на обработку двигателя и трансмиссии. Специалист проверит применимость к каждому агрегату и согласует объём, последовательность и стоимость работ.',
   '/images/technoliga/service-complex.svg', null, null, 'service',
   jsonb_build_object('service',true,'subtype','service','rent_price_label','Стоимость после оценки','subtitle','Комплекс','service_code','gtm-complex','service_scope','engine+transmission','booking_mode','consultation'),
   '{}'::jsonb, false, 1),
  ('technoliga-svc-consult', (select id from public.crews where slug='technoliga'), '',
   'Консультация и оценка применимости ГТМ',
   'Первичная консультация по автомобилю: марка, модель, год, пробег, двигатель, трансмиссия и симптомы. По результатам специалист объяснит, какие данные и диагностика нужны для решения.',
   '/images/technoliga/service-consult.svg', null, null, 'service',
   jsonb_build_object('service',true,'subtype','service','rent_price_label','По запросу','subtitle','Первичная консультация','service_code','gtm-consultation','service_scope','assessment','booking_mode','consultation'),
   '{}'::jsonb, false, 1)
on conflict (id) do update set
  crew_id=excluded.crew_id,
  make=excluded.make,
  model=excluded.model,
  description=excluded.description,
  image_url=excluded.image_url,
  daily_price=excluded.daily_price,
  rent_link=excluded.rent_link,
  type=excluded.type,
  specs=excluded.specs,
  availability_rules=excluded.availability_rules,
  is_test_result=excluded.is_test_result,
  quantity=excluded.quantity;

commit;


-- 2026-12-08: keep Technoliga navigation, feature-tour flags and CTA routing
-- aligned with the production crew metadata. Safe to re-run.
update public.crews
set metadata = jsonb_set(
  jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          jsonb_set(
            jsonb_set(
              jsonb_set(
                coalesce(metadata, '{}'::jsonb),
                '{feature_tour}',
                coalesce(metadata->'feature_tour', '{}'::jsonb) || '{"about":true,"contacts":true,"cart":true}'::jsonb,
                true
              ),
              '{franchize,header,menuLinks}',
              '[
                {"label":"Технология","href":"#technology"},
                {"label":"Как проходит","href":"#process"},
                {"label":"Вопросы","href":"#faq"},
                {"label":"Каталог услуг","href":"/franchize/technoliga"},
                {"label":"О компании","href":"/franchize/technoliga/about"},
                {"label":"Контакты","href":"/franchize/technoliga/contacts"},
                {"label":"Корзина","href":"/franchize/technoliga/cart"}
              ]'::jsonb,
              true
            ),
            '{franchize,footer,columns}',
            '[
              {"title":"Связаться","items":[
                {"type":"phone","label":"+7 (920) 033-63-33","href":"tel:+79200336333"},
                {"type":"text","label":"423-60-77"},
                {"type":"link","label":"Контакты и консультация","href":"/franchize/technoliga/contacts"}
              ]}
            ]'::jsonb,
            true
          ),
          '{franchize,landing,sections,0,heroImage}',
          '"/images/technoliga/engine-cutaway-3d.svg"'::jsonb,
          true
        ),
        '{franchize,landing,sections,0,heroImageAlt}',
        '"Схематическая 3D-иллюстрация двигателя и узлов трения; не ремонтный чертёж"'::jsonb,
        true
      ),
      '{franchize,landing,sections,0,primaryCtaHref}',
      '""'::jsonb,
      true
    ),
    '{franchize,cta,buttonHref}',
    '""'::jsonb,
    true
  ),
  '{franchize,version}',
  '"2026-12-08-technoliga-v3"'::jsonb,
  true
),
updated_at = now()
where slug = 'technoliga';
