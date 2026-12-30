# EXECUTION REPORT — bike-city-new-year (contract aa1abe6) — **v2**

Date: 2026-12-30 · Executor: reels pipeline session · Base: aa1abe6 · GATE B v2: **PASS** (all evidence measured, nothing claimed unperformed)
v1 shipped 2026-12-30 00:43 (commit 361b4b1) → boss review → **v2 same day** (this document).

## Boss review — v1 notes (verbatim, organized)

> nice nice nice! … **change qr code on last screen and link should be changed to web app link: t.me/oneBikePlsBot/bikecity**
> **besides section titles text looks like just subtitles** — heard pro trick that **subs should be in the middle of the screen** — can it be made cooler or something, then **cooler text can be in upper and lower thirds** to not overlap stuff?
> **same pictures appear several times** btw was it provided like so? **gpt should have prepared better, and better story, where is hook, intrigue, where details, where reveal**
> atleast **beat matches almost perfectly, maybe except very first transition, seemed off**
> **Where snow???** :)
> add these notes to your final mission report — **lets make gpt try harder next time and include all available hype tricks - we tested some**

## v2 actions (one per note)

| # | Boss note | v2 action | Evidence |
| --- | --- | --- | --- |
| 1 | QR → web app link | QR + caption now encode/point to `https://t.me/oneBikePlsBot/bikecity` (probed HTTP 200); site deep link kept as documented fallback only | `qa-summary.json: qr == QR_URL` (pyzbar @19.2s), `endcard.png` |
| 2 | subs = just subtitles; center-screen pro trick | Main message moved to **screen center** (`\an5` y=930, fs 96–108, pop-in + glow, red accent keyword) over a baked soft center scrim band; **upper third** = intrigue teasers («СМОТРИ ДО КОНЦА → ГДЕ? → КОГДА? → ЧТО ТАМ? → А ВОТ ДЕТАЛИ → АФИША»); **lower third** = VERIFIED fact chips (boxed Chip style): «ВХОД СВОБОДНЫЙ», «БРОНЬ СТОЛОВ ОТКРЫТА», «БОЛЬШАЯ ПОКРОВСКАЯ, 20», «НИЖНИЙ НОВГОРОД», «НОВОГОДНЯЯ РОК-НОЧЬ», «УЖЕ 01.01.2027» | `qa-contact.png` (three-tier layout visible), typography-zone gate |
| 3 | duplicate photos; where is story | **Roster rebuilt: every photo appears exactly once.** v1 reused stage/bar/crowd/hero across 8 slots (contract gave 4 unique photos); v2: stage(s1), crowd(s2), bar(s3), **boss stage photo promoted to full-bleed portrait scene** (s4), **hero = details macro** (s6), **official poster = reveal object** (s7 + endcard art crop, intentional reveal bookend). Story arc: **HOOK → INTRIGUE (ГДЕ? КОГДА? ЧТО ТАМ?) → DETAILS → REVEAL (poster + date card) → QR** | dedupe gate `scene_bg_unique 9/9`, scenario.json story_acts |
| 4 | first transition off-beat | Diagnosed: v1 hook cut snapped to a weak k=2 eighth transient (flux 2.4) while the strong kick (flux **4.3**) played under the card with no cut. v2: **intro_exit = the kick peak itself** (2.267s, strongest transient in window); grid assertion added so this can't regress | `beat-map-bikecity.json` snap_log: intro_exit peak_strength 4.3 == kick |
| 5 | Where snow??? | **Snow ON**: `snow_overlay.py v2` medium preset (270 flakes, 3-layer parallax), wind gusts ON, fade-in 0.6–1.6s, **fade-out 16.4–18.32s → fully gone before the QR endcard (18.467)** so the QR zone stays clean. Direction verified twice (sim median Δy +95…+259 px/s down; per-layer PASS) | snow build log (PASS×3 layers), mux recipe `snow` |
| 6 | make GPT try harder + hype tricks | Added to this report: **Directive to master GPT** + hype-trick ledger (tested vs backlog) — see below | this document |

## Bonus found in the bucket

