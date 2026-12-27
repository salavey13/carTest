---
name: reel-from-scrolls
description: Production pipeline for creating viral 9:16 promo reels (MP4 with timed pop-in subtitles) from screen-recorded page scroll videos. Records pages with agent-browser at a strict mobile viewport, then muxes segments with ffmpeg into one 1080×1920 reel with ASS pop-in highlight subtitles, cinematic transitions (stack-overlay "page on top of page", xfade circleopen reveal, blur-fill), and a QR endcard. Use this skill whenever the user asks to "create a reel", "make a promo video from pages", "record scrolling video", "mux videos into one with subtitles", "make subtitles pop up", or wants a TikTok/Reels/Shorts-style promo from web pages — even if they don't say "reel" explicitly. Also use when improving or debugging an existing reel script.
---

# Reel from Scrolls — 9:16 promo reels from page scroll recordings

Turns live web pages into a subtitled vertical promo video, end to end:

```
recipe.json ──► record.sh ──► raw .webm scroll clips (390×844 asserted)
                                   │
                                   ▼
                              mux.py ──► ONE mp4: 1080×1920@30, ASS pop-in
                                   │       subtitles (top half), transitions
                                   ▼                                   │
                              endcard.py (QR 1080×1920) ───────────────┘
```

Everything is **data-driven**: one JSON recipe describes scenes, subtitles,
transitions, endcard. Scripts do the rest. Edit JSON, re-run, done.

## When to use what

| Situation | Do |
|---|---|
| Fresh reel from N pages | Write recipe.json → `record.sh` → `endcard.py` → `mux.py` |
| Reels exist, only wording/timing changed | Edit recipe.json subtitles/scenes → `mux.py` (no re-record) |
| Subtitles must move / pop differently | Edit `SUB_STYLE` knobs in mux.py (documented below) |
| A clip came out 16:9 | Re-record it: see "Known bugs" #1 — never "fix" in post |
| New transition ideas | Read `references/transitions.md` first |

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

Top-center placement (Alignment 8, MarginV ≈ 320 on 1080×1920) keeps the
lower half clean for UI. Pop-in = `\fscx76→108→100` scale bounce + `\fad`.
Tune via recipe `"sub_style": {...}` — see json-recipe.md.

## Transitions: pick by meaning

The transition is a sentence about HOW pages relate. Read
`references/transitions.md` for the full menu and rendering notes; short version:

- **stack** — new page slides in as a card over the previous page
  ("page on top of page": the killer for showing a catalog → modal flow).
  The previous page stays visible UNDERNEATH — this is the "overlay
  pages that show some other page underneath" effect.
- **xfade circleopen** — circular reveal: "and INSIDE there is…".
  Great for landing → deep page.
- **xfade fade/slideleft** — neutral connective tissue between siblings.
- **cut** (no transition) — for fast montage sections.
- Prefer 1–2 transition TYPES per reel; variety ≠ mixing everything.

## Recording rules (record.sh)

