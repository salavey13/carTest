# REELS COOKBOOK — личные промо-ролики «4-я стена» + продукт-демо из страниц

Как за один вечер собрать вертикальный промо-ролик (1080×1920, 35–45с,
RU-субтитры, эпичная BGM) из живых страниц сайта + карточек. Всё
производится пайплайном `skills/reel-from-scrolls/` (recipe.json →
cards.py / record.sh / endcard.py / epic_music.py → mux.py → verify_subs.py).

Эталонные примеры:
- **★ GOLD STANDARD (story reel): `docs/reels/missions/20270101-chisto-tenant-v3-story-reel/`**
  — новый эталон, обязательный минимум для новых рилсов: 5 глав
  story-wise (hook → intrigue → details → climax → afterreel bonus) +
  mid re-hook, плашки из кода по hero-арту кампании, тёмная тема с
  ассертом ПЕРЕД каждой записью, сабы по центру кадра (Alignment 5)
  только над UI-сценами, склейки глав d=0.000s по замеренным онсетам
  трека, 2-pass loudnorm −14 LUFS, QR-гейт, полный decode + contact
  sheet QA. Выстраданные движковые уроки (settb на обоих входах xfade,
  инвариант сборки filter_complex, `cur = out` внутри цикла переходов)
  — в его EXECUTION-REPORT.md.
- Scroll-pipeline «4-я стена»: `docs/reels/bike-city-new-year-v4/`
  (рецепт + сторборд; v3 остался рядом для сравнения подходов переходов).

---

## 1. Формула «4-й стены» — 5 частей

Все последние залетевшие reels держатся одной скелет-структуры. Мы
воспроизводим её целиком (v1 имел только часть 3 — и это слабо):

| # | Часть | Длительность | Что на экране | Смысл |
|---|---|---|---|---|
| 1 | **Интро** | 4–5с + 6с лендинг | Карточка: аватар-круг, `@handle`, био с твистом («экс-разработчик, огромный стаж» → оранжевым: «этот сайт собрал ИИ») → скролл РЕАЛЬНОГО лендинга | Персона + интрига. Подпись: «ты скажешь „лол“ — и будешь прав: теперь каждый может сделать сайт» |
| 2 | **Хук** | 2–2.5с | Панч-карточка («ХОЧЕШЬ / ПОСЛОЖНЕЕ? / смотри ↓»), БЕЗ субтитра | Драм-пауза + удар BGM. Слова не нужны |
| 3 | **Шоу-офф** | 12–18с | 2–3 сцены уникальной фичи клиента (см. §3) | Только польза: что зритель МОЖЕТ, а не как устроено |
| 4 | **«Ты тоже можешь»** | 6с | ОДИН тёмный скриншот репо на GitHub (punch-зум) | «Тут уже посложнее — скорми агенту, получишь такое же». README-скролл НЕ показывать: простыня настроек пугает (ревью v3) |
| 5 | **«Ты всё ещё здесь?»** | 5с | Эндкард: «нужна помощь — просто напиши», QR на личный `t.me/<handle>`, крупный `@handle` | Мягкий CTA для тех, кто досмотрел (это горячие лиды) |

Почему это работает: части 1–2 цепляют персону и её «лол-момент», часть 3
фильтрует зрителей по желанию (попадёт в того, у кого та же боль — засчёт
количества роликов под разных клиентов), части 4–5 конвертируют: «я тоже так
хочу → попрошу агента → напишу автору».

**Разметка ссылок:** в видео НИКАКИХ ссылок и URL-слов — QR и хэндл только
на эндкарде, deep link клиента (например `t.me/oneBikePlsBot/bikecity`)
идёт в текст поста. Плейсхолдеры «link in description» не читают.

---

## 2. Продакшен-правила (выстраданные)

### Копирайтинг (RU)
- Субтитры — **хайлайты, не транскрипт**: 2–6 слов, один смысл на поп.
- Ширина строки: при fontsize 56 внизу — **≤24 знака**; более длинные
  фразы дробить на два саба, а не надеяться на автоперенос (ревью v3
  «сабы не влезают в экран»). Формулировки вычитывать вслух до
  «звучит как человек, а не как субтитры».
- Только польза. Запрещённые слова: «лендинг», «онлайн», «сервер»,
  «регистрация», путь `/bike-city`. Вместо них: «сайт», «считает сам»,
  «ты уже в Telegram», «всё по-настоящему».
