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
//   * the ticketing schema is a real migration (canonical, idempotent).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(path, "utf8");

const route = read("app/api/franchize/events/tickets/route.ts");
const scanner = read("app/franchize/[slug]/qr/page.tsx");
const eventModal = read("app/franchize/modals/FranchizeEventModal.tsx");
const itemModal = read("app/franchize/modals/Item.tsx");
const catalogUtils = read("app/franchize/lib/catalog-utils.ts");
const catalogClient = read("app/franchize/components/CatalogClient.tsx");
const crewHeader = read("app/franchize/components/CrewHeader.tsx");
const booking = read("app/franchize/components/FranchizeEventBooking.tsx");
const profile = read("app/franchize/[slug]/profile/ProfileClient.tsx");
const seed = read("supabase/seeds/bike-city.sql");
const migration = read("supabase/migrations/20261224090000_franchize_event_tickets.sql");

describe("event ticket route security posture", () => {
  it("every write goes through the server-only RPCs (browser never touches tables)", () => {
    expect(route).toContain('rpc("franchize_event_register"');
    expect(route).toContain('rpc("franchize_event_checkin"');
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
    expect(route).toContain('error: "Откройте через Telegram"');
    expect(route).toContain('error: "Сессия устарела"');
  });

  it("QR payloads stay signed and compared timing-safely", () => {
    expect(route).toContain('createHmac("sha256", secret())');
    expect(route).toContain("timingSafeEqual");
    expect(route).toContain("startsWith(TICKET_PREFIX)");
  });

  it("failures are logged, not swallowed (the old silent `catch {}` is gone)", () => {
    expect(route).toContain('logger.error("[event-tickets] unhandled error"');
    expect(route).toContain('logger.warn("[event-tickets] register rpc failed"');
    expect(route).toContain('logger.warn("[event-tickets] checkin rpc failed"');
    expect(route).toContain('logger.warn("[event-tickets] staff lookup failed"');
  });

  it("layout is published-event guarded and never masks a DB outage as «no events»", () => {
    expect(route).toContain('event_status !== "published"');
    expect(route).toContain('.eq("booking_enabled", true)');
    expect(route).toContain('error: "Не удалось загрузить расписание"');
  });

  it("layout batches the floor fan-out (two queries, not 2 per occurrence)", () => {
    expect(route).toContain('.in("occurrence_id", ids)');
    expect(route).not.toContain("Promise.all((occ || []).map");
  });

  it("staff probe resolves the crew by slug before the membership checks", () => {
    expect(route).toContain('action === "staff"');
    expect(route).toContain('.eq("slug", slug)');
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
  it("Item.tsx renders a dedicated early-return dialog for type=event", () => {
    // The big ItemModal branches out BEFORE any bike-specific logic: an
    // event item gets its own minimal dialog + booking flow, never the
    // moto specs / rental strip path.
    expect(itemModal).toContain('if (item.type === "event") return (');
    expect(itemModal).toContain('role="dialog"');
    expect(itemModal).toContain("<FranchizeEventBooking carId={item.id}");
  });

  it("FranchizeEventModal is the extracted a11y shell (Escape close, scroll lock, focus)", () => {
    // Extracted so the wiring swap in Item.tsx is a one-line change
    // (`return <FranchizeEventModal item={item} onClose={onClose} />;`)
    // without touching the big component's hook order. See
    // docs/event-ticket-foundation-worklog.md TODO #8.
    expect(eventModal).toContain('e.key === "Escape"');
    expect(eventModal).toContain('document.body.style.overflow = "hidden"');
    expect(eventModal).toContain("closeRef.current?.focus()");
    expect(eventModal).toContain('role="dialog"');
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
