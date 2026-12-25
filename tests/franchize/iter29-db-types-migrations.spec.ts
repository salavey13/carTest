// iter29 — programmatic database.types + migrations restructure + docs cleanup
// + BikeSoul PRD: source guards locking in the iteration's invariants.
//
// What this suite locks in:
//   1. gen:db-types is wired (script + npm alias) and the generated types
//      reflect LIVE truth: rental_photos typed strictly, cars.status does NOT
//      exist (the old hand-typed file lied), cars.is_test_result DOES exist
//      (iter28's open question, resolved), rentals.metadata is Json, and FK
//      relationships exist so supabase-js embedded joins typecheck.
//   2. Product/legacy boundary: franchize product tables strict, sandbox
//      tables and views loose, the manual Functions block preserved across
//      regeneration.
//   3. Migrations apply path is cloner-safe: Paul: syntax bug gone, no junk
//      files, no cron jobs (the leaked-token pair lives in legacy), 160
//      clean files, READMEs explain both folders.
//   4. Docs: legacy archive + plans filed, product README at root, BikeSoul
//      PRD exists with its core invariants (display-only money rule, XP
//      formula, rollout gates).
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";

const ROOT = join(process.cwd());
const TYPES = readFileSync(join(ROOT, "types/database.types.ts"), "utf8");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

