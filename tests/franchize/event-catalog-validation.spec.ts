import { describe, expect, it } from "vitest";
import { validateEventSpecs } from "../../lib/event-catalog-validation";

const now = Date.parse("2026-01-01T00:00:00Z");
const validOccurrence = {
  starts_at: "2026-01-02T19:00:00+03:00",
  ends_at: "2026-01-02T22:00:00+03:00",
  timezone: "Europe/Moscow",
  capacity: 80,
  booking_enabled: false,
};

describe("event catalogue spec validation", () => {
  it("allows a draft with no occurrence yet", () => {
    expect(validateEventSpecs({ title: "Draft show", event_status: "draft", occurrences: [] }, now)).toBeNull();
  });

  it("allows a published event with a future timezone-aware occurrence", () => {
    expect(validateEventSpecs({
      title: "Live show",
      event_status: "published",
      ticket_price_rub: 500,
      occurrences: [validOccurrence],
    }, now)).toBeNull();
  });

  it("rejects published events without a future occurrence", () => {
    const error = validateEventSpecs({ title: "No date", event_status: "published", occurrences: [] }, now);
    expect(error).toContain("будущий occurrence");
  });

  it("rejects ticket checkout until the reservation adapter exists", () => {
    const error = validateEventSpecs({
      title: "Live show",
      event_status: "published",
      occurrences: [{ ...validOccurrence, booking_enabled: true }],
    }, now);
    expect(error).toContain("booking_enabled=false");
  });

  it("rejects timestamps without an explicit timezone offset", () => {
    const error = validateEventSpecs({
      title: "Live show",
      event_status: "published",
      occurrences: [{ ...validOccurrence, starts_at: "2026-01-02T19:00:00" }],
    }, now);
    expect(error).toContain("ISO-8601");
  });

  it("rejects invalid timezone names and negative ticket prices", () => {
    expect(validateEventSpecs({
      title: "Live show",
      event_status: "published",
      occurrences: [{ ...validOccurrence, timezone: "Mars/Olympus" }],
    }, now)).toContain("timezone");
    expect(validateEventSpecs({ title: "Paid show", ticket_price_rub: -1 }, now)).toContain("не меньше нуля");
  });
});
