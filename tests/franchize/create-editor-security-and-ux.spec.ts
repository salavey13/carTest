import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  configToMetadata,
  defaultFranchizeConfig,
  franchizeConfigSchema,
  normalizeCampaignHref,
  parseMenuLinks,
} from "../../app/franchize/lib/franchize-config-contract";
import { slugifyCrewName } from "../../app/franchize/lib/crew-slug";

const read = (path: string) => readFileSync(path, "utf8");
const createForm = read("app/franchize/create/CreateFranchizeForm.tsx");
const createAction = read("app/actions.ts");
const configRuntime = read("app/franchize/actions-runtime.ts");
const createEntryPoints = [
  read("app/franchize/create/CreateFranchizeForm.tsx"),
  read("app/wblanding/components/CrewCreationForm.tsx"),
  read("app/crews/create/page.tsx"),
  read("app/strikeball/components/CreateSquadForm.tsx"),
];

describe("franchize/create · shared crew slug generation", () => {
  it("transliterates Russian names and normalizes to a URL-safe ASCII slug", () => {
    expect(slugifyCrewName("Мотопрокат Нижний Новгород")).toBe("motoprokat-nizhniy-novgorod");
    expect(slugifyCrewName(" VIP_BIKE ELECTRO ")).toBe("vip-bike-electro");
    expect(slugifyCrewName("!!!")).toBe("");
    expect(slugifyCrewName("A".repeat(90))).toHaveLength(63);
  });
});

describe("franchize/create · simpler UI without removing capabilities", () => {
  it("uses one compact, accessible section navigation instead of duplicate tab/progress rows", () => {
    expect(createForm).toContain('aria-label="Разделы настройки"');
    expect(createForm).toContain('aria-current={active ? "step" : undefined}');
    expect(createForm).toContain('updateField("themeMode", "pepperolli_dark")');
    expect(createForm).toContain('updateField("themeMode", "pepperolli_light")');
    expect(createForm).toContain("Предпросмотр · {isDark ? \"тёмная\" : \"светлая\"} тема");
    expect(createForm).not.toContain("renderStepProgress");
  });

  it("initializes the actor before draft effects and serializes async saves", () => {
    expect(createForm.indexOf("const actorUserId =")).toBeLessThan(createForm.indexOf("useEffect(() => {"));
    expect(createForm).toContain("const [isSaving, setIsSaving] = useState(false)");
    expect(createForm).toContain("if (isSaving) return;");
    expect(createForm).toContain("finally {\n        setIsSaving(false);");
    expect(createForm).not.toContain("useTransition");
  });

  it("preserves the previous crew draft while another crew is loading", () => {
    expect(createForm).not.toContain("isLoadingConfig || skipNextDraftWriteRef.current");
    expect(createForm).toContain("if (isLoadingConfig) {");
    expect(createForm).toContain("disabled={isSaving || isLoadingConfig || !canEdit}");
    expect(createForm).toContain("Дождитесь завершения загрузки настроек экипажа.");
  });

  it("keeps create available to existing owners (multi-crew owners can create another crew)", () => {
    expect(createForm).toContain('create: "Команда"');
    expect(createForm).not.toContain('if (value === "create" && userCrewInfo?.slug');
  });

  it("creates crews through native form validation and supports editable auto-slugs", () => {
    expect(createForm).toContain('onSubmit={(event) => { event.preventDefault(); void handleCreateCrew(); }}');
    expect(createForm).toContain("required");
    expect(createForm).toContain("createSlugEdited");
    expect(createForm).toContain("const generateSlug = slugifyCrewName;");
    expect(createForm).toContain("setCreateSlugEdited(false)");
    expect(createForm).toContain("Reset the inline creator so owners can add another crew");
  });

  it("keeps advanced capabilities available in collapsed groups", () => {
    for (const label of [
      "Светлая тема · тонкая настройка",
      "Промо и рекламные карточки",
      "Заказы и оплата",
      "Договор и документы · приватные настройки",
      "Зимнее хранение",
      "Точная настройка границ карты",
      "Настройки договора JSON",
      "Шаблоны документов JSON",
    ]) expect(createForm).toContain(label);
    expect(createForm).toContain('updateField("storageEnabled"');
    expect(createForm).toContain('updateField("paymentOptionsText"');
    expect(createForm).toContain('updateField("mapBoundsTop"');
  });

  it("passes signed Telegram initData to editor load and save fallbacks", () => {
    expect(createForm).toContain("loadFranchizeConfigBySlug(slugToLoad, actorUserId, getTelegramInitData())");
    expect(createForm).toContain("saveFranchizeConfig(form, actorUserId, getTelegramInitData())");
    expect(configRuntime).toContain("resolveServerActorUserId({ claimedActorUserId: actorUserId, initData })");
  });

  it("keeps drafts isolated by crew and never silently opens VIP BIKE as a fallback", () => {
    expect(createForm).toContain("franchize-config-draft:${actorUserId || \"anonymous\"}:${slug.trim().toLowerCase()}");
    expect(createForm).toContain("if (!actorUserId || !slug");
    expect(createForm).toContain("const [lookupSlug, setLookupSlug] = useState(initialSlug)");
    expect(createForm).toContain("const [loadedSlug, setLoadedSlug] = useState<string | null>(null)");
    expect(createForm).toContain("initialLoadKeyRef.current === loadKey");
    expect(createForm).not.toContain('normalizedCandidate || "vip-bike"');
    expect(createForm).not.toContain('form.slug || "vip-bike"');
  });

  it("does not link to another crew's preview when no crew is selected", () => {
    expect(createForm).toContain("Сначала загрузите экипаж по slug.");
    expect(createForm).not.toContain('form.slug || "vip-bike"');
  });
});

