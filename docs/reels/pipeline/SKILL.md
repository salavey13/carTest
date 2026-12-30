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


## Mission-first BETA execution (primary mode)

**Status: BETA — user accepted SLY13 Lab 002 v2 as a successful creative test.**
Technical measurements in execution reports are executor-reported unless
independently verified. Beta means usable for private review; public release
still requires rights, factual claims, destination and distribution approval.

### Trigger and routing
For "reels video mission" (case-insensitive; also "reel video mission",
"reels mission", "миссия для рилса", "рилс-видео миссия", "рекламный рилс"):
1. Read this skill, then the named mission folder under docs/reels/missions/.
2. No named mission: locate relevant current mission or create a dated mission
   folder. Distinguish planning from explicit render/execute intent.
3. Read HANDOFF/README, current execution report and assets manifest if present.
4. Choose cinematic mission pipeline by default; legacy scroll recipe above is
   only for explicit scroll-capture work. Do not mix engines blindly.
5. Produce source/CTA/rights snapshot, scenario, assets, audio identity,
   proxy/contact sheet, final encode, QA and honest report as applicable.
6. If inputs or tools are unavailable, record exact blocker; never claim PASS.

### Master → Executive
Master owns story, source truth, visual direction, foreground preparation,
real screenshot routes, canonical CTA and music/rights decision. Executive
owns capture, composition, beat map, proxy, incremental render and final QA.
Explicit user corrections override stale mission text; record revision and
affected scenes. Cache by input hash; rerender only changed scenes.

### Narrative contract
Four acts: intrigue → partial explanation → explanation → satisfactory reveal.
Add CTA and optional aftercredits. Every beat should change understanding.
Choose one primary retention mechanism: problem-first, open-loop, cold-open,
now-vs-could-be, or struggle-to-payoff. Optional secondary; never fake failure
or withhold the answer until aftercredits. See ../RETENTION-GRAMMAR.md.
Record opening question, midpoint change, proof and explicit payoff.

### Visual and semantic gates
- Actual catalog = actual catalog; CRM = real CRM; incoming requests = actual
  authorized request interface. No invented commands or fake screenshots.
- Use distinct foregrounds/UI per act; hero return is intentional callback.
- Text cutout: real alpha, verified edges, phone-readable overlap, no baked
  checkerboard. Master-prepared assets preferred; proxy before full render.
- Captions: scene-specific safe placement, no title/subject overlap, readable
  weight/contrast; no internal LAB numbering in customer-facing output.
- CTA: explicit mission destination wins, then verified crew metadata; no
  guessed owner or legacy deployment fallback. Decode QR from final frames.
- Preserve approved signature features (cutout, noise, aftercredits) without
  forcing every effect into every reel. Aftercredits provenance must be true.
- Score hook, narrative progression, proof, variety, readability, reveal and
  CTA separately. Target >=8/10 editorial judgment; no average hides failure.
  Technical PASS is not audience approval. Record user feedback separately.

### Essential final QA
Inspect actual final: dimensions/fps, H.264 High yuv420p delivery, faststart,
full decode, duration, audio continuity/LUFS, beat alignment, QR decode,
contact sheet and playback if available. Report measured values and evidence;
do not infer device compatibility or audience retention from contact sheet.
Keep unlicensed audio/video private and out of Git. Do not expose private
customer data in captures. No destructive submissions during capture.

### Evidence and learning
- Mission folder is source of truth: scenario, source/CTA snapshot, manifests,
  QA contact/beat plot, execution report, delivery URLs where access controlled.
- Accepted SLY13 Lab 002 v2: see
  ../missions/20261230-sly13-text-cutout/EXECUTION-V2.md.
  Reuse successful collage extraction, real subpage captures, cutout typography,
  noise and aftercredits; compact cards remain a known improvement.
- Historical technical fixes, creative escalation and detailed lessons:
  [SKILL-HISTORY.md](./SKILL-HISTORY.md). Read only relevant sections.
- Do not retire a regression check merely because it passed once; retain cheap
  invariant checks and rerun historical fixtures when related engine code changes.


## Character motion and creative inheritance — mandatory BETA gate

A foreground cutout is a **character layer**, not a PNG that slides onto the screen.
The accepted Bike City invitation experiment demonstrated successful real-voice editing,
distinct host expressions and source-frame matting. The user's subsequent feedback:
simple sliding entrances underused the creative potential. Do not equate clean
alpha, distinct portraits or technical PASS with expressive animation.