- Один `|акцент|` на суб (цвет бренда). 1 акцентный суб на сцену.
- Пересечение сабов = FAIL в mux.py. Пауза между сабами ≥0.2с.
- На хуке и эндкарде сабов НЕТ — там своя крупная типографика.
- Покрытие таймлайна сабами 60–70%: тишина продаёт спокойствие.

### Субтитры ВНИЗ
Верхняя половина кадра у живых страниц перегружена (хедер, заголовки,
логотип). Все сабы кладём вниз: `"sub_style": {"alignment": 2,
"margin_v": 170}`. verify_subs.py проверяет нижнюю полосу автоматически.

### Переходы = cut ПО БИТУ (ревью v3)
xfade/stack перекрывают сцены — первые 0.6–0.7с следующей сцены
растворяются в хвосте предыдущей: «начало github и landing не видно».
Для «4-й стены» ВСЕ переходы = `cut`, а duration'ы сцен берутся из
`beat_snap.py` (целевые доли такта притягиваются к реальным онсетам
трека) — каждая склейка попадает точно в удар бочки, монтаж «дышит»
музыкой. Подробности — references/transitions.md скилла.

### Запись
- Записывать **с прода после merge** (не с превью и не с localhost), и
  только после того, как страница **полностью** загрузила картинки.
  Ленивые img не успевают за networkidle — record.sh делает preload-скролл
  всей страницы и ждёт `img=0`. Это лечит «svg-заглушки вместо фото».
- Viewport строго 390×844 (ассерт перед каждым клипом).
- Готовые клипы (моки, прошлые записи) подмешиваются сценой с `url: ""`.
- Моки допустимы, только если фича ещё не открыта на проде — и это надо
  честно помечать в STORYBOARD (сцены «self-play UI demo»).

### Музыка (эпик-трейлер, РЕАЛЬНЫЙ трек)
«MUSIC IS NOT EPIC ENOUGH» (ревью v3) — синтез больше не основной путь:
1. Скачать CC/CC-BY трек с явным битом (incompetech: `Rite of Passage`
   Kevin MacLeod — проверено: пульс autocorr 51.5, 129 BPM, «BUM BUM
   tra-ta-ta»; кредит ОБЯЗАТЕЛЕН в текст поста).
2. `bpm_probe.py track.mp3` — BPM + сила пульса; брать трек с
   autocorr > 10 (стабильный бит).
3. `beat_snap.py track.mp3 beats.json grid.json` — duration'ы сцен
   по долям такта (см. «Переходы»).
4. Подрезать трек от t0 (первая сильная доля) в `music.wav`.
5. ГЕЙТ финала: volumedetect max ≤ -1.5dB — AAC-кодек даёт ~+1.4dB
   overshoot на плотных мастерах; если 0.0dB — `audio.gain` 0.72 и перемотка.
`epic_music.py` (синтез) — фолбэк, если реальный трек недоступен.

### Карточки и гитхаб-кадр
`cards.py` рендерит intro/hook из секций рецепта. Аватар — из записи
клиента в БД (`public.users.avatar_url`: живой TG-аватар — «крутее»,
ревью v3; GitHub-аватар — запасной вариант). Панч хука авто-ужимается
до 980px («ПОСЛОЖНЕЕ?» влезает), но короткий панч всё равно бьёт сильнее.
Ken Burns: `zoompan_clip.py` → **libx264 ultrafast** (vp9 на 1080×1920 —
минута на клип); `--dur` = duration + 0.6s запас ( `-t` режется по кадрам
и гейт длины падает).

GitHub-сцена: `agent-browser set viewport 390 844` + `set media dark`,
open, networkidle, затем `eval` атрибутов `data-color-mode=dark` и
`data-dark-theme=dark`, скриншот ОДНОГО кадра (без README-скролла).
ГЕЙТ: средняя яркость PNG < 40 (PIL). Далее `zoompan_clip.py --mode
punch_drift --still` — панч-зум при появлении = подсветка гитхаба.

### Лендинг клиента перед записью (чек-лист ревью v4)
- Заголовки h1–h6: глобальный CSS даёт им `text-foreground` — на тёмном
  лендинге при светлой теме они ТЁМНЫЕ на тёмном. Проверять контраст
  заголовков на мобиле до записи; фикс — явный цвет на каждом заголовке
  (пример: BikeCityLanding.tsx, `text-[\#fff8f2]`).
