# MASTER HANDOFF — ЧИСТО. v6 / «Семейный эфир: колония»

**Status: PRE-COOK ONLY. No proxy, preview or MP4 was rendered here.** Owner manually triggers execution with: **execute reels mission about desinfection**.

## CREATIVE THESIS

Two cockroach parents celebrate New Year in front of the television. Their fictional President announces that 2026 was glorious, positions are stronger, the pace will continue, and the empire will reclaim new territories. At the exact soundtrack impact, the real ЧИСТО. operator interrupts the broadcast. The film then proves the real service workflow in one brisk pass. The family retreats; the punchline reframes “two cockroaches” as a colony. One Telegram CTA closes the story.

This must feel like a tiny dark comedy / mockumentary with a real service reveal — **not a brochure, a menu slideshow or a UI tutorial**.

## AUTHORITY / STORY PRESERVATION

- v6 is a pacing and wording revision of v5, **not a replacement concept**.
- Keep v5's family broadcast, characters, exact music identity and locked 14.060s reveal.
- v3 is the technical gold standard for capture, beat-aware editing, typography, audio and QA.
- v1 contributes the tenant-comedy seed but its fake doors, tiny type, static boards and ambiguous contract gag stay banned.
- v4 contributes the independent-audit corrections: living mascot hook, worker-free opening, readable phone typography, trust-safe jokes and strict dual-decoder QR.
- v5 contributes the owner-approved family story. The owner tested it and praised the beat-matched climax; their only pacing corrections are authoritative: service options were slow, and the ending repeated the options. Fix only those weaknesses; do not rewrite the premise.

## LOCKED OPENING AND MUSIC

Use the exact user track defined in v5 MUSIC-ANALYSIS.json:
- file: _hollywoodmovies_________dekho(1).mp3
- expected SHA-256: 79f1f581b970466d821474af9d762bd310e0d86ecf5c93bffb9c9685eb38f3f1
- source window: **0.163–58.450s**, continuous, no looping, splicing, pitch shift or tempo change.
- planned output: **58.287s**, under one minute.
- source 12.109s: energy dip / empire promise.
- **source 14.060s: exact first operator appearance** (onset strength 10.0644).
- source 17.485s: second operator-action accent (8.4505).
- source 45.349s: quiet breakdown begins.
- **source 54.393s: CTA music return.**
- source 57.818s: final sting; keep QR static through it.

Do not use v3's unrelated 154.3 BPM / 9MM map. v5's 123.046875 BPM is an estimate, **not a universal timing grid**. Re-run onset analysis against the hash-matched file and snap flexible internal cuts to measured local transients. Preserve the locked cues exactly; redistribute adjacent durations rather than moving them.

**The first 13.897 seconds of the reel are cockroach-world only.** No hazmat worker, spray, lance, campaign hero, reflection, thumbnail, corner crop or human silhouette before the 14.060 source hit. Make the roach visible from frame zero: large, living eye/head, reticle in motion.

## FAMILY / PRESIDENT DIRECTION

Reuse only the canonical mascot source:
../20270101-chisto-v5-family-broadcast/assets/roach-mascot-base.svg
(provenance: exact existing inline SVG from app/desinfection/ToxicCockroach.tsx).

Code-only SVG/HTML/CSS variants:
- Dad: canonical full-size proportions, tiny collar/tie detail, crumb cup; slightly overconfident.
- Mom: 0.84–0.90 scale, bow/scarf detail, distinct antenna angle; dry, observant reaction.
- President: 0.78–0.84 inside a TV frame, minimal sash/podium/ticker detail.
- Optional extra small silhouettes at the punchline may be clones of the same existing SVG, not new drawings/assets.

Every character beat must have a motivated action, not random wobble:
- enter / establish;
- one readable gesture or reaction;
- settle long enough to read the joke;
- motivated exit or handoff.
Animate antenna, eye blink, head tilt, foreleg, crumb cup, TV scanline/ticker and reaction timing. No fake lip-sync, generic bounce loop or identical slide-ins.

The fictional President's speech should convey:
1. greeting to the roach nation;
2. 2026 was their best year;
3. positions strengthened / they will not slow down;
4. new territories and the empire's return.
Keep it pompous and deadpan; avoid real politician resemblance, real names or real political logos.

## OPERATOR REVEAL — DO NOT TOUCH THE BEAT

At source **14.060s**, hard cut / match cut from the TV/reticle into the existing ЧИСТО. operator hero art. This is the first human/operator appearance and must feel like a genuine interruption, not a gradual fade or a worker who was already hiding in the frame.

Use existing Supabase art from v5 asset manifest:
- carpix/desinfection/hero.png
- carpix/desinfection/hero_big.png
Preserve original art. No new photo, generated operator or fake spray beam. At source 17.485s, use the second strong accent for a purposeful crop/action shift, not a repeated still.

## SERVICE PROOF — THE V6 MAIN EDIT

Current v5 spent 12.098s on catalogue + three separate service beats. Owner says this section feels slow. New budget: **20.294–25.815 source time = 5.521s total**.

