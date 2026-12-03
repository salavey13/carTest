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

    root.classList.add("landing-motion-ready");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -48px 0px" },
    );

    targets.forEach((target, index) => {
      target.setAttribute("data-landing-reveal", "");
      target.style.setProperty("--landing-reveal-delay", `${Math.min(index % 4, 3) * 65}ms`);
      observer.observe(target);
    });

    return () => observer.disconnect();
  }, []);

  return null;
}
