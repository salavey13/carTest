# EXECUTION REPORT V2 — SLY13 LAB 002 RECOOK (Big Dawgs iteration)

Mission: `HANDOFF.md` @ 254fd47 + addendum (master go signal `req4sly13.txt`)
Executive: GLM agent (Z.ai) · 2026-12-30
Final: `sly13-text-cutout-lab002-v2.mp4` — 1080×1920@30, 26.10s, h264 high
crf18 master (168.4MB) + crf26 web encode (40.7MB, audio copied bit-exact).
Rebuild kit: `tools/scenes_sly13_v2.py` + `recipe-v2.json` + `assets/beatmap-bigdawgs.json`
+ `assets/ui/` (committed captures + provenance).

## 1. Executive summary

Iteration 2 («recook») rebuilt all seven acts from the master's playback
feedback and applied the five retention techniques (Gogol / Zeigarnik /
in medias res / Duarte / Pixar — now codified in `docs/reels/RETENTION-GRAMMAR.md`
and the generator skill). Every feedback point is implemented (mapping in
`MASTER-FEEDBACK-20261230.md`). All technical gates PASS on the final encode.
Music: master-supplied Big Dawgs window on a fresh 89.29 BPM beat map —
cuts land on detected beats with median delta 0.000s.

## 2. Inputs & hashes

| Input | Value |
|---|---|
| Music file | `Hanumankind_-_Big_Dawgs__Lyrics__ft._Kalmi.mp3`, master-supplied upload |
| Music sha256 | `15ef1c57f9c297345aec853fc874205cc33c67642b619f2161ffd3bd6efe07c6` |
| Window | 106.84s → 132.84s of the track (26.0s continuous, no stitching), detected tempo 89.29 BPM |
| Beat map | `assets/beatmap-bigdawgs.json` — boundaries 0 / 3.296 / 5.995 / 9.973 / 16.000 / 20.011 / 23.328 / 26.000 (snapped to beats, median delta 0.019s at planning, 0.000s in final cuts) |
| Cutouts | master pre-cooked `assets/cutouts/01…17` (verified RGBA, committed at b94cf41) — no executive matting performed |
| Real UI evidence | live captures, agent-browser 0.44.0, iPhone 14 (390×844@3x): `/salavey13` hero; `/franchize/vip-bike` storefront top + catalog grid «ЭЛЕКТРО»; `/franchize/vip-bike/leads` CRM header (auth gate below the fold cropped out — nothing fabricated). Provenance: `assets/ui/captures-provenance.json` |
| Fonts | Oswald variable (Google Fonts) + JetBrains Mono ExtraBold/Regular — re-fetched this session |
| QR destination | `https://t.me/OneBikePlsBot/sly13` (master-precomputed deep link; HTTP 200 verified) |

## 3. What changed v1 → v2 (feedback compliance)

1. **Variety**: 7 acts now use 6 different master cutouts (17-laptop-hero a1,
   01-laptop a2, 05-moto/06-moto-wheel/12-box-open a3, 17-laptop-hero callback
   a5 — the only repeat, allowed as intro→reveal callback).
2. **Subtitles**: ExtraBold chips (33–44px) on dark plates BELOW the cutout
   zone; zero thin mono-over-picture captions; «SLY13 // ЛАБ 002» tags and
   numbered chips removed everywhere.
3. **Real evidence**: ВИТРИНА/КАТАЛОГ/CRM are live UI captures with committed
   provenance (v1 used the architecture section and a CTA form — wrong).
4. **No invented terminal**: `git clone sly13/business` lines replaced by the
   honest «БИЗНЕС ЖИВЁТ / В ТВОЁМ РЕПОЗИТОРИИ.» + attempt cycle
   «СТРОИТ. ЗАПУСКАЕТ. ПРАВИТ.»
5. **CTA**: «ПРОВЕРЬ САМ.» + white-plate QR to `t.me/OneBikePlsBot/sly13`,
   static hold ≥2.5s.
6. **Music**: synthesized 120 BPM track → Big Dawgs 89.29 BPM window (master
   override documented in HANDOFF addendum).

## 4. Signature gate — text cutout occlusion

`metric`: **14894 px of 128080 type px covered (11.6%)** — inside the 6–40%
mission corridor (v1: 9.8%). Foreground parallax 32–48px vs type
counter-motion 8–16px; in medias res: motion progress > 0 at frame 0.

## 5. QA chain (final encode) — ALL PASS

| Gate | Result |
|---|---|
| Container | h264 high 1080×1920@30 yuv420p tv + aac 192k 48k stereo, 26.10s |
| Full decode | clean (`ffmpeg -xerror` null decode, zero errors) |
| QR decode | `https://t.me/OneBikePlsBot/sly13` at t=21.2/21.8/22.4/23.0 — 4/4 exact |
| Loudness | −14.32 LUFS integrated (target −14±0.7), LRA 3.1, TP −3.55 dBTP |
| Source correlation | Pearson 0.9996 / 0.9996 (windows 5s & 17s) after AAC-priming lag alignment (16 samples = 0.3ms, found by cross-correlation; raw unaligned corr 0.75/0.80 is a container artifact, not a processing one) |
| Beat cuts | all 6 act cuts delta 0.000s to detected beats |
| Occlusion metric | 11.6% — corridor pass |
| Contact sheet | `qa/qa-contact-v2.png` (8 frames, acts + CTA + aftercredits) |
| Beat plot | `qa/qa-beat-plot-v2.png` (waveform + beat grid + cut lines + contact frames) |

