// /app/franchize/actions-runtime.ts
"use server";

import { createInvoice, supabaseAdmin } from "@/lib/supabase-server";
import { notifyAdmin, sendTelegramDocument, sendTelegramInvoice } from "@/app/actions";
import { logger } from "@/lib/logger";
import { unstable_noStore as noStore } from "next/cache";
import nodemailer from "nodemailer";
import { waitUntil } from "@vercel/functions";
import { z } from "zod";
import { randomUUID } from "crypto";
import { readFile } from "fs/promises";
import path from "path";
import { getCrewSensitiveDataOrDefault, getUserSensitiveDataOrDefault, saveCrewSensitiveData } from "@/lib/private-secrets";
import { getUserRentalSecrets as getVerifiedRentalSecrets, getUserRentalSecretsByPhone, saveUserRentalSecrets } from "@/app/lib/user-rental-secrets";
import { buildFranchizeDocxFromTemplate, uploadDocxToStorage } from "@/app/franchize/lib/docx-capability";
import { upsertFranchizeIntent } from "@/app/franchize/server-actions/intents";
import { readFranchizeContentBlocks, type FranchizeContentBlocks } from "@/app/franchize/lib/content-blocks";
import { buildFranchizeCrewUi, type FranchizeCrewUiVM } from "@/app/franchize/lib/crew-ui";
import { resolveFranchizeTheme, resolvePaletteByMode } from "@/app/franchize/lib/theme-resolver";
import { isTrustedTelegramBypassDeployment } from "@/lib/telegram-bypass-context";
import { resolveServerActorUserId } from "@/app/franchize/server-actions/shared/auth-helpers";
import { computeTelegramWebAppHash } from "@/lib/telegram-webapp-auth";
import { sanitizeTelegramText, oneLine as oneLineValue, escapeHtmlText } from "@/lib/tg-text";
import { CURRENT_RENTAL_TEMPLATE_VERSION } from "@/lib/rental-template-version";
// 2026-10-03 (boss): ONE perk-string parser for BOTH the rental row's
// metadata.equipment AND the return-todo block — the two sites used to
// re-parse with divergent regexes (todos missed helmets with latin «x» and
// pants everywhere). Pure module, test-pinned.
import { parsePerkEquipmentFlags } from "@/app/franchize/lib/equipment-shared";
import { buildRentalContractVariables, type CrewSecrets as RentalCrewSecrets, type RentalContractVariables, WEB_ORDER_DEFAULT_BIKE_DEPOSIT_RUB, WEB_ORDER_DEFAULT_EQUIPMENT_DEPOSIT_RUB } from "@/app/lib/rental-contract-vars";
import { sanitizeFranchizeOrderMoneyFields } from "@/app/franchize/lib/order-money-sanitize";
import { safeCardHref } from "@/app/franchize/lib/catalog-cards-shared";
import {
  buildWebOrderPaymentSplit,
  depositMethodColumnValue as depositMethodColumnValueFor,
  depositMethodMetadataLabel,
  expectedSecurityDepositFromLines,
  resolveDepositRail,
} from "@/app/franchize/lib/deposit-rail";
import { formatStorageMonthsLabel as storageSeasonMonthsLabel, storageValidUntilISO } from "@/app/franchize/lib/storage-season";
// task166 (boss: «i want this flags to control the list of links in header
// menu (configured in crew metadata;)») — feature_tour flags filter the
// burger-menu links of crew-scoped tour feature routes. Pure module.
import {
  featureTourFlagsOf,
  filterMenuLinksByFeatureTour,
} from "@/app/franchize/lib/feature-tour-menu";
// task173: the ⭐ tour-hub link is RUNTIME-INJECTED into every crew menu —
// the buy-feature flow («crew members edit their main menu») must be
// reachable for OTHER crews too, not only for vip-bike whose metadata got
// the link via the task166 seed script. Codereview finding: TOUR_MENU_LINK
// was exported but never wired — a fresh crew's fallback menu carried zero
// tour entry points, so the whole activation/⭐-purchase loop was
// vip-bike-only in practice.
import { TOUR_MENU_LINK } from "@/components/roman-gift/tourFeatures";
import { storageMonthsCount, storageSeasonDateToIso, storageStartParam, storageIsoToRu } from "@/app/franchize/lib/storage";
import { resolveStorageConfig, type StorageCrewConfig } from "@/app/franchize/lib/storage-config";
import { grantStorageRequestCreated } from "@/app/franchize/server-actions/storage-achievements";
import { resolveCrewOwnerChatId } from "@/lib/rental-date-utils";
import type { FranchizeTheme } from "@/lib/franchize-config";
import { formatRuDate } from "@/app/franchize/lib/date-utils";
import { buildRequestedWindowMs, rentalRowBlocksWindow, type RentalOverlapRow } from "@/app/franchize/lib/rental-overlap";
// v3 polish: centralized notification template builders (HTML-escaped, with inline buttons)
import { buildCartCheckoutRenterMessage } from "@/app/franchize/lib/notification-templates";
// crew-bot de-hardcode: бот экипажа резолвится из МЕТАДАННЫХ экипажа
// (crews.contacts.telegramBotUsername), env — только глобальный фолбэк.
import { resolveCrewBotUsername, crewBotAppLink, crewBotAppBase } from "@/app/franchize/lib/crew-bot";
import { deriveNotificationKind, deriveNotificationSendTo } from "@/app/franchize/lib/notification-log";
import {
  DEFAULT_AD_CARDS_TEXT,
  DEFAULT_CATEGORY_ORDER,
  DEFAULT_CONTRACT_PREFILL,
  DEFAULT_DELIVERY_MODES_TEXT,
  DEFAULT_FOOTER_TEXT_COLOR,
  DEFAULT_FRANCHIZE_BRAND,
  DEFAULT_FRANCHIZE_THEME,
  DEFAULT_LIGHT_THEME_PALETTE,
  DEFAULT_MAP_BOUNDS,
  DEFAULT_MAP_GPS,
  DEFAULT_MAP_IMAGE_URL,
  DEFAULT_MENU_LINK_TEMPLATES,
  DEFAULT_PAYMENT_OPTIONS_TEXT,
  DEFAULT_PROMO_BANNERS_TEXT,
  DEFAULT_SHOWCASE_GROUPS,
  DEFAULT_SOCIAL_LINKS_TEXT,
  DEFAULT_TELEGRAM_BOT_URL,
} from "@/lib/franchize-config";


type UnknownRecord = Record<string, unknown>;

export type { FranchizeCrewUiVM };

// Russian labels for equipment categories (used in catalog display)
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

const FRANCHIZE_RENTAL_DOCS_SAFE_ERROR =
  "Не удалось подготовить документы аренды. Мы уже передали заявку оператору — попробуйте ещё раз или напишите в Telegram.";

function logFranchizeCheckoutFailure(
  failureSource: "submitFranchizeOrderNotification" | "createFranchizeOrderCheckout",
  context: { slug: string; orderId: string },
  error: unknown,
) {
  logger.error(`[franchize] ${failureSource} failed`, {
    slug: context.slug,
    orderId: context.orderId,
    failureSource,
    errorName: error instanceof Error ? error.name : undefined,
    errorMessage: error instanceof Error ? error.message : String(error),
  });
}

type RentalAvailabilityRow = {
  rental_id: string | null;
  vehicle_id: string | null;
  status: string | null;
  agreed_start_date: string | null;
  agreed_end_date: string | null;
  requested_end_date: string | null;
};

/**
 * Grace window added to a rental's agreed_end_date before we treat the bike
 * as available again. Absorbs three real-world cases:
 *   1. Late returns — renter due at 14:00, actually returns at 18:00.
 *   2. Bare-date storage — agreed_end_date stored as a calendar date
 *      ("2026-06-16") parses as midnight UTC, so end-of-day on the 16th
 *      would otherwise look "past" by 23:59 the same day.
 *   3. Timezone fuzz between client entry and server interpretation.
 *
 * The status column alone is NOT authoritative: operators often forget to
 * flip rentals from "active" to "completed" after return, so this date-based
 * gate (with grace) is what actually decides availability in the catalog.
 */
const RENTAL_END_GRACE_MS = 24 * 60 * 60 * 1000; // 24 hours

export type { FranchizeTheme } from "@/lib/franchize-config";

export interface FranchizeHeaderVM {
  brandName: string;
  tagline: string;
  logoUrl: string;
  logoHref: string;
  menuLinks: Array<{ label: string; href: string }>;
}


export interface FranchizeSuccessfulRentalVM {
  rentalId: string;
  status: string;
  bikeId: string;
  bikeName: string;
  renterName: string;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  contractStatus: "verified" | "pending" | "revoked" | "none" | string;
}

export interface RentalReviewVM {
  id: string;
  rentalId: string;
  userId: string;
  bikeId: string;
  crewId: string;
  rating: number;
  text: string;
  createdAt: string;
  hiddenAt?: string | null;
}

export interface RentalReviewSummaryVM {
  average: number;
  count: number;
  latest?: RentalReviewVM;
  reviews: RentalReviewVM[];
}

export interface CatalogItemVM {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  mediaUrls: string[];
  pricePerDay: number;
  rentPriceLabel: string;
  category: string;
  availabilityStatus: "available" | "busy";
  availabilityLabel: string;
  isHot: boolean;
  saleAvailable: boolean;
  salePrice: number | null;
  specs: Array<{ label: string; value: string }>;
  rawSpecs?: Record<string, unknown>;
  /** Round 9 (UX review U1): next upcoming occurrence of a published event
   * item — stamped by getFranchizeBySlug, rendered as the card date badge so
   * the visitor sees *when* before clicking (the 8-second rule). */
  eventStartsAt?: string | null;
  eventTimezone?: string | null;
  reviewSummary: RentalReviewSummaryVM;
  type?: string;
}

export interface FranchizeCrewVM {
  id: string;
  slug: string;
  name: string;
  description: string;
  logoUrl: string;
  hqLocation: string;
  isFound: boolean;
  theme: FranchizeTheme;
  header: FranchizeHeaderVM;
  contacts: {
    phone: string;
    email: string;
    address: string;
    telegram: string;
    telegramBotUsername: string;
    telegramShareUrl?: string;
    workingHours: string;
    map: {
      id?: string;
      gps: string;
      publicTransport: string;
      carDirections: string;
      imageUrl: string;
      bounds: {
        top: number;
        bottom: number;
        left: number;
        right: number;
      };
    };
  };
  catalog: {
    categories: string[];
    quickLinks: string[];
    tickerItems: Array<{ id: string; text: string; href: string }>;
    promoBanners: Array<{ id: string; title: string; subtitle: string; code: string; href: string; imageUrl: string; priority: number; activeFrom: string; activeTo: string; ctaLabel: string }>;
    adCards: Array<{ id: string; title: string; subtitle: string; href: string; imageUrl: string; badge: string; priority: number; activeFrom: string; activeTo: string; ctaLabel: string }>;
    showcaseGroups: Array<{
      id: string;
      label: string;
      mode: "subtype" | "price";
      subtype?: string;
      minPrice?: number;
      maxPrice?: number;
    }>;
  };
  ratingSummary: {
    average: number;
    count: number;
  };
  footer: {
    socialLinks: Array<{ label: string; href: string }>;
    columns: Array<{
      title: string;
      items: Array<{
        type: "link" | "external" | "text" | "phone";
        label?: string;
        value?: string;
        href?: string;
        icon?: string;
      }>;
    }>;
    textColor: string;
  };
  reservationHold: FranchizeReservationHoldVM;
  contentBlocks: FranchizeContentBlocks;
  /** Public-facing composition config; presentation only, never permissions. */
  publicLanding?: {
    template?: string;
    /** Brand-level hero art for generated landings when no section image is configured. */
    heroImageUrl?: string;
    sections?: Array<{ type: string; enabled?: boolean; title?: string; subtitle?: string; eyebrow?: string; limit?: number; variant?: string; [key: string]: unknown }>;
  };
  /** Explicit public leadership profile, independent from crew membership roles. */
  publicProfile?: { name?: string; role?: string; image?: string; bio?: string };
  /** Optional one-parent hierarchy declaration stored in crew metadata. */
  hierarchy?: { kind?: string; parentSlug?: string; childrenEnabled?: boolean };
  reviewsLink?: string;
  cta: CtaBlock;
  // Per-crew UI overrides from metadata.franchize.ui (hydration SQL).
  // Optional: crews without overrides keep every default (labels, rail, buttons).
  ui?: FranchizeCrewUiVM;
  // «Зимнее хранение» per-crew config (metadata.franchize.storage) — resolved
  // via resolveStorageConfig (legacy vip-bike fallback when the block is absent).
  storage?: StorageCrewConfig;
  // 2026-11-20 (boss): rows the crew owns in public.cars with type="parts".
  // Gates the «Запчасти» rail pill — the hardcoded Surge CSV list applies only
  // to vip-bike; any other crew must either own Supabase parts or see no pill.
  partsCount: number;
}

export interface CtaBlock {
  title: string;
  description: string;
  buttonLabel: string;
  buttonHref: string;
}

export interface FranchizeReservationHoldVM {
  amountRub: number;
  amountXtr: number;
  percent: number | null;
  label: string;
  invoiceLabel: string;
  pickupAddress: string;
  requiredDocs: string[];
}

export interface FranchizeBySlugResult {
  crew: FranchizeCrewVM;
  items: CatalogItemVM[];
}

export interface FranchizeConfigInput {
  slug: string;
  brandName: string;
  tagline: string;
  logoUrl: string;
  themeMode: string;
  bgBase: string;
  bgCard: string;
  accentMain: string;
  accentMainHover: string;
  textPrimary: string;
  textSecondary: string;
  borderSoft: string;
  lightBgBase: string;
  lightBgCard: string;
  lightAccentMain: string;
  lightAccentMainHover: string;
  lightTextPrimary: string;
  lightTextSecondary: string;
  lightBorderSoft: string;
  phone: string;
  email: string;
  address: string;
  telegram: string;
  mapGps: string;
  mapImageUrl: string;
  mapBoundsTop: string;
  mapBoundsBottom: string;
  mapBoundsLeft: string;
  mapBoundsRight: string;
  socialLinksText: string;
  menuLinksText: string;
  categoryOrderText: string;
  promoBannersText: string;
  adCardsText: string;
  allowPromo: boolean;
  deliveryModesText: string;
  paymentOptionsText: string;
  defaultMode: string;
  issuerName: string;
  issuerRepresentative: string;
  includedMileage: string;
  overageRateRub: string;
  bikeValueRub: string;
  bikeValueWords: string;
  lateReturnPenaltyRub: string;
  returnAddress: string;
  contractDefaultsJson: string;
  docTemplatesJson: string;
  advancedJson: string;
  // «Зимнее хранение» (admin/crewowner config, 2026-09-27). Address/price are
  // the editor-visible subset; season/careDuties stay metadata-only
  // (advancedJson) to avoid a second date-format foot-gun in the form.
  storageEnabled: boolean;
  storageAddress: string;
  storageDefaultMonthlyPriceRub: string;
}

export interface FranchizeConfigState {
  ok: boolean;
  message: string;
  errors?: Record<string, string[]>;
  data?: FranchizeConfigInput;
  canEdit?: boolean;
}

const defaultTheme = DEFAULT_FRANCHIZE_THEME;

function safeEventTimezone(value: unknown, fallback = "Europe/Moscow"): string {
  const candidate = typeof value === "string" ? value.trim() : "";
  for (const timezone of [candidate, fallback]) {
    if (!timezone || timezone.length > 64) continue;
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: timezone });
      return timezone;
    } catch {
      // Try the next known fallback.
    }
  }
  return "Europe/Moscow";
}

const franchizeConfigSchema = z.object({
  slug: z.string().trim().min(2, "Slug is required"),
  brandName: z.string().trim().min(2, "Brand name is required"),
  tagline: z.string().trim().min(2, "Tagline is required"),
  logoUrl: z.string().trim().optional(),
  themeMode: z.string().trim().min(2, "Theme mode is required"),
  bgBase: z.string().trim().min(4, "bgBase is required"),
  bgCard: z.string().trim().min(4, "bgCard is required"),
  accentMain: z.string().trim().min(4, "accentMain is required"),
  accentMainHover: z.string().trim().min(4, "accentMainHover is required"),
  textPrimary: z.string().trim().min(4, "textPrimary is required"),
  textSecondary: z.string().trim().min(4, "textSecondary is required"),
  borderSoft: z.string().trim().min(4, "borderSoft is required"),
  lightBgBase: z.string().trim().min(4, "lightBgBase is required"),
  lightBgCard: z.string().trim().min(4, "lightBgCard is required"),
  lightAccentMain: z.string().trim().min(4, "lightAccentMain is required"),
  lightAccentMainHover: z.string().trim().min(4, "lightAccentMainHover is required"),
  lightTextPrimary: z.string().trim().min(4, "lightTextPrimary is required"),
  lightTextSecondary: z.string().trim().min(4, "lightTextSecondary is required"),
  lightBorderSoft: z.string().trim().min(4, "lightBorderSoft is required"),
  phone: z.string().trim().default(""),
  email: z.string().trim().default(""),
  address: z.string().trim().default(""),
  telegram: z.string().trim().default(""),
  mapGps: z.string().trim().default(""),
  mapImageUrl: z.string().trim().default(""),
  mapBoundsTop: z.string().trim().default(String(DEFAULT_MAP_BOUNDS.top)),
  mapBoundsBottom: z.string().trim().default(String(DEFAULT_MAP_BOUNDS.bottom)),
  mapBoundsLeft: z.string().trim().default(String(DEFAULT_MAP_BOUNDS.left)),
  mapBoundsRight: z.string().trim().default(String(DEFAULT_MAP_BOUNDS.right)),
  socialLinksText: z.string().default(DEFAULT_SOCIAL_LINKS_TEXT),
  menuLinksText: z.string().default(""),
  categoryOrderText: z.string().default(""),
  promoBannersText: z.string().default(""),
  adCardsText: z.string().default(""),
  allowPromo: z.coerce.boolean().default(true),
  deliveryModesText: z.string().default(DEFAULT_DELIVERY_MODES_TEXT),
  paymentOptionsText: z.string().default(DEFAULT_PAYMENT_OPTIONS_TEXT),
  defaultMode: z.string().trim().default("pickup"),
  issuerName: z.string().trim().default(""),
  issuerRepresentative: z.string().trim().default(""),
  includedMileage: z.string().trim().default(""),
  overageRateRub: z.string().trim().default(""),
  bikeValueRub: z.string().trim().default(""),
  bikeValueWords: z.string().trim().default(""),
  lateReturnPenaltyRub: z.string().trim().default(""),
  returnAddress: z.string().trim().default(""),
  contractDefaultsJson: z.string().default(""),
  docTemplatesJson: z.string().default(""),
  advancedJson: z.string().default(""),
  storageEnabled: z.preprocess(
    // "false" strings (bot scripts / hand-edited JSON) must NOT enable the
    // service — z.coerce.boolean() alone would coerce any non-empty string
    // to true. Real booleans and true/false strings map explicitly.
    (value) => (value === "true" ? true : value === "false" ? false : value),
    z.coerce.boolean().default(false),
  ),
  storageAddress: z.string().trim().default(""),
  storageDefaultMonthlyPriceRub: z.string().trim().default(""),
});

const defaultFranchizeConfig: FranchizeConfigInput = {
  slug: "",
  brandName: DEFAULT_FRANCHIZE_BRAND.brandName,
  tagline: DEFAULT_FRANCHIZE_BRAND.tagline,
  logoUrl: "",
  themeMode: defaultTheme.mode,
  bgBase: defaultTheme.palette.bgBase,
  bgCard: defaultTheme.palette.bgCard,
  accentMain: defaultTheme.palette.accentMain,
  accentMainHover: defaultTheme.palette.accentMainHover,
  textPrimary: defaultTheme.palette.textPrimary,
  textSecondary: defaultTheme.palette.textSecondary,
  borderSoft: defaultTheme.palette.borderSoft,
  lightBgBase: DEFAULT_LIGHT_THEME_PALETTE.bgBase,
  lightBgCard: DEFAULT_LIGHT_THEME_PALETTE.bgCard,
  lightAccentMain: DEFAULT_LIGHT_THEME_PALETTE.accentMain,
  lightAccentMainHover: DEFAULT_LIGHT_THEME_PALETTE.accentMainHover,
  lightTextPrimary: DEFAULT_LIGHT_THEME_PALETTE.textPrimary,
  lightTextSecondary: DEFAULT_LIGHT_THEME_PALETTE.textSecondary,
  lightBorderSoft: DEFAULT_LIGHT_THEME_PALETTE.borderSoft,
  phone: "",
  email: "",
  address: "",
  telegram: "",
  mapGps: DEFAULT_MAP_GPS,
  mapImageUrl: DEFAULT_MAP_IMAGE_URL,
  mapBoundsTop: String(DEFAULT_MAP_BOUNDS.top),
  mapBoundsBottom: String(DEFAULT_MAP_BOUNDS.bottom),
  mapBoundsLeft: String(DEFAULT_MAP_BOUNDS.left),
  mapBoundsRight: String(DEFAULT_MAP_BOUNDS.right),
  socialLinksText: DEFAULT_SOCIAL_LINKS_TEXT,
  menuLinksText: DEFAULT_MENU_LINK_TEMPLATES.map((link) => `${link.label}|${link.href}`).join("\n"),
  categoryOrderText: DEFAULT_CATEGORY_ORDER,
  promoBannersText: DEFAULT_PROMO_BANNERS_TEXT,
  adCardsText: DEFAULT_AD_CARDS_TEXT,
  allowPromo: true,
  deliveryModesText: DEFAULT_DELIVERY_MODES_TEXT,
  paymentOptionsText: DEFAULT_PAYMENT_OPTIONS_TEXT,
  defaultMode: "pickup",
  issuerName: "",
  issuerRepresentative: "",
  includedMileage: DEFAULT_CONTRACT_PREFILL.includedMileage,
  overageRateRub: DEFAULT_CONTRACT_PREFILL.overageRateRub,
  bikeValueRub: DEFAULT_CONTRACT_PREFILL.bikeValueRub,
  bikeValueWords: DEFAULT_CONTRACT_PREFILL.bikeValueWords,
  lateReturnPenaltyRub: DEFAULT_CONTRACT_PREFILL.lateReturnPenaltyRub,
  returnAddress: DEFAULT_CONTRACT_PREFILL.returnAddress,
  contractDefaultsJson: "",
  docTemplatesJson: "",
  advancedJson: "",
  storageEnabled: false,
  storageAddress: "",
  storageDefaultMonthlyPriceRub: "",
};

function readPath<T>(obj: unknown, path: string[], fallback: T): T {
  let current: unknown = obj;
  for (const key of path) {
    if (!current || typeof current !== "object" || !(key in current)) {
      return fallback;
    }
    current = (current as UnknownRecord)[key];
  }
  return (current as T) ?? fallback;
}

function readNumberPath(obj: unknown, paths: string[][], fallback = 0): number {
  for (const path of paths) {
    const value = readPath<unknown>(obj, path, undefined);
    const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value.replace(",", ".")) : NaN;
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  }
  return fallback;
}

function buildFranchizeReservationHold(franchize: UnknownRecord, fallbackAddress: string): FranchizeReservationHoldVM {
  const config = readPath<UnknownRecord>(franchize, ["order", "reservationHold"], readPath<UnknownRecord>(franchize, ["reservationHold"], {}));
  const amountRub = Math.max(1, Math.round(readNumberPath(config, [["amountRub"], ["amount_rub"], ["depositRub"], ["deposit_rub"]], 500)));
  const amountXtr = Math.max(1, Math.round(readNumberPath(config, [["amountXtr"], ["amount_xtr"], ["stars"], ["depositXtr"], ["deposit_xtr"]], amountRub)));
  const percentRaw = readNumberPath(config, [["percent"], ["depositPercent"], ["deposit_percent"]], 0);
  const percent = percentRaw > 0 ? percentRaw : null;
  const requiredDocs = readArrayPath<string>(config, ["requiredDocs"], ["Паспорт", "Документ, удостоверяющий личность", "Электронная подпись договора"]);
  const pickupAddress = readPath(config, ["pickupAddress"], readPath(franchize, ["contacts", "address"], fallbackAddress || "адрес выдачи подтвердит оператор"));
  const label = readPath(config, ["label"], `Забронировать за ${amountRub.toLocaleString("ru-RU")}₽ / ${amountXtr.toLocaleString("ru-RU")} XTR`);

  return {
    amountRub,
    amountXtr,
    percent,
    label,
    invoiceLabel: readPath(config, ["invoiceLabel"], `Бронь: ${amountXtr.toLocaleString("ru-RU")} XTR`),
    pickupAddress,
    requiredDocs,
  };
}

function toRentalReviewVM(row: UnknownRecord): RentalReviewVM {
  return {
    id: String(row.id ?? ""),
    rentalId: String(row.rental_id ?? ""),
    userId: String(row.user_id ?? ""),
    bikeId: String(row.bike_id ?? ""),
    crewId: String(row.crew_id ?? ""),
    rating: Math.min(5, Math.max(1, Number(row.rating ?? 0) || 1)),
    text: String(row.text ?? "").trim(),
    createdAt: String(row.created_at ?? ""),
    hiddenAt: typeof row.hidden_at === "string" ? row.hidden_at : null,
  };
}

function buildReviewSummary(reviews: RentalReviewVM[]): RentalReviewSummaryVM {
  const visible = reviews.filter((review) => !review.hiddenAt);
  const count = visible.length;
  const average = count > 0
    ? Math.round((visible.reduce((sum, review) => sum + review.rating, 0) / count) * 10) / 10
    : 0;
  return {
    average,
    count,
    latest: visible[0],
    reviews: visible,
  };
}


function groupReviewsByBike(rows: UnknownRecord[]): Map<string, RentalReviewVM[]> {
  const grouped = new Map<string, RentalReviewVM[]>();
  rows
    .map(toRentalReviewVM)
    .filter((review) => review.bikeId && !review.hiddenAt)
    .forEach((review) => {
      const list = grouped.get(review.bikeId) ?? [];
      list.push(review);
      grouped.set(review.bikeId, list);
    });

  grouped.forEach((list) => {
    list.sort((a, b) => Date.parse(b.createdAt || "") - Date.parse(a.createdAt || ""));
  });

  return grouped;
}

function buildCrewRatingSummary(rows: UnknownRecord[]) {
  return buildReviewSummary(rows.map(toRentalReviewVM).filter((review) => !review.hiddenAt));
}

/*const fallbackMenuLinks = (slug: string) => [
  { label: "Каталог", href: `/franchize/${slug}` },
  { label: "Электроэндуро", href: `/franchize/${slug}/electro-enduro` },
  { label: "Конфигуратор", href: `/franchize/${slug}/configurator` },
  { label: "Map Riders", href: `/franchize/${slug}/map-riders` },
  { label: "О нас", href: `/franchize/${slug}/about` },
  { label: "Контакты", href: `/franchize/${slug}/contacts` },
  { label: "Корзина", href: `/franchize/${slug}/cart` },
];*/
function readArrayPath<T>(obj: unknown, path: string[], fallback: T[] = []): T[] {
  const value = readPath<unknown>(obj, path, fallback);
  return Array.isArray(value) ? (value as T[]) : fallback;
}

const fallbackMenuLinks = (slug: string) => DEFAULT_MENU_LINK_TEMPLATES.map((link) => ({
  label: link.label,
  href: withSlug(link.href, slug),
}));

/**
 * task173 — append the ⭐ tour-hub link to a crew's menu (deduped by href:
 * crews whose metadata already carries it — vip-bike's seed — keep exactly
 * one). Injected BEFORE the feature-tour filter; the hub href is not
 * crew-scoped, so the filter always passes it (kind:"other").
 */
function withTourHubLink<T extends { label: string; href: string }>(links: T[]): T[] {
  if (links.some((l) => l.href === TOUR_MENU_LINK.href)) return links;
  return [...links, { label: TOUR_MENU_LINK.label, href: TOUR_MENU_LINK.href } as unknown as T];
}

function normalizeCrewSlug(value: string): string {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/%20/g, " ")
    .replace(/\s+/g, "-")
    .replace(/_+/g, "-")
    .replace(/-+/g, "-");
}

const withSlug = (href: string, slug: string) => {
  if (!href) {
    return href;
  }

  if (href.includes("{slug}")) {
    return href.replaceAll("{slug}", slug);
  }

  switch (href) {
    case "/franchize/about":
      return `/franchize/${slug}/about`;
    case "/franchize/contacts":
      return `/franchize/${slug}/contacts`;
    case "/franchize/cart":
      return `/franchize/${slug}/cart`;
    case "/franchize/rentals":
      return `/franchize/${slug}/rentals`;
    default:
      return href;
  }
};

function parseSocialLinks(lines: string): Array<{ label: string; href: string }> {
  return lines
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, href] = line.split("|").map((value) => value.trim());
      return { label: label || "Social", href: href || DEFAULT_TELEGRAM_BOT_URL };
    });
}

function extractFooterSocialLinks(franchize: UnknownRecord, fallbackTelegram: string) {
  const explicit = readArrayPath<UnknownRecord>(franchize, ["footer", "socialLinks"]);
  const fromExplicit = explicit
    .map((item) => ({ label: readPath(item, ["label"], ""), href: readPath(item, ["href"], "") }))
    .filter((item) => item.label && item.href);

  if (fromExplicit.length > 0) return fromExplicit;

  const columns = readArrayPath<UnknownRecord>(franchize, ["footer", "columns"]);
  const fromColumns = columns.flatMap((column) => {
    const items = readArrayPath<UnknownRecord>(column, ["items"]);
    return items
      .map((item) => ({
        label: readPath(item, ["label"], readPath(item, ["value"], "")),
        href: readPath(item, ["href"], ""),
      }))
      .filter((entry) => entry.label && entry.href);
  });

  if (fromColumns.length > 0) return fromColumns;

  if (fallbackTelegram) {
    return [{ label: fallbackTelegram, href: `https://t.me/${fallbackTelegram.replace("@", "")}` }];
  }

  return [{ label: "Telegram", href: DEFAULT_TELEGRAM_BOT_URL }];
}

function extractFooterColumns(franchize: UnknownRecord, slug: string) {
  const rawColumns = readArrayPath<UnknownRecord>(franchize, ["footer", "columns"]);
  if (rawColumns.length === 0) return [];

  const withSlug = (href: string) =>
    href.includes("{slug}") ? href.replaceAll("{slug}", slug) : href;

  return rawColumns.map((col) => ({
    title: readPath(col, ["title"], ""),
    items: (readArrayPath<UnknownRecord>(col, ["items"])).map((item) => ({
      type: readPath(item, ["type"], "text") as "link" | "external" | "text" | "phone",
      label: readPath(item, ["label"], ""),
      value: readPath(item, ["value"], ""),
      href: item.href ? withSlug(readPath(item, ["href"], "")) : undefined,
      icon: readPath(item, ["icon"], ""),
    })),
  })).filter((col) => col.title || col.items.length > 0);
}

const emptyCrew = (slug: string): FranchizeCrewVM => ({
  id: "",
  slug,
  name: "Экипаж не найден",
  description: "Для этого slug пока нет витрины экипажа.",
  logoUrl: "",
  hqLocation: "",
  isFound: false,
  theme: defaultTheme,
  header: {
    brandName: "Франшиза",
    tagline: "Витрина готовится",
    logoUrl: "",
    logoHref: `/franchize/${slug}`,
    // task166: the not-found shell obeys the same flag rule — a crew that
    // does not exist has NO activations, so only non-feature links render.
    // task173: the ⭐ tour hub still rides along (the tour is public product).
    menuLinks: filterMenuLinksByFeatureTour(withTourHubLink(fallbackMenuLinks(slug)), {}, slug),
  },
  contacts: {
    phone: "",
    email: "",
    address: "",
    telegram: "",
    telegramBotUsername: "",
    workingHours: "",
    map: {
      gps: "",
      publicTransport: "",
      carDirections: "",
      imageUrl: "",
      bounds: {
        top: DEFAULT_MAP_BOUNDS.top,
        bottom: DEFAULT_MAP_BOUNDS.bottom,
        left: DEFAULT_MAP_BOUNDS.left,
        right: DEFAULT_MAP_BOUNDS.right,
      },
    },
  },
  catalog: {
    categories: [],
    quickLinks: [],
    tickerItems: [],
    promoBanners: [],
    adCards: [],
    showcaseGroups: [],
  },
  ratingSummary: { average: 0, count: 0 },
  footer: {
    socialLinks: [],
    columns: [],
    textColor: "#16130A",
  },
  reservationHold: buildFranchizeReservationHold({}, ""),
  // slug-gated defaults: only vip-bike keeps the legacy content blocks on the
  // fallback crew (2026-10-18, see content-blocks.ts header note).
  contentBlocks: readFranchizeContentBlocks(null, slug),
  storage: resolveStorageConfig(null, slug),
  cta: {
    title: "Тест-драйв",
    description: "",
    buttonLabel: "Записаться",
    buttonHref: "",
  },
  partsCount: 0,
});

export async function getFranchizeBySlug(slug: string): Promise<FranchizeBySlugResult> {
  noStore();
  const safeSlug = normalizeCrewSlug(slug ?? "");
  if (!safeSlug) {
    return { crew: emptyCrew("unknown"), items: [] };
  }

  try {
    const { data: crew, error: crewError } = await supabaseAdmin
      .from("crews")
      .select("*")
      .eq("slug", safeSlug)
      .maybeSingle();

    if (crewError || !crew) {
      if (crewError) {
        logger.warn("[franchize] failed to load crew by slug", { safeSlug, crewError: crewError.message });
      }
      return { crew: emptyCrew(safeSlug), items: [] };
    }

    // 2026-12-15 (task242): + "snowmobile", "quadro" — vip-bike catalog now
    // carries IRBIS winter machines (snegohody) and ATVs alongside bikes.
    const catalogTypes = ["bike", "snowmobile", "quadro", "accessories", "gear", "wbitem", "metal_stuff", "service", "equipment", "event"];
    const { data: cars, error: carsError } = await supabaseAdmin
      .from("cars")
      .select("id, make, model, description, image_url, daily_price, type, specs, availability_rules")
      .eq("crew_id", crew.id)
      .in("type", catalogTypes);

    if (carsError) {
      logger.warn("[franchize] failed to load crew cars", { safeSlug, carsError: carsError.message });
    }

    // Event catalogue entities share public.cars storage but are not rental vehicles.
    const vehicleIds = (cars ?? []).filter((car) => car.type !== "event").map((car) => car.id).filter(Boolean);
    const { data: activeRentals, error: rentalsError } = vehicleIds.length
      ? await supabaseAdmin
          .from("rentals")
          .select("vehicle_id, status, agreed_start_date, agreed_end_date, requested_end_date")
          .in("vehicle_id", vehicleIds)
          .in("status", ["pending_confirmation", "confirmed", "active"])
      : { data: [], error: null };

    if (rentalsError) {
      logger.warn("[franchize] failed to load rentals availability", { safeSlug, rentalsError: rentalsError.message });
    }

    // Round 9 (UX review U1): batched next-occurrence lookup for the event
    // cards' date badges. One query per page load; a lookup failure only
    // means no badges — never an empty catalog.
    const eventCarIds = (cars ?? []).filter((car) => {
      const s = (car.specs ?? {}) as UnknownRecord;
      const price = s.ticket_price_rub == null || s.ticket_price_rub === "" ? 0 : Number(s.ticket_price_rub);
      return car.type === "event" && s.event_status === "published" && Number.isFinite(price) && price === 0;
    }).map((car) => car.id).filter(Boolean);
    const crewMetadata = (crew.metadata ?? {}) as UnknownRecord;
    const crewEventTimezone = safeEventTimezone(
      readPath(crewMetadata, ["franchize", "timezone"], "Europe/Moscow"),
    );
    const nextOcc = eventCarIds.length
      ? await supabaseAdmin
          .from("franchize_event_occurrences")
          .select("car_id,starts_at,timezone,booking_enabled")
          .in("car_id", eventCarIds)
          .gt("starts_at", new Date().toISOString())
          .order("starts_at")
      : { data: [], error: null };
    if (nextOcc.error) {
      logger.warn("[franchize] failed to load next event occurrences", { safeSlug, error: nextOcc.error.message });
    }
    const publicEventOccurrences = new Map<string, Array<{ starts_at: string; timezone: string; booking_enabled: boolean }>>();
    const nextStartByCar = new Map<string, string>();
    const nextTzByCar = new Map<string, string>();
    for (const row of (nextOcc.data ?? []) as Array<{ car_id: string; starts_at: string; timezone: string | null; booking_enabled: boolean }>) {
      // Published event presentation can show a real date before booking opens.
      const list = publicEventOccurrences.get(row.car_id) ?? [];
      list.push({ starts_at: row.starts_at, timezone: safeEventTimezone(row.timezone, crewEventTimezone), booking_enabled: row.booking_enabled });
      publicEventOccurrences.set(row.car_id, list);
      // Availability badges still require booking to be enabled.
      if (row.booking_enabled && !nextStartByCar.has(row.car_id)) {
        nextStartByCar.set(row.car_id, row.starts_at);
        nextTzByCar.set(row.car_id, safeEventTimezone(row.timezone, crewEventTimezone));
      }
    }

    const availabilityByVehicle = new Map<string, { status: "available" | "busy"; label: string }>();
    const nowTs = Date.now();
    for (const rental of (activeRentals ?? []) as RentalAvailabilityRow[]) {
      const vehicleId = typeof rental.vehicle_id === "string" ? rental.vehicle_id : "";
      if (!vehicleId) continue;

      const startTs = rental.agreed_start_date ? Date.parse(rental.agreed_start_date) : Number.NaN;
      const endTs = rental.agreed_end_date
        ? Date.parse(rental.agreed_end_date)
        : rental.requested_end_date
          ? Date.parse(rental.requested_end_date)
          : Number.NaN;
      const rentalStatus = typeof rental.status === "string" ? rental.status : "pending_confirmation";

      // ── Robustness fix: stale "active" rentals ──
      // We can NOT trust `status === "active"` alone. Operators frequently
      // forget to flip a rental to "completed" after the renter returns the
      // bike, so the table accumulates "active" rows whose agreed_end_date
      // is days/weeks in the past. The previous logic short-circuited on
      // status === "active" and skipped the date check entirely, which made
      // those bikes display "В аренде до 16.06" on 27.06 — clearly wrong.
      // (DB snapshot on 2026-06-28: 7 of 8 "active" rentals were stale.)
      //
      // New rule: a rental makes the bike busy only while its end date
      // (plus a grace window that absorbs late returns and the
      // bare-date-as-midnight storage quirk) is still effectively in the
      // future. A stale "active" rental with a past end date is treated as
      // ended → the bike becomes available again automatically.
      //
      // FIX 2026-07-10: If endTs is NaN (neither agreed_end_date nor
      // requested_end_date is set), we must NOT treat the bike as busy
      // forever. The old logic had `Number.isNaN(endTs) || ...` which
      // made any rental with a missing end date permanently busy. Now
      // we fall back to start date + 24h as a last resort; if even the
      // start date is missing, the rental is too broken to gate
      // availability.
      let effectiveEndTs = endTs;
      if (Number.isNaN(effectiveEndTs)) {
        // Fall back to start date + 24h grace
        effectiveEndTs = Number.isNaN(startTs) ? Number.NaN : startTs + RENTAL_END_GRACE_MS;
      }
      // ── Sanity guard: reject implausibly long rentals ──
      // A rental whose (end − start) exceeds 30 days is almost certainly
      // a data-entry error (the classic DD.MM ↔ MM.DD swap turns a 2-day
      // rental into a 31-day one). We skip those so a typo can't keep a
      // bike permanently "busy" in the catalog. Legitimate long-term
      // rentals are rare and should be tracked via subrent contracts.
      const MAX_RENTAL_DURATION_DAYS = 30;
      const MAX_RENTAL_DURATION_MS = MAX_RENTAL_DURATION_DAYS * 24 * 60 * 60 * 1000;
      if (
        !Number.isNaN(startTs) &&
        !Number.isNaN(effectiveEndTs) &&
        effectiveEndTs - startTs > MAX_RENTAL_DURATION_MS
      ) {
        logger.warn("[franchize] skipping rental with implausible duration", {
          rentalId: rental.rental_id,
          vehicleId,
          startTs: new Date(startTs).toISOString(),
          endTs: new Date(effectiveEndTs).toISOString(),
          durationDays: Math.round((effectiveEndTs - startTs) / 86400000),
        });
        continue;
      }
      const hasOpenEnd = !Number.isNaN(effectiveEndTs) && effectiveEndTs + RENTAL_END_GRACE_MS >= nowTs;
      const isActiveNow = rentalStatus === "active" && hasOpenEnd;
      const isUpcomingBooking =
        ["pending_confirmation", "confirmed"].includes(rentalStatus) && hasOpenEnd;
      const isBusy = isActiveNow || isUpcomingBooking;
      if (!isBusy) continue;

      const label = isActiveNow
        ? (Number.isNaN(endTs)
            ? "В аренде сейчас"
            : // FIX: Was `new Date(endTs).toLocaleDateString("ru-RU")` which
              // is timezone-dependent and produced wrong days (e.g. showing
              // "08.07.2026" instead of "09.07.2026" when the stored
              // timestamp was UTC midnight and the server was UTC). Now we
              // parse the timestamp back to a calendar date via the shared
              // `formatRuDate` helper which is timezone-stable.
              `В аренде до ${formatRuDate(new Date(endTs))}`)
        : (Number.isNaN(startTs)
            ? "Забронирован"
            : `Забронирован с ${formatRuDate(new Date(startTs))}`);
      availabilityByVehicle.set(vehicleId, { status: "busy", label });
    }

    const { data: reviewRows, error: reviewsError } = vehicleIds.length
      ? await supabaseAdmin
          .from("rental_reviews")
          .select("id, rental_id, user_id, bike_id, crew_id, rating, text, created_at, hidden_at")
          .in("bike_id", vehicleIds)
          .is("hidden_at", null)
          .order("created_at", { ascending: false })
      : { data: [], error: null };

    if (reviewsError) {
      logger.warn("[franchize] failed to load rental reviews", { safeSlug, reviewsError: reviewsError.message });
    }

    const reviewRowsRaw = ((reviewRows ?? []) as UnknownRecord[]);
    const reviewsByBike = groupReviewsByBike(reviewRowsRaw);
    const crewRatingSummary = buildCrewRatingSummary(reviewRowsRaw);

    // 2026-11-20 (boss): the crew's OWN parts catalogue size (public.cars,
    // type="parts"). The hardcoded Surge CSV /parts list is vip-bike-only —
    // other crews get the «Запчасти» rail pill (and their own parts page)
    // only when they own rows here. Lightweight head-count query, no rows.
    const { count: crewPartsCount, error: partsCountError } = await supabaseAdmin
      .from("cars")
      .select("id", { count: "exact", head: true })
      .eq("crew_id", crew.id)
      .eq("type", "parts");
    if (partsCountError) {
      logger.warn("[franchize] failed to count crew parts", { safeSlug, partsCountError: partsCountError.message });
    }

    const metadata = ((crew as UnknownRecord).metadata ?? {}) as UnknownRecord;
    const franchize = (metadata.franchize ?? metadata) as UnknownRecord;

    // The crew's default public address from metadata — the SAME chain the
    // contacts VM field uses below. Feeds resolveStorageConfig so the storage
    // place follows the crew's CURRENT address (пл. Комсомольская 2 for
    // vip-bike) instead of the frozen Стригинский literal (boss nuance 1).
    const crewDefaultAddress = String(
      readPath(
        franchize,
        ["contacts", "address"],
        readPath(franchize, ["footer", "address"], crew.hq_location ?? ""),
      ) ?? "",
    ).trim();

    const resolvedTheme = resolveFranchizeTheme(franchize);
    const menuLinksRaw = readArrayPath<UnknownRecord>(franchize, ["header", "menuLinks"], fallbackMenuLinks(safeSlug)).map((link) => ({
      label: readPath(link, ["label"], "Ссылка"),
      href: withSlug(readPath(link, ["href"], `/franchize/${crew.slug ?? safeSlug}`), crew.slug ?? safeSlug),
    }));
    // map-riders link is not forced
    // task166: crews.metadata.feature_tour flags CONTROL the burger menu —
    // crew-scoped tour-feature links (/configurator, /wheel, /about, …) render
    // only when the flag is ON; the home link, external/hash links and the
    // ⭐ tour link always pass. Fresh crews start minimal and GROW the menu
    // through the onboarding quest's activation checkboxes (or a paid ⭐
    // activation — the XTR webhook writes the same flag store).
    // task173: the ⭐ hub link is runtime-injected for EVERY crew (deduped) —
    // this is the buy-feature entry point for crews besides vip-bike.
    const menuLinks = filterMenuLinksByFeatureTour(
      withTourHubLink(menuLinksRaw),
      featureTourFlagsOf(metadata),
      crew.slug ?? safeSlug,
    );

    const metadataShowcaseGroups = readArrayPath<UnknownRecord>(franchize, ["catalog", "showcaseGroups"]);
    const showcaseGroups = (metadataShowcaseGroups.length > 0
      ? metadataShowcaseGroups.map((group, index) => ({
          id: readPath(group, ["id"], `showcase-${index + 1}`),
          label: readPath(group, ["label"], readPath(group, ["title"], `Витрина ${index + 1}`)),
          mode: readPath(group, ["mode"], "subtype") as "subtype" | "price",
          subtype: readPath(group, ["subtype"], ""),
          minPrice: Number(readPath(group, ["minPrice"], 0)),
          maxPrice: Number(readPath(group, ["maxPrice"], 0)),
        }))
      : DEFAULT_SHOWCASE_GROUPS)
      .filter((group) => group.label.trim().length > 0);

    const hydratedCrew: FranchizeCrewVM = {
      id: crew.id,
      slug: crew.slug ?? safeSlug,
      name: crew.name ?? "Экипаж без названия",
      description: crew.description ?? "",
      logoUrl: crew.logo_url ?? "",
      hqLocation: crew.hq_location ?? "",
      isFound: true,
      theme: resolvedTheme,
      header: {
        brandName: readPath(franchize, ["branding", "name"], crew.name ?? "Franchize"),
        tagline: readPath(franchize, ["branding", "tagline"], "Витрина экипажа"),
        logoUrl: readPath(franchize, ["branding", "logoUrl"], crew.logo_url ?? ""),
        // task225b (boss): «/» в metadata ведёт логотип хедера на корень сайта
        // вместо лендинга экипажа. Санитайзер: пустой/корневой/внешний href —
        // fallback на витрину экипажа; валидный внутренний путь (например
        // /salavey13 у SLY13) проходит как есть.
        logoHref: (() => {
          const rawLogoHref = String(
            readPath(franchize, ["header", "logoHref"], `/franchize/${crew.slug ?? safeSlug}`) ?? "",
          ).trim();
          const crewCatalogPath = `/franchize/${crew.slug ?? safeSlug}`;
          // Only same-origin absolute paths are valid. In particular, reject
          // protocol-relative //host URLs (they also start with "/") and
          // backslashes, which browsers may normalize as URL separators.
          if (
            !rawLogoHref ||
            rawLogoHref === "/" ||
            !rawLogoHref.startsWith("/") ||
            rawLogoHref.startsWith("//") ||
            rawLogoHref.includes("\\") ||
            /[\x00-\x1F\x7F]/.test(rawLogoHref)
          ) {
            return crewCatalogPath;
          }
          return rawLogoHref;
        })(),
        menuLinks,
      },
      contacts: {
        // task208: fallback к корню metadata для частичных гидраций.
        // menuLinks-hydration task207b («vip-bike standard») создала у зелёных
        // экипажей частичный metadata.franchize {contacts,header,version} —
        // реальные контакты (шейп task200) остались в КОРНЕ metadata:
        // contacts.primary_phone / contacts.working_hours (snake_case). Без
        // этого фолбэка VM резолвил пустые phone/workingHours: лендинги
        // рисовали стат «онлайн» вместо часов, а витринная подстраница
        // /franchize/{slug}/contacts — вообще без телефона. Полный шейп
        // (vip-bike, renta-flat) не затронут: вложенное значение приоритетно.
        phone: readPath(
          franchize,
          ["contacts", "phone"],
          readPath(
            franchize,
            ["footer", "phone"],
            readPath(metadata, ["contacts", "primary_phone"], ""),
          ),
        ),
        email: readPath(franchize, ["contacts", "email"], readPath(franchize, ["footer", "email"], "")),
        address: readPath(
          franchize,
          ["contacts", "address"],
          readPath(franchize, ["footer", "address"], crew.hq_location ?? ""),
        ),
        telegram: readPath(franchize, ["contacts", "telegram"], ""),
        telegramBotUsername: readPath(franchize, ["contacts", "telegramBotUsername"], ""),
        telegramShareUrl: readPath(franchize, ["contacts", "telegramShareUrl"], readPath(metadata, ["contacts", "telegramShareUrl"], "")),
        workingHours: readPath(
          franchize,
          ["contacts", "workingHours"],
          readPath(metadata, ["contacts", "working_hours"], ""),
        ),
        map: {
          gps: readPath(franchize, ["contacts", "map", "gps"], ""),
          publicTransport: readPath(franchize, ["contacts", "map", "publicTransport"], ""),
          carDirections: readPath(franchize, ["contacts", "map", "carDirections"], ""),
          imageUrl: readPath(franchize, ["contacts", "map", "imageUrl"], ""),
          bounds: {
            top: Number(readPath(franchize, ["contacts", "map", "bounds", "top"], DEFAULT_MAP_BOUNDS.top)),
            bottom: Number(readPath(franchize, ["contacts", "map", "bounds", "bottom"], DEFAULT_MAP_BOUNDS.bottom)),
            left: Number(readPath(franchize, ["contacts", "map", "bounds", "left"], DEFAULT_MAP_BOUNDS.left)),
            right: Number(readPath(franchize, ["contacts", "map", "bounds", "right"], DEFAULT_MAP_BOUNDS.right)),
          },
        },
      },
      catalog: {
        categories: readArrayPath<string>(franchize, ["catalog", "groupOrder"]),
        quickLinks: readArrayPath<string>(franchize, ["catalog", "quickLinks"]),
        tickerItems: readArrayPath<unknown>(franchize, ["catalog", "tickerItems"]).map((item: unknown, index: number) => {
          const tickerItem = (item ?? {}) as UnknownRecord;
          const text = readPath(tickerItem, ["text"], readPath(tickerItem, ["title"], ""));

          return {
            id: readPath(tickerItem, ["id"], `ticker-${index + 1}`),
            text,
            // Boss round 4 sweep: тот же инъекционный guard, что и у карточек
            // (легаси-строки тоже не должны пробивать DOM hostile-схемой).
            href: safeCardHref(readPath(tickerItem, ["href"], `/franchize/${crew.slug ?? safeSlug}`)) || `/franchize/${crew.slug ?? safeSlug}`,
          };
        }),
        promoBanners: readArrayPath<unknown>(franchize, ["catalog", "promoBanners"]).map((item: unknown, index: number) => {
          const banner = (item ?? {}) as UnknownRecord;
          return {
            id: readPath(banner, ["id"], `promo-${index + 1}`),
            title: readPath(banner, ["title"], ""),
            subtitle: readPath(banner, ["subtitle"], ""),
            code: readPath(banner, ["code"], ""),
            // Boss review round 3 (hardening): href/imageUrl гидратируются через
            // safeCardHref — javascript:/data://host-схемы не попадают в DOM,
            // даже если строку записали мимо quick-admin (легаси/конфиг-флоу).
            href: safeCardHref(readPath(banner, ["href"], ``)),
            imageUrl: safeCardHref(readPath(banner, ["imageUrl"], "")),
            priority: Number(readPath(banner, ["priority"], 50)),
            activeFrom: readPath(banner, ["activeFrom"], ""),
            activeTo: readPath(banner, ["activeTo"], ""),
            ctaLabel: readPath(banner, ["ctaLabel"], "Открыть"),
          };
        }),
        adCards: readArrayPath<unknown>(franchize, ["catalog", "adCards"]).map((item: unknown, index: number) => {
          const ad = (item ?? {}) as UnknownRecord;
          return {
            id: readPath(ad, ["id"], `ad-${index + 1}`),
            title: readPath(ad, ["title"], ""),
            subtitle: readPath(ad, ["subtitle"], ""),
            href: safeCardHref(readPath(ad, ["href"], ``)),
            imageUrl: safeCardHref(readPath(ad, ["imageUrl"], "")),
            badge: readPath(ad, ["badge"], ""),
            priority: Number(readPath(ad, ["priority"], 40)),
            activeFrom: readPath(ad, ["activeFrom"], ""),
            activeTo: readPath(ad, ["activeTo"], ""),
            ctaLabel: readPath(ad, ["ctaLabel"], "Подробнее"),
          };
        }),
        showcaseGroups,
      },
      ratingSummary: { average: crewRatingSummary.average, count: crewRatingSummary.count },
      reviewsLink: readPath(
        franchize,
        ["catalog", "reviewsLink"],
        readPath(franchize, ["reviewsLink"], ""),
      ),
      footer: {
        socialLinks: extractFooterSocialLinks(franchize, readPath(franchize, ["contacts", "telegram"], "")),
        columns: extractFooterColumns(franchize, crew.slug ?? safeSlug),
        textColor: readPath(franchize, ["footer", "textColor"], DEFAULT_FOOTER_TEXT_COLOR),
      },
      reservationHold: buildFranchizeReservationHold(franchize, readPath(franchize, ["contacts", "address"], "")),
      // slug gates the vip-bike-only DEFAULT fallbacks (2026-10-18) — a crew
      // without hydrated contentBlocks gets empty arrays, never vip-bike copy.
      contentBlocks: readFranchizeContentBlocks(franchize, crew.slug ?? safeSlug),
      publicLanding: (() => {
        const raw = readPath<unknown>(franchize, ["landing"], null);
        const config = raw && typeof raw === "object" && !Array.isArray(raw)
          ? raw as UnknownRecord
          : {};
        const sections = Array.isArray(config.sections)
          ? config.sections.filter((section): section is UnknownRecord => Boolean(section) && typeof section === "object" && !Array.isArray(section))
          : undefined;
        const heroImageUrl = safeCardHref(readPath(franchize, ["branding", "heroImageUrl"], ""));
        if (!Object.keys(config).length && !heroImageUrl) return undefined;
        return {
          template: typeof config.template === "string" ? config.template : undefined,
          heroImageUrl: heroImageUrl || undefined,
          sections: sections?.map((section) => ({
            ...section,
            type: typeof section.type === "string" ? section.type : "",
            enabled: section.enabled !== false,
          })).filter((section) => section.type),
        };
      })(),
      publicProfile: (() => {
        const raw = readPath<unknown>(franchize, ["publicProfile"], readPath(franchize, ["director"], readPath(metadata, ["publicProfile"], readPath(metadata, ["reelsLeague", "director"], readPath(metadata, ["reelsLeague", "president"], null)))));
        if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
        const profile = raw as UnknownRecord;
        const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : undefined;
        return {
          name: clean(profile.name, 100),
          role: clean(profile.role, 120),
          image: safeCardHref(clean(profile.image, 500) || ""),
          bio: clean(profile.bio, 1200),
        };
      })(),
      hierarchy: (() => {
        const raw = readPath<unknown>(franchize, ["hierarchy"], null);
        if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
        const value = raw as UnknownRecord;
        const parentSlug = typeof value.parentSlug === "string" ? normalizeCrewSlug(value.parentSlug) : "";
        return {
          kind: typeof value.kind === "string" ? value.kind.slice(0, 40) : undefined,
          parentSlug: parentSlug || undefined,
          childrenEnabled: value.childrenEnabled === true,
        };
      })(),
      cta: {
        title: readPath(franchize, ["cta", "title"], "Тест-драйв"),
        description: readPath(franchize, ["cta", "description"], ""),
        buttonLabel: readPath(franchize, ["cta", "buttonLabel"], "Записаться"),
        buttonHref: readPath(franchize, ["cta", "buttonHref"], ""),
      },
      // metadata.franchize.ui — crew specs UI overrides (tab labels/visibility,
      // showCreateButton). Sanitized in lib/crew-ui; undefined when absent.
      ui: buildFranchizeCrewUi(readPath<unknown>(franchize, ["ui"], null)),
      // «Зимнее хранение» config — metadata.franchize.storage, legacy vip-bike
      // fallback when the block is absent (resolveStorageConfig).
      storage: resolveStorageConfig(franchize, crew.slug ?? safeSlug, { fallbackAddress: crewDefaultAddress }),
      // The crew's own Supabase parts count — gates the «Запчасти» rail pill.
      partsCount: crewPartsCount ?? 0,
    };

    const items: CatalogItemVM[] = (cars ?? [])
      .filter((car) => {
        const specs = (car.specs ?? {}) as UnknownRecord;
        const hidden = readPath<unknown>(specs, ["hidden"], false);
        return !(
          hidden === true ||
          hidden === 1 ||
          ["1", "true"].includes(String(hidden).toLowerCase())
        );
      })
      .map((car) => {
      const specs = (car.specs ?? {}) as UnknownRecord;
      const subtype =
        (typeof specs.subtype === "string" && specs.subtype.trim()) ||
        (typeof specs.bike_subtype === "string" && specs.bike_subtype.trim()) ||
        (typeof specs.segment === "string" && specs.segment.trim()) ||
        (typeof specs.type === "string" && specs.type.trim().toLowerCase() !== "bike" && specs.type.trim()) ||
        "Без категории";

      const mediaUrls = Array.from(new Set([
        car.image_url ?? "",
        ...(Array.isArray(specs.gallery) ? specs.gallery.filter((value): value is string => typeof value === "string") : []),
        ...(Array.isArray(specs.images) ? specs.images.filter((value): value is string => typeof value === "string") : []),
        ...(Array.isArray(specs.photos) ? specs.photos.filter((value): value is string => typeof value === "string") : []),
        ...(Array.isArray(specs.image_urls) ? specs.image_urls.filter((value): value is string => typeof value === "string") : []),
      ].map((value) => value.trim()).filter(Boolean)));

      const availabilityRulesRaw = (
        car.availability_rules && typeof car.availability_rules === "object" && !Array.isArray(car.availability_rules)
          ? (car.availability_rules as Record<string, unknown>)
          : {}
      );
      const rulesType = typeof availabilityRulesRaw.type === "string" ? availabilityRulesRaw.type : "";
      const manualStatus = typeof availabilityRulesRaw.manual_status === "string"
        ? availabilityRulesRaw.manual_status
        : typeof availabilityRulesRaw.manualStatus === "string"
          ? availabilityRulesRaw.manualStatus
          : "";
      const isWeekend = [6, 7].includes(new Date().getDay() === 0 ? 7 : new Date().getDay());
      const blockedByRules =
        manualStatus === "busy" ||
        manualStatus === "unavailable" ||
        (rulesType === "weekends_only" && !isWeekend);

      const fallbackStatus: "available" | "busy" = blockedByRules ? "busy" : "available";
      const isServiceItem = car.type === "service" || specs.service === true || specs.service === 1;
      const fallbackLabel = isServiceItem
        ? ""
        : manualStatus === "busy"
          ? "Временно занят"
          : manualStatus === "unavailable"
            ? "Временно недоступен"
            : rulesType === "weekends_only" && !isWeekend
              ? "Доступен только по выходным"
              : "Свободен сегодня";

      return {
        id: car.id,
        title: car.type === "event" && typeof specs.title === "string" && specs.title.trim()
          ? specs.title.trim()
          : `${car.make} ${car.model}`.trim(),
        subtitle: (typeof specs.subtitle === "string" ? specs.subtitle : car.type === "event" ? "Событие" : "Доступно") as string,
        description: car.description ?? (typeof specs.description === "string" ? specs.description : "Подробности откроются в карточке"),
        imageUrl: mediaUrls[0] ?? "",
        mediaUrls,
        pricePerDay: car.type === "event" ? 0 : car.daily_price ?? 0,
        rentPriceLabel: (() => {
          if (car.type === "event") {
            const ticketPrice = Number(readPath(specs, ["ticket_price_rub"], 0));
            return ticketPrice > 0 ? `${ticketPrice.toLocaleString("ru-RU")} ₽ / билет` : "Условия участия уточняются";
          }
          const isServiceItem = car.type === "service" || specs.service === true || specs.service === 1;
          // 1. Pre-formatted label from specs (highest priority)
          const preformatted = readPath(specs, ["rent_price_label"], "");
          if (typeof preformatted === "string" && preformatted.trim().length > 0) {
            return preformatted.trim();
          }
          // 2. Service items: no "/ день" suffix — just show the price
          if (isServiceItem) {
            const price = Number(car.daily_price ?? 0);
            return price > 0 ? `${price.toLocaleString("ru-RU")} ₽` : "0 ₽";
          }
          // 3. Weekday + weekend dual pricing
          const weekday = Number(readPath(specs, ["rent_weekday"], 0));
          const weekend = Number(readPath(specs, ["rent_weekend"], 0));
          if (weekday > 0 && weekend > 0) {
            return `${weekday.toLocaleString("ru-RU")} ₽ будни / ${weekend.toLocaleString("ru-RU")} ₽ выходные`;
          }
          // 4. Weekday only
          if (weekday > 0) {
            return `${weekday.toLocaleString("ru-RU")} ₽ / день (будни)`;
          }
          // 5. Weekend only
          if (weekend > 0) {
            return `${weekend.toLocaleString("ru-RU")} ₽ / день (выходные)`;
          }
          // 6. Fallback to daily_price (only for non-service)
          return `${Number(car.daily_price ?? 0).toLocaleString("ru-RU")} ₽ / день`;
        })(),
        category: car.type === "event"
          ? (typeof specs.event_category === "string" ? specs.event_category : "Событие")
          : car.type === "equipment"
            ? EQUIPMENT_CATEGORY_LABELS[String(readPath(specs, ["category"], ""))] || subtype
            : subtype,
        availabilityStatus: car.type === "event" ? "available" : availabilityByVehicle.get(car.id)?.status ?? fallbackStatus,
        availabilityLabel: car.type === "event" ? "Анонс" : availabilityByVehicle.get(car.id)?.label ?? fallbackLabel,
        isHot:
          Number(car.daily_price ?? 0) >= 7000 ||
          Boolean(readPath(specs, ["is_hot"], false)) ||
          Boolean(readPath(specs, ["hot"], false)) ||
          /hot|🔥/i.test(String(readPath(specs, ["badge"], ""))),
        saleAvailable: (() => {
          const saleFlag = readPath<unknown>(specs, ["sale"], "");
          return saleFlag === 1 || saleFlag === true || ["1", "true"].includes(String(saleFlag).toLowerCase());
        })(),
        salePrice:
          Number(readPath(specs, ["sale_price"], 0)) > 0
            ? Number(readPath(specs, ["sale_price"], 0))
            : Number(readPath(specs, ["purchase_price"], 0)) > 0
              ? Number(readPath(specs, ["purchase_price"], 0))
              : null,
        // FIX (iter14): raw specs used to ship the FULL JSONB to every
        // catalog visitor — including INTERNAL keys (subrenter_chat_id,
        // VIN, plate, insurance, odometer, salary tier, purchase price).
        // Strip them server-side; clients only read public display keys
        // (accessories/badge/category/dailyPrice/deposit_rub/features/
        // materials/sale/sizes/spec_labels/video*).
        rawSpecs: { ...sanitizePublicRawSpecs(specs), ...(car.type === "event" ? { occurrences: publicEventOccurrences.get(car.id) ?? [] } : {}) },
        type: car.type,
        reviewSummary: buildReviewSummary(reviewsByBike.get(car.id) ?? []),
        specs: (() => {
          const labels = specs.spec_labels && typeof specs.spec_labels === "object" && !Array.isArray(specs.spec_labels)
            ? (specs.spec_labels as Record<string, unknown>)
            : {};
          const hiddenSpecKeys = new Set([
            "subtitle",
            "description",
            "segment",
            "subtype",
            "bike_subtype",
            "type",
            "spec_labels",
            "hidden",
            "is_hot",
            "hot",
            "badge",
            "sale",
            "sale_price",
            "purchase_price",
            "rent_price_label",
            "gallery",
            "images",
            "photos",
            "image_urls",
            "bike_engine_spec_line_1",
            "bike_engine_spec_line_2",
            "bike_engine_spec_line_3",
            // Service-consultation keys (2027-01-02, boss: desinfection cards
            // rendered whole sentences as balloons). These describe the flow,
            // not the item: details/preparation are paragraphs, service_code /
            // booking_* are routing flags. The item modal reads them from
            // rawSpecs — hiding them here only clears the display specs.
            "service",
            "service_code",
            "details",
            "preparation",
            "booking_mode",
            "booking_enabled",
          ]);
          const priorityKeys = ["power", "top_speed", "engine", "range", "acceleration", "torque", "weight", "capacity", "condition"];
          // condition spec (новое/б-у) — сырые значения из JSONB → RU-лейблы.
          // (в priorityKeys — чтобы «Состояние» гарантированно попадало в топ-4
          // specs-строки карточки, как обещает gold-standard schema §6 п.8)
          const CONDITION_VALUE_LABELS: Record<string, string> = {
            new: "Новое",
            used: "Б/у",
          };

          return Object.entries(specs)
            .filter(([, value]) => typeof value === "string" || typeof value === "number")
            .filter(([key]) => !hiddenSpecKeys.has(key))
            .sort((a, b) => {
              const aPriority = priorityKeys.indexOf(a[0]);
              const bPriority = priorityKeys.indexOf(b[0]);
              if (aPriority >= 0 && bPriority >= 0) return aPriority - bPriority;
              if (aPriority >= 0) return -1;
              if (bPriority >= 0) return 1;
              return 0;
            })
            .slice(0, 4)
            .map(([key, value]) => ({
              label: typeof labels[key] === "string" && String(labels[key]).trim().length > 0
                ? String(labels[key]).trim()
                : key.replace(/_/g, " "),
              // condition (новое/б-у, 2026-09-22): человекочитаемые значения
              // вместо сырых "new"/"used" — specs-строка карточки и модалки.
              value:
                key === "condition"
                  ? CONDITION_VALUE_LABELS[String(value).trim().toLowerCase()] ?? String(value)
                  : String(value),
            }));
        })(),
      };
      });

    // Round 9 (UX review U1): stamp published event items with their next
    // occurrence — the card badge makes the date visible pre-click.
    for (const item of items) {
      if (item.type === "event" && item.rawSpecs?.event_status === "published") {
        item.eventStartsAt = nextStartByCar.get(item.id) ?? null;
        item.eventTimezone = nextTzByCar.get(item.id) ?? null;
      }
    }

    return {
      crew: {
        ...hydratedCrew,
        catalog: {
          categories:
            hydratedCrew.catalog.categories.length > 0
              ? normalizeCatalogOrder(hydratedCrew.catalog.categories)
              : normalizeCatalogOrder(items.map((item) => item.category)),
          quickLinks: hydratedCrew.catalog.quickLinks,
          tickerItems: hydratedCrew.catalog.tickerItems.filter((item) => item.text.trim().length > 0),
          promoBanners: hydratedCrew.catalog.promoBanners.filter((item) => item.title.trim().length > 0),
          adCards: hydratedCrew.catalog.adCards.filter((item) => item.title.trim().length > 0),
          showcaseGroups: hydratedCrew.catalog.showcaseGroups,
        },
        footer: hydratedCrew.footer,
      },
      items,
    };
  } catch (error) {
    logger.error("[franchize] unexpected getFranchizeBySlug failure", error);
    return { crew: emptyCrew(safeSlug), items: [] };
  }
}

export async function markCrewBikesAvailable(slug: string) {
  const safeSlug = slug?.trim().toLowerCase().replace(/\s+/g, "-");
  if (!safeSlug) {
    return { success: false, error: "slug is required" };
  }

  const { data: crew, error: crewError } = await supabaseAdmin
    .from("crews")
    .select("id")
    .eq("slug", safeSlug)
    .maybeSingle();

  if (crewError || !crew) {
    return { success: false, error: crewError?.message || "crew not found" };
  }

  const { data: cars, error: carsError } = await supabaseAdmin
    .from("cars")
    .select("id, availability_rules")
    .eq("crew_id", crew.id)
    // task246 (2026-12-16): + "snowmobile", "quadro" — the IRBIS winter
    // machines in vip-bike are sale rows of those types and must flip to
    // available together with the rest of the ridden fleet.
    .in("type", ["bike", "ebike", "snowmobile", "quadro"]);

  if (carsError) {
    return { success: false, error: carsError.message };
  }

  for (const car of cars ?? []) {
    const currentRules = (car.availability_rules && typeof car.availability_rules === "object" && !Array.isArray(car.availability_rules))
      ? (car.availability_rules as Record<string, unknown>)
      : {};

    const nextRules = {
      ...currentRules,
      manual_status: "available",
      initialized_by: "markCrewBikesAvailable",
      initialized_at: new Date().toISOString(),
    };

    const { error } = await supabaseAdmin
      .from("cars")
      .update({ availability_rules: nextRules })
      .eq("id", car.id);

    if (error) {
      return { success: false, error: error.message };
    }
  }

  return { success: true };
}

function splitCsv(text: string): string[] {
  return text
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

function normalizeCampaignHref(href: string, slug: string): string {
  const clean = href.trim();
  if (!clean) {
    return `/franchize/${slug}#catalog-sections`;
  }

  if (clean.startsWith("http://") || clean.startsWith("https://") || clean.startsWith("mailto:") || clean.startsWith("tel:")) {
    return clean;
  }

  return withSlug(clean, slug);
}

function trimCampaignTitle(title: string, fallback: string): string {
  const normalized = title.replace(/\s+/g, " ").trim();
  if (!normalized) {
    return fallback;
  }

  return normalized.length > 72 ? `${normalized.slice(0, 69)}...` : normalized;
}

function parsePromoBanners(lines: string, slug: string): Array<{ id: string; title: string; subtitle: string; code: string; href: string; imageUrl: string; activeFrom: string; activeTo: string; priority: number; ctaLabel: string }> {
  return lines
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const [id, title, subtitle, code, href, imageUrl, activeFrom, activeTo, priority, ctaLabel] = line.split("|").map((value) => value.trim());
      return {
        id: id || `promo-${index + 1}`,
        title: trimCampaignTitle(title || "", `Promo ${index + 1}`),
        subtitle: subtitle || "",
        code: code || "",
        href: normalizeCampaignHref(href || "", slug),
        imageUrl: imageUrl || "",
        activeFrom: activeFrom || "",
        activeTo: activeTo || "",
        priority: Number.isFinite(Number(priority)) ? Number(priority) : 50,
        ctaLabel: ctaLabel || "Открыть",
      };
    });
}

function parseAdCards(lines: string, slug: string): Array<{ id: string; title: string; subtitle: string; href: string; imageUrl: string; badge: string; activeFrom: string; activeTo: string; priority: number; ctaLabel: string }> {
  return lines
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const [id, title, subtitle, href, imageUrl, badge, activeFrom, activeTo, priority, ctaLabel] = line.split("|").map((value) => value.trim());
      return {
        id: id || `ad-${index + 1}`,
        title: trimCampaignTitle(title || "", `Анонс ${index + 1}`),
        subtitle: subtitle || "",
        href: normalizeCampaignHref(href || "", slug),
        imageUrl: imageUrl || "",
        badge: badge || "Анонс",
        activeFrom: activeFrom || "",
        activeTo: activeTo || "",
        priority: Number.isFinite(Number(priority)) ? Number(priority) : 40,
        ctaLabel: ctaLabel || "Подробнее",
      };
    });
}

function parseMenuLinks(lines: string, slug: string): Array<{ label: string; href: string }> {
  return lines
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, href] = line.split("|").map((value) => value.trim());
      return {
        label: label || "Ссылка",
        href: withSlug(href || `/franchize/${slug}`, slug),
      };
    });
}

function normalizeCatalogOrder(categories: string[]): string[] {
  const unique = Array.from(new Set(categories.filter(Boolean)));
  const regular = unique.filter((category) => !category.toLowerCase().includes("wbitem"));
  const wbItems = unique.filter((category) => category.toLowerCase().includes("wbitem"));
  return [...regular, ...wbItems];
}

async function resolveFranchizeEditorAccess(
  claimedActorUserId: string | undefined,
  crew: { id: string; owner_id?: string | null },
  initData?: string,
): Promise<string | null> {
  // Never authorize a server action from a browser-supplied Telegram ID alone.
  const actorUserId = await resolveServerActorUserId({ claimedActorUserId, initData });
  if (!actorUserId) return null;

  const { data: user } = await supabaseAdmin
    .from("users")
    .select("role, status, metadata")
    .eq("user_id", actorUserId)
    .maybeSingle();

  const userMetadata = (user?.metadata ?? {}) as UnknownRecord;
  const isAdmin = user?.status === "admin"
    || user?.role === "admin"
    || user?.role === "vprAdmin"
    || userMetadata.role === "admin"
    || userMetadata.status === "admin";
  if (isAdmin || (crew.owner_id && crew.owner_id === actorUserId)) return actorUserId;

  const { data: membership } = await supabaseAdmin
    .from("crew_members")
    .select("role, membership_status")
    .eq("crew_id", crew.id)
    .eq("user_id", actorUserId)
    .maybeSingle();

  return membership?.membership_status === "active"
    && ["owner", "admin", "co_owner"].includes(membership.role || "")
    ? actorUserId
    : null;
}

async function toFranchizeConfigInput(crew: UnknownRecord, slug: string, includePrivateSecrets = false): Promise<FranchizeConfigInput> {
  const metadata = (crew.metadata ?? {}) as UnknownRecord;
  const franchize = (metadata.franchize ?? {}) as UnknownRecord;
  const themePalette = resolvePaletteByMode(franchize);
  const lightPalette = {
    bgBase: readPath(franchize, ["theme", "palettes", "light", "bgBase"], readPath(franchize, ["theme", "palette", "light", "bgBase"], defaultFranchizeConfig.lightBgBase)),
    bgCard: readPath(franchize, ["theme", "palettes", "light", "bgCard"], readPath(franchize, ["theme", "palette", "light", "bgCard"], defaultFranchizeConfig.lightBgCard)),
    accentMain: readPath(franchize, ["theme", "palettes", "light", "accentMain"], readPath(franchize, ["theme", "palette", "light", "accentMain"], defaultFranchizeConfig.lightAccentMain)),
    accentMainHover: readPath(franchize, ["theme", "palettes", "light", "accentMainHover"], readPath(franchize, ["theme", "palette", "light", "accentMainHover"], defaultFranchizeConfig.lightAccentMainHover)),
    textPrimary: readPath(franchize, ["theme", "palettes", "light", "textPrimary"], readPath(franchize, ["theme", "palette", "light", "textPrimary"], defaultFranchizeConfig.lightTextPrimary)),
    textSecondary: readPath(franchize, ["theme", "palettes", "light", "textSecondary"], readPath(franchize, ["theme", "palette", "light", "textSecondary"], defaultFranchizeConfig.lightTextSecondary)),
    borderSoft: readPath(franchize, ["theme", "palettes", "light", "borderSoft"], readPath(franchize, ["theme", "palette", "light", "borderSoft"], defaultFranchizeConfig.lightBorderSoft)),
  };
  const menuLinks = readArrayPath<UnknownRecord>(franchize, ["header", "menuLinks"], fallbackMenuLinks(slug)).map((link) => ({
    label: readPath(link, ["label"], "Ссылка"),
    href: withSlug(readPath(link, ["href"], `/franchize/${slug}`), slug),
  }));

  // Private contract defaults and document templates are only loaded for an
  // actor whose identity and crew-edit permission were verified server-side.
  const crewSecrets = includePrivateSecrets
    ? await getCrewSensitiveDataOrDefault(slug, { source: "toFranchizeConfigInput" })
    : { contractDefaults: {}, docTemplates: {} };
  const contractDefaults = (crewSecrets.contractDefaults ?? {}) as UnknownRecord;
  const defaults = (readPath(contractDefaults, ["defaults"], {}) ?? {}) as UnknownRecord;
  const docTemplates = (crewSecrets.docTemplates ?? {}) as UnknownRecord;

  return {
    ...defaultFranchizeConfig,
    slug,
    brandName: readPath(franchize, ["branding", "name"], (crew.name as string) ?? defaultFranchizeConfig.brandName),
    tagline: readPath(franchize, ["branding", "tagline"], defaultFranchizeConfig.tagline),
    logoUrl: readPath(franchize, ["branding", "logoUrl"], (crew.logo_url as string) ?? "") ?? "",
    themeMode: readPath(franchize, ["theme", "mode"], defaultTheme.mode),
    bgBase: readPath(themePalette, ["bgBase"], defaultTheme.palette.bgBase),
    bgCard: readPath(themePalette, ["bgCard"], defaultTheme.palette.bgCard),
    accentMain: readPath(themePalette, ["accentMain"], defaultTheme.palette.accentMain),
    accentMainHover: readPath(themePalette, ["accentMainHover"], defaultTheme.palette.accentMainHover),
    textPrimary: readPath(themePalette, ["textPrimary"], defaultTheme.palette.textPrimary),
    textSecondary: readPath(themePalette, ["textSecondary"], defaultTheme.palette.textSecondary),
    borderSoft: readPath(themePalette, ["borderSoft"], defaultTheme.palette.borderSoft),
    lightBgBase: lightPalette.bgBase,
    lightBgCard: lightPalette.bgCard,
    lightAccentMain: lightPalette.accentMain,
    lightAccentMainHover: lightPalette.accentMainHover,
    lightTextPrimary: lightPalette.textPrimary,
    lightTextSecondary: lightPalette.textSecondary,
    lightBorderSoft: lightPalette.borderSoft,
    phone: readPath(franchize, ["contacts", "phone"], readPath(franchize, ["footer", "phone"], "")),
    email: readPath(franchize, ["contacts", "email"], readPath(franchize, ["footer", "email"], "")),
    address: readPath(franchize, ["contacts", "address"], readPath(franchize, ["footer", "address"], "")),
    telegram: readPath(franchize, ["contacts", "telegram"], ""),
    mapGps: readPath(franchize, ["contacts", "map", "gps"], ""),
    mapImageUrl: readPath(franchize, ["contacts", "map", "imageUrl"], ""),
    mapBoundsTop: String(readPath(franchize, ["contacts", "map", "bounds", "top"], DEFAULT_MAP_BOUNDS.top)),
    mapBoundsBottom: String(readPath(franchize, ["contacts", "map", "bounds", "bottom"], DEFAULT_MAP_BOUNDS.bottom)),
    mapBoundsLeft: String(readPath(franchize, ["contacts", "map", "bounds", "left"], DEFAULT_MAP_BOUNDS.left)),
    mapBoundsRight: String(readPath(franchize, ["contacts", "map", "bounds", "right"], DEFAULT_MAP_BOUNDS.right)),
    socialLinksText: extractFooterSocialLinks(franchize, readPath(franchize, ["contacts", "telegram"], ""))
      .map((entry) => `${entry.label}|${entry.href}`)
      .join("\n"),
    menuLinksText: menuLinks
      .map((entry) => `${readPath(entry, ["label"], "Ссылка")}|${readPath(entry, ["href"], `/franchize/${slug}`)}`)
      .join("\n"),
    categoryOrderText: readArrayPath<string>(franchize, ["catalog", "groupOrder"]).join(", "),
    promoBannersText: readArrayPath<unknown>(franchize, ["catalog", "promoBanners"])
      .map((entry: unknown, index: number) => {
        const row = (entry ?? {}) as UnknownRecord;
        return [
          readPath(row, ["id"], `promo-${index + 1}`),
          readPath(row, ["title"], ""),
          readPath(row, ["subtitle"], ""),
          readPath(row, ["code"], ""),
          readPath(row, ["href"], ""),
          readPath(row, ["imageUrl"], ""),
          readPath(row, ["activeFrom"], ""),
          readPath(row, ["activeTo"], ""),
          String(readPath(row, ["priority"], 50)),
          readPath(row, ["ctaLabel"], ""),
        ].join("|");
      })
      .join("\n"),
    adCardsText: readArrayPath<unknown>(franchize, ["catalog", "adCards"])
      .map((entry: unknown, index: number) => {
        const row = (entry ?? {}) as UnknownRecord;
        return [
          readPath(row, ["id"], `ad-${index + 1}`),
          readPath(row, ["title"], ""),
          readPath(row, ["subtitle"], ""),
          readPath(row, ["href"], ""),
          readPath(row, ["imageUrl"], ""),
          readPath(row, ["badge"], ""),
          readPath(row, ["activeFrom"], ""),
          readPath(row, ["activeTo"], ""),
          String(readPath(row, ["priority"], 40)),
          readPath(row, ["ctaLabel"], ""),
        ].join("|");
      })
      .join("\n"),
    allowPromo: readPath(franchize, ["order", "allowPromo"], true),
    deliveryModesText: readArrayPath<string>(franchize, ["order", "deliveryModes"], DEFAULT_DELIVERY_MODES_TEXT.split(", ")).join(", "),
    paymentOptionsText: readArrayPath<string>(franchize, ["order", "paymentOptions"], DEFAULT_PAYMENT_OPTIONS_TEXT.split(", ")).join(", "),
    defaultMode: readPath(franchize, ["order", "defaultMode"], "pickup"),
    issuerName: readPath(defaults, ["issuerName"], ""),
    issuerRepresentative: readPath(defaults, ["issuer_representative"], ""),
    includedMileage: String(readPath(defaults, ["included_mileage"], defaultFranchizeConfig.includedMileage)),
    overageRateRub: String(readPath(defaults, ["overage_rate"], defaultFranchizeConfig.overageRateRub)),
    bikeValueRub: String(readPath(defaults, ["bike_value_rub"], defaultFranchizeConfig.bikeValueRub)),
    bikeValueWords: readPath(defaults, ["bike_value_words"], defaultFranchizeConfig.bikeValueWords),
    lateReturnPenaltyRub: String(readPath(defaults, ["late_return_penalty_rub"], defaultFranchizeConfig.lateReturnPenaltyRub)),
    returnAddress: readPath(defaults, ["return_address"], defaultFranchizeConfig.returnAddress),
    contractDefaultsJson: JSON.stringify(contractDefaults, null, 2),
    docTemplatesJson: JSON.stringify(docTemplates, null, 2),
    advancedJson: JSON.stringify(franchize, null, 2),
    storageEnabled: (() => {
      const raw = readPath<unknown>(franchize, ["storage", "enabled"], slug === "vip-bike");
      return raw === true || raw === "true";
    })(),
    storageAddress: String(readPath(franchize, ["storage", "address"], "") ?? ""),
    storageDefaultMonthlyPriceRub: String(readPath(franchize, ["storage", "defaultMonthlyPriceRub"], "") ?? ""),
  };
}

export async function loadFranchizeConfigBySlug(slug: string, actorUserId?: string, initData?: string): Promise<FranchizeConfigState> {
  const safeSlug = normalizeCrewSlug(String(slug ?? ""));
  if (!safeSlug) {
    return { ok: false, message: "Сначала укажите slug экипажа." };
  }

  const { data: crew, error } = await supabaseAdmin.from("crews").select("id, slug, name, logo_url, metadata, owner_id").eq("slug", safeSlug).maybeSingle();
  if (error || !crew) {
    return { ok: false, message: "Экипаж с таким slug не найден." };
  }

  // actorUserId is a client claim, never an authorization credential.
  const verifiedActorUserId = await resolveFranchizeEditorAccess(actorUserId, { id: crew.id, owner_id: crew.owner_id }, initData);
  const canEdit = Boolean(verifiedActorUserId);

  return {
    ok: true,
    message: canEdit
      ? `Конфиг для ${safeSlug} загружен.`
      : `Конфиг для ${safeSlug} загружен в read-only режиме.`,
    // Do not leak private crew_secrets to visitors who merely know a slug.
    data: await toFranchizeConfigInput(crew as UnknownRecord, safeSlug, canEdit),
    canEdit,
  };
}

export async function saveFranchizeConfig(input: FranchizeConfigInput, actorUserId?: string, initData?: string): Promise<FranchizeConfigState> {
  const parsed = franchizeConfigSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Проверка не пройдена: проверьте обязательные поля формы.",
      errors: parsed.error.flatten().fieldErrors,
      data: input,
    };
  }

  // Never authorize writes using the caller-supplied Telegram ID alone.
  const verifiedActorUserId = await resolveServerActorUserId({ claimedActorUserId: actorUserId, initData });
  if (!verifiedActorUserId) {
    return { ok: false, message: "Не удалось подтвердить аккаунт. Откройте страницу из Telegram и повторите." };
  }

  const payload: FranchizeConfigInput = { ...parsed.data, logoUrl: parsed.data.logoUrl ?? "" };
  const normalizedSlug = normalizeCrewSlug(payload.slug);
  payload.slug = normalizedSlug;

  const { data: crew, error: crewError } = await supabaseAdmin.from("crews").select("id, slug, metadata, owner_id").eq("slug", normalizedSlug).maybeSingle();
  if (crewError || !crew) {
    return { ok: false, message: "Slug не найден: сохранение не выполнено.", data: payload };
  }

  const authorizedActorUserId = await resolveFranchizeEditorAccess(verifiedActorUserId, { id: crew.id, owner_id: crew.owner_id }, initData);
  if (!authorizedActorUserId) {
    return { ok: false, message: "Недостаточно прав: сохранять может только owner экипажа или all-admin.", data: payload, canEdit: false };
  }

  let advancedOverrides: UnknownRecord = {};
  if (payload.advancedJson.trim()) {
    try {
      const parsedJson = JSON.parse(payload.advancedJson) as unknown;
      if (parsedJson && typeof parsedJson === "object" && !Array.isArray(parsedJson)) {
        advancedOverrides = parsedJson as UnknownRecord;
      } else {
        return { ok: false, message: "Advanced JSON должен быть JSON-объектом, не массивом.", data: payload };
      }
    } catch {
      return { ok: false, message: "Advanced JSON должен быть валидным JSON-объектом.", data: payload };
    }
  }

  let contractDefaultsOverrides: UnknownRecord = {};
  if (payload.contractDefaultsJson.trim()) {
    try {
      const parsedJson = JSON.parse(payload.contractDefaultsJson) as unknown;
      if (parsedJson && typeof parsedJson === "object" && !Array.isArray(parsedJson)) {
        contractDefaultsOverrides = parsedJson as UnknownRecord;
      } else {
        return { ok: false, message: "Contract defaults JSON должен быть JSON-объектом, не массивом.", data: payload };
      }
    } catch {
      return { ok: false, message: "Contract defaults JSON должен быть валидным JSON-объектом.", data: payload };
    }
  }

  let docTemplatesOverrides: UnknownRecord = {};
  if (payload.docTemplatesJson.trim()) {
    try {
      const parsedJson = JSON.parse(payload.docTemplatesJson) as unknown;
      if (parsedJson && typeof parsedJson === "object" && !Array.isArray(parsedJson)) {
        docTemplatesOverrides = parsedJson as UnknownRecord;
      } else {
        return { ok: false, message: "Doc templates JSON должен быть JSON-объектом, не массивом.", data: payload };
      }
    } catch {
      return { ok: false, message: "Doc templates JSON должен быть валидным JSON-объектом.", data: payload };
    }
  }

  const baseMetadata = ((crew as UnknownRecord).metadata ?? {}) as UnknownRecord;
  const existingFranchize = (readPath(baseMetadata, ["franchize"], {}) ?? {}) as UnknownRecord;
  const menuLinks = parseMenuLinks(payload.menuLinksText, payload.slug);

  const sourceFranchize: UnknownRecord = {
    ...existingFranchize,
    ...advancedOverrides,
  };

  const franchizeMetadata: UnknownRecord = {
    ...sourceFranchize,
    version: readPath(sourceFranchize, ["version"], "2026-02-19-editor-v2"),
    enabled: readPath(sourceFranchize, ["enabled"], true),
    slug: payload.slug,
    branding: {
      ...(readPath(sourceFranchize, ["branding"], {}) as UnknownRecord),
      name: payload.brandName,
      tagline: payload.tagline,
      logoUrl: payload.logoUrl,
    },
    theme: {
      ...(readPath(sourceFranchize, ["theme"], {}) as UnknownRecord),
      mode: payload.themeMode,
      palette: {
        ...(readPath(sourceFranchize, ["theme", "palette"], {}) as UnknownRecord),
        bgBase: payload.themeMode.toLowerCase().includes("light") ? payload.lightBgBase : payload.bgBase,
        bgCard: payload.themeMode.toLowerCase().includes("light") ? payload.lightBgCard : payload.bgCard,
        accentMain: payload.themeMode.toLowerCase().includes("light") ? payload.lightAccentMain : payload.accentMain,
        accentMainHover: payload.themeMode.toLowerCase().includes("light") ? payload.lightAccentMainHover : payload.accentMainHover,
        textPrimary: payload.themeMode.toLowerCase().includes("light") ? payload.lightTextPrimary : payload.textPrimary,
        textSecondary: payload.themeMode.toLowerCase().includes("light") ? payload.lightTextSecondary : payload.textSecondary,
        borderSoft: payload.themeMode.toLowerCase().includes("light") ? payload.lightBorderSoft : payload.borderSoft,
      },
      palettes: {
        ...(readPath(sourceFranchize, ["theme", "palettes"], {}) as UnknownRecord),
        dark: {
          ...(readPath(sourceFranchize, ["theme", "palettes", "dark"], {}) as UnknownRecord),
          bgBase: payload.bgBase,
          bgCard: payload.bgCard,
          accentMain: payload.accentMain,
          accentMainHover: payload.accentMainHover,
          textPrimary: payload.textPrimary,
          textSecondary: payload.textSecondary,
          borderSoft: payload.borderSoft,
        },
        light: {
          ...(readPath(sourceFranchize, ["theme", "palettes", "light"], {}) as UnknownRecord),
          bgBase: payload.lightBgBase,
          bgCard: payload.lightBgCard,
          accentMain: payload.lightAccentMain,
          accentMainHover: payload.lightAccentMainHover,
          textPrimary: payload.lightTextPrimary,
          textSecondary: payload.lightTextSecondary,
          borderSoft: payload.lightBorderSoft,
        },
      },
    },
    header: {
      ...(readPath(sourceFranchize, ["header"], {}) as UnknownRecord),
      menuLinks,
    },
    footer: {
      ...(readPath(sourceFranchize, ["footer"], {}) as UnknownRecord),
      phone: payload.phone,
      email: payload.email,
      address: payload.address,
      socialLinks: parseSocialLinks(payload.socialLinksText),
    },
    contacts: {
      ...(readPath(sourceFranchize, ["contacts"], {}) as UnknownRecord),
      phone: payload.phone,
      email: payload.email,
      address: payload.address,
      telegram: payload.telegram,
      map: {
        ...(readPath(sourceFranchize, ["contacts", "map"], {}) as UnknownRecord),
        gps: payload.mapGps,
        imageUrl: payload.mapImageUrl,
        bounds: {
          ...(readPath(sourceFranchize, ["contacts", "map", "bounds"], {}) as UnknownRecord),
          top: Number(payload.mapBoundsTop),
          bottom: Number(payload.mapBoundsBottom),
          left: Number(payload.mapBoundsLeft),
          right: Number(payload.mapBoundsRight),
        },
      },
    },
    catalog: {
      ...(readPath(sourceFranchize, ["catalog"], {}) as UnknownRecord),
      groupOrder: splitCsv(payload.categoryOrderText),
      promoBanners: parsePromoBanners(payload.promoBannersText, payload.slug),
      adCards: parseAdCards(payload.adCardsText, payload.slug),
    },
    order: {
      ...(readPath(sourceFranchize, ["order"], {}) as UnknownRecord),
      allowPromo: payload.allowPromo,
      deliveryModes: splitCsv(payload.deliveryModesText),
      paymentOptions: splitCsv(payload.paymentOptionsText),
      defaultMode: payload.defaultMode,
    },
    // «Зимнее хранение» — editor fields (enabled/address/price) override, the
    // rest of the block (seasonStart/End, careDuties) is preserved for the
    // advancedJson path to manage.
    storage: {
      ...(readPath(sourceFranchize, ["storage"], {}) as UnknownRecord),
      enabled: payload.storageEnabled,
      address: payload.storageAddress,
      ...(Number(payload.storageDefaultMonthlyPriceRub) > 0
        ? { defaultMonthlyPriceRub: Math.round(Number(payload.storageDefaultMonthlyPriceRub)) }
        : {}),
    },
  };

  const mergedMetadata: UnknownRecord = {
    ...baseMetadata,
    franchize: franchizeMetadata,
  };

  const crewUpdate = supabaseAdmin
    .from("crews")
    .update({ metadata: mergedMetadata })
    .eq("id", crew.id);
  const guardedCrewUpdate = crew.owner_id === null
    ? crewUpdate.is("owner_id", null)
    : crewUpdate.eq("owner_id", crew.owner_id);
  const { data: updatedCrew, error: updateError } = await guardedCrewUpdate
    .select("id")
    .maybeSingle();
  if (updateError || !updatedCrew) {
    logger.error("[franchize] save config failed or crew ownership changed", updateError);
    return { ok: false, message: "Не удалось сохранить конфиг: экипаж изменился или доступ был отозван. Обновите страницу и повторите.", data: payload, canEdit: true };
  }

  const mergedContractDefaults: UnknownRecord = {
    ...contractDefaultsOverrides,
    defaults: {
      ...(readPath(contractDefaultsOverrides, ["defaults"], {}) as UnknownRecord),
      issuerName: payload.issuerName || defaultFranchizeConfig.issuerName,
      issuer_representative: payload.issuerRepresentative || defaultFranchizeConfig.issuerRepresentative,
      included_mileage: Number(payload.includedMileage) || Number(defaultFranchizeConfig.includedMileage),
      overage_rate: Number(payload.overageRateRub) || Number(defaultFranchizeConfig.overageRateRub),
      bike_value_rub: Number(payload.bikeValueRub) || Number(defaultFranchizeConfig.bikeValueRub),
      bike_value_words: payload.bikeValueWords || defaultFranchizeConfig.bikeValueWords,
      late_return_penalty_rub: Number(payload.lateReturnPenaltyRub) || Number(defaultFranchizeConfig.lateReturnPenaltyRub),
      return_address: payload.returnAddress || defaultFranchizeConfig.returnAddress,
    },
  };

  try {
    await saveCrewSensitiveData(payload.slug, {
      contractDefaults: mergedContractDefaults,
      docTemplates: docTemplatesOverrides,
    });
  } catch (error) {
    logger.error("[franchize] public config saved but private crew settings failed", error);
    return {
      ok: false,
      message: "Оформление витрины сохранено, но приватные настройки договора и документов — нет. Черновик оставлен; повторите сохранение.",
      data: payload,
      canEdit: true,
    };
  }

  return {
    ok: true,
    message: `Франшизный конфиг сохранён в crews.metadata.franchize для ${payload.slug}.`,
    data: payload,
    canEdit: true,
  };
}

function formatMoney(value: number): string {
  return Number(value || 0).toLocaleString("ru-RU");
}

/**
 * Convert a number to Russian words (used in testdrive contracts for
 * "price_words" and "deposit_words" template variables).
 * Supports numbers up to 999,999.
 */
function numberToWords(n: number): string {
  const units = ["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"];
  const teens = ["десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать"];
  const tens = ["", "", "двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"];
  const hundreds = ["", "сто", "двести", "триста", "четыреста", "пятьсот", "шестьсот", "семьсот", "восемьсот", "девятьсот"];

  if (n >= 1000000) return String(n);
  if (n >= 1000) {
    const th = Math.floor(n / 1000);
    const r = n % 1000;
    const lastTwo = th % 100, lastOne = th % 10;
    let w = "тысяч";
    if (lastTwo >= 11 && lastTwo <= 19) w = "тысяч";
    else if (lastOne === 1) w = "тысяча";
    else if (lastOne >= 2 && lastOne <= 4) w = "тысячи";
    return numberToWords(th) + " " + w + (r > 0 ? " " + numberToWords(r) : "");
  }
  if (n === 0) return "ноль";
  if (n < 10) return units[n];
  if (n < 20) return teens[n - 10];
  if (n < 100) {
    const t = Math.floor(n / 10), u = n % 10;
    return tens[t] + (u > 0 ? " " + units[u] : "");
  }
  if (n < 1000) {
    const h = Math.floor(n / 100), r = n % 100;
    return hundreds[h] + (r > 0 ? " " + numberToWords(r) : "");
  }
  return String(n);
}

const franchizePromoValidationSchema = z.object({
  slug: z.string().trim().min(1),
  code: z.string().trim().min(1),
  baseAmount: z.number().finite().nonnegative(),
});

type PromoValidationBanner = {
  title: string;
  subtitle: string;
  code: string;
  activeFrom: string;
  activeTo: string;
  ctaLabel: string;
  discountType: string;
  discountPercent: number;
  discountAmount: number;
  maxDiscount: number;
  minSubtotal: number;
};

function normalizePromoCode(value: string): string {
  return value.trim().replace(/\s+/g, "").toUpperCase();
}

// ── Built-in promo codes (2026-09-17, boss request «promoride») ──
// Codes that work on EVERY vitrine without any DB configuration. The
// percent path in extractPromoDiscount is hard-capped at 90%, so a
// "the whole order costs 0 ₽" promo needs its own constant. Returning
// discountAmount = baseAmount makes the checkout total exactly 0 and
// re-validates symmetrically inside resolveFranchizeCheckoutTotal.
// Still gated by the per-crew order.allowPromo switch below.
//
// Колесо фортуны (boss 2026-10-11): помимо full-кода PROMORIDE добавлены
// ХАРДКОДНЫЕ коды скидок с типом "fixed" (абсолютная ₽-скидка, capped по
// сумме заказа) и "percent" (процент от суммы). Сегменты колеса ссылаются
// на эти же коды — единый источник правды с wheel-of-fortune.ts, спека
// tests/franchize/wheel-promo.spec.ts сверяет обе стороны.
type BuiltInPromo = {
  title: string;
  description: string;
  /** full = 100% (заказ 0 ₽) · fixed = абсолютная скидка value ₽ · percent = value% */
  kind: "full" | "fixed" | "percent";
  /** ₽ для fixed, проценты для percent. Игнорируется для full. */
  value?: number;
};

/**
 * Семантика скидки, отдаваемая валидатором КЛИЕНТУ вместе с суммой
 * (boss codereview 2026-10-11, B1/B2): корзина должна уметь ПЕРЕСЧИТАТЬ
 * скидку при изменении состава заказа ровно так, как это сделает сервер
 * на чекауте — иначе показываем «бесплатный заказ», а сервер списывает
 * фиксированные 5 000 ₽ (B1) либо залипшую скидку от старой суммы (B2).
 * kind + value + maxDiscount полностью описывают математику сервера:
 *   full    → скидка = subtotal
 *   percent → скидка = round(subtotal * value / 100), cap 90% уже в value,
 *             затем min(subtotal, maxDiscount>0 ? maxDiscount : ∞)
 *   fixed   → скидка = min(value, subtotal), затем maxDiscount-кап
 *   bonus   → скидка 0 (описание/бонус без денег)
 */
export type FranchizePromoKind = "full" | "fixed" | "percent" | "bonus";

export type FranchizePromoSemantics = {
  promoKind: FranchizePromoKind;
  /** ₽ для fixed, проценты для percent, 0 для full/bonus. */
  promoValue: number;
  /** Абсолютный кап баннерного промо (0 — без капа). */
  promoMaxDiscount: number;
};

function builtInPromoSemantics(promo: BuiltInPromo): FranchizePromoSemantics {
  if (promo.kind === "full") return { promoKind: "full", promoValue: 0, promoMaxDiscount: 0 };
  if (promo.kind === "fixed") return { promoKind: "fixed", promoValue: promo.value ?? 0, promoMaxDiscount: 0 };
  return { promoKind: "percent", promoValue: Math.min(90, Math.max(0, Math.round(promo.value ?? 0))), promoMaxDiscount: 0 };
}

function builtInPromoDiscount(promo: BuiltInPromo, baseAmount: number): number {
  if (promo.kind === "full") return baseAmount;
  if (promo.kind === "fixed") return Math.min(Math.round(promo.value ?? 0), baseAmount);
  // percent — тот же жёсткий кап 90%, что и у extractPromoDiscount.
  const percent = Math.min(90, Math.max(0, Math.round(promo.value ?? 0)));
  return Math.min(baseAmount, Math.round((baseAmount * percent) / 100));
}

const BUILT_IN_PROMO_CODES: Record<string, BuiltInPromo> = {
  PROMORIDE: { kind: "full", title: "PROMORIDE", description: "100% скидка — заказ 0 ₽" },
  // ── Колесо фортуны (/franchize/<slug>/wheel) ──
  WHEEL1000: { kind: "fixed", value: 1000, title: "WHEEL1000", description: "Колесо фортуны — скидка 1 000 ₽" },
  WHEEL2000: { kind: "fixed", value: 2000, title: "WHEEL2000", description: "Колесо фортуны — скидка 2 000 ₽" },
  WHEEL5000: { kind: "fixed", value: 5000, title: "WHEEL5000", description: "Колесо фортуны — скидка 5 000 ₽" },
  WHEEL15: { kind: "percent", value: 15, title: "WHEEL15", description: "Колесо фортуны — скидка 15%" },
};

function parsePromoDate(value: string, boundary: "start" | "end"): Date | null {
  if (!value.trim()) return null;
  const date = new Date(boundary === "start" ? `${value}T00:00:00` : `${value}T23:59:59`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function isPromoActiveNow(banner: PromoValidationBanner, now = new Date()): boolean {
  const activeFrom = parsePromoDate(banner.activeFrom, "start");
  const activeTo = parsePromoDate(banner.activeTo, "end");
  return (!activeFrom || now >= activeFrom) && (!activeTo || now <= activeTo);
}

function readPromoNumber(banner: UnknownRecord, keys: string[]): number {
  for (const key of keys) {
    const value = readPath<unknown>(banner, [key], undefined);
    const numericValue = typeof value === "string" ? Number(value.replace(/\s+/g, "")) : Number(value);
    if (Number.isFinite(numericValue) && numericValue > 0) return numericValue;
  }
  return 0;
}

function capPromoDiscount(amount: number, baseAmount: number, maxDiscount: number): number {
  const cappedBySubtotal = Math.min(baseAmount, Math.round(amount));
  return maxDiscount > 0 ? Math.min(cappedBySubtotal, Math.round(maxDiscount)) : cappedBySubtotal;
}

// B1/B2 review (2026-10-11): вместе с суммой возвращаем СЕМАНТИКУ скидки,
// чтобы корзина пересчитывала её при изменении состава заказа так же, как
// сервер на чекауте (см. FranchizePromoSemantics).
function extractPromoDiscount(banner: PromoValidationBanner, baseAmount: number): { amount: number; description: string } & FranchizePromoSemantics {
  if (banner.discountPercent > 0) {
    const percent = Math.min(90, Math.max(1, banner.discountPercent));
    const amount = capPromoDiscount((baseAmount * percent) / 100, baseAmount, banner.maxDiscount);
    return { amount, description: `${percent}% скидка`, promoKind: "percent", promoValue: percent, promoMaxDiscount: banner.maxDiscount };
  }

  if (banner.discountAmount > 0) {
    const amount = capPromoDiscount(banner.discountAmount, baseAmount, banner.maxDiscount);
    return { amount, description: `${amount.toLocaleString("ru-RU")} ₽ скидка`, promoKind: "fixed", promoValue: banner.discountAmount, promoMaxDiscount: banner.maxDiscount };
  }

  const promoText = [banner.subtitle, banner.title, banner.ctaLabel, banner.code].filter(Boolean).join(" ");
  const percentMatch = promoText.match(/(?:-|скидка\s*)?(\d{1,2})\s*%/i);
  if (percentMatch) {
    const percent = Math.min(90, Math.max(1, Number(percentMatch[1])));
    const amount = capPromoDiscount((baseAmount * percent) / 100, baseAmount, banner.maxDiscount);
    return { amount, description: `${percent}% скидка`, promoKind: "percent", promoValue: percent, promoMaxDiscount: banner.maxDiscount };
  }

  const fixedRubMatch = promoText.match(/(?:-|скидка\s*)?(\d[\d\s]{2,})\s*(?:₽|руб\.?)/i);
  if (fixedRubMatch) {
    const fixedAmount = Number(fixedRubMatch[1].replace(/\s+/g, ""));
    if (Number.isFinite(fixedAmount) && fixedAmount > 0) {
      const amount = capPromoDiscount(fixedAmount, baseAmount, banner.maxDiscount);
      return { amount, description: `${amount.toLocaleString("ru-RU")} ₽ скидка`, promoKind: "fixed", promoValue: fixedAmount, promoMaxDiscount: banner.maxDiscount };
    }
  }

  return {
    amount: 0,
    description: banner.subtitle.trim() || banner.title.trim() || "Бонус применён",
    promoKind: "bonus",
    promoValue: 0,
    promoMaxDiscount: 0,
  };
}

export async function validateFranchizePromoCode(input: unknown): Promise<
  | { success: true; code: string; title: string; discountAmount: number; description: string } & FranchizePromoSemantics
  | { success: false; error: string }
> {
  const parsed = franchizePromoValidationSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Некорректный промокод." };
  }

  const slug = normalizeCrewSlug(parsed.data.slug);
  const code = normalizePromoCode(parsed.data.code);
  const baseAmount = Math.round(parsed.data.baseAmount);
  if (!slug || !code) return { success: false, error: "Введите промокод из активной акции." };
  if (baseAmount <= 0) return { success: false, error: "Промокод можно применить после добавления товаров в заказ." };

  const { data: crew, error } = await supabaseAdmin
    .from("crews")
    .select("metadata")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    logger.error("[franchize] promo validation crew lookup failed", error);
    return { success: false, error: "Не удалось проверить промокод. Попробуйте ещё раз." };
  }
  if (!crew) return { success: false, error: "Витрина для промокода не найдена." };

  const franchize = readPath<UnknownRecord>(crew.metadata, ["franchize"], {});
  if (!readPath(franchize, ["order", "allowPromo"], true)) {
    return { success: false, error: "Промокоды отключены для этой витрины." };
  }

  // Built-in codes (PROMORIDE + wheel-of-fortune codes) bypass the per-crew
  // banner list but still honor the allowPromo switch above.
  const builtInPromo = BUILT_IN_PROMO_CODES[code];
  if (builtInPromo) {
    return {
      success: true,
      code,
      title: builtInPromo.title,
      discountAmount: builtInPromoDiscount(builtInPromo, baseAmount),
      description: builtInPromo.description,
      ...builtInPromoSemantics(builtInPromo),
    };
  }

  const availablePromos = readArrayPath<unknown>(franchize, ["catalog", "promoBanners"])
    .map((item: unknown): PromoValidationBanner => {
      const banner = (item ?? {}) as UnknownRecord;
      const discountType = readPath(banner, ["discountType"], readPath(banner, ["discount_type"], "")).toLowerCase();
      const discountValue = readPromoNumber(banner, ["discountValue", "discount_value"]);
      return {
        title: readPath(banner, ["title"], ""),
        subtitle: readPath(banner, ["subtitle"], ""),
        code: readPath(banner, ["code"], ""),
        activeFrom: readPath(banner, ["activeFrom"], ""),
        activeTo: readPath(banner, ["activeTo"], ""),
        ctaLabel: readPath(banner, ["ctaLabel"], ""),
        discountType,
        discountPercent: readPromoNumber(banner, ["discountPercent", "discount_percent", "percent"]) || (discountType === "percent" ? discountValue : 0),
        discountAmount: readPromoNumber(banner, ["discountAmount", "discount_amount", "amountRub", "amount_rub"]) || (discountType === "fixed" ? discountValue : 0),
        maxDiscount: readPromoNumber(banner, ["maxDiscount", "max_discount", "maxDiscountRub", "max_discount_rub"]),
        minSubtotal: readPromoNumber(banner, ["minSubtotal", "min_subtotal", "minAmount", "min_amount"]),
      };
    })
    .filter((banner) => normalizePromoCode(banner.code).length > 0);

  if (availablePromos.length === 0) return { success: false, error: "Для этой витрины сейчас нет промокодов." };

  const matchedPromo = availablePromos.find((banner) => normalizePromoCode(banner.code) === code);
  if (!matchedPromo) return { success: false, error: "Промокод не найден. Проверьте код с карточки акции." };
  if (!isPromoActiveNow(matchedPromo)) return { success: false, error: "Срок действия промокода уже не активен для выбранной витрины." };
  if (matchedPromo.minSubtotal > 0 && baseAmount < matchedPromo.minSubtotal) {
    return { success: false, error: `Минимальная сумма для промокода — ${matchedPromo.minSubtotal.toLocaleString("ru-RU")} ₽.` };
  }

  const discount = extractPromoDiscount(matchedPromo, baseAmount);
  return {
    success: true,
    code,
    title: matchedPromo.title || code,
    discountAmount: discount.amount,
    description: discount.description,
    promoKind: discount.promoKind,
    promoValue: discount.promoValue,
    promoMaxDiscount: discount.promoMaxDiscount,
  };
}

async function resolveFranchizeCheckoutTotal(
  payload: z.infer<typeof franchizeOrderInvoiceSchema>,
): Promise<
  | { success: true; totalAmount: number; promoCode?: string; promoTitle?: string; promoDiscount: number }
  | { success: false; error: string }
> {
  const baseAmount = Math.round(payload.subtotal + payload.extrasTotal);
  const code = normalizePromoCode(payload.promoCode ?? "");
  if (!code) return { success: true, totalAmount: baseAmount, promoDiscount: 0 };

  const result = await validateFranchizePromoCode({ slug: payload.slug, code, baseAmount });
  if (!result.success) return result;

  const expectedDiscount = Math.min(result.discountAmount, baseAmount);
  const submittedDiscount = Math.min(Math.round(payload.promoDiscount ?? 0), baseAmount);
  if (submittedDiscount !== expectedDiscount) {
    return { success: false, error: "Сумма промокода изменилась. Примените промокод ещё раз перед отправкой." };
  }

  return {
    success: true,
    totalAmount: Math.max(0, baseAmount - expectedDiscount),
    promoCode: result.code,
    promoTitle: result.title,
    promoDiscount: expectedDiscount,
  };
}

function parseDurationDays(rawDuration: string): number {
  const normalized = String(rawDuration || "").toLowerCase();
  const numericMatch = normalized.match(/\d+/);
  const days = numericMatch ? Number(numericMatch[0]) : 1;
  if (!Number.isFinite(days) || days <= 0) {
    return 1;
  }
  return days;
}

/**
 * Testdrive doc rule (2026-09-11, mirrors the battle-tested bot /testdrive):
 * a testdrive contract must carry AT LEAST ONE identity document — a passport
 * (series + number) OR a driver's license (series + number). Rental contracts
 * keep their own operator-driven identity flow.
 * Thrown from the checkout entries BEFORE any notification-log write so a
 * failed attempt can be fixed and retried without tripping the idempotency
 * guard (a pending franchize_order_notifications row would swallow the retry).
 */
function assertTestdriveIdentityDocs(payload: {
  flowType?: string;
  cartLines?: Array<{ options?: { action?: string; duration?: string } | null }>;
  passportSeries?: unknown;
  passportNumber?: unknown;
  hasLicense?: unknown;
  licenseSeries?: unknown;
  licenseNumber?: unknown;
}): void {
  // reviewer R3 follow-up: the identity gate must cover PER-LINE testdrives
  // too — since a testdrive line inside a rental/mixed cart produces a real
  // testdrive doc, that doc must never leave without a passport OR licence
  // (same rule as the global testdrive flow).
  const hasPerLineTestdrive = (payload.cartLines ?? []).some(
    (line) => line.options?.action === "testdrive" || line.options?.duration === "10 минут",
  );
  if (payload.flowType !== "testdrive" && !hasPerLineTestdrive) return;
  const tdPassportFilled = String(payload.passportSeries || "").trim().length > 0
    && String(payload.passportNumber || "").trim().length > 0;
  const tdLicenseFilled = payload.hasLicense !== false
    && String(payload.licenseSeries || "").trim().length > 0
    && String(payload.licenseNumber || "").trim().length > 0;
  if (!tdPassportFilled && !tdLicenseFilled) {
    throw new FranchizeOrderDocValidationError(["testdrive_passport_or_license"]);
  }
}

/**
 * Storage doc rule (2026-09-27, winter-storage flow): the OWNER signs the
 * storage contract (не арендатор), so his passport is mandatory (реквизиты
 * Владельца, раздел 11 шаблона) and the bike must be identified (марка) with
 * an agreed estimated value (п. 1.3 — the liability anchor, п. 5.1).
 * Validated before any writes so the owner can fix the data and retry.
 */
function assertStorageIdentityDocs(payload: {
  flowType?: string;
  passportSeries?: unknown;
  passportNumber?: unknown;
  storageDetails?: unknown;
}): void {
  if (payload.flowType !== "storage") return;
  const ownerPassportFilled = String(payload.passportSeries || "").trim().length > 0
    && String(payload.passportNumber || "").trim().length > 0;
  const details = (payload.storageDetails ?? null) as Record<string, unknown> | null;
  const bikeDescribed = Boolean(String(details?.bikeMake ?? "").trim())
    && Boolean(Number(details?.bikeEstimatedValueRub) > 0);
  const missing: Array<"storage_owner_passport" | "storage_bike_details"> = [];
  if (!ownerPassportFilled) missing.push("storage_owner_passport");
  if (!bikeDescribed) missing.push("storage_bike_details");
  if (missing.length > 0) {
    throw new FranchizeOrderDocValidationError(missing);
  }
}

/**
 * Crew config gate (2026-09-27 v3): a crew that switched «Зимнее хранение»
 * off in the admin/crewowner config must not receive new signed storage
 * orders — the editor checkbox promises «онлайн-заявка» off. Runs on BOTH
 * checkout paths (submitFranchizeOrderNotification + createFranchizeOrder-
 * Checkout), BEFORE any writes; throws the human storage_disabled phrase.
 *
 * 2026-09-29 (boss nuance 1): also RETURNS the resolved storage config so
 * the doc builder can stamp the SERVER-RESOLVED storage place (metadata
 * storage.address → crew default address from metadata → legacy literal)
 * instead of trusting the client-sent storageDetails.storageAddress.
 * Returns null only when the crew row itself is missing (unknown crew →
 * the existing crew-not-found paths handle it).
 */
async function resolveCrewStorageGate(
  slug: string,
  opts?: { extraFallbackAddress?: string },
): Promise<StorageCrewConfig | null> {
  const { data: crewRow } = await supabaseAdmin
    .from("crews")
    .select("slug, metadata, hq_location")
    .eq("slug", slug)
    .maybeSingle();
  if (!crewRow) return null; // unknown crew → the existing crew-not-found paths handle it
  const metadata = ((crewRow as { metadata?: Record<string, unknown> | null }).metadata ?? {}) as Record<string, unknown>;
  const franchizeMeta = (metadata.franchize ?? metadata) as Record<string, unknown>;
  const crewDefaultAddress = String(
    readPath(
      franchizeMeta,
      ["contacts", "address"],
      readPath(franchizeMeta, ["footer", "address"], (crewRow as { hq_location?: string | null }).hq_location ?? ""),
    ) ?? "",
  ).trim();
  // R1 (review fix 4): the contacts chain is ALWAYS the first fallback (the
  // doc path and the page must show the same place); the private
  // contractDefaults return/legal address is only the tier BELOW it.
  const config = resolveStorageConfig(franchizeMeta, String((crewRow as { slug?: string }).slug ?? slug), {
    fallbackAddress: crewDefaultAddress || opts?.extraFallbackAddress,
  });
  if (!config.enabled) {
    throw new FranchizeOrderDocValidationError(["storage_disabled"]);
  }
  return config;
}

async function assertStorageServiceEnabled(slug: string): Promise<void> {
  await resolveCrewStorageGate(slug);
}

type FranchizeOrderNotifyPayload = z.infer<typeof franchizeOrderInvoiceSchema> & {
  totalAmount: number;
  subtotal: number;
  extrasTotal: number;
};

type FranchizeOrderDocContactField = "renterBirthDate" | "renterPhone" | "renterEmail";
type FranchizeOrderDocRequiredField =
  | "renterPhone"
  | "testdrive_passport_or_license"
  | "storage_owner_passport"
  | "storage_bike_details"
  | "storage_disabled";
const FRANCHIZE_DOC_REQUIRED_FIELDS: FranchizeOrderDocRequiredField[] = ["renterPhone"];

type FranchizeOrderDocVariables = {
  renterBirthDate: string;
  renterPhone: string;
  renterEmail: string;
};

class FranchizeOrderDocValidationError extends Error {
  readonly missingFields: FranchizeOrderDocRequiredField[];

  constructor(missingFields: FranchizeOrderDocRequiredField[]) {
    // 2026-09-11: the testdrive field gets a human phrase — the message goes
    // straight to the renter's toast (submitFranchizeOrderNotification maps
    // DocValidationError → error.message).
    // 2026-09-27: storage fields get human phrases — the message goes
    // straight to the owner's toast (DocValidationError → error.message).
    const HUMAN_FIELD_PHRASES: Record<string, string> = {
      testdrive_passport_or_license:
        "Для договора тест-драйва заполните паспорт или водительское удостоверение (серия и номер) — достаточно одного.",
      storage_owner_passport:
        "Для договора хранения заполните паспорт владельца (серия и номер).",
      storage_bike_details:
        "Для договора хранения укажите марку мотоцикла и его оценочную стоимость.",
      storage_disabled:
        "Зимнее хранение сейчас недоступно в этом экипаже — напишите менеджеру в Telegram.",
    };
    super(
      missingFields.some((field) => HUMAN_FIELD_PHRASES[field])
        ? missingFields
            .map((field) => HUMAN_FIELD_PHRASES[field] ?? `Обязательное поле: ${field}.`)
            .join(" ")
        : `Для генерации договора не заполнены обязательные поля: ${missingFields.join(", ")}.`,
    );
    this.name = "FranchizeOrderDocValidationError";
    this.missingFields = missingFields;
  }
}

function formatDateDdMmYyyy(raw: string): string {
  const value = String(raw || '').trim();
  if (!value) return "";

  // Already in DD.MM.YYYY format (with 1-2 digit day/month and 4 digit year)
  if (/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(value)) {
    const parts = value.split('.');
    const day = String(Number(parts[0])).padStart(2, '0');
    const month = String(Number(parts[1])).padStart(2, '0');
    return `${day}.${month}.${parts[2]}`;
  }

  // Try YYYY-MM-DD format
  const isoMatch = value.match(/^\d{4}-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const [, month, day] = isoMatch;
    return `${String(Number(day)).padStart(2, '0')}.${String(Number(month)).padStart(2, '0')}.${value.slice(0, 4)}`;
  }

  // Fallback: try native Date parsing
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}.${month}.${date.getFullYear()}`;
}

function formatPhoneRu(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  const tail = digits.length === 11 && (digits.startsWith("7") || digits.startsWith("8"))
    ? digits.slice(1)
    : digits.length === 10
      ? digits
      : "";
  return tail.length === 10 ? `+7${tail}` : "";
}

/**
 * Human season length for the storage contract (п. 2.1 шаблона):
 * 17.10.2025 → 1.06.2026 (inclusive) = «7,5 месяца».
 * Lives in lib/storage-season.ts (pure, unit-tested); re-exported here for
 * the consolidated storage doc builder.
 */
function formatStorageMonthsLabel(startRaw: unknown, endRaw: unknown): string {
  return storageSeasonMonthsLabel(startRaw, endRaw);
}

function resolveFranchizeDocField(
  field: FranchizeOrderDocContactField,
  payload: FranchizeOrderNotifyPayload,
  userSensitive: UnknownRecord,
  fallbackValue: string,
): string {
  const payloadValue = readPath(payload as UnknownRecord, [field], "");
  const payloadNormalized = typeof payloadValue === "string" ? payloadValue.trim() : "";
  if (payloadNormalized) return payloadNormalized;
  const sensitiveValue = readPath(userSensitive, [field], "");
  const sensitiveNormalized = typeof sensitiveValue === "string" ? sensitiveValue.trim() : "";
  if (sensitiveNormalized) return sensitiveNormalized;
  return fallbackValue.trim();
}

/**
 * Payload contract for order-doc generation:
 * Required: renterPhone. Optional: renterBirthDate, renterEmail.
 * Priority source is strict: payload -> userSensitive -> fallback.
 * Valid example: { renterBirthDate: "15.03.1992", renterPhone: "+79001234567", renterEmail: "rider@crew.ru" }
 * Invalid example: { renterBirthDate: "", renterPhone: "12345" } // invalid RU phone.
 */
function resolveAndValidateFranchizeDocVariables(
  payload: FranchizeOrderNotifyPayload,
  userSensitive: UnknownRecord,
): FranchizeOrderDocVariables {
  // FIX: Web app client sends `birthDate`, not `renterBirthDate`.
  // Check both sources directly, then fall back to userSensitive chain.
  const rawBirthDate = String(readPath(payload, ["birthDate"], "") || readPath(payload, ["renterBirthDate"], "")).trim();
  const birthDate = formatDateDdMmYyyy(rawBirthDate || resolveFranchizeDocField("renterBirthDate", payload, userSensitive, ""));
  const normalizedBirthDate = birthDate || "указывается при выдаче";
  const phone = formatPhoneRu(resolveFranchizeDocField("renterPhone", payload, userSensitive, payload.phone || ""));
  const email = resolveFranchizeDocField("renterEmail", payload, userSensitive, "указывается при выдаче");
  if (!birthDate) {
    logger.warn("[franchize-doc] renterBirthDate missing in payload/userSensitive; using fallback placeholder");
  }

  // NOTE: keys are the REQUIRED subset (FRANCHIZE_DOC_REQUIRED_FIELDS) —
  // optional rule fields like testdrive_passport_or_license are enforced by
  // assertTestdriveIdentityDocs before the builder is reached.
  const requiredValues: Record<string, string> = {
    renterPhone: phone,
  };
  const missing = FRANCHIZE_DOC_REQUIRED_FIELDS.filter((field) => !requiredValues[field]);
  if (missing.length > 0) throw new FranchizeOrderDocValidationError(missing);

  return {
    renterBirthDate: normalizedBirthDate,
    renterPhone: phone,
    renterEmail: email,
  };
}

type FranchizeOrderFlowType = "rental" | "sale" | "mixed" | "testdrive" | "service" | "equipment" | "storage";

async function loadFranchizeDealTemplate(slug: string, flowType: FranchizeOrderFlowType): Promise<{ template: string; templateMode: "md" | "html" }> {
  const crewSensitive = await getCrewSensitiveDataOrDefault(slug, { source: "loadFranchizeDealTemplate" });
  const secureTemplateKey = flowType === "rental" ? "rentalDealTemplate" : flowType === "service" ? "serviceDealTemplate" : flowType === "equipment" ? "equipmentDealTemplate" : flowType === "storage" ? "storageDealTemplate" : "saleDealTemplate";
  const secureTemplate = readPath(crewSensitive.docTemplates ?? {}, [secureTemplateKey], "");
  if (typeof secureTemplate === "string" && secureTemplate.trim().length > 0) {
    // Auto-detect mode from stored template content
    const templateMode = /<[a-z][\s>]/i.test(secureTemplate.trimStart().slice(0, 200)) ? "html" as const : "md" as const;
    return { template: secureTemplate, templateMode };
  }

  // FIX: Both rental and sale flows now use the proper HTML templates
    // (aligned with /doc command which reads them directly via readFileSync).
    // Previously sale used SALE_DEAL_TEMPLATE_DEMO.md which produced the
    // "garbage truck" legacy contract output. Now both flows use .html.
    const isRental = flowType === "rental";
    const isTestdrive = flowType === "testdrive";
    const isService = flowType === "service";
    const isEquipment = flowType === "equipment";
    const isStorage = flowType === "storage";
    const localTemplateFile = isEquipment
      ? "EQUIPMENT_RENTAL_DEAL_TEMPLATE.html"
      : isRental
        ? "RENTAL_DEAL_TEMPLATE.html"
        : isTestdrive
          ? "TESTDRIVE_DEAL_TEMPLATE.html"
          : isService
            ? "SERVICE_DEAL_TEMPLATE.html"
            : isStorage
              ? "WINTER_STORAGE_TEMPLATE.html"
              : "SALE_DEAL_TEMPLATE.html";
    const defaultTemplateMode = "html" as const;

  // Check crew-specific template in crewDocs/ first
  const crewDocPath = path.join(process.cwd(), "docs", "crewDocs", `${slug}_${localTemplateFile}`);
  try {
    const crewTemplate = await readFile(crewDocPath, "utf8");
    if (crewTemplate.trim().length > 0) {
      logger.info(`[franchize] Using crew-specific template: ${slug}_${localTemplateFile}`);
      return { template: crewTemplate, templateMode: defaultTemplateMode };
    }
  } catch (crewDocErr) {
    logger.info(`[franchize] No crew-specific template for ${slug}, using general: ${localTemplateFile}`);
  }

  // Prefer local file (fast, no network hop, matches /doc behaviour)
  try {
    const localTemplatePath = path.join(process.cwd(), "docs", localTemplateFile);
    const localTemplate = await readFile(localTemplatePath, "utf8");
    if (localTemplate.trim().length > 0) {
      return { template: localTemplate, templateMode: defaultTemplateMode };
    }
  } catch (localErr) {
    logger.warn("[franchize] local template not found, falling back to remote", { flowType, localTemplateFile });
  }

  // Fallback: fetch from GitHub (for Vercel ephemeral builds that might
    // not have the docs/ folder synced)
    const remoteTemplateUrl = isEquipment
      ? "https://raw.githubusercontent.com/salavey13/carTest/main/docs/EQUIPMENT_RENTAL_DEAL_TEMPLATE.html"
      : isRental
        ? "https://raw.githubusercontent.com/salavey13/carTest/main/docs/RENTAL_DEAL_TEMPLATE.html"
        : isTestdrive
          ? "https://raw.githubusercontent.com/salavey13/carTest/main/docs/TESTDRIVE_DEAL_TEMPLATE.html"
          : isService
            ? "https://raw.githubusercontent.com/salavey13/cartTest/main/docs/SERVICE_DEAL_TEMPLATE.html"
            : isStorage
              ? "https://raw.githubusercontent.com/salavey13/carTest/main/docs/crewDocs/vip-bike_WINTER_STORAGE_TEMPLATE.html"
              : "https://raw.githubusercontent.com/salavey13/cartTest/main/docs/SALE_DEAL_TEMPLATE.html";
  try {
    const response = await fetch(remoteTemplateUrl, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`template fetch failed with ${response.status}`);
    }
    const remoteTemplate = await response.text();
    if (remoteTemplate.trim().length > 0) {
      return { template: remoteTemplate, templateMode: defaultTemplateMode };
    }
    throw new Error("template fetch returned empty content");
  } catch (error) {
    logger.error("[franchize] template load failed entirely", { flowType, error });
    throw new Error(`Failed to load contract template for flowType=${flowType}`);
  }
}

async function createFranchizeOrderNotificationLog(payload: FranchizeOrderNotifyPayload) {
  const snapshot = {
    ...payload,
    persistedAt: new Date().toISOString(),
  };

  const { data, error } = await supabaseAdmin
    .from("franchize_order_notifications")
    .insert({
      slug: payload.slug,
      order_id: payload.orderId,
      payload: snapshot,
      send_status: "pending",
      attempts: 1,
    })
    .select("id")
    .single();

  if (error) {
    throw new Error(`Failed to persist order snapshot: ${error.message}`);
  }

  return data.id as string;
}

async function updateFranchizeOrderNotificationLog(
  logId: string,
  patch: {
    send_status: "sent" | "failed";
    rendered_markdown?: string;
    doc_file_name?: string;
    last_error?: string;
  },
) {
  const { error } = await supabaseAdmin
    .from("franchize_order_notifications")
    .update({
      ...patch,
      updated_at: new Date().toISOString(),
    })
    .eq("id", logId);

  if (error) {
    logger.error("[franchize] failed to update franchize_order_notifications", { logId, error });
  }
}

async function buildFranchizeOrderDocAndNotify(payload: FranchizeOrderNotifyPayload) {
  const logId = await createFranchizeOrderNotificationLog(payload);

  try {
    const { data: cars, error: carsError } = await supabaseAdmin
      .from("cars")
      .select("id, make, model, specs, type, description")
      .in("id", payload.cartLines.map((line) => line.itemId));

    if (carsError) {
      logger.error("[franchize] failed to load cars for order doc", carsError);
    }

    const byId = new Map((cars || []).map((car) => [car.id, car]));

    // ── HOTFIX (2026-08-28, "prices summed as strings") ────────────────────
    // Several bikes store price fields as TEXT in specs JSONB, and the old
    // pricing calculator returned them raw — cart/order totals concatenated
    // ("10000" + 2000 → "100002000"). The calculator is fixed now, but users
    // on a stale cached Telegram WebApp frontend still submit old payloads,
    // and the retry path replays stored payloads that bypass zod. Sanitize +
    // heal everything server-side BEFORE any doc/rental/total is derived:
    // rental line totals are recomputed from bike specs, string-typed money
    // fields are coerced, garbage priceBreakdowns are dropped.
    try {
      const sanitizeResult = sanitizeFranchizeOrderMoneyFields(
        payload as never,
        byId as never,
        (message, meta) => logger.warn(message, meta),
      );
      if (sanitizeResult.healedLines > 0 || sanitizeResult.totalsRewritten) {
        logger.warn("[franchize] order money fields sanitized", {
          orderId: payload.orderId,
          ...sanitizeResult,
        });
      }
    } catch (sanitizeError) {
      // Never let sanitation itself kill an order — coercion failures just
      // leave the payload as delivered (zod already guarantees number types
      // for fresh submissions).
      logger.error("[franchize] order money sanitize failed (continuing)", {
        orderId: payload.orderId,
        error: sanitizeError instanceof Error ? sanitizeError.message : String(sanitizeError),
      });
    }

    const extrasRows = payload.extras.length
      ? payload.extras
          .map((extra) => `| ${extra.label} | 1 | ${formatMoney(extra.amount)} ₽ | ${formatMoney(extra.amount)} ₽ |`)
          .join("\n")
      : "| Без доп. опций | 0 | 0 ₽ | 0 ₽ |";

    // FIX (2026-08-27, "stuck at order stage"): re-derive the flow from the cart
    // lines server-side instead of blindly trusting payload.flowType. The client
    // used to compute flowType from `line.saleAvailable` (bike is ALSO listed
    // for sale), which flipped rental orders of sale-listed bikes into "sale" —
    // no rental row was created, the notification said "Новый заказ на покупку"
    // and the lead had no rental link. A line is a SALE line only when it has an
    // explicit buy-flow marker (action=buy / buyConfigId / buyPriceDelta>0 /
    // duration|auction = "покупка"/"buy"). If the client says sale/mixed but no
    // line actually carries a buy marker, downgrade to rental.
    const lineHasBuyMarker = (line: { options?: { action?: string; buyConfigId?: string; buyPriceDelta?: number; duration?: string; auction?: string } }) => {
      const o = line.options ?? {};
      if (String(o.action ?? "").trim().toLowerCase() === "buy") return true;
      if (typeof o.buyConfigId === "string" && o.buyConfigId.trim().length > 0) return true;
      if (typeof o.buyPriceDelta === "number" && o.buyPriceDelta > 0) return true;
      const duration = String(o.duration ?? "").trim().toLowerCase();
      const auction = String(o.auction ?? "").trim().toLowerCase();
      return duration === "покупка" || duration === "buy" || auction === "покупка" || auction === "buy";
    };
    const derivedSaleLineCount = payload.cartLines.filter((line) => lineHasBuyMarker(line as never)).length;
    const derivedFlowType: FranchizeOrderFlowType =
      (payload.flowType === "sale" || payload.flowType === "mixed") && derivedSaleLineCount === 0
        ? "rental"
        : payload.flowType === "rental" && derivedSaleLineCount > 0 && derivedSaleLineCount === payload.cartLines.length
          ? "sale"
          : payload.flowType === "rental" && derivedSaleLineCount > 0
            ? "mixed"
            : ((payload.flowType ?? "rental") as FranchizeOrderFlowType);
    if (derivedFlowType !== (payload.flowType ?? "rental")) {
      logger.warn("[franchize] flowType corrected server-side", {
        orderId: payload.orderId,
        clientFlowType: payload.flowType,
        derivedFlowType,
        derivedSaleLineCount,
        cartLines: payload.cartLines.length,
      });
    }

    const flowType = derivedFlowType as FranchizeOrderFlowType;
    const isSaleFlow = flowType === "sale" || flowType === "mixed";
    const isTestdrive = flowType === "testdrive";
    const isServiceFlow = flowType === "service";
    const isStorageFlow = flowType === "storage";
    // Testdrive identity is validated EARLIER (assertTestdriveIdentityDocs) —
    // before the notification-log write — so a failed attempt can be fixed
    // and retried without tripping the idempotency guard.

    // For mixed flow, determine each bike's individual flow type
    // based on whether it has rental pricing or sale pricing
    const bikeFlowTypes = payload.cartLines.map((line) => {
      if (isServiceFlow) return "service";
      if (isTestdrive) return "testdrive";
      if (isStorageFlow) return "storage";
      if (flowType === "sale") return "sale";
      // reviewer R2: a testdrive line inside a rental/mixed cart is a FREE
      // 10-minute ride — mark it per-line so it gets a testdrive doc (branch
      // below) and NO rental row / phantom deposit (mirrors the cart VM
      // markers in useFranchizeCartLines).
      if (line.options?.action === "testdrive" || line.options?.duration === "10 минут") return "testdrive";
      if (flowType === "rental") return "rental";
      // Mixed flow: check if this specific bike is for sale or rent
      const car = byId.get(line.itemId);
      const specs = (car?.specs as Record<string, unknown> | null) || {};
      const hasSalePrice = Boolean(specs.sale_price && Number(specs.sale_price) > 0);
      const hasRentalPrice = Boolean(line.pricePerDay && line.pricePerDay > 0);
      // If both, prefer sale (explicit sale intent)
      if (hasSalePrice) return "sale";
      if (hasRentalPrice) return "rental";
      // Default to rental
      return "rental";
    });

    const rentDays = Math.max(
      // reviewer R3 follow-up: a testdrive line's "10 минут" parsed as 10
      // DAYS and inflated every rental doc's rent_days in a mixed cart —
      // testdrive lines carry no rental period and are excluded here.
      ...payload.cartLines
        .filter((line) => line.options?.action !== "testdrive" && line.options?.duration !== "10 минут")
        .map((line) => parseDurationDays(line.options.duration)),
      1,
    );
    const rentStartDate = payload.rentalStartDate || payload.time;
    const rentEndDate = payload.rentalEndDate || payload.time;

    // Load templates based on what flow types are present in the cart.
    // For mixed flow, we need BOTH rental and sale templates so each bike
    // gets the correct one. For pure flows, only one template is loaded.
    const needsRentalTemplate = bikeFlowTypes.includes("rental");
    const needsSaleTemplate = bikeFlowTypes.includes("sale");
    const needsTestdriveTemplate = bikeFlowTypes.includes("testdrive");
    const needsServiceTemplate = bikeFlowTypes.includes("service");
    const needsStorageTemplate = bikeFlowTypes.includes("storage");

    let rentalTemplate: string | null = null;
    let saleTemplate: string | null = null;
    let testdriveTemplate: string | null = null;
    let serviceTemplate: string | null = null;
    let storageTemplate: string | null = null;
    let templateMode: "md" | "html" = "html";

    if (needsRentalTemplate) {
      const result = await loadFranchizeDealTemplate(payload.slug, "rental");
      rentalTemplate = result.template;
      templateMode = result.templateMode;
    }
    if (needsSaleTemplate) {
      const result = await loadFranchizeDealTemplate(payload.slug, "sale");
      saleTemplate = result.template;
      templateMode = result.templateMode;
    }
    if (needsTestdriveTemplate) {
      const result = await loadFranchizeDealTemplate(payload.slug, "testdrive");
      testdriveTemplate = result.template;
      templateMode = result.templateMode;
    }
    if (needsServiceTemplate) {
      const result = await loadFranchizeDealTemplate(payload.slug, "service");
      serviceTemplate = result.template;
      templateMode = result.templateMode;
    }
    if (needsStorageTemplate) {
      const result = await loadFranchizeDealTemplate(payload.slug, "storage");
      storageTemplate = result.template;
      templateMode = result.templateMode;
    }
    const privateReadContext = { source: "buildFranchizeOrderDocAndNotify", orderId: payload.orderId };
    const userSensitive = await getUserSensitiveDataOrDefault(payload.telegramUserId, privateReadContext);
    const crewSensitive = await getCrewSensitiveDataOrDefault(payload.slug, privateReadContext);
    const contractDefaults = (crewSensitive.contractDefaults ?? {}) as UnknownRecord;
    // FIX: contract_defaults in crew_secrets is a FLAT JSON object (not nested
    // under a "defaults" key). The old code did readPath(contractDefaults, ["defaults"], {})
    // which always returned {} because there is no nested "defaults" key.
    // This caused all org fields to fall back to "Franchize" / empty strings.
    const defaults = contractDefaults;
    const docIdentity = resolveAndValidateFranchizeDocVariables(payload, userSensitive);

    // Fetch verified rental secrets from past rentals — richest personal data source
    // Priority chain: rental secrets (verified OCR/past contract) > userSensitive > placeholder
    //
    // iter8: PHONE FALLBACK — the chat_id lookup misses returning renters whose
    // QR claim never landed (rent_{bike}_{sha} scan aborted / app crashed before
    // the startapp router ran). Their verified /doc secret sits with chat_id=NULL,
    // so the doc came out with placeholder passport lines. Fall back to matching
    // the crew's verified secrets by the order's phone (10-digit normalized).
    let rentalSecretsRecord = await getVerifiedRentalSecrets(payload.telegramUserId, payload.slug);
    if (!rentalSecretsRecord && payload.phone) {
      rentalSecretsRecord = await getUserRentalSecretsByPhone(payload.phone, payload.slug);
      if (rentalSecretsRecord) {
        logger.info("[franchize] rental secrets resolved via PHONE fallback", {
          orderId: payload.orderId,
          secretId: rentalSecretsRecord.id,
        });
      }
    }
    // Extract non-null string fields for convenient access in variables map
    const rentalSecrets: Record<string, string> = {};
    if (rentalSecretsRecord) {
      for (const [key, value] of Object.entries(rentalSecretsRecord)) {
        if (typeof value === "string" && value.trim().length > 0) {
          rentalSecrets[key] = value.trim();
        }
      }
    }

    // Parse driver license string into series/number if available
    let driverLicenseSeries = "";
    let driverLicenseNumber = "";
    const driverLicenseFull = rentalSecrets?.renter_driver_license || userSensitive.driverLicense || payload.renterDriverLicense || "";
    if (driverLicenseFull && driverLicenseFull !== "указывается при выдаче") {
      const dlParts = driverLicenseFull.trim().split(/\s+/);
      if (dlParts.length >= 3) {
        // Format: "12 34 567890" or "1234 567890"
        if (dlParts.length === 3 && dlParts[0].length <= 4 && dlParts[1].length <= 6) {
          driverLicenseSeries = dlParts[0];
          driverLicenseNumber = `${dlParts[1]} ${dlParts[2]}`;
        } else if (dlParts.length >= 2) {
          driverLicenseSeries = dlParts[0];
          driverLicenseNumber = dlParts.slice(1).join(" ");
        }
      }
    }

    // Parse passport string into series/number if available
    let passportSeries = "";
    let passportNumber = "";
    const passportFull = rentalSecrets?.renter_passport || userSensitive.passport || payload.renterPassport || "";
    if (passportFull && passportFull !== "указывается при выдаче") {
      const passParts = passportFull.trim().split(/\s+/);
      if (passParts.length >= 2) {
        passportSeries = passParts[0];
        passportNumber = passParts.slice(1).join(" ");
      }
    }

    // Build crew secrets object matching RentalCrewSecrets type
    // FIX: Key names must match the hydration SQL which uses camelCase
    // (organizationName, organizationShort, etc.), not snake_case.
    // readPath traverses nested paths, so we use readFirst for alternatives.
    //
    // FIX (iter9): fallbacks aligned with doc-manual.ts loadCrewSecrets
    // fallbacks (the /doc ground truth). Previously a failed/empty
    // crew_secrets read degraded the contract to "Сидоров Илья Олегович"
    // with EMPTY ОГРНИП/ИНН/bank lines — while /doc degraded to the full
    // ИП Воробьев Р.В. requisites. Both flows must degrade identically.
    const readFirst = (keys: string[], fallback: string): string => {
      for (const key of keys) {
        const val = readPath<string>(defaults, [key], "");
        if (val && typeof val === "string" && val.trim().length > 0) return val;
      }
      return fallback;
    };
    const crewSecrets: RentalCrewSecrets = {
      legalAddress: readFirst(["legalAddress", "legal_address"], "г. Нижний Новгород, пл. Комсомольская 2"),
      returnAddress: readFirst(["returnAddress", "return_address", "lessor_address"], "г. Нижний Новгород, пл. Комсомольская 2"),
      issuerName: readFirst(["issuerName", "issuer_name", "organizationShort", "organization_short"], "ИП Воробьев Р.В."),
      signatoryRole: readFirst(["issuer_signatory", "signatoryRole"], "Менеджер Мотосалона"),
      organizationRepresentative: readFirst(["organizationRepresentative", "organization_representative", "issuer_representative"], "ИП Воробьев Р.В."),
      organizationName: readFirst(["organizationName", "organization_name"], "Мотосалон ВипБайкЭлектро"),
      organizationShort: readFirst(["organizationShort", "organization_short"], "ИП Воробьев Р.В."),
      ogrnip: readFirst(["ogrnip", "OGRNIP"], "326527500025145"),
      inn: readFirst(["inn", "INN"], "525813643035"),
      bankAccount: readFirst(["bankAccount", "bank_account"], "40802810942710013083"),
      bankName: readFirst(["bankName", "bank_name"], "Волго-Вятский Банк ПАО Сбербанк"),
      bankCity: readFirst(["bankCity", "bank_city"], "г. Нижний Новгород"),
      bankCorrAccount: readFirst(["bankCorrAccount", "bank_corr_account"], "30101810900000000603"),
      email: readFirst(["email"], "vip_bike@mail.ru"),
      // boss-R1 fix 4: the testdrive template renders {{phone}} — the salon's
      // public contact. The bot fills the same field with the fallback
      // «+7 920 078 98 88» (crew_secrets has no phone key today), so the web
      // doc degrades IDENTICALLY instead of rendering an empty row.
      phone: readFirst(["phone", "contactPhone", "contact_phone"], "+7 920 078 98 88"),
      contractDefaults: defaults,
    };

    // ── ПЭП (простая электронная подпись, ст. 5–6 ФЗ-63) ──────────────
    // The renter taps «Подписать договор» at checkout; the client forwards
    // Telegram's initData (HMAC-SHA256-signed by Telegram itself). We verify
    // it server-side and require the embedded user.id to match the order's
    // telegramUserId. If the renter explicitly signed but verification fails,
    // we REFUSE the order — generating an unsigned doc while the renter
    // believes he signed would be legally worse than a retry.
    let pepMeta: { telegramId: string; username?: string; signedAt: string; initDataSha256?: string } | null = null;
    let pepAudit: Record<string, unknown> | null = null;
    if (payload.pepInitData) {
      const botToken = process.env.TELEGRAM_BOT_TOKEN;
      if (!botToken) {
        throw new Error("ПЭП: на сервере не настроен Telegram-бот — подпись проверить нельзя. Повторите позже или оформите без подписи.");
      }
      const { computeTelegramWebAppHash, isTelegramInitDataFresh } = await import("@/lib/telegram-webapp-auth");
      const validation = await computeTelegramWebAppHash(payload.pepInitData, botToken);
      if (!validation.isValid) {
        throw new Error("ПЭП: подпись Telegram не прошла проверку. Обновите страницу и подпишите договор заново.");
      }
      // Replay protection: initData is signed once per Mini App session and
      // never expires — refuse anything older than 24h (Telegram auth_date).
      if (!isTelegramInitDataFresh(payload.pepInitData)) {
        throw new Error("ПЭП: данные Telegram устарели — закройте и заново откройте приложение, затем подпишите договор ещё раз.");
      }
      const pepParams = new URLSearchParams(payload.pepInitData);
      let tgUser: { id?: number | string; username?: string } = {};
      try {
        tgUser = JSON.parse(pepParams.get("user") || "{}");
      } catch {
        // fall through — id check below rejects
      }
      if (!tgUser.id || String(tgUser.id) !== String(payload.telegramUserId)) {
        throw new Error("ПЭП: подпись принадлежит другому аккаунту Telegram — оформляйте заказ из своего аккаунта.");
      }
      const signedAt = new Date().toISOString();
      const { createHash } = await import("crypto");
      const initDataSha256 = createHash("sha256").update(payload.pepInitData).digest("hex");
      pepMeta = {
        telegramId: String(tgUser.id),
        username: tgUser.username || undefined,
        signedAt,
        // FIX (2026-08-29): carried into the doc's ПЭП block as the printed
        // fingerprint (pep:tg:<id>:<sha16>) — see rental-contract-vars.ts.
        initDataSha256,
      };
      pepAudit = {
        method: "order_checkout",
        telegram_id: pepMeta.telegramId,
        username: pepMeta.username ?? null,
        signed_at: signedAt,
        auth_date: pepParams.get("auth_date") || null,
        init_data_sha256: initDataSha256,
      };
      logger.info("[franchize] ПЭП signature verified", { orderId: payload.orderId, telegramId: pepMeta.telegramId });
    }

    // === MULTI-BIKE DOCUMENT GENERATION ===
    // Generate one DOCX per bike in cart (equipment-only lines are merged
    // into a SINGLE equipment document — see equipmentLineIndices below).
    const bikeDocs: Array<{ bytes: Uint8Array; fileName: string; bikeName: string; bikeId: string; documentKey: string; sha256: string; cartLineIndex: number; isEquipmentOnlyLine?: boolean; equipmentItems?: Array<{ id: string; make: string; model: string; dailyPrice: number }> }> = [];
    // Collect per-bike equipment data for todo creation after the loop
    const bikeEquipment: Array<{ bikeId: string; bikeName: string; equipment: { helmets: number; gloves: number; jacket: boolean; boots: boolean; net: boolean; backpack: boolean; bag: boolean; charger: boolean } }> = [];

    // ── Equipment-only cart lines (no bike id in catalog or type='equipment') ──
    // are merged into ONE consolidated rental document instead of one doc per
    // line. The first equipment line builds the doc with ALL items in its
    // equipmentItems array; subsequent equipment-only lines are skipped.
    const equipmentLineIndices = payload.cartLines
      .map((l, idx) => ({ l, idx }))
      .filter(({ l }) => {
        const c = byId.get(l.itemId);
        return !c || c.type === "equipment";
      })
      .map(({ idx }) => idx);

    // ── SERVICE flow: generate a SINGLE consolidated document ──
    // Unlike rental/sale (one doc per bike), service creates one doc
    // listing all service items in a table, to simplify crew operations.
    if (isServiceFlow && serviceTemplate) {
      const now = new Date();
      const serviceLines = payload.cartLines.map((line, idx) => {
        const car = byId.get(line.itemId);
        const itemPrice = line.lineTotal || 0;
        return {
          index: idx + 1,
          name: car ? `${car.make} ${car.model}` : (line as any).itemName || line.itemId,
          qty: line.qty,
          unitPrice: line.pricePerDay || Math.round(itemPrice / Math.max(1, line.qty)),
          total: itemPrice,
        };
      });
      const totalServicePrice = serviceLines.reduce((sum, sl) => sum + sl.total, 0);
      const serviceTableRows = serviceLines.map((sl) =>
        `| ${sl.index} | ${sl.name} | ${sl.qty} | ${formatMoney(sl.unitPrice)} | ${formatMoney(sl.total)} |`
      ).join("\n");
      const passportStr = [payload.passportSeries, payload.passportNumber].filter(Boolean).join(" ").trim();

      const svVariables: Record<string, string> = {
        contract_number: `${payload.slug.toUpperCase()}-SRV-${payload.orderId}`,
        service_date: now.toLocaleDateString("ru-RU"), // formatRuDateFromISO not imported here
        crew_name: crewSecrets.organizationName,
        tg_user_id: payload.telegramUserId || payload.recipient || "—",
        customer_phone: docIdentity.renterPhone || payload.phone || "",
        service_count: String(serviceLines.length),
        total_price: formatMoney(totalServicePrice),
        services_table: serviceTableRows,
        legal_address: crewSecrets.legalAddress,
        ogrnip: crewSecrets.ogrnip,
        inn: crewSecrets.inn,
        phone: crewSecrets.email ? "" : "",
        document_key: `service-${payload.slug}-${payload.orderId}`,
      };

      const svDocFileName = `service-${payload.slug}-${payload.orderId}.docx`;
      const svVerifierScope = `service:${payload.slug}:${payload.orderId}`;
      try {
        const { bytes, sha256 } = await buildFranchizeDocxFromTemplate({
          integrationScope: svVerifierScope,
          uploadedBy: "franchize-order-system",
          documentKey: svVariables.document_key,
          fileName: svDocFileName,
          template: serviceTemplate,
          variables: svVariables,
          flowType: "service" as any,
          templateMode,
        });
        bikeDocs.push({
          bytes, fileName: svDocFileName, bikeName: "service", bikeId: "service",
          documentKey: svVariables.document_key, sha256, cartLineIndex: 0,
        });
      } catch (svErr) {
        logger.error("[franchize] service doc generation failed", { error: svErr instanceof Error ? svErr.message : String(svErr) });
      }
    }

    // ── STORAGE flow: single consolidated winter-storage contract ──
    // Server-authoritative storage place (boss nuance 1, 2026-09-29): the
    // contract and the wall row BOTH stamp the address resolved from the
    // crew metadata (storage.address → crew default address from metadata
    // → legacy vip-bike literal). The client-sent storageDetails.storage-
    // Address is a display echo only — a crafted payload can no longer
    // write an arbitrary place into the contract.
    const storageCrewConfig = isStorageFlow
      ? await resolveCrewStorageGate(payload.slug, {
          extraFallbackAddress: crewSecrets.returnAddress || crewSecrets.legalAddress,
        })
      : null;
    // Like service (2026-09-27): the storage line describes the OWNER's bike,
    // which is NOT a catalog item, so the per-bike loop would skip it (no car
    // row). One contract per storage order is generated here, before the loop,
    // from docs/crewDocs/vip-bike_WINTER_STORAGE_TEMPLATE.html. The contract
    // season/valid-until/prices follow the audit fixes: one consistent season
    // (п. 2.1) + 2-day validity buffer (п. 2.2), monthly rate × months (п. 3),
    // estimated value as the liability anchor (п. 1.3/5.1).
    if (isStorageFlow && storageTemplate) {
      const now = new Date();
      const details = (payload.storageDetails ?? {}) as {
        bikeMake?: string;
        bikeRegNumber?: string;
        bikeColor?: string;
        bikeVin?: string;
        bikeYear?: string;
        bikeMileage?: string;
        bikeAccessories?: string;
        bikeEstimatedValueRub?: number;
        storageAddress?: string;
        monthlyPriceRub?: number;
        noticeAddress?: string;
      };
      const storagePassportStr = [payload.passportSeries, payload.passportNumber].filter(Boolean).join(" ").trim();

      // Season dates: the checkout date pickers reuse rentalStartDate/End.
      const storageStartRaw = payload.rentalStartDate || payload.time;
      const storageEndRaw = payload.rentalEndDate || "";
      const storageStartDateRu = formatDateDdMmYyyy(storageStartRaw);
      const storageEndDateRu = formatDateDdMmYyyy(storageEndRaw);
      // «до 3.06» rule from the boss's manual: the contract stays valid for
      // 2 days past the season end so the pickup visit has legal coverage.
      const storageValidUntilRu = (() => {
        const iso = storageValidUntilISO(storageEndRaw);
        return iso ? formatDateDdMmYyyy(iso) : storageEndDateRu;
      })();
      const storageMonthsLabel = formatStorageMonthsLabel(storageStartRaw, storageEndRaw);

      const storageEstimatedRub = Math.round(Number(details.bikeEstimatedValueRub ?? 0));
      const storageMonthlyRub = Math.round(Number(details.monthlyPriceRub ?? 0))
        || (storageMonthsLabel
          ? Math.round((payload.totalAmount || 0) / Math.max(0.5, Number(storageMonthsLabel.replace(",", "."))))
          : 0);
      // Boss R2 #5 + #8: the contract total is SERVER-RECOMPUTED from the
      // monthly rate × season length (numeric storageMonthsCount — the old
      // label-parsing fallback produced NaN for «7,5 месяца» and silently
      // degraded to the client total). A crafted payload can no longer book
      // a 2 000 ₽/мес season for 1 ₽ in the CONTRACT either.
      const storageSeasonMonths = storageMonthsCount(storageStartRaw, storageEndRaw);
      const storageTotalRub = storageMonthlyRub > 0 && storageSeasonMonths > 0
        ? Math.round(storageMonthlyRub * storageSeasonMonths)
        : Math.round(payload.totalAmount || 0);

      // ПЭП block: same recipe as rental-contract-vars (MSK timestamp +
      // initData fingerprint) — but the signer is the OWNER (owner_signature).
      const storagePepVars = ((): Record<string, string> => {
        if (!pepMeta) return { signature_timestamp: now.toLocaleString("ru-RU") };
        const signedMs = new Date(pepMeta.signedAt).getTime();
        const mskDate = new Date((Number.isFinite(signedMs) ? signedMs : Date.now()) + 3 * 3600 * 1000);
        const pad = (n: number) => String(n).padStart(2, "0");
        const mskStamp = `${pad(mskDate.getUTCDate())}.${pad(mskDate.getUTCMonth() + 1)}.${mskDate.getUTCFullYear()} ${pad(mskDate.getUTCHours())}:${pad(mskDate.getUTCMinutes())} (МСК)`;
        return {
          pep_signed: "1",
          owner_signature: `Telegram ID ${pepMeta.telegramId}${pepMeta.username ? ` (@${pepMeta.username})` : ""}`,
          signature_timestamp: mskStamp,
        };
      })();

      const storageVariables: Record<string, string> = {
        contract_number: `${payload.slug.toUpperCase()}-STORAGE-${payload.orderId}`,
        day: String(now.getDate()).padStart(2, "0"),
        month: now.toLocaleString("ru-RU", { month: "long" }),
        year: String(now.getFullYear()),
        // Хранитель = canonical vip-bike requisites (same as rental docs)
        organization_name: crewSecrets.organizationName,
        organization_short: crewSecrets.organizationShort,
        issuer_name: crewSecrets.issuerName,
        issuer_representative: crewSecrets.issuerRepresentative || crewSecrets.signatoryRole || crewSecrets.issuerName || "Менеджер",
        ogrnip: crewSecrets.ogrnip,
        inn: crewSecrets.inn,
        legal_address: crewSecrets.legalAddress,
        phone: crewSecrets.phone || "",
        email: crewSecrets.email || "",
        // Владелец = the order's client
        owner_full_name: payload.recipient || "",
        owner_short_name: (payload.recipient || "").split(" ").map((n, i) => i === 0 ? n : `${n[0]}.`).join(" "),
        owner_birth_date: payload.birthDate || docIdentity.renterBirthDate || "",
        owner_passport: storagePassportStr,
        owner_phone: docIdentity.renterPhone || payload.phone || "",
        owner_notice_address: details.noticeAddress || payload.registrationAddress || "",
        // Мото-транспорт (owner's bike — not a catalog item)
        bike_make: details.bikeMake || "",
        bike_reg_number: details.bikeRegNumber || "",
        bike_color: details.bikeColor || "",
        bike_vin: details.bikeVin || "",
        bike_year: details.bikeYear || "",
        bike_mileage: details.bikeMileage || "",
        bike_accessories: details.bikeAccessories || "уточняется по Акту приёма-передачи",
        bike_estimated_value_rub: storageEstimatedRub > 0 ? formatMoney(storageEstimatedRub) : "",
        bike_estimated_value_words: storageEstimatedRub > 0 ? numberToWords(storageEstimatedRub) : "",
        storage_address:
          storageCrewConfig?.address
          || details.storageAddress
          || crewSecrets.returnAddress
          || crewSecrets.legalAddress,
        storage_start_date: storageStartDateRu,
        storage_end_date: storageEndDateRu,
        storage_months: storageMonthsLabel,
        contract_valid_until: storageValidUntilRu,
        storage_monthly_price: formatMoney(storageMonthlyRub > 0 ? storageMonthlyRub : (payload.totalAmount || 0)),
        storage_total_price: formatMoney(storageTotalRub),
        storage_total_price_words: numberToWords(storageTotalRub),
        ...storagePepVars,
        document_key: `storage-${payload.slug}-${payload.orderId}`,
      };

      const storageDocFileName = `storage-${payload.slug}-${payload.orderId}.docx`;
      const storageVerifierScope = `storage:${payload.slug}:${payload.orderId}`;
      try {
        const { bytes, sha256 } = await buildFranchizeDocxFromTemplate({
          integrationScope: storageVerifierScope,
          uploadedBy: "franchize-order-system",
          documentKey: storageVariables.document_key,
          fileName: storageDocFileName,
          template: storageTemplate,
          variables: storageVariables,
          flowType: "storage" as any,
          templateMode,
        });
        bikeDocs.push({
          bytes,
          fileName: storageDocFileName,
          bikeName: details.bikeMake || "зимнее хранение",
          bikeId: "storage",
          documentKey: storageVariables.document_key,
          sha256,
          cartLineIndex: 0,
        });
      } catch (stErr) {
        logger.error("[franchize] storage doc generation failed", { error: stErr instanceof Error ? stErr.message : String(stErr) });
      }
    }

    // ── Deposit rail (boss 2026-09-29) — resolved ONCE for the order ──
    // The signed contract's payment split AND the rentals row must agree
    // with each other and with what the renter chose at checkout, so the
    // rail is resolved a single time here (old clients without the field
    // default to "same as rent"; XTR can't hold a deposit → cash).
    const orderDepositRail = resolveDepositRail(payload.depositMethod, payload.payment);

    for (let bikeIndex = 0; bikeIndex < payload.cartLines.length; bikeIndex++) {
      const line = payload.cartLines[bikeIndex];
      const car = byId.get(line.itemId);
      if (!car) {
        logger.warn("[franchize] car not found for cart line", { itemId: line.itemId, bikeIndex });
        continue;
      }

      const specs = (car.specs as Record<string, unknown> | null) || {};
      const dailyPriceRub = line.pricePerDay || Math.round(line.lineTotal / Math.max(1, parseDurationDays(line.options.duration)));

      // ── SERVICE flow: already handled as consolidated doc above — skip per-bike ──
      if (bikeFlowTypes[bikeIndex] === "service") {
        continue;
      }

      // ── STORAGE flow: already handled as consolidated doc above — skip per-bike ──
      if (bikeFlowTypes[bikeIndex] === "storage") {
        continue;
      }

      // ── SALE flow: build sale-specific variables (aligned with /doc command) ──
      if (bikeFlowTypes[bikeIndex] === "sale") {
        const now = new Date();
        const salePrice = String(line.lineTotal || payload.totalAmount || "390000");
        const isElectric = String(specs.type || "").toLowerCase() === "electric" || /электро|electric|e-bike/i.test(String(specs.type || specs.fuel_type || ""));

        // Effective color/VIN from bike specs (web app doesn't collect overrides like /doc)
        const effectiveColor = String(specs.color || "уточняется");
        const bikeCatalogVin = String(specs.vin || specs.frame || specs.vin_number || "").trim();
        const effectiveVin = bikeCatalogVin || "уточняется";

        const saleVariables: Record<string, string> = {
          contract_number: `${now.getDate()}.${now.getMonth() + 1}/${car.id}`,
          day: String(now.getDate()).padStart(2, "0"),
          month: now.toLocaleString("ru-RU", { month: "long" }),
          month_num: String(now.getMonth() + 1).padStart(2, "0"),
          year: String(now.getFullYear()),
          contract_day: String(now.getDate()),
          contract_month_genitive: now.toLocaleString("ru-RU", { month: "long" }),
          contract_year: String(now.getFullYear()),
          appendix_date: `${String(now.getDate()).padStart(2, "0")}.${String(now.getMonth() + 1).padStart(2, "0")}.${now.getFullYear()}`,
          buyer_full_name: payload.recipient || "",
          buyer_short_name: (payload.recipient || "").split(" ").map((n, i) => i === 0 ? n : `${n[0]}.`).join(" ") || "",
          buyer_birth_date: payload.birthDate || docIdentity.renterBirthDate || "",
          buyer_passport_number: [payload.passportSeries, payload.passportNumber].filter(Boolean).join(" ").trim() || rentalSecrets?.renter_passport || String(userSensitive.passport || "") || "указывается при выдаче",
          buyer_passport_issued_by: payload.passportIssuedBy || rentalSecrets?.renter_passport_issued_by || "",
          buyer_passport_issue_date: payload.passportIssueDate || rentalSecrets?.renter_passport_issue_date || "",
          buyer_registration: payload.registrationAddress || rentalSecrets?.renter_registration || "",
          buyer_email: docIdentity.renterEmail || "",
          buyer_phone: docIdentity.renterPhone || payload.phone || "",
          product_name: isElectric ? "Электромотоцикл" : "Мотоцикл",
          product_color: effectiveColor,
          product_type: String(specs.bike_subtype || (isElectric ? "Электромотоцикл" : "Мотоцикл")),
          product_motor_type: isElectric ? "Электрический двигатель" : "ДВС",
          product_motor_power: specs.power_kw ? `${specs.power_kw} кВт` : (specs.engine_cc ? `рабочий объем ${specs.engine_cc} куб.см` : ""),
          product_vin: effectiveVin,
          product_year: String(specs.year || "уточняется"),
          product_unit: "шт.",
          spec_number: `${now.getDate()}.${now.getMonth() + 1}/${car.id}`,
          seller_address: crewSecrets.legalAddress,
          lessor_address: crewSecrets.legalAddress,
          issuer_name: crewSecrets.issuerName,
          issuer_signatory: crewSecrets.signatoryRole || "Менеджер",
          issuer_representative: crewSecrets.organizationRepresentative || crewSecrets.issuerName,
          organization_name: crewSecrets.organizationName,
          organization_short: crewSecrets.organizationShort,
          ogrnip: crewSecrets.ogrnip,
          inn: crewSecrets.inn,
          bank_account: crewSecrets.bankAccount,
          bank_name: crewSecrets.bankName,
          bank_city: crewSecrets.bankCity,
          bank_corr_account: crewSecrets.bankCorrAccount,
          email: crewSecrets.email,
          legal_address: crewSecrets.legalAddress,
          signature_timestamp: now.toLocaleString("ru-RU"),
          signature_fingerprint: payload.signatureFingerprint || "web-app-sale",
          renter_signature: payload.signatureName || "электронное согласие в Telegram WebApp",
          price_digits: salePrice,
          price_words: numberToWords(Number(salePrice) || 0),
          price_digits_table: salePrice.replace(/(\d)(?=(\d{3})+(?!\d))/g, "$1 ") + ",00",
          warranty_months: "0",
          document_key: `sale-${car.id}-${Date.now()}`,
          bike_make: car.make || "уточняется",
          bike_model: car.model || "уточняется",
          bike_vin: effectiveVin,
          bike_category: String(specs.category || "A/L3"),
          bike_color: effectiveColor,
          bike_year: String(specs.year || "уточняется"),
          bike_engine_cc: String(specs.engine_cc || specs.displacement_cc || "0"),
          bike_power_hp: String(specs.power_hp || specs.max_power_hp || "0"),
          bike_power_kw: (() => {
            const raw = String(specs.power_kw || "0");
            if (isElectric) {
              const num = Number(raw);
              return num > 3 ? "3" : raw;
            }
            return raw;
          })(),
          bike_battery: String(specs.battery || (isElectric ? "уточняется" : "")),
        };

        const saleDocFileName = `sale-${car.make}-${car.model}-${now.toISOString().split("T")[0]}.docx`.replace(/\s+/g, "-");
        const saleVerifierScope = `sale:${payload.slug}:${payload.orderId}:bike${bikeIndex}`;

        const { bytes, sha256 } = await buildFranchizeDocxFromTemplate({
          integrationScope: saleVerifierScope,
          uploadedBy: "franchize-order-system",
          documentKey: saleVariables.document_key,
          fileName: saleDocFileName,
          template: saleTemplate!,
          variables: saleVariables,
          flowType: "sale",
          templateMode,
        });

        bikeDocs.push({
          bytes,
          fileName: saleDocFileName,
          bikeName: `${car.make} ${car.model}`,
          bikeId: car.id,
          documentKey: saleVariables.document_key,
          sha256,
          cartLineIndex: bikeIndex,
        });

        continue; // Skip the rental builder below
      }

      // ── TESTDRIVE flow: build simple vars (customer_* not renter_*) ──
      if (bikeFlowTypes[bikeIndex] === "testdrive") {
        const now = new Date();
        const passportStr = [payload.passportSeries, payload.passportNumber].filter(Boolean).join(" ").trim();
        const licenseStr = [payload.licenseSeries, payload.licenseNumber].filter(Boolean).join(" ").trim();
        const tdVariables: Record<string, string> = {
          contract_number: `${payload.slug.toUpperCase()}-${payload.orderId}-${bikeIndex + 1}`,
          day: String(now.getDate()).padStart(2, "0"),
          month: now.toLocaleString("ru-RU", { month: "long" }),
          year: String(now.getFullYear()),
          customer_full_name: payload.recipient || "",
          customer_short_name: (payload.recipient || "").split(" ").map((n, i) => i === 0 ? n : `${n[0]}.`).join(" "),
          customer_phone: docIdentity.renterPhone || payload.phone || "",
          customer_passport_number: passportStr || "",
          customer_passport_issued_by: payload.passportIssuedBy || "",
          customer_passport_issue_date: payload.passportIssueDate || "",
          customer_birth_date: payload.birthDate || docIdentity.renterBirthDate || "",
          customer_registration: payload.registrationAddress || "",
          license_series: payload.licenseSeries || "",
          license_number: payload.licenseNumber || "",
          license_issue_date: "",
          license_expiry_date: payload.licenseExpiryDate || "",
          license_category: payload.licenseCategories || "",
          bike_make: car.make || "уточняется",
          bike_model: car.model || "уточняется",
          bike_color: String(specs.color || "уточняется"),
          bike_year: String(specs.year || now.getFullYear()),
          // boss-R1 fixes 4+6: the testdrive is FREE — price vars must never
          // fall back to 5000, and the salon phone row was ALWAYS empty
          // (`crewSecrets.email ? "" : ""` — a literal no-op) while the bot
          // fills crewSecrets.phone.
          price_digits: String(payload.totalAmount ?? 0),
          price_words: numberToWords(payload.totalAmount ?? 0),
          deposit_rub: "0",
          deposit_words: numberToWords(0),
          organization_name: crewSecrets.organizationName,
          organization_short: crewSecrets.organizationShort,
          issuer_name: crewSecrets.issuerName,
          issuer_signatory: crewSecrets.signatoryRole || crewSecrets.issuerName || "Менеджер",
          ogrnip: crewSecrets.ogrnip,
          inn: crewSecrets.inn,
          legal_address: crewSecrets.legalAddress,
          return_address: crewSecrets.returnAddress || crewSecrets.legalAddress,
          phone: crewSecrets.phone ?? "",
          email: crewSecrets.email,
          signature_timestamp: now.toLocaleString("ru-RU"),
          document_key: `testdrive-${payload.slug}-${payload.orderId}-bike${bikeIndex}`,
        };

        const tdDocFileName = `testdrive-${payload.slug}-${payload.orderId}-bike${bikeIndex}.docx`;
        const tdVerifierScope = `testdrive:${payload.slug}:${payload.orderId}:bike${bikeIndex}`;
        try {
          const { bytes, sha256 } = await buildFranchizeDocxFromTemplate({
            integrationScope: tdVerifierScope,
            uploadedBy: "franchize-order-system",
            documentKey: tdVariables.document_key,
            fileName: tdDocFileName,
            template: testdriveTemplate!,
            variables: tdVariables,
            flowType: "testdrive" as any,
            templateMode,
          });
          bikeDocs.push({
            bytes, fileName: tdDocFileName, bikeName: `${car.make} ${car.model}`, bikeId: car.id,
            documentKey: tdVariables.document_key, sha256, cartLineIndex: bikeIndex,
          });
        } catch (tdErr) {
          logger.error("[franchize] testdrive doc generation failed", { error: tdErr instanceof Error ? tdErr.message : String(tdErr) });
        }
        continue; // Skip the rental/sale builder below
      }

      // ── Parse equipment from cart line perk string ──────────────────────
      // The Item modal stores extras in the `perk` field as a human-readable
      // string like "🪖 Шлем ×1, 🧤 Перчатки, 🔌 Зарядка" or "стандарт".
      // We parse this back into the equipment object for the contract builder.
      // 2026-10-03: ONE shared parser (equipment-shared.ts) — this site used
      // the strictest regex of the three (only «×», no helmet fallback, no
      // pants), so the SIGNED CONTRACT could omit gear the client paid for.
      const equipment = parsePerkEquipmentFlags((line as any).options?.perk);

      // Detect equipment-only rentals: no bike ID in the line or type='equipment'
      const isEquipmentOnlyLine = !car.id || car.type === 'equipment';

      // ── Payment split — boss 2026-09-29 ──────────────────────────────────
      // Rent follows the main rail; the deposit follows the renter-chosen
      // rail (orderDepositRail — the SAME resolution the rentals row uses
      // below), so the signed contract can no longer contradict
      // metadata.payment_split / deposit_amount. depositNum mirrors the
      // contract's own printed deposit (rental-contract-vars
      // resolveDepositAmount: specs → 20000 bike / 5000 equipment) — the
      // split must move the SAME number the document shows.
      const depositNum = isEquipmentOnlyLine
        ? WEB_ORDER_DEFAULT_EQUIPMENT_DEPOSIT_RUB
        : (() => {
            const parsed = Number(String(specs.deposit_rub ?? specs.deposit ?? "").replace(/[^\d]/g, ""));
            return Number.isFinite(parsed) && parsed > 0 ? parsed : WEB_ORDER_DEFAULT_BIKE_DEPOSIT_RUB;
          })();
      const lineTotal = line.lineTotal || 0;
      // reviewer R2: qty≥2 — the contract covers the WHOLE cart line (its rent
      // part is the qty-inclusive line.lineTotal), so the deposit it prints
      // and moves must be qty × per-unit too — otherwise the signed page
      // contradicts rentals.metadata.deposit_amount / the checkout display.
      const lineDeposit = depositNum * (line.qty || 1);
      const contractSplit = buildWebOrderPaymentSplit({
        mainPayment: payload.payment,
        depositRail: orderDepositRail,
        lineTotal,
        depositRub: lineDeposit,
      });
      const paymentSplit = { cashAmount: contractSplit.cash, bankAmount: contractSplit.bank };

      // ── Merged equipment document (first equipment line only) ────────────
      // Equipment-only cart lines produce ONE document listing ALL items in
      // equipmentItems (like /ekip multi-select). Lines after the first are
      // skipped here and their data is picked up via equipmentLineIndices.
      const equipmentDocIndex = isEquipmentOnlyLine ? equipmentLineIndices.indexOf(bikeIndex) : -1;
      if (equipmentDocIndex > 0) {
        continue; // already included in the consolidated equipment doc
      }

      // All equipment-only lines merged into a single items array.
      const mergedEquipmentItems = isEquipmentOnlyLine
        ? equipmentLineIndices.map((eqIdx) => {
            const eqLine = payload.cartLines[eqIdx];
            const eqCar = byId.get(eqLine.itemId);
            const eqSpecs = (eqCar?.specs as Record<string, unknown> | null) || {};
            return {
              id: eqCar?.id || eqLine.itemId,
              make: eqCar?.make || "",
              model: eqCar?.model || String((eqLine as any).itemName || "Оборудование"),
              description: eqCar?.description,
              dailyPrice: Number(eqSpecs.dailyPrice || eqLine.pricePerDay || 500),
              type: 'equipment',
              specs: eqSpecs as any,
            };
          })
        : undefined;

      // Sum of all equipment-only lines (for the merged document's total).
      const mergedEquipmentTotal = isEquipmentOnlyLine
        ? equipmentLineIndices.reduce((sum, eqIdx) => sum + (payload.cartLines[eqIdx]?.lineTotal || 0), 0)
        : 0;

      // Use shared builder for rental contracts
      const baseVariables = buildRentalContractVariables({
        renter: {
          fullName: payload.recipient || "",
          phone: docIdentity.renterPhone || "",
          birthDate: payload.birthDate || docIdentity.renterBirthDate || "",
          email: docIdentity.renterEmail || "",
          passportSeries: payload.passportSeries || passportSeries || undefined,
          passportNumber: payload.passportNumber || passportNumber || undefined,
          passportIssueDate: payload.passportIssueDate || rentalSecrets?.renter_passport_issue_date || String(readPath(userSensitive, ["passportIssueDate"], "") || readPath(userSensitive, ["passport_issue_date"], "")) || "",
          passportIssuedBy: payload.passportIssuedBy || rentalSecrets?.renter_passport_issued_by || "",
          registration: payload.registrationAddress || rentalSecrets?.renter_registration || String(readPath(userSensitive, ["registration"], "")) || "",
          address: payload.registrationAddress || rentalSecrets?.renter_address || payload.pickupAddress || String(readPath(userSensitive, ["renterAddress"], "") || readPath(userSensitive, ["registration"], "")) || "",
          driverLicenseSeries: payload.licenseSeries || driverLicenseSeries || undefined,
          driverLicenseNumber: payload.licenseNumber || driverLicenseNumber || undefined,
        },
        bike: {
          id: car.id,
          make: car.make,
          model: car.model,
          type: String(specs.type || ""),
          specs,
        },
        period: {
          startDate: rentStartDate,
          // FIX: Was hardcoded "12:00" — ignored the user-picked pickup
          // time on the cart line. Read the explicit time fields from
          // the cart line options when available, fall back to 10:00.
          startTime: (line as any).options?.rentStartTime || "10:00",
          endDate: rentEndDate,
          endTime: (line as any).options?.rentEndTime || "10:00",
          dailyPrice: dailyPriceRub,
          hourlyPrice: Number(specs.price_per_hour || 0),
        },
        crewSecrets,
        meta: {
          // Sequential contract numbers for multi-bike: "11.7/falcon-pro-2025-1", "11.7/rerode-r1-plus-2"
          // Single bike: "11.7/falcon-pro-2025" (no suffix, matches /doc format).
          // Merged equipment doc: "11.7/equipment" (single doc for all items).
          contractNumber: isEquipmentOnlyLine
            ? `${new Date().getDate()}.${new Date().getMonth() + 1}/equipment`
            : payload.cartLines.length > 1
              ? `${new Date().getDate()}.${new Date().getMonth() + 1}/${car.id || 'equipment'}-${bikeIndex + 1}`
              : `${new Date().getDate()}.${new Date().getMonth() + 1}/${car.id || 'equipment-' + bikeIndex}`,
          contractDate: new Date().toLocaleDateString("ru-RU"),
          signatureTimestamp: new Date().toLocaleString("ru-RU"),
          signatureFingerprint: payload.signatureFingerprint || "—",
          renterSignature: payload.signatureName || "электронное согласие в Telegram WebApp",
          // ПЭП: when the renter signed at checkout, the doc's signature block
          // shows the ПЭП line (template {{#if pep_signed}}); the renterSignature
          // / signatureTimestamp / signatureFingerprint defaults are ignored by
          // the builder when pep is present.
          // CODEREVIEW FIX: per-LINE check (bikeFlowTypes), not the global
          // isSaleFlow flag — in a MIXED cart (rental + sale bikes) the global
          // flag is true and the ПЭП line silently never reached the RENTAL
          // docs while metadata.pep_signature still claimed a signature.
          ...(pepMeta && bikeFlowTypes[bikeIndex] === "rental" ? { pep: pepMeta } : {}),
          documentKey: isEquipmentOnlyLine
            ? `equipment-rental-equipment-${Date.now()}`
            : `${isSaleFlow ? "sale" : isEquipmentOnlyLine ? "equipment-rental" : "rental"}-${car.id || 'equipment-' + bikeIndex}-${Date.now()}`,
          verifiedAt: new Date().toISOString(),
        },
        extrasRows,
        extrasTotalRub: formatMoney(payload.extrasTotal),
        // Pass cart-calculated priceBreakdown to ensure contract matches cart
        priceBreakdown: (line as any).priceBreakdown,
        // ── Equipment selection parsed from perk string ──
        equipment,
        // ── Equipment mode for standalone equipment rentals ──
        equipmentMode: isEquipmentOnlyLine,
        // Merged: all equipment-only cart lines in ONE contract (like /ekip)
        equipmentItems: mergedEquipmentItems,
        // ── Payment split based on user-selected payment method ──
        paymentSplit,
      });

      // Merge with web-app specific overrides
      // FIX: Use per-bike line.lineTotal instead of payload.totalAmount
      // so each bike's contract shows its own price, not the order total.
      // For merged equipment docs use the SUM of all equipment-only lines.
      const effectiveLineTotal = isEquipmentOnlyLine && mergedEquipmentTotal > 0
        ? mergedEquipmentTotal
        : (line.lineTotal || 0);
      const variables: RentalContractVariables = {
        ...baseVariables,
        // Web app specific overrides that aren't in the shared builder
        rent_days: String(rentDays),
        total_price_rub: formatMoney(effectiveLineTotal || payload.totalAmount),
        // reviewer R2: the printed deposit must match the row/checkout for
        // qty≥2 lines (the contract covers the whole line, not one unit).
        deposit_rub: formatMoney(lineDeposit),
        // Use formatMoney for price fields that expect formatted strings
        hourly_price_rub: formatMoney(Number(specs.price_per_hour || 0)),
        daily_price_rub: formatMoney(dailyPriceRub),
        subtotal_rub: formatMoney(effectiveLineTotal || payload.subtotal),
        // Include renter_phone explicitly (shared builder has it but ensure it's present)
        renter_phone: docIdentity.renterPhone || "",
        // FIX: Don't override equipment with "—" — the shared builder already
        // computed equipment_summary from the parsed equipment object.
        // Only override media_links (no user-generated media in web flow).
        media_links: "—",
        // FIX: Web app client sends structured passportSeries+passportNumber, not
        // combined renterPassport. Combine them explicitly so user-entered data
        // isn't lost to the "указывается при выдаче" fallback. Priority:
        // 1. rentalSecrets (verified from past contract)
        // 2. userSensitive (from Telegram profile)
        // 3. structured fields from web app order form (passportSeries+passportNumber)
        // 4. legacy combined field (payload.renterPassport — rarely set)
        // 5. placeholder
        renter_passport: rentalSecrets?.renter_passport
          || userSensitive.passport
          || [payload.passportSeries, payload.passportNumber].filter(Boolean).join(" ").trim()
          || payload.renterPassport
          || "указывается при выдаче",
        // Same fix for driver license: web app sends licenseSeries+licenseNumber
        renter_driver_license: rentalSecrets?.renter_driver_license
          || userSensitive.driverLicense
          || (payload.hasLicense === false ? "" : [payload.licenseSeries, payload.licenseNumber].filter(Boolean).join(" ").trim())
          || payload.renterDriverLicense
          || "указывается при выдаче",
      };

      const equipmentDocName = isEquipmentOnlyLine
        ? `rental-equipment-${equipmentLineIndices.map((i) => payload.cartLines[i]?.itemId || i).join("-")}-${rentStartDate || new Date().toISOString().slice(0, 10)}.docx`.replace(/\s+/g, '-')
        : null;
      const docFileName = isEquipmentOnlyLine && equipmentDocName
        ? equipmentDocName
        : `rental-${car.make}-${car.model}-${rentStartDate || new Date().toISOString().slice(0, 10)}.docx`.replace(/\s+/g, '-');
      const verifierScope = `${flowType}:${payload.slug}:${payload.orderId}:bike${bikeIndex}`;
      const { bytes, renderedMarkdown, verifierRecordId, sha256 } = await buildFranchizeDocxFromTemplate({
        integrationScope: verifierScope,
        uploadedBy: "franchize-order-system",
        documentKey: variables.document_key,
        fileName: docFileName,
        template: rentalTemplate!,
        variables,
        flowType: flowType as any,
        templateMode,
      });

      bikeDocs.push({
        bytes,
        fileName: docFileName,
        bikeName: isEquipmentOnlyLine
          ? `Оборудование (${equipmentLineIndices.length} шт.)`
          : `${car.make} ${car.model}`,
        // FIX (2026-09-10): equipment-only lines previously got the literal
        // string "equipment" here, which the rentals insert used as
        // vehicle_id — a guaranteed FK violation (rentals.vehicle_id →
        // cars.id NOT NULL), so EVERY equipment-only web order lost its
        // rental row (insert error was warn-only). Use the first REAL
        // equipment cars.id from the merged items instead.
        bikeId: isEquipmentOnlyLine
          ? (mergedEquipmentItems?.find((i) => i.id && i.id !== "equipment")?.id || car.id || "equipment")
          : car.id,
        documentKey: variables.document_key,
        sha256,
        cartLineIndex: bikeIndex,
        isEquipmentOnlyLine,
        // Snapshot for the rentals insert (out of the doc-generation scope):
        // unified metadata.equipment_items + money trigger item_type marker.
        ...(isEquipmentOnlyLine && mergedEquipmentItems ? { equipmentItems: mergedEquipmentItems } : {}),
      });
    }

    if (bikeDocs.length === 0) {
      throw new Error("No valid bikes found in cart for document generation");
    }

    // ── Upload DOCX to Supabase Storage (aligned with /doc command) ──
    // This ensures contracts are permanently stored and can be re-downloaded.
    for (const doc of bikeDocs) {
      try {
        const uploadResult = await uploadDocxToStorage({
          crewSlug: payload.slug,
          contractKey: doc.documentKey,
          buffer: Buffer.from(doc.bytes),
          metadata: {
            source: "franchize-web-order",
            flow_type: flowType,
            bike_id: doc.bikeId,
            bike_name: doc.bikeName,
            order_id: payload.orderId,
          },
        });
        // Attach storage_path to doc object for later use in artifacts
        (doc as any).storagePath = uploadResult.storagePath;
        logger.info("[franchize] DOCX uploaded to storage:", {
          documentKey: doc.documentKey,
          storagePath: uploadResult.storagePath,
        });
      } catch (uploadErr) {
        logger.warn("[franchize] Storage upload failed (non-fatal):", {
          documentKey: doc.documentKey,
          error: uploadErr instanceof Error ? uploadErr.message : String(uploadErr),
        });
      }
    }

    // ── STORAGE flow: persist the season row (2026-09-27, «Хранение» wall) ──
    // The contract used to vanish after the TG notification — the owner had
    // no way to track his bike. The checkout now lands a storage_bikes row
    // (+ the created event) so /franchize/<slug>/storage can track every
    // move. Guarded end-to-end: a missing table (the migration is manual)
    // logs and continues — the checkout itself has already succeeded by now.
    // storageBikeId is hoisted so the notifications below can deep-link the
    // owner straight to the bike's «Карточка хранения» (boss nuance 2).
    let storageBikeId: string | null = null;
    if (isStorageFlow) {
      try {
        const stDetails = (payload.storageDetails ?? {}) as {
          bikeMake?: string;
          bikeRegNumber?: string;
          bikeColor?: string;
          bikeVin?: string;
          bikeYear?: string;
          bikeMileage?: string;
          bikeAccessories?: string;
          bikeEstimatedValueRub?: number;
          monthlyPriceRub?: number;
          storageAddress?: string;
          noticeAddress?: string;
        };
        const stDoc = bikeDocs.find((d) => d.bikeId === "storage");
        // Creator-at-creation (boss nuance 3, 2026-09-29): the order's owner
        // is claimed SERVER-SIDE at checkout instead of being assigned
        // manually later. Identity ladder: HMAC actor cookie → HMAC-verified
        // initData (the ПЭП signature already proves the same id) → the raw
        // numeric telegramUserId (in-TG WebApp checkout). Anonymous browser
        // checkouts stay unclaimed (null) — staff links the owner afterwards
        // via the story page username/id search.
        const stOwnerChatId = await (async (): Promise<string | null> => {
          try {
            const { resolveServerActorUserId } = await import("@/app/franchize/server-actions/shared/auth-helpers");
            const rawTgId = String(payload.telegramUserId ?? "").trim();
            const verified = await resolveServerActorUserId({
              claimedActorUserId: /^\d+$/.test(rawTgId) ? rawTgId : undefined,
              initData: typeof payload.pepInitData === "string" ? payload.pepInitData : undefined,
            });
            if (verified) return verified;
          } catch (actorErr) {
            logger.warn("[franchize] storage owner actor resolution failed (non-fatal)", {
              orderId: payload.orderId,
              error: actorErr instanceof Error ? actorErr.message : String(actorErr),
            });
          }
          return /^\d+$/.test(String(payload.telegramUserId ?? "")) ? String(payload.telegramUserId) : null;
        })();
        const stSeasonStart = storageSeasonDateToIso(payload.rentalStartDate || payload.time);
        const stSeasonEnd = storageSeasonDateToIso(payload.rentalEndDate);
        const stMonths = storageMonthsCount(stSeasonStart, stSeasonEnd);
        const stMonthlyRub = Math.round(Number(stDetails.monthlyPriceRub ?? 0))
          || (stMonths > 0 ? Math.round((payload.totalAmount || 0) / stMonths) : 0);

        // Idempotency: the checkout retry path (failed notification row) can
        // reach the doc builder twice — one season row per orderId, ever.
        // Boss R2 #4: the DB now ENFORCES it too — partial unique index
        // storage_bikes_crew_order_uniq (20260928100000) on
        // (crew_slug, order_id) where order_id is not null; a unique
        // violation below means the row already landed → keep going with
        // the existing id instead of failing the checkout.
        const { data: stExisting } = await supabaseAdmin
          .from("storage_bikes")
          .select("id")
          .eq("crew_slug", payload.slug)
          .eq("order_id", payload.orderId)
          .maybeSingle();
        let stDuplicateId: string | null = null; // boss R2 #4 — a concurrent retry already landed the row
        if (stExisting?.id) {
          // Idempotent retry: the season row landed on the previous attempt —
          // keep its id so the notifications still deep-link the CARD
          // (R2 review issue #2: the retry used to lose the card button).
          stDuplicateId = String(stExisting.id);
        }
        if (!stDuplicateId) {
          const { data: stRow, error: stErr } = await supabaseAdmin
            .from("storage_bikes")
            .insert({
              crew_slug: payload.slug,
              owner_user_id: stOwnerChatId,
              owner_name: payload.recipient || "",
              owner_phone: docIdentity.renterPhone || payload.phone || "",
              make: stDetails.bikeMake || "",
              model: "",
              reg_number: stDetails.bikeRegNumber || "",
              vin: stDetails.bikeVin || "",
              bike_year: Number(stDetails.bikeYear) > 0 ? Number(stDetails.bikeYear) : null,
              color: stDetails.bikeColor || "",
              mileage_km: Number(String(stDetails.bikeMileage ?? "").replace(/\D/g, "")) > 0
                ? Number(String(stDetails.bikeMileage).replace(/\D/g, ""))
                : null,
              accessories: stDetails.bikeAccessories || "",
              estimated_value_rub: Math.round(Number(stDetails.bikeEstimatedValueRub ?? 0)),
              monthly_price_rub: stMonthlyRub,
              // Boss R2 #5: the storage total is SERVER-RECOMPUTED from the
              // monthly rate × season length — a hand-crafted payload could
              // otherwise book a 2 000 ₽/мес season for 1 ₽ (the wall row AND
              // {{storage_total_price}} in the contract both derive from it).
              // Falls back to the client total only when the season math is
              // unusable (the contract validation would have rejected that
              // above already).
              total_price_rub: stMonthlyRub > 0 && stMonths > 0
                ? Math.round(stMonthlyRub * stMonths)
                : Math.round(payload.totalAmount || 0),
              // Boss nuance 1 (2026-09-29): the wall row shows the SAME
              // server-resolved place as the contract — crew metadata wins
              // over the client echo.
              storage_address: storageCrewConfig?.address || stDetails.storageAddress || "",
              notice_address: stDetails.noticeAddress || payload.registrationAddress || "",
              season_start: stSeasonStart,
              season_end: stSeasonEnd,
              status: "requested",
              pep_signed: Boolean(pepMeta),
              order_id: payload.orderId,
              doc_path: (stDoc as { storagePath?: string } | undefined)?.storagePath || null,
              source: "checkout",
            })
            .select("id")
            .single();
          if (stErr) {
            // Boss R2 #4: unique-violation = a concurrent retry landed the
            // row first — the season exists, keep its id (NO duplicate event)
            // and continue the checkout flow. Anything else: non-fatal failure.
            const code = (stErr as { code?: string }).code ?? "";
            if (code === "23505" || /duplicate key|unique constraint/i.test(stErr.message)) {
              const { data: winner } = await supabaseAdmin
                .from("storage_bikes")
                .select("id")
                .eq("crew_slug", payload.slug)
                .eq("order_id", payload.orderId)
                .maybeSingle();
              if (winner?.id) {
                stDuplicateId = String(winner.id);
                logger.info("[franchize] storage row already landed (concurrent retry)", {
                  orderId: payload.orderId,
                  bikeId: stDuplicateId,
                });
              } else {
                throw new Error(stErr.message);
              }
            } else {
              throw new Error(stErr.message);
            }
          }
          const stBikeId = stDuplicateId ?? String((stRow as { id: string } | null)?.id ?? "");
          if (stBikeId) storageBikeId = stBikeId;
          // Boss nuance 4 (2026-09-29): «Зимовщик» — the creator earns his
          // first storage badge. Fire-and-forget: gamification must never
          // break the checkout.
          if (stOwnerChatId) {
            void grantStorageRequestCreated({
              userId: stOwnerChatId,
              slug: payload.slug,
              orderId: payload.orderId,
              bikeId: stBikeId || undefined,
            });
          }
          if (stBikeId && !stDuplicateId) {
            await supabaseAdmin.from("storage_bike_events").insert({
              bike_id: stBikeId,
              type: "created",
              status: "requested",
              actor: "system",
              actor_name: "Оформление онлайн",
              message: `Заявка оформлена онлайн (заказ #${payload.orderId})`,
            });
            logger.info("[franchize] storage row created", { orderId: payload.orderId, bikeId: stBikeId });
          }
        }
      } catch (stRowErr) {
        logger.warn("[franchize] storage row persist failed (non-fatal):", {
          orderId: payload.orderId,
          error: stRowErr instanceof Error ? stRowErr.message : String(stRowErr),
        });
      }
    }

    const adminChatId = process.env.ADMIN_CHAT_ID;
    if (!adminChatId) {
      throw new Error("ADMIN_CHAT_ID not configured");
    }

    // Update admin notification to reflect multiple bikes
    const bikeCount = bikeDocs.length;
    const bikeLabel = bikeCount === 1
      ? bikeDocs[0].bikeName
      : `${bikeCount} ${bikeCount === 2 ? "мотоцикла" : "мотоциклов"}`;

    // ── Extract accessories from cart lines ──
    const accessoryLabels = payload.cartLines
      .map((line: any) => String(line?.options?.perk || ""))
      .filter((p: string) => p && p !== "стандарт");
    const accessoriesStr = accessoryLabels.length > 0
      ? accessoryLabels.join("; ")
      : "—";

    // ── Build rental period string (times from cart line options) ──
    const firstLine = payload.cartLines[0] as any;
    const rentStartTime = firstLine?.options?.rentStartTime || "10:00";
    const rentEndTime = firstLine?.options?.rentEndTime || "10:00";
    const periodStr = payload.rentalStartDate
      ? `${payload.rentalStartDate} ${rentStartTime} → ${payload.rentalEndDate || "..."} ${rentEndTime}`
      : payload.time || "по согласованию";

    // ── Enhanced notification with bike label for ALL flows, accessories, and actual time ──
    const flowEmoji = isServiceFlow ? "🔧" : isStorageFlow ? "❄️" : flowType === "mixed" ? "📦" : isSaleFlow ? "🛍️" : isTestdrive ? "🏁" : "🧾";
    const flowLabel = isServiceFlow ? "Новая сервисная заявка" : isStorageFlow ? "Новый заказ на зимнее хранение" : flowType === "mixed" ? "Смешанный заказ (аренда + покупка)" : isSaleFlow ? "Новый заказ на покупку" : isTestdrive ? "Новый заказ на тест-драйв" : "Новый заказ на аренду";

    // For service flow, bike label should list actual service items
    const serviceBikeNames = isServiceFlow
      ? payload.cartLines.map((line) => {
          const car = byId.get(line.itemId);
          return car ? `${car.make} ${car.model}` : (line as any).itemName || line.itemId;
        }).join(", ")
      : null;

    const notificationParts = [
      `${flowEmoji} ${flowLabel} #${payload.orderId}`,
      `Байк: ${isServiceFlow ? (serviceBikeNames ?? bikeLabel) : bikeLabel}`,
      `Crew: ${payload.slug}`,
      `Получатель: ${payload.recipient}`,
      `Телефон: ${payload.phone}`,
    ];
    // For service, show visit date instead of rental period
    if (isServiceFlow && payload.rentalStartDate) {
      notificationParts.push(`Дата визита: ${payload.rentalStartDate}`);
    } else if (isTestdrive && payload.rentalStartDate) {
      // 2026-09-11: testdrives carry a picked slot (no end time) — show it
      // as a testdrive time, not as a rental period with «по согласованию».
      // 2026-10-04 (owner): the line now also carries rentEndTime = start
      // + 10 minutes — show the full window «14:32–14:42» when present.
      const tdTimeLabel = rentStartTime !== "10:00" || rentEndTime !== "10:00"
        ? ` ${rentStartTime}${rentEndTime !== "10:00" ? `–${rentEndTime}` : ""}`
        : "";
      notificationParts.push(`Тест-драйв: ${payload.rentalStartDate}${tdTimeLabel}`);
    } else if (payload.rentalStartDate) {
      notificationParts.push(`Период: ${periodStr}`);
    }
    if (payload.time && payload.time !== "по согласованию") {
      notificationParts.push(`Комментарий: ${payload.time}`);
    }
    if (!isServiceFlow) {
      notificationParts.push(
        `Экипировка: ${accessoriesStr}`,
      );
    }
    // ── Deposit line for the crew (reviewer R1: the person at handover must
    // know the amount AND the rail — e.g. bring the card terminal for a
    // «Картой» deposit). Same helper as the order page → same number.
    if (!isServiceFlow && !isTestdrive && !isStorageFlow) {
      const expectedOrderDeposit = expectedSecurityDepositFromLines(
        payload.cartLines.map((cartLine, cartLineIndex) => {
          const catalogItem = byId.get(cartLine.itemId);
          return {
            qty: cartLine.qty,
            flowType: bikeFlowTypes[cartLineIndex] ?? "rental",
            item: {
              type: catalogItem?.type,
              rawSpecs: ((catalogItem?.specs ?? {}) as Record<string, unknown>),
            },
            priceBreakdown: (cartLine as { priceBreakdown?: { depositRub: number } | null }).priceBreakdown ?? null,
            options: cartLine.options,
          };
        }),
        flowType,
      );
      if (expectedOrderDeposit > 0) {
        const railLabel =
          orderDepositRail === "cash"
            ? "наличными"
            : orderDepositRail === "sbp"
              ? "СБП"
              : orderDepositRail === "yandex_pay"
                ? "Яндекс PAY"
                : "картой";
        notificationParts.push(
          `Залог: ${formatMoney(expectedOrderDeposit).replace(/[  ]/g, " ")} ₽ (${railLabel}, при получении)`,
        );
      }
    }
    notificationParts.push(
      `Оплата: ${payload.payment}`,
      `Доставка: ${payload.delivery}`,
      // FIX (nbsp): formatMoney emits U+00A0 group separators — normalize to
      // plain spaces so Telegram doesn't wrap the line one-char-per-line.
      `Итого: ${formatMoney(payload.totalAmount).replace(/[  ]/g, " ")} ₽`,
    );
    // ── iter15: bot web-app deep links instead of raw site URLs ──────────
    // A raw https://vip-bike.ru/... link opens in an external browser (login
    // friction inside Telegram). t.me/<bot>/app?startapp=... opens the Mini App
    // directly on the right analytics day. The startapp router already
    // understands analytics_{rentals|sales|services}_{YYYY-MM-DD}.
    // De-hardcode: bot username resolves from the CREW's metadata
    // (contacts.telegramBotUsername → env). No bot → the deeplink lines are
    // simply omitted: a t.me/null/app link would be worse than none.
    const crewBotUsername = await resolveCrewBotUsername(payload.slug);
    const deepLinkDate = payload.rentalStartDate || new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
    // No bot → no lines: a t.me/null/app link would be worse than none.
    const pushAnalytics = (label: string, kind: "rentals" | "sales" | "services") => {
      const startapp = `analytics_${kind}_${deepLinkDate}`;
      const href = crewBotAppLink(crewBotUsername, startapp);
      if (href) {
        notificationParts.push(
          ``,
          `${label} <a href="${href}">${startapp}</a>`,
          `📋 Лиды: <a href="${href}">${startapp}</a>`,
        );
      }
    };
    if (isServiceFlow) pushAnalytics("🔧 Сервис:", "services");
    else if (isSaleFlow) pushAnalytics("🛍️ Продажа:", "sales");
    else if (isStorageFlow) {
      // 2026-09-27: the «Хранение» wall exists now — the crew lands right on
      // the season board instead of a dead 404 deeplink.
      // 2026-09-29 (boss nuance 2): when the season row landed, the crew gets
      // the CARD deeplink too — one tap from the TG message to the bike's
      // timeline (фотофиксация, status moves, payment).
      const storageHref = crewBotAppLink(crewBotUsername, storageStartParam(payload.slug));
      if (storageHref) {
        notificationParts.push(
          ``,
          `🧊 Стена хранения: <a href="${storageHref}">Открыть «Хранение»</a>`,
        );
      }
      const cardHref = storageBikeId
        ? crewBotAppLink(crewBotUsername, storageStartParam(payload.slug, storageBikeId))
        : null;
      if (cardHref) {
        notificationParts.push(
          `🧊 Карточка байка: <a href="${cardHref}">Открыть карточку хранения</a>`,
        );
      }
    }
    else pushAnalytics("🔗 Аренда:", "rentals");

    await notifyAdmin(notificationParts.join("\n"));

    // ── Send the order notification to the CREW OWNER too (iter8) ──────────
    // Previously only the global admin received the "new order" text — the
    // owner got the generated DOCX but no order details (no phone, no period,
    // no payment). Resolve the owner via crews.owner_id (owner_id IS the
    // Telegram chat id) and skip the admin to avoid a duplicate message.
    try {
      const { data: ownerCrewRow } = await supabaseAdmin
        .from("crews")
        .select("owner_id")
        .eq("slug", payload.slug)
        .maybeSingle();
      const ownerChatId = ownerCrewRow?.owner_id ? String(ownerCrewRow.owner_id) : "";
      if (ownerChatId && ownerChatId !== String(adminChatId)) {
        const { sendComplexMessage } = await import("@/app/webhook-handlers/actions/sendComplexMessage");
        await sendComplexMessage(ownerChatId, notificationParts.join("\n"), undefined, { parseMode: "HTML" });
      }
    } catch (ownerNotifyErr) {
      logger.warn("[franchize] Failed to send order notification to crew owner", {
        slug: payload.slug,
        error: ownerNotifyErr instanceof Error ? ownerNotifyErr.message : String(ownerNotifyErr),
      });
    }

    // ── Send notification to creator too (Issue 4) ──
    if (payload.telegramUserId && payload.telegramUserId !== adminChatId) {
      const userFlowEmoji = isServiceFlow ? "🔧" : isStorageFlow ? "❄️" : flowType === "mixed" ? "📦" : isSaleFlow ? "🛍️" : isTestdrive ? "🏁" : "🧾";
      const userFlowLabel = isServiceFlow ? "Сервисная заявка" : isStorageFlow ? "Заявка на зимнее хранение" : flowType === "mixed" ? "Смешанный заказ" : isSaleFlow ? "Заказ на покупку" : isTestdrive ? "Заказ на тест-драйв" : "Заказ на аренду";

      // v3 polish: for rent flow, use centralized template builder with richer context
      // (total cost, deposit, pickup info, clear next-step CTA, inline buttons).
      // For other flows (sale/service/mixed/testdrive), keep the existing simple message.
      let userNotification: string;
      let userButtons: Array<Array<{ text: string; url: string }>> = [];
      if (flowType === "rental") {
        // Rent flow — use template builder
        userNotification = buildCartCheckoutRenterMessage({
          orderId: payload.orderId,
          bikeTitle: bikeLabel,
          startDate: payload.rentalStartDate,
          endDate: payload.rentalEndDate,
          totalCost: payload.totalAmount,
          depositRub: undefined, // deposit varies per bike; skip to avoid confusion
        });
        // Add inline buttons: my contract + chat with manager.
        // De-hardcode: crew metadata bot first, NEXT_PUBLIC/TELEGRAM_BOT_LINK
        // env as a deploy-time fallback; neither → no buttons (the message
        // text itself still informs the renter).
        const botLink =
          crewBotAppBase(crewBotUsername) ??
          (process.env.TELEGRAM_BOT_LINK || process.env.NEXT_PUBLIC_TELEGRAM_BOT_LINK || "").replace(/\/+$/, "");
        if (botLink) {
          userButtons = [
            [
              { text: "📄 Мой договор", url: `${botLink}?startapp=profile` },
              { text: "💬 Чат с менеджером", url: `${botLink}?startapp=support` },
            ],
          ];
        }
      } else if (isStorageFlow) {
        // 2026-09-29 (boss nuance 4): storage owners used to get the thin
        // generic copy — now the chat message itself carries the season,
        // the server-resolved storage place, the tariff and the next step.
        const stDetails = (payload.storageDetails ?? {}) as { bikeMake?: string; monthlyPriceRub?: number };
        const stMonthsLabel = formatStorageMonthsLabel(payload.rentalStartDate, payload.rentalEndDate);
        const stMonthlyRub = Math.round(Number(stDetails.monthlyPriceRub ?? 0));
        // RU dates in a RU chat (R1 review): the pickers may deliver either
        // DD.MM.YYYY or ISO — normalise through the season parser + Ru label.
        const stSeasonStartRu = storageIsoToRu(storageSeasonDateToIso(payload.rentalStartDate)) || payload.rentalStartDate || "";
        const stSeasonEndRu = storageIsoToRu(storageSeasonDateToIso(payload.rentalEndDate)) || payload.rentalEndDate || "";
        const esc = (v: unknown): string => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        userNotification = [
          `❄️ <b>Заявка на зимнее хранение #${payload.orderId}</b>`,
          `Байк: ${esc(stDetails.bikeMake || bikeLabel)}`,
          stSeasonStartRu
            ? `Сезон: ${stSeasonStartRu} → ${stSeasonEndRu || "…"}${stMonthsLabel ? ` (${stMonthsLabel})` : ""}`
            : "",
          storageCrewConfig?.address ? `Место хранения: ${esc(storageCrewConfig.address)}` : "",
          stMonthlyRub > 0
            ? `Тариф: ${formatMoney(stMonthlyRub)} ₽/мес · Итого: ${formatMoney(payload.totalAmount)} ₽`
            : `Итого: ${formatMoney(payload.totalAmount)} ₽`,
          `Статус: оформлено${pepMeta ? ", договор подписан вашей ПЭП" : ""}`,
          `📄 Договор хранения с актом приёма-передачи отправлен в этот чат.`,
          `Менеджер свяжется с вами, чтобы принять байк на хранение.`,
        ].filter(Boolean).join("\n");
        // Two buttons: the bike card (when the season row landed) + the wall.
        const storageHref = crewBotAppLink(crewBotUsername, storageStartParam(payload.slug));
        const cardHref = storageBikeId
          ? crewBotAppLink(crewBotUsername, storageStartParam(payload.slug, storageBikeId))
          : null;
        const ownerButtons: Array<{ text: string; url: string }> = [];
        if (cardHref) ownerButtons.push({ text: "🧊 Мой байк на хранении", url: cardHref });
        if (storageHref) ownerButtons.push({ text: "📋 Моё хранение", url: storageHref });
        if (ownerButtons.length > 0) userButtons = [ownerButtons];
      } else {
        // Other flows — keep existing simple message format
        userNotification = [
          `${userFlowEmoji} ${userFlowLabel} #${payload.orderId}`,
          `Байк: ${isServiceFlow ? (serviceBikeNames ?? bikeLabel) : bikeLabel}`,
          `Статус: ${isServiceFlow ? "заявка принята" : "оформлен, договор готов"}`,
          isServiceFlow && payload.rentalStartDate
            ? `Дата визита: ${payload.rentalStartDate}`
            : payload.rentalStartDate
              ? `Период: ${payload.rentalStartDate} ${rentStartTime} → ${payload.rentalEndDate || "..."} ${rentEndTime}`
              : "",
        ].filter(Boolean).join("\n");
      }

      try {
        const { sendComplexMessage } = await import("@/app/webhook-handlers/actions/sendComplexMessage");
        await sendComplexMessage(
          payload.telegramUserId,
          userNotification,
          userButtons,
          { parseMode: "HTML" },
        );
      } catch (userNotifyErr) {
        logger.warn("[franchize] Failed to send notification to order creator", {
          telegramUserId: payload.telegramUserId,
          error: userNotifyErr instanceof Error ? userNotifyErr.message : String(userNotifyErr),
        });
      }
    }

    const recipientSet = new Set<string>([adminChatId, payload.telegramUserId]);
    const { data: crewRow } = await supabaseAdmin
      .from("crews")
      .select("owner_id, metadata")
      .eq("slug", payload.slug)
      .maybeSingle();
    // owner_id IS the Telegram chat ID (user_id === telegram chat_id)
    if (crewRow?.owner_id) {
      recipientSet.add(String(crewRow.owner_id));
    }

    // ── Persist each bike document to rental_contract_artifacts ────────────────
    // For audit trail and consistent access across flows
    for (const doc of bikeDocs) {
      try {
        // Build passport + license strings from structured fields (like /doc)
        const passportStr = [payload.passportSeries, payload.passportNumber].filter(Boolean).join(" ").trim()
          || rentalSecrets?.renter_passport || userSensitive.passport || payload.renterPassport || null;
        const licenseStr = (payload.hasLicense !== false
          ? [payload.licenseSeries, payload.licenseNumber].filter(Boolean).join(" ").trim()
          : "")
          || (payload.hasLicense === false ? null : (rentalSecrets?.renter_driver_license || userSensitive.driverLicense || payload.renterDriverLicense || null));

        if (flowType === "sale") {
          // ── Sale contract artifacts (aligned with /doc command) ──────────
          // Use per-bike price from cart line (not order total)
          const bikeIndex = doc.cartLineIndex;
          const cartLine = payload.cartLines[bikeIndex];
          const salePrice = String(cartLine?.lineTotal || payload.totalAmount || "0");

          // Dedup by semantic key: same buyer + same bike = duplicate (retry)
          const { data: existingSale } = await supabaseAdmin
            .schema("private" as any)
            .from("sale_contract_artifacts")
            .select("id, storage_path")
            .eq("buyer_full_name", payload.recipient || "")
            .eq("resolved_bike_id", doc.bikeId)
            .maybeSingle();

          if (existingSale) {
            logger.info("[franchize] Duplicate sale detected (same buyer+bike), skipping", {
              existingId: existingSale.id,
              documentKey: doc.documentKey,
            });
            // Backfill storage_path on existing record if missing
            if (!existingSale.storage_path && (doc as any).storagePath) {
              await supabaseAdmin
                .schema("private" as any)
                .from("sale_contract_artifacts")
                .update({ storage_path: (doc as any).storagePath })
                .eq("id", existingSale.id);
              logger.info("[franchize] Backfilled storage_path on existing sale artifact");
            }
            continue; // Skip insert for this bike
          }

          const { error: artifactError } = await supabaseAdmin
            .schema("private" as any)
            .from("sale_contract_artifacts")
            .insert({
              contract_key: doc.documentKey,
              storage_path: (doc as any).storagePath || null,
              original_sha256: doc.sha256,
              requested_bike_id: null,
              resolved_bike_id: doc.bikeId,
              telegram_chat_id: payload.telegramUserId,
              telegram_message_id: null,
              crew_slug: payload.slug || null,
              buyer_full_name: payload.recipient || null,
              // iter15: phone was NEVER persisted — the sale detail drawer showed
              // “—” even though the buyer typed it at checkout (falcon-gt case).
              buyer_phone: payload.phone || null,
              buyer_passport_number: passportStr,
              buyer_passport_issued_by: payload.passportIssuedBy || rentalSecrets?.renter_passport_issued_by || null,
              buyer_passport_issue_date: payload.passportIssueDate || rentalSecrets?.renter_passport_issue_date || null,
              buyer_registration: payload.registrationAddress || rentalSecrets?.renter_registration || null,
              sale_price: salePrice,
              warranty_months: "0",
              template_version: CURRENT_RENTAL_TEMPLATE_VERSION,
              // Delivery fields (NEW — from web order payload.delivery)
              delivery_method: payload.delivery === "pickup" ? "pickup" : "transport_company",
              transport_company_name: payload.delivery === "delivery" ? (payload.deliveryCompany || null) : null,
              transport_payment_type: payload.delivery === "delivery" ? "buyer_pays" : null,
              // NOTE: sale_contract_artifacts has NO metadata column — the old
              // `metadata: {...}` field made the whole insert fail (PGRST204,
              // silently logged) so web-order sale artifacts were NEVER saved.
              // Order/bike context is recoverable from contract_key + storage path.
            });
          if (artifactError) {
            logger.error("[franchize] Failed to save sale_contract_artifact", {
              documentKey: doc.documentKey,
              error: artifactError.message,
            });
          }
        } else {
          // ── Rental/testdrive contract artifacts ────────────────────────────
          // Use per-bike price from cart line (aligned with sale artifacts).
          // Merged equipment doc: sum ALL equipment-only lines' totals.
          const bikeIndex = doc.cartLineIndex;
          const cartLine = payload.cartLines[bikeIndex];
          const bikePrice = equipmentLineIndices.length > 0 && bikeIndex === equipmentLineIndices[0]
            ? equipmentLineIndices.reduce((sum, eqIdx) => sum + (payload.cartLines[eqIdx]?.lineTotal || 0), 0)
            : (cartLine?.lineTotal || payload.totalAmount);

          // Dedup by semantic key: same renter + same bike + same start date = duplicate (retry)
          const { data: existingRental } = await supabaseAdmin
            .schema("private" as any)
            .from("rental_contract_artifacts")
            .select("id, storage_path")
            .eq("renter_full_name", payload.recipient || "")
            .eq("resolved_bike_id", doc.bikeId)
            .eq("rent_start_date", rentStartDate || "")
            .maybeSingle();

          if (existingRental) {
            logger.info("[franchize] Duplicate rental detected (same renter+bike+date), skipping", {
              existingId: existingRental.id,
              documentKey: doc.documentKey,
            });
            // Backfill storage_path on existing record if missing
            if (!existingRental.storage_path && (doc as any).storagePath) {
              await supabaseAdmin
                .schema("private" as any)
                .from("rental_contract_artifacts")
                .update({ storage_path: (doc as any).storagePath })
                .eq("id", existingRental.id);
              logger.info("[franchize] Backfilled storage_path on existing rental artifact");
            }
            continue; // Skip insert for this bike
          }

          const { error: artifactError } = await supabaseAdmin
            .schema("private" as any)
            .from("rental_contract_artifacts")
            .insert({
              contract_key: doc.documentKey,
              storage_path: (doc as any).storagePath || null,
              original_sha256: doc.sha256,
              requested_bike_id: null,
              resolved_bike_id: doc.bikeId, // FIX: now properly resolved to actual bike ID
              telegram_chat_id: payload.telegramUserId,
              telegram_message_id: null,
              // iter15: crew_slug is NOT NULL in the artifacts tables — the
              // insert silently failed (PGRST204/23502 logged only) for EVERY
              // web order, which is why kawasaki had no artifact row at all.
              crew_slug: payload.slug || null,
              renter_full_name: payload.recipient || null,
              // iter15: persist the phone — getFranchizeRentalCard reads the
              // renter's phone from the artifact first; without this column the
              // rental page showed no phone for web orders (kawasaki case).
              renter_phone: payload.phone || null,
              renter_passport: passportStr,
              renter_passport_issued_by: payload.passportIssuedBy || rentalSecrets?.renter_passport_issued_by || null,
              renter_passport_issue_date: payload.passportIssueDate || rentalSecrets?.renter_passport_issue_date || null,
              renter_registration: payload.registrationAddress || rentalSecrets?.renter_registration || null,
              renter_driver_license: licenseStr,
              renter_birth_date: payload.birthDate || docIdentity.renterBirthDate || null,
              license_categories: payload.licenseCategories || rentalSecrets?.license_categories || null,
              rent_start_date: rentStartDate || null,
              rent_end_date: rentEndDate || null,
              daily_price: null,
              // iter15: real expected deposit from bike specs (NOT the 500₽
              // reservation hold in payload.depositAmount — different things).
              // boss-R1 fix 3: a testdrive is free — the bike's specs deposit
              // (20 000 ₽) leaked into the artifact as a phantom charge.
              // reviewer R2: the guard must be PER-LINE — a testdrive line
              // inside a rental/mixed cart used to leak its specs deposit.
              deposit_rub: flowType === "testdrive" || bikeFlowTypes[doc.cartLineIndex] === "testdrive"
                ? "0"
                : (() => {
                    const specs = ((byId.get(doc.bikeId)?.specs as Record<string, unknown> | undefined) ?? {});
                    const parsed = Number(String(specs.deposit_rub ?? specs.deposit ?? "").replace(/[^\d]/g, ""));
                    return Number.isFinite(parsed) && parsed > 0 ? String(parsed) : null;
                  })(),
              total_sum: bikePrice,
              template_version: CURRENT_RENTAL_TEMPLATE_VERSION,
              // NOTE: rental_contract_artifacts has NO metadata column — the old
              // `metadata: {...}` field made the whole insert fail (PGRST204,
              // silently logged) so web-order artifacts were NEVER saved. The
              // artifact is linked to its rental via rental_id (set below) and
              // carries order context inside contract_key.
            });
          if (artifactError) {
            logger.error("[franchize] Failed to save rental_contract_artifact", {
              documentKey: doc.documentKey,
              error: artifactError.message,
            });
          }
        }
      } catch (artifactError) {
        logger.error("[franchize] Exception saving contract artifact", {
          documentKey: doc.documentKey,
          error: artifactError instanceof Error ? artifactError.message : String(artifactError),
        });
      }
    }

    // ── Create public.rentals row (aligned with /doc flow) ────────────────
    // This ensures the rental appears in analytics and the bike shows as busy
    // Service orders don't create rentals — they create a lead for the crew to process
    const createdRentals: Array<{ rentalId: string; bikeName: string; bikeId: string; totalRub: number; startIso: string; endIso: string }> = [];
    if ((flowType === "rental" || flowType === "mixed") && !isServiceFlow && payload.rentalStartDate && payload.rentalEndDate) {
      try {
        // time-aware ISO timestamps (use cart-line times if available).
        // FIX (iter10): times picked by the renter are Moscow local time —
        // append the +03:00 offset. The old `new Date("...T10:00:00")` parsed
        // in the SERVER's local timezone (UTC on Vercel) → a 10:00 rental
        // became 13:00 MSK in the DB and the doc. Mirrors /doc's
        // convertTextDateToTimestamp(date, time, 3).
        // CODEREVIEW FIX: harden against malformed window values (e.g. a
        // hand-crafted startapp link with startTime=9am). new Date() on a bad
        // string returns Invalid Date and .toISOString() THROWS, silently
        // skipping rental creation for the whole order. Validate + fallback.
        const HH_MM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
        const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
        const normWindowTime = (value: unknown): string =>
          typeof value === "string" && HH_MM_RE.test(value.trim()) ? value.trim() : "10:00";
        const normWindowDate = (value: unknown): string => {
          const s = typeof value === "string" ? value.trim() : "";
          return ISO_DATE_RE.test(s) ? s : new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
        };
        const firstLine = payload.cartLines[0];
        const startDate = normWindowDate(payload.rentalStartDate);
        const endDate = normWindowDate(payload.rentalEndDate);
        const startTime = normWindowTime((firstLine as any)?.options?.rentStartTime);
        const endTime = normWindowTime((firstLine as any)?.options?.rentEndTime);
        const startMs = new Date(`${startDate}T${startTime}:00+03:00`).getTime();
        const endMs = new Date(`${endDate}T${endTime}:00+03:00`).getTime();
        let startIso: string;
        let endIso: string;
        if (Number.isFinite(startMs) && Number.isFinite(endMs)) {
          startIso = new Date(startMs).toISOString();
          endIso = new Date(endMs).toISOString();
        } else {
          // Defensive fallback (unreachable via the UI — <input type="time">
          // always emits HH:MM; only hand-crafted startapp links could get here)
          const nowMs = Date.now();
          startIso = new Date(nowMs).toISOString();
          endIso = new Date(nowMs).toISOString();
          logger.warn("[franchize] Rental window fell back to now() after validation", {
            startDate: payload.rentalStartDate, endDate: payload.rentalEndDate, startTime, endTime,
          });
        }

        // Resolve crew owner once (avoid N+1 queries)
        const { data: crewRow } = await supabaseAdmin.from("crews").select("id, owner_id").eq("slug", payload.slug).maybeSingle();
        if (!crewRow?.id) {
          logger.error("[franchize] Crew not found for slug:", payload.slug, "— skipping rental creation");
          throw new Error(`Crew not found for slug: ${payload.slug}`);
        }
        const crewId = crewRow.id;
        const crewOwnerChatId = await resolveCrewOwnerChatId(supabaseAdmin, crewId);

        for (const doc of bikeDocs) {
          // For mixed flow, only create rental rows for rental bikes (not sale bikes)
          const bikeIndex = doc.cartLineIndex;
          const bikeFlowType = bikeFlowTypes[bikeIndex];
          // Skip sale AND testdrive lines in mixed flow (reviewer R2: a
          // testdrive is a free ride — no rental row, no phantom deposit).
          if (bikeFlowType === "sale" || bikeFlowType === "testdrive") continue;

          // Merged equipment document: sum ALL equipment-only lines' totals
          const docTotal =
            equipmentLineIndices.length > 0 && bikeIndex === equipmentLineIndices[0]
              ? equipmentLineIndices.reduce((sum, eqIdx) => sum + (payload.cartLines[eqIdx]?.lineTotal || 0), 0)
              : (payload.cartLines[bikeIndex]?.lineTotal || 0);

          // Pick the bike's last known odometer from its specs so the operator
          // gets a pre-filled odometer prompt at activation (mirrors /doc flow).
          const bikeSpecs = ((byId.get(doc.bikeId)?.specs as Record<string, unknown> | undefined) ?? {});
          const lastKnownOdometer = Number(bikeSpecs.last_known_odometer ?? bikeSpecs.odometer ?? NaN);

          // ── iter15: real deposit + payment split for the rental row ──────
          // payload.depositAmount is the CREW RESERVATION HOLD (often 500₽) —
          // NOT the security deposit. The real expected deposit lives in bike
          // specs (specs.deposit_rub, e.g. 20 000 ₽ for kawasaki-ex650k).
          // Store the real value in metadata so rental page / analytics never
          // show the meaningless 500. Payment split mirrors the /doc shape
          // ({bank, cash, card_destination}) so getPaymentSplit works for both.
          // boss 2026-09-29 fixes (reviewer R1):
          //   - specs WITHOUT deposit_rub fall back to the SAME default the
          //     contract prints (WEB_ORDER_DEFAULT_BIKE_DEPOSIT_RUB) — before,
          //     checkout showed 20 000 ₽ while the row stored nothing;
          //   - qty multiplies — the renter leaves qty × deposit physically,
          //     one row per cart line, so the row carries the line total;
          //   - equipment-only rows still carry no deposit (parity with the
          //     gear flow; the equipment CONTRACT prints its own 5000 default).
          const lineQty = payload.cartLines[bikeIndex]?.qty || 1;
          const expectedDepositRub = doc.isEquipmentOnlyLine
            ? null
            : (() => {
                const parsed = Number(String(bikeSpecs.deposit_rub ?? bikeSpecs.deposit ?? "").replace(/[^\d]/g, ""));
                const base = Number.isFinite(parsed) && parsed > 0 ? parsed : WEB_ORDER_DEFAULT_BIKE_DEPOSIT_RUB;
                return base * lineQty;
              })();
          // Rail resolved ONCE per order (above the doc loop) — the contract
          // split and this row can no longer disagree.
          const resolvedDepositMethod = orderDepositRail;
          const rentalPaymentSplit = buildWebOrderPaymentSplit({
            mainPayment: payload.payment,
            depositRail: resolvedDepositMethod,
            lineTotal: payload.cartLines[bikeIndex]?.lineTotal || 0,
            depositRub: expectedDepositRub,
          });
          // iter20: deposit METHOD — explicit now: the renter (or the
          // "same as rent" default) decides how the deposit is collected, so
          // the analytics item sheet shows the real rail instead of the old
          // "deposit always rides the cash part" derivation. Mirrored into
          // the rentals table columns as well (deposit_amount was always 0
          // for web orders — the cron CSV reads the TABLE columns).
          const expectedDepositMethod = expectedDepositRub
            ? depositMethodMetadataLabel(resolvedDepositMethod)
            : null;
          const depositMethodColumnValue = depositMethodColumnValueFor(resolvedDepositMethod);
          // Equipment parsed from the cart-line perk string (parity with /doc).
          // 2026-10-03: shared parser — same object the todo block below reads.
          const rentalEquipment = parsePerkEquipmentFlags(
            payload.cartLines[bikeIndex]?.options?.perk,
          );

          // ── 2026-09-11: persist the ACTUAL charged bike/gear split ──
          // Before today the cash/card checkout path (this insert) never
          // wrote equipment_price/bike_price — only the invoice webhook did.
          // The subrenter split then fell back to the FLAT unit-price
          // estimate, which drifts from reality now that gear pro-rates with
          // the rental duration (hourly half price, day 1 full + 2nd+ day
          // half). The stored values are the ONE truth the split, the
          // profile and analytics read (iter25 contract).
          const chargedSplit = (() => {
            const line = payload.cartLines[bikeIndex];
            const lineTotalRub = Math.round(Number(line?.lineTotal || 0));
            if (doc.isEquipmentOnlyLine) {
              // standalone gear rental: the whole total IS gear revenue
              return lineTotalRub > 0 ? { equipment_price: lineTotalRub, bike_price: 0 } : {};
            }
            const pb = (line as { priceBreakdown?: { helmetRub?: unknown; extrasRub?: unknown } })?.priceBreakdown;
            if (!pb) return {};
            const helmetRub = Number(pb.helmetRub);
            const extrasRub = Number(pb.extrasRub);
            if (!Number.isFinite(helmetRub) && !Number.isFinite(extrasRub)) return {};
            const gearRub = Math.max(0, Math.round((Number.isFinite(helmetRub) ? helmetRub : 0) + (Number.isFinite(extrasRub) ? extrasRub : 0)));
            const equipmentPrice = Math.min(gearRub, Math.max(0, lineTotalRub));
            return { equipment_price: equipmentPrice, bike_price: Math.max(0, lineTotalRub - equipmentPrice) };
          })();

          try {
            const { data: rentalRow, error: rentalInsertError } = await supabaseAdmin
              .from("rentals")
              .insert({
                // FIX: renter's Telegram id first — the profile "Мои аренды" digest
                // matches rentals by user_id/owner_id, so the renter must see this
                // rental. Phone stays in metadata.renter_phone for operators.
                user_id: payload.telegramUserId || payload.phone,
                owner_id: crewOwnerChatId || payload.telegramUserId,
                vehicle_id: doc.bikeId, // FIX: was bikeName (a label), now uses actual bike ID
                crew_id: crewId,
                requested_start_date: startIso,
                requested_end_date: endIso,
                agreed_start_date: startIso,
                agreed_end_date: endIso,
                status: "pending_confirmation", // 2-step: operator activates via LEADS page → active
                payment_status: payload.payment === "telegram_xtr" ? "interest_paid" : "pending",
                total_cost: Math.round(docTotal || payload.totalAmount),
                // iter20: real table-column mirror of the expected deposit so
                // the cron CSV (which reads rentals.deposit_amount / .deposit_method)
                // stops showing 0 / empty for web orders. Boss 2026-09-29:
                // the method honours the renter's deposit rail choice
                // (CHECK: cash|bank_transfer|telegram_stars|none).
                ...(expectedDepositRub ? { deposit_amount: expectedDepositRub } : {}),
                ...(expectedDepositRub ? { deposit_method: depositMethodColumnValue } : {}),
                metadata: {
                  source: "franchize_web_order",
                  order_id: payload.orderId,
                  doc_sha256: doc.sha256,
                  document_key: doc.documentKey,
                  renter_name: payload.recipient,
                  renter_phone: payload.phone,
                  renter_telegram_id: payload.telegramUserId,
                  flow_type: flowType,
                  bike_name: doc.bikeName,
                  // 2026-09-10: canonical equipment marker (same as /ekip and
                  // bot /doc) — the money trigger keys off metadata.item_type
                  // to write income_equipment instead of income_rental.
                  ...(doc.isEquipmentOnlyLine ? { item_type: "equipment" as const } : {}),
                  ...(doc.isEquipmentOnlyLine && crewId ? { crew_id: crewId } : {}),
                  // Snapshot of the merged equipment lines (ids + titles) so the
                  // rental card / CSV can render what was actually issued.
                  ...(doc.isEquipmentOnlyLine && doc.equipmentItems
                    ? {
                        equipment_items: doc.equipmentItems.map((i) => ({
                          id: i.id,
                          title: `${i.make} ${i.model}`.trim(),
                          daily_price: i.dailyPrice,
                        })),
                        equipment_count: doc.equipmentItems.length,
                      }
                    : {}),
                  // iter15: real expected deposit from bike specs + split shape
                  // aligned with /doc (never the 500₽ reservation hold).
                  // iter20: + deposit_method so the analytics sheet shows the
                  // expected collection method, not «способ не указан».
                  // boss 2026-09-29: the rail is the RENTER'S CHOICE
                  // (cash | tbank | sbp — "same as rent" resolved at checkout),
                  // and payment_split routes the deposit into its cash/bank
                  // part accordingly.
                  ...(expectedDepositRub ? { deposit_amount: expectedDepositRub } : {}),
                  ...(expectedDepositRub ? { deposit_rub: expectedDepositRub } : {}),
                  ...(expectedDepositMethod ? { deposit_method: expectedDepositMethod } : {}),
                  ...(expectedDepositRub ? { deposit_method_choice: resolvedDepositMethod } : {}),
                  payment_split: rentalPaymentSplit,
                  equipment: rentalEquipment,
                  ...(chargedSplit as Record<string, number>),
                  ...(Number.isFinite(lastKnownOdometer)
                    ? { last_known_odometer: lastKnownOdometer, odometer_before_hint: lastKnownOdometer }
                    : {}),
                  // ПЭП audit record — binds the renter's Telegram identity to
                  // the exact document (sha256) he accepted at checkout.
                  ...(pepAudit
                    ? { pep_signature: { ...pepAudit, doc_sha256: doc.sha256, document_key: doc.documentKey } }
                    : {}),
                },
              })
              .select("rental_id")
              .maybeSingle();
            if (rentalInsertError) {
              logger.warn("[franchize] Rental insert error:", { error: rentalInsertError.message, bikeId: doc.bikeId });
            } else if (rentalRow?.rental_id) {
              logger.info("[franchize] Created rental row:", rentalRow.rental_id, "bike:", doc.bikeId);
              createdRentals.push({
                rentalId: rentalRow.rental_id,
                bikeName: doc.bikeName,
                bikeId: doc.bikeId,
                totalRub: Math.round(docTotal || payload.totalAmount),
                startIso,
                endIso,
              });

              // Link the contract artifact to the rental so the rental page can
              // resolve the renter (telegram_chat_id) + offer the contract download.
              try {
                const { error: artifactLinkError } = await supabaseAdmin
                  .schema("private" as any)
                  .from("rental_contract_artifacts")
                  .update({ rental_id: rentalRow.rental_id })
                  .eq("original_sha256", doc.sha256)
                  .is("rental_id", null);
                if (artifactLinkError) {
                  logger.warn("[franchize] artifact→rental link failed (non-fatal):", artifactLinkError.message);
                }
              } catch (artifactLinkErr) {
                logger.warn("[franchize] artifact→rental link threw (non-fatal):", artifactLinkErr);
              }

              // Create verification todos for this rental (5 todos: passport mainpage,
              // passport registration, drivers license, odometer, dates)
              try {
                const { createRentalVerificationTodos } = await import("@/app/franchize/server-actions/rental-verification-todos");
                const leadId = payload.phone || payload.telegramUserId;
                const todosResult = await createRentalVerificationTodos(rentalRow.rental_id, crewId, leadId);
                if (todosResult.success) {
                  logger.info(`[franchize] Created ${todosResult.created} verification todos for rental ${rentalRow.rental_id}`);
                } else {
                  logger.warn(`[franchize] Failed to create verification todos for rental ${rentalRow.rental_id}:`, todosResult.error);
                }
              } catch (todoErr) {
                logger.warn("[franchize] Failed to create verification todos (non-fatal):", todoErr);
              }
            }
          } catch (rentalErr) {
            logger.warn("[franchize] Failed to create rental row:", rentalErr);
          }
        }

    // ── FIX (2026-08-29, "личные данные не подставились при следующей
    // аренде"): persist the renter's personal data to
    // private.user_rental_secrets keyed by HIS chat_id.
    //
    // The /doc bot flow stores these secrets at contract generation and links
    // them to the renter via the QR claim step. The web checkout already knows
    // the renter's telegram id from initData — no QR needed — but it never
    // wrote the row, so the order-page prefill chain
    // (getRentalDocsPrefillAction → getLatestRentalDataWithSource) came up
    // empty for returning web renters and they re-typed their passport every
    // time. Non-fatal on failure: the order itself is already complete.
    if (payload.telegramUserId && payload.slug) {
      try {
        const { isCrewMember: isCrewMemberOfSlug, upsertWebOrderRenterSecret } = await import("@/app/lib/user-rental-secrets");
        // Guard: an operator placing an order under his own session must not
        // store the renter's data under his own chat_id (it would pollute his
        // own prefill). Those renters are served by the phone-based fallback.
        const operatorSession = await isCrewMemberOfSlug(String(payload.telegramUserId), payload.slug);
        if (!operatorSession) {
          const webPassport = [payload.passportSeries, payload.passportNumber].filter(Boolean).join(" ").trim() || null;
          const webLicense = payload.hasLicense === false
            ? null
            : [payload.licenseSeries, payload.licenseNumber].filter(Boolean).join(" ").trim() || null;
          const hasAnyPersonalData = Boolean(
            payload.recipient || payload.phone || webPassport || webLicense || payload.birthDate,
          );
          if (hasAnyPersonalData) {
            const saved = await upsertWebOrderRenterSecret({
              chatId: String(payload.telegramUserId),
              crewSlug: payload.slug,
              fullName: payload.recipient || null,
              phone: payload.phone || null,
              birthDate: payload.birthDate || null,
              passport: webPassport,
              passportIssuedBy: payload.passportIssuedBy || null,
              passportIssueDate: payload.passportIssueDate || null,
              registration: payload.registrationAddress || null,
              driverLicense: webLicense,
              licenseCategories: payload.licenseCategories || null,
              licenseExpiryDate: payload.licenseExpiryDate || null,
              sourceRentalId: createdRentals[0]?.rentalId ?? null,
            });
            if (saved) {
              logger.info("[franchize] web-order renter secret saved for next-rent prefill", {
                orderId: payload.orderId,
                crewSlug: payload.slug,
              });
            } else {
              logger.warn("[franchize] web-order renter secret upsert failed (non-fatal)", {
                orderId: payload.orderId,
                crewSlug: payload.slug,
              });
            }
          }
        }
      } catch (secretErr) {
        logger.warn("[franchize] web-order renter secret upsert threw (non-fatal):", secretErr);
      }
    }

    // ── Notify renter + crew owner + admin with a Mini App deep link ──────
        // The renter opens /franchize/{slug}/rental/{id} in the web app to add
        // ДО/ПОСЛЕ photos; the owner/admin activate the rental from the same page.
        //
        // FIX (2026-08-29, "одна буква на строку"): formatMoney() uses
        // toLocaleString("ru-RU") which inserts U+00A0 (nbsp) group separators —
        // combined with long HTML lines, Telegram's wrapping algorithm broke the
        // notification into one character per line on mobile. All notification
        // text is now normalized: nbsp/narrow-nbsp → regular space.
        //
        // FIX (2026-09-05, "одна буква на строку" round 2): nbsp-only
        // normalization was NOT enough — the bike line still arrived split one
        // character per line (R/e/g/u/l…, " · ", dates and price included).
        // Hardened sanitizer:
        //   1. CR/CRLF → LF; strips every break-prone invisible char Telegram
        //      may render as a line break or break opportunity: \v \f
        //      NEL(U+0085) LS/PS(U+2028/U+2029), zero-width & bidi controls
        //      (U+200B–U+200F, U+2060–U+206F, U+FEFF), other control chars.
        //   2. nbsp family (U+00A0/U+202F/U+2007) → plain space (kept from 08-29).
        //   3. REPAIRS the pathological shape itself: a run of ≥6 consecutive
        //      one-character lines is re-joined into a single line
        //      ("R\ne\ng…" → "Reg…"). Legit text never contains 6+ single-char
        //      lines in a row, so even if a mangled string sneaks in from
        //      imported/edited data, the notification renders correctly.
        //   4. oneLine() collapses newline/whitespace runs in interpolated data
        //      (bike names / recipient / phone never legitimately multiline).
        //   5. esc() HTML-escapes data — these messages go out as parse_mode HTML.
        if (createdRentals.length > 0) {
          // De-hardcode: reuse the crew-metadata bot resolved earlier in this
          // function (contacts.telegramBotUsername → env → null). null → the
          // deeplink lines/buttons are omitted, the texts themselves still go.
          const botUsername = crewBotUsername;
          const botLinkOr = (startapp: string) => crewBotAppLink(botUsername, startapp);
          // Round-2 hardening lives in @/lib/tg-text (tested in
          // tests/tg-text.spec.ts): strips break-prone invisible chars,
          // nbsp family → space, and re-joins "о д н а  б у к в а" runs.
          const tgText = sanitizeTelegramText;
          const oneLine = oneLineValue;
          const esc = escapeHtmlText;
          const fmtRu = (iso: string) => {
            const d = new Date(iso);
            return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
          };
          const renterLines = tgText([
            `🏍 <b>Аренда создана</b>`,
            ``,
            ...createdRentals.map((r) => [
              `🏍 ${esc(r.bikeName)}`,
              `📅 ${fmtRu(r.startIso)} → ${fmtRu(r.endIso)}`,
              `💰 ${formatMoney(r.totalRub)} ₽`,
            ].join("\n")),
            ``,
            `Откройте страницу аренды в приложении — там можно добавить фото байка ДО поездки, скачать договор и написать менеджеру.`,
          ].join("\n"));

          const notifyTargets = new Set<string>([String(adminChatId), String(crewOwnerChatId || "")]);
          const rentalsAnalyticsLink = botLinkOr("rentals_analytics");
          const singleRentalUrl = createdRentals.length === 1 ? botLinkOr(`rental_${createdRentals[0].rentalId}`) : null;
          const contractProfileUrl = botLinkOr("profile");
          const rentalsButtons: Array<Array<{ text: string; url: string }>> | undefined = createdRentals.length === 1
            ? singleRentalUrl
              ? [[{ text: "🔑 Открыть аренду", url: singleRentalUrl }]]
              : undefined
            : createdRentals
                .map((r) => {
                  const url = botLinkOr(`rental_${r.rentalId}`);
                  return url ? [{ text: `🔑 ${oneLine(r.bikeName)}`, url }] : null;
                })
                .filter((b): b is { text: string; url: string }[] => b !== null);
          for (const target of notifyTargets) {
            if (!target || target === "undefined") continue;
            try {
              const { sendComplexMessage } = await import("@/app/webhook-handlers/actions/sendComplexMessage");
              await sendComplexMessage(
                target,
                tgText([
                  `🔑 <b>Новая аренда ожидает активации</b> (#${oneLine(payload.orderId)})`,
                  ``,
                  ...createdRentals.map((r) => `🏍 ${esc(r.bikeName)} · ${fmtRu(r.startIso)} → ${fmtRu(r.endIso)} · ${formatMoney(r.totalRub)} ₽`).join("\n"),
                  ``,
                  `Получатель: ${esc(payload.recipient)}`,
                  `Телефон: ${esc(payload.phone)}`,
                  `Одометр подскажет страница аренды (последнее известное значение подгружено из карточки байка).`,
                  ...(rentalsAnalyticsLink ? [``, `<a href="${rentalsAnalyticsLink}">📈 Аналитика аренд</a>`] : []),
                ].join("\n")),
                rentalsButtons && rentalsButtons.length > 0 ? rentalsButtons : undefined,
                // FIX: url-buttons need an INLINE keyboard — the default "reply"
                // keyboard ignores/invalidates url buttons and pollutes the
                // operator's chat with a one-time menu.
                { parseMode: "HTML", keyboardType: "inline" },
              );
            } catch (ownerNotifyErr) {
              logger.warn("[franchize] Failed to send rental deeplink notification to owner/admin:", { target, error: ownerNotifyErr instanceof Error ? ownerNotifyErr.message : String(ownerNotifyErr) });
            }
          }

          try {
            const { sendComplexMessage } = await import("@/app/webhook-handlers/actions/sendComplexMessage");
            const renterButtons: Array<Array<{ text: string; url: string }>> | undefined = createdRentals.length === 1
              ? (singleRentalUrl || contractProfileUrl
                  ? [
                      ...(singleRentalUrl ? [[{ text: "📸 Открыть страницу аренды", url: singleRentalUrl }]] : []),
                      ...(contractProfileUrl ? [[{ text: "📄 Мой договор", url: contractProfileUrl }]] : []),
                    ]
                  : undefined)
              : createdRentals
                  .map((r) => {
                    const url = botLinkOr(`rental_${r.rentalId}`);
                    return url ? [{ text: `📸 ${oneLine(r.bikeName)}`, url }] : null;
                  })
                  .filter((b): b is { text: string; url: string }[] => b !== null);
            await sendComplexMessage(
              payload.telegramUserId,
              renterLines,
              renterButtons && renterButtons.length > 0 ? renterButtons : undefined,
              { parseMode: "HTML", keyboardType: "inline" },
            );
          } catch (renterNotifyErr) {
            logger.warn("[franchize] Failed to send rental deeplink notification to renter:", { error: renterNotifyErr instanceof Error ? renterNotifyErr.message : String(renterNotifyErr) });
          }

          // POLISH (subrenter): the bike's partner owner (specs.subrenter_chat_id)
          // is a mini-admin for his bike — notify him with the same deeplink so
          // he can follow HIS bike's rental. Skipped when he IS the crew owner /
          // admin / renter (they already got their copy above).
          for (const r of createdRentals) {
            try {
              const specs = ((byId.get(r.bikeId)?.specs as Record<string, unknown> | undefined) ?? {});
              const subrenterChatId = typeof specs.subrenter_chat_id === "string" && specs.subrenter_chat_id
                ? String(specs.subrenter_chat_id)
                : null;
              if (
                !subrenterChatId ||
                subrenterChatId === String(crewOwnerChatId || "") ||
                subrenterChatId === String(adminChatId || "") ||
                subrenterChatId === String(payload.telegramUserId || "")
              ) {
                continue;
              }
              const { sendComplexMessage } = await import("@/app/webhook-handlers/actions/sendComplexMessage");
              await sendComplexMessage(
                subrenterChatId,
                tgText([
                  `🔑 <b>Новая аренда вашего байка</b>`,
                  ``,
                  `🏍 ${esc(r.bikeName)} · ${fmtRu(r.startIso)} → ${fmtRu(r.endIso)} · ${formatMoney(r.totalRub)} ₽`,
                  ``,
                  `Получатель: ${esc(payload.recipient)}`,
                  `Аренда ожидает активации оператором экипажа.`,
                ].join("\n")),
                (() => {
                  const subRentalUrl = botLinkOr(`rental_${r.rentalId}`);
                  return subRentalUrl ? [[{ text: "🔑 Открыть аренду", url: subRentalUrl }]] : undefined;
                })(),
                { parseMode: "HTML", keyboardType: "inline" },
              );
            } catch (subrenterNotifyErr) {
              logger.warn("[franchize] Failed to send rental deeplink notification to subrenter:", { bikeId: r.bikeId, error: subrenterNotifyErr instanceof Error ? subrenterNotifyErr.message : String(subrenterNotifyErr) });
            }
          }
        }
      } catch (rentalSetupErr) {
        logger.warn("[franchize] Rental creation setup failed:", rentalSetupErr);
      }
    }

    let sourceRentalId: string | null = null;

    // FIX (iter14): this used to run UNPROTECTED between the TG sends and the
    // rental-creation block — a transient DB error here aborted the whole
    // order AFTER the doc was already delivered (rental row never written).
    // Also note: it now runs AFTER the rental rows are created, so the
    // orderId lookup actually FINDS the fresh rental (previously it always
    // missed and the contract_verifiers attachment never worked in the web
    // flow).
    try {
      if (flowType === "rental") {
        // FIX (ywp review 2026-10-20): the filter used the camelCase orderId
        // jsonb key, but the rentals insert writes metadata.order_id
        // (snake_case) — the lookup matched ZERO rows ever (prod-checked:
        // 0 camel vs 5+ snake), so contract verifiers never attached to
        // web-order rentals.
        const { data: rentalRow, error: rentalLookupError } = await supabaseAdmin
          .from("rentals")
          .select("rental_id, metadata")
          .eq("metadata->>order_id", payload.orderId)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (rentalLookupError) {
          logger.warn("[franchize] rental lookup for contract attachment failed", {
            orderId: payload.orderId,
            slug: payload.slug,
            error: rentalLookupError.message,
          });
        } else if (!rentalRow?.rental_id) {
          logger.warn("[franchize] rental not found for contract attachment", {
            orderId: payload.orderId,
            slug: payload.slug,
          });
        } else {
          sourceRentalId = String(rentalRow.rental_id);
          const existingMetadata =
            rentalRow.metadata && typeof rentalRow.metadata === "object" ? (rentalRow.metadata as Record<string, unknown>) : {};
          const rentalScope = `rental:${rentalRow.rental_id}`;

          // Attach all bike documents to the rental metadata
          const contractVerifiers = bikeDocs.map((doc, idx) => {
            const verifierScope = `${flowType}:${payload.slug}:${payload.orderId}:bike${idx}`;
            return {
              scope: rentalScope,
              sourceScope: verifierScope,
              documentKey: doc.documentKey,
              originalSha256: doc.sha256,
              status: "verified" as const,
              verifiedAt: new Date().toISOString(),
              expiresAt: null,
            };
          });

          const { error: rentalUpdateError } = await supabaseAdmin
            .from("rentals")
            .update({
              metadata: {
                ...existingMetadata,
                contract_verifiers: contractVerifiers,
                // Also keep the first one as the primary for backward compatibility
                contract_verifier: contractVerifiers[0],
              },
            })
            .eq("rental_id", rentalRow.rental_id);

          if (rentalUpdateError) {
            logger.warn("[franchize] rental contract verifier attachment failed", {
              rentalId: rentalRow.rental_id,
              orderId: payload.orderId,
              error: rentalUpdateError.message,
            });
          }
        }
      }
    } catch (attachErr) {
      logger.warn("[franchize] contract attachment failed (non-fatal)", { orderId: payload.orderId, error: attachErr instanceof Error ? attachErr.message : String(attachErr) });
    }

    // ── Send DOCX for each bike ─────────────────────────────────────────────
    // Web app users are already authenticated; QR for repeat rental is unnecessary.
    // The /doc command flow (different code path) handles QR generation for unauthenticated users.
    //
    // FIX (iter14): the sends used to run BEFORE the rentals/artifacts were
    // persisted and SEQUENTIALLY (~1-3s per recipient). On slow Telegram API
    // responses the whole serverless invocation hit the platform timeout
    // right after the doc was delivered — the operator got the DOCX but the
    // rental row / artifact / todos were never written (live case:
    // order-mtbnsf97-zukmfy, kawasaki-ex650k, 2026-08-27). Now: (a) the
    // critical DB writes (artifacts + rentals + attachment) happen FIRST,
    // (b) the sends fan out in PARALLEL, (c) a partial send failure (some
    // recipients unreachable) no longer aborts the remaining setup — the
    // order data is already safe. Only a TOTAL send failure fails the action
    // so the renter can retry.
    const sendTargets = Array.from(recipientSet);
    const sendResults = await Promise.all(
      sendTargets.flatMap((recipientId) =>
        bikeDocs.map((doc) =>
          sendTelegramDocument(recipientId, new Blob([doc.bytes]), doc.fileName)
            .then((r) => ({ recipientId, fileName: doc.fileName, ok: Boolean(r?.success), error: r?.error || null }))
            .catch((e: unknown) => ({ recipientId, fileName: doc.fileName, ok: false, error: e instanceof Error ? e.message : String(e) })),
        ),
      ),
    );
    const failedSends = sendResults.filter((r) => !r.ok);
    if (sendTargets.length > 0 && failedSends.length === sendResults.length) {
      // EVERY send failed — nothing was delivered; surface a retryable error.
      throw new Error(failedSends[0]?.error || `Failed to send DOCX to all recipients (${sendTargets.length})`);
    }
    if (failedSends.length > 0) {
      logger.warn("[franchize] Partial DOCX delivery failure (order data already saved)", {
        orderId: payload.orderId,
        failed: failedSends.map((f) => `${f.recipientId}:${f.fileName}`).join(", "),
      });
    }

    // Use the first bike's document info for the notification log
    await updateFranchizeOrderNotificationLog(logId, {
      send_status: "sent",
      rendered_markdown: `Generated ${bikeDocs.length} contract${bikeDocs.length > 1 ? "s" : ""}: ${bikeDocs.map(d => d.fileName).join(", ")}`,
      doc_file_name: bikeDocs.map(d => d.fileName).join(", "),
      ...(failedSends.length > 0
        ? { last_error: `Частичная доставка: ${failedSends.map((f) => f.recipientId).join(", ")}` }
        : { last_error: "" }),
    });

    // ── Яндекс PAY: QR alongside the contract (boss 2026-10-19) ─────────────
    // When the rent rides the Yandex Pay rail, the renter gets a PAYMENT QR
    // (Merchant API order → paymentUrl → PNG) right after the contract doc —
    // scan → confirm → money. Everything here is best-effort: the docs and
    // rental rows are already persisted, a Yandex/QR hiccup must NOT fail
    // the order. The payment link is stored in rentals.metadata.yandex_pay
    // so the rental page / analytics can re-show it. Runs INLINE (before the
    // lead/todos tail) so the serverless invocation stays alive for the
    // external roundtrips — the same lesson as the task102 email freeze.
    if (payload.payment === "yandex_pay") {
      try {
        const { createYandexPayPayment, fetchQrPngBuffer } = await import("@/app/franchize/lib/yandex-pay");
        const payTitle = createdRentals.length > 0
          ? createdRentals.map((r) => r.bikeName).join(", ").slice(0, 120) || "Аренда"
          : "Аренда";
        const pay = await createYandexPayPayment({
          orderId: payload.orderId,
          amountRub: payload.totalAmount,
          title: payTitle,
          description: `Аренда #${payload.orderId}`,
          phone: payload.phone,
        });

        if (!pay.ok) {
          logger.warn("[franchize] Yandex Pay order create failed (QR skipped, order NOT affected)", {
            orderId: payload.orderId,
            reason: pay.reason,
            error: pay.error,
          });
        } else {
          // QR PNG (external renderer, 8s cap) → sendPhoto to the renter.
          // Only REAL Telegram users can receive it (anonymous web orders keep
          // a non-numeric telegramUserId like "manual-order" — sendPhoto there
          // can only fail); the QR fetch itself is skipped for them too.
          if (payload.telegramUserId && /^\d+$/.test(String(payload.telegramUserId))) {
            try {
              const qrBuffer = await fetchQrPngBuffer(pay.paymentUrl);
              if (qrBuffer) {
                const { telegramDeliver } = await import("@/lib/telegram-transport");
                const qrSend = await telegramDeliver("sendPhoto", payload.telegramUserId, {
                  caption: sanitizeTelegramText([
                    `💳 <b>Оплата аренды — Яндекс PAY</b>`,
                    `Сумма: ${formatMoney(payload.totalAmount)} ₽`,
                    ``,
                    `Отсканируйте QR-код камерой телефона и подтвердите оплату.`,
                    pay.demo ? `⚠️ Тестовый режим — ключи Яндекс Пэй ещё не подключены.` : "",
                    ``,
                    `Ссылка (если QR не открывается): ${pay.paymentUrl}`,
                  ].filter(Boolean).join("\n")),
                  parse_mode: "HTML",
                }, {
                  photo: {
                    data: qrBuffer.toString("base64"),
                    filename: `yandex-pay-${payload.orderId}.png`,
                    contentType: "image/png",
                  },
                });
                if (!qrSend.ok) logger.warn("[franchize] Yandex Pay QR sendPhoto failed:", { orderId: payload.orderId, error: qrSend.error });
              } else {
                // QR renderer down → at least deliver the link as text.
                const { sendComplexMessage } = await import("@/app/webhook-handlers/actions/sendComplexMessage");
                await sendComplexMessage(
                  payload.telegramUserId,
                  sanitizeTelegramText([
                    `💳 <b>Оплата аренды — Яндекс PAY</b>`,
                    `Сумма: ${formatMoney(payload.totalAmount)} ₽`,
                    ``,
                    `Оплатите по ссылке: ${pay.paymentUrl}`,
                    pay.demo ? `⚠️ Тестовый режим — ключи Яндекс Пэй ещё не подключены.` : "",
                  ].filter(Boolean).join("\n")),
                  undefined,
                  { parseMode: "HTML" },
                );
              }
            } catch (qrSendErr) {
              logger.warn("[franchize] Yandex Pay QR delivery failed (non-fatal):", {
                orderId: payload.orderId,
                error: qrSendErr instanceof Error ? qrSendErr.message : String(qrSendErr),
              });
            }
          }

          // Persist the payment link on the order's rental rows (re-show on
          // the rental page / analytics without re-calling the API).
          // FIX (ywp review 2026-10-20): lookup key order_id (snake) — the
          // camelCase orderId jsonb key matched ZERO rows (same bug as the
          // contract attachment above).
          const yandexPayMeta = {
            payment_url: pay.paymentUrl,
            payment_id: pay.paymentId,
            amount_rub: Math.round(payload.totalAmount),
            created_at: new Date().toISOString(),
            demo: pay.demo || undefined,
          };
          const { data: ypRows, error: ypLookupError } = await supabaseAdmin
            .from("rentals")
            .select("rental_id, metadata")
            .eq("metadata->>order_id", payload.orderId);
          if (ypLookupError) {
            logger.warn("[franchize] Yandex Pay metadata lookup failed:", { orderId: payload.orderId, error: ypLookupError.message });
          } else {
            for (const row of ypRows ?? []) {
              const existingMeta = row.metadata && typeof row.metadata === "object" ? (row.metadata as Record<string, unknown>) : {};
              const { error: ypUpdateError } = await supabaseAdmin
                .from("rentals")
                .update({ metadata: { ...existingMeta, yandex_pay: yandexPayMeta } })
                .eq("rental_id", row.rental_id);
              if (ypUpdateError) {
                logger.warn("[franchize] Yandex Pay metadata write failed:", { rentalId: row.rental_id, error: ypUpdateError.message });
              }
            }
          }
        }
      } catch (yandexPayErr) {
        // NEVER let the payment QR break an already-saved order.
        logger.warn("[franchize] Yandex Pay QR block failed (non-fatal):", {
          orderId: payload.orderId,
          error: yandexPayErr instanceof Error ? yandexPayErr.message : String(yandexPayErr),
        });
      }
    }

    // ── Lead identity (boss-R1 fix 1 + follow-up): for testdrives the lead
    // identity is the TELEGRAM id (numeric) — never the phone (bot bugfix
    // 2026-09: phone-as-user_id pollutes users/crew_todos matching). Anonymous
    // web orders (telegramUserId="manual-order") keep the phone fallback.
    // Shared by the intents row AND the crew_todos so the leads page joins.
    const isRealTgId = Boolean(payload.telegramUserId && /^\d+$/.test(payload.telegramUserId));
    const leadUserId = flowType === "testdrive" && isRealTgId
      ? payload.telegramUserId
      : (payload.phone || payload.telegramUserId);

    // ── Create franchize_intents lead (aligned with /doc flow) ──────
    // ONE lead per order (same person), even with multiple bikes.
    try {
      const { upsertFranchizeLead } = await import("@/app/franchize/lib/leads");
      // boss-R1 fix 1: web testdrives are FIRST-CLASS test_drive leads (the
      // bot has always done this) — linkTestdriveIntentsToRental and the
      // leads dashboard bucket on intent_type='test_drive'.
      const resolvedIntentType = flowType === "sale"
        ? "sale"
        : flowType === "service"
          ? "service"
          : flowType === "testdrive"
            ? "test_drive"
            : "rent";

      // For service flow, resolve actual service item names for the lead title
      const serviceItemTitles = isServiceFlow
        ? payload.cartLines.map((line) => {
            const car = byId.get(line.itemId);
            return car ? `${car.make} ${car.model}` : (line as any).itemName || line.itemId;
          }).join(", ")
        : null;

      await upsertFranchizeLead({
        slug: payload.slug,
        userId: leadUserId,
        intentType: resolvedIntentType,
        stage: "contract_generated",
        bikeId: isServiceFlow ? payload.cartLines[0]?.itemId : bikeDocs[0]?.bikeId,
        bikeTitle: isServiceFlow ? (serviceItemTitles ?? "Сервисная заявка") : bikeDocs.map((d) => d.bikeName).join(", "),
        phone: payload.phone || undefined,
        fullName: payload.recipient || undefined,
        sourceRoute: `/franchize/${payload.slug}/order/${payload.orderId}`,
        contactChannel: "web_cart",
        urgencyScore: flowType === "rental" ? 90 : flowType === "service" ? 70 : 85,
        metadata: {
          dealType: resolvedIntentType,
          order_id: payload.orderId,
          hasPassport: !!(payload.passportSeries && payload.passportNumber),
          hasLicense: !!(payload.licenseSeries && payload.licenseNumber),
          flow_type: flowType,
          bikeIds: isServiceFlow ? payload.cartLines.map((l) => l.itemId) : bikeDocs.map((d) => d.bikeId),
          bikeNames: isServiceFlow ? (serviceItemTitles?.split(", ") ?? []) : bikeDocs.map((d) => d.bikeName),
          bikeCount: isServiceFlow ? payload.cartLines.length : bikeDocs.length,
          // Link the created rental(s) so the leads page can open the rental
          // directly ("lead with no link to rental" bug fix).
          ...(createdRentals.length > 0
            ? {
                rentalId: createdRentals[0].rentalId,
                rentalIds: createdRentals.map((r) => r.rentalId),
              }
            : {}),
        },
        ensureUser: true,
      });
    } catch (leadErr) {
      logger.warn("[franchize] Failed to create lead:", leadErr);
    }

    // ── Create crew_todos for equipment return (aligned with /doc-manual flow) ──
    // Todos are PER BIKE — each bike has its own equipment to return.
    // One lead, many todos. Pattern follows doc-manual.ts lines 1705-1751.
    // 2026-09-10: equipment-only orders (flowType "equipment") now get return
    // todos too — previously the gate silently skipped them, so equipment
    // issued via the web catalog had NO return reminder at all.
    if (flowType === "rental" || flowType === "mixed" || flowType === "equipment" || flowType === "testdrive") {
      try {
        // Resolve crew from slug (no hardcoded fallback)
        const { data: crewRowForTodos } = await supabaseAdmin.from("crews").select("id").eq("slug", payload.slug).maybeSingle();
        if (!crewRowForTodos?.id) {
          logger.warn("[franchize] Cannot create crew_todos: crew not found for slug:", payload.slug);
        } else {
        const crewId = crewRowForTodos.id;
        // Same identity as the intents row (see leadUserId above) — the leads
        // page joins crew_todos.lead_id ↔ franchize_intents.telegram_user_id.
        const leadId = leadUserId;
        const baseTs = Date.now();
        const allTodoPromises: Promise<unknown>[] = [];

        for (let bikeIndex = 0; bikeIndex < bikeDocs.length; bikeIndex++) {
          const doc = bikeDocs[bikeIndex];
          const line = payload.cartLines[doc.cartLineIndex];
          const car = byId.get(line?.itemId);
          const bikeMake = car?.make || doc.bikeName.split(" ")[0] || "Байк";
          const bikeModel = car?.model || doc.bikeName.split(" ").slice(1).join(" ") || "";
          const rentEndDate = payload.rentalEndDate || "";
          const rentEndTime = (line as any)?.options?.rentEndTime || "10:00";
          // Link the todo to the rental row created for this bike (was null
          // before — "will be linked when rental row is confirmed").
          const todoRentalId = createdRentals.find((r) => r.bikeId === doc.bikeId)?.rentalId ?? null;

          // Parse equipment from this bike's cart line perk string.
          // 2026-10-03: SAME shared parser as metadata.equipment above — the
          // old inline re-parse used divergent regexes (only «×», no helmet
          // fallback, no pants), so return todos silently diverged from the
          // rental row's flags.
          const equip = parsePerkEquipmentFlags((line as any)?.options?.perk);

          const bikeLabel = `${bikeMake} ${bikeModel}`;

          // boss-R1 fix 2: testdrive orders get the bot's 3 follow-up todos
          // (no equipment-return list — nothing was issued for a free ride).
          if (flowType === "testdrive") {
            const tdTodos: Array<{ title: string; priority: string }> = [
              { title: `🔍 Проверить ТС после тест-драйва: ${bikeLabel}`, priority: "high" },
              { title: `📝 Подтвердить возврат ТС после тест-драйва`, priority: "medium" },
              { title: `📞 Связаться с клиентом для повторной аренды: ${payload.recipient || "—"}`, priority: "low" },
            ];
            for (let ti = 0; ti < tdTodos.length; ti++) {
              const todo = tdTodos[ti];
              const todoId = `todo-td-${(baseTs + bikeIndex * 1000).toString(36)}-${ti}-${Math.random().toString(36).slice(2, 5)}`;
              allTodoPromises.push(
                Promise.resolve(supabaseAdmin.from("crew_todos").insert({
                  id: todoId,
                  crew_id: crewId,
                  lead_id: leadId,
                  rental_id: todoRentalId,
                  title: todo.title,
                  status: "pending",
                  priority: todo.priority,
                  assigned_to: null,
                  category: "lead_followup",
                  description: JSON.stringify({
                    lead_id: leadId,
                    lead_phone: payload.phone || "",
                    lead_name: payload.recipient || "",
                    bike_id: doc.bikeId,
                    rental_id: todoRentalId,
                    order_id: payload.orderId,
                    deal_type: "test_drive",
                    source: "web_app_checkout_testdrive",
                  }),
                }).then(({ error }) => {
                  if (error) logger.warn("[franchize] Failed to create crew_todo:", todo.title, error);
                }))
              );
            }
            continue; // testdrive todo list does not apply to rental/equipment docs
          }

          // 2026-09-10: equipment-only doc → return todos per equipment item
          // (no ТС/ключи/одометр — that list is bike-specific).
          if (doc.isEquipmentOnlyLine) {
            const eqItems = doc.equipmentItems || [];
            const eqLabel = eqItems.length > 0
              ? eqItems.map((i) => `${i.make} ${i.model}`.trim()).join(", ")
              : bikeLabel;
            const equipTodos: Array<{ title: string; priority: string }> = [
              { title: `📦 Принять экипировку: ${eqLabel} (${rentEndDate} ${rentEndTime})`, priority: "high" },
              { title: `🔍 Осмотр состояния экипировки: ${eqLabel}`, priority: "high" },
            ];
            for (let ti = 0; ti < equipTodos.length; ti++) {
              const todo = equipTodos[ti];
              const todoId = `todo-${(baseTs + bikeIndex * 1000).toString(36)}-${ti}-eq-${Math.random().toString(36).slice(2, 5)}`;
              allTodoPromises.push(
                Promise.resolve(supabaseAdmin.from("crew_todos").insert({
                  id: todoId,
                  crew_id: crewId,
                  lead_id: leadId,
                  rental_id: todoRentalId,
                  title: todo.title,
                  status: "pending",
                  priority: todo.priority,
                  assigned_to: null,
                  category: "lead_followup",
                  description: JSON.stringify({
                    lead_id: leadId,
                    lead_phone: payload.phone || "",
                    lead_name: payload.recipient || "",
                    equipment_id: doc.bikeId,
                    equipment_items: eqItems.map((i) => i.id),
                    rental_id: todoRentalId,
                    rent_end_date: rentEndDate || null,
                    order_id: payload.orderId,
                    source: "web_app_checkout_equipment",
                  }),
                }).then(({ error }) => {
                  if (error) logger.warn("[franchize] Failed to create crew_todo:", todo.title, error);
                }))
              );
            }
            continue; // bike-specific todo list does not apply to equipment docs
          }

          const todos: Array<{ title: string; priority: string }> = [
            { title: `🔧 Проверить ТС при возврате: ${bikeLabel} (${rentEndDate} ${rentEndTime})`, priority: "high" },
            { title: `🔑 Принять ключи от ${bikeLabel}`, priority: "high" },
            { title: `📄 Проверить документы при возврате ${bikeLabel}`, priority: "medium" },
            { title: `🔍 Осмотр на повреждения: ${bikeLabel}`, priority: "high" },
            // Parity with /doc flow (2026-08-27): photo + odometer return reminders
            // so the web-checkout rental gets the same complete «Что вернуть» list.
            { title: `📸 Сфотографировать байк при возврате: ${bikeLabel}`, priority: "high" },
            {
              title: `📊 Зафиксировать одометр при возврате: ${bikeLabel}`,
              priority: "high",
            },
          ];
          if (equip.helmets > 0) todos.push({ title: `🪖 Принять ${equip.helmets} шлем(а/ов) от ${bikeLabel}`, priority: "medium" });
          if (equip.gloves > 0) todos.push({ title: `🧤 Принять ${equip.gloves} перчатки от ${bikeLabel}`, priority: "low" });
          if (equip.jacket) todos.push({ title: `🧥 Принять куртку от ${bikeLabel}`, priority: "low" });
          // 2026-10-03: pants return todo — pants are chargeable gear
          // (RENTAL_EXTRAS_PRICES_RUB) and /doc's metadata carries them, but
          // the web todo list never asked for them back.
          if (equip.pants) todos.push({ title: `👖 Принять штаны от ${bikeLabel}`, priority: "low" });
          if (equip.boots) todos.push({ title: `👢 Принять боты от ${bikeLabel}`, priority: "low" });
          if (equip.net) todos.push({ title: `🌐 Принять сетку от ${bikeLabel}`, priority: "low" });
          if (equip.backpack) todos.push({ title: `🎒 Принять рюкзак от ${bikeLabel}`, priority: "low" });
          if (equip.bag) todos.push({ title: `👜 Принять сумку от ${bikeLabel}`, priority: "low" });
          if (equip.charger) todos.push({ title: `🔌 Принять зарядное устройство от ${bikeLabel}`, priority: "medium" });

          for (let ti = 0; ti < todos.length; ti++) {
            const todo = todos[ti];
            const todoId = `todo-${(baseTs + bikeIndex * 1000).toString(36)}-${ti}-${Math.random().toString(36).slice(2, 5)}`;
            allTodoPromises.push(
              Promise.resolve(supabaseAdmin.from("crew_todos").insert({
                id: todoId,
                crew_id: crewId,
                lead_id: leadId,
                rental_id: todoRentalId,
                title: todo.title,
                status: "pending",
                priority: todo.priority,
                assigned_to: null,
                category: "lead_followup",
                description: JSON.stringify({
                  lead_id: leadId,
                  lead_phone: payload.phone || "",
                  lead_name: payload.recipient || "",
                  bike_id: doc.bikeId,
                  rental_id: todoRentalId,
                  rent_end_date: rentEndDate || null,
                  order_id: payload.orderId,
                  source: "web_app_checkout",
                }),
              }).then(({ error }) => {
                if (error) logger.warn("[franchize] Failed to create crew_todo:", todo.title, error);
              }))
            );
          }
        }

        await Promise.all(allTodoPromises);
        logger.info(`[franchize] Created ${allTodoPromises.length} crew_todos for ${bikeDocs.length} bike(s) equipment return`);
        } // close else (crew found)
      } catch (todoErr) {
        logger.warn("[franchize] Failed to create crew_todos:", todoErr);
      }
    }

    // ── Create crew_todos for SALE deals (aligned with /doc command) ──
    if (flowType === "sale") {
      try {
        const { data: crewRowForSaleTodos } = await supabaseAdmin.from("crews").select("id").eq("slug", payload.slug).maybeSingle();
        if (!crewRowForSaleTodos?.id) {
          logger.warn("[franchize] Cannot create sale crew_todos: crew not found for slug:", payload.slug);
        } else {
          const crewId = crewRowForSaleTodos.id;
          const leadId = payload.phone || payload.telegramUserId;
          const baseTs = Date.now();
          const saleTodoPromises: Promise<unknown>[] = [];

          for (let bikeIndex = 0; bikeIndex < bikeDocs.length; bikeIndex++) {
            const doc = bikeDocs[bikeIndex];
            const line = payload.cartLines[doc.cartLineIndex];
            const car = byId.get(line?.itemId);
            const bikeMake = car?.make || doc.bikeName.split(" ")[0] || "Байк";
            const bikeModel = car?.model || doc.bikeName.split(" ").slice(1).join(" ") || "";
            const bikeLabel = `${bikeMake} ${bikeModel}`;
            const salePrice = String(line?.lineTotal || payload.totalAmount || "?");

            const saleTodos: Array<{ title: string; priority: string }> = [
              { title: `📦 Подготовить ТС к передаче: ${bikeLabel}`, priority: "high" },
              { title: `🔑 Передать ключи и документы: ${bikeLabel}`, priority: "high" },
              { title: `📋 Подписать Акт приёма-передачи с ${payload.recipient || "покупателем"}`, priority: "high" },
              { title: `💳 Проконтролировать оплату (${salePrice} ₽)`, priority: "medium" },
            ];

            for (let ti = 0; ti < saleTodos.length; ti++) {
              const todo = saleTodos[ti];
              const todoId = `todo-sale-${(baseTs + bikeIndex * 1000).toString(36)}-${ti}-${Math.random().toString(36).slice(2, 5)}`;
              saleTodoPromises.push(
                Promise.resolve(supabaseAdmin.from("crew_todos").insert({
                  id: todoId,
                  crew_id: crewId,
                  lead_id: leadId,
                  title: todo.title,
                  status: "pending",
                  priority: todo.priority,
                  assigned_to: null,
                  category: "lead_followup",
                  description: JSON.stringify({
                    lead_id: leadId,
                    lead_phone: payload.phone || "",
                    lead_name: payload.recipient || "",
                    bike_id: doc.bikeId,
                    order_id: payload.orderId,
                    source: "web_app_checkout_sale",
                    deal_type: "sale",
                  }),
                }).then(({ error }) => {
                  if (error) logger.warn("[franchize] Failed to create sale crew_todo:", todo.title, error);
                }))
              );
            }
          }

          await Promise.all(saleTodoPromises);
          logger.info(`[franchize] Created ${saleTodoPromises.length} sale crew_todos for ${bikeDocs.length} bike(s)`);
        }
      } catch (saleTodoErr) {
        logger.warn("[franchize] Failed to create sale crew_todos:", saleTodoErr);
      }
    }

    // ── Service flow: create PER-ITEM crew_todos ──
    if (isServiceFlow) {
      try {
        const { data: crewRowForSvcTodos } = await supabaseAdmin.from("crews").select("id").eq("slug", payload.slug).maybeSingle();
        if (crewRowForSvcTodos?.id) {
          const crewId = crewRowForSvcTodos.id;
          const leadId = payload.phone || payload.telegramUserId;
          const baseTs = Date.now();
          const svcTodoPromises: Promise<unknown>[] = [];

          const clientLabel = payload.recipient || payload.phone || payload.telegramUserId || "клиент";

          for (let serviceIndex = 0; serviceIndex < payload.cartLines.length; serviceIndex++) {
            const line = payload.cartLines[serviceIndex];
            const car = byId.get(line.itemId);
            const serviceName = car ? `${car.make} ${car.model}` : (line as any).itemName || line.itemId;

            const perItemTodos: Array<{ title: string; priority: string }> = [
              { title: `🛠 Сервисная заявка: ${serviceName}`, priority: "high" },
              { title: `📞 Связаться с клиентом по ${serviceName}: ${clientLabel}`, priority: "high" },
              { title: `📅 Согласовать дату возврата по ${serviceName} с ${payload.recipient || "клиентом"}`, priority: "medium" },
            ];

            for (let ti = 0; ti < perItemTodos.length; ti++) {
              const todo = perItemTodos[ti];
              const todoId = `todo-svc-${(baseTs + serviceIndex * 1000).toString(36)}-${ti}-${Math.random().toString(36).slice(2, 5)}`;
              svcTodoPromises.push(
                Promise.resolve(supabaseAdmin.from("crew_todos").insert({
                  id: todoId,
                  crew_id: crewId,
                  lead_id: leadId,
                  title: todo.title,
                  status: "pending",
                  priority: todo.priority,
                  assigned_to: null,
                  category: "lead_followup",
                  description: JSON.stringify({
                    lead_id: leadId,
                    lead_phone: payload.phone || "",
                    lead_name: payload.recipient || "",
                    order_id: payload.orderId,
                    service_item_id: line.itemId,
                    service_item_name: serviceName,
                    source: "web_app_checkout_service",
                    deal_type: "service",
                  }),
                }).then(({ error }) => {
                  if (error) logger.warn("[franchize] Failed to create service crew_todo:", todo.title, error);
                }))
              );
            }
          }

          await Promise.all(svcTodoPromises);
          logger.info(`[franchize] Created ${svcTodoPromises.length} service crew_todos for ${payload.cartLines.length} service item(s)`);
        }
      } catch (svcTodoErr) {
        logger.warn("[franchize] Failed to create service crew_todos:", svcTodoErr);
      }
    }

    // ── Send DOCX to crew email (aligned with /doc flow) ────────────────
    try {
      const smtpHost = process.env.SMTP_HOST || process.env.SMTP_YANDEX_HOST;
      const smtpPort = Number(process.env.SMTP_PORT || process.env.SMTP_YANDEX_PORT || 465);
      const smtpUser = process.env.SMTP_USER || process.env.SMTP_YANDEX_USER;
      const smtpPass = process.env.SMTP_PASS || process.env.SMTP_YANDEX_PASS;
      const emailFrom = process.env.EMAIL_FROM || smtpUser;
      const emailTo = process.env.EMAIL_DEFAULT_TO || crewSecrets.email || "vip_bike@mail.ru";
      if (smtpHost && smtpUser && smtpPass) {
        const docType = flowType === "sale" ? "купли-продажи" : flowType === "service" ? "сервисных работ" : flowType === "testdrive" ? "тест-драйва" : "аренды";
        const emailBody = [
          `Договор ${docType} №${bikeDocs[0]?.documentKey || payload.orderId}`,
          ``,
          bikeDocs.length === 1 ? `Байк: ${bikeDocs[0].bikeName}` : `Байков: ${bikeDocs.length}`,
          `Клиент: ${payload.recipient || "—"}`,
          `Телефон: ${payload.phone || "—"}`,
          ``,
          flowType === "sale"
            ? `Цена: ${payload.totalAmount.toLocaleString("ru-RU")} ₽`
            : `Период: ${payload.rentalStartDate || "?"} → ${payload.rentalEndDate || "?"}`,
          ``,
          `Договор сгенерирован через веб-приложение.`,
          `Документ во вложении.`,
        ].join("\n");
        const transporter = nodemailer.createTransport({
          host: smtpHost, port: smtpPort, secure: smtpPort === 465,
          auth: { user: smtpUser, pass: smtpPass },
          connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 8000,
        });
        // FIX (2026-10-19): fire-and-forget dies on Vercel — after the action
        // responds, the invocation is frozen and the SMTP upload never
        // completes. waitUntil keeps the checkout snappy (zero added latency)
        // while the runtime holds the lambda until the send settles (no-op on
        // long-lived runtimes — the event loop covers it). Detailed write-up
        // in doc-manual.ts /doc email block (same-day fix).
        waitUntil(transporter.sendMail({
          from: emailFrom, to: emailTo,
          subject: `Договор ${docType} — ${bikeDocs[0]?.bikeName || payload.orderId}`,
          text: emailBody,
          attachments: bikeDocs.map((doc) => ({
            filename: doc.fileName,
            content: Buffer.from(doc.bytes),
            contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          })),
        }).then(() => logger.info(`[franchize] Email with DOCX sent to ${emailTo}`))
          .catch((emailErr: any) => logger.warn("[franchize] Email send failed (non-fatal):", emailErr?.message || emailErr)));
      }
    } catch (emailSetupErr) {
      logger.warn("[franchize] Email setup failed:", emailSetupErr);
    }

    // Save rental secrets using the first bike's document info
    // Aligned with /doc command: prefer structured web-app data, fall back to
    // rentalSecrets (verified from past rentals), then userSensitive, then legacy.
    const firstBikeDoc = bikeDocs[0];

    // Build combined passport + license strings from structured fields (like /doc)
    const passportStr = [payload.passportSeries, payload.passportNumber].filter(Boolean).join(" ").trim()
      || rentalSecrets?.renter_passport || userSensitive.passport || payload.renterPassport || "указывается при выдаче";
    const licenseStr = (payload.hasLicense !== false
      ? [payload.licenseSeries, payload.licenseNumber].filter(Boolean).join(" ").trim()
      : "") 
      || (payload.hasLicense === false ? "" : (rentalSecrets?.renter_driver_license || userSensitive.driverLicense || payload.renterDriverLicense || "указывается при выдаче"));

    try {
      await saveUserRentalSecrets({
        chat_id: payload.telegramUserId,
        crew_slug: payload.slug,
        doc_sha256: firstBikeDoc.sha256,
        renter_full_name: payload.recipient || "",
        renter_passport: passportStr,
        renter_passport_issue_date: payload.passportIssueDate || rentalSecrets?.renter_passport_issue_date || String(readPath(userSensitive, ["passportIssueDate"], "") || readPath(userSensitive, ["passport_issue_date"], "")) || "",
        renter_passport_issued_by: payload.passportIssuedBy || rentalSecrets?.renter_passport_issued_by || "",
        renter_registration: payload.registrationAddress || rentalSecrets?.renter_registration || String(readPath(userSensitive, ["registration"], "")) || "",
        renter_driver_license: licenseStr,
        renter_birth_date: payload.birthDate || docIdentity.renterBirthDate,
        renter_phone: docIdentity.renterPhone || payload.phone,
        renter_email: docIdentity.renterEmail,
        renter_address: payload.registrationAddress || rentalSecrets?.renter_address || payload.pickupAddress || String(readPath(userSensitive, ["renterAddress"], "") || readPath(userSensitive, ["registration"], "")) || "",
        license_categories: payload.licenseCategories || rentalSecrets?.license_categories || "",
        license_expiry_date: payload.licenseExpiryDate || rentalSecrets?.license_expiry_date || "",
        source_doc_key: firstBikeDoc.documentKey,
        source_rental_id: sourceRentalId,
        verification_status: "verified",
        template_version: CURRENT_RENTAL_TEMPLATE_VERSION,
      });
    } catch (error) {
      logger.error("[buildFranchizeOrderDocAndNotify] failed to save rental secrets", {
        slug: payload.slug,
        orderId: payload.orderId,
        errorMessage: error instanceof Error ? error.message : String(error),
      });
    }

    return { renderedMarkdown: `Generated ${bikeDocs.length} contract${bikeDocs.length > 1 ? "s" : ""}`, docFileName: bikeDocs.map(d => d.fileName).join(", ") };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to submit order notification";
    logger.error("[franchize] buildFranchizeOrderDocAndNotify failed", {
      slug: payload.slug,
      orderId: payload.orderId,
      failureSource: "buildFranchizeOrderDocAndNotify",
      errorName: error instanceof Error ? error.name : undefined,
      errorMessage: message,
    });
    await updateFranchizeOrderNotificationLog(logId, {
      send_status: "failed",
      last_error: message,
    });

    throw error;
  }
}

export async function reconcileRentalContractVerifierAttachment(input: {
  rentalId: string;
  orderId?: string;
  flowType?: "rental" | "sale" | "mixed";
  slug?: string;
}): Promise<{ success: boolean; error?: string; attached?: boolean; recordId?: string }> {
  const rentalId = input.rentalId.trim();
  if (!rentalId) return { success: false, error: "rentalId is required" };

  const { data: rental, error: rentalError } = await supabaseAdmin
    .from("rentals")
    .select("rental_id, metadata")
    .eq("rental_id", rentalId)
    .maybeSingle();

  if (rentalError || !rental) {
    return { success: false, error: rentalError?.message || "rental not found" };
  }

  const metadata = rental.metadata && typeof rental.metadata === "object" ? (rental.metadata as Record<string, unknown>) : {};
  const verifier = metadata.contract_verifier && typeof metadata.contract_verifier === "object"
    ? (metadata.contract_verifier as Record<string, unknown>)
    : null;

  const flowType = input.flowType ?? "rental";
  const slug = (input.slug || String(metadata.slug || "")).trim();
  const orderId = (input.orderId || String(metadata.orderId || "")).trim();

  const sourceScope = typeof verifier?.sourceScope === "string" && verifier.sourceScope.trim()
    ? verifier.sourceScope.trim()
    : slug && orderId
      ? `${flowType}:${slug}:${orderId}`
      : "";
  const keyPrefix = flowType === "sale" || flowType === "mixed" ? "sale" : "rental";
  const documentKey = typeof verifier?.documentKey === "string" && verifier.documentKey.trim()
    ? verifier.documentKey.trim()
    : slug && orderId
      ? `${keyPrefix}-${slug}-${orderId}`
      : "";

  if (!sourceScope || !documentKey) {
    return { success: false, error: "Cannot derive sourceScope/documentKey for reconciliation" };
  }

  const { data: record, error: recordError } = await supabaseAdmin
    .from("doc_verifier_records")
    .select("id, integration_scope, document_key, original_sha256")
    .eq("integration_scope", sourceScope)
    .eq("document_key", documentKey)
    .maybeSingle();

  if (recordError || !record) {
    return { success: false, error: recordError?.message || "doc_verifier record not found" };
  }

  const contractVerifierPatch = {
    ...(verifier ?? {}),
    scope: `rental:${rentalId}`,
    sourceScope: sourceScope,
    documentKey: documentKey,
    docVerifierRecordId: record.id,
    originalSha256: record.original_sha256,
    status: "verified",
    verifiedAt: new Date().toISOString(),
    expiresAt: typeof verifier?.expiresAt === "string" ? verifier.expiresAt : null,
  };

  const { error: updateError } = await supabaseAdmin
    .from("rentals")
    .update({
      metadata: {
        ...metadata,
        contract_verifier: contractVerifierPatch,
      },
    })
    .eq("rental_id", rentalId);

  if (updateError) return { success: false, error: updateError.message };
  return { success: true, attached: true, recordId: record.id };
}


const franchizeOrderInvoiceSchema = z.object({
  slug: z.string().trim().min(1),
  orderId: z.string().trim().min(1),
  telegramUserId: z.string().trim().min(1),
  recipient: z.string().trim().min(2),
  phone: z.string().trim().min(6),
  renterBirthDate: z.string().trim().optional(),
  renterPhone: z.string().trim().optional(),
  renterEmail: z.string().trim().optional(),
  renterDriverLicense: z.string().trim().optional(),
  renterPassport: z.string().trim().optional(),
  time: z.string().trim().min(1),
  comment: z.string().trim().default(""),
  rentalStartDate: z.string().trim().optional(),
  rentalEndDate: z.string().trim().optional(),
  // ── Structured personal data from web app (aligned with /doc flow) ──
  birthDate: z.string().trim().optional(),
  passportSeries: z.string().trim().optional(),
  passportNumber: z.string().trim().optional(),
  passportIssueDate: z.string().trim().optional(),
  passportIssuedBy: z.string().trim().optional(),
  registrationAddress: z.string().trim().optional(),
  hasLicense: z.boolean().optional().default(true),
  licenseSeries: z.string().trim().optional(),
  licenseNumber: z.string().trim().optional(),
  licenseCategories: z.string().trim().optional(),
  licenseExpiryDate: z.string().trim().optional(),
  signatureName: z.string().trim().optional(),
  signatureAccepted: z.boolean().optional(),
  signatureFingerprint: z.string().trim().optional(),
  payment: z.enum(["telegram_xtr", "card", "cash", "sbp", "yandex_pay"]),
  delivery: z.enum(["pickup", "delivery"]),
  deliveryCompany: z.string().trim().optional(),
  subtotal: z.number().finite().nonnegative(),
  extrasTotal: z.number().finite().nonnegative().default(0),
  promoCode: z.string().trim().optional(),
  promoTitle: z.string().trim().optional(),
  promoDiscount: z.number().finite().nonnegative().default(0),
  totalAmount: z.number().finite().nonnegative().default(0),
  extras: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        label: z.string().trim().min(1),
        amount: z.number().finite().nonnegative(),
      }),
    )
    .default([]),
  cartLines: z.array(z.object({
    lineId: z.string().trim().min(1).optional(),
    itemId: z.string().trim().min(1),
    qty: z.number().int().positive(),
    pricePerDay: z.number().finite().nonnegative(),
    lineTotal: z.number().finite().nonnegative(),
    options: z
      .object({
        package: z.string().trim().default("Базовый"),
        duration: z.string().trim().default("1 день"),
        perk: z.string().trim().default("Стандарт"),
        auction: z.string().trim().default("Без аукциона"),
        // Buy-flow markers (mirror of isBuyFlow() in useFranchizeCartLines.ts) —
        // used for the server-side flow re-derivation below.
        action: z.string().trim().optional(),
        buyConfigId: z.string().trim().optional(),
        buyPriceDelta: z.number().finite().optional(),
        // ── Rental window picked in the Item modal (catalog) ──
        // FIX (iter10): zod strips unknown keys by default, so the times/dates
        // the renter picked in the Item modal silently disappeared from the
        // cart line options during validation → rental rows defaulted to
        // 10:00 (+ TZ bug → 13:00 MSK). Keep them explicitly.
        rentStartDate: z.string().trim().optional(),
        rentEndDate: z.string().trim().optional(),
        rentStartTime: z.string().trim().optional(),
        rentEndTime: z.string().trim().optional(),
      })
      .default({ package: "Базовый", duration: "1 день", perk: "Стандарт", auction: "Без аукциона" }),
  })).min(1),
  depositAmount: z.number().finite().nonnegative().optional(),
  // ── Deposit rail (boss 2026-09-29) ──
  // The SECURITY deposit (залог, returned after the ride) may be collected on
  // a different rail than the rent — mirrors /doc's deposit_destination step
  // (doc-manual.ts). Resolved client-side ("same" → main payment method);
  // absent for old clients / flows without a deposit.
  depositMethod: z.enum(["cash", "card", "sbp", "yandex_pay"]).optional(),
  checkoutBlockers: z.array(z.object({
    id: z.string().trim().min(1).max(80),
    label: z.string().trim().min(1).max(180),
  })).max(20).default([]),
  safetyQuizPassed: z.boolean().optional(),
  pickupAddress: z.string().trim().optional(),
  requiredDocs: z.array(z.string().trim().min(1).max(120)).max(12).default([]),
  flowType: z.enum(["rental", "sale", "mixed", "testdrive", "service", "storage"]).default("rental"),
  // ── Winter-storage details (flowType = "storage") ──
  // The storage contract describes the OWNER's bike (not a catalog item), so
  // the checkout form collects the machine's identity, the agreed estimated
  // value (п. 1.3 шаблона) and the storage place. Everything is optional at
  // the schema level — assertStorageIdentityDocs enforces the legally required
  // minimum (passport + bike make + estimated value) with human toasts.
  storageDetails: z.object({
    bikeMake: z.string().trim().max(120).optional(),
    bikeRegNumber: z.string().trim().max(40).optional(),
    bikeColor: z.string().trim().max(60).optional(),
    bikeVin: z.string().trim().max(40).optional(),
    bikeYear: z.string().trim().max(10).optional(),
    bikeMileage: z.string().trim().max(20).optional(),
    bikeAccessories: z.string().trim().max(600).optional(),
    bikeEstimatedValueRub: z.number().finite().nonnegative().optional(),
    storageAddress: z.string().trim().max(300).optional(),
    monthlyPriceRub: z.number().finite().nonnegative().optional(),
    noticeAddress: z.string().trim().max(300).optional(),
  }).optional(),
  // ── ПЭП (простая электронная подпись, ст. 5–6 ФЗ-63) ──
  // Full Telegram initData string forwarded by the client when the renter
  // tapped «Подписать договор» at checkout. Verified server-side via
  // HMAC-SHA256 against the bot token; the embedded user.id must match
  // telegramUserId. When valid, the ПЭП line is embedded into the rental
  // contract's signature block (template п. 12.3) and the audit record is
  // stored on the rental (metadata.pep_signature).
  pepInitData: z.string().trim().min(32).max(8192).optional(),
});

export async function submitFranchizeOrderNotification(input: unknown): Promise<{ success: boolean; error?: string }> {
  const parsed = franchizeOrderInvoiceSchema.safeParse(input);

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Некорректный payload заказа." };
  }

  const payload = parsed.data;
  // Testdrive doc rule (2026-09-11): passport OR license required — validated
  // before any writes so the renter can fix the data and retry.
  // Boss R3: convert the validation throw into a clean reply (same as the
  // live checkout path) — an escaped throw becomes a masked action error.
  try {
    assertTestdriveIdentityDocs(payload);
    // Storage doc rule (2026-09-27): owner passport + bike identity + estimated
    // value — same fail-fast contract, human toast messages.
    assertStorageIdentityDocs(payload);
  } catch (gateError) {
    if (gateError instanceof FranchizeOrderDocValidationError) {
      return { success: false, error: gateError.message };
    }
    throw gateError;
  }
  // Storage config gate: crew disabled the service → no new storage orders.
  if (payload.flowType === "storage") {
    await assertStorageServiceEnabled(payload.slug);
  }
  const totalResult = await resolveFranchizeCheckoutTotal(payload);
  if (!totalResult.success) return totalResult;
  const effectiveTotal = totalResult.totalAmount;
  const validatedPayload = { ...payload, ...totalResult, totalAmount: effectiveTotal };
  await recordFranchizeOrderIntent(validatedPayload, {
    intentType: "rent",
    stage: "checkout_started",
    urgencyScore: validatedPayload.flowType === "rental" ? 75 : 85,
  });

  try {
    await buildFranchizeOrderDocAndNotify({ ...validatedPayload, totalAmount: effectiveTotal, subtotal: payload.subtotal, extrasTotal: payload.extrasTotal });
    return { success: true };
  } catch (error) {
    logFranchizeCheckoutFailure("submitFranchizeOrderNotification", { slug: payload.slug, orderId: payload.orderId }, error);
    if (error instanceof FranchizeOrderDocValidationError) {
      return { success: false, error: error.message };
    }
    return { success: false, error: FRANCHIZE_RENTAL_DOCS_SAFE_ERROR };
  }
}

const retryFranchizeNotificationSchema = z.object({
  slug: z.string().trim().min(1),
  orderId: z.string().trim().min(1),
  actorUserId: z.string().trim().min(1),
  initData: z.string().optional(),
});

export async function retryFranchizeOrderNotification(input: unknown): Promise<{ success: boolean; error?: string }> {
  const parsed = retryFranchizeNotificationSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Некорректный payload для retry." };
  }

  const { slug, orderId, actorUserId, initData } = parsed.data;
  const { data: crew } = await supabaseAdmin.from("crews").select("id, owner_id").eq("slug", slug).maybeSingle();
  if (!crew) return { success: false, error: "Экипаж не найден." };
  const verifiedActorUserId = await resolveFranchizeEditorAccess(actorUserId, crew, initData);
  if (!verifiedActorUserId) return { success: false, error: "Недостаточно прав для retry уведомления." };
  const { data: logRow, error } = await supabaseAdmin
    .from("franchize_order_notifications")
    .select("payload")
    .eq("slug", slug)
    .eq("order_id", orderId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    return { success: false, error: `Не удалось загрузить snapshot для retry: ${error.message}` };
  }

  if (!logRow?.payload || typeof logRow.payload !== "object") {
    return { success: false, error: "Snapshot заказа не найден для retry." };
  }

  // iter22 guard: configurator rows share this table but their payload does
  // NOT match the order schema — resubmitting would die in zod with an
  // opaque «Некорректный payload для retry» toast. Fail with a clear message
  // instead (the admin UI hides the Retry button for these rows anyway —
  // this is defense in depth for stale clients).
  if (deriveNotificationKind(logRow.payload) === "configurator") {
    return {
      success: false,
      error: "Это конфигурация из конфигуратора, а не заказ — повторная отправка заказа недоступна. Документ можно пересобрать в конфигураторе.",
    };
  }

  return submitFranchizeOrderNotification(logRow.payload);
}

export async function getFranchizeSuccessfulRentals(input: unknown): Promise<{ success: boolean; items?: FranchizeSuccessfulRentalVM[]; totalCount?: number; error?: string }> {
  const parsed = z.object({ slug: z.string().trim().min(1), actorUserId: z.string().trim().min(1), initData: z.string().optional() }).safeParse(input);
  if (!parsed.success) return { success: false, error: "Некорректный запрос." };
  const { slug, actorUserId, initData } = parsed.data;
  const { data: crew } = await supabaseAdmin.from("crews").select("id, owner_id").eq("slug", normalizeCrewSlug(slug)).maybeSingle();
  if (!crew) return { success: false, error: "Экипаж не найден." };
  const verifiedActorUserId = await resolveFranchizeEditorAccess(actorUserId, crew, initData);
  if (!verifiedActorUserId) return { success: false, error: "Недостаточно прав для просмотра аренд." };

  // Fetch a small recent activity window separately from the exact aggregate.
  // Never present a capped result array as the crew's lifetime rental total.
  const [rentalsResult, countResult] = await Promise.all([
    supabaseAdmin
      .from("rentals")
      .select("rental_id, user_id, vehicle_id, status, requested_start_date, requested_end_date, agreed_start_date, agreed_end_date, created_at, metadata, vehicle:cars!inner(id, make, model, crew_id), user:users!rentals_user_id_fkey(user_id, full_name, username, metadata)")
      .eq("vehicle.crew_id", crew.id)
      .in("status", ["confirmed", "active", "completed"])
      .order("created_at", { ascending: false })
      .limit(10),
    supabaseAdmin
      .from("rentals")
      .select("rental_id, vehicle:cars!inner(crew_id)", { count: "exact", head: true })
      .eq("vehicle.crew_id", crew.id)
      .in("status", ["confirmed", "active", "completed"]),
  ]);

  if (rentalsResult.error) return { success: false, error: rentalsResult.error.message };
  if (countResult.error) return { success: false, error: countResult.error.message };

  return {
    success: true,
    totalCount: countResult.count ?? 0,
    items: ((rentalsResult.data ?? []) as UnknownRecord[]).map((row) => {
      const vehicle = (Array.isArray(row.vehicle) ? row.vehicle[0] : row.vehicle) as UnknownRecord | undefined;
      const user = (Array.isArray(row.user) ? row.user[0] : row.user) as UnknownRecord | undefined;
      const metadata = (row.metadata && typeof row.metadata === "object" ? row.metadata : {}) as UnknownRecord;
      const userMetadata = (user?.metadata && typeof user.metadata === "object" ? user.metadata : {}) as UnknownRecord;
      const franchizeFormPrefill = (userMetadata.franchizeFormPrefill && typeof userMetadata.franchizeFormPrefill === "object"
        ? userMetadata.franchizeFormPrefill
        : {}) as UnknownRecord;
      const slugPrefill = (franchizeFormPrefill[normalizeCrewSlug(slug)] && typeof franchizeFormPrefill[normalizeCrewSlug(slug)] === "object"
        ? franchizeFormPrefill[normalizeCrewSlug(slug)]
        : {}) as UnknownRecord;
      const verifier = (metadata.contract_verifier && typeof metadata.contract_verifier === "object" ? metadata.contract_verifier : {}) as UnknownRecord;
      // Backfill: rentals created via the /doc Telegram operator flow do NOT write
      // metadata.contract_verifier (only the web-app checkout flow does). But /doc
      // rentals DO have metadata.doc_sha256 (the SHA256 of the generated contract
      // docx). When that hash is present, the contract was generated and the
      // operator collected all required docs — treat it as "verified" so the
      // admin page shows something useful instead of "нет данных".
      //
      // Same logic is mirrored in:
      //   - app/franchize/[slug]/leads/lib/pipeline-stages.ts:100
      //   - app/franchize/server-actions/rentals-dashboard.ts:740-747
      // (which still need to be patched separately — this is a local fix only).
      const hasExplicitStatus = typeof verifier.status === "string" && verifier.status.trim().length > 0;
      const hasDocSha256 = typeof metadata.doc_sha256 === "string" && metadata.doc_sha256.trim().length > 0;
      const contractStatus = hasExplicitStatus
        ? (verifier.status as string).trim()
        : (hasDocSha256 ? "verified" : "none");
      const bikeName = `${typeof vehicle?.make === "string" ? vehicle.make : ""} ${typeof vehicle?.model === "string" ? vehicle.model : ""}`.trim();
      const fallbackUserId = String(row.user_id ?? "").trim();
      const renterNameCandidates = [
        metadata.renter_name,        // stored by /doc flow + manual rentals
        metadata.renter_full_name,   // stored by some skill scripts
        metadata.recipientName,
        metadata.recipient,
        metadata.customerName,
        user?.full_name,
        userMetadata.display_name,
        slugPrefill.fullName,
        user?.username,
      ];
      const renterName =
        renterNameCandidates.find((value) => typeof value === "string" && value.trim()) as string | undefined;
      const displayRenterName = renterName?.trim() || (fallbackUserId ? `Пользователь #${fallbackUserId}` : "");
      const startDate = typeof row.agreed_start_date === "string" ? row.agreed_start_date
        : typeof row.requested_start_date === "string" ? row.requested_start_date
          : typeof metadata.rentalStartDate === "string" ? metadata.rentalStartDate
            : null;
      const endDate = typeof row.agreed_end_date === "string" ? row.agreed_end_date
        : typeof row.requested_end_date === "string" ? row.requested_end_date
          : typeof metadata.rentalEndDate === "string" ? metadata.rentalEndDate
            : null;

      return {
        rentalId: String(row.rental_id ?? ""),
        status: String(row.status ?? ""),
        bikeId: String(row.vehicle_id ?? ""),
        bikeName: bikeName || String(row.vehicle_id ?? "Техника"),
        renterName: displayRenterName || "Арендатор не указан",
        startDate,
        endDate,
        createdAt: String(row.created_at ?? ""),
        contractStatus,
      };
    }),
  };
}

export async function getFranchizeOrderNotificationFailures(input: unknown): Promise<{ success: boolean; items?: Array<{ orderId: string; kind: "order" | "configurator"; sendTo: string; lastError: string; createdAt: string }>; error?: string }> {
  const parsed = z.object({ slug: z.string().trim().min(1), actorUserId: z.string().trim().min(1), initData: z.string().optional() }).safeParse(input);
  if (!parsed.success) return { success: false, error: "Некорректный запрос." };
  const { slug, actorUserId, initData } = parsed.data;
  const { data: crew } = await supabaseAdmin.from("crews").select("id, owner_id").eq("slug", slug).maybeSingle();
  if (!crew) return { success: false, error: "Экипаж не найден." };
  const verifiedActorUserId = await resolveFranchizeEditorAccess(actorUserId, crew, initData);
  if (!verifiedActorUserId) return { success: false, error: "Недостаточно прав для просмотра логов." };

  // iter21 fix: the table has NO `send_to` column — the old select died with
  // `column franchize_order_notifications.send_to does not exist` and the
  // admin panel showed the «Не удалось загрузить уведомления» toast. The
  // recipient identity lives in the payload JSONB instead (order flow writes
  // telegramUserId + recipient; configurator writes sentTo[]). We select the
  // payload and derive the label with the pure, unit-tested helper.
  const { data, error } = await supabaseAdmin
    .from("franchize_order_notifications")
    .select("order_id, payload, last_error, created_at")
    .eq("slug", slug)
    .eq("send_status", "failed")
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) return { success: false, error: error.message };
  return {
    success: true,
    // iter22: kind tells the admin UI which rows are configurator leads —
    // those must not offer the order-flow Retry button (it would fail zod
    // validation with a confusing payload error).
    items: (data ?? []).map((row) => ({
      orderId: row.order_id,
      kind: deriveNotificationKind(row.payload),
      sendTo: deriveNotificationSendTo(row.payload),
      lastError: row.last_error ?? "",
      createdAt: row.created_at ?? "",
    })),
  };
}

const rentalReviewInputSchema = z.object({
  slug: z.string().trim().min(1),
  rentalId: z.string().uuid(),
  initData: z.string().trim().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  text: z.string().trim().max(1200).default(""),
});

async function resolveVerifiedTelegramUserId(initDataString: string): Promise<{ success: boolean; userId?: string; error?: string }> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) return { success: false, error: "Telegram bot token is not configured." };

  const params = new URLSearchParams(initDataString);
  const hashFromClient = params.get("hash");
  if (!hashFromClient) return { success: false, error: "Telegram init data hash is missing." };

  const validation = await computeTelegramWebAppHash(initDataString, botToken);
  const bypassValidation = process.env.TEMP_BYPASS_TG_AUTH_VALIDATION === "true" && isTrustedTelegramBypassDeployment();

  if (!validation.isValid && !bypassValidation) {
    return { success: false, error: "Telegram init data hash mismatch." };
  }

  const userParam = params.get("user");
  if (!userParam) return { success: false, error: "Telegram init data user is missing." };

  const authDate = Number(params.get("auth_date") ?? 0);
  const maxInitDataAgeSeconds = 24 * 60 * 60;
  if (!bypassValidation && (!Number.isFinite(authDate) || authDate <= 0 || Date.now() / 1000 - authDate > maxInitDataAgeSeconds)) {
    return { success: false, error: "Telegram init data is expired." };
  }

  try {
    const user = JSON.parse(userParam) as { id?: unknown };
    const userId = typeof user.id === "number" || typeof user.id === "string" ? String(user.id) : "";
    if (!userId) return { success: false, error: "Telegram init data user id is missing." };
    return { success: true, userId };
  } catch {
    return { success: false, error: "Telegram init data user payload is invalid." };
  }
}

export async function getRentalReviewContext(input: unknown): Promise<{ success: boolean; error?: string; rental?: { rentalId: string; status: string; userId: string; bikeId: string; bikeTitle: string; crewId: string; existingReview?: RentalReviewVM } }> {
  const parsed = z.object({ slug: z.string().trim().min(1), rentalId: z.string().uuid() }).safeParse(input);
  if (!parsed.success) return { success: false, error: "Некорректная ссылка отзыва." };
  const { slug, rentalId } = parsed.data;

  const { data: crew } = await supabaseAdmin.from("crews").select("id").eq("slug", normalizeCrewSlug(slug)).maybeSingle();
  if (!crew) return { success: false, error: "Экипаж не найден." };

  const { data: rental, error } = await supabaseAdmin
    .from("rentals")
    .select("rental_id, user_id, vehicle_id, status, vehicle:cars(id, make, model, crew_id)")
    .eq("rental_id", rentalId)
    .maybeSingle();
  if (error) return { success: false, error: error.message };
  if (!rental) return { success: false, error: "Аренда не найдена." };

  const vehicle = Array.isArray(rental.vehicle) ? rental.vehicle[0] : rental.vehicle;
  if (vehicle?.crew_id !== crew.id) return { success: false, error: "Аренда относится к другому экипажу." };

  const { data: existing } = await supabaseAdmin
    .from("rental_reviews")
    .select("id, rental_id, user_id, bike_id, crew_id, rating, text, created_at, hidden_at")
    .eq("rental_id", rentalId)
    .maybeSingle();

  return {
    success: true,
    rental: {
      rentalId: String(rental.rental_id),
      status: String(rental.status ?? ""),
      userId: String(rental.user_id ?? ""),
      bikeId: String(rental.vehicle_id ?? ""),
      bikeTitle: `${vehicle?.make ?? ""} ${vehicle?.model ?? ""}`.trim() || "байк",
      crewId: String(crew.id),
      existingReview: existing && !(existing as UnknownRecord).hidden_at ? toRentalReviewVM(existing as UnknownRecord) : undefined,
    },
  };
}

export async function submitRentalReview(input: unknown): Promise<{ success: boolean; error?: string }> {
  const parsed = rentalReviewInputSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Некорректный отзыв." };
  const { slug, rentalId, initData, rating, text } = parsed.data;

  const verifiedTelegramUser = await resolveVerifiedTelegramUserId(initData);
  if (!verifiedTelegramUser.success || !verifiedTelegramUser.userId) {
    return { success: false, error: verifiedTelegramUser.error ?? "Не удалось подтвердить Telegram-пользователя." };
  }

  const context = await getRentalReviewContext({ slug, rentalId });
  if (!context.success || !context.rental) return { success: false, error: context.error ?? "Аренда не найдена." };
  if (context.rental.status !== "completed") return { success: false, error: "Отзыв можно оставить после завершения аренды." };
  if (context.rental.userId !== verifiedTelegramUser.userId) return { success: false, error: "Отзыв может оставить только арендатор." };

  const { data: existingReview, error: existingReviewError } = await supabaseAdmin
    .from("rental_reviews")
    .select("hidden_at")
    .eq("rental_id", rentalId)
    .maybeSingle();
  if (existingReviewError) return { success: false, error: existingReviewError.message };
  if (existingReview?.hidden_at) {
    return { success: false, error: "Отзыв скрыт модератором. Обновление возможно только после восстановления владельцем экипажа." };
  }

  const { error } = await supabaseAdmin.from("rental_reviews").upsert(
    {
      rental_id: rentalId,
      user_id: verifiedTelegramUser.userId,
      bike_id: context.rental.bikeId,
      crew_id: context.rental.crewId,
      rating,
      text,
    },
    { onConflict: "rental_id" },
  );

  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function getFranchizeRentalReviewsForModeration(input: unknown): Promise<{ success: boolean; error?: string; items?: RentalReviewVM[]; totalCount?: number; pendingCount?: number }> {
  const parsed = z.object({ slug: z.string().trim().min(1), actorUserId: z.string().trim().min(1), initData: z.string().optional() }).safeParse(input);
  if (!parsed.success) return { success: false, error: "Некорректный запрос." };
  const { slug, actorUserId, initData } = parsed.data;
  const { data: crew } = await supabaseAdmin.from("crews").select("id, owner_id").eq("slug", normalizeCrewSlug(slug)).maybeSingle();
  if (!crew) return { success: false, error: "Экипаж не найден." };
  const verifiedActorUserId = await resolveFranchizeEditorAccess(actorUserId, crew, initData);
  if (!verifiedActorUserId) return { success: false, error: "Недостаточно прав для модерации отзывов." };

  const [itemsResult, totalCountResult, pendingCountResult] = await Promise.all([
    supabaseAdmin
      .from("rental_reviews")
      .select("id, rental_id, user_id, bike_id, crew_id, rating, text, created_at, hidden_at")
      .eq("crew_id", crew.id)
      .order("created_at", { ascending: false })
      .limit(40),
    supabaseAdmin
      .from("rental_reviews")
      .select("id", { count: "exact", head: true })
      .eq("crew_id", crew.id),
    supabaseAdmin
      .from("rental_reviews")
      .select("id", { count: "exact", head: true })
      .eq("crew_id", crew.id)
      .is("hidden_at", null),
  ]);
  if (itemsResult.error) return { success: false, error: itemsResult.error.message };
  if (totalCountResult.error) return { success: false, error: totalCountResult.error.message };
  if (pendingCountResult.error) return { success: false, error: pendingCountResult.error.message };
  return {
    success: true,
    items: ((itemsResult.data ?? []) as UnknownRecord[]).map(toRentalReviewVM),
    totalCount: totalCountResult.count ?? 0,
    pendingCount: pendingCountResult.count ?? 0,
  };
}

export async function moderateRentalReview(input: unknown): Promise<{ success: boolean; error?: string }> {
  const parsed = z.object({ slug: z.string().trim().min(1), actorUserId: z.string().trim().min(1), initData: z.string().optional(), reviewId: z.string().uuid(), hidden: z.boolean() }).safeParse(input);
  if (!parsed.success) return { success: false, error: "Некорректный запрос модерации." };
  const { slug, actorUserId, initData, reviewId, hidden } = parsed.data;
  const { data: crew } = await supabaseAdmin.from("crews").select("id, owner_id").eq("slug", normalizeCrewSlug(slug)).maybeSingle();
  if (!crew) return { success: false, error: "Экипаж не найден." };
  const verifiedActorUserId = await resolveFranchizeEditorAccess(actorUserId, crew, initData);
  if (!verifiedActorUserId) return { success: false, error: "Недостаточно прав для модерации отзывов." };

  const { error } = await supabaseAdmin
    .from("rental_reviews")
    .update({ hidden_at: hidden ? new Date().toISOString() : null, moderated_by: verifiedActorUserId })
    .eq("id", reviewId)
    .eq("crew_id", crew.id);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

type FranchizeOrderInvoicePayload = z.infer<typeof franchizeOrderInvoiceSchema>;

function summarizeFranchizeIntentCartLines(payload: FranchizeOrderInvoicePayload) {
  return payload.cartLines.map((line) => ({
    itemId: line.itemId,
    qty: line.qty,
    lineTotal: line.lineTotal,
    options: line.options,
  }));
}

async function recordFranchizeOrderIntent(
  payload: FranchizeOrderInvoicePayload,
  input: {
    intentType: "checkout_start" | "payment_failure" | "hold_created" | "payment_success" | "rent" | "sale" | "service";
    stage: "checkout_started" | "payment_failed" | "hold_created" | "payment_confirmed";
    urgencyScore: number;
    sourceRoute?: string;
    metadata?: Record<string, unknown>;
  },
) {
  const firstLine = payload.cartLines[0];
  const result = await upsertFranchizeIntent({
    slug: payload.slug,
    bikeId: firstLine?.itemId,
    intentType: input.intentType,
    stage: input.stage,
    sourceRoute: input.sourceRoute ?? `/franchize/${payload.slug}/order/${payload.orderId}`,
    contactChannel: payload.payment,
    urgencyScore: input.urgencyScore,
    telegramUserId: payload.telegramUserId,
    phone: payload.phone,
    metadata: {
      dedupeKey: `order:${payload.slug}:${payload.orderId}:${input.stage}`,
      orderId: payload.orderId,
      recipient: payload.recipient,
      ...(payload.flowType === "service" && payload.comment.trim()
        ? { customerNote: payload.comment.trim().slice(0, 2_000) }
        : {}),
      flowType: payload.flowType ?? "rental",
      totalAmount: payload.totalAmount,
      subtotal: payload.subtotal,
      price: payload.totalAmount,
      depositAmount: payload.depositAmount,
      selectedDate: payload.rentalStartDate,
      selectedEndDate: payload.rentalEndDate,
      selectedTime: payload.time,
      bikeIds: payload.cartLines.map((line) => line.itemId),
      cartLines: summarizeFranchizeIntentCartLines(payload),
      blockers: payload.checkoutBlockers,
      safetyQuizPassed: payload.safetyQuizPassed,
      pickupAddress: payload.pickupAddress,
      requiredDocs: payload.requiredDocs,
      ...input.metadata,
    },
  });

  if (!result.success) {
    logger.warn("[franchize] intent tracking skipped", {
      slug: payload.slug,
      orderId: payload.orderId,
      intentType: input.intentType,
      error: result.error,
    });
  }

  return result;
}


const franchizeCheckoutRecoverySnapshotSchema = z.object({
  slug: z.string().trim().min(1).max(80).transform((value) => normalizeCrewSlug(value)),
  orderId: z.string().trim().min(1).max(120),
  stage: z.enum(["checkout_started", "payment_failed"]).default("checkout_started"),
  route: z.string().trim().min(1).max(240),
  bikeIds: z.array(z.string().trim().min(1).max(120)).min(1).max(20),
  dates: z.object({
    start: z.string().trim().optional(),
    end: z.string().trim().optional(),
    preferredTime: z.string().trim().optional(),
  }),
  contact: z.object({
    phone: z.string().trim().max(40).optional(),
    telegramUserId: z.string().trim().max(80).optional(),
    telegramPresent: z.boolean().default(false),
    recipient: z.string().trim().max(120).optional(),
  }),
  readinessPercent: z.number().int().min(0).max(100),
  blockers: z.array(z.object({
    id: z.string().trim().min(1).max(80),
    label: z.string().trim().min(1).max(180),
  })).max(20),
  totalAmount: z.number().finite().nonnegative(),
  depositAmount: z.number().finite().nonnegative(),
  payment: z.enum(["telegram_xtr", "card", "cash", "sbp", "yandex_pay"]).optional(),
  flowType: z.enum(["rental", "sale", "mixed"]).default("rental"),
});

type FranchizeCheckoutRecoverySnapshot = z.infer<typeof franchizeCheckoutRecoverySnapshotSchema>;

const franchizeCheckoutRecoveryRateLimits = new Map<string, number>();
const FRANCHIZE_RECOVERY_NOTIFY_COOLDOWN_MS = 10 * 60_000;
const FRANCHIZE_RECOVERY_WRITE_COOLDOWN_MS = 12_000;
const FRANCHIZE_RECOVERY_READY_THRESHOLD = 67;

function normalizeOptionalString(value?: string | null) {
  const next = value?.trim() ?? "";
  return next.length > 0 ? next : undefined;
}

function buildCheckoutRecoveryFingerprint(snapshot: FranchizeCheckoutRecoverySnapshot) {
  const blocker = snapshot.blockers[0]?.id ?? "ready";
  return [
    snapshot.slug,
    snapshot.orderId,
    snapshot.stage,
    snapshot.bikeIds.slice().sort().join(","),
    snapshot.dates.start ?? "no-date",
    snapshot.dates.end ?? "no-end",
    snapshot.contact.phone ? "phone" : "no-phone",
    snapshot.contact.telegramPresent ? "tg" : "no-tg",
    Math.floor(snapshot.readinessPercent / 10) * 10,
    blocker,
    Math.round(snapshot.totalAmount),
  ].join("|");
}

function getCheckoutRecoveryWriteKey(snapshot: FranchizeCheckoutRecoverySnapshot) {
  return [
    snapshot.slug,
    snapshot.orderId,
    snapshot.stage,
  ].join(":");
}

function shouldNotifyCheckoutRecovery(snapshot: FranchizeCheckoutRecoverySnapshot) {
  const hasPhone = Boolean(normalizeOptionalString(snapshot.contact.phone));
  const hasDate = Boolean(normalizeOptionalString(snapshot.dates.start));
  const highReadiness = snapshot.readinessPercent >= FRANCHIZE_RECOVERY_READY_THRESHOLD;
  const invoiceFailed = snapshot.stage === "payment_failed";
  return invoiceFailed || hasPhone || hasDate || highReadiness;
}

function buildCheckoutRecoverySuggestion(snapshot: FranchizeCheckoutRecoverySnapshot) {
  const lastBlocker = snapshot.blockers[0]?.label;
  if (snapshot.stage === "payment_failed") {
    return "Написать: «Вижу, XTR-счёт не прошёл. Забронирую байк вручную или переключим на карту/наличные?»";
  }
  if (lastBlocker?.toLowerCase().includes("telegram")) {
    return "Написать: «Открой оформление из Telegram — помогу добить Stars-счёт и закреплю байк.»";
  }
  if (lastBlocker) {
    return `Написать: «Вижу, остановились на шаге: ${lastBlocker}. Помочь закрыть бронь?»`;
  }
  return "Написать: «Вижу почти готовую бронь. Закрепить этот байк за вами?»";
}

async function buildCheckoutRecoveryBikeLabel(slug: string, bikeIds: string[]) {
  const uniqueIds = Array.from(new Set(bikeIds));
  if (!uniqueIds.length) return "—";

  const { data, error } = await supabaseAdmin
    .from("cars")
    .select("id, make, model")
    .in("id", uniqueIds);

  if (error) {
    logger.warn("[franchize] checkout recovery bike lookup failed", { slug, error });
    return uniqueIds.join(", ");
  }

  const byId = new Map((data ?? []).map((row: any) => [String(row.id), `${row.make || "Bike"} ${row.model || row.id}`.trim()]));
  return uniqueIds.map((id) => byId.get(id) ?? id).join(", ");
}

function buildCheckoutRecoveryAdminText(snapshot: FranchizeCheckoutRecoverySnapshot, bikeLabel: string) {
  const lastBlocker = snapshot.blockers[0]?.label ?? "готов к ручному закрытию";
  const phone = normalizeOptionalString(snapshot.contact.phone);
  const telegram = snapshot.contact.telegramUserId ? `tg:${snapshot.contact.telegramUserId}` : snapshot.contact.telegramPresent ? "Telegram WebApp открыт" : "Telegram не виден";
  const dateLabel = [snapshot.dates.start, snapshot.dates.end && snapshot.dates.end !== snapshot.dates.start ? snapshot.dates.end : null]
    .filter(Boolean)
    .join(" → ") || "дата не выбрана";

  return [
    snapshot.stage === "payment_failed" ? "⚠️ Franchize payment recovery" : "🧲 Franchize checkout recovery",
    `Crew: ${snapshot.slug}`,
    `Bike: ${bikeLabel}`,
    `Date: ${dateLabel}${snapshot.dates.preferredTime ? `, ${snapshot.dates.preferredTime}` : ""}`,
    `Contact: ${[snapshot.contact.recipient, phone, telegram].filter(Boolean).join(" / ")}`,
    `Ready: ${snapshot.readinessPercent}% · ${snapshot.flowType} · ${formatMoney(snapshot.totalAmount)} ₽ · deposit ${formatMoney(snapshot.depositAmount)} ₽`,
    `Last blocker: ${lastBlocker}`,
    `Route: ${snapshot.route}`,
    buildCheckoutRecoverySuggestion(snapshot),
  ].join("\n");
}

async function readCheckoutRecoveryIntentMetadata(intentId: string) {
  const { data, error } = await supabaseAdmin
    .from("franchize_intents")
    .select("metadata")
    .eq("id", intentId)
    .maybeSingle();

  if (error) {
    logger.warn("[franchize] checkout recovery notification metadata read failed", { intentId, error });
    return {} as Record<string, unknown>;
  }

  return ((data?.metadata ?? {}) as Record<string, unknown>);
}

function wasCheckoutRecoveryRecentlyNotified(metadata: Record<string, unknown>, nowMs: number) {
  const recoveryNotification = metadata.recoveryNotification as Record<string, unknown> | undefined;
  if (typeof recoveryNotification?.notifiedAt !== "string") {
    return false;
  }

  const notifiedAtMs = Date.parse(recoveryNotification.notifiedAt);
  return Number.isFinite(notifiedAtMs) && nowMs - notifiedAtMs < FRANCHIZE_RECOVERY_NOTIFY_COOLDOWN_MS;
}

async function markCheckoutRecoveryNotification(
  intentId: string,
  metadata: Record<string, unknown>,
  fingerprint: string,
  notifiedAt: string,
) {
  const { error: updateError } = await supabaseAdmin
    .from("franchize_intents")
    .update({
      metadata: {
        ...metadata,
        recoveryNotification: {
          fingerprint,
          notifiedAt,
          channel: "admin_telegram",
        },
      },
    })
    .eq("id", intentId);

  if (updateError) {
    logger.warn("[franchize] checkout recovery notification metadata update failed", { intentId, error: updateError });
  }
}

export async function recordFranchizeCheckoutRecoverySnapshot(
  input: unknown,
): Promise<{ success: boolean; intentId?: string; notified?: boolean; throttled?: boolean; error?: string }> {
  const parsed = franchizeCheckoutRecoverySnapshotSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Некорректный checkout recovery snapshot.",
    };
  }

  const snapshot = parsed.data;
  const normalizedSnapshot = {
    ...snapshot,
    contact: {
      ...snapshot.contact,
      phone: normalizeOptionalString(snapshot.contact.phone),
      recipient: normalizeOptionalString(snapshot.contact.recipient),
      telegramUserId: normalizeOptionalString(snapshot.contact.telegramUserId),
    },
    dates: {
      start: normalizeOptionalString(snapshot.dates.start),
      end: normalizeOptionalString(snapshot.dates.end),
      preferredTime: normalizeOptionalString(snapshot.dates.preferredTime),
    },
  } satisfies FranchizeCheckoutRecoverySnapshot;

  const fingerprint = buildCheckoutRecoveryFingerprint(normalizedSnapshot);
  const writeKey = getCheckoutRecoveryWriteKey(normalizedSnapshot);
  const nowMs = Date.now();
  const lastWriteAt = franchizeCheckoutRecoveryRateLimits.get(writeKey) ?? 0;
  if (nowMs - lastWriteAt < FRANCHIZE_RECOVERY_WRITE_COOLDOWN_MS) {
    return { success: true, throttled: true };
  }
  franchizeCheckoutRecoveryRateLimits.set(writeKey, nowMs);

  const lastBlocker = normalizedSnapshot.blockers[0] ?? null;
  const result = await upsertFranchizeIntent({
    slug: normalizedSnapshot.slug,
    bikeId: normalizedSnapshot.bikeIds[0],
    intentType: "rent",
    stage: normalizedSnapshot.stage,
    sourceRoute: normalizedSnapshot.route,
    contactChannel: normalizedSnapshot.contact.telegramPresent ? "telegram" : normalizedSnapshot.contact.phone ? "phone" : normalizedSnapshot.payment,
    urgencyScore: normalizedSnapshot.stage === "payment_failed" ? 95 : Math.min(90, Math.max(35, normalizedSnapshot.readinessPercent)),
    telegramUserId: normalizedSnapshot.contact.telegramUserId,
    phone: normalizedSnapshot.contact.phone,
    metadata: {
      dedupeKey: `checkout-recovery:${normalizedSnapshot.slug}:${normalizedSnapshot.orderId}:${normalizedSnapshot.stage}`,
      orderId: normalizedSnapshot.orderId,
      recoveryFingerprint: fingerprint,
      bikeIds: normalizedSnapshot.bikeIds,
      dates: normalizedSnapshot.dates,
      readinessPercent: normalizedSnapshot.readinessPercent,
      blockers: normalizedSnapshot.blockers,
      lastBlocker,
      totalAmount: normalizedSnapshot.totalAmount,
      depositAmount: normalizedSnapshot.depositAmount,
      route: normalizedSnapshot.route,
      payment: normalizedSnapshot.payment,
      flowType: normalizedSnapshot.flowType,
      contact: {
        hasPhone: Boolean(normalizedSnapshot.contact.phone),
        telegramPresent: normalizedSnapshot.contact.telegramPresent,
        recipient: normalizedSnapshot.contact.recipient,
      },
    },
  });

  if (!result.success) {
    return { success: false, error: result.error };
  }

  if (!result.intentId || !shouldNotifyCheckoutRecovery(normalizedSnapshot)) {
    return { success: true, intentId: result.intentId, notified: false };
  }

  const notifyKey = writeKey;
  const lastNotifyAt = franchizeCheckoutRecoveryRateLimits.get(notifyKey) ?? 0;
  if (nowMs - lastNotifyAt < FRANCHIZE_RECOVERY_NOTIFY_COOLDOWN_MS) {
    return { success: true, intentId: result.intentId, notified: false, throttled: true };
  }

  const intentMetadata = await readCheckoutRecoveryIntentMetadata(result.intentId);
  if (wasCheckoutRecoveryRecentlyNotified(intentMetadata, nowMs)) {
    franchizeCheckoutRecoveryRateLimits.set(notifyKey, nowMs);
    return { success: true, intentId: result.intentId, notified: false, throttled: true };
  }

  try {
    const bikeLabel = await buildCheckoutRecoveryBikeLabel(normalizedSnapshot.slug, normalizedSnapshot.bikeIds);
    const text = buildCheckoutRecoveryAdminText(normalizedSnapshot, bikeLabel);
    await notifyAdmin(text);
    franchizeCheckoutRecoveryRateLimits.set(notifyKey, nowMs);
    await markCheckoutRecoveryNotification(result.intentId, intentMetadata, fingerprint, new Date(nowMs).toISOString());
    return { success: true, intentId: result.intentId, notified: true };
  } catch (error) {
    logger.warn("[franchize] checkout recovery admin notification failed", {
      slug: normalizedSnapshot.slug,
      orderId: normalizedSnapshot.orderId,
      error,
    });
    return { success: true, intentId: result.intentId, notified: false, error: error instanceof Error ? error.message : "Не удалось отправить recovery notification." };
  }
}

const franchizeCheckoutRateLimits = new Map<string, number>();
const FRANCHIZE_CHECKOUT_COOLDOWN_MS = 8_000;

function buildFranchizeInvoiceId(payload: FranchizeOrderInvoicePayload) {
  const safeSlug = payload.slug.replace(/[^a-z0-9-]/gi, "-").toLowerCase();
  const safeOrderId = payload.orderId.replace(/[^a-z0-9-]/gi, "-").toLowerCase();
  const safeUserId = payload.telegramUserId.replace(/[^a-z0-9-]/gi, "-").toLowerCase();
  return `franchize_order_${safeSlug}_${safeOrderId}_${safeUserId}`;
}

async function cleanupPendingFranchizeInvoiceAfterSendFailure(invoiceId: string, rentalId: string) {
  const { error } = await supabaseAdmin
    .from("invoices")
    .delete()
    .eq("id", invoiceId)
    .eq("status", "pending")
    .contains("metadata", { rental_id: rentalId });

  if (error) {
    logger.error("[franchize] failed to cleanup unsent invoice", {
      invoiceId,
      rentalId,
      error: error.message,
    });
    return false;
  }

  logger.warn("[franchize] cleaned up unsent pending invoice after Telegram XTR send failure", {
    invoiceId,
    rentalId,
  });
  return true;
}

async function resolveFranchizeReservationHold(slug: string): Promise<FranchizeReservationHoldVM> {
  const { data: crew, error } = await supabaseAdmin
    .from("crews")
    .select("metadata")
    .eq("slug", normalizeCrewSlug(slug))
    .maybeSingle();

  if (error) {
    logger.warn("[franchize] reservation hold config lookup failed", { slug, error: error.message });
  }

  const metadata = ((crew?.metadata ?? {}) as UnknownRecord);
  const franchize = (metadata.franchize ?? metadata) as UnknownRecord;
  return buildFranchizeReservationHold(franchize, readPath(franchize, ["contacts", "address"], ""));
}

async function createFranchizeOrderInvoiceInternal(
  payload: FranchizeOrderInvoicePayload,
  options: { skipNotification?: boolean } = {},
): Promise<{ success: boolean; invoiceId?: string; amountXtr?: number; error?: string }> {
  if (payload.payment !== "telegram_xtr") {
    return {
      success: false,
      error: "Для этой операции поддерживается только Telegram Stars (XTR).",
    };
  }

  const effectiveTotal = payload.totalAmount > 0 ? payload.totalAmount : payload.subtotal + payload.extrasTotal;
  const flowType = payload.flowType ?? "rental";
  const holdConfig = await resolveFranchizeReservationHold(payload.slug);
  let amountXtr: number;
  let invoiceTitle = "Franchize: подтверждение намерения";
  let invoiceDescriptionPrefix = "Подтверждение аренды";
  let invoiceProofLabel = "Proof-of-interest tip";

  if (flowType === "sale") {
    amountXtr = Math.min(500, Math.max(100, Math.ceil(effectiveTotal * 0.001)));
    invoiceTitle = "Franchize: Бронь тест-драйва";
    invoiceDescriptionPrefix = "Резерв на тест-драйв и получение спеццены на";
    invoiceProofLabel = "Бронь тест-драйва";
  } else {
    amountXtr = holdConfig.percent
      ? Math.max(1, Math.ceil(effectiveTotal * (holdConfig.percent / 100)))
      : holdConfig.amountXtr;
    invoiceTitle = "Franchize: Бронь";
    invoiceDescriptionPrefix = "Бронь аренды";
    invoiceProofLabel = holdConfig.invoiceLabel;
  }

  const invoiceDepositAmount = amountXtr;
  const invoiceDepositAmountRub = holdConfig.percent || flowType === "sale" ? amountXtr : holdConfig.amountRub;
  const serverTrustedPayload = {
    ...payload,
    totalAmount: effectiveTotal,
    depositAmount: invoiceDepositAmount,
  };

  const invoiceId = buildFranchizeInvoiceId(payload);

  const { data: existingInvoice } = await supabaseAdmin
    .from("invoices")
    .select("id, amount, status")
    .eq("id", invoiceId)
    .maybeSingle();
  if (existingInvoice?.id) {
    return { success: true, invoiceId, amountXtr: Number(existingInvoice.amount) || amountXtr };
  }

  const rentalId = randomUUID();
  const startParamPrefix = flowType === "rental" ? "rental" : "sale";
  const startParam = `${startParamPrefix}-${rentalId}`;

  // De-hardcode: bot username comes from the CREW's metadata
  // (contacts.telegramBotUsername), env stays a global fallback. Neither →
  // the invoice still carries the franchize web card link instead of a dead
  // t.me link.
  const siteBaseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://v0-car-test.vercel.app";
  const franchizeRentalLink = `${siteBaseUrl}/franchize/${payload.slug}/rental/${rentalId}`;
  const crewBotUsername = await resolveCrewBotUsername(payload.slug);
  const telegramWebappLink = crewBotAppLink(crewBotUsername, startParam) ?? franchizeRentalLink;

  const cartText = payload.cartLines
    .map((line) => `• ${line.itemId} × ${line.qty} (${line.options.package}, ${line.options.duration}, ${line.options.perk}, ${line.options.auction})`)
    .join("\n");

  const description = [
    `${invoiceDescriptionPrefix}: ${payload.slug}`,
    `Заказ: #${payload.orderId}`,
    `Получатель: ${payload.recipient}`,
    `Телефон: ${payload.phone}`,
    `Время: ${payload.time}`,
    `Получение: ${payload.delivery === "pickup" ? "Самовывоз" : "Доставка"}`,
    `Состав:`,
    cartText,
    `Subtotal: ${payload.subtotal.toLocaleString("ru-RU")} ₽`,
    `Extras: ${payload.extrasTotal.toLocaleString("ru-RU")} ₽`,
    payload.promoCode ? `Promo: ${payload.promoCode} (-${payload.promoDiscount.toLocaleString("ru-RU")} ₽)` : "",
    `Total: ${effectiveTotal.toLocaleString("ru-RU")} ₽`,
    `${invoiceProofLabel}: ${amountXtr} XTR${holdConfig.percent ? ` (${holdConfig.percent}%)` : ""}`,
    `WebApp: ${telegramWebappLink}`,
    `Franchize card: ${franchizeRentalLink}`,
  ]
    .filter(Boolean)
    .join("\n");

  const metadata = {
    slug: payload.slug,
    orderId: payload.orderId,
    recipient: payload.recipient,
    phone: payload.phone,
    time: payload.time,
    rentalStartDate: payload.rentalStartDate,
    rentalEndDate: payload.rentalEndDate,
    comment: payload.comment,
    payment: payload.payment,
    delivery: payload.delivery,
    subtotal: payload.subtotal,
    extrasTotal: payload.extrasTotal,
    promoCode: payload.promoCode,
    promoTitle: payload.promoTitle,
    promoDiscount: payload.promoDiscount,
    totalAmount: effectiveTotal,
    tipPercent: holdConfig.percent ?? (flowType === "sale" ? 0.1 : null),
    reservationHold: holdConfig,
    depositAmount: invoiceDepositAmount,
    depositAmountRub: invoiceDepositAmountRub,
    depositAmountXtr: amountXtr,
    amountXtr,
    rental_id: rentalId,
    startParam,
    telegramWebappLink,
    franchizeRentalLink,
    extras: payload.extras,
    cartLines: payload.cartLines,
    flowType,
  };

  let createdPendingInvoiceForThisAttempt = false;

  try {
    if (!options.skipNotification) {
      await buildFranchizeOrderDocAndNotify({ ...payload, totalAmount: effectiveTotal, subtotal: payload.subtotal, extrasTotal: payload.extrasTotal });
    }

    const invoiceRecord = await createInvoice("franchize_order", invoiceId, payload.telegramUserId, amountXtr, 0, metadata);
    if (!invoiceRecord.success) {
      return { success: false, error: invoiceRecord.error ?? "Не удалось создать запись счёта." };
    }
    createdPendingInvoiceForThisAttempt = invoiceRecord.data?.status === "pending";

    const invoiceSent = await sendTelegramInvoice(
      payload.telegramUserId,
      invoiceTitle,
      description,
      invoiceId,
      amountXtr,
      0,
    );

    if (!invoiceSent.success) {
      if (createdPendingInvoiceForThisAttempt) {
        await cleanupPendingFranchizeInvoiceAfterSendFailure(invoiceId, rentalId);
      }
      await recordFranchizeOrderIntent(serverTrustedPayload, {
        intentType: "rent",
        stage: "payment_failed",
        urgencyScore: 90,
        metadata: {
          invoiceId,
          rentalId,
          failureSource: "sendTelegramInvoice",
          telegramError: invoiceSent.error ?? "telegram_invoice_send_failed",
          reason: invoiceSent.error ?? "telegram_invoice_send_failed",
        },
      });
      return { success: false, error: invoiceSent.error ?? "Не удалось отправить XTR-счёт в Telegram." };
    }

    await recordFranchizeOrderIntent(serverTrustedPayload, {
      intentType: "rent",
      stage: "hold_created",
      urgencyScore: flowType === "sale" ? 95 : 85,
      metadata: { invoiceId, rentalId, amountXtr, telegramWebappLink, franchizeRentalLink },
    });

    return { success: true, invoiceId, amountXtr };
  } catch (error) {
    if (createdPendingInvoiceForThisAttempt) {
      await cleanupPendingFranchizeInvoiceAfterSendFailure(invoiceId, rentalId);
    }
    await recordFranchizeOrderIntent(serverTrustedPayload, {
      intentType: "rent",
      stage: "payment_failed",
      urgencyScore: 90,
      metadata: {
        invoiceId,
        rentalId,
        failureSource: "createFranchizeOrderInvoice",
        errorName: error instanceof Error ? error.name : undefined,
        errorMessage: error instanceof Error ? error.message : String(error),
        reason: error instanceof Error ? error.message : String(error),
      },
    });
    logger.error("[franchize] createFranchizeOrderInvoice failed", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unexpected invoice error",
    };
  }
}

export async function createFranchizeOrderInvoice(input: unknown): Promise<{ success: boolean; invoiceId?: string; amountXtr?: number; error?: string }> {
  const parsed = franchizeOrderInvoiceSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Некорректный payload для XTR-счёта.",
    };
  }

  const totalResult = await resolveFranchizeCheckoutTotal(parsed.data);
  if (!totalResult.success) return totalResult;
  return createFranchizeOrderInvoiceInternal({ ...parsed.data, ...totalResult, totalAmount: totalResult.totalAmount });
}

export async function createFranchizeOrderCheckout(
  input: unknown,
): Promise<{ success: boolean; invoiceId?: string; amountXtr?: number; error?: string }> {
  const parsed = franchizeOrderInvoiceSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Некорректный payload заказа." };
  }

  const payload = parsed.data;
  const now = Date.now();

  // Testdrive doc rule (2026-09-11): passport OR license required — run BEFORE
  // the idempotency/notification-log writes so the renter can fix the data and
  // resubmit the SAME orderId (a pending log row would swallow the retry).
  // Boss R3 (required fix): the identity asserts THROW FranchizeOrderDoc-
  // ValidationError — unwrapped, Next.js masks the throw and the renter sees
  // a misleading «соединение прервано» toast. Catch + convert, same as the
  // storage config gate below.
  try {
    assertTestdriveIdentityDocs(payload);
    assertStorageIdentityDocs(payload);
  } catch (gateError) {
    if (gateError instanceof FranchizeOrderDocValidationError) {
      return { success: false, error: gateError.message };
    }
    throw gateError;
  }
  // Storage config gate (v3): crew disabled «Зимнее хранение» → reject before
  // the idempotency log would swallow the retry (same pre-write spot). The
  // throw is OUTSIDE the try below, so surface the human phrase directly.
  if (payload.flowType === "storage") {
    try {
      await assertStorageServiceEnabled(payload.slug);
    } catch (gateError) {
      if (gateError instanceof FranchizeOrderDocValidationError) {
        return { success: false, error: gateError.message };
      }
      throw gateError;
    }
  }

  // ── iter35: DB-backed idempotency — the durable duplicate guard ─────────
  // The in-memory cooldown Map below does NOT survive Vercel lambda rotation:
  // 4 concurrent taps can land on 4 warm instances, each with an empty Map
  // (and even on one instance the old code set the timestamp only AFTER an
  // await, so all taps raced through the check). Every tap of the same
  // checkout session carries the SAME orderId (from the order page URL), and
  // buildFranchizeOrderDocAndNotify persists a franchize_order_notifications
  // row keyed by order_id at the very start of doc generation. A pending/sent
  // row for this order_id therefore means: order already in flight or already
  // delivered — return an idempotent success instead of creating rental #2-#4.
  // A "failed" row still allows the «Повторить» retry flow.
  const { data: existingCheckout } = await supabaseAdmin
    .from("franchize_order_notifications")
    .select("id, send_status")
    .eq("order_id", payload.orderId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (existingCheckout && existingCheckout.send_status !== "failed") {
    logger.warn("[franchize] duplicate checkout suppressed (idempotency guard)", {
      orderId: payload.orderId,
      existingStatus: existingCheckout.send_status,
      telegramUserId: payload.telegramUserId,
    });
    return { success: true };
  }

  const throttleKey = `${payload.slug}:${payload.orderId}:${payload.telegramUserId}`;
  const lastRequestAt = franchizeCheckoutRateLimits.get(throttleKey) ?? 0;
  if (now - lastRequestAt < FRANCHIZE_CHECKOUT_COOLDOWN_MS) {
    return { success: false, error: "Слишком частые запросы. Повторите через несколько секунд." };
  }
  // Set the throttle BEFORE the await below — the old code set it only after
  // resolveFranchizeCheckoutTotal, leaving a check-then-set race window.
  franchizeCheckoutRateLimits.set(throttleKey, now);
  const totalResult = await resolveFranchizeCheckoutTotal(payload);
  if (!totalResult.success) {
    // Validation failure is not abuse — let the renter fix and retry at once.
    franchizeCheckoutRateLimits.delete(throttleKey);
    return totalResult;
  }
  const effectiveTotal = totalResult.totalAmount;
  const validatedPayload = { ...payload, ...totalResult, totalAmount: effectiveTotal };
  const orderIntentType: "rent" | "sale" | "service" = validatedPayload.flowType === "service"
    ? "service"
    : validatedPayload.flowType === "sale"
      ? "sale"
      : "rent";
  await recordFranchizeOrderIntent(validatedPayload, {
    intentType: orderIntentType,
    stage: "checkout_started",
    urgencyScore: validatedPayload.flowType === "rental" ? 75 : validatedPayload.flowType === "service" ? 65 : 85,
  });

  try {
    await buildFranchizeOrderDocAndNotify({
      ...validatedPayload,
      subtotal: payload.subtotal,
      extrasTotal: payload.extrasTotal,
      totalAmount: effectiveTotal,
    });

    if (payload.payment === "telegram_xtr") {
      return createFranchizeOrderInvoiceInternal(validatedPayload, { skipNotification: true });
    }

    return { success: true };
  } catch (error) {
    logFranchizeCheckoutFailure("createFranchizeOrderCheckout", { slug: payload.slug, orderId: payload.orderId }, error);
    // Doc validation errors carry a renter-actionable message (e.g. the
    // testdrive «заполните паспорт или ВУ») — pass it through instead of the
    // generic safe error so the renter knows what to fix.
    if (error instanceof FranchizeOrderDocValidationError) {
      return { success: false, error: error.message };
    }
    return {
      success: false,
      error: FRANCHIZE_RENTAL_DOCS_SAFE_ERROR,
    };
  }
}

const checkFranchizeAvailabilitySchema = z.object({
  carIds: z.array(z.string().trim().min(1)).min(1),
  rentalStartDate: z.string().trim().min(1),
  rentalEndDate: z.string().trim().min(1),
  // Hour-precise window (HH:MM, Moscow local time — the same convention the
  // checkout uses when persisting requested_start_date/requested_end_date).
  rentalStartTime: z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  rentalEndTime: z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  slug: z.string().trim().min(1).optional(),
});

export async function checkFranchizeCarsAvailability(input: unknown): Promise<{ success: boolean; unavailableCarIds?: string[]; error?: string }> {
  const parsed = checkFranchizeAvailabilitySchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Некорректный запрос проверки доступности." };
  }

  const { carIds, rentalStartDate, rentalEndDate, rentalStartTime, rentalEndTime, slug } = parsed.data;

  // If slug is provided, validate that all carIds belong to this crew
  if (slug) {
    const { data: crew } = await supabaseAdmin
      .from("crews")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    if (!crew) {
      return { success: false, error: "Экипаж не найден." };
    }
    const { data: validCars, error: carsError } = await supabaseAdmin
      .from("cars")
      .select("id")
      .in("id", carIds)
      .eq("crew_id", crew.id);
    if (carsError || !validCars || validCars.length !== carIds.length) {
      return { success: false, error: "Некоторые байки не принадлежат вашему экипажу." };
    }
  }

  // ── FIX (2026-08-29, "байк занят весь день"): hour-precise window ──────
  // The old check blew the requested range up to whole calendar days
  // (start 00:00:00Z → end 23:59:59Z) and matched with SQL date filters, so
  // a rental that ended at 11:30 blocked a new order starting at 12:00 the
  // SAME day. Now the client sends the cart's rentStartTime/rentEndTime and
  // we compare real intervals (Moscow local, exactly like the checkout
  // persists them). Date-only callers (sale test-drive landing) keep the
  // day-window fallback, but even they benefit from rule 3 below.
  const window = buildRequestedWindowMs({ rentalStartDate, rentalEndDate, rentalStartTime, rentalEndTime });
  if (!window) {
    return { success: false, error: "Проверьте диапазон дат аренды." };
  }

  const blockingStatuses = ["pending", "pending_confirmation", "confirmed", "active"] as const;

  // Fetch the open rentals and evaluate overlap in code: requested_* dates
  // are authoritative (what the web flow writes), agreed_* as fallback, and
  // rentals whose end (+30 min late-return grace) is already in the past
  // never block — a stale `pending_confirmation` duplicate or a forgotten
  // `active` row must not keep the bike "busy" for the rest of the day.
  const { data, error } = await supabaseAdmin
    .from("rentals")
    .select("vehicle_id, status, requested_start_date, requested_end_date, agreed_start_date, agreed_end_date")
    .in("vehicle_id", carIds)
    .in("status", blockingStatuses);

  if (error) {
    return { success: false, error: `Не удалось проверить пересечения аренды: ${error.message}` };
  }

  const nowTs = Date.now();
  const unavailable = new Set<string>();
  for (const row of (data ?? []) as RentalOverlapRow[]) {
    const vehicleId = typeof row.vehicle_id === "string" ? row.vehicle_id : "";
    if (!vehicleId || unavailable.has(vehicleId)) continue;
    if (rentalRowBlocksWindow(row, window, nowTs)) {
      unavailable.add(vehicleId);
    }
  }

  const unavailableCarIds = Array.from(unavailable);
  return { success: true, unavailableCarIds };
}

export async function getFranchizeRentalCard(slug: string, rentalId: string): Promise<{
  found: boolean;
  rentalId: string;
  slug: string;
  status: string;
  paymentStatus: string;
  totalCost: number;
  vehicleTitle: string;
  vehicleImageUrl: string;     // from cars.image_url or specs.gallery[0]
  renterId: string;
  ownerId: string;
  /** rentals.created_at — DB column is the source of truth for the stage Timeline
   *  (production metadata doesn't always carry created_at). */
  createdAt: string | null;
  agreedStartDate: string | null;
  agreedEndDate: string | null;
  requestedEndDate: string | null;
  metadata: Record<string, unknown> | null;
  contractVerificationStatus: "verified" | "not_verified" | "expired";
  contractVerifierScope: string;
  contractDocumentKey: string;
  docVerifierRecordId: string;
  contractSourceScope: string;
  contractOriginalSha256: string;
  telegramDeepLink: string;
  // v3 polish additions (Phase 3 + Phase 5):
  renterFullName: string;        // from rental_contract_artefacts.renter_full_name
  renterTelegramChatId: string;  // from rental_contract_artefacts.telegram_chat_id (bot/QR-flow fallback)
  renterPhone: string;           // QR fix: from rental_contract_artefacts.renter_phone
  docSha256: string;             // QR fix: from rental_contract_artefacts.original_sha256 (for QR deep link)
  vehicleId: string;             // QR fix: from rentals.vehicle_id (for QR deep link)
  contractDownloadUrl: string;   // Supabase storage URL for the signed DOCX (empty if not signed)
  subrenterChatId: string;       // iter7: bike's partner owner (specs.subrenter_chat_id) — mini admin
  specsOdometer: number | null;    // iter15: specs.last_known_odometer — freeze-form prefill fallback
  specsDepositRub: number | null;  // iter15: specs.deposit_rub — expected-deposit display fallback
  artifactDepositRub: number | null; // iter15: artifact.deposit_rub — deposit fallback chain
  // FIX (2026-08-29, "photos don't appear"): photo counters for the gallery's
  // initial render — previously never selected, so initialStartCount was
  // ALWAYS 0 and the gallery looked empty until the client fetch finished
  // (or forever, when the fetch failed silently).
  startPhotoCount: number | null;
  endPhotoCount: number | null;
  // P2 §1.5: prepayments/booking fees linked to this rental via
  // cash_transactions.rental_id (income_prepayment). Informational — this is
  // money already received against the future rental, excluded from daily
  // revenue until the rental starts.
  prepaymentTotal: number;
  prepaymentCount: number;
}> {
  const safeSlug = slug.trim();
  const safeRentalId = rentalId.trim();
  // De-hardcode: bot username from the crew's metadata (contacts → env →
  // null). null → telegramDeepLink is "" and the renter CTA hides itself
  // (RenterActionsPanel/GuestRentalCta already treat falsy as "no link").
  const crewBotUsername = await resolveCrewBotUsername(safeSlug);
  const telegramDeepLink = crewBotAppLink(crewBotUsername, `rental-${safeRentalId}`) ?? "";
  if (!safeSlug || !safeRentalId) {
    return {
      found: false,
      rentalId: safeRentalId || "-",
      slug: safeSlug || "",
      status: "pending_confirmation",
      paymentStatus: "interest_paid",
      totalCost: 0,
      vehicleTitle: "—",
      vehicleImageUrl: "",
      renterId: "",
      ownerId: "",
      createdAt: null,
      agreedStartDate: null,
      agreedEndDate: null,
      requestedEndDate: null,
      metadata: null,
      contractVerificationStatus: "not_verified",
      contractVerifierScope: "",
      contractDocumentKey: "",
      docVerifierRecordId: "",
      contractSourceScope: "",
      contractOriginalSha256: "",
      telegramDeepLink,
      renterFullName: "",
      renterTelegramChatId: "",
      renterPhone: "",
      docSha256: "",
      vehicleId: "",
      contractDownloadUrl: "",
      subrenterChatId: "",
      specsOdometer: null,
      specsDepositRub: null,
      artifactDepositRub: null,
      startPhotoCount: null,
      endPhotoCount: null,
      prepaymentTotal: 0,
      prepaymentCount: 0,
    };
  }

  const { data, error } = await supabaseAdmin
    .from("rentals")
    .select("rental_id, status, payment_status, total_cost, user_id, owner_id, vehicle_id, agreed_start_date, agreed_end_date, requested_end_date, created_at, metadata, start_photo_count, end_photo_count, vehicle:cars(make, model, image_url, specs), crew:crews!rentals_crew_id_fkey(id, slug)")
    .eq("rental_id", safeRentalId)
    .maybeSingle();

  if (error || !data) {
    return {
      found: false,
      startPhotoCount: null,
      endPhotoCount: null,
      rentalId: safeRentalId,
      slug: safeSlug,
      status: "pending_confirmation",
      paymentStatus: "interest_paid",
      totalCost: 0,
      vehicleTitle: "—",
      vehicleImageUrl: "",
      renterId: "",
      ownerId: "",
      createdAt: null,
      agreedStartDate: null,
      agreedEndDate: null,
      requestedEndDate: null,
      metadata: null,
      contractVerificationStatus: "not_verified",
      contractVerifierScope: "",
      contractDocumentKey: "",
      docVerifierRecordId: "",
      contractSourceScope: "",
      contractOriginalSha256: "",
      telegramDeepLink,
      renterFullName: "",
      renterTelegramChatId: "",
      renterPhone: "",
      docSha256: "",
      vehicleId: "",
      contractDownloadUrl: "",
      subrenterChatId: "",
      specsOdometer: null,
      specsDepositRub: null,
      artifactDepositRub: null,
      prepaymentTotal: 0,
      prepaymentCount: 0,
    };
  }

  const vehicle = data.vehicle as { make?: string; model?: string; image_url?: string; specs?: { gallery?: string[]; image_urls?: string[]; subrenter_chat_id?: unknown } } | null;
  // Restore vehicleImageUrl extraction (was lost in a push regression)
  const vehicleImageUrl = (() => {
    if (!vehicle) return "";
    if (vehicle.image_url) return vehicle.image_url;
    const gallery = vehicle.specs?.gallery;
    if (Array.isArray(gallery) && gallery.length > 0 && typeof gallery[0] === "string") return gallery[0];
    const imageUrls = vehicle.specs?.image_urls;
    if (Array.isArray(imageUrls) && imageUrls.length > 0 && typeof imageUrls[0] === "string") return imageUrls[0];
    return "";
  })();

  const metadata = (data.metadata as Record<string, unknown> | null) ?? null;
  const verifier = metadata && typeof metadata.contract_verifier === "object" ? (metadata.contract_verifier as Record<string, unknown>) : null;
  const rawStatus = typeof verifier?.status === "string" ? verifier.status.trim().toLowerCase() : "";
  const expiresAtValue = typeof verifier?.expiresAt === "string" ? verifier.expiresAt : "";
  const hasExpired = Boolean(expiresAtValue) && new Date(expiresAtValue).getTime() < Date.now();
  const contractVerificationStatus = hasExpired
    ? "expired"
    : rawStatus === "verified" || rawStatus === "ok" || rawStatus === "valid"
      ? "verified"
      : rawStatus === "expired"
        ? "expired"
      : "not_verified";

  // ── v3 polish: fetch renter identity + contract artefact in parallel ──
  // For bot/QR-flow rentals, rentals.user_id is null; renter's TG chat ID lives in
  // rental_contract_artefacts.telegram_chat_id. We also fetch renter_full_name
  // (populated by passport OCR) for the rental page header + extend modal.
  // We access the private schema via supabaseAdmin.schema("private").
  type SupabaseSchemaClient = {
    schema: (schema: string) => { from: (table: string) => any };
  };
  const privateSchema = () => (supabaseAdmin as unknown as SupabaseSchemaClient).schema("private");
  let renterFullName = "";
  let renterTelegramChatId = "";
  let renterPhone = "";       // QR fix: for display on rental page
  let docSha256 = "";         // QR fix: for QR deep link generation
  let contractDownloadUrl = "";
  let artifactDepositRub: number | null = null; // iter15: deposit fallback chain
  try {
    const { data: artefact } = await privateSchema()
      .from("rental_contract_artifacts")
      .select("renter_full_name, telegram_chat_id, storage_path, renter_phone, original_sha256, created_by_operator_chat_id, deposit_rub")
      .eq("rental_id", safeRentalId)
      .maybeSingle();
    if (artefact) {
      renterFullName = typeof artefact.renter_full_name === "string" ? artefact.renter_full_name : "";
      // QR fix: if telegram_chat_id === created_by_operator_chat_id, QR not claimed yet —
      // renterTelegramChatId should be empty so the page hides message input.
      const rawChatId = typeof artefact.telegram_chat_id === "string" ? artefact.telegram_chat_id : "";
      const operatorChatId = typeof artefact.created_by_operator_chat_id === "string" ? artefact.created_by_operator_chat_id : "";
      renterTelegramChatId = (rawChatId && rawChatId !== operatorChatId) ? rawChatId : "";
      // QR fix: fetch renter_phone + original_sha256 for QR code display on rental page
      renterPhone = typeof artefact.renter_phone === "string" ? artefact.renter_phone : "";
      const parsedArtifactDeposit = Number(String(artefact.deposit_rub ?? "").replace(/[^\d]/g, ""));
      if (Number.isFinite(parsedArtifactDeposit) && parsedArtifactDeposit > 0) artifactDepositRub = parsedArtifactDeposit;
      docSha256 = typeof artefact.original_sha256 === "string" ? artefact.original_sha256 : "";
      // If we have a storage_path, generate a signed URL (valid for 1h)
      if (artefact.storage_path) {
        const { data: signedUrl } = await supabaseAdmin.storage
          .from("rental-contracts")
          .createSignedUrl(artefact.storage_path, 3600);
        if (signedUrl?.signedUrl) {
          contractDownloadUrl = signedUrl.signedUrl;
        }
      }
    }
  } catch (artefactErr) {
    // Non-fatal: artefact table may not exist or be empty; just log and continue
    console.warn("[getFranchizeRentalCard] artefact fetch failed (non-fatal):", artefactErr);
  }

  // ── iter15 fallbacks for web-order rentals WITHOUT an artifact row ──────
  // The kawasaki case: serverless died before the artifact insert, so phone /
  // name came back empty even though rentals.metadata had everything. The
  // rental row metadata is the primary source for web orders — use it when the
  // artifact is missing. Also expose bike-specs values (odometer + deposit) so
  // the page can prefill the pickup-freeze form and show the expected deposit.
  if (!renterPhone && typeof metadata?.renter_phone === "string" && metadata.renter_phone.trim()) {
    renterPhone = metadata.renter_phone.trim();
  }
  if (!renterFullName && typeof metadata?.renter_name === "string" && metadata.renter_name.trim()) {
    renterFullName = metadata.renter_name.trim();
  }
  const vehicleSpecs = (vehicle?.specs ?? {}) as Record<string, unknown>;
  const specsOdometer = (() => {
    const parsed = Number(vehicleSpecs.last_known_odometer ?? vehicleSpecs.odometer ?? NaN);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  })();
  const specsDepositRub = (() => {
    const parsed = Number(String(vehicleSpecs.deposit_rub ?? "").replace(/[^\d]/g, ""));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  })();

  // ── P2 §1.5: prepayments received for this rental ──
  // Single indexed lookup (transaction_type + rental_id); non-fatal on error —
  // a missing aggregate must never take down the whole rental page.
  let prepaymentTotal = 0;
  let prepaymentCount = 0;
  try {
    const { data: prepayRows, error: prepayError } = await supabaseAdmin
      .from("cash_transactions")
      .select("amount")
      .eq("rental_id", safeRentalId)
      .eq("transaction_type", "income_prepayment");
    if (!prepayError && prepayRows) {
      prepaymentCount = prepayRows.length;
      prepaymentTotal = prepayRows.reduce((sum, r) => sum + Number(r.amount || 0), 0);
    }
  } catch (prepayErr) {
    console.warn("[getFranchizeRentalCard] prepayment fetch failed (non-fatal):", prepayErr);
  }

  return {
    found: true,
    rentalId: data.rental_id,
    slug: safeSlug,
    status: data.status ?? "pending_confirmation",
    paymentStatus: data.payment_status ?? "interest_paid",
    totalCost: Number(data.total_cost ?? 0),
    vehicleTitle: `${vehicle?.make ?? "Vehicle"} ${vehicle?.model ?? ""}`.trim(),
    vehicleImageUrl,
    renterId: data.user_id ?? "",
    ownerId: data.owner_id ?? "",
    createdAt: (data as any).created_at || null,
    agreedStartDate: (data as any).agreed_start_date || null,
    agreedEndDate: data.agreed_end_date || null,
    requestedEndDate: data.requested_end_date || null,
    metadata,
    contractVerificationStatus,
    contractVerifierScope: typeof verifier?.scope === "string" ? verifier.scope : "",
    contractDocumentKey: typeof verifier?.documentKey === "string" ? verifier.documentKey : "",
    docVerifierRecordId: typeof verifier?.docVerifierRecordId === "string" ? verifier.docVerifierRecordId : "",
    contractSourceScope: typeof verifier?.sourceScope === "string" ? verifier.sourceScope : "",
    contractOriginalSha256: typeof verifier?.originalSha256 === "string" ? verifier.originalSha256 : "",
    telegramDeepLink,
    renterFullName,
    renterTelegramChatId,
    renterPhone,
    // Subrenter (bike's partner owner, specs.subrenter_chat_id) — gets a
    // view-oriented mini-admin role on the rental page of HIS bike.
    subrenterChatId: (() => {
      const raw = (vehicle?.specs as Record<string, unknown> | undefined)?.subrenter_chat_id;
      return typeof raw === "string" ? raw : "";
    })(),
    docSha256,
    vehicleId: (data as any).vehicle_id || "",
    contractDownloadUrl,
    specsOdometer,
    specsDepositRub,
    artifactDepositRub,
    startPhotoCount: typeof (data as any).start_photo_count === "number" ? (data as any).start_photo_count : null,
    endPhotoCount: typeof (data as any).end_photo_count === "number" ? (data as any).end_photo_count : null,
    prepaymentTotal,
    prepaymentCount,
  };
}

/**
 * Get today's rentals analytics for a crew.
 * Only accessible to active crew members.
 *
 * @param input - { slug: string, actorUserId: string }
 * @returns Analytics data with rentals list and totals
 */
export async function getTodayRentalsAnalytics(input: unknown) {
  const parsed = z
    .object({
      slug: z.string().trim().min(1),
      actorUserId: z.string().trim().min(1).optional(),
      initData: z.string().optional(),
    })
    .safeParse(input);

  if (!parsed.success) {
    return { ok: false, error: "Invalid input", rentals: [], summary: null };
  }

  const { slug, actorUserId, initData } = parsed.data;

  try {
    // Get crew ID from slug (include owner_id for auth check)
    const { data: crew } = await supabaseAdmin
      .from("crews")
      .select("id, owner_id")
      .eq("slug", slug)
      .maybeSingle();

    if (!crew?.id) {
      return { ok: false, error: "Crew not found", rentals: [], summary: null };
    }

    // Authorization check: verify user is admin, crew owner, or active owner member
    const verifiedActorUserId = await resolveFranchizeEditorAccess(actorUserId, crew, initData);
    if (!verifiedActorUserId) {
      return { ok: false, error: "Недостаточно прав для просмотра аналитики.", rentals: [], summary: null };
    }

    // Query today's rentals for this crew with proper UTC date boundaries
    const today = new Date();
    const startOfDay = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())).toISOString();
    const endOfDay = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() + 1)).toISOString();

    const { data: rentals, error } = await supabaseAdmin
      .from("rentals")
      .select(
        `
        rental_id,
        user_id,
        vehicle_id,
        requested_start_date,
        requested_end_date,
        total_cost,
        status,
        payment_status,
        vehicle:cars!inner(id, make, model, crew_id, specs)
      `
      )
      .eq("status", "active")
      .eq("vehicle.crew_id", crew.id)  // Filter by crew_id to prevent cross-crew data leakage
      .gte("requested_start_date", startOfDay)
      .lt("requested_start_date", endOfDay)
      .order("requested_start_date", { ascending: false });

    if (error) {
      logger.error("[getTodayRentalsAnalytics] Query failed:", error);
      return { ok: false, error: error.message, rentals: [], summary: null };
    }

    // Get renter names from users table
    const userIds = rentals.map((r) => r.user_id).filter(Boolean);
    const rentersMap = new Map<string, string>();

    if (userIds.length > 0) {
      const { data: users } = await supabaseAdmin
        .from("users")
        .select("user_id, username, metadata")
        .in("user_id", userIds);

      for (const user of users ?? []) {
        if (!user.user_id) continue;  // Skip null user_id
        const fullName =
          user.metadata?.fullName ||
          user.metadata?.display_name ||
          user.username ||
          `Пользователь #${user.user_id.slice(0, 8)}`;
        rentersMap.set(user.user_id, fullName);
      }
    }

    // Enrich rentals with renter names
    const enrichedRentals = rentals.map((r: any) => {
      const vehicle = Array.isArray(r.vehicle) ? r.vehicle[0] : r.vehicle;
      return {
        rentalId: r.rental_id,
        userId: r.user_id,
        vehicleId: r.vehicle_id,
        bikeName: `${vehicle?.make || ''} ${vehicle?.model || ''}`.trim(),
        bikeSpecs: vehicle?.specs,
        startDate: r.requested_start_date,
        endDate: r.requested_end_date,
        totalCost: r.total_cost,
        status: r.status,
        paymentStatus: r.payment_status,
        renterName: rentersMap.get(r.user_id) || "Неизвестный",
      };
    });

    // Calculate summary
    const totalCount = enrichedRentals.length;
    const totalRevenue = enrichedRentals.reduce(
      (sum, r) => sum + (r.totalCost || 0),
      0
    );

    const summary = {
      count: totalCount,
      revenue: totalRevenue,
      date: startOfDay.split("T")[0],  // Use the UTC date string
    };

    return {
      ok: true,
      rentals: enrichedRentals,
      summary,
    };
  } catch (error) {
    logger.error("[getTodayRentalsAnalytics] Exception:", error);
    return { ok: false, error: "Exception", rentals: [], summary: null };
  }
}

// Contract generation types
export type {
  SubmitContractDraftInput,
  SubmitContractDraftResult,
  ApproveContractInput,
  ApproveContractResult,
  DeclineContractInput,
  DeclineContractResult,
  ContractDraftData,
  FinalizeRentalReturnInput,
  FinalizeRentalReturnResult,
  RentalContractTemplateVars,
  CrewContractSecrets,
  BikeSpecs,
} from './lib/rental-contract-types';
import { sanitizePublicRawSpecs } from "./lib/public-specs";
