# BIKE CITY — ROCK POSTER COMES ALIVE (v7 / rock-poster-v1)

**БИК СИТИ — НОЧЬ, КОТОРАЯ НАЧИНАЕТСЯ В TELEGRAM.** 28.0s, 1080×1920@30,
840 кадров. Типографика = система motion-design, не рендер сабов (дедуп
гейт: каждое сообщение живёт ровно один раз; ASS-сабов в рилсе нет вообще).

## Таймлайн (кат — доля сетки 161.5 BPM, beat 0.3715s, max отклонение <0.03s)

| # | s | сцена | типографика | источник |
|---|------|-------|-------------|----------|
| 0 | 0.000–2.229 | hook: мотоцикл macro, push-in | IMPACT_STACK «НОВЫЙ / ГОД. / БЕЗ ТИШИНЫ.» | hero.webp crop fx=0.82 |
| 1 | 2.229–5.201 | world: сцена→бар→толпа | CONTRAST_LOCKUP панель «BIKE CITY · РОК-БАР…» | stage/bar/crowd |
| 2 | 5.201–8.916 | freeze-poster: duotone+halftone+torn | DATE_TAKEOVER «НОВОГОДНИЙ ВЕЧЕР / СКОРО.» | poster.png из hero |
| 3 | 8.916–11.145 | UI афиша, push-in | SCREEN_TO_WORLD «АФИША — УЖЕ В TELEGRAM» | events.webm |
| 4 | 11.145–13.374 | UI план зала | SCREEN_TO_WORLD «СТОЛИК — НА ПЛАНЕ ЗАЛА» | booking.webm |
| 5 | 13.374–17.089 | ритм-флэши по долям | SPLIT_NARRATIVE «МЕНЬШЕ ШУМА. / БОЛЬШЕ РОКА.» | success/crowd/booking/stage/events/hero |
| 6 | 17.089–21.917 | climax (импакт 17.445s = f523) | KINETIC_KEYWORD «ЛЮДИ. / МОТОЦИКЛЫ.» | crowd/bar/booking/success/stage |
| 7 | 20.433–21.917 | object-mask | OBJECT_MASK_REVEAL «РОК.» за силуэтом мотоцикла | stage bg + AI silhouette |
| 8 | 21.917–28.000 | resolution | SILENT_ENDCARD + LOOP_ECHO (QR, затемнение к hook-состоянию с 27.12) | color + QR plate |

## Verified content (каждый факт — с источником)

- Рок-бар Bike City, Большая Покровская, 20, Нижний Новгород — `app/bike-city/page.tsx`
- Событие «Новогодний вечер», дата **не объявлена** («Новый год · скоро», «Ещё
  дату объявим») — events.webm. Дата из брифа ULTRACOOK `01/01/2027`
  **отклонена как галлюцинация** — центральный «дейт-тейковер» построен на
  честном «СКОРО.»
- «Вход свободный · столик бронируется в Telegram» — events.webm (реальный UI)
- Афиша → столик на плане зала → бесплатный билет + QR в Telegram-боте —
  booking.webm / success.webm (реальные записи живого сайта)
- CTA/QR: `https://t.me/oneBikePlsBot/bikecity` — BikeCityLanding.tsx
- «Рок звучит ближе» — footer сайта
- 4 плейта hero/stage/bar/crowd — **концепт-визуализация** (OG сайта сам
  помечает: «не фотография реального заведения»); в манифесте помечено
- Музыка: Volatile Reaction — Kevin MacLeod (incompetech), CC-BY 4.0.
  Атрибуция обязательна при публикации. В репо музыка не кладётся (домашнее
  правило), файл: `download/bike-city-reel-v5/music.wav`

## Что нового против v6 (требование «recreate from scratch»)

1. Без ASS-сабов: вся копирайтинг-графика — 8 групп детерминированных
   оверлеев (typography.py, 10 шаблонов).
2. Freeze-poster (duotone+halftone+torn) и object-mask reveal — впервые.
3. Contrast solver: зоны текста измеряются по stage1-кадрам, обработка
   (direct/scrim/panel) выбирается по яркости+краям; IRBIS-регрессия
   (white-on-white) закрыта принудительным panel.
4. Beat map из спектрального потока (numpy STFT), окно 7.455–35.455 выбрано
   аналитически, климакс трека → 17.445s рилса.
5. Дедуп на уровне рецепта: тексты+чипы уникальны (D7), бренд-нейм —
   задокументированное исключение (reveal + CTA).
6. Failure museum: 15 регрессионных кейсов (tests/regressions), ALL GREEN.
