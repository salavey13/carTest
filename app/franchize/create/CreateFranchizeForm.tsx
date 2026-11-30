"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAppContext } from "@/contexts/AppContext";

import {
  type FranchizeConfigInput,
  loadFranchizeConfigBySlug,
  saveFranchizeConfig,
} from "@/app/franchize/actions";
// NEW: server action that actually inserts a row into public.crews.
// Used by the inline "create new crew" step (stage === "create").
import { createCrew } from "@/app/actions";
import { slugifyCrewName } from "@/app/franchize/lib/crew-slug";
import { getTelegramInitData } from "@/lib/telegram-webapp-init-data";
import { toast } from "sonner";

type Stage = "create" | "palette" | "content" | "map" | "ai" | "ops";

const TEMPLATE_PAYLOAD = {
  instruction: "Персонализируй этот franchize JSON под владельца и бренд. Сохрани структуру ключей.",
  franchize: {
    version: "2026-02-19-template-v2",
    enabled: true,
    slug: "your-slug",
    branding: { name: "YOUR BRAND", shortName: "YB", tagline: "Короткий слоган", logoUrl: "", centerLogoInHeader: true },
    theme: {
      mode: "pepperolli_dark",
      palette: {
        bgBase: "#0B0C10",
        bgCard: "#111217",
        borderSoft: "#24262E",
        accentMain: "#D99A00",
        accentMainHover: "#E2A812",
        textPrimary: "#F2F2F3",
        textSecondary: "#A7ABB4",
      },
      palettes: {
        dark: { bgBase: "#0B0C10", bgCard: "#111217", borderSoft: "#24262E", accentMain: "#D99A00", accentMainHover: "#E2A812", textPrimary: "#F2F2F3", textSecondary: "#A7ABB4" },
        light: { bgBase: "#F6F6F7", bgCard: "#FFFFFF", borderSoft: "#D4D8E1", accentMain: "#C78900", accentMainHover: "#D99A00", textPrimary: "#1A1B1F", textSecondary: "#4B5160" },
      },
    },
    header: { menuLinks: [] },
    contacts: { phone: "+7 900 000 00 00", telegram: "@oneBikePlsBot", address: "Город / Онлайн", map: { gps: "56.2042,43.7985", imageUrl: "", bounds: { top: 56.42, bottom: 56.08, left: 43.66, right: 44.12 } } },
    catalog: { groupOrder: ["Основное", "Дополнительно"] },
    order: { allowPromo: true, deliveryModes: ["pickup", "delivery"], paymentOptions: ["telegram_xtr", "card", "sbp", "cash"], defaultMode: "pickup" },
  },
};

const BOT_PROMPT = `Сделай персональный franchize JSON под владельца.
Сфокусируйся на: стиль, тексты, меню, контакты, tone of voice.
Верни только JSON без пояснений.`;

function toRgb(hex: string) {
  const cleaned = hex.trim().replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null;
  return {
    r: Number.parseInt(cleaned.slice(0, 2), 16),
    g: Number.parseInt(cleaned.slice(2, 4), 16),
    b: Number.parseInt(cleaned.slice(4, 6), 16),
  };
}

function relativeLuminance(hex: string) {
  const rgb = toRgb(hex);
  if (!rgb) return null;
  const normalize = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * normalize(rgb.r) + 0.7152 * normalize(rgb.g) + 0.0722 * normalize(rgb.b);
}

function contrastRatio(bg: string, fg: string) {
  const l1 = relativeLuminance(bg);
  const l2 = relativeLuminance(fg);
  if (l1 === null || l2 === null) return null;
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (light + 0.05) / (dark + 0.05);
}

function contrastLabel(ratio: number | null) {
  if (ratio === null) return "Проверьте формат #RRGGBB";
  if (ratio < 3) return "Контраст слабый — стоит поменять цвета";
  if (ratio < 4.5) return "Читаемость средняя — можно улучшить";
  return "Ок: хороший контраст";
}

function readPath<T>(obj: unknown, path: string[], fallback: T): T {
  let current: unknown = obj;
  for (const key of path) {
    if (!current || typeof current !== "object" || !(key in current)) return fallback;
    current = (current as Record<string, unknown>)[key];
  }
  return (current as T) ?? fallback;
}


type JsonValidationResult =
  | { ok: true; source: Record<string, unknown> }
  | { ok: false; message: string };

function validateAdvancedJson(rawJson: string): JsonValidationResult {
  if (!rawJson.trim()) {
    return { ok: false, message: "Поле Advanced JSON пустое. Вставьте JSON и повторите." };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (error) {
    const details = error instanceof Error ? error.message : "Неизвестная ошибка парсинга";
    return { ok: false, message: `JSON parse error: ${details}` };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, message: "Advanced JSON должен быть JSON-объектом верхнего уровня." };
  }

  const root = parsed as Record<string, unknown>;
  const source = (root.franchize ?? root) as unknown;
  if (!source || typeof source !== "object" || Array.isArray(source)) {
    return { ok: false, message: "Ключ franchize должен содержать JSON-объект." };
  }

  return { ok: true, source: source as Record<string, unknown> };
}

