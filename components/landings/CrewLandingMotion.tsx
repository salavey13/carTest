"use client";

import { useEffect } from "react";

/**
 * Progressive section reveals borrowed from the LEORUS / SLY13 landing DNA.
 * The root only receives the motion-ready class after JS and IntersectionObserver
 * are available, so content remains visible in no-JS and unsupported browsers.
 */
export function CrewLandingMotion() {
  useEffect(() => {
    const root = document.querySelector(".crew-public-landing");
    if (!root || !("IntersectionObserver" in window)) return;

    const content = root.querySelector("[data-crew-landing-content]");
    const targets = content?.querySelectorAll<HTMLElement>(":scope > section");
    if (!targets?.length) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const remaining = new Set(targets);
    let fallbackTimer: number | undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          remaining.delete(entry.target as HTMLElement);
          if (remaining.size === 0 && fallbackTimer !== undefined) {
            window.clearTimeout(fallbackTimer);
            fallbackTimer = undefined;
          }
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -48px 0px" },
    );

    const revealAll = () => {
      targets.forEach((target) => target.classList.add("is-visible"));
      remaining.clear();
    };

    targets.forEach((target, index) => {
      target.setAttribute("data-landing-reveal", "");
      target.style.setProperty("--landing-reveal-delay", `${Math.min(index % 4, 3) * 65}ms`);
      observer.observe(target);
    });

    // Observe first, then hide. A bounded fallback prevents sections from
    // remaining invisible if an embedded browser drops observer callbacks.
    root.classList.add("landing-motion-ready");
    fallbackTimer = window.setTimeout(revealAll, 2400);

    return () => {
      observer.disconnect();
      if (fallbackTimer !== undefined) window.clearTimeout(fallbackTimer);
    };
  }, []);

  return null;
}
