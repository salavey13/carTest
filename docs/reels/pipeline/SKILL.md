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
- **Silence is fine**: do not add music in ffmpeg (licensing + mux
  complexity); deliver muted — owners add trending audio in the app
  (Reels/TikTok algorithm rewards native audio anyway).
- **Deliver a bundle**: final mp4 + recipe.json + the .ass file. Next
  week's reel for another crew = copy recipe, swap URLs and subs,
  re-run. The recipe IS the product.

## Delivery gates — P0 (раунд reset-v2, 2026-12-28)

> **A render is not a deliverable until it plays.** Файл может быть
> технически валидным и всё равно неиграбельным.

1. **Master ≠ delivery.** Держи 10-bit мастер отдельно; delivery — всегда
   `libx264 / profile high / yuv420p / tv-range / bt709 / +faststart`.
   Никогда не отдавай High10/yuv420p10le (High10 не декодируют браузеры,
   Android и соцсети — root cause «video has error playing» v1).
2. **Range-тег.** 10-bit/full-range источник → `scale=in_range=pc:out_range=tv`
   + `-color_range tv -colorspace bt709 ...`, иначе x264 отдаёт yuvj420p.
3. **Гейты после каждого рендера** (build_reset_v2.py::gates):
   D1 duration; D2 `h264,High,1080,1920,yuv420p,30/1`; D2a aac 48k stereo;
   D3 faststart (байтовый moov < mdat); D4 полный декод `-v error -xerror`.
   D4 может ложно падать от песочницы (SIGKILL wrapper) — перепроверь
   вручную ×2, прежде чем чинить файл.
4. **Оверлей-последовательности сдвигаются на таймлайн:**
   `setpts=PTS-STARTPTS+{start}/TB` — без сдвига PNG-sequence композитится
   с t=0 (мусор в первых кадрах, «пропавшие» оверлеи).
5. **Дедуп текста.** Каждое сообщение — ровно один раз: либо оверлей,
   либо чип, либо саб. Тройное «model — price» = «your text text».
6. **QR-гейт:** декодировать кадр из готового файла (pyzbar + cv2),
   а не исходник.
7. **4GB RAM:** граф >12 входов = OOM (rc -9). Двухступенчатый рендер:
   stage1 base → stage2 типографика/аудио.

## Lessons — rock-poster round (2026-12-29, BIKE CITY v7)

1. **Stills-сцены в filter_complex:** одиночный кадр (webp/png) не «тянется»
   trim-ом — дублировать через `zoompan=z='1':d=N` (или push-in `z='1+k*on'`).
   Хвостовой `trim=duration=N/fps` ПОСЛЕ zoompan съедает последний кадр
   (828/840) — после zoompan-duplication trim не нужен. Гейт D9:
   `nb_frames==840` ровно.
2. **concat требует одинаковый SAR:** webm-скрины дают SAR 10127:10128,
   стиллы 0:1 — каждая цепочка заканчивается `setsar=1`.
3. **Выходная метка фильтра используется один раз:** повторное употребление
   `[seg]`/`[sil]` = «matches no streams». Нужно `split`/`asplit`.
4. **PIL-оверлей-движки:** `d = ImageDraw.Draw(img)` привязан к объекту img;
   после ЛЮБОГО ребинда `img = panel/scrim/alpha_composite(...)` пересоздать
   Draw — иначе текст молча рисуется в осиротевший буфер (проявилось как
   «панель есть, текста нет»).
5. **Failure museum:** каждый исторический баг = fixture (BAD должен падать,
   GOOD проходить) + детектор + report. `tests/regressions/run_all.py`.
6. **Дедуп на уровне рецепта:** весь копирайтинг в текстовых группах; ASS-сабы
   отсутствуют как класс — «your text text» невозможен по построению.
   Бренд-нейм (reveal + CTA) — задокументированное исключение D7.
7. **Контраст-солвер перед рендером типографики:** замер L/p97−p40 по
   stage1-кадру в боксе текста; luma>140 → force panel (IRBIS-регрессия),
   >95/края → panel, >60 → scrim, иначе direct. Климакс-слова — тёмный
   outline+тень всегда (фон меняется от кату к кату).

## Gate optimization — WINTER dawgs round (2026-12-29)

