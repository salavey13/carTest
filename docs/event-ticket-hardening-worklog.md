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
| H01 | P1 | Availability/statistics read ticket rows and aggregate in JS; PostgREST row caps can silently undercount | FIXED in Round 1 — bounded PostgreSQL aggregate RPCs; rollback probe with 1,001 tickets | Counts computed in PostgreSQL without row truncation; tests cover >1,000 active tickets |
| H02 | P1 | Public layout action uses service-role reads including attendee-level ticket rows | FIXED in Round 1 — public aggregate RPC returns no attendee-level rows or identifiers | Public response exposes only published event layout + aggregate availability; no attendee records read/returned; bounded query and abuse controls |
| H03 | P1 | Telegram confirmation is coupled to registration HTTP response | IMPLEMENTED — transactional outbox + lease-fenced worker; production schedule paused until worker deploy | Registration response is independent of Telegram latency; durable/retryable outbox or explicitly justified async mechanism; no duplicate notifications |
| H04 | P1 | Event modal lacks focus trap and focus restoration; backdrop behavior unspecified | FIXED in Round 2 | Keyboard focus remains in dialog; Escape/backdrop behavior intentional; focus restored to opener; automated a11y test |
| H05 | P1 | Scanner crew context not explicitly bound to scan request; ticket-crew authorization exists in DB | FIXED in Round 1 | Active slug/crew is passed to scan and must match ticket occurrence crew; multi-crew actor cannot scan from wrong crew context |
| H06 | P1 | Staff role vocabulary duplicated between route and database RPC | PARTIAL — shared TS role contract; SQL remains intentionally duplicated and pinned by tests | Database remains authoritative; shared role contract and tests assert route/RPC/page policy parity |
| H07 | P1 | Behavioral integration/concurrency tests insufficient; source-string pins are not proof | PARTIAL — production two-request cancel-vs-check-in race passed; last-seat/table and QR-reissue races remain | Separate-connection concurrent tests for capacity/table last-seat races, cancel-vs-checkin, reissue-vs-old-QR, cross-crew scan, row-count >1k |
| H08 | P2 | QR scanner accepts unbounded input / insufficient canonical payload validation | FIXED in Round 1 | Strict max length and canonical base64url/segment/signature/type validation before crypto/DB work |
| H09 | P2 | Random stored token_hash may not participate in QR verification | FIXED in Round 1 — column removed after consumer search | Either demonstrate security purpose with tests or remove safely via migration after proving no consumers; don't remove speculatively |
| H10 | P2 | Timezone fallback defaults to Europe/Moscow instead of crew timezone | FIXED in Round 7 — custom Bike City landing now consumes the resolved item timezone | Occurrence → crew timezone → documented platform fallback, same resolver across all surfaces |
| H11 | P2 | Migration reproducibility and production/schema parity not demonstrated | PARTIAL — latest two migration filenames now match production versions; original foundation version mismatch and clean replay remain open | Fresh local DB migration replay + schema/function privilege comparison against production; document exact commands/results |
| H12 | P2 | Availability endpoint lacks explicit query bounds/rate limiting/cache policy | FIXED in Round 13 — bounded aggregate query, 15s edge cache, 120/min client + 30/min event DB limiter | Bounded occurrences/tables and reasonable request throttling/cache; public response safe under repeated requests |
| H13 | P2 | Ticket stats must remain accurate and staff-only | FIXED in Round 1 — staff-gated PostgreSQL aggregate RPC | SQL aggregate/counts; current-crew scoping; no stats leakage; counters tested against seeded high volume |
| H14 | P1 | Duplicate scan / already-checked-in UX must be distinct from first successful scan | FIXED in Round 1 — DB returns already_checked_in; scanner renders warning haptic/state | Second scan is clearly warning, not green success; staff sees ticket/table/date context when available |
| H15 | P2 | Event-specific hardcoded palette/classes reduce white-label adaptability | FIXED in Round 6 — modal, booking controls and floor picker consume crew CSS tokens | Either thread crew palette + Telegram theme tokens or record accepted limitation and trigger condition (second event crew) |
| H16 | P2 | Paid-ticket field exists but checkout/settlement is not implemented | FIXED as a guard — paid events are not bookable until payment integration exists | Free-only registration is explicit and paid event publication is blocked/rejected until payment integration exists |
| H17 | P2 | Waiting list missing for sold-out events | OUT OF SCOPE v1 / v2 | Documented product decision; no misleading waitlist affordance |
| H18 | P3 | Ticket transfer missing | OUT OF SCOPE v1 / v2 | Documented product decision; transfer cannot be implied in UI |
| H19 | P2 | Public catalogue card date, timezone consistency, immediate profile QR link, events label, staff counters, Telegram confirmation | MOSTLY CLOSED in Rounds 8–9; re-verify on merged main | Current code and tests match the worklog; do not duplicate work if already landed |
| H20 | P2 | QR hash/token design may be redundant and confusing | FIXED with H09 in Round 1 | One documented credential model; no dead security fields |
| H21 | P0 (adjacent platform) | 49 tables in exposed public schema reported with RLS disabled | OPEN — separate security workstream | Table-by-table RLS and least-privilege policy audit; do not blanket-enable without policies |
| H22 | P1 (adjacent platform) | Existing cron command text contains hardcoded authorization credential(s) | OPEN — separate secret rotation/cleanup | Rotate exposed credentials; move secrets to Vault/managed env; no plaintext in cron.job.command |
| H23 | P1 | Ticket POST handler defined Telegram initData validator but did not invoke it before protected actions; `user` was referenced without a local authenticated value | FIXED in Round 11 — public layout remains anonymous; every other POST action validates fresh body `initData` before staff/ticket operations | Unauthenticated/stale requests receive 401 before staff, stats, register, scan, mine or cancel logic; contract test pins ordering and error response |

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


