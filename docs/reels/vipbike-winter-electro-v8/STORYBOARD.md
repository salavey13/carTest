# STORYBOARD v8 — TECH FIX: физика снега + грейд без шиммера (28.12.2026)

v7 → v8. Зеркало irbis v14 для электро-рилса: только технические фиксы,
сцены/сабы/тайминги/переходы v6/v7 не тронуты (41.667 c).

1. **Снег**: v1-генератор гнал хлопки ВВЕРХ (~−1000 px/с, баг смещения −40
   при каждом кадре). v2-физика: терминальные скорости вниз по слоям,
   заворачивание только у нижней границы. Пресет subtle, seed 21.
   Гейты: sim PASS (+228/+157/+88 px/с), декод файла PASS (+90 px/с, 100 % вниз).
2. **Грейд**: пер-сценный (`look.exclude_scenes`) — на градиентных
   карточках (интро/баннер-пан/flash_zero/hook/лого/кат-карточки/эндкард/луп)
   БЕЗ unsharp и БЕЗ per-frame шума (причина «gradient jitter» v7:
   временная std 0.48 → 0.00, база v6 восстановлена). Зерно 5 → 4.
3. Аудио/кодек без изменений: loudnorm −14 LUFS, x264 medium crf18.

Гейты v8 (PASS): 1080×1920@30, 41.667 c; интро −91 дБ; музыка [2–5]
−13.0 дБ, max −1.5 (лимитер держит); QR без снега. Сравнение:
`compare-electro-v7-v8.png`. Финал:
`download/winter-electro-reel/vipbike-winter-electro-v8.mp4`.

Воспроизведение:
```
python3 pipeline/snow_overlay.py --duration 42.5 --preset subtle --seed 21 \
  --fade-in 0.9:2.2 --fade-out 33.8:35.3 --out download/winter-electro-reel/snow_overlay.mp4
python3 pipeline/mux_pro.py vipbike-winter-electro-v8/recipe.json
```
