import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");

describe("Technoliga educational landing content", () => {
  const page = read("app/technoliga/TechnoligaLanding.tsx");
  const metadata = read("app/technoliga/page.tsx");

  it("explains tribology, lubrication regimes and the GTM hypothesis with appropriate caveats", () => {
    expect(page).toContain("Основы трибологии");
    expect(page).toContain("граничной смазки");
    expect(page).toContain("Что такое ГТМ");
    expect(page).toContain("механизм образования таких покрытий изучен не полностью");
    expect(page).toContain("не универсальная формула для всех продуктов");
    expect(page).toContain("техническим паспортом и официальной инструкцией производителя");
  });

  it("covers suitability, diagnostics and repeatable before/after measurements", () => {
    expect(page).toContain("Сначала понять состояние. Потом выбирать процедуру.");
    expect(page).toContain("совместимость проверяется отдельно");
    expect(page).toContain("нельзя подменять диагностику обработкой");
    expect(page).toContain("сопоставимых условий");
    expect(page).toContain("не реальный протокол испытаний");
  });

  it("links to technical reading without presenting it as proof of the specific product", () => {
    expect(page).toContain("https://vimtsm.ru/wp-content/uploads/2019/03/129_2017.pdf#page=25");
    expect(page).toContain("https://www.nanoindustry.su/journal/article/3794");
    expect(page).toContain("https://link.springer.com/article/10.1007/s40544-022-0637-2");
    expect(page).toContain("не подтверждает заявленные для него показатели");
    expect(metadata).toContain("о трибологии, геотрибомодификаторах трения");
  });
});