### Motion direction belongs in master pre-cook

For each important cutout, specify:
- **Narrative function:** why this character appears at this moment.
- **Entrance:** trigger (spoken word / beat / visual reveal), direction, duration,
  easing, initial and settled position/scale/rotation.
- **Secondary action:** parallax, overshoot, head/body reaction, shadow, light sweep,
  typography occlusion or background response. Static photographs may move as
  graphic layers; never imply authentic facial or lip movement unless actually tracked.
- **Hold:** readable duration and visual breathing room.
- **Exit:** transition and destination; no accidental disappearance.
- **Continuity:** shared lighting, scale logic, safe bounds and source identity.

Provide a keyframe table or executable scene recipe in the mission, not prose alone.
Suggested creative vocabulary (choose to serve the story):
- Speaking / interruption: headline break-through, short overshoot and settle.
- Warm reveal: typography depth split, subtle parallax, face-light reveal.
- Musical accent: rotational snap, beat impact, graphic burst with restrained recoil.
- Emotional payoff: gentle scale-up, breathing hold, deliberate CTA transition.
These are examples, not mandatory presets. Avoid repeating one entrance preset
across a sequence. Avoid random wobble, perpetual bouncing, unmotivated zoom,
uncanny fake lip sync, aggressive motion during dialogue, and hidden faces.

### Executive proxy gate — motion, not just composition

Before expensive final rendering, produce a low-resolution motion proxy containing
the actual character animation and audio timing. Inspect playback, not only stills:
- Each major cutout has a distinct, motivated motion role.
- Face, glasses, hands and alpha edges remain legible on a phone-sized frame.
- Typography and subtitles never collide with moving subjects.
- Motion settles before the viewer must read or understand a spoken phrase.
- Repeated poses are intentional callbacks, not asset scarcity disguised as animation.
- Dialogue stays intelligible; music ducks where required; visual impacts align
  with the chosen beat or speech cue.
- Verify at normal speed and half speed. Capture keyframes before/impact/settle.
If a proxy is generic, fix the scene recipe and rerender only affected acts.
Do not declare creative Gate A PASS solely because a contact sheet looks good.

### Creative inheritance — full package, not random effect soup

At mission start, read the current skill, relevant mission report, and latest
master feedback. Build a short **inherited feature matrix** in the handoff:

| Layer | Reuse by default | Override when |
|---|---|---|
| Narrative | four acts, retention mechanism, explicit payoff | a different story structure is justified |
| Typography | deterministic layout, safe subtitle zones, readable weight | brand or content needs a different treatment |
| Foregrounds | real alpha, verified source identity, expressive motion | no foreground serves the scene |
| Proof | authentic route-specific screenshots, source provenance | real interface cannot be safely shown |
| Audio | rights gate, beat/speech map, continuity, dialogue ducking | spoken-word or silence is the deliberate primary device |
| Visual texture | approved brand palette, restrained grain/noise, depth | another visual language better serves the crew |
| CTA | explicit/verified destination, QR decode from final | alternate CTA approved by master |
| Aftercredits | optional truthful reward, never fake provenance | no meaningful extra payoff |
| QA | proxy playback, contact sheet, final decode, audio, QR, device check | never waive factual or technical safety |

For every mission, classify each inherited feature: **APPLY / ADAPT / OMIT + reason**.
The full package means deliberate reuse of proven techniques, not forcing every
trick into every reel. Select one new creative experiment with a falsifiable review
question. Record the result in the mission report: what worked, what failed, what
should become a permanent invariant, and what remains optional.

Creative scoring (0–10 each, no averaging away failures): hook, narrative,
source truth, visual variety, character motion, readability, audio, payoff and CTA.
Target >=8/10 per applicable dimension. Any score below 8 requires explicit
revision or documented master acceptance; technical safety failures block delivery.
Record evidence links and distinguish executor claims from independently reviewed
results. A successful mission updates the relevant rule here or in the linked
history, and the next mission must reference that lesson.


## Creative direction v2 — permanent mission inheritance

### Visual hierarchy: one winner per beat
Before rendering, assign each beat a PRIMARY attention target, optional
secondary detail, and deliberately quiet background. Primary wins scale,
contrast and placement; secondary never competes. When a face speaks,
keep the face visible and readable; subtitles support rather than cover it.
When text is the proof, give it a stable reading window. Review a small
phone-sized proxy at normal speed: ask one reviewer what they noticed first.
If the intended primary is not reliably noticed, revise layout before polish.
Do not sacrifice factual proof or accessibility to visual minimalism.

