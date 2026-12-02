-- Update Reels League leadership after the president handover.
-- No personal contact URL was supplied for Dmitry, so remove the previous
-- president's Telegram address rather than carrying it over.
update public.crews
set metadata = jsonb_set(
  jsonb_set(
    coalesce(metadata, '{}'::jsonb) #- '{franchize,contacts,telegram}',
    '{reelsLeague,president}',
    jsonb_build_object(
      'name', 'Дмитрий Белов',
      'role', 'Президент лиги',
      'platformInviteStatus', 'not_invited'
    ),
    true
  ),
  '{franchize,footer,socialLinks}',
  jsonb_build_array(
    jsonb_build_object('href', 'https://t.me/+Cm8UjLPriCwwMDEy', 'label', 'Чат лиги'),
    jsonb_build_object('href', 'https://t.me/mediadvizh_bot', 'label', 'Бот лиги'),
    jsonb_build_object('href', '/reels#president', 'label', 'Президент')
  ),
  true
),
updated_at = now()
where slug = 'reels-league';
