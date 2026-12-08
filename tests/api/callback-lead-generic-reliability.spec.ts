import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { readFileSync } from "node:fs";

const mocks = vi.hoisted(() => ({
  existingIntent: null as Record<string, unknown> | null,
  lookupError: null as { message: string } | null,
  userError: null as { message: string } | null,
  intentError: null as { message: string } | null,
  updateError: null as { message: string } | null,
  userUpserts: [] as Array<Record<string, unknown>>,
  intentUpserts: [] as Array<Record<string, unknown>>,
  intentUpdates: [] as Array<Record<string, unknown>>,
  notifications: [] as Array<Record<string, unknown>>,
  notificationResult: { recipients: ["413553377"], sent: 1, failed: 0 },
}));

vi.mock("@/lib/supabase-server", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      if (table === "users") {
        return {
          upsert: async (row: Record<string, unknown>) => {
            mocks.userUpserts.push(row);
            return { error: mocks.userError };
          },
        };
      }
      if (table === "franchize_intents") {
        const builder: any = {};
        builder.select = () => builder;
        builder.eq = () => builder;
        builder.maybeSingle = async () => ({
          data: mocks.existingIntent,
          error: mocks.lookupError,
        });
        builder.upsert = (row: Record<string, unknown>) => {
          mocks.intentUpserts.push(row);
          return {
            select: () => ({
              maybeSingle: async () => ({
                data: mocks.intentError ? null : { id: row.id },
                error: mocks.intentError,
              }),
            }),
          };
        };
        builder.update = (row: Record<string, unknown>) => {
          mocks.intentUpdates.push(row);
          return { eq: async () => ({ error: mocks.updateError }) };
        };
        return builder;
      }
      throw new Error(`Unexpected table: ${table}`);
    },
  },
}));

vi.mock("@/app/franchize/lib/new-lead-notify", () => ({
  leadDeeplinkUrl: (key: string) => `https://t.me/test/app?startapp=lead_${key}`,
  resolveLeadNotifyRecipients: async () => ["413553377"],
  notifyNewLead: async (input: Record<string, unknown>) => {
    mocks.notifications.push(input);
    return mocks.notificationResult;
  },
}));

vi.mock("@/lib/rate-limit", () => ({
  enforceRateLimit: () => ({ allowed: true, remaining: 2, retryAfterSeconds: 60, limit: 3 }),
}));

vi.mock("@/lib/logger", () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
}));

vi.mock("@/lib/telegram-transport", () => ({
  telegramDeliver: async () => ({ ok: true }),
}));

vi.mock("@/app/franchize/lib/lead-events", () => ({
  recordLeadEvent: vi.fn(async () => undefined),
}));

import { POST } from "../../app/api/franchize/callback-lead/route";

const REQUEST_ID = "8e3cde7a-3f75-4b9d-8a6b-1d9f5a7c2e11";

function request(overrides: Record<string, unknown> = {}) {
  return new NextRequest("https://example.test/api/franchize/callback-lead", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-real-ip": "203.0.113.9" },
    body: JSON.stringify({
      requestId: REQUEST_ID,
      slug: "technoliga",
      name: "Тестовый клиент",
      phone: "+7 920 033-63-33",
      consent: true,
      formSource: "crew-landing",
      landingPath: "/technoliga",
      quiz: { vehicle_make: "Lada", vehicle_model: "Vesta" },
      ...overrides,
    }),
  });
}

