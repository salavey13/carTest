# SOURCE COMPLIANCE REPORT — 20261231-winter-irbis-reel-b

Status: **PRIVATE REVIEW ONLY** (commercial track attached by boss; public release
requires rights clearance). Render completed after Gate A + Gate B.

## 1. Source snapshot (Gate A)
- Landing: **main root vip-bike landing**, `app/page.tsx`
- commit: see `scenario.json → source_revision.commit`
- Files snapshotted (sha256 first 16 hex in `scenario.json.source_revision`):
  - `app/page.tsx`
  - `components/landing/vip-bike/WinterSale.tsx` — section **#winter-sale** («Winter garage sale · 5 мотоциклов»)
  - `components/landing/vip-bike/IrbisDrop.tsx` — section **#irbis** («Новинка · IRBIS · 14 моделей»)
- Excluded by design: `BikeShowcase.tsx` (rental assortment), rental prices/counts/CTA — none present in the cut.

## 2. Locked items (all facts verbatim from the two sections)
| # | id | section | price | availability |
|---|----|---------|-------|--------------|
| reveal + act1/2 | irbis-sk700-pro | #irbis | 583 900 ₽ | Под предзаказ (verbatim chip) |
| h1 | sequence-zero | #winter-sale | 800 000 ₽ | 2 красных в наличии |
| h2 | irbis-sk500-efi | #irbis | 528 565 ₽ | В наличии |
| h3 | y-volt-surge-v | #winter-sale | 495 000 ₽ | 1 белый в наличии |
| h4 | irbis-sk600-pro | #irbis | 558 900 ₽ | В наличии |
| pair1 | falcon-gt-2026 · irbis-sf300-pro-2027 | both | — · 564 000 ₽ | tiles only, no claims |
| pair2 | irbis-ktr250 · irbis-atv-250 | #irbis | tiles only | tiles only |
| badge | «19 МОДЕЛЕЙ В ПРОДАЖЕ» | 5 winter + 14 irbis = 19 | — | landing counts |

Hero balance: **2 Winter Sale + 2 IRBIS** (brief suggestion honoured). Sold-out
`irbis-sf300-pro-2026` excluded (availability not claimable).

## 3. Audio identity (boss override documented)
- File: `Hanumankind_-_Big_Dawgs__Lyrics__ft._Kalmi.mp3`
- SHA256: `15ef1c57f9c297345aec853fc874205cc33c67642b619f2161ffd3bd6efe07c6`
- Master brief asked to audition fresh candidates and NOT recycle Big Dawgs;
  the boss explicitly attached this master with "create it with attached music"
  — attachment supersedes the audition gate. The OLD edit (previous reel source)
  is retired; this full 201.18s official master is the new identity.
- Continuous window: **24.50–47.00 s**, trimmed once, 3 ms head ramp, no restarts/splices.
- Anchors: kick 26.831 (video 2.333), vocal 26.796 (video 2.296) — vocal+kick land
  within 0.035 s → first card-break rides the drop. Beat 0.6618 s (90.7 BPM),
  act-3 local grid 0.609 s measured from actual peaks (`beat-map-reelb.json`).
- Rights: commercial release, not cleared for public distribution → **private review only**.

## 4. Gate A — PASS
- [x] approved source revision + two exact sections
- [x] explicit exclusion list (rental/BikeShowcase/stale/old audio)
- [x] locked ordered heroes + breadth IDs + facts + hashes
- [x] all photos present (16 assets archived in `assets/`, sha256 in `assets.json`)
- [x] new audio identity + beat/phrase anchors + continuous window
- [x] four-act scenario + verified CTA/QR destination (t.me/oneBikePlsBot/app)
- [x] asset archive durable in-repo; no sandbox-only critical inputs

## 5. Gate B — QA (essentials; retired gates per pipeline SKILL.md)
- container: H264 **High**, yuv420p, **tv/bt709**, faststart, 22.17 s ✓
- full decode clean ✓, single continuous audio stream ✓
- QR decode: `https://t.me/oneBikePlsBot/app` @ 19.5 s (endcard entry 18.5 s, hold 3.7 s > 120f) ✓
- LUFS: **−14.22** (linear two-pass loudness match — engine upgraded, see §6) ✓
- source-window correlation: 0.9937 / 0.9969 / 0.9341 (3rd probe intentionally
  overlaps the 0.9 s tail fade) — one continuous master confirmed ✓
- visual pass: 10-frame sheet (`qa-contact.png`), typography fixes verified
  (name spacing, chips fit) — see execution log ✓
- Real-device review: **pending** (honest gap, no invented PASS)

## 6. Engine upgrade shipped with this reel
`docs/reels/pipeline/mux_pro.py`: single-pass `loudnorm` (AGC) replaced with
**two-pass linear loudness match** (`volume=XdB`). AGC pumped the quiet intro of
this master and decorrelated the tail (probe ~0.0) — lesson recorded in-file.

## 7. Fix log (this round)
1. clip headroom 0.35 → 0.45 s (frame-truncation gate)
2. reveal double-sub overlap → sequenced name → «ЗИМА. НЕ ПАУЗА.»
3. hero names glued («SEQUENCEZERO») → space before accent split («SEQUENCE ZERO»)
4. reveal chips overflow → «ПОД ПРЕДЗАКАЗ» moved to avail line under price
5. engine linear loudness (above)

## 8. Final MP4 archive reference (NOT committed — audio rights)
- local durable copy: `download/vipbike-winter-irbis-reel-b.mp4`
- sha256: see `checksums.txt`
- size 16 408 882 B, 22.17 s — rebuild any time via
  `execution-reel-b/build_reel_b.py` (repo-resident, one command).
