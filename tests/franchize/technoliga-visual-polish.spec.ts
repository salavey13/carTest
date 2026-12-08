import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (path: string) => readFileSync(join(repo, path), "utf8");

describe("Technoliga visual landing polish", () => {
  it("uses a standalone ClientLayout theme for the canonical route", () => {
    const layout = read("components/layout/ClientLayout.tsx");
    expect(layout).toContain('technoliga: {');
    expect(layout).toContain('paths: ["/technoliga"]');
    expect(layout).toContain('if (pathname === "/technoliga" || pathname.startsWith("/technoliga/"))');
    expect(layout).toContain('return THEME_CONFIG.technoliga;');
  });

  it("preserves the supplied monogram as a transparent, accurately traced SVG", () => {
    const logo = read("public/images/technoliga/logo.svg");
    expect(logo).toContain('viewBox="0 0 1254 1254"');
    expect(logo).toContain('fill-rule="evenodd"');
    expect(logo).toContain('linearGradient id="mark"');
    expect(logo).toContain("M606,101");
    expect(logo).not.toContain("#FFF8F5");
  });

  it("renders image-led two-column visual gallery cards", () => {
    const landing = read("app/franchize/[slug]/landing/CrewPublicLanding.tsx");
    expect(landing).toContain('case "gallery":');
    expect(landing).toContain('sm:grid-cols-2');
    expect(landing).toContain('min-h-[22rem]');
    expect(landing).toContain('group-hover:scale-[1.045]');
  });

  it("includes additional conceptual technical visuals with clear disclaimers", () => {
    const sql = read("docs/crewDocs/technoliga-visual-polish-2026-12-07.sql");
    const surface = read("public/images/technoliga/friction-surface-study.svg");
    const transmission = read("public/images/technoliga/transmission-detail.svg");
    const measurement = read("public/images/technoliga/diagnostics-report.svg");
    expect(sql).toContain("engine-cutaway-3d.svg");
    expect(sql).toContain("friction-surface-study.svg");
    expect(sql).toContain("transmission-detail.svg");
    expect(sql).toContain("diagnostics-report.svg");
    expect(surface).toContain("CONCEPTUAL VIEW");
    expect(transmission).toContain("CONCEPTUAL VIEW");
    expect(measurement).toContain("BEFORE / AFTER");
  });
});