export default function CreateFranchizeForm({ initialSlug = "" }: { initialSlug?: string }) {
  const [form, setForm] = useState<FranchizeConfigInput>({
    slug: "",
    brandName: "VIP BIKE",
    tagline: "Маршрут начинается здесь",
    logoUrl: "",
    themeMode: "pepperolli_dark",
    bgBase: "#0B0C10",
    bgCard: "#111217",
    accentMain: "#D99A00",
    accentMainHover: "#E2A812",
    textPrimary: "#F2F2F3",
    textSecondary: "#A7ABB4",
    borderSoft: "#24262E",
    lightBgBase: "#F6F6F7",
    lightBgCard: "#FFFFFF",
    lightAccentMain: "#C78900",
    lightAccentMainHover: "#D99A00",
    lightTextPrimary: "#1A1B1F",
    lightTextSecondary: "#4B5160",
    lightBorderSoft: "#D4D8E1",
    phone: "",
    email: "",
    address: "",
    telegram: "",
    mapGps: "56.20420451632873, 43.798582127051695",
    mapImageUrl: "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/about/IMG_20250721_203250-d268820b-f598-42ce-b8af-60689a7cc79e.jpg",
    mapBoundsTop: "56.42",
    mapBoundsBottom: "56.08",
    mapBoundsLeft: "43.66",
    mapBoundsRight: "44.12",
    socialLinksText: "Telegram|https://t.me/oneBikePlsBot",
    menuLinksText: "Каталог|/franchize/{slug}\nО нас|/franchize/{slug}/about\nКонтакты|/franchize/{slug}/contacts\nКорзина|/franchize/{slug}/cart",
    categoryOrderText: "Электроэндуро, Город, Туризм, Экип",
    promoBannersText: "weekend-boost|Выходные на байке|Скидка 10% на выходные|WEEKEND10|/franchize/{slug}#catalog-sections||2026-02-01|2026-12-31|90|Забрать скидку",
    adCardsText: "safety-kit|Экипировка PRO|Подбор шлема и защиты перед выдачей|/franchize/{slug}/about||Безопасность|2026-02-01|2026-12-31|70|Смотреть детали",
    allowPromo: true,
    deliveryModesText: "pickup, delivery",
    paymentOptionsText: "telegram_xtr, card, sbp, cash",
    defaultMode: "pickup",
    issuerName: "",
    issuerRepresentative: "",
    includedMileage: "200",
    overageRateRub: "30",
    bikeValueRub: "700000",
    bikeValueWords: "Семьсот тысяч",
    lateReturnPenaltyRub: "5000",
    returnAddress: "г. Нижний Новгород, ул. Стригинский переулок, дом 13б",
    contractDefaultsJson: "",
    docTemplatesJson: "",
    advancedJson: "",
    storageEnabled: false,
    storageAddress: "",
    storageDefaultMonthlyPriceRub: "2000",
  });
  const [message, setMessage] = useState("Укажите slug, подберите цвета, проверьте локально и сохраните.");
  const [canEdit, setCanEdit] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isLoadingConfig, setIsLoadingConfig] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [lookupSlug, setLookupSlug] = useState(initialSlug);
  const [loadedSlug, setLoadedSlug] = useState<string | null>(null);

  const { dbUser, user, userCrewInfo, refreshDbUser } = useAppContext();
  const actorUserId = dbUser?.user_id ?? (user?.id ? String(user.id) : "");

  // Drafts are isolated by the last successfully loaded crew, not by the
  // editable lookup field. Typing another slug must never copy one crew's
  // unsaved config into another crew's draft.
  const draftKeyForSlug = useCallback((slug: string) => `franchize-config-draft:${actorUserId || "anonymous"}:${slug.trim().toLowerCase()}`, [actorUserId]);
  const skipNextDraftWriteRef = useRef(false);
  useEffect(() => {
    const slug = loadedSlug;
    if (!actorUserId || !slug || form.slug.trim().toLowerCase() !== slug || skipNextDraftWriteRef.current) {
      if (skipNextDraftWriteRef.current) skipNextDraftWriteRef.current = false;
      return;
    }
    try {
      localStorage.setItem(draftKeyForSlug(slug), JSON.stringify(form));
    } catch { /* storage full or disabled */ }
  }, [form, loadedSlug, actorUserId, draftKeyForSlug]);
  // Keep the first render identical on server and client; query-derived stage
  // changes happen after hydration through initialSlug below.
  const [stage, setStage] = useState<Stage>("create");
  // ── Inline "create new crew" form state ──
  // Mirrors the fields in app/wblanding/components/CrewCreationForm.tsx so the
  // user can create a crew directly from /franchize/create without bouncing
  // to /wblanding. After createCrew() succeeds we:
  //   1. refresh dbUser so userCrewInfo updates with the new slug,
  //   2. setForm({ slug: newSlug }) + onLoad(newSlug) so the customization
  //      editor loads the freshly-created crew (canEdit becomes true),
  //   3. switch stage to "palette".
  const [createName, setCreateName] = useState("");
  const [createSlug, setCreateSlug] = useState("");
  const [createSlugEdited, setCreateSlugEdited] = useState(false);
  const [createDescription, setCreateDescription] = useState("");
  const [createLogoUrl, setCreateLogoUrl] = useState("");
  const [createHqLocation, setCreateHqLocation] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  // Keep client preview and server-side slug normalization identical.
  const generateSlug = slugifyCrewName;

  useEffect(() => {
    if (!createSlugEdited) setCreateSlug(generateSlug(createName));
  }, [createName, createSlugEdited]);

  const initialLoadKeyRef = useRef("");
  const loadRequestIdRef = useRef(0);

  const isDark = useMemo(() => form.themeMode.toLowerCase().includes("dark"), [form.themeMode]);

  // task227b: форма живёт ТОЛЬКО на /franchize/create (проверено — один
  // импортёр), и страница теперь всегда тёмная. var(--franchize-*) тут
  // резолвились в СВЕТЛЫЕ :root-дефолты globals.css (у страницы нет .dark) —
  // это и был «несогласованный light». Литералы = бывшие тёмные фолбэки.
  const ui = useMemo(
    () => ({
      pageBg: "#0B0C10",
      cardBg: "#111217",
      sectionBg: "color-mix(in srgb, #111217 85%, transparent)",
      border: "#24262E",
      text: "#F2F2F3",
      muted: "#A7ABB4",
      accent: "#D99A00",
      accentText: "#16130A",
      inputBg: "#0B0C10",
    }),
    [],
  );

  const contrastChecks = useMemo(
    () => [
      { label: "Заголовки", ratio: contrastRatio(form.bgCard, form.textPrimary) },
      { label: "Вторичный текст", ratio: contrastRatio(form.bgCard, form.textSecondary) },
      { label: "Кнопка акцента", ratio: contrastRatio(form.accentMain, "#16130A") },
    ],
    [form.bgCard, form.textPrimary, form.textSecondary, form.accentMain],
  );
  const lightContrastChecks = useMemo(
    () => [
      { label: "Light заголовки", ratio: contrastRatio(form.lightBgCard, form.lightTextPrimary) },
      { label: "Light вторичный текст", ratio: contrastRatio(form.lightBgCard, form.lightTextSecondary) },
      { label: "Light кнопка акцента", ratio: contrastRatio(form.lightAccentMain, "#16130A") },
    ],
    [form.lightBgCard, form.lightTextPrimary, form.lightTextSecondary, form.lightAccentMain],
  );
  const launchChecks = useMemo(
    () => {
      const hasSlug = form.slug.trim().length >= 2;
      const hasBrand = form.brandName.trim().length >= 2;
      const hasTagline = form.tagline.trim().length >= 2;
      const telegramHandle = form.telegram.trim().replace(/^@/, "");
      const hasContacts = form.phone.replace(/\D/g, "").length >= 7 && telegramHandle.length >= 3 && !/\s/.test(telegramHandle);
      const gpsTextParts = form.mapGps.split(",").map((part) => part.trim());
      const gpsParts = gpsTextParts.map(Number);
      const hasGps = gpsTextParts.length === 2 && gpsTextParts.every(Boolean)
        && Number.isFinite(gpsParts[0]) && Number.isFinite(gpsParts[1])
        && Math.abs(gpsParts[0]) <= 90 && Math.abs(gpsParts[1]) <= 180;
      let hasMapImage = false;
      try {
        const parsedMapUrl = new URL(form.mapImageUrl);
        hasMapImage = parsedMapUrl.protocol === "https:" || parsedMapUrl.protocol === "http:";
      } catch { /* invalid map image URL */ }
      const hasMap = hasGps && hasMapImage;
      const hasMenuLinks = form.menuLinksText.split("\n").some((line) => {
        const separator = line.indexOf("|");
        if (separator < 1) return false;
        const label = line.slice(0, separator).trim();
        const href = line.slice(separator + 1).trim();
        return Boolean(label) && (href === "/franchize/{slug}" || href === `/franchize/${form.slug}`);
      });
      const hasCategories = form.categoryOrderText.split(",").map((x) => x.trim()).filter(Boolean).length >= 3;
      const contrastRatios = [
        contrastRatio(form.bgCard, form.textPrimary),
        contrastRatio(form.bgCard, form.textSecondary),
        contrastRatio(form.lightBgCard, form.lightTextPrimary),
        contrastRatio(form.lightBgCard, form.lightTextSecondary),
      ];
      const hasContrast = contrastRatios.every((ratio) => (ratio ?? 0) >= 4.5)
        && (contrastRatio(form.accentMain, "#16130A") ?? 0) >= 3
        && (contrastRatio(form.lightAccentMain, "#16130A") ?? 0) >= 3;
      const checks = [
        { id: "slug", label: "Slug экипажа + бренд", done: hasSlug && hasBrand && hasTagline, hint: "Задайте slug, название и читаемый слоган." },
        { id: "contacts", label: "Контакты для Telegram", done: hasContacts, hint: "Добавьте телефон + Telegram @handle." },
        { id: "map", label: "VibeMap комплект", done: hasMap, hint: "Проверьте координаты и ссылку на карту." },
        { id: "menu", label: "Маршрутная сетка /franchize/{slug}", done: hasMenuLinks, hint: "В меню должна быть основная ссылка /franchize/{slug}." },
        { id: "catalog", label: "Каталог готов к запуску", done: hasCategories, hint: "Укажите минимум 3 категории для витрины и фильтров." },
        { id: "contrast", label: "Контраст тёмной/светлой темы", done: hasContrast, hint: "Цель: контраст 4.5+ для главного текста в обеих темах." },
      ];
      const doneCount = checks.filter((item) => item.done).length;
      const score = Math.round((doneCount / checks.length) * 100);
      return {
        checks,
        score,
        doneCount,
        blockers: checks.filter((item) => !item.done),
      };
    },
    [
      form.slug,
      form.brandName,
      form.tagline,
      form.phone,
      form.telegram,
      form.mapGps,
      form.mapImageUrl,
      form.menuLinksText,
      form.categoryOrderText,
      form.bgCard,
      form.textPrimary,
      form.lightBgCard,
      form.lightTextPrimary,
      form.textSecondary,
      form.lightTextSecondary,
      form.accentMain,
      form.lightAccentMain,
    ],
  );


  const paletteRows: Array<{ label: string; keyName: keyof FranchizeConfigInput }> = [
    { label: "Фон страницы", keyName: "bgBase" },
    { label: "Фон карточек", keyName: "bgCard" },
    { label: "Границы", keyName: "borderSoft" },
    { label: "Основной цвет кнопок", keyName: "accentMain" },
    { label: "Основной цвет кнопок (hover)", keyName: "accentMainHover" },
    { label: "Главный текст", keyName: "textPrimary" },
    { label: "Вторичный текст", keyName: "textSecondary" },
  ];

  const lightPaletteRows: Array<{ label: string; keyName: keyof FranchizeConfigInput }> = [
    { label: "Light фон страницы", keyName: "lightBgBase" },
    { label: "Light фон карточек", keyName: "lightBgCard" },
    { label: "Light границы", keyName: "lightBorderSoft" },
    { label: "Light основной цвет кнопок", keyName: "lightAccentMain" },
    { label: "Light основной цвет кнопок (hover)", keyName: "lightAccentMainHover" },
    { label: "Light главный текст", keyName: "lightTextPrimary" },
    { label: "Light вторичный текст", keyName: "lightTextSecondary" },
  ];

  const updateField = <K extends keyof FranchizeConfigInput>(key: K, value: FranchizeConfigInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      const errorKey = key as string;
      if (!prev[errorKey]) return prev;
      const next = { ...prev };
      delete next[errorKey];
      return next;
    });
  };

  const copyToClipboard = async (value: string, successText: string) => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Буфер обмена недоступен в этом браузере.");
      await navigator.clipboard.writeText(value);
      setMessage(successText);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не удалось скопировать текст.");
    }
  };

  const applyAdvancedJsonLocally = () => {
    const validation = validateAdvancedJson(form.advancedJson ?? "");
    if (!validation.ok) {
      setMessage(validation.message);
      return;
    }

    const source = validation.source;
    const importedThemeMode = String(readPath(source, ["theme", "mode"], form.themeMode));
    const importedIsLight = importedThemeMode.toLowerCase().includes("light");
    const currentPalette = readPath(source, ["theme", "palette"], {} as Record<string, unknown>);
    const darkPalette = readPath(source, ["theme", "palettes", "dark"], {} as Record<string, unknown>);
    const lightPalette = readPath(source, ["theme", "palettes", "light"], {} as Record<string, unknown>);
    const color = (palette: Record<string, unknown>, key: string, fallback: string) =>
      typeof palette[key] === "string" ? palette[key] as string : fallback;
    const darkColor = (key: string, fallback: string) => importedIsLight
      ? color(darkPalette, key, fallback)
      : color(currentPalette, key, color(darkPalette, key, fallback));
    const lightColor = (key: string, fallback: string) => importedIsLight
      ? color(currentPalette, key, color(lightPalette, key, fallback))
      : color(lightPalette, key, fallback);
    const rowsToText = (value: unknown, keys: string[]) => Array.isArray(value)
      ? value.map((entry) => keys.map((key) => {
          const field = entry && typeof entry === "object" && !Array.isArray(entry)
            ? (entry as Record<string, unknown>)[key]
            : "";
          return field == null ? "" : String(field);
        }).join("|")).join("\n")
      : null;
    const importedMenu = readPath<unknown>(source, ["header", "menuLinks"], null);
    const importedSocial = readPath<unknown>(source, ["footer", "socialLinks"], null);
    const importedPromos = readPath<unknown>(source, ["catalog", "promoBanners"], null);
    const importedAds = readPath<unknown>(source, ["catalog", "adCards"], null);
    const importedCategories = readPath<unknown>(source, ["catalog", "groupOrder"], null);
    const importedDeliveryModes = readPath<unknown>(source, ["order", "deliveryModes"], null);
    const importedPaymentOptions = readPath<unknown>(source, ["order", "paymentOptions"], null);
    const importedAllowPromo = readPath<unknown>(source, ["order", "allowPromo"], null);
    const importedStorageEnabled = readPath<unknown>(source, ["storage", "enabled"], null);

    setForm((prev) => ({
      ...prev,
      brandName: readPath(source, ["branding", "name"], prev.brandName),
      tagline: readPath(source, ["branding", "tagline"], prev.tagline),
      logoUrl: readPath(source, ["branding", "logoUrl"], prev.logoUrl),
      themeMode: importedThemeMode,
      bgBase: darkColor("bgBase", prev.bgBase),
      bgCard: darkColor("bgCard", prev.bgCard),
      borderSoft: darkColor("borderSoft", prev.borderSoft),
      accentMain: darkColor("accentMain", prev.accentMain),
      accentMainHover: darkColor("accentMainHover", prev.accentMainHover),
      textPrimary: darkColor("textPrimary", prev.textPrimary),
      textSecondary: darkColor("textSecondary", prev.textSecondary),
      lightBgBase: lightColor("bgBase", prev.lightBgBase),
      lightBgCard: lightColor("bgCard", prev.lightBgCard),
      lightBorderSoft: lightColor("borderSoft", prev.lightBorderSoft),
      lightAccentMain: lightColor("accentMain", prev.lightAccentMain),
      lightAccentMainHover: lightColor("accentMainHover", prev.lightAccentMainHover),
      lightTextPrimary: lightColor("textPrimary", prev.lightTextPrimary),
      lightTextSecondary: lightColor("textSecondary", prev.lightTextSecondary),
      phone: readPath(source, ["contacts", "phone"], prev.phone),
      email: readPath(source, ["contacts", "email"], prev.email),
      address: readPath(source, ["contacts", "address"], prev.address),
      telegram: readPath(source, ["contacts", "telegram"], prev.telegram),
      mapGps: readPath(source, ["contacts", "map", "gps"], prev.mapGps),
      mapImageUrl: readPath(source, ["contacts", "map", "imageUrl"], prev.mapImageUrl),
      mapBoundsTop: String(readPath(source, ["contacts", "map", "bounds", "top"], prev.mapBoundsTop)),
      mapBoundsBottom: String(readPath(source, ["contacts", "map", "bounds", "bottom"], prev.mapBoundsBottom)),
      mapBoundsLeft: String(readPath(source, ["contacts", "map", "bounds", "left"], prev.mapBoundsLeft)),
      mapBoundsRight: String(readPath(source, ["contacts", "map", "bounds", "right"], prev.mapBoundsRight)),
      socialLinksText: Array.isArray(importedSocial)
        ? importedSocial.map((entry) => {
            const item = entry && typeof entry === "object" ? entry as Record<string, unknown> : {};
            return `${String(item.label ?? "")}|${String(item.href ?? "")}`;
          }).filter((line) => line !== "|").join("\n")
        : prev.socialLinksText,
      menuLinksText: Array.isArray(importedMenu)
        ? importedMenu.map((entry) => {
            const item = entry && typeof entry === "object" ? entry as Record<string, unknown> : {};
            return `${String(item.label ?? "")}|${String(item.href ?? "")}`;
          }).filter((line) => line !== "|").join("\n")
        : prev.menuLinksText,
      categoryOrderText: Array.isArray(importedCategories) ? importedCategories.map(String).join(", ") : prev.categoryOrderText,
      promoBannersText: rowsToText(importedPromos, ["id", "title", "subtitle", "code", "href", "imageUrl", "activeFrom", "activeTo", "priority", "ctaLabel"]) ?? prev.promoBannersText,
      adCardsText: rowsToText(importedAds, ["id", "title", "subtitle", "href", "imageUrl", "badge", "activeFrom", "activeTo", "priority", "ctaLabel"]) ?? prev.adCardsText,
      allowPromo: typeof importedAllowPromo === "boolean" ? importedAllowPromo : prev.allowPromo,
      deliveryModesText: Array.isArray(importedDeliveryModes) ? importedDeliveryModes.map(String).join(", ") : prev.deliveryModesText,
      paymentOptionsText: Array.isArray(importedPaymentOptions) ? importedPaymentOptions.map(String).join(", ") : prev.paymentOptionsText,
      defaultMode: readPath(source, ["order", "defaultMode"], prev.defaultMode),
      storageEnabled: typeof importedStorageEnabled === "boolean" ? importedStorageEnabled : prev.storageEnabled,
      storageAddress: readPath(source, ["storage", "address"], prev.storageAddress),
      storageDefaultMonthlyPriceRub: String(readPath(source, ["storage", "defaultMonthlyPriceRub"], prev.storageDefaultMonthlyPriceRub)),
    }));
    setMessage("JSON применён локально: оформление, меню, каталог, заказы и карта обновлены в черновике.");
  };


  const onLoad = useCallback(async (slugOverride?: string): Promise<boolean> => {
    const slugCandidate = slugOverride ?? lookupSlug;
    const normalizedCandidate = typeof slugCandidate === "string" ? slugCandidate.trim() : "";
    if (!normalizedCandidate) {
      setMessage("Введите slug экипажа, который хотите открыть.");
      return false;
    }
    const requestId = ++loadRequestIdRef.current;
    setIsLoadingConfig(true);
    const slugToLoad = normalizedCandidate.toLowerCase();
    try {
      const result = await loadFranchizeConfigBySlug(slugToLoad, actorUserId, getTelegramInitData());
      if (requestId !== loadRequestIdRef.current) return false;
      if (!result.ok || !result.data) {
        setMessage(result.message);
        return false;
      }

      const loadedCrewSlug = String(result.data.slug || slugToLoad).trim().toLowerCase();
      let nextForm = { ...result.data, slug: loadedCrewSlug };
      let restoredDraft = false;
      try {
        const saved = actorUserId ? localStorage.getItem(draftKeyForSlug(loadedCrewSlug)) : null;
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && parsed.slug === loadedCrewSlug) {
            nextForm = { ...nextForm, ...parsed, slug: loadedCrewSlug };
            restoredDraft = true;
          }
        }
      } catch { /* ignore corrupt or unavailable local draft */ }

      setForm(nextForm);
      setLoadedSlug(loadedCrewSlug);
      setLookupSlug(loadedCrewSlug);
      setCanEdit(Boolean(result.canEdit));
      setMessage(restoredDraft ? "Черновик этого экипажа восстановлен. Проверьте изменения и сохраните." : result.message);
      return true;
    } catch (error) {
      if (requestId === loadRequestIdRef.current) {
        setMessage(error instanceof Error ? error.message : "Не удалось загрузить настройки экипажа.");
      }
      return false;
    } finally {
      if (requestId === loadRequestIdRef.current) setIsLoadingConfig(false);
    }
  }, [actorUserId, lookupSlug, draftKeyForSlug]);

  const onSave = () => {
    if (isSaving) return;
    if (isLoadingConfig) {
      setMessage("Дождитесь завершения загрузки настроек экипажа.");
      return;
    }
    if (!actorUserId || !canEdit) {
      setMessage("Режим просмотра: сохранять может владелец, администратор экипажа или администратор платформы.");
      return;
    }

    const payloadSlugForDraft = form.slug.trim();
    setIsSaving(true);
    void (async () => {
      try {
        const result = await saveFranchizeConfig(form, actorUserId, getTelegramInitData());
        setMessage(result.message);
        setFieldErrors(result.errors || {});
        if (result.data) setForm(result.data);
        if (typeof result.canEdit === "boolean") setCanEdit(result.canEdit);
        if (result.ok) {
          skipNextDraftWriteRef.current = true;
          try { localStorage.removeItem(draftKeyForSlug(payloadSlugForDraft)); } catch { /* ignore */ }
        }
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Не удалось сохранить настройки. Попробуйте ещё раз.");
      } finally {
        setIsSaving(false);
      }
    })();
  };

  const handleCreateCrew = useCallback(async () => {
    if (!actorUserId) {
      toast.error("Войдите в систему, чтобы создать экипаж.");
      return;
    }
    if (!createName.trim() || !createSlug.trim()) {
      toast.error("Название и slug обязательны.");
      return;
    }
    setIsCreating(true);
    try {
      const result = await createCrew({
        name: createName.trim(),
        slug: createSlug.trim(),
        description: createDescription.trim(),
        logo_url: createLogoUrl.trim(),
        owner_id: actorUserId,
        hq_location: createHqLocation.trim(),
        initData: getTelegramInitData(),
      });
      if (!result.success || !result.data) {
        toast.error(result.error || "Ошибка создания экипажа.");
        return;
      }
      toast.success(`Экипаж "${result.data.name}" создан! Теперь настройте оформление.`);
      if (result.warning) toast.warning(result.warning);
      const newSlug = result.data.slug || createSlug.trim();
      // Reset the inline creator so owners can add another crew without
      // inheriting the previous name or a manually edited slug.
      setCreateName("");
      setCreateSlug("");
      setCreateSlugEdited(false);
      setCreateDescription("");
      setCreateLogoUrl("");
      setCreateHqLocation("");
      // Refresh dbUser so userCrewInfo picks up the new slug
      if (refreshDbUser) {
        try { await refreshDbUser(); } catch { /* creation already succeeded; continue to the new crew */ }
      }
      // Update URL first so a reload can recover even if the editor fetch fails.
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.set("slug", newSlug);
        url.searchParams.set("just_created", "1");
        window.history.replaceState({}, "", url.toString());
      }
      setLookupSlug(newSlug);
      const loaded = await onLoad(newSlug);
      if (!loaded) {
        setStage("create");
        toast.error("Экипаж создан, но настройки не загрузились. Повторите загрузку по slug выше.");
        return;
      }
      setStage("palette");
    } catch (e) {
      toast.error("Ошибка создания: " + (e instanceof Error ? e.message : String(e)));
    } finally {
      setIsCreating(false);
    }
  }, [actorUserId, createName, createSlug, createDescription, createLogoUrl, createHqLocation, onLoad, refreshDbUser]);


  useEffect(() => {
    const normalized = String(initialSlug || "").trim();
    if (!normalized) return;
    // Re-run once when Telegram identity finishes resolving. The first
    // anonymous load is safe/read-only; the authenticated reload unlocks
    // owner editing without requiring a manual refresh.
    const loadKey = `${normalized.toLowerCase()}:${actorUserId || "anonymous"}`;
    if (initialLoadKeyRef.current === loadKey) return;
    initialLoadKeyRef.current = loadKey;
    setStage("palette");
    setLookupSlug(normalized);
    void onLoad(normalized);
  }, [initialSlug, actorUserId, onLoad]);

  const sectionClass = "rounded-2xl border p-4";
  const inputClass = "w-full rounded-xl border px-3 py-2 text-sm outline-none transition";
  const fieldErrorText = (key: string) => fieldErrors[key]?.[0];
  const inputStyleFor = (key: string) => ({
    borderColor: fieldErrorText(key) ? "#F87171" : ui.border,
    backgroundColor: ui.inputBg,
    color: ui.text,
  });
  const renderFieldError = (key: string) =>
    fieldErrorText(key) ? (
      <span className="mt-1 block text-xs" style={{ color: "#F87171" }}>{fieldErrorText(key)}</span>
    ) : null;

  const stageLabels: Record<Stage, string> = {
    create: "Команда",
    palette: "Дизайн",
    content: "Контент",
    map: "Связь и карта",
    ai: "Расширенно",
    ops: "Запуск",
  };

  const isStageComplete = (stageToCheck: Stage): boolean => {
    switch (stageToCheck) {
      case "create":
        return Boolean(userCrewInfo?.slug || form.slug);
      case "palette":
        return Boolean(form.bgBase && form.accentMain && form.textPrimary);
      case "content":
        return Boolean(form.brandName && form.phone && form.address);
      case "map":
        return Boolean(launchChecks.checks.find((check) => check.id === "map")?.done);
      case "ai":
        return Boolean(form.advancedJson);
      case "ops":
        return launchChecks.score === 100;
      default:
        return false;
    }
  };

  return (
    // styling-fix: removed self-contained card wrapper — form now blends into the parent
    // FranchizePageShell. No rounded-3xl border card; just a flat flex column.
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <header className="flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between" style={{ borderColor: ui.border, background: `linear-gradient(120deg, ${ui.pageBg}, ${ui.cardBg})` }}>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: ui.accent }}>FRANCHIZE · VIBERIDER</p>
          <h1 className="mt-1 text-2xl font-semibold" style={{ color: ui.text }}>Настройка витрины</h1>
          <p className="mt-1 text-sm" style={{ color: ui.muted }}>Основное — в нескольких простых шагах. Тонкие настройки спрятаны ниже.</p>
        </div>
        {form.slug ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg border px-2.5 py-1.5 font-mono text-xs" style={{ borderColor: ui.border, color: ui.muted }}>{form.slug}</span>
            <Link href={`/franchize/${form.slug}`} target="_blank" className="rounded-lg px-3 py-2 text-sm font-semibold" style={{ backgroundColor: ui.accent, color: ui.accentText }}>
              Открыть витрину ↗
            </Link>
          </div>
        ) : null}
      </header>

      <nav aria-label="Разделы настройки" className="flex gap-1 overflow-x-auto rounded-xl border p-1.5" style={{ borderColor: ui.border, backgroundColor: ui.sectionBg }}>
        {(Object.keys(stageLabels) as Stage[]).map((key, index) => {
          const complete = isStageComplete(key);
          const active = stage === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setStage(key)}
              aria-current={active ? "step" : undefined}
              className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition"
              style={{ backgroundColor: active ? `${ui.accent}22` : "transparent", color: active ? ui.accent : complete ? ui.text : ui.muted }}
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px]" style={{ backgroundColor: complete ? ui.accent : ui.cardBg, color: complete ? ui.accentText : ui.muted, border: `1px solid ${complete ? ui.accent : ui.border}` }}>
                {complete ? "✓" : index + 1}
              </span>
              {stageLabels[key]}
            </button>
          );
        })}
      </nav>

      {isLoadingConfig && (
        <div className={`${sectionClass} grid gap-3`} style={{ borderColor: ui.border, backgroundColor: ui.sectionBg }}>
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-10 animate-pulse rounded-xl" style={{ backgroundColor: `${ui.muted}22` }} />
          ))}
          <p className="text-sm" style={{ color: ui.muted }}>Загружаю конфиг экипажа...</p>
        </div>
      )}

      {stage === "create" && (
        <form
          id="create-crew-form"
          onSubmit={(event) => { event.preventDefault(); void handleCreateCrew(); }}
          className={`${sectionClass} grid gap-4`}
          style={{ borderColor: ui.accent, backgroundColor: ui.sectionBg }}
        >
          <div>
            <h2 className="text-lg font-medium" style={{ color: ui.text }}>Создать новый экипаж</h2>
            <p className="mt-1 text-sm" style={{ color: ui.muted }}>
              Заполните название и slug — экипаж сразу появится в базе, и вы сможете настроить оформление на следующих вкладках.
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <label className="text-sm" style={{ color: ui.text }}>
              Название экипажа *
              <input
                required
                autoFocus
                className={`${inputClass} mt-1`}
                style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }}
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="Мотопрокат Нижний Новгород"
                disabled={isCreating}
              />
            </label>
            <label className="text-sm" style={{ color: ui.text }}>
              Адрес страницы *
              <div className="mt-1 flex items-center gap-2">
                <input
                  required
                  minLength={2}
                  maxLength={63}
                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                  className={inputClass}
                  style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }}
                  value={createSlug}
                  onChange={(e) => { setCreateSlug(e.target.value.toLowerCase()); setCreateSlugEdited(true); }}
                  placeholder="motoprokat-nn"
                  disabled={isCreating}
                />
                <button type="button" onClick={() => setCreateSlugEdited(false)} disabled={isCreating || !createName.trim()} className="shrink-0 rounded-lg border px-2.5 py-2 text-xs" style={{ borderColor: ui.border, color: ui.muted }}>Авто</button>
              </div>
              <span className="mt-1 block text-[11px]" style={{ color: ui.muted }}>Латиница, цифры и дефисы · адрес /franchize/{createSlug || "ваш-экипаж"}</span>
            </label>
          </div>

          <details className="rounded-xl border p-3" style={{ borderColor: ui.border, backgroundColor: ui.cardBg }}>
            <summary className="cursor-pointer text-sm font-medium" style={{ color: ui.text }}>Дополнительно · описание, логотип и штаб</summary>
            <div className="mt-3 grid gap-3">
              <label className="text-sm" style={{ color: ui.text }}>
                Описание
                <textarea
                  className={`${inputClass} mt-1`}
                  style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text, minHeight: "80px" }}
                  value={createDescription}
                  onChange={(e) => setCreateDescription(e.target.value)}
                  placeholder="Чем занимается ваш экипаж?"
                  disabled={isCreating}
                />
              </label>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="text-sm" style={{ color: ui.text }}>
                  URL логотипа
                  <input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={createLogoUrl} onChange={(e) => setCreateLogoUrl(e.target.value)} placeholder="https://…/logo.png" disabled={isCreating} />
                </label>
                <label className="text-sm" style={{ color: ui.text }}>
                  Координаты штаба
                  <input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={createHqLocation} onChange={(e) => setCreateHqLocation(e.target.value)} placeholder="56.2964,43.9464" disabled={isCreating} />
                </label>
              </div>
            </div>
          </details>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={isCreating || !actorUserId}
              className="rounded-xl px-5 py-3 text-sm font-bold transition hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: ui.accent, color: ui.accentText }}
            >
              {isCreating ? "Создаём…" : "Создать экипаж"}
            </button>
            {!actorUserId && (
              <p className="text-xs" style={{ color: ui.muted }}>
                Войдите через Telegram, чтобы создать экипаж.
              </p>
            )}
            {userCrewInfo?.slug && (
              <p className="text-xs" style={{ color: ui.muted }}>
                У вас уже есть экипаж <code style={{ color: ui.accent }}>{userCrewInfo.slug}</code> —
                загрузите его по slug выше или создайте ещё один.
              </p>
            )}
          </div>
        </form>
      )}

      <section className="grid gap-2 rounded-xl border p-3 sm:grid-cols-[1fr_auto] sm:items-end" style={{ borderColor: ui.border, backgroundColor: ui.sectionBg }}>
        <label className="text-xs font-medium" style={{ color: ui.muted }}>Открыть настройки другого экипажа
          <input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={lookupSlug} onChange={(e) => setLookupSlug(e.target.value)} placeholder="например, vip-bike" aria-label="Slug экипажа" disabled={isLoadingConfig} />
        </label>
        <button type="button" disabled={isLoadingConfig || !lookupSlug.trim()} className="rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50" style={{ backgroundColor: ui.accent, color: ui.accentText }} onClick={() => void onLoad()}>Загрузить</button>
      </section>

      {stage === "palette" && (
        <section className={`${sectionClass} grid gap-3`} style={{ borderColor: ui.border, backgroundColor: ui.sectionBg }}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-medium" style={{ color: ui.text }}>Внешний вид витрины</h2>
              <p className="mt-1 text-xs" style={{ color: ui.muted }}>Выберите режим и настройте основные цвета.</p>
            </div>
            <div className="flex gap-1 rounded-xl border p-1" style={{ borderColor: ui.border }}>
              <button type="button" aria-pressed={isDark} onClick={() => updateField("themeMode", "pepperolli_dark")} className="rounded-lg px-3 py-2 text-xs font-semibold" style={{ backgroundColor: isDark ? `${ui.accent}22` : "transparent", color: isDark ? ui.accent : ui.muted }}>Тёмная</button>
              <button type="button" aria-pressed={!isDark} onClick={() => updateField("themeMode", "pepperolli_light")} className="rounded-lg px-3 py-2 text-xs font-semibold" style={{ backgroundColor: !isDark ? `${ui.accent}22` : "transparent", color: !isDark ? ui.accent : ui.muted }}>Светлая</button>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {paletteRows.map((row) => (
              <div key={row.keyName} className="rounded-xl border p-3" style={{ borderColor: ui.border }}>
                <p className="text-sm font-medium">{row.label}</p>
                <div className="mt-2 flex items-center gap-2">
                  <input type="color" value={String(form[row.keyName])} onChange={(e) => updateField(row.keyName, e.target.value)} className="h-9 w-12 rounded border" style={{ borderColor: ui.border }} />
                  <input className={inputClass} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={String(form[row.keyName])} onChange={(e) => updateField(row.keyName, e.target.value)} />
                </div>
                <div className="mt-2 h-8 rounded border" style={{ borderColor: ui.border, backgroundColor: String(form[row.keyName]) }} />
              </div>
            ))}
          </div>

          <details className="rounded-xl border p-3" style={{ borderColor: ui.border }}>
            <summary className="cursor-pointer text-sm font-medium" style={{ color: ui.text }}>Светлая тема · тонкая настройка</summary>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {lightPaletteRows.map((row) => (
                <div key={row.keyName} className="rounded-xl border p-3" style={{ borderColor: ui.border }}>
                  <p className="text-sm font-medium">{row.label}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <input type="color" aria-label={row.label} value={String(form[row.keyName])} onChange={(e) => updateField(row.keyName, e.target.value)} className="h-9 w-12 rounded border" style={{ borderColor: ui.border }} />
                    <input aria-label={row.label + " HEX"} className={inputClass} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={String(form[row.keyName])} onChange={(e) => updateField(row.keyName, e.target.value)} />
                  </div>
                  <div className="mt-2 h-8 rounded border" style={{ borderColor: ui.border, backgroundColor: String(form[row.keyName]) }} />
                </div>
              ))}
            </div>
          </details>
          <div className="rounded-xl border p-3" style={{ borderColor: isDark ? form.borderSoft : form.lightBorderSoft, backgroundColor: isDark ? form.bgBase : form.lightBgBase, color: isDark ? form.textPrimary : form.lightTextPrimary }}>
            <p className="text-xs uppercase tracking-[0.12em]" style={{ color: isDark ? form.accentMain : form.lightAccentMain }}>Предпросмотр · {isDark ? "тёмная" : "светлая"} тема</p>
            <div className="mt-2 rounded-lg border p-3" style={{ borderColor: isDark ? form.borderSoft : form.lightBorderSoft, backgroundColor: isDark ? form.bgCard : form.lightBgCard }}>
              <h4 className="font-semibold" style={{ color: isDark ? form.textPrimary : form.lightTextPrimary }}>{form.brandName || "Название экипажа"}</h4>
              <p className="mt-1 text-sm" style={{ color: isDark ? form.textSecondary : form.lightTextSecondary }}>{form.tagline || "Ваш слоган появится здесь"}</p>
              <button type="button" className="mt-2 rounded-lg px-3 py-2 text-sm font-semibold" style={{ backgroundColor: isDark ? form.accentMain : form.lightAccentMain, color: "#16130A" }}>Основное действие</button>
            </div>
          </div>
          <div className="rounded-xl border p-3 text-sm" style={{ borderColor: ui.border, backgroundColor: ui.inputBg }}>
            <p className="font-semibold">Проверка контраста</p>
            <ul className="mt-2 space-y-1">{contrastChecks.map((check) => <li key={check.label}>{check.label}: {check.ratio ? check.ratio.toFixed(2) : "n/a"} — {contrastLabel(check.ratio)}</li>)}{lightContrastChecks.map((check) => <li key={check.label}>{check.label}: {check.ratio ? check.ratio.toFixed(2) : "n/a"} — {contrastLabel(check.ratio)}</li>)}</ul>
          </div>
        </section>
      )}

      {stage === "content" && (
        <section className={`${sectionClass} grid gap-3 md:grid-cols-3`} style={{ borderColor: ui.border, backgroundColor: ui.sectionBg }}>
          <h2 className="md:col-span-3 text-lg font-medium" style={{ color: ui.text }}>Тексты, контакты, меню, заказ</h2>
          <label className="text-sm">Название бренда<input className={inputClass} style={inputStyleFor("brandName")} value={form.brandName} onChange={(e) => updateField("brandName", e.target.value)} />{renderFieldError("brandName")}</label>
          <label className="text-sm">Слоган<input className={inputClass} style={inputStyleFor("tagline")} value={form.tagline} onChange={(e) => updateField("tagline", e.target.value)} />{renderFieldError("tagline")}</label>
          <label className="text-sm">Логотип URL<input className={inputClass} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.logoUrl} onChange={(e) => updateField("logoUrl", e.target.value)} /></label>
          <label className="text-sm">Телефон<input className={inputClass} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.phone} onChange={(e) => updateField("phone", e.target.value)} /></label>
                    <label className="text-sm">Адрес<input className={inputClass} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.address} onChange={(e) => updateField("address", e.target.value)} /></label>
          <label className="text-sm md:col-span-3">Ссылки меню (`название|ссылка`)
            <textarea className={`${inputClass} min-h-28`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.menuLinksText} onChange={(e) => updateField("menuLinksText", e.target.value)} />
          </label>
          <label className="text-sm">Категории (CSV)<input className={inputClass} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.categoryOrderText} onChange={(e) => updateField("categoryOrderText", e.target.value)} /></label>
          <details className="md:col-span-3 rounded-xl border p-3" style={{ borderColor: ui.border }}>
            <summary className="cursor-pointer text-sm font-medium" style={{ color: ui.text }}>Промо и рекламные карточки</summary>
            <div className="mt-3 grid gap-3">
              <label className="text-sm">Промо-карточки <span style={{ color: ui.muted }}>(по одной записи на строку)</span>
                <textarea className={`${inputClass} mt-1 min-h-24`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.promoBannersText} onChange={(e) => updateField("promoBannersText", e.target.value)} />
              </label>
              <label className="text-sm">Рекламные карточки <span style={{ color: ui.muted }}>(по одной записи на строку)</span>
                <textarea className={`${inputClass} mt-1 min-h-24`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.adCardsText} onChange={(e) => updateField("adCardsText", e.target.value)} />
              </label>
            </div>
          </details>
          <details className="md:col-span-3 rounded-xl border p-3" style={{ borderColor: ui.border }}>
            <summary className="cursor-pointer text-sm font-medium" style={{ color: ui.text }}>Заказы и оплата</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.allowPromo} onChange={(e) => updateField("allowPromo", e.target.checked)} /> Разрешить промокоды</label>
              <label className="text-sm">Режимы выдачи (CSV)<input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.deliveryModesText} onChange={(e) => updateField("deliveryModesText", e.target.value)} /></label>
              <label className="text-sm">Способы оплаты<input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.paymentOptionsText} onChange={(e) => updateField("paymentOptionsText", e.target.value)} /></label>
              <label className="text-sm">Режим по умолчанию<input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.defaultMode} onChange={(e) => updateField("defaultMode", e.target.value)} /></label>
            </div>
          </details>
          <details className="md:col-span-3 rounded-xl border p-3" style={{ borderColor: ui.border }}>
            <summary className="cursor-pointer text-sm font-medium" style={{ color: ui.text }}>Договор и документы · приватные настройки</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm">Юрлицо<input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.issuerName} onChange={(e) => updateField("issuerName", e.target.value)} /></label>
              <label className="text-sm">Представитель<input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.issuerRepresentative} onChange={(e) => updateField("issuerRepresentative", e.target.value)} /></label>
              <label className="text-sm">Пробег включён (км)<input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.includedMileage} onChange={(e) => updateField("includedMileage", e.target.value)} /></label>
              <label className="text-sm">Перепробег (₽/км)<input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.overageRateRub} onChange={(e) => updateField("overageRateRub", e.target.value)} /></label>
              <label className="text-sm">Оценка байка (₽)<input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.bikeValueRub} onChange={(e) => updateField("bikeValueRub", e.target.value)} /></label>
              <label className="text-sm">Оценка байка прописью<input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.bikeValueWords} onChange={(e) => updateField("bikeValueWords", e.target.value)} /></label>
              <label className="text-sm">Штраф за просрочку (₽)<input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.lateReturnPenaltyRub} onChange={(e) => updateField("lateReturnPenaltyRub", e.target.value)} /></label>
              <label className="text-sm sm:col-span-2">Адрес возврата<input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.returnAddress} onChange={(e) => updateField("returnAddress", e.target.value)} /></label>
              <label className="text-sm sm:col-span-2">Настройки договора JSON
                <textarea className={`${inputClass} mt-1 min-h-24 font-mono text-xs`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.contractDefaultsJson} onChange={(e) => updateField("contractDefaultsJson", e.target.value)} />
              </label>
              <label className="text-sm sm:col-span-2">Шаблоны документов JSON
                <textarea className={`${inputClass} mt-1 min-h-24 font-mono text-xs`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.docTemplatesJson} onChange={(e) => updateField("docTemplatesJson", e.target.value)} />
              </label>
            </div>
          </details>
          <details className="md:col-span-3 rounded-xl border p-3" style={{ borderColor: ui.border }}>
            <summary className="cursor-pointer text-sm font-medium" style={{ color: ui.text }}>Зимнее хранение</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={form.storageEnabled} onChange={(e) => updateField("storageEnabled", e.target.checked)} /> Включить услугу «Зимнее хранение»</label>
              <label className="text-sm">Место хранения<input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.storageAddress} onChange={(e) => updateField("storageAddress", e.target.value)} placeholder="Стригинский переулок, 13Б" /></label>
              <label className="text-sm">Цена от (₽/мес)<input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.storageDefaultMonthlyPriceRub} onChange={(e) => updateField("storageDefaultMonthlyPriceRub", e.target.value)} inputMode="numeric" placeholder="2000" /></label>
            </div>
          </details>
        </section>
      )}


      {stage === "map" && (
        <section className={`${sectionClass} grid gap-3 md:grid-cols-2`} style={{ borderColor: ui.border, backgroundColor: ui.sectionBg }}>
          <h2 className="md:col-span-2 text-lg font-medium" style={{ color: ui.text }}>Карта и онлайн-каналы</h2>
          <label className="text-sm">Telegram экипажа<input className={inputClass} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.telegram} onChange={(e) => updateField("telegram", e.target.value)} placeholder="@oneBikePlsBot" /></label>
          <label className="text-sm">Координаты (lat, lon)<input className={inputClass} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.mapGps} onChange={(e) => updateField("mapGps", e.target.value)} placeholder="56.2042, 43.7985" /></label>
          <label className="text-sm md:col-span-2">Картинка карты (VibeMap)
            <input className={inputClass} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.mapImageUrl} onChange={(e) => updateField("mapImageUrl", e.target.value)} />
          </label>
          <details className="md:col-span-2 rounded-xl border p-3" style={{ borderColor: ui.border }}>
            <summary className="cursor-pointer text-sm font-medium" style={{ color: ui.text }}>Точная настройка границ карты</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm">Север<input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.mapBoundsTop} onChange={(e) => updateField("mapBoundsTop", e.target.value)} /></label>
              <label className="text-sm">Юг<input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.mapBoundsBottom} onChange={(e) => updateField("mapBoundsBottom", e.target.value)} /></label>
              <label className="text-sm">Запад<input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.mapBoundsLeft} onChange={(e) => updateField("mapBoundsLeft", e.target.value)} /></label>
              <label className="text-sm">Восток<input className={`${inputClass} mt-1`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.mapBoundsRight} onChange={(e) => updateField("mapBoundsRight", e.target.value)} /></label>
            </div>
          </details>
          <label className="text-sm md:col-span-2">Соцсети (`название|ссылка`)
            <textarea className={`${inputClass} min-h-28`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.socialLinksText} onChange={(e) => updateField("socialLinksText", e.target.value)} />
          </label>
          <div className="md:col-span-2 rounded-2xl border p-4" style={{ borderColor: ui.border, backgroundColor: ui.cardBg }}>
            <p className="text-xs uppercase tracking-[0.16em]" style={{ color: ui.accent }}>Предпросмотр и инструменты</p>
            <p className="mt-2 text-sm" style={{ color: ui.muted }}>Откройте страницы этого экипажа или калибратор карты.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {form.slug ? [
                { label: "Превью MapRiders", href: `/franchize/${form.slug}/map-riders` },
                { label: "Карта контактов", href: `/franchize/${form.slug}/contacts` },
                { label: "Админка экипажа", href: `/franchize/${form.slug}/admin` },
              ].map((item) => (
                <Link key={item.href} href={item.href} className="rounded-xl border px-3 py-2 text-sm font-medium transition hover:opacity-90" style={{ borderColor: ui.border, color: ui.text }}>{item.label}</Link>
              )) : <p className="text-xs" style={{ color: ui.muted }}>Сначала загрузите экипаж по slug.</p>}
              <Link href="/admin/map-calibrator" className="rounded-xl border px-3 py-2 text-sm font-medium transition hover:opacity-90" style={{ borderColor: ui.border, color: ui.text }}>Калибратор карты</Link>
            </div>
          </div>
        </section>
      )}
      {stage === "ai" && (
        <section className={`${sectionClass} grid gap-3`} style={{ borderColor: ui.border, backgroundColor: ui.sectionBg }}>
          <h2 className="text-lg font-medium" style={{ color: ui.text }}>AI-сборка: экономим время</h2>
          <div className="grid gap-2 sm:grid-cols-3">
            <button type="button" className="rounded-xl px-3 py-2 text-sm font-semibold" style={{ backgroundColor: ui.accent, color: ui.accentText }} onClick={() => copyToClipboard(JSON.stringify(TEMPLATE_PAYLOAD, null, 2), "Шаблон скопирован")}>Скопировать шаблон</button>
            <button type="button" className="rounded-xl border px-3 py-2 text-sm font-semibold" style={{ borderColor: ui.border, color: ui.text }} onClick={() => copyToClipboard(BOT_PROMPT, "Промпт скопирован")}>Скопировать промпт для бота</button>
            <button type="button" className="rounded-xl border px-3 py-2 text-sm font-semibold" style={{ borderColor: ui.border, color: ui.text }} onClick={applyAdvancedJsonLocally}>Применить JSON локально</button>
          </div>
          <textarea className={`${inputClass} min-h-[420px] font-mono text-xs`} style={{ borderColor: ui.border, backgroundColor: ui.inputBg, color: ui.text }} value={form.advancedJson} onChange={(e) => updateField("advancedJson", e.target.value)} />
          <p className="text-sm" style={{ color: ui.muted }}>Сначала тестируете локально (кнопка выше), потом сохраняете в Supabase.</p>
        </section>
      )}

      {stage === "ops" && (
        <section className={`${sectionClass} grid gap-3`} style={{ borderColor: ui.border, backgroundColor: ui.sectionBg }}>
          <div className="rounded-2xl border p-4" style={{ borderColor: ui.border, backgroundColor: ui.cardBg }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs uppercase tracking-[0.16em]" style={{ color: ui.accent }}>Пульт запуска франшизы</p>
                <h2 className="mt-1 text-lg font-semibold">Готовность к запуску</h2>
              </div>
              <span className="rounded-full px-3 py-1 text-sm font-semibold" style={{ backgroundColor: `${ui.accent}22`, color: ui.accent }}>
                {launchChecks.score}%
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full" style={{ backgroundColor: `${ui.border}88` }}>
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${launchChecks.score}%`, background: `linear-gradient(90deg, ${ui.accent}, ${form.accentMainHover})` }} />
            </div>
            <p className="mt-2 text-xs" style={{ color: ui.muted }}>
              Пройдено {launchChecks.doneCount} из {launchChecks.checks.length} проверок. Цель перед релизом: 100%.
            </p>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <div className="rounded-2xl border p-4" style={{ borderColor: ui.border, backgroundColor: ui.cardBg }}>
              <h3 className="text-sm font-semibold uppercase tracking-[0.14em]" style={{ color: ui.accent }}>Проверки запуска</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {launchChecks.checks.map((check) => (
                  <li key={check.id} className="rounded-xl border px-3 py-2" style={{ borderColor: check.done ? `${ui.accent}88` : ui.border, backgroundColor: check.done ? `${ui.accent}15` : ui.sectionBg }}>
                    <p className="font-medium" style={{ color: check.done ? ui.text : ui.muted }}>{check.done ? "✅" : "⚠️"} {check.label}</p>
                    {!check.done ? <p className="mt-1 text-xs" style={{ color: ui.muted }}>{check.hint}</p> : null}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border p-4" style={{ borderColor: ui.border, backgroundColor: ui.cardBg }}>
              <h3 className="text-sm font-semibold uppercase tracking-[0.14em]" style={{ color: ui.accent }}>Публичные разделы</h3>
              <p className="mt-2 text-xs" style={{ color: ui.muted }}>Быстрые переходы по каноническому маршруту: каталог → инфо → контакты → корзина.</p>
              {form.slug ? (
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {[
                    { label: "Каталог", href: `/franchize/${form.slug}` },
                    { label: "О нас", href: `/franchize/${form.slug}/about` },
                    { label: "Контакты", href: `/franchize/${form.slug}/contacts` },
                    { label: "Корзина", href: `/franchize/${form.slug}/cart` },
                  ].map((item) => (
                    <Link key={item.href} href={item.href} className="rounded-xl border px-3 py-2 text-sm font-medium transition hover:opacity-90" style={{ borderColor: ui.border, color: ui.text }}>{item.label}</Link>
                  ))}
                </div>
              ) : <p className="mt-3 text-xs" style={{ color: ui.muted }}>Сначала загрузите экипаж по slug.</p>}
              <div className="mt-4 rounded-xl border p-3" style={{ borderColor: ui.border, backgroundColor: ui.sectionBg }}>
                <p className="text-xs uppercase tracking-[0.12em]" style={{ color: ui.accent }}>Следующий шаг</p>
                <p className="mt-1 text-sm" style={{ color: ui.muted }}>
                  {launchChecks.blockers[0]
                    ? `Закройте первым: ${launchChecks.blockers[0].label}. ${form.slug ? `Затем проверьте /franchize/${form.slug}.` : "Сначала загрузите экипаж."}`
                    : "Конфиг готов к запуску. Следом — проверка, скриншоты и PR."}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-60" style={{ backgroundColor: ui.accent, color: ui.accentText }} disabled={isSaving || isLoadingConfig || !canEdit} onClick={onSave}>{canEdit ? "Сохранить в Supabase" : "Read-only"}</button>
        <p className="text-sm" style={{ color: ui.muted }} aria-live="polite">{isSaving || isLoadingConfig ? "Обрабатываю..." : message}</p>
      </div>
      {Object.keys(fieldErrors).length > 0 && (
        // task227b: тёмно-красный блок вместо светлого (#fef2f2 вылазил на
        // тёмной странице) + формулировка мягче
        <div className="rounded-xl border p-3 text-sm" style={{ borderColor: "#7F1D1D", backgroundColor: "#2A1416", color: "#FCA5A5" }}>
          <p className="font-semibold">Пара полей ждёт внимания — поправьте их, и сохранение пройдёт:</p>
          <ul className="mt-1 list-inside list-disc">
            {Object.entries(fieldErrors).map(([key, messages]) => (
              <li key={key}>{key}: {messages.join("; ")}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
