-- ──────────────────────────────────────────────────────────────────────────
-- DESINFECTION crew menu fix — header.menuLinks toxic-v4 (2027-01-02)
-- Boss: "fix desinfection's menu links that lead to franchize subpages
-- (currently all links lead to sections in landing :))"
--
-- What changes
--   Every burger-menu entry now opens a REAL crew surface instead of a
--   /desinfection#… landing-section anchor:
--     Услуги      → /franchize/desinfection?mode=service            (catalog tab)
--     Насекомые   → …/desinfection?mode=service&vehicle=…-insects   (item card)
--     Грызуны     → …/desinfection?mode=service&vehicle=…-rodents   (item card)
--     Дезинфекция → …/desinfection?mode=service&vehicle=…-sanitation(item card)
--     О нас / Контакты → generic franchize subpages for this crew.
--   The deep-link vehicle ids are the live public.cars rows hydrated by
--   desinfection-hydration-2026-12-31.sql (desinfection-svc-*), never guessed.
--   The web landing keeps its own header (anchors + /desinfection/services/*
--   content links) — anchors stay reachable on the landing page itself.
--
-- Rollback: restore the previous array from this file's header comment.
-- Previous (toxic-v3): [{"Услуги","/desinfection#services"},
--   {"Насекомые","/desinfection/services/insects"},
--   {"Грызуны","/desinfection/services/rodents"},
--   {"Дезинфекция","/desinfection/services/sanitation"},
--   {"Как это работает","/desinfection#process"},
--   {"Для бизнеса","/desinfection#business"},{"FAQ","/desinfection#faq"}]
-- ──────────────────────────────────────────────────────────────────────────

begin;

update public.crews
set metadata = coalesce(metadata, '{}'::jsonb)
  || jsonb_build_object(
    'franchize', coalesce(metadata->'franchize', '{}'::jsonb)
      || jsonb_build_object(
        'version', '2027-01-02-desinfection-toxic-v4',
        'header', coalesce(metadata->'franchize'->'header', '{}'::jsonb)
          || jsonb_build_object(
            'menuLinks', $desinfection_menu_links_v4$[
              {"label": "Каталог", "href": "/franchize/desinfection"},
              {"label": "Услуги", "href": "/franchize/desinfection?mode=service"},
              {"label": "Насекомые", "href": "/franchize/desinfection?mode=service&vehicle=desinfection-svc-insects"},
              {"label": "Грызуны", "href": "/franchize/desinfection?mode=service&vehicle=desinfection-svc-rodents"},
              {"label": "Дезинфекция", "href": "/franchize/desinfection?mode=service&vehicle=desinfection-svc-sanitation"},
              {"label": "О нас", "href": "/franchize/desinfection/about"},
              {"label": "Контакты", "href": "/franchize/desinfection/contacts"}
            ]$desinfection_menu_links_v4$::jsonb,
            'quickActions', $desinfection_quick_actions_v4$[
              {"label": "Выбрать услугу", "href": "/franchize/desinfection?mode=service", "icon": "FaShieldAlt"}
            ]$desinfection_quick_actions_v4$::jsonb
          )
      )
  ),
  updated_at = now()
where slug = 'desinfection';

-- Fail closed unless the crew exists, the version moved to v4 and every
-- menu href points at a franchize surface (no bare landing anchors left).
do $$
declare
  v_anchors integer;
begin
  if (select metadata->'franchize'->>'version' from public.crews where slug = 'desinfection')
      is distinct from '2027-01-02-desinfection-toxic-v4' then
    raise exception 'Desinfection metadata version was not bumped to toxic-v4';
  end if;

  select count(*) into v_anchors
  from jsonb_array_elements((select metadata->'franchize'->'header'->'menuLinks' from public.crews where slug = 'desinfection')) as link
  where link->>'href' like '/desinfection#%';

  if v_anchors <> 0 then
    raise exception 'Desinfection menu still contains % landing-section anchors', v_anchors;
  end if;
end
$$;

commit;

-- Post-commit verification:
select c.slug,
       c.metadata->'franchize'->>'version' as metadata_version,
       c.metadata->'franchize'->'header'->'menuLinks' as menu_links,
       c.metadata->'franchize'->'header'->'quickActions' as quick_actions
from public.crews c
where c.slug = 'desinfection';