### Round 1 — 2026-12-25 — database aggregation, crew-bound scanning, parser hardening

**Findings addressed:** H01, H02, H05, H08, H09/H20, H13, H14; H10 partially.

**Production discovery (important):**
- The merged route selected `franchize_event_occurrences.timezone`, but production did not have that column. Both layout and stats could fail with PostgREST column-not-found errors. Added the nullable column via migration `20261225111543_event_occurrence_timezone`; verified it exists.
- Production migration history initially contained the event foundation/check-in versions `20261224071120` and `20261224071239`; the integer-version DDL existed in live schema but was not represented by the two original migration entries. This remains part of H11 reconciliation.
- Production event tables had zero rows at inspection time. The New Year event remained draft and registration disabled.

**Changes:**
- Added `franchize_event_public_layout`: published-only, max 20 future occurrences, table layout plus availability counts computed inside PostgreSQL. The public route no longer reads ticket rows or attendee-level fields.
- Added `franchize_event_staff_stats`: crew-scoped staff counters aggregated in PostgreSQL; route checks staff before calling it.
- Replaced route-side layout/stats row scans with the aggregate RPCs.
- Added active-ticket partial indexes for occurrence and table counts, plus occurrence lookup indexes.
- Added required `p_expected_crew` to the new check-in RPC. The scanner sends its active slug; the RPC rejects a ticket belonging to another crew before authorizing/checking it in.
- Duplicate scans now return `already_checked_in`; wrong-crew scans return `wrong_crew`; scanner UI displays distinct warning/error verdicts.
- QR parser rejects payloads over 512 characters, malformed segment counts, non-canonical base64url, invalid signature alphabet/length, non-object JSON, invalid UUIDs and non-positive/non-safe integer versions before DB access.
- Removed `token_hash` and the unused random hash from the new registration path. Confirmed no application consumer used the field; it was only written by the old RPC. The signed QR remains HMAC + ticket UUID + integer version.
- Added temporary old-signature RPC wrappers so the currently deployed main-branch route remains compatible until this hardening branch is deployed. Remove wrappers in a later migration after deployment.
- Added/updated source contract tests for the new route and migration contracts.

**Production migrations applied and verified:**
- `event_occurrence_timezone` → `20261225111543`
- `event_ticket_hardening_round_1` → `20261225111624`
- `event_ticket_hardening_compatibility` → `20261225111725`
- `event_ticket_query_indexes` → `20261225111930`
- Verified new and compatibility RPC signatures exist; `token_hash` is absent; timezone exists; public layout RPC is executable by `service_role` and not by `anon`.
- Verified a draft event returns an empty public layout and a crew with no events returns empty stats.
- Ran a rollback-only production SQL integration probe with 1,001 synthetic active tickets: public layout returned exactly 99 remaining from capacity 1,100, and staff stats returned exactly 1,001 issued. Transaction rolled back; no fixture rows retained.

