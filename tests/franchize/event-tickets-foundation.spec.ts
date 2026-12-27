// Bike City event ticket foundation (PR #1430) — contract pins.
//
// Codereview pass, 2026-12-24. The ticket route is the ONLY surface allowed
// to touch the franchize_event_* tables (all writes go through server-only
// RPCs). These pins keep the security posture from regressing while the flow
// is being polished:
//   * fresh Telegram initData required for register/scan/mine/staff;
//   * signed QR payload, timing-safe signature compare;
//   * every failure path is logged, never silently swallowed;
//   * layout batches the floor fan-out (two queries, not 2-per-occurrence);
//   * scanner page refuses non-staff before rendering the scanner;
//   * the published-event predicate lives in ONE place (catalog-utils);
//   * the ticketing schema is a real migration (canonical, idempotent);
//   * tickets render a server-side QR image (Round 3: worklog TODO #2) and
//     the catalog event modal is the extracted a11y shell (TODO #8);
//   * the QR payload embeds an INTEGER ticket version and cancellation runs
//     through the atomic franchize_event_cancel RPC (Round 6: TODOs #3/#4).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(path, "utf8");

const route = read("app/api/franchize/events/tickets/route.ts");
const scanner = read("app/franchize/[slug]/qr/page.tsx");
const eventModal = read("app/franchize/modals/FranchizeEventModal.tsx");
const itemModal = read("app/franchize/modals/Item.tsx");
const catalogUtils = read("app/franchize/lib/catalog-utils.ts");
const crewUi = read("app/franchize/lib/crew-ui.ts");
const actionsRuntime = read("app/franchize/actions-runtime.ts");
const catalogClient = read("app/franchize/components/CatalogClient.tsx");
const crewHeader = read("app/franchize/components/CrewHeader.tsx");
const booking = read("app/franchize/components/FranchizeEventBooking.tsx");
const floorPicker = read("app/franchize/components/EventFloorPicker.tsx");
const profile = read("app/franchize/[slug]/profile/ProfileClient.tsx");
const ticketsPanel = read("app/franchize/[slug]/profile/components/FranchizeEventTicketsPanel.tsx");
const qrLib = read("app/franchize/lib/qr-code.ts");
const eventPermissions = read("app/franchize/lib/event-ticket-permissions.ts");
const bikeCityLanding = read("app/franchize/[slug]/landing/BikeCityLanding.tsx");
const seed = read("supabase/seeds/bike-city.sql");
const migration = read("supabase/migrations/20261224090000_franchize_event_tickets.sql");
const versionMigration = read("supabase/migrations/20261224110000_event_ticket_integer_version.sql");
const hardeningMigration = read("supabase/migrations/20261225111624_event_ticket_hardening_round_1.sql");
const compatibilityMigration = read("supabase/migrations/20261225111725_event_ticket_hardening_compatibility.sql");
const timezoneMigration = read("supabase/migrations/20261225111543_event_occurrence_timezone.sql");
const outboxMigration = read("supabase/migrations/20261225112415_event_ticket_notification_outbox.sql");
const notificationWorker = read("app/api/cron/event-ticket-notifications/route.ts");
const freeOnlyMigration = read("supabase/migrations/20261225112653_event_ticket_free_only_guard.sql");
const cronPauseMigration = read("supabase/migrations/20261225113214_event_ticket_notification_cron_pause.sql");
const leaseMigration = read("supabase/migrations/20261225120620_event_ticket_outbox_lease_fencing.sql");
const rateLimitMigration = read("supabase/migrations/20261225120818_event_ticket_public_layout_rate_limit.sql");

