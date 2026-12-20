import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..", "..");
const read = (path: string) => readFileSync(join(repo, path), "utf8");

describe("Technoliga bespoke and generated landing routes", () => {
  const bespoke = read("app/technoliga/TechnoligaLanding.tsx");
  const bespokeRoute = read("app/technoliga/page.tsx");
  const sharedRoute = read("app/franchize/[slug]/landing/page.tsx");
  const sharedRenderer = read("app/franchize/[slug]/landing/CrewPublicLanding.tsx");
  const logo = read("public/images/technoliga/logo.svg");

  it("renders the authored Technoliga composition at /technoliga", () => {
    expect(bespokeRoute).toContain("return <TechnoligaLanding />");
    expect(bespokeRoute).toContain('canonicalPath: "/technoliga"');
    expect(bespokeRoute).not.toContain("CrewPublicLanding");
    expect(bespoke).toContain("Сначала — состояние агрегата. Потом — решение.");
    expect(bespoke).toContain("technoliga-logo-transparent.png");
    expect(bespoke).not.toContain("/images/technoliga/logo.svg");
    expect(bespoke).toContain('id="technology"');
    expect(bespoke).toContain('href="/technoliga"');
    expect(bespoke).toContain('import CrewLeadModal from "../franchize/components/CrewLeadModal"');
    expect(bespoke.match(/data-lead-modal-open/g)?.length).toBe(4);
    expect(bespoke).not.toContain('href={CONTACT}');
    expect(bespoke).toContain('slug="technoliga"');
    expect(bespoke).toContain('landingPath="/technoliga"');
    expect(bespoke).toContain("</main>");
    expect(bespoke).toContain("<CrewLeadModal");
  });

  it("keeps /franchize/[slug]/landing generic for Technoliga and every other crew", () => {
    expect(sharedRoute).toContain('pathSuffix: "/landing"');
    expect(sharedRoute).toContain("return <CrewPublicLanding");
    expect(sharedRoute).not.toContain("TechnoligaLanding");
    expect(sharedRoute).not.toContain("redirect");
    expect(sharedRenderer).toContain('const landingPath = `/franchize/${resolvedSlug}/landing`;');
  });

  it("uses the supplied monogram geometry without a white background", () => {
    expect(logo).toContain('viewBox="0 0 1254 1254"');
    expect(logo).toContain('fill-rule="evenodd"');
    expect(logo).toContain('linearGradient id="mark"');
    expect(logo).toContain("M606,101");
    expect(logo).not.toContain("#FFF8F5");
  });
});
