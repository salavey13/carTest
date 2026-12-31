"use client";

import { useEffect, useRef, useState } from "react";

const DESKTOP_HD_QUERY = "(min-width: 1024px)";

type ToxicHeroArtProps = {
  /** Lightweight 533x800 artwork, rendered immediately (LCP element). */
  src: string;
  /** Full-detail 1024x1536 artwork, swapped in on desktop after it decodes. */
  hdSrc: string;
};

/**
 * Two-step hero artwork load: the light png paints instantly, then — on
 * desktop viewports only — the full-detail png is fetched off the critical
 * path and swapped in once decoded, so the upgrade itself never blocks.
 */
export function ToxicHeroArt({ src, hdSrc }: ToxicHeroArtProps) {
  const [currentSrc, setCurrentSrc] = useState(src);
  const swappedRef = useRef(false);

  useEffect(() => {
    if (swappedRef.current || hdSrc === src) return;
    const media = window.matchMedia(DESKTOP_HD_QUERY);
    let cancelled = false;

    const preloadHd = () => {
      if (swappedRef.current || cancelled) return;
      const probe = new Image();
      probe.src = hdSrc;
      const swap = () => {
        if (!cancelled && !swappedRef.current) {
          swappedRef.current = true;
          setCurrentSrc(hdSrc);
        }
      };
      if (typeof probe.decode === "function") {
        probe.decode().then(swap, () => {
          probe.onload = swap;
        });
      } else {
        probe.onload = swap;
      }
    };

    const onDesktopChanged = (event: MediaQueryListEvent) => {
      if (event.matches) preloadHd();
    };

    if (media.matches) preloadHd();
    media.addEventListener("change", onDesktopChanged);
    return () => {
      cancelled = true;
      media.removeEventListener("change", onDesktopChanged);
    };
  }, [hdSrc, src]);

  return (
    <img
      src={currentSrc}
      alt=""
      width={1024}
      height={1536}
      draggable={false}
      decoding="async"
    />
  );
}
