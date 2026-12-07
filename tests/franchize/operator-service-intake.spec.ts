import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..", "..");
const read = (path: string) => readFileSync(join(repo, path), "utf8");

describe("operator-facing service intake", () => {
  it("persists the checkout recipient and service comment on the closer intent", () => {
    const runtime = read("app/franchize/actions-runtime.ts");
    expect(runtime).toContain("recipient: payload.recipient");
    expect(runtime).toContain("payload.flowType === \"service\" && payload.comment.trim()");
    expect(runtime).toContain("customerNote: payload.comment.trim().slice(0, 2_000)");
  });

  it("maps callback quiz fields and checkout notes into the operator view model", () => {
    const intents = read("app/franchize/server-actions/intents.ts");
    expect(intents).toContain("customerName: firstString(metadata.recipient, metadata.name, metadata.fullName)");
    expect(intents).toContain("phone: firstString(row.phone, metadata.phone) || null");
    expect(intents).toContain("customerNote: getCustomerNote(metadata)");
    expect(intents).toContain('vehicle_make: "Марка"');
    expect(intents).toContain('vehicle_model: "Модель"');
    expect(intents).toContain('vehicle_mileage_km: "Пробег, км"');
  });

  it("renders customer contact and the intake note on the closer card", () => {
    const dashboard = read("app/franchize/components/FranchizeCloserDashboardClient.tsx");
    expect(dashboard).toContain("{intent.customerName}");
    expect(dashboard).toContain("{intent.phone ?");
    expect(dashboard).toContain("{intent.customerNote &&");
    expect(dashboard).toContain("whitespace-pre-line break-words");
  });
});
