---
name: reel-from-scrolls
description: Production pipeline for creating viral 9:16 promo reels (MP4 with timed pop-in subtitles) from screen-recorded page scroll videos. Records pages with agent-browser at a strict mobile viewport, then muxes segments with ffmpeg into one 1080×1920 reel with ASS pop-in highlight subtitles, cinematic transitions (stack-overlay "page on top of page", xfade circleopen reveal, blur-fill), and a QR endcard. Use this skill whenever the user asks to "create a reel", "make a promo video from pages", "record scrolling video", "mux videos into one with subtitles", "make subtitles pop up", or wants a TikTok/Reels/Shorts-style promo from web pages — even if they don't say "reel" explicitly. Also use when improving or debugging an existing reel script.
---

# Reel from Scrolls — 9:16 promo reels from page scroll recordings

Turns live web pages into a subtitled vertical promo video, end to end:

```
recipe.json ──► cards.py ──► intro.png + hook.png (интро с аватаром / хук)
     │                              │ (zoompan_clip.py → intro.mp4 / hook.mp4 / github.mp4)
     ├──► record.sh ──► raw .webm scroll clips (390×844, все img догружены)
     ├──► endcard.py ──► endcard.png (QR на белой плашке)
     ├──► bpm_probe.py ──► BPM трека + сила пульса (реальный эпик-трек вместо синтеза)
     ├──► beat_snap.py ──► grid.json: duration'ы сцен по долям такта, каждый cut — в удар
     │
     ▼
mux.py ──► ONE mp4: 1080×1920@30, ASS pop-in subtitles (верх или НИЗ),
            transitions (cut по биту / stack / xfade), BGM с fade-out
     ▼
verify_subs.py ──► PASS: полоса сабов + центр + не-пустые кадры
```

Everything is **data-driven**: one JSON recipe describes scenes, subtitles,
transitions, endcard. Scripts do the rest. Edit JSON, re-run, done.

## When to use what