> **Fix a bug once, then stop paying for it on every run.** Гейты, которые
> ловили Regression X, после починки X переводятся в «retired»: один раз
> задокументированы здесь, не запускаются по умолчанию.

**Retired (bug fixed at engine level, root cause closed):**
- `snow_dir_check.py` — направление снега теперь диагностируется ВНУТРИ
  `snow_overlay.py` (диагностика 1: медианная скорость слоя, FAIL бракует
  файл на месте). Отдельный пост-гейт не нужен.
- Gradient-stability std-gate — фиксы пер-сценного look (exclude unsharp/noise
  на карточках, v13/v14) держат шиммер по построению; меряем только при
  изменении look-грамматики.
- Subtitle-dedup scan — mux_pro строит ASS только из рецепта (дедуп на уровне
  данных, rock-poster правило №6); сканировать финал на «text text» излишне.
- High10/yuv420p10le probe — mux_pro жёстко кодирует `high/yuv420p` (п.1 P0),
  параметр недоступен из рецепта. Регрессия невозможна без правки движка.
- Отдельный animatic-проход перед финалом — контакт-лист карточек (PIL) и
  пост-рендерный qa-contact.png закрывают review за один encode.

**Kept (cheap, high-value, ~90 s на рилс):**
контейнер-проба (high/yuv420p/faststart/dur) → полный декод → QR-декод из
готового файла → qa-contact.png (8 кадров) → beat-plot → LUFS → корреляция
с окном источника (3 пробы × 2 s, Pearson ≥ 0.99 = один непрерывный мастер).

**Экономия:** полный прогон исторического музея + отдельные гейты стоил
~7–9 мин/рилс; essentials-набор — ~1.5 мин. При 4 рилсах/миссия — ~25 мин
на миссию.

**New in mux_pro (this round):**
- `subtitles[].anim` — полный ASS-tag override на строку (partial reveal
  `\clip(…)\t(\clip(…))`, `\move`, `\an/\pos`); дефолт — проверенный pop.
- pc→tv нормализация в конце графа + `-color_range tv -colorspace bt709`
  флаги энкодера (п.2 P0 теперь на уровне движка, не рецепта).
- **Исправлен латентный баг endcard:** слот `endcard.image` ссылался на
  `[n:v]` (= снеговой файл при включённом снеге) — эндкард рендерился чёрным.
  Раньше не проявлялся: все финалы до этого шли эндкардом-сценой-клипом.
  Теперь `idx_ec` считается от фактического числа входов.

## Mission-first workflow (2026-12-29)

Use for every promo reel, not only scroll recordings. The old scroll recipe is
one execution mode; product/event cinematic reels use mission-first preproduction.

### Master → Executive contract
1. Master creates `docs/reels/missions/<date>-<slug>/` on main: README,
   HANDOFF, scenario, facts/source snapshot, assets manifest, audio identity,
   focus plan, QA delta. Executive reads this folder first.
2. Lock subject, exclusions, source revision, real media and CTA before render.
   No invented event dates, prices, capacity, programme or endorsements.
3. Ship pre-cooked intro and MID-VIDEO THUMBNAIL: separate clean backgrounds
   and deterministic text layout coordinates, hierarchy, fonts, color, safe
   margins, timing and animation. Thumbnail is a 0.8–1.5s narrative punctuation,
   not a duplicate endcard. Generate backgrounds without text/logo/QR.
4. Lock audio SHA256, rights, one continuous source window, measured
   beat/phrase anchors. User-approved reuse is allowed when explicitly asked;
   no unlicensed publication. Human listening at transitions is distinct from
   beat-grid alignment. Cache analysis by audio hash + window.
5. Executive renders from manifest only. No product/source selection,
   no silent substitutions, no production secrets. Missing inputs → STOP.
6. Delivery: final MP4 private archive, checksums, one phone contact sheet,
   one beat plot, final QR decode, full decode, source compliance, audio
   continuity, honest device-review status. Record only NEW regressions.
7. Optimize by input hashes: cache plates, crops, beat analysis, typography
   overlays, base scenes; rebuild only changed scene + final mux. Conditional
   regression tests when relevant engine/template hashes change. Never delete
   historical fixtures. Reuse unchanged evidence by hash. No redundant
   re-recording, duplicate contact sheets, or full rerenders for copy changes.
