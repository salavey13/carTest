# EXECUTION REPORT — CHISTO v5 «Новогоднее обращение незваного жильца»

Executed by the reels executive on owner trigger: **execute reels mission about
desinfection** (2027-01-01). Mission package:
`docs/reels/missions/20270101-chisto-v5-family-broadcast` (pre-cook by another
agent, commits `2475f0b` + `3ec9b72`). The story, scene table, music cues,
copy deck and trust bans were followed as locked; craft decisions stayed
within the executive's mandate.

## Result

- Master: `chisto-family-broadcast-v5.mp4` — 1080×1920, CFR 30 fps,
  **1800 frames = 60.000 s**, H.264 High yuv420p faststart, AAC 48 kHz
  stereo 192 kbps.
- Audio: owner MP3 (SHA-256 verified `79f1f581…`), continuous source window
  **0.163 → 60.13968 s** (no loop / splice / pitch shift), 2-pass loudnorm
  **−14.0 LUFS integrated, peak −2.7 dBFS**, 0.55 s tail fade.
- Story: cockroach-family New Year broadcast, exact locked beats. First
  **13.900 s** of reel time are roach-world only (target 13.897, Δ +3 ms);
  operator reveal lands on the measured onset **14.060 s** (strength 10.064).
  CTA return at **54.233 s** (target 54.230, Δ +3 ms); final sting accent at
  57.818 s is a QR-frame type-hit (QR region untouched).
- 3 visual modes: code-driven mascot family (8 vector scenes, deterministic
  `render(t)` stage), existing operator art (hero_big crops + zoompan, acid
  flash 2 frames at the cut), genuine app footage (7 real dark-theme captures
  at 390×844).

## P0 app fix — shipped and deployed BEFORE filming

`app/desinfection/ToxicAreaCalculator.tsx` + `DesinfectionTelegramCta.tsx`
(commit `b1777c0`):

- native «Желаемая дата» input (`type=date`, min=today via established
  `todayISO()`), hint «Предпочтение, не запись — передадим пожелание
  специалисту», no booking semantics (booking_enabled=false respected);
- choosing a date and clicking the Telegram CTA fires the SAME established
  web-lead pattern as `trackContinueInTgLead`: `upsertFranchizeLead`
  `intentType="service"`, `stage="enquiry"`, `metadata.desiredDate`
  (+ areaSqm, priceState). No date → behaviour unchanged (plain t.me link);
- **payload verified without submission**: Playwright route interception on
  the deployed preview — the real enquiry request body contains the chosen
  date (`2027-01-09` … PASS) and the request is aborted (no lead row, no
  Telegram notification). Evidence: `UI-CAPTURE-PROVENANCE.json`.

## Scene table (reel-absolute)

| scene | frames | in | mode | gate note |
|---|---|---|---|---|
| mascot-eye | 76 | 0.000 | vector | reticle alive at frame 0, no operator |
| family | 69 | 2.533 | vector | Dad crumb cup, Mom bow, TV flicker |
| president | 66 | 4.833 | vector | fictional «Канал Усы» broadcast |
| parents-react | 73 | 7.033 | vector | nods + nudge |
| positions | 73 | 9.467 | vector | empire map, ticker |
| empire-promise | 60 | 11.900 | vector | dip + reticle closes on Dad eye |
| op-flash | 2 | 13.900 | flash | acid hit at the cut |
| operator-reveal | 101 | 13.967 | hero art | «НЕ В ЭТОМ ДОМЕ.», overshoot settle |
| operator-action | 84 | 17.333 | hero art | «ЧИСТО.», no fake spray |
| catalog | 84 | 20.133 | real UI | 3 service cards («Каталог 3») |
| insects | 92 | 22.933 | real UI | item modal via `vehicle=` param |
| rodents | 91 | 26.000 | real UI | item modal |
| sanitation | 96 | 29.033 | real UI | item modal |
| calculator | 81 | 32.233 | real UI | 45 м² → «Стоимость по согласованию» |
| preferred-date | 95 | 34.933 | real UI | «Желаемая дата» filled (P0) |
| lead-handoff | 81 | 38.100 | real UI | CTA hover only, never submitted |
| rehook | 73 | 40.800 | UI still + art | «ПОНЯТНЫЙ ПЛАН.» |
| family-exit | 59 | 43.233 | vector | TV «СИГНАЛ ПРЕРВАН», scuttle |
| quiet-breakdown | 271 | 45.200 | vector | suitcase/bindle resigned walk |
| cta | 173 | 54.233 | static QR | type-hit at 57.667, QR static |

