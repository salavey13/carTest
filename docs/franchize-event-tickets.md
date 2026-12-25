# Franchize event tickets (Bike City) — feature guide

Event ticketing for franchize crews, built for the Bike City «НОВОГОДНИЙ РОК»
event (PR #1430). A crew publishes an event, visitors register free of charge
through Telegram, get a QR ticket in their profile, and crew staff check them
in at the door with a scanner page. Cancellation is self-service before the
event starts.

Status: schema + RPCs applied to production (see `supabase/migrations/
20261224090000_franchize_event_tickets.sql` and
`20261224110000_event_ticket_integer_version.sql`), E2E-proven with a
rolled-back production transaction (22/22, worklog Rounds 6–7). The feature
waits on operator input (real occurrence dates/layout) before go-live.

## User flows

**Visitor** — catalog → «События» mode (pill appears only when a published
event exists; `isPublishedEvent()` is the single predicate) → event card →
modal (a11y shell: Escape/scroll-lock/focus) → occurrence dropdown →
optional floor/table picker → «Получить бесплатный билет» → QR lives in the
Telegram profile tray (server-rendered SVG, no client QR library).

**Staff** — `/franchize/[slug]/qr` → the page probes the `staff` action and
renders a friendly denial for anyone outside the crew → Telegram camera QR
popup or manual code entry → instant verdict (`checked_in` / `revoked` /
`unknown`).

**Cancellation** — profile tickets panel → «Отменить регистрацию» →
two-step confirm → ticket becomes `revoked`, seat refunds automatically
(capacity counts only `status<>'revoked'`), QR dies immediately. Re-register
later goes through the reissue path.

## Scanner access policy (agreed with the operator, 2026-12-24)

> Only the **owner / admin / member** of **THAT crew** (the crew that owns
> the event) may scan. Everyone else — including staff of **other** crews —
> is disabled.

The same predicate is enforced at three layers (`contract:
tests/franchize/event-tickets-foundation.spec.ts`):

1. **RPC `franchize_event_checkin` — the security boundary.** Forbidden
   unless `crews.owner_id = actor` for the occurrence's crew, or an active
   `crew_members` row (`membership_status='active'`, role in
   `owner|member|admin`) exists for **that same crew**.
2. **Route `staff` probe (`isStaff`)** — identical predicate, scoped by the
   slug's crew id; drives the scanner page gate (UX only).
3. **Scanner page** — renders «Раздел доступен только команде экипажа» for
   everyone the probe rejects; never treats the gate as the boundary.

A non-staff `scan` call gets `403 «Недостаточно прав: проверка билетов
доступна только команде экипажа»` (logged at info level). Production-proof:
rolled-back E2E scanned with this-crew member (✓ checked_in), other-crew
member (✗ forbidden), invited-but-inactive admin (✗ forbidden), owner (✓).

## Ticket lifecycle and the integer `version`

QR payload = `{id, v: <integer>}`, signed HMAC-SHA256 (`EVENT_TICKET_QR_SECRET`
env), prefixed `EVTKT.`. The checkin RPC compares `v` against the live row
under a row lock — any mismatch answers `revoked`, so stale printed codes
die the moment a ticket is reissued, cancelled or re-issued.

| Action | Actor | Ticket after | version | Audit row |
|---|---|---|---|---|
| register (fresh) | visitor | `ok` | 1 | `issued` |
| register (duplicate) | visitor | unchanged (`existing:true`) | — | — |
| cancel (before `starts_at`) | visitor | `revoked` | +1 | `revoked` |
| register after cancel (reissue) | visitor | `ok` again | +1 | `reissued` |
| check-in at the door | crew staff | `checked_in` | — | `checked_in` |
| scan with stale/wrong `v` | crew staff | refused («revoked») | — | — |

Cancellation after the event has started is refused (RPC raises
`event started` → route `409 «Событие уже началось — обратитесь к команде
экипажа»`) — attendance after doors is staff's call.

## Security model

- Four tables (`franchize_event_occurrences`, `franchize_event_tables`,
  `franchize_event_tickets`, `franchize_event_ticket_audit`) have RLS on and
  all privileges revoked from `public/anon/authenticated`. Browsers never
  touch them; everything goes through the Next route
  `app/api/franchize/events/tickets` (Telegram `initData` auth).
- Three server-only RPCs — `franchize_event_register(uuid,text,uuid,text)`,
  `franchize_event_checkin(uuid,integer,text)`,
  `franchize_event_cancel(uuid,text)` — revoked from everyone, granted to
  `service_role` only.
- Register re-checks published status (`cars.specs.event_status='published'`,
  `booking_enabled`, `starts_at > now()`), capacity and per-table seats
  under `for update` locks; scan validates the HMAC signature
  (`timingSafeEqual`) and the integer payload shape before calling the RPC.
- Cancel is atomic: ownership + ok-status + date guards live inside the RPC
  (the Round 5 route-side check-then-update could report «cancelled» while
  matching 0 rows after a concurrent check-in — fixed in Round 6).
- Every failure path is logged (`logger.warn/info`), nothing silent.

## Route actions (`POST /api/franchize/events/tickets`)

| action | auth | purpose |
|---|---|---|
| `layout` | public | occurrences + tables + remaining seats for a car (batched, 2 queries) |
| `staff` | Telegram | scanner page gate (`isStaff`, crew-scoped by slug) |
| `register` | Telegram | issue/reissue a ticket (capacity + table guards inside RPC) |
| `scan` | Telegram | staff check-in via HMAC-signed QR payload |
| `mine` | Telegram | the visitor's tickets for a crew (+ server-rendered QR SVG) |
| `cancel` | Telegram | self-service cancellation via the atomic RPC |

## Operations runbook

- **Publish an event**: set `cars.specs.event_status='published'` and
  `booking_enabled=true` on the occurrence(s) (route `layout` only lists
  occurrences of the car; `booking_enabled` gates registration). The catalog
  «События» pill/count appears automatically once the predicate is true.
- **Floor layout**: rows in `franchize_event_tables` (x/y in percent,
  seats>0, `enabled`) render as the floor picker; omit them for a
  no-seating event.
- **Capacity**: `franchize_event_occurrences.capacity` (null = unlimited);
  revoked tickets free their seat instantly.
- **Audit**: `franchize_event_ticket_audit` (`issued/reissued/revoked/
  checked_in`, actor + timestamp) — query it to reconcile the door.
- **Migrations**: both files are idempotent and safe to re-run; the
  migrations-count contract is pinned in `tests/franchize/
  iter29-db-types-migrations.spec.ts` (201 as of Round 6).

## Go-live QA checklist (Telegram, real devices)

1. Publish one occurrence (draft stays hidden from the customer grid).
2. Visitor: register via the event modal → ticket + QR in profile.
3. Re-register after cancelling → new QR works, old QR refused at scan.
4. Staff (owner/admin/member of the crew): scan → `checked_in`; second scan
   of the same code → already-checked-in verdict.
5. Non-crew account: scanner page shows the denial; a forced `scan` call
   gets «Недостаточно прав…».
6. Poster renders on the catalog event card (asset chain verified up to the
   public URL in Round 6; the card itself is publish-gated).

## Known limitations / follow-ups

- The scanner page gate is UX, not the boundary — the RPC decides.
- Check-in is one-way in production RPCs (no uncheck); fixing a mistaken
  check-in means a DB-level update by the operator.
- Occurrence dates/layout are placeholders until the operator confirms them.
- UX/adaptability/functionality gaps vs reference ticketing products are
  catalogued with a prioritized backlog in
  `docs/event-ticket-ux-codereview.md`. Round 8 applied the P0s: layout now
  exposes `occurrence.timezone` and every booking date formats with it (U2),
  the selected date is visible without opening the dropdown (U5), a fresh
  ticket deep-links to the profile tray (U4), the scanner answers
  door-readable RU verdicts with Telegram haptics (U3), and the events pill
  caption joined the crew `tabLabels` contract (A1). Still open from the
  backlog: the date badge on the catalog card itself (U1 — needs a
  catalog-loader join), staff door counters (F4), .ics/calendar (F2), bot
  confirmation (F1); palette threading, paid tickets and the waiting list
  are pinned as v2 scope.
