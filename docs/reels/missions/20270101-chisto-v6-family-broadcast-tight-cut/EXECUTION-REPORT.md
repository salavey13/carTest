# EXECUTION REPORT — CHISTO v6 «Семейный эфир: колония»

Executed on owner trigger: **execute reels mission about desinfection** (2027-01-02,
after owner review «amazing» of v5 and the v5→v6 tight-cut revision + mobile
header fixes of 2027-01-01 evening). Mission package:
`docs/reels/missions/20270101-chisto-v6-family-broadcast-tight-cut`
(pre-cook only; the executive rendered). Lineage respected: v5 = creative source,
v3 = technical gold standard, v1/v4 = failure/review history.

## Result

- Master: `chisto-family-broadcast-v6.mp4` — 1080×1920, CFR 30 fps,
  **1749 frames = 58.300 s**, H.264 High yuv420p (limited range) faststart,
  AAC 48 kHz stereo, 2-pass loudnorm **−14.09 LUFS, peak −2.94 dBFS**, 0.55 s tail fade.
- Audio: owner MP3 (SHA-256 verified `79f1f581…`), continuous source window
  **0.163 → 58.450 s** (no loop / splice / pitch shift / tempo change).
- Story: cockroach-family New Year broadcast, v6 tight cut. First **13.900 s**
  are roach-world only (locked target 13.897, Δ +3 ms — same accepted grid delta
  as v5). Operator reveal on the measured hit **14.060 s** (onset 10.0644);
  second accent 17.485 s; quiet breakdown from 45.349 s; CTA return at
  **54.230 s** (Δ +3 ms); QR static through the 57.818 s sting.
- 17 scenes on the v6 storyboard grid; all concat cuts land on the BEAT-MAP
  reel boundaries within 1 frame (grid: 0/76/145/211/284/357/417/520/604/770/
  858/937/1020/1120/1237/1356/1551/1627/1749).

## v6 deltas delivered (owner pacing fixes)

| v5 | v6 delivered |
|---|---|
| catalogue + 3 separate modals = 12.098 s | one continuous catalogue sweep 5.533 s (166 frames), each option readable once, editorial acid focus outlines external to the UI, no modal reopening |
| repeated option list near the end | none — three names appear only in the genuine catalogue UI |
| awkward end-card count line | two-beat punchline «ДВА ТАРАКАНА?» / «ЭТО УЖЕ КОЛОНИЯ.» at 51.767 / 53.033, tiny antennae pairs emerge behind the crack |
| static quiet breakdown | motivated action: TV collapse → static → off, retreat into baseboard crack, one hesitant antenna that vanishes on the last beat |

## Preflight (all PASS)

- Music hash matched mission gate exactly (`79f1f581…f3f1`); decoded 60.14 s.
- Onset re-analysis (librosa, hop 512): all 7 locked cues confirmed within
  ±12 ms of the mission values; local transients harvested for flexible cuts
  (catalogue beats on 21.269 / 22.616 / 23.835 source; calculator taps on
  26.157 / 27.748; date interactions on 31.660 / 32.636).
- Live rows re-queried: 3 service records (`desinfection-svc-{insects,rodents,sanitation}`),
  type=service, daily_price=0, no approved per-m² rate → genuine
  «Стоимость по согласованию» calculator state. No prices invented or seeded.
- Assets: canonical `roach-mascot-base.svg` (verbatim from ToxicCockroach.tsx),
  existing Supabase hero.png / hero_big.png, existing service card images.
  **No generated images.**

## App state used for filming

- P0 preferred-date fix (commit `b1777c0`, shipped and payload-verified during
  v5) is still deployed: native «Желаемая дата» input inside the real
  ToxicAreaCalculator modal, wired into the genuine service enquiry payload.
  v6 re-validated the live control renders and its wiring; **no lead was
  submitted and no notification triggered during v6 takes** (CTA hovered only).
- Owner header fixes (`830d2b7`, `66ec9b6`, `6200cfa`, 21:06–21:17Z) target the
  public toxic-shell landing header. DOM probe confirmed the franchize
  catalogue/capture route renders no toxic-header, so v6 captures are
  unaffected; the fixes are live in the same deployment regardless.
- vip-bike.ru production DNS still unresolved (same documented limitation as
  v5) → recorded from the current successful Vercel deployment serving the crew
  app; re-record against production when DNS returns, if desired.

## Scene table (reel-absolute)