8. QR contact resolution: explicit mission contact overrides owner fallback.
   VIP BIKE default owner may remain fallback, but explicit `@djorudjov`
   wins for endcard. Validate resolved URL and display handle together,
   decode QR from final. Other crews use verified crew contact.
9. Preserve real venue/event claims. Generated plates are illustrative;
   use approved crew media for actual venue representation. Label demo/concept
   when required. Never imply confirmed participation or public availability.


## Creative escalation — from correct to compelling (Bike City contact sheet v2)

A technically correct first render is NOT the creative ceiling. If it feels
flat, repetitive or like a slideshow, master reviews the visual evidence and
authorizes one focused escalation using the generator's proven feature set.

### What the Bike City v2 contact sheet demonstrates
- Distinct stage, crowd, bar and instrument imagery; warm coherent palette.
- Rock-specific illustrated headline treatment for the event reveal, contrasted
  with clean, legible sans-serif supporting copy. This is hierarchy, not a
  license to put distressed fonts everywhere.
- Intro hook, question/kicker, partial clues, explanation, designed reveal,
  final CTA. A recognizable visual journey instead of repeated title cards.
- Snow/particle atmosphere can add depth when it belongs to the concept; use
  sparingly and preserve faces, copy and QR readability.
- Strong finale with event artwork and clear QR plate; QR destination and facts
  must still be independently verified. Contact sheet alone cannot prove
  animation, beat sync, final decode or phone playback.

### Mandatory creative escalation protocol
1. Compare first pass against storyboard on phone-sized frames. Ask: is
   the opening immediately arresting? Do scenes feel distinct? Is there a
   clear visual escalation and rewarding payoff? Can key words be read?
2. If flat, identify the ONE dominant weakness (e.g. repetitive stage shots,
   generic typography, no reveal). Do not regenerate the whole reel blindly.
3. Pull the generator's relevant proven features: scene-specific motion,
   depth/parallax, lighting, controlled particles, contrast solver, custom
   typography templates, beat-anchored reveals, layered title cards and
   deterministic QR endcard. Use only supported engine features; inspect
   existing recipes/templates first.
4. Escalate visual hierarchy: cinematic intro → varied clue shots → distinct
   midpoint punctuation → hero reveal → clean CTA. Avoid repeating a
   background/copy treatment unless deliberate continuity is stronger.
5. Master may provide a reference contact sheet or direct improvement.
   Executive must reflect that feedback in the final report: before/after,
   what changed, features used, evidence, remaining issues. Do not silently
   treat an initial test as final. User refinements override stale brief
   wording only after factual/source checks.
6. Budget: one targeted creative revision by default. Cache unchanged plates,
   audio, overlays and scenes. Rebuild changed inputs and final mux only.
   No duplicate full pipeline runs for copy-only changes. Ask master before
   additional expensive creative rounds unless explicitly authorized.
7. Guardrails: do not infer verified event facts from a design preview.
   Validate date, address, admission, booking and QR separately before release.
   No fake venue imagery presented as documentary evidence. No particles or
   animation over QR; final-frame decode remains mandatory.
8. Creative scorecard (1–10): hook, visual variety, hierarchy/readability,
   narrative progression, brand fit, payoff and CTA. Record scores as human
   editorial judgment, not automated QA. A first pass below 8 in hook or
   progression triggers targeted revision, not a misleading PASS.


## Creative intent is a delivery contract, not optional inspiration (2026-12-30)

Root-cause lesson: a first pass can obey literal copy, timing and assets while
missing the intended experience. "Intro / partial explanation / midpoint /
explanation / reveal / CTA" is not six labels; each must produce a distinct
viewer response. Master owns intent and acceptance criteria; executive owns
implementation and must demonstrate them. Do not assign blame without the
actual first-pass recipe/report and revision diff.

### Master mission authoring checklist (before handing off)
- Write a one-sentence viewer transformation: what they feel at 0s, what
  question they ask, what changes at midpoint, what they learn, why payoff
  rewards them, what action is obvious.
- For each beat specify PURPOSE + visible evidence + prohibited shortcut.
  Example: intrigue = unusual visual/action or unresolved question, not simply
  a title on a dark background; reveal = new visual treatment or information,
  not the same card with a larger font.
- Provide visual references or thumbnails AND explain what to borrow, what
  to avoid. Lock creative intent separately from exact copy. Specify one
  visual escalation mechanism and one signature moment. Identify engine
  templates/features to try and a safe fallback.