describe("event ticket route security posture", () => {
  it("every write goes through the server-only RPCs (browser never touches tables)", () => {
    expect(route).toContain('rpc("franchize_event_register"');
    expect(route).toContain('rpc("franchize_event_checkin"');
    expect(route).toContain("p_expected_crew: crew.id");
    expect(route).not.toContain("p_hash");
    expect(hardeningMigration).toContain("drop column if exists token_hash");
    expect(hardeningMigration).toContain("franchize_event_public_layout(p_car_id text)");
    expect(hardeningMigration).toContain("franchize_event_staff_stats");
    expect(compatibilityMigration).toContain("Temporary compatibility");
    expect(timezoneMigration).toContain("add column if not exists timezone text");
    expect(freeOnlyMigration).toContain("paid ticket checkout not enabled");
    expect(freeOnlyMigration).toContain("ticket_price_rub");
    expect(freeOnlyMigration).toContain("before insert or update of occurrence_id,table_id,user_id");
    expect(migration).toContain(
      "revoke all on public.franchize_event_occurrences,public.franchize_event_tables,public.franchize_event_tickets,public.franchize_event_ticket_audit from public,anon,authenticated",
    );
    expect(migration).toContain(
      "grant execute on function public.franchize_event_register(uuid,text,uuid,text) to service_role",
    );
    expect(migration).toContain(
      "grant execute on function public.franchize_event_checkin(uuid,timestamptz,text) to service_role",
    );
  });

  it("authenticates every non-layout action with a fresh Telegram session", () => {
    expect(route).toContain("computeTelegramWebAppHash");
    expect(route).toContain("isTelegramInitDataFresh");
    expect(route).toContain("async function authUser(raw: string): Promise<string | null>");
    expect(route).toContain("if (!raw || raw.length > 8192 || !token) return null;");
    expect(route).toContain("if (!auth.isValid || !isTelegramInitDataFresh(raw)) return null;");
    expect(route).toContain('const user = await authUser(initData);');
    expect(route).toContain('error: "Откройте через Telegram"');
    expect(route).toContain("if (action === \"layout\")");
  });

  it("QR payloads stay signed and compared timing-safely", () => {
    expect(route).toContain('createHmac("sha256", secret())');
    expect(route).toContain("timingSafeEqual");
    expect(route).toContain("startsWith(TICKET_PREFIX)");
    expect(route).toContain("rawCode.length > 512");
    expect(route).toContain('decodedBytes.toString("base64url") !== payload');
    expect(route).toContain("Number.isSafeInteger(decoded.v)");
  });

  it("failures are logged, not swallowed (the old silent `catch {}` is gone)", () => {
    expect(route).toContain('logger.error("[event-tickets] unhandled error"');
    expect(route).toContain('logger.warn("[event-tickets] register rpc failed"');
    expect(route).toContain('logger.warn("[event-tickets] checkin rpc failed"');
    expect(route).toContain('logger.warn("[event-tickets] staff lookup failed"');
  });

  it("layout is published-event guarded and never masks a DB outage as «no events»", () => {
    expect(hardeningMigration).toContain("c.specs->>'event_status'='published'");
    expect(hardeningMigration).toContain("o.booking_enabled");
    expect(route).toContain('rpc("franchize_event_public_layout"');
    expect(route).toContain('error: "Не удалось загрузить расписание"');
  });

  it("layout uses a bounded public aggregate RPC and never reads ticket rows in the route", () => {
    const layoutAction = route.slice(route.indexOf('if (action === "layout")'), route.indexOf('if (action === "staff")'));
    expect(layoutAction).toContain('rpc("franchize_event_public_layout"');
    expect(layoutAction).not.toContain('.from("franchize_event_tickets")');
    expect(route).toContain("export async function GET(request: NextRequest)");
    expect(route).toContain("s-maxage=15, stale-while-revalidate=30");
    expect(booking).toContain("action=layout&carId=");
    expect(hardeningMigration).toContain("order by o.starts_at limit 20");
    expect(hardeningMigration).toContain("status in ('ok','checked_in')");
    expect(route).toContain("enforcePublicLayoutRateLimit");
    expect(route).toContain("p_max_requests: 120");
    expect(route).toContain("p_max_requests: 30");
    expect(route).toContain('"Retry-After"');
    expect(rateLimitMigration).toContain("enable row level security");
    expect(rateLimitMigration).toContain("on conflict(scope_key) do update");
    expect(rateLimitMigration).toContain("grant execute on function public.franchize_event_consume_rate_limit(text,integer,integer) to service_role");
  });

  it("staff probe resolves the crew by slug before the membership checks", () => {
    expect(route).toContain('action === "staff"');
    expect(route).toContain('.eq("slug", slug)');
  });
});

