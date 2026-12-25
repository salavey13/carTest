# Event ticketing hardening — review ledger and iteration log

Branch: `codex/event-ticket-hardening` (cut from current `main` after the Bike City feature was merged).
Scope: shared franchize event ticket lifecycle, public availability, booking UX, profile, scanner, database, operational safety.
Status: active; do not mark production-ready until the P0/P1 behavioral checks below pass.

## Review baseline

The previous implementation/review history is preserved in:
- `docs/event-ticket-foundation-worklog.md` — nine implementation rounds and verification history.
- `docs/event-ticket-ux-codereview.md` — UX/adaptability/functionality benchmark.

This ledger supersedes stale TODO statements in the earlier handoff where later rounds already resolved them. It does not rewrite historical entries.

## Findings ledger

| ID | Priority | Finding | Current status | Acceptance criteria |
|---|---|---|---|---|
| H01 | P1 | Availability/statistics read ticket rows and aggregate in JS; PostgREST row caps can silently undercount | OPEN — verify exact current query path | Counts computed in PostgreSQL without row truncation; tests cover >1,000 active tickets |
| H02 | P1 | Public layout action uses service-role reads including attendee-level ticket rows | OPEN — verify current route | Public response exposes only published event layout + aggregate availability; no attendee records read/returned; bounded query and abuse controls |
| H03 | P1 | Telegram confirmation is coupled to registration HTTP response | PARTIAL — Round 9 added best-effort sendMessage; still synchronous | Registration response is independent of Telegram latency; durable/retryable outbox or explicitly justified async mechanism; no duplicate notifications |
| H04 | P1 | Event modal lacks focus trap and focus restoration; backdrop behavior unspecified | OPEN — verify current shared dialog primitives | Keyboard focus remains in dialog; Escape/backdrop behavior intentional; focus restored to opener; automated a11y test |
| H05 | P1 | Scanner crew context not explicitly bound to scan request; ticket-crew authorization exists in DB | OPEN — verify current route/RPC | Active slug/crew is passed to scan and must match ticket occurrence crew; multi-crew actor cannot scan from wrong crew context |
| H06 | P1 | Staff role vocabulary duplicated between route and database RPC | OPEN — assess drift | Database remains authoritative; shared role contract and tests assert route/RPC/page policy parity |
| H07 | P1 | Behavioral integration/concurrency tests insufficient; source-string pins are not proof | OPEN | Separate-connection concurrent tests for capacity/table last-seat races, cancel-vs-checkin, reissue-vs-old-QR, cross-crew scan, row-count >1k |
| H08 | P2 | QR scanner accepts unbounded input / insufficient canonical payload validation | OPEN — verify current parser | Strict max length and canonical base64url/segment/signature/type validation before crypto/DB work |
| H09 | P2 | Random stored token_hash may not participate in QR verification | OPEN — verify all consumers and schema | Either demonstrate security purpose with tests or remove safely via migration after proving no consumers; don't remove speculatively |
| H10 | P2 | Timezone fallback defaults to Europe/Moscow instead of crew timezone | PARTIAL — occurrence timezone is used; fallback still needs review | Occurrence → crew timezone → documented platform fallback, same resolver across all surfaces |
| H11 | P2 | Migration reproducibility and production/schema parity not demonstrated | OPEN | Fresh local DB migration replay + schema/function privilege comparison against production; document exact commands/results |
| H12 | P2 | Availability endpoint lacks explicit query bounds/rate limiting/cache policy | OPEN | Bounded occurrences/tables and reasonable request throttling/cache; public response safe under repeated requests |
| H13 | P2 | Ticket stats must remain accurate and staff-only | PARTIAL — Round 9 added staff-gated stats action | SQL aggregate/counts; current-crew scoping; no stats leakage; counters tested against seeded high volume |
| H14 | P1 | Duplicate scan / already-checked-in UX must be distinct from first successful scan | PARTIAL — Round 8 maps core status keys, inspect exact duplicate status behavior | Second scan is clearly warning, not green success; staff sees ticket/table/date context when available |
| H15 | P2 | Event-specific hardcoded palette/classes reduce white-label adaptability | DEFERRED only if explicitly documented as single-crew MVP | Either thread crew palette + Telegram theme tokens or record accepted limitation and trigger condition (second event crew) |
| H16 | P2 | Paid-ticket field exists but checkout/settlement is not implemented | OUT OF SCOPE v1 | Free-only registration is explicit and paid event publication is blocked/rejected until payment integration exists |
| H17 | P2 | Waiting list missing for sold-out events | OUT OF SCOPE v1 / v2 | Documented product decision; no misleading waitlist affordance |
| H18 | P3 | Ticket transfer missing | OUT OF SCOPE v1 / v2 | Documented product decision; transfer cannot be implied in UI |
| H19 | P2 | Public catalogue card date, timezone consistency, immediate profile QR link, events label, staff counters, Telegram confirmation | MOSTLY CLOSED in Rounds 8–9; re-verify on merged main | Current code and tests match the worklog; do not duplicate work if already landed |
| H20 | P2 | QR hash/token design may be redundant and confusing | OPEN (same technical question as H09; consolidate before implementation) | One documented credential model; no dead security fields |

## Priority rules

1. Correctness/security findings first: H01, H02, H04–H08, H13, H14.
2. Remove latency coupling and establish durable notification delivery: H03.
3. Reproducibility and timezone correctness: H10–H12.
4. White-label and product-scope decisions: H15–H18.

Do not weaken the existing database row locks, capacity checks, integer ticket versioning, atomic cancellation, published-event guards, RLS/revokes, or server-side staff authorization.

## Required behavioral test matrix

- First registration issues exactly one ticket.
- Duplicate registration is idempotent and does not send duplicate confirmation.
- Concurrent users competing for the final event seat: exactly one succeeds.
- Concurrent users competing for the final table seat: exactly one succeeds.
- Cancellation racing check-in: exactly one valid transition wins; audit agrees with final state.
- Reissue invalidates every older QR version.
- Cross-crew scan is rejected even when scanner actor belongs to both crews but opened the wrong crew's scanner.
- Inactive member and unrelated user cannot scan.
- Duplicate scan returns an explicit already-used result.
- Public layout excludes drafts and never returns user identifiers or ticket-level rows.
- Availability/statistics remain exact above 1,000 tickets.
- Malformed, oversized, non-canonical and invalid-signature QR payloads are rejected before database access.
- Telegram notification timeout/failure cannot delay or undo ticket issuance; retries do not duplicate messages.
- Cancellation after event start and cancellation after check-in are rejected atomically.
- Fresh database migration replay produces the expected schema, function signatures, grants and RLS posture.

## Iteration log

### Round 0 — 2026-12-25 — review ledger created

- Confirmed the feature is merged to `main`; created this hardening branch from current `main`.
- Read the prior nine-round worklog and UX review. Several earlier review findings are already fixed by Rounds 8–9: timezone now comes from the occurrence, date is shown in booking and catalog cards, profile QR link is immediate, scanner verdicts/haptics exist, events label is configurable, staff counters and Telegram confirmation were added.
- Those changes are treated as existing work, not reimplemented. Their remaining edge cases are captured above.
- Next: inspect the merged source and SQL against H01–H20, then implement the first bounded correctness batch. Every round must append changed files, tests actually run, CI/deployment status, unresolved issues and exact next steps here.

### Round template

#### Round N — YYYY-MM-DD — short title

**Findings addressed:** Hxx, Hyy.

**Changes:**
- ...

**Verification actually performed:**
- ...

**Not verified / blocked:**
- ...

**Remaining:**
- ...
