---
name: event-floor-layout
description: Convert natural-language event seating requests into mobile-first event floor metadata and verified inventory proposals.
---

# Event floor layout

Use when creating or adjusting event seating, including requests such as «сцена сверху, два VIP у сцены, столы в партере, бар внизу».

## Workflow
1. Inspect event `public.cars` (`type='event'`), existing specs, occurrence IDs and authoritative table inventory. Never guess IDs or assume labels are unique.
2. Translate the brief into a draft: zones, stage, shapes, positions, capacities if supplied. Mark every invented detail as an assumption; do not imply confirmed inventory or availability.
3. For visual adjustments only, merge into `cars.specs.event_floor`; preserve unrelated specs and occurrence overrides. Use existing table UUIDs first, exact unique labels second. Metadata cannot create tables or change seats. If no occurrence or inventory exists, present the plan as a concept; do not enable booking or invent bookable inventory. When the user has supplied real capacity and table details, use the authorized workflow to create inventory and read it back; do not require manual creation from scratch. If capacity is unknown, keep booking disabled and request only the missing operational fact.
4. For approved inventory creation, inspect the existing event workflow and constraints, use its authorized creation path, then read back exact IDs, labels, capacities and coordinates. Never delete or overwrite existing inventory as a shortcut.
5. Render mobile first (320, 375, 390 px), then desktop. Check 44px targets, overlap, long labels, full/selected contrast, keyboard focus, screen-reader names and the list fallback. Adjust positions for real geometry; do not rely on arbitrary edge clamping to solve overlap.
6. Report assumptions, event status, booking state, changed fields, exact verification and any unverified browser behavior.

## Metadata contract
`cars.specs.event_floor`:
```json
{
  "title": "Где будем?",
  "subtitle": "Выберите столик на схеме или в списке",
  "stage": {"label":"СЦЕНА","x":50,"y":12,"width":54},
  "tables": {
    "VIP 1": {"shape":"long","rotation":0,"zone":"У сцены","x":28,"y":38},
    "T1": {"shape":"round","zone":"Партер","x":25,"y":63}
  },
  "occurrences": {"<real occurrence UUID>": {"stage":false,"tables":{}}}
}
```
Shapes: `round`, `square`, `long`; rotation -180..180; x/y percentages 0..100; stage false hides it. Stage width 15..80. Use short labels and readable zones. Overrides replace matching table styles rather than deep-merging; repeat retained fields. `demo: true` is a documentation convention only unless the UI explicitly implements it; do not rely on it as a booking safeguard. Booking state and real inventory remain authoritative.

## Copyable request template
«Собери схему зала для [событие, дата, площадка]. Сцена: [где]. Зоны: [список]. Столы: [количество, форма, места, расположение]. Бар/вход: [где]. Что неизвестно: [список]. Сделай мобильную схему, не придумывай реальные ID или наличие мест, покажи допущения и сначала согласуй реальную вместимость».

## Gold-standard fixture
Bike City New Year Rock (`bike-city-new-year-rock`): conceptual stage at top; two long VIP tables; three round parter tables; long bar at bottom. The event metadata can demonstrate composition, but without an occurrence and authoritative inventory the booking picker cannot render actual selectable tables. Keep concept clearly labelled, booking disabled, and verify the live route independently.


## Product implementation notes
- Public picker: `app/franchize/components/EventFloorPicker.tsx`. Keep the floor legible at 320–390px first; use a portrait plan on phones and a wider plan at desktop breakpoints. Keep table touch targets at least 44px and retain the selectable list alternative.
- Reusable prompt-copy control: `app/franchize/components/RequestForLayoutCreation.tsx`. It builds the exact `requestForLayoutCreation` text from event title, description, venue and current layout, then copies it. Place it only in an authenticated event-management/editor surface, never in the public booking dialog. Pass real event context; don't expose internal agent instructions to ordinary attendees.
- Landing copy for Bike City lives in `app/franchize/[slug]/landing/BikeCityLanding.tsx`. Keep public copy atmospheric but factual; do not promise confirmed reservations, ticket availability, live music, opening hours or event details unless backed by the event data.
- A published catalogue event without a real future occurrence may not appear in the landing's upcoming-events section. Use an explicitly supplied date immediately; never invent one merely to force a card into view.
- After visual changes, run the focused floor-config and event-ticket tests, then inspect the real rendered route at 320px, 375px, 390px and desktop. If browser tooling is unavailable, state that explicitly; source review is not visual QA.

## Agent capability contract v1
Read `docs/agent-capability-contract.md`. Discover capabilities at GET /api/franchize/events/agent. For authorized event inspection/configuration use fresh Telegram initData and the authenticated agent endpoint. Visual floor configuration must preserve unrelated specs, occurrence overrides and demo state. The endpoint does not create inventory, enable booking or publish events.

## Agent-first event creation
1. Inspect crew, catalogue and existing occurrences to avoid duplicates.
2. Call the authenticated agent API create_draft with a stable request UUID, crew slug, title, description and HTTPS image URL. It creates a free crew-scoped draft (type=event, daily_price=0).
3. Call create_occurrence with explicit ISO timestamp including offset, IANA timezone and stable request UUID. Do not invent capacity, end time or venue details.
4. Configure the floor through the agent contract. Keep conceptual layouts labelled until real inventory exists.
5. When the user supplies table counts and capacities, call create_table for each explicit table with stable request UUID, label, seats and x/y. Verify IDs, labels, seats and coordinates through read. Never infer seats from the visual plan.
6. Read back the full event state; enable free booking only after real capacity/inventory and a successful application-level verification.
7. Paid tickets are postponed. Never enable or imply paid checkout.

Bike City New Year gold-standard reference: 1 January 2027, 00:00 Europe/Moscow, free entry, published catalogue event, conceptual floor, booking disabled until real capacity and inventory are supplied.