| Situation | Do |
|---|---|
| Fresh reel from N pages | Write recipe.json → `record.sh` → `endcard.py` → `mux.py` |
| Reels exist, only wording/timing changed | Edit recipe.json subtitles/scenes → `mux.py` (no re-record) |
| Subtitles must move / pop differently | Edit `SUB_STYLE` knobs in mux.py (documented below) |
| Карточки-интро/хук («4-я стена») | Секции `intro`/`hook` в рецепте → `cards.py` → `zoompan_clip.py` → mp4-сцены |
| Нужна эпичная музыка | РЕАЛЬНЫЙ трек (CC/CC-BY) + `bpm_probe.py` + `beat_snap.py` → cut по биту; кредит в текст поста |
| A clip came out 16:9 | Re-record it: see "Known bugs" #1 — never "fix" in post |
| На записи видны svg-заглушки вместо фото | record.sh сам делает preload-скролл; не убирай его (bug #12) |
| New transition ideas | Read `references/transitions.md` first — для «4-й стены» дефолт = cut по биту (bug #15) |

## Quick start (the whole pipeline)

```bash
# 0) sanity: ffmpeg + fonts + qrcode present?
ffmpeg -version >/dev/null && python3 -c "import qrcode" && echo OK

# 1) write recipe.json (see references/json-recipe.md for full schema)
# 2) record all scenes (viewport asserted, slow smooth scroll)
bash skills/reel-from-scrolls/scripts/record.sh recipe.json

# 3) QR endcard 1080×1920 (dark QR modules on WHITE plate — scanners)
python3 -I skills/reel-from-scrolls/scripts/endcard.py recipe.json

# 4) mux everything: filter_complex concat + ASS subs + transitions
python3 -I skills/reel-from-scrolls/scripts/mux.py recipe.json
```

Deliverable: `<outdir>/<slug>.mp4` (faststart, yuv420p — ready for Telegram/Reels).

## The recipe.json schema (memorize the shape)

```jsonc
{
  "slug": "my-reel",                  // output file name
  "outdir": "/abs/path",              // where clips + final land
  "width": 1080, "height": 1920, "fps": 30,
  "scenes": [
    {
      "id": "landing",
      "url": "https://example.com/",
      "file": "landing.webm",         // recorded clip
      "offset": 2.0,                  // skip N sec of clip start (settling)
      "duration": 7.0,                // use N sec of the clip
      "scroll_steps": 22,             // record-time: smooth scroll passes
      "fit": "blur-fill"              // cover | blur-fill | crop9x16
    },
    {
      "id": "modal",
      "url": "https://example.com/catalog",
      "file": "modal.webm",
      "click_text": "Веста",          // optional: click card before scroll
      "script": "optional raw JS after click (set dates, pick gear…)"
    }
  ],
  "transitions": [                     // BETWEEN scene[i] and scene[i+1]
    { "type": "stack", "dur": 0.7, "from": "top" },
    { "type": "xfade", "effect": "circleopen", "dur": 0.6 }
  ],
  "subtitles": [                       // POP-IN HIGHLIGHTS, not transcripts
    { "start": 0.8, "end": 3.1, "text": "Заявки в чатах?" },
    { "start": 3.4, "end": 6.5, "text": "|ОДИН| движок" }   // |word| = accent color
  ],
  "endcard": {
    "image": "endcard.png",           // produced by endcard.py
    "duration": 5.0,
    "qr_url": "https://t.me/yourlink",
    "title": "BRAND", "tagline": "витрина · каталог · бот",
    "cta": "демо за 2 дня", "handle": "t.me/yourlink"
  }
}
```

Full schema with every optional field: `references/json-recipe.md`.

## Subtitles: highlights, not captions

The subtitle track is the voice of the reel. Rules that made real reels work:

- **2–5 words per pop**, one idea at a time. "Заявки в чатах?" — not
  "В этом видео мы покажем как заменить заявки в чатах".
- **No overlap** between consecutive subs: gap ≥ 0.2s. mux.py FAILS on
  overlap (bug #4 below) — that's intentional.
- `|word|` marks an accent-colored word (brand color from the recipe).
  Use sparingly: 1 accent per sub, 4–6 per reel.
- Timed to **what is on screen NOW**, not to narration: the sub must
  name the thing the eye sees ("гир в модалке" while the gear selector
  is visible).
- Read the script out loud against a stopwatch before finalizing; total
  subs duration ≈ 60–70% of reel length (breathing room sells calm).

### Sub style knobs (defaults in mux.py `SUB_STYLE`)

**Alignment — главный выбор перед сборкой.** Два режима:
- `"alignment": 8` (дефолт) — верх-центр, MarginV ≈ 320: нижняя половина
  остаётся чистой под UI.
- `"alignment": 2` — НИЗ-центр, MarginV ≈ 170: когда верх кадра сам по
  себе информационно тяжёлый (лендинги с хедером, GitHub, карточки).
  Правило «4-й стены»: если в верхней половине есть и логотип, и текст
  страницы — сабы ВНИЗ. verify_subs.py сам проверяет нужную полосу.

Pop-in = `\fscx76→108→100` scale bounce + `\fad`.
Tune via recipe `"sub_style": {...}` — see json-recipe.md.

## Формула «4-й стены» (личный промо-ролик, 5 частей)

Проверенная структура личного бренд-ролика (всё в RU, субы ≤6 слов):
1. **Интро (4–5с)** — карточка из `cards.py`: аватар-круг + хэндл + био с
   твистом («экс-разработчик, а сайт собрал ИИ») + показ лендинга +
   «скажешь „лол“ — и будешь прав: теперь каждый может сделать сайт».
2. **Хук (2–2.5с)** — панч-карточка («ХОЧЕШЬ ЖЁСТКО?»), БЕЗ саба:
   драматичная пауза + импакт BGM продают сами.
3. **Шоу-офф (12–18с)** — 2–3 сцены уникальной фичи клиента (bike-city:
   афиша → столик → билет). Только польза, никаких «лендинг/сервер».
4. **«Ты тоже можешь» (6с)** — ТЁМНЫЙ СКРИНШОТ реального репо на GitHub
   (один кадр, БЕЗ скролла README — простыня настроек пугает нетехнического
   зрителя; ревью v3). `agent-browser set media dark` + атрибуты
   `data-color-mode` → скриншот → `zoompan_clip.py --mode punch_drift`
   (панч-зум = подсветка появления гитхаба). Сабы: «тут уже |посложнее|»,
   «скорми агенту — |получишь такое же|».
5. **«Ты всё ещё здесь?» (5с)** — эндкард: QR на личный t.me + хэндл.
   Сабов на эндкарде нет — коллизия с крупным текстом.

Аватар для интро — из записи клиента в БД (`public.users.avatar_url` —
живой TG-аватар, так «крутее» — ревью v3), не из GitHub.

Полный разбор и чек-лист кастомизации под клиента: `docs/reels-cookbook.md`
в репозитории salavey13/carTest.

## Transitions: cut по биту — дефолт «4-й стены» (v4+)

xfade/stack ПЕРЕКРЫВАЮТ сцены: первые `dur` секунд следующей сцены
растворяются в хвосте предыдущей — старт сцены зритель не видит (bug #15,
ревью v3: «github и landing начинаются посреди кадра»). Для личных
промо-роликов переходы = `cut`, а duration'ы сцен притягиваются к долям
такта трека — каждый cut попадает в удар бочки, монтаж «дышит» музыкой:

```bash
python3 bpm_probe.py track.mp3                 # BPM + autocorr-сила пульса
python3 beat_snap.py track.mp3 beats.json grid.json   # точные duration'ы сцен
# grid.json → duration'ы в recipe.json; все transitions = {"type":"cut"}
```

Полное меню переходов и их грамматика: `references/transitions.md`
(stack/xfade оставить для продукт-демо, где следующий кадр — повтор
предыдущего контента).

## Recording rules (record.sh)

- Viewport **390×844** asserted before EVERY clip (`innerWidth×innerHeight`
  must match exactly — see Known bugs #1 for why this is fatal if skipped).
- `networkidle` wait + settle (per-scene `settle_s`, default 3.5), затем
  **preload-скролл**: полная прокрутка вниз-вверх с ожиданием пока все
  `<img>` станут `complete && naturalWidth>0` — иначе на записи вылезают
  svg-заглушки (bug #12). Только потом клик/скрипт/запись.
- Сцена с пустым `url` + существующим файлом = переиспользование клипа
  (моки, старые записи) — record.sh печатает `reuse` и пропускает.
- Modal scenes: optional `click_text` (element whose text matches), then
  optional raw `script` for form filling (dates, gear selectors).
- Clip must be ≥ offset+duration+1s — record generously, trim in mux.
  Внимание: slow_scroll стартует с шага 6 (`seq 6 N`) — реальных движений
  на 5 меньше, чем `scroll_steps`; для клипа ≥9.8с бери ≥16 шагов.

## Known bugs (each one shipped a broken reel — do not re-learn them)

1. **16:9 clips from a stale browser session.** `agent-browser close` resets
   the daemon to its default viewport (1280×578 = landscape). If you record
   after a close without re-setting the viewport, every clip is landscape.
   record.sh sets viewport AND asserts it before each clip; if you write a
   custom recorder, you MUST do the same. Never "fix" a 16:9 clip in post —
   re-record.
2. **mpegts concat silently drops segments.** Concat via intermediate .ts
   files lost ~6s (the whole endcard) with no error. mux.py builds ONE
   `filter_complex` graph with `concat` filter — timestamps stay exact.
3. **trim past clip end = silent freeze-frame.** If scene.duration exceeds
   the recorded clip, `trim` holds the last frame. mux.py pre-probes each
   clip with ffprobe and FAILS if offset+duration > clip length − 0.3s.
4. **ASS subtitle overlaps.** Overlapping Dialogue lines stack into an
   unreadable pile (ASS renders both). mux.py validates sub intervals and
   fails with the offending pair.
5. **QR on accent background won't scan.** Dark-on-emerald fails phone
   cameras in half the cases. endcard.py always draws dark modules on a
   WHITE rounded plate (scanner-safe contrast).
6. **mjpeg extraction "Non full-range YUV" error.** When pulling check
   frames add `format=yuvj420p` to -vf (ffmpeg 7.x strictness).
7. **eval output is JSON-quoted.** `agent-browser eval "innerWidth"` returns
   `"390"` WITH quotes — strip quotes before comparing in shell assertions.
8. **xfade needs CFR AFTER trim.** `trim+setpts` resets the stream frame
   rate to 1/0 → xfade fails with "inputs needs to be a constant frame
   rate". Always order: `…,trim=duration=D,setpts=PTS-STARTPTS,fps=FPS`.
   Same applies after an `overlay,trim` chain (stack transition output).
9. **overlay x/y expressions use `t`, not `T`.** `T` is a geq-internal
   variable; in overlay position expressions it's "Undefined constant".
   geq alpha uses `T`; overlay position uses `t`.
10. **ffmpeg 7.x overlay cuts output at the FIRST input's end — even with
    `eof_action=pass`** (verified: 3s+2s-pad over 8s second input → output
    5s). The working stack mechanics: pad the INCOMING scene with a
    transparent `tpad start_duration=<acc>` (delayed start), fade its
    alpha in over `dur`, slide it with overlay x/y `(1-min((t-acc)/dur,1))`,
    then `trim=duration=acc-dur+dur_next` AFTER the overlay to get the
    exact timeline. The old scene auto-repeats its last frame after EOF,
    which is exactly the "frozen page underneath" look we want.
11. **Label pass-through is not a filter.** `[x1][old2];` is invalid
    graph syntax (exit 8). To reuse a chain's output label, reference it
    directly in the next filter's inputs — never "rename" it.
12. **SVG-заглушки вместо фото на записи.** Hero/галереи на ленивой
    загрузке НЕ успевают догрузиться к концу networkidle + settle — в кадре
    серые svg-плейсхолдеры (поймано на проде bike-city: hero догружался
    секунды спустя, вторая картинка ждала скролла). record.sh делает
    preload-скролл всей страницы и ждёт `img===0`; не отключать.
13. **zoompan+libvpx-vp9 на 1080×1920 — минута на клип.** Карточные
    Ken Burns-клипы рендери в libx264 `-preset ultrafast` (mp4-контейнер):
    секунды вместо минуты, mux.py читает любой контейнер.
14. **Музыка длиннее видео** — ок: mux.py делает `afade out` + `-shortest`.
    Музыка КОРОЧЕ видео — не ок: тишина в хвосте. `--total` = план mux + ≥0.5s.
15. **xfade/stack съедают старт следующей сцены** (ревью v3: «начало github
    и landing не видно»). Перекрытие `dur` растворяет первые кадры новой
    сцены в хвосте старой. Лечение для «4-й стены»: все transitions = cut,
    duration'ы — от beat_snap.py (см. Transitions выше). xfade/stack —
    только когда следующий кадр повторяет предыдущий контент.
16. **zoompan `-t` режется по кадрам**: -t 5.712 даёт клип 5.700 (171 кадр),
    а гейт mux требует offset+duration+0.3 → FAIL. Рендери карточные клипы
    с запасом ≥ +0.6s (zoompan_clip.py --dur = duration+0.6).
17. **Мастеринг трека на 0dBFS** — volumedetect финала: max_volume 0.0dB
    клипует на части плееров. Гейт: max ≤ -0.5dB, иначе `audio.gain` 0.85
    и перемотка.
18. **Хук шире 1080px**: панч 128px влезает только на ≤8 символов
    («ПОСЛОЖНЕЕ?» = 10 — обрезался). cards.py теперь сам ужимает шрифт до
    max_w=980 — правило «≤8 символов» больше не критично, но короткий
    панч всё равно бьёт сильнее.
19. **GitHub по умолчанию светлый** — на тёмном ролике светлый скриншот
    выглядит чужим. `agent-browser set media dark` до open + после загрузки
    `eval` атрибутов `data-color-mode=dark`/`data-dark-theme=dark`, затем
    ГЕЙТ: средняя яркость скриншота < 40 (PIL). Снимок — ОДИН кадр,
    без скролла README.
20. **Слоу-мо в посте (v5)**: `setpts=k*PTS` делает поток VFR — minterpolate
    ставим ПОСЛЕ setpts и ДО `fps=CFR`. Но mci-интерполяция на 1080×1920
    ест минуты и гигабайты (в песочнице — OOM-килл). Лечение: пре-рендер
    замедленного куска ОТДЕЛЬНО на нативном разрешении клипа и быстрым
    blend-интерполятором:
    `ffmpeg -ss 1.5 -t 3.5 -i clip.webm -vf "setpts=PTS*3,framerate=fps=30,format=yuv420p" -an -crf 18 slow.mp4`
    — затем в recipe это обычный клип (`landing_slow.mp4`, speed не нужен).
    `scene.speed` в mux.py оставлен для коротких кусков (≤3s display).
21. **Автообложка рилса = середина ФАЙЛА** (v5): платформы берут превью из
    середины, поэтому в recipe есть `thumbnail_scene`, а в mux — ГЕЙТ:
    середина total обязана попасть внутрь указанной сцены (±0.12s),
    иначе FAIL. Ставь в середину бренд-карточку (`scene.image`, still),
    а не случайный кадр скролла. Для кат-таймлайна: сумма длительностей
    до и после thumbnail-сцены должна совпадать (± длина самой карточки).

## Speed, stills and the thumbnail scene (v5 knobs in recipe.json)

```jsonc
{
  "thumbnail_scene": "logo",                  // мид-фрейм = автообложка (гейт #21)
  "scenes": [
    { "id": "hero", "file": "hero.webm", "offset": 0.35, "duration": 3.0 },
    { "id": "slow", "file": "slow.mp4", "duration": 9.3 },        // пре-рендер x3 (bug #20)
    { "id": "logo", "image": "logo_card.png", "duration": 1.2 },  // still-кадр (-loop 1)
    { "id": "zoom", "file": "b.webm", "duration": 1.5, "speed": 2, "smooth": false }
  ]
}
```

- `scene.image` — still-кадр из PNG: бренд-карточки, логотип, эндкард как
  обычная сцена (значит ПОСЛЕ эндкарда можно поставить ещё сцену — например,
  повтор первого флеша для луп-структуры).
- `scene.speed` + `scene.smooth` — пост-слоу-мо прямо в mux (короткие куски;
  длинные — пре-рендер, bug #20).
- Гейт длины клипов учитывает speed: `offset + duration/speed + 0.3 ≤ len`.

## Self-verification (always, before declaring done)

mux.py already runs checks 1–3 at build time. After the build, run:

```bash
ffprobe -v error -show_entries format=duration \
  -of csv=p=0 <final>.mp4            # ≈ sum(durations)+endcard ±0.5s
```

Then the frame-diff sub check (proves subs render, and WHERE):

```bash
# frame WITH subs vs same frame from clip chain WITHOUT subs:
# diff pixels must cluster in the expected band (top half) and be centered
python3 - << 'EOF'
# extract frame at t from final; rebuild same frame from source clip with
# same fit filter, no ass; count pixels differing > 60 in top 20% band.
# PASS: > 1000 changed px, bbox center-x within 5% of frame center,
# bbox y inside top 35% of frame. See scripts/verify_subs.py.
EOF
python3 -I skills/reel-from-scrolls/scripts/verify_subs.py recipe.json
```

And eyeball: pull 6 frames across the timeline (t = 10%, 25%, … 90%)
with `format=yuvj420p`, check they are not blank (PIL histogram) and
each shows the intended scene + sub.

## Full-power advice (beyond the pipeline)

- **Storyboard first, record second.** Write the 6–10 sub highlights
  BEFORE recording; they define which pages and which in-page moments
  (modal open, date pick, gear toggle) you must capture. Recording
  without a storyboard produces unfollowable scroll soup.
- **The underneath-reveal grammar** (your best move): start on the
  platform landing (stack-slide the catalog over it), then open the
  modal as ANOTHER stacked card — the viewer literally sees depth:
  "site → catalog → configurator" as physical layers. Finish with a
  `circleopen` into the QR endcard ("and inside — the way in").
- **Speed ramping sells calm→power**: record everything slow; in mux
  keep hero/landing scenes at 1.0, montage tail at `setpts=0.5*PTS`
  (2× speed). Contrast is the drama.
- **Accent discipline**: one brand accent color per reel (match the
  crew's landing palette). Subs white + accent words; endcard same
  accent. A reel with two accents looks like a template.
- **Silence is fine**: do not add music in ffmpeg (licensing + mux
  complexity); deliver muted — owners add trending audio in the app
  (Reels/TikTok algorithm rewards native audio anyway).
  ИСКЛЮЧЕНИЕ — «4-я стена»: эпик-трек ВШИТ в ролик (требование v2/v3).
  Берём реальные CC/CC-BY треки с явным битом (incompetech и подобные):
  `Rite of Passage` (Kevin MacLeod, CC-BY — проверено: autocorr-пульс 51.5,
  129 BPM) — и ОБЯЗАТЕЛЬНО кредит в текст поста. Синтез epic_music.py —
  фолбэк, если реальный трек недоступен.
- **Deliver a bundle**: final mp4 + recipe.json + the .ass file. Next
  week's reel for another crew = copy recipe, swap URLs and subs,
  re-run. The recipe IS the product.
