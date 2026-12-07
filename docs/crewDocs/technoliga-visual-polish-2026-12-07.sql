-- Technoliga visual polish: center the source logo asset, use the dimensional
-- engine cutaway as hero art, add one full-width visual pause, and expand the
-- gallery with conceptual engineering/measurement illustrations.
-- Safe to re-run: the rest-break is keyed by a stable marker in its title and
-- gallery entries are replaced by title rather than blindly appended.
with target as (
  select id, metadata
  from public.crews
  where slug = 'technoliga'
),
sections as (
  select
    t.id,
    t.metadata,
    jsonb_agg(
      case
        when s.section->>'type' = 'hero' then
          jsonb_set(
            s.section,
            '{heroImage}',
            '"/images/technoliga/engine-cutaway-3d.svg"'::jsonb,
            true
          )
        when s.section->>'type' = 'gallery' then
          jsonb_set(
            s.section,
            '{items}',
            (
              select jsonb_agg(item order by ord)
              from (
                select value as item, ord
                from jsonb_array_elements(coalesce(s.section->'items', '[]'::jsonb))
                  with ordinality as old(value, ord)
                where value->>'title' not in (
                  'Схема поверхности трения',
                  'Трансмиссия крупным планом',
                  'Контроль по измерениям'
                )
                union all
                select value, ord
                from jsonb_array_elements(
                  '[
                    {"image":"/images/technoliga/friction-surface-study.svg","title":"Схема поверхности трения","description":"Концептуальная иллюстрация контакта поверхностей. Не изображает фактический состав или гарантированный механизм действия ГТМ."},
                    {"image":"/images/technoliga/transmission-detail.svg","title":"Трансмиссия крупным планом","description":"Условная визуализация зубчатой передачи для объяснения направления услуги; не схема конкретного агрегата."},
                    {"image":"/images/technoliga/diagnostics-report.svg","title":"Контроль по измерениям","description":"Пример визуального представления замеров до и после. Значения и результаты должны вноситься только по фактическим измерениям."}
                  ]'::jsonb
                ) with ordinality as added(value, ord)
              ) all_items
            ),
            true
          )
        else s.section
      end
      || case
        when s.section->>'type' = 'story' then '{}'::jsonb
        else '{}'::jsonb
      end
      order by s.ord
    ) as updated_sections
  from target t
  cross join lateral jsonb_array_elements(t.metadata #> '{franchize,landing,sections}')
    with ordinality as s(section, ord)
  group by t.id, t.metadata
),
with_break as (
  select
    id,
    metadata,
    (
      select jsonb_agg(entry order by ord)
      from (
        select section as entry, ord * 10 as ord
        from jsonb_array_elements(updated_sections) with ordinality as x(section, ord)
        where not (
          section->>'type' = 'rest-break'
          and section->>'title' = 'Взгляд внутрь технологии'
        )
        union all
        select
          '{
            "type":"rest-break",
            "enabled":true,
            "eyebrow":"ТЕХНОЛОГИЯ В РАЗРЕЗЕ",
            "title":"Взгляд внутрь технологии",
            "subtitle":"Иллюстрация помогает представить устройство узлов. Это концептуальная визуализация, а не технический чертёж.",
            "src":"/images/technoliga/engine-cutaway-3d.svg",
            "opacity":0.94
          }'::jsonb,
          25
      ) ordered
    ) as final_sections
  from sections
)
update public.crews c
set metadata = jsonb_set(
  coalesce(w.metadata, '{}'::jsonb),
  '{franchize,landing,sections}',
  w.final_sections,
  true
),
updated_at = now()
from with_break w
where c.id = w.id;
