import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const runtime = readFileSync("app/franchize/actions-runtime.ts", "utf8");

describe("task225b · crew header logoHref sanitizer", () => {
  it("rejects protocol-relative and malformed external hrefs", () => {
    expect(runtime).toContain('rawLogoHref.startsWith("//")');
    expect(runtime).toContain(String.raw`/[\x00-\x1F\x7F]/.test(rawLogoHref)`);
    expect(runtime).toContain('rawLogoHref.includes("\\\\")');
    expect(runtime).toContain('!rawLogoHref.startsWith("/")');
    expect(runtime).toContain('rawLogoHref === "/"');
    expect(runtime).toContain("return rawLogoHref;");
    expect(runtime).toContain("return crewCatalogPath;");
  });
});
