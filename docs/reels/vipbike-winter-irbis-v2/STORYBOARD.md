# STORYBOARD v2 FINAL — VIP BIKE «зимний гараж-сейл + IRBIS drop»

Формат: loop-cut (cookbook §7–8), 40.6s, RU, субтитры снизу (≤24 зн.).
Вертикаль: vip-bike (прокат/продажа), НН. Акцент: cyan #22D3EE + red #F04444.

Аудио: **Curse of the Scarab** (Kevin MacLeod, incompetech, CC-BY 4.0) —
трэп-бэнгер с настоящим дропом. Трим 15.78s→56.8s так, чтобы **дроп
(t=3.75 ролика) попадал ровно в кат на hero-секцию** — флеш-монтаж едет
по райзеру, payoff — на импакте (RMS ×2.7 на стыке, замерено).

Отличия от v1 (суперсет, v1 в `../vipbike-winter-irbis-v1/` — черновик):
- банер кампании больше не сплющен: pad 9:16 (blur-fill + центрирование,
  scripts/pad_banner_916.py);
- музыка: Rite of Passage → Curse of the Scarab; сетка катов
  **привязана к дропу** (t0 = drop − 5×BEAT, BEAT = 60/129.2);
- итог: vipbike-winter-irbis-v2.mp4, 40.6s.

## Сцены (сетка 129.2 BPM, кат №5 = дроп)

| # | id | источник | что на экране |
|---|----|----------|---------------|
| 0 | flash_banner | banner_916.jpg (carpix campaigns, pad 9:16) | электромото в снегу + неон гаража |
| 1 | flash_kicker | прод `/` t=0.30 | «ЗАБЕРИ СВОЙ БАЙК ЗИМОЙ…» |
| 2 | flash_irbis | прод `/` t=6.40 | «ЗИМНЯЯ ТЕХНИКА IRBIS» |
| 3 | flash_price | прод `/` t=2.60 | Y-VOLT Surge V · 499 000 ₽ |
| 4 | flash_atv | каталог-фото ATV 250 | квадро |
| 5 | **winter_hero — НА ДРОПЕ** | прод `/` t=0.25 | hold секции сейла (payoff) |
| 6 | winter_scroll | home_slow.mp4 (×3 слоу-мо) | сейл-карты → хранение → IRBIS |
| 7 | hook | cards.py | «ГАРАЖ / РАСПРОДАЖА» |
| 8 | **logo** | wordmark-карточка | **середина файла = автотхумбнейл** (гейт #21) |
| 9 | irbis_sf | каталог-фото SF300 PRO | дрейф-зум |
| 10 | irbis_sk | каталог-фото SK500 EFI | дрейф-зум |
| 11 | endcard | endcard.py | QR → t.me/oneBikePlsBot, «рок-версия: Bike City NY ↑» |
| 12 | loop | banner_916.jpg | повтор кадра №0 |

## Гейты (все зелёные на финале)

- дроп = кат №5: pre 0.038 → post 0.102 RMS на 3.75s ✓
- середина файла — логотип (mux thumbnail gate ✓);
- первый/последний кадр — один банер (луп ✓);
- verify_subs: BOTTOM ✓ CENTER ✓, blanks none;
- клипы длиннее offset+duration ✓.

## Не повторять

- crews.logo_url vip-bike = логотип Moto Selection (tildacdn) — карточка
  wordmark'ом; строку в БД чинить отдельно.
- mp3-трим: -ss неточен (~0.9с) — после трима ПЕРЕ-мерить дроп
  (drop_probe по music.wav) и только потом якорить сетку.