describe("ticket QR rendering (Round 3, worklog TODO #2)", () => {
  it("mine pre-renders the QR server-side — the client stays dependency-free", () => {
    expect(route).toContain("qrImage");
    expect(route).toContain("ticketQrImage(qr)");
    expect(qrLib).toContain("import \"server-only\"");
    expect(qrLib).toContain("export function eventTicketQrDataUrl");
    // No third-party QR service, no new npm dep — the signed payload is a
    // credential and must not leave the server to be rendered.
    expect(qrLib).not.toMatch(/from ["']qrcode["']|require\(["']qrcode/);
    expect(qrLib).not.toContain("qrserver.com");
    expect(route).not.toContain("qrserver.com");
  });

  it("a QR rendering failure degrades to the payload blob, never breaks the list", () => {
    expect(route).toContain('logger.warn("[event-tickets] qr image render failed"');
    expect(ticketsPanel).toContain("t.qrImage");
    expect(ticketsPanel).toContain("<code className=\"block break-all text-xs\">{t.qr}</code>");
  });

  it("the panel shows a labelled scannable image and keeps the copy fallback", () => {
    expect(ticketsPanel).toContain("alt={`QR-код билета: ${t.title}`}");
    expect(ticketsPanel).toContain("<img src={t.qrImage}");
    expect(ticketsPanel).toContain("Скопировать код");
  });
});

describe("scanner page staff gate", () => {
  it("probes `staff` BEFORE rendering the scanner and refuses non-staff politely", () => {
    expect(scanner).toContain('action: "staff"');
    expect(scanner).toContain('setGate(d.staff ? "ok" : "denied")');
    expect(scanner).toContain("Раздел доступен только команде экипажа");
  });
});

describe("published-event predicate single source of truth", () => {
  it("catalog-utils exports isPublishedEvent and the default-mode picker uses it", () => {
    expect(catalogUtils).toContain("export const isPublishedEvent");
    expect(catalogUtils).toContain("ticket_price_rub");
    expect(catalogUtils).toContain("Number.isFinite(price) && price === 0");
    expect(catalogUtils).toContain('if (items.some(isPublishedEvent)) return "events";');
  });

  it("CatalogClient and the CrewHeader rail pill both read the helper (no inline copies)", () => {
    expect(catalogClient).toContain("items.filter(isPublishedEvent)");
    expect(crewHeader).toContain("items?.filter(isPublishedEvent)");
    expect(catalogClient).not.toContain('event_status === "published"');
    expect(crewHeader).not.toContain('event_status === "published"');
  });
});

describe("event modal shell", () => {
  it("Item.tsx hands type=event to the extracted FranchizeEventModal a11y shell", () => {
    // The big ItemModal branches out BEFORE any bike-specific logic: an event
    // item is delegated to the extracted modal (Escape close / scroll lock /
    // focus live there; worklog TODO #8, wired 2026-12-24) — never the moto
    // specs / rental strip path.
    expect(itemModal).toContain('if (item.type === "event") {');
    expect(itemModal).toContain("<FranchizeEventModal item={item} onClose={onClose} />");
    expect(itemModal).toContain('from "./FranchizeEventModal"');
    expect(itemModal).not.toContain("FranchizeEventBooking");
  });

  it("FranchizeEventModal is the extracted a11y shell (Escape close, scroll lock, focus)", () => {
    // Extracted so the wiring swap in Item.tsx is a one-line change
    // (`return <FranchizeEventModal item={item} onClose={onClose} />;`)
    // without touching the big component's hook order. See
    // docs/event-ticket-foundation-worklog.md TODO #8.
    expect(eventModal).toContain('event.key === "Escape"');
    expect(eventModal).toContain('document.body.style.overflow = "hidden"');
    expect(eventModal).toContain("closeRef.current?.focus()");
    expect(eventModal).toContain('role="dialog"');
    expect(eventModal).toContain('event.key !== "Tab"');
    expect(eventModal).toContain("last.focus()");
    expect(eventModal).toContain("first.focus()");
    expect(eventModal).toContain("opener.focus()");
    expect(eventModal).toContain('aria-labelledby={titleId}');
    expect(eventModal).toContain("--franchize-bg-card");
    expect(booking).toContain("--franchize-accent-main");
    expect(floorPicker).toContain("grid grid-cols-2");
    expect(floorPicker).toContain("--franchize-text-primary");
  });

  it("booking client surfaces server errors instead of silently empty layout", () => {
    expect(booking).toContain("if (!r.ok) throw Error(d.error");
  });
});

