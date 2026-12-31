-- DESINFECTION / CHISTO — DRAFT ONLY. No production execution performed.
-- Prerequisites: approve prospect/crew, confirm slug ownership, contacts, scope,
-- operator permissions and the exact public hero URL. This script deliberately
-- does not create a crew or assign an owner. Replace the hero URL below only if
-- the asset is hosted on another project. Default transaction ROLLS BACK.
-- Run in a staging branch first; inspect verification queries before an approved commit.

begin;
do $$
begin
  if (select count(*) from public.crews where slug = 'desinfection') <> 1 then
    raise exception 'Expected exactly one existing desinfection crew; aborting';
  end if;
end $$;

update public.crews c
set metadata = coalesce(c.metadata, '{}'::jsonb) || jsonb_build_object(
  'franchize',
  coalesce(c.metadata->'franchize', '{}'::jsonb) || jsonb_build_object(
    'version', '2026-12-31-desinfection-toxic-v1',
    'theme', $json$
    {
      "mode":"dark",
      "isAuto":true,
      "palette":{"bgBase":"#0B0E0B","bgCard":"#151A12","accentMain":"#D8FF00","accentMainHover":"#E5FF5A","textPrimary":"#F2F4E8","textSecondary":"#A9AE9D","borderSoft":"#343C24"},
      "palettes":{
        "dark":{"bgBase":"#0B0E0B","bgCard":"#151A12","accentMain":"#D8FF00","accentMainHover":"#E5FF5A","textPrimary":"#F2F4E8","textSecondary":"#A9AE9D","borderSoft":"#343C24"},
        "light":{"bgBase":"#EEEEE3","bgCard":"#FFFEF4","accentMain":"#4B5A00","accentMainHover":"#3D4B00","textPrimary":"#171B10","textSecondary":"#505746","borderSoft":"#C8CCB5"}
      }
    }
    $json$::jsonb,
    'header', $json$
    {
      "brandName":"ЧИСТО.",
      "tagline":"Санитарные услуги · Нижний Новгород",
      "logoHref":"/desinfection",
      "menuLinks":[
        {"label":"Услуги","href":"/desinfection#services"},
        {"label":"Насекомые","href":"/desinfection/services/insects"},
        {"label":"Грызуны","href":"/desinfection/services/rodents"},
        {"label":"Дезинфекция","href":"/desinfection/services/sanitation"},
        {"label":"Как это работает","href":"/desinfection#process"},
        {"label":"Для бизнеса","href":"/desinfection#business"},
        {"label":"FAQ","href":"/desinfection#faq"}
      ]
    }
    $json$::jsonb,
    'landing', $json$
    {
      "template":"crew-public-v1",
      "sections":[
        {"type":"hero","enabled":true,"variant":"cinematic","eyebrow":"☣ Нижний Новгород / операция ЧИСТО","title":"Проблема есть. Понятное решение — тоже.","subtitle":"Профессиональные санитарные услуги для дома и бизнеса. От насекомых и грызунов до комплексной обработки помещений.","heroImage":"https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/desinfection/hero.png","heroImageAlt":"Концептуальная иллюстрация специалиста в защитном костюме с распылителем","primaryCtaLabel":"Выбрать услугу","primaryCtaHref":"/desinfection#services"},
        {"type":"services","enabled":true,"eyebrow":"01 / УСЛУГИ","title":"Что вас беспокоит?","subtitle":"Выберите направление. Состав и стоимость работ определяются после уточнения деталей.","limit":3},
        {"type":"process","enabled":true,"eyebrow":"02 / ПРОЦЕСС","title":"Три понятных шага","subtitle":"Дата и время визита подтверждаются отдельно."},
        {"type":"faq","enabled":true,"eyebrow":"04 / FAQ","title":"Вопросы до выезда","items":[
          {"question":"Сколько стоит обработка?","answer":"Стоимость зависит от типа помещения, площади и задачи. Точную цену нужно согласовать со специалистом до начала работ."},
          {"question":"Как быстро можно записаться?","answer":"Дата в заявке — пожелание. Доступность и время визита подтверждаются оператором отдельно."},
          {"question":"Какие документы и средства используются?","answer":"Запросите у специалиста сведения о средствах, регламентах и документах для конкретной обработки."},
          {"question":"Есть ли гарантия?","answer":"Условия гарантии и повторной обработки согласовываются письменно до начала работ."}
        ]},
        {"type":"cta","enabled":true,"eyebrow":"05 / ПЕРВЫЙ ШАГ","title":"Проблема есть?","subtitle":"Выберите услугу, уточните детали и обсудите удобное время.","buttonLabel":"Открыть Telegram","buttonHref":"https://t.me/oneBikePlsBot/desinfection"}
      ]
    }
    $json$::jsonb
  )
), updated_at = now()
where c.slug = 'desinfection';

