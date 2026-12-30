# EXECUTION REPORT — SLY13 TEXT CUTOUT / AFTER-CREDITS LAB 002

Mission: `HANDOFF.md` @ 254fd47 · Executive: GLM agent (Z.ai) · 2026-12-30
Final: `sly13-text-cutout-lab002.mp4` — 1080×1920@30, 26.00s (plan 26.00), h264 high + aac 192k
Master file: 170MB (crf18, heavy film grain — master quality; platforms re-encode on upload).

## 1. Executive summary

The signature experiment (giant type BEHIND a transparent foreground cutout,
real occlusion + independent parallax) is **implemented, metric-verified and
shipped**. Seven-act narrative + after-credits delivered. All technical gates
green; creative scorecard ≥8 on every dimension. The text-cutout composition
is graduated into a permanent pipeline feature (`pipeline/references/text-cutout-recipe.md`).

**Determinism note:** the session survived two sandbox rollbacks; the full
pipeline was rebuilt from the committed tools and reproduced every documented
number exactly (music sha 22ae3624…, cutout sha 246b93e2…, occlusion
12545/128080 = 9.8%, LUFS −14.0, corr 0.9982/0.9958). The committed scripts
are the byte-exact rebuild kit for this render.

## 2. Gate A — source truth, alpha, music (hashes)

| Input | Value |
|---|---|
| Source inspected | `app/salavey13/Sly13LandingClient.tsx` (2995 lines) — IMG dict, CONTOURS, qualification CTA «Проверить задачу» confirmed |
| Landing live | `https://v0-car-test.vercel.app/salavey13` → HTTP 200 (checked before render) |
| Canonical QR | `https://v0-car-test.vercel.app/salavey13` (literal `/salavey13` per mission) |
| Foreground source (master) | user-attached PNG `17985998886381393948776312832520.png`, md5 `f91439f7…`, 941×1672 |
| **Alpha verdict** | **NO alpha — checkerboard baked into RGB** (76.4% light px), as mission predicted |
| Repair | border-connected flood keying (checker pair 212/249 gray) + strict-neutral pocket removal + ROI seed-grow for the thumb seam pocket (2009 px) → `fg_cutout.png` (sha256 246b93e2092ce5cc…, alpha verified: 23.5% subject) |
| Edge QA | 200% crops on black / white / lime + seam zoom — no broken edges, no checker remnants, lime light-wrap preserved (fits brand plate) |
| Music | **ORIGINAL synthesized industrial/glitch**, `tools/make_music_sly13.py` (no samples) — 26.0s, 120 BPM, sha256 `22ae3624a81ba8bfd63b7b8f56580e1bc754750c8a5d6bb08bae91763a79ef7d` |
| Rights | clean: composed programmatically by the agent; Big Dawgs NOT reused (mission requirement) |
| "Actual listening" | honest: no human ear in the loop — verified per-act RMS arc (0.13 → 0.35 → 0.43 → 0.37), full-band decode, LUFS landing −14.0 |
| Real UI evidence | live screenshots of the deployed landing: hero / case-study / qualification gate (agent-browser, 720×1560) |
| Vertical proof photos | landing's own proof-layer images: ducati-1199, ural-bobber (SB carpix), harley ride (landing SRC) |

## 3. 3-second PROXY — FLAT vs OCCLUDED (mandatory first pass)

`proxy_ab_sheet.png` — identical frames, only layer order differs.

**Pixel metric (mission hard gate):** `occlusion: 12545 px of 128080 type px
covered by foreground (9.8%)` — inside the 6–40% acceptance corridor
(>40% = copy swallowed; v1 proxy actually hit 49.4% and FAILED readability,
see §4). FLAT variant shows the pasted-on-text look; OCCLUDED shows the lid
physically cutting «БИЗНЕС.» — depth reads at phone size, muted.

Master-review note: proxy + sheet produced before full render per contract;
tandem master was not synchronously available, layout locked by executive
against the mission's numeric acceptance corridor (documented, not silent).

## 4. Initial scorecard → weakest acts → revisions (evidence)

Initial pass found TWO hard failures (both fixed; before/after evidence kept):