- Include creative acceptance criteria, anti-slideshow rules, scorecard,
  review checkpoints and revision budget. Include source/rights/CTA gates.
  Mark assumptions and missing assets explicitly; no invented facts.
- Include a 6–10 frame proof plan: intro, each act, midpoint, reveal, CTA.
  A contact sheet proves compositions only; proxy playback proves timing and
  motion only if actually reviewed; final MP4 and QR require separate checks.

### Executive acceptance gate (mandatory BEFORE full render)
Build a low-cost storyboard/contact sheet and, when motion is essential, a
short timing proxy. Score each 1–10 with evidence:
hook, controlled disclosure, midpoint punctuation, explanation clarity,
rewarding reveal, CTA clarity, visual variety, typography readability.
Targets: every dimension >=8, hook/reveal >=8. No average can hide a weak
dimension. Score honestly as editorial judgment; if uncertain request master
review. Below threshold = NOT creatively accepted; fix weakest scene first.
Hard fail if six identical layouts, repeated copy without narrative purpose,
or the reveal adds neither new visual nor information. These are review
heuristics, not universal aesthetic laws.
- Executive must cite mission beat IDs and show how each is realized.
- If first pass fails, report gap + chosen generator feature + changed
  scene IDs + cache reuse + revised score. No silent substitution.
- Technical PASS never overrides creative FAIL. Never call first pass final
  merely because encoding/QR/beat checks passed.
- Final report: initial scorecard, revision evidence, final scorecard,
  actual playback/device status, facts and rights checks. Preserve user's
  mid-mission feedback and distinguish it from agent-generated choices.

### Signature feature experiment — MATCH-CUT PORTAL
Goal: turn a static-photo montage into a visual transformation without
generating new product facts. Pilot on the next appropriate mission, not
retrofit every reel.
1. Select two approved images with a compatible silhouette/anchor (e.g.
   circular headlamp → stage spotlight, wheel → drum). Never imply a
   physical connection that is false.
2. Master marks anchor center/radius, focal crop and destination scene.
   Executive aligns crops, masks a circular portal or silhouette, then
   transitions over 8–12 frames on a measured accent; hold the destination
   long enough to read. Fallback: hard match cut if masks distract.
3. Build a 2–3 second proxy only. Compare hard cut vs portal side by side
   at phone size; accept only if anchor readable and story advances.
   Check no warped logos, no QR occlusion, no flash. Cache crops/masks.
4. Report exact implementation and evidence. This is a proposed experiment,
   not a claimed engine capability until a working recipe/render is verified.

### Borrow capabilities, not entire pipelines
Inspect existing mux_pro, tandem recipes, transition reference and regression
museum before inventing code. Reuse typography solver, ASS animation,
contrast-safe cards, QR gate and hash-based cache. A feature must have a
clear story job, measurable review criterion, low-cost fallback and owner.
Do not add dependencies or expensive effects without a pilot and review.


## SLY13 Lab 002 audience review — production rules (2026-12-30)
- Source truth: never substitute landing architecture, qualification form or hard-stop FAQ for catalog, rentals, enquiries or CRM. Capture the actual active route, exact feature state and timestamp. Label unavailable/private/admin-only UI; do not stage fake data or invent shell commands. Each shot needs route, feature, proof, crop and caption.
- Vertical series: one reel per vertical, not a shallow generic collage. Shared engine and aftercredits recipe; distinct hero/cutout, real catalog, transaction/workflow and CTA per episode. Pilot one vertical before batching. Examples: rental catalog -> availability/booking (only if enabled); service catalog -> enquiry -> work status; hospitality event catalog -> details -> verified guest action. Preserve truthful state and demo labeling.
- Asset diversity gate: count unique foreground subjects and real UI shots. Reusing the hero cutout for intro + reveal is intentional; other scenes need different approved subjects. Never call repeated crops variety. Asset manifest with hashes, rights and source URL.
- Caption placement: no fixed bottom coordinate. Reserve a measured safe region; avoid subject/title/QR overlap. Render candidate positions, choose by bounding-box collision and contrast, verify at phone size. Captions need readable weight and size, no tiny lab IDs/numeration in customer-facing reel. Use short natural Russian, no invented jargon. If all regions busy, use separate clean card.
- CTA resolver: canonical public bot deep link from verified crew metadata or explicit mission override, never legacy deployment hostname by default. SLY13 candidate t.me/OneBikePlsBot/sly13; verify actual bot/app route and final QR decode. Copy candidate «Проверь сам»; human review against destination. No production claim until checked.
- Master pre-cook: supply multiple clean cutouts with genuine alpha or solid contrasting chroma plates, distinct angle/subject per beat, edge QA on dark/light/lime. Reject baked checkerboard, invented UI, accidental logos, broken hands and alpha halos. Executive must not waste quota rematting master-supplied assets.
- Preserve successful aftercredits surprise, cutout typography and noise texture; noise subtle, no readability damage. Track per-scene frame value and audience feedback separately from technical pass. Fresh music supplied by user; no substitution without approval.


