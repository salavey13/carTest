-- Keep the crew-level logo and every supported franchise branding alias in sync.
-- CrewHeader reads franchize.header.logoUrl; standalone landing reads the canonical
-- public Storage object directly. This migration is intentionally idempotent.
begin;

update public.crews
set
  logo_url = 'https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga-logo-transparent.png',
  metadata = jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          coalesce(metadata, '{}'::jsonb),
          '{logoUrl}',
          to_jsonb('https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga-logo-transparent.png'::text),
          true
        ),
        '{franchize,branding,logoUrl}',
        to_jsonb('https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga-logo-transparent.png'::text),
        true
      ),
      '{franchize,header,logoUrl}',
      to_jsonb('https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga-logo-transparent.png'::text),
      true
    ),
    '{franchize,header,title}',
    to_jsonb('Технолига'::text),
    true
  ),
  updated_at = now()
where slug = 'technoliga';

commit;