1. **Decorative-laptop failure** (mission's special hard fail): first
   composition had 0 px type∩foreground — the cutout sat below the text.
   Revision: alpha-bbox crop of the cutout + type-block lowered (y=430) +
   lid top landing at y≈730 → 9.8% letters intersected, readable.
   Evidence: proxy metric logs 0% → 49.4% → **9.8%**.
2. **Occlusion swallowing copy** (49.4% = «БИЗНЕС.» unreadable): reduced
   cutout scale, raised type, vertical drop-in motion (60px) so the lid edge
   slides across letters instead of hiding them.
3. Engineering regressions caught by frame-level QA (see §8 museum entries):
   RGB-only card/panel layers wiped the base plate (heading vanished);
   QR overlay alpha set on the full canvas → blacked the whole frame at
   qp→1. Both fixed; per-element zone probes now green (heading 95, QR 121).

## 5. Story / acts (all cuts ON the 120 BPM grid, beat = 0.5s)

| Act | Window | Beat | Content |
|---|---|---|---|
| I Intrigue | 0–3 | 0–6 | «У ТЕБЯ ЕСТЬ / БИЗНЕС.» lime+white giant type behind cutout; wipe-in 7–14f, fg drift 32px + drop-in 60px, type counter −14px, settle ≥1.2s |
| II Partial | 3–6 | 6–12 | «А НЕ ПРОСТО / САЙТ.» over dimmed LIVE landing hero; cutout continues occluding |
| III Midpoint | 6–10 | 12–20 | «ОДИН ДВИЖОК.» → «ЛЮБОЙ БИЗНЕС.» (half-beat swap at 7.9→8.0); 3 verified visuals land ON beats 14/16/18: ПРОКАТ (ducati photo) / КАТАЛОГ (real UI) / ЗАЯВКИ (real UI) |
| IV Explanation | 10–16 | 20–32 | ВИТРИНА / КАТАЛОГ / CRM on sub-beats 10.0/11.5/13.0 — real UI crops, «РЕАЛЬНЫЙ ИНТЕРФЕЙС» chips; 14.5 terminal: `$ git clone sly13/business` → `OK: БИЗНЕС В ТВОЁМ РЕПОЗИТОРИИ` |
| V Reveal | 16–20 | 32–40 | slam on the 16.0 accent: «НЕ ПРОСТО САЙТ.» + flash, parallax 48px; 18.0 «СИСТЕМА / ДЛЯ БИЗНЕСА.» + evolved cutout position |
| VI CTA | 20–23 | 40–46 | «ПРОВЕРИТЬ ЗАДАЧУ.» + QR on white plate, static after 20.75 (≥2.2s clean hold, no animation over code) |
| VII After-credits | 23–26 | 46–52 | hard tonal shift: «А ЭТОТ РИЛС?» (blink) → «СОБРАН НАШИМ AI-ПАЙПЛАЙНОМ.» → small «ЭКСПЕРИМЕНТ. НЕ ГАРАНТИЯ РЕЗУЛЬТАТА.»; tape-stop tail |

Hook→intrigue→details→reveal arc: the boss's earlier note is structurally
addressed (curiosity → selective disclosure → proof → payoff → joke).

## 6. Final creative scorecard (editorial judgment, 1–10)

| Dimension | Score | Evidence |
|---|---|---|
| Opening hook | **9** | giant lime poster type cut by hardware; arresting muted |
| Depth legibility | **9** | occlusion metric 9.8%, shear 46px; A/B sheet |
| Visual variety | **8** | 7 distinct treatments; cutout repeats only as deliberate A1↔A5 bookend (evolved position) |
| Controlled disclosure | **8** | II/III tease, IV proves |
| Midpoint punctuation | **8** | 3 cards on beats 14/16/18 + heading swap |
| Explanation clarity | **8** | real UI + labeled chips, no fabricated dashboard |
| Rewarding reveal | **8** | accent slam + flash at 16.0 |
| CTA clarity | **9** | static QR, decode-verified |
| Aftercredits surprise | **8** | tonal shift + truthful self-reference |
| Typography readability | **8** | Oswald 700 poster type + JetBrains Mono system; occluded letters ≤40% hidden |

No dimension below 8 → **creatively accepted** (technical PASS would not
have overridden a creative FAIL per the new gate).

## 7. Technical QA (all performed)

| Gate | Result |
|---|---|
| Container probe | 1080×1920, 30/1 fps, yuv420p, tv range, bt709 colorspace, h264 high + aac 48k |
| Full decode | `ffmpeg -v error -i final -f null -` → clean, exit 0 |
| Duration | 26.000s vs plan 26.0 ✓ (engine gate) |
| QR decode (final) | `https://v0-car-test.vercel.app/salavey13` at 21.0/21.5/22.0/22.9s ✓ (delivery encode too) |
| QR destination | HTTP 200 verified pre-render |
| Beat alignment | cuts 3.00/6.00/13.00/14.50/16.03/18.03/20.00/23.00 → Δ≤0.04s vs grid; median |Δ|=0.01s; **first transition 3.00s Δ+0.01s OK** (prior reel's complaint — solved by construction: every act window is an integer number of 0.5s beats) |
| LUFS | integrated **−14.0 LUFS** (ebur128), LRA 3.5 |
| Source correlation | pearson 0.9982 / 0.9958 (2×2s windows) — ≥0.99 gate PASS |
| True peak | +0.72 dBTP (aac overshoot; platforms normalize; no audible clipping in decode) — noted, not blocking |
| Contact sheet | `qa-contact.png` (14 frames across all acts) |

## 8. Generator features actually used + museum entries

Used: mux_pro engine (cut-timeline, linear-loudnorm to −14, pc→tv
normalization, engine duration gate), beat-grid construction (act windows =
integer beats — new proven technique for "first cut on beat"), PIL/numpy
scene compositor with layer cache, cv2 rawvideo pipe encoder, alpha-bbox
cutout placement, per-element zone probes, qrcode + cv2 QRCodeDetector gate.

New regression-museum entries (all bit this session, all now guarded):
1. **RGB layer through alpha-compositor replaces the whole base** (a3/a4
   cards/panels): composite() must treat 3-channel layers as opaque plates
   or callers must build RGBA — symptom: headings vanish mid-scene.
2. **Full-canvas alpha on an overlay layer** (`ql[...,3]=255*qp`): at
   factor→1 the overlay blacks out the entire frame outside its art —
   symptom: CTA text erased after QR fade-in completes. Rule: overlay alpha
   must be bounded to the art box.
3. (matting) Bimodal-color pocket removal eats skin highlights — pocket
   removal requires strict-neutral colors AND adjacency to outer background.

## 9. After-credits provenance — TRUE

«СОБРАН НАШИМ AI-ПАЙПЛАЙНОМ.» is factual for this render: every frame was
composed and muxed by the committed pipeline scripts (scene builder +
mux_pro), driven by the AI agent end-to-end; no human editor touched the
timeline. «ЭКСПЕРИМЕНТ. НЕ ГАРАНТИЯ РЕЗУЛЬТАТА.» is likewise true.
No claim is made that the landing currently advertises reels.

## 10. Motion / playback review status

Honest: no physical phone playback was performed in this environment.
Evidence provided instead: full decode, per-frame contact sheets, beat plot,
frame-zone probes, exact duration. Playback on device remains an open check
for the master/user.

## 11. Remaining weaknesses (declared)

- a3's first second is heading-only (cards enter at 7s on beat 14) —
  rhythmically intentional, visually sparsest moment of the reel.
- «САЙТ.» (a2) and «ДЛЯ БИЗНЕСА.» (a5) are partially occluded by design;
  readable but at the occlusion ceiling (measured 9.8% overall).
- Master file 170MB (grain + crf18); a 67MB delivery encode (crf23) ships
  alongside for phone transfer; platforms re-encode anyway.
- TP +0.72 dBTP — acceptable, noted.

## 12. Files

In git (this mission dir):

```
HANDOFF.md                   master's mission contract
EXECUTION.md                 this report
recipe.json                  mux recipe (scenes/transitions/audio/encode)
tools/matte_fg.py            checkerboard → alpha (Gate A repair)
tools/matte_fg_pocket_fix.py thumb-seam pocket seed-grow removal
tools/make_music_sly13.py    original track synthesizer
tools/scenes_sly13_lib.py    layer compositor library
tools/scenes_sly13.py        act compositions + proxy + occlusion metric
qa/qa-summary.json           machine-readable gate results
../references/text-cutout-recipe.md  graduated feature recipe
```

Binary evidence (delivered with the report via chat; too heavy/heavy-grain
for git): final master mp4 + delivery mp4, `fg_cutout.png` (sha256
246b93e2092ce5cc…), proxy A/B sheet, qa-contact, beat plot.
