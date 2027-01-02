# ЧИСТО. — POWERRANGER v9 HYPE-NEWS-DROP

Third recook of the approved v8 beat-map lineage. Owner brief: *more different
crops, hyped typography with text on crops, steal code from reels repos, new
supplied track (bbno$ - 1-800 ft. ironmouse), iterate scenario for hypeness,
drop the expired New Year opening — fresh news hook instead.* 23.8 s, 9:16,
1080×1920 native.

## Deliverables
- `master/chisto-v9-hype-news-drop-1080.mp4` — 1080×1920 social master (-14.09 LUFS).
- `proxy/chisto-v9-hype-news-drop-720.mp4` — 720×1280 review proxy.
- `qa/chisto-v9-contact-sheet.jpg` — 18 sampled frames from the finished master.
- `BEAT-MAP.csv` / `STORYBOARD.csv` / `MUSIC-ANALYSIS.md` — new bbno$ grid.
- `docs/production-report.json` — changes, QA numbers, hashes.
- `source/render_v9_hype.py` + `source/v9lib.py` + `source/Oswald-VF.ttf` — deterministic renderer.

## What changed vs v8.1

### Scenario (owner-directed)
- The expired "New Year speech" opening is gone. New cold open: **Iran breaking
  news twist** (bombing again after failed negotiations) told through the
  roach-news broadcast: СРОЧНО lower third, scrolling ticker, LIVE chip,
  "ИРАН СНОВА БОМБЯТ." then "ПЕРЕГОВОРЫ ПРОВАЛЕНЫ." Escalation: "А ДОМА — СВОЯ
  БИТВА." → "ОН ЗАНЯЛ КУХНЮ." → hold → drop.
- Operator reveal moved 13.967 s → **14.861 s** to land on the new track's
  natural drop transient.

### Crops — 32 distinct windows (v8.1 had 22 planes)
11 parallax BG plates + 21 subject crops:
TV screen card, leader-face spotlight circle, leader macro card (talks),
split-stack face-L / hands-R cards, tenant full card, tenant eye-macro circle,
hold faces card, hero cutout, 3 spotlight circles (insects / rodents / ЧИСТО.
badge), payoff flee card, 2 captioned polaroids (ПОПКОРН / ПАНИКА), CTA
operator BG — plus 6 whip zoom-punch inserts on onsets.

### Typography (stolen + tuned)
- Word-by-word pop captions with accent cross-fade — pattern stolen from
  github.com/Manuel0516/animated-figures (`scripts/gen_subtitles.py`):
  metric-based word tiles (font-metric sizing, `anchor=la` baseline alignment),
  per-word reveal, scale 0.72→1.0, lime accent flashes on the newest word.
- **Oswald VF Bold** display font (full Cyrillic incl. Ё/Й; Anton was rejected —
  missing Ё/Й glyphs).
- Breaking-news lower third (СРОЧНО red box + auto-fit lime band) + scrolling
  tickers (opening, hero services, CTA).
- Sticker chips: LIVE (blinking), ОПЯТЬ?!, И У НАС, ОККУПАЦИЯ, НАСЕКОМЫЕ,
  ГРЫЗУНЫ, ДЕЗИНФЕКЦИЯ, ГОТОВО., 24/7, ВЫЕЗД, ГАРАНТИЯ.
- Text baked on crops: polaroid captions ПОПКОРН / ПАНИКА.

### Hype motion
- Whip zoom-punch inserts (2 frames, 2.35× center crop + white flash) at beats
  30/32/37/39/41/46.
- Post-hit camera shake (decaying 0.28 s) after the drop and CTA punch.
- Drop flash 0.72 + accent pulses at 15.326/16.254/17.137 s.

### Fixes found on the way
- QR tile geometry bug caught by QA: 430 px QR overflowed the 414 px white
  inner tile, cutting the quiet zone → unscannable. Fixed (360 px QR, margins
  verified), now scans 3/4 sampled frames (4th is mid pop-in, by design).

## QA (finished master)
- decode: zero errors; 714 frames @30 fps = 23.800 s exactly.
- loudnorm verify: integrated **-14.09 LUFS**, TP -4.01 dBTP, LRA 6.60.
- QR: `https://t.me/oneBikePlsBot/desinfection` scans at 22.4/23.0/23.5 s.
- No near-black frames; brightness 27.0-74.4.

## Rights and limitations
Audio supplied by the owner; public-use licensing NOT verified — keep this cut
private until cleared. Same CTA and brand lineage as v8/v8.1.