- Логотипы в футерах: img с `w-auto` внутри `flex-col` растягивается на
  всю ширину (align-items:stretch) и сплющивается. Фикс — `self-start`.

---

## 3. Кастомизация под клиента (5 минут на ролик)

Шоу-офф = уникальная фича клиента; остальной скелет не меняется:

| Клиент / экипаж | Шоу-офф (сцены 4–6) | Акцент | Эндкард QR |
|---|---|---|---|
| **Bike City** (рок-бар) | Афиша событий → выбор столика на плане зала → билет с QR | orange `#f97316` | `t.me/salavey13` (часть 5); deep link `t.me/oneBikePlsBot/bikecity` — в пост |
| **VIP Bike** (прокат) | Каталог байков → карточка мото → бронь в Telegram | emerald `#10b981` | прокат-бот |
| **MotoSelection** | Зимнее хранение: тарифы → фото бокса → заявка | red `#ef4444` | менеджер |
| **Partner-CRM клиенты** | Та фича, ради которой клиент пришёл (у каждого она своя) | палитра клиента | хэндл клиента |

Логика дистрибуции: роликов много, у каждого свой showoff — алгоритм
сам найдёт зрителю «его» боль. Если зритель узнал свою ситуацию в части 3,
часть 4 («ты тоже можешь так же») конвертирует его в лид именно потому,
что он не разработчик и не должен разбираться.

Шаги кастомизации:
1. Скопировать `docs/reels/bike-city-new-year-v4/recipe.json` в новую папку.
2. Поменять `slug`, `outdir`, акцент (`sub_style.accent_bgr` — BGR!)
   и `endcard.accent` (RGB), секции `intro` (аватар+хэндл клиента или
   автора), `hook`, `endcard`.
3. `bpm_probe.py` + `beat_snap.py` под выбранный трек → duration'ы сцен.
4. Сцены шоу-оффа: url живых страниц клиента (+`click_text`, если нужен
   модал); карточки — `zoompan_clip.py`.
5. Переписать 12–17 сабов под фичу (правила §2, ≤24 знака).
6. `cards.py` → `record.sh` → `endcard.py` → `mux.py` → `verify_subs.py`.

---

## 4. Гейты перед публикацией (все обязательны)

1. `record.sh`: viewport-ассерты + `WARN img` не появился ни разу.
2. `mux.py`: FINAL duration = план ±1.0s (иначе гейт падает сам).
3. `verify_subs.py`: PASS — сабы в нижней полосе, по центру, кадры не пустые.
4. Ручной eyeball: 8 кадров по таймлайну (интро/хук/каждая сцена СО СТАРТА
   сцены/эндкард): нужная сцена видна с первого кадра, нужный саб, нет
   обрезанного текста, нет заглушек.
5. Аудио-дорожка присутствует (`ffprobe` → aac), volumedetect max ≤ -1.5dB,
   фейд-аут в конце слышен.
6. Скриншот гитхаба тёмный (яркость < 40) и виден без скролла.
7. Название файла: `<client>-<feature>-v4.mp4`, рядом recipe + STORYBOARD.

## 5. Известные грабли (полный список — SKILL.md, bugs #1–21)

