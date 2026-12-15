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

  it("positions Pavel as an experienced independent product builder, not a job applicant", () => {
    expect(page).toContain("13 лет в разработке");
    expect(page).toContain("oneSitePlsBot");
    expect(page).toContain("ИИ здесь — ускоритель");
    expect(page).toContain("я оставляю за собой.");
    expect(page).not.toContain("Самоучка, который");
    expect(page).not.toContain("хочу присоединиться к команде");
    expect(page).not.toContain("практическим тестовым заданием");
    expect(page).toContain("Инженерный фундамент");
    expect(page).toContain("Поворот к продукту");
    expect(page).toContain("Своя мастерская");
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

  it("replaces the old phone-first form with the Telegram-native qualification gate (task241: inline, not a page blocker)", () => {
    expect(page).toContain('from "./Salavey13QualificationGate"');
    expect(page).toContain("<GatePainBand");
    expect(page).toContain("<GateQualificationBand");
    expect(page).not.toContain("<Salavey13QualificationGate palette={p} />");
    expect(read("app/salavey13/Salavey13QualificationGate.tsx")).toContain("Поздравляем. У тебя есть шанс.");
    expect(page).not.toContain("import FeedbackModal");
    expect(page).not.toContain("<FeedbackModal");
  });

  it("enforces qualification on the server and derives problem labels from an allowlist", () => {
    const api = read("app/api/salavey13/qualification/route.ts");
    expect(api).toContain("Object.prototype.hasOwnProperty.call(QUALIFICATION_PROBLEMS, id)");
    expect(api).toContain('readiness !== "ready"');
    expect(api).toContain('["budget", "discuss"].includes(budget)');
    expect(api).toContain("computeTelegramWebAppHash(initData, botToken)");
    expect(api).toContain("telegram_user_id: userId");
    const gate = read("app/salavey13/Salavey13QualificationGate.tsx");
    expect(gate).toContain('useState("");'); // role, readiness, and budget require explicit answers
    expect(gate).toContain('const canSubmit = Boolean(role) && readiness === "ready"');
  });
  it("sends progressive Telegram activity pings without early review buttons", () => {
    const gate = read("app/salavey13/Salavey13QualificationGate.tsx");
    const activity = read("app/api/salavey13/activity/route.ts");
    expect(gate).toContain('notifyActivity("visit")');
    expect(gate).toContain('notifyGateOnce("gate_1_passed")');
    expect(gate).toContain('notifyGateOnce("gate_2_passed")');
    expect(gate).toContain('notifyGateOnce("gate_3_role_passed")');
    expect(gate).toContain('notifyGateOnce("gate_4_readiness_passed")');
    expect(gate).toContain('notifyGateOnce("gate_5_budget_passed")');
    expect(activity).toContain('visit: {');
    expect(activity).toContain('gate_1_passed: {');
    expect(activity).toContain('gate_2_passed: {');
    expect(activity).toContain('gate_3_role_passed: {');
    expect(activity).toContain('gate_4_readiness_passed: {');
    expect(activity).toContain('gate_5_budget_passed: {');
    expect(activity).toContain('computeTelegramWebAppHash(initData, botToken)');
    expect(activity).toContain('from("salavey13_activity_events")');
    expect(activity).not.toContain("inline_keyboard");
  });
});
