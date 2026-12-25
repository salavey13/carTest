# Event tickets — UX / adaptability / functionality codereview (benchmark round)

Date: 2026-12-24 · Scope: the event-ticketing feature on `pr-events`
(catalog → modal → booking → profile QR → staff scanner → cancel), reviewed
against the DNA of leading ticketing products and the platform we run on.
Method: every "ours" claim below is a verified code fact (file:line); every
"them" claim comes from a source listed at the bottom. Companion docs:
`docs/franchize-event-tickets.md` (how it works), worklog Rounds 1–7 (how it
got there).

## Reference DNA

**Telegram Mini Apps** (our runtime — core.telegram.org/bots/webapps):
mobile-first and responsive; reuse familiar native components; react to the
real-time theme (`themeChanged`, CSS variables) instead of hardcoding colors;
call `ready()` early; respect safe areas; label all inputs and images for
accessibility; use `HapticFeedback.notificationOccurred(success|error|
warning)` for task outcomes; keep flows short.

**DICE** (mobile-first event ticketing, apps.apple.com DICE listing): in-app
entry QR — "just show your code at the door… no PDFs in sight"; tickets live
one tap away at all times; waiting lists on sold-out shows with alerts when
tickets drop; secure friend-to-friend ticket transfer; push reminders and
event updates; upfront, honest pricing.

**Event-page conversion canon** (GEVME best-practices roundup, citing
Eventbrite data): 67% of registrations drop off before completion; visitors
spend ~8 seconds deciding whether an event page is worth it; date, location
and full cost info must sit above the fold; short forms; CTAs at natural
points in the journey; real photos and proof over claims; fast pages.

## Comparison matrix

| DNA pattern | Leaders | Ours | Verdict |
|---|---|---|---|
| Discover → register → QR → door scan → self-cancel core loop | DICE/EB | ✅ complete, server-guarded | parity |
| QR in-app, no PDFs | DICE | ✅ server-rendered SVG in profile | parity |
| Date/time above the fold on the event surface | EB canon | ⚠️ card + modal show no date; first date appears in the booking dropdown | gap U1/U5 |
| Sold-out handling beyond a dead end | DICE waiting list | ⚠️ «event full» terminal | gap F3 |
| Post-registration engagement (reminder/notification) | DICE push | ❌ none | gap F1 |
| Add-to-calendar | EB/DICE | ❌ none | gap F2 |
| Haptic/sonic feedback on outcomes | TG guideline | ❌ none | gap U3 |
| Staff door counter (checked-in / remaining) | industry standard | ❌ scan-only, no stats view | gap F4 |
| Crew-customizable labels/palette everywhere | white-label | ⚠️ events pill label hardcoded; event screens bypass crew palette | gaps A1/A2 |
| Timezone correctness | basic | ⚠️ landing honors `occurrence.timezone`, booking select hardcodes `Europe/Moscow` | gap U2 |
| A11y labels on inputs/images | TG guideline | ✅ picker aria-labels, dialog aria-modal, role=status | parity |
| Trust via guards (published-only, capacity, atomic cancel) | n/a | ✅ stronger than most MVPs | exceeds |

## Usability findings

**U1 — No date visible before the click (P0).** The catalog event card
(`Item.tsx`) renders poster + title only, and `FranchizeEventModal` shows
title/description/booking — the first time a human sees *when* the event is,
is inside the booking `<select>` (`FranchizeEventBooking.tsx:83`). Against
the 8-second rule this is our single biggest conversion risk: a visitor
scanning the catalog cannot answer "is this event for me?".
*Fix: render the next occurrence date on the card badge + a date line in the
modal header (data is already in the layout payload). Effort S.*

**U2 — Timezone inconsistency (P0).** `FranchizeEventBooking.tsx:83`
hardcodes `timeZone: "Europe/Moscow"` while the landing card honors
`occurrence.timezone` (`BikeCityLanding.tsx:153`). Same event, two surfaces,
potentially two different displayed times. *Fix: pass the occurrence
timezone through the `layout` action and format with it, defaulting to the
crew's timezone. Effort S.*

**U3 — Scanner verdicts are raw status keys (P0).** `qr/page.tsx:59` shows
`d.result?.status` verbatim — the door staff reads English `checked_in` /
`revoked`, with no haptic, no ticket context (name/table) and no
already-checked-in nuance. Telegram explicitly ships
`notificationOccurred('success'|'error'|'warning')` for exactly this.
*Fix: map verdicts to RU strings («Билет принят» / «Билет отменён» / «Не
найден»), add haptics on success/error, show table label + occurrence date,
and a distinct "already checked in" state. Effort S/M.*