- One continuous real catalogue capture / one editorial montage pass.
- Let viewers see the real three catalogue entries once: Насекомые, Грызуны, Дезинфекция.
- Use one quick focus sweep / crop / highlight pulse across the actual cards. Target ~1.2–1.6s per option, plus a brief establishing view. Each title must remain readable on a phone.
- Do not open three nearly identical detail modals. Do not repeat these three names later.
- No fictitious infographic cards that imply extra services or capabilities. Do not overlay fake app controls on the real UI.
- Product proof should be visual: actual image/card, actual item title and actual app state. Keep copy to one short framing phrase at most.

Then proceed immediately:
- real calculator using 45m²;
- display the actual «Стоимость по согласованию» state because there is no approved rate;
- preferred date only after the application prerequisite below is actually fixed and payload-verified;
- actual service enquiry/handoff, stopping before submit.

## P0 APPLICATION PREREQUISITE

In app/franchize/modals/Item.tsx, the slug === desinfection && isServiceItem special branch currently returns the ToxicAreaCalculator before the generic service-date-picker. The generic date picker is unreachable for this crew.

Before recording the preferred-date shot:
1. Add a real preferred-date input to the Desinfection calculator modal.
2. Reuse existing date utilities and date-picker/theme styling used by other catalogue flows.
3. Label it «Желаемая дата» / «Предпочтительная дата» — it is not a confirmed booking.
4. Carry the value into the actual service enquiry payload.
5. Keep booking_enabled=false; no availability slots, rent cart or instant-booking claim.
6. Safely verify payload construction without submitting a real lead or triggering Telegram notifications.
7. Deploy the fix and capture from the current successful production deployment.

If any part is unavailable or not verified, **omit the date shot**. Do not fake or draw a date picker.

No approved price_per_m2_rub or minimum_price_rub exists in v5 source truth. Never seed a temporary production price. Never show a fabricated estimate.

## ENDING / PAYOFF

The music drops at 45.349s source. Use this quiet section for deliberate physical comedy, not a static poster:
- parents exchange a look;
- Dad tries to carry the crumb cup / tiny suitcase;
- Mom drags him toward the baseboard;
- TV broadcast dies / static clears;
- one antenna hesitates, then disappears.
Use the exact quiet texture; restrained movement is funnier than a fast montage here.

At 51.850s begin the two-beat punchline:
**«ДВА ТАРАКАНА — ЭТО УЖЕ НЕ ДВА.»**
**«ЭТО КОЛОНИЯ.»**
Make the visual support the joke (two parents, then a few tiny antennae / SVG silhouettes emerging from the crack). The line is comedic hyperbole, not a literal infestation diagnosis.

At source **54.393s**, cut to one static, scanner-safe QR endcard. Exact destination:
https://t.me/oneBikePlsBot/desinfection
Keep QR modules unchanged through the 57.818s final sting. One CTA only: «ОПИШИТЕ СИТУАЦИЮ В TELEGRAM.» No second service list, no “choose insects / rodents / disinfection” recap, no pretend tappable in-video button.

## STYLE / MOTION / COPY

- 1080×1920, phone-first.
- Main type around 74–88px; secondary >=56px; labels >=38px. Use measured fit-to-width, not visual guesswork.
- No LAB labels, shot counters, repeated 01/02/03, progress numbers or tiny data chips.
- Reduce copy pops: fewer, stronger lines; no transcription wall. Burned captions are highlights, not a duplicate narration track.
- Keep ASS Alignment 5 centered captions only over genuine UI scenes (per v3 gold), unless a specific visual composition demands another placement and is rechecked.
- At most two consecutive text-only beats. First five seconds need 3–5 meaningful visual changes.
- Use three genuinely distinct visual modes: animated canonical SVG family, existing operator campaign photo, real application captures.
- Prefer hard cuts on story/music hits; one meaningful stack reveal for landing → catalogue/modal depth is allowed. Do not transition-wipe every scene.
- A two-part sound identity: family/TV broadcast first; the operator's exact 14.060s impact is the dramatic interruption. Use only 2–3 purposeful original/sourced-cleared SFX (TV tuning/static, impact, tiny retreat cue); record provenance. No generic whoosh on every cut.
- No new pictures, stock, AI art or altered original operator picture.

## TRUST / FAKE-DOOR BANS

No fake Telegram button, fake typing, fake reply, fake CRM, fabricated form control, empty board, pretend booking, invented price, unapproved guarantee, efficacy or safety claim, certification claim, response-time claim, or paperwork joke. Do not cross out «ДОГОВОР», invoices, certificates, pets, labels or CTA. If something looks tappable or selectable, prove that the real underlying action works or remove the affordance.

## DELIVERY AND RELEASE

Private-review master only until soundtrack public-sync/distribution rights are explicitly cleared. Do not post, message customers or publish.

Executive delivers MP4 + web proxy + cover + atlas + copy SRT + storyboard/beat map + source manifest + capture provenance + QA report. No MP3 or large media binaries in Git. Keep render outputs in the job workspace/mission ZIP; commit only sanitized reusable source/docs. See QA-GATES.md.

**No MP4 is expected in this pre-cook commit. The executive agent performs the render.**
