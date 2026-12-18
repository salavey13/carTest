// app/api/cron/reels-daily-seed/route.ts
// ─────────────────────────────────────────────────────────────────────────────
// Автосев ежедневок REELS LEAGUE (reels league, 2026-12-18).
//
// Ручной / агентский запуск по запросу директора (крон отключён)
// создаёт на каждом факультете лиги (crews с metadata.league.parent =
// 'reels-league') открытые задачи category='reels_daily' каждому активному
// члену: по N штук на день (metadata.league.daily_count парента, по умолчанию
// 1), due — конец суток по МСК, created_by — владелец экипажа.
//
// Идемпотентность: перед созданием считаем уже существующие 'reels_daily'
// задачи члена на ЭТУ дату (по окну due_date) и досчитываем только разницу.
// Повторные последовательные запуски не плодят дубликаты; конкурентные
// вызовы сериализуются атомарным DB lease на календарный день МСК.
//
// Запуск: вручную / из бота или агентского скрипта — GET или POST с заголовком
// Authorization: Bearer <REELS_BOSS_TRIGGER_SECRET>; параметры:
// slug/date/count/title в query string или JSON body (POST-тело
// понимает те же параметры; title/count/date перекрывают метаданные).
// Крон намеренно отключён: дневной ритм запускает директор через агента.
//
// Ответ: { ok, day, crews: [{ slug, members, created, skipped }], created }.
// ─────────────────────────────────────────────────────────────────────────────

import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { supabaseAdmin } from "@/lib/supabase-server";
import {
  mskDateWindowUtc,
  mskDayWindowUtc,
  REELS_DAILY_CATEGORY,
  REELS_DAILY_DEFAULT_COUNT,
  REELS_DAILY_DEFAULT_TITLE,
  type MskDayWindow,
} from "@/app/franchize/lib/reels-daily";

const LEAGUE_PARENT_SLUG = "reels-league";

interface SeedSummary {
  slug: string;
  members: number;
  created: number;
  skipped: number;
}

