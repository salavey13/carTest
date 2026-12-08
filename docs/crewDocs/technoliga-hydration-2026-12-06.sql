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
set logo_url = '/images/technoliga/logo.svg',
    metadata = jsonb_set(
      jsonb_set(
        jsonb_set(
          jsonb_set(
            jsonb_set(coalesce(c.metadata, '{}'::jsonb), '{franchize,branding,logoUrl}', '"/images/technoliga/logo.svg"'::jsonb, true),
            '{franchize,header,logoUrl}', '"/images/technoliga/logo.svg"'::jsonb, true
          ),
          '{franchize,header,logoHref}', '"/technoliga"'::jsonb, true
        ),
        '{franchize,header,menuLinks}',
        '[{"href":"#technology","label":"Технология"},{"href":"#process","label":"Как проходит"},{"href":"#faq","label":"Вопросы"},{"href":"/franchize/technoliga","label":"Каталог услуг"},{"href":"/franchize/technoliga/about","label":"О компании"},{"href":"/franchize/technoliga/contacts","label":"Контакты"},{"href":"/franchize/technoliga/cart","label":"Корзина"}]'::jsonb,
        true
      ),
      '{franchize,cta,buttonHref}', '"/franchize/technoliga"'::jsonb, true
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
