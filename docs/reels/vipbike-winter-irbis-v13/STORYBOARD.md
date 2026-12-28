# STORYBOARD v13 PRO — зимний гараж-сейл + IRBIS, PRO-look (28.12.2026)

v12 → v13. **Сцены, сабы, тайминги, переходы — без единого изменения** (бит-синхрон
сохранён: beats.json, интро-стык 1.4 с на ударе). Всё качество собрано вокруг
монтажа, новым рендерером `pipeline/mux_pro.py` (супerset mux.py, один проход,
аудио встроено — audio_mux.sh не нужен):

1. **Грейд «зимнее кино»** (recipe `look`): unsharp 0.35 (микро-резкость скроллов),
   contrast 1.05, saturation 1.07, холодные тени (colorbalance rs/bs 0.05),
   vignette PI/4.8, плёночное зерно alls=5 (temporal+uniform).
2. **Параллакс-снегопад** (`pipeline/snow_overlay.py`, seed 7): 3 слоя глубины
   (26/58/150 хлопков, яркость впечана в пиксели, blend=screen в RGB — в YUV
   screen розит хрому). Снег вползает 0.9→2.2 с (после интро) и тает 33.8→35.3 с
   — **ноль на QR-эндкарде** (сканируемость, проверено по кадрам 35.2/35.6).
3. **Сабы PRO**: тот же текст/тайминги/акцент EED322/низ margin 60, стиль
   upgrade — fontsize 58, spacing 1.2, outline 3.2, shadow 1.6, glow \blur 1.2
   (мягкий светящийся край).
4. **Аудио PRO**: loudnorm I=-14 LUFS (стандарт Reels/TikTok), TP −1.5,
   afade-out 0.9 с в хвосте (v12 обрывался по -shortest), aac 192k, 48 кГц стерео.
5. **Кодек**: x264 preset medium, CRF 18, high profile (было veryfast/22) —
   чистые панорамы и скроллы без блочности. Файл 36 МБ против 10 МБ.

Гейты v13 (PASS): h264+aac, 1080×1920@30, 41.67 c (= v12); RMS интро [0..1.2] =
−91 дБ (цифровая тишина); вход музыки 1.35/1.45 с без щелчка (−11.6/−12.2 dB,
max −3.6); музыка [2..5] = −16.2 дБ, max −4.9 дБ (клиппинга нет); сабы: та же
сигнатура verify_subs, что у одобренного v12 (низ-центр, «NOT-TOP» — устаревший
гейт старого верхнего стиля, не регрессия). Сравнение до/после:
`compare-irbis-v12-v13.png` (6 контрольных кадров, слева v12, справа v13).
Финал: `download/winter-irbis-reel/vipbike-winter-irbis-v13.mp4`.

Воспроизведение:
```
python3 pipeline/snow_overlay.py --duration 42.5 --seed 7 \
  --fade-in 0.9:2.2 --fade-out 33.8:35.3 --out download/winter-irbis-reel/snow_overlay.mp4
python3 pipeline/mux_pro.py vipbike-winter-irbis-v13/recipe.json
```