**Not verified / blocked:**
- No browser/Telegram end-to-end scan was run.
- No separate-connection concurrency race tests have run yet.
- No CI run has been triggered yet.
- Existing main deployment still uses compatibility wrappers until this branch is merged/deployed.
- Timezone fallback is now occurrence → crew metadata `metadata.franchize.timezone` → `Europe/Moscow` in aggregate RPCs. The profile/notification/catalogue paths still need to share the same resolver (H10).
- Notification still calls Telegram synchronously (best-effort) after issuance; H03 remains open.
- Modal focus trap/restoration, staff-role contract consolidation, rate limiting, full migration-history parity and concurrency tests remain open.

**Remaining next:**
- Fix H04 focus trap/focus restoration.
- Move Telegram confirmation to a durable asynchronous outbox.
- Finish timezone resolver consistency across profile, confirmation and catalogue.
- Add true DB integration/concurrency tests and migration replay verification.
- Then address remaining adaptability/product-scope items.


### Round 2 — 2026-12-25 — modal accessibility and timezone/role consistency

**Findings addressed:** H04, H06 (application layer), H10 (remaining shared surfaces).

**Changes:**
- Event modal now traps keyboard focus, handles Escape, closes on backdrop click, restores focus to the opener, uses a generated title id with `aria-labelledby`, and locks/restores body scrolling.
- Added a shared application role contract at `app/franchize/lib/event-ticket-permissions.ts`; the route no longer owns a second inline allow-list. The database remains authoritative and keeps its allow-list in SQL; the contract spec pins both to prevent drift.
- Added IANA timezone validation and crew metadata fallback (`metadata.franchize.timezone`) to ticket profile and Telegram confirmation paths.
- Catalogue event-card date hydration now uses the same crew metadata timezone fallback instead of falling directly to Moscow when the occurrence timezone is null.
- Added contract pins for focus trap/restoration, shared role vocabulary and catalogue timezone fallback.

**Verification:**
- The first CI attempt on the initial PR head completed ESLint successfully, then was cancelled while Vitest was running because subsequent commits updated the PR. A fresh run on the latest head is still required.
- No browser keyboard/screen-reader test has been run yet.
- Production DB timezone column and aggregate functions remain verified from Round 1.

**Still open:**
- H03 durable asynchronous notification outbox (current Telegram sendMessage is still awaited in the registration request).
- H07 true multi-connection concurrency suite and full browser E2E.
- H11 migration-history parity/replay.
- H12 route throttling; occurrence/stats query limits exist, but no rate limiter.
- H10 Bike City bespoke landing fallback needs a final review.
- H15–H18 product decisions and H17/H18 v2 scope remain unchanged.

**Adjacent platform security findings (not silently folded into this feature patch):**
- Supabase project inspection reported 49 tables in the exposed `public` schema with RLS disabled. This is a critical, broader platform exposure. I did not auto-enable RLS because doing so without table-specific policies can break legitimate app flows; it needs a separate table-by-table policy audit.
- Supabase cron inspection exposed an active scheduled command containing a hardcoded authorization credential, plus old inactive command text with credentials. I did not reproduce or alter those jobs during the event review. Rotate the exposed credential(s) and move secrets out of cron command text into Vault/managed environment configuration in a separate security cleanup.


### Round 3 — 2026-12-25 — durable asynchronous Telegram confirmation

**Findings addressed:** H03.

**Changes:**
- Added `franchize_event_ticket_notification_outbox` with ticket-version idempotency, retry state, lease expiry and terminal `failed/discarded` states.
- New registration RPC signature accepts `p_enqueue_notification`; the new API route enqueues in the same transaction as ticket issuance. Existing active-ticket replays do not enqueue duplicates; reissues create a new version/job.
- Added service-role-only claim/complete/fail RPCs. Claim uses `FOR UPDATE SKIP LOCKED`, recovers expired processing leases, discards jobs for revoked/stale ticket versions, and returns only the fields needed for delivery.
- Added a server-only Vercel worker at `/api/cron/event-ticket-notifications`, authenticated by `CRON_SECRET`. It sends Telegram confirmations outside the booking request and applies bounded exponential retries (honoring Telegram retry_after).
- Added Supabase pg_cron + pg_net schedule using the secret from Vault at execution time; the stored cron command contains a Vault reference, not the credential.
- Removed synchronous Telegram `sendMessage` from the registration request. Registration now returns independently of Telegram latency.
- Retained legacy RPC compatibility: the old deployed route uses the legacy wrapper and its existing best-effort message until the new route is deployed; it does not enqueue a duplicate outbox notification.
- Verified service_role can access outbox table/RPCs and anon cannot execute the claim RPC.
- Ran rollback-only registration → enqueue → claim SQL probe; it returned one job for the synthetic Telegram recipient with event title. Transaction rolled back; no ticket/outbox fixture persisted.

