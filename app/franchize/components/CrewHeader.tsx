// /app/franchize/components/CrewHeader.tsx
"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Menu, Send, Snowflake, Wrench } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { CatalogItemVM, FranchizeCrewVM } from "../actions";
import { isRailPillVisible } from "../lib/crew-rail";
import { HeaderMenu } from "../modals/HeaderMenu";
import { FranchizeProfileButton, CrewButtonErrorBoundary } from "./FranchizeProfileButton";
import { FloatingCartIconLinkBySlug } from "./FloatingCartIconLinkBySlug";
import { useDisplayMode } from "./DisplayModeContext";
import { useAppContext } from "@/contexts/AppContext";
import { useFranchizeCart } from "../hooks/useFranchizeCart";
import { useResolvedPalette } from "../lib/useResolvedPalette";
import { useFranchizeTheme } from "../hooks/useFranchizeTheme";
import { useTelegramContentSafeTop, useIsMobileLayout } from "../hooks/useTelegramContentSafeTop";
import {
  FRANCHIZE_HEADER_CORNER_GUARD_STYLE,
  FRANCHIZE_HEADER_SAFE_AREA_STYLE,
  resolveFranchizeHeaderPaddingTop,
} from "../lib/route-cta-policy";
import type { FranchizeSectionLink } from "../lib/section-links";
import { hasRentPrice, hasSalePrice, hasServicePrice, hasEquipmentPrice, isPublishedEvent } from "../lib/catalog-utils";
import { resolveCrewTabLabels, type FranchizeTabKey } from "../lib/crew-ui";
import { readablePaletteTextOnColor, withAlpha } from "../lib/theme";

const EQUIPMENT_PATH = "equipment";
import { SHOW_CART } from "@/lib/feature-flags";
import {
  ensureSpookyKeyframes,
  getFirstLetter,
  sanitizeAccentColor,
  SpookyLetter,
  SPOOKY_ACCENT_VAR,
} from "@/app/franchize/lib/spooky-avatar";

interface CrewHeaderProps {
  crew: FranchizeCrewVM;
  activePath: string;
  groupLinks?: string[];
  sectionLinks?: FranchizeSectionLink[];
  items?: CatalogItemVM[];
  showRail?: boolean;
  /** Keep public editorial landing navigation visible while scrolling. */
  keepVisibleOnScroll?: boolean;
  conversionHomeHref?: string;
  conversionContactHref?: string;
}

