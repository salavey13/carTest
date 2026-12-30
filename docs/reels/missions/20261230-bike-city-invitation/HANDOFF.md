# Bike City — «А ТЫ ПРИЕДЕШЬ?» / Invitation Lab 001
Status: READY FOR PRIVATE EXECUTION after source/media lock. BETA pipeline.
Owner: master creative + Rustem executive/sub-agent. User explicitly authorized mission delegation.
## Invocation
`reels video mission — execute docs/reels/missions/20261230-bike-city-invitation`
Read docs/reels/pipeline/SKILL.md and docs/reels/RETENTION-GRAMMAR.md. Executive may delegate capture/render/QA to own sub-agent; one coordinator integrates. No public release without approval.
## Source truth
Djorudjov's supplied Telegram voice transcript: «Может ты приедешь на новый год к нам в Байксити? С нами потусить? В баре оторваться? Зажечь? Что сказать?» Source is a genuine personal invitation, not proof of lineup, schedule, ticketing or capacity. Uploaded 7.76s round video is reference only; permission for identifiable face/voice required before use. Don't imply confirmed participation by anyone.
Landing source inspected: /bike-city, #events, #gallery; event catalog route /franchize/bike-city?mode=events&vehicle=bike-city-new-year-rock. Confirm live public event, exact title/date/time/location before adding factual slate. Landing source describes Нижний Новгород, but confirm current event listing. Canonical CTA candidate https://t.me/oneBikePlsBot/bikecity (from landing source); verify deep-link opens correct crew and QR decodes. No fabricated lineup, price, capacity or schedule. If facts absent, omit and say «ДЕТАЛИ — В АФИШЕ».
## Creative thesis
NOT another event announcement. Start with invitation itself: viewer receives a message. Open loop: «КУДА ПОЕДЕМ В НОВЫЙ ГОД?» Payoff: «В BIKE CITY. А ТЫ?» Primary OPEN_LOOP, secondary COLD_OPEN. Real footage evidence + stylized foreground objects. Signature: cutout typography, noise, beat typography, distinct foregrounds, honest aftercredits.
## Timeline target 24–27s, 30fps, 1080x1920
All timing provisional until beat map. Target loudness -14 LUFS; licensed or explicitly private-test music only. Choose fresh rock/electro-rock track with single continuous groove, strong transient accents, no stitched sections. Avoid reusing Big Dawgs unless explicitly requested. Cache source window + beat map.
0–2.2 INTRIGUE: black screen → incoming Telegram-style bubble (custom graphic, not fake real UI): «МОЖЕТ, ПРИЕДЕШЬ?» Notification sound only if music permits. Oversized ПРИЕДЕШЬ? behind isolated red guitar. No face/voice without permission.
2.2–5.5 PARTIAL: «НА НОВЫЙ ГОД?» black helmet crosses foreground; real stage shot begins underneath. Caption safe top/right. Controlled disclosure.
5.5–8.5 MID THUMBNAIL: «НЕ ДОМА.» then «С НАМИ.» real bar/stage. Helmet removed; red microphone foreground. Strong negative space; 1–2 beat hold.
8.5–13 EXPLANATION: «РОК.» → «БАР.» → «МОТОКУЛЬТУРА.» Three actual distinct images stage/bar/motorcycles, not generic stock. Each foreground guitar/stool/wheel, different placement. Don't imply live lineup.
13–17 REVEAL: «НОВЫЙ ГОД / В BIKE CITY.» Hero shot with red star cutout. Only add verified date/time. If unavailable, «ДЕТАЛИ — В АФИШЕ». 
17–21 EMOTIONAL PAYOFF: «С НАМИ ПОТУСИТЬ?» then «А ТЫ?» Actual crowd/bar image if rights verified; otherwise stage. No invented footage.
21–24 CTA: «ПРОВЕРЬ САМ.» QR on white plate, https://t.me/oneBikePlsBot/bikecity, visible short URL. Decode from final frames.
24–26.5 AFTERCREDITS: black → tiny notification «Джоруджов: Что сказать?» → «СКАЖИ: Я ЕДУ.» Creative dramatization of supplied words; label as such if attributed. Alternative «АФИША В КАРМАНЕ.» if tone too personal.
## Visual design
Bike City black #0b0b0b, off-white #f7f3ed, hot red #f04438; acid lime reserved for one micro accent only if desired. Condensed heavy type, deterministic text rendering. No AI-generated lettering. Title safe x=80..1000, y=250..1450; captions use intelligent per-scene safe regions, avoid cutouts/title/UI and platform bottom 300px. Minimum caption 54px at master, high contrast plate when necessary. QR 360–420px with 4-module quiet zone.
Transitions: notification wipe (1), match cut guitar→stage, red star reveal. Avoid effect stacking. Micro grain subtle, no flicker.
## Assets
Master prepared a generated 4x4 chroma-key foreground atlas (guitar, helmet, cola, motorcycle, mic, jacket, stool, drums, boots, vinyl, wheel, disco ball, star, sunglasses, coupe, glove). Synthetic props, not actual Bike City inventory. Extract 16 cells; remove green, despill, preserve dark edges, inspect alpha against black/white/red; choose 5–7 distinct assets. Reject broken alpha, green halo, tiny subjects. No real logo invented. Use verified venue media from landing source: https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/bike-city/ hero.webp, stage.webp, bar.webp, crowd.webp, motorcycles.webp, new-year-rock-night.webp. Download, hash, inspect rights/quality and actual event state before use. No generated people presented as actual guests.
## Capture routes
https://v0-car-test.vercel.app/bike-city
https://v0-car-test.vercel.app/bike-city#events
https://v0-car-test.vercel.app/bike-city#gallery
https://v0-car-test.vercel.app/franchize/bike-city?mode=events&vehicle=bike-city-new-year-rock
Use actual deployed canonical domain if different; verify redirects. Capture at 390x844, clean state. Landing and event card only if they add evidence; do not make UI the dominant aesthetic. Do not invent app screens.
## Executive delegation contract
Coordinator delegates: source lock + rights, atlas extraction/alpha QA, beat map, proxy/render, final QA. Single manifest is authoritative. Sub-agent returns paths, SHA256, exact commands, blockers and contact sheet. No parallel writes to same files. No credentials in docs or logs. GitHub PAT can enable authorized repo access, but does not grant music/face/media rights or prove deployment/browser access; use least privilege, never commit PAT, rotate/revoke if leaked. Binary assets may need Git LFS or controlled storage; confirm access from fresh environment. User-supplied media remains private unless authorized.
## Gate A (before full render)
Proxy 6–8 frames + low-res motion/audio sample. Ask: what question? midpoint change? proof? payoff? Score hook, progression, proof, variety, readability, reveal, CTA >=8/10. Check no repeated foreground >2 uses, all captions safe, alpha clean, QR correct. If source facts unverified omit rather than guess.
## Final QA
Full decode, 1080x1920/30fps H264 High yuv420p faststart, AAC, LUFS, no clipped audio, beat alignment against actual map, contact sheet, QR 4/4 decode, alpha edge check, safe areas, final mobile playback if available. Technical PASS separate from audience response. Report source hashes, rights state, beat map, actual timing, narrative question/payoff, asset provenance, QA results, changed scenes, unresolved issues and delivery URL. Do not claim audience retention from internal metrics.
## Delivery
Private preview first. No copyrighted audio in Git. Repo docs and QA evidence only if approved; controlled storage for binaries. No real invitation sent or public post without approval.

