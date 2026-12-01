import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Task 45/46 — ownership & visibility guarantees (ONE test per guarantee —
 * the suite used to be 13 source-grep its; the boss asked to slim it down):
 *
 * 1. Admin garage is CREW-SCOPED: fleet always getCrewVehicles(crew.slug),
 *    never the cross-crew getEditableVehiclesForUser fallback, and non-admins
 *    get an access gate that returns BEFORE any Supabase call.
 * 2. Profile dropdown operator links honour membership admins
 *    (isCurrentCrewAdmin), not just the primary-crew userCrewInfo — that
 *    mismatch made the rentals-analytics item disappear randomly.
 * 3. AppContext exposes userCrewMembershipsLoaded (settles even on error).
 * 4. The explicit bike-condition migration pins all 12 owner-confirmed ids
 *    and stays idempotent.
 */

const repoRoot = resolve(__dirname, "../..");

const read = (rel: string): string =>
  readFileSync(resolve(repoRoot, rel), "utf8");

describe("Task 45/46: ownership gate (slimmed)", () => {
  it("admin garage: crew-scoped loader, no cross-crew fallback, gated denial before fetch", () => {
    const src = read("app/franchize/components/FranchizeAdminClient.tsx");
    // crew-scoped fleet loader
    expect(src).toContain("await getCrewVehicles(crew.slug, dbUser.user_id, getTelegramInitData())");
    // no personal cross-crew fallback anymore (comments stripped: the Task 45
    // explanation mentions the old loader by name — code must not use it)
    expect(src.replace(/^[ \t]*\/\/.*$/gm, "")).not.toContain("getEditableVehiclesForUser(");
    expect(src).not.toContain('from "@/app/rentals/actions"');
    // platform-admin hook still feeds the gate
    expect(src).toContain("const userIsPlatformAdmin = useIsAdmin();");
    // gate = crew membership admin OR platform admin; denial waits for the
    // membership check to settle and returns BEFORE the Supabase call
    expect(src).toContain("const canManageCrewFleet = isCrewFleetAdmin || userIsPlatformAdmin;");
    expect(src).toMatch(
      /if \(!canManageCrewFleet\) \{[\s\S]{0,200}?if \(userCrewMembershipsLoaded\) \{[\s\S]{0,300}?setFleetAccessDenied\(true\);[\s\S]{0,200}?return(?: false)?;[\s\S]{0,200}?setFleetAccessDenied\(false\);[\s\S]{0,900}?await getCrewVehicles\(crew\.slug, dbUser\.user_id, getTelegramInitData\(\)\);/,
    );
    // the gate text exists (renders instead of fleet data for non-admins)
    expect(src).toContain("Панель владельца экипажа недоступна");
  });

  it("fleet server action requires signed actor proof and crew-admin membership before reading cars", () => {
    const src = read("app/franchize/server-actions/get-crew-vehicles.ts");
    expect(src).toContain("resolveServerActorUserId({ claimedActorUserId, initData })");
    expect(src).toContain("membership?.membership_status === \"active\"");
    expect(src).toContain('["owner", "admin", "co_owner"]');
    expect(src).toMatch(/if \(!isPlatformAdmin && !isCrewAdmin\)[\s\S]*?return \{ success: false/);
    expect(src).toMatch(/if \(!isPlatformAdmin && !isCrewAdmin\)[\s\S]*?\.from\("cars"\)/);
  });

  it("admin dashboard order follows the rendered sections and fleet loads settle safely", () => {
    const src = read("app/franchize/components/FranchizeAdminClient.tsx");
    const navStart = src.indexOf('<nav aria-label="Разделы админ-панели"');
    const navEnd = src.indexOf("</nav>", navStart);
    const nav = src.slice(navStart, navEnd);
    expect(nav.indexOf('id: "fleet"')).toBeLessThan(nav.indexOf('id: "rentals"'));
    expect(nav.indexOf('id: "rentals"')).toBeLessThan(nav.indexOf('id: "vehicle-editor"'));
    expect(nav.indexOf('id: "vehicle-editor"')).toBeLessThan(nav.indexOf('id: "reviews"'));
    expect(nav).toContain("aria-current={active ? \"location\" : undefined}");
    expect(src).toContain("new IntersectionObserver(");
    expect(nav).toContain("focus-visible:outline");
    const loaderStart = src.indexOf("const loadFleet = useCallback");
    const loaderEnd = src.indexOf("\n  }, [crew?.id", loaderStart);
    const loader = src.slice(loaderStart, loaderEnd);
    expect(loader).toContain("try {");
    expect(loader).toContain("finally {");
    expect(loader).toContain("fleetRequestIdRef.current");
  });

  it("admin dashboard refreshes all panels and ignores stale panel responses", () => {
    const src = read("app/franchize/components/FranchizeAdminClient.tsx");
    expect(src).toContain("const handleRefreshDashboard = useCallback(async () => {");
    expect(src).toContain("dashboardRefreshLockRef.current");
    expect(src).toContain("Promise.all([");
    expect(src).toContain("results.every(Boolean)");
    expect(src).toContain("requestId !== failedNotificationsRequestRef.current");
    expect(src).toContain("requestId !== reviewsRequestRef.current");
    expect(src).toContain("requestId !== successfulRentalsRequestRef.current");
    expect(src).toContain("currentScopeRef.current.slug !== slug");
    expect(src).toContain("currentScopeRef.current.userId !== dbUser.user_id");
    expect(src).toContain("aria-label=\"Разделы админ-панели\"");
  });

  it("vehicle editor is compact by default but opens for deep links and quick-fix actions", () => {
    const src = read("app/franchize/components/FranchizeAdminClient.tsx");
    expect(src).toContain("useState(Boolean(editId))");
    expect(src).toContain("hidden={!isVehicleEditorExpanded}");
    expect(src).toContain("setIsVehicleEditorExpanded(true)");
    expect(src).toContain("const selectedId = editId || selectedVehicleRef.current?.id || null;");
    expect(src).toContain("}, [slug, dbUser?.user_id]);");
    expect(src).toContain("if (editId) setIsVehicleEditorExpanded(true);");
    expect(src).toContain("aria-expanded={isVehicleEditorExpanded}");
  });

  it("vehicle API writes require signed identity and owner/crew authorization", () => {
    const src = read("app/api/cars/route.ts");
    expect(src).toContain("resolveServerActorUserId");
    expect(src).toContain("await canManageVehicle(actorUserId, existing)");
    expect(src).toContain("await canManageCrew(actorUserId, crew)");
    expect(src).toContain("owner_id: existing ? existing.owner_id : targetCrew?.owner_id");
    expect(src).toContain("owner_id/crew_id are never patchable");
    expect(src).toContain('const allowedKeys = ["make", "model", "description", "image_url", "rent_link", "daily_price", "specs", "is_test_result", "type"] as const;');
    expect(src).not.toContain("upsertRow");
  });

  it("admin item editing preserves jsonb specs and sends structured values through PATCH", () => {
    const form = read("components/CarSubmissionForm.tsx");
    const api = read("app/api/cars/route.ts");
    expect(form).toContain("specToEditable(value)");
    expect(form).toContain("rawValue: value, isComplex: ed.isComplex, isDirty: false");
    expect(form).toContain("specFromEditable({");
    expect(form).toContain("JSON.stringify({ ...payload, actorUserId: ownerId, initData: getTelegramInitData() })");
    expect(form).toContain("specs: specsObject");
    expect(api).toContain('if (!patch.specs || typeof patch.specs !== "object" || Array.isArray(patch.specs))');
    expect(api).toContain("patch.specs = { ...existingSpecs, ...(patch.specs as Record<string, unknown>) };");
  });

  it("vehicle image uploads are limited to approved buckets and authorized resources", () => {
    const upload = read("app/api/cars/upload-image/route.ts");
    const form = read("components/CarSubmissionForm.tsx");
    expect(upload).toContain('new Set(["carpix", "character-images"])');
    expect(upload).toContain("resolveServerActorUserId({ claimedActorUserId, initData })");
    expect(upload).toContain("canManageVehicle(supabaseAdmin, actorUserId, vehicle)");
    expect(upload).toContain("isPlatformAdmin(supabaseAdmin, actorUserId)");
    expect(upload).toContain("const MAX_BYTES = 4 * 1024 * 1024");
    expect(form).toContain('fd.append("crewId", crewId ?? "")');
    expect(form).toContain("actorUserId: ownerId, initData: getTelegramInitData()");
    expect(form).toContain("crew_id: crewId ?? vehicleToEdit?.crew_id ?? null");
  });

  it("review KPIs distinguish pending moderation from the full review history", () => {
    const runtime = read("app/franchize/actions-runtime.ts");
    const start = runtime.indexOf("export async function getFranchizeRentalReviewsForModeration");
    const end = runtime.indexOf("\nexport async function moderateRentalReview", start);
    const action = runtime.slice(start, end);
    expect(action).toContain('{ count: "exact", head: true }');
    expect(action).toContain('.is("hidden_at", null)');
    expect(action).toContain("totalCount: totalCountResult.count ?? 0");
    expect(action).toContain("pendingCount: pendingCountResult.count ?? 0");
    const client = read("app/franchize/components/FranchizeAdminClient.tsx");
    expect(client).toContain("reviewsPendingCount");
    expect(client).toContain("reviewsTotalCount");
  });

  it("price quick editor handles failed loads and rejects negative prices", () => {
    const src = read("app/franchize/components/FranchizePriceQuickEditor.tsx");
    const start = src.indexOf("const loadFleet = useCallback");
    const end = src.indexOf("\n  }, [crew.id", start);
    const loader = src.slice(start, end);
    expect(loader).toContain("try {");
    expect(loader).toContain("finally {");
    expect(loader).toContain("fleetRequestIdRef.current");
    expect(src).toContain("!Number.isFinite(Number(v)) || Number(v) < 0");
    expect(src).toContain("disabled={Boolean(savingId)}");
  });

  it("editable vehicle inventory cannot be read by impersonating another user", () => {
    const actions = read("app/rentals/actions.ts");
    const start = actions.indexOf("export async function getEditableVehiclesForUser");
    const end = actions.indexOf("\n// VVV", start);
    const body = actions.slice(start, end);
    expect(body).toContain("resolveServerActorUserId({ claimedActorUserId: userId, initData })");
    expect(body).toContain("if (actorUserId !== userId && !isPlatformAdmin)");
    expect(body).toContain(".in('role', ['owner', 'admin', 'co_owner'])");
    expect(read("app/admin/page.tsx")).toContain("getEditableVehiclesForUser(userId, getTelegramInitData())");
    expect(read("app/franchize/components/FranchizePriceQuickEditor.tsx")).toContain("getEditableVehiclesForUser(dbUser.user_id, getTelegramInitData())");
  });

  it("profile dropdown: canViewCrewLinks honours membership admins", () => {
    const src = read("app/franchize/components/FranchizeProfileButton.tsx");
    expect(src).toContain(
      "const canViewCrewLinks = userIsAdmin || isCurrentCrewAdmin || isCurrentCrewMember;",
    );
    // Task 97: the admin half went through lib/crew-slug.hasCrewRole — same
    // membership-based source, but now normalized (trim/lowercase) and
    // case-insensitive on roles. The full role set is unchanged.
    expect(src).toMatch(
      /isCurrentCrewAdmin = useMemo\(\(\) => \{[\s\S]*?hasCrewRole\(userCrewMemberships, effectiveSlug, \["owner", "admin", "co_owner"\]\)/,
    );
    expect(src).toMatch(
      /\{canViewCrewLinks && effectiveSlug && \(\s*<DropdownMenuItem asChild>\s*<Link href=\{`\/franchize\/\$\{effectiveSlug\}\/rentals-analytics`\}/,
    );
  });

  it("profile dropdown: the MEMBER half of the gate is deterministic too (Task 76 — djorudjov report)", () => {
    const src = read("app/franchize/components/FranchizeProfileButton.tsx");
    // isCurrentCrewMember must read userCrewMemberships (per-crew list) via
    // lib/crew-slug.hasCrewMembership (Task 97: normalized comparison), not
    // the flaky primary-crew userCrewInfo — a plain member (no admin role)
    // otherwise loses Дашборд/Клиенты/Аналитика аренд whenever the arbitrary
    // maybeSingle() row points at another crew (or dies on multi-membership).
    expect(src).toMatch(
      /isCurrentCrewMember = useMemo\(\(\) => \{[\s\S]*?hasCrewMembership\(userCrewMemberships, effectiveSlug\)/,
    );
    // userCrewInfo may appear ONLY as an additional OR-fallback AFTER the
    // deterministic source (never instead of it) — and only as a strict
    // normalized slug equality, which is true-positive-only: a matching
    // userCrewInfo.slug means an owned crew or an active membership row.
    const gate = src.slice(src.indexOf("const isCurrentCrewAdmin"), src.indexOf("const franchizeAdminHref"));
    const fallbackPos = gate.indexOf("crewSlugKey(userCrewInfo?.slug)");
    const primaryPos = gate.indexOf("hasCrewMembership(userCrewMemberships, effectiveSlug)");
    expect(primaryPos).toBeGreaterThan(-1);
    if (fallbackPos > -1) {
      expect(fallbackPos).toBeGreaterThan(primaryPos);
      expect(gate).toContain("if (hasCrewMembership(userCrewMemberships, effectiveSlug)) return true;");
    }
    // flaky raw comparison is gone
    expect(gate).not.toContain("userCrewMemberships.some((m) => m.slug === effectiveSlug)");
  });

  it("AppContext: userCrewMembershipsLoaded settles even when the fetch fails", () => {
    const src = read("contexts/AppContext.tsx");
    expect(src).toContain("userCrewMembershipsLoaded: boolean;");
    expect(src).toMatch(/finally \{[\s\S]*?setUserCrewMembershipsLoaded\(true\);[\s\S]*?\}/);
  });

  it("condition migration: pins all 12 owner-confirmed bikes, idempotent", () => {
    const sql = read(
      "supabase/migrations/20260923210000_set_bike_condition_specs.sql",
    );
    for (const id of [
      // new
      "falcon-lite-2026",
      "falcon-lynx-purple",
      "falcon-gt-2026",
      "falcon-pro-2026",
      "sequence-zero",
      "y-volt-surge-v",
      // not new
      "jilang-max-pro",
      "leopard-asaka",
      "livewire-one",
      "motoland-breakout",
      "nibbler-regumoto-4v",
      "sotion-em01",
    ]) {
      expect(sql).toContain(`('${id}',`);
    }
    expect(sql).toContain("coalesce(c.specs ->> 'condition', '') <> cond.value");
    // cars has no updated_at — the UPDATE must not assign it (indented
    // comments stripped too: ^\s* catches nested -- lines)
    expect(sql.replace(/^[ \t]*--.*$/gm, "")).not.toContain("updated_at");
  });
});
