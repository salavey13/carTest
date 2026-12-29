# QA REPORT — WINTER / PLAID STATE master (2026-12-30)

Deliverables (in `download/winter-vipbike/`, binaries NOT committed per repo policy):
`winter-vipbike-master.mp4` 24s/720f, `winter-vipbike-cd12.mp4` 12s,
`winter-vipbike-hook-a.mp4` 6s (f0–180), `winter-vipbike-hook-b.mp4` 6s (f540–720).
All four derive from ONE muxed timeline + ONE continuous audio master.

**PRIVATE CREATIVE TEST.** Soundtrack is the user-supplied Hanumankind ft. Kalmi —
Big Dawgs MP3 (sha256 `15ef1c57f9c29734…`, full hash in beat-map.json). Distribution rights
NOT cleared → no post template, no publication. This report is the only record.

## Audio master contract compliance

- ONE continuous PCM master: single source window `25.392s → 49.392s` (exactly 9 bars,
  24.000s), single full decode → sample-exact trim → static transparent gain (−2.3 dB
  total: −1.5 loudness + −0.8 AAC headroom). No per-shot audio, no restarts, no
  crossfades, no stitches, no generative fallback, no fades (3 ms anti-click ramps at
  head/tail only). Measured: I = −15.24 LUFS, WAV TP −2.30 dBFS, decoded AAC peak
  −1.02 dBFS.
- Rhythm: LSQ bar grid from 14 motif-anchor hits → **89.985 BPM, beat 666.78 ms,
  bar 2.66712 s, residual RMS 4.3 ms** (grid fit in beat-map.json). At 30 fps one
  beat = 20.0 frames → integer beat cutting.
- Window selection superseded the first candidate 00:08.03–00:37.68: the candidate
  contains a 5.5 s energy valley (21.0–26.5 s, RMS −19…−24 dB vs −10…−13 dB main).
  Locked window starts/ends on verified downbeats, puts THE DROP at frame 80
  (t=2.67 s) and sustains groove (RMS −9.9…−15 dB) across the full 24 s.

## Cut map (30 fps, rationale per cut)

| frame | t (s) | beat | shot | rationale |
|---|---|---|---|---|
| 0 | 0.00 | 0 | hook | start on downbeat k=4; atmospheric build |
| 80 | 2.67 | 4 | rupture (whip 6f + push) | THE DROP: downbeat k=5, anchor residual 0.9 ms |
| 86 | 2.87 | +6f | whip-land | **intentional offbeat** (+199.5 ms): 6-frame whip motion span, not a musical event |
| 160 | 5.33 | 8 | reveal (portal) | bar 3 downbeat |
| 200 | 6.67 | 10 | hero hold | bar 3 beat 3; hero card entrance on beat |
| 280 | 9.33 | 14 | catalogue A | half-bar: card reading time (2 beats/product) |
| 320 | 10.67 | 16 | catalogue B | half-bar |
| 360 | 12.00 | 18 | catalogue C | half-bar |
| 400 | 13.33 | 20 | stamp punch | bar 6 downbeat |
| 440 | 14.67 | 22 | motion pan | half-bar; 40f directional pan |
| 480 | 16.00 | 24 | climax 1 | bar 7 downbeat, anchor residual 2.7 ms |
| 500–540 | 16.7–18.0 | 25–27 | climax 2–4 | intentionally beat-locked montage (20f each) |
| 560 | 18.67 | 28 | offer lineup | bar 8 downbeat, anchor residual 11.2 ms |
| 600 | 20.00 | 30 | endcard | mission spec: QR hold ≥120f; on-beat, mid-bar |
| 720 | 24.00 | 36 | end | downbeat k=13 (window end) |

Signed cut-to-beat offsets: f80 −0.5, f160 −0.9, f200 −1.1, f280 −1.6, f320 −1.8,
f360 −2.0, f400 −2.3, f440 −2.5, f480 −2.7, f500 −2.8, f520 −2.9, f540 −3.1,
f560 −3.2, f600 −3.4 ms; f86 = +199.5 ms intentional. (evidence-timing-plot.png)

## Mandatory QA answers

**1. Does the beat remain continuous across every visual transition?**
YES, by construction and by measurement. (a) The audio is one PCM passage for the
whole timeline — no seams exist. (b) Decoded master audio vs source window:
Pearson 0.99934; relative RMS diff 0.165 == exactly the uniform −2.3 dB gain.
(c) audio_audit.py at all 15 cut frames: RMS deltas −3.6…+7.8 dB are the groove's
own dynamics; max sample jump 0.126 (a musical transient — a splice glitch would
show ≈1.0 full-scale steps). (d) Downbeat anchors measured in the DECODED AAC
master land 0.4–11.2 ms from predicted grid (mean 3.3 ms) — the groove survived
encoding intact.

**2. Do the cuts feel intentional rather than randomly quantized?**
YES. 14/15 cuts sit within −0.5…−3.4 ms of a verified beat (sub-frame rounding:
20.003 f/beat → integer 20). Pacing accelerates 80f → 6f → 74f → 40f … → 20f →
120f — structure, not metronome. Only f86 is an offbeat and it is the documented
whip-land. The climax section cuts on every beat by design (mission: "beat-locked").

