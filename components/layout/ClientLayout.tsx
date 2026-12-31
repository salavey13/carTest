// /components/layout/ClientLayout.tsx
"use client";

import type React from "react";
import { Suspense, useState, useEffect, useRef, useCallback, useMemo } from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";

// --- Standard Components ---
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BottomNavigation from "@/components/layout/BottomNavigation";

// --- Theme: Bike Rental ---
import BikeHeader from "@/components/BikeHeader";
import BikeFooter from "@/components/BikeFooter";
import BottomNavigationBike from "@/components/layout/BottomNavigationBike";

// --- Theme: Sauna ---
import SaunaHeader from "@/components/SaunaHeader";
import SaunaFooter from "@/components/SaunaFooter";
import BottomNavigationSauna from "@/components/layout/BottomNavigationSauna";

// --- Theme: Bio30 ---
import Bio30Header from "@/app/bio30/components/Header";
import Bio30Footer from "@/app/bio30/components/Footer";

// --- Theme: Strikeball (Tactical OS) ---
import StrikeballHeader from "@/app/strikeball/components/StrikeballHeader";
import StrikeballBottomNav from "@/app/strikeball/components/StrikeballBottomNav";
import { StrikeballBackground } from "@/app/strikeball/components/StrikeballBackground";

// --- Theme: Franchize ---
import FranchizeMapBottomNav from "@/components/layout/FranchizeMapBottomNav";

import StickyChatButton from "@/components/StickyChatButton";
import { AppProvider, useAppContext, useStrikeballLobbyContext } from "@/contexts/AppContext";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster as SonnerToaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ErrorOverlayProvider } from "@/contexts/ErrorOverlayContext";
import ErrorBoundaryForOverlay from "@/components/ErrorBoundaryForOverlay";
import DevErrorOverlay from "@/components/DevErrorOverlay";
import { debugLogger as logger } from "@/lib/debugLogger";
import { useFocusTimeTracker } from "@/hooks/useFocusTimeTracker";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { checkAndUnlockFeatureAchievement } from "@/lib/cyberFitnessSupabase-server";
import { useAppToast } from "@/hooks/useAppToast";
import { useTelegramBackButton } from "@/hooks/telegram/useTelegramBackButton";
import { TelegramNavigationTracker } from "@/components/telegram/TelegramNavigationTracker";
import { Loading } from "@/components/Loading";
import { cn } from "@/lib/utils";
import { useStartParamRouter } from "@/hooks/useStartParamRouter";