**Production state:**
- Outbox schema and RPCs are applied.
- The pg_cron schedule was created and then deliberately unscheduled until the new worker route is deployed. This prevents minute-by-minute 404 requests against production while the PR remains unmerged. After merge/deploy, schedule activation is a separate explicit step.

**Not verified / blocked:**
- No live Telegram delivery was attempted; no test message was sent to any user.
- Outbox retry/lease behavior was tested at SQL function level only; no worker HTTP integration test yet.
- Delivery is at-least-once: a process crash after Telegram accepts a message but before the DB ack can produce a duplicate on retry. Telegram sendMessage has no idempotency key.
- H07 concurrency suite and full browser/Telegram E2E remain open.


### Round 4 — 2026-12-25 — enforce free-only ticket issuance

**Findings addressed:** H16.

**Changes:**
- Added a database trigger that rejects ticket insert/reissue/table reassignment when `cars.specs.ticket_price_rub` is non-zero. Malformed numeric values fail closed.
- Public layout now excludes paid events from the free registration flow.
- This is intentionally a guard, not paid checkout: payment settlement, refunds and paid ticket issuance remain out of scope until a real payment integration exists.
- Verified with a rollback-only production SQL probe: a published event with `ticket_price_rub=100` returned no public layout and registration failed with `paid ticket checkout not enabled`. Transaction rolled back.

**Remaining:**
- H07 concurrency suite, H11 clean migration replay/parity, H12 rate limiting, final custom landing timezone pass, H15 palette adaptation, H17/H18 v2 product scope.


### Round 5 — 2026-12-25 — public availability caching

**Findings addressed:** H12 (partial).

**Changes:**
- Added a public GET variant for event layout, using the same service-role-only aggregate RPC and returning only public event/table/availability data.
- Added CDN cache headers: `s-maxage=15`, `stale-while-revalidate=30`.
- Updated booking modal to use GET, allowing edge caching; POST layout remains for backwards compatibility.
- Query remains bounded to 20 future occurrences; staff stats are bounded to 50 at the RPC boundary.

**Remaining:**
- No per-client or per-event request limiter yet. Edge caching reduces repeated identical reads but does not stop high-cardinality abuse.
- H07 concurrency suite and H11 migration replay/parity remain open.


### Round 6 — 2026-12-25 — crew palette integration

**Findings addressed:** H15.

**Changes:**
- Replaced hardcoded orange/zinc/white colors in the event modal, booking controls and floor picker with the existing `--franchize-*` theme variables.
- Selected table text uses the crew shell contrast token; focus rings and stage treatment use the crew accent.
- Added contract pins so event surfaces do not regress to Bike City-specific colors.

**Verification:**
- Source contract assertions added; browser screenshots in both light/dark crew palettes are still pending.


### Round 7 — 2026-12-25 — custom landing parity and white-label checks

**Findings addressed:** H10 final surface; H16 catalogue consistency.

**Changes:**
- Bike City custom landing now uses the same published/free-only event predicate as the shared catalogue, so paid events cannot leak through its bespoke event list.
- Its date/time labels now resolve occurrence timezone → shared catalogue's crew-metadata timezone → platform fallback.
- This closes the last identified custom landing timezone fallback.
- Added source contract pins for the custom landing.

**Remaining:**
- H07 concurrent registration/cancel/check-in tests and full browser E2E.
- H11 clean migration replay and migration-history reconciliation.
- H12 per-client/per-event limiter; currently bounded and edge cached.
- H03 production worker deployment/delivery verification and cron activation.


### Round 8 — 2026-12-25 — cron activation sequencing

**Findings addressed:** H03 deployment safety.

