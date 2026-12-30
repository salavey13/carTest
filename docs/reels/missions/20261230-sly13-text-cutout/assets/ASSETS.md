# SLY13 LAB 002 — master-prepared cutout assets (iteration 2)

Prepared 2026-12-30 by the master side, per the iteration-2 contract in
`HANDOFF.md` («Pre-cook distinct foregrounds with real alpha or chroma
blue/green, verified edges»). Executive no longer needs to do its own
transparency work for this asset family.

## What is here

- `cutouts/01-laptop.png` … `16-rocket.png` — extracted from the user-supplied
  4×4 prebaked collage (all objects on a chroma-blue field, 1254×1254).
- `cutouts/17-laptop-hero.png` — the signature laptop+hand foreground,
  extracted from the dedicated blue-screen original (941×1672). This is the
  text-cutout scene hero.
- `qr/qr-cta-light.png`, `qr/qr-cta-card.png` — decode-verified QR for the
  candidate CTA destination `https://t.me/OneBikePlsBot/sly13`
  (label candidate: «ПРОВЕРЬ САМ.»). Inverted (white-on-black) QR variants
  were generated and **rejected**: desktop verification failed and phone
  scanners are inconsistent on inverted codes. Use black-on-white inside the
  white card on dark scenes.
- `manifest.json` — per-asset sizes, alpha stats, QA numbers, SHA-256
  prefixes, per-scene usage suggestions.
- `previews/qa-contact-sheet.png` + per-asset `*-preview.png` — every asset
  composited on `#0b0b0b` / `#ffffff` / `#c8ff2e` (dark / white / brand lime).

## Extraction method (reproducible)

Chroma-blue distance ramp (t0=30, t1=90) → dust-island removal →
enclosed-pocket pass (genuine blue pockets ≥25px become transparent: cart
mesh, rocket fin gaps; smaller specks are inpainted) → iterative
neighborhood inpaint of any remaining opaque near-background pixels →
2px dark-edge-band despill → 0.6px alpha feather. Source was chroma blue:
no checkerboard ever existed in these pixels, so no checkerboard removal
was needed. Alpha verified as true transparency on all three preview
backgrounds; hero, rocket, cart and helmet additionally inspected at
200–300% after despill.

## Hard usage rules for the executive

1. `02-hand-trackpad` and `06-moto-wheel` are **full-bleed closeups**
   (object fills the frame in the source). They are rectangular scene
   assets — use as framed cards/scenes. Never present them as floating
   cutouts.
2. Collage cutouts are ~250–330px. Scale ≤1.6x in 1080×1920 scenes, or use
   as mid-ground layers. Prefer `17-laptop-hero` (924×655) for the
   signature text-cutout scene.
3. Hero (`17-laptop-hero`) may repeat only as the deliberate intro → reveal
   callback. Every other act uses a different subject — that was the core
   of the user's playback feedback.
4. `11-cart` mesh holes are genuinely transparent; do not scale it below
   ~300px (aliasing turns wires into noise).
5. QR: only the two decode-verified variants above. Destination and label
   still require final crew-metadata verification before public release
   (mission gate) — candidate, not a claim.

## Still pending before final render (unchanged gates)

- User-supplied music (industrial electronic + glitch percussion), then
  fresh beat map; Big Dawgs stays banned.
- Real screenshot capture with route provenance for every claimed feature
  (catalog, rental flow, requests, CRM — or omit the claim).
- 3s FLAT/OCCLUDED proxy with the new assets, master review, then full
  render + QA chain.
