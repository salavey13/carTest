# SOURCE COMPLIANCE — bike-city-new-year (private review only)

Snapshot date: 2026-12-30 · contract: EXECUTION-CONTRACT.json @ aa1abe6 · status: **PRIVATE CREATIVE REVIEW, public release blocked pending rights + approval**

## Event facts (fresh Supabase snapshot, `cars` table)

| field | value | verified | shown in reel |
| --- | --- | --- | --- |
| id | `bike-city-new-year-rock` | yes (REST fetch) | QR deep-link param |
| title | НОВОГОДНИЙ РОК · BIKE CITY | yes | endcard kicker |
| location | Большая Покровская, 20, Нижний Новгород | yes | endcard facts |
| event_status | published | yes | (precondition) |
| ticket_price_rub | 0 → «Вход свободный» | yes | endcard fact |
| booking_enabled | true → «Бронь столов открыта» | yes | endcard fact |
| occurrences | **none in specs** | yes (absence verified) | **date/time/programme OMITTED** |

`omitUnverified: [date, time, price, programme]` — price IS verified (0, free)
so the free-entry claim is claimable; date/time/programme have no authoritative
values anywhere in the snapshot and are omitted everywhere in the reel.
No tickets/registration promise anywhere (brief rule).
The rejected generated poster (invented date/time/programme) was not used, not
cropped, not referenced.

## Destinations (probed live 2026-12-30)

- Primary QR: `https://v0-car-test.vercel.app/franchize/bike-city?mode=events&vehicle=bike-city-new-year-rock` — HTTP 200, same pattern as the landing's own event-card href (`BikeCityLanding.tsx`).
- Fallback canonical `/bike-city` — HTTP 200.
- QR payload in the final MP4 decodes byte-exact to the primary URL (pyzbar @ 19.2s).
- Display URL under QR shows the short path of the same domain; display and QR destination agree.
- Crew contact line uses the landing's own Telegram entry `t.me/oneBikePlsBot/bikecity` (verified from BikeCityLanding.tsx source; Bike City contact NOT assumed to be @djorudjov per handoff).

## Media provenance

- `hero.webp` d33cc22a…, `stage.webp` ff8dd15b…, `bar.webp` 3bf04558…, `crowd.webp` 7bf3185a…, `bike-city-logo.png` 6743f9fc… — re-fetched fresh (requireFreshSnapshot) from crew media base `carpix/bike-city`. Source references, not proof of actual-event photography; used as demo representation only, no implied venue endorsement. Logo not placed in the reel (extra guard).
- `intro-stage.webp` b51d08a0… — master precook plate; sha matches precook manifest byte-exact → durable, committed in `assets/`.
- `mid-stage-v2.webp` 47730a6f… — deterministic 1080×1920 plate built by `build_bikecity_ny.py` lineage from the boss-attached authentic stage photo (941×1672, cb49e1b2…): exact-9:16 crop, contrast 1.04, red-black scrim y≥1020. Contract placeholder sha 7e1f56fa… refers to master's unreleased v2 file (repositoryUploaded: false); byte-exact match impossible — documented deviation, built-sha recorded here and in checksums.txt.

## Audio

Big Dawgs (Hanumankind ft. Kalmi), sha256 15ef1c57… — identical hash to mission 20261231-winter-irbis-reel-b master → beat-grid cache reused per handoff; window 24.500–47.053 trimmed ONCE, continuous, no restarts/splices, −14 LUFS linear two-pass, 0.9s tail fade. **Commercial track, rights NOT verified for public distribution → private review only** (contract `audio.publicRightsVerified: false` respected; no audio committed to the repo).

## Public release gate (open blockers)

1. Music rights clearance for public distribution.
2. Boss approval of the creative + of using the attached stage photo publicly.
3. Event date/time publication by the venue (until then the reel stays dateless by design).

## v2 addendum (boss review, 2026-12-30)

- **Destination change**: QR payload + on-screen caption = `https://t.me/oneBikePlsBot/bikecity` (the crew's own web app deep link from BikeCityLanding.tsx; probed HTTP 200). Previous site deep link (`v0-car-test.vercel.app/franchize/bike-city?...`) demoted to documented fallback only. QR decodes byte-exact (pyzbar @19.2s of final MP4).
- **Official poster**: `carpix/bike-city/image_13.jpg` (471×836) — «BIKE CITY / НОВЫЙ ГОД РОК-НОЧЬ / 01.01.2027». Deterministic 1080×1917 LANCZOS+unsharp upscale at `work/bikecity-fresh/poster-1080.png` (sha in assets.json). Used as: s7 pull-back scene, DATE reveal card content source, endcard headline-art band. The printed date 01.01.2027 is the ONLY date claim in the reel; Supabase snapshot still has no occurrences → master GPT must sync the calendar (structured source still missing).
- **Roster dedupe**: stage/crowd/bar each used once; boss-attached stage photo promoted to a full-bleed scene (s4) besides the mid plate derived from it (stylized graphic card — visually distinct treatment); hero used once (s6 macro); poster used as the reveal object (s7 + endcard art band = intentional bookend). QA gate asserts 9/9 unique scene backgrounds.
- **Fact chips** (lower third) rotate ONLY verified claims from the fresh snapshot + poster date; upper-third teasers are creative hooks with zero fact content.
- **Snow**: engine overlay, no asset provenance implications.