All concat cuts land within ±16 ms of the BEAT-MAP reel targets (frame grid).

## Trust bans — clean

- worker/spray imagery absent before 13.900 s (measured acid-ratio check on
  pre-reveal frames ≈ 0.014 = reticle/eye accents only);
- no «ДОГОВОР?» or paperwork cross-outs; the cancelled «territories» are the
  fictional family's plan on screen, not crew claims;
- no invented rates: calculator shows the genuine no-rate state
  («Стоимость по согласованию»); no booking claims (date = wish);
- no fake Telegram screens, mock buttons, simulated replies;
- CTA is the exact deep link `https://t.me/oneBikePlsBot/desinfection`.

## QA gates (QA-GATES.md) — all PASS

| gate | result |
|---|---|
| codec/dims/fps | PASS — H.264 High, 1080×1920, 30/1 CFR, yuv420p |
| frame count / duration | PASS — 1800 frames, 60.000 s |
| full decode (`-xerror`) | PASS — no errors |
| loudness | PASS — −14.0 LUFS, peak −2.7 dBFS (≤ −2) |
| atlas 12+ | PASS — 22 frames, no blanks (`chisto-v5-atlas.jpg`) |
| QR dual decoder | PASS — OpenCV AND pyzbar decode exact CTA on 3/3 CTA frames |
| subs | PASS — centered Alignment 5, only over UI scenes, no overlap, render diff 13 877 px |
| dark theme | PASS — asserted per capture (root `.dark` + brightness < 60); `.toxic-shell[data-theme=dark]` applies to the public landing route, catalogue route uses root `.dark` |
| music window | PASS — 0.163→60.13968 continuous, hash verified |
| capture policy | PASS — no lead/booking/payment/notification submitted |

## Engine lessons (new, battle-proven)

1. **Playwright `video.path()` deadlocks until `context.close()`** — always
   `page.close(); ctx.close(); video.path()`. (Cost: one stuck run.)
2. **`wait_until="networkidle"` is unreliable on this SPA** (background
   sockets) — use `load` + fixed settle + image-preload with a hard
   `Promise.race` timeout, or the recorder hangs forever on lazy imgs.
3. **zoompan SAR drift** (2160×3840 → SAR 10127:10128) breaks concat with
   "parameters do not match" — add `setsar=1` to every concat chain.
4. **Auto-open item modal via `?mode=service&vehicle=<id>` deep link** —
   deterministic scene entry; text-locator card clicks hit wrong cards
   («Насекомые» matched a wrapper containing the middle card).
5. **Never scroll the page while a fixed item modal is open** — the modal
   closes and exposes the page's «НАПРАВЛЕНИЯ» section (4 links incl.
   «Для бизнеса»), contradicting the «ТРИ РЕАЛЬНЫХ НАПРАВЛЕНИЯ» copy.
   Service scenes hold the modal with zero page scroll.
6. **Clapper trim**: acid 8×8 marker at a fixed pixel, first-frame detection
   at 30 fps, then `-frames:v N` — frame-exact real-footage trims.

## Limitations / release gates

- Music public sync/distribution rights unverified → **private review only;
  do not publish** before rights clearance.
- Recorded from the Vercel preview deployment (vip-bike.ru DNS still down);
  re-record against production when DNS returns, if desired.
- Browser-native date input renders `mm/dd/yyyy` placeholder in an EN-locale
  browser (RU phones show RU format) — cosmetic, genuine control.
- Quiet-breakdown (9.04 s) uses continuous vector family action per the
  storyboard's `REAL_UI_OR_VECTOR` fallback (no safe bot-capture session
  existed); no fake replies shown.

## Files (this mission folder)

- `EXECUTION-REPORT.md` (this file), `QA.md`, `UI-CAPTURE-PROVENANCE.json`,
  `onscreen-copy.srt`
- Master + web proxy + atlas + cover + SRT live in the owner's delivery
  folder (`download/`), **not in Git** (no large video binaries per mission
  rules). Scripts: `scripts/reel_v5_*.py` (stage renderer, UI recorder,
  plates, mux, QA).
