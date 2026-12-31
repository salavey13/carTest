# EXECUTION REPORT — 20261231-bike-city-new-year-soundtrack

Status: **PRIVATE CREATIVE PRE-COOK RENDERED.** Technical QA green. **Public release remains BLOCKED**
(soundtrack distribution rights, venue approval and media permissions are not recorded).
Rendered for private review only. The supplied MP3 and the final mix are NOT in Git.

## 1. Input gate

| Item | Result |
|---|---|
| soundtrack.mp3 SHA-256 | `79f1f581b970466d821474af9d762bd310e0d86ecf5c93bffb9c9685eb38f3f1` — matches mission spec |
| Decoded duration | 60.13968254 s (PCM decode; identical to mission spec) |
| Format | stereo, 44.1 kHz, ~181.9 kbps MP3, no ID3 tags (no attribution invented) |
| Event row (fresh REST fetch) | `bike-city-new-year-rock`: published, `ticket_price_rub=0`, `booking_enabled=true`, location «Большая Покровская, 20, Нижний Новгород», **no occurrences** |
| Poster re-check | fresh `carpix/bike-city/image_13.jpg`, SHA-256 `0ba3cd21c726de890e10a118b21f9ddca5b580bc0a78ffc8491381cd8f448f4f`, visual check **PASSED**: «BIKE CITY / НОВЫЙ ГОД РОК-НОЧЬ / 01.01.2027» → date chip allowed |
| CTA route | `https://t.me/oneBikePlsBot/bikecity` — hardcoded at `BikeCityLanding.tsx:52` (fresh grep) + live probe HTTP 200 |
| Conditional claims | «ВХОД СВОБОДНЫЙ» ✅ (price 0), «БРОНЬ СТОЛОВ ОТКРЫТА» ✅ (booking true), «01.01.2027» ✅ (poster). No start time/programme/performers shown (none published) |
| DB mutations | none |

## 2. Beat map — measured, then snapped

- librosa beat_track: **123.047 BPM**; stable run 36 beats, period 0.487619 s. Mission grid (122.74 BPM, origin 2.39166) confirmed.
- All 10 mission accent candidates re-detected within −35…−58 ms (onset hop quantization).
- Energy troughs confirmed by RMS: 12–14 s = 0.1202 vs 0.1815 baseline; 46–50 s = 0.1473.
- Final two planning cuts missed ±80 ms on the raw grid; re-snapped: 50.779 → 50.736 (local onset-strength peak), 53.206 → 53.138 (beat continuation 44.849 + 17 × 0.4876).
- **Realized cut deltas vs anchors: max |Δ| = 0.038 s** (30 fps quantization) — `qa/qa_beat_cuts.json`.

## 3. What was built

13 segments, 1080×1920@30, H.264 High 8-bit yuv420p bt709 faststart + AAC 192k.
Full storyboard in `cut-manifest.json`. Highlights:

- **s01 intro thumbnail**: split headline «НОВЫЙ ГОД / БУДЕТ ГРОМЧЕ.» — first line directional wipe, second line lands on the opening transient (0.186 s, the strongest onset in the track, env 20.3) with overshoot-settle; no baked text on the plate.
- **s04 poster anticipation + stillness experiment**: official poster card emerges, motion **frozen** through the 12.17–14.10 trough, «01.01.2027» chip holds ~1.5 s readable, impact at 14.095 lands on the cut. A/B proxy evidence: motion energy A(hold)=0.0 vs B(continuous push)=0.274 — A shipped (`qa/qa_stillness_ab.png`).
- **s05 mid thumbnail**: «РОК. / НОВЫЙ ГОД.» — independent graphic hinge, red accent, punch structure on 14.095/18.019 accents.
- **s07/s08 fact gates**: free entry + table booking shown only with live values; poster artwork never redrawn.
- **s10 montage**: crowd band (approved atmosphere asset, unidentifiable silhouettes) → internal beat cut at 41.425 → official poster punch (the allowed bookend).
- **s11 stillness hold**: poster card continues seamlessly across the concat boundary (global-time geometry), camera locked through the 46–50 trough; «ПОДРОБНОСТИ — В TELEGRAM» chip only.
- **s13 QR endcard**: fully static, high contrast, no snow/particles/texture; hold 7.04 s.
- OMITTED by contract: character cutouts, aftercredits, snow, logo watermark.