export function CrewHeader({
  crew,
  activePath,
  groupLinks = [],
  sectionLinks = [],
  items,
  showRail = true,
  keepVisibleOnScroll = false,
  conversionHomeHref,
  conversionContactHref,
}: CrewHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isCompact, setIsCompact] = useState(false);
  const shouldCollapseHeader = isCompact && !keepVisibleOnScroll;
  const pathname = usePathname();
  const { displayMode, setDisplayMode, isTransitioning } = useDisplayMode();
  const { isInTelegramContext } = useAppContext();
  // FIX (2026-08-28, iter14): top padding policy moved to route-cta-policy —
  // resolveFranchizeHeaderPaddingTop. MOBILE Telegram layouts get
  // max(exact-clearance, 96px floor) so the native fullscreen buttons can
  // never cover the action row (clients under-report / lie about fullscreen);
  // wide/desktop layouts keep the compact padding.
  const tgContentSafeTop = useTelegramContentSafeTop();
  const isMobileLayout = useIsMobileLayout();
  const router = useRouter();
  const mainCatalogPath = `/franchize/${crew.slug}`;
  const isOnCatalogPage = pathname === mainCatalogPath || pathname === `${mainCatalogPath}/`;
  const isConversionHeader = Boolean(conversionHomeHref && conversionContactHref);
  const headerLogoHref = conversionHomeHref || crew.header.logoHref || mainCatalogPath;
  const prevPathnameRef = useRef<string | null>(null);

  // Apply franchize theme CSS variables
  useFranchizeTheme(crew.theme);

  const palette = useResolvedPalette(crew.theme);
  const activePillText = readablePaletteTextOnColor(palette.accentMain, palette);
  const { itemCount } = useFranchizeCart(crew.slug);

  // Rail labels/visibility are crew-configurable via metadata.franchize.ui
  // (hydration SQL): ui.tabLabels overrides pill captions, ui.hiddenTabs hides
  // pills (sanitizer refuses to hide ALL of them). Defaults = classic rail.
  const tabLabels = resolveCrewTabLabels(crew.ui);
  const hiddenTabs = new Set<FranchizeTabKey>(crew.ui?.hiddenTabs ?? []);
  // 2026-09-27: the «Хранение» rail pill is ALSO gated on the crew's storage
  // config — the VM hydrates it through resolveStorageConfig, which keeps the
  // legacy rule (vip-bike ON unless the crew explicitly opts out) built in.
  const storageEnabled = crew.storage?.enabled ?? false;
  // 2026-11-20 (boss): «Запчасти» is a hardcoded vip-bike list (Surge CSV).
  // Another crew sees the pill only when it owns parts in Supabase
  // (public.cars type="parts", counted by the hydration query → partsCount).
  const partsAvailable = crew.slug === "vip-bike" || (crew.partsCount ?? 0) > 0;

  // ── Logo loading state machine ──
  const [brokenLogoUrls, setBrokenLogoUrls] = useState<Record<string, true>>({});
  const [logoLoaded, setLogoLoaded] = useState(false);
  const [logoDissolved, setLogoDissolved] = useState(false);

  const logoUrl = crew.header.logoUrl || crew.logoUrl || "";
  const accentMain = palette.accentMain;

  // Reset loading/dissolve state when logo URL changes
  useEffect(() => {
    setLogoLoaded(false);
    setLogoDissolved(false);
  }, [logoUrl]);

  // Inject spooky keyframes once
  useEffect(() => {
    ensureSpookyKeyframes();
  }, []);

  // Reset state when navigating away from main catalog
  useEffect(() => {
    const prev = prevPathnameRef.current;
    prevPathnameRef.current = pathname;

    if (prev !== null && prev !== pathname && pathname !== mainCatalogPath) {
      // reserved for future cleanup
    }
  }, [pathname, mainCatalogPath]);

  // ── Close menu on route change (safety net) ──
  useEffect(() => {
    if (menuOpen) {
      setMenuOpen(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // --- FIXED: Hysteresis Scroll Listener ---
  useEffect(() => {
    const onScroll = () => {
      setIsCompact((prev) => {
        const scrollY = window.scrollY;
        if (!prev && scrollY > 90) {
          return true;
        }
        if (prev && scrollY < 13) {
          return false;
        }
        return prev;
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const headerPaddingTop = resolveFranchizeHeaderPaddingTop({
    inTelegram: isInTelegramContext,
    mobileLayout: isMobileLayout,
    contentSafeTopPx: tgContentSafeTop,
  });

  return (
    <header
      className="sticky top-0 z-50 border-b pb-2 backdrop-blur-2xl"
      style={{
        ...FRANCHIZE_HEADER_SAFE_AREA_STYLE,
        paddingTop: headerPaddingTop,
        // FIX 6: isolation creates a proper stacking context for the entire header.
        isolation: "isolate",
        borderColor: crew.theme.isAuto ? "var(--franchize-border-soft)" : palette.borderSoft,
        backgroundColor: crew.theme.isAuto
          ? "var(--franchize-bg-card)"
          : withAlpha(palette.bgCard, 0.94),
        color: crew.theme.isAuto ? "var(--franchize-text-primary)" : palette.textPrimary,
        ["--crew-header-text" as string]: crew.theme.isAuto
          ? "var(--franchize-text-primary)"
          : palette.textPrimary,
        ["--crew-header-card" as string]: crew.theme.isAuto
          ? "var(--franchize-bg-card)"
          : palette.bgCard,
        ["--crew-header-base" as string]: crew.theme.isAuto
          ? "var(--franchize-bg-base)"
          : palette.bgBase,
        ["--crew-header-border" as string]: crew.theme.isAuto
          ? "var(--franchize-border-soft)"
          : palette.borderSoft,
        ["--crew-header-accent" as string]: crew.theme.isAuto
          ? "var(--franchize-accent-main)"
          : palette.accentMain,
        ["--crew-header-accent-text" as string]: activePillText,
      }}
    >
      {/*
        FIX 2: Removed overflow-hidden from this wrapper.
        The old overflow-hidden + translateY created a hit-testing boundary.
      */}
      <div className="mx-auto w-full max-w-7xl">
        {/*
          FIX 1: Grid layout "44px 1fr auto" (3 cols, 3 children).
          FIX 3: Removed translateY(0.45rem) from non-compact transform.
        */}
        <div
          style={{
            ...FRANCHIZE_HEADER_CORNER_GUARD_STYLE,
            display: "grid",
            gridTemplateColumns: "44px 1fr auto",
            alignItems: "center",
            gap: "0.75rem",
            maxHeight: shouldCollapseHeader ? 0 : 112,
            opacity: shouldCollapseHeader ? 0 : 1,
            paddingBottom: shouldCollapseHeader ? 0 : "0.5rem",
            transform: shouldCollapseHeader ? "scaleY(0.85) translateY(-6px)" : "scaleY(1) translateY(0)",
            transformOrigin: "top center",
            transition: "transform 0.35s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease, padding 0.3s ease, max-height 0.32s ease",
            pointerEvents: shouldCollapseHeader ? "none" : "auto",
          }}
        >
          {isConversionHeader ? (
            <Link
              href={conversionHomeHref!}
              aria-label="Вернуться на главную страницу аренды"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 pointer-events-auto"
              style={{
                backgroundColor: crew.theme.isAuto
                  ? "var(--franchize-bg-base)"
                  : withAlpha(palette.bgBase, 0.8),
                color: crew.theme.isAuto ? "var(--franchize-text-primary)" : palette.textPrimary,
              }}
            >
              <ArrowLeft className="h-5 w-5" aria-hidden />
            </Link>
          ) : (
            <button
              type="button"
              aria-label={crew.slug === "reels-league" ? "Открыть меню команды" : "Открыть меню экипажа"}
              aria-expanded={menuOpen}
              aria-controls="franchize-header-menu"
              onClick={() => setMenuOpen(true)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 pointer-events-auto"
              style={{
                backgroundColor: crew.theme.isAuto
                  ? "var(--franchize-bg-base)"
                  : withAlpha(palette.bgBase, 0.8),
                color: crew.theme.isAuto ? "var(--franchize-text-primary)" : palette.textPrimary,
              }}
            >
              <Menu className="h-5 w-5" aria-hidden />
            </button>
          )}

          {/* HEADER LOGO — PURE SPA LINK */}
          {/*
            FIX 4: Removed z-10 from logo Link className.
            FIX 5: Added justify-self-center to constrain clickable area.
          */}
          <Link
            href={headerLogoHref}
            aria-label={`На главную страницу ${crew.header.brandName}`}
            className="relative mx-auto flex flex-col items-center text-center cursor-pointer hover:opacity-90 transition-opacity justify-self-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <div
              className="relative h-12 w-12 min-h-12 min-w-12 overflow-hidden rounded-full border shadow-lg"
              style={{
                borderColor: accentMain,
                // 2026-10-18: transparent circle bg — logos with transparent
                // backgrounds (e.g. moto-selection's 2:1 tildacdn PNG) must
                // show the page behind them, not a filled disc (boss: «bg is
                // transparent btw, so no need to fill empty space with color»).
                backgroundColor: "transparent",
              }}
            >
              {logoUrl ? (
                !brokenLogoUrls[logoUrl] ? (
                  <>
                    <Image
                      src={logoUrl}
                      unoptimized
                      alt={`${crew.header.brandName} logo`}
                      fill
                      sizes="48px"
                      // 2026-10-18: object-contain — wide (2:1) logos must fit
                      // INSIDE the round icon uncropped; object-cover used to
                      // slice their sides off. With contain + transparent bg
                      // the letterbox area just shows the page.
                      className="object-contain"
                      onLoad={() => setLogoLoaded(true)}
                      onError={() => {
                        setBrokenLogoUrls((prev) => ({ ...prev, [logoUrl]: true }));
                      }}
                    />
                    {!logoDissolved && (
                      <span
                        className="absolute inset-0 z-10 flex items-center justify-center text-2xl font-bold select-none"
                        style={{
                          color: accentMain,
                          [SPOOKY_ACCENT_VAR as string]: sanitizeAccentColor(accentMain),
                          animation: logoLoaded
                            ? "ghostDissolve 0.8s ease-out forwards"
                            : "spookyPulse 3s ease-in-out infinite, spookyFlicker 5s steps(1) infinite",
                        }}
                        onAnimationEnd={() => {
                          if (logoLoaded) setLogoDissolved(true);
                        }}
                      >
                        {getFirstLetter(crew.header.brandName)}
                      </span>
                    )}
                  </>
                ) : (
                  <SpookyLetter letter={getFirstLetter(crew.header.brandName)} color={accentMain} sizeClass="text-2xl" />
                )
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center px-2 text-[10px] font-semibold uppercase tracking-wide"
                  style={{ color: accentMain }}
                >
                  {crew.header.brandName}
                </div>
              )}
            </div>
          </Link>

          {/*
            FIX: Wrap FranchizeProfileButton in CrewButtonErrorBoundary
            at the CALL SITE with resetKey=pathname for recovery.
            v4 of FranchizeProfileButton always renders DropdownMenu
            (no more !hasUser early return), so this boundary is just
            a safety net for unexpected runtime errors.

            FIX: pointerEvents conditional on isCompact.
            When compact, the entire grid row is hidden (opacity 0, maxHeight 0)
            and pointerEvents: "none" on the parent. But this child div
            previously had pointerEvents: "auto" which overrode the parent's
            "none" — causing rail pills that overlap the profile icon area
            to click through to the invisible profile button.
            Now it respects the compact state.
          */}
          {isConversionHeader ? (
            <a
              href={conversionContactHref!}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="Написать менеджеру в Telegram"
              className="relative z-[2] inline-flex h-11 w-11 items-center justify-center justify-self-end rounded-xl transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                backgroundColor: crew.theme.isAuto
                  ? "var(--franchize-bg-base)"
                  : withAlpha(palette.bgBase, 0.8),
                color: crew.theme.isAuto ? "var(--franchize-text-primary)" : palette.textPrimary,
                pointerEvents: shouldCollapseHeader ? "none" : "auto",
              }}
            >
              <Send className="h-5 w-5" aria-hidden />
            </a>
          ) : (
          <div className="flex items-center gap-2 justify-self-end relative z-[2] pointer-events-auto" style={{ pointerEvents: shouldCollapseHeader ? "none" : "auto" }}>
            <CrewButtonErrorBoundary
              bgColor={crew.theme.isAuto ? "var(--franchize-bg-base)" : withAlpha(palette.bgBase, 0.8)}
              textColor={crew.theme.isAuto ? "var(--franchize-text-primary)" : palette.textPrimary}
              borderColor={crew.theme.isAuto ? "var(--franchize-border-soft)" : palette.borderSoft}
              resetKey={pathname}
            >
              <FranchizeProfileButton
                bgColor={crew.theme.isAuto ? "var(--franchize-bg-base)" : withAlpha(palette.bgBase, 0.8)}
                textColor={crew.theme.isAuto ? "var(--franchize-text-primary)" : palette.textPrimary}
                borderColor={crew.theme.isAuto ? "var(--franchize-border-soft)" : palette.borderSoft}
                currentSlug={crew.slug}
                telegramBotUsername={crew.contacts.telegramBotUsername}
                crewUi={crew.ui ?? null}
              />
            </CrewButtonErrorBoundary>
            {SHOW_CART && isInTelegramContext && (
              <FloatingCartIconLinkBySlug
                slug={crew.slug}
                href={`/franchize/${crew.slug}/cart`}
                items={items}
                accentColor={crew.theme.isAuto ? "var(--franchize-accent-main)" : palette.accentMain}
                textColor={crew.theme.isAuto ? "var(--franchize-text-primary)" : palette.textPrimary}
                borderColor={crew.theme.isAuto ? "var(--franchize-border-soft)" : palette.borderSoft}
                theme={crew.theme}
                mode="inline-icon"
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl no-underline"
              />
            )}
          </div>
          )}
        </div>
      </div>

      {showRail && (
        <div
          className="-mx-4 mt-1 border-t px-4 pt-2"
          style={{ borderColor: crew.theme.isAuto ? "var(--franchize-border-soft)" : palette.borderSoft }}
        >
          <div className="mx-auto w-full max-w-7xl">
            {/* Clip-edge math (same recipe as CatalogClient quick filters): the
                vertical padding lives INSIDE the scrollport so the active pill's
                scale(1.05) and focus rings survive [overflow-y:clip]; -mt/-mb
                compensate so the visual rhythm is pixel-identical to the old
                pt-2/pb-1 layout. The custom 6px scrollbar replaces the global
                8px one whose visible track used to sit right against the pill
                bottoms and read as "clipped balloons".
                2026-10-25 (boss): the SAME math now covers the horizontal axis —
                the first pill (highlighted on the catalog by default) had its
                scale(1.05) left edge painted past the scrollport's left padding
                edge and clipped. -mx-3/px-3 give the pill 12px of scrollport
                room on both sides while the negative margins keep the pills
                aligned with the header content above (centering moved to the
                wrapper — mx-auto would fight -mx-3 on the scroller itself). */}
            <div className="-mx-3 -mb-1.5 -mt-2.5 flex gap-2 overflow-x-auto px-3 [overflow-y:clip] [touch-action:pan-y_pan-x] overscroll-behavior-x-contain pb-2.5 pt-2.5 [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-current/20 [&::-webkit-scrollbar-thumb:hover]:bg-current/30" role="tablist" aria-label={crew.slug === "reels-league" ? "Навигация команды" : "Навигация экипажа"} style={{ WebkitOverflowScrolling: 'touch' }}>
            {([
              { key: "rent" as const, label: tabLabels.rent, count: items?.filter(hasRentPrice).length ?? 0 },
              { key: "sale" as const, label: tabLabels.sale, count: items?.filter(hasSalePrice).length ?? 0 },
              { key: "service" as const, label: tabLabels.service, count: items?.filter(hasServicePrice).length ?? 0 },
              { key: "equipment" as const, label: tabLabels.equipment, count: items?.filter(hasEquipmentPrice).length ?? 0, isEquipment: true },
              { key: "events" as const, label: tabLabels.events, count: items?.filter(isPublishedEvent).length ?? 0 },
              { key: "parts" as const, label: tabLabels.parts, count: 0, icon: Wrench, isExternal: true },
              // 2026-09-27: «Хранение» — route pill to the winter-storage wall
              // (same pattern as parts; visibility gated on storageEnabled).
              { key: "storage" as const, label: tabLabels.storage, count: 0, icon: Snowflake, isStorage: true },
            ])
              // 2026-10-18 (boss): hide countable balloons (rent/sale/service/
              // equipment) when the catalog HAS loaded and that type is empty —
              // moto-selection's services-only rail must not show empty «Аренда»
              // /«Продажа» pills. Contract lives in lib/crew-rail.ts (unit-tested):
              // an UNLOADED catalog (`items === undefined`) keeps the classic rail.
              .filter((pill) => pill.key === "events" ? pill.count > 0 && !(hiddenTabs ?? []).includes("events") : isRailPillVisible(pill, { itemsLoaded: Array.isArray(items), hiddenTabs, storageEnabled, partsAvailable }))
              .map((pill) => {
              // Equipment/Parts/Storage use pathname-based active state (separate
              // routes); rent/sale/service use displayMode-based active state
              const isActive = pill.isEquipment
                ? pathname === `${mainCatalogPath}/${EQUIPMENT_PATH}`
                : pill.isExternal
                  ? pathname === `${mainCatalogPath}/parts`
                  : pill.isStorage
                    ? pathname.startsWith(`${mainCatalogPath}/storage`)
                    : displayMode === pill.key && !pathname.includes(`/${EQUIPMENT_PATH}`) && !pathname.includes(`/parts`);
              const handlePillClick = () => {
                if (pill.isEquipment) {
                  router.push(`${mainCatalogPath}/${EQUIPMENT_PATH}`);
                  return;
                }
                if (pill.isExternal) {
                  router.push(`${mainCatalogPath}/parts`);
                  return;
                }
                if (pill.isStorage) {
                  router.push(`${mainCatalogPath}/storage`);
                  return;
                }
                // Only the three catalog filter modes may fall through here —
                // equipment/parts/storage already returned above; the explicit
                // key check narrows the union for setDisplayMode's DisplayMode.
                if (pill.key === "rent" || pill.key === "sale" || pill.key === "service" || pill.key === "events") {
                  if (isOnCatalogPage) {
                    setDisplayMode(pill.key);
                  } else {
                    // On non-catalog pages — navigate to main catalog with mode param
                    const modeParam = pill.key === 'rent' ? '' : `?mode=${pill.key}`;
                    router.push(`${mainCatalogPath}${modeParam}`);
                  }
                }
              };
              return (
                <button
                  key={pill.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls="catalog-sections"
                  onClick={handlePillClick}
                  disabled={isTransitioning}
                  className="shrink-0 rounded-full px-4 py-2 text-xs font-medium tracking-wide transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 select-none disabled:opacity-50 active:scale-95 flex items-center gap-1.5"
                  style={{
                    backgroundColor: isActive
                      ? (crew.theme.isAuto ? "var(--franchize-accent-main)" : palette.accentMain)
                      : (crew.theme.isAuto ? "var(--franchize-bg-card)" : palette.bgCard),
                    color: isActive
                      ? activePillText
                      : (crew.theme.isAuto ? "var(--franchize-text-primary)" : palette.textPrimary),
                    transform: isActive ? "scale(1.05)" : "scale(1)",
                  }}
                >
                  {pill.icon && <pill.icon className="h-3.5 w-3.5" aria-hidden />}
                  {pill.label}
                  {pill.count > 0 && (
                    <span className="ml-1.5 inline-flex items-center justify-center rounded-full bg-black/10 px-1.5 py-0.5 text-[10px] font-semibold">
                      {pill.count}
                    </span>
                  )}
                </button>
              );
            })}
            </div>
          </div>
        </div>
      )}

      {!isConversionHeader && (
        <HeaderMenu crew={crew} activePath={activePath} open={menuOpen} onOpenChange={setMenuOpen} />
      )}
    </header>
  );
}