describe("profile tickets panel placement", () => {
  it("sits BELOW the identity header card, not above it", () => {
    const headerIndex = profile.indexOf("<ProfileHeaderPanel");
    const ticketsIndex = profile.indexOf("<FranchizeEventTicketsPanel");
    expect(headerIndex).toBeGreaterThan(-1);
    expect(ticketsIndex).toBeGreaterThan(headerIndex);
  });
});

describe("ticket cancellation (Round 5 route → Round 6 atomic RPC, worklog TODO #4)", () => {
  it("cancel goes through the server-only RPC, scoped to the caller's own ticket", () => {
    expect(route).toContain('action === "cancel"');
    expect(route).toContain('rpc("franchize_event_cancel"');
    expect(route).toContain("p_ticket: b.ticketId");
    expect(route).toContain("p_actor: user");
    // Ownership, the ok-status guard and the row lock live INSIDE the RPC —
    // nobody can revoke someone else's ticket by guessing UUIDs, and a
    // concurrent check-in can no longer be overwritten (the old route-side
    // check-then-update could answer «cancelled» while matching 0 rows).
    expect(versionMigration).toContain("franchize_event_cancel(p_ticket uuid,p_actor text)");
    expect(versionMigration).toContain("where id=p_ticket and user_id=p_actor for update");
    expect(versionMigration).toContain("if t.status<>'ok'");
    expect(versionMigration).toContain("grant execute on function public.franchize_event_cancel(uuid,text) to service_role");
    // Seat refund is automatic: register counts capacity over status<>'revoked'.
    expect(migration).toContain("status<>'revoked'");
  });

  it("cancel refuses once the event has started and writes the reserved audit action", () => {
    expect(route).toContain("Событие уже началось");
    expect(versionMigration).toContain("raise exception 'event started'");
    expect(versionMigration).toContain("'revoked'");
  });

  it("cancel failure paths are logged, never silent", () => {
    expect(route).toContain('logger.warn("[event-tickets] cancel rpc failed"');
  });

  it("the panel offers a two-step cancel and surfaces server errors", () => {
    expect(ticketsPanel).toContain("Отменить регистрацию");
    expect(ticketsPanel).toContain("Точно отменить билет");
    expect(ticketsPanel).toContain("Оставить");
    expect(ticketsPanel).toContain('action: "cancel"');
  });

  it("a locally cancelled ticket stops rendering its QR (matches the server's mine shape)", () => {
    expect(ticketsPanel).toContain('t.status === "ok" && t.qr');
  });
});

describe("integer ticket version (Round 6, worklog TODO #3)", () => {
  it("the version column exists and the QR payload embeds it as a number", () => {
    expect(versionMigration).toContain("add column if not exists version integer not null default 1");
    expect(route).toContain("function ticketQr(id: string, version: number)");
    expect(route).toContain("ticketQr(data.id, data.version)");
    expect(route).toContain("ticketQr(t.id, t.version)");
    expect(route).toContain('.select("id,status,created_at,table_id,occurrence_id,version")');
  });

  it("checkin compares the integer version; reissue and cancel bump it", () => {
    expect(versionMigration).toContain("franchize_event_checkin(p_ticket uuid,p_version integer,p_actor text)");
    expect(versionMigration).toContain("if t.version<>p_version then return jsonb_build_object('status','revoked')");
    expect(versionMigration).toContain("version=version+1");
    // The old timestamptz overload must not linger behind the new signature.
    expect(versionMigration).toContain("drop function if exists public.franchize_event_checkin(uuid,timestamptz,text)");
    expect(route).toContain('typeof decoded.v !== "number"');
  });
});