describe("iter29: gen:db-types — wired and truthful", () => {
  it("script + npm alias exist", () => {
    expect(existsSync(join(ROOT, "scripts/gen-db-types.mjs"))).toBe(true);
    const pkg = JSON.parse(read("package.json"));
    expect(pkg.scripts["gen:db-types"]).toBe("node scripts/gen-db-types.mjs");
  });

  it("generated file declares itself auto-generated and exports only Database + Json", () => {
    expect(TYPES).toMatch(/AUTO-GENERATED FILE/);
    expect(TYPES).toMatch(/gen:db-types/);
    const exports = [...TYPES.matchAll(/^export (?:type|interface) (\w+)/gm)].map((m) => m[1]);
    expect(exports.sort()).toEqual(["Database", "Json"]);
  });

  it("rental_photos exists with a strict shape (the stale file lacked the table entirely)", () => {
    expect(TYPES).toMatch(/rental_photos: \{\n        Row: \{/);
    expect(TYPES).toMatch(/storage_path: string/);
    expect(TYPES).toMatch(/photo_type: string/);
  });

  it("cars.status does NOT exist — the old hand-typed types lied, live DB has no such column", () => {
    const carsBlock = TYPES.match(/cars: \{\n        Row: \{[\s\S]*?\n        \}/)?.[0] ?? "";
    expect(carsBlock).not.toMatch(/^\s+status: /m);
    expect(carsBlock).toMatch(/is_test_result: boolean \| null/); // iter28's unverified column — now verified
    expect(carsBlock).toMatch(/daily_price: number \| null/);
  });

  it("rentals has Json metadata and FK relationships for embedded joins", () => {
    expect(TYPES).toMatch(/rentals: \{\n        Row: \{/);
    const rentalsBlock = TYPES.match(/^      rentals: \{[\s\S]*?\n      \}/m)?.[0] ?? "";
    expect(rentalsBlock).toMatch(/metadata: Json \| null/);
    expect(rentalsBlock).toMatch(/referencedRelation: "cars"/);
    expect(rentalsBlock).toMatch(/referencedRelation: "users"/);
  });

  it("strict/loose boundary: product tables strict, sandbox tables + views loose", () => {
    expect(TYPES).toMatch(/      rentals: \{\n        Row: \{/);
    expect(TYPES).toMatch(/      crews: \{\n        Row: \{/);
    expect(TYPES).toMatch(/      crew_members: \{\n        Row: \{/);
    expect(TYPES).toMatch(/      lobbies: LooseSupabaseTable/);
    expect(TYPES).toMatch(/      chemicals: LooseSupabaseTable/);
    expect(TYPES).toMatch(/      daily_cash_flow: \{\n        Row: LooseSupabaseRow/);
  });

  it("strict-listed tables missing from the REST spec are kept loose WITH a documenting comment", () => {
    expect(TYPES).toMatch(/\/\/ NOT exposed in the REST spec/);
    expect(TYPES).toMatch(/crew_secrets: LooseSupabaseTable/);
    expect(TYPES).toMatch(/rental_contract_artifacts: LooseSupabaseTable/);
  });

  it("manual Functions block is preserved (regeneration carries it over)", () => {
    expect(TYPES).toMatch(/capture_vip_bike_callback_intent/);
    expect(TYPES).toMatch(/validate_analytics_password|finalize_vip_bike_callback_notification/);
  });
});

describe("iter29: migrations apply path is cloner-safe", () => {
  const MIG = join(ROOT, "supabase/migrations");
  const files = readdirSync(MIG).filter((f) => statSync(join(MIG, f)).isFile() && f !== "README.md");

  it("the Paul: syntax bug that broke every fresh DB at migration #1 is gone", () => {
    const init = readFileSync(join(MIG, "20240101000000_init.sql"), "utf8");
    expect(init).not.toMatch(/^Paul:/m);
  });

  it("apply path holds the expected clean SQL files — no junk, no crons", () => {
    // 159 → 160: 20260901120000_owner_cash_entries.sql (deposit-entries feature)
    // 160 → 161: 20260907000000_leads_perf_indexes.sql (leads page perf indexes)
    // 161 → 162: 20260908000000_lead_events.sql (Lead Game: lead history journal)
    // 162 → 163: 20260910120000_equipment_unify_finish.sql (equipment → unified rentals: re-backfill + income_equipment trigger + legacy trigger drop)
    // 163 → 164: 20260919000000_onlybike_community_wall.sql (OnlyBike community wall: crew_posts + comments + likes, count triggers, RLS)
    // 164 → 165: 20260919220000_onlybike_wall_photos_bikes.sql (wall v2: crew_post_photos + crew_post_bikes + public wallpix bucket + policies)
    // 165 → 166: 20260920010000_onlybike_wall_reactions.sql (wall v3: emoji reactions + toggle RPC, legacy likes retired)
    // 166 → 167: 20260920020000_onlybike_wall_comment_replies.sql (wall v3: one-level comment replies)
    // 167 → 168: 20260920030000_onlybike_wall_tags_search.sql (wall v3: hashtags + bilingual FTS)
    // 168 → 169: 20260920040000_wall_engagement_300kb.sql (wall v4: engagement notify ledger + RPC `added` + wallpix 300 KB)
    // 169 → 170: 20260920050000_rpc_lockdown_anon.sql (security review: REVOKE EXECUTE from anon on server-only RPCs)
    // 170 → 171: 20260921000000_seed_nn_moto_spot_crews.sql (map ⇄ wall interlink: NN moto-spot dummy crews)
    // 171 → 172: 20260922000000_crew_post_geotags.sql (wall × map: geo_lat/geo_lng/geo_label + partial feed index)
    // 172 → 173: 20260922000000_add_app_open_intent_type.sql (franchize_intents CHECK: 'app_open' — app-open lead tracking stopped failing validation)
    // 173 → 174: 20260923000000_dirt_routes_between_bridges.sql (map-riders: старые треки снесены, грунтовые «между мостами» вдоль Оки засеяны)
    // 174 → 175: 20260923210000_set_bike_condition_specs.sql (catalog CSV: явные specs.condition new/used для 12 подтверждённых байков — годовой эвристики мало)
    // 175 → 176: 20260925120000_meetup_photo_url.sql (map-riders: фото meetup-точки — маркер носит его круглой аватаркой)
    // 176 → 177: 20260926120000_Salary_wallet_mirror.sql (salary audit: кошелёк → формальный леджер — триггер-зеркало + бэкфилл + view, «уже выплачено» по обеим книгам)
    // 177 → 178: 20260927120000_winter_storage.sql (зимнее хранение: storage_bikes + storage_bike_events — стена для владельцев, трекинг каждого перемещения, RLS owner-read)
    // 178 → 179: 20260927130000_winter_storage_v2.sql (зимнее хранение v2: paid_until + события payment/owner_linked — прозрачность владельца на уровне Мотопарка)
    // 179 → 180: 20260927140000_winter_storage_v3.sql (зимнее хранение v3: фотофиксация — photo_paths jsonb на событиях + тип 'photo' + публичный бакет storagepix)
    // 180 → 181: 20260928100000_storage_bikes_order_uniq.sql (boss R2 #4: partial UNIQUE (crew_slug, order_id) — чекаут идемпотентен и на уровне БД)
    // 181 → 182: 20260928110000_rentals_updated_at_trigger.sql (boss R3: BEFORE UPDATE trigger — CAS на metadata в rental-odometer непроницаем для всех писателей)
    // 182 → 183: 20260929100000_crew_posts_metadata.sql (wall v7: metadata jsonb на crew_posts — серверный ledger рассылки «прошлым арендаторам», chat_id не хранятся)
    // 183 → 184: 20260929120000_storage_bikes_updated_at.sql (winter storage gap parity: BEFORE UPDATE trigger — updated_at живёт как у rentals)
    // 184 → 185: xxxx_update_crews_with_slug.sql (legacy crew slug bootstrap retained for clean installs)
    // 185 → 186: 20261209031015_partner_crm_v1.sql (private partner CRM schema + seed)
    // 186 → 187: 20261209174446_partner_crm_atomic_activity_v1.sql (transactional activity + pipeline update)
    // 187 → 189: Technoliga crew logo metadata repair + header logo URL correction.
    // 189 → 191: Technoliga raster asset metadata + transmission image URL correction.
    // 191 → 192: SLY13 qualification lead intake (server-only, RLS enabled).
    // 192 → 193: SLY13 activity event audit (server-only, RLS enabled).
    // 193 → 194: SLY13 per-gate notification event types.
    // 194 → 195: SLY13 structured budget ranges and exact amount.
    // 195 → 198: three later platform migrations landed after this original baseline.
    // 198 → 199: Bike City Full Package CRM + crew role alignment.
    // 199 → 200: 20261224090000_franchize_event_tickets.sql (PR #1430: Bike City
    // event ticketing — occurrences/tables/tickets/audit + server-only RPCs;
    // the schema moved from docs/ into migrations during the 2026-12-24 codereview).
    // 200 → 201: 20261224110000_event_ticket_integer_version.sql (PR #1430 TODO #3:
    // integer ticket version + atomic franchize_event_cancel RPC; applied to
    // production 2026-12-24, worklog Round 6).
    // 201 → 208: seven event hardening migrations (timezone, aggregate RPCs,
    // compatibility, indexes, outbox, free-only guard, cron pause).
    // 208 → 210: outbox lease fencing + anonymous public-layout rate limiting.
    expect(files.length).toBe(210);
    expect(files.every((f) => f.endsWith(".sql"))).toBe(true);
    expect(files.filter((f) => /cron/i.test(f))).toEqual(["20261225113214_event_ticket_notification_cron_pause.sql"]);
    const eventCronPause = readFileSync(join(ROOT, "supabase/migrations/20261225113214_event_ticket_notification_cron_pause.sql"), "utf8");
    expect(eventCronPause).toContain("cron.unschedule(jobid)");
    expect(eventCronPause).toContain("event-ticket-notification-outbox");
    expect(eventCronPause).not.toContain("cron.schedule(");
    expect(files.some((f) => /NOTAPPLIED/i.test(f))).toBe(false);
  });

  it("the leaked-bot-token cron pair is OUT of the apply path, in legacy/_cron", () => {
    const legacyCron = join(ROOT, "supabase/legacy-migrations/_cron");
    expect(existsSync(join(legacyCron, "20260610000000_daily_insights_cron.sql"))).toBe(true);
    expect(existsSync(join(legacyCron, "20260610000002_sleep_reminder_cron.sql"))).toBe(true);
    expect(files.includes("20260610000000_daily_insights_cron.sql")).toBe(false);
    expect(files.includes("20260610000002_sleep_reminder_cron.sql")).toBe(false);
    const readme = readFileSync(join(legacyCron, "..", "README.md"), "utf8");
    expect(readme).toMatch(/rotate/i); // the ROTATE IT warning must stay
  });

  it("READMEs explain both folders", () => {
    expect(existsSync(join(MIG, "README.md"))).toBe(true);
    expect(read("supabase/legacy-migrations/README.md")).toMatch(/_junk/);
    expect(read("supabase/legacy-migrations/README.md")).toMatch(/_cron/);
    expect(read("supabase/legacy-migrations/README.md")).toMatch(/_sandbox/);
  });
});

describe("iter29: docs cleanup + BikeSoul PRD", () => {
  it("legacy archive and plans exist with their READMEs", () => {
    expect(existsSync(join(ROOT, "docs/legacy/README.md"))).toBe(true);
    expect(existsSync(join(ROOT, "docs/legacy/SOUL.md"))).toBe(true);
    expect(existsSync(join(ROOT, "docs/superpowers/plans/PLAN-LEADS-QUALITY-UPGRADE.md"))).toBe(true);
  });

  it("root is decluttered: vibe files archived, junk gone, product README shipped", () => {
    expect(existsSync(join(ROOT, "README.MD"))).toBe(true);
    expect(read("README.MD")).toMatch(/VIP Bike/);
    expect(read("README.MD")).toMatch(/gen:db-types/);
    expect(existsSync(join(ROOT, "SOUL.md"))).toBe(false);
    expect(existsSync(join(ROOT, "build.log"))).toBe(false);
    expect(existsSync(join(ROOT, "dev.log"))).toBe(false);
    expect(existsSync(join(ROOT, "tailwind.config"))).toBe(false); // extensionless dup
    expect(existsSync(join(ROOT, "bun.lock"))).toBe(true); // CI needs it — must NOT be deleted
  });

  it("BikeSoul PRD exists with its core invariants", () => {
    const prd = read("docs/PRD_BIKE_SOUL_GAMIFICATION.md");
    expect(prd).toMatch(/BikeSoul/);
    expect(prd).toMatch(/gamification is display-only/i); // the one rule
    expect(prd).toMatch(/50 · \(n−1\)\^1\.6/); // XP curve formula
    expect(prd).toMatch(/bike_souls/);
    expect(prd).toMatch(/bike_events/);
    expect(prd).toMatch(/bike_battles/);
    expect(prd).toMatch(/swap_contracts/);
    expect(prd).toMatch(/Moon Program/i);
    expect(prd).toMatch(/iter30|iteration 30|iter 30/i);
  });
});
