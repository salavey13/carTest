-- Wire the owner-provided compressed Technoliga raster assets into the
-- public franchise landing and service catalogue. Assets are already uploaded
-- to the public carpix/technoliga Storage prefix.
begin;
update public.crews
set metadata = jsonb_set(
  jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          jsonb_set(
            jsonb_set(
              jsonb_set(
                jsonb_set(
                  jsonb_set(
                    jsonb_set(
                      jsonb_set(
                        coalesce(metadata, '{}'::jsonb),
                        '{franchize,landing,sections,0,backgroundImage}', to_jsonb('https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga/technoliga-hero-bg.webp'::text), true
                      ),
                      '{franchize,landing,sections,0,heroImage}', to_jsonb('https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga/technoliga-engine-cutaway.webp'::text), true
                    ),
                    '{franchize,landing,sections,1,image}', to_jsonb('https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga/technoliga-engine-cutaway.webp'::text), true
                  ),
                  '{franchize,landing,sections,2,src}', to_jsonb('https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga/technoliga-engine-cutaway.webp'::text), true
                ),
                '{franchize,landing,sections,3,image}', to_jsonb('https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga/technoliga-friction-surface.webp'::text), true
              ),
              '{franchize,landing,sections,4,image}', to_jsonb('https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga/technoliga-diagnostics-report.webp'::text), true
            ),
            '{franchize,landing,sections,9,items,0,image}', to_jsonb('https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga/technoliga-service-engine.webp'::text), true
          ),
          '{franchize,landing,sections,9,items,1,image}', to_jsonb('https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga/technoliga-friction-surface.webp'::text), true
        ),
        '{franchize,landing,sections,9,items,2,image}', to_jsonb('undefined'::text), true
      ),
      '{franchize,landing,sections,9,items,4,image}', to_jsonb('https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga/technoliga-diagnostics-report.webp'::text), true
    ),
    '{franchize,landing,sections,9,items,5,image}', to_jsonb('https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga/technoliga-service-complex.webp'::text), true
  ),
  '{franchize,landing,sections,9,items,6,image}', to_jsonb('https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga/technoliga-service-consult.webp'::text), true
),
updated_at = now()
where slug = 'technoliga';

update public.cars
set image_url = case id
  when 'technoliga-svc-engine' then 'https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga/technoliga-service-engine.webp'
  when 'technoliga-svc-transmission' then 'undefined'
  when 'technoliga-svc-complex' then 'https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga/technoliga-service-complex.webp'
  when 'technoliga-svc-consult' then 'https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga/technoliga-service-consult.webp'
  else image_url
end
where crew_id = 'c1029fd8-9e66-4d3b-a917-de47a0667807'
  and id in ('technoliga-svc-engine','technoliga-svc-transmission','technoliga-svc-complex','technoliga-svc-consult');
commit;