**3. Are there static-looking shots?**
Only the endcard, deliberately (mission spec: "hold 120f; no fake urgency"). All
14 other shots carry motivated motion: hook push 1.00→1.06; rupture 6-frame whip
with true averaged motion blur into push; portal mask expansion (12f ease-out) +
hero rise; hero push + diagonal light sweep crossing at 8.0–8.67 s (bar 4);
catalogue pushes with alternating lateral pans; stamp scale-settle (1.28→1.00);
hazard L→R pan at fixed 1.30 zoom; climax push-in/out alternation with 2-frame
luma accent on each entry; offer gentle pull-back 1.06→1.00.

**4. Does typography move with the music without obscuring the subject?**
YES. Each card animates a 9-frame slide-up entrance starting exactly on its
shot's first beat; card bottoms fixed at y=1560 (safe ≤1650), product panels
occupy y≈380–1160 — no overlap with the type zone; scrims baked into cards.
Safe-width auto-fit verified: «НЕ ПАУЗА.» 196→172 px (879 ≤ 888 px safe),
«весь зимний склад» 110→94 px (887 ≤ 888). One semantic message per shot; no
baked-plus-overlay duplication anywhere.

**5. Does the final QR remain readable?**
YES. cv2.QRCodeDetector on final master frame 700 decodes exactly
`https://t.me/oneBikePlsBot/app` (same verified deep link as the accepted
electro-v2 endcard). QR = 470 px modules on white rounded panel, unobstructed,
held 120 frames. Also machine-readable in hook-b (frames 60–180).

**6. Does the exported audio match the approved source passage?**
YES — see QA answer 1b: Pearson 0.99934 against source 25.392–49.392 s; the only
difference is the uniform static gain. No dynamics, no fades, no replacement
music, no independent scoring. Decoded duration 24.0000 s (1,152,000 samples @48k).

**7. Container/codec playability (standing gate).**
All four files: H.264 **High** profile, **8-bit** (`bits_per_raw_sample=8`),
**yuv420p**, 30 fps, exact frames (720/360/180/180), **faststart** (moov@36 <
mdat@27787), bt709 tags; AAC LC 48 kHz stereo; full decode (`ffmpeg -f null`)
clean on all files.

## Corrective actions (actual findings → fixes)

- **CA-1** Preview contact sheet: «НЕ ПАУЗА.» and «весь зимний склад» overflowed
  the 888 px safe width → added measured auto-fit; re-rendered, re-verified.
- **CA-2** Price cards carried «· ПОД ЗАКАЗ» → an availability claim with no
  per-product DB field behind it → removed everywhere (mission bans fake
  availability). Chips now type-only (СНЕГОХОД/КВАДРОЦИКЛ/ПИТБАЙК).
- **CA-3** First encode decoded at **+0.18 dBFS** (AAC overshoot on the hottest
  transient) → extra −0.8 dB static headroom → decoded peak −1.02 dBFS.
- **CA-4** ffmpeg image-sequence inputs hung the overlay filter graph → cards
  pre-encoded as 11-frame RGBA PNG/MOV intermediates; `eof_action=repeat` holds
  the settled frame (the eof_action pitfall from the prior mission, re-confirmed).
- **CA-5** librosa local beat tracker quantized only 27% of onsets (local drift) →
  rejected; global LSQ bar grid from motif anchors used instead (residual RMS
  4.3 ms). Ground truth: 90.0 BPM grid, all strong hits on beat / 8th / 16th slots.
- **CA-6** First candidate audio window contained a 6 s valley → window moved to
  25.392–49.392 s (RMS evidence above), mission instruction "analyze actual
  downbeats and phrase boundaries before locking the edit" followed literally.

## Evidence budget (per REVIEW.md)

1 phone contact sheet (evidence-contact-sheet.png — 12 frames from the FINAL
master), 1 timing plot (evidence-timing-plot.png), 1 audio audit JSON
(audio-audit.json), qa-summary.json + qa-summary-2.json (probes/decode/correlation/
anchors/QR/checksums), checksums.sha256. beat-map.json + asset-manifest.json carry
source hashes and truth statuses.

## Honest limits

- No human ear/phone in this sandbox: "listening" is evidenced by the audit at
  every cut ±250 ms windows, whole-passage correlation, and anchor alignment —
  machine proxies, not a human pass. Distinguish: MACHINE QA done; HUMAN phone
  review NOT claimed.
- Live Supabase re-check of the three catalogue prices was unreachable from this
  sandbox (DNS blocked); prices are the DB snapshot from the session that produced
  the accepted catalog cards (SF300 frame cross-check: 564 000 ₽ == snapshot),
  and sk500-efi=528 565 / atv-250=259 450 / ktr250=200 000 ₽ come from the same
  snapshot (irbis_catalog_result.json).
- Rubric self-score: 9/10 (continuous soundtrack + verified cuts 2/2; motion &
  variety 2/2; typography 2/2; reproducibility 2/2; honest evidence 1/2 — human
  phone review still pending on a real device).
