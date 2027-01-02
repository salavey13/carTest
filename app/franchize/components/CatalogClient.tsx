"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, ShoppingCart, Layers, Snowflake } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAppContext } from "@/contexts/AppContext";
import { toCategoryId } from "../lib/navigation";
import type { FranchizeRouteCtaPolicy } from "../lib/route-cta-policy";
import { shouldShowFloatingCart } from "../lib/route-cta-policy";
import { catalogCardVariantStyles, crewPaletteForSurface, interactionCardFocusStyle, interactionRingStyle, readableTextOnColor, withAlpha } from "../lib/theme";
import type { CatalogItemVM, FranchizeCrewVM } from "../actions";
import { upsertFranchizeIntent } from "../actions";
import { hasRentPrice, hasSalePrice, hasServicePrice, hasEquipmentPrice, isPublishedEvent } from "../lib/catalog-utils";
import { FloatingCartIconLinkBySlug } from "./FloatingCartIconLinkBySlug";
import { CartAddedFlash } from "./CartAddedFlash";
import { WinterStorageModal } from "./WinterStorageModal";
import { FranchizeErrorBoundary } from "./ErrorBoundary";
import { useDisplayMode } from "./DisplayModeContext";
import { SHOW_CART } from "@/lib/feature-flags";
import { ItemModal, type FlowType } from "../modals/Item";
import { useFranchizeCart } from "../hooks/useFranchizeCart";
import { useFranchizeTheme } from "../hooks/useFranchizeTheme";
import { useResolvedPalette } from "../lib/useResolvedPalette";
import { todayISO, addMinutesToHhMm, nearestHourHhMm } from "../lib/date-utils";
import { buildCatalogRentalStrip } from "../lib/catalog-rental-strip";
import { getCatalogPropulsionSegment } from "../lib/catalog-propulsion";
import { localImageSrc, handleImageError } from "@/lib/image-fallback";
import { safeSessionStorage } from "../lib/safe-storage";
import { logger } from "@/lib/logger";
import { decodeStartappState, isStartappStateFresh } from "@/lib/startapp-state";
import { getBrowserMarketingAttribution } from "@/lib/marketing-attribution";
import {
  reachVipBikeGoal,
  VIP_BIKE_METRIKA_GOALS,
} from "@/lib/yandex-metrika";
import {
  buildVipBikeRentalCatalog,
  parseVipBikeRentalSegment,
} from "@/lib/vip-bike-rental-catalog";

interface CatalogClientProps {
  crew: FranchizeCrewVM;
  slug: string;
  items: CatalogItemVM[];
  mode?: "rental" | "electro";
  ctaPolicy?: FranchizeRouteCtaPolicy;
}

type QuickFilterKey = "all" | "budget" | "premium" | "newbie" | "topRated" | "entry" | "mid" | "pro" | "helmet" | "jacket" | "pants" | "gloves" | "boots" | "security" | "electronics";

const QUICK_FILTERS: Array<{ key: QuickFilterKey; label: string; compactLabel?: string; tierColor?: string; equipmentOnly?: boolean }> = [
  { key: "all", label: "Все" },
  // Bike filters
  { key: "entry", label: "Базовый", compactLabel: "Базов.", tierColor: "#22c55e" },
  { key: "mid", label: "Средний", compactLabel: "Средн.", tierColor: "#eab308" },
  { key: "pro", label: "Профи", tierColor: "#ef4444" },
  { key: "budget", label: "До 8000" },
  { key: "premium", label: "Премиум 10000+" },
  { key: "newbie", label: "Для новичка", compactLabel: "Для новичков" },
  { key: "topRated", label: "Лучшие отзывы" },
  // Equipment filters
  { key: "helmet", label: "Шлемы", equipmentOnly: true },
  { key: "jacket", label: "Куртки", equipmentOnly: true },
  { key: "pants", label: "Штаны", equipmentOnly: true },
  { key: "gloves", label: "Перчатки", equipmentOnly: true },
  { key: "boots", label: "Боты", equipmentOnly: true },
  { key: "security", label: "Безопасность", equipmentOnly: true },
  { key: "electronics", label: "Электроника", equipmentOnly: true },
];

const sortWbItemLast = <T extends { category: string }>(groups: T[]) => {
  const regular = groups.filter((group) => !group.category.toLowerCase().includes("wbitem"));
  const wbItems = groups.filter((group) => group.category.toLowerCase().includes("wbitem"));
  return [...regular, ...wbItems];
};

type AccessTier = "entry" | "mid" | "pro" | "none";

/** Extract access_tier from item's rawSpecs */
function getItemAccessTier(item: CatalogItemVM): AccessTier {
  const tier = (item.rawSpecs as Record<string, unknown> | undefined)?.access_tier;
  if (tier === "entry" || tier === "mid" || tier === "pro") return tier;
  return "none";
}

/** Get tier color + label for a given access tier. */
function tierVisuals(tier: AccessTier): { color: string; label: string } {
  switch (tier) {
    case "entry": return { color: "#22c55e", label: "Базовый" };
    case "mid":   return { color: "#eab308", label: "Средний" };
    case "pro":   return { color: "#ef4444", label: "Профи" };
    default:      return { color: "#9ca3af", label: "" };
  }
}

// ── Priority Spec Helper (VIP Bike Landing & Catalog Improvements) ──
// Extract consistent 3 priority specs with Russian labels based on bike type
// Electrics: Power (кВт), Speed (км/ч), Range (км)
// ICE: Power (л.с.), Speed (км/ч), Engine (см³)
function getPrioritySpecs(item: CatalogItemVM): Array<{ label: string; value: string; unit: string }> {
  const rs = item.rawSpecs;
  // Type guard: ensure rawSpecs is a plain object before accessing properties
  const isObject = rs !== null && typeof rs === 'object' && !Array.isArray(rs);
  const safeRs = isObject ? rs as Record<string, unknown> : {};
  const isElectric = safeRs?.type === "Electric";

  if (isElectric) {
    return [
      { label: "Мощность", value: String(safeRs?.power_kw ?? ""), unit: "кВт" },
      { label: "Скорость", value: String(safeRs?.top_speed_kmh ?? ""), unit: "км/ч" },
      { label: "Запас хода", value: String(safeRs?.range_km ?? ""), unit: "км" },
    ].filter(s => s.value !== "" && s.value !== "undefined" && s.value !== "null");
  } else {
    return [
      { label: "Мощность", value: String(safeRs?.power_hp ?? safeRs?.bike_power_hp ?? ""), unit: "л.с." },
      { label: "Скорость", value: String(safeRs?.top_speed_kmh ?? ""), unit: "км/ч" },
      { label: "Объём", value: String(safeRs?.engine_cc ?? safeRs?.bike_engine_cc ?? ""), unit: "см³" },
    ].filter(s => s.value !== "" && s.value !== "undefined" && s.value !== "null");
  }
}

// Check if a rawSpecs flag is truthy (same logic as electro-enduro page)
const isSpecEnabled = (value: unknown) =>
  value === 1 || value === true ||
  String(value).toLowerCase() === "1" ||
  String(value).toLowerCase() === "true";

// Derive flow type per-item from pricing + rawSpecs rent/sale flags
// "rental" → shows 1/3/7 days, packages, auction, rental strip
// "order"  → simple select/purchase flow, no rental UI
function getItemFlowType(item: CatalogItemVM): FlowType {
  const rs = item.rawSpecs;
  const hasExplicitRent = rs != null && "rent" in rs;
  const hasExplicitSale = rs != null && "sale" in rs;
  const rentEnabled = hasExplicitRent ? isSpecEnabled(rs!.rent) : true;
  const saleEnabled = hasExplicitSale ? isSpecEnabled(rs!.sale) : false;

  // rent explicitly disabled → order flow (even if daily_price column has legacy value)
  if (!rentEnabled) return "order";
  // sale explicitly enabled but rent NOT explicitly set → sale-only
  // (prevents "Забронировать" on bikes where daily_price exists from import
  // but the bike is actually only for sale per operator flag)
  if (saleEnabled && !hasExplicitRent) return "order";
  // Items with rental pricing and rent enabled → rental flow
  return item.pricePerDay > 0 ? "rental" : "order";
}

// Derive CTA label per-item from flow type + rent/sale availability
// NOTE: In the ItemModal, dual CTAs are shown when both rent+sale are available.
// This label is used on the catalog card CTA — keeps a single button per card.
function getItemCtaLabel(item: CatalogItemVM): string {
  const rs = item.rawSpecs;
  const hasExplicitRent = rs != null && "rent" in rs;
  const rentEnabled = hasExplicitRent ? isSpecEnabled(rs!.rent) : true;
  const flow = getItemFlowType(item);

  // Rent disabled (sale-only) → show "Купить" if sale price exists, else "Выбрать"
  if (!rentEnabled || flow === "order") {
    return hasSalePrice(item) ? "Купить" : "Выбрать";
  }
  // Rental flow → "Забронировать"
  return "Забронировать";
}

// ── RESTORED: Helper function deleted by agent but still referenced in grid path ──

// NOTE: getVisiblePriceLines was removed — price rendering is now inline (rentalbikes-style)
// with hasRentPrice/hasSalePrice from shared catalog-utils.ts

// Icons inside specification data are intentionally not rendered: public
// storefront icons are SVG components, never Unicode pictograms.
function specIconForKey(_key: string): string {
  return "";
}

// ── Spec chip builders ──
// The catalog card shows up to 3 spec chips. The OLD logic just took
// Object.entries(rawSpecs).slice(0,3) — which landed on whatever fields
// happened to be first in the JSON (year, chain type, rental count, …)
// regardless of how informative they were. These builders deliberately
// pick the three most decision-relevant specs, split by propulsion:
//   electric → power (kW), range (km), battery (А·ч)
//   gas/ICE  → power (л.с.), engine (см³), top speed (км/ч)
// Fallbacks fill the remaining slots so we still show 3 chips when a
// primary field is missing (e.g. electric bike with no range → show
// top speed instead). Falls back to the raw specs array only if the
// bike has none of the known keys at all.

type SpecChipDef = {
  keys: string[];
  icon: string;
  /** format the matched value into chip text */
  format: (raw: string | number) => string;
  /** optional: extract a sub-value from a rich string (e.g. "120Ah" out of "72V 120Ah (Li-ion)") */
  extract?: (raw: string) => string | null;
};

/** Parse a numeric spec, tolerating Russian units / ranges. Returns the
 *  rounded integer as a string, or — for range-like values like "90-150"
 *  or unparseable strings — the original string unchanged. */
function formatSpecNum(raw: string | number): string {
  if (typeof raw === "number" && Number.isFinite(raw)) return String(Math.round(raw));
  const s = String(raw).trim();
  if (!s) return s;
  // Range-like ("90-150", "70–110", "90 to 150") → keep verbatim
  if (/[-–]\d/.test(s) || /\s(to|до)\s/i.test(s)) return s;
  const cleaned = s.replace(",", ".").replace(/[^\d.]/g, "");
  const n = Number(cleaned);
  return cleaned && Number.isFinite(n) ? String(Math.round(n)) : s;
}

/** Pull the Ah figure out of a battery string like "72V 120Ah (Li-ion, съёмная)". */
function extractAh(raw: string | number): string | null {
  const s = typeof raw === "number" ? String(raw) : raw;
  const m = s.match(/(\d+(?:[.,]\d+)?)\s*[AaАа]\s*[HhЧч]/);
  if (!m) return null;
  const ah = Number(m[1].replace(",", "."));
  return Number.isFinite(ah) ? `${Math.round(ah)} А·ч` : null;
}

function pickChip(rawSpecs: Record<string, unknown>, def: SpecChipDef): { icon: string; text: string } | null {
  for (const key of def.keys) {
    if (!(key in rawSpecs)) continue;
    const v = rawSpecs[key];
    if (v === undefined || v === null || v === "") continue;
    if (typeof v === "object") continue; // skip nested (battery_options, etc.)
    const s = typeof v === "string" ? v.trim() : String(v);
    if (!s) continue;
    if (def.extract) {
      const extracted = def.extract(s);
      if (extracted) return { icon: def.icon, text: extracted };
      continue; // extraction failed → try next key
    }
    return { icon: def.icon, text: def.format(s) };
  }
  return null;
}

// Electric: power → range → battery, with top speed / charge time as fillers.
const ELECTRIC_CHIP_DEFS: SpecChipDef[] = [
  { keys: ["power_kw", "motor_nominal_kw", "motor_kw", "motor_peak_kw"], icon: "", format: (v) => `${formatSpecNum(v)} кВт` },
  { keys: ["power_w"], icon: "", format: (v) => `${Math.round((Number(String(v).replace(/[^\d.]/g, "")) || 0) / 1000)} кВт` },
  { keys: ["range_km", "max_range_km"], icon: "", format: (v) => `${formatSpecNum(v)} км` },
  { keys: ["battery", "battery_capacity", "battery_capacity_kwh"], icon: "", format: (v) => String(v), extract: extractAh },
  { keys: ["top_speed_kmh", "max_speed_kmh"], icon: "", format: (v) => `${formatSpecNum(v)} км/ч` },
  { keys: ["charge_time_h", "charging_time_h"], icon: "", format: (v) => `${formatSpecNum(v)} ч` },
];

// Gas/ICE: power → displacement → top speed, with torque as filler.
const GAS_CHIP_DEFS: SpecChipDef[] = [
  { keys: ["power_hp", "horsepower", "hp", "bike_power_hp"], icon: "", format: (v) => `${formatSpecNum(v)} л.с.` },
  { keys: ["engine_cc", "bike_engine_cc", "displacement_cc", "cc"], icon: "", format: (v) => `${formatSpecNum(v)} см³` },
  { keys: ["top_speed_kmh", "max_speed_kmh"], icon: "", format: (v) => `${formatSpecNum(v)} км/ч` },
  { keys: ["torque_nm"], icon: "", format: (v) => `${formatSpecNum(v)} Н·м` },
];