## 6. Scorecard — initial (iteration 1) → final (iteration 2)

| Dimension | v1 | v2 | Evidence for v2 |
|---|---|---|---|
| Hook | 9 | 9 | trouble-open «БИЗНЕС ЕСТЬ. СИСТЕМЫ НЕТ.» + open-loop line; mid-motion frame 0 |
| Depth legibility | 9 | 9 | occlusion 11.6% corridor; phone-size contact sheet reads depth |
| Visual variety | 4 | 9 | v1 failure (same picture in all slides — master QA shot); v2: 6 cutouts + 3 real UI panels |
| Controlled disclosure | 8 | 8 | same approved act ladder, platform → verticals → UI → reveal |
| Midpoint | 5 | 8 | v1 wrong screenshots; v2 three distinct verified subjects on beats 1.0/2.0/3.0 |
| Explanation | 5 | 8 | v1 architecture/CTA-form screenshots + invented git; v2 live storefront, real catalog grid, real CRM header, honest repo line |
| Reveal | 8 | 8 | slam on 16.0s accent, callback cutout new position |
| Aftercredits surprise | 9 | 9 | loop payoff «А ЭТОТ РИЛС? → СОБРАН НАШИМ AI-ПАЙПЛАЙНОМ.»; provenance true |
| CTA | 5 | 9 | v1 wrong destination + misleading label; v2 «ПРОВЕРЬ САМ.» + t.me QR decode-verified |
| Readability | 4 | 9 | v1 thin mono subs over picture; v2 ExtraBold chips below subject, no numeration |
| **Verdict** | **FAIL** | **PASS** | every final dimension ≥8; no averaging |

**Weakest act in v2 — act III** (vertical cards remain compact by geometry:
300px card width keeps cutouts ~276px). One revision pass used per contract:
pad 26→12 (cutouts +11%), 11-cart → 12-box-open (mesh aliasing rule avoided),
a4 heading dimmed while the repo statement speaks (single voice). Before/after
evidence: first contact sheet (a3 card ~248px, cart mesh <300px) vs final
`qa/qa-contact-v2.png`.

## 7. Retention grammar — applied on the fly (5/5)

| Technique | Where | Implementation |
|---|---|---|
| Gogol trouble-open | a1 | «БИЗНЕС ЕСТЬ. СИСТЕМЫ НЕТ.» chip; tension at frame 1, no branding |
| Zeigarnik open loop | a1 → after | «ОДНА ДЕТАЛЬ ЭТОГО РИЛСА — В САМОМ КОНЦЕ» → «А ЭТОТ РИЛС? …» |
| In medias res | a1 | parallax progress > 0 at frame 0; type mid-wipe |
| Duarte contrast | a2 | «КАК СЕЙЧАС: ПРОСТО САЙТ.» → «КАК МОЖЕТ БЫТЬ: СИСТЕМА.» swap |
| Pixar attempts | a4 → after | «СТРОИТ. ЗАПУСКАЕТ. ПРАВИТ.» + honest «ЭКСПЕРИМЕНТ…» disclaimer |

Codified for future runs: `docs/reels/RETENTION-GRAMMAR.md` + generator skill
section (binary storyboard gates).

## 8. Honest report

- **Aftercredits provenance TRUE**: this reel was assembled by the committed
  deterministic pipeline (scenes → rawvideo → mux_pro). Human-in-the-loop
  caveats: master supplied the cutout assets, the music and the go signal;
  the executive composed, rendered and QA'd. The claim «СОБРАН НАШИМ
  AI-ПАЙПЛАЙНОМ.» is accurate; «ЭКСПЕРИМЕНТ. НЕ ГАРАНТИЯ РЕЗУЛЬТАТА.» is the
  honest disclaimer and is retained.
- **Not performed**: real-phone playback review (no device in this environment)
  — evidence is decode + contact sheet + beat plot; no human ear listened —
  loudness/beat/correlation gates are the substitute evidence.
- **Music rights**: Big Dawgs is a commercial track, supplied and approved by
  the master for THIS private creative test only. Audio is NOT committed to
  the repo (master + web encodes live in chat delivery and the project's
  Supabase backup). Public release requires licensing clearance.
- **QR destination**: `t.me/OneBikePlsBot/sly13` is master-precomputed and
  HTTP-200; deep-link start-parameter behavior verified only as far as a
  public HTTP check reaches (bot-side route is the master's own router).

## 9. Deliverables

- Master (crf18): `sly13-text-cutout-lab002-v2.mp4`, 168.4MB — chat delivery
- Web encode (crf26, audio bit-exact): 40.7MB — chat delivery
- Permanent backup: `https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/reels/sly13-lab002/sly13-text-cutout-lab002-v2-web.mp4` (HTTP 200 verified, 2026-12-30)
- Rebuild kit: committed tools + recipe + beat map + UI captures (deterministic; music file must be re-supplied by master — not in repo)
