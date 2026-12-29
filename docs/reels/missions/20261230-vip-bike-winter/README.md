# WINTER / PLAID STATE — 2026-12-30
Status: PREPARATION / not execution-ready until audio and assets pass gates.
Read this before opening the ZIP. Previous mission: ../20261229-plaid-bike-city/

## Creative thesis
ЗИМА. НЕ ПАУЗА. — winter is not waiting; machines are already ready.
Dark premium garage, cold cyan highlights, acid-lime type. No repetitive hero loop. No fake availability, dates or specs. Use only approved sale facts from source data.

## Hard audio contract
ONE stereo PCM master for the entire timeline. Never concatenate per-shot music, never restart a track at a scene boundary. Detect beat/onset grid from the selected licensed track, store source hash, sample rate, BPM estimate and confidence. Manually audition and verify beat grid. Map every hard cut to a beat or intentional offbeat with rationale. All cut variants use the SAME audio master and timeline mapping. No generative chiptune fallback presented as final.

## Production order
1. Inspect previous master: plot RMS and spectral flux across whole file; listen at every cut ±1s. Record audible discontinuities and source/PTS evidence. Do not claim cause without file.
2. Select two genuinely new licensed tracks, audition both; choose primary + backup, record source/license/ID. No old track.
3. Build beat map once; render low-res silent animatics; overlay the continuous master for review.
4. Render reusable shots once; derive master and cutdowns from the same timeline. No per-shot audio.
5. QA: full decode; codec High 8-bit yuv420p faststart; exact frame count; audio stream continuous; QR decode if used; phone review; no repeated footage unless deliberate and documented.

## Timeline proposal (30 fps, 24 s)
0–60 hook: cold close-up, subtle push, bottom headline «ЗИМА.»
60–120 rupture: mechanical detail, match cut, «НЕ ПАУЗА.»
120–210 reveal: garage light sweep, one hero, no duplicate product
210–300 catalogue: 3 distinct products, 30f each; approved prices only
300–390 motion: wheel/chain detail + directional camera move
390–510 climax: 4 unique shots, beat-locked, no duplicate shot IDs
510–600 offer: quiet product lineup, bottom text, no unverified quantity
600–720 endcard: clean QR/CTA, hold 120f; no fake urgency.
Exact cut frames provisional until music selection. Preserve 720f total by adjusting holds, not by padding audio.

## Typography
Use prior tested card engine and museum. Bottom safe zone default; keep platform UI clear. Do not put white text on bright backgrounds without measured contrast/scrim. One semantic message per shot; no baked text plus duplicate overlay. Inspect at 270x480. QR must remain unobstructed.

## Asset and execution policy
Reuse proven repo visuals and engine; manifest each input with hash, source, permission, truth status. No fabricated product imagery presented as inventory. Generated mood backgrounds may be used only as atmospheric plates, clearly distinguished from real products. No external publication. Cache by content hash + renderer version + recipe + font hash. Preview first, encode once per approved timeline; derive cuts without rebuilding scenes where possible.

## Required delivery
master 24s, cutdown 12s, hooks A/B 6s each; one audio master, beat-map.json, asset-manifest.json, contact sheet, timing plot, QA report and checksums. Source only in repo; binaries only per repo policy. Update prior mission QA notes with observed regressions and fixes. Do not claim phone or production verification without evidence.