- Viewport **390×844** asserted before EVERY clip (`innerWidth×innerHeight`
  must match exactly — see Known bugs #1 for why this is fatal if skipped).
- `networkidle` wait + 3.5s settle, then 1.2s hold, then smooth scroll:
  ~4% of page height per step, 0.7s per step (no jerks, readers can follow).
- Modal scenes: optional `click_text` (element whose text matches), then
  optional raw `script` for form filling (dates, gear selectors).
- Clip must be ≥ offset+duration+1s — record generously, trim in mux.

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
- **Music: build it loop-seam aware** (winter campaign v11/v5): mux.py is
  video-only by design; the audio step is `make_loop_music.py` + 
  `audio_mux.sh` (`-c:v copy`, aac 192k, `-shortest`). The crossfade must
  live at the END of the file: outgoing outro fades down while the track's
  own INTRO fades in, so the file ends playing the exact material it
  starts with — on loop the seam is a musical phrase restart, not a cut.
  v10 lesson: tail-over-intro at the START + full-energy outro at the END
  + mux fade-to-black read as «fades at the end, reappears fading at
  beginning». Also set `fade_seam: false` in the recipe for loop reels
  (mux's classic fade-in/fade-out to black kills the visual loop). Gain:
  probe the approved final; winter reels 0.50 on a clipped 0 dBFS master
  ≈ decoded max −5 dB, seam loudness step ≤ 0.5 dB.
- **Deliver a bundle**: final mp4 + recipe.json + the .ass file. Next
  week's reel for another crew = copy recipe, swap URLs and subs,
  re-run. The recipe IS the product.

## Уроки зимней кампании 2026-12 (v9/v3) — читай перед следующим рилом

1. **ASS Alignment был жёстко = 8 (TOP)** в mux.py — recipe `alignment`
   игнорировался, «margin_v» считался от ВЕРХА. Теперь alignment берётся
   из рецепта (2 = низ). Гейт: `grep '^Style:' ass | awk` → Alignment
   поле == ожиданию; и кадровый чек: белый текст сабов — в нижней трети.
2. **Эндкард-плашка**: тёмная база → скруглённая белая заливка → QR →
   рамка. Квадратная белая плашка под скруглённой рамкой = белые
   «пустоты» в углах (босс дважды возвращал). Гейт: кадр 0 endcard_clip
   (zoompan z≈1!) → плашка по cyan-рамке (bbox ТОЛЬКО в y500–1500 —
   заголовок тоже cyan!) → пиксели вне скругления тёмные.
3. **Зумпан съедает края**: проверять углы/края на кадре 0 клипа, не на
   t+30s — zoompan к тому времени кропит периферию и гейт ложно проходит.
4. **Стейл-промежуточные**: длинная &&-цепочка оборвалась на ассерте,
   endcard_clip не пересобрался, мукс ушёл фоном со СТАРЫМ клипом.
   Правило: после правки ассета проверяй mtime промежуточного ≥ mtime
   источника, или пересобирай всё в одной короткой цепочке.
5. **Типографика = метрики, не «на глаз»**: scripts/typo_audit.py меряет
   PIL-метриками все строки (сабы 56px+outline, карточки 92/42/34/100,
   хук, эндкард) против safe-ширины. Генераторы: measure-fit циклы
   (hook centered(), endcard fit_w()). Хук «К ВЕСНЕ УЖЕ ГОТОВ» был
   1250px на кадре 1080 — босс заметил сразу.
6. **Песок ресurrectит файлы**: удалённые старые mp4/ass ВОЗВРАЩАЮТСЯ
   в download/, а skills/ может откатиться к старому коду. Перед муксом
   сверяй состояние генераторов (grep маркера фикса), после финала —
   финальная чистка папок в последнюю очередь.
7. **Пинг-понг скролл**: электро-зона home_slow 2.2–6.4s; trim + split=N
   (N = точное число копий!) + reverse + concat. Переиспользование
   потока в concat раздувает клип.

## Уроки финального раунда v10/v4 (2026-12, «perfecter») — дополнение

8. **Фото карточек = full-bleed 9:16** (правка босса №8): источники уже
   9:16 — не кропи их в «квадратное окошко» (984×900), а заливай весь
   кадр 1080×1920 (cover теряет <1px) и клади текст на скрим-градиент
   снизу. Красота фото = продающий момент карточки.
9. **Стек текста карточки = гейты-зазоры, не «на глаз»** (правка босса
   №7): бренд-лайн «VIP BIKE · WINTER GARAGE SALE» рисовали mm-анчором
   на y=1668, а note-строка выше (33px от y=1630) доставала до y≈1670 —
   видимый оверлап. Теперь генератор ассертит: note→brand ≥ 30px,
   brand→саб-зона (1790) ≥ 25px; при переносе чипов на 2-ю строку стек
   пересчитывается пресетом (иначе бренд уезжает в сабы — ассерт ловил
   дважды при первом прогоне). Правило: у каждой пары соседних строк
   карточки — измеренный зазор и ассерт.
10. **Сдвиг границы на бит по кумулятивной сетке**: чтобы перейти
    (hero-reveal 3.368 → 2.997) на бит раньше, бит надо ВЗЯТЬ у гибкой
    сцены ДО границы и отдать ПОСЛЕ — `durs[0]-=BEAT, durs[4]+=BEAT`
    (баннер 6→5 бит; короткие флэши 0.37s резать нельзя — уйдут в
    минус). Итог: импакт 3.74 на два бита внутри героя, ускоряющийся
    флеш-монтаж сохранён.
11. **/tmp умирает вместе с песочницей**: фото-источники карточек
    (/tmp/irbis_photos, /tmp/electro_photos) исчезли между сессиями.
    Переиспользуемые исходники держи в workspace/repo (carpix-mirror в
    cartest/public/supabase-mirror/, download/irbis_images_916/), а в
    генераторах ссылайся на них напрямую — восстановление не должно
    требовать перепрохождения всего пайплайна.

## Уроки третьего раунда v11/v5 (2026-12, «revert + proper loop») — дополнение

12. **Сдвиги тайминга — только по явной просьбе, и откатывать легко**
    (босс: «revert going back one bit - it was mistake»): сдвиг reveal на
    2.997 (v10) откатили к v9-сетке (reveal 3.368, за бит до импакта).
    Урок: каждая правка тайминга = отдельный маленький блок в плане со
    своим комментарием, чтобы откат был удалением блока, а не археологией.
13. **Зумпан-флиикер градиентов**: zoompan пересемплирует ВЕСЬ
    сплющенный кадр каждый фрейм → плавные альфа-градиенты мерцают/бандят
    («gradients on item card flicker»). Лечение — РАЗДЕЛИТЬ слои:
    photo_bg.jpg зумится зумпаном, text_layer.png (градиенты+чипы+текст,
    RGBA) ложится СТАТИЧНЫМ оверлеем (scripts/card_clip.py). Гейт:
    пиксельный диф текст-зоны двух кадров через 2s == 0.
14. **«Proper fading through» для луп-шва**: кроссфейд живёт в КОНЦЕ
    файла (уходящее аутро ↓, входящее интро ↑, линейные комплементарные
    фейды — сумма громкости константа), файл ЗАКАНЧИВАЕТСЯ на том же
    материале, с которого начинается. Плюс `fade_seam: false` в рецепте
    (без фейдов в/из чёрное — они читались как «видео кончилось и
    началось заново»). Гейты: громкость последних 0.6s ≈ первых 0.6s
    (шаг ≤0.5 dB), кадр на t=total-0.2 — полный контент, не чёрный.
