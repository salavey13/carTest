-- Idempotent visual metadata patch for ООО «Технолига».
-- The generic crew landing renderer supports heroImage as a foreground visual;
-- backgroundImage remains the atmospheric/background layer.
update public.crews c
set metadata = jsonb_set(
  coalesce(c.metadata, '{}'::jsonb),
  '{franchize,landing,sections}',
  (
    select jsonb_agg(
      case
        when section->>'type' = 'hero' then
          jsonb_set(
            jsonb_set(section, '{primaryCtaHref}', '"/franchize/technoliga"'::jsonb, true),
            '{heroImage}', '"/images/technoliga/engine-cutaway-3d.svg"'::jsonb, true
          ) || jsonb_build_object('heroImageAlt', 'Схематическая 3D-иллюстрация двигателя и узлов трения; не ремонтный чертёж')
        when section->>'type' = 'cta' then
          jsonb_set(section, '{buttonHref}', '"/franchize/technoliga"'::jsonb, true)
        else section
      end order by ord
    )
    from jsonb_array_elements(coalesce(c.metadata #> '{franchize,landing,sections}', '[]'::jsonb))
      with ordinality as t(section, ord)
    where section->>'type' <> 'gallery'
  ) || jsonb_build_array(
    jsonb_build_object(
      'type','gallery','enabled',true,'eyebrow','НАПРАВЛЕНИЯ ОБРАБОТКИ',
      'title','Технология — в деталях',
      'subtitle','Выберите узел, который хотите обсудить со специалистом. Иллюстрации показывают направления услуг, а не гарантированный технический результат.',
      'items', jsonb_build_array(
        jsonb_build_object('title','Двигатель','description','Обработка узлов трения двигателя после оценки состояния и применимости технологии.','image','/images/technoliga/service-engine.svg'),
        jsonb_build_object('title','Трансмиссия','description','Отдельная оценка типа трансмиссии, состояния агрегата и подходящего регламента.','image','/images/technoliga/service-transmission.svg'),
        jsonb_build_object('title','Комплексная обработка','description','Согласование объёма работ для двигателя и трансмиссии.','image','/images/technoliga/service-complex.svg'),
        jsonb_build_object('title','Консультация и оценка','description','Сбор данных автомобиля и предварительная оценка применимости до согласования работ.','image','/images/technoliga/service-consult.svg')
      )
    )
  ),
  true
),
updated_at = now()
where c.slug = 'technoliga';

update public.crews
set metadata = jsonb_set(coalesce(metadata, '{}'::jsonb), '{franchize,cta,buttonHref}', '"/franchize/technoliga"'::jsonb, true),
    updated_at = now()
where slug = 'technoliga';