## Narrative retention engine — five reusable story mechanisms (2026-12-30)

Source: user-supplied Russian retention transcript. These are editorial
heuristics, not guarantees of watch time or platform distribution. Choose
one primary mechanism and optionally one supporting mechanism; do not cram
all five into a 20-second commercial. Technical PASS remains independent.

| Mechanism | Viewer question | Execution |
|---|---|---|
| PROBLEM_FIRST | What just went wrong? | Start with a concrete consequence, not brand exposition. |
| OPEN_LOOP | What is the missing answer? | Plant a specific question early; pay it off explicitly before/at reveal. |
| COLD_OPEN | How did we get here? | Start in the middle of a truthful action; then give context. |
| NOW_VS_COULD_BE | Is this my problem? | Contrast recognizable current friction with a demonstrable better state. |
| STRUGGLE_TO_PAYOFF | Did the attempt work? | Show a real obstacle/attempt, then evidence of progress; never invent failure. |

### Master mission contract
Add a narrative-retention block to every mission before asset capture:
- primary + optional secondary mechanism and why they fit this audience;
- exact opening line/action (first 0–2 seconds, target not mandatory duration);
- viewer question, clue schedule, explicit payoff beat and answer;
- truthful evidence/source for problem, attempt and resolution;
- NOW/COULD-BE pair where applicable; no unsupported performance promises;
- aftercredits is bonus, NOT the only answer to the main loop;
- anti-patterns: generic brand intro, vague curiosity bait, delayed answer with
  no payoff, fake testimonials/failure, manipulative fear, unrelated reveal.
- Storyboard each beat as QUESTION → CHANGE → PROOF. If removing a scene
  does not alter understanding or emotional progression, cut or combine it.

### Executive acceptance
1. At contact-sheet/proxy review, identify opening question without reading the
   brief. If reviewer cannot infer it, revise hook.
2. Mark question_open and payoff on timeline; check payoff actually answers it.
3. Score hook clarity, curiosity progression, payoff satisfaction and truth
   separately (1–10 editorial judgment). Target >=8 each; weakest first.
4. Preserve narrative when adapting to beats. Beat accents support story, never
   replace it. Verify the payoff remains legible in actual playback.
5. Report selected mechanism, question, payoff timestamp, evidence and before/
   after if revised. No claim that these techniques guarantee retention.

### SLY13 Lab 002 — optional live application (do not disrupt active render)
- Primary: NOW_VS_COULD_BE. NOW: real fragmented intake/unclear next step
  only if documented. COULD BE: real catalog → verified workflow. Do not use
  a landing CTA as CRM or claim unsupported automation.
- Secondary: OPEN_LOOP. Candidate opening: «САЙТ ЕСТЬ. А ДАЛЬШЕ?»;
  payoff: demonstrate the actual next step, then «НЕ ПРОСТО САЙТ.
  РАБОЧАЯ СИСТЕМА.» only where evidence supports it.
- Optional cold-open variant: start with an actual catalog interaction, then
  rewind visually to the question; use only if proxy reads better than direct.
- Preserve approved cutout typography, real UI variety, intelligent captions,
  verified bot CTA and truthful aftercredits. Do not add a fake failure story.
- Executive may incorporate during recook if cheap; otherwise log as next
  iteration, not as a reason to invalidate already approved work.

### Fast preflight (before full render)
Can the reviewer answer all five without the brief?
1. What happened / what is the problem?
2. What question makes me want the next scene?
3. What changed at midpoint?
4. What evidence answers the question?
5. Does the payoff feel earned and remain readable?
If not, repair narrative before adding transitions, particles or more assets.