| scene | frames | in | mode | note |
|---|---|---|---|---|
| mascot-eye | 76 | 0.000 | vector | living eye crop, reticle alive at frame 0, blink f38–42 |
| family-tv | 69 | 2.533 | vector | staggered entrance, Dad crumb cup raise, Mom lean |
| president | 66 | 4.833 | vector | «Канал Усы» TV, salute, ticker |
| best-year | 73 | 7.058 | vector | Dad nod, acid eye glints |
| positions | 73 | 9.497 | vector | «ПОЗИЦИИ УКРЕПЛЕНЫ» ticker, cup re-raise |
| empire-promise | 60 | 11.900 | vector | map dots, dip grade, reticle closes on Dad's eye |
| operator-reveal | 103 | 13.900 | hero art | acid flash 2f + punch-in overshoot settle, «НЕ В ЭТОМ ДОМЕ.» |
| operator-accent | 84 | 17.333 | hero art | purposeful crop shift, «ЧИСТО.» |
| catalogue-sweep | 166 | 20.133 | real UI | one pan 0→105→209 px, 3 focus beats on local onsets |
| calculator | 88 | 25.667 | real UI | 45 m² typed, «Стоимость по согласованию» |
| preferred-date | 79 | 28.600 | real UI | 2027-01-09 filled, hint visible |
| enquiry | 83 | 31.233 | real UI | CTA hover only, exact deep link |
| mid-rehook | 100 | 34.000 | UI still + art | page-on-page operator panel, «СНАЧАЛА УТОЧНИМ. ПОТОМ СОГЛАСУЕМ.» |
| family-reaction | 117 | 37.333 | vector | operator art on TV (frozen), cup lowered, pointing arm |
| family-retreat | 119 | 41.233 | vector | bindle, look-back, recede into crack |
| quiet-breakdown | 195 | 45.200 | vector | TV death, static→off, hesitant antenna |
| colony-punchline | 76 | 51.700 | vector + type | two-beat gag, antennae pairs |
| cta | 122 | 54.233 | static QR | type-hit at 57.667 (abs f1730), QR pixels untouched |

## QA gates (QA-GATES.md) — all PASS

| gate | result |
|---|---|
| codec/dims/fps | PASS — H.264 High, 1080×1920, 30/1 CFR, yuv420p limited range |
| frame count / duration | PASS — 1749 frames, 58.300 s |
| full decode (`-xerror`) | PASS |
| loudness | PASS — −14.09 LUFS, peak −2.94 dBFS |
| atlas 12+ | PASS — 22 frames, no blanks |
| QR dual decoder | PASS — OpenCV AND pyzbar decode exact `https://t.me/oneBikePlsBot/desinfection` on 4/4 CTA frames |
| subs | PASS — centered, ≥56 px, two-line fit for the cost phrase, only over genuine UI scenes; burn diff 11 218 px |
| worker-free opening | PASS — no operator/hero similarity in pre-reveal frames |
| reveal on beat | PASS — NCC vs deterministic renderer 0.969/1.000/1.000 at frames 419/430/500 |
| dark UI | PASS — catalogue plate luma 40.5 |
| motion | PASS — frame-diff > 0.8 in all 12 probed scenes (min 0.97) |
| music window | PASS — 0.163→58.450 continuous, hash verified |
| capture policy | PASS — no lead/booking/payment/notification submitted |

## Engine lessons (new, battle-proven)

1. **Playwright `recordVideoSize` (≠ viewport) does NOT scale** — content lands
   in the top-left quadrant with gray filler. Record at exact viewport size
   and upscale in post.
2. **Native `<input type=date>` placeholder follows the browser UI locale**,
   not the context `locale` option or `--lang` — EN placeholder is a recorder
   artifact (RU phones show RU), same cosmetic limitation as v5.
3. **Playwright video is 25 fps** — plan trims/mapping at 25→30 fps (frame
   `src = trim + f*5/6` for 30 fps scenes).
4. **Vector roach at scale**: cache-keyed quantized rotations (2° buckets) +
   final-layer cache keyed by (layer, angles, alpha bucket, scale) took the
   compositor from ~2.2 s/frame to ~0.4 s/frame; multiprocessing pool for
   scene encodes. Beware pool crashes leaving 1-frame MP4s — always re-count
   frames per scene before concat.
5. **imageio frames are numpy arrays** — convert to PIL explicitly before
   resize; RGBA frames must convert to RGB before JPEG pipes.
6. **JPEG pipes tag full-range** — add `scale=out_range=limited,format=yuv420p`
   + `-color_range tv` at the final mux or the master ships as yuvj420p.
7. **ASS caption width**: measure with PIL font metrics; «45 М². СТОИМОСТЬ — ПО
   СОГЛАСОВАНИЮ.» needs a two-line `\N` split at 56 px to stay in safe width.

## Limitations / release gates

- Music public sync/distribution rights unverified → **private review only;
  do not publish** before clearance.
- Recorded from the Vercel deployment (production DNS down); re-record against
  production when vip-bike.ru resolves, if desired.
- Browser-native date input placeholder renders EN `mm/dd/yyyy` in the
  recorder (RU phones show RU) — cosmetic, genuine control.
- Catalogue pan shows cards Грызуны → Насекомые → Дезинфекция in the app's
  physical order (COPY-DECK names are all present once each; no order was
  locked by the mission).

## Files

- In Git (this folder): `EXECUTION-REPORT.md` (this file), `QA.md`,
  `UI-CAPTURE-PROVENANCE.json`, `onscreen-copy.srt`. Storyboard/beat map/copy
  deck were already locked here by the pre-cook.
- Out of Git (owner delivery folder `download/chisto-v6-reel/`): master MP4,
  720×1280 web proxy, cover PNG, 22-frame contact atlas, SRT copy, QA.json.
  Scripts live in the job workspace (`scripts/chisto_v6_*`); MP3 and large
  binaries stay out of Git per mission rules.