**Changes:**
- Added an explicit cron-pause migration after the outbox migration. The outbox migration defines the schedule for clean environments, then the pause migration ensures no worker calls run until the authenticated Vercel route is deployed.
- Applied the pause migration to production and verified the job is no longer active.
- Added a source pin for the pause migration.
- This is deliberate sequencing: schema and worker code can be reviewed/deployed first; the one-minute pg_cron job is activated only after the production route exists.

**Remaining:**
- After PR merge and Vercel production deployment: run the activation migration, verify HTTP 200 from pg_net, inspect one synthetic outbox delivery in a safe test chat, then confirm normal operation.
- No live Telegram message has been sent during this review.


### Round 9 — 2026-12-25 — CI lint failure found and corrected

**Finding:** First complete CI run reached ESLint and failed on a literal escaped newline accidentally inserted into the booking select JSX while applying the crew theme.

**Correction:**
- Replaced the literal `\
` sequence with a real JSX newline.
- No behavior change; this was a syntax-only repair.

**Verification:**
- Previous run: ESLint failed at `FranchizeEventBooking.tsx:90` with `Parsing error: Invalid character`; Vitest was skipped.
- A fresh CI run on the corrected head is required. Do not treat the previous ESLint pass on older heads as current verification.


### Round 10 — 2026-12-25 — second JSX parse issue corrected

**Finding:** The next CI run found two additional literal escaped-newline sequences in the same booking component (button style and profile link style), which the first targeted correction had not removed.

**Correction:**
- Replaced all remaining literal `\
` sequences in `FranchizeEventBooking.tsx` with real line breaks.
- Verified the file contains zero remaining literal backslash-n sequences.

**Verification:**
- The latest run failed at ESLint line 106 before Vitest; this correction is on the current head. Another clean CI run is required.


### Round 11 — 2026-12-25 — stale contracts and missing Telegram auth gate

**Findings addressed:** H23; CI contract drift for H04, H10, H12.

**Changes:**
- Fixed a critical route wiring omission: `authUser()` existed but was never called in `POST`; the handler referenced `user` without defining it. Added a single fresh-Telegram-initData gate after the intentionally public `layout` action and before every protected action (`staff`, `stats`, `register`, `scan`, `mine`, `cancel`). Invalid/missing/stale initData now returns HTTP 401. All current clients already send `initData` in the JSON body.
- Corrected stale source-contract assertions to follow the current implementation rather than obsolete string spellings: modal Escape handling uses `event.key`; Bike City uses the shared `isPublishedEvent` predicate and resolved item timezone; the migration apply-path test now explicitly permits only the event outbox cron-pause migration and asserts that it unschedules rather than schedules the worker.
- Corrected the published-event predicate assertion after CI showed it uses `item.type !== "event"` as the fail-closed guard.

**Verification actually performed:**
- Latest completed CI attempt before the final predicate-test correction: ESLint passed; 4,282 Vitest tests passed, 23 skipped, and one stale Bike City assertion failed. That assertion was corrected.
- The immediately preceding run had exposed four stale assertions; three were corrected and the remaining Bike City predicate assertion was corrected after the next run.
- Vercel Preview Comments check passed for the latest code commit. A fresh full CI run for the final Round 11 head is still pending.
- Supabase security issues rechecked: no event-ticket RPC appears in the anon/authenticated SECURITY DEFINER executable findings; event tables/outbox are RLS-enabled with no public policies, as intended for service-role-only access. The broader 49-table RLS-disabled finding remains separate.

**Not verified / blocked:**
- No true separate-connection concurrency suite or full browser/Telegram E2E.
- Production outbox worker is not deployed; cron remains deliberately paused.
- Migration replay/history parity remains open: production migration history contains event versions `20261224071120` and `20261224071239`, while the repository foundation files use different timestamp prefixes. Do not edit production migration history or rename these files without proving the DDL is byte-for-byte/schema-equivalent.
- Per-client/per-event rate limiting remains open; edge caching and bounded queries are not a substitute.
- Worker lease acknowledgements currently identify a job by id without a lease token; stale workers could acknowledge a job after another worker has reclaimed it. Harden lease fencing before enabling the cron.

**Remaining:** H03 deployment + lease fencing, H07 concurrency/E2E, H11 clean replay/history reconciliation, H12 request throttling, H21/H22 separate platform security workstream.


### Round 12 — 2026-12-25 — notification lease fencing and bounded worker execution

