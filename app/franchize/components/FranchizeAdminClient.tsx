"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Loading } from "@/components/Loading";
import { useAppContext } from "@/contexts/AppContext";
import { useTheme } from "next-themes";
import { getTelegramInitData } from "@/lib/telegram-webapp-init-data";
import { useIsAdmin } from "@/app/franchize/hooks/useIsAdmin";
import { getCrewVehicles } from "@/app/franchize/server-actions/get-crew-vehicles";
import {
  getFranchizeOrderNotificationFailures,
  getFranchizeRentalReviewsForModeration,
  getFranchizeSuccessfulRentals,
  moderateRentalReview,
  retryFranchizeOrderNotification,
  type FranchizeCrewVM,
  type FranchizeSuccessfulRentalVM,
  type RentalReviewVM,
} from "@/app/franchize/actions";
import {
  focusRingOutlineStyle,
  readablePaletteTextOnColor,
  withAlpha,
} from "@/app/franchize/lib/theme";
import { fallbackCrew } from "@/app/franchize/lib/fallback-crew";
import { CarSubmissionForm } from "@/components/CarSubmissionForm";
import { SubrenterManagerPanel } from "./SubrenterManagerPanel";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Database } from "@/types/database.types";
import {
  FranchizeOperatorLinkButton,
  FranchizeOperatorPanel,
  FranchizeOperatorStatCard,
} from "./FranchizeOperatorSurface";

type Vehicle = Database["public"]["Tables"]["cars"]["Row"];

// icon helper for the edit-select — so equipment isn't shown with a bike emoji
const vehicleIcon = (type: string) =>
  type === "car" ? "🚗"
    : type === "equipment" ? "🧥"
    : type === "service" ? "🛠️"
    : "🏍️";

const normalizeVin = (value: unknown) =>
  typeof value === "string" ? value.trim().toUpperCase() : "";

const VIN_ALLOWED = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789";

const formatRentalDate = (value: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  }).format(date);
};

const formatRentalRange = (startDate: string | null, endDate: string | null) => {
  const start = formatRentalDate(startDate);
  const end = formatRentalDate(endDate);
  if (start === "—" && end === "—") return "—";
  if (end === "—") return `с ${start}`;
  if (start === "—") return `до ${end}`;
  return `${start} — ${end}`;
};

const contractStatusLabel = (status: string) => {
  switch (status) {
    case "verified":
      return "проверен";
    case "pending":
      return "ожидает";
    case "revoked":
      return "аннулирован";
    case "none":
      return "нет данных";
    default:
      return status;
  }
};

const rentalStatusLabel = (status: string) => {
  switch (status) {
    case "confirmed":
      return "подтверждена";
    case "active":
      return "активна";
    case "completed":
      return "завершена";
    default:
      return status || "—";
  }
};

const readVehicleSpecs = (vehicle: Vehicle): Record<string, unknown> =>
  vehicle.specs && typeof vehicle.specs === "object" && !Array.isArray(vehicle.specs)
    ? (vehicle.specs as Record<string, unknown>)
    : {};

interface FranchizeAdminClientProps {
  initialSlug: string;
  editId?: string;
  initialCrew?: FranchizeCrewVM;
}

