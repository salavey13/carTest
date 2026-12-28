# BIKE CITY — ROCK POSTER COMES ALIVE (v7)

**Статус: доставлен. Все 11 гейтов зелёные, failure museum ALL GREEN.**

## Deliverables (`/home/z/my-project/download/bike-city-rock-poster/`)

| Файл | Что это |
|---|---|
| `bike-city-rock-poster-v1.mp4` | 28.0s, 1080×1920@30, h264 High yuv420p tv/bt709, aac 48k, faststart. Основной кандидат |
| `bike-city-rock-poster-safe.mp4` | тот же контент, crf20/level 4.0 — максимально совместимый мастер |
| `bike-city-climax-candidates.mp4` | C1 (на дропе f523) / C2 (−2 кадра) / C3 (антиципация+zoomkick), с аудио |
| `bike-city-loop-test.mp4` | END→START ×3 из готового файла: тёмный эндкард → тёмный hook (match cut) |
| `contact-sheet-phone.png` | 12 кадров 270×480 из финала |
| `typography-candidates.png` | 8 шаблонов движка + глиф-чек кириллицы |
| `contrast-analysis.png` + `contrast-decisions.json` | замер яркости/краёв в зонах текста + выбранные обработки |
| `beat-analysis.png` + `beat-map.json` | энергия/онсеты/басс, окно 7.455–35.455, климакс → 17.445s |
| `asset-manifest.json` | 12 ассетов: путь, роль, provenance, sha256, allowed_use |
| `delivery-report.json` | гейты, климакс, verified-content, sha256 |
| `engine-comparison.json` | T0/T1/T2 замеры |
| checksums: см. ниже | |

## Как воспроизвести

```bash
cd /home/z/my-project/cartest/docs/reels/rock-poster
python3 build_rock_poster.py prepare   # манифест, постер, маска, QR
python3 build_rock_poster.py stage1    # 21 сцена, ровно 840 кадров
python3 build_rock_poster.py solver    # contrast solver по stage1
python3 build_rock_poster.py typo      # 8 PNG-групп типографики
python3 build_rock_poster.py stage2    # v1 + safe
python3 build_rock_poster.py gates     # D1–D9 + safe-гейты
python3 extras.py                      # климакс-кандидаты, луп-тест, листы, отчёты
python3 engine_compare.py              # T0/T1/T2 (браузерную часть см. engine-comparison.md)
cd tests/regressions && python3 run_all.py   # failure museum, ALL GREEN
```

## Гейты (последний прогон)

D1 duration=28.000 · D2 h264/High/1080×1920/yuv420p/30 · D2a aac/48000/2 ·
D3 faststart moov<mdat · D4 полный decode чисто · D6 катов сетке ≤0.03s ·
D7 дедуп текста (бренд — исключение) · D8 QR декодируется из готового файла ·
D9 nb_frames=840 · SAFE yuv420p+faststart.

## Честные ограничения

1. **Дата события не указана** — сайт говорит «Ещё дату объявим». Дата из
   брифа ULTRACOOK (01/01/2027) отклонена как галлюцинация. Дейт-тейковер
   построен на «СКОРО.» — это текст из реального UI.
2. **Плейты — концепт-визуализация**, не фото заведения (сам сайт так их
   помечает в OG). В манифесте помечено; криминала в «атмосферных сценах»
   нет, но подавать как фото помещения нельзя.
3. **UI-записи переиспользованы** из сессии v5 (подлинный /bike-city, 390×844).
   Пересъёмка не выполнялась — landing.webm/github.mp4 не использованы.
4. **HyperFrames (T2/T3) не доведён**: upstream renderer не установлен;
   HTML-путь проверен статик-скриншотом, бенчмарк не фейкался. Дефолт —
   FFmpeg+overlay (T1), разница с T0 измерена (контраст 220 vs 69).
5. **Выбор климакс-кандидата** — по измерению онсета (17.445) и конструкции;
   финальное слово за человеческим просмотром C1/C2/C3.
6. Движок-сравнение сделано на hook-сегменте, не на полных 4×28s рендерах.
7. `contrast_solver` — эвристика по видео-сэмплу, **не** WCAG-клеймо.
8. Музыка не в репо (домашнее правило). **CC-BY 4.0: при публикации указать
   «Volatile Reaction — Kevin MacLeod (incompetech)»**.

## Креативный скоринг (самооценка по §14, без самообмана)

hook 13/15 · типографика 17/20 · композиции 8/10 · движение 7/10 ·
синхрон 13/15 · эмоция 12/15 · читаемость 9/10 · доставка 5/5 = **84/100**
— «strong experimental result». До campaign-grade не дотягивает:
следующий прыжок — реальная съёмка/interface-хореография и финальный
выбор климакса человеком.

## Checksums (sha256, первые 16)

См. `delivery-report.json` → `files_sha256_16`; полные:
`sha256sum /home/z/my-project/download/bike-city-rock-poster/*.mp4`