// --- THEME ENGINE ---
// Franchize routes are their own product: CrewHeader + CrewFooter + optional
// FranchizeMapBottomNav. They must NOT inherit the legacy BikeHeader/BikeFooter
// or BottomNavigationBike — those belong to the global bike platform.
//
// SvarProfi is a standalone landing at /svarprofi with its own Header/Footer.
// It renders its own SvarProfiHeader + SvarProfiFooter, so global ones
// must be suppressed — same pattern as /vipbikerental.
const THEME_CONFIG = {
  strikeball: {
    paths: ["/strikeball"],
    Header: StrikeballHeader,
    Footer: null,
    BottomNav: StrikeballBottomNav,
    isTransparent: true,
  },
  bike: {
    paths: ["/rent/", "/crews", "/leaderboard", "/admin", "/paddock", "/rentals"],
    Header: BikeHeader,
    Footer: BikeFooter,
    BottomNav: BottomNavigationBike,
    isTransparent: true,
  },
  sauna: {
    paths: ["/sauna-rent", "/sauna/"],
    Header: SaunaHeader,
    Footer: SaunaFooter,
    BottomNav: BottomNavigationSauna,
    isTransparent: false,
  },
  bio30: {
    paths: ["/bio30"],
    Header: Bio30Header,
    Footer: Bio30Footer,
    BottomNav: null,
    isTransparent: false,
  },
  nnvolt: {
    paths: ["/nnvolt"],
    Header: null,           // NNvolt page has its own layout
    Footer: null,           // NNvolt page has its own layout
    BottomNav: null,
    isTransparent: false,
    hideStickyChat: true,   // NNvolt is a standalone landing — StickyChatButton would be out of place
  },
  // PATCH: svarprofi theme — standalone landing at /svarprofi
  // Renders its own SvarProfiHeader + SvarProfiFooter internally.
  svarprofi: {
    paths: ["/svarprofi"],
    Header: null,           // SvarProfi renders its own header
    Footer: null,           // SvarProfi renders its own footer
    BottomNav: null,        // No bottom nav for metal_stuff landing
    isTransparent: true,
    hideStickyChat: true,   // Standalone landing — no chat needed
  },
  // PATCH: moto-selection theme (2026-10-25) — standalone copy of the
  // moto-selection.ru landing at /moto-selection. Renders its own black/orange
  // nav + footer (same pattern as svarprofi/nnvolt): the platform chrome would
  // clash with the biker brand the page is showcasing.
  motoSelection: {
    paths: ["/moto-selection"],
    Header: null,           // landing renders its own nav
    Footer: null,           // landing renders its own footer
    BottomNav: null,
    isTransparent: false,
    hideStickyChat: true,   // Standalone landing — no chat needed
  },
  // PATCH: sly13 theme (2026-10-25, task 136) — standalone personal showroom
  // at /salavey13 (task167: canonical route is the owner's handle; the old
  // /sly13 is redirected in next.config and still matched below for any stale
  // client-side navigations). Renders its own cyan/graphite nav + footer
  // (svarprofi/nnvolt/motoSelection pattern): the default platform chrome
  // would fight the personal-brand landing the boss keeps polishing.
  sly13: {
    paths: ["/salavey13", "/sly13"],
    Header: null,           // landing renders its own nav
    Footer: null,           // landing renders its own footer
    BottomNav: null,
    isTransparent: false,
    hideStickyChat: true,   // Standalone landing — no chat needed
  },
  // PATCH: georg-electro theme (2026-10-26) — standalone landing for the
  // GEORG ELECTRO crew (электрик электробайков, one-man crew — Георгий).
  // Amber/brown palette from crews.metadata (bgBase #140f06 / accent #f59e0b);
  // renders its own nav + footer — svarprofi/motoSelection/sly13 pattern.
  georgElectro: {
    paths: ["/georg-electro"],
    Header: null,           // landing renders its own nav
    Footer: null,           // landing renders its own footer
    BottomNav: null,
    isTransparent: false,
    hideStickyChat: true,   // Standalone landing — no chat needed
  },
  // PATCH: leorus theme (2026-10-26) — port of the LEORUS event-agency
  // landing (Оруджов × Влад / djorudjov) from /var/www/orudjov-x-vlad on the
  // VPS. Dark club aesthetics + own neon nav/footer — same standalone pattern.
  leorus: {
    paths: ["/leorus"],
    Header: null,           // landing renders its own nav
    Footer: null,           // landing renders its own footer
    BottomNav: null,
    isTransparent: false,
    hideStickyChat: true,   // Standalone landing — no chat needed
  },
  // PATCH: Reels League (2026-12-02) — standalone AI content faculty landing.
  // It owns its own navigation, sections and footer; hide platform chrome.
  reelsLeague: {
    paths: ["/reels"],
    Header: null,
    Footer: null,
    BottomNav: null,
    isTransparent: false,
    hideStickyChat: true,
  },
  // PATCH: comicBook theme (2026-11-12, task179) — standalone comic-book page
  // at /comic-book («Как Рустам свой экипаж собрал»): AI-generated panels +
  // code-overlaid lettering. Renders its own nav/footer — svarprofi/leorus
  // pattern; platform chrome would break the comic page illusion.
  comicBook: {
    paths: ["/comic-book"],
    Header: null,           // comic page renders its own masthead
    Footer: null,           // comic page renders its own colophon
    BottomNav: null,
    isTransparent: false,
    hideStickyChat: true,   // Standalone page — no chat needed
  },
  // PATCH: readme theme (2026-11-14, task187) — README как выпуск комикса
  // на движке CB CINE (/readme, брат /comic-book): рендерит свою мачту —
  // svarprofi/comicBook pattern, платформенный chrome ломает иллюзию кадров.
  readme: {
    paths: ["/readme"],
    Header: null,           // comic page renders its own masthead
    Footer: null,           // comic page renders its own colophon
    BottomNav: null,
    isTransparent: false,
    hideStickyChat: true,   // Standalone page — no chat needed
  },
  // PATCH: chronicle theme (2026-11-15, task189) — «Хроника одной аренды»
  // (/chronicle, выпуск №3 комикс-вселенной): та же схема, что readme/
  // comicBook — своя мачта; платформенный chrome под fixed-стейджем только
  // прячется, а StickyChat всё равно вылезает тостом поверх кино.
  chronicle: {
    paths: ["/chronicle"],
    Header: null,           // comic page renders its own masthead
    Footer: null,           // comic page renders its own colophon
    BottomNav: null,
    isTransparent: false,
    hideStickyChat: true,   // Standalone page — no chat needed
  },
  // PATCH: vpr theme (task215) — учебный контур ВПР (/vpr-tests хаб,
  // /vpr-test/[id] тесты, /vpr/* шпаргалки, /vpr-matrix лендинг): тёмная
  // «матричная» вселенная с собственными hero-бэндами и футерами на каждой
  // странице. Платформенный Header/Footer/StickyChat ломали кибер-стиль —
  // svarprofi/chronicle pattern.
  vpr: {
    paths: ["/vpr"],
    Header: null,           // vpr pages render their own headers
    Footer: null,           // vpr pages render their own footers
    BottomNav: null,
    isTransparent: false,
    hideStickyChat: true,   // Standalone learning universe — no chat needed
  },
  // PATCH: mototehnn theme (2026-10-27, task 148) — standalone landing for
  // the МОТОТЕХ НН crew (мотосалон: техника, запчасти, сервис; mototehnn.ru).
  // Dark navy palette from crews.metadata (bgBase #0a0f1a / accent #3b82f6);
  // renders its own nav + footer — svarprofi/motoSelection/sly13 pattern.
  mototehnn: {
    paths: ["/mototehnn"],
    Header: null,           // landing renders its own nav
    Footer: null,           // landing renders its own footer
    BottomNav: null,
    isTransparent: false,
    hideStickyChat: true,   // Standalone landing — no chat needed
  },
  // PATCH: romanGift theme (2026-10-27, task 154) — secret birthday page at
  // /gift/roman. Renders its own dark-gold certificate layout; platform
  // chrome would spoil the surprise (same pattern as svarprofi/leorus).
  romanGift: {
    paths: ["/gift/roman"],
    Header: null,
    Footer: null,
    BottomNav: null,
    isTransparent: false,
    hideStickyChat: true, // Secret page — no chat, no nav, just the gift
  },
  // PATCH: crewLandings theme (2026-11-23, task202) — верхнеуровневые лендинги
  // зелёных экипажей лид-листа (/renta-car, /motoprokat1, /snowmobile-nn,
  // /snegoprokat-nn; босс: «create landings … like /salavey13 or /renta-car»).
  // Один общий data-driven компонент CrewLandingClient (контент из
  // crews.metadata + каталог через getFranchizeBySlug); палитра у каждого своя
  // из БД. Собственные nav+footer — svarprofi/sly13/leorus pattern.
  crewLandings: {
    // task207: + /renta-flat — демо-витрина «аренда квартир» (вертикальное
    // расширение платформы за пределы техники; босс: «create demo crew with
    // 5 item catalogue set for "аренда квартир" theme»).
    paths: ["/renta-car", "/motoprokat1", "/snowmobile-nn", "/snegoprokat-nn", "/renta-flat"],
    Header: null,           // landing renders its own nav
    Footer: null,           // landing renders its own footer
    BottomNav: null,
    isTransparent: false,
    hideStickyChat: true,   // Standalone landing — no chat needed
  },
  // Technoliga is a canonical standalone public landing at /technoliga.
  // Like other branded landings it owns its CrewHeader/CrewFooter and must not
  // inherit the platform's global header, footer, bottom navigation or chat.
  technoliga: {
    paths: ["/technoliga"],
    Header: null,
    Footer: null,
    BottomNav: null,
    isTransparent: false,
    hideStickyChat: true,
  },  // Bike City is a bespoke rock-bar landing with its own navigation/footer.
  // Keep it isolated from the legacy app shell just like other standalone brands.
  bikeCity: {
    paths: ["/bike-city"],
    Header: null,
    Footer: null,
    BottomNav: null,
    isTransparent: false,
    hideStickyChat: true,
  },
  // Desinfection owns its navigation, theme and footer, including service subpages.
  desinfection: {
    paths: ["/desinfection"],
    Header: null,
    Footer: null,
    BottomNav: null,
    isTransparent: false,
    hideStickyChat: true,
  },
  // Partner CRM is a full-screen operational workspace; suppress platform chrome.
  partnerCrm: {
    paths: ["/partner-crm"],
    Header: null,
    Footer: null,
    BottomNav: null,
    isTransparent: false,
    hideStickyChat: true,
  },
  franchize: {
    paths: ["/franchize/"],
    Header: null,           // Franchize pages render their own CrewHeader
    Footer: null,           // Franchize pages render their own CrewFooter
    BottomNav: null,        // Handled separately via FranchizeMapBottomNav (map-riders & leaderboard)
    isTransparent: false,
    hideStickyChat: true,   // Rental management UI — StickyChatButton would be out of place
  },
  default: {
    paths: [],
    Header: Header,
    Footer: Footer,
    BottomNav: BottomNavigation,
    isTransparent: false,
    // I12 hotfix: the landing page at "/" (and any other default-themed route)
    // renders its own full-page UI with its own CTA buttons and footer contact
    // info. The floating StickyChatButton would overlap/duplicate that UI, so
    // we suppress it here — same pattern as franchize/svarprofi/nnvolt.
    hideStickyChat: true,
  },
};

