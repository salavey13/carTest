# EXECUTION REPORT — Bike City «А ТЫ ПРИЕДЕШЬ?» / Invitation Lab 001

Status: **DELIVERED (private creative test)** · 2026-12-30
Deliverable: `work/bikecity/bikecity-new-year-invitation-v1.mp4` (master, 106.3 MB)
+ `-v1-web.mp4` (13.5 MB share encode). Binaries stay out of Git per HANDOFF.

## What was built

1080×1920 @ 30 fps, 27.0 s (26.5 content + 0.5 fade), H264 High yuv420p bt709
faststart, AAC 48 kHz stereo, **−14.09 LUFS, TP −1.56** (measured on final file).

A narration-first invitation cut **from the host's real voice** (Djorudjov,
user-supplied story recording), 8 acts on an analytic 120 BPM beat grid
(every act boundary at k·0.5 s exactly; measured cut deltas 0.000 s):

| t (s) | Act | VO replica (verbatim, ASR-verified) | Visual |
|---|---|---|---|
| 0.0–3.0 | WELCOME | «Байк-сити приветствует вас!» (1.12–3.36) | neon star strike-on, «BIKE CITY» slam, «МОЖЕТ, ПРИЕДЕШЬ?» typing bubble, host #09 |
| 3.0–7.0 | INVITATION | «И я, DJ Оружев, приглашаю вас на Новый год к нам в Bike City!» (4.06–7.74) | giant occluded type, guitar parallax, helmet sweep |
| 7.0–11.0 | DATE+PROOF | «Тридцать первого числа зажечь вместе с нами» (8.24–11.44) | real hero shot, red date plate «31 ДЕКАБРЯ · ПОЛНОЧЬ», stage cut, vinyl |
| 11.0–14.0 | ENERGY | «Отдохнуть, оторваться, конечно же! Почувствовать драйв.» (12.04–15.26) | 3 beat cuts: bar/crowd/stage + mic/stool/disco |
| 14.0–17.0 | CHALLENGE | «Вы потусили в других клубах, побывали там?» (15.70–18.04) | host #21 head-back, «А ТЫ?» stamp, disco |
| 17.0–20.0 | REVEAL | «И гоу к нам, гоу!» (18.16–19.52) | flash → host #19 smile, «НОВЫЙ ГОД / В BIKE CITY.», date chip repeat |
| 20.0–23.0 | CTA | — | white QR card `t.me/oneBikePlsBot/bikecity` (4/4 decode), «ПРОВЕРЬ САМ.», address, host #22 peek, champagne |
| 23.0–27.0 | AFTERCREDITS | «Я поиграю для вас отличную музыку!» (19.94–21.62) | notification «DJ Оружев: Что сказать?» → «СКАЖИ: Я ЕДУ.», provenance line, fade |

## Voice replicas — ground truth vs HANDOFF

HANDOFF's phrase hints were offset; ASR (per-snippet + full-track) established
the true sequence. Notable: snippet 01 is the greeting «Байк-сити приветствует
вас!», and the host literally says «тридцать **первого** числа» — matching the
master date lock «31 ДЕКАБРЯ · ПОЛНОЧЬ» (live card: 1 янв. 2027, 00:00).
9 WAV snippets cut at RMS silence valleys (48 kHz mono, exact offsets in
`execution/vo-manifest.json`); no pitch-shift, no cloning.

## Assets provenance

- Host cutouts ×4 (#09/#19/#21/#22): re-matted from master-approved frames
  (isnet-general-use + UI inpaint + thin-bridge carving); the supplied zip's
  drafts carried baked checkerboard ovals + red strokes and were rejected.
  3-plate alpha QA (black/white/red) PASS — `work/heads_final_qa.png`.
- Foreground atlas: 16/16 cells extracted from the supplied 4×4 lime-chroma
  atlas, despill + soft alpha, QA on 3 plates PASS. Used 8: guitar, helmet,
  mic, stool, disco, vinyl, star (×2), champagne. No item >2 uses.
- Venue media: 4 real shots from the live bucket (hero/stage/bar/crowd).
  `motorcycles.webp` / `new-year-rock-night.webp` do **not** exist in the
  bucket — omitted, not fabricated. The precook "generated stage" was NOT used.
- Music: **synthesized electro-rock groove, 120 BPM, 26.5 s** (this repo, zero
  third-party rights; Big Dawgs avoided per HANDOFF). Analytic beat map in
  `execution/beatmap.json`.
- Event facts: live card `?mode=events&vehicle=bike-city-new-year-rock`
  verified in-browser (title «НОВОГОДНИЙ РОК · BIKE CITY», midnight slot,
  Большая Покровская, 20; screenshots in `execution/`).

## QA results (execution/qa-summary.json)

Container/decode/QR/loudness/beat-cuts/VO-presence — all PASS:
h264 High yuv420p 1080×1920 30fps 810 frames; full decode error-free; QR decodes
`https://t.me/oneBikePlsBot/bikecity` 4/4 (21.2/21.9/22.5/22.9 s); cuts on grid
(max delta 0.0 s); speech RMS above ducked bed everywhere; faststart moov-first.
Gate A review sheets: `execution/gateA-review.png`, `execution/qa-contact.png`.

## Rights & honesty state

- Private creative test. Djorudjov's face/voice: user-supplied for this edit;
  **his explicit permission is still required before any public use**.
- «DJ Оружев: Что сказать?» aftercredits is a dramatization of his supplied
  words — labeled on-screen («ДРАМАТИЗАЦИЯ · ФРАГМЕНТ ГОЛОСОВОГО»).
- Provenance line baked into aftercredits: «ГОЛОС: DJ ОРУЖЕВ · PRIVATE CREATIVE TEST».
- No invented lineup, capacity, program («Дата и программа уточняются» on card —
  the reel says «АФИША И БИЛЕТЫ — В TELEGRAM» instead).
- No third-party music. No repo-committed binaries or voice WAVs.

## Unresolved / next

1. Master approval on the cut (acts A1 welcome hook vs straight-to-invite).
2. `t.me/oneBikePlsBot/bikecity` deep-link target routing inside the mini-app
   (HTTP 200 verified; in-app crew routing not verifiable from sandbox).
3. Web encode is 13.5 MB (grain-heavy master is 106 MB — by design).
4. If public release is approved: re-check event card date/program before export.
