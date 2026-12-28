# STORYBOARD v7 PRO — зимний гараж-сейл, электро, PRO-look (28.12.2026)

v6 → v7. **Сцены, сабы, тайминги, переходы — без единого изменения** (бит-синхрон
v6 сохранён, интро-стык 1.4 с на ударе). Собрано `pipeline/mux_pro.py` — тот же
PRO-конвейер, что у irbis v13:

1. **Грейд «зимнее кино»**: unsharp 0.35, contrast 1.05, saturation 1.07,
   холодные тени 0.05, vignette PI/4.8, зерно alls=5.
2. **Параллакс-снегопад** (seed 21 — свой рисунок, не копия irbis): 3 слоя,
   blend=screen в RGB; рампы 0.9→2.2 вползает, 33.8→35.3 тает — ноль на QR.
3. **Сабы PRO**: текст/тайминги/акцент/позиция v6 без изменений; стиль
   fontsize 58, spacing 1.2, outline 3.2, shadow 1.6, glow \blur 1.2.
4. **Аудио PRO**: loudnorm I=-14 LUFS, TP −1.5, afade-out 0.9 с, aac 192k,
   48 кГц. Музыка v7 плотнее — [2..5] = −13.0 дБ, max −1.5 дБ (лимитер держит,
   клиппинга нет; платформы сами нормализуют громкость).
5. **Кодек**: x264 medium, CRF 18, high profile. Файл 39 МБ против 11 МБ.

Гейты v7 (PASS): h264+aac 48 кГц, 1080×1920@30, 41.67 c (= v6); сабы — та же
сигнатура, что у одобренного v6 (низ-центр). Сравнение до/после:
`compare-electro-v6-v7.png`. Финал: `download/winter-electro-reel/vipbike-winter-electro-v7.mp4`.

Воспроизведение:
```
python3 pipeline/snow_overlay.py --duration 42.5 --seed 21 \
  --fade-in 0.9:2.2 --fade-out 33.8:35.3 --out download/winter-electro-reel/snow_overlay.mp4
python3 pipeline/mux_pro.py vipbike-winter-electro-v7/recipe.json
```