const getThemeForPath = (pathname: string) => {
  // PATCH: svarprofi — check BEFORE franchize (more specific)
  if (pathname.startsWith("/svarprofi")) {
    return THEME_CONFIG.svarprofi;
  }
  if (pathname.startsWith("/nnvolt")) {
    return THEME_CONFIG.nnvolt;
  }
  if (pathname.startsWith("/moto-selection")) {
    return THEME_CONFIG.motoSelection;
  }
  if (pathname.startsWith("/salavey13") || pathname.startsWith("/sly13")) {
    return THEME_CONFIG.sly13;
  }
  if (pathname.startsWith("/georg-electro")) {
    return THEME_CONFIG.georgElectro;
  }
  if (pathname.startsWith("/leorus")) {
    return THEME_CONFIG.leorus;
  }
  if (pathname.startsWith("/comic-book")) {
    return THEME_CONFIG.comicBook;
  }
  // PATCH (task189): /readme существовал с task187, но резолвер про него не
  // знал — срабатывала default-тема: Header/Footer/BottomNav монтировались
  // (и прятались только под fixed-стейджем кино), StickyChat вылезал тостом
  // поверх кадров. Теперь readme и chronicle резолвятся явно.
  if (pathname.startsWith("/readme")) {
    return THEME_CONFIG.readme;
  }
  if (pathname.startsWith("/chronicle")) {
    return THEME_CONFIG.chronicle;
  }
  // task215: /vpr* — учебный контур ВПР (vpr-tests/vpr-test/vpr/vpr-matrix).
  // ВАЖНО: до общих проверок — /vpr-test* и /vpr-matrix* не должны
  // проваливаться в default-тему с платформенным футером.
  if (pathname === "/vpr-tests" || pathname.startsWith("/vpr-test/") || pathname.startsWith("/vpr/") || pathname.startsWith("/vpr-matrix")) {
    return THEME_CONFIG.vpr;
  }
  // Reels League is a standalone landing with its own header and footer.
  if (pathname.startsWith("/reels")) {
    return THEME_CONFIG.reelsLeague;
  }
  if (pathname.startsWith("/mototehnn")) {
    return THEME_CONFIG.mototehnn;
  }
  // PATCH (task204): crewLandings существовали в THEME_CONFIG с task202, но
  // сам резолвер про них не знал — срабатывала default-тема: BikeHeader/
  // BikeFooter/BottomNavigationBike монтировались поверх собственных nav+
  // footer лендингов. Босс: «disable default header/footer like it's disabled
  // on moto-selection». Ресолвим явно — svarprofi/motoSelection pattern.
  if (THEME_CONFIG.crewLandings.paths.some((p) => pathname.startsWith(p))) {
    return THEME_CONFIG.crewLandings;
  }
  if (pathname.startsWith("/gift/roman")) {
    return THEME_CONFIG.romanGift;
  }
  if (pathname === "/technoliga" || pathname.startsWith("/technoliga/")) {
    return THEME_CONFIG.technoliga;
  }
  if (pathname === "/desinfection" || pathname.startsWith("/desinfection/")) {
    return THEME_CONFIG.desinfection;
  }
  if (pathname === "/partner-crm" || pathname.startsWith("/partner-crm/")) {
    return THEME_CONFIG.partnerCrm;
  }
  if (pathname.startsWith("/franchize/")) {
    return THEME_CONFIG.franchize;
  }
  if (THEME_CONFIG.strikeball.paths.some((p) => pathname.startsWith(p))) {
    return THEME_CONFIG.strikeball;
  }
  if (THEME_CONFIG.bike.paths.some((p) => pathname.startsWith(p))) {
    return THEME_CONFIG.bike;
  }
  if (THEME_CONFIG.sauna.paths.some((p) => pathname.startsWith(p))) {
    return THEME_CONFIG.sauna;
  }
  if (pathname.startsWith("/bio30")) {
    return THEME_CONFIG.bio30;
  }

  // Safety net for standalone branded pages: a route declared with no global
  // Header/Footer/BottomNav should not also need a second hand-written resolver.
  // This prevents the recurring "theme exists, but default chrome still mounts"
  // regression when a new custom landing is added.
  const standaloneTheme = Object.values(THEME_CONFIG).find((candidate) =>
    candidate.Header === null &&
    candidate.Footer === null &&
    candidate.BottomNav === null &&
    candidate.paths.some((path) =>
      pathname === path || pathname.startsWith(path.endsWith("/") ? path : path + "/")
    )
  );
  if (standaloneTheme) return standaloneTheme;

  return THEME_CONFIG.default;
};