beforeEach(() => {
  mocks.existingIntent = null;
  mocks.lookupError = null;
  mocks.userError = null;
  mocks.intentError = null;
  mocks.updateError = null;
  mocks.userUpserts.length = 0;
  mocks.intentUpserts.length = 0;
  mocks.intentUpdates.length = 0;
  mocks.notifications.length = 0;
  mocks.notificationResult = { recipients: ["413553377"], sent: 1, failed: 0 };
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("generic callback persistence and delivery reliability", () => {
  it("persists the contact and idempotent intent before reporting a delivered lead", async () => {
    const response = await POST(request());
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload).toMatchObject({ success: true, intentId: REQUEST_ID, notificationSent: true });
    expect(mocks.userUpserts).toHaveLength(1);
    expect(mocks.intentUpserts[0]).toMatchObject({
      id: REQUEST_ID,
      slug: "technoliga",
      intent_type: "callback_request",
      phone: "+79200336333",
    });
    expect(mocks.notifications).toHaveLength(1);
    expect(mocks.intentUpdates[0]).toMatchObject({
      metadata: { notificationStatus: "sent", notificationRecipientCount: 1 },
    });
    expect(payload).not.toHaveProperty("userId");
  });

  it("rejects malformed phone values before creating CRM records", async () => {
    const response = await POST(request({ phone: "not-a-phone" }));
    const payload = await response.json();

    expect(response.status).toBe(400);
    expect(payload).toMatchObject({ success: false });
    expect(mocks.userUpserts).toHaveLength(0);
    expect(mocks.intentUpserts).toHaveLength(0);
    expect(mocks.notifications).toHaveLength(0);
  });

  it("returns a retryable failure when contact persistence fails", async () => {
    mocks.userError = { message: "users unavailable" };

    const response = await POST(request());
    const payload = await response.json();

    expect(response.status).toBe(503);
    expect(payload).toMatchObject({ success: false, retryable: true });
    expect(mocks.intentUpserts).toHaveLength(0);
    expect(mocks.notifications).toHaveLength(0);
  });

  it("does not notify or claim success when the CRM intent cannot be saved", async () => {
    mocks.intentError = { message: "intent insert failed" };

    const response = await POST(request());
    const payload = await response.json();

    expect(response.status).toBe(503);
    expect(payload).toMatchObject({ success: false, retryable: true });
    expect(mocks.notifications).toHaveLength(0);
  });

  it("reports a saved lead as retryable when no Telegram recipient receives it", async () => {
    mocks.notificationResult = { recipients: ["413553377"], sent: 0, failed: 1 };

    const response = await POST(request());
    const payload = await response.json();

    expect(response.status).toBe(502);
    expect(payload).toMatchObject({
      success: false,
      saved: true,
      notificationSent: false,
      requestId: REQUEST_ID,
      retryable: true,
    });
    expect(mocks.intentUpdates[0]).toMatchObject({
      metadata: { notificationStatus: "failed", notificationFailureCount: 1 },
    });
  });

  it("deduplicates a retry after notification was already delivered", async () => {
    mocks.existingIntent = {
      id: REQUEST_ID,
      slug: "technoliga",
      metadata: { notificationStatus: "sent" },
    };

    const response = await POST(request());
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload).toMatchObject({ success: true, deduplicated: true, notificationSent: true });
    expect(mocks.userUpserts).toHaveLength(0);
    expect(mocks.intentUpserts).toHaveLength(0);
    expect(mocks.notifications).toHaveLength(0);
  });

  it("deduplicates legacy callers without a client requestId within the duplicate window", async () => {
    const firstResponse = await POST(request({ requestId: undefined }));
    expect(firstResponse.status).toBe(200);
    const generatedId = String(mocks.intentUpserts[0]?.id || "");
    expect(generatedId).toMatch(/^[0-9a-f-]{36}$/i);

    mocks.existingIntent = {
      id: generatedId,
      slug: "technoliga",
      metadata: { notificationStatus: "sent" },
    };
    const secondResponse = await POST(request({ requestId: undefined }));
    const secondPayload = await secondResponse.json();

    expect(secondResponse.status).toBe(200);
    expect(secondPayload).toMatchObject({ success: true, deduplicated: true, intentId: generatedId });
    expect(mocks.notifications).toHaveLength(1);
  });

  it("keeps distinct legacy forms from collapsing into one intent", async () => {
    await POST(request({ requestId: undefined, formSource: "crew-landing" }));
    const landingId = String(mocks.intentUpserts[0]?.id || "");

    await POST(request({ requestId: undefined, formSource: "footer-contact" }));
    const footerId = String(mocks.intentUpserts[1]?.id || "");

    expect(landingId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(footerId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(footerId).not.toBe(landingId);
  });

  it("keeps distinct vehicle enquiries from collapsing for the same phone and form", async () => {
    await POST(request({ requestId: undefined, quiz: { vehicle_make: "Lada", vehicle_model: "Vesta" } }));
    const firstVehicleId = String(mocks.intentUpserts[0]?.id || "");

    await POST(request({ requestId: undefined, quiz: { vehicle_make: "Toyota", vehicle_model: "Camry" } }));
    const secondVehicleId = String(mocks.intentUpserts[1]?.id || "");

    expect(firstVehicleId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(secondVehicleId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(secondVehicleId).not.toBe(firstVehicleId);
  });

  it("keeps one request ID across retries in the Technoliga landing modal", () => {
    const modal = readFileSync("app/franchize/components/CrewLeadModal.tsx", "utf8");
    expect(modal).toContain("const requestIdRef = useRef<string | null>(null)");
    expect(modal).toContain("requestIdRef.current ??");
    expect(modal).toContain("...(requestId ? { requestId } : {})");
    expect(modal).toContain("requestIdRef.current = null");
  });
});
