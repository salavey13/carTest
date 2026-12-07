import { describe, expect, it } from "vitest";
import { normalizePublicLandingImageSrc } from "../../app/franchize/lib/public-image-src";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..", "..");
const read = (path: string) => readFileSync(join(repo, path), "utf8");

describe("Reels League and AI Factory landing QA hardening", () => {
  it("normalizes malformed local image paths without concatenating the site origin", () => {
    expect(normalizePublicLandingImageSrc("/images/reels/reels-visual-growth.svg"))
      .toBe("/images/reels/reels-visual-growth.svg");
    expect(normalizePublicLandingImageSrc("v0-car-test.vercel.app/images/reels/reels-visual-growth.svg"))
      .toBe("/images/reels/reels-visual-growth.svg");
    expect(normalizePublicLandingImageSrc("/v0-car-test.vercel.app/images/reels/reels-visual-reels.svg"))
      .toBe("/images/reels/reels-visual-reels.svg");
    expect(normalizePublicLandingImageSrc("https://v0-car-test.vercel.app/images/reels/reels-visual-growth.svg"))
      .toBe("/images/reels/reels-visual-growth.svg");
    expect(normalizePublicLandingImageSrc("https://v0-car-test.vercel.app/v0-car-test.vercel.app/images/reels/reels-visual-growth.svg"))
      .toBe("/images/reels/reels-visual-growth.svg");
    expect(normalizePublicLandingImageSrc("https://cdn.example.com/media/portrait.webp"))
      .toBe("https://cdn.example.com/media/portrait.webp");
    expect(normalizePublicLandingImageSrc("javascript:alert(1)")).toBe("");
    expect(normalizePublicLandingImageSrc("//cdn.example.com/image.webp")).toBe("");
    expect(normalizePublicLandingImageSrc("/images/../private.svg")).toBe("");
  });

  it("keeps the public landing header visible after the catalog header's compact threshold", () => {
    const header = read("app/franchize/components/CrewHeader.tsx");
    const landing = read("app/franchize/[slug]/landing/page.tsx");
    expect(header).toContain("keepVisibleOnScroll?: boolean");
    expect(header).toContain("const shouldCollapseHeader = isCompact && !keepVisibleOnScroll");
    expect(landing).toContain("keepVisibleOnScroll");
  });

  it("traps keyboard focus in the lead modal and restores the trigger", () => {
    const modal = read("app/franchize/components/CrewLeadModal.tsx");
    expect(modal).toContain('if (event.key !== "Tab") return');
    expect(modal).toContain("focusIsOutside");
    expect(modal).toContain("last.focus()");
    expect(modal).toContain("first.focus()");
    expect(modal).toContain("previouslyFocused.focus()");
    expect(modal).toContain("aria-labelledby=\"crew-lead-modal-title\"");
  });

  it("does not surface Telegram authentication errors on direct public landing visits", () => {
    const context = read("contexts/AppContext.tsx");
    expect(context).toContain('const isPublicCrewLanding = /^\\/franchize\\/[^/]+\\/landing\\/?$/.test(pathname ?? "")');
    expect(context).toContain("const isOutsideTelegram = !restTelegramData.isInTelegramContext");
    expect(context).toContain("(isPublicCrewLanding && isOutsideTelegram)");
  });

  it("keeps the interlude caption readable and reveals content if observer callbacks are lost", () => {
    const landing = read("app/franchize/[slug]/landing/page.tsx");
    const motion = read("components/landings/CrewLandingMotion.tsx");
    const restBreak = read("components/landings/RestBreak.tsx");
    expect(landing).toContain('resolvedSlug === "reels-league" ? "#FFF8FF"');
    expect(restBreak).toContain("textShadow");
    expect(motion).toContain("fallbackTimer = window.setTimeout(revealAll, 2400)");
    expect(motion).toContain("prefers-reduced-motion");
  });
});
