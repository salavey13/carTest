# V10 — PIT STOP: ONE BOOKING. FULL CREW.

**Format:** 9:16 · 1080×1920 · 30 fps · target 23–25 seconds  
**Universe:** oneBikePlsBot / Bike City / VIP BIKE / oneSitePls operating-system work  
**Genre:** high-speed pit-lane action comedy

## Logline
A customer books a bike. The booking hits the operation like a race-start light: catalogue, rental desk, crew, bike prep, map and handoff snap into one coordinated pit stop. The bike leaves before the countdown reaches zero.

## Why this is our story
This is not a generic app commercial. It dramatises the real product territory we have been building: Telegram Mini Apps, bike catalogues, rentals/bookings, crew roles, operational events, maps and bot notifications. The hero is not a phone or a random joke; it is the operating system turning a messy real-world rental into a legible operation.

## Creative rule
Show the workflow as a physical motorsport pit crew, not as a sequence of boring screen recordings. Real app UI is evidence and texture, not the whole film. Every UI moment must correspond to an existing, verified screen or action. If an exact screen or automation cannot be verified in the repo/app, use an abstract visual metaphor and do not imply that a non-existent feature is live.

## Story / copy
1. **Cold open — the start light:** A single Telegram booking ping hits a dark pit lane. Huge type: «ОДИН БРОНЬ». A bike's headlight snaps on. An absurdly serious race engineer voice: «ПРИНЯТО».
2. **The machine wakes:** The catalogue bike silhouette rotates into a real bike/product image; a clean, real Mini App catalogue glimpse flashes as an evidence insert. «ВЫБРАН БАЙК».
3. **Pit crew deploys:** Booking/rental card becomes a physical pit board. Crew silhouettes move in separate lanes: check, prep, handoff. No invented employee names or fake live statuses. «КОМАНДА — НА СТАРТ».
4. **Prep montage:** Glove pull, key spin, tyre/handlebar macro, visual checklist ticks. Three fast, distinct actions—not generic stock mechanic filler. «ПРОВЕРКА. ПОДГОТОВКА. ВЫДАЧА».
5. **Map handoff:** A real map/location UI glimpse (only if verified) folds into a route ribbon leading from pit lane to city. «МАРШРУТ ГОТОВ». Do not claim GPS tracking or live route automation unless verified.
6. **False crisis / comic beat:** One crew member holds up a tiny absurdly important item (key / helmet / paperwork) like a championship trophy. Music drops. Another hand snatches it perfectly on the beat. «ГЛАВНОЕ НЕ ЗАБЫТЬ КЛЮЧИ».
7. **Release:** Bike launches out of the pit lane; all crew actions resolve into one clean moving hero shot. The booking card snaps shut like a completed race board. «БРОНЬ → ВЫДАЧА».
8. **End card:** oneBikePlsBot / Bike City identity and one clear next action: «ВЫБИРАЙ БАЙК. БРОНИРУЙ В TELEGRAM.» CTA points to the verified relevant app deep link supplied by the repo/owner; do not invent or substitute a URL.

## Visual language
- Motorsport pit lane meets premium urban bike editorial: asphalt black, brushed metal, warm headlight amber, controlled acid-lime accents from the oneSitePls visual language. Avoid generic gaming HUD, random neon, fake telemetry and stock-racing clichés.
- Real bike/product imagery must be from approved project assets. Give the bike a consistent silhouette, colour and model across every shot. No AI-generated replacement bike if a real product asset exists.
- Camera grammar: macro mechanical details, lateral tracking, short whip transitions, overhead pit-board geometry, one hero pull-back. Real three-plane parallax in at least two shots.
- Typography acts: «ОДИН» stamps down; «БРОНЬ» locks into a pit-board slot; «СТАРТ» stretches down the lane; «КЛЮЧИ» gets a tiny deadpan hold; «ВЫДАЧА» lands like a race result.
- Use Oswald VF Bold for hero words and a restrained readable supporting face. Baked captions stay phone-legible.

## Sound
Original 124–130 BPM 4/4 electro-rock / motorsport percussion. Use a start-light click, starter motor texture, ratchet/key foley, tyre/metal transients and one intentional music dropout for the keys gag. No unlicensed commercial track. Analyse the finished cue and derive exact beat anchors from its waveform; do not guess timestamps from BPM alone.

## Required craft tests
1. Start-light countdown with one-frame-perfect typography impact.
2. Pit-board UI-to-physical-prop match transition.
3. Three-plane parallax with independently moving foreground, bike/crew and background.
4. Mechanical macro rack-focus / focus-plane shift.
5. Crew relay: key/helmet passed across frame with spatial continuity.
6. Speed ramp from prep action into bike launch.
7. Motivated camera shake with measurable decay on the launch, then stable readable hold.
8. Semantic kinetic typography with different acting verbs per word.
9. Final identity/CTA with mobile-safe layout and verified deep link.

## Production order / gates
1. Inspect repo and current app for approved bike, crew, logo, catalogue, booking/rental, map and Telegram assets. Record exact paths, provenance and hashes in `assets.json`. Do not invent evidence.
2. Verify the exact customer entry point and CTA deep link from current repo/app. If unavailable, leave CTA destination as an explicit blocker; do not fabricate one.
3. Create six style frames: start light, catalogue insert, pit board, macro prep, key gag, bike launch/end card.
4. Compose original score; analyse waveform and lock beat map.
5. Build a low-res beat animatic. Review story, continuity, phone-size hierarchy and asset truth before effects.
6. Implement each selected trick in the existing deterministic renderer. Mission-root-relative paths only; no hardcoded workstation paths and no hidden dependency on previous mission extraction folders.
7. Render 0.5–1s proof clips for every trick. Mark a ledger item `visible-pass` only when it is visibly demonstrated in the final encoded MP4, with proof still/clip and exact output timestamp. Code presence is not proof.
8. Render the master only after style frames, animatic and proof clips pass review.
9. Generate contact sheet from final MP4; review full film with sound, muted and phone-size. Verify CTA destination, claims, rights, H.264 High / yuv420p / bt709 / faststart, QR only if used, and audio loudness/true peak.

## Claims and safety
- No invented availability, prices, discounts, warranties, certifications, response times, tracking, automatic dispatch or guaranteed booking behaviour.
- No fake customer names, phone numbers, order IDs or personal data in UI inserts.
- No competitor logos or unlicensed music.
- Do not use CHISTO assets or cockroach characters. This is a separate oneBikePls / Bike City / VIP BIKE story.

## Delivery
Master + 720p proxy; final-MP4 contact sheet; beat plot; proof clips; `scenario.json`, `hype-tricks.json`, `assets.json`, `beat-map.json`, and `EXECUTION-REPORT.md`. Report exact timestamps, verified screens/paths, decode/audio metrics, rights and blockers. Reproducible from clean checkout.