// FranchizeMapBottomNav shows on map-riders routes (and sub-routes like /leaderboard)
const FRANCHIZE_MAP_BOTTOM_NAV_RE = /^\/franchize\/[^/]+\/(map-riders|leaderboard)(?:\/.*)?$/;

/**
 * AppInitializers
 *
 * Mounts the Telegram BackButton hook and the navigation tracker.
 *
 * NOTE: useTelegramBackButton no longer depends on `tg` from React context.
 * It reads `window.Telegram.WebApp` directly, which is injected by the
 * Telegram client BEFORE any JavaScript runs. This means the hook works
 * correctly even on first mount, without waiting for async auth validation.
 */
function AppInitializers() {
    const { dbUser, isAuthenticated } = useAppContext();
    const { success: addToast } = useAppToast();
    const scrollAchievementUnlockedRef = useRef(false);

    // ─── Telegram BackButton management ────────────────────────────
    useTelegramBackButton();

    useFocusTimeTracker({
        inactiveTimeout: 60 * 1000,
        componentName: "GlobalAppFocusTracker",
        enabled: !!(isAuthenticated && dbUser?.user_id),
    });

    const handleScrollForAchievement = useCallback(async () => {
      if (
        window.scrollY > 1000 &&
        isAuthenticated &&
        dbUser?.user_id &&
        !scrollAchievementUnlockedRef.current
        ) {
        scrollAchievementUnlockedRef.current = true;
        logger.info(
            `[ClientLayout ScrollAch] User ${dbUser.user_id} scrolled >1000px. Unlocking 'scrolled_like_a_maniac'.`
        );
        try {
            const { newAchievements } = await checkAndUnlockFeatureAchievement(
            dbUser.user_id,
            "scrolled_like_a_maniac"
            );
            newAchievements?.forEach((ach) => {
            addToast(`Ачивка: ${ach.name}!`, { description: ach.description });
            });
        } catch (error) {
            logger.error("[ClientLayout] Error unlocking achievement:", error);
            scrollAchievementUnlockedRef.current = false;
        }
        }
    }, [isAuthenticated, dbUser, addToast]);

    useEffect(() => {
        const currentScrollHandler = handleScrollForAchievement;
        if (isAuthenticated && dbUser?.user_id && !scrollAchievementUnlockedRef.current) {
        window.addEventListener("scroll", currentScrollHandler, { passive: true });
        } else {
        window.removeEventListener("scroll", currentScrollHandler);
        }
        return () => {
        window.removeEventListener("scroll", currentScrollHandler);
        };
    }, [isAuthenticated, dbUser, handleScrollForAchievement]);

    return <TelegramNavigationTracker />;
}