**Findings addressed:** H03 (worker correctness and deployment safety).

**Changes:**
- Added lease_token uuid to the notification outbox. Every claim/reclaim rotates the token; complete_notification and fail_notification now require the exact current token. The previous unfenced RPC signatures were removed.
- The worker carries the lease token through every acknowledgement. A stale worker can no longer mark a reclaimed job sent or return it to pending.
- Reduced the sequential worker batch from 25 to 4. With a 10-second Telegram timeout per send and a 60-second route budget, this leaves time for DB acknowledgements and request overhead.
- Compared CRON_SECRET using timingSafeEqual after validating equal buffer lengths.
- Applied the lease-fencing migration to production (Supabase version 20261225120620; the repository filename was aligned in Round 13). The worker cron remains inactive.

**Verification actually performed:**
- Production schema query confirms the lease column and fenced RPC signatures exist; old unfenced complete/fail signatures are absent.
- Privilege probe: anon cannot execute fenced completion; service_role can.
- Rollback-only production SQL race simulation: claimed a job with token A, expired/reclaimed it with token B, verified token A could neither complete nor fail the job, then verified token B could complete it. Transaction rolled back.
- Follow-up count confirms zero synthetic tickets/outbox rows remain and the notification cron job count remains zero.
- No live Telegram message was sent.

**Not verified / blocked:**
- No live worker HTTP invocation or Telegram delivery; production route is not deployed.
- At-least-once delivery remains: if Telegram accepts a message and the worker dies before acknowledgement, a later retry can send a duplicate. Telegram sendMessage has no idempotency key.
- Full CI for the current head is running; ESLint/Vitest result pending.
- H07 true separate-connection concurrency suite and browser/Telegram E2E remain open.
- H11 migration replay/history parity remains open.
- H12 per-client/per-event rate limiting remains open.

**Remaining:** H03 production deploy + safe delivery verification + cron activation; H07 concurrency/E2E; H11 migration replay; H12 rate limiting; H21/H22 separate platform security workstream.


### Round 13 — 2026-12-25 — public-layout throttling, real transition race, migration alignment

**Findings addressed:** H07 (partial), H11 (partial), H12.

**Changes:**
- Added an atomic PostgreSQL rate limiter for anonymous event layout requests. Limits are 120 requests/minute per client and 30/minute per client/event. The route hashes IP-derived keys before persistence; raw IP addresses are not stored. The database table is RLS-enabled with no public policies, and only service_role can execute the limiter RPC.
- Applied migration version 20261225120818 to production. GET and legacy POST layout actions both enforce the limiter; 429 responses include Retry-After, and limiter/database failure is fail-closed with 503.
- Renamed the two newest migration files to match the exact versions recorded by Supabase production: 20261225120620 (lease fencing) and 20261225120818 (public layout rate limiting). Their SQL content is unchanged. The two older foundation migrations still have a version/name mismatch and remain open under H11.
- Corrected the final stale Bike City contract assertion: the shared published-event predicate rejects non-events and any status other than published with !== checks.
- Ran a real concurrent production race using a temporary ticket on the unpublished Bike City draft event. Check-in won; the concurrent cancellation observed checked_in and returned cancelled=false. The final row was checked_in with exactly one checked_in audit action. Temporary ticket, audit and occurrence rows were deleted; follow-up verified zero fixture rows remained.

**Verification actually performed:**
- Rollback-only limiter probe: first 3 requests allowed, 4th denied at a limit of 3, expired window reset to allowed. Transaction rolled back.
- Privilege/RLS probe: anon cannot execute limiter RPC; service_role can; limiter table has RLS enabled; no synthetic rate-limit row remained.
- The latest completed CI run passed ESLint and 4,282 tests but failed one stale Bike City published-status assertion; that assertion has now been corrected. A fresh full CI run for the final Round 13 head is required.
- The production cancel-vs-check-in race ran as two concurrent execute_sql calls; no user ticket was involved and no fixture rows remain.

**Remaining:**
- H07: concurrent last-seat registration, table-seat contention, QR reissue vs old QR, cross-crew scanner E2E and full browser/Telegram tests.
- H11: clean replay of all migrations and reconcile the two original foundation migration version/name mismatches. Do not rewrite schema_migrations manually.
- H03: deploy worker, verify a safe test-chat delivery, then activate cron. At-least-once delivery can still duplicate if Telegram accepts a send but the worker dies before acknowledgement.
- H21/H22 remain separate platform security workstreams.


