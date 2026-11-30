import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { TOUR_FEATURES } from "../../components/roman-gift/tourFeatures";

const landing = readFileSync("app/salavey13/Sly13LandingClient.tsx", "utf8");

describe("/salavey13 · feature-tour proof gallery", () => {
  it("uses a curated mix of customer and operational screenshots from the tour catalog", () => {
    const block = landing.match(/const CASE_STUDY_SCREENS = \[([\s\S]*?)\n\] as const;/)?.[1];
    expect(block).toBeTruthy();
    const keys = [...(block || "").matchAll(/key: "([^"]+)"/g)].map((match) => match[1]);

    expect(keys).toEqual([
      "storefront",
      "configurator",
      "cart",
      "profile",
      "bikes",
      "sales",
      "season_stats",
      "contacts",
    ]);
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of keys) {
      const feature = TOUR_FEATURES.find((item) => item.key === key);
      expect(feature?.preview, `missing tour screenshot for ${key}`).toBeTruthy();
    }
  });

  it("renders the screenshot from the feature-tour catalog and links to that feature", () => {
    expect(landing).toContain("TOUR_FEATURES.find((item) => item.key === screen.key)");
    expect(landing).toContain("src={feature.preview}");
    expect(landing).toContain("href={feature.href}");
  });
});
