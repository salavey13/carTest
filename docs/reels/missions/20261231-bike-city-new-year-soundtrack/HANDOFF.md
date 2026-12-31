# BIKE CITY — NEW YEAR ROCK NIGHT / ALTERNATE SOUNDTRACK

Mission ID: 20261231-bike-city-new-year-soundtrack
Status: PRIVATE CREATIVE PRE-COOK — not rendered, not approved for public release.
Supersedes nothing. Keep the existing 20261229 Big Dawgs mission and its reports intact.

## Objective

Create a one-minute vertical New Year event reel for Bike City using the exact user-supplied soundtrack bundled with this handoff. The reel should feel like a cinematic rock-night invitation, not a generic event slideshow and not a motorcycle sales ad.

Primary hook: «НОВЫЙ ГОД. БУДЕТ ГРОМЧЕ.»
Event identity: «НОВОГОДНЯЯ РОК-НОЧЬ · BIKE CITY»
Poster date source: «01.01.2027» — use only after a fresh re-fetch confirms the official poster still carries this date.
Format: 1080×1920, 30 fps, target 60.14 s; preserve the whole source track, no speed change, loop, splice or restart.

## Inputs and audio identity

The source track is in the mission ZIP at input/soundtrack.mp3. It is not committed to Git.
Original uploaded filename: _hollywoodmovies_________dekho.mp3
SHA-256: 79f1f581b970466d821474af9d762bd310e0d86ecf5c93bffb9c9685eb38f3f1
Bytes: 1,368,511
Decoded duration: 60.13968 s; stereo; 44,100 Hz; MP3 approx. 181.9 kbps.
No ID3 title/artist tags were found. Do not invent a track title, artist or lyric attribution.
Tempo estimate: ~123 BPM. Stable beat run: ~122.74 BPM (0.48884 s/beat; 1.95537 s/four-beat working bar). See audio-analysis.json and beat-map.json.
Use the complete 0.000–60.140 s source window. If the executor's decode differs, recompute and document the actual hash/duration before rendering.
Public music rights are NOT verified. Private creative review only until clearance is explicitly recorded.

## Verified event context — revalidate before render

Last documented structured snapshot: 2026-12-30, public.cars event item:
- id: bike-city-new-year-rock
- title: НОВОГОДНИЙ РОК · BIKE CITY
- event_status: published
- location: Большая Покровская, 20, Нижний Новгород
- ticket_price_rub: 0 (free entry)
- booking_enabled: true
- specs.occurrences: none

The official carpix/bike-city/image_13.jpg poster showed «НОВЫЙ ГОД РОК-НОЧЬ» and 01.01.2027. This is the only documented date source.
Before render, take a fresh event/catalogue snapshot and re-fetch the poster. Show:
- 01.01.2027 only if the fresh official poster still shows it;
- «ВХОД СВОБОДНЫЙ» only if the current event ticket_price_rub is still 0;
- «БРОНЬ СТОЛОВ ОТКРЫТА» only if current booking_enabled is still true.
No occurrence was present in the last snapshot. Do NOT invent a start time, midnight countdown, programme, performers, DJ, capacity, menu, prices, guest list or ticket promise. If a fresh occurrence is published, use only its approved starts_at/timezone and owner-approved programme.
No production DB mutations as part of this mission.

## CTA and source route

Bike City landing source: app/franchize/[slug]/landing/BikeCityLanding.tsx
Telegram entry currently hardcoded there: https://t.me/oneBikePlsBot/bikecity
Use this as the primary endcard QR destination only after a fresh probe confirms it. Caption under QR must match the decoded destination. Do not guess a personal contact or substitute @djorudjov.
Fallback is the canonical Bike City landing only if the Telegram destination fails and the current owner approves the fallback.
Decode the QR from the final MP4; never mark it passed from the source PNG alone.

## Creative direction

Four acts: INTRIGUE → PARTIAL EXPLANATION → EXPLANATION → SATISFYING REVEAL.
One winner per beat: a single primary focal point, optional secondary detail, quiet background.
Visual language: charcoal/black, warm stage practicals, red accent #F04438, strong white type, controlled grain, depth and directional light. Use 1–2 transition types; cuts on musical accents are the default.
Keep the event poster as the factual anchor/reveal. Do not create a fake venue sign, fake performer, fake crowd, fake guest testimonial or invented event photograph.
Existing Bike City media (hero.webp, stage.webp, bar.webp, crowd.webp) are representation/demo assets, not proof of actual event photography. Treat as atmosphere only; do not imply they document this event. Prefer stage/bar/hero and the official poster. Do not use identifiable attendees without permission.
No alcohol/drink promotion. Do not use the Bike City logo as a watermark unless the owner confirms the asset and usage are approved.

## Storyboard overview

Exact candidate cut/impact marks are in beat-map.json. Snap to measured audio transients within ±80 ms; if listening shows a better accent, update the map and record the reason.