describe("franchize/create · server-side security and data safety", () => {
  it("keeps the cookie-blocked Telegram WebApp fallback in every createCrew entry point", () => {
    expect(createAction).toContain("initData?: string");
    expect(createAction).toContain("claimedActorUserId: owner_id, initData");
    for (const entryPoint of createEntryPoints) expect(entryPoint).toContain("getTelegramInitData()");
  });

  it("createCrew binds owner, update and bike assignment to the verified Telegram actor", () => {
    expect(createAction).toContain("resolveServerActorUserId({ claimedActorUserId: owner_id, initData })");
    expect(createAction).toContain("owner_id: actorUserId");
    expect(createAction).toContain(".eq('owner_id', actorUserId)");
    expect(createAction).toContain(".is('crew_id', null)");
    expect(createAction).not.toContain(".eq('owner_id', owner_id)");
  });

  it("read-only config loads never fetch private crew secrets", () => {
    expect(configRuntime).toContain("resolveServerActorUserId({ claimedActorUserId: actorUserId, initData })");
    expect(configRuntime).toContain("toFranchizeConfigInput(crew as UnknownRecord, safeSlug, canEdit)");
    expect(configRuntime).toContain("includePrivateSecrets");
    expect(configRuntime).toContain("Do not leak private crew_secrets");
  });

  it("config writes verify the actor before checking crew edit permissions", () => {
    const saveStart = configRuntime.indexOf("export async function saveFranchizeConfig");
    const saveEnd = configRuntime.indexOf("\nfunction formatMoney", saveStart);
    const saveBody = configRuntime.slice(saveStart, saveEnd);
    expect(saveBody).toContain("resolveServerActorUserId({ claimedActorUserId: actorUserId, initData })");
    expect(saveBody).toContain("resolveFranchizeEditorAccess(verifiedActorUserId");
    expect(saveBody).toContain('.eq("owner_id", crew.owner_id)');
    expect(saveBody).toContain("приватные настройки договора и документов — нет");
  });

  it("rejects non-object JSON for every advanced/private JSON editor", () => {
    expect(configRuntime).toContain("Advanced JSON должен быть JSON-объектом, не массивом.");
    expect(configRuntime).toContain("Contract defaults JSON должен быть JSON-объектом, не массивом.");
    expect(configRuntime).toContain("Doc templates JSON должен быть JSON-объектом, не массивом.");
  });

  it("treats string false as false instead of JavaScript truthiness", () => {
    const parsed = franchizeConfigSchema.parse({
      ...defaultFranchizeConfig,
      slug: "test-crew",
      allowPromo: "false",
    });
    expect(parsed.allowPromo).toBe(false);
  });

  it("preserves menu/social link metadata that the flat text editor cannot represent", () => {
    const input = {
      ...defaultFranchizeConfig,
      slug: "test-crew",
      menuLinksText: "Каталог|/franchize/test-crew",
      socialLinksText: "Telegram|https://t.me/test",
    };
    const mapped = configToMetadata(input, {
      header: { menuLinks: [{ label: "Каталог", href: "/franchize/test-crew", icon: "home", type: "internal" }] },
      footer: { socialLinks: [{ label: "Telegram", href: "https://t.me/test", icon: "telegram", color: "#229ED9" }] },
    });
    const menu = (mapped.header as { menuLinks: Array<Record<string, unknown>> }).menuLinks[0];
    const social = (mapped.footer as { socialLinks: Array<Record<string, unknown>> }).socialLinks[0];
    expect(menu.icon).toBe("home");
    expect(menu.type).toBe("internal");
    expect(social.icon).toBe("telegram");
    expect(social.color).toBe("#229ED9");
  });

  it("requires signed actor proof for franchise admin reads and mutations", () => {
    const accessHelper = configRuntime.slice(
      configRuntime.indexOf("async function resolveFranchizeEditorAccess"),
      configRuntime.indexOf("\nasync function toFranchizeConfigInput"),
    );
    expect(accessHelper).toContain("resolveServerActorUserId({ claimedActorUserId, initData })");
    expect(accessHelper).toContain("Promise<string | null>");
    for (const action of [
      "export async function retryFranchizeOrderNotification",
      "export async function getFranchizeSuccessfulRentals",
      "export async function getFranchizeOrderNotificationFailures",
      "export async function getFranchizeRentalReviewsForModeration",
      "export async function moderateRentalReview",
    ]) {
      const start = configRuntime.indexOf(action);
      expect(start).toBeGreaterThan(-1);
      const body = configRuntime.slice(start, start + 2200);
      expect(body).toContain("resolveFranchizeEditorAccess");
      expect(body).toContain("initData");
    }
  });

  it("separates the exact rental total from the ten-row recent activity window", () => {
    const rentalsStart = configRuntime.indexOf("export async function getFranchizeSuccessfulRentals");
    const rentalsEnd = configRuntime.indexOf("\nexport async function getFranchizeOrderNotificationFailures", rentalsStart);
    const body = configRuntime.slice(rentalsStart, rentalsEnd);
    expect(body).toContain('{ count: "exact", head: true }');
    expect(body).toContain(".limit(10)");
    expect(body).toContain("totalCount: countResult.count ?? 0");
    expect(body).not.toContain(".limit(30)");
  });

  it("blocks executable URL schemes in menu and campaign config", () => {
    const menu = parseMenuLinks("Bad|javascript:alert(1)\nGood|/franchize/{slug}/about", "test-crew");
    expect(menu[0].href).toBe("/franchize/test-crew");
    expect(menu[1].href).toBe("/franchize/test-crew/about");
    expect(normalizeCampaignHref("data:text/html,evil", "test-crew")).toBe("/franchize/test-crew#catalog-sections");
    expect(normalizeCampaignHref("https://example.com/promo", "test-crew")).toBe("https://example.com/promo");
  });
});