function useBio30ThemeFix() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname.startsWith("/bio30")) return;
    const root = document.documentElement;
    const prevBg = root.style.getPropertyValue("--background");
    const prevFg = root.style.getPropertyValue("--foreground");

    root.style.setProperty("--background", "hsl(0 0% 6%)");
    root.style.setProperty("--foreground", "hsl(0 0% 100%)");
    document.body.style.backgroundColor = "hsl(0 0% 6%)";
    document.body.style.color = "hsl(0 0% 100%)";

    return () => {
      root.style.setProperty("--background", prevBg || "");
      root.style.setProperty("--foreground", prevFg || "");
      document.body.style.backgroundColor = "";
      document.body.style.color = "";
    };
  }, [pathname]);
}

function useThemeSync() {
  const { dbUser, isLoading } = useAppContext();
  const { setTheme, resolvedTheme } = useTheme();
  const [hasSynced, setHasSynced] = useState(false);

  useEffect(() => {
    if (!isLoading && dbUser && !hasSynced) {
      const settings = dbUser.metadata?.settings_profile as Record<string, any> | undefined;
      if (settings && typeof settings.dark_mode_enabled === 'boolean') {
        const dbWantsDark = settings.dark_mode_enabled;
        const currentIsDark = resolvedTheme === 'dark';

        if (dbWantsDark !== currentIsDark) {
            logger.info(`[ThemeSync] Syncing theme from DB. User wants: ${dbWantsDark ? 'DARK' : 'LIGHT'}`);
            setTheme(dbWantsDark ? 'dark' : 'light');
        }
      }
      setHasSynced(true);
    }
  }, [dbUser, isLoading, hasSynced, resolvedTheme, setTheme]);
}