## 4. Assets — reused vs rebuilt

- Reused (hash-verified): `intro-stage.webp` (b51d08a4…), `mid-stage-v2.webp` (47730a6f…) from mission 20261229.
- Fresh-fetched, inspected: official poster `image_13.jpg`, `hero.webp`, `stage.webp`, `bar.webp`, `crowd.webp` (hashes in `source-snapshots.json`).
- Rebuilt: all typography/chips (Oswald 700 + JetBrains Mono ExtraBold, Cyrillic verified), poster card, date chip, QR endcard (qrcode lib, ERROR_CORRECT_M, white quiet zone).
- Fonts downloaded fresh (Oswald variable + JetBrains Mono); no committed font licensing issues (both OFL).

## 5. QA evidence (all on the delivered master)

| Check | Result |
|---|---|
| faststart | moov @ byte 36, before mdat ✅ |
| full decode | `ffmpeg -v error` → zero errors ✅ |
| loudness | **−14.19 LUFS integrated, −2.32 dBTP, LRA 2.6** — on target, source passed through unnormalized (measured −14.13/−2.25 first; no over-compression) ✅ |
| tail | source ending decays naturally to silence (last 30 ms → 0.0004 peak); no click, **no fade added**, source ending preserved ✅ |
| audio continuity | decode of final vs source WAV: lag = 0 samples, Pearson 0.99992 / 0.99950 / 0.99949 / 0.99981 (4 windows, cross-correlation aligned) ≥ 0.99 ✅ — single continuous window, no splice/loop/stretch |
| beat alignment | 13/13 cuts within ±0.038 s of verified anchors ✅ |
| QR decode from final MP4 | frames at 54.0 / 56.5 / 58.8 / 59.9 s all decode to `https://t.me/oneBikePlsBot/bikecity`; printed caption matches ✅ |
| contact sheet | phone-sized 18-keyframe sheet ✅ (visual review done; intro clipping defect found & fixed — see §6) |
| proxy playback | `proxy_normal_540x960.mp4` (60.17 s) + `proxy_halfspeed_540x960.mp4` (120.27 s, 0.5× with slowed track) — both generated from the master ✅ |
| container | H.264 High, yuv420p, bt709 tags, 30 fps, 1080×1920 ✅ |

Evidence files: `qa_contact.png`, `qa_beat_plot.png`, `qa_stillness_ab.png`, `qa_core.json`, `qa_beat_cuts.json`, `cut-manifest.json`, `source-snapshots.json`.

## 6. Defects found and fixed during execution

1. **Intro headline clipped** («БУДЕТ ГРОМЧЕ.» ran past both frame edges at fixed 175 px). Fixed with `fit_size(980)` → re-rendered s01; pixel-verified margins L=63/R=61 px. This is why a visual contact-sheet pass is mandatory before muxing.
2. **OOM kills** (4 GB sandbox): rendering >2 segments concurrently, and a per-frame varying-strength `glow_layer` cached a new 8 MB layer per frame (~1 GB per segment). Fix: max 2 concurrent renders + unit-glow caching with per-call strength scaling.
3. numpy `min()` ambiguity in band feathering (s06/s10) — replaced with `np.minimum`.
4. Beat-delta pairing bug in the first evidence run (internal anchor misaligned) — fixed; correct max delta 0.038 s.

## 7. Honest limitations

- Music rights **not verified** — private review only; do not post publicly.
- Media plates are representation assets; the reel does not claim they document the actual event night.
- The track ends at 60.13968 s while the video stream carries 5 extra static endcard frames (60.17 s) — invisible (static endcard), mux gated by audio length.
- "Listening" in this pipeline = measured onset/RMS/beat analysis (librosa + ffmpeg), not human audition.
- The stillness A/B is a low-res geometry re-implementation of s04 (documented comparison), not a second full-res render.

## 8. Reusable lessons

- Mission beat-maps should ship `grid_origin + period` AND absolute anchors; when a planning anchor has no detectable onset nearby (quiet outro), snap to local onset-strength peaks or beat-continuation arithmetic and record the rule.
- Per-frame varying-strength glows must be unit-cached — an easy silent memory bomb in numpy compositors.
- Poster-continuity across a cut boundary works cleanly if card geometry is a function of global time; both segments then concat seamlessly.
