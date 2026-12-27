# STORYBOARD v1 — VIP BIKE «зимний гараж-сейл + IRBIS drop»

Формат: loop-cut (cookbook §7–8), ~39.6s, RU, субтитры снизу (≤24 зн.).
Вертикаль: vip-bike (прокат/продажа), НН. Акцент: cyan #22D3EE + red #F04444.
Аудио: Rite of Passage (Kevin MacLeod, CC-BY) — тот же трек, что и в
bike-city v5 → tandem audio signature (docs/reels/TANDEM_DROP.md).

Демо-данных нет: всё снято с ПРОДА (`/`, viewport 390×844) — цены,
наличие и «бейджи СНЕГОД» из живого каталога. Тик-проверка цен перед
выкатом: гайд §2.1 (инвентарь может меняться).

## Сцены (каждый кат — в долю такта 129.2 BPM)

| # | id | источник | что на экране |
|---|----|----------|---------------|
| 0 | flash_banner | carpix/campaigns/vip-bike-winter-garage-sale.webp | электромото в снегу + неон гаража |
| 1 | flash_kicker | прод `/` t=0.30 | «ЗАБЕРИ СВОЙ БАЙК ЗИМОЙ…» |
| 2 | flash_irbis | прод `/` t=6.40 | «ЗИМНЯЯ ТЕХНИКА IRBIS» |
| 3 | flash_price | прод `/` t=2.60 | Y-VOLT Surge V · 499 000 ₽ |
| 4 | flash_atv | ирбис-фото ATV 250 | квадро |
| 5 | winter_hero | прод `/` t=0.25 | hold на секции сейла |
| 6 | winter_scroll | home_slow.mp4 (×3 слоу-мо) | сейл-карты → хранение → IRBIS |
| 7 | hook | cards.py | «ГАРАЖ / РАСПРОДАЖА» |
| 8 | **logo** | wordmark-карточка | **середина файла = автотхумбнейл** (гейт #21) |
| 9 | irbis_sf | каталог-фото SF300 PRO | дрейф-зум |
| 10 | irbis_sk | каталог-фото SK500 EFI | дрейф-зум |
| 11 | endcard | endcard.py | QR → t.me/oneBikePlsBot, «рок-версия: Bike City NY ↑» |
| 12 | loop | banner.webp | повтор кадра №0 |

## Гейты

- середина файла — логотип (mux thumbnail gate ✓);
- первый/последний кадр — один банер (луп ✓);
- субтитры ≤24 знаков, снизу, центро (verify_subs BOTTOM ✓);
- клипы длиннее offset+duration (mux length gate ✓);
- перед выкатом: сверить цены с БД (гайд §2.1).

## Ошибки, которые уже выстрелили (не повторять)

- crews.logo_url vip-bike указывает на логотип Moto Selection (tildacdn) —
  карточка собрана wordmark'ом; строку в БД чинить отдельно.
- beat_snap'овский джиттер (±0.3с) шире флеш-гэпа 0.46с → каскад пушей;
  для стабильного бита сетка точная: cut = t0 + n×(60/129.2).