describe("scanner staff policy (Round 7, TODO #5 — agreed with the operator)", () => {
  it("only owner/admin/member of THE event's crew pass — same predicate in all three layers", () => {
    // Route-side probe (UX gate for /franchize/[slug]/qr): crew-scoped lookup.
    expect(route).toContain("async function isStaff(crewId: string, user: string)");
    expect(route).toContain('.eq("crew_id", crewId)');
    expect(route).toContain('.eq("user_id", user)');
    expect(route).toContain('m.data?.membership_status === "active"');
    expect(route).toContain("isEventTicketStaffRole(m.data.role)");
    expect(eventPermissions).toContain('["owner", "member", "admin"]');
    expect(eventPermissions).toContain("export function isEventTicketStaffRole");
    // The RPC is the security boundary: the identical predicate runs against
    // the OCCURRENCE's crew — a member of a DIFFERENT crew is still forbidden.
    expect(migration).toContain("c.id=o.crew_id and c.owner_id=p_actor");
    expect(migration).toContain("m.crew_id=o.crew_id and m.user_id=p_actor and m.membership_status='active' and m.role in ('owner','member','admin')");
    // The page renders a friendly denial for everyone else.
    expect(scanner).toContain("Раздел доступен только команде экипажа");
    expect(scanner).toContain('setGate(d.staff ? "ok" : "denied")');
  });

  it("a non-staff scan answers with an explicit rights error, not a generic failure", () => {
    expect(route).toContain("Недостаточно прав: проверка билетов доступна только команде экипажа");
    expect(route).toContain("scan rejected: not staff of this crew");
  });
});

describe("Round 8 polish — UX review P0/P1 pins (docs/event-ticket-ux-codereview.md)", () => {
  it("U2: layout exposes the occurrence timezone and booking formats with it", () => {
    expect(hardeningMigration).toContain("nullif(o.timezone,'')");
    expect(booking).toContain('timeZone: o.timezone || "Europe/Moscow"');
    // No hardcoded timezone left outside the tz-aware expression.
    expect(booking).not.toContain('timeZone: "Europe/Moscow"');
  });

  it("U5: the selected date is visible without opening the dropdown", () => {
    expect(booking).toContain("fmt(selected)");
    expect(booking).toContain("text-lg font-bold");
  });

  it("U4: a fresh ticket is one tap away (deep link to the profile tray)", () => {
    expect(booking).toContain("next/link");
    expect(booking).toContain("setRegistered(true)");
    expect(booking).toContain("Мои билеты и QR");
  });

  it("U3: the scanner answers door-readable verdicts with Telegram haptics", () => {
    expect(scanner).toContain("Билет принят");
    expect(scanner).toContain("Билет отозван");
    expect(scanner).toContain("Билет не найден");
    expect(scanner).toContain("Билет уже был отмечен ранее");
    expect(scanner).toContain("Билет другого экипажа");
    expect(scanner).toContain("slug, initData");
    expect(scanner).toContain("HapticFeedback");
    expect(scanner).toContain("notificationOccurred");
  });

  it("A1: the events pill caption joins the crew tabLabels contract", () => {
    expect(crewUi).toContain('"events"');
    expect(crewUi).toContain('events: "События"');
    expect(crewHeader).toContain("label: tabLabels.events");
    expect(crewHeader).not.toContain('label: "События"');
    // hiddenTabs keeps working for the events pill too.
    expect(crewHeader).toContain('!hiddenTabs.has("events")');
    expect(crewHeader).not.toContain('(hiddenTabs ?? []).includes("events")');
  });
});

