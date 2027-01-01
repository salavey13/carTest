# CHISTO. reel v4 — review-fix pass («живой жилец» alive-roach hook)

**Base:** v3 GOLD STANDARD (commit `bcb5445` lineage, onsets 154.3 BPM, 9MM window
0→53.481s, real dark UI recordings, centered subs). **Trigger:** owner review of
another agent's parallel v1 attempt + independent frame audit of it.

## Audit findings on v1 (other agent, 16 shots / 45.7s, self-rated 9.0)

Independent verdict: **6.8/10** (inflated self-score). Full report in the
session deliverable `CHISTO-reel-v1-review-and-v4.md` (private). Headlines:

- secondary typography 20–30px on 1080w (min_size=24 fallback) — unreadable;
- QR "6/6 PASS" was pyzbar-only; cv2 cannot even detect it (0/9, detect-only=false);
  our same-gate decodes 3/3 — single-decoder QR QA is now banned from our pipeline;
- «ОТКРЫТЬ TELEGRAM» is a drawn mock button (fake door); boards are static stills
  (2.0–2.2% measured pixel change) with an empty «УСЛОВИЯ» column and a shipped
  label-overlap bug;
- operator visible from frame 0 → the 14.3s "reveal" reveals nothing; frame 1
  shows spray mid-blast while copy introduces the settled tenant;
- «ДОГОВОР?» strike-out gag sits on the spray nozzle → reads as "crew sprays
  away the contract" — brand-negative double meaning; **banned in v4+**
  (house-rules jokes only: тишина после 22:00 / комендантский час).
- verified TRUE: decode clean, −13.5 LUFS, music hash match, no invented claims.

## v4 changes (all plates re-rendered in code → slides_v4/)

1. **Hook rebuilt — roach ALIVE, not blasted:** site mascot ToxicCockroach
   (acid #D8FF00 eye) in a targeting reticle + «цель определена · жив · активен».
   No operator, no spray beam in frame 1; the blast is reserved for the climax.
2. **Typography scale-up:** subs 48, chips 38, tags 34, rows 52, chip2 36,
   ticks 34; endcard 48/44/36/28.
3. **«ДОГОВОР» banned;** palette kept pure acid-on-black.
4. **Humanize:** s_mid «живой специалист. понятный план.»; endcard «напишите
   как есть — разберёмся.»; kept «спасибо, что досмотрел».
5. QR endcard geometry unchanged (scanner discipline).

## QA (independent, all PASS)

- H.264 High 1080×1920 30fps CFR + AAC 48kHz stereo (**audio-presence gate
  added** — first build shipped video-only, caught & rebuilt);
- 53.50s vs plan 53.481 (±1.0 gate); full decode `-xerror` rc=0;
- −13.9 LUFS / LRA 3.3 (2-pass loudnorm); QR cv2 strict gate 3/3 exact CTA;
- contact sheet 12/12, 0 blanks; beat grid & dark-theme asserts unchanged.

Generator: `scripts/reel_v4_slides.py` (slides_v4/), mux: `scripts/reel_v3_mux.py`
with `recipe_v4.json`. Masters/proxies stay out of Git per binary policy.