function shouldShowGlobalHeaderAndFooter(pathname: string) {
  return !(
    pathname === "/profile" ||
    pathname === "/repo-xml" ||
    pathname === "/sauna-rent" ||
    pathname.startsWith("/wb") ||
    pathname === "/wblanding" ||
    pathname === "/wblanding/referral" ||
    pathname === "/csv-compare" ||
    pathname === "/streamer" ||
    pathname === "/vipbikerental" ||
    pathname === "/gift/roman" ||
    pathname === "/blogger" ||
    pathname.startsWith("/optimapipe") ||
    pathname.startsWith("/rules") ||
    pathname.startsWith("/svarprofi") ||
    pathname === "/" ||
    pathname === "/admin/map-routes" ||
    pathname.startsWith("/reels")
  );
}

function LayoutLogicController({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    startParamPayload,
  } = useAppContext();
  const { activeLobby } = useStrikeballLobbyContext();

  const [showHeaderAndFooter, setShowHeaderAndFooter] = useState(() =>
    shouldShowGlobalHeaderAndFooter(pathname),
  );
  const theme = useMemo(() => getThemeForPath(pathname), [pathname]);
  const CurrentHeader = theme.Header;
  const CurrentFooter = theme.Footer;
  const CurrentBottomNav = theme.BottomNav;

  // --- GHOST-VIS PREDICTIVE LOGIC ---
  const isStrikeballTheme = theme === THEME_CONFIG.strikeball;
  const isTacticalMode = isStrikeballTheme && (!!activeLobby || startParamPayload?.startsWith('lobby_'));

  // --- Franchize-specific bottom nav ---
  const isFranchizeMapBottomNavRoute = FRANCHIZE_MAP_BOTTOM_NAV_RE.test(pathname || "");

  useBio30ThemeFix();
  useThemeSync();
  useStartParamRouter();

  // These paths show the legacy bottom nav (NOT franchize — franchize handles its own)
  const pathsToShowBottomNavForStartsWith = [
    "/selfdev/gamified",
    "/p-plan",
    "/profile",
    "/hotvibes",
    "/leads",
    "/elon",
    "/god-mode-sandbox",
    "/rent",
    "/crews",
    "/leaderboard",
    "/admin",
    "/paddock",
    "/rentals",
    "/strikeball",
  ];
  // NOTE: /franchize/ is NOT here. Franchize pages use CrewHeader for
  // navigation and optionally FranchizeMapBottomNav on map-riders routes.
  // NOTE: /svarprofi is NOT here. SvarProfi landing handles its own navigation.
  // NOTE: "/" is NOT here. The landing page has its own sticky header + CTA.

  const showBottomNav =
    pathsToShowBottomNavForStartsWith.some((p) => pathname?.startsWith(p));

  useEffect(() => {
    setShowHeaderAndFooter(shouldShowGlobalHeaderAndFooter(pathname));
  }, [pathname]);

  const TRANSPARENT_LAYOUT_PAGES = ["/rentals", "/crews", "/paddock", "/admin", "/leaderboard", "/wb", "/wblanding", "/strikeball"];
  const isTransparentPage =
    TRANSPARENT_LAYOUT_PAGES.some((p) => pathname.startsWith(p)) || theme.isTransparent;

  return (
    <>
      {/*
          GHOST-VIS:
          If Tactical Mode is active (Combat or Incoming Invite), we suppress the background
          completely to save battery and reduce screen illumination (Night Vision compatibility).
      */}
      {isStrikeballTheme && !isTacticalMode && <StrikeballBackground />}

      {showHeaderAndFooter && CurrentHeader && <CurrentHeader />}

      <main className={cn(
        "flex-1",
        showBottomNav || isFranchizeMapBottomNavRoute ? "pb-20 sm:pb-0" : "",
        isTacticalMode ? "bg-[#000000] text-white selection:bg-red-900" : (!isTransparentPage && "bg-background")
      )}>
        {children}
      </main>

      {/* Legacy theme bottom navs (bike, sauna, strikeball) */}
      {(showBottomNav || isStrikeballTheme) && CurrentBottomNav && <CurrentBottomNav pathname={pathname} />}

      {/* Franchize-scoped bottom nav — only on map-riders / leaderboard routes */}
      {isFranchizeMapBottomNavRoute && <FranchizeMapBottomNav pathname={pathname || ""} />}

      <Suspense fallback={null}>
        {/* I12 hotfix: hideStickyChat is now set on the default theme too, so
            the floating chat button is suppressed on "/" (landing) and all
            other default-themed routes. Franchize/svarprofi/nnvolt already
            had this flag. */}
        {!theme.hideStickyChat && <StickyChatButton />}
      </Suspense>
      {showHeaderAndFooter && CurrentFooter && <CurrentFooter />}
    </>
  );
}

export default function ClientLayoutWrapper({ children }: { children: React.ReactNode }) {
  return (
    <ErrorOverlayProvider>
      <AppProvider>
        {/*
          AppInitializers is inside AppProvider so it has access to tg context.
          The Suspense boundary is fine — the hooks inside will re-initialize
          when the Suspense resolves and the component remounts.
        */}
        <Suspense fallback={null}>
          <AppInitializers />
        </Suspense>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <TooltipProvider>
            <ErrorBoundaryForOverlay>
              <Suspense fallback={<Loading variant="bike" text="Загрузка..." />}>
                <LayoutLogicController>{children}</LayoutLogicController>
              </Suspense>
            </ErrorBoundaryForOverlay>
            <SonnerToaster
              position="bottom-right"
              richColors
              toastOptions={{
                style: {
                  background: "rgba(10, 10, 10, 0.95)",
                  color: "#00FF9D",
                  border: "1px solid rgba(0, 255, 157, 0.3)",
                  fontFamily: "monospace",
                },
              }}
            />
            <DevErrorOverlay />
          </TooltipProvider>
        </ThemeProvider>
        <Analytics />
        <SpeedInsights />
      </AppProvider>
    </ErrorOverlayProvider>
  );
}
