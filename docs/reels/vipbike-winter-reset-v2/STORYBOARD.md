# VIP BIKE — Winter Reset v2 («ЗИМА — НЕ ПАУЗА», playable delivery)

Дата: 2026-12-28. Раунд «recreate from scratch / make it play».

## Почему v1 не играл (root cause, верифицировано)

`vipbike-winter-reset-v1.mp4` был собран в **H.264 High 10 / yuv420p10le**
(10-bit), тегирован full-range (`color_range=pc`). Файл валиден (полный
декод чистый), но High10 не поддерживается большинством браузеров,
Android-декодеров и соцсетей → «video has error playing».

Fix: 8-bit end-to-end. Конверсия `format=yuv420p` сразу на входе графа +
`scale=in_range=pc:out_range=tv` + теги bt709 → strict delivery
`h264 High / yuv420p / tv-range / +faststart`.

## Что изменилось в v2 (контент)

1. **«your text text» fix** — убраны дублирующие нижние сабы: каждое
   сообщение теперь живёт ровно один раз, в типографик-оверлеях
   (v1 дублировал модель/цену трижды: запечённые чипы + оверлей + саб).
2. **price_seq и price_yvolt регенерированы** (песочник съел 84-кадровые
   sequences до 0 и 2 кадров). Грамматика восстановления — пиксельный
   анализ price_gt: вход 5-6 кадров (модель+подзаголовок fade → цена
   pop 0.965→1.0), статичный hold, fade-out ×0.75/×0.5/×0.25.
   Метрики сняты с price_gt: Liberation Serif Bold ~200px + tracking
   0.045em, caps ≈142-148px, поле x=96, ink ≤900px.
   Цены/подзаголовки — только из WinterSale.tsx:
   Sequence Zero «Премиальный электрический спорт» 800 000 ₽;
   Y-VOLT Surge V «Флагманский электрический эндуро» 495 000 ₽.
3. Таймлайн НЕ тронут (бит-синхрон: climax candidate B @16.50/+0.18,
   выбран в climax-lab 3-кандидатным тестом). Snow запечён в базе,
   endcard-плита закрывает QR от снега.

## Таймлайн (22.6s, 30fps)

| t | сцена | типографика |
|---|-------|-------------|
| 0.0–2.5 | интро, почти чёрный + teal-glow | intro_slam @1.39 «ЗИМА. НЕ ПАУЗА.» |
| 2.95–4.25 | маска-кард | mask @3.05 «5 БАЙКОВ К ВЕСНЕ ГОТОВЫ» (typewriter) |
| 4.40–7.20 | Sequence Zero | price_seq @4.40 · 800 000 ₽ |
| 7.53–10.33 | Y-VOLT Surge V | price_yvolt @7.53 · 495 000 ₽ |
| 10.75–13.55 | Falcon GT | price_gt @10.75 · 372 000 ₽ |
| 13.44–16.24 | IRBIS SF300 PRO | price_sf @13.44 · 564 000 ₽ |
| 16.50–19.48 | климакс Falcon | climax_slam «НЕ ЖДИ ВЕСНЫ.» + climax_price «ОТ 280 000 ₽» |
| 19.65–22.6 | эндкард | endcard «ЗИМА РЕШАЕТ» + QR @19.65 |
| — | луп | fade-to-black 0.7s / fade-in 0.4s (намеренный луп через чёрное) |

## Гейты доставки (не галочки — проверено)

| Тест | v1-compatible | v2 |
|---|---|---|
| D1 duration 22.6±0.5 | PASS (22.613) | PASS (22.6) |
| D2 h264 High yuv420p 1080x1920@30 | PASS | PASS |
| D2a aac 48kHz stereo 192k | PASS | PASS |
| D3 faststart (moov раньше mdat) | PASS | PASS |
| D4 полный декод `-xerror` | PASS (×2) | PASS (×3) |
| QR реальное сканирование | — | PASS: `https://t.me/oneBikePlsBot/app` (pyzbar + cv2, кадр t=21.2) |
| Визуальный QA 8 моментов (phone size) | — | PASS (qa-sheet.png) |
| Дублирование текста | было 3 слоя | устранено (0 сабов, только оверлеи) |

## Статусы раунда

- **Playback: PASS** (8-bit H.264 High/yuv420p/tv/bt709, faststart)
- **Regression QA: PASS** (таймлайн/бит-синх не тронуты, грамматика
  оверлеев воспроизведена, geometry gates генератора PASS)
- **Creative QA: PASS с ремаркой** — цена-герой, дедуп текста, QR чистый;
  известный минор: «IRBIS SF300 PRO» на белом снегоходе контраст ниже
  желаемого (P1: авто-скриминг/подбор позиции текста).
- **Delivery accessibility: VERIFIED** (download/winter-reset-reel/,
  sha256 в delivery-report.json)

## Файлы

- `download/winter-reset-reel/vipbike-winter-reset-v2.mp4` — основной
  deliverable (13.2MB, 22.6s)
- `download/winter-reset-reel/vipbike-winter-reset-v1-compatible.mp4` —
  тот же v1 контент, playable derivative (P0 из плана «fix playback first»)
- Мастер 10-bit не выброшен: `download/winter-reset-reel/vipbike-winter-reset-v1.mp4`
  и base `reset-base-B_after.mp4` сохранены (master ≠ delivery).

## Воспроизведение

```bash
python3 docs/reels/pipeline/make_reset_overlays_v2.py   # регенерация price_seq/price_yvolt
python3 docs/reels/pipeline/build_reset_v2.py           # v1-compatible + v2 + гейты D1-D5
```

Пути в скриптах песочницы (/home/z/my-project/...) — при другом окружении
поправить константы в шапках. Оверлеи лежат в work/creative-reset/overlays
(вне репо, генерируются make_reset_overlays_v2.py + данные data_*.json).
