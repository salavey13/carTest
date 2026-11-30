import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const read = (path: string) => readFileSync(join(ROOT, path), "utf8");

describe("salavey13 · developer portfolio case study", () => {
  const page = read("app/salavey13/Sly13LandingClient.tsx");

  it("exposes the case study in desktop/mobile navigation and the hero CTA", () => {
    expect(page).toContain('{ href: "#case-study", label: "Кейс SLY13" }');
    expect(page).toContain('href="#case-study"');
    expect(page).toContain('id="case-study"');
  });

  it("shows a clearly labeled real-business case, not fabricated product screenshots", () => {
    expect(page).toContain("case file / 001");
    expect(page).toContain("реальный бизнес-контекст");
    expect(page).toContain("VIP BIKE");
    expect(page).toContain("схема продукта");
    expect(page).toContain("Схема показывает основные уровни продукта");
  });

  it("documents the high-level stack and the connected user journey", () => {
    for (const item of [
      "Веб-витрина",
      "Telegram Mini App",
      "Next.js · TypeScript · бизнес-логика",
      "Supabase / PostgreSQL",
      "Документы и аналитика",
      "Роли и доступы",
      "Финансовые сценарии",
      "Клиентский путь",
      "Операционная работа",
      "Контроль и развитие",
    ]) {
      expect(page).toContain(item);
    }
  });

  it("includes concrete engineering decisions from the repository", () => {
    for (const item of [
      "engineering notes",
      "Страница переживает сбой БД",
      "Старые ссылки продолжают жить",
      "Редизайн не теряет заявки",
      "callback-lead",
    ]) {
      expect(page).toContain(item);
    }
  });

  it("links to the source, live crew storefront, and Mini App", () => {
    expect(page).toContain('href="https://github.com/salavey13/carTest"');
    expect(page).toContain('href="/franchize/vip-bike"');
    expect(page).toContain('href="https://t.me/oneBikePlsBot/sly13"');
  });

  it("preserves the existing feedback lead form", () => {
    expect(page).toContain('formSource="sly13-feedback-modal"');
    expect(page).toContain('landingPath="/salavey13"');
  });
});
