# ЧИСТО. — POWERRANGER v8.1 RECOOK

Recut of the approved v8 beat map with the two requested upgrades: **better crops of
the source images** and **true foreground/background layering**. 23.8 s, 9:16,
rendered natively at 1080×1920 (no upscale).

## Deliverables
- `master/chisto-v81-recook-1080.mp4` — native 1080×1920 social master.
- `proxy/chisto-v81-recook-720.mp4` — 720×1280 review proxy.
- `qa/chisto-v81-rec-ook-contact-sheet.jpg` — 12 sampled frames from the finished master.
- `docs/production-report.json` — changes vs v8, audio windows, hashes, QA numbers.
- `source/render_v81_recook.py` — deterministic renderer.

## What changed vs v8
1. **Crops** — every plate got a subject-aligned window measured from the actual pixels:
   family couple + popcorn (TV excluded), TV screen close-up with the roach leader,
   both screaming faces, rat head without the burned-in label and lime frame line,
   reticle roach without the label sliver, operator suit + nozzle with the ЧИСТО. badge.
2. **Layering** — real 3-plane parallax per frame:
   BG = blurred + darkened plate with slow drift · MID = sharp feathered subject card
   with counter-drift and push · FG = typography with staggered pop-in, QR tile, ring.
   v8's "blurred copy + centered letterbox" look is gone.
3. **Fixes found on the way** — RGBA plates flattened onto a matte (the tenant plate
   leaks garbage RGB from under its alpha holes), targeting ring measured onto the eye,
   auto shrink-to-fit type (no clipped headlines), tenant gag now uses the 3D toxic-fog
   roach instead of the flat cartoon, sanitation replaced by the operator_spray plate.

Beat map, audio splice (Hollywood 0.163–14.150 → Money4Nothing 12.817–22.755, 120 ms
crossfade, −14 LUFS) and the CTA QR (`https://t.me/oneBikePlsBot/desinfection`) are
identical to approved v8.

## Rights and limitations
Both audio files were supplied by the user; public-use licensing was not verified —
keep this cut private until rights are cleared.
