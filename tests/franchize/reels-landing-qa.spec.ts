import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { normalizePublicLandingImageSrc } from "../../app/franchize/lib/public-image-src";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..", "..");
const read = (path: string) => readFileSync(join(repo, path), "utf8");

describe("shared public crew landing QA hardening", () => {
  it("normalizes legacy production image paths and rejects unsafe URLs", () => {
    expect(normalizePublicLandingImageSrc("/images/reels/reels-visual-growth.svg"))
      .toBe("/images/reels/reels-visual-growth.svg");
    expect(normalizePublicLandingImageSrc("v0-car-test.vercel.app/images/reels/reels-visual-growth.svg"))
      .toBe("/images/reels/reels-visual-growth.svg");
    expect(normalizePublicLandingImageSrc("/v0-car-test.vercel.app/images/reels/reels-visual-reels.svg"))
      .toBe("/images/reels/reels-visual-reels.svg");
    expect(normalizePublicLandingImageSrc("https://v0-car-test.vercel.app/images/reels/reels-visual-growth.svg"))
      .toBe("/images/reels/reels-visual-growth.svg");
    expect(normalizePublicLandingImageSrc("https://cdn.example.com/media/portrait.webp"))
      .toBe("https://cdn.example.com/media/portrait.webp");
    expect(normalizePublicLandingImageSrc("javascript:alert(1)")).toBe("");
    expect(normalizePublicLandingImageSrc("//cdn.example.com/image.webp")).toBe("");
    expect(normalizePublicLandingImageSrc("/images/../private.svg")).toBe("");
  });

  it("uses the shared landing renderer with a persistent editorial header", () => {
    const landing = read("app/franchize/[slug]/landing/CrewPublicLanding.tsx");
    const header = read("app/franchize/components/CrewHeader.tsx");
    expect(landing).toContain("normalizePublicLandingImageSrc");
    expect(landing).toContain("keepVisibleOnScroll");
    expect(header).toContain("keepVisibleOnScroll?: boolean");
    expect(header).toContain("const shouldCollapseHeader = isCompact && !keepVisibleOnScroll");
  });

  it("keeps the current lead intake modal keyboard-accessible", () => {
    const modal = read("app/franchize/components/CrewLeadModal.tsx");
    expect(modal).toContain("Escape, keyboard focus trap");
    expect(modal).toContain("dialogRef.current?.querySelectorAll");
    expect(modal).toContain("triggerRef.current?.focus()");
    expect(modal).toContain('aria-labelledby="crew-lead-modal-title"');
  });

  it("does not show Telegram auth toasts on public landing visits outside Telegram", () => {
    const context = read("contexts/AppContext.tsx");
    expect(context).toContain('const isPublicCrewLanding = /^\\/franchize\\/[^/]+\\/landing\\/?$/.test(pathname ?? "")');
    expect(context).toContain("const isOutsideTelegram = !restTelegramData.isInTelegramContext");
    expect(context).toContain("const isWebOnlyPage = isPublicCrewLanding && isOutsideTelegram");
    expect(context).toContain("!isWebOnlyPage && isTelegramWebApp");
  });

  it("keeps the Reels League interlude legible and reveals content if observer callbacks stall", () => {
    const landing = read("app/franchize/[slug]/landing/CrewPublicLanding.tsx");
    const motion = read("components/landings/CrewLandingMotion.tsx");
    const restBreak = read("components/landings/RestBreak.tsx");
    expect(landing).toContain('resolvedSlug === "reels-league" ? "#FFF8FF"');
    expect(restBreak).toContain("textShadow");
    expect(motion).toContain("fallbackTimer = window.setTimeout(revealAll, 2400)");
    expect(motion).toContain("prefers-reduced-motion");
  });
});
