import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const winterSale = readFileSync(join(root, "components/landing/vip-bike/WinterSale.tsx"), "utf8");
const crewHeader = readFileSync(join(root, "app/franchize/components/CrewHeader.tsx"), "utf8");
const startParamRouter = readFileSync(join(root, "hooks/useStartParamRouter.ts"), "utf8");
const saleLanding = readFileSync(join(root, "app/franchize/components/SaleBikeLandingClient.tsx"), "utf8");
const buyPage = readFileSync(join(root, "app/franchize/[slug]/market/[bike_id]/buy/page.tsx"), "utf8");

describe("VIP BIKE winter sale navigation", () => {
  it("sends general winter-sale CTAs to the main catalog's sale tab", () => {
    expect(winterSale).toContain('const SALES_HREF = "/franchize/vip-bike?mode=sale#catalog-sections"');
    expect(winterSale).not.toContain("/franchize/vip-bike/sales");
    expect(crewHeader).toContain('`?mode=${pill.key}`');
  });

  it("routes sale_<bike-id> deep links to the specific buy landing", () => {
    expect(startParamRouter).toContain('paramToProcess.startsWith("sale_")');
    expect(startParamRouter).toContain('resolveFranchizeVehicleLink(paramToProcess, "buy")');
    expect(startParamRouter).toContain('/market/${encodeURIComponent(resolvedVehicle)}/buy');
  });

  it("keeps the purchase page focused instead of appending duplicate legacy hero sections", () => {
    expect(buyPage).toContain("<SaleBikeLanding");
    expect(buyPage).not.toContain("<FranchizeHero");
    expect(buyPage).not.toContain("<FranchizePageShell");
  });

  it("uses purchase as the mobile sticky primary action and never exposes the old fake phone", () => {
    expect(saleLanding).toContain('onClick={handleAddToCart}');
    expect(saleLanding).toContain('"Купить"');
    expect(saleLanding).not.toContain("+79999005588");
    expect(saleLanding).toContain("Telegram Stars");
  });
});
