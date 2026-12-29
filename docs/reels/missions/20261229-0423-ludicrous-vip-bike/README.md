# LUDICROUS // VIP BIKE — 2026-12-29 04:23 MSK
Status: PREPRODUCTION / iterative braincook. Do not render finals until PLAID audio investigation is closed.
Executive agent: start with this folder and ../20261229-plaid-bike-city/QA-LEARNING-20261229-0423.md.

## Concept: «ЗИМА НЕ СТАВИТ НА ПАУЗУ»
26s, 9:16, dark winter garage -> kinetic machine detail -> garage-sale interface -> price impact -> quiet QR resolve.
One continuous music master, chosen BEFORE shot timing. Two candidates: licensed instrumental garage-rock/breakbeat and original composed alternative. No recycled Bike City music. No 8-bit/chiptune synth as default. Guitar, live-sounding drums, bass, transient-rich but continuous groove. No invented performance specs or inventory.

## Iteration 1 — editorial
0–3 hook: black -> close-up wheel/frost; «ЗИМА НЕ СТАВИТ НА ПАУЗУ.»
3–6 macro: light sweep along real bike, slow lateral + foreground parallax.
6–9 rhythm: 3 distinct detail crops (wheel, headlamp, cockpit) motivated by actual accents, not automatic equal spacing.
9–13 UI: actual sale catalog; cursor/select interaction; punch-in to a verified bike card.
13–17 hero: object mask reveal; price only from verified source; high-contrast scrim for white bikes.
17–21 montage: alternating hero crops and UI, no repeated same still motion; reserve one hard stop.
21–26 resolve: logo + sale URL/QR; snow optional and absent from QR.

## Iteration 2 — motion vocabulary
Each shot must have a different dominant motion:
- wheel: rotational texture or moving light, not fake spinning wheel
- macro: parallax foreground/background, depth separation
- details: whip with directional blur, settle on focal object
- UI: cursor and scroll physically coherent, no fabricated checkout
- hero: alpha mask reveal + rim-light sweep + micro push
- price: bottom third, safe margins, contrast solver, no baked duplicate
- resolve: minimal motion; QR fully static and clean
No identical zoompan across adjacent shots. Use 2.5D layered motion only when masks are plausible; otherwise restrained 2D with real depth cues.

## Iteration 3 — audio-first redesign (current preferred)
Music first, then map 5–7 editorial anchors. 26s is target, not a sacred grid. Do not force 120 BPM. Use source sample timestamps and rational frame mapping. One master audio timeline, no per-scene audio. Hard cuts only on measured accents; soft visual changes may occur offbeat if motivated. Climax is perceptual downbeat, not global flux maximum.
Build 6s animatic with audio + keyframes before full renders. If it doesn't feel musical, change track or edit, not just gates.

## Asset preparation matrix
A. Real VIP BIKE hero photo (verified rights/source): cutout + background plate, 1080x1920 or higher.
B. Wheel/headlamp/cockpit crops from real imagery: 3 crops + masks if available.
C. Abstract winter garage title background: generated texture only; no fake bike or logos.
D. Price plate: deterministic HTML alpha; white text + adaptive dark scrim.
E. Logo plate: existing approved logo only; no generated trademark.
F. UI capture: real sale route, production or verified local data; label demo if not real.
G. QR: verified Telegram deep link or sale route; decode final encoded frame.
H. Snow overlay: reuse proven downward generator; direction gate, no QR contamination.
No asset generation required if existing real sources suffice. Record origin, rights, hash, crop, truth status.

## Music sourcing decision
Preferred: actual licensed instrumental track from a source permitting commercial/social use; verify license terms, attribution, Content ID implications, download hash, and whether platform use is allowed. Shortlist 3 candidates with audition timestamps and rationale. Backup: original composition with organic drums/guitar samples only if rights verified; synthesized arrangement is not default.
Prepare 26s candidate excerpts before executive work when available. Record WAV 48k stereo, BPM estimate plus manual anchors, sample indices, intro/downbeat/climax/outro. Do not claim rights ownership without evidence.
Track rejection: chiptune timbre, abrupt instrument swaps, repeated stock beat, fake rock, excessive cymbal wash, no clear anchor, unclear rights.

## Executor efficiency budget
- Preflight 1 pass: inputs, hashes, fonts, licenses, route, ffmpeg.
- Audio-first 6s animatic + 540x960 preview. Stop if weak.
- Cache per-shot by source bytes + parameters + renderer version + font hash.
- Render only changed shots; overlay-only changes do not rerender background.
- One 540 preview, one 1080 final, one optional 15s derivative from same timeline. No duplicate masters unless user asks.
- Limit ffmpeg threads and staged mux for 4GB environments.
- QA tiers: smoke (5s), review preview, final gates. Avoid full encode before creative approval.
- Produce comparison contact sheet and boundary audio plot only; no redundant evidence dumps.
- Keep package self-contained; no absolute sandbox paths. Resolve assets relative to mission root.
- Never store credentials or PATs in repo. No force push.

## Required delivery
master.mp4, 15s optional, soundtrack WAV, audio map JSON, contact sheet, final report, checksums.
H264 High 8-bit yuv420p limited bt709 faststart, AAC 48k, 1080x1920 30fps.
Technical QA plus creative QA separately. Human phone review remains pending until explicitly completed.
