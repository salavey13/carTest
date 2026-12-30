# EXECUTION REPORT — bike-city-new-year (contract aa1abe6)

Date: 2026-12-30 · Executor: reels pipeline session · Base: aa1abe6 · GATE B: **PASS** (all evidence measured, nothing claimed unperformed)

## Result

`bikecity-new-year-rock.mp4` — 1080×1920@30, **22.60s** (target 22–25), H264 High yuv420p tv/bt709 faststart + AAC 192k, 12.96 MB. Private final archived at `download/bikecity-new-year-rock.mp4` (+ build workspace `work/bikecity-ny/`). Repo gets code, facts, manifests, plates — **no copyrighted audio committed**.

## Story delivered (four acts, contract cards verbatim)

| t (s) | act | visual | copy |
| --- | --- | --- | --- |
| 0–2.93 | intrigue | precook intro plate + drift zoom | «ЭТО БУДЕТ / ГРОМКО.» + kicker «BIKE CITY / NEW YEAR» (contract baselines 1250/1390/1510, x=90) |
| 2.93–4.97 | detail | stage.webp L→R sweep | «НЕ ПРОСТО НОЧЬ.» |
| 4.97–6.97 | detail | crowd.webp push | (same line) |
| 6.97–8.80 | partial | bar.webp R→L pan | «НОВЫЙ ГОД» |
| 8.80–11.17 | partial | hero.webp up-pan | «В BIKE CITY» (red #F04438) |
| 11.17–12.27 | MID THUMBNAIL | mid-stage-v2 plate, punch-in, hard cuts, no white flash | «РОК.» white / «НОВЫЙ ГОД.» red + kicker «BIKE CITY» (baselines 1160/1320/1480) |
| 12.27–14.27 | explanation | stage alt crop | «НОВОГОДНЯЯ» |
| 14.27–16.20 | explanation | bar zoom-out | «РОК-НОЧЬ.» |
| 16.20–18.47 | explanation | crowd reprise | (breath before reveal) |
| 18.47–22.60 | reveal | endcard: hero band + QR | «УЗНАТЬ ПОДРОБНОСТИ» + verified facts; QR hold **4.13s = 124 frames ≥ 120** |

## Audio (window + continuity evidence)

- Source: Big Dawgs master, sha256 `15ef1c57…` — **hash-identical to reel-b** → measured beat cache reused per handoff (B=0.6618 / 90.7 BPM, eighth 0.3309, kick@26.831, vocal@26.796); boundaries re-snapped to THIS story.
- Window 24.500–47.053, ONE continuous trim, 3ms head ramp, loudnorm −14 LUFS linear two-pass (measured **−14.29**), 0.9s tail fade. No restarts, no splices, no per-section music.
- **10/10 cut boundaries flux-verified**: 9 snapped to measured onset peaks (≤0.133s off nominal grid, strengths logged), mid_entry additionally = strongest accent in its window (2.9 flux units). Beat plot: `qa-beat-plot.png`.
- Continuity: 3×2s Pearson probes vs source **[0.9995, 0.9996, 0.9959]** ≥ 0.99 — measured with decode-accurate output-seek reference (see defects: D2).

## Gate A (before full render — respected `fullRenderOnlyAfterGate`)

- Fresh Supabase snapshot: event `bike-city-new-year-rock` published, free entry, booking open, **no occurrences** → date/time/programme omitted (contract omitUnverified). Details: `source-compliance.md`.
- Media re-fetched fresh with sha256 (hero/stage/bar/crowd/logo). Precook `intro-stage.webp` sha matches manifest byte-exact.
- Destinations probed live: deep link + `/bike-city` both HTTP 200.
- Audio hash verified against contract + precook manifest before any render.

## Cached / rebuilt artifacts (cacheBy: audio_hash, source_hash, layout_hash)

- Reused by hash: beat-grid analysis, mux_pro + contrast_solver + QR toolchain, scene composition patterns (reel-b lineage).
- Rebuilt: 9 scene clips (deterministic PIL comps + zoompan), 2 ASS card systems, endcard PNG, `mid-stage-v2.webp` plate, audio master wav. No proxy render needed: boundaries came from cached measured anchors + deterministic math (timeline self-check asserts every label start == snapped boundary, 1-frame tolerance).

## Defects found & fixed during execution

- **D1 — timeline drift (build bug, fixed + regression-guarded)**: intro scene initially missed the stack-overlap compensation → every boundary 150ms early (mid punch 11.017 vs accent 11.167; endcard hold 118.8f < 120f). Fixed; a mux-accurate timeline self-check now fails the build on any drift.
- **D2 — QA measurement bug inherited from reel-b (documented, fixed in this mission's QA)**: source-correlation probes used `-ss` *before* `-i` on the VBR MP3 reference = byte-estimate seek, tens of ms off → fake decorrelation in transient-dense windows (0.970 measured vs 0.996 accurate for the same window). Fixed to output-seek. Historical reel-b numbers carry the same artifact (their passes were window-luck); museum left untouched.
- **D3 — mux_pro Gate 2 engine change (backward-compatible)**: subtitle-overlap gate now exempts paired `\an7` designed card lines (contract cards have simultaneous baselines by design); bottom `\an2` sub overlaps still hard-fail.
- **Non-defect (worth recording)**: `app/bike-city/page.tsx` line 27 initially looked corrupted (`images: eroImage],`) in terminal output — byte-count verification against the HEAD blob proved the file was always correct; the display layer was eating `[h` chunks. **No repo fix was needed; working tree left byte-identical to HEAD for that file.** Landing deep-link href also verified correct (`?mode=events&vehicle=`).

## Contract deviations

- `mid-stage-v2.webp` sha 7e1f56fa… (master's unreleased file, repositoryUploaded: false) ≠ built 47730a6f… — built from the boss-attached authentic stage photo per the mid-thumbnail layout contract (top 55% visible, dark red-black lower field). Recorded in assets.json, checksums.txt, source-compliance.md.
- Snow: OFF — not in this contract (winter-sale mandate only). Endcard is a static hold by design (QR readability, reel-b precedent); all 9 narrative scenes carry motivated motion (zero static).
- Logo not placed in reel (extra guard against implying venue endorsement in private review).

## Remaining blockers (public release)

1. Music rights clearance (publicRightsVerified=false — hard blocker).
2. Boss approval of creative + of public use of the attached stage photo.
3. Venue publishes event date/time → then a date-stamped variant can be cut without redesign.

## Device review status

**No real phone was used** — review is desktop-only (contact sheets, contrast solver on final frames, QR decode from rendered frames). Mobile-proportioned evidence: `qa-contact.png` (216×384 tiles). Claimed nowhere as device-reviewed.

## Evidence index

`qa-summary.json` (GATE B PASS: container/decode/QR/hold/LUFS/corr/typography), `qa-contact.png` (10-frame mobile sheet), `qa-beat-plot.png`, `contrast-decisions.json` + `contrast-analysis.png` (7 text zones → direct/scrim/panel), `beat-map-bikecity.json` (grid + snap log), `checksums.txt` (17 artifacts), `audio.json`/`assets.json`/`scenario.json`/`focus-plans.json`, `source-compliance.md`.