`carpix/bike-city/image_13.jpg` — the **official event poster** («BIKE CITY / НОВЫЙ ГОД РОК-НОЧЬ / **01.01.2027**», guitar + bike art, 471×836). It became the reveal prop: s7 pull-back pan + typographic DATE card punch (crisp ASS typography, red glow plate) + endcard headline-art band. **The date 01.01.2027 is poster-sourced** — the Supabase event snapshot still has NO occurrences; master GPT must sync the calendar. Provenance recorded in `source-compliance.md` + `assets.json`.

## Result v2

`bikecity-new-year-rock.mp4` — 1080×1920@30, **22.553s** (target 22–25), H264 High yuv420p tv/bt709 faststart + AAC 192k, 17.49 MB, ONE continuous Big Dawgs window (24.500–47.053), loudnorm −14 LUFS linear (measured **−14.29**), 0.9s tail fade. Private final archived at `download/bikecity-new-year-rock.mp4` (+ `work/bikecity-ny/`). Repo gets code, facts, manifests, plates — **no copyrighted audio committed**.

## Story delivered v2 (hook → intrigue → details → reveal)

| t (s) | act | visual | center sub | upper third | lower chip |
| --- | --- | --- | --- | --- | --- |
| 0–2.27 | HOOK | intro plate, cut **ON the kick** | «ЭТО БУДЕТ / ГРОМКО.» card | kicker BIKE CITY / NEW YEAR | — |
| 2.27–4.97 | INTRIGUE | stage sweep | «НЕ ПРОСТО \|НОЧЬ.\|» | СМОТРИ ДО КОНЦА | ВХОД СВОБОДНЫЙ |
| 4.97–6.97 | INTRIGUE | crowd push | (continues) | ГДЕ? | БРОНЬ СТОЛОВ ОТКРЫТА |
| 6.97–8.80 | INTRIGUE | bar pan | «НОВЫЙ \|ГОД\|» | КОГДА? | БОЛЬШАЯ ПОКРОВСКАЯ, 20 |
| 8.80–11.17 | INTRIGUE | **boss photo full-bleed** | «В \|BIKE CITY\|» | ЧТО ТАМ? | НИЖНИЙ НОВГОРОД |
| 11.17–12.27 | HINGE | mid plate punch | «РОК. / НОВЫЙ ГОД.» card | kicker BIKE CITY | — |
| 12.27–14.27 | DETAILS | **hero macro 1.45→1.78** | «НОВОГОДНЯЯ» | А ВОТ ДЕТАЛИ | НОВОГОДНЯЯ РОК-НОЧЬ |
| 14.27–16.20 | DETAILS/SETUP | **poster pull-back 1.30→1.06** | «\|РОК-НОЧЬ.\|» | АФИША | УЖЕ 01.01.2027 |
| 16.20–18.47 | REVEAL-DATE | **date card punch** (crisp type, red glow) | ДАТА / 01.01.2027 / НОВОГОДНЯЯ РОК-НОЧЬ / ВХОД СВОБОДНЫЙ (card) | — | snow fades out here |
| 18.47–22.55 | REVEAL-QR | poster art band + QR `t.me/oneBikePlsBot/bikecity` | «УЗНАТЬ ПОДРОБНОСТИ» + facts | — | QR hold **4.09s = 123f ≥ 120** |

Audio: 10/10 boundaries flux-verified on the eighth grid (snap log with strengths), mid punch on strongest accent of its window, hook cut on strongest kick peak. Continuity 3×2s Pearson vs source **[0.9997, 0.9993, 0.9960]** ≥ 0.99 (decode-accurate output-seek reference).

## Defects found & fixed during v2

- **D4 — stray `}` glyph before «ДАТА» (latent v1 bug, first exercise)**: `card_line()` embedded the accent colour tag WITH braces inside the anim override block → libass closed the block early and rendered a literal `}`. v1 never combined punch+accent, so it slept. Fixed: brace-less colour tag merged into the single block; visually verified on the 17.5s frame.
- **D5 — text-on-card collision**: v1's center-sub linger (+1.3s into next scene) collided with the new DATE card at 17.2–17.5s. Fixed: e2 sub now ends 0.10s before the card boundary; regression-guarded by the zone-aware overlap gate.
- **D6 — engine Gate 2 upgraded (mux_pro.py)**: subtitle-overlap gate is now **zone-aware** — different tiers (top `\an8` / center `\an5` / bottom chips `\an2+pos`) may legitimately coexist; same-zone overlap still hard-fails. Added `Chip` ASS style (BorderStyle=3 opaque box) for fact chips.
- Engine also gained `zoomout_deep` + `macro` motions in this mission's builder.

