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
    expect(bespoke).toContain("Дайте двигателю");
    expect(bespoke).toContain('id="technology"');
    expect(bespoke).toContain('href="/technoliga"');
  });

  it("keeps /franchize/[slug]/landing generic for Technoliga and every other crew", () => {
    expect(sharedRoute).toContain('pathSuffix: "/landing"');
    expect(sharedRoute).toContain("return <CrewPublicLanding");
    expect(sharedRoute).not.toContain("TechnoligaLanding");
    expect(sharedRoute).not.toContain("redirect");
    expect(sharedRenderer).toContain('const landingPath = `/franchize/${resolvedSlug}/landing`;');
  });

  it("uses a clean centered vector emblem", () => {
    expect(logo).toContain('viewBox="0 0 256 256"');
    expect(logo).toContain('circle cx="128" cy="128" r="119"');
    expect(logo).toContain('fill="#FFF8F5"');
  });
});