### Anticipation: prepare the reveal
Design a visible setup before the payoff: a silhouette, partial headline,
foreground occlusion, directional glance (only if authentic), sound cue,
negative space or restrained motion. The reveal must answer the setup.
Record setup → tension → release in the beat map, with exact timecodes.
Avoid arbitrary suspense, misleading implication, or repeated fake reveals.
Use contrast between preparation and release; do not make every beat a climax.

### Intentional stillness
Every mission must consider a deliberate motion rest: freeze or settle
graphic layers while dialogue, proof, or a decisive image lands. Choose
a start/end time and reason; stillness may be omitted with justification.
Hold only long enough to comprehend the beat; avoid accidental source
freeze, stalled loading, or dead air. Keep audio continuous and let a
small environmental detail breathe if appropriate. Compare the proxy
with and without the hold; keep it only if comprehension or impact improves.

### Aftercredits: optional reward
Consider a short optional post-payoff moment: visual callback, extra
authentic detail, personality beat or truthful production note. It must
not contain the primary CTA, price, safety detail, or necessary explanation.
The main ending must work if viewers leave immediately. Avoid invented
credits, fabricated backstage claims, or filler. Mark it separately in the
timeline; test both with and without it. Omit when it weakens the ending.

### Cutout choreography and spoken-word triggers
For each hero cutout, add a machine-readable or tabular motion cue:
asset ID, spoken phrase/beat timestamp, narrative role, entrance,
impact, secondary action, hold, exit, typography relationship, and
safe bounds. Mark timestamps as planned until measured against final audio.
Use different motion verbs across adjacent characters (interrupt, reveal,
punctuate, settle, retreat) rather than one sliding preset. Static photo
layers are graphic animation, not evidence of real facial movement.
No forced lip sync. At proxy review, inspect before/impact/settle frames
and continuous playback at normal speed and half speed. Check face,
hands, alpha edges and subtitles on phone. Motion should clarify the
phrase, not distract from it.

### Mission pre-cook contract — full package
Master supplies:
- four-act story, opening question, proof and payoff;
- primary/secondary attention target per beat;
- authentic source assets and provenance;
- clean intro and mid-thumbnail plates, deterministic text layouts;
- character cutouts plus motion cue table;
- anticipation setup and payoff, optional stillness and aftercredits;
- audio identity/rights status and planned speech/beat triggers;
- canonical clean CTA URL, contact override if explicitly requested;
- APPLY / ADAPT / OMIT inheritance matrix with reasons;
- one new experiment, success criterion and risk-based QA plan.

Executive supplies:
- verified input snapshot, measured beat/speech map, proxy playback;
- actual cutout choreography, contact atlas and targeted rerenders;
- final encode and evidence-based QA;
- scoreboard and reusable lesson with changed rule or explicit rejection.

Keep canonical destination links clean unless master explicitly approves
attribution. Do not append campaign parameters by default. Contact rule:
explicit user-approved handle overrides crew-owner fallback; verify destination
and decode the final QR. A contact label and QR target must agree.

### Creative scorecard — no average hides failure
Score each applicable dimension 0–10: hook, hierarchy, narrative,
anticipation, proof/source truth, visual variety, character motion,
readability, audio continuity, payoff, CTA, and optional aftercredits.
Target >=8 on each applicable dimension; mark N/A with reason. Below 8
requires revision or explicit master acceptance. Technical/factual safety
failures remain blocking regardless of score. For each score record
evidence and whether executor-reported or independently reviewed.
One experiment per mission: state hypothesis, proxy test, result,
and APPLY / ADAPT / OMIT decision for future missions.

### Efficient execution
1. Freeze source truth and canonical CTA before animation.
2. Master prepares clean plates, cutouts, layouts and motion cues once.
3. Build a low-res proxy with real audio and all key transitions.
4. Review hierarchy, anticipation, motion, stillness and payoff together.
5. Hash inputs; rerender only changed scenes after feedback.
6. Reuse unchanged captures and verified invariant checks; rerun final
   audio, encode and QR checks after any change affecting those outputs.
7. Record one concise mission report and promote successful lessons.

Do not confuse fast rendering with fast decision-making: front-load the
creative decisions so the executive does not spend quota improvising.
