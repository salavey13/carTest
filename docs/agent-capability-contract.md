# Agent-facing event capability contract v1

## Principle
The customer brings their own agent. The platform exposes explicit, authorized capabilities; a prompt is not an authorization boundary.

## Discovery
GET /api/franchize/events/agent

Returns versioned capability metadata. No secrets or customer data.

## Authenticated actions
POST /api/franchize/events/agent

Authentication: fresh Telegram initData. Authorization: active owner/admin/co_owner of the event crew. The server verifies both; callers cannot select an actor ID.

### read
Input:
{ "action": "read", "carId": "<event id>", "initData": "<fresh Telegram initData>" }

Returns event specs, occurrences and table inventory for the authorized crew. No ticket-holder data.

### configure_floor
Input:
{ "action": "configure_floor", "carId": "<event id>", "initData": "<fresh Telegram initData>", "event_floor": { "title": "...", "subtitle": "...", "stage": {"label":"СЦЕНА","x":50,"y":12,"width":54}, "tables": {"VIP 1":{"shape":"long","x":28,"y":38,"zone":"У сцены"}} } }

Effects: updates visual floor metadata only. Preserves unrelated specs, occurrence overrides and concept/demo state. Does not create inventory, set capacity, enable booking, publish, issue tickets or change payment state.

## Event creation workflow for agents
1. Inspect crew and existing event records; avoid duplicates.
2. Use the existing authorized event catalogue creation flow (CarSubmissionForm / crew tooling), with type=event, daily_price=0, explicit title, description, image, crew and draft status.
3. Create an occurrence only from user-provided date/time and timezone. Never guess capacity or end time.
4. Configure the visual floor through configure_floor.
5. Link real inventory only when capacity and table details are explicitly provided.
6. Read back the event, occurrence, inventory and floor.
7. Enable free booking only after the event owner has supplied real capacity/inventory and the application path has been verified.
8. Paid ticketing is postponed. Do not set ticket_price_rub > 0 or represent paid checkout as available.

## Bike City New Year reference
Event: bike-city-new-year-rock
Occurrence: 2027-01-01 00:00 Europe/Moscow (2026-12-31T21:00:00Z)
Price: 0
Floor: conceptual until real venue capacity/tables are supplied.
Booking remains disabled until operational inventory is confirmed.

## Audit
Every successful floor write emits structured application logging with actor, crew, event and action, without initData or attendee data. Durable cross-system audit storage remains a future enhancement.

## Errors
400 invalid request/action/floor
401 invalid or stale Telegram auth
403 unauthorized crew actor
404 event not found
503 authorization/data/update unavailable

## Security boundaries
- Never expose service-role credentials to agents or browsers.
- Never accept actor IDs supplied by callers.
- Do not use prompt instructions as permission enforcement.
- Do not infer inventory from visual metadata.
- No paid booking, refunds or settlement in v1.
