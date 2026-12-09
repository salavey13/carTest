-- Correct the transmission service image URL after the raster asset migration.
update public.cars
set image_url = 'https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga/technoliga-service-transmission.webp'
where crew_id = 'c1029fd8-9e66-4d3b-a917-de47a0667807'
  and id = 'technoliga-svc-transmission'
  and image_url is distinct from 'https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga/technoliga-service-transmission.webp';