| Video time | Act / visual | Main message | Direction |
|---|---|---|---|
| 0.00–2.39 | Intro thumbnail: clean dark stage plate, no baked text | «НОВЫЙ ГОД / БУДЕТ ГРОМЧЕ.» | Split headline, first impact on the opening transient; brief light reveal, decisive settle |
| 2.39–6.30 | Stage sweep / warm lights | «BIKE CITY» | Fast push with parallax; cut on the working bar |
| 6.30–10.21 | Bar / venue atmosphere | «НИЖНИЙ НОВГОРОД» + «БОЛЬШАЯ ПОКРОВСКАЯ, 20» | Directional pan; location appears as a factual lower chip |
| 10.21–14.10 | Official poster begins to emerge | «НОВОГОДНЯЯ РОК-НОЧЬ» | Build anticipation; reduce motion as the track dips |
| 12.17–14.10 | Intentional motion rest inside the previous act | «01.01.2027» only if poster recheck passes | Hold the date long enough to read; impact/reveal lands at the strong ~14.095 s transient |
| 14.10–18.02 | Mid-thumbnail / event reveal | «РОК. / НОВЫЙ ГОД.» | Dedicated graphic hinge, punch on the ~14.095/18.019 accent structure; not a repeated subtitle |
| 18.02–21.92 | Unique stage or hero detail | «BIKE CITY · НОВОГОДНЯЯ РОК-НОЧЬ» | Smooth macro push, one clear focal object |
| 21.92–25.84 | Poster / clean fact card | «ВХОД СВОБОДНЫЙ» if current snapshot confirms | Stable reading window; no competing copy |
| 25.84–31.71 | Venue atmosphere / reservation cue | «БРОНЬ СТОЛОВ ОТКРЫТА» if current snapshot confirms | Reveal with a restrained type lock-up; do not imply ticket registration |
| 31.71–37.57 | New angle / stage-to-poster transition | «БОЛЬШАЯ ПОКРОВСКАЯ, 20» | Three-tier copy: center message, upper teaser, lower verified fact |
| 37.57–43.43 | Strongest approved visual montage | «01.01.2027 · BIKE CITY» if poster recheck passes | Musical build; distinct scenes, no reused photo except intentional poster bookend |
| 43.43–50.78 | Second energy trough / poster hold | «ПОДРОБНОСТИ — В TELEGRAM» | Deliberate stillness, no accidental frozen video; comparison proxy with/without hold |
| 50.78–53.21 | Final reveal / CTA setup | «УВИДИМСЯ В BIKE CITY?» | Tight type impact, then simplify the frame |
| 53.21–60.14 | Final QR endcard | «УЗНАТЬ ПОДРОБНОСТИ» + QR to verified Telegram entry | Hold QR cleanly for the full tail (~6.9 s); no snow, particles, moving text or texture under the code |

The date, free-entry and table-reservation chips are conditional. If any live check fails, remove that chip rather than replacing it with a guess.

## Mandatory creative inheritance

| Feature | Decision | Reason |
|---|---|---|
| Four-act story / clear payoff | APPLY | Keeps the event invitation understandable |
| Center message + upper teaser + lower verified chip | APPLY | Carry forward the boss-approved Bike City v2 hierarchy |
| Separate intro and midpoint thumbnails | APPLY | Strong visual anchors, not generic section-title slides |
| Beat/phrase mapping and strong-kick cuts | APPLY | Track-specific rhythm is the main new constraint |
| Intentional stillness at energy dips | APPLY | Let the official date/poster read; avoid random motion |
| Expressive character cutouts | OMIT | No approved speaking person/portrait was supplied; do not invent one |
| Snow | ADAPT | Optional subtle outdoor/transition accent only; never imply indoor snowfall and fade out before QR |
| QR decode + audio continuity + contact sheet + full decode | APPLY | Non-negotiable delivery proof |
| Aftercredits | OMIT | A long, useful QR hold is more valuable than an extra tag |

New experiment: use the ~12.17–14.10 s energy trough as an intentional near-still date reveal. Success criterion: date remains readable on a phone at normal speed, then the ~14.095 s impact feels stronger without a white flash or competing motion. Compare proxy with/without the hold.

## Motion and typography contract

- Intro headline: reveal the first line with a short directional wipe, second line lands on the opening impact with small overshoot and a clean settle. Hold readable before the first scene cut.
- Stage/venue plates: animate camera/crop and light, not a generic slide-in. Keep actual source identity and architecture unchanged.
- Poster reveal: one deliberate pull-back/punch; preserve the official date artwork without redrawing letters inaccurately.
- Date card: static enough to read; minimal light sweep only.
- Final QR: entirely static and high contrast. Quiet, clean endcard; no moving snow or red glow behind QR.
- No forced lip-sync, fake faces, random wobble, constant zoom or transition soup.
- Build a low-resolution proxy with the actual track. Inspect continuous playback at normal speed and half speed; inspect keyframes before/impact/settle.

## Execution sequence

1. Input Gate A: verify audio SHA; fresh event snapshot; poster re-fetch/hash; media provenance; current CTA; approval/rights state.
2. Reuse previous Bike City source/precook plates where hashes match; create only missing clean overlays. Do not re-record the site unless the deployed page materially changed.
3. Build beat/speech map from this audio hash. This is a music-led cut; do not add lyric subtitles unless manually transcribed and checked.
4. Create two independent thumbnails and a low-res full-duration proxy with actual motion and soundtrack.
5. Master review: narrative progression, date legibility, hierarchy, poster fidelity, proof and QR agreement.
6. Render one final full-resolution version. Rerender only changed scenes after notes; cache by audio/source/layout hash.
7. QA: ffprobe, full decode, 1080×1920/30 fps, H.264 High 8-bit yuv420p bt709 faststart, AAC, duration, audio continuity/loudness/true-peak, beat alignment, QR decode, phone-sized contact sheet, source compliance.
8. Private archive MP4 + checksums + execution report. Repository receives mission docs/manifests, NOT the supplied MP3 or final commercial music mix.

## Release gates

- Private preview is allowed for creative review.
- Public posting is BLOCKED until music distribution rights, event details, media permissions and venue approval are recorded.
- A green technical render is not owner approval and does not establish event attendance or public permissions.

## Executor report must include

Input SHA and decoded duration; measured BPM/grid and chosen crop; fresh event facts and poster hash; exact text shown; CTA/QR destination and decode proof; reused vs rebuilt assets; proxy and final QA evidence; private/public status; new defects and reusable lessons. Never claim a check was run if it was not.