async function handleSeed(request: Request): Promise<NextResponse> {
  let leaseOwner: string | undefined;
  let leaseKey: string | undefined;
  // Secret-gated manual / agent fallback. Never expose the service key to
  // clients; Reels Boss receives only the dedicated REELS_BOSS_TRIGGER_SECRET.
  const authHeader = request.headers.get("authorization");
  const cronSecretHeader = request.headers.get("x-cron-secret");
  const providedSecret = authHeader?.replace("Bearer ", "") || cronSecretHeader;
  const accepted = [process.env.REELS_BOSS_TRIGGER_SECRET]
    .filter((s): s is string => typeof s === "string" && s.length >= 32);
  if (accepted.length === 0) {
    console.error("[reels-daily-seed] REELS_BOSS_TRIGGER_SECRET is not configured (minimum 32 chars)");
    return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
  }
  if (!providedSecret || !accepted.includes(providedSecret)) {
    console.warn("[reels-daily-seed] Unauthorized access attempt");
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Параметры: query string (GET) или JSON-тело (POST), тело приоритетнее.
    const url = new URL(request.url);
    let slug = url.searchParams.get("slug") ?? undefined;
    let date = url.searchParams.get("date") ?? undefined;
    let title = url.searchParams.get("title") ?? undefined;
    let countRaw: string | null = url.searchParams.get("count");
    if (request.method === "POST") {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      if (typeof body.slug === "string" && body.slug) slug = body.slug;
      if (typeof body.date === "string" && body.date) date = body.date;
      if (typeof body.title === "string" && body.title) title = body.title;
      if (typeof body.count === "number" || typeof body.count === "string") {
        countRaw = String(body.count);
      }
    }

    let window: MskDayWindow;
    try {
      window = date ? mskDateWindowUtc(date) : mskDayWindowUtc(new Date());
    } catch {
      return NextResponse.json({ error: "bad date, want YYYY-MM-DD" }, { status: 400 });
    }
    const dueIso = window.end.toISOString(); // due — конец суток по МСК
    const startIso = window.start.toISOString();

    // One atomic DB lease per Moscow day prevents overlapping seed passes.
    leaseOwner = randomUUID();
    leaseKey = `reels-daily-seed:${window.day}`;
    const { data: leaseClaimed, error: leaseError } = await supabaseAdmin.rpc(
      "claim_reels_daily_seed_lease",
      { p_lease_key: leaseKey, p_owner_token: leaseOwner, p_lease_seconds: 900 },
    );
    if (leaseError) {
      console.error("[reels-daily-seed] lease claim failed:", leaseError.message);
      return NextResponse.json({ error: "seed lock unavailable" }, { status: 503 });
    }
    if (!leaseClaimed) {
      return NextResponse.json({ error: "daily seed already running", retryable: true }, { status: 409 });
    }

    // Дефолты лиги — из metadata.league парента.
    let defaultTitle = REELS_DAILY_DEFAULT_TITLE;
    let defaultCount = REELS_DAILY_DEFAULT_COUNT;
    const { data: parent } = await supabaseAdmin
      .from("crews")
      .select("metadata")
      .eq("slug", LEAGUE_PARENT_SLUG)
      .maybeSingle();
    const leagueMeta = (parent?.metadata as Record<string, unknown> | null)?.league as
      | Record<string, unknown>
      | undefined;
    if (typeof leagueMeta?.daily_title === "string" && leagueMeta.daily_title.trim()) {
      defaultTitle = leagueMeta.daily_title.trim().slice(0, 200);
    }
    const metaCount = Number(leagueMeta?.daily_count);
    if (Number.isFinite(metaCount) && metaCount >= 1 && metaCount <= 10) {
      defaultCount = Math.floor(metaCount);
    }

    let count = defaultCount;
    if (countRaw !== null && countRaw !== undefined) {
      const parsed = Number(countRaw);
      if (!Number.isFinite(parsed) || parsed < 1 || parsed > 10) {
        return NextResponse.json({ error: "count must be 1..10" }, { status: 400 });
      }
      count = Math.floor(parsed);
    }
    if (title) title = title.trim().slice(0, 200);

    // Факультеты: metadata.league.parent = 'reels-league' (+ фильтр slug).
    let crewQuery = supabaseAdmin
      .from("crews")
      .select("id, slug, name, owner_id, metadata")
      .eq("metadata->league->>parent", LEAGUE_PARENT_SLUG);
    if (slug) crewQuery = crewQuery.eq("slug", slug);
    const { data: crews, error: crewsError } = await crewQuery.limit(50);
    if (crewsError) {
      console.error("[reels-daily-seed] crews query failed:", crewsError.message);
      return NextResponse.json({ error: "crews query failed" }, { status: 500 });
    }
    if (!crews || crews.length === 0) {
      return NextResponse.json({ ok: true, day: window.day, crews: [], created: 0 });
    }

    const summary: SeedSummary[] = [];
    let totalCreated = 0;

    for (const crew of crews) {
      const { data: members, error: membersError } = await supabaseAdmin
        .from("crew_members")
        .select("user_id")
        .eq("crew_id", crew.id)
        .eq("membership_status", "active")
        .not("user_id", "is", null)
        .limit(200);
      if (membersError) {
        console.error(`[reels-daily-seed] members query failed (${crew.slug}):`, membersError.message);
        summary.push({ slug: crew.slug, members: 0, created: 0, skipped: 0 });
        continue;
      }
      const userIds = Array.from(
        new Set((members ?? []).map((m) => m.user_id as string).filter(Boolean)),
      );
      if (userIds.length === 0) {
        summary.push({ slug: crew.slug, members: 0, created: 0, skipped: 0 });
        continue;
      }

      // Уже существующие ежедневки этой даты (любого статуса — задачу на день
      // либо уже сделали, либо она стоит; досоздаём только недостающий count).
      // Границы (start, end]: сев ставит due_date РОВНО на конец суток
      // (= end), поэтому gt/lte — иначе засеянная утром задача не считалась
      // бы «существующей» и каждый 2h-слот плодил бы дубликат.
      const { data: existing, error: existingError } = await supabaseAdmin
        .from("crew_todos")
        .select("assigned_to")
        .eq("crew_id", crew.id)
        .eq("category", REELS_DAILY_CATEGORY)
        .gt("due_date", startIso)
        .lte("due_date", window.end.toISOString())
        // Максимум 200 активных участников × 10 ежедневок = 2 000.
        .limit(2500);
      if (existingError) {
        console.error(`[reels-daily-seed] existing query failed (${crew.slug}):`, existingError.message);
        summary.push({ slug: crew.slug, members: userIds.length, created: 0, skipped: userIds.length });
        continue;
      }
      const already = new Map<string, number>();
      for (const row of existing ?? []) {
        const key = row.assigned_to as string | null;
        if (key) already.set(key, (already.get(key) ?? 0) + 1);
      }

      const toInsert: Array<{
        id: string;
        crew_id: string;
        assigned_to: string;
        title: string;
        category: string;
        status: string;
        priority: string;
        due_date: string;
        created_by: string | null;
      }> = [];
      let skipped = 0;
      for (const userId of userIds) {
        const has = already.get(userId) ?? 0;
        const missing = count - has;
        if (missing <= 0) {
          skipped += 1;
          continue;
        }
        for (let i = 0; i < missing; i += 1) {
          toInsert.push({
            id: randomUUID(),
            crew_id: crew.id,
            assigned_to: userId,
            title: title ?? defaultTitle,
            category: REELS_DAILY_CATEGORY,
            status: "pending",
            priority: "medium",
            due_date: dueIso,
            created_by: crew.owner_id ?? null,
          });
        }
      }

      let created = 0;
      if (toInsert.length > 0) {
        const { error: insertError } = await supabaseAdmin
          .from("crew_todos")
          .insert(toInsert);
        if (insertError) {
          console.error(`[reels-daily-seed] insert failed (${crew.slug}):`, insertError.message);
        } else {
          created = toInsert.length;
        }
      }
      totalCreated += created;
      summary.push({ slug: crew.slug, members: userIds.length, created, skipped });
    }

    console.log(`[reels-daily-seed] day=${window.day} created=${totalCreated}`);
    return NextResponse.json({ ok: true, day: window.day, crews: summary, created: totalCreated });
  } catch (error) {
    console.error("[reels-daily-seed] crashed:", error);
    return NextResponse.json({ error: "internal error" }, { status: 500 });
  } finally {
    // Owner-checked release cannot remove a lease reclaimed by another run.
    // If the process dies, the bounded lease expires and a retry can recover.
    if (leaseOwner && leaseKey) {
      try {
        const { error: releaseError } = await supabaseAdmin.rpc(
          "release_reels_daily_seed_lease",
          { p_lease_key: leaseKey, p_owner_token: leaseOwner },
        );
        if (releaseError) console.error("[reels-daily-seed] lease release failed:", releaseError.message);
      } catch (releaseError) {
        console.error("[reels-daily-seed] lease release threw:", releaseError);
      }
    }
  }
}

export async function GET(request: Request): Promise<NextResponse> {
  return handleSeed(request);
}

export async function POST(request: Request): Promise<NextResponse> {
  return handleSeed(request);
}