export function FranchizeAdminClient({
  initialSlug,
  editId,
  initialCrew,
}: FranchizeAdminClientProps) {
  const { dbUser, isLoading, userCrewMemberships, userCrewMembershipsLoaded } = useAppContext();
  const crew = initialCrew || fallbackCrew;
  const [fleet, setFleet] = useState<Vehicle[]>([]);
  const fleetRequestIdRef = useRef(0);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const selectedVehicleRef = useRef<Vehicle | null>(null);
  const [isVehicleEditorExpanded, setIsVehicleEditorExpanded] = useState(Boolean(editId));
  const [filterType, setFilterType] = useState<"all" | "bike" | "car" | "equipment" | "service">("all");
  const [loadingFleet, setLoadingFleet] = useState(false);
  // U1: track last refresh time for "обновлено Xс назад" display
  const [lastRefreshedAt, setLastRefreshedAt] = useState<number | null>(null);
  const [lastDashboardRefreshAt, setLastDashboardRefreshAt] = useState<number | null>(null);
  const [refreshingDashboard, setRefreshingDashboard] = useState(false);
  const dashboardRefreshLockRef = useRef(false);
  const [nowTick, setNowTick] = useState(Date.now());
  const failedNotificationsRequestRef = useRef(0);
  const reviewsRequestRef = useRef(0);
  const successfulRentalsRequestRef = useRef(0);
  // U2: track whether fleet load has completed (for empty state)
  const [fleetLoaded, setFleetLoaded] = useState(false);
  // M4: debounced fleet search
  const [fleetSearch, setFleetSearch] = useState("");
  const [debouncedFleetSearch, setDebouncedFleetSearch] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebouncedFleetSearch(fleetSearch), 300);
    return () => clearTimeout(t);
  }, [fleetSearch]);
  const [failedNotifications, setFailedNotifications] = useState<
    Array<{
      orderId: string;
      /** iter22: configurator leads share the log table — their rows can't use the order-flow Retry. */
      kind: "order" | "configurator";
      sendTo: string;
      lastError: string;
      createdAt: string;
    }>
  >([]);
  const [reviews, setReviews] = useState<RentalReviewVM[]>([]);
  const [reviewsTotalCount, setReviewsTotalCount] = useState(0);
  const [reviewsPendingCount, setReviewsPendingCount] = useState(0);
  const [successfulRentals, setSuccessfulRentals] = useState<FranchizeSuccessfulRentalVM[]>([]);
  const [successfulRentalsTotalCount, setSuccessfulRentalsTotalCount] = useState(0);
  const [retryingOrderId, setRetryingOrderId] = useState<string | null>(null);
  const [moderatingReviewId, setModeratingReviewId] = useState<string | null>(
    null,
  );
  const [activeAdminSection, setActiveAdminSection] = useState("fleet");

  const slug = initialSlug?.trim() || "vip-bike";
  const currentScopeRef = useRef({ slug, userId: dbUser?.user_id });

  useEffect(() => {
    currentScopeRef.current = { slug, userId: dbUser?.user_id };
  }, [slug, dbUser?.user_id]);

  useEffect(() => {
    selectedVehicleRef.current = selectedVehicle;
  }, [selectedVehicle]);

  // Route params can change while Next reuses this client component. Clear the
  // previous crew's data and invalidate its in-flight reads before new loaders
  // start; never briefly show crew A's admin data under crew B's heading.
  useEffect(() => {
    fleetRequestIdRef.current += 1;
    failedNotificationsRequestRef.current += 1;
    reviewsRequestRef.current += 1;
    successfulRentalsRequestRef.current += 1;
    selectedVehicleRef.current = null;
    setSelectedVehicle(null);
    setFleet([]);
    setFleetLoaded(false);
    setLoadingFleet(false);
    setFleetAccessDenied(false);
    setFailedNotifications([]);
    setReviews([]);
    setReviewsTotalCount(0);
    setReviewsPendingCount(0);
    setSuccessfulRentals([]);
    setSuccessfulRentalsTotalCount(0);
    setLastRefreshedAt(null);
    setLastDashboardRefreshAt(null);
    setActiveAdminSection("fleet");
  }, [slug, dbUser?.user_id]);

  useEffect(() => {
    if (editId) setIsVehicleEditorExpanded(true);
  }, [editId]);

  // Is current user a crew admin (can edit fleet)?
  const isCrewFleetAdmin = useMemo(() => {
    if (!crew?.slug) return false;
    return userCrewMemberships.some(
      (m) => m.slug === crew.slug && ["owner", "admin", "co_owner"].includes(m.role)
    );
  }, [userCrewMemberships, crew?.slug]);

  // Task 45 security fix: platform admins (users.status/role = admin, e.g.
  // salavey13) manage any crew's garage, but the FLEET they see must still be
  // that crew's own — never their personal cross-crew set.
  const userIsPlatformAdmin = useIsAdmin();
  const canManageCrewFleet = isCrewFleetAdmin || userIsPlatformAdmin;
  // True only after the membership check SETTLED and the user is NOT allowed.
  // While the check is pending we must NOT render the denial (crew admins
  // would see an access-denied flash before memberships arrive).
  const [fleetAccessDenied, setFleetAccessDenied] = useState(false);

  const loadFleet = useCallback(async () => {
    if (!dbUser?.user_id || !crew?.slug) return false;

    if (!canManageCrewFleet) {
      if (userCrewMembershipsLoaded) {
        // Invalidate any in-flight privileged request before clearing the view.
        fleetRequestIdRef.current += 1;
        setFleetAccessDenied(true);
        setFleet([]);
        setFleetLoaded(true);
        setLoadingFleet(false);
      }
      return false;
    }

    const requestId = ++fleetRequestIdRef.current;
    setFleetAccessDenied(false);
    setLoadingFleet(true);

    try {
      // The server action independently verifies the signed actor and crew role.
      const res = await getCrewVehicles(crew.slug, dbUser.user_id, getTelegramInitData());
      if (requestId !== fleetRequestIdRef.current) return false;

      if (!res.success) {
        setFleetLoaded(true);
        toast.error(res.error || "Не удалось загрузить технику");
        return false;
      }

      const scoped = (res.data || []).filter(
        (item) => item.type === "bike" || item.type === "car" || item.type === "equipment" || item.type === "service",
      );

      setFleet(scoped);
      setFleetLoaded(true);

      const selectedId = editId || selectedVehicleRef.current?.id || null;
      if (selectedId) {
        const found = scoped.find((item) => item.id === selectedId) || null;
        setSelectedVehicle(found);
        if (!found) {
          toast.info(
            editId === selectedId
              ? "Карточка из edit-параметра не найдена в текущем crew scope."
              : "Выбранная карточка больше не найдена в парке.",
          );
        }
      } else {
        setSelectedVehicle(null);
      }
      return true;
    } catch (error) {
      if (requestId === fleetRequestIdRef.current) {
        setFleetLoaded(true);
        toast.error(error instanceof Error ? error.message : "Не удалось загрузить технику");
      }
      return false;
    } finally {
      if (requestId === fleetRequestIdRef.current) setLoadingFleet(false);
    }
  }, [crew?.id, crew?.slug, dbUser?.user_id, editId, canManageCrewFleet, userCrewMembershipsLoaded]);

  useEffect(() => {
    void loadFleet();
    return () => {
      // Prevent late responses from overwriting a newer crew/permission state.
      fleetRequestIdRef.current += 1;
    };
  }, [loadFleet]);

  // 2026-08-19 review HOTFIX: explicit re-load when userCrewMemberships
  // arrives. The chain `userCrewMemberships → isCrewFleetAdmin (useMemo)
  // → loadFleet (useCallback) → useEffect` SHOULD work via React's dep
  // tracking, but in practice the initial render runs loadFleet with
  // isCrewFleetAdmin=false (memberships not yet fetched). When memberships
  // arrive a few hundred ms later, isCrewFleetAdmin becomes true, but the
  // re-load sometimes doesn't trigger reliably (React 18 batching). This
  // explicit effect forces a re-load whenever userCrewMemberships changes
  // from empty to populated, ensuring the second loadFleet call actually runs.
  // Task 45: the fallback branch no longer loads personal cross-crew data —
  // it renders the access gate instead, so the flash is benign either way.
  const prevMembershipsLen = useRef(0);
  useEffect(() => {
    const len = userCrewMemberships.length;
    // Only trigger if memberships went from 0 to >0 (initial load).
    if (prevMembershipsLen.current === 0 && len > 0 && crew?.slug && dbUser?.user_id) {
      prevMembershipsLen.current = len;
      void loadFleet();
    } else {
      prevMembershipsLen.current = len;
    }
  }, [userCrewMemberships, crew?.slug, dbUser?.user_id, loadFleet]);

  const loadFailedNotifications = useCallback(async () => {
    if (!dbUser?.user_id) return false;
    const requestId = ++failedNotificationsRequestRef.current;
    try {
      const result = await getFranchizeOrderNotificationFailures({
        slug,
        actorUserId: dbUser.user_id,
        initData: getTelegramInitData(),
      });
      if (requestId !== failedNotificationsRequestRef.current) return false;
      if (!result.success) {
        toast.error(`Не удалось загрузить уведомления — ${result.error || "неизвестная ошибка"}`, {
          action: { label: "Попробовать снова", onClick: () => loadFailedNotifications() },
        });
        return false;
      }
      setFailedNotifications(result.items || []);
      return true;
    } catch (error) {
      if (requestId === failedNotificationsRequestRef.current) {
        toast.error(error instanceof Error ? error.message : "Не удалось загрузить уведомления");
      }
      return false;
    }
  }, [dbUser?.user_id, slug]);

  const handleRetryNotification = useCallback(
    async (orderId: string) => {
      if (!dbUser?.user_id) return;
      setRetryingOrderId(orderId);
      try {
        const result = await retryFranchizeOrderNotification({
          slug,
          orderId,
          actorUserId: dbUser.user_id,
          initData: getTelegramInitData(),
        });
        if (
          currentScopeRef.current.slug !== slug ||
          currentScopeRef.current.userId !== dbUser.user_id
        ) return;
        if (!result.success) {
          toast.error(result.error || "Retry не выполнен");
          return;
        }
        toast.success(`Retry отправлен для заказа #${orderId}`);
        void loadFailedNotifications();
      } catch (error) {
        if (
          currentScopeRef.current.slug === slug &&
          currentScopeRef.current.userId === dbUser.user_id
        ) {
          toast.error(error instanceof Error ? error.message : "Retry не выполнен");
        }
      } finally {
        setRetryingOrderId(null);
      }
    },
    [dbUser?.user_id, loadFailedNotifications, slug],
  );
  const loadSuccessfulRentals = useCallback(async () => {
    if (!dbUser?.user_id) return false;
    const requestId = ++successfulRentalsRequestRef.current;
    try {
      const result = await getFranchizeSuccessfulRentals({
        slug,
        actorUserId: dbUser.user_id,
        initData: getTelegramInitData(),
      });
      if (requestId !== successfulRentalsRequestRef.current) return false;
      if (!result.success) {
        toast.error(`Не удалось загрузить завершённые аренды — ${result.error || "неизвестная ошибка"}`, {
          action: { label: "Попробовать снова", onClick: () => loadSuccessfulRentals() },
        });
        return false;
      }
      setSuccessfulRentals(result.items || []);
      setSuccessfulRentalsTotalCount(result.totalCount ?? result.items?.length ?? 0);
      setLastRefreshedAt(Date.now());
      return true;
    } catch (error) {
      if (requestId === successfulRentalsRequestRef.current) {
        toast.error(error instanceof Error ? error.message : "Не удалось загрузить завершённые аренды");
      }
      return false;
    }
  }, [dbUser?.user_id, slug]);

  const loadReviews = useCallback(async () => {
    if (!dbUser?.user_id) return false;
    const requestId = ++reviewsRequestRef.current;
    try {
      const result = await getFranchizeRentalReviewsForModeration({
        slug,
        actorUserId: dbUser.user_id,
        initData: getTelegramInitData(),
      });
      if (requestId !== reviewsRequestRef.current) return false;
      if (!result.success) {
        toast.error(`Не удалось загрузить отзывы — ${result.error || "неизвестная ошибка"}`, {
          action: { label: "Попробовать снова", onClick: () => loadReviews() },
        });
        return false;
      }
      setReviews(result.items || []);
      setReviewsTotalCount(result.totalCount ?? result.items?.length ?? 0);
      setReviewsPendingCount(result.pendingCount ?? 0);
      return true;
    } catch (error) {
      if (requestId === reviewsRequestRef.current) {
        toast.error(error instanceof Error ? error.message : "Не удалось загрузить отзывы");
      }
      return false;
    }
  }, [dbUser?.user_id, slug]);

  const handleRefreshDashboard = useCallback(async () => {
    if (dashboardRefreshLockRef.current) return;
    dashboardRefreshLockRef.current = true;
    setRefreshingDashboard(true);
    try {
      const results = await Promise.all([
        loadFleet(),
        loadSuccessfulRentals(),
        loadReviews(),
        loadFailedNotifications(),
      ]);
      if (results.every(Boolean)) {
        setLastDashboardRefreshAt(Date.now());
      }
    } finally {
      dashboardRefreshLockRef.current = false;
      setRefreshingDashboard(false);
    }
  }, [loadFleet, loadSuccessfulRentals, loadReviews, loadFailedNotifications]);

  const handleModerateReview = useCallback(
    async (reviewId: string, hidden: boolean) => {
      if (!dbUser?.user_id) return;
      setModeratingReviewId(reviewId);
      try {
        const result = await moderateRentalReview({
          slug,
          actorUserId: dbUser.user_id,
          initData: getTelegramInitData(),
          reviewId,
          hidden,
        });
        if (
          currentScopeRef.current.slug !== slug ||
          currentScopeRef.current.userId !== dbUser.user_id
        ) return;
        if (!result.success) {
          toast.error(result.error || "Не удалось обновить отзыв");
          return;
        }
        toast.success(hidden ? "Отзыв скрыт" : "Отзыв возвращён");
        void loadReviews();
      } catch (error) {
        if (
          currentScopeRef.current.slug === slug &&
          currentScopeRef.current.userId === dbUser.user_id
        ) {
          toast.error(error instanceof Error ? error.message : "Не удалось обновить отзыв");
        }
      } finally {
        setModeratingReviewId(null);
      }
    },
    [dbUser?.user_id, loadReviews, slug],
  );

  useEffect(() => {
    void loadFailedNotifications();
  }, [loadFailedNotifications]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  useEffect(() => {
    // Ignore responses that finish after this dashboard instance unmounts.
    return () => {
      failedNotificationsRequestRef.current += 1;
      reviewsRequestRef.current += 1;
      successfulRentalsRequestRef.current += 1;
      fleetRequestIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    void loadSuccessfulRentals();
    const intervalId = window.setInterval(() => {
      void loadSuccessfulRentals();
    }, 60_000);
    // U1: tick every 15s so "обновлено Xс назад" stays fresh
    const tickId = window.setInterval(() => setNowTick(Date.now()), 15_000);
    return () => {
      window.clearInterval(intervalId);
      window.clearInterval(tickId);
    };
  }, [loadSuccessfulRentals]);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const sectionIds = ["fleet", "rentals", "vehicle-editor", "reviews", "delivery"];
    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => Boolean(section));
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible?.target instanceof HTMLElement) {
          setActiveAdminSection(visible.target.id);
        }
      },
      { rootMargin: "-120px 0px -65% 0px", threshold: 0 },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [isLoading, canManageCrewFleet, userCrewMembershipsLoaded, dbUser?.user_id]);

  const visible = useMemo(
    () =>
      fleet.filter((item) => {
        if (filterType !== "all" && item.type !== filterType) return false;
        // M4: debounced fleet search — match on make/model/vin/id
        if (debouncedFleetSearch.trim()) {
          const q = debouncedFleetSearch.toLowerCase();
          const make = (item.make || "").toLowerCase();
          const model = (item.model || "").toLowerCase();
          const id = (item.id || "").toLowerCase();
          const specs = item.specs as Record<string, unknown> | null;
          const vin = String(specs?.vin || "").toLowerCase();
          return make.includes(q) || model.includes(q) || id.includes(q) || vin.includes(q);
        }
        return true;
      }),
    [fleet, filterType, debouncedFleetSearch],
  );

  const vinAudit = useMemo(() => {
    const target = fleet.filter(
      (item) => item.type === "bike" || item.type === "car",
    );
    const missing = target.filter((item) => !normalizeVin(readVehicleSpecs(item).vin));
    return {
      total: target.length,
      withVin: target.length - missing.length,
      missing,
    };
  }, [fleet]);

  // B.5: Photo audit — equipment items without image_url.
  // Mirrors the VIN audit pattern. Photos stored at carpix/<id>/image_1.jpg.
  const photoAudit = useMemo(() => {
    const target = fleet.filter((item) => item.type === "equipment");
    const missing = target.filter(
      (item) => !item.image_url || item.image_url.trim() === "",
    );
    return {
      total: target.length,
      withPhoto: target.length - missing.length,
      missing,
    };
  }, [fleet]);

  // VIN quick-edit: clicking a bike in the missing-VIN list selects it for editing
  // in the CarSubmissionForm below. No bogus VIN generation — the operator must
  // enter the real VIN manually.
  //
  // FIX v2: User requested the scroll be brought back but more precise.
  // Original bug: `block: "center"` forced a full scroll that put the form
  // in the middle of the viewport — but the form was FAR down the page, so
  // the user had to scroll back UP past the entire fleet table to find context.
  // v1 fix removed the scroll entirely, but user missed the scroll.
  //
  // v2 strategy: use `block: "nearest"` so it only scrolls if the form is
  // NOT already visible. Combined with a brief highlight ring so the eye is
  // drawn to the right place after scroll settles.
  const handleQuickEditMissingVin = useCallback((vehicleId: string) => {
    const vehicle = fleet.find((v) => v.id === vehicleId) ?? null;
    setSelectedVehicle(vehicle);
    setIsVehicleEditorExpanded(true);
    setTimeout(() => {
      const formEl = document.getElementById("vehicle-edit-form");
      if (formEl) {
        formEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
        // Briefly highlight the form so the user notices it after scroll settles
        setTimeout(() => {
          formEl.classList.add("ring-2", "ring-amber-400/60", "ring-offset-2", "ring-offset-transparent");
          setTimeout(() => {
            formEl.classList.remove("ring-2", "ring-amber-400/60", "ring-offset-2", "ring-offset-transparent");
          }, 1500);
        }, 250);
      }
    }, 50);
  }, [fleet]);

  const { theme: globalTheme } = useTheme();
  const isLightMode = globalTheme === "light";
  // Resolve palette: use light palette when global theme is light AND crew has a light palette
  const resolvedPalette = (isLightMode && crew.theme.palettes?.light)
    ? crew.theme.palettes.light
    : crew.theme.palette;

  const buttonFocus = focusRingOutlineStyle(crew.theme);
  const accentOn = readablePaletteTextOnColor(
    resolvedPalette.accentMain,
    resolvedPalette,
  );

  if (isLoading) return <Loading text="Загружаем гараж экипажа..." />;

  // U6: "Login required" state when dbUser is null (not authed via TG WebApp)
  if (!dbUser?.user_id) {
    return (
      <div className="rounded-2xl border-2 border-dashed p-8 text-center"
        style={{ borderColor: "var(--fr-admin-border, #333)" }}>
        <p className="text-2xl mb-2">🔐</p>
        <p className="text-sm font-semibold" style={{ color: "var(--fr-admin-text, #fff)" }}>
          Нужна авторизация
        </p>
        <p className="mt-1 text-xs" style={{ color: "var(--fr-admin-muted, #999)" }}>
          Откройте эту страницу через Telegram WebApp — панель управления доступна только авторизованным участникам экипажа.
        </p>
      </div>
    );
  }

  // Task 45 security fix: while the membership check is still pending we
  // keep loading (a crew admin must NOT see a denial flash for the first
  // few hundred ms). Once settled and not allowed — render the gate INSTEAD
  // of the whole operator panel (fleet, notifications, reviews, rentals).
  if (!canManageCrewFleet) {
    if (!userCrewMembershipsLoaded) {
      return <Loading text="Проверяем доступ к гаражу экипажа..." />;
    }
    if (fleetAccessDenied) {
      return (
        <div className="rounded-2xl border-2 border-dashed p-8 text-center"
          style={{ borderColor: "var(--fr-admin-border, #333)" }}>
          <p className="text-2xl mb-2">🛡️</p>
          <p className="text-sm font-semibold" style={{ color: "var(--fr-admin-text, #fff)" }}>
            Панель владельца экипажа недоступна
          </p>
          <p className="mt-1 text-xs" style={{ color: "var(--fr-admin-muted, #999)" }}>
            Управление гаражом доступно только владельцу и администраторам экипажа «{crew.header.brandName || crew.name || slug}».
          </p>
        </div>
      );
    }
  }

  return (
    <div
      className="space-y-6"
      style={{
        ["--fr-admin-accent" as string]: resolvedPalette.accentMain,
        ["--fr-admin-accent-hover" as string]:
          resolvedPalette.accentMainHover || resolvedPalette.accentMain,
        ["--fr-admin-border" as string]: resolvedPalette.borderSoft,
        ["--fr-admin-text" as string]: resolvedPalette.textPrimary,
        ["--fr-admin-muted" as string]: resolvedPalette.textSecondary,
        // B1 fix: was missing → fleet search input had transparent background
        ["--fr-admin-bg" as string]: resolvedPalette.bgBase,
      }}
    >
      <section
        className="relative overflow-hidden rounded-3xl border p-5 sm:p-7"
        style={{
          borderColor: "var(--fr-admin-border)",
          background: "linear-gradient(125deg, color-mix(in srgb, var(--fr-admin-accent) 15%, var(--fr-admin-bg)), color-mix(in srgb, var(--fr-admin-bg) 92%, transparent) 62%)",
        }}
      >
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 max-w-2xl">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em]"
                style={{ borderColor: "var(--fr-admin-accent)", color: "var(--fr-admin-accent)", backgroundColor: "color-mix(in srgb, var(--fr-admin-accent) 9%, transparent)" }}>
                Garage control
              </span>
              <span className="text-[11px] font-medium text-[var(--fr-admin-muted)]">
                ЭКИПАЖ / {slug.toUpperCase()}
              </span>
            </div>
            <h1 className="break-words text-3xl font-semibold tracking-tight text-[var(--fr-admin-text)] sm:text-4xl">
              {crew.header.brandName || crew.name || slug}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--fr-admin-muted)]">
              Управление парком, карточками техники и качеством операционных данных — всё в одном рабочем пространстве.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={() => void handleRefreshDashboard()}
              disabled={refreshingDashboard}
              className="min-h-10 border px-4 py-2 text-sm font-semibold"
              style={{
                borderColor: "var(--fr-admin-accent)",
                color: accentOn,
                backgroundColor: "var(--fr-admin-accent)",
                ...buttonFocus,
              }}
            >
              {refreshingDashboard ? "Обновляем..." : "↻ Обновить всё"}
            </Button>
            <FranchizeOperatorLinkButton href={`/franchize/${slug}/dashboard`} className="min-h-10 px-4 py-2">
              Заявки и продажи ↗
            </FranchizeOperatorLinkButton>
            <FranchizeOperatorLinkButton href={`/franchize/${slug}/admin/prices`} variant="secondary" className="min-h-10 px-4 py-2">
              Править цены
            </FranchizeOperatorLinkButton>
          </div>
        </div>
        <div className="relative z-10 mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-4 text-xs"
          style={{ borderColor: "var(--fr-admin-border)", color: "var(--fr-admin-muted)" }}>
          <span><strong className="text-[var(--fr-admin-text)]">{fleet.length}</strong> единиц в парке</span>
          <span><strong className="text-[var(--fr-admin-text)]">{successfulRentalsTotalCount}</strong> успешных аренд</span>
          <span><strong className="text-[var(--fr-admin-text)]">{reviewsPendingCount}</strong> отзывов на модерации</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Доступ к экипажу подтверждён</span>
          {lastDashboardRefreshAt && (
            <span>
              Синхронизация: {new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(lastDashboardRefreshAt)}
            </span>
          )}
        </div>
      </section>

      <nav aria-label="Разделы админ-панели" className="flex gap-2 overflow-x-auto rounded-2xl border p-2"
        style={{ borderColor: "var(--fr-admin-border)", backgroundColor: "color-mix(in srgb, var(--fr-admin-bg) 88%, transparent)" }}>
        {[
          { id: "fleet", href: "#fleet", label: "Парк" },
          { id: "rentals", href: "#rentals", label: "Аренды" },
          { id: "vehicle-editor", href: "#vehicle-editor", label: "Редактор" },
          { id: "reviews", href: "#reviews", label: "Отзывы" },
          { id: "delivery", href: "#delivery", label: "Документы" },
        ].map(({ id, href, label }) => {
          const active = activeAdminSection === id;
          return (
            <a
              key={id}
              href={href}
              aria-current={active ? "location" : undefined}
              className="shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                color: active ? accentOn : "var(--fr-admin-text)",
                backgroundColor: active
                  ? "var(--fr-admin-accent)"
                  : "color-mix(in srgb, var(--fr-admin-accent) 8%, transparent)",
                outlineColor: "var(--fr-admin-accent)",
              }}
            >
              {label}
            </a>
          );
        })}
      </nav>

      <section id="fleet" className="scroll-mt-28 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--fr-admin-accent)]">01 / Inventory</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-[var(--fr-admin-text)]">Парк техники</h2>
          </div>
          <span className="text-xs text-[var(--fr-admin-muted)]">{visible.length} из {fleet.length} записей</span>
        </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {[
          { id: "all", label: `Все (${fleet.length})` },
          {
            id: "bike",
            label: `Байки (${fleet.filter((v) => v.type === "bike").length})`,
          },
          {
            id: "car",
            label: `Авто (${fleet.filter((v) => v.type === "car").length})`,
          },
          {
            id: "equipment",
            label: `Экипировка (${fleet.filter((v) => v.type === "equipment").length})`,
          },
          {
            id: "service",
            label: `Услуги (${fleet.filter((v) => v.type === "service").length})`,
          },
        ].map((filter) => {
          const active = filterType === filter.id;
          return (
            <Button
              key={filter.id}
              type="button"
              onClick={() => setFilterType(filter.id)}
              className="h-10 border text-sm font-semibold"
              style={{
                borderColor: "var(--fr-admin-border)",
                color: active ? accentOn : "var(--fr-admin-text)",
                backgroundColor: active
                  ? "var(--fr-admin-accent)"
                  : "transparent",
                ...buttonFocus,
              }}
            >
              {filter.label}
            </Button>
          );
        })}
      </div>

      {/* M4: debounced fleet search */}
      <div className="mt-2 flex items-center gap-2">
        <input
          type="text"
          value={fleetSearch}
          onChange={(e) => setFleetSearch(e.target.value)}
          placeholder="Поиск по технике: марка, модель, VIN, ID..."
          className="h-9 flex-1 rounded-lg border px-3 text-sm outline-none"
          style={{
            borderColor: "var(--fr-admin-border)",
            backgroundColor: "var(--fr-admin-bg)",
            color: "var(--fr-admin-text)",
          }}
        />
        {fleetSearch && (
          <button
            type="button"
            onClick={() => setFleetSearch("")}
            className="text-xs opacity-50 hover:opacity-100"
            style={{ color: "var(--fr-admin-text)" }}
          >
            Очистить
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <FranchizeOperatorStatCard label="Всего в зоне" value={fleet.length} compact />
        <FranchizeOperatorStatCard label="Байки" value={fleet.filter((v) => v.type === "bike").length} compact />
        <FranchizeOperatorStatCard label="Авто" value={fleet.filter((v) => v.type === "car").length} compact />
        <FranchizeOperatorStatCard label="Экипировка" value={fleet.filter((v) => v.type === "equipment").length} compact />
        <FranchizeOperatorStatCard label="Услуги" value={fleet.filter((v) => v.type === "service").length} compact />
      </div>

      {/* U2: Empty state when fleet is loaded but empty */}
      {fleetLoaded && fleet.length === 0 && !loadingFleet && (
        <div className="mt-4 rounded-2xl border-2 border-dashed p-8 text-center"
          style={{ borderColor: "var(--fr-admin-border)" }}>
          <p className="text-2xl mb-2">🏍️</p>
          <p className="text-sm font-semibold" style={{ color: "var(--fr-admin-text)" }}>
            В каталоге пока нет техники
          </p>
          <p className="mt-1 text-xs" style={{ color: "var(--fr-admin-muted)" }}>
            Добавьте первый байк или автомобиль — он сразу появится здесь
          </p>
        </div>
      )}

      <FranchizeOperatorPanel className="mt-4 text-sm leading-relaxed">
        <p className="break-words text-[var(--fr-admin-text)]">
          Для шаблона документов используй характеристики: <code>vin</code>,{" "}
          <code>plate</code>, <code>frame</code>.
        </p>
        <p className="mt-1 text-xs text-[var(--fr-admin-muted)]">
          Доступно записей по фильтру:{" "}
          <span className="font-semibold text-[var(--fr-admin-accent)]">
            {visible.length}
          </span>
          .{loadingFleet ? " Обновляем список..." : ""}
        </p>
        <div
          className="mt-2 rounded-xl border px-3 py-2"
          style={{
            borderColor: "var(--fr-admin-border)",
            backgroundColor: withAlpha(resolvedPalette.accentMain, 0.08),
          }}
        >
          <p className="text-xs text-[var(--fr-admin-text)]">
            VIN аудит: <span className="font-semibold">{vinAudit.withVin}</span>{" "}
            / {vinAudit.total} заполнено
          </p>
          {vinAudit.missing.length > 0 && (
            <>
              <p className="mt-1 text-xs text-amber-300">
                Пустых VIN: {vinAudit.missing.length} — нажмите на байк чтобы ввести VIN:
              </p>
              <div className="mt-2 space-y-1">
                {vinAudit.missing.map((vehicle) => (
                  <button
                    key={vehicle.id}
                    type="button"
                    onClick={() => handleQuickEditMissingVin(vehicle.id)}
                    className="flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-xs transition hover:opacity-80"
                    style={{
                      borderColor: "var(--fr-admin-border)",
                      backgroundColor: withAlpha(resolvedPalette.accentMain, 0.06),
                      color: "var(--fr-admin-text)",
                    }}
                  >
                    <span className="shrink-0 text-amber-400">⚠</span>
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-medium">{vehicle.make} {vehicle.model}</span>
                      <span className="ml-1 opacity-60">({vehicle.id})</span>
                    </span>
                    <span className="shrink-0 text-[10px] font-semibold" style={{ color: resolvedPalette.accentMain }}>
                      Ввести VIN →
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </FranchizeOperatorPanel>

      {/* B.5: Photo audit — equipment items without photos.
          Mirrors the VIN audit panel above. Photos stored at carpix/<id>/image_1.jpg. */}
      {photoAudit.total > 0 && (
        <FranchizeOperatorPanel className="mt-4 text-sm leading-relaxed">
          <p className="text-xs text-[var(--fr-admin-text)]">
            Фото экипировки: <span className="font-semibold">{photoAudit.withPhoto}</span>{" "}
            / {photoAudit.total} заполнено
          </p>
          {photoAudit.missing.length > 0 && (
            <>
              <p className="mt-1 text-xs text-amber-300">
                Без фото: {photoAudit.missing.length} — нажмите чтобы загрузить:
              </p>
              <div className="mt-2 space-y-1">
                {photoAudit.missing.map((vehicle) => {
                  const specs = (vehicle.specs || {}) as Record<string, unknown>;
                  const matKey = typeof specs.materials === "string" ? String(specs.materials) : "";
                  const sizeStr = typeof specs.size === "string" ? String(specs.size) : "";
                  const sizesArr = Array.isArray(specs.sizes) ? (specs.sizes as string[]) : [];
                  const sizeDisplay = sizeStr || (sizesArr.length ? sizesArr.join(", ") : "");
                  return (
                  <button
                    key={vehicle.id}
                    type="button"
                    onClick={() => handleQuickEditMissingVin(vehicle.id)}
                    className="flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-xs transition hover:opacity-80"
                    style={{
                      borderColor: "var(--fr-admin-border)",
                      backgroundColor: withAlpha(resolvedPalette.accentMain, 0.06),
                      color: "var(--fr-admin-text)",
                    }}
                  >
                    <span className="shrink-0 text-amber-400">📷</span>
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-medium">{vehicle.make} {vehicle.model}</span>
                      {matKey && <span className="ml-1 text-[var(--fr-admin-muted)]">[{matKey}]</span>}
                      {sizeDisplay && <span className="ml-1 text-[var(--fr-admin-muted)]">({sizeDisplay})</span>}
                      <span className="ml-1 opacity-60">({vehicle.id})</span>
                    </span>
                    <span className="shrink-0 text-[10px] font-semibold" style={{ color: resolvedPalette.accentMain }}>
                      Загрузить фото →
                    </span>
                  </button>
                  );
                })}
              </div>
            </>
          )}
        </FranchizeOperatorPanel>
      )}

      </section>

      <section id="rentals" className="scroll-mt-28 space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--fr-admin-accent)]">02 / Activity</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-[var(--fr-admin-text)]">История аренды</h2>
        </div>
        <span className="text-xs text-[var(--fr-admin-muted)]">Показано {successfulRentals.length} из {successfulRentalsTotalCount}</span>
      </div>
      <FranchizeOperatorPanel className="mt-0">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[var(--fr-admin-text)]">
              Успешные аренды
            </p>
            <p className="mt-1 text-xs text-[var(--fr-admin-muted)]">
              Последние активные и завершённые аренды с проверкой договора.
            </p>
          </div>
          <span
            className="rounded-full border px-2 py-1 text-xs text-[var(--fr-admin-muted)]"
            style={{ borderColor: "var(--fr-admin-border)" }}
          >
            {successfulRentalsTotalCount}
          </span>
        </div>
        {!successfulRentals.length ? (
          <p className="mt-3 text-xs text-[var(--fr-admin-muted)]">
            Успешных аренд пока нет.
          </p>
        ) : (
          <div className="mt-3 overflow-hidden rounded-xl border" style={{ borderColor: "var(--fr-admin-border)" }}>
            <div className="hidden grid-cols-[1.2fr_1fr_1fr_0.9fr] gap-3 border-b px-3 py-2 text-xs font-semibold text-[var(--fr-admin-muted)] md:grid" style={{ borderColor: "var(--fr-admin-border)" }}>
              <span>Мотоцикл</span>
              <span>Арендатор</span>
              <span>Даты</span>
              <span>Статус договора</span>
            </div>
            <div className="divide-y" style={{ borderColor: "var(--fr-admin-border)" }}>
              {successfulRentals.slice(0, 10).map((rental) => (
                <Link
                  key={rental.rentalId}
                  href={`/franchize/${slug}/rental/${rental.rentalId}`}
                  className="grid gap-2 px-3 py-3 text-sm transition hover:bg-white/5 md:grid-cols-[1.2fr_1fr_1fr_0.9fr] md:items-center"
                  style={{ borderColor: "var(--fr-admin-border)" }}
                >
                  <div>
                    <p className="font-semibold text-[var(--fr-admin-text)]">
                      {rental.bikeName}
                    </p>
                    <p className="text-xs text-[var(--fr-admin-muted)]">
                      {rentalStatusLabel(rental.status)} · #{rental.rentalId.slice(0, 8)}
                    </p>
                  </div>
                  <p className="text-[var(--fr-admin-text)]">
                    <span className="md:hidden text-xs text-[var(--fr-admin-muted)]">Арендатор: </span>
                    {rental.renterName}
                  </p>
                  <p className="text-[var(--fr-admin-text)]">
                    <span className="md:hidden text-xs text-[var(--fr-admin-muted)]">Даты: </span>
                    {formatRentalRange(rental.startDate, rental.endDate)}
                  </p>
                  <span
                    className="w-fit rounded-full border px-2 py-1 text-xs font-semibold text-[var(--fr-admin-text)]"
                    style={{
                      borderColor: "var(--fr-admin-border)",
                      backgroundColor: withAlpha(resolvedPalette.accentMain, rental.contractStatus === "verified" ? 0.16 : 0.06),
                    }}
                  >
                    {contractStatusLabel(rental.contractStatus)}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </FranchizeOperatorPanel>
      {lastRefreshedAt && (
        <div className="flex items-center gap-2 px-1 text-[11px]" style={{ color: "var(--fr-admin-muted)" }}>
          <span>
            {(() => {
              const secs = Math.floor((nowTick - lastRefreshedAt) / 1000);
              if (secs < 60) return `Аренды обновлены ${secs}с назад`;
              const mins = Math.floor(secs / 60);
              return `Аренды обновлены ${mins}м назад`;
            })()}
          </span>
          <button
            type="button"
            onClick={() => void loadSuccessfulRentals()}
            className="underline-offset-2 hover:underline"
            style={{ color: "var(--fr-admin-accent)" }}
          >
            Обновить аренды
          </button>
        </div>
      )}
      </section>

      <section id="vehicle-editor" className="scroll-mt-28 space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--fr-admin-accent)]">03 / Workshop</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-[var(--fr-admin-text)]">Редактор техники</h2>
        </div>
        <span className="text-xs text-[var(--fr-admin-muted)]">Добавление и обслуживание карточек</span>
      </div>
      <FranchizeOperatorPanel className="mt-4">
        {canManageCrewFleet ? (
          <>
            <div className="mb-3 grid gap-2 sm:grid-cols-[minmax(0,1fr),auto]">
              <Select
                value={selectedVehicle?.id ?? "new"}
                onValueChange={(value) => {
                  setSelectedVehicle(
                    value === "new"
                      ? null
                      : (visible.find((vehicle) => vehicle.id === value) ?? null),
                  );
                  setIsVehicleEditorExpanded(true);
                }}
              >
                <SelectTrigger
                  className="w-full border text-left"
                  style={{
                    borderColor: "var(--fr-admin-border)",
                    color: "var(--fr-admin-text)",
                    backgroundColor: resolvedPalette.bgBase,
                  }}
                >
                  <SelectValue placeholder="Выбери запись для редактирования" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">Создать новую запись</SelectItem>
                  {visible.map((vehicle) => (
                    <SelectItem key={vehicle.id} value={vehicle.id}>
                      {vehicleIcon(vehicle.type)} {vehicle.make} {vehicle.model}
                      {vehicle.type === "equipment" ? ` — ${vehicle.id}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSelectedVehicle(null);
                  setIsVehicleEditorExpanded(true);
                }}
                className="w-full sm:w-auto"
              >
                Новая запись
              </Button>
            </div>
            <div className="mb-3 flex flex-wrap gap-2">
              {visible.slice(0, 8).map((vehicle) => (
                <button
                  key={vehicle.id}
                  type="button"
                  onClick={() => setSelectedVehicle(vehicle)}
                  className="max-w-full rounded-full border px-3 py-1 text-xs font-medium transition hover:opacity-90"
                  style={{
                    borderColor:
                      selectedVehicle?.id === vehicle.id
                        ? "var(--fr-admin-accent)"
                        : "var(--fr-admin-border)",
                    color:
                      selectedVehicle?.id === vehicle.id
                        ? accentOn
                        : "var(--fr-admin-text)",
                    backgroundColor:
                      selectedVehicle?.id === vehicle.id
                        ? "var(--fr-admin-accent)"
                        : "transparent",
                  }}
                >
                  <span className="block max-w-[220px] truncate">
                    {vehicle.make} {vehicle.model}
                  </span>
                </button>
              ))}
            </div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[var(--fr-admin-muted)]">
                {selectedVehicle
                  ? `Редактирование: ${selectedVehicle.make} ${selectedVehicle.model}`
                  : "Новая карточка техники"}
              </p>
              <Button
                type="button"
                variant="outline"
                className="h-9 text-xs"
                aria-expanded={isVehicleEditorExpanded}
                aria-controls="vehicle-edit-form"
                onClick={() => setIsVehicleEditorExpanded((expanded) => !expanded)}
              >
                {isVehicleEditorExpanded ? "Свернуть форму" : "Открыть форму"}
              </Button>
            </div>
            <div
              id="vehicle-edit-form"
              hidden={!isVehicleEditorExpanded}
              // FIX: Override Tailwind's CSS vars locally so CarSubmissionForm
              // (which uses bg-card/border-border/text-foreground classes) picks
              // up the crew's palette instead of the default dark theme.
              // Without this, the form was rendered with default colors that
              // clashed with the rest of the admin page.
              style={{
                ["--background" as string]: resolvedPalette.bgBase,
                ["--foreground" as string]: resolvedPalette.textPrimary,
                ["--card" as string]: resolvedPalette.bgCard ?? resolvedPalette.bgBase,
                ["--card-foreground" as string]: resolvedPalette.textPrimary,
                ["--border" as string]: resolvedPalette.borderSoft,
                ["--input" as string]: resolvedPalette.borderSoft,
                ["--primary" as string]: resolvedPalette.accentMain,
                ["--primary-foreground" as string]: accentOn,
                ["--muted" as string]: resolvedPalette.bgCard ?? resolvedPalette.bgBase,
                ["--muted-foreground" as string]: resolvedPalette.textSecondary,
                ["--accent" as string]: resolvedPalette.accentMain,
                ["--accent-foreground" as string]: accentOn,
                ["--ring" as string]: resolvedPalette.accentMain,
                borderRadius: "0.75rem",
              } as React.CSSProperties}
            >
              <CarSubmissionForm
                ownerId={dbUser?.user_id}
                crewId={crew.id}
                vehicleToEdit={selectedVehicle}
                onSuccess={() => loadFleet()}
              />
            </div>
          </>
        ) : userCrewMemberships.length === 0 ? (
          <div className="py-3 text-sm text-muted-foreground text-center">
            Загрузка состава экипажа...
          </div>
        ) : (
          <div className="py-3 text-sm text-muted-foreground text-center">
            Только администратор экипажа может редактировать технику.
          </div>
        )}
      </FranchizeOperatorPanel>
      <SubrenterManagerPanel slug={slug} canManage={canManageCrewFleet} />
      </section>

      <section id="reviews" className="scroll-mt-28 space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--fr-admin-accent)]">04 / Reputation</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-[var(--fr-admin-text)]">Отзывы клиентов</h2>
        </div>
        <span className="text-xs text-[var(--fr-admin-muted)]">Показано {Math.min(reviews.length, 8)} из {reviewsTotalCount}</span>
      </div>
      <FranchizeOperatorPanel className="mt-0">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-[var(--fr-admin-text)]">
            Модерация отзывов аренды
          </p>
          <span
            className="rounded-full border px-2 py-1 text-xs text-[var(--fr-admin-muted)]"
            style={{ borderColor: "var(--fr-admin-border)" }}
          >
            {reviewsTotalCount}
          </span>
        </div>
        {!reviewsTotalCount ? (
          <p className="mt-2 text-xs text-[var(--fr-admin-muted)]">
            Отзывов пока нет.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {reviews.slice(0, 8).map((review) => (
              <div
                key={review.id}
                className="rounded-xl border p-2"
                style={{
                  borderColor: "var(--fr-admin-border)",
                  opacity: review.hiddenAt ? 0.62 : 1,
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--fr-admin-accent)]">
                    ★ {review.rating} / 5
                  </p>
                  <Button
                    type="button"
                    className="h-8 text-xs"
                    variant="outline"
                    onClick={() =>
                      handleModerateReview(review.id, !review.hiddenAt)
                    }
                    disabled={Boolean(moderatingReviewId)}
                  >
                    {review.hiddenAt ? "Показать" : "Скрыть"}
                  </Button>
                </div>
                <p className="mt-1 text-xs text-[var(--fr-admin-muted)]">
                  техника: {review.bikeId} · пользователь: {review.userId}
                </p>
                {review.text && (
                  <p className="mt-2 text-sm text-[var(--fr-admin-text)]">
                    {review.text}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </FranchizeOperatorPanel>
      </section>

      <section id="delivery" className="scroll-mt-28 space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--fr-admin-accent)]">05 / Delivery</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-[var(--fr-admin-text)]">Документы и уведомления</h2>
        </div>
        <span className="text-xs text-[var(--fr-admin-muted)]">Контроль доставки документов</span>
      </div>
      <FranchizeOperatorPanel className="mt-0">
        <p className="text-sm font-semibold text-[var(--fr-admin-text)]">
          Сбои отправки документов
        </p>
        {!failedNotifications.length ? (
          <p className="mt-2 text-xs text-[var(--fr-admin-muted)]">
            Сбоев отправки не найдено.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {failedNotifications.map((item) => {
              const isConfigurator = item.kind === "configurator";
              return (
                <div
                  key={`${item.kind}-${item.orderId}-${item.sendTo}-${item.createdAt}`}
                  className="rounded-xl border p-2"
                  style={{ borderColor: "var(--fr-admin-border)" }}
                >
                  <p className="text-xs text-[var(--fr-admin-text)]">
                    {isConfigurator ? `Конфигурация #${item.orderId}` : `Заказ #${item.orderId}`} → {item.sendTo || "не указан"}
                  </p>
                  <p className="mt-1 text-xs text-rose-300">
                    {item.lastError || "ошибка не указана"}
                  </p>
                  {isConfigurator ? (
                    // iter22: configurator rows can't be retried through the
                    // order flow — the payload won't pass the order schema.
                    <p className="mt-2 text-[11px] text-[var(--fr-admin-muted)]">
                      Документ из конфигуратора — повторная отправка заказа недоступна, пересоберите конфигурацию.
                    </p>
                  ) : (
                    <Button
                      type="button"
                      className="mt-2 h-8 text-xs"
                      onClick={() => handleRetryNotification(item.orderId)}
                      disabled={Boolean(retryingOrderId)}
                    >
                      {retryingOrderId === item.orderId
                        ? "Повторяем..."
                        : "Повторить отправку"}
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </FranchizeOperatorPanel>

      </section>

      <div className="flex flex-wrap gap-3 border-t pt-5 text-sm" style={{ borderColor: "var(--fr-admin-border)" }}>
        <FranchizeOperatorLinkButton href="/admin" variant="secondary">
          ← Общий админ
        </FranchizeOperatorLinkButton>
        {/* Boss (2026-10-01): the «Маршруты» shortcut was removed from the
            mapriders sheet (legacy /admin surface leaking into a user-facing
            franchize screen). The staff entry point lives HERE now — next to
            the other operator tools, where legacy links are explicit. */}
        <FranchizeOperatorLinkButton href="/admin/map-routes" variant="secondary">
          Маршруты карты
        </FranchizeOperatorLinkButton>
        <FranchizeOperatorLinkButton href={`/franchize/${slug}`}>
          Открыть витрину
        </FranchizeOperatorLinkButton>
      </div>
    </div>
  );
}
