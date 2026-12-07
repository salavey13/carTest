"use client";

import Link from "next/link";
import { Calendar, Camera, CheckCircle2, Loader2, Pencil, PenLine, RotateCcw, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useAppContext } from "@/contexts/AppContext";
import type { CatalogItemVM, FranchizeCrewVM } from "../actions";
import { checkFranchizeCarsAvailability, createFranchizeOrderCheckout, recordFranchizeCheckoutRecoverySnapshot, validateFranchizePromoCode } from "../actions";
import { useFranchizeCartLines } from "../hooks/useFranchizeCartLines";
import { useFranchizeCart } from "../hooks/useFranchizeCart";
import { saveUserFranchizeCartAction } from "@/contexts/actions";
import { focusRingOutlineStyle, readablePaletteTextOnColor, withAlpha } from "../lib/theme";
import { getTelegramHandleHref, getTelegramWebAppFallbackHref, getTelegramWebAppPageHref, getTelegramWebAppAdaptiveHref } from "../lib/telegram-links";
import { getFranchizeFormPrefillAction, getFranchizeUserRentalSecretsAction, getRentalDocsPrefillAction, getRentalDocsPrefillByPhoneAction, getLatestRentalDataWithSource } from "../profile-actions";
import { useCrewTokens } from "../lib/use-crew-tokens";
import { useResolvedPalette } from "../lib/useResolvedPalette";
import {
  parseISODate,
  formatRuDateFromISO,
  todayISO,
  diffDaysISO,
  addDaysISO,
  isoDateTimeFromParts,
  durationDaysFromDateTime,
} from "../lib/date-utils";
import { ruPluralDays } from "../lib/catalog-utils";
import { clearCartAppliedPromo, loadCartAppliedPromo } from "../lib/cart-promo";
import { expectedSecurityDepositFromLines, resolveDepositRail } from "../lib/deposit-rail";
import {
  buildOrderDraft,
  clearOrderDraft,
  isOrderDraftMeaningful,
  loadOrderDraft,
  saveOrderDraft,
  type OrderDraftForm,
  type OrderDraftPayment,
} from "../lib/order-draft";
import { PhotoUploadButton, DOC_PHOTO_UPLOAD_ENABLED } from "./PhotoUploadButton";

interface OrderPageClientProps {
  crew: FranchizeCrewVM;
  slug: string;
  orderId: string;
  items: CatalogItemVM[];
}

const payments = [
  { id: "card", label: "Карта", description: "Оплата картой при подтверждении" },
  { id: "cash", label: "Наличные", description: "Оплата при получении" },
  { id: "sbp", label: "СБП", description: "Перевод по QR-коду" },
  // boss 2026-10-19: Яндекс PAY — QR generated via the Yandex Pay Merchant
  // API on the server, delivered to the renter together with the contract.
  { id: "yandex_pay", label: "Яндекс PAY", description: "Оплата по QR-коду Яндекс Пэй" },
] as const;

type PaymentMethod = (typeof payments)[number]["id"];

/** Human labels for the resolved deposit rail — used in the deposit card and
 *  the order summary aside. "same" never reaches here (resolved upstream). */
const DEPOSIT_METHOD_CHOICE_LABELS: Record<"cash" | "card" | "sbp" | "yandex_pay", string> = {
  cash: "наличными",
  card: "картой",
  sbp: "СБП",
  yandex_pay: "Яндекс PAY",
};

/** Deposit rail selector options — "same" = follow the main payment method.
 *  СБП included for /doc parity (schema accepts it; reviewer R1: the renter
 *  must be able to VERIFY the resolved rail even in the default). */
const DEPOSIT_CHOICES = [
  { id: "same" as const, label: "Как и оплата" },
  { id: "cash" as const, label: "Наличными" },
  { id: "card" as const, label: "Картой" },
  { id: "sbp" as const, label: "СБП" },
  { id: "yandex_pay" as const, label: "Яндекс PAY" },
];

const orderExtras = [
  { id: "priority-prep", label: "Приоритетная подготовка", amount: 1200 },
  { id: "full-insurance", label: "Расширенная страховка", amount: 1800 },
  { id: "hotel-dropoff", label: "Доставка к отелю", amount: 900 },
] as const;

const beginnerSafetyQuiz = [] as const;

type CheckoutPayload = {
  orderId: string;
  recipient: string;
  phone: string;
  time: string;
  comment: string;
  /** Renter-chosen deposit collection method — resolved (never "same").
   *  Mirrors the /doc deposit_destination step (doc-manual.ts): the deposit
   *  is a separate money event and can ride a different rail than the rent. */
  depositMethod?: "cash" | "card" | "sbp" | "yandex_pay";
  rentalStartDate?: string;
  rentalEndDate?: string;
  // ── Personal data for contract generation (aligned with /doc flow) ──
  birthDate?: string;
  passportSeries?: string;
  passportNumber?: string;
  passportIssueDate?: string;
  passportIssuedBy?: string;
  registrationAddress?: string;
  licenseSeries?: string;
  licenseNumber?: string;
  licenseCategories?: string;
  licenseExpiryDate?: string;
  hasLicense?: boolean;
  signatureName?: string;
  signatureAccepted?: boolean;
  signatureFingerprint?: string;
  payment: PaymentMethod;
  delivery: "pickup" | "delivery";
  extras: Array<{ id: string; label: string; amount: number }>;
  extrasTotal: number;
  promoCode?: string;
  promoTitle?: string;
  promoDiscount: number;
  totalAmount: number;
  cartLines: Array<{
    lineId: string;
    itemId: string;
    qty: number;
    pricePerDay: number;
    lineTotal: number;
    options: {
      package: string;
      duration: string;
      perk: string;
      auction: string;
    };
  }>;
  depositAmount: number;
  checkoutBlockers: Array<{ id: string; label: string }>;
  pickupAddress: string;
  requiredDocs: string[];
  flowType: "rental" | "sale" | "mixed" | "testdrive" | "service";
};

const orderFormSchema = z.object({
  recipient: z.string().trim().min(2, "Укажите имя получателя"),
  phone: z.string().trim().min(6, "Добавьте контактный номер"),
  comment: z.string().default(""),
  vehicleMakeModel: z.string().trim().optional(),
  vehicleYear: z.string().trim().optional(),
  vehicleMileage: z.string().trim().optional(),
  vehicleEngine: z.string().trim().optional(),
  vehicleTransmission: z.string().trim().optional(),
  vehicleSymptoms: z.string().trim().optional(),
  rentalStartDate: z.string().trim().optional(),
  // ── Passport fields ──
  birthDate: z.string().trim().optional(),
  passportSeries: z.string().trim().optional(),
  passportNumber: z.string().trim().optional(),
  passportIssueDate: z.string().trim().optional(),
  passportIssuedBy: z.string().trim().optional(),
  registrationAddress: z.string().trim().optional(),
  // ── License fields ──
  hasLicense: z.boolean().default(true),
  licenseSeries: z.string().trim().optional(),
  licenseNumber: z.string().trim().optional(),
  licenseCategories: z.string().trim().optional(),
  licenseExpiryDate: z.string().trim().optional(),
  payment: z.enum(["card", "cash", "sbp", "yandex_pay"]),
  deliveryMode: z.enum(["pickup", "delivery"]).default("pickup"),
  selectedExtras: z.array(z.string()).default([]),
  promo: z.string().default(""),
  consent: z.boolean().default(true),
});

type OrderFormValues = z.infer<typeof orderFormSchema>;
const EMPTY_SELECTED_EXTRAS: string[] = [];

type AppliedPromo = {
  code: string;
  title: string;
  discountAmount: number;
  description: string;
  baseAmount: number;
};

function normalizePromoCode(value: string): string {
  return value.trim().replace(/\s+/g, "").toUpperCase();
}

