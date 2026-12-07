import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..", "..");
const read = (path: string) => readFileSync(join(repo, path), "utf8");

describe("Technoliga landing lead modal contract", () => {
  it("collects the vehicle keys required by the Technoliga callback", () => {
    const modal = read("app/franchize/components/CrewLeadModal.tsx");
    const api = read("app/api/franchize/callback-lead/route.ts");
    expect(modal).toContain('const isTechnoliga = slug === "technoliga"');
    expect(modal).toContain("vehicle_make: vehicleMake.trim()");
    expect(modal).toContain("vehicle_model: vehicleModel.trim()");
    expect(modal).toContain("quiz:");
    expect(api).toContain("function safeQuizVehicle(value: unknown)");
    expect(api).toContain("record.vehicle_make");
    expect(api).toContain("record.vehicle_model");
    expect(modal).toContain("if (!consent)");
  });

  it("keeps extra vehicle information optional and never requests identity documents", () => {
    const modal = read("app/franchize/components/CrewLeadModal.tsx");
    expect(modal).toContain("vehicle_year");
    expect(modal).toContain("vehicle_mileage_km");
    expect(modal).toContain("transmission: vehicleTransmission.trim()");
    expect(modal).toContain("symptoms");
    expect(modal).not.toContain("passport");
    expect(modal).not.toContain("driver_license");
  });

  it("traps keyboard focus and restores it to the CTA trigger", () => {
    const modal = read("app/franchize/components/CrewLeadModal.tsx");
    expect(modal).toContain("dialogRef.current?.querySelectorAll");
    expect(modal).toContain('if (e.key !== "Tab") return');
    expect(modal).toContain("triggerRef.current?.focus()");
    expect(modal).toContain('aria-labelledby="crew-lead-modal-title"');
  });

  it("uses Technoliga-specific copy while preserving the generic crew modal", () => {
    const landing = read("app/franchize/[slug]/landing/CrewPublicLanding.tsx");
    expect(landing).toContain('resolvedSlug === "technoliga"');
    expect(landing).toContain("данные автомобиля");
    expect(landing).toContain("применимость ГТМ-технологии");
  });

  it("provides a separate idempotent metadata patch to open the in-page form", () => {
    const patch = read("docs/crewDocs/technoliga-landing-intake-2026-12-07.sql");
    expect(patch).toContain("'{franchize,landing,sections}'");
    expect(patch).toContain("'{primaryCtaHref}'");
    expect(patch).toContain("'{buttonHref}'");
    expect(patch).toContain("where c.slug = 'technoliga'");
  });
});