## Host footage update — 2026-12-30
Two user-supplied clips inspected frame-by-frame. These are source assets for this private invitation edit; public use of Djorudjov's identifiable image/voice still requires his explicit permission.
- Round Telegram clip: 480×480, 30.027 fps, 233 frames, 7.760 s.
- Story recording: 720×1046, 30 fps, 695 frames, 23.167 s. Screen-recording UI/watermarks are present; crop/clean carefully and do not present UI as product.
- Numbered timestamp contact sheet generated locally: `bike-city-host-frame-review/host-frame-select-contact.png` (23 samples, #01–#23). Master selects final frames after user review; do not treat contact sheet as a final cutout atlas.

### Candidate frame shortlist (suggested, not locked)
| Contact # | Source | Timestamp | Use / assessment |
|---|---|---:|---|
| #03 | Round clip | 1.50s | Strong direct-to-camera serious hook; best round candidate |
| #06 | Round clip | 3.75s | Firm expression, good secondary talking pose |
| #09 | Round clip | 6.00s | Friendly smile; emotional payoff |
| #14 | Story | 4.00s | Clear medium close-up, speaking; useful host cutout |
| #17 | Story | 10.00s | Animated speaking expression; possible energetic insert |
| #19 | Story | 14.00s | Broad smile; strongest warm payoff candidate |
| #21 | Story | 18.00s | Head back / emphatic gesture; use only if silhouette cleans well |
| #22 | Story | 20.00s | Smile, good alternate reveal/aftercredits pose |

Avoid #01 motion blur, #05 camera pan, #12 blurred recording UI, and frames where mouth/eyes are mid-transition unless a motion smear is intentional. The round clip is circular with Telegram marks baked in; use only as a circular visual insert or rebuild crop/clean mask, not a naive full-body cutout. The story recording offers better portrait extraction but includes recorder overlays and mixed background. Prefer story frames #14/#19/#22 for high-quality host cutouts.

### Host-as-character treatment
Prepare a second 4×4 atlas from user-approved selected frames, not from arbitrary evenly spaced screenshots. Suggested cells: (1) direct invitation / neutral, (2) speaking gesture, (3) smile, (4) emphatic raised-head gesture, plus 2–3 alternates with different head angle/scale. Extract subject masks with hair/ear/denim-edge detail; manually inspect against black, white and Bike City red. Remove background and screen UI; retain jacket silhouette. Do not invent extra limbs, clothing, facial details or AI-regenerate likeness. Preserve the genuine face. Use stylization via color grade, rim light, grain, shadow and compositing—not face generation.

### Use Djorudjov's actual words
Use short verbatim fragments as voiceover or kinetic text, with pauses preserved:
- «Может, ты приедешь на Новый год к нам в Байк-Сити?»
- «С нами потусить? В баре оторваться? Зажечь?»
- «Байк-Сити приветствует вас!»
- «Я, Диджей Оружев, приглашаю вас…»
- «Зажечь вместе с нами, отдохнуть, оторваться…»
- «Вы потусили в других клубах… и гоу к нам, гоу!»
- «Я поиграю для вас отличную музыку!»

Do not put the entire transcript on screen. Select 3–4 phrases, let his voice lead, and leave visual breathing room. Preferred edit:
1. Cold open on «Может, ты приедешь…?» over the direct #03 host cutout.
2. Hold the destination back; text «НА НОВЫЙ ГОД?»
3. Midpoint host #14 speaking + «С НАМИ ПОТУСИТЬ?»
4. Fast venue proof: bar / stage / motorcycles under «В БАРЕ ОТОРВАТЬСЯ. ЗАЖЕЧЬ.»
5. Reveal «BIKE CITY» with #19 smile, then phrase «ГОУ К НАМ, ГОУ!»
6. CTA with verified date only after event listing check; do not infer 31 Dec solely from transcript.
7. Aftercredits use #22 smile and «Я ПОИГРАЮ ДЛЯ ВАС ОТЛИЧНУЮ МУЗЫКУ!» or short «ГОУ К НАМ. ГОУ.»
Mix authentic voice clearly above music; duck music under speech, restore groove in visual-only passages. Avoid AI voice cloning.


## Master update — selected host poses, midnight and voice edit
**Date lock:** the user confirms this is the New Year midnight celebration. Use “31 ДЕКАБРЯ · ПОЛНОЧЬ” as the event moment; do not confuse midnight with doors-open time. Confirm exact event title, venue address and Telegram CTA from the live event card before export.

**Authentic host frame selects** (story source `az_recorder_20261230_153033_edited.mp4`):
- #09 — 00:06.00: animated speaking profile; kinetic dialogue / opening alternative.
- #19 — 00:14.00: warm smile; hero portrait for Bike City reveal.
- #21 — 00:18.00: expressive head-back gesture; accent on music lift.
- #22 — 00:20.00: broad smile; emotional payoff / aftercredits.
Use these exact source moments, not generated replacement faces. Screen-recording UI must be removed. Master review pack includes full-resolution stills and timestamps. Local quick masks retained background fragments and were rejected. Executive must use SAM2, robust video matting or equivalent, manually refine hair/glasses/ears/hand, despill and inspect alpha on black/white/red. Stylize only through grade, rim light, grain, shadow and compositing; preserve the real person's identity.

**Original speech snippets extracted** from the story source (48 kHz mono WAV, exact source offsets in filenames/manifest):
- 01 invitation: 1.32–3.22s
- 02 hang out / bar: 4.34–7.52s
- 03 other clubs / “гоу”: 8.47–11.11s
- 04 come to us: 12.38–14.16s
- 05 party energy: 15.81–17.78s
- 06 play music: 18.21–21.05s
Build a dialogue-first rough cut, then compose music around phrase boundaries. Duck music under speech, retain useful room tone, short crossfades, never cut consonants, and leave visual-only breathers for beat drops. Do not pitch-shift or clone his voice. The round Telegram clip is an alternate hook source; compare intelligibility.

**Cold-viewer / random-dude story review** — assume viewer doesn't know Bike City or Djorudjov:
1. 0–2s: “Is someone asking me personally?” Face/voice + “МОЖЕТ, ТЫ ПРИЕДЕШЬ?” immediately.
2. 2–6s: “Where and when?” Reveal New Year, hold venue name briefly; no caption overload.
3. 6–11s: “What kind of place?” Actual bar/stage/motorcycle proof; three distinct images, no repeated hero shot.
4. 11–17s: “Why this place over another club?” Use “Вы потусили в других клубах… и гоу к нам, гоу!” playfully, not hostile.
5. 17–21s: “Who invites me and what's the vibe?” Host smile + “Я поиграю для вас отличную музыку!”
6. 21–24s: “What do I do?” Verified Telegram destination, QR + short link, “ПРОВЕРЬ САМ.”
7. Aftercredits: host smile / “ГОУ К НАМ, ГОУ!” Essential date and destination must appear before aftercredits.
Failure tests: first 2s feel like an ad = hook fail; venue unclear by midpoint = explanation fail; midnight mistaken for doors-open = date-card fail; QR points to Vercel = CTA fail.

**Prepared package:** master review pack contains authentic numbered stills, six WAV snippets and manifest. These are source assets, not final transparent cutouts; executive owns proper segmentation and final alpha QA.

## Executive addendum — 2026-12-30 (execution complete)

- Delivered per `EXECUTION-REPORT.md`. Master + web encodes stay in local
  `work/bikecity/` (not committed, per no-binaries rule).
- Voice: 9 authentic replicas cut by RMS valleys; ASR corrected the HANDOFF
  phrase map (01 = «Байк-сити приветствует вас!»; date phrase = «тридцать
  первого числа», confirming the 31 December midnight lock).
- Host cutouts re-matted (isnet) — supplied drafts rejected (baked
  checkerboard + red strokes). Atlas 16/16 clean. Venue: only 4 real shots
  exist in the bucket; motorcycles/new-year-rock-night omitted.
- Music: synthesized 120 BPM electro-rock groove (rights-clean, analytic
  beat grid), Big Dawgs avoided.
- QA all PASS: decode clean, QR 4/4 → t.me/oneBikePlsBot/bikecity,
  −14.09 LUFS / TP −1.56, beat-cut deltas 0.000 s, faststart verified.
- Open: master review; in-app deep-link routing check; public use of
  Djorudjov's face/voice still needs his explicit permission.
