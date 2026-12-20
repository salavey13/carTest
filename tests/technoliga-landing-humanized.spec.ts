import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(__dirname, "../..");
const landing = readFileSync(resolve(root, "app/technoliga/TechnoligaLanding.tsx"), "utf8");
const route = readFileSync(resolve(root, "app/technoliga/page.tsx"), "utf8");
const design = readFileSync(resolve(root, "docs/crewDocs/TECHNOLIGA_DESIGN.md"), "utf8");

describe("Technoliga bespoke landing — human-first visual contract", () => {
  it("uses the uploaded cinematic hero for the page and social preview", () => {
    expect(landing).toContain("/carpix/technoliga/landing/hero.webp");
    expect(route).toContain("/carpix/technoliga/landing/hero.webp");
    expect(landing).not.toContain("technoliga-hero-bg-desktop.webp");
  });

  it("uses floating transparent imagery as decorative content, not proof", () => {
    expect(landing).toContain("/carpix/technoliga/landing/floating-engine.webp");
    expect(landing).toContain("/carpix/technoliga/landing/floating-transmission.webp");
    expect(landing).toContain("/carpix/technoliga/landing/floating-workshop.webp");
    expect(landing).toContain("pointer-events-none");
    expect(design).toContain("generated concept image");
    expect(design).toContain("not a photo of Technoliga's actual premises");
  });

  it("keeps a working mobile section menu and the existing lead flow", () => {
    expect(landing).toContain("lg:hidden");
    expect(landing).toContain('href="#approach"');
    expect(landing).toContain('data-lead-modal-open');
    expect(landing).toContain('<CrewLeadModal slug="technoliga"');
  });

  it("keeps technical claims and price guardrails visible", () => {
    expect(landing).toContain("не может автоматически дать одинаковый результат");
    expect(landing).toContain("не заменяет ремонт");
    expect(landing).toContain("не подтверждает заявленные для него показатели");
    expect(design).toContain("Do not invent treatment prices");
  });

  it("does not reintroduce the official-dealer claim before proof is supplied", () => {
    expect(landing).not.toContain("Официальный дилер ГТМ-технологии");
    expect(landing).not.toContain("ОФИЦИАЛЬНЫЙ ДИЛЕР ГТМ");
    expect(landing).toContain("<ol className=");
    expect(landing).not.toContain("rounded-[1.7rem] border border-[#8B263E]/15 bg-white/75");
  });
});
