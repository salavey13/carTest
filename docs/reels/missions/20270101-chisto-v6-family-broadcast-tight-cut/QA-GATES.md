# QA GATES — ЧИСТО. v6

## Story / creative P0
- First frame is a large living roach eye/head and moving reticle; no title-card cold open.
- First 13.897 reel seconds contain only roach family / fictional TV broadcast; absolutely no operator, spray or worker art.
- First operator frame lands exactly on source 14.060s; preserve the owner-loved beat match.
- Service options are shown once in one 5.521s catalogue pass; no three slow modal openings and no second list at the end.
- Calculator/date/enquiry shows only real deployed app state; date shot is blocked until payload wiring passes.
- Quiet breakdown has visible motivated family action, not a static board/hold.
- Punchline reads in two legible beats: «ДВА ТАРАКАНА — ЭТО УЖЕ НЕ ДВА. / ЭТО КОЛОНИЯ.»
- One CTA at 54.393s; no fake in-video button, no service recap.

## Fake-door / trust audit
Inspect every frame and ask: “Does this look tappable, selectable, verified, guaranteed or like a real UI?” If yes, prove the action/state exists or remove it.
- no mock Telegram button, fake date picker, fake typing/reply, fake CRM, empty columns, clipped before/after rows;
- no crossed-out contracts/paperwork/pets/service labels/CTA;
- no invented prices, efficacy, safety, certificates, response times, availability or bookings;
- no hidden worker before the reveal.

## Phone readability / motion
- Main type approx. 74–88px; secondary >=56px; labels >=38px. Measure with PIL/font metrics.
- No decorative numbering (01/02/03/LAB), tiny chips or duplicated subtitles.
- No more than 2 consecutive text-only shots; >=3 meaningful changes in the first 5s.
- Three distinct modes: animated canonical mascot family, existing operator photo, real app captures.
- Every key animated scene shows motivated motion. Frame-diff must confirm boards/characters are not still PNGs with only a repeated Ken Burns push.
- Check text fit, safe areas, crop edges, face/eye visibility and transition seams at 390px.

## Technical output
- MP4 1080×1920, CFR 30, H.264 High, yuv420p, faststart; AAC-LC 48kHz stereo.
- Planned duration 58.287s (source 0.163–58.450) within 1 frame / documented mux tolerance.
- ffprobe video/audio streams; verify nb_frames not only container duration; explicit AAC audio presence.
- Full ffmpeg decode with -xerror; playback of entire video with sound.
- 2-pass loudnorm near −14 LUFS integrated, true peak <= −2 dBTP; inspect for clipping/ducking and cut artifacts.
- 12+ frame contact atlas generated from final MP4; no blank/black/frozen/unintended frames.
- QR uses exact https://t.me/oneBikePlsBot/desinfection, static white plate and static module pixels; both OpenCV QRCodeDetector AND zbar/pyzbar decode exact URL on >=3 final-file frames.
- SRT explicitly labelled “on-screen copy cues” if not a speech transcript; no overlaps; typography and timing visually checked.
- Full normal-speed review, half-speed review of character animation/reveal, and 360–390px phone-size review. Real phone playback if available; report if not.

## Iteration / release
- Up to four targeted recooks. Fix all P0/P1 before claiming completion.
- Verify final outputs are newer than their inputs; no stale cached scene/endcard. Confirm final atlas and QR samples come from final MP4.
- Music distribution rights remain unverified: private-review only. No public posting without clearance.
