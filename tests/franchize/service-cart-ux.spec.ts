import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(path, "utf8");

describe("service crew cart experience", () => {
  const cart = read("app/franchize/components/CartPageClient.tsx");
  const summary = read("app/franchize/components/cart/OrderSummary.tsx");
  const itemCard = read("app/franchize/components/cart/CartItemCard.tsx");
  const cartRoute = read("app/franchize/[slug]/cart/page.tsx");

  it("does not load or display saved rental passport/license prompts for service crews", () => {
    expect(cart).toContain("if (crewIsServiceOnly || !dbUser?.user_id) return");
    expect(cart).toContain("{!crewIsServiceOnly && isReturningUser && (");
  });

  it("uses enquiry language and hides rental promo controls for all-service carts", () => {
    expect(cart).toContain("Проверьте выбранные услуги и комментарии перед отправкой заявки");
    expect(cart).toContain("{!isQuoteOnlyServiceCart && (");
    expect(cart).toContain("удалить эту услугу из корзины");
  });

  it("never presents an unpriced service line as a daily rental price", () => {
    expect(itemCard).toContain('line.flowType === "service" ?');
    expect(itemCard).toContain("Стоимость после оценки");
    expect(itemCard).toContain('"После оценки"');
  });

  it("never presents an unpriced service enquiry as a zero-ruble payable order", () => {
    expect(summary).toContain('l.lineTotal > 0 ?');
    expect(summary).toContain("Будет согласована после оценки");
    expect(summary).toContain("Сейчас вы отправляете запрос на консультацию, а не оплачиваете заказ.");
    expect(summary).toContain("Стоимость отдельных услуг будет согласована после оценки.");
    expect(summary).toContain("!(isAllService && hasUnpricedService)");
  });

  it("uses service-specific page metadata for service catalogues", () => {
    expect(cartRoute).toContain('const isServiceCrew = items.length > 0 && items.every((item) => item.type === "service")');
    expect(cartRoute).toContain('sectionTitle: isServiceCrew ? "Заявка на услуги"');
  });
});
