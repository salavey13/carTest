# MISSION COMPLETE — WINTER / Big Dawgs focus reel (2026-12-30)

Status: **EXECUTED, boss-approved** («A MAY ZING!!!», «night and day comparing
to tests», «gradient perfect, word placing — perfect! beat matching — perfect!»).
This report closes the mission: concept locked, fixes recorded, QA evidence
attached, pipeline optimized, and an official precooking request to master GPT
for the next missions (§6).

Deliverable (binary stays local per repo policy):
`download/vipbike-bigdawgs-focus-FINAL.mp4` — 24.37 s, 1080×1920@30,
h264 High / yuv420p / tv / bt709 / +faststart, AAC 48 kHz stereo, −13.94 LUFS.
Build: `execution-dawgs/build_dawgs_fixed.py` (one command, engine in
`docs/reels/pipeline/`). Facts: `execution-dawgs/items-dawgs.json`.

**PRIVATE CREATIVE TEST.** Soundtrack: user-supplied Hanumankind ft. Kalmi —
Big Dawgs MP3. Distribution rights NOT cleared → no publication, no template.

---

## 1. The locked concept (boss quote, saved as standard)

> «Some items are main and shown with all stats, the rest are just quickly
> iterated» — **это и есть формула.**

Per-reel recipe, from now on the default for sale reels:

| Block | Content | Timing |
|---|---|---|
| Intro | «VIP BIKE ПРЕДСТАВЛЯЕТ» card, fade from black, drift zoom | ~2.7 s |
| MAIN ×4 | hero items, 9:16 full-bleed, **full stats + price**, lower-3rd | ~3.5 s each |
| THE REST | pairs of item photos, 2-at-a-time, **images only — NO specs**, beat cuts | 2 beats/pair |
| Badge | «И ЕЩЁ 20+ МОДЕЛЕЙ В ПРОДАЖЕ» over last pair | 1 pair |
| Endcard | «ЗИМА. НЕ ПАУЗА.» + QR, hold ≥ 120 f | 4.0 s |

Boss extension of the concept (§ feedback 2026-12-29): the fast section
carries **no specs at all** — at that speed they are noise. Its only job is to
prove the catalogue is bigger than the featured four. And different reels
feature **different mains**: same skeleton, first block re-focused per audience
(e.g. electro-focused, IRBIS-focused, premium-focused). One render pipeline,
N marketable cuts.

## 2. Fix list from v1 review → what was done

| # | Boss feedback | Fix shipped |
|---|---|---|
| 1 | Text placement → lower 3rd | All typography lives below y≈1230: ASS titles (\an2, \pos y1300–1345), baked price y1368, chips y1560; scrim only 1180→1920 |
| 2 | Item pictures square, sources 9:16 | Heroes are 9:16 canvases end-to-end; white product shots (IRBIS) get product-on-dark studio layout (photo upper zone, lower 3rd dark) |
| 3 | Second half = random pictures | THE REST uses **real item photos** from the catalogue mirror (Falcon GT ’25, SK500 EFI, Y-VOLT, Rerode R1+, Nibbler 4V, KTR250, Wenbox, ATV 250) |
| 4 | Intro missing | «VIP BIKE ПРЕДСТАВЛЯЕТ» intro card + 0.4 s fade-in from black |
| 5 | Align to lyrics, at least the first | Fresh audio scan (scripts/dawgs_window_scan.py): vocal phrase enters at 32.79 s source time; the kick that launches it at 32.66 s. Hero 1 slide starts on the kick and lands EXACTLY on the lyric (video t 2.70→2.83) |
| 6 | «First transition ~1 s earlier by hearing» | Confirmed against the analysis: the v1 cut sat on a bare grid beat after the phrase start. New cut is pulled to the kick→vocal pair (−1.05 s vs v1 placement) — hearing was right |
| 7 | Load more items | Supabase server key used: full sale catalogue pulled, 25 sale models counted (11 db + 14 IRBIS), facts locked in items-dawgs.json |
| 8 | Redo tandem reels by mission standards | Tandem v2 built + QA-passed (see §5) |
| 9 | «Can titles appear partially? more animations» | Yes: ASS `\clip(…)\t(\clip(…))` animated reveal (left→right wipe) + `\move` rise on every hero title; hero entries are direction-stack slides (right/left/right/left), pairs cut on beat, badge pops with scale spring |

## 3. Audio master contract compliance

- ONE continuous window 29.97 → 54.37 s of the source, trimmed once, no
  restarts, no crossfades, no per-shot audio; tail fade 0.9 s + 3 ms head ramp.
- Grid measured on the window itself: beat 0.5168 s (116.1 BPM, syncopated
  trap groove; double-time hats 232). Pair cuts step 0.534 s = measured local
  median of strong peaks — every pair cut sits on a beat event.
- Evidence: decoded master vs source window correlation at 3 probes
  (0.5 s / 10 s / 20 s): **Pearson 0.9984 / 0.9960 / 0.9975** (diff = the
  single loudnorm gain). Single audio stream. LUFS −13.94 (target −14).
- Cut map + anchors: `execution-dawgs/beat-map-dawgs.json`; plot:
  `execution-dawgs/qa-beat-plot.png`.

## 4. QA answers (boss's six), this render

