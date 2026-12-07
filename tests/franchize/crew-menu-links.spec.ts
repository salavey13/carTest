import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(path, "utf8");

describe("crew metadata menu destinations", () => {
  it("resolves {slug} before classifying internal and external menu links", () => {
    const menu = read("app/franchize/modals/HeaderMenu.tsx");
    expect(menu).toContain('link.href.replaceAll("{slug}", crew.slug || "")');
    expect(menu).toContain("toInternalHref(resolvedHref)");
    expect(menu).toContain("href={resolvedHref}");
    expect(menu).not.toContain("toInternalHref(link.href)");
  });

  it("keeps the Technoliga contacts item on its dedicated page in both live seed sources", () => {
    const seed = read("supabase/seeds/technoliga.sql");
    const hydration = read("docs/crewDocs/technoliga-hydration-2026-12-06.sql");
    expect(seed).toContain('"/franchize/technoliga/contacts"');
    expect(hydration).toContain('"/franchize/technoliga/contacts"');
    expect(seed).not.toContain('{"href":"#contacts","label":"Контакты"}');
    expect(hydration).not.toContain('{"href":"#contacts","label":"Контакты"}');
  });
});