### Round 14 — 2026-12-25 — final CI pass and auth input bound

**Findings addressed:** H23 hardening; verification closure for the Round 11–13 test corrections.

**Changes:**
- Added an 8 KiB upper bound to Telegram initData before HMAC parsing/verification. Missing token, missing initData, oversized initData, invalid signature and stale sessions all fail closed.
- The source-contract test now pins the bound and the configured bot token requirement.
- Final current-head GitHub Actions run 51783420706 passed: ESLint passed; 244 test files passed, 1 skipped; 4,283 tests passed, 23 skipped.
- Vercel Preview deployment for commit 2a84aae is still BUILDING at the time of this log update. It has not been declared successful. No production deployment was made.

**Current disposition:**
- H01, H02, H04, H05, H06, H08, H09, H10, H12, H13–H16, H19, H20 and H23 are fixed/closed or covered by the completed verification rounds above.
- H03 is implemented with durable outbox, lease fencing and bounded worker batch, but remains operationally open until the route is deployed, a safe test-chat delivery is verified, and the paused cron is activated.
- H07 is partial: a real two-request cancel-vs-check-in race passed; last-seat/table-seat contention, QR reissue races and browser/Telegram E2E remain.
- H11 is partial: latest two migration files match production history; original event foundation migrations still mismatch production versions, and a clean replay has not been demonstrated.
- H21/H22 are separate critical platform-security workstreams (49 exposed public tables without RLS and existing cron command credential rotation). They were not changed in this event PR.

**Merge recommendation:** keep PR #1433 open and do not merge as production-ready until H07 and H11 are closed and H03 has been deployed/verified. H21/H22 require their own tracked remediation.


### Round 15 — 2026-12-25 — preview build completed

**Verification update:**
- Vercel Preview deployment for code commit 2a84aae is READY: https://v0-car-test-3bofif4c1-salavey13s-projects.vercel.app. Build completed successfully in approximately four minutes; static generation completed and serverless functions were created.
- Build output explicitly says linting and TypeScript validation were skipped. This is expected from the current next.config.mjs settings (ignoreDuringBuilds=true and ignoreBuildErrors=true). GitHub Actions supplies ESLint + Vitest, but no full TypeScript check. Do not describe the preview build as a typecheck pass.
- Preview emitted warnings for missing SUPABASE_JWT_SECRET and TEMP_BYPASS_TG_AUTH_VALIDATION being enabled; the app reports the bypass only activates for trusted preview metadata. No environment variables or secrets were changed.
- No production deployment was made. Outbox cron remains paused.


### Round 16 — 2026-12-25 — production RPC access and concurrent unavailable-registration probe

**Read-only production verification:**
- Enumerated all current register, cancel and check-in overloads from pg_proc. All six are SECURITY INVOKER, have a fixed search_path, deny EXECUTE to anon and authenticated, and allow EXECUTE to service_role. Legacy compatibility overloads are still present and must not be treated as removed.
- Confirmed the production migration history contains the two foundation versions 20261224071120 and 20261224071239, followed by all nine hardening versions. No migration-history edits were made.
- Confirmed the Bike City draft has zero persisted tickets. No booking was enabled for this round.

**Concurrent negative-path test:**
- Two independent database calls concurrently invoked the four-argument registration RPC with the same deliberately nonexistent occurrence UUID and a synthetic user identifier.
- Both returned the expected event unavailable error, caught and asserted inside the test block. No fixture or ticket was created.
- This verifies fail-closed behavior on concurrent unavailable requests only. It is not a last-seat contention test and does not close H07.

**Source review:**
- Current registration locks the occurrence row FOR UPDATE before counting active tickets and before locking/reissuing an existing ticket. Capacity and table-seat counts occur under the occurrence lock, which serializes competing registration transactions for the same occurrence.
- This is supporting code evidence, not a substitute for a successful two-session last-seat race. Cancellation does not acquire the occurrence lock, so registration can conservatively observe capacity before a concurrent cancellation commits; no oversell conclusion is drawn from that observation alone.

**Disposition:** H07 and H11 remain partial. No production schema, data, booking configuration, migration history, cron, or environment configuration was changed in this round.
