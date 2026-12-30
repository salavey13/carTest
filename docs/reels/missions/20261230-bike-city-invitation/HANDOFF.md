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
