import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const source = readFileSync(path.resolve("app/api/franchize/events/agent/route.ts"), "utf8");
const runtime = readFileSync(path.resolve("app/franchize/actions-runtime.ts"), "utf8");

describe("event agent capability contract", () => {
  it("authenticates fresh Telegram data and checks crew management rights", () => {
    expect(source).toContain("isTelegramInitDataFresh");
    expect(source).toContain("await canManage");
    expect(source).toContain("membership_status === \"active\"");
  });
  it("creates only free drafts and disabled occurrences", () => {
    expect(source).toContain('event_status: "draft", booking_enabled: false, ticket_price_rub: 0');
    expect(source).toContain("capacity, booking_enabled: false");
    expect(source).toContain("Disable booking before inventory changes");
  });
  it("uses explicit idempotency IDs and logs action metadata without auth payloads", () => {
    expect(source).toContain("body.requestId");
    expect(source).toContain("[event-agent] request");
    expect(source).not.toContain("logger.info(\"[event-agent] request\", { initData");
  });
  it("keeps floor configuration separate from inventory and preserves overrides", () => {
    expect(source).toContain("occurrences: previous.occurrences");
    expect(source).toContain("demo: previous.demo === true");
    expect(source).toContain("eventFloorConfig");
  });
  it("hydrates published free event dates independently of booking availability", () => {
    expect(runtime).toContain("publicEventOccurrences");
    expect(runtime).toContain("row.booking_enabled && !nextStartByCar.has");
    expect(runtime).toContain('s.event_status === "published"');
  });
});
