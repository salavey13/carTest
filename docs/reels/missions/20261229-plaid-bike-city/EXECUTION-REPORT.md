# EXECUTION REPORT — PLAID / 2026-12-29

Mission executed end-to-end by the executive agent per `EXECUTION.md`
(standing authorization: direct push to main, no force push).

## Deliverables (download, NOT committed — repo policy)

| File | What |
|---|---|
| `plaid-bike-city-master.mp4` | 26.0s, 780f, 1080×1920@30, H.264 High 8-bit yuv420p tv/bt709 faststart, aac 48k |
| `plaid-bike-city-cd15.mp4` | 15s cutdown (hook→city→poster→climax→outro, music re-composed to grid) |
| `plaid-bike-city-hook-a.mp4` | 6s hook A (hook+city condensed) |
| `plaid-bike-city-hook-b.mp4` | 6s hook B (poster build + climax slam) |
| `plaid-rock-B26` | backup arrangement: stripped "rehearsal room" alternate, same grid (`build/music/plaid-rock-B26.wav`) |
| `checksums.sha256` | sha256 of all four videos |

Evidence: `delivery-report.json`, `music-report.json`, `checksums.sha256`,
`build/qa/master-contact-sheet.png` (12 phone frames from the final master),
`build/qa/timing-plot.png` (beat grid vs shot cuts), `build/qa/contrast-decisions.json`.

## How it was built (contract compliance)

1. **Canonical mission used; legacy superseded package ignored** (EXECUTION 1).
2. **Proven engine reused, not replaced** (EXECUTION 2): supersampled zoompan
   push, uifill/uipush for authentic UI recordings, concat→yuv420p tv/bt709,
   overlay pts-shift windows, xfade circleopen — all rock-poster/pipeline
   patterns. The portable card renderer was **adapted, not replaced**:
   `render_cards.py` injects the pinned brand font at runtime; canonical
   `cards.html` untouched. No invented event date, no endorsement, no
   publishing. «СКОРО» stays (it is the real UI text).
3. **Cards rendered with contract assertions** (EXECUTION 3): 80 PNGs
   (8 cards × 9 entrance frames + settled), frame-0 fully transparent,
   96px margins / bottom ≤1650 geometry asserted, settled-frame pixel
   determinism verified, per-file sha256 in `render-manifest.json`.
4. **Brand-font parity achieved** (EXECUTION 4): TT Interphases Pro Trial
   ExtraBold (the pinned face of the proven rock-poster engine) injected via
   @font-face; DejaVu fallback recorded. Environment: Chromium via Playwright,
   `platform.platform()` in manifest. **No cross-machine pixel determinism
   claimed.** Contrast heuristic run per shot against actual scene frames —
   all zones passed `direct` (cards carry the baked scrim; decisions in
   `build/qa/contrast-decisions.json`).
5. **New licensed music, primary + backup** (EXECUTION 5): incompetech/FMA
   direct MP3 endpoints unreachable from this environment (catalog pages are
   JS-driven) — an unverifiable download would be a worse license risk than an
   original work. Decision: **original in-repo composition** (`make_music.py`),
   120 BPM, beat-locked to the shot grid by construction (every cut on a
   beat). Primary = A-family (A26 master, A15/A6a/A6b cutdown variants
   re-composed to their grids), backup = B26 stripped alternate. Measured:
   I=-13.9…-14.4 LUFS, TP=-1.5 dBFS, BPM≈120 (autocorr, 123.05 by coarse lag
   quantization), onsets recorded; designed climax beat 32 = 16.0s, measured
   flux climax 16.87s (crash decay window). No recycled track (rock-poster's
   Kevin MacLeod "Volatile Reaction" NOT reused).
6. **Preview-first discipline** (EXECUTION 6): 540×960 preview encoded and
   reviewed via contact sheet BEFORE any full-res encode. First preview found
   4 real issues — missing card overlays (eof_action=pass bug: sequence ended
   → overlay dropped; fixed to repeatlast+enable gating), wheels whip missing
   the bike (window measured on the plate), hook framing cutting the bike,
   endcard QR/emblem/text collision (redesigned composite). All fixed, preview
   re-reviewed, THEN finals encoded. Scene clips cached by content hash.
7. **Asset inventory with truth statuses** (EXECUTION 7): `inputs/manifest.json`
   — SHA256-policy note per asset (hashes verified at build time from the
   listed local paths), source/permission/intended-use/truth-status recorded;
   synthesized skyline explicitly marked NO LANDMARKS/no claims; no secrets,
   no external URLs.
8. **QA gates** (EXECUTION 8): G1 format (h264 High / yuv420p / 1080×1920@30 /
   exact frames / tv+bt709 / faststart / aac 48k stereo) all 4 deliverables;
   G2 full decode clean ×4; G3 audio I≈-14 TP≤-1.5 ×4; G4 contact sheet from
   final master; G5 timing plot; G6 no duplicate card messages (brand and
   authentic-UI exceptions recorded); G7 **QR decoded from the final encoded
   master frame → `https://t.me/oneBikePlsBot/bikecity`**; G8 checksums.
   Historical failure-museum tests not re-run wholesale: relevant regressions
   (playability/pix-fmt, gradient jitter, snow direction, text dedup, QR) are
   covered by G1/G2/G6/G7 and by construction (no noise filters, no snow).
   Skipped-gate reasons in `delivery-report.json`.
9. **Committed**: source/recipes/reports + the two evidence images only.
   No videos, no credentials, no build intermediates (`.gitignore` in
   mission dir), push direct to main without force.

## Honest limitations

- No physical-device phone review by a human: automated phone-size contact
  sheet substitute; **human review delegated to the user**.
- City scene is a synthesized atmospheric skyline (no landmarks, no claims).
- World-side portal plate is a 4.9× upscale of a 441px-tall pano — soft by
  nature; used as a 0.5s transition tail + 0.5s hold.
- Full-spectrum flux climax can favor dense grooves on the 6s cut variants;
  master A26 measures at the designed climax (16.0s designed / 16.87s window).
- BPM autocorrelation quantizes to 123.05 (lag resolution 11.6ms at SR
  22050/hop 256); design grid is exactly 120.0 by construction.
- Cross-machine pixel determinism not claimed (browser render).
- Music: original synthesized composition — chosen over unverifiable external
  downloads; if a specific licensed track is later preferred, swap by content
  hash and re-run `build_plaid.py` (cached scenes unchanged).