export function OrderPageClient({ crew, slug, orderId, items }: OrderPageClientProps) {
  const { user, dbUser, isInTelegramContext } = useAppContext();
  const { cartLines, subtotal } = useFranchizeCartLines(slug, items);
  const { clear: clearCart } = useFranchizeCart(slug);
  const [isSubmitting, startSubmitTransition] = useTransition();
  // ── iter35: synchronous double-click guard ──
  // The previous guards (isSubmitting + submit fingerprint) only armed AFTER
  // an `await checkAvailabilityBeforeSubmit()` round-trip (~0.5–2s). Four
  // fast taps inside that window all passed both checks → 4 rentals created
  // by one renter. submitLockRef + submitPhase are set synchronously on the
  // very first tap, before ANY network call, and the button goes into a
  // spinner/disabled state in the same render cycle.
  const submitLockRef = useRef(false);
  const [submitPhase, setSubmitPhase] = useState<"idle" | "checking" | "sending">("idle");
  const releaseSubmitLock = () => {
    submitLockRef.current = false;
    setSubmitPhase("idle");
  };
  const [paymentRetryHint, setPaymentRetryHint] = useState<string | null>(null);
  // ── Deposit (залог) — boss 2026-09-29 ──
  // The security deposit is a SEPARATE money event from the rent and may be
  // collected on a different rail (doc-manual.ts gold reference: the /doc flow
  // asks «Где получен депозит?» with cash / Tinkoff / Sber / split options).
  // The web flow previously hard-coded "deposit always in cash" for card/sbp
  // payments and never showed the amount — both fixed here:
  //   - the amount comes from the SAME source the Item modal shows
  //     (price calculator → bike specs.deposit_rub),
  //   - the method defaults to the main payment rail ("Как и оплата") and can
  //     be overridden to cash or card per renter's preference.
  const [depositMethodChoice, setDepositMethodChoice] = useState<"same" | "cash" | "card" | "sbp" | "yandex_pay">("same");
  // ── ПЭП (простая электронная подпись, ст. 5–6 ФЗ-63) ──
  // The renter taps «Подписать договор (ПЭП)» at checkout; we forward
  // Telegram's initData (HMAC-signed by Telegram) with the order — the
  // server verifies it and embeds the ПЭП line into the contract (п. 12.3).
  const [pepInitData, setPepInitData] = useState<string | null>(null);
  const [pepUserOptedOut, setPepUserOptedOut] = useState(false);
  // FIX (2026-08-29, "docs sent without ПЭП"): ПЭП is now DEFAULT-ON. The
  // toggle used to be opt-in and renters never tapped it — every web order
  // went out with a blank handwritten-signature line (only the renter's
  // name), which the owner read as "ПЭП is broken". Submitting the order
  // already implies contract acceptance (signatureAccepted: true is sent
  // unconditionally), so signing with the verified Telegram identity is the
  // honest default; the card below still lets the renter opt OUT.
  useEffect(() => {
    if (pepInitData || pepUserOptedOut) return;
    try {
      const initData = (window as any).Telegram?.WebApp?.initData;
      if (typeof initData === "string" && initData.length >= 32) {
        setPepInitData(initData);
      }
    } catch {
      // no Telegram context — stays opt-in via the card
    }
  }, [isInTelegramContext, pepInitData, pepUserOptedOut]);
  const handlePepSignToggle = () => {
    if (pepInitData) {
      setPepInitData(null);
      setPepUserOptedOut(true);
      return;
    }
    try {
      const initData = (window as any).Telegram?.WebApp?.initData;
      if (typeof initData !== "string" || initData.length < 32) {
        toast.error("ПЭП-подпись доступна в Telegram — откройте приложение через бота.");
        return;
      }
      setPepInitData(initData);
      toast.success("Договор будет подписан вашей ПЭП (аккаунт Telegram) при отправке заказа.");
    } catch {
      toast.error("Не удалось получить данные Telegram для подписи.");
    }
  };
  const [isPromoValidating, setIsPromoValidating] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null);

  // iter18 (bonus-bonus): prominent post-submit success dialog. A renter
  // created THREE rentals in a row because the only confirmation was a
  // quickly-fading toast — she never noticed the contract was already in her
  // chat. The dialog is intentionally modal and has NO auto-dismiss: the
  // renter must tap the big ✕ to continue, so the success state is
  // impossible to miss and double-submitting is much less likely.
  const [successDialog, setSuccessDialog] = useState<{
    flowType: string;
    pepSigned: boolean;
  } | null>(null);
  const [promoMessage, setPromoMessage] = useState<{ tone: "success" | "error" | "info"; text: string } | null>(null);
  const [isReturningUser, setIsReturningUser] = useState(false);
  const [returningUserLastRental, setReturningUserLastRental] = useState<string | null>(null);
  // ── Pre-fill state with source tracking ──
  const [prefillData, setPrefillData] = useState<{
    hasData: boolean;
    source: "previous_rental" | "ocr" | "profile_prefill" | null;
    lastRentalDate?: string;
    fullName?: string;
    phone?: string;
    birthDate?: string;
    passportSeries?: string;
    passportNumber?: string;
    passportIssuedBy?: string;
    passportIssueDate?: string;
    registrationAddress?: string;
    licenseSeries?: string;
    licenseNumber?: string;
    licenseCategories?: string;
    licenseExpiryDate?: string;
    hasLicense?: boolean;
  } | null>(null);
  const [prefillBannerVisible, setPrefillBannerVisible] = useState(false);
  // True when the verified renter data was applied to the form automatically
  // (no tap required). The section header promises «при следующей аренде данные
  // подставятся автоматически» — previously only a question banner was shown and
  // the fields stayed empty unless the user tapped "Да, использовать", which
  // read as "docs are not pulled into the order page".
  const [prefillAutoApplied, setPrefillAutoApplied] = useState(false);
  const [fieldSources, setFieldSources] = useState<Record<string, "previous_rental" | "ocr" | "profile_prefill" | "manual">>({});
  const lastSubmitFingerprintRef = useRef<string | null>(null);
  const lastRecoveryFingerprintRef = useRef<string | null>(null);
  const recoveryDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // ── iter36: DRAFT persistence (crash/reload-safe order form) ──
  // Renters lost every typed passport/licence field when the page crashed
  // or the Telegram WebView reloaded. Every meaningful keystroke is now
  // mirrored into localStorage (debounced, best-effort) and restored on the
  // next mount. The draft is keyed by the crew SLUG (not orderId — a new
  // orderId is minted on every cart→order transition) and WINS over the
  // server-side prefill: the user's own half-typed passport is always
  // newer than anything stored in the DB.
  const [draftRestored, setDraftRestored] = useState(false);
  const draftRestoredRef = useRef(false);
  const draftSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestDraftRef = useRef<OrderDraftForm | null>(null);
  // ── Deposit rail choice rides the same crash-safe draft (reviewer R1):
  // the choice is NOT an RHF field, so watch() can't see it — it is mirrored
  // through this ref into the watch snapshot and persisted explicitly on
  // change (a WebView reload must not reset an explicit «Картой» silently).
  const depositChoiceRef = useRef<"same" | "cash" | "card" | "sbp" | "yandex_pay">(depositMethodChoice);
  const form = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    mode: "onChange",
    defaultValues: {
      recipient: "",
      phone: "",
      comment: "",
      vehicleMakeModel: "",
      vehicleYear: "",
      vehicleMileage: "",
      vehicleEngine: "",
      vehicleTransmission: "",
      vehicleSymptoms: "",
      rentalStartDate: "",
      birthDate: "",
      passportSeries: "",
      passportNumber: "",
      passportIssueDate: "",
      passportIssuedBy: "",
      registrationAddress: "",
      hasLicense: true,
      licenseSeries: "",
      licenseNumber: "",
      licenseCategories: "",
      licenseExpiryDate: "",
      promo: "",
      selectedExtras: [],
      payment: "card",
      deliveryMode: "pickup",
      consent: true,
    },
  });
  const {
    register,
    watch,
    setValue,
    setFocus,
    handleSubmit,
    formState: { errors, isValid },
  } = form;
  const recipient = watch("recipient") ?? "";
  const phone = watch("phone") ?? "";
  const comment = watch("comment") ?? "";
  const vehicleMakeModel = watch("vehicleMakeModel") ?? "";
  const vehicleYear = watch("vehicleYear") ?? "";
  const vehicleMileage = watch("vehicleMileage") ?? "";
  const vehicleEngine = watch("vehicleEngine") ?? "";
  const vehicleTransmission = watch("vehicleTransmission") ?? "";
  const vehicleSymptoms = watch("vehicleSymptoms") ?? "";
  const rentalStartDate = watch("rentalStartDate") ?? "";
  const promo = watch("promo") ?? "";
  const payment = watch("payment") as PaymentMethod;
  const deliveryMode = watch("deliveryMode");
  const selectedExtras = watch("selectedExtras") ?? EMPTY_SELECTED_EXTRAS;
  const consent = true; // Non-blocking, auto-checked
  // ── Passport + license watched fields ──
  const birthDate = watch("birthDate") ?? "";
  const passportSeries = watch("passportSeries") ?? "";
  const passportNumber = watch("passportNumber") ?? "";
  const passportIssueDate = watch("passportIssueDate") ?? "";
  const passportIssuedBy = watch("passportIssuedBy") ?? "";
  const registrationAddress = watch("registrationAddress") ?? "";
  const hasLicense = watch("hasLicense") ?? true;
  const licenseSeries = watch("licenseSeries") ?? "";
  const licenseNumber = watch("licenseNumber") ?? "";
  const licenseCategories = watch("licenseCategories") ?? "";
  const licenseExpiryDate = watch("licenseExpiryDate") ?? "";
  const T = useCrewTokens(crew.theme);
  const palette = useResolvedPalette(crew.theme);
  const surface = T.styles;
  const isAuto = T.isAuto;
  const accentMain = T.accent;
  const accentHover = T.accentHover;
  const borderSoft = T.borderSoft;
  const textSecondary = T.textMuted;
  const textPrimary = T.text;
  const textMuted = T.textMuted;
  const accentTextOn = T.accentContrast;
  const fieldStyle: React.CSSProperties = {
    borderColor: T.border,
    backgroundColor: T.bgElevated,
    color: T.text,
  };

  const isCartEmpty = cartLines.length === 0;
  // FIX (2026-08-27, "stuck at order stage"): flowType MUST be derived from the
  // per-line flow (line.flowType === "sale" — only set when the user actually
  // picked the BUY flow for that line), NOT from `line.saleAvailable`.
  // `saleAvailable` merely marks that the bike is ALSO listed for sale
  // (specs.sale === true) — renting a sale-listed bike used to flip the whole
  // order into flowType "sale", so the server skipped rental-row creation,
  // sent a "Новый заказ на покупку" notification and created a sale lead
  // without any rental link. flowType now follows the actual intent.
  const saleLinesCount = useMemo(() => cartLines.filter((line) => line.flowType === "sale").length, [cartLines]);
  const testdriveLinesCount = useMemo(() => cartLines.filter((line) => (line.options as any).action === "testdrive").length, [cartLines]);
  const serviceLinesCount = useMemo(() => cartLines.filter((line) => line.flowType === "service").length, [cartLines]);
  const flowType: "rental" | "sale" | "mixed" | "testdrive" | "service" = testdriveLinesCount > 0 && testdriveLinesCount === cartLines.length
    ? "testdrive"
    : serviceLinesCount > 0 && serviceLinesCount === cartLines.length
      ? "service"
      : saleLinesCount === 0
        ? "rental"
        : saleLinesCount === cartLines.length
          ? "sale"
          : "mixed";
  const flowLabel = flowType === "sale" ? "покупки" : flowType === "mixed" ? "аренды/покупки" : flowType === "testdrive" ? "тест-драйва" : flowType === "service" ? "сервиса" : "аренды";
  // ПЭП applies to rental contracts only — sale flow stays as is (user decision)
  const isPepApplicable = flowType === "rental" || flowType === "mixed";
  const catalogHref = `/franchize/${slug}`;
  const profileHref = isInTelegramContext
    ? `/franchize/${slug}/profile`
    : (getTelegramWebAppPageHref(`franchize/${slug}/profile`, crew.contacts.telegramBotUsername) || `/franchize/${slug}/profile`);
  const contactsHref = `/franchize/${slug}/contacts`;
  const telegramSupportHref = getTelegramHandleHref(crew.contacts.telegram);
  const telegramWebAppFallbackHref = getTelegramWebAppFallbackHref("franchize", slug, crew.contacts.telegramBotUsername);
  const [adaptiveTgFallbackHref, setAdaptiveTgFallbackHref] = useState(telegramWebAppFallbackHref);
  useEffect(() => {
    // After hydration, switch to device-aware href (desktop → web.telegram.org, mobile → t.me)
    setAdaptiveTgFallbackHref(getTelegramWebAppAdaptiveHref(`franchize/${slug}`, crew.contacts.telegramBotUsername));
  }, [slug, crew.contacts.telegramBotUsername]);
  // ── Hydration fix: `todayISO()` used to be called during render
  // (`min={todayISO()}` on the service visit date input). The server and the
  // client can disagree on "today" around midnight UTC → React hydration
  // mismatch → a recoverable error that in the Telegram WebView presents as
  // a broken page. Compute the min-date after mount instead.
  const [minVisitDate, setMinVisitDate] = useState("");
  useEffect(() => {
    setMinVisitDate(todayISO());
  }, []);
  const selectedExtraItems = useMemo(
    () => orderExtras.filter((extra) => selectedExtras.includes(extra.id)),
    [selectedExtras],
  );
  const extrasTotal = useMemo(
    () => selectedExtraItems.reduce((sum, extra) => sum + extra.amount, 0),
    [selectedExtraItems],
  );
  const baseOrderAmount = subtotal + extrasTotal;
  const promoDiscount = appliedPromo ? Math.min(appliedPromo.discountAmount, baseOrderAmount) : 0;
  const totalAmount = Math.max(0, baseOrderAmount - promoDiscount);
  // FIX: The rental period is now picked in the Item modal and lives
  // on the cart line options. We pull it out of the first cart line
  // that has a date set, instead of asking the user to re-pick it
  // here (which used to create "two sources of truth" and let the
  // dates drift apart if the user edited the cart).
  const firstLineWithDates = useMemo(
    () => cartLines.find((line) => line.options.rentStartDate && line.options.rentEndDate),
    [cartLines],
  );
  // 2026-09-11: a TESTDRIVE line carries only rentStartDate (no end — the
  // free 10-minute ride has no return window). Without this fallback the
  // testdrive slot never reached the checkout payload and the generated doc
  // kept the «по согласованию» placeholder.
  const firstTestdriveLineWithDate = useMemo(
    () => cartLines.find((line) => (line.options as any).action === "testdrive" && line.options.rentStartDate),
    [cartLines],
  );
  const resolvedStartDate = firstLineWithDates?.options.rentStartDate || firstTestdriveLineWithDate?.options.rentStartDate || "";
  const resolvedEndDate = firstLineWithDates?.options.rentEndDate || "";
  const resolvedStartTime = firstLineWithDates?.options.rentStartTime
    || firstTestdriveLineWithDate?.options.rentStartTime
    || "10:00";
  // 2026-10-04 (owner): a testdrive line carries rentEndTime = start + 10
  // minutes — let it flow into the checkout window instead of «10:00».
  const resolvedEndTime = firstLineWithDates?.options.rentEndTime
    || firstTestdriveLineWithDate?.options.rentEndTime
    || "10:00";
  const rentalPeriodDays = useMemo(
    () => (resolvedStartDate && resolvedEndDate ? durationDaysFromDateTime(resolvedStartDate, resolvedStartTime, resolvedEndDate, resolvedEndTime) : null),
    [resolvedStartDate, resolvedEndDate, resolvedStartTime, resolvedEndTime],
  );
  const rentalStartIsoTimestamp = useMemo(
    () => (resolvedStartDate ? isoDateTimeFromParts(resolvedStartDate, resolvedStartTime) : null),
    [resolvedStartDate, resolvedStartTime],
  );
  const rentalEndIsoTimestamp = useMemo(
    () => (resolvedEndDate ? isoDateTimeFromParts(resolvedEndDate, resolvedEndTime) : null),
    [resolvedEndDate, resolvedEndTime],
  );
  // `rentalEndDate` is kept as the local YYYY-MM-DD for downstream
  // code that expects it (submission payload, recovery snapshot).
  // For service flow, end date = start date (single visit date).
  const rentalEndDate = flowType === "service" ? rentalStartDate : resolvedEndDate;
  const requiresTelegram = false; // XTR payment removed
  const hasTelegramUser = Boolean(user?.id);
  const visiblePayments = payments; // Show all payments (XTR removed)

  // Auto-switch from XTR to card when not in Telegram context (XTR removed, kept for safety)
  useEffect(() => {
    if (payment === "telegram_xtr") {
      setValue("payment", "card", { shouldDirty: false, shouldValidate: true });
    }
  }, [payment, setValue]);
  const normalizedPromoInput = normalizePromoCode(promo);
  const hasUnvalidatedPromo = normalizedPromoInput.length > 0 && appliedPromo?.code !== normalizedPromoInput;
  // ── Testdrive doc rule (2026-09-11) ──
  // The bot /testdrive reference accepts passport OR driver's license (or
  // both). A rental contract needs both; a testdrive doc must be generatable
  // with AT LEAST ONE of them — enforce it here so the doc never leaves
  // without any identity block.
  const isTestdriveFlowType = flowType === "testdrive";
  const hasTdPassport = passportSeries.trim().length > 0 && passportNumber.trim().length > 0;
  const hasTdLicense = hasLicense && licenseSeries.trim().length > 0 && licenseNumber.trim().length > 0;
  const testdriveDocsOk = !isTestdriveFlowType || hasTdPassport || hasTdLicense;
  const canSubmit = !isCartEmpty && !hasUnvalidatedPromo && recipient.trim().length > 1 && phone.trim().length > 5 && testdriveDocsOk;
  const isServiceFlowType = flowType === "service";
  const checkoutMilestones = useMemo(
    () => {
      const milestones = [
        { id: "cart", label: isServiceFlowType ? "Услуга выбрана" : "Байк выбран", done: !isCartEmpty },
        { id: "contact", label: "Контакт заполнен", done: recipient.trim().length > 1 && phone.trim().length > 5 },
      ];
      if (isTestdriveFlowType) {
        // Testdrive has no rental window — the doc needs an ID instead.
        milestones.push({ id: "docs", label: "Паспорт или ВУ указаны", done: hasTdPassport || hasTdLicense });
      } else {
        milestones.push({ id: "dates", label: isServiceFlowType ? "Дата визита выбрана" : `Период ${flowLabel} выбран`, done: Boolean(rentalStartDate) });
      }
      return milestones;
    },
    [flowLabel, hasTdLicense, hasTdPassport, isCartEmpty, isTestdriveFlowType, phone, recipient, rentalStartDate, isServiceFlowType],
  );
  const completedMilestones = checkoutMilestones.filter((step) => step.done).length;
  const readinessPercent = Math.round((completedMilestones / checkoutMilestones.length) * 100);
  const checkoutBlockers = useMemo(
    () => {
      const blockers = [
        { id: "cart", label: isServiceFlowType ? "Добавьте услуги в корзину" : "Добавьте хотя бы один байк в корзину", active: isCartEmpty },
        { id: "recipient", label: "Укажите имя получателя", active: recipient.trim().length <= 1 },
        { id: "phone", label: "Добавьте контактный номер", active: phone.trim().length <= 5 },
      ];
      if (isTestdriveFlowType) {
        // No dates for testdrive — the doc needs passport OR license instead.
        blockers.push({ id: "docs", label: "Заполните паспорт или водительское удостоверение", active: !(hasTdPassport || hasTdLicense) });
      } else {
        blockers.push({ id: "dates", label: isServiceFlowType ? "Выберите желаемую дату визита" : `Выберите период ${flowLabel}`, active: !rentalStartDate });
      }
      blockers.push({ id: "promo", label: "Примените введённый промокод или очистите поле", active: hasUnvalidatedPromo });
      return blockers.filter((item) => item.active);
    },
    [flowLabel, hasTdLicense, hasTdPassport, hasUnvalidatedPromo, isCartEmpty, isTestdriveFlowType, phone, recipient, rentalStartDate, isServiceFlowType],
  );
  const nextAction = checkoutBlockers[0];
  // iter36 hardening: reservationHold comes from the crew config — a legacy/
  // half-migrated crew could arrive without the block (or without some of
  // its fields), and the previous direct `.amountRub` access turned that
  // data drift into a full-page crash. Every access now degrades to a sane
  // default instead of throwing during render.
  const holdAmountRub = Number(crew.reservationHold?.amountRub) || 0;
  const holdPercent = Number(crew.reservationHold?.percent) || 0;
  const holdDepositAmount = holdPercent
    ? Math.max(1, Math.ceil(totalAmount * (holdPercent / 100)))
    : holdAmountRub;
  const holdPaymentAmountRub = holdPercent ? holdDepositAmount : holdAmountRub;
  const holdCtaLabel = holdPercent
    ? `Забронировать за ${holdPercent}%`
    : crew.reservationHold?.label || "Подтвердить заказ";
  const pickupAddress = crew.reservationHold?.pickupAddress || crew.contacts?.address || "адрес выдачи подтвердит оператор";
  const configuredRequiredDocs = crew.reservationHold?.requiredDocs;
  const requiredDocs = configuredRequiredDocs && configuredRequiredDocs.length > 0
    ? configuredRequiredDocs
    : ["Паспорт", "Водительское удостоверение", "Электронная подпись договора"];

  // ── Deposit (залог) amount — boss 2026-09-29 ──
  // SECURITY deposit (returned after the ride), NOT the reservation hold
  // (holdDepositAmount above is the booking prepayment — different things).
  // Pure helper (lib/deposit-rail.ts) mirrors the Item modal's «Залог: N ₽»
  // source and is unit-tested (tests/franchize/deposit-rail.spec.ts).
  const expectedSecurityDeposit = useMemo(
    () => expectedSecurityDepositFromLines(cartLines, flowType),
    [cartLines, flowType]);
  // Resolved deposit rail: explicit renter choice wins; otherwise the deposit
  // follows the main payment method (XTR can't hold a deposit → cash).
  const resolvedDepositMethod: "cash" | "card" | "sbp" | "yandex_pay" = resolveDepositRail(
    depositMethodChoice,
    payment,
  );
  const depositMethodLabel = DEPOSIT_METHOD_CHOICE_LABELS[resolvedDepositMethod];
  // Reviewer R1: «Как и оплата» alone is opaque (СБП main was invisible) —
  // always name the resolved rail next to the default marker.
  const depositResolvedHint = depositMethodChoice === "same"
    ? `как и оплата — ${depositMethodLabel}`
    : depositMethodLabel;

  const submitPayload = useMemo<CheckoutPayload>(
    () => ({
      orderId,
      recipient: recipient.trim(),
      phone: phone.trim(),
      time: comment.trim() || "по согласованию",
      comment: [
        comment.trim(),
        isServiceFlowType && slug === "technoliga" ? [
          "Данные автомобиля:",
          vehicleMakeModel ? "Марка и модель: " + vehicleMakeModel : "",
          vehicleYear ? "Год выпуска: " + vehicleYear : "",
          vehicleMileage ? "Пробег: " + vehicleMileage : "",
          vehicleEngine ? "Двигатель: " + vehicleEngine : "",
          vehicleTransmission ? "Трансмиссия: " + vehicleTransmission : "",
          vehicleSymptoms ? "Что беспокоит: " + vehicleSymptoms : "",
        ].filter(Boolean).join("\n") : "",
        appliedPromo ? "Промокод " + appliedPromo.code + ": " + appliedPromo.description : "",
      ].filter(Boolean).join("\n\n"),
      rentalStartDate: rentalStartDate || resolvedStartDate || undefined,
      rentalEndDate: rentalEndDate || resolvedEndDate || undefined,
      // ── Personal data for contract generation ──
      birthDate: birthDate.trim() || undefined,
      passportSeries: passportSeries.trim() || undefined,
      passportNumber: passportNumber.trim() || undefined,
      passportIssueDate: passportIssueDate.trim() || undefined,
      passportIssuedBy: passportIssuedBy.trim() || undefined,
      registrationAddress: registrationAddress.trim() || undefined,
      hasLicense,
      licenseSeries: hasLicense ? (licenseSeries.trim() || undefined) : undefined,
      licenseNumber: hasLicense ? (licenseNumber.trim() || undefined) : undefined,
      licenseCategories: hasLicense ? (licenseCategories.trim() || undefined) : undefined,
      licenseExpiryDate: hasLicense ? (licenseExpiryDate.trim() || undefined) : undefined,
      signatureName: recipient.trim() || undefined,
      signatureAccepted: true,
      signatureFingerprint: user?.id ? `tg:${user.id}` : "manual-sign",
      payment,
      delivery: deliveryMode,
      extras: selectedExtraItems.map((extra) => ({ id: extra.id, label: extra.label, amount: extra.amount })),
      extrasTotal,
      promoCode: appliedPromo?.code,
      promoTitle: appliedPromo?.title,
      promoDiscount,
      totalAmount,
      cartLines: cartLines.map((line) => ({
        lineId: line.lineId,
        itemId: line.itemId,
        qty: line.qty,
        pricePerDay: line.pricePerDay,
        lineTotal: line.lineTotal,
        options: line.options,
      })),
      depositAmount: holdDepositAmount,
      // ── Deposit rail (boss 2026-09-29): renter-chosen method for the
      // security deposit — defaults to the main payment, overridable. The
      // server uses it for payment_split + rentals.deposit_method.
      depositMethod: expectedSecurityDeposit > 0 ? resolvedDepositMethod : undefined,
      checkoutBlockers: checkoutBlockers.map((blocker) => ({ id: blocker.id, label: blocker.label })),
      pickupAddress,
      requiredDocs,
      flowType,
    }),
    [appliedPromo, birthDate, cartLines, checkoutBlockers, comment, deliveryMode, expectedSecurityDeposit, extrasTotal, flowType, hasLicense, holdDepositAmount, isServiceFlowType, licenseCategories, licenseExpiryDate, licenseNumber, licenseSeries, orderId, passportIssuedBy, passportIssueDate, passportNumber, passportSeries, payment, phone, pickupAddress, promoDiscount, recipient, registrationAddress, rentalEndDate, rentalStartDate, requiredDocs, resolvedDepositMethod, selectedExtraItems, slug, totalAmount, user?.id, vehicleEngine, vehicleMakeModel, vehicleMileage, vehicleSymptoms, vehicleTransmission, vehicleYear],
  );

  const recoveryDepositAmount = flowType === "sale" ? Math.round(totalAmount * 0.1) : holdDepositAmount;

  const buildRecoverySnapshot = (stage: "checkout_started" | "payment_failed") => ({
    slug,
    orderId,
    stage,
    route: typeof window === "undefined" ? `/franchize/${slug}/order/${orderId}` : window.location.pathname,
    bikeIds: submitPayload.cartLines.map((line) => line.itemId).filter(Boolean),
    dates: {
      start: submitPayload.rentalStartDate,
      end: submitPayload.rentalEndDate,
      preferredTime: submitPayload.time,
    },
    contact: {
      phone: submitPayload.phone,
      telegramUserId: user?.id ? String(user.id) : undefined,
      telegramPresent: hasTelegramUser,
      recipient: submitPayload.recipient,
    },
    readinessPercent,
    blockers: checkoutBlockers.map((blocker) => ({ id: blocker.id, label: blocker.label })),
    totalAmount,
    depositAmount: recoveryDepositAmount,
    payment,
    flowType,
  });

  const sendRecoverySnapshot = (stage: "checkout_started" | "payment_failed", options?: { force?: boolean }) => {
    if (isCartEmpty || submitPayload.cartLines.length === 0) return;
    const meaningful = stage === "payment_failed" || phone.trim().length > 5 || (isServiceFlowType ? readinessPercent >= 50 : Boolean(rentalStartDate)) || readinessPercent >= 67;
    if (!meaningful) return;

    const snapshot = buildRecoverySnapshot(stage);
    const fingerprint = JSON.stringify({
      stage,
      bikeIds: snapshot.bikeIds,
      start: snapshot.dates.start,
      end: snapshot.dates.end,
      phone: snapshot.contact.phone.trim(),
      phonePresent: snapshot.contact.phone.trim().length > 5,
      telegramPresent: snapshot.contact.telegramPresent,
      payment: snapshot.payment,
      readinessBucket: Math.floor(snapshot.readinessPercent / 10),
      blocker: snapshot.blockers[0]?.id ?? "ready",
      totalAmount: snapshot.totalAmount,
    });

    if (!options?.force && lastRecoveryFingerprintRef.current === fingerprint) return;
    lastRecoveryFingerprintRef.current = fingerprint;

    void recordFranchizeCheckoutRecoverySnapshot(snapshot).catch(() => {
      // Best-effort lead recovery telemetry must never block checkout typing or payment submission.
    });
  };

  const isCheckoutBusy = submitPhase !== "idle" || isSubmitting;
  const submitLabel = submitPhase === "checking"
    ? "Проверяем доступность..."
    : submitPhase === "sending" || isSubmitting
      ? "Отправляем заказ..."
      : "Подтвердить заказ";

  const cartEmptyMsg = flowType === "service"
    ? "Добавьте хотя бы одну услугу в корзину, чтобы перейти к оформлению."
    : `Добавьте хотя бы один байк в корзину, чтобы перейти к подтверждению ${flowLabel}.`;
  const submitHint = isCheckoutBusy
    ? "Проверяем данные и отправляем заказ. Обычно это занимает несколько секунд."
    : isCartEmpty
      ? cartEmptyMsg
      : hasUnvalidatedPromo
        ? "Промокод введён, но ещё не применён. Нажмите «Применить» или очистите поле."
        : appliedPromo
          ? `Промокод ${appliedPromo.code} применён: ${appliedPromo.description}.`
          : "Проверьте контакты и подтверждайте заказ.";

  // ── iter36: RESTORE the locally saved draft BEFORE any server prefill ──
  // Declared before the prefill effects ON PURPOSE: mount effects run in
  // order, so the draft lands in the form first, and the prefill effects
  // below then see draftRestoredRef and back off. localStorage is
  // synchronous → the draft is applied before the user can see/typed
  // anything.
  useEffect(() => {
    const draft = loadOrderDraft(typeof window === "undefined" ? null : window.localStorage, slug);
    if (!draft) return;
    draftRestoredRef.current = true;
    if (draft.recipient) setValue("recipient", draft.recipient, { shouldDirty: true, shouldValidate: false });
    if (draft.phone) setValue("phone", draft.phone, { shouldDirty: true, shouldValidate: false });
    if (draft.comment) setValue("comment", draft.comment, { shouldDirty: true, shouldValidate: false });
    if (draft.vehicleMakeModel) setValue("vehicleMakeModel", draft.vehicleMakeModel, { shouldDirty: true, shouldValidate: false });
    if (draft.vehicleYear) setValue("vehicleYear", draft.vehicleYear, { shouldDirty: true, shouldValidate: false });
    if (draft.vehicleMileage) setValue("vehicleMileage", draft.vehicleMileage, { shouldDirty: true, shouldValidate: false });
    if (draft.vehicleEngine) setValue("vehicleEngine", draft.vehicleEngine, { shouldDirty: true, shouldValidate: false });
    if (draft.vehicleTransmission) setValue("vehicleTransmission", draft.vehicleTransmission, { shouldDirty: true, shouldValidate: false });
    if (draft.vehicleSymptoms) setValue("vehicleSymptoms", draft.vehicleSymptoms, { shouldDirty: true, shouldValidate: false });
    if (draft.birthDate) setValue("birthDate", draft.birthDate, { shouldDirty: true, shouldValidate: false });
    if (draft.passportSeries) setValue("passportSeries", draft.passportSeries, { shouldDirty: true, shouldValidate: false });
    if (draft.passportNumber) setValue("passportNumber", draft.passportNumber, { shouldDirty: true, shouldValidate: false });
    if (draft.passportIssueDate) setValue("passportIssueDate", draft.passportIssueDate, { shouldDirty: true, shouldValidate: false });
    if (draft.passportIssuedBy) setValue("passportIssuedBy", draft.passportIssuedBy, { shouldDirty: true, shouldValidate: false });
    if (draft.registrationAddress) setValue("registrationAddress", draft.registrationAddress, { shouldDirty: true, shouldValidate: false });
    setValue("hasLicense", draft.hasLicense, { shouldDirty: true, shouldValidate: false });
    if (draft.licenseSeries) setValue("licenseSeries", draft.licenseSeries, { shouldDirty: true, shouldValidate: false });
    if (draft.licenseNumber) setValue("licenseNumber", draft.licenseNumber, { shouldDirty: true, shouldValidate: false });
    if (draft.licenseCategories) setValue("licenseCategories", draft.licenseCategories, { shouldDirty: true, shouldValidate: false });
    if (draft.licenseExpiryDate) setValue("licenseExpiryDate", draft.licenseExpiryDate, { shouldDirty: true, shouldValidate: false });
    setValue("payment", draft.payment, { shouldDirty: true, shouldValidate: false });
    if (draft.depositMethodChoice !== "same") setDepositMethodChoice(draft.depositMethodChoice);
    setValue("deliveryMode", draft.deliveryMode, { shouldDirty: true, shouldValidate: false });
    if (draft.selectedExtras.length > 0) setValue("selectedExtras", draft.selectedExtras, { shouldDirty: true, shouldValidate: false });
    if (draft.promo) setValue("promo", draft.promo, { shouldDirty: true, shouldValidate: false });
    setDraftRestored(true);
  }, [slug, setValue]);

  // ── iter36: MIRROR every meaningful keystroke into localStorage ──
  // Debounced 400ms + a `pagehide` flush: a crash / WebView reload loses at
  // most the very last keystroke. An all-empty draft is REMOVED instead of
  // written, so the explicit «Очистить и ввести заново» flow also resets the
  // storage. Best-effort by design — storage must never block typing.
  useEffect(() => {
    if (typeof window === "undefined") return;

    const flushDraft = () => {
      const snapshot = latestDraftRef.current;
      if (!snapshot) return;
      if (isOrderDraftMeaningful(snapshot)) {
        saveOrderDraft(
          window.localStorage,
          buildOrderDraft(snapshot, {
            slug,
            orderId,
            tgUserId: user?.id ? String(user.id) : undefined,
          }),
        );
      } else {
        clearOrderDraft(window.localStorage, slug);
      }
    };

    // FIX (2026-10-19, "error boundary on the order form"): RHF v7's
    // watch(callback) returns a SUBSCRIPTION OBJECT ({ unsubscribe }), not a
    // bare function. Calling it directly in the cleanup threw
    // `TypeError: unsubscribe is not a function` whenever the effect was
    // destroyed (user hydration flips user?.id, StrictMode remount, unmount)
    // — the throw bubbled to the error boundary and killed the whole form.
    const watchSubscription = watch((values) => {
      const snapshot: OrderDraftForm = {
        recipient: (values.recipient ?? "").trim(),
        phone: (values.phone ?? "").trim(),
        comment: (values.comment ?? "").trim(),
        vehicleMakeModel: (values.vehicleMakeModel ?? "").trim(),
        vehicleYear: (values.vehicleYear ?? "").trim(),
        vehicleMileage: (values.vehicleMileage ?? "").trim(),
        vehicleEngine: (values.vehicleEngine ?? "").trim(),
        vehicleTransmission: (values.vehicleTransmission ?? "").trim(),
        vehicleSymptoms: (values.vehicleSymptoms ?? "").trim(),
        birthDate: (values.birthDate ?? "").trim(),
        passportSeries: (values.passportSeries ?? "").trim(),
        passportNumber: (values.passportNumber ?? "").trim(),
        passportIssueDate: (values.passportIssueDate ?? "").trim(),
        passportIssuedBy: (values.passportIssuedBy ?? "").trim(),
        registrationAddress: (values.registrationAddress ?? "").trim(),
        hasLicense: values.hasLicense === undefined ? true : Boolean(values.hasLicense),
        licenseSeries: (values.licenseSeries ?? "").trim(),
        licenseNumber: (values.licenseNumber ?? "").trim(),
        licenseCategories: (values.licenseCategories ?? "").trim(),
        licenseExpiryDate: (values.licenseExpiryDate ?? "").trim(),
        payment: ((values.payment as OrderDraftPayment) || "card"),
        depositMethodChoice: depositChoiceRef.current,
        deliveryMode: values.deliveryMode === "delivery" ? "delivery" : "pickup",
        selectedExtras: Array.isArray(values.selectedExtras) ? values.selectedExtras : [],
        promo: (values.promo ?? "").trim(),
      };
      latestDraftRef.current = snapshot;
      if (draftSaveTimerRef.current) clearTimeout(draftSaveTimerRef.current);
      draftSaveTimerRef.current = setTimeout(flushDraft, 400);
    });

    const handlePageHide = () => {
      if (draftSaveTimerRef.current) {
        clearTimeout(draftSaveTimerRef.current);
        draftSaveTimerRef.current = null;
      }
      flushDraft();
    };
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      watchSubscription.unsubscribe();
      window.removeEventListener("pagehide", handlePageHide);
      if (draftSaveTimerRef.current) {
        clearTimeout(draftSaveTimerRef.current);
        draftSaveTimerRef.current = null;
      }
    };
  }, [watch, slug, orderId, user?.id]);

  // ── Deposit choice → draft (immediate, not waiting for the next keystroke)
  useEffect(() => {
    depositChoiceRef.current = depositMethodChoice;
    if (typeof window === "undefined") return;
    const snapshot = latestDraftRef.current;
    if (!snapshot) return; // nothing typed yet — the choice alone isn't a draft
    const withChoice: OrderDraftForm = { ...snapshot, depositMethodChoice };
    latestDraftRef.current = withChoice;
    if (isOrderDraftMeaningful(withChoice)) {
      saveOrderDraft(
        window.localStorage,
        buildOrderDraft(withChoice, {
          slug,
          orderId,
          tgUserId: user?.id ? String(user.id) : undefined,
        }),
      );
    } else {
      clearOrderDraft(window.localStorage, slug);
    }
  }, [depositMethodChoice, slug, orderId, user?.id]);

  useEffect(() => {
    const loadPrefill = async () => {
      // A restored local draft is NEWER than any server-side prefill —
      // never clobber the renter's half-typed data with stored values.
      if (draftRestoredRef.current) return;
      if (!dbUser?.user_id) return;
      try {
      const res = await getFranchizeFormPrefillAction({ userId: dbUser.user_id, slug });
      if (!res.success || !res.data) return;
      setValue("recipient", res.data.fullName || "");
      setValue("phone", res.data.phone || "");
      // preferredTime has no dedicated form field — merge into comment
      // so the operator still sees the customer's preferred time.
      const prefillComment = res.data.comment || "";
      const prefillTime = res.data.preferredTime || "";
      setValue("comment", prefillComment || prefillTime);
      setValue("deliveryMode", res.data.deliveryMode || "pickup");
      } catch {
        // iter36: a failed server action used to surface as an unhandled
        // rejection. Prefill is a nice-to-have — the renter just types data
        // manually, the page must stay alive.
      }
    };
    void loadPrefill();
  }, [dbUser?.user_id, setValue, slug]);

  // Load rental secrets for returning users (WOW effect + signature prefill)
  useEffect(() => {
    const loadRentalSecrets = async () => {
      // Draft wins (see the restore effect above) — skip the whole chain.
      if (draftRestoredRef.current) return;
      if (!dbUser?.user_id) return;
      try {

      // 1. Check for previous rentals (WOW effect)
      const res = await getFranchizeUserRentalSecretsAction({ userId: dbUser.user_id, slug });
      if (res.success && res.data?.hasPreviousRentals) {
        setIsReturningUser(true);
        setReturningUserLastRental(res.data.lastRentalDate ?? null);

        // Pre-fill form fields with saved rental secrets
        const { fullName, phone } = res.data.savedData || {};
        if (fullName) {
          setValue("recipient", fullName, { shouldDirty: false, shouldValidate: false });
        }
        if (phone) setValue("phone", phone, { shouldDirty: false, shouldValidate: false });
      }

      // 2. Load full rental docs prefill (passport, license, etc.)
      const docsRes = await getRentalDocsPrefillAction({ userId: dbUser.user_id, slug });
      
      // 3. Load latest rental data with per-field source tracking
      const latestRes = await getLatestRentalDataWithSource({ userId: dbUser.user_id, slug });

      if (docsRes.success && docsRes.data) {
        const d = docsRes.data;

        // Check if we have verified data from profile
        const hasVerifiedProfileData = d.hasVerifiedData && (
          d.passportSeries || d.passportNumber || d.licenseSeries || d.licenseNumber
        );

        if (hasVerifiedProfileData) {
          const appliedData = {
            hasData: true as const,
            source: d.verificationStatus === "verified" ? "previous_rental" as const : "profile_prefill" as const,
            lastRentalDate: res.data?.lastRentalDate,
            fullName: d.fullName,
            phone: d.phone,
            birthDate: d.birthDate,
            passportSeries: d.passportSeries,
            passportNumber: d.passportNumber,
            passportIssuedBy: d.passportIssuedBy,
            passportIssueDate: d.passportIssueDate,
            registrationAddress: d.registrationAddress,
            licenseSeries: d.licenseSeries,
            licenseNumber: d.licenseNumber,
            licenseCategories: d.licenseCategories,
            licenseExpiryDate: d.licenseExpiryDate,
            hasLicense: Boolean(d.licenseSeries || d.licenseNumber),
          };
          // Store prefill data (banner + field sources) …
          setPrefillData(appliedData);
          setPrefillBannerVisible(true);
          // … and AUTO-APPLY it right away. Verified data (operator-checked
          // during a previous rental or via photo OCR verification) belongs in
          // the form without an extra tap — the user still reviews everything
          // before submitting the order.
          setPrefillAutoApplied(true);
          const source = appliedData.source;
          const newSources: Record<string, "previous_rental" | "ocr" | "profile_prefill" | "manual"> = {};
          if (appliedData.fullName) {
            setValue("recipient", appliedData.fullName, { shouldDirty: true, shouldValidate: true });
            newSources.recipient = source;
          }
          if (appliedData.phone) {
            setValue("phone", appliedData.phone, { shouldDirty: true, shouldValidate: true });
            newSources.phone = source;
          }
          if (appliedData.birthDate) {
            setValue("birthDate", appliedData.birthDate, { shouldDirty: true, shouldValidate: true });
            newSources.birthDate = source;
          }
          if (appliedData.passportSeries) {
            setValue("passportSeries", appliedData.passportSeries, { shouldDirty: true, shouldValidate: true });
            newSources.passportSeries = source;
          }
          if (appliedData.passportNumber) {
            setValue("passportNumber", appliedData.passportNumber, { shouldDirty: true, shouldValidate: true });
            newSources.passportNumber = source;
          }
          if (appliedData.passportIssuedBy) {
            setValue("passportIssuedBy", appliedData.passportIssuedBy, { shouldDirty: true, shouldValidate: true });
            newSources.passportIssuedBy = source;
          }
          if (appliedData.passportIssueDate) {
            setValue("passportIssueDate", appliedData.passportIssueDate, { shouldDirty: true, shouldValidate: true });
            newSources.passportIssueDate = source;
          }
          if (appliedData.registrationAddress) {
            setValue("registrationAddress", appliedData.registrationAddress, { shouldDirty: true, shouldValidate: true });
            newSources.registrationAddress = source;
          }
          if (appliedData.licenseSeries) {
            setValue("hasLicense", true, { shouldDirty: true, shouldValidate: true });
            setValue("licenseSeries", appliedData.licenseSeries, { shouldDirty: true, shouldValidate: true });
            newSources.licenseSeries = source;
          }
          if (appliedData.licenseNumber) {
            setValue("licenseNumber", appliedData.licenseNumber, { shouldDirty: true, shouldValidate: true });
            newSources.licenseNumber = source;
          }
          if (appliedData.licenseCategories) {
            setValue("licenseCategories", appliedData.licenseCategories, { shouldDirty: true, shouldValidate: true });
            newSources.licenseCategories = source;
          }
          if (appliedData.licenseExpiryDate) {
            setValue("licenseExpiryDate", appliedData.licenseExpiryDate, { shouldDirty: true, shouldValidate: true });
            newSources.licenseExpiryDate = source;
          }
          setFieldSources(newSources);
        } else if (latestRes.success && latestRes.data?.hasData) {
          // Fallback to latest rental data with source tracking
          const latest = latestRes.data;
          setPrefillData({
            hasData: true,
            source: latest.source,
            lastRentalDate: latest.lastRentalDate,
            fullName: latest.fullName,
            phone: latest.phone,
            birthDate: latest.birthDate,
            passportSeries: latest.passportSeries,
            passportNumber: latest.passportNumber,
            passportIssuedBy: latest.passportIssuedBy,
            passportIssueDate: latest.passportIssueDate,
            registrationAddress: latest.registrationAddress,
            licenseSeries: latest.licenseSeries,
            licenseNumber: latest.licenseNumber,
            licenseCategories: latest.licenseCategories,
            licenseExpiryDate: latest.licenseExpiryDate,
            hasLicense: latest.hasLicense,
          });
          setPrefillBannerVisible(true);
        } else {
          // No verified data, do basic auto-fill for recipient/phone only
          if (d.fullName && !recipient) {
            setValue("recipient", d.fullName, { shouldDirty: false, shouldValidate: false });
          }
          if (d.phone) setValue("phone", d.phone, { shouldDirty: false, shouldValidate: false });
        }
      } else if (latestRes.success && latestRes.data?.hasData) {
        // If docsRes failed but latestRes succeeded, use latest data
        const latest = latestRes.data;
        setPrefillData({
          hasData: true,
          source: latest.source,
          lastRentalDate: latest.lastRentalDate,
          fullName: latest.fullName,
          phone: latest.phone,
          birthDate: latest.birthDate,
          passportSeries: latest.passportSeries,
          passportNumber: latest.passportNumber,
          passportIssuedBy: latest.passportIssuedBy,
          passportIssueDate: latest.passportIssueDate,
          registrationAddress: latest.registrationAddress,
          licenseSeries: latest.licenseSeries,
          licenseNumber: latest.licenseNumber,
          licenseCategories: latest.licenseCategories,
          licenseExpiryDate: latest.licenseExpiryDate,
          hasLicense: latest.hasLicense,
        });
        setPrefillBannerVisible(true);
      }
      } catch {
        // iter36: prefill chain failing (network/server hiccup) must not
        // produce unhandled rejections — the renter keeps typing manually.
      }
    };
    void loadRentalSecrets();
  }, [dbUser?.user_id, setValue, slug]);

  // ── PHONE-based returning-renter prefill (iter8) ─────────────────────────
  // Watches the phone field; when the renter has typed ≥10 digits and the
  // chat_id-keyed prefill chain found NOTHING (unclaimed QR secret from a
  // previous /doc rental — the Наумов case), look the crew's verified secrets
  // up by phone and offer the same "мы нашли ваши данные" banner.
  const phoneLookupDoneRef = useRef(false);
  useEffect(() => {
    if (!dbUser?.user_id || phoneLookupDoneRef.current) return;
    if (draftRestoredRef.current) return; // draft wins — don't resurrect prefill
    if (prefillData?.hasData) return; // chat_id prefill already kicked in
    const digits = (phone || "").replace(/\D/g, "");
    if (digits.length < 10) return;

    const timer = setTimeout(async () => {
      try {
        const res = await getRentalDocsPrefillByPhoneAction({ userId: dbUser.user_id, slug, phone });
        if (!res.success || !res.data) return;
        const d = res.data;
        if (!d.passportSeries && !d.passportNumber && !d.fullName) return;
        phoneLookupDoneRef.current = true;
        setPrefillData({
          hasData: true,
          source: "previous_rental",
          lastRentalDate: d.lastRentalDate,
          fullName: d.fullName,
          phone: d.phone,
          birthDate: d.birthDate,
          passportSeries: d.passportSeries,
          passportNumber: d.passportNumber,
          passportIssuedBy: d.passportIssuedBy,
          passportIssueDate: d.passportIssueDate,
          registrationAddress: d.registrationAddress,
          licenseSeries: d.licenseSeries,
          licenseNumber: d.licenseNumber,
          licenseCategories: d.licenseCategories,
          licenseExpiryDate: d.licenseExpiryDate,
          hasLicense: Boolean(d.licenseSeries || d.licenseNumber),
        });
        setPrefillBannerVisible(true);
      } catch {
        // Non-fatal: silent catch — the user simply types his data manually.
      }
    }, 700); // debounce while typing
    return () => clearTimeout(timer);
  }, [dbUser?.user_id, phone, slug, prefillData?.hasData]);

  // Prefill the form's rentalStartDate from the cart (read-only echo
  // back to the user). The dates are owned by the cart line now — this
  // page just mirrors them.
  useEffect(() => {
    if (resolvedStartDate && rentalStartDate !== resolvedStartDate) {
      setValue("rentalStartDate", resolvedStartDate, { shouldDirty: false, shouldValidate: false });
    }
  }, [resolvedStartDate, rentalStartDate, setValue]);

  // ── FIX (2026-10-19, "error boundary on the order form"): TDZ regression ──
  // The promo auto-revalidate effect below lists applyPromoByCode in its dep
  // array, and a dep array is EVALUATED DURING RENDER. With the callback
  // declared further down the file, that evaluation hit the temporal dead
  // zone → `ReferenceError: Cannot access 'applyPromoByCode' before
  // initialization` on EVERY render (minified in prod to the cryptic
  // «Cannot access 'sh' before initialization» the boss saw in the error
  // boundary). The declaration now lives above its first reference.
  const applyPromoByCode = useCallback(
    // silent = авто-ревалидация при изменении состава заказа (B1/B2 review,
    // boss round 2): обновляем сумму без тостов — юзер видит свежую скидку
    // в итогах; ошибки по-прежнему показываем. Явный ввод — с тостами.
    async (rawCode: string, opts?: { silent?: boolean }) => {
      const silent = opts?.silent === true;
      const requestedCode = normalizePromoCode(rawCode);
      setIsPromoValidating(true);

      try {
        const result = await validateFranchizePromoCode({ slug, code: rawCode, baseAmount: baseOrderAmount });
        if (!result.success) {
          setAppliedPromo(null);
          setPromoMessage({ tone: "error", text: result.error });
          if (!silent) toast.error(result.error);
          return;
        }

        if (result.code !== requestedCode) {
          setPromoMessage({ tone: "info", text: "Поле промокода изменилось во время проверки — примените актуальный код ещё раз." });
          return;
        }

        const promoResult: AppliedPromo = {
          code: result.code,
          title: result.title,
          discountAmount: result.discountAmount,
          description: result.description,
          baseAmount: baseOrderAmount,
        };
        setAppliedPromo(promoResult);
        if (silent) {
          // тихий ре-апплай: только строка-статус, без тостов (анти-спам)
          setPromoMessage({ tone: "success", text: `${result.code} пересчитан под новый состав заказа.` });
          return;
        }
        setPromoMessage({
          tone: "success",
          text: result.discountAmount > 0
            ? `${result.code} применён: −${result.discountAmount.toLocaleString("ru-RU")} ₽ (${result.description}).`
            : `${result.code} проверен: ${result.description}.`,
        });
        toast.success(result.discountAmount > 0 ? "Промокод применён к заказу." : "Промокод проверен и закреплён за заказом.");
      } catch {
        const error = "Не удалось проверить промокод. Попробуйте ещё раз.";
        setAppliedPromo(null);
        setPromoMessage({ tone: "error", text: error });
        if (!silent) toast.error(error);
      } finally {
        setIsPromoValidating(false);
      }
    },
    [baseOrderAmount, slug],
  );

  useEffect(() => {
    if (!appliedPromo) return;
    if (normalizePromoCode(promo) !== appliedPromo.code) {
      setAppliedPromo(null);
      setPromoMessage(promo.trim() ? { tone: "info", text: "Промокод изменён — примените новый код перед отправкой." } : null);
      return;
    }
    if (appliedPromo.baseAmount !== baseOrderAmount) {
      // B1/B2 review (2026-10-11): состав заказа изменился — НЕ выбрасываем
      // промокод, а автоматически ревалидируем его против новой суммы (тот
      // же серверный валидатор, БЕЗ тостов — см. silent).
      // Так скидка в checkout всегда совпадает с resolveFranchizeCheckoutTotal;
      // при неуспехе юзер видит причину в поле промокода.
      void applyPromoByCode(appliedPromo.code, { silent: true });
    }
  }, [appliedPromo, baseOrderAmount, promo, applyPromoByCode]);

  useEffect(() => {
    if (recoveryDebounceRef.current) {
      window.clearTimeout(recoveryDebounceRef.current);
    }

    recoveryDebounceRef.current = window.setTimeout(() => {
      sendRecoverySnapshot("checkout_started");
    }, 2500);

    return () => {
      if (recoveryDebounceRef.current) {
        window.clearTimeout(recoveryDebounceRef.current);
      }
    };
  }, [checkoutBlockers, comment, flowType, hasTelegramUser, isCartEmpty, orderId, payment, phone, readinessPercent, recoveryDepositAmount, rentalEndDate, rentalStartDate, slug, submitPayload, totalAmount, user?.id]);

  const checkAvailabilityBeforeSubmit = async () => {
    const carIds = Array.from(new Set(submitPayload.cartLines.map((line) => line.itemId).filter(Boolean)));
    if (isServiceFlowType) return true; // Service items don't need date-based availability
    const startDate = submitPayload.rentalStartDate;
    const endDate = submitPayload.rentalEndDate || submitPayload.rentalStartDate;
    if (!carIds.length || !startDate || !endDate) return true;

    // FIX (2026-08-29): send the cart's pickup/return TIMES too. Without them
    // the server blows the window up to whole calendar days and a rental that
    // ended at 11:30 blocks a new order starting at 12:00 the same day. The
    // times mirror exactly what createFranchizeOrderCheckout persists
    // (first cart line's rentStartTime/rentEndTime, Moscow local).
    const result = await checkFranchizeCarsAvailability({
      carIds,
      rentalStartDate: startDate,
      rentalEndDate: endDate,
      rentalStartTime: resolvedStartTime,
      rentalEndTime: resolvedEndTime,
      slug,
    });
    if (!result.success) {
      toast.error(result.error ?? "Не удалось проверить доступность байка.");
      return false;
    }
    if ((result.unavailableCarIds?.length ?? 0) > 0) {
      toast.error("Часть байков уже занята в выбранный период. Обновите даты или состав заказа.");
      return false;
    }
    return true;
  };

  const onSubmitValid = async (values: OrderFormValues) => {
    // ── iter35: synchronous lock BEFORE any await ──
    // This runs on every tap; the lock check + set happen in the same
    // synchronous block, so taps 2–4 bounce off instantly instead of
    // racing through the availability round-trip.
    if (submitLockRef.current || isSubmitting || !canSubmit) {
      return;
    }
    submitLockRef.current = true;
    setSubmitPhase("checking");

    const submitFingerprint = JSON.stringify({
      orderId,
      payment: values.payment,
      depositMethod: resolvedDepositMethod, // deposit rail participates in dedup — two submits differing only in the deposit rail are NOT duplicates
      recipient: values.recipient.trim(),
      phone: values.phone.trim(),
      rentalStartDate: submitPayload.rentalStartDate,
      rentalEndDate: submitPayload.rentalEndDate,
      signatureName: values.recipient.trim(),
      totalAmount: submitPayload.totalAmount,
      extras: submitPayload.extras,
      promoCode: submitPayload.promoCode,
      promoDiscount: submitPayload.promoDiscount,
      cartLines: submitPayload.cartLines,
    });

    if (lastSubmitFingerprintRef.current === submitFingerprint) {
      toast.message("Похожий checkout уже обрабатывается. Ждём ответ Telegram.");
      releaseSubmitLock();
      return;
    }

    const isAvailable = await checkAvailabilityBeforeSubmit();
    if (!isAvailable) {
      releaseSubmitLock();
      return;
    }

    lastSubmitFingerprintRef.current = submitFingerprint;
    setSubmitPhase("sending");

    startSubmitTransition(async () => {
      // FIX (iter14): a server action can resolve to `undefined` when the
      // invocation is aborted at the platform level (timeout / connection
      // drop mid-action). Reading `.success` on that crashed with the raw
      // "Cannot read properties of undefined (reading 'success')" toast.
      // Null-coalesce + try/catch so the renter always sees a sane message.
      let result: Awaited<ReturnType<typeof createFranchizeOrderCheckout>> | undefined;
      try {
        result = await createFranchizeOrderCheckout({
        slug,
        orderId,
        telegramUserId: String(user?.id ?? "manual-order"),
        recipient: values.recipient.trim(),
        phone: values.phone.trim(),
        time: submitPayload.time,
        comment: submitPayload.comment,
        rentalStartDate: submitPayload.rentalStartDate,
        rentalEndDate: submitPayload.rentalEndDate,
        // ── Personal data for contract generation ──
        birthDate: submitPayload.birthDate,
        passportSeries: submitPayload.passportSeries,
        passportNumber: submitPayload.passportNumber,
        passportIssueDate: submitPayload.passportIssueDate,
        passportIssuedBy: submitPayload.passportIssuedBy,
        registrationAddress: submitPayload.registrationAddress,
        hasLicense: submitPayload.hasLicense,
        licenseSeries: submitPayload.licenseSeries,
        licenseNumber: submitPayload.licenseNumber,
        licenseCategories: submitPayload.licenseCategories,
        licenseExpiryDate: submitPayload.licenseExpiryDate,
        signatureName: values.recipient.trim(),
        signatureAccepted: true,
        signatureFingerprint: user?.id ? `tg:${user.id}` : "manual-sign",
        payment: values.payment,
        delivery: values.deliveryMode,
        subtotal,
        extrasTotal: submitPayload.extrasTotal,
        promoCode: submitPayload.promoCode,
        promoTitle: submitPayload.promoTitle,
        promoDiscount: submitPayload.promoDiscount,
        totalAmount: submitPayload.totalAmount,
        extras: submitPayload.extras,
        cartLines: submitPayload.cartLines,
        depositAmount: submitPayload.depositAmount,
        depositMethod: submitPayload.depositMethod,
        checkoutBlockers: submitPayload.checkoutBlockers,
        pickupAddress: submitPayload.pickupAddress,
        requiredDocs: submitPayload.requiredDocs,
        flowType: submitPayload.flowType,
        // ПЭП (ст. 5–6 ФЗ-63): Telegram-signed initData forwarded when the
        // renter signed at checkout — verified server-side (HMAC + user match).
        pepInitData: pepInitData ?? undefined,
      });
      } catch (submitError) {
        // eslint-disable-next-line no-console -- client-side diagnostics for aborted actions
        console.warn("[order] checkout action aborted", submitError);
        toast.error("Не удалось отправить заказ — соединение прервано. Проверьте чат: возможно, договор уже отправлен.", {
          duration: 10000,
          action: {
            label: "Повторить",
            onClick: () => handleSubmit(onSubmitValid)(),
          },
        });
        releaseSubmitLock();
        lastSubmitFingerprintRef.current = null;
        return;
      }
      if (!result || typeof result !== "object" || !result.success) {
        toast.error((result && result.error) ?? "Не удалось отправить заказ.", {
          duration: 10000,
          action: {
            label: "Повторить",
            onClick: () => handleSubmit(onSubmitValid)(),
          },
        });
        releaseSubmitLock();
        lastSubmitFingerprintRef.current = null;
        return;
      }

      // ПЭП-aware success message: the renter sees that the contract was
      // actually SIGNED (not just submitted) when they used the ПЭП toggle.
      // iter18: the fade-away toast was TOO easy to miss (a renter submitted
      // the same order 3 times) — the confirmation is now a half-screen
      // "✓ RENTAL CREATED!" dialog with an explicit ✕ close button.
      setSuccessDialog({
        flowType: submitPayload.flowType,
        pepSigned: Boolean(pepInitData),
      });

      // Clear cart after successful order
      clearCart();
      // iter36: the order is in — the draft has served its purpose.
      clearOrderDraft(window.localStorage, slug);
      // The cart-applied promo has been consumed — a fresh cart must not
      // silently inherit a 100%-discount code from the previous order.
      clearCartAppliedPromo(window.sessionStorage);
      latestDraftRef.current = null;
      setDraftRestored(false);
      if (dbUser?.user_id) {
        saveUserFranchizeCartAction(dbUser.user_id, slug, {}).catch(() => {
          // Best-effort server-side cart clear
        });
      }

      lastSubmitFingerprintRef.current = null;
      // iter35: keep the lock held while the success dialog is open —
      // releaseSubmitLock() runs when the renter dismisses the dialog.
      setSubmitPhase("idle");
    });
  };

  // iter35: dismissing the «заказ создан» dialog re-arms the submit button
  // (cart is already cleared, so canSubmit stays false until new items —
  // the lock release is just hygiene for a fresh order).
  const closeSuccessDialog = () => {
    setSuccessDialog(null);
    releaseSubmitLock();
  };

  const focusBlockerControl = (blockerId: string) => {
    if (blockerId === "recipient") {
      setFocus("recipient");
      return;
    }
    if (blockerId === "phone") {
      setFocus("phone");
      return;
    }
    if (blockerId === "promo") {
      setFocus("promo");
    }
  };

  const handleApplyPromo = () => {
    void applyPromoByCode(promo);
  };

  // ── 2026-09-17: carry a promo applied on the CART page into checkout ──
  // The cart stores the validated code in sessionStorage (lib/cart-promo).
  // Once the cart total is hydrated (baseOrderAmount > 0) we pre-fill the
  // field and auto-apply ONCE, so the rider sees the discounted total
  // without re-typing the code. Manual re-apply still works as before.
  const cartPromoCarriedRef = useRef(false);
  useEffect(() => {
    if (cartPromoCarriedRef.current) return;
    if (typeof window === "undefined") return;
    if (baseOrderAmount <= 0) return;
    cartPromoCarriedRef.current = true;
    const stored = loadCartAppliedPromo(window.sessionStorage, slug);
    if (!stored) return;
    setValue("promo", stored.code, { shouldDirty: true, shouldValidate: false });
    void applyPromoByCode(stored.code);
  }, [applyPromoByCode, baseOrderAmount, setValue, slug]);

  const handleSwitchToFallbackPayment = () => {
    setValue("payment", "card", { shouldDirty: true, shouldValidate: true });
    setPaymentRetryHint(null);
    toast.message("Переключили на резервную оплату картой. Проверьте данные и отправьте заказ снова.");
  };

  // ── Pre-fill functions ──
  const applyPrefillData = () => {
    if (!prefillData?.hasData) return;

    const source = prefillData.source || "previous_rental";
    const newSources: Record<string, "previous_rental" | "ocr" | "profile_prefill" | "manual"> = {};

    // Apply all fields and track sources
    if (prefillData.fullName) {
      setValue("recipient", prefillData.fullName, { shouldDirty: true, shouldValidate: true });
      newSources.recipient = source;
    }
    if (prefillData.phone) {
      setValue("phone", prefillData.phone, { shouldDirty: true, shouldValidate: true });
      newSources.phone = source;
    }
    if (prefillData.birthDate) {
      setValue("birthDate", prefillData.birthDate, { shouldDirty: true, shouldValidate: true });
      newSources.birthDate = source;
    }
    if (prefillData.passportSeries) {
      setValue("passportSeries", prefillData.passportSeries, { shouldDirty: true, shouldValidate: true });
      newSources.passportSeries = source;
    }
    if (prefillData.passportNumber) {
      setValue("passportNumber", prefillData.passportNumber, { shouldDirty: true, shouldValidate: true });
      newSources.passportNumber = source;
    }
    if (prefillData.passportIssuedBy) {
      setValue("passportIssuedBy", prefillData.passportIssuedBy, { shouldDirty: true, shouldValidate: true });
      newSources.passportIssuedBy = source;
    }
    if (prefillData.passportIssueDate) {
      setValue("passportIssueDate", prefillData.passportIssueDate, { shouldDirty: true, shouldValidate: true });
      newSources.passportIssueDate = source;
    }
    if (prefillData.registrationAddress) {
      setValue("registrationAddress", prefillData.registrationAddress, { shouldDirty: true, shouldValidate: true });
      newSources.registrationAddress = source;
    }
    if (prefillData.hasLicense !== undefined) {
      setValue("hasLicense", prefillData.hasLicense, { shouldDirty: true, shouldValidate: true });
    }
    if (prefillData.licenseSeries) {
      setValue("licenseSeries", prefillData.licenseSeries, { shouldDirty: true, shouldValidate: true });
      newSources.licenseSeries = source;
    }
    if (prefillData.licenseNumber) {
      setValue("licenseNumber", prefillData.licenseNumber, { shouldDirty: true, shouldValidate: true });
      newSources.licenseNumber = source;
    }
    if (prefillData.licenseCategories) {
      setValue("licenseCategories", prefillData.licenseCategories, { shouldDirty: true, shouldValidate: true });
      newSources.licenseCategories = source;
    }
    if (prefillData.licenseExpiryDate) {
      setValue("licenseExpiryDate", prefillData.licenseExpiryDate, { shouldDirty: true, shouldValidate: true });
      newSources.licenseExpiryDate = source;
    }

    setFieldSources(newSources);
    setPrefillBannerVisible(false);
    toast.success("Данные из предыдущей аренды заполнены. Проверьте и подтвердите.");
  };

  const clearAllPrefillFields = () => {
    // iter36: wiping the form also wipes the local draft — otherwise the
    // watch-subscription would re-save the pre-reset values a keystroke later.
    clearOrderDraft(window.localStorage, slug);
    latestDraftRef.current = null;
    setDraftRestored(false);
    setValue("recipient", "", { shouldDirty: true, shouldValidate: true });
    setValue("phone", "", { shouldDirty: true, shouldValidate: true });
    setValue("birthDate", "", { shouldDirty: true, shouldValidate: true });
    setValue("passportSeries", "", { shouldDirty: true, shouldValidate: true });
    setValue("passportNumber", "", { shouldDirty: true, shouldValidate: true });
    setValue("passportIssuedBy", "", { shouldDirty: true, shouldValidate: true });
    setValue("passportIssueDate", "", { shouldDirty: true, shouldValidate: true });
    setValue("registrationAddress", "", { shouldDirty: true, shouldValidate: true });
    setValue("hasLicense", true, { shouldDirty: true, shouldValidate: true });
    setValue("licenseSeries", "", { shouldDirty: true, shouldValidate: true });
    setValue("licenseNumber", "", { shouldDirty: true, shouldValidate: true });
    setValue("licenseCategories", "", { shouldDirty: true, shouldValidate: true });
    setValue("licenseExpiryDate", "", { shouldDirty: true, shouldValidate: true });
    // The deposit rail choice rides the draft — a full wipe resets it too.
    setDepositMethodChoice("same");
    setFieldSources({});
    toast.message("Все поля очищены. Введите данные заново.");
  };

  const dismissPrefillBanner = () => {
    setPrefillBannerVisible(false);
    // Mark all fields as manual
    const manualSources: Record<string, "manual"> = {};
    Object.keys(fieldSources).forEach(key => {
      manualSources[key] = "manual";
    });
    setFieldSources(manualSources);
  };

  const getFieldSourceIcon = (fieldName: string): React.ReactNode => {
    const source = fieldSources[fieldName];
    if (!source) return null;
    switch (source) {
      case "previous_rental":
        return <RotateCcw className="h-4 w-4" aria-hidden />;
      case "ocr":
        return <Camera className="h-4 w-4" aria-hidden />;
      case "profile_prefill":
        return <RotateCcw className="h-4 w-4" aria-hidden />;
      case "manual":
        return <Pencil className="h-4 w-4" aria-hidden />;
      default:
        return null;
    }
  };

  const getFieldSourceTooltip = (fieldName: string): string => {
    const source = fieldSources[fieldName];
    if (!source) return "";
    switch (source) {
      case "previous_rental":
        return "Данные из предыдущей аренды";
      case "ocr":
        return "Данные распознаны с фото";
      case "profile_prefill":
        return "Данные из профиля";
      case "manual":
        return "Введено вручную";
      default:
        return "";
    }
  };

  return (
    <section
      className="mx-auto w-full max-w-4xl px-4 py-6"
      style={{
        ["--order-accent" as string]: accentMain,
        ["--order-border" as string]: borderSoft,
        ["--order-muted" as string]: textSecondary,
        ["--order-accent-contrast" as string]: "#16130A",
        ["--order-accent-on" as string]: accentTextOn,
        ["--order-text-primary" as string]: textPrimary,
        ["--order-text-muted" as string]: textMuted,
        ["--order-accent-soft" as string]: isAuto ? "color-mix(in srgb, var(--franchize-accent-main) 12%, transparent)" : `${palette.accentMain}1f`,
        ["--order-progress-track" as string]: isAuto ? "color-mix(in srgb, var(--franchize-border-soft) 50%, transparent)" : `${palette.borderSoft}80`,
        ["--order-progress-gradient-end" as string]: accentHover,
      }}
    >
      <p className="break-all text-xs uppercase tracking-[0.2em] text-[var(--order-accent)]">
        /franchize/{slug}/order/{orderId}
      </p>
      <h1 className="mt-2 text-2xl font-semibold">Оформление заказа</h1>

      {/* ── iter36: restored-draft chip — the renter sees the form came back
          filled and can wipe it with one tap ── */}
      {draftRestored && (
        <div
          className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border px-3 py-2 text-xs"
          style={{ borderColor: borderSoft, color: textSecondary }}
        >
          <span>
            Мы восстановили введённые ранее данные — ничего не потерялось после перезагрузки.
          </span>
          <button
            type="button"
            onClick={clearAllPrefillFields}
            className="font-semibold underline underline-offset-2 transition hover:opacity-80"
            style={{ color: accentMain }}
          >
            Очистить и ввести заново
          </button>
        </div>
      )}

      {isReturningUser && (
        <div
          className="mt-4 rounded-2xl border p-4"
          style={{
            borderColor: isAuto ? "color-mix(in srgb, var(--franchize-accent-main) 30%, transparent)" : `${palette.accentMain}40`,
            backgroundColor: isAuto ? "color-mix(in srgb, var(--franchize-accent-main) 10%, transparent)" : `${palette.accentMain}1a`,
          }}
        >
          <p className="text-sm font-semibold" style={{ color: accentTextOn === "#16130A" ? palette.accentMain : textPrimary }}>
            С возвращением! {returningUserLastRental ? `Последняя аренда: ${returningUserLastRental}` : ""}
          </p>
          <p className="mt-1 text-xs" style={surface.mutedText}>
            Ваши данные из прошлой аренды сохранены. Просто проверьте и подтвердите заказ.
          </p>
        </div>
      )}

      {/* ── Pre-fill banner with source indicators ── */}
      {prefillBannerVisible && prefillData?.hasData && (
        <div
          className="mt-4 rounded-2xl border-2 p-4"
          style={{
            borderColor: prefillAutoApplied ? "#22c55e" : accentMain,
            backgroundColor: prefillAutoApplied
              ? "color-mix(in srgb, #22c55e 8%, transparent)"
              : isAuto
                ? "color-mix(in srgb, var(--franchize-accent-main) 8%, transparent)"
                : `${palette.accentMain}14`,
          }}
        >
          <div className="flex items-start gap-3">
            {prefillAutoApplied ? (
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0" style={{ color: "#22c55e" }} aria-hidden />
            ) : (
              <RotateCcw className="mt-0.5 h-6 w-6 shrink-0" style={{ color: accentMain }} aria-hidden />
            )}
            <div className="flex-1">
              {prefillAutoApplied ? (
                <>
                  <p className="text-sm font-semibold" style={{ color: textPrimary }}>
                    Данные из предыдущей аренды подставлены автоматически
                  </p>
                  <p className="mt-1 text-xs" style={surface.mutedText}>
                    {prefillData.lastRentalDate && `Последняя аренда: ${prefillData.lastRentalDate}. `}
                    Проверьте данные перед отправкой заказа — при необходимости исправьте любое поле прямо в форме.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        clearAllPrefillFields();
                        setPrefillBannerVisible(false);
                      }}
                      className="rounded-xl border px-4 py-2 text-xs transition hover:opacity-80"
                      style={{
                        borderColor: borderSoft,
                        color: textSecondary,
                      }}
                    >
                      Очистить и ввести заново
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold" style={{ color: textPrimary }}>
                    Использовать данные из предыдущей аренды?
                  </p>
                  <p className="mt-1 text-xs" style={surface.mutedText}>
                    {prefillData.lastRentalDate && `Последняя аренда: ${prefillData.lastRentalDate}. `}
                    Мы можем заполнить все поля автоматически — вам останется только проверить.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={applyPrefillData}
                      className="rounded-xl px-4 py-2 text-xs font-semibold transition hover:brightness-110"
                      style={{
                        backgroundColor: accentMain,
                        color: accentTextOn,
                      }}
                    >
                      Да, использовать
                    </button>
                    <button
                      type="button"
                      onClick={dismissPrefillBanner}
                      className="rounded-xl border px-4 py-2 text-xs transition hover:opacity-80"
                      style={{
                        borderColor: borderSoft,
                        color: textSecondary,
                      }}
                    >
                      Нет, ввести новые
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Clear all fields button (when prefill data is applied) ── */}
      {Object.keys(fieldSources).length > 0 && (
        <div className="mt-2 flex justify-end">
          <button
            type="button"
            onClick={clearAllPrefillFields}
            className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs transition hover:opacity-80"
            style={{
              color: textSecondary,
              border: `1px solid ${borderSoft}`,
            }}
          >
            <Trash2 className="h-4 w-4" aria-hidden />
            <span>Очистить все поля</span>
          </button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={catalogHref} className="rounded-xl border px-3 py-2 text-center text-xs transition hover:opacity-90" style={{ ...surface.subtleCard, ...focusRingOutlineStyle(crew.theme) } as React.CSSProperties}>Каталог</Link>
        <a
          href={telegramSupportHref}
          target="_blank"
          rel="noreferrer"
          className="rounded-xl bg-[var(--order-accent)] px-3 py-2 text-center text-xs font-semibold text-[var(--order-accent-contrast)] transition hover:brightness-105"
          style={focusRingOutlineStyle(crew.theme)}
        >
          Написать оператору
        </a>
      </div>

      {/* ── Checkout progress indicator ── */}
      <div className="mt-6 mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--order-accent)] text-sm font-bold text-[var(--order-accent-contrast)]">
            1
          </div>
          <span className="text-sm font-medium" style={{ color: T.text }}>Контактные данные</span>
        </div>
        <div className="mx-3 h-px flex-1" style={{ backgroundColor: T.borderSoft }} />
        <div className="flex items-center gap-2">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-medium"
            style={{
              borderColor: canSubmit ? T.accent : T.borderSoft,
              backgroundColor: canSubmit ? T.accent : "transparent",
              color: canSubmit ? T.accentContrast : T.textMuted,
            }}
          >
            2
          </div>
          <span className="text-sm" style={{ color: canSubmit ? T.text : T.textMuted }}>Подтверждение</span>
        </div>
      </div>

      <form className="grid gap-4 md:grid-cols-[1fr_300px]" onSubmit={handleSubmit(onSubmitValid)}>
<div className="space-y-4">
          <div className="rounded-2xl border p-4" style={surface.card}>
            <p className="text-sm font-medium">Данные получателя</p>
            <div className="mt-3 space-y-3">
              <div className="relative">
                <input
                  className="w-full rounded-xl border px-3 py-2 pr-8 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                  placeholder="Имя и фамилия"
                  {...register("recipient")}
                />
                {getFieldSourceIcon("recipient") && (
                  <span
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-sm"
                    title={getFieldSourceTooltip("recipient")}
                  >
                    {getFieldSourceIcon("recipient")}
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  className="w-full rounded-xl border px-3 py-2 pr-8 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                  placeholder="Телефон"
                  {...register("phone")}
                />
                {getFieldSourceIcon("phone") && (
                  <span
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-sm"
                    title={getFieldSourceTooltip("phone")}
                  >
                    {getFieldSourceIcon("phone")}
                  </span>
                )}
              </div>

              {/* Service start date — when the client brings the bike in */}
              {isServiceFlowType && (
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium" style={{ color: T.textMuted }}>
                    Желаемая дата визита
                  </label>
                  <input
                    type="date"
                    className="w-full rounded-xl border px-3 py-2 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                    min={minVisitDate || undefined}
                    {...register("rentalStartDate")}
                  />
                </div>
              )}

              {isServiceFlowType && slug === "technoliga" && (
                <section className="rounded-2xl border p-4" style={surface.card} aria-labelledby="technoliga-vehicle-heading">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 id="technoliga-vehicle-heading" className="text-sm font-semibold">Автомобиль и задача</h3>
                      <p className="mt-1 text-xs leading-relaxed" style={surface.mutedText}>Поможет специалисту подготовиться к консультации. Все поля необязательные.</p>
                    </div>
                    <span className="rounded-full border px-2.5 py-1 text-[10px] font-semibold" style={{ borderColor: T.borderSoft, color: T.accent }}>Без паспортных данных</span>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input className="w-full rounded-xl border px-3 py-2 text-sm" style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }} placeholder="Марка и модель" {...register("vehicleMakeModel")} />
                    <input className="w-full rounded-xl border px-3 py-2 text-sm" style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }} placeholder="Год выпуска" inputMode="numeric" {...register("vehicleYear")} />
                    <input className="w-full rounded-xl border px-3 py-2 text-sm" style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }} placeholder="Пробег, км" inputMode="numeric" {...register("vehicleMileage")} />
                    <input className="w-full rounded-xl border px-3 py-2 text-sm" style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }} placeholder="Двигатель / объём" {...register("vehicleEngine")} />
                    <input className="w-full rounded-xl border px-3 py-2 text-sm sm:col-span-2" style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }} placeholder="Тип трансмиссии (если известно)" {...register("vehicleTransmission")} />
                    <textarea className="min-h-24 w-full rounded-xl border px-3 py-2 text-sm sm:col-span-2" style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }} placeholder="Что беспокоит: шум, вибрация, расход масла, потеря мощности…" {...register("vehicleSymptoms")} />
                  </div>
                </section>
              )}

              {/* Rental period — picked in the Item modal, shown read-only here */}
              {!isServiceFlowType && resolvedStartDate && resolvedEndDate ? (
                <div
                  className="flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2 text-sm"
                  style={{ borderColor: T.borderSoft, backgroundColor: T.accentSoft }}
                >
                  <Calendar className="h-4 w-4" style={{ color: T.accent }} />
                  <span className="font-semibold" style={{ color: T.text }}>
                    {formatRuDateFromISO(resolvedStartDate)} {resolvedStartTime}
                    {" → "}
                    {formatRuDateFromISO(resolvedEndDate)} {resolvedEndTime}
                  </span>
                  {rentalPeriodDays && (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                      style={{ backgroundColor: T.accent, color: T.accentContrast }}
                    >
                      {rentalPeriodDays} {ruPluralDays(rentalPeriodDays)}
                    </span>
                  )}
                  <Link
                    href={catalogHref}
                    className="ml-auto text-[11px] underline-offset-2 hover:underline"
                    style={{ color: T.accent }}
                  >
                    Изменить в каталоге
                  </Link>
                </div>
              ) : null}

              <textarea className="min-h-20 w-full rounded-xl border px-3 py-2 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }} placeholder="Комментарий к заказу" {...register("comment")} />
              {errors.recipient || errors.phone ? (
                <p className="text-xs" style={{ color: T.isLight ? "#b91c1c" : "#f87171" }}>
                  {errors.recipient?.message || errors.phone?.message}
                </p>
              ) : null}
            </div>
          </div>

          {/* ── Testdrive flow: simplified — name + phone, passport OR license ── */}
          {flowType === "testdrive" && (
            <div className="rounded-2xl border p-4" style={surface.card}>
              <p className="text-sm font-medium">Данные для тест-драйва</p>
              <p className="mt-1 text-xs" style={surface.mutedText}>
                Для договора тест-драйва заполните паспорт <b>или</b> водительское удостоверение — достаточно
                одного (как в боте /testdrive). Даты не нужны: бесплатное время — 10 минут.
              </p>
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    className="rounded-xl border px-3 py-2 text-sm"
                    style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                    placeholder="Серия паспорта"
                    {...register("passportSeries")}
                  />
                  <input
                    className="rounded-xl border px-3 py-2 text-sm"
                    style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                    placeholder="Номер паспорта"
                    {...register("passportNumber")}
                  />
                </div>
                <input
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                  placeholder="Дата рождения (ДД.ММ.ГГГГ)"
                  {...register("birthDate")}
                />
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="hasLicenseTd"
                    className="h-4 w-4"
                    style={{ accentColor: T.accent }}
                    {...register("hasLicense")}
                  />
                  <label htmlFor="hasLicenseTd" className="text-xs" style={{ color: T.textMuted }}>
                    Есть водительское удостоверение (категория А)
                  </label>
                </div>
                {hasLicense && (
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      className="rounded-xl border px-3 py-2 text-sm"
                      style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                      placeholder="Серия ВУ"
                      {...register("licenseSeries")}
                    />
                    <input
                      className="rounded-xl border px-3 py-2 text-sm"
                      style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                      placeholder="Номер ВУ"
                      {...register("licenseNumber")}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Passport + License fields for contract generation ── */}
          {flowType !== "sale" && flowType !== "testdrive" && flowType !== "service" && (
            <div className="rounded-2xl border p-4" style={surface.card}>
              <p className="text-sm font-medium">Данные для договора аренды</p>
              <p className="mt-1 text-xs" style={surface.mutedText}>
                Заполняется один раз — при следующей аренде данные подставятся автоматически.
              </p>
              {Object.keys(fieldSources).length > 0 && (
                <p className="mt-1 text-[10px]" style={{ color: textSecondary }}>
                  Источник данных отмечен у каждого заполненного поля: предыдущая аренда, фото или ручной ввод.
                </p>
              )}
              <div className="mt-3 space-y-3">
                {/* Passport - 2 photos — SECRET FEATURE (2026-09-09):
                    OCR-загрузка фото документов скрыта (флоу не тестировался);
                    ручной ввод ниже остаётся единственным путём. Оживет с
                    DOC_PHOTO_UPLOAD_ENABLED = true. */}
                {DOC_PHOTO_UPLOAD_ENABLED && user?.id && (
                  <>
                    <PhotoUploadButton
                      docType="passport_mainpage"
                      rentalId={orderId}
                      chatId={String(user.id)}
                    />
                    <PhotoUploadButton
                      docType="passport_registration"
                      rentalId={orderId}
                      chatId={String(user.id)}
                    />
                  </>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div className="relative">
                    <input
                      className="w-full rounded-xl border px-3 py-2 pr-8 text-sm"
                      style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                      placeholder="Серия паспорта (4509)"
                      {...register("passportSeries")}
                    />
                    {getFieldSourceIcon("passportSeries") && (
                      <span
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-sm"
                        title={getFieldSourceTooltip("passportSeries")}
                      >
                        {getFieldSourceIcon("passportSeries")}
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      className="w-full rounded-xl border px-3 py-2 pr-8 text-sm"
                      style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                      placeholder="Номер паспорта (123456)"
                      {...register("passportNumber")}
                    />
                    {getFieldSourceIcon("passportNumber") && (
                      <span
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-sm"
                        title={getFieldSourceTooltip("passportNumber")}
                      >
                        {getFieldSourceIcon("passportNumber")}
                      </span>
                    )}
                  </div>
                </div>
                <div className="relative">
                  <input
                    className="w-full rounded-xl border px-3 py-2 pr-8 text-sm"
                    style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                    placeholder="Дата выдачи паспорта (ДД.ММ.ГГГГ)"
                    {...register("passportIssueDate")}
                  />
                  {getFieldSourceIcon("passportIssueDate") && (
                    <span
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-sm"
                      title={getFieldSourceTooltip("passportIssueDate")}
                    >
                      {getFieldSourceIcon("passportIssueDate")}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    className="w-full rounded-xl border px-3 py-2 pr-8 text-sm"
                    style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                    placeholder="Кем выдан (ОМВД по г. Н.Новгороду)"
                    {...register("passportIssuedBy")}
                  />
                  {getFieldSourceIcon("passportIssuedBy") && (
                    <span
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-sm"
                      title={getFieldSourceTooltip("passportIssuedBy")}
                    >
                      {getFieldSourceIcon("passportIssuedBy")}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    className="w-full rounded-xl border px-3 py-2 pr-8 text-sm"
                    style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                    placeholder="Дата рождения (ДД.ММ.ГГГГ)"
                    {...register("birthDate")}
                  />
                  {getFieldSourceIcon("birthDate") && (
                    <span
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-sm"
                      title={getFieldSourceTooltip("birthDate")}
                    >
                      {getFieldSourceIcon("birthDate")}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <textarea
                    className="min-h-16 w-full rounded-xl border px-3 py-2 pr-8 text-sm"
                    style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                    placeholder="Адрес регистрации"
                    {...register("registrationAddress")}
                  />
                  {getFieldSourceIcon("registrationAddress") && (
                    <span
                      className="absolute right-2 top-2 text-sm"
                      title={getFieldSourceTooltip("registrationAddress")}
                    >
                      {getFieldSourceIcon("registrationAddress")}
                    </span>
                  )}
                </div>

                {/* License */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="hasLicense"
                    className="h-4 w-4"
                    style={{ accentColor: T.accent }}
                    {...register("hasLicense")}
                  />
                  <label htmlFor="hasLicense" className="text-xs" style={{ color: T.textMuted }}>
                    Есть водительское удостоверение
                  </label>
                </div>
                {hasLicense && (
                  <div className="space-y-3">
                    {/* SECRET FEATURE (2026-09-09): OCR-загрузка фото ВУ скрыта
                        (флоу не тестировался); оживет с DOC_PHOTO_UPLOAD_ENABLED. */}
                    {DOC_PHOTO_UPLOAD_ENABLED && user?.id && (
                      <PhotoUploadButton
                        docType="drivers_licence"
                        rentalId={orderId}
                        chatId={String(user.id)}
                      />
                    )}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="relative">
                        <input
                          className="w-full rounded-xl border px-3 py-2 pr-8 text-sm"
                          style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                          placeholder="Серия ВУ (99)"
                          {...register("licenseSeries")}
                        />
                        {getFieldSourceIcon("licenseSeries") && (
                          <span
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-sm"
                            title={getFieldSourceTooltip("licenseSeries")}
                          >
                            {getFieldSourceIcon("licenseSeries")}
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          className="w-full rounded-xl border px-3 py-2 pr-8 text-sm"
                          style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                          placeholder="Номер ВУ (76123456)"
                          {...register("licenseNumber")}
                        />
                        {getFieldSourceIcon("licenseNumber") && (
                          <span
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-sm"
                            title={getFieldSourceTooltip("licenseNumber")}
                          >
                            {getFieldSourceIcon("licenseNumber")}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="relative">
                        <input
                          className="w-full rounded-xl border px-3 py-2 pr-8 text-sm"
                          style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                          placeholder="Категории (A, B)"
                          {...register("licenseCategories")}
                        />
                        {getFieldSourceIcon("licenseCategories") && (
                          <span
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-sm"
                            title={getFieldSourceTooltip("licenseCategories")}
                          >
                            {getFieldSourceIcon("licenseCategories")}
                          </span>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          className="w-full rounded-xl border px-3 py-2 pr-8 text-sm"
                          style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                          placeholder="Срок действия (ДД.ММ.ГГГГ)"
                          {...register("licenseExpiryDate")}
                        />
                        {getFieldSourceIcon("licenseExpiryDate") && (
                          <span
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-sm"
                            title={getFieldSourceTooltip("licenseExpiryDate")}
                          >
                            {getFieldSourceIcon("licenseExpiryDate")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* For SALE flow — only passport fields (no license needed) */}
          {flowType === "sale" && (
            <div className="rounded-2xl border p-4" style={surface.card}>
              <p className="text-sm font-medium">Данные для договора купли-продажи</p>
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    className="rounded-xl border px-3 py-2 text-sm"
                    style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                    placeholder="Серия паспорта"
                    {...register("passportSeries")}
                  />
                  <input
                    className="rounded-xl border px-3 py-2 text-sm"
                    style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                    placeholder="Номер паспорта"
                    {...register("passportNumber")}
                  />
                </div>
                <input
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                  placeholder="Дата выдачи паспорта (ДД.ММ.ГГГГ)"
                  {...register("passportIssueDate")}
                />
                <input
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                  placeholder="Кем выдан"
                  {...register("passportIssuedBy")}
                />
                <input
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                  placeholder="Дата рождения (ДД.ММ.ГГГГ)"
                  {...register("birthDate")}
                />
                <input
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                  placeholder="Адрес регистрации"
                  {...register("registrationAddress")}
                />
              </div>
            </div>
          )}

          <div className="rounded-2xl border p-4" style={surface.card}>
            <p className="text-sm font-medium">Оплата</p>
            <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
              {visiblePayments.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setValue("payment", item.id, { shouldValidate: true })}
                  className="rounded-xl border px-3 py-2 text-left text-sm transition hover:opacity-90 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    borderColor: payment === item.id ? "var(--order-accent)" : "var(--order-border)",
                    color: payment === item.id ? "var(--order-accent)" : undefined,
                    ...focusRingOutlineStyle(crew.theme),
                  }}
                >
                  <p className="font-medium">{item.label}</p>
                  <p className="text-xs" style={surface.mutedText}>
                    {item.description}
                  </p>
                </button>
              ))}
            </div>
            {expectedSecurityDeposit > 0 && (
              <div className="mt-3 rounded-xl border p-3" style={surface.subtleCard}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <p className="text-sm font-medium">
                    Залог: {expectedSecurityDeposit.toLocaleString("ru-RU")} ₽
                  </p>
                  <p className="text-xs" style={surface.mutedText}>возвращается после аренды</p>
                </div>
                <p className="mt-1 text-xs" style={surface.mutedText}>
                  Вносится при получении байка и не входит в сумму «Итого». Способ внесения залога:
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {DEPOSIT_CHOICES.map((choice) => {
                    const active = depositMethodChoice === choice.id;
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => setDepositMethodChoice(choice.id)}
                        className="rounded-xl border px-2 py-2 text-xs font-medium transition hover:opacity-90 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                        style={{
                          borderColor: active ? "var(--order-accent)" : "var(--order-border)",
                          color: active ? "var(--order-accent)" : undefined,
                          ...focusRingOutlineStyle(crew.theme),
                        }}
                      >
                        {choice.label}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs" style={surface.mutedText}>
                  Сейчас: {depositResolvedHint}
                </p>
              </div>
            )}
            {paymentRetryHint ? (
              <div
                className="mt-2 rounded-2xl border p-3"
                style={{
                  borderColor: isAuto ? "color-mix(in srgb, var(--franchize-accent-main) 30%, transparent)" : `${palette.accentMain}40`,
                  backgroundColor: isAuto ? "color-mix(in srgb, var(--franchize-accent-main) 10%, transparent)" : `${palette.accentMain}1a`,
                }}
              >
                <p className="text-xs" style={{ color: textPrimary }}>{paymentRetryHint}</p>
                <button
                  type="button"
                  onClick={handleSwitchToFallbackPayment}
                  className="mt-2 inline-flex items-center rounded-xl border px-3 py-1 text-xs font-semibold transition hover:opacity-90"
                  style={{
                    borderColor: isAuto ? "color-mix(in srgb, var(--franchize-accent-main) 40%, transparent)" : `${palette.accentMain}55`,
                    color: accentMain,
                  }}
                >
                  Переключиться на оплату картой
                </button>
              </div>
            ) : null}
            <div className="mt-3 flex gap-2">
              <input
                className="w-full rounded-xl border px-3 py-2 text-sm uppercase tracking-[0.08em] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ ...fieldStyle, ...focusRingOutlineStyle(crew.theme) }}
                placeholder="Промокод"
                aria-invalid={promoMessage?.tone === "error"}
                {...register("promo")}
              />
              <button
                type="button"
                onClick={handleApplyPromo}
                disabled={!promo.trim() || isSubmitting || isPromoValidating}
                className="rounded-xl border border-[var(--order-border)] px-3 text-sm transition hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                style={focusRingOutlineStyle(crew.theme)}
              >
                {isPromoValidating ? "Проверяем..." : "Применить"}
              </button>
            </div>
            {promoMessage ? (
              <p
                className="mt-2 text-xs"
                style={
                  promoMessage.tone === "error"
                    ? { color: isAuto ? "var(--franchize-text-primary)" : "#b91c1c" }
                    : promoMessage.tone === "success"
                      ? { color: isAuto ? "var(--franchize-accent-main)" : palette.accentMain }
                      : surface.mutedText
                }
              >
                {promoMessage.text}
              </p>
            ) : null}
          </div>


          </div>

        <aside className="h-fit min-w-0 rounded-2xl border p-4" style={surface.card}>
          <p className="break-all text-sm" style={surface.mutedText}>Заказ #{orderId}</p>

          {isCartEmpty ? (
            <div className="mt-3 rounded-xl border border-dashed p-3 text-sm" style={surface.subtleCard}>
              <p className="font-medium">Корзина пуста — заказ ещё некуда оформлять.</p>
              <Link
                href={catalogHref}
                className="mt-2 inline-flex font-medium text-[var(--order-accent)] underline-offset-4 hover:underline"
              >
                Вернуться в каталог
              </Link>
            </div>
          ) : (
            <>
              <ul className="mt-2 space-y-2 text-sm">
                {cartLines.map((line) => (
                  <li key={line.lineId} className="flex items-start justify-between gap-2">
                    {/* min-w-0 + break-words: long bike titles wrap fully
                        (no truncate, no clamping) instead of overflowing the
                        aside → no horizontal scroll on mobile */}
                    <span className="min-w-0 flex-1 break-words">
                      {line.item?.title ?? "Позиция недоступна"} × {line.qty}
                      {line.rentalPeriod && (
                        <span className="block text-[11px]" style={surface.mutedText}>{line.rentalPeriod}</span>
                      )}
                    </span>
                    <span className="shrink-0 text-right">{line.lineTotal.toLocaleString("ru-RU")} ₽</span>
                  </li>
                ))}
              </ul>

              <div className="mt-3 border-t border-[var(--order-border)] pt-3 text-sm">
                {/* flex-wrap + min-w-0: long values (dates, promo codes) wrap to
                    the next line instead of pushing the aside wider than the screen */}
                <p className="mt-1 flex flex-wrap justify-between gap-x-2"><span>Оплата</span><span className="min-w-0 break-words text-right">{payments.find((item) => item.id === payment)?.label ?? payment}</span></p>
                {expectedSecurityDeposit > 0 && (
                  <p className="mt-1 flex flex-wrap justify-between gap-x-2">
                    <span>Залог</span>
                    <span className="min-w-0 break-words text-right">
                      {expectedSecurityDeposit.toLocaleString("ru-RU")} ₽ · {depositResolvedHint}
                    </span>
                  </p>
                )}
                {resolvedStartDate && resolvedEndDate && (
                  <p className="mt-1 flex flex-wrap justify-between gap-x-2"><span>Период</span><span className="min-w-0 break-words text-right">{formatRuDateFromISO(resolvedStartDate)} → {formatRuDateFromISO(resolvedEndDate)}</span></p>
                )}
                <p className="mt-2 flex flex-wrap justify-between gap-x-2"><span>Подытог</span><span className="min-w-0 break-words text-right">{subtotal.toLocaleString("ru-RU")} ₽</span></p>
                {extrasTotal > 0 && (
                  <p className="mt-1 flex flex-wrap justify-between gap-x-2"><span>Доп. опции</span><span className="min-w-0 break-words text-right">{extrasTotal.toLocaleString("ru-RU")} ₽</span></p>
                )}
                {appliedPromo && (
                  <p className="mt-1 flex flex-wrap justify-between gap-x-2" style={{ color: T.isLight ? "#047857" : "#34d399" }}>
                    <span className="min-w-0 break-words">Промокод {appliedPromo.code}</span>
                    <span className="shrink-0">{promoDiscount > 0 ? `−${promoDiscount.toLocaleString("ru-RU")} ₽` : "бонус"}</span>
                  </p>
                )}
                <p className="mt-2 flex flex-wrap justify-between gap-x-2 text-base font-bold" style={{ color: T.accent }}>
                  <span>Итого</span>
                  <span className="shrink-0">{totalAmount.toLocaleString("ru-RU")} ₽</span>
                </p>
              </div>

              {/* ПЭП sign card — renter signs the contract right here in the
                  Mini App; the server verifies Telegram's initData HMAC and
                  embeds the ПЭП line into the contract (п. 12.3). */}
              {isPepApplicable && (
                <button
                  type="button"
                  onClick={handlePepSignToggle}
                  className="mt-3 flex w-full items-start gap-3 rounded-xl border p-3 text-left transition hover:opacity-85"
                  style={{
                    borderColor: pepInitData ? T.accent : T.borderSoft,
                    backgroundColor: pepInitData ? T.accentSoft : undefined,
                  }}
                >
                  <PenLine className="mt-0.5 h-4 w-4 shrink-0" style={{ color: T.accent }} />
                  <div className="min-w-0 flex-1 text-xs">
                    {pepInitData ? (
                      <>
                        <p className="font-semibold" style={{ color: T.text }}>
                          ✓ Договор будет подписан ПЭП
                        </p>
                        <p className="mt-0.5" style={{ color: T.textMuted }}>
                          Простая электронная подпись (ст. 5–6 ФЗ-63) — ваш аккаунт Telegram
                          {user?.username ? ` (@${user.username})` : user?.id ? ` ID ${user.id}` : ""}. Нажмите ещё раз, чтобы отменить.
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-semibold" style={{ color: T.text }}>
                          Подписать договор (ПЭП)
                        </p>
                        <p className="mt-0.5" style={{ color: T.textMuted }}>
                          Подпишите прямо в Telegram — без печати и бумаги (п. 12.3 договора).
                        </p>
                      </>
                    )}
                  </div>
                </button>
              )}

              <button
                type="submit"
                disabled={!canSubmit || isCheckoutBusy}
                aria-busy={isCheckoutBusy}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--order-accent)] px-4 py-3 text-sm font-semibold text-[var(--order-accent-contrast)] transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                style={focusRingOutlineStyle(crew.theme)}
              >
                {isCheckoutBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {submitLabel}
              </button>
              <p className="mt-2 text-xs" style={surface.mutedText}>{submitHint}</p>

              <div className="mt-3 rounded-xl border border-[var(--order-border)] p-3 text-xs" style={surface.subtleCard}>
                <p className="break-words" style={surface.mutedText}>Адрес выдачи: {pickupAddress}</p>
                <p className="mt-1 break-words" style={surface.mutedText}>Документы: {requiredDocs.join(", ")}.</p>
              </div>
            </>
          )}
        </aside>
      </form>

      {/* iter18: prominent "ORDER CREATED" dialog — half-screen, explicit ✕ */}
      <AnimatePresence>
        {successDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[90] flex items-center justify-center p-4"
            style={{ background: "color-mix(in srgb, #000000 70%, transparent)" }}
            role="dialog"
            aria-modal="true"
            aria-live="assertive"
            aria-label="Заказ отправлен"
          >
            <motion.div
              initial={{ scale: 0.9, y: 24 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 12 }}
              transition={{ type: "spring", damping: 26, stiffness: 300 }}
              className="relative w-full max-w-md overflow-hidden rounded-3xl border p-6 text-center"
              style={{
                backgroundColor: T.bg,
                borderColor: T.border,
                boxShadow: "0 24px 80px rgba(0,0,0,0.55)",
              }}
            >
              <button
                type="button"
                onClick={closeSuccessDialog}
                aria-label="Закрыть"
                className="absolute right-3 top-3 rounded-xl p-2.5 transition hover:opacity-80 focus:outline-none focus-visible:ring-2"
                style={{ color: T.textMuted, minHeight: "44px", minWidth: "44px" }}
              >
                <X className="h-6 w-6" />
              </button>

              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", damping: 12, stiffness: 220, delay: 0.1 }}
                className="mx-auto grid h-20 w-20 place-items-center rounded-full"
                style={{ backgroundColor: "rgba(34,197,94,0.15)" }}
                aria-hidden
              >
                <CheckCircle2 className="h-11 w-11" style={{ color: "#22c55e" }} />
              </motion.div>

              <h2 className="mt-4 text-xl font-extrabold uppercase tracking-wide" style={{ color: T.text }}>
                {successDialog.flowType === "rental"
                  ? "Аренда создана!"
                  : successDialog.flowType === "service"
                    ? "Заявка на сервис создана!"
                    : successDialog.flowType === "mixed"
                      ? "Заказ создан!"
                      : "Заказ на покупку создан!"}
              </h2>

              <p className="mt-3 text-sm leading-relaxed" style={{ color: T.textMuted }}>
                {successDialog.flowType === "rental" || successDialog.flowType === "mixed" ? (
                  <>
                    Договор аренды <b style={{ color: T.text }}>уже отправлен вам в Telegram</b>{" "}
                    — откройте чат с ботом и проверьте сообщения.
                    {successDialog.pepSigned
                      ? " Договор подписан вашей ПЭП (п. 12.3)."
                      : ""}
                    <br />
                    <span style={{ color: "#22c55e" }}>
                      Повторная отправка не нужна — заказ уже в работе.
                    </span>
                  </>
                ) : (
                  <>
                    Документы <b style={{ color: T.text }}>уже отправлены вам в Telegram</b> —
                    откройте чат с ботом и проверьте сообщения.
                  </>
                )}
              </p>

              <button
                type="button"
                onClick={closeSuccessDialog}
                autoFocus
                className="mt-6 w-full rounded-xl px-4 py-3.5 text-base font-bold transition hover:brightness-105 active:scale-[0.99]"
                style={{
                  backgroundColor: "var(--order-accent, #22c55e)",
                  color: "var(--order-accent-contrast, #16130A)",
                  minHeight: "52px",
                }}
              >
                Закрыть
              </button>
              <p className="mt-2.5 text-[11px]" style={{ color: T.textMuted }}>
                Нажмите «Закрыть» или ✗, чтобы продолжить
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