function buildChipsFromDefs(rawSpecs: Record<string, unknown>, defs: SpecChipDef[]): Array<{ icon: string; text: string }> {
  const chips: Array<{ icon: string; text: string }> = [];
  for (const def of defs) {
    if (chips.length >= 3) break;
    const chip = pickChip(rawSpecs, def);
    // Skip if extraction failed, OR if an earlier def already produced the
    // same text (e.g. a bike exposes BOTH power_kw=3 and power_w=3000, which
    // both render as "3 кВт" — keep only the first).
    if (chip && !chips.some((c) => c.text === chip.text)) chips.push(chip);
  }
  return chips;
}

// task247: sale-mode stock state. IRBIS sale rows carry specs.availability
// («В наличии» / «Под заказ» / «Распродан»). The rental availability signal
// («Свободен сегодня» / «занят») is meaningless on a buy card, so the pill,
// the year chip and the sold-out overlay key off these helpers instead.
type SaleStock = { label: string; tone: "in" | "order" | "out" };

function getSaleStock(item: CatalogItemVM): SaleStock | null {
  if (!hasSalePrice(item)) return null;
  const rs = item.rawSpecs as Record<string, unknown> | undefined;
  const raw = String(rs?.availability ?? "").trim().toLowerCase();
  if (!raw) return null;
  if (raw.includes("распродан") || raw.includes("продано") || raw.includes("нет в наличии")) {
    return { label: "Распродан", tone: "out" };
  }
  if (raw.includes("под заказ") || raw.includes("предзаказ") || raw.includes("производ")) {
    return { label: "Под заказ", tone: "order" };
  }
  if (raw.includes("в наличии")) return { label: "В наличии", tone: "in" };
  return { label: String(rs?.availability).trim(), tone: "order" };
}

function getSaleYear(item: CatalogItemVM): string | null {
  const rs = item.rawSpecs as Record<string, unknown> | undefined;
  const year = Number(rs?.year);
  return Number.isFinite(year) && year > 2000 ? String(year) : null;
}

function getVisibleSpecChips(item: CatalogItemVM): Array<{ icon: string; text: string }> {
  // 2027-01-02 (boss: desinfection service cards showed huge balloons): a chip
  // is "power → 3 кВт", never a sentence. Whatever the data pipeline emits,
  // drop anything longer than MAX_CHIP_CHARS — paragraph-shaped values are
  // descriptions (details/preparation/summary) and must stay in the modal.
  const MAX_CHIP_CHARS = 48;
  const saneChips = (chips: Array<{ icon: string; text: string }>) =>
    chips.filter((chip) => chip.text.length <= MAX_CHIP_CHARS);

  type ItemWithSpecs = CatalogItemVM & {
    specs?: Array<{ key?: string; label?: string; value?: string; icon?: string }>;
    rawSpecs?: Record<string, unknown>;
    specChips?: Array<{ icon: string; text: string }>;
    subtitle?: string;
    category?: string;
    type?: string;
  };

  const withSpecs = item as ItemWithSpecs;

  // 1. Pre-formatted specChips (explicit override from the data pipeline)
  if (Array.isArray(withSpecs.specChips) && withSpecs.specChips.length > 0) {
    return saneChips(withSpecs.specChips.slice(0, 3));
  }

  const rawSpecs =
    withSpecs.rawSpecs && typeof withSpecs.rawSpecs === "object"
      ? (withSpecs.rawSpecs as Record<string, unknown>)
      : {};

  // Equipment spec labels in Russian (for catalog cards)
  const EQUIPMENT_SPEC_LABELS: Record<string, string> = {
    size: "Размер",
    sizes: "Размеры",
    material: "Материал",
    materials: "Материалы",
    badge: "Особенность",
    features: "Особенности",
    safety: "Сертификация",
    category: "Категория",
    color: "Цвет",
    colors: "Цвета",
    weight: "Вес",
    brand: "Бренд",
  };

  // Get Russian label from spec_labels in rawSpecs
  const getRussianLabel = (key: string): string => {
    const specLabels = (rawSpecs.spec_labels as Record<string, string> | undefined);
    return specLabels?.[key] || EQUIPMENT_SPEC_LABELS[key] || key;
  };

  // 2. Equipment items: show size as highlighted spec
  if (withSpecs.type === "equipment" || rawSpecs.category) {
    const chips: Array<{ icon: string; text: string }> = [];

    // Size is the most important spec for equipment
    if (Array.isArray(rawSpecs.sizes) && rawSpecs.sizes.length > 0) {
      const sizes = rawSpecs.sizes as string[];
      chips.push({ icon: "", text: sizes.slice(0, 3).join(" / ") });
    }

    // Show badge if available (use Russian label)
    if (typeof rawSpecs.badge === "string" && rawSpecs.badge) {
      const badgeLabel = getRussianLabel("badge");
      chips.push({ icon: "", text: `${badgeLabel}: ${rawSpecs.badge as string}` });
    }

    // Show material if available (use Russian label)
    if (typeof rawSpecs.materials === "string" && rawSpecs.materials) {
      const materialLabel = getRussianLabel("materials");
      chips.push({ icon: "", text: rawSpecs.materials as string });
    }

    // Fallback to features array if we don't have 3 chips yet
    if (chips.length < 3 && Array.isArray(rawSpecs.features) && rawSpecs.features.length > 0) {
      const features = rawSpecs.features as string[];
      chips.push(...features.slice(0, 3 - chips.length).map(f => ({ icon: "", text: f })));
    }

    return saneChips(chips.slice(0, 3));
  }

  // 3. Propulsion-aware deliberate picks for bikes (power / range-or-cc / battery-or-speed)
  if (Object.keys(rawSpecs).length > 0) {
    const propulsion = getCatalogPropulsionSegment({
      title: item.title,
      subtitle: withSpecs.subtitle,
      description: item.description,
      category: withSpecs.category,
      rawSpecs,
    });
    const defs = propulsion === "gas" ? GAS_CHIP_DEFS : ELECTRIC_CHIP_DEFS;
    const chips = buildChipsFromDefs(rawSpecs, defs);
    if (chips.length > 0) return saneChips(chips);
  }

  // 4. Last-resort fallback: structured specs array (label/value pairs)
  if (Array.isArray(withSpecs.specs) && withSpecs.specs.length > 0) {
    return saneChips(
      withSpecs.specs
        .filter((s) => s.value || s.label)
        .slice(0, 3)
        .map((s) => ({
          icon: ("icon" in s && typeof s.icon === "string") ? s.icon : specIconForKey(s.label ?? ""),
          text: s.value ?? s.label ?? "",
        })),
    );
  }

  return [];
}

// ──────────────────────────────────────────────────────────────────────────────────
// 2026-09-11: combo / collective offers get a special FULL-WIDTH card.
// «Bonus task: on main catalog page, in equipment tab please create special
// "full screen width" card style for special combo/collective offers/items;
// for example image will contain "bunch of helmets" picture (we already have
// meta helmet in supabase, lets show it in this special card)».
//
// Detection (data-driven, fallbacks kept):
//   1. Explicit flag in specs: combo_offer: true / collective_offer: true.
//   2. Fallback — collective stock: equipment item stocked in MULTIPLE units
//      (specs.quantity / available_quantity > 1). One card sells the whole
//      pool (e.g. the-meta-helmet: 20 helmets, all sizes & colors).
// ──────────────────────────────────────────────────────────────────────────────────

function isComboOfferItem(item: CatalogItemVM): boolean {
  const rs = (item.rawSpecs ?? {}) as Record<string, unknown>;
  if (rs.combo_offer === true || rs.collective_offer === true) return true;
  if (item.type !== "equipment" && rs.category !== "helmet") {
    // Non-equipment items need the explicit flag — no heuristics for bikes.
    return false;
  }
  const qtyCandidates = [rs.quantity, rs.available_quantity];
  const qty = qtyCandidates.find(
    (v) => typeof v === "number" && Number.isFinite(v),
  ) as number | undefined;
  return typeof qty === "number" && qty > 1;
}

/**
 * task 141 iter4 — photo-area part of the full-card hover highlight (PC only).
 * History: the original complaint was «highlight looks like 30% narrower then
 * needed» (task 139) — iter3 (task 140) added a 20% tint that is practically
 * invisible on the dark studio photos (boss kept reading the highlight as
 * «less then whole card»), so the wash is now 30% and the blend gradient is
 * taller (h-28) and stronger (80%): the photo clearly lights up and melts
 * into the solid accent strip below.
 * The BASE layer of the highlight is the article's own background — see
 * catalogCardVariantStyles (task 141 iter4): globals.css flips
 * --card-base-bg to var(--catalog-accent,#d99a00) on [data-catalog-item]:hover, so
 * the accent covers the whole border-box no matter what inner elements do.
 * md: gate keeps touch hover-lock from stranding a tint on phones. The
 * keyboard/TV focus outline (interactionCardFocusStyle) is a separate
 * mechanism and stays.
 *
 * task 144 iter5 — boss: «inactive state — add gradient to bottom of picture,
 * so it kinda merges into bg of card title; hover state — gradient should
 * change color to highlighted color». The bottom blend is a TWO-part stack:
 *   1. whole-photo accent wash (30%) — hover only, unchanged from iter4;
 *   2. MELT gradient (.catalog-melt, see globals.css) — ALWAYS on: the photo
 *      sinks into the strip below, its bottom edge exactly the strip color.
 *
 * task 144 iter6 — boss: «slight delay in transition of color of the card
 * and gradient over picture — the card part kinda lags a millisecond
 * revealing seam between picture and description bloc». The iter5 cross-fade
 * (base gradient fading OUT under accent fading IN) showed the PHOTO through
 * both semi-transparent layers mid-transition, and the info strip blended on
 * a different curve — a brief dark seam at the picture/strip boundary.
 * Fix: ONE gradient element whose COLOR interpolates via @property
 * (--catalog-melt-color: card-bg → accent, 300ms same easing as the strip's
 * transition-colors) — no cross-fade, no photo bleed-through; the strip side
 * now transitions bg-card → accent directly (same curve), so the melt bottom
 * edge and the strip are the SAME mix at every frame. End states unchanged:
 * idle melts into card-bg, hover bottom pixel = pure accent strip.
 * Height h-32: a tall fade reads as «melts», not «stripe».
 */
