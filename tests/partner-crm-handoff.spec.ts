import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");

describe("Partner CRM research and standalone shell", () => {
  const page = read("app/partner-crm/page.tsx");
  const layout = read("components/layout/ClientLayout.tsx");

  it("offers a separate research brief on every prospect card", () => {
    expect(page).toContain("item.account_type === 'prospect'");
    expect(page).toContain("copyAccountResearchPrompt(item)");
    expect(page).toContain("Подготовить исследование");
    expect(page).toContain("account.website");
    expect(page).toContain("account.source_url");
    expect(page).toContain("account.hypothesis");
  });

  it("keeps research copy-only and protects CRM pipeline semantics", () => {
    const start = page.indexOf("const copyAccountResearchPrompt");
    const end = page.indexOf("const copyMorePrompt", start);
    const prompt = page.slice(start, end);
    expect(prompt).toContain("Не меняй CRM, pipeline, задачи, follow-up или историю событий");
    expect(prompt).toContain("Подготовленный текст — только draft, не касание");
    expect(prompt).toContain("Не превращай prospect в partner/client");
    expect(prompt).not.toContain("addPartnerCrmActivity(");
    expect(prompt).not.toContain("savePartnerCrmAccount(");
  });

  it("does not keep stale PR branch instructions in the copyable handoff", () => {
    expect(page).not.toContain("feat/partner-crm-v1");
    expect(page).toContain("PR #1403 (Partner CRM) и #1404 (Technoliga) уже были объединены в main");
    expect(page).toContain("production Supabase schema/migration history");
  });

  it("resolves /partner-crm to a standalone layout without global chrome", () => {
    expect(layout).toContain('partnerCrm: {');
    expect(layout).toContain('paths: ["/partner-crm"]');
    expect(layout).toContain('if (pathname === "/partner-crm" || pathname.startsWith("/partner-crm/"))');
    const theme = layout.slice(layout.indexOf("partnerCrm: {"), layout.indexOf("franchize: {", layout.indexOf("partnerCrm: {")));
    expect(theme).toContain("Header: null");
    expect(theme).toContain("Footer: null");
    expect(theme).toContain("BottomNav: null");
    expect(theme).toContain("hideStickyChat: true");
  });
  it("renders Full Package delivery progress separately from the relationship stage", () => {
    expect(page).toContain("readFullPackageProgress(selected?.metadata)");
    expect(page).toContain("metadata?.full_package");
    expect(page).toContain("Прогресс поставки — отдельно от этапа отношений в CRM.");
    expect(page).toContain("selectedFullPackage.steps.map((step, index)");
    expect(page).toContain('role="progressbar"');
    expect(page).toContain("aria-valuenow={percent}");
  });

  it("keeps Bike City visible as a concept demo, not an unapproved partner endorsement", () => {
    const landing = read("app/salavey13/Sly13LandingClient.tsx");
    expect(landing).toContain("Bike City · hospitality demo");
    expect(landing).toContain("Кейсы и демо");
    const partnerLogos = landing.split("const PARTNER_LOGOS = [")[1]?.split("const TICKER = [")[0] ?? "";
    expect(partnerLogos).not.toContain('title: "Bike City"');
  });

  it("documents Bike City module boundaries and does not claim unbuilt hospitality modules", () => {
    const launchPack = read("docs/crewDocs/BIKE_CITY_CREW_LAUNCH_PACK_RU.md");
    const migration = read("supabase/migrations/20261220120000_bike_city_partner_crm_and_roles.sql");
    expect(launchPack).toContain("Rental booking engine не равен бронированию в баре");
    expect(launchPack).toContain("POS / меню / склад бара");
    expect(launchPack).toContain("public.cars");
    expect(launchPack).toContain("type='event'");
    expect(launchPack).toContain("Ticket/Reservation checkout пока не реализован");
    expect(page).not.toContain("\nNaN\n");
    expect(migration).toContain("'bike-city','Bike City','prospect','researched'");
    expect(migration).toContain("'full_package'");
  });
});