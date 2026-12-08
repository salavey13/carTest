import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..", "..");
const read = (path: string) => readFileSync(join(repo, path), "utf8");

describe("Technoliga operations kit", () => {
  it("documents the canonical routes, source-of-truth files and prioritized launch gaps", () => {
    const guide = read("docs/crewDocs/TECHNOLIGA_AGENT_ITERATION_GUIDE.md");
    expect(guide).toContain("`/technoliga`");
    expect(guide).toContain("`/franchize/technoliga`");
    expect(guide).toContain("`/franchize/technoliga/landing`");
    expect(guide).toContain("полноценная авторская landing");
    expect(guide).toContain("Не выдавать за доказанный технический факт");
    expect(guide).toContain("P0 — до публичного масштабирования");
    expect(guide).toContain("Не запрашивать паспортные данные");
    expect(guide).toContain("CrewPublicLanding.tsx");
  });

  it("includes distinct intake, estimate, work-order and measured-report templates", () => {
    const templates = [
      "TECHNOLIGA_VEHICLE_INTAKE_TEMPLATE.html",
      "TECHNOLIGA_SERVICE_ESTIMATE_TEMPLATE.html",
      "TECHNOLIGA_WORK_ORDER_TEMPLATE.html",
      "TECHNOLIGA_MEASUREMENT_REPORT_TEMPLATE.html",
    ].map((name) => read(`docs/crewDocs/${name}`));

    expect(templates[0]).toContain("Карточка автомобиля и обращения");
    expect(templates[1]).toContain("Предложение по услуге ГТМ");
    expect(templates[2]).toContain("Карта согласованных работ");
    expect(templates[3]).toContain("Протокол контрольных измерений");
    expect(templates.join("\n")).not.toContain("ООО «ТЕХНОЛОГИЯ»");
    expect(templates.join("\n")).toContain("{{customer_name}}");
    expect(templates[3]).toContain("не доказывает причинно-следственную связь");
  });

  it("keeps the launch kit consistent with the four unpriced service rows", () => {
    const launchKit = read("docs/TECHNOLIGA_LAUNCH_KIT_RU.md");
    const hydration = read("docs/crewDocs/technoliga-hydration-2026-12-06.sql");
    expect(launchKit).toContain("Four consultation/service catalogue rows");
    expect(launchKit).toContain("daily_price = NULL");
    expect(hydration).toContain("technoliga-svc-consult");
    expect(hydration).toContain("technoliga-svc-engine");
    expect(hydration).toContain("technoliga-svc-transmission");
    expect(hydration).toContain("technoliga-svc-complex");
  });

  it("uses a clearly labeled schematic engine visual and includes every service illustration in the gallery", () => {
    const visualPatch = read("docs/crewDocs/technoliga-visual-landing-2026-12-07.sql");
    const hero = read("public/images/technoliga/engine-cutaway-3d.svg");
    expect(visualPatch).toContain("/images/technoliga/engine-cutaway-3d.svg");
    expect(visualPatch).toContain("service-consult.svg");
    expect(hero).toContain("СХЕМАТИЧЕСКАЯ 3D-ИЛЛЮСТРАЦИЯ");
    expect(hero).toContain("НЕ ЧЕРТЁЖ ДЛЯ РЕМОНТА");
  });
});