function CatalogHoverWash() {
  return (
    <>
      {/* task195: wash no longer md-gated — on touch the tap must paint the
          photo tint too (the old md:block left the wash invisible on phones
          while the text/CTA flips fired → half-highlighted card). */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[var(--catalog-accent,#d99a00)] opacity-0 transition-opacity duration-300 group-hover:opacity-30" />
      <div aria-hidden className="catalog-melt pointer-events-none absolute inset-x-0 bottom-0 h-32" />
    </>
  );
}

function ComboOfferCard({
  item,
  crew,
  displayMode,
  onOpen,
  focused,
  focusStyle,
}: {
  item: CatalogItemVM;
  crew: FranchizeCrewVM;
  displayMode: string;
  onOpen: () => void;
  focused: boolean;
  focusStyle: React.CSSProperties;
}) {
  const rs = (item.rawSpecs ?? {}) as Record<string, unknown>;
  const sizes = Array.isArray(rs.sizes) ? (rs.sizes as string[]) : [];
  const colors = Array.isArray(rs.colors) ? (rs.colors as string[]) : [];
  const features = Array.isArray(rs.features) ? (rs.features as string[]) : [];
  const qtyCandidates = [rs.quantity, rs.available_quantity];
  const stockQty = qtyCandidates.find(
    (v) => typeof v === "number" && Number.isFinite(v) && (v as number) > 0,
  ) as number | undefined;
  const ctaLabel = displayMode === "service" ? "Выбрать" : displayMode === "sale" ? "Купить" : "Забронировать";

  return (
    <article
      key={item.id}
      data-catalog-item="true"
      data-combo-offer="true"
      className="group col-span-full overflow-hidden rounded-2xl border border-[var(--catalog-border,#24262e)] transition-colors duration-300 hover:!border-[var(--catalog-accent,#d99a00)]"
      style={{
        ...catalogCardVariantStyles(crew.theme, crewPaletteSeed(item.id)),
        // task 139 iter2: focus frame on the ARTICLE (outline, negative
        // offset) — the button-level box-shadow ring was clipped by the
        // article's overflow-hidden (invisible on PC, sliver-leak on TV).
        ...(focused ? focusStyle : {}),
      }}
    >
      <button
        type="button"
        aria-label={`Открыть комбо-предложение ${item.title}: ${item.rentPriceLabel}`}
        data-catalog-item-button="true"
        onClick={onOpen}
        className="flex w-full flex-col text-left sm:flex-row"
      >
        {/* Image — horizontal layout on ≥sm: left pane, full-bleed on mobile */}
        <div className="relative w-full shrink-0 aspect-[16/9] sm:aspect-auto sm:w-2/5 sm:min-h-[15rem] lg:min-h-[17rem]">
          {item.imageUrl ? (
            <Image
              src={localImageSrc(item.imageUrl)}
              alt={item.title}
              fill
              sizes="(max-width: 639px) 100vw, 40vw"
              className="object-cover"
              onError={handleImageError(item.imageUrl)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[var(--catalog-card-bg,#111217)] text-xs" style={{ color: "var(--catalog-muted,#a7abb4)" }}>
              Фото загружается
            </div>
          )}
          <CatalogHoverWash />
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[var(--catalog-accent,#d99a00)] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.08em] text-[var(--catalog-accent-contrast,#16130a)] shadow-sm">
            <Layers className="h-3 w-3" aria-hidden />
            Комбо · коллекция
          </span>
          {typeof stockQty === "number" && (
            <span className="absolute right-2 top-2 inline-flex items-center rounded-full catalog-avail-pill px-2 py-0.5 text-[9px] font-semibold text-[var(--catalog-text,#f2f2f3)] backdrop-blur-sm">
              {stockQty} шт. в наличии
            </span>
          )}
        </div>

        {/* Info + CTA — task 141 iter4: NO bg here; the hover accent comes
            from the article's own background (globals.css --card-base-bg
            flip), so the fill hugs the card silhouette edge-to-edge and no
            inner element can leave an unpainted sliver. */}
        <div className="flex flex-1 flex-col p-4">
          <h3 className="text-base font-bold leading-6 text-[var(--catalog-text,#f2f2f3)] transition-colors duration-300 group-hover:text-[var(--catalog-accent-contrast,#16130a)]">
            {item.title}
          </h3>
          {item.description && (
            <p className="mt-1 line-clamp-2 text-xs leading-5 opacity-70" style={{ color: "var(--catalog-muted,#a7abb4)" }}>
              {item.description}
            </p>
          )}

          {/* Collective chips: sizes + colors + features — the whole pool in one card */}
          {(sizes.length > 0 || colors.length > 0 || features.length > 0) && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {sizes.length > 0 && (
                <span className="inline-flex items-center rounded-lg border border-[var(--catalog-accent,#d99a00)]/40 px-2 py-0.5 text-[10px] font-bold text-[var(--catalog-accent,#d99a00)]">
                  {sizes.join(" · ")}
                </span>
              )}
              {colors.map((c) => (
                <span key={c} className="rounded-lg bg-[var(--catalog-card-bg,#111217)] px-2 py-0.5 text-[10px] font-medium text-[var(--catalog-text,#f2f2f3)]">
                  {c}
                </span>
              ))}
              {features.slice(0, 2).map((f) => (
                <span key={f} className="rounded-lg bg-[var(--catalog-card-bg,#111217)] px-2 py-0.5 text-[10px] font-medium text-[var(--catalog-text,#f2f2f3)]">
                  {f}
                </span>
              ))}
            </div>
          )}

          <div className="mt-auto flex items-end justify-between gap-3 pt-3">
            <p className="text-lg font-bold text-[var(--catalog-accent,#d99a00)] transition-colors duration-300 group-hover:text-[var(--catalog-accent-contrast,#16130a)]">
              {item.rentPriceLabel}
            </p>
            <span className="inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-[var(--catalog-accent,#d99a00)] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.04em] text-[var(--catalog-accent,#d99a00)] transition-colors duration-300 group-hover:bg-[var(--catalog-accent,#d99a00)] group-hover:text-[var(--catalog-accent-contrast,#16130a)] active:scale-95">
              {ctaLabel}
            </span>
          </div>
        </div>
      </button>
    </article>
  );
}

/** Deterministic seed for the shared card variant styles. */
function crewPaletteSeed(id: string): number {
  return id.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
}

// ──────────────────────────────────────────────────────────────────────────────────

function CatalogCardSkeleton({ index }: { index: number }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-[var(--catalog-border,#24262e)] bg-[var(--catalog-card-bg,#111217)]" aria-hidden="true">
      <div className="relative aspect-[9/16] overflow-hidden bg-[var(--catalog-card-bg,#111217)]">
        <div
          className="absolute inset-y-0 w-1/2 animate-shimmer bg-gradient-to-r from-transparent via-white/15 to-transparent"
          style={{ animationDelay: `${index * 120}ms` }}
        />
      </div>
      <div className="space-y-3 p-3">
        <div className="h-4 w-2/3 rounded-full bg-[var(--catalog-muted,#a7abb4)]/25" />
        <div className="h-3 w-full rounded-full bg-[var(--catalog-muted,#a7abb4)]/20" />
        <div className="h-3 w-4/5 rounded-full bg-[var(--catalog-muted,#a7abb4)]/20" />
        <div className="h-10 rounded-xl border-2 border-[var(--catalog-accent,#d99a00)]/30 bg-[var(--catalog-accent,#d99a00)]/10" />
      </div>
    </article>
  );
}

export function CatalogClient({ crew, slug, items, mode = "rental", ctaPolicy }: CatalogClientProps) {
  // Apply franchize theme CSS variables
  useFranchizeTheme(crew.theme);

  const palette = useResolvedPalette(crew.theme);
  const surface = crewPaletteForSurface(crew.theme);
  const accentColor = palette.accentMain;
  // (owner request 2026-12-16): no text glow on card price/title — plain accent text
  // reads cleaner; getContrastingGlowStyle stays in theme.ts for other callers.
  const [selectedItem, setSelectedItem] = useState<CatalogItemVM | null>(null);
  // ── Fullscreen «added to cart» flash (2026-10-04, owner): every add from
  // the bike card pops a full-screen confirmation — no silent adds.
  // `at` re-keys the overlay so back-to-back adds retrigger the animation.
  const [cartFlash, setCartFlash] = useState<{ label: string; kind: "cart" | "testdrive"; at: number } | null>(null);
  const { addItem } = useFranchizeCart(crew.slug || slug);
  // 2026-10-25 (owner): the rental window defaults — start/end time = NEAREST
  // full hour (now rounded up), not a hardcoded 10:00. Lazy initializer so
  // todayISO()/nearestHourHhMm() are computed once, and start === end keeps
  // the existing «same datetime = 1 day minimum» pricing semantics.
  const [selectedOptions, setSelectedOptions] = useState(() => {
    const defaultHhMm = nearestHourHhMm();
    return { package: "Базовый", duration: "1 день", perk: "Стандарт", auction: "Без аукциона", rentStartDate: todayISO(), rentEndDate: todayISO(), rentStartTime: defaultHhMm, rentEndTime: defaultHhMm };
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchCtaFocused, setSearchCtaFocused] = useState(false);
  const [clearFocused, setClearFocused] = useState(false);
  const [focusedItemId, setFocusedItemId] = useState<string | null>(null);
  const [quickFilter, setQuickFilter] = useState<QuickFilterKey>("all");
  // «Зимнее Хранение» offer — config-driven (admin/crewowner config via
  // crew.storage, legacy vip-bike fallback when the metadata block is absent).
  // Pill in the filter row opens the modal.
  const [winterStorageOpen, setWinterStorageOpen] = useState(false);
  const storageConfig = crew.storage;
  const showWinterStoragePill = storageConfig?.enabled ?? (resolvedSlug === "vip-bike" || slug === "vip-bike");
  const [campaignIndex, setCampaignIndex] = useState(0);
  const [carouselActiveByCategory, setCarouselActiveByCategory] = useState<Record<string, number>>({});
  const [carouselParallaxByItem, setCarouselParallaxByItem] = useState<Record<string, { x: number; y: number }>>({});
  const [carouselLoadedByItem, setCarouselLoadedByItem] = useState<Record<string, true>>({});
  const searchParams = useSearchParams();
  const { displayMode, isTransitioning } = useDisplayMode();
  const { user, dbUser } = useAppContext();
  const lastQueryViewedVehicleRef = useRef<string>("");
  const catalogGoalSentRef = useRef(false);
  const recordRentIntentRef = useRef<
    (item: CatalogItemVM, stage: "viewed" | "configured", metadata?: Record<string, unknown>) => Promise<unknown>
  >();
  const resolvedSlug = crew.slug || slug;
  const paidRentalSegment = parseVipBikeRentalSegment(
    searchParams.get("propulsion"),
  );
  const requestedMode = searchParams.get("mode");
  const isVipBikeRental =
    resolvedSlug === "vip-bike" && displayMode === "rent";
  const isVipBikeRentalTracking =
    isVipBikeRental && (requestedMode === null || requestedMode === "rent");
  const displayItems = useMemo(
    () =>
      displayMode === "events"
        ? items.filter(isPublishedEvent)
        : isVipBikeRental
          ? buildVipBikeRentalCatalog(items, paidRentalSegment)
          : items,
    [displayMode, isVipBikeRental, items, paidRentalSegment],
  );
  const showFloatingCart = SHOW_CART && (ctaPolicy ? shouldShowFloatingCart(ctaPolicy, { cartRelevant: true }) : true);
  const carouselRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const promoModules = useMemo(() => {
    const now = Date.now();
    const parseDate = (value: string) => {
      if (!value) return Number.NaN;
      const ts = Date.parse(value);
      return Number.isNaN(ts) ? Number.NaN : ts;
    };

    const campaignPool = [
      ...(crew.catalog.promoBanners ?? []).map((item, index) => ({
        id: `${item.id}-${index}` ,
        title: item.title,
        subtitle: item.subtitle,
        href: item.href,
        imageUrl: item.imageUrl,
        badge: item.code || "Промо",
        priority: item.priority ?? 50,
        activeFrom: item.activeFrom ?? "",
        activeTo: item.activeTo ?? "",
        ctaLabel: item.ctaLabel || "Открыть",
      })),
      ...(crew.catalog.adCards ?? []).map((item, index) => ({
        id: `${item.id}-${index}` ,
        title: item.title,
        subtitle: item.subtitle,
        href: item.href,
        imageUrl: item.imageUrl,
        badge: item.badge || "Анонс",
        priority: item.priority ?? 40,
        activeFrom: item.activeFrom ?? "",
        activeTo: item.activeTo ?? "",
        ctaLabel: item.ctaLabel || "Подробнее",
      })),
    ];

    const activeCampaigns = campaignPool
      .filter((item) => item.title.trim().length > 0)
      .filter((item) => {
        const fromTs = parseDate(item.activeFrom);
        const toTs = parseDate(item.activeTo);
        const afterFrom = Number.isNaN(fromTs) ? true : now >= fromTs;
        const beforeTo = Number.isNaN(toTs) ? true : now <= toTs;
        return afterFrom && beforeTo;
      })
      .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));

    if (activeCampaigns.length > 0) {
      return activeCampaigns.slice(0, 5).map((item) => ({
        ...item,
        title: item.title.length > 84 ? `${item.title.slice(0, 81)}...` : item.title,
        href: item.href?.trim() || `/franchize/${crew.slug || slug}#catalog-sections`,
      }));
    }

    return crew.catalog.tickerItems.slice(0, 3).map((item, index) => ({
      id: `${item.id}-${index}`,
      title: item.text,
      subtitle: "",
      href: item.href?.trim() || `/franchize/${crew.slug || slug}#catalog-sections`,
      imageUrl: "",
      badge: "Промо",
      priority: 0,
      activeFrom: "",
      activeTo: "",
      ctaLabel: "Открыть",
    }));
  }, [crew.catalog.adCards, crew.catalog.promoBanners, crew.catalog.tickerItems, crew.slug, slug]);

  useEffect(() => {
    if (promoModules.length <= 3) {
      setCampaignIndex(0);
      return;
    }

    const timer = window.setInterval(() => {
      setCampaignIndex((prev) => (prev + 1) % promoModules.length);
    }, 4500);

    return () => window.clearInterval(timer);
  }, [promoModules]);

  const visiblePromoModules = useMemo(() => {
    if (promoModules.length <= 3) return promoModules;
    const windowed = [];
    for (let i = 0; i < 3; i += 1) {
      windowed.push(promoModules[(campaignIndex + i) % promoModules.length]);
    }
    return windowed;
  }, [campaignIndex, promoModules]);

  const auctionTickOptions = useMemo(() => {
    const fromCampaigns = promoModules
      .map((module) => module.badge?.trim() || module.title?.trim())
      .filter((value): value is string => Boolean(value && value.length > 0));

    return ["Без аукциона", ...Array.from(new Set(fromCampaigns)).slice(0, 6)];
  }, [promoModules]);

  const promoGradientByIndex = (index: number) => {
    const isLight = crew.theme.mode.toLowerCase().includes("light");
    const accentMain = palette.accentMain;
    const gradients = isLight
      ? [
          `linear-gradient(130deg, ${accentMain}E0, #FF7F50D0)`,
          `linear-gradient(130deg, #8B5CF6D9, ${accentMain}D8)`,
          `linear-gradient(130deg, #F59E0BD1, #EF4444CC)`,
        ]
      : [
          `linear-gradient(130deg, ${accentMain}E0, #FF7F50D0)`,
          `linear-gradient(130deg, #8B5CF6D9, ${accentMain}D8)`,
          `linear-gradient(130deg, #22C55ED1, #06B6D4CC)`,
        ];

    return gradients[index % gradients.length];
  };

  const orderedCategories = useMemo(
    () =>
      Array.from(
        new Set(displayItems.map((item) => item.category).filter(Boolean)),
      ),
    [displayItems],
  );

  const matchesQuickFilter = (item: CatalogItemVM, filter: QuickFilterKey) => {
    // Equipment category filters - use equipmentOnly flag for cleaner domain separation
    const filterDef = QUICK_FILTERS.find(f => f.key === filter);
    if (filterDef?.equipmentOnly) {
      const rs = item.rawSpecs as Record<string, unknown> | undefined;
      return rs?.category === filter;
    }

    // Bike filters
    if (filter === "budget") {
      return item.pricePerDay <= 8000;
    }
    if (filter === "premium") {
      return item.pricePerDay >= 10000;
    }
    if (filter === "newbie") {
      return getItemAccessTier(item) === "entry";
    }
    if (filter === "topRated") {
      return item.reviewSummary.count > 0 && item.reviewSummary.average >= 4.5;
    }
    if (filter === "entry" || filter === "mid" || filter === "pro") {
      return getItemAccessTier(item) === filter;
    }
    return true;
  };

  const filteredItems = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return displayItems.filter((item) => {
      const matchesSearch = !query || [item.title, item.subtitle, item.description, item.category].join(" ").toLowerCase().includes(query);
      if (!matchesSearch) return false;
      return displayMode === "events" || matchesQuickFilter(item, displayMode === "service" ? "all" : quickFilter);
    });
  }, [displayItems, quickFilter, searchQuery, displayMode]);

  const quickFilterCounts = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    const searchFiltered = displayItems.filter((item) => !query || [item.title, item.subtitle, item.description, item.category].join(" ").toLowerCase().includes(query));
    // Also respect header filter (rent vs sale mode)
    const modeFiltered = searchFiltered.filter(item => {
      if (displayMode === "rent") return hasRentPrice(item);
      if (displayMode === "sale") return hasSalePrice(item);
      if (displayMode === "service") return hasServicePrice(item);
      if (displayMode === "equipment") return hasEquipmentPrice(item);
      return true;
    });
    return QUICK_FILTERS.reduce<Record<QuickFilterKey, number>>(
      (acc, filter) => {
        acc[filter.key] = modeFiltered.filter((item) => matchesQuickFilter(item, filter.key)).length;
        return acc;
      },
      { all: 0, budget: 0, premium: 0, newbie: 0, topRated: 0, entry: 0, mid: 0, pro: 0, helmet: 0, jacket: 0, pants: 0, gloves: 0, boots: 0, security: 0, electronics: 0 },
    );
  }, [displayItems, searchQuery, displayMode]);

  // Equipment category labels in Russian
  const EQUIPMENT_CATEGORY_LABELS: Record<string, string> = {
    helmet: "Шлемы",
    jacket: "Куртки",
    pants: "Штаны",
    gloves: "Перчатки",
    boots: "Боты",
    security: "Безопасность",
    electronics: "Электроника",
    suit: "Комбинезоны",
  };

  // Equipment spec labels in Russian (for catalog cards)
  const EQUIPMENT_SPEC_LABELS: Record<string, string> = {
    size: "Размер",
    sizes: "Размеры",
    material: "Материал",
    materials: "Материалы",
    badge: "Особенность",
    features: "Особенности",
    safety: "Сертификация",
    category: "Категория",
    color: "Цвет",
    colors: "Цвета",
    weight: "Вес",
    brand: "Бренд",
  };

  const itemsByCategory = useMemo(() => {
    const sortedFilteredItems = quickFilter === "topRated"
      ? [...filteredItems].sort((a, b) => (b.reviewSummary.average - a.reviewSummary.average) || (b.reviewSummary.count - a.reviewSummary.count))
      : filteredItems;

    // Filter by display mode (rent vs sale)
    const displayFiltered = sortedFilteredItems.filter(item => {
      if (displayMode === "rent") return hasRentPrice(item);
      if (displayMode === "sale") return hasSalePrice(item);
      if (displayMode === "service") return hasServicePrice(item);
      if (displayMode === "equipment") return hasEquipmentPrice(item);
      return true;
    });

    // Group equipment items by category with Russian labels
    const isEquipmentMode = displayMode === "equipment";
    const grouped = orderedCategories
      .map((category) => {
        const categoryItems = displayFiltered.filter((item) => item.category === category);
        // For equipment, use Russian label as title
        const title = isEquipmentMode && categoryItems.length > 0
          ? (EQUIPMENT_CATEGORY_LABELS[category] || category)
          : "";
        return {
          category,
          title,
          items: categoryItems,
        };
      })
      .filter((group) => group.items.length > 0);

    const saleGroup = displayFiltered.filter((item) => item.saleAvailable);
    const saleCategory = mode === "electro" ? "Электроэндуро в продаже" : "В продаже";
    const baseGroups = grouped.filter((group) => group.category !== saleCategory);
    const normalized = sortWbItemLast(baseGroups);
    if (saleGroup.length === 0) return normalized;
    return [{ category: saleCategory, title: "", items: saleGroup }, ...normalized];
  }, [filteredItems, mode, orderedCategories, quickFilter, displayMode]);

  // ── VIP Bike Categorization (VIP Bike Landing & Catalog Improvements) ──
  // Categorize bikes by type + sale status for vip-bike franchize
  // Sort: R7 first (client's wish), then by year (newer first), then by price
  const sortVipBikeItems = (items: CatalogItemVM[]) => {
    return [...items].sort((a, b) => {
      // R7 always first (client's explicit wish)
      const aIsR7 = a.id.toLowerCase().includes('r7') || a.title.toLowerCase().includes('r7');
      const bIsR7 = b.id.toLowerCase().includes('r7') || b.title.toLowerCase().includes('r7');
      if (aIsR7 && !bIsR7) return -1;
      if (!aIsR7 && bIsR7) return 1;

      // Then by year (newer first)
      const rsA = a.rawSpecs as Record<string, unknown> | undefined;
      const rsB = b.rawSpecs as Record<string, unknown> | undefined;
      const yearA = Number(rsA?.year) || 0;
      const yearB = Number(rsB?.year) || 0;
      if (yearA !== yearB) return yearB - yearA;

      // Then by price (expensive first)
      if (b.pricePerDay !== a.pricePerDay) return b.pricePerDay - a.pricePerDay;

      // Then by rating
      return (b.reviewSummary.average || 0) - (a.reviewSummary.average || 0);
    });
  };

  const categorizedItems = useMemo(() => {
    // First apply search + quickFilter (filteredItems has them), then split by display mode
    // FIX: was `items` — quickFilter/search had no effect on vip-bike crew
    const filtered = filteredItems.filter(item => {
      if (displayMode === "rent") return hasRentPrice(item);
      if (displayMode === "sale") return hasSalePrice(item);
      if (displayMode === "service") return hasServicePrice(item);
      if (displayMode === "equipment") return hasEquipmentPrice(item);
      return true;
    });

    // task247: buy view — split the gasoline iron into vehicle-class sections.
    // With snowmobiles + quads + pitbikes all for sale, a single «Бензин» dump
    // read as a mess; «Снегоходы / Квадроциклы / Мотоциклы» scans at a glance.
    if (displayMode === "sale") {
      const electric = filtered.filter(i =>
        (i.rawSpecs as Record<string, unknown> | undefined)?.type === "Electric"
      );
      const ice = filtered.filter(i =>
        (i.rawSpecs as Record<string, unknown> | undefined)?.type !== "Electric"
      );
      const vcOf = (i: CatalogItemVM) =>
        String((i.rawSpecs as Record<string, unknown> | undefined)?.vehicle_class ?? "");
      const snow = ice.filter(i => vcOf(i) === "snowmobile");
      const quadro = ice.filter(i => vcOf(i) === "quadro");
      const moto = ice.filter(i => vcOf(i) !== "snowmobile" && vcOf(i) !== "quadro");
      return [
        { category: "electric", title: "Электро", items: sortVipBikeItems(electric) },
        { category: "snowmobile", title: "Снегоходы", items: sortVipBikeItems(snow) },
        { category: "quadro", title: "Квадроциклы", items: sortVipBikeItems(quadro) },
        { category: "ice", title: "Мотоциклы", items: sortVipBikeItems(moto) },
      ].filter(g => g.items.length > 0);
    }

    const electric = filtered.filter(i =>
      (i.rawSpecs as Record<string, unknown> | undefined)?.type === "Electric"
    );
    const ice = filtered.filter(i =>
      (i.rawSpecs as Record<string, unknown> | undefined)?.type !== "Electric"
    );

    return [
      { category: "electric", title: "Электро", items: sortVipBikeItems(electric) },
      { category: "ice", title: "Бензин", items: sortVipBikeItems(ice) },
    ].filter(g => g.items.length > 0);
  }, [filteredItems, displayMode]);

  // Active groups for carousel rendering + IntersectionObserver
  // For vip-bike equipment mode: use itemsByCategory (actual item categories)
  // For vip-bike rent/sale/service: use categorizedItems (Electric/ICE)
  // For other crews: use itemsByCategory
  const activeGroupsForCarousel = useMemo(() => {
    const isVipBike = (slug === "vip-bike" || crew.slug === "vip-bike");
    const isEquipmentMode = displayMode === "equipment";
    return (isVipBike && !isEquipmentMode) ? categorizedItems : itemsByCategory;
  }, [slug, crew.slug, categorizedItems, itemsByCategory, displayMode]);

  const recordRentIntent = useCallback((item: CatalogItemVM, stage: "viewed" | "configured", metadata: Record<string, unknown> = {}) => {
    const isServiceItem = item.type === "service" || hasServicePrice(item);
    const strip = buildCatalogRentalStrip(item, crew);
    const attribution = getBrowserMarketingAttribution();
    if (stage === "configured" && isVipBikeRentalTracking) {
      reachVipBikeGoal(
        VIP_BIKE_METRIKA_GOALS.bikeConfigured,
        { bike_id: item.id, bike_title: item.title },
        attribution,
      );
    }
    return upsertFranchizeIntent({
      slug: resolvedSlug,
      bikeId: item.id,
      intentType: isServiceItem ? "service" : "rent",
      stage,
      sourceRoute: `/franchize/${resolvedSlug}`,
      contactChannel: "catalog_card",
      urgencyScore: stage === "configured" ? (isServiceItem ? 60 : 68) : 42,
      telegramUserId: user?.id ? String(user.id) : dbUser?.user_id ? String(dbUser.user_id) : undefined,
      phone: typeof (dbUser as { phone?: unknown } | null)?.phone === "string" ? (dbUser as { phone?: string } | null)?.phone : undefined,
      metadata: {
        itemTitle: item.title,
        availabilityStatus: item.availabilityStatus,
        availabilityLabel: strip.availabilityLabel,
        nearestStartWindow: strip.nearestStartWindow,
        pickupHint: strip.pickupHint,
        priceTeaser: strip.priceTeaser,
        attribution,
        ...metadata,
      },
    }).catch((error) => console.warn("rent intent tracking failed", error));
  }, [crew, dbUser, isVipBikeRentalTracking, resolvedSlug, user]);

  useEffect(() => {
    recordRentIntentRef.current = recordRentIntent;
  }, [recordRentIntent]);

  useEffect(() => {
    if (
      !isVipBikeRentalTracking ||
      catalogGoalSentRef.current ||
      displayItems.length === 0
    ) return;
    catalogGoalSentRef.current = true;
    const attribution = getBrowserMarketingAttribution();
    reachVipBikeGoal(
      VIP_BIKE_METRIKA_GOALS.catalogOpen,
      {
        slug: resolvedSlug,
        items_count: displayItems.length,
        propulsion: paidRentalSegment ?? "all",
      },
      attribution,
    );
  }, [displayItems.length, isVipBikeRentalTracking, paidRentalSegment, resolvedSlug]);

  const openItem = (item: CatalogItemVM) => {
    setSelectedItem(item);
    // Focus the modal's close button after it renders
    setTimeout(() => {
      const closeButton = document.querySelector('[data-modal-close="true"]') as HTMLElement;
      closeButton?.focus();
    }, 100);
    // FIX (iter10): include the rental-window keys in the defaults so the
    // cart line ALWAYS carries dates + times, even when the renter keeps the
    // modal defaults. Previously these keys were absent until the
    // user actively touched a picker — combined with the zod schema stripping
    // unknown keys server-side, "untouched" rentals silently fell back to
    // 10:00 stored as UTC (→ 13:00 MSK).
    // 2026-10-25 (owner): default time = nearest full hour (was 10:00).
    const defaultHhMm = nearestHourHhMm();
    const defaultOptions = {
      package: "Базовый",
      duration: "1 день",
      perk: "Стандарт",
      auction: auctionTickOptions[0] ?? "Без аукциона",
      rentStartDate: todayISO(),
      rentEndDate: todayISO(),
      rentStartTime: defaultHhMm,
      rentEndTime: defaultHhMm,
    };
    setSelectedOptions(defaultOptions);
    void recordRentIntent(item, "viewed", { trigger: "catalog_card", options: defaultOptions });
  };

  // Check for edit context from cart page
  useEffect(() => {
    // task166: guarded access — storage THROWS on cookie-blocked phones and
    // one throw in a mount effect kills the whole catalog hydration.
    const editContextStr = safeSessionStorage.getItem("franchize-edit-cart-line");
    if (!editContextStr) return;

    try {
      const editContext = JSON.parse(editContextStr);
      const item = displayItems.find((i) => i.id === editContext.itemId);
      if (!item) return;

      // Open modal with the item and pre-filled options
      // 2026-10-25 (owner): missing-time fallback = nearest full hour (was 10:00).
      const fallbackHhMm = nearestHourHhMm();
      setSelectedItem(item);
      setSelectedOptions({
        package: editContext.options.package ?? "Базовый",
        duration: editContext.options.duration ?? "1 день",
        perk: editContext.options.perk ?? "Стандарт",
        auction: editContext.options.auction ?? "Без аукциона",
        rentStartDate: editContext.options.rentStartDate ?? todayISO(),
        rentEndDate: editContext.options.rentEndDate ?? todayISO(),
        rentStartTime: editContext.options.rentStartTime ?? fallbackHhMm,
        rentEndTime: editContext.options.rentEndTime ?? fallbackHhMm,
      });

      // Clear the edit context
      safeSessionStorage.removeItem("franchize-edit-cart-line");
    } catch (error) {
      console.warn("Failed to parse edit context:", error);
      safeSessionStorage.removeItem("franchize-edit-cart-line");
    }
  }, [displayItems]);

  useEffect(() => {
    const focusedVehicle = (searchParams.get("vehicle") || "").trim().toLowerCase();
    if (!focusedVehicle) return;
    // Resolve event deep links from the full catalog, not the current mode-filtered
    // view: the mode provider hydrates independently and can briefly still be in rent.
    const target = items.find((item) => item.id.toLowerCase() === focusedVehicle && isPublishedEvent(item))
      ?? (resolvedSlug === "desinfection" ? items.find((item) => item.id.toLowerCase() === focusedVehicle && item.type === "service") : undefined)
      ?? displayItems.find((item) => item.id.toLowerCase() === focusedVehicle);
    if (target && lastQueryViewedVehicleRef.current !== target.id) {
      lastQueryViewedVehicleRef.current = target.id;
      setSelectedItem(target);
      // FIX (iter10): rental-window keys included (see openItem) so cart lines
      // always carry dates + times.
      // 2026-10-25 (owner): default time = nearest full hour (was 10:00).
      const defaultHhMm = nearestHourHhMm();
      const defaultOptions = {
        package: "Базовый",
        duration: "1 день",
        perk: "Стандарт",
        auction: auctionTickOptions[0] ?? "Без аукциона",
        rentStartDate: todayISO(),
        rentEndDate: todayISO(),
        rentStartTime: defaultHhMm,
        rentEndTime: defaultHhMm,
      };
      setSelectedOptions(defaultOptions);
      void recordRentIntentRef.current?.(target, "viewed", { trigger: "vehicle_query", options: defaultOptions });
    }
  }, [auctionTickOptions, displayItems, items, searchParams, resolvedSlug]);

  /**
   * Handle deep-link from Telegram bot (startapp state payload).
   *
   * When a bot (/doc, /buy, etc.) has already collected some user choices
   * (bike, dates, helmet, package), it encodes them in `startapp` and sends
   * a link. The redirect lands here with `?startappState=…` and companion
   * query params. We open the modal for the right bike and pre-fill the
   * already-known options so the user only needs to provide what's left
   * (e.g. personal info, payment).
   *
   * See: app/lib/startapp-state.ts for the encoding format.
   */
  useEffect(() => {
    const startappBikeId = (searchParams.get("startappBikeId") || "").trim();
    if (!startappBikeId) return;

    // Guard against re-triggering on every re-render — only run once per param set.
    if (lastQueryViewedVehicleRef.current === startappBikeId) return;

    const target = displayItems.find((item) => item.id === startappBikeId);
    if (!target) {
      logger.warn("[startapp-state] bike not found in catalog", { bikeId: startappBikeId });
      return;
    }

    lastQueryViewedVehicleRef.current = startappBikeId;
    setSelectedItem(target);

    // Build pre-filled options from the query params.
    const extrasParts: string[] = [];
    const helmetCount = searchParams.get("helmetCount");
    if (helmetCount && Number(helmetCount) > 0) extrasParts.push(`Шлем ×${helmetCount}`);
    if (searchParams.get("extrasGloves") === "true") extrasParts.push("Перчатки");
    if (searchParams.get("extrasNet") === "true") extrasParts.push("Сетка");
    if (searchParams.get("extrasBag") === "true") extrasParts.push("Сумка");
    if (searchParams.get("extrasJacket") === "true") extrasParts.push("Куртка");
    if (searchParams.get("extrasPants") === "true") extrasParts.push("Штаны");
    if (searchParams.get("extrasBoots") === "true") extrasParts.push("Боты");
    if (searchParams.get("extrasBackpack") === "true") extrasParts.push("Рюкзак");
    if (searchParams.get("extrasCharger") === "true") extrasParts.push("Зарядка");

    const extrasSelection: Record<string, number | boolean> = {};
    if (helmetCount && Number(helmetCount) > 0) extrasSelection.helmet = Number(helmetCount);
    if (searchParams.get("extrasGloves") === "true") extrasSelection.gloves = true;
    if (searchParams.get("extrasNet") === "true") extrasSelection.net = true;
    if (searchParams.get("extrasBag") === "true") extrasSelection.bag = true;
    if (searchParams.get("extrasJacket") === "true") extrasSelection.jacket = true;
    if (searchParams.get("extrasPants") === "true") extrasSelection.pants = true;
    if (searchParams.get("extrasBoots") === "true") extrasSelection.boots = true;
    if (searchParams.get("extrasBackpack") === "true") extrasSelection.backpack = true;
    if (searchParams.get("extrasCharger") === "true") extrasSelection.charger = true;

    const prefill: typeof selectedOptions & {
      rentStartTime?: string;
      rentEndTime?: string;
      extrasSelection?: Record<string, number | boolean>;
    } = {
      package: (searchParams.get("package") || "Базовый") as never,
      duration: "1 день",
      perk: (extrasParts.length > 0 ? extrasParts.join(", ") : (searchParams.get("perk") || "Стандарт")) as never,
      auction: auctionTickOptions[0] ?? "Без аукциона",
      // FIX (iter10): never leave the window keys empty — the cart line must
      // always carry dates + times so the rental row gets real MSK timestamps.
      rentStartDate: searchParams.get("startDate") || todayISO(),
      rentEndDate: searchParams.get("endDate") || todayISO(),
      // End falls back to the START value first — a URL with startTime but
      // no endTime must not produce end < start (nearest-hour would drift).
      rentStartTime: searchParams.get("startTime") || nearestHourHhMm(),
      rentEndTime: searchParams.get("endTime") || searchParams.get("startTime") || nearestHourHhMm(),
      extrasSelection: Object.keys(extrasSelection).length > 0 ? extrasSelection : undefined,
    };

    // Derive a duration label from the dates so the chip looks consistent.
    if (prefill.rentStartDate && prefill.rentEndDate) {
      const start = new Date(prefill.rentStartDate + "T00:00:00");
      const end = new Date(prefill.rentEndDate + "T00:00:00");
      const days = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1);
      if (days === 1) prefill.duration = "1 день";
      else if (days <= 3) prefill.duration = "3 дня";
      else if (days <= 7) prefill.duration = "7 дней";
      else if (days <= 14) prefill.duration = "2 недели";
      else prefill.duration = "1 месяц";
    }

    setSelectedOptions(prefill);
    void recordRentIntentRef.current?.(target, "viewed", {
      trigger: "startapp_state",
      options: prefill,
    });

    // Show a one-time banner in the modal explaining the deep-link.
    if (typeof window !== "undefined") {
      // task166: guarded write — private/cookie-blocked storage must not crash the effect.
      safeSessionStorage.setItem(
        "franchize-startapp-banner",
        JSON.stringify({
          ts: Date.now(),
          bikeId: startappBikeId,
          source: "telegram_bot",
        }),
      );
    }
  }, [auctionTickOptions, displayItems, searchParams]);

  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    const rafByCategory: Record<string, number | undefined> = {};
    const cleanupByCategory: Array<() => void> = [];

    activeGroupsForCarousel.forEach((group) => {
      if (group.items.length > 8) return;
      const root = carouselRefs.current[group.category || group.title || "section"];
      if (!root) return;
      const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-carousel-card='true']"));
      if (cards.length === 0) return;

      const groupKey = group.category || group.title || "section";

      const observer = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
          if (!visible) return;
          const nextIndex = Number((visible.target as HTMLElement).dataset.carouselIndex ?? "0");
          setCarouselActiveByCategory((prev) => (prev[groupKey] === nextIndex ? prev : { ...prev, [groupKey]: nextIndex }));
        },
        { root, threshold: [0.55, 0.75] },
      );

      cards.forEach((card) => observer.observe(card));
      observers.push(observer);

      const onScroll = () => {
        if (rafByCategory[groupKey]) {
          window.cancelAnimationFrame(rafByCategory[groupKey] as number);
        }
        rafByCategory[groupKey] = window.requestAnimationFrame(() => {
          const slotWidth = cards[0]?.offsetWidth || 1;
          const gap = 12; // gap-3 = 0.75rem = 12px
          const nextIndex = Math.round(root.scrollLeft / (slotWidth + gap));
          setCarouselActiveByCategory((prev) => (prev[groupKey] === nextIndex ? prev : { ...prev, [groupKey]: nextIndex }));
          rafByCategory[groupKey] = undefined;
        });
      };

      root.addEventListener("scroll", onScroll, { passive: true });
      cleanupByCategory.push(() => root.removeEventListener("scroll", onScroll));
    });

    return () => {
      observers.forEach((observer) => observer.disconnect());
      Object.values(rafByCategory).forEach((id) => {
        if (id) window.cancelAnimationFrame(id);
      });
      cleanupByCategory.forEach((cleanup) => cleanup());
    };
  }, [activeGroupsForCarousel]);

  return (
    <>
      <section
        className="relative mx-auto min-w-0 w-full max-w-7xl overflow-x-clip px-4 pb-6 pt-8 xl:max-w-[1440px] 2xl:max-w-[1800px]"
        id="catalog-sections"
        style={{
          ["--catalog-accent" as string]: crew.theme.isAuto ? "var(--franchize-accent-main,#d99a00)" : palette.accentMain,
          ["--catalog-accent-hover" as string]: crew.theme.isAuto ? "var(--franchize-accent-hover,#e2a812)" : palette.accentMainHover,
          ["--catalog-border" as string]: crew.theme.isAuto ? "var(--franchize-border-soft,#24262e)" : palette.borderSoft,
          ["--catalog-text" as string]: crew.theme.isAuto ? "var(--franchize-text-primary,#f2f2f3)" : palette.textPrimary,
          ["--catalog-muted" as string]: crew.theme.isAuto ? "var(--franchize-text-secondary,#a7abb4)" : palette.textSecondary,
          ["--catalog-card-bg" as string]: crew.theme.isAuto ? "var(--franchize-bg-card,#111217)" : palette.bgCard,
          ["--catalog-bg" as string]: crew.theme.isAuto ? "var(--franchize-bg-base,#0b0c10)" : palette.bgBase,
          ["--catalog-accent-contrast" as string]: readableTextOnColor(palette.accentMain),
          ["--catalog-accent-muted-contrast" as string]: withAlpha(readableTextOnColor(palette.accentMain), 0.7),
          ["--catalog-accent-subtle" as string]: crew.theme.isAuto
            ? "var(--franchize-accent-main,#d99a00)"
            : withAlpha(palette.accentMain, 0.12),
        }}
      >
        {!crew.isFound && (
          <p className="mb-4 rounded-xl border border-[var(--catalog-accent,#d99a00)] px-3 py-2 text-sm text-[var(--catalog-accent,#d99a00)]">
            Crew slug was not found. Rendering safe fallback shell.
          </p>
        )}

        {isVipBikeRental && paidRentalSegment && (
          <div
            className="mb-5 rounded-2xl border border-[var(--catalog-border,#24262e)] bg-[var(--catalog-card-bg,#111217)] p-4 sm:p-5"
            aria-labelledby="paid-rental-heading"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--catalog-accent,#d99a00)]">
              VIP Bike Rental
            </p>
            <h1
              id="paid-rental-heading"
              className="mt-1 text-2xl font-bold leading-tight text-[var(--catalog-text,#f2f2f3)] sm:text-3xl"
            >
              {paidRentalSegment === "electric"
                ? "Электромотоциклы в аренду в Нижнем Новгороде"
                : "Бензиновые мотоциклы в аренду в Нижнем Новгороде"}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--catalog-muted,#a7abb4)]">
              {paidRentalSegment === "electric"
                ? "Выбери модель и даты. Требования к категории зависят от модели — менеджер проверит их до подтверждения брони."
                : "Выбери модель и даты. Для аренды бензинового мотоцикла обязательна категория А."}
            </p>
          </div>
        )}

        {/* 2026-09-17: fixed 52px track (input h-full) — the absolute «Показать»/
            «Сброс» buttons stretch top-1..bottom-1 → 44px, exactly their min-h-11.
            Before, the 46px input left only 38px of stretch and min-h-11 anchored
            the button to top-1, pushing it ~2px out of the bottom → visibly
            off-center vertically. */}
        <div id="catalog-search" className="relative mb-5 h-[52px]" role="search" aria-label="Поиск по каталогу">
          <label htmlFor="catalog-search-input" className="sr-only">
            Поиск по каталогу
          </label>
          <input
            id="catalog-search-input"
            type="text"
            placeholder="Найдите по названию"
            autoComplete="off"
            aria-describedby="catalog-results-status"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            className="h-full w-full rounded-full border py-3 pl-5 pr-24 text-sm outline-none transition focus:border-transparent focus:ring-2 md:pr-36"
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            style={{
              boxShadow: `0 0 0 1px ${crew.theme.isAuto ? "var(--franchize-border-soft,#24262e)" : palette.borderSoft}`,
              borderColor: crew.theme.isAuto ? "var(--franchize-border-soft,#24262e)" : palette.borderSoft,
              backgroundColor: crew.theme.isAuto ? "var(--franchize-bg-card,#111217)" : `${palette.bgCard}99`,
              color: crew.theme.isAuto ? "var(--franchize-text-primary,#f2f2f3)" : palette.textPrimary,
              ...(searchFocused ? interactionRingStyle(crew.theme) : {}),
            }}
          />
          {searchQuery.trim().length > 0 && (
            <button
              type="button"
              aria-label="Очистить поиск по каталогу"
              onClick={() => setSearchQuery("")}
            className="absolute bottom-1 right-24 top-1 min-h-11 rounded-full px-3 text-xs font-medium transition active:scale-95"
              onFocus={() => setClearFocused(true)}
              onBlur={() => setClearFocused(false)}
              style={{
                backgroundColor: crew.theme.isAuto ? "var(--franchize-bg-base,#0b0c10)" : `${palette.bgBase}F0`,
                color: crew.theme.isAuto ? "var(--franchize-text-secondary,#a7abb4)" : palette.textSecondary,
                border: `1px solid ${crew.theme.isAuto ? "var(--franchize-border-soft,#24262e)" : palette.borderSoft}`,
                ...(clearFocused ? interactionRingStyle(crew.theme) : {}),
              }}
            >
              Сброс
            </button>
          )}
          <button
            type="button"
            aria-label="Перейти к первой найденной позиции"
            onClick={() => {
              const firstResult = document.querySelector("[data-catalog-item-button='true']") as HTMLButtonElement | null;
              firstResult?.scrollIntoView({ behavior: "smooth", block: "center" });
              firstResult?.focus({ preventScroll: true });
            }}
            className="absolute bottom-1 right-1 top-1 min-h-11 rounded-full px-5 text-sm font-semibold transition active:scale-95"
            onFocus={() => setSearchCtaFocused(true)}
            onBlur={() => setSearchCtaFocused(false)}
            style={{
              backgroundColor: crew.theme.isAuto ? "var(--franchize-accent-main,#d99a00)" : palette.accentMain,
              color: readableTextOnColor(palette.accentMain),
              ...(searchCtaFocused ? interactionRingStyle(crew.theme) : {}),
            }}
          >
            Показать
          </button>
        </div>

        {promoModules.length > 0 &&
          mode !== "electro" &&
          ctaPolicy?.intent !== "rental" && (
          // Same scrollport-padding recipe as the quick-filter row below:
          // pt-2.5/-mt-2.5 and pb-2.5/mb-3.5 keep the visual gaps identical
          // (20px above, 24px below) while giving focus rings room inside
          // the overflow clip; sm:mb-5 restores the desktop 20px gap.
          <div className="-mt-2.5 mb-3.5 flex min-w-0 max-w-full gap-2 overflow-x-auto [overflow-y:clip] [touch-action:pan-y_pan-x] overscroll-behavior-x-contain pb-2.5 pt-2.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-current/20 [&::-webkit-scrollbar-thumb:hover]:bg-current/30 sm:grid sm:grid-cols-3 sm:overflow-visible sm:mb-5 sm:pb-0 sm:[&::-webkit-scrollbar]:hidden sm:[scrollbar-width:none]">
            {visiblePromoModules.map((module, index) => {
              const isExternal = /^(https?:|mailto:|tel:)/.test(module.href);
              return (
                <Link
                  key={module.id}
                  title={module.title}
                  href={module.href}
                  aria-label={`${module.ctaLabel}: ${module.title}`}
                  className="w-[85vw] shrink-0 rounded-2xl border p-3 transition hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--catalog-accent,#d99a00)] sm:w-auto"
                  style={{
                    borderColor: crew.theme.isAuto ? "var(--franchize-border-soft,#24262e)" : palette.borderSoft,
                    background: promoGradientByIndex(index),
                  }}
                  prefetch={!isExternal}
                  target={isExternal ? "_blank" : undefined}
                  rel={isExternal ? "noreferrer noopener" : undefined}
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--catalog-accent-contrast,#16130a)]">
                    {module.badge}
                  </p>
                  <p className="mt-1 text-sm font-semibold leading-5 text-[var(--catalog-accent-contrast,#16130a)]">
                    {module.title}
                  </p>
                  {module.subtitle && <p className="mt-1 text-xs text-[var(--catalog-accent-muted-contrast,rgba(22,19,10,.7))]">{module.subtitle}</p>}
                  <p className="mt-2 text-xs font-semibold text-[var(--catalog-accent-contrast,#16130a)]">
                    {module.ctaLabel} →
                  </p>
                </Link>
              );
            })}
          </div>
        )}

        <p id="catalog-results-status" className="sr-only" aria-live="polite">
          Найдено позиций: {filteredItems.length}
        </p>

        {/* margin math: pt-2.5/-mt-2.5 and pb-2.5/mb-3.5 keep the visual gaps
            IDENTICAL to the old pt-0/pb-1/mb-5 (24px below, 20px above), while
            the extra padding lives INSIDE the scrollport so glow/rings survive
            the overflow clip. 2026-10-25 (boss, crew-header balloon fix): the
            horizontal axis got the same treatment — the first pill («Все» is
            active by default) had its 8px tier glow and 4px focus ring painted
            past the scrollport's left padding edge and clipped. -mx-3/px-3 give
            12px of scrollport room on both sides; the parent's px-4 absorbs the
            negative margins, so the pills' visual position is unchanged. */}
        {displayMode !== "service" && (
        <div className="-mx-3 -mt-2.5 mb-3.5 flex gap-2 overflow-x-auto px-3 [overflow-y:clip] [touch-action:pan-y_pan-x] overscroll-behavior-x-contain pb-2.5 pt-2.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-current/20 [&::-webkit-scrollbar-thumb:hover]:bg-current/30" role="group" aria-label="Быстрые фильтры каталога">
          {QUICK_FILTERS.filter(f => {
            // In equipment mode, show equipment filters + "all"
            // In bike modes, show bike filters + "all"
            if (displayMode === "equipment") {
              return f.key === "all" || f.equipmentOnly === true;
            }
            return f.key === "all" || f.equipmentOnly !== true;
          }).map((filter) => {
            const active = quickFilter === filter.key;
            return (
              <button
                key={filter.key}
                type="button"
                onClick={() => setQuickFilter(filter.key)}
                aria-pressed={active}
                className="min-h-11 shrink-0 rounded-full bg-[var(--quick-pill-bg)] px-3 py-1.5 text-xs font-medium text-[var(--quick-pill-text)] transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--catalog-accent,#d99a00)]"
                style={{
                  ["--quick-pill-bg" as string]: active
                    ? (filter.tierColor || (crew.theme.isAuto ? "var(--franchize-accent-main,#d99a00)" : palette.accentMain))
                    : (crew.theme.isAuto ? "var(--franchize-bg-card,#111217)" : palette.bgCard),
                  ["--quick-pill-text" as string]: active
                    ? readableTextOnColor(filter.tierColor || palette.accentMain)
                    : (crew.theme.isAuto ? "var(--franchize-text-primary,#f2f2f3)" : palette.textPrimary),
                  ...(active && filter.tierColor ? { boxShadow: `0 0 8px ${filter.tierColor}60` } : {}),
                }}
              >
                {filter.tierColor && <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: filter.tierColor }} />}
                {(filter.compactLabel ?? filter.label)} · {quickFilterCounts[filter.key]}
              </button>
            );
          })}
          {showWinterStoragePill && (
            <button
              type="button"
              onClick={() => setWinterStorageOpen(true)}
              aria-haspopup="dialog"
              className="min-h-11 shrink-0 rounded-full bg-[var(--quick-pill-bg)] px-3 py-1.5 text-xs font-medium text-[var(--quick-pill-text)] transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--catalog-accent,#d99a00)]"
              style={{
                ["--quick-pill-bg" as string]: crew.theme.isAuto ? "var(--franchize-bg-card,#111217)" : palette.bgCard,
                ["--quick-pill-text" as string]: crew.theme.isAuto ? "var(--franchize-text-primary,#f2f2f3)" : palette.textPrimary,
              }}
            >
              <Snowflake className="mr-1 inline-block h-3 w-3 text-sky-400" aria-hidden="true" />
              Зимнее хранение
            </button>
          )}
          {(quickFilter !== "all" || searchQuery.trim().length > 0) && (
            <button
              type="button"
              onClick={() => {
                setQuickFilter("all");
                setSearchQuery("");
              }}
              aria-label="Сбросить поиск и все быстрые фильтры"
              className="min-h-11 shrink-0 rounded-full bg-[var(--quick-pill-bg)] px-3 py-1.5 text-xs font-medium text-[var(--quick-pill-text)] transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--catalog-accent,#d99a00)]"
              style={{
                ["--quick-pill-bg" as string]: crew.theme.isAuto ? "var(--franchize-bg-card,#111217)" : palette.bgCard,
                ["--quick-pill-text" as string]: crew.theme.isAuto ? "var(--franchize-text-primary,#f2f2f3)" : palette.textPrimary
              }}
            >
              Сбросить всё
            </button>
          )}
        </div>
        )}

        {isTransitioning && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[var(--catalog-bg,#0b0c10)]/80 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-3">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--catalog-accent,#d99a00)] border-t-transparent" />
              <p className="text-sm text-[var(--catalog-muted,#a7abb4)]">Переключаем режим...</p>
            </div>
          </div>
        )}

        {items.length === 0 ? (
          <section aria-label="Загружаем каталог" className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-2xl font-bold uppercase leading-tight tracking-tight text-[var(--catalog-text,#f2f2f3)]">{displayMode === "service" ? "Каталог услуг" : "Каталог готовых выездов"}</h2>
              <span className="inline-flex rounded-full bg-[var(--catalog-card-bg,#111217)] px-2.5 py-1 text-[11px] font-medium text-[var(--catalog-muted,#a7abb4)]">синхронизируем наличие</span>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6 2xl:grid-cols-7">
              {[0, 1, 2, 3].map((index) => <CatalogCardSkeleton key={index} index={index} />)}
            </div>
          </section>
        ) : activeGroupsForCarousel.length === 0 && !isTransitioning ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Search className="mb-4 h-14 w-14 text-[var(--catalog-muted,#a7abb4)]" aria-hidden />
            <h3 className="mb-2 text-lg font-semibold text-[var(--catalog-text,#f2f2f3)]">
              {displayMode === "service" ? "Нет услуг" : displayMode === "equipment" ? "Нет экипировки" : displayMode === "rent" ? "Нет байков в аренду" : displayMode === "events" ? "События появятся здесь" : "Нет байков для продажи"}
            </h3>
            <p className="mb-4 text-sm text-[var(--catalog-muted,#a7abb4)]">
              {searchQuery
                ? "Попробуйте изменить поисковый запрос или сбросить фильтры"
                : displayMode === "events"
                  ? "Афиша обновляется — события и столики уже в Telegram"
                  : "В этом режиме пока нет доступных байков"}
            </p>
            {(searchQuery || quickFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setQuickFilter("all");
                }}
                className="min-h-11 rounded-full bg-[var(--catalog-accent,#d99a00)] px-6 py-2 text-sm font-semibold text-[var(--catalog-accent-contrast,#16130a)] transition hover:opacity-90"
              >
                Сбросить фильтры
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {activeGroupsForCarousel.map((group) => (
              <section key={group.title || group.category || "section"} id={toCategoryId(group.title || group.category || "section")} data-category={group.title || group.category} data-count={group.items.length}>
                {group.title && (
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="text-2xl font-bold uppercase leading-tight tracking-tight text-[var(--catalog-text,#f2f2f3)]">
                    {group.title || group.category}
                  </h2>
                  <span className="inline-flex shrink-0 items-center rounded-full bg-[var(--catalog-card-bg,#111217)] px-2.5 py-1 text-[11px] font-medium text-[var(--catalog-muted,#a7abb4)]">
                    {group.items.length} шт.
                  </span>
                </div>
                )}
                {(() => {
                  // 2026-09-11: combo/collective offers render as full-width
                  // feature cards ABOVE the regular carousel/grid (they span
                  // every grid column; in carousel mode a full-width card
                  // inside a snap carousel would fight the scroll snap).
                  const comboItems = group.items.filter(isComboOfferItem);
                  const regularItems = group.items.filter((it) => !isComboOfferItem(it));
                  return (
                    <>
                      {comboItems.length > 0 && (
                        <div className="mb-4 space-y-3">
                          {comboItems.map((item) => (
                            <ComboOfferCard
                              key={item.id}
                              item={item}
                              crew={crew}
                              displayMode={displayMode}
                              onOpen={() => openItem(item)}
                              focused={focusedItemId === item.id}
                              focusStyle={interactionCardFocusStyle(crew.theme)}
                            />
                          ))}
                        </div>
                      )}
                      {regularItems.length === 0 ? null : regularItems.length <= 8 ? (
                  <>
                    {/* ── CAROUSEL MODE (≤8 items) ── Cards aligned with reference design:
                        Image → Badges → Title → Specs (icon+text) → Price (large bold) → CTA */}
                    <div
                      ref={(node) => {
                        carouselRefs.current[group.category || group.title || "section"] = node;
                      }}
                      className={`flex snap-x snap-mandatory gap-3 overflow-x-auto [overflow-y:clip] pt-1 pb-2 [touch-action:pan-y_pan-x] overscroll-behavior-x-contain [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-current/20 [&::-webkit-scrollbar-thumb:hover]:bg-current/30 sm:[&::-webkit-scrollbar]:h-2 sm:[&::-webkit-scrollbar-track]:rounded-full sm:[&::-webkit-scrollbar-track]:bg-transparent sm:[&::-webkit-scrollbar-thumb]:rounded-full sm:[&::-webkit-scrollbar-thumb]:bg-current/20 sm:[&::-webkit-scrollbar-thumb:hover]:bg-current/30 ${regularItems.length <= 5 ? "xl:justify-center" : ""}`}
                      style={{ scrollbarWidth: "auto" }}
                      tabIndex={0}
                      role="region"
                      aria-label={`Карусель категории ${group.category}`}
                      onKeyDown={(event) => {
                        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                        const root = carouselRefs.current[group.category || group.title || "section"];
                        if (!root) return;
                        const step = root.clientWidth * 0.9;
                        root.scrollBy({ left: event.key === "ArrowRight" ? step : -step, behavior: "smooth" });
                      }}
                    >
                      {regularItems.map((item, index) => {
                        const rentalStrip = buildCatalogRentalStrip(item, crew);
                        const parallax = carouselParallaxByItem[item.id] ?? { x: 0, y: 0 };
                        const specChips = getVisibleSpecChips(item);
                        const isService = hasServicePrice(item);
                        return (
                    <article
                      key={item.id}
                      data-catalog-item="true"
                      data-carousel-card="true"
                      data-carousel-index={index}
                      className="group w-[calc(50vw-14px)] shrink-0 snap-start overflow-hidden rounded-2xl border border-[var(--catalog-border,#24262e)] transition-colors duration-300 hover:!border-[var(--catalog-accent,#d99a00)] sm:w-[220px] sm:max-w-[240px]"
                      style={{
                        ...catalogCardVariantStyles(crew.theme, item.id.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0)),
                        // task 139 iter2: focus frame lives HERE (outline,
                        // negative offset, radius-hugging) — never on the
                        // button below: overflow-hidden clipped that ring to
                        // nothing on PC and leaked a 1px sliver on TV.
                        ...(focusedItemId === item.id ? interactionCardFocusStyle(crew.theme) : {}),
                      }}
                    >
                      <button
                        type="button"
                        aria-label={`Открыть карточку ${item.title}: ${item.rentPriceLabel}`}
                        data-catalog-item-button="true"
                        className="flex h-full w-full flex-col text-left"
                        onClick={() => openItem(item)}
                        onFocus={() => setFocusedItemId(item.id)}
                        onBlur={() => setFocusedItemId((prev) => (prev === item.id ? null : prev))}
                        onPointerMove={(event) => {
                          if (event.pointerType === 'touch') return;
                          const rect = event.currentTarget.getBoundingClientRect();
                          const dx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
                          const dy = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
                          setCarouselParallaxByItem((prev) => ({ ...prev, [item.id]: { x: dx, y: dy } }));
                        }}
                        onPointerLeave={() => {
                          setCarouselParallaxByItem((prev) => ({ ...prev, [item.id]: { x: 0, y: 0 } }));
                        }}
                      >
                        {/* ── Image area (9:16 for bikes, square for services) ── */}
                        <div className={`relative w-full overflow-hidden ${isService ? 'aspect-square' : 'aspect-[9/16]'}`}>
                          {item.imageUrl && !carouselLoadedByItem[item.id] && (
                            <div className="absolute inset-0 overflow-hidden bg-[var(--catalog-bg,#0b0c10)]/30">
                              <div className="absolute inset-y-0 w-1/2 animate-shimmer bg-gradient-to-r from-transparent via-white/15 to-transparent" />
                            </div>
                          )}
                          {item.imageUrl ? (
                            <Image
                              src={localImageSrc(item.imageUrl)}
                              alt={item.title}
                              fill
                              sizes="(max-width: 1279px) 46vw, 220px"
                              className="object-cover transition-transform duration-300 ease-out"
                              style={{ transform: `scale(1.04) translate3d(${parallax.x * 4}px, ${parallax.y * 4}px, 0)` }}
                              onLoad={() => setCarouselLoadedByItem((prev) => ({ ...prev, [item.id]: true }))}
                              onError={handleImageError(item.imageUrl)}
                            />
                          ) : isService ? (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-3 text-center transition-colors duration-300 group-hover:bg-[var(--catalog-accent,#d99a00)]" style={{ backgroundColor: withAlpha(accentColor, 0.06), color: surface.mutedText.color }}>
                              <span className="text-5xl leading-none opacity-75 transition-transform duration-300 group-hover:scale-110" aria-hidden="true">✨</span>
                              <span className="text-[10px] font-medium opacity-40 transition-colors duration-300 group-hover:text-[var(--catalog-accent-contrast,#16130a)]">{item.title}</span>
                            </div>
                          ) : (
                            <div className="flex h-full w-full items-center justify-center px-3 text-center text-xs" style={surface.mutedText}>Фото загружается</div>
                          )}
                          {/* Speed / spec badge on image (rentalbikes-style) */}
                          <CatalogHoverWash />
                          {specChips.length > 0 && (
                            <div className="absolute bottom-2 left-2 flex flex-wrap gap-1">
                              {/* task247: sale cards show the 3rd chip too — the
                                  chip order is power → displacement → top speed,
                                  and the buy cards' speed was otherwise stored
                                  but never surfaced (2-chip cap). Row wraps. */}
                              {specChips.slice(0, displayMode === "sale" ? 3 : 2).map((spec, si) => (
                              /* task 149: balloon classes moved to globals.css — the old TW3
                              arbitrary bg with a /65 opacity modifier never compiled (opacity
                              on a var() color is dropped → transparent «balloon»), and on a
                              highlighted card the accent melt gradient drowned the accent
                              text. .catalog-spec-chip = real translucent balloon at rest,
                              solid primary black on hover/:focus-within (TV D-pads). */
                              <span key={`${item.id}-badge-${si}`} className="catalog-spec-chip inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[9px] font-semibold text-[var(--catalog-accent,#d99a00)] backdrop-blur-sm">
                                  {spec.text}
                                </span>
                              ))}
                            </div>
                          )}
                          {/* Availability dot on image top-right */}
                          {/* task247: on buy cards the pill shows stock state
                              (specs.availability) — «В наличии» / «Под заказ» /
                              «Распродан» — the rental «Свободен сегодня» label
                              makes no sense for a sale listing. */}
                          {!hasServicePrice(item) && (() => {
                            const stock = displayMode === "sale" ? getSaleStock(item) : null;
                            const dotColor = stock
                              ? (stock.tone === "in" ? "#4ade80" : stock.tone === "order" ? "#fbbf24" : "#f87171")
                              : (rentalStrip.isAvailable ? "#4ade80" : "#f87171");
                            return (
                            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full catalog-avail-pill px-2 py-0.5 text-[9px] font-semibold backdrop-blur-sm" style={{ color: dotColor }}>
                              <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: dotColor }} />
                              {stock ? stock.label : rentalStrip.availabilityLabel}
                            </span>
                            );
                          })()}
                          {/* task247: sold-out wash — a «Распродан» card must not
                              read as buyable at a glance */}
                          {(() => { const stock = displayMode === "sale" ? getSaleStock(item) : null; return stock?.tone === "out" ? (
                            <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/55">
                              <span className="rounded-xl border-2 border-[#f87171] bg-black/60 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.08em] text-[#f87171]">Распродан</span>
                            </div>
                          ) : null; })()}
                        </div>

                        {/* ── Info + CTA area ── */}
                        {/* flex-1 + flex-col fills the card height so the hover border aligns. */}
                        {/* task 133: no rounded-b-2xl — the accent hover fill must hug
                            the card silhouette, not read as a narrower inner block. */}
                        {/* task 144 iter6: strip transitions bg-card → accent DIRECTLY
                            (same 300ms curve as .catalog-melt above it) — iter5's
                            fade-to-transparent over the article flip blended on an
                            accent² curve and lagged behind the picture gradient
                            (boss: «the card part kinda lags a millisecond, revealing
                            seam»). End state identical: opaque accent strip over
                            the accent article = one solid highlight; the article
                            flip still guarantees whole-card coverage. */}
                        {/* task195: strip flip ungated (was md:group-hover) —
                            touch parity with the text/CTA flips: on a phone
                            tap the info strip must go accent WITH the black
                            title/price, not after them. */}
                        <div className="flex flex-1 flex-col bg-[var(--catalog-card-bg,#111217)] p-3 transition-colors duration-300 group-hover:bg-[var(--catalog-accent,#d99a00)]">
                          {/* Badges row */}
                          <div className="mb-1 flex flex-wrap gap-1">
                            {item.isHot && (
                              <span className="inline-flex items-center rounded-full bg-[var(--catalog-accent,#d99a00)] px-1.5 py-1 text-[8px] font-semibold uppercase tracking-[0.06em] text-[var(--catalog-accent-contrast,#16130a)] group-hover:bg-[var(--catalog-bg,#0b0c10)]/20">
                                Хит
                              </span>
                            )}
                            {displayMode === "sale" && hasSalePrice(item) && <span className="inline-flex rounded-full border-2 border-[var(--catalog-accent,#d99a00)] bg-[var(--catalog-bg,#0b0c10)] px-1.5 py-0.5 text-[8px] font-semibold tracking-[0.02em] text-[var(--catalog-accent,#d99a00)] group-hover:bg-[var(--catalog-accent,#d99a00)] group-hover:text-[var(--catalog-accent-contrast,#16130a)]">Продажа</span>}
                            {/* task247: model-year chip — SF300 PRO 2026 (распродан) vs
                                2027 (под заказ) must not read as duplicate cards */}
                            {(() => { const y = displayMode === "sale" ? getSaleYear(item) : null; return y ? <span className="inline-flex items-center rounded-full border border-[var(--catalog-border,#24262e)] px-1.5 py-0.5 text-[8px] font-semibold tracking-[0.02em] text-[var(--catalog-text,#f2f2f3)] opacity-70 transition-colors duration-300 group-hover:text-[var(--catalog-accent-contrast,#16130a)]">{y}</span> : null; })()}
                            {(() => { const tv = tierVisuals(getItemAccessTier(item)); return tv.label ? <span className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[8px] font-semibold tracking-[0.02em] group-hover:bg-[var(--catalog-accent,#d99a00)] group-hover:text-[var(--catalog-accent-contrast,#16130a)]" style={{ backgroundColor: `${tv.color}30`, color: tv.color, border: `1px solid ${tv.color}60` }}><span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tv.color }} aria-hidden />{tv.label}</span> : null; })()}
                          </div>

                          {/* Title */}
                          {/* task 149: title reserves a 2-line box — price row (and everything
                              below it) stops shifting between 1-line and 2-line titles. */}
                          <h3 className="min-h-[2.5rem] text-sm font-bold leading-5 text-[var(--catalog-text,#f2f2f3)] transition-colors duration-300 group-hover:text-[var(--catalog-accent-contrast,#16130a)]">{item.title}</h3>
                          {/* Round 9 (UX review U1): the event date is visible
                              before the click — no dropdown needed to decide. */}
                          {item.type === "event" && item.eventStartsAt && (
                            <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--catalog-accent,#d99a00)]">
                              📅 {new Date(item.eventStartsAt).toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short", timeZone: item.eventTimezone || "Europe/Moscow" })}
                            </p>
                          )}

                          {/* Price — conditional on displayMode */}
                          <div className="mt-1.5">
                            {displayMode === "service" ? (
                              <p className="text-base font-semibold text-[var(--catalog-accent,#d99a00)] transition-colors duration-300 group-hover:text-[var(--catalog-accent-contrast,#16130a)]">
                                {item.rentPriceLabel}
                              </p>
                            ) : displayMode === "rent" || displayMode === "equipment" ? (
                              <p className="text-base font-semibold text-[var(--catalog-accent,#d99a00)] transition-colors duration-300 group-hover:text-[var(--catalog-accent-contrast,#16130a)]">
                                {item.rentPriceLabel}
                              </p>
                            ) : (
                              <p className="text-base font-semibold text-[var(--catalog-accent,#d99a00)] transition-colors duration-300 group-hover:text-[var(--catalog-accent-contrast,#16130a)]">
                                {item.salePrice?.toLocaleString("ru-RU")} ₽
                              </p>
                            )}
                          </div>

                          {/* CTA button inside same container (rentalbikes-style: bordered, accent color) */}
                          {/* task 149: CTA pinned to the strip floor (mt-auto, not mt-3) — the
                              button no longer jumps with title line count / badge wraps;
                              every card in a row parks it on the same baseline. */}
                          <div className="mt-auto pt-3">
                            <span className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-[var(--catalog-accent,#d99a00)] px-2 py-2.5 text-xs font-bold uppercase tracking-[0.04em] text-[var(--catalog-accent,#d99a00)] transition-colors duration-300 group-hover:bg-[var(--catalog-accent,#d99a00)] group-hover:text-[var(--catalog-accent-contrast,#16130a)] active:scale-95">
                              {displayMode === "service" ? "Выбрать" : displayMode === "rent" || displayMode === "equipment" ? "Забронировать" : (displayMode === "sale" && getSaleStock(item)?.tone === "out") ? "Уточнить" : "Купить"}
                            </span>
                          </div>
                        </div>
                      </button>
                    </article>
                        );
                      })}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-center" aria-label={`Пагинация карусели ${group.category}`}>
                      {(() => {
                        const groupKey = group.category || group.title || "section";
                        const activeIndex = carouselActiveByCategory[groupKey] ?? 0;
                        return regularItems.map((item, index) => {
                          const isActive = activeIndex === index;
                          return (
                            <button
                              key={`${item.id}-dot`}
                              type="button"
                              aria-label={`Показать карточку ${index + 1}`}
                              aria-current={isActive ? "true" : undefined}
                              className="grid h-11 min-w-11 place-items-center rounded-full transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--catalog-accent,#d99a00)]"
                              onClick={() => {
                                const root = carouselRefs.current[groupKey];
                                if (!root) return;
                                const slotWidth = root.querySelector<HTMLElement>("[data-carousel-card='true']")?.offsetWidth || root.clientWidth;
                                const gap = 12; // gap-3 = 0.75rem = 12px
                                root.scrollTo({ left: (slotWidth + gap) * index, behavior: "smooth" });
                              }}
                            >
                              <span
                                className="h-2.5 rounded-full transition-all duration-300"
                                style={{
                                  width: isActive ? "24px" : "10px",
                                  backgroundColor: isActive
                                    ? (crew.theme.isAuto ? "var(--franchize-accent-main,#d99a00)" : palette.accentMain)
                                    : (crew.theme.isAuto ? "var(--franchize-text-secondary,#a7abb4)" : palette.textSecondary),
                                  opacity: isActive ? 1 : 0.4,
                                }}
                                aria-hidden
                              />
                            </button>
                          );
                        });
                      })()}
                    </div>
                  </>
                ) : (
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-7">
                  {regularItems.map((item) => {
                    const rentalStrip = buildCatalogRentalStrip(item, crew);
                    const visibleSpecs = getVisibleSpecChips(item);
                    const isService = hasServicePrice(item);
                    return (
                    <article
                      key={item.id}
                      data-catalog-item="true"
                      className="group overflow-hidden rounded-2xl border border-[var(--catalog-border,#24262e)] transition-colors duration-300 hover:!border-[var(--catalog-accent,#d99a00)]"
                      style={{
                        ...catalogCardVariantStyles(crew.theme, item.id.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0)),
                        // task 139 iter2: same article-level focus frame as
                        // the carousel card above (clipped-ring fix).
                        ...(focusedItemId === item.id ? interactionCardFocusStyle(crew.theme) : {}),
                      }}
                    >
                      <button
                        type="button"
                        aria-label={`Открыть карточку ${item.title}: ${item.rentPriceLabel}`}
                        data-catalog-item-button="true"
                        className="flex h-full w-full flex-col text-left"
                        onClick={() => openItem(item)}
                        onFocus={() => setFocusedItemId(item.id)}
                        onBlur={() => setFocusedItemId((prev) => (prev === item.id ? null : prev))}
                      >
                        {/* ── Image area (9:16 for bikes, square for services) ── */}
                        <div className={`relative w-full ${isService ? 'aspect-square' : 'aspect-[9/16]'}`}>
                          {item.imageUrl ? (
                            <Image
                              src={localImageSrc(item.imageUrl)}
                              alt={item.title}
                              fill
                              sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, (max-width: 1279px) 25vw, (max-width: 1535px) 20vw, 16vw"
                              className="object-cover"
                              onError={handleImageError(item.imageUrl)}
                            />
                          ) : isService ? (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-3 text-center transition-colors duration-300 group-hover:bg-[var(--catalog-accent,#d99a00)]" style={{ backgroundColor: withAlpha(accentColor, 0.06), color: surface.mutedText.color }}>
                              <span className="text-5xl leading-none opacity-75 transition-transform duration-300 group-hover:scale-110" aria-hidden="true">✨</span>
                              <span className="text-[10px] font-medium opacity-40 transition-colors duration-300 group-hover:text-[var(--catalog-accent-contrast,#16130a)]">{item.title}</span>
                            </div>
                          ) : (
                            <div className="flex h-full w-full items-center justify-center px-3 text-center text-xs" style={surface.mutedText}>Фото загружается</div>
                          )}
                          {/* Spec badges on image (rentalbikes-style speedometer) */}
                          <CatalogHoverWash />
                          {visibleSpecs.length > 0 && (
                            <div className="absolute bottom-2 left-2 flex flex-wrap gap-1">
                              {visibleSpecs.slice(0, 3).map((spec, index) => (
                                /* task 149: same balloon fix as the carousel card above. */
                                <span key={`${item.id}-spec-${index}`} className="catalog-spec-chip inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold text-[var(--catalog-accent,#d99a00)] backdrop-blur-sm">
                                  {spec.text}
                                </span>
                              ))}
                            </div>
                          )}
                          {/* Availability dot on image top-right */}
                          {/* task247: on buy cards the pill shows stock state
                              (specs.availability) — «В наличии» / «Под заказ» /
                              «Распродан» — the rental «Свободен сегодня» label
                              makes no sense for a sale listing. */}
                          {!hasServicePrice(item) && (() => {
                            const stock = displayMode === "sale" ? getSaleStock(item) : null;
                            const dotColor = stock
                              ? (stock.tone === "in" ? "#4ade80" : stock.tone === "order" ? "#fbbf24" : "#f87171")
                              : (rentalStrip.isAvailable ? "#4ade80" : "#f87171");
                            return (
                            <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full catalog-avail-pill px-2 py-0.5 text-[9px] font-semibold backdrop-blur-sm" style={{ color: dotColor }}>
                              <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: dotColor }} />
                              {stock ? stock.label : rentalStrip.availabilityLabel}
                            </span>
                            );
                          })()}
                          {/* task247: sold-out wash — a «Распродан» card must not
                              read as buyable at a glance */}
                          {(() => { const stock = displayMode === "sale" ? getSaleStock(item) : null; return stock?.tone === "out" ? (
                            <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/55">
                              <span className="rounded-xl border-2 border-[#f87171] bg-black/60 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.08em] text-[#f87171]">Распродан</span>
                            </div>
                          ) : null; })()}
                        </div>

                        {/* ── Info + CTA area ── */}
                        {/* flex-1 + flex-col so this area grows to fill the card height (the
                            image is fixed aspect-[9/16]). Without this, shorter cards left a
                            gap between the content and the article border, so the hover border
                            looked misaligned on shorter cards in a stretched grid/carousel row.
                            Task 133: NO rounded-b-2xl here — the article's rounded-2xl +
                            overflow-hidden already clip this block to the card silhouette.
                            The inner rounding made the accent hover fill read as a NARROWER
                            block floating inside the card (dark corner bites + dark moat vs
                            the framed image above) — on PC the boss read the highlighted
                            card as literally smaller. */}
                        {/* task 144 iter6: strip bg-card → accent directly (same curve
                            as the melt gradient) — desync history in the carousel
                            card comment above; the article flip below stays as the
                            whole-card guarantee for stretched grid rows. */}
                        {/* task195: strip flip ungated (was md:group-hover) —
                            touch parity with the text/CTA flips: on a phone
                            tap the info strip must go accent WITH the black
                            title/price, not after them. */}
                        <div className="flex flex-1 flex-col bg-[var(--catalog-card-bg,#111217)] p-3 transition-colors duration-300 group-hover:bg-[var(--catalog-accent,#d99a00)]">
                          {/* Badges row */}
                          <div className="mb-1 flex flex-wrap gap-1">
                            {item.isHot && (
                              <span className="inline-flex items-center rounded-full bg-[var(--catalog-accent,#d99a00)] px-1.5 py-1 text-[8px] font-semibold uppercase tracking-[0.06em] text-[var(--catalog-accent-contrast,#16130a)] group-hover:bg-[var(--catalog-bg,#0b0c10)]/20">
                                Хит
                              </span>
                            )}
                            {displayMode === "sale" && hasSalePrice(item) && <span className="inline-flex rounded-full border-2 border-[var(--catalog-accent,#d99a00)] bg-[var(--catalog-bg,#0b0c10)] px-1.5 py-0.5 text-[8px] font-semibold tracking-[0.02em] text-[var(--catalog-accent,#d99a00)] group-hover:bg-[var(--catalog-accent,#d99a00)] group-hover:text-[var(--catalog-accent-contrast,#16130a)]">Продажа</span>}
                            {/* task247: model-year chip — SF300 PRO 2026 (распродан) vs
                                2027 (под заказ) must not read as duplicate cards */}
                            {(() => { const y = displayMode === "sale" ? getSaleYear(item) : null; return y ? <span className="inline-flex items-center rounded-full border border-[var(--catalog-border,#24262e)] px-1.5 py-0.5 text-[8px] font-semibold tracking-[0.02em] text-[var(--catalog-text,#f2f2f3)] opacity-70 transition-colors duration-300 group-hover:text-[var(--catalog-accent-contrast,#16130a)]">{y}</span> : null; })()}
                            {(() => { const tv = tierVisuals(getItemAccessTier(item)); return tv.label ? <span className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[8px] font-semibold tracking-[0.02em] group-hover:bg-[var(--catalog-accent,#d99a00)] group-hover:text-[var(--catalog-accent-contrast,#16130a)]" style={{ backgroundColor: `${tv.color}30`, color: tv.color, border: `1px solid ${tv.color}60` }}><span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tv.color }} aria-hidden />{tv.label}</span> : null; })()}
                          </div>

                          {/* Title */}
                          {/* task 149: title reserves a 2-line box — price row (and everything
                              below it) stops shifting between 1-line and 2-line titles. */}
                          <h3 className="min-h-[2.5rem] text-sm font-bold leading-5 text-[var(--catalog-text,#f2f2f3)] transition-colors duration-300 group-hover:text-[var(--catalog-accent-contrast,#16130a)]">{item.title}</h3>
                          {/* Round 9 (UX review U1): the event date is visible
                              before the click — no dropdown needed to decide. */}
                          {item.type === "event" && item.eventStartsAt && (
                            <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--catalog-accent,#d99a00)]">
                              📅 {new Date(item.eventStartsAt).toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short", timeZone: item.eventTimezone || "Europe/Moscow" })}
                            </p>
                          )}

                          {/* Price — conditional on displayMode */}
                          <div className="mt-1.5">
                            {displayMode === "service" ? (
                              <p className="text-base font-semibold text-[var(--catalog-accent,#d99a00)] transition-colors duration-300 group-hover:text-[var(--catalog-accent-contrast,#16130a)]">
                                {item.rentPriceLabel}
                              </p>
                            ) : displayMode === "rent" || displayMode === "equipment" ? (
                              <p className="text-base font-semibold text-[var(--catalog-accent,#d99a00)] transition-colors duration-300 group-hover:text-[var(--catalog-accent-contrast,#16130a)]">
                                {item.rentPriceLabel}
                              </p>
                            ) : (
                              <p className="text-base font-semibold text-[var(--catalog-accent,#d99a00)] transition-colors duration-300 group-hover:text-[var(--catalog-accent-contrast,#16130a)]">
                                {item.salePrice?.toLocaleString("ru-RU")} ₽
                              </p>
                            )}
                          </div>

                          {/* CTA button inside same container (rentalbikes-style: bordered, accent color) */}
                          {/* task 149: CTA pinned to the strip floor (mt-auto, not mt-3) — the
                              button no longer jumps with title line count / badge wraps;
                              every card in a row parks it on the same baseline. */}
                          <div className="mt-auto pt-3">
                            <span className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-[var(--catalog-accent,#d99a00)] px-2 py-2 text-xs font-bold uppercase tracking-[0.04em] text-[var(--catalog-accent,#d99a00)] transition-colors duration-300 group-hover:bg-[var(--catalog-accent,#d99a00)] group-hover:text-[var(--catalog-accent-contrast,#16130a)] active:scale-95">
                              {displayMode === "service" ? "Выбрать" : displayMode === "rent" || displayMode === "equipment" ? "Забронировать" : (displayMode === "sale" && getSaleStock(item)?.tone === "out") ? "Уточнить" : "Купить"}
                            </span>
                          </div>
                        </div>
                      </button>
                    </article>
                    );
                  })}
                </div>
                )}
                    </>
                  );
                })()}
              </section>
            ))}
          </div>
        )}
      </section>

      {/* Floating Cart: hide when modal is open to avoid z-index overlap. */}
      {!selectedItem && showFloatingCart && (
        <FloatingCartIconLinkBySlug
          slug={resolvedSlug}
          href={`/franchize/${resolvedSlug}/cart`}
          items={displayItems}
          accentColor={crew.theme.isAuto ? "var(--franchize-accent-main,#d99a00)" : palette.accentMain}
          textColor={crew.theme.isAuto ? "var(--franchize-text-primary,#f2f2f3)" : palette.textPrimary}
          borderColor={crew.theme.isAuto ? "var(--franchize-border-soft,#24262e)" : palette.borderSoft}
          theme={crew.theme}
          className={ctaPolicy?.floatingCartClassName}
        />
      )}

      <WinterStorageModal
        open={winterStorageOpen}
        onClose={() => setWinterStorageOpen(false)}
        telegramHandle={crew.contacts.telegram || ""}
        phone={crew.contacts.phone || ""}
        slug={resolvedSlug}
        storageAddress={storageConfig?.address}
        monthlyPriceRub={storageConfig?.defaultMonthlyPriceRub}
      />

      {/* Fullscreen «added to cart» confirmation (2026-10-04, owner). */}
      <CartAddedFlash
        flash={cartFlash}
        cartHref={`/franchize/${resolvedSlug}/cart`}
        accentColor={crew.theme.isAuto ? "var(--franchize-accent-main,#d99a00)" : palette.accentMain}
        textColor={crew.theme.isAuto ? "var(--franchize-text-primary,#f2f2f3)" : palette.textPrimary}
        borderColor={crew.theme.isAuto ? "var(--franchize-border-soft,#24262e)" : palette.borderSoft}
        onClose={() => setCartFlash(null)}
      />

      {/* task166 (street-dude phone): the modal is now self-contained — a
          crash inside ItemModal used to bubble into the page boundary and
          replace the WHOLE catalog («modal didn't open, catalog dead»). The
          boundary keeps the catalog alive; the resetKey re-arms it when the
          user taps another item. */}
      <FranchizeErrorBoundary
        resetKey={selectedItem?.id ?? "closed"}
        fallbackTitle="Карточка временно недоступна"
        fallbackMessage="Попробуйте ещё раз — тапните по товару в каталоге."
      >
        <ItemModal
          item={selectedItem}
          items={displayItems}
          slug={resolvedSlug}
          theme={crew.theme}
          telegramBotUsername={crew.contacts.telegramBotUsername || undefined}
          pickupAddress={crew.contacts.address || crew.hqLocation}
          workingHours={crew.contacts.workingHours}
          flowType={displayMode === "service" ? "order" : displayMode === "rent" || displayMode === "equipment" ? "rental" : "order"}
          displayMode={displayMode}
          vipBikeRentalTrackingEnabled={
            isVipBikeRentalTracking && displayItems.length > 0
          }
          options={selectedOptions}
          auctionOptions={auctionTickOptions}
          onChangeOption={(key, value) => setSelectedOptions((prev) => ({ ...prev, [key]: value }))}
          onBuyItem={() => {
            if (!selectedItem) return;
            void recordRentIntent(selectedItem, "configured", {
              trigger: "modal_buy_cta",
              options: { ...selectedOptions, action: "buy" },
            });
            addItem(selectedItem.id, { action: "buy" }, 1);
            setCartFlash({ label: selectedItem.title, kind: "cart", at: Date.now() });
            setSelectedItem(null);
          }}
          onClose={() => setSelectedItem(null)}
          onTestdrive={(slot) => {
          if (!selectedItem) return;
          void recordRentIntent(selectedItem, "configured", {
            trigger: "modal_testdrive_cta",
            options: { ...selectedOptions, action: "testdrive" },
          });
          // Testdrive: add to cart with testdrive action — duration is 10min
          // (hardcoded). 2026-09-11 (owner): the testdrive carries a DATE —
          // the modal's picker defaults to NOW (never snapped to 10:00); the
          // slot lands in rentStartDate/rentStartTime so the cart badge, the
          // order page and the generated testdrive doc show the real slot
          // instead of «по согласованию». Rental rentEnd* stay stripped —
          // a testdrive has no end time.
          const { rentStartDate: _sd, rentEndDate: _ed, rentStartTime: _st, rentEndTime: _et, ...restOptions } = selectedOptions;
          const now = new Date();
          const pad = (n: number) => String(n).padStart(2, "0");
          const fallbackDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
          const fallbackTime = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
          addItem(selectedItem.id, {
            ...restOptions,
            action: "testdrive",
            duration: "10 минут",
            rentStartDate: slot?.date || fallbackDate,
            rentStartTime: slot?.time || fallbackTime,
            // 2026-10-04 (owner): the ride END = start + 10 minutes — the
            // slot comes pre-computed from the modal picker (or the same
            // +10 fallback here if the picker slot somehow lacks it).
            rentEndTime: slot?.endTime || addMinutesToHhMm(slot?.time || fallbackTime, 10),
          }, 1);
            setCartFlash({ label: selectedItem.title, kind: "testdrive", at: Date.now() });
            setSelectedItem(null);
          }}
          onAddToCart={(extrasStr) => {
            if (!selectedItem) return;
            const isServiceItem = hasServicePrice(selectedItem);
            const cartOptions = {
              ...selectedOptions,
              action: isServiceItem ? "service" : "rent",
              // FIX: extrasStr from handler bypasses stale selectedOptions.perk
              perk: extrasStr || selectedOptions.perk || "стандарт",
            };
            void recordRentIntent(selectedItem, "configured", {
              trigger: "modal_rent_cta",
              options: cartOptions,
            });
            addItem(selectedItem.id, cartOptions, 1);
            setCartFlash({ label: selectedItem.title, kind: "cart", at: Date.now() });
            setSelectedItem(null);
          }}
        />
      </FranchizeErrorBoundary>
    </>
  );
}