## Hype tricks — LEDGER (boss: "include all available hype tricks - we tested some")

**Tested & shipped (this mission lineage):** beat-snapped cuts on flux-verified grid · punch-in on measured accent · stack slide transitions on beat · partial title reveal (`\clip` wipe) · center-screen subs (pro trick) · three-tier typography (teasers/facts) · parallax snowfall with wind + pre-endcard fadeout · macro details act · poster pull-back reveal · designed date-card punch · xfade breath into QR · QR deep link hold ≥ 120 frames · light-sweep pans · blur-fill band comps at 1.5× supersample · pc→tv colour normalization · linear loudness (no AGC pumping).

**Backlog for next missions (master GPT: pick ≥ 4 per brief):** word-by-word kinetic/karaoke subs on vocal onsets · camera-shake on accents · 2-frame flash/white hit on downbeats · speed-ramp (0.5×→1.5×) into reveals · whip-pan with motion blur between same-venue shots · 2.5D parallax (depth-split photos) · glow-pulse on beat for titles · film-burn transition into the poster · countdown sticker (Д-3…Д-0) · glitch text on the hinge card · split-screen before/after · zoom-transition chain on consecutive eighths · audio-reactive vignette.

## Directive to master GPT (next contract — boss words: "lets make gpt try harder")

1. **More unique assets than slots.** v1 got 4 unique photos for 8 photo slots → forced reprises (boss caught it). Next brief: ≥ 1 unique visual per scene, no reprises; posters/official art welcome — the poster carried this v2 reveal.
2. **Write the STORY, not subtitles**: hook → intrigue (open loops) → details → reveal → CTA, with per-scene copy for three tiers (center message / upper teaser / lower fact chip).
3. **Verify event occurrences**: the official poster prints 01.01.2027 while the snapshot has none — sync Supabase so date claims are structured, not inferred from art.
4. **Ask for the hype-trick ledger** (above) when writing the storyboard: each act should name its trick.
5. Destinations: QR must point at the web app deep link (`t.me/oneBikePlsBot/bikecity`) unless the boss says otherwise.

## Contract deviations (v2)

- QR destination changed by boss override (web app deep link instead of site deep link). Documented in facts (`QR_URL`), compliance file, endcard.
- Snow: boss override — **ON** (v1 was off per contract; winter-sale mandate clearly covers the new-year theme too).
- Date shown via poster-sourced card/card line — see «Bonus found in the bucket»; snapshot still dateless (omitUnverified respected for everything not on the poster).

## Remaining blockers (public release)

1. Music rights clearance (publicRightsVerified=false — hard blocker).
2. Boss approval of creative + public use of the attached stage photo (now used as a full scene, s4).
3. Master GPT syncs event occurrences (poster date 01.01.2027 → Supabase) for structured date claims.

## Device review status

No real phone used — desktop-only review (10-frame mobile-proportioned contact sheet, contrast solver on final frames, QR decode from rendered frames). Claimed nowhere as device-reviewed.

## Evidence index (v2)

`qa-summary.json` (**GATE B PASS**: container/decode/QR-exact/hold 123f/LUFS −14.29/corr ≥ 0.996/typography zones/9-unique-scene dedupe gate), `qa-contact.png` (10-frame mobile sheet of v2), `qa-beat-plot.png`, `contrast-decisions.json` + `contrast-analysis.png` (9 v2 text zones), `beat-map-bikecity.json` (v2 grid + snap log with kick-strength hook cut), `checksums.txt`, `audio.json`/`assets.json`/`scenario.json`/`focus-plans.json` (v2 story), `source-compliance.md` (poster provenance + t.me destination). Builders: `execution-bikecity-ny/build_bikecity_ny_v2.py` (live), `build_bikecity_ny.py` (v1 museum), `qa_bikecity_ny.py` (v2 gates), `bikecity_facts.py` (single source of truth).