**U4 — Success sends the user hunting for their ticket (P1).**
`FranchizeEventBooking.tsx:60`: «Билет получен! Откройте профиль, чтобы
показать QR» — the visitor must know where "профиль" is. DICE's DNA is the
opposite: the code is immediately in hand. *Fix: a button deep-linking to
the profile tickets panel, or render the QR inline in the success state. Effort S.*

**U5 — Modal header has no logistics (P1, same fix as U1).** Date + venue +
«Свободно билетов: N» above the booking controls would let a visitor decide
without touching the dropdown.

## Adaptability findings

**A1 — «События» pill label bypasses the customization contract (P1).**
`CrewHeader.tsx:422` hardcodes the label while rent/sale/service/equipment go
through `resolveCrewTabLabels(crew.ui)` (`lib/crew-ui.ts`, DEFAULT_TAB_LABELS
+ per-crew overrides). Every other rail caption is crew-editable; events is
not. *Fix: add `events` to `DEFAULT_TAB_LABELS` and the ui-config parser.
Effort S.*

**A2 — Event screens bypass the crew palette (P2, accepted for MVP).** 6
hardcoded `orange-*` classes across booking/picker/modal/scanner, 0 uses of
`crewPaletteForSurface`/`withAlpha` (the rest of the catalog is
palette-driven). Fine while Bike City is the only events crew — a
white-label crew would get Bike City colors on its event flow. Telegram's
guidance to react to theme colors reinforces the direction. *Decision: keep
for MVP, revisit when a second crew runs events; thread palette props then.
Effort M.*

**A3 — Free-only flow (P2, roadmap decision).** `ticket_price_rub` exists in
the data model (landing renders it) but the register RPC and booking UI have
no price path. Paid tickets need checkout wiring before any paid event is
planned. *Pin: explicit v2 scope, not an accident.*

**A4 — Multi-crew scan UX (P3).** The RPC boundary is the *ticket's* crew
(correct), so a staff member pointing their scanner at another crew's ticket
gets the generic rights message. Harmless security-wise; at a multi-crew
venue the message could name the ticket's crew for clarity. Effort S.

## Functionality findings

**F1 — No post-registration touchpoint (P1).** Registration ends in the
session; there is no bot `sendMessage` follow-up (verified: none in the
route). DICE's reminder DNA and the conversion canon both treat the
confirmation as re-engagement real estate. *Fix: bot message with event
date/time + ticket link; cheapest retention lever we have. Effort M.*

**F2 — No add-to-calendar (P1).** An `.ics` response (or Google Calendar
deep-link) from the ticket panel is a few lines and is table-stakes for
every reference product. Effort S.

**F3 — Sold-out is a dead end (P2).** Capacity-full registration returns
«event full» with no waiting list. DICE turns sold-out into capture (waitlist
+ alert). *v2 candidate; needs a notify channel first (F1).*

**F4 — Staff have no door dashboard (P1).** The scanner answers per-ticket
but nobody sees "37 checked in of 80, 43 to go" — the audit table has the
data, the page has no stats view. *Fix: a small `stats` action +
per-occurrence counters on the scanner page. Effort S/M.*

**F5 — No ticket transfer (P3).** DICE's friend-transfer is a growth loop;
out of scope until the core loop has real usage.

## What already matches (and beats) the reference DNA

Mobile-first Mini App with a11y labels (Telegram's own checklist); QR
in-app instead of PDFs (DICE parity); two-step self-cancel with instant seat
refund; floor picker with live sold-out states; server-guarded published-only
flow with atomic RPCs — a trust posture most event MVPs never ship; the
scanner's UX gate so customers never see a broken scanner.

## Prioritized backlog

| P | Item | Effort |
|---|---|---|
| P0 | U1/U5 date on card + modal header | S |
| P0 | U2 timezone consistency via layout payload | S |
| P0 | U3 scanner verdict copy + haptics + context | S/M |
| P1 | U4 deep-link/inline QR after registration | S |
| P1 | F4 staff door counters (`stats` action) | S/M |
| P1 | F2 add-to-calendar (.ics) | S |
| P1 | F1 bot confirmation/reminder message | M |
| P1 | A1 `events` label into tabLabels contract | S |
| P2 | A2 palette threading for event screens | M |
| P2 | A3 paid-ticket checkout path | M |
| P2 | F3 waiting list on sold-out | M |
| P3 | F5 ticket transfer · A4 multi-crew scan copy | M |

Sources: core.telegram.org/bots/webapps (Telegram Mini Apps design
guidelines) · apps.apple.com/us/app/dice-live-shows/id898358948 (DICE
product DNA) · gevme.com best-practices for high-converting event websites
(Eventbrite-cited conversion stats).
