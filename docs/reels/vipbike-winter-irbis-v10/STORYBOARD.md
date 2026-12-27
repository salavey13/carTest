# STORYBOARD v10 FINAL — full-bleed карточки + климакс на бит раньше + луп-шов музыки (2026-12-27)

v9 → v10. Босс: «soo good but can be perfecter». Три правки + одна
общая для обоих рилов зимней пары:

1. **«VIP BIKE WINTER SALE» overlaps** в списке карточек 2-й части —
   бренд-лайн «VIP BIKE · WINTER GARAGE SALE» рисовался mm-анчором на
   y=1668, а note-строка выше (33px от y=1630) доставала до y≈1670.
   Фикс: бренд-лайн на y=1736, генератор ассертит зазоры
   (note→brand ≥ 30px, brand→саб-зона 1790 ≥ 25px). При переносе
   чипов на 2-ю строку стек пересчитывается пресетом (SK500 EFI и
   KTR250 переносятся).
2. **Climax transition ещё на бит раньше** (третий раз за кампанию):
   hero-reveal 3.368 → **2.997**. По кумулятивной сетке бит берётся у
   гибкой сцены ДО границы: `durs[0]-=BEAT, durs[4]+=BEAT` (баннер
   6→5 бит; флэши по 0.37s резать нельзя). Итог: импакт 3.74 на два
   бита ВНУТРИ героя, ускоряющийся флеш-монтаж сохранён. Проверка
   scene-detect по финалу: кат в [3.00..3.10] ✓.
3. **Луп-шов музыки** (босс: «starts with music from the end fading
   out over music start»): `scripts/make_loop_music.py` строит
   music_loop.wav — хвост трека (последние 2.9s, 38.1→41.0) фейдится
   ПОВЕРХ приглушённого старта (duck 0.40→1.00); аудио в финал —
   `scripts/audio_mux.sh` (-c:v copy, aac 192k). Громкость на
   шве: outro −11.6 dB → старт −11.2 dB (шаг ~0.4 dB — не слышно).
   Gain 0.50: AAC-овершут на клиппированном мастере до −1.1 dB peak,
   mean −13.9 dB ≈ одобренный v9 (−13.2).
4. **Фото карточек full-bleed 9:16** (босс: «pictures actually 9:16
   but you crop them to squares»): make_catalog_cards.py заливает
   фото на весь кадр 1080×1920 (источники уже 9:16), текст на
   скрим-градиенте. /tmp-источники погибли — генератор теперь читает
   workspace-пути (download/irbis_images_916/, carpix-mirror).

Гейты v10: verify_subs PASS (BOTTOM✓ CENTER✓), card-гейты (зазоры) ✓,
scene-detect кат 3.0 ✓, луп-аудио шов ≤0.4 dB ✓, peaks −1.1 dB ✓,
QR из кадра = t.me/oneBikePlsBot/app ✓, углы эндкарда тёмные ✓.