-- Consultation catalogue only: no advertised price, availability promise, credentials,
-- guaranteed outcome, actual booking, or contact detail is fabricated.
-- daily_price=0 is only a NOT NULL schema compatibility value; the public
-- rent_price_label is explicitly "Стоимость после оценки". image_url is a real
-- uploaded asset, and rent_link is the item's service-mode catalogue route.
insert into public.cars
  (id, crew_id, make, model, description, image_url, daily_price, rent_link, type, specs, availability_rules, is_test_result, quantity)
-- Required by the original cars schema: daily_price=0 is neutral storage (UI label is "Стоимость после оценки"); image_url is the real uploaded hero asset; rent_link is a valid catalog route.
select
  s.id, c.id, '', s.model, s.description,
  'https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/desinfection/hero.png',
  0, '/franchize/desinfection?mode=service&vehicle=' || s.id, 'service',
  jsonb_build_object('service',true,'subtype','service','rent_price_label','Стоимость после оценки','subtitle',s.subtitle,'service_code',s.code,'booking_mode','consultation'),
  '{}'::jsonb, false, 1
from public.crews c
cross join (values
  ('desinfection-svc-insects','Насекомые','Опишите вид насекомых, места появления, площадь и сроки. Метод и стоимость согласовываются после уточнения задачи.','Насекомые','insects'),
  ('desinfection-svc-rodents','Грызуны','Опишите признаки присутствия грызунов, тип объекта и зоны. Объём и условия работ согласовываются отдельно.','Грызуны','rodents'),
  ('desinfection-svc-sanitation','Дезинфекция','Укажите назначение помещения, площадь и причину обращения. Состав работ согласовывается индивидуально.','Дезинфекция','sanitation')
) as s(id,model,description,subtitle,code)
where c.slug = 'desinfection'
on conflict (id) do nothing;

-- Calculator contract: set specs.price_per_m2_rub and optionally specs.minimum_price_rub
-- only after operator confirmation. Leave absent until verified; the modal then offers consultation.
-- Verify exactly one crew, three expected services, null prices and theme.
select slug, metadata->'franchize'->'version' as version,
       metadata->'franchize'->'theme'->'palettes' as palettes
from public.crews where slug = 'desinfection';
select id, model, type, daily_price, image_url is not null as has_image_url,
       rent_link is not null as has_rent_link, specs->>'booking_mode' as booking_mode,
       specs->>'rent_price_label' as public_price_label,
       specs->>'price_per_m2_rub' as price_per_m2_rub, specs->>'minimum_price_rub' as minimum_price_rub
from public.cars
where crew_id = (select id from public.crews where slug = 'desinfection')
  and id in ('desinfection-svc-insects','desinfection-svc-rodents','desinfection-svc-sanitation')
order by id;

-- SAFE DEFAULT: inspect results, then obtain explicit approval before replacing
-- this ROLLBACK with COMMIT in a reviewed production execution.
rollback;