describe("Round 9 polish — review backlog P1s (U1/F4/F2/F1)", () => {
  it("U1: loader stamps published events; the card shows the date pre-click", () => {
    expect(actionsRuntime).toContain("eventStartsAt?: string | null;");
    expect(actionsRuntime).toContain("nextStartByCar.get(item.id) ?? null");
    // One batched lookup, ordered so the first row per car is the next date.
    expect(actionsRuntime).toContain('.in("car_id", eventCarIds)');
    expect(actionsRuntime).toContain('.order("starts_at")');
    expect(actionsRuntime).toContain("crewEventTimezone");
    expect(actionsRuntime).toContain("safeEventTimezone(row.timezone, crewEventTimezone)");
    expect(bikeCityLanding).toContain(".filter(isPublishedEvent)");
    expect(bikeCityLanding).toContain("item.eventTimezone || \"Europe/Moscow\"");
    expect(catalogClient).toContain("item.eventStartsAt");
    expect(catalogClient).toContain('item.eventTimezone || "Europe/Moscow"');
  });

  it("F4: door counters are staff-gated and render on the scanner page", () => {
    expect(route).toContain('action === "stats"');
    expect(route).toContain("if (!(await isStaff(crew.id, user)))");
    expect(route).toContain('rpc("franchize_event_staff_stats"');
    expect(hardeningMigration).toContain("count(t.id) filter(where t.status='checked_in')");
    expect(scanner).toContain("Счётчик входов");
    expect(scanner).toContain("прошли /");
  });

  it("F2: tickets offer add-to-calendar with tz-correct labels", () => {
    expect(route).toContain('.select("id,car_id,starts_at,ends_at,timezone")');
    expect(ticketsPanel).toContain("calendar.google.com/calendar/render?action=TEMPLATE");
    expect(ticketsPanel).toContain('t.timezone || "Europe/Moscow"');
    // No hardcoded timezone left in the panel (same rule as the R8 booking fix).
    expect(ticketsPanel).not.toContain('timeZone: "Europe/Moscow"');
  });

  it("F1: registration atomically enqueues a durable confirmation; Telegram runs out-of-band", () => {
    expect(route).toContain("p_enqueue_notification: true");
    expect(route).not.toContain("/sendMessage");
    expect(outboxMigration).toContain("unique(ticket_id,ticket_version)");
    expect(outboxMigration).toContain("franchize_event_claim_notifications");
    expect(outboxMigration).toContain("cron.schedule('event-ticket-notification-outbox'");
    expect(outboxMigration).toContain("vault.decrypted_secrets");
    expect(outboxMigration).not.toContain("Bearer ");
    expect(cronPauseMigration).toContain("cron.unschedule(jobid)");
    expect(notificationWorker).toContain('request.headers.get("x-cron-secret")');
    expect(notificationWorker).toContain('rpc("franchize_event_complete_notification"');
    expect(notificationWorker).toContain('rpc("franchize_event_fail_notification"');
    expect(notificationWorker).toContain("p_lease_token: job.lease_token");
    expect(notificationWorker).toContain("p_limit: 4");
    expect(notificationWorker).toContain("timingSafeEqual");
    expect(leaseMigration).toContain("add column if not exists lease_token uuid");
    expect(leaseMigration).toContain("lease_token=gen_random_uuid()");
    expect(leaseMigration).toContain("and lease_token=p_lease_token");
  });
});

describe("seed hygiene", () => {
  it("no dead `roles` metadata and no customer-visible scanner menu link", () => {
    // menuLinks renderers consume label|href only — a `roles` key would be
    // silently ignored (and every customer would see the staff scanner link).
    expect(seed).not.toContain("Проверка билетов");
    expect(seed).not.toContain("'roles'");
  });

  it("the staff scanner stays reachable at /franchize/bike-city/qr (gated by the staff probe)", () => {
    expect(read("app/franchize/[slug]/qr/page.tsx")).toContain("EventScanner");
  });
});