1. **Beat continuity across transitions** — YES. Correlation ≥ 0.996 at all
   probes; the graph has exactly one audio input; loudnorm is the only gain
   stage.
2. **Cuts intentional, not random** — YES. First cut = kick→vocal lyric pair
   (measured, −1.05 s vs v1). Hero entrances snapped to measured strong events
   (entrances_video in beat-map-dawgs.json, ±0.45 s snap window). Pair cuts on
   the local beat. Endcard entry on beat, hold exactly 4.0 s = 120 f.
3. **Static-looking shots** — none. Every scene carries drift zoom
   (card_clip zoompan), heroes additionally slide in from alternating sides.
4. **Typography moves with music, no subject occlusion** — titles animate in
   on the entrance beat (wipe + rise, 330 ms), live in the lower 3rd; subject
   zone (upper 2/3) is never covered; text never duplicates baked chips
   (dedup by construction: name=ASS, price/chips=baked layer).
5. **QR readable** — decoded from the final file: `t.me/oneBikePlsBot/app`
   @21.2 s (pyzbar). Snow fades out BEFORE endcard entry so the plate stays
   unobstructed (mission spec).
6. **Export audio matches approved source** — YES, see §3 correlations.

Full decode: clean (`-v error` empty). Contact sheet: `qa-contact.png`.

## 5. Tandem v2 (redo by mission standards) — status

Built and QA-passed 2026-12-29 (45.07 s each, h264 High, full decode, QR OK):
v18 irbis / v12 electro = v15/v9 + 5 quick pairs at 154.1 BPM 2-beat grid +
xfade endcard + extended continuous master. Evidence:
`execution-dawgs/qa-tandem-v2/` (contact sheets + qa json). The local MP4s
died with the sandbox recycle (binaries are local-only by policy); rebuild is
one command — `pipeline/tandem_recipes_v2.py` — now committed **with the
yuvj420p regression fixed** (tv/bt709 flags added to the sequence encoder;
the first run's only finding). Scheduled as the first job for the next
precooked-visuals run (§6).

## 6. OFFICIAL REQUEST TO MASTER GPT — next-mission precooking

From the executor to the mission packager. The single biggest time sink this
mission was **synthesizing visuals at render time**. Boss directive:

> «better visuals are needed on precooking stage during mission preparations —
> gpt should generate proper backgrounds for section and hero sections of
> reels and include pictures in provided mission zip or as files in repo in
> mission folder»

Officially requested for every next mission package:

1. **Background plates (highest value).** Pre-generate and ship as files in
   the mission ZIP or `missions/<id>/assets/` in the repo:
   - hero backgrounds per item class (dark premium garage, cold cyan rim,
     snow drift floor, studio-on-dark for white product shots — 1080×1920);
   - section plates: intro card bg, catalogue divider, endcard bg.
   The executor currently composes these from the item photos themselves;
   real plates will lift every reel's look for zero render-time cost.
2. **Item pack per mission**: sale items JSON with APPROVED facts only
   (price, 3 chips max) + photos padded to 9:16 (vehicle pixel-identical,
   white-band or studio-dark style decided in advance).
3. **Lyrics/beats sheet for the chosen track**: timestamped lyric lines +
   kick/onset anchors (LRC or JSON). Lyric-aligned cutting is now a standard;
   doing the scan once at packaging time removes the largest analysis block
   from execution.
4. **Per-reel focus plan**: which items are MAIN for each planned reel
   (electro / IRBIS / premium) — the skeleton is fixed, only the main block
   rotates. Ship as `focus-plans.json`.
5. **Snow/look presets decision** in the mission README (preset name, opacity,
   fade windows) instead of executor-side choices.
6. **Licensing line for the track** if any reel is ever meant to leave the
   private test perimeter — decision recorded before, not after, the render.

## 7. Pipeline optimization (boss directive: «ditch redundant tests»)

Documented in `docs/reels/pipeline/SKILL.md` § «Gate optimization — WINTER
dawgs round». Retired (root cause fixed at engine level): snow-direction
post-gate (now built into snow_overlay.py), gradient-stability scan,
subtitle-dedup scan, High10 probe, separate animatic pass. Kept essentials:
container probe → full decode → QR decode → contact sheet → beat plot →
LUFS → source-window correlation. Net effect ≈ **6–7 min saved per reel**,
≈ 25 min per 4-reel mission, with zero loss of real coverage — every retired
gate corresponds to a bug that is now impossible by construction (recorded
in SKILL.md with the reason).

Engine improvements shipped in this round (mux_pro.py):
per-sub `anim` override (partial reveals, \move, positioning); pc→tv + bt709
normalization at engine level; **latent endcard-index bug fixed** (endcard
slot referenced the snow input — black endcard; never fired before because
prior finals used endcard-as-scene).

## 8. Honest leftovers

- Tandem v2 finals need the one-command rebuild before publishing (§5).
- Human phone review of the final MP4 on a real device is pending (machine
  evidence complete); boss review in chat so far covers composition, text
  placement, beat matching — device spot-check recommended on the tandem
  rebuild batch.
- The «20+ моделей» on-screen claim is deliberately conservative vs the
  counted 25 sale rows (hidden/duplicate-safe).