Самые дорогие: 16:9-клипы из-за устаревшей сессии браузера (#1, только
переписывать, не «чинить» в посте); mpegts-concat молча теряет хвост (#2,
только filter_complex concat); сабы-пересечения (#4); QR на цветной плашке
не сканируется (#5, только белая); svg-заглушки на записи (#12, preload-
скролл); zoompan в vp9 — минуты на карточку (#13, только x264 ultrafast);
xfade/stack съедают старт сцены (#15, только cut по биту); AAC-overshoot
громкости (#17, gain 0.72); светлый GitHub на тёмном ролике (#19,
set media dark + гейт яркости).

## 6. Текст поста-шаблон (RU)

```
Экс-разработчик собрал сайт <клиент> с помощью ИИ — <польза одной строкой>,
всё прямо в Telegram.
Хочешь посложнее: попроси своего агента открыть github.com/salavey13/carTest —
вход через Telegram и любые фичи добавляются по одной просьбе.
<deep link клиента> Нужна помощь — @salavey13

Music: "Rite of Passage" — Kevin MacLeod (incompetech.com)
Licensed under Creative Commons: By Attribution 4.0
```

Ссылки в посте: deep link клиента (вход в продукт) + репозиторий (часть 4)
+ личный хэндл (часть 5). Больше ничего. Кредит музыки — обязателен (CC-BY).

## 7. v5 «loop-cut» (ревью v4): холодный вход, середина-обложка, луп

Что изменилось в пятой версии Bike City рола — и почему это новый дефолт:

1. **Никакого «я — экс-разработчик»**: личная заставка удалена. Первый кадр —
   самый сочный кадр продукта (флеш-монтаж 5×~0.46с: hero → афиша → план зала
   → билет-QR → тёмный github). Зритель за первую секунду видит ВСЁ, ради чего
   досматривают. Сабы в флеш-монтаже: одно обещание («вечер — за 30 секунд»).
2. **Середина файла = бренд-карточка** (`thumbnail_scene` + гейт #21):
   автообложка рилса — это кадр из середины, поэтому ровно в середину
   таймлайна ставится still-карточка с логотипом (logo_card.png: логотип,
   оранжевый разделитель, город). Гейт mux падает, если середина уехала.
3. **Луп**: последняя сцена повторяет первый флеш (тот же offset того же
   клипа) — финал растворяется в начало, ролл «зацикливается». Плюс общий
   fade-in/fade-out mux делает обе границы чёрными — склейка бесшовная.
4. **Лендинг без жертв**: offset 2.0 съел hero (скролл стартует на ~1.8с
   клипа) — герой вернули (offset 0.35, hold ~0.7с), а скролл замедлен x3
   пре-рендером (bug #20): медленно и гладко, «рассматривание», не прыжок.
5. Тайминги все — от beat_snap.py с анти-схлопыванием: два onset-пика могут
   поглотить границу сцены (0.0с сцена = битый concat) — планер двигает
   поздний кат на бит (MIN_GAP 0.42с).
6. Эндкард передан как still-сцена (не через блок endcard) — это позволяет
   поставить ПОСЛЕ него луп-флеш.

Гейм-чек добавки к разделу 4: кадр t=total/2 === бренд-карточка;
первый и последний кадры — один и тот же флеш; макс яркость фреймов
скролла стабильна (нет чёрных провалов от minterpolate).

## 8. Megacook: одна труба — любая вертикаль

Все вертикали живут на одном cartest-базисе (лендинг/каталог/корзина/buy-flow
в Telegram Mini App), поэтому cookbook — это ТРАФАРЕТ, а не разовый рецепт:

```
docs/reels/<vertical>-<feature>/
  recipe.json     — сцены/сабы/гейты этой вертикали
  STORYBOARD.md   — shot list + гейты контента (что проверить ДО записи)
```

Шаблон сцено-структуры (подставь URL/клипы/сабы вертикали):

| # | сцена | что показывает | время |
|---|-------|----------------|-------|
| 1 | cold-open флеш ×4–5 | 4–5 самых сочных кадров (цена! карта! QR!) | ~2.3с |
| 2 | hero/лендинг | фронт вертикали, hold + медленный скролл x3 | ~10с |
| 3 | хук-карточка | вопрос-провокация («Хочешь посложнее?») | ~2.4с |
| 4–5 | глубина продукта | 2 ключевых флоу (каталог → карточка → действие) | ~11с |
| 6 | **thumbnail-карточка** | логотип вертикали (гейт #21) | ~1.2с |
| 7–8 | финальный флоу + CTA | то, ради чего жали | ~11с |
| 9 | эндкард QR | deep link вертикали | ~2.5с |
| 10 | луп-флеш | повтор кадра №1 | ~0.5с |

Правила megacook:
- «recipe IS the product»: новый ролл = копия шаблона, swap URL/сабов/акцента,
  re-run. Один акцент на вертикаль (цвет экипажа), сабы ≤24 символа.
- Слоу-мо всегда пре-рендером (bug #20); хук-карточки — cards.py/zoompan_clip.
- Гейт контента ПЕРЕД записью: цифры/цены/наличие сверены с БД (для
  vip-bike winter sale — guide §2.1: инвентарь-снапшот, никаких точных
  количеств Sequence Zero/Y-VOLT до подтверждения владельцем).
- ПЕРЕЗАПИСЬ ПОСЛЕ ДЕПЛОЯ: перед финальным mux сравни дату записи клипов
  с датой деплоя UI-фиксов. Два реальных выстрела: #1432 (solid-black
  header) уехал в прод ПОСЛЕ записи — в риле остался старый заголовок;
  аудит-фикс (кнопка-замок «Билет получен ✓») — то же. Затронутые сцены
  перезаписываются через record.sh (url-сцены перезаписываются, без-url
  — reuse); моки пересобрать из текущих компонентов.
- Исполненные экземпляры шаблона: `docs/reels/vipbike-winter-irbis-v3/`
  (winter, 40.9с) и `docs/reels/bike-city-new-year-v6/` (40.2с) — оба на
  одном Volatile Reaction-триме и сетке 161.5 BPM, связка в
  `docs/reels/TANDEM_DROP.md`. История winter: v1 (Rite of Passage),
  v2 (Scarab — мимо: flux-«дроп» без low-band), v3 (финал). Уроки:
  mp3-трим плавает на ~0.9с — удары мерять ПО триму; «дроп» ищи
  bass_probe'ом (RMS 40–140Hz), не spectral flux'ом; якорить сетку к
  замеренному удару (t0 = hit − n×BEAT); для motion-сцен (панорамы,
  дрифт) у verify_subs есть акцентный фолбэк вместо frame-diff.


---

## HyperFrames integration — experimental, not production-approved

Read `skills/hyperframes-reels/SKILL.md` and `ATTACHMENTS.md`. Preserve the existing recorder, recipe schema, beat-snap, bottom-caption, image preload, QR and audio gates. HyperFrames is an optional editable motion engine; existing recipes remain unchanged.

The first benchmark must compare the same brief, verified facts, source assets, approximate duration and CTA across existing FFmpeg, HyperFrames and (if useful) hybrid. Record exact versions, commands, setup/render/iteration time, visual defects, mobile readability, factual integrity and maintenance cost in `docs/reels/hyperframes-evaluation.md`. No superiority claim without measured evidence.

For every attempt save intake → inventory → hook selection → shot plan → capture/generation → spec → rough cut → QA → fixes → delivery → lessons. Do not commit raw private attachments. Promote only demonstrated reusable lessons; retain failed attempts and exact recovery in the job report.


## CHISTO v5 → v6 owner review — 2027-01-01

The family-broadcast concept and the operator reveal at the measured source 14.060s hit were explicitly praised by the owner. Preserve that creative lock; v6 is a pacing/copy refinement, not a new concept.

Demonstrated owner feedback:
- A catalogue list repeated across three separate ~3s item scenes feels like a slow menu, especially when the options return again near the ending. Show all real options once in one continuous, readable catalogue sweep; then move to one genuine calculator/enquiry proof. Never repeat the service menu in the payoff or CTA.
- A quiet music breakdown is not permission for a static hold. Use motivated character business (look, gesture, pack, retreat, last antenna) so the comedy remains alive while the edit breathes.
- End jokes must land immediately at phone speed. Prefer the clean two-beat «ДВА ТАРАКАНА? / ЭТО УЖЕ КОЛОНИЯ.» over a double-negative explanation.
- Keep the exact musical climax when the owner praises it. A measured reveal cue is a story invariant; only flex adjacent scene durations and re-snap internal cuts to measured onsets.
- Keep the first act visually pure: mascot/family/TV only, operator absent until the reveal. The true product proof follows the reveal.
- Re-run the complete fake-door audit: any control-looking graphic needs a real working action; QR must pass both OpenCV and zbar; real app state must be captured after deployment; never fabricate a date picker, rate, booking, chat or customer reply.

This is evidence-backed owner direction for future service Reels, not a universal mandate to compress every catalogue. Keep titles large, show real item photos, and preserve enough dwell for phone readability.


## CHISTO v7 cinematic recook — 2027-01-02

Owner direction: “overhoul in every way possible, hollywoodify, less info more emotions”. This is a demonstrated alternative mode for a service promo, not a replacement for real product proof in every product reel.

- When the brief is emotional awareness rather than a detailed product walkthrough, don't force a long catalogue/calculator/date-picker tour. A family-led 22.77s dark-comedy story held attention through facial close-ups, domestic gestures, a door-light suspense cue and an eye-centred target lock; product categories appeared once as three quick flashes.
- Treat a supplied reference video as **REFERENCE_ONLY** unless the owner explicitly supplies it as usable footage. Borrow a broad grammar (shot scale, anticipation, acceleration), never its game frames, creator captions or identity.
- Re-analyse the exact supplied soundtrack on every mission. Do not reuse another cut's cue map. In v7, the new track's reveal transient was ≈14.12s and the cut landed at frame 424 / 14.133s (+13.3ms).
- Motion needs motivated story actions, not only Ken Burns: eye reticle closure, CRT scan, eye glint, dropped cup/crumbs, pulsing door seam and family retreat. Audit the actual contact atlas after each animation pass.
- Keep the scanner end-card static. Verify exact destination with both OpenCV and zbar on multiple frames; isolate the white QR plate for strict OpenCV decode when the full composition obscures detection.
- Rights and provenance are production gates: user-supplied audio is not automatically cleared for public sync; a vector stand-in must never be described as the real campaign photograph. Make substitutions explicit in the manifest and QA.
- Technical PASS is not a creative verdict. Watch the story and inspect key frames; retain full decode, actual motion review, audio metering and dual-decoder QR checks as separate gates.


## CHISTO v8 dual-track recook — 2027-01-02

Owner direction: preserve the family dark-comedy premise, improve the visual plates/foregrounds, and combine the original Hollywood cue for act one with the supplied Money4Nothing track for act two.

- **Analyse both tracks from scratch.** v8 uses the Hollywood window 0.163–14.150s and Money4Nothing 12.817–22.755s with a 120ms crossfade. The Hollywood source hit at 14.071s lands at 13.908s in the edit; operator reveal starts at 13.967s. Do not copy these timings into another cut.
- Split generated atlases into independent scene plates in code; keep genuine campaign cutouts as transparent foregrounds. Remove green spill/background with a soft mask when the source alpha still contains the plate.
- Give landscape plates a blurred environmental fill behind the full subject instead of cropping away the family/rat/spray. Service flashes must show the actual subject, not a title-only placeholder.
- Separate technical delivery tiers honestly: native 720×1280 render and optional 1080×1920 upscale. Never describe an upscale as extra source detail.
- QR gate: decode the QR from the finished encoded frame with zbar and compare the exact destination. OpenCV may detect the symbol yet fail to decode the full composite; do not call that a pass. Use a white quiet-zone plate.
- Audio gate: measure the AAC output, not just the intermediate WAV. Keep true peak safely below −1.5dBFS; this cut measured approximately −2.6dBFS after the safer gain stage.
- Rights gate remains unchanged: a user-supplied track is not automatically licensed for public synchronization/distribution.
- Creative/technical gates are separate: full decode and correct timings do not make a visually weak shot acceptable. Inspect the actual final contact sheet and watch the full story before approval.


## CHISTO v9 HYPE-NEWS-DROP — 2027-01-02

Owner accepted and posted v9. It is the strongest visual/hype jump in this CHISTO run so far, but the report and contact sheet reveal process lessons:

- The cold-open news grammar, split-stack reaction, macro eye crop, tenant card, drop-locked operator reveal, spotlight service circles, polaroids and animated word tiles give the cut a much stronger visual rhythm than v7/v8. Oswald VF was the right Cyrillic choice after Anton failed Ё/Й.
- The 14.861s operator reveal lands on the measured 129.2 BPM track drop. Keep source onset, output frame and visual action in one beat map; never time a reveal by feel.
- 32 crop windows are not automatically 32 distinct moments of motion. Some adjacent sampled frames are visually near-identical; judge movement by watching the encoded cut and proof clips, not by counting crops or effect names.
- The source script hardcodes `/home/z/my-project/...` paths and reads visual plates from a previous v8 extraction folder. This is a portability/reproducibility defect. Future renderers must be mission-root-relative/config-driven with declared inputs and hashes.
- Hype tricks must have a per-trick ledger: requested → implemented → visible in final → proof timestamp. A function existing in source does not prove it survived into the final render. Do not start a full render until the 0.5–1s effect proofs and low-res animatic pass.
- News-style graphics around a real geopolitical conflict are highly attention-grabbing but risky: they can be mistaken for an actual news bulletin and can date quickly. Make satire unmistakable, avoid unverified factual claims and don't exploit real civilian suffering as a cheap visual gag.
- Claims such as `24/7`, `ВЫЕЗД`, and `ГАРАНТИЯ` are operational promises; use them only when the business has confirmed them.
- QR was fixed after the quiet zone overflowed. Preserve the final-frame decoder test; the in-animation pop-in frame is intentionally not counted as scannable.
- Technical pass and owner acceptance are separate. The owner posted v9, but the renderer still needs the explicit hype ledger and self-contained mission contract before it is considered a reusable production pipeline.
