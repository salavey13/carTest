-- Correct the crew header logo URL in the public franchise metadata.
update public.crews
set metadata = jsonb_set(
  coalesce(metadata, '{}'::jsonb),
  '{franchize,header,logoUrl}',
  to_jsonb('https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga-logo-transparent.png'::text),
  true
),
updated_at = now()
where slug = 'technoliga'
  and metadata #>> '{franchize,header,logoUrl}' is distinct from 'https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga-logo-transparent.png';
