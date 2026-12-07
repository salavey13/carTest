-- Apply only after the Technoliga-specific CrewLeadModal vehicle quiz is deployed.
-- Both primary landing CTAs open the in-page assessment modal; the crew-level CTA
-- remains a secondary route to the full service catalogue.
update public.crews c
set metadata = jsonb_set(
  coalesce(c.metadata, '{}'::jsonb),
  '{franchize,landing,sections}',
  (
    select jsonb_agg(
      case
        when section->>'type' = 'hero' then
          jsonb_set(section, '{primaryCtaHref}', '""'::jsonb, true)
        when section->>'type' = 'cta' then
          jsonb_set(section, '{buttonHref}', '""'::jsonb, true)
        else section
      end
      order by ord
    )
    from jsonb_array_elements(c.metadata #> '{franchize,landing,sections}')
      with ordinality as t(section, ord)
  ),
  true
),
updated_at = now()
where c.slug = 'technoliga';
