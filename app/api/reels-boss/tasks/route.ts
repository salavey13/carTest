// app/api/reels-boss/tasks/route.ts
// Dynamic REELS BOSS task creation. Task definitions arrive in the request;
// the server uses its existing Supabase service client and never exposes keys.

import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { supabaseAdmin } from "@/lib/supabase-server";
import { mskDateWindowUtc, mskDayWindowUtc, REELS_DAILY_CATEGORY } from "@/app/franchize/lib/reels-daily";

export const runtime = "nodejs";
export const maxDuration = 30;

const ALLOWED_FACULTIES = new Set(["reels-ugc", "reels-ai-factory", "reels-mama"]);
const LEAGUE_PARENT_SLUG = "reels-league";
const MAX_TASKS = 10;
const MEMBER_PAGE_SIZE = 200;
const MAX_MEMBERS_PER_CREW = 500;

type TaskInput = {
  title: string;
  description?: string;
  priority?: "low" | "medium" | "high";
};

function jsonError(message: string, status: number) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidRequestId(value: unknown): value is string {
  return typeof value === "string"
    && value.length >= 8
    && value.length <= 100
    && /^[A-Za-z0-9.:-]+$/.test(value);
}

function parseTasks(value: unknown): TaskInput[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_TASKS) return null;
  const tasks: TaskInput[] = [];
  for (const item of value) {
    if (!isRecord(item) || typeof item.title !== "string") return null;
    const title = item.title.trim();
    if (!title || title.length > 200) return null;
    if (item.description !== undefined && (typeof item.description !== "string" || item.description.length > 1500)) return null;
    const priority = item.priority === undefined ? "medium" : item.priority;
    if (priority !== "low" && priority !== "medium" && priority !== "high") return null;
    tasks.push({
      title,
      description: typeof item.description === "string" ? item.description.trim() : undefined,
      priority,
    });
  }
  return tasks;
}

export async function POST(request: Request): Promise<NextResponse> {
  const authHeader = request.headers.get("authorization");
  const providedSecret = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : "";
  const expectedSecret = process.env.REELS_BOSS_TRIGGER_SECRET;
  if (!expectedSecret || expectedSecret.length < 32) {
    console.error("[reels-boss-tasks] REELS_BOSS_TRIGGER_SECRET missing or too short");
    return jsonError("Server configuration error", 500);
  }
  if (!providedSecret || providedSecret !== expectedSecret) {
    return jsonError("Unauthorized", 401);
  }

  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!isRecord(parsed)) return jsonError("JSON body must be an object", 400);
    body = parsed;
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const requestId = body.requestId;
  if (!isValidRequestId(requestId)) {
    return jsonError("requestId is required (8-100 safe characters) for idempotency", 400);
  }
  const tasks = parseTasks(body.tasks);
  if (!tasks) {
    return jsonError("tasks must contain 1-10 items with title (max 200 chars), optional description (max 1500), and priority low|medium|high", 400);
  }
  if (!Array.isArray(body.crewSlugs) || body.crewSlugs.length < 1 || body.crewSlugs.length > ALLOWED_FACULTIES.size) {
    return jsonError("crewSlugs must contain one or more active faculty slugs", 400);
  }
  if (body.crewSlugs.some((slug) => typeof slug !== "string")) {
    return jsonError("crewSlugs must contain strings", 400);
  }
  const crewSlugs = [...new Set(body.crewSlugs as string[])];
  if (crewSlugs.some((slug) => !ALLOWED_FACULTIES.has(slug))) {
    return jsonError("Only configured REELS LEAGUE faculty slugs are allowed", 400);
  }

  let dayWindow;
  try {
    dayWindow = typeof body.date === "string"
      ? mskDateWindowUtc(body.date)
      : mskDayWindowUtc(new Date());
  } catch {
    return jsonError("date must be a real YYYY-MM-DD Moscow calendar date", 400);
  }

  const requestedAssignees = body.assignedUserIds;
  if (requestedAssignees !== undefined && (
    !Array.isArray(requestedAssignees)
    || requestedAssignees.length < 1
    || requestedAssignees.length > MAX_MEMBERS_PER_CREW
    || requestedAssignees.some((id) => typeof id !== "string" || !id.trim())
    || new Set(requestedAssignees).size !== requestedAssignees.length
  )) {
    return jsonError("assignedUserIds must be a non-empty array of user IDs when supplied", 400);
  }

  const leaseOwner = randomUUID();
  const leaseKey = `reels-boss-tasks:${requestId}`;
  let leaseClaimed = false;

  try {
    const { data: claimed, error: leaseError } = await supabaseAdmin.rpc(
      "claim_reels_daily_seed_lease",
      { p_lease_key: leaseKey, p_owner_token: leaseOwner, p_lease_seconds: 900 },
    );
    if (leaseError) {
      console.error("[reels-boss-tasks] lease claim failed:", leaseError.message);
      return jsonError("Task creation lock unavailable", 503);
    }
    if (!claimed) return NextResponse.json({ ok: false, error: "request already running", retryable: true }, { status: 409 });
    leaseClaimed = true;

    const { data: crews, error: crewsError } = await supabaseAdmin
      .from("crews")
      .select("id, slug, name, owner_id, metadata")
      .in("slug", crewSlugs);
    if (crewsError) {
      console.error("[reels-boss-tasks] crew lookup failed:", crewsError.message);
      return jsonError("Could not load requested faculties", 500);
    }
    const crewBySlug = new Map((crews ?? []).map((crew) => [crew.slug, crew] as const));
    if (crewSlugs.some((slug) => {
      const crew = crewBySlug.get(slug);
      const metadata = crew?.metadata as Record<string, unknown> | null;
      const league = metadata?.league as Record<string, unknown> | undefined;
      return !crew || league?.parent !== LEAGUE_PARENT_SLUG;
    })) {
      return jsonError("One or more requested crews are not configured as REELS LEAGUE faculties", 400);
    }

    const marker = `[[reels-boss-request:${requestId}]]`;
    const results: Array<{ slug: string; members: number; created: number; skipped: number; reason?: string }> = [];
    const dueDate = dayWindow.end.toISOString();
    let totalCreated = 0;

    // Resolve and validate every target membership before the first insert so
    // a bad assignee list cannot leave a partially-created multi-faculty batch.
    const membersByCrew = new Map<string, { activeIds: string[]; assigneeIds: string[] }>();
    for (const slug of crewSlugs) {
      const crew = crewBySlug.get(slug)!;
      const activeIdSet = new Set<string>();
      for (let offset = 0; ; offset += MEMBER_PAGE_SIZE) {
        const { data: memberRows, error: membersError } = await supabaseAdmin
          .from("crew_members")
          .select("user_id")
          .eq("crew_id", crew.id)
          .eq("membership_status", "active")
          .not("user_id", "is", null)
          .range(offset, offset + MEMBER_PAGE_SIZE - 1);
        if (membersError) {
          console.error(`[reels-boss-tasks] member lookup failed (${slug}):`, membersError.message);
          return jsonError(`Could not load active members for ${slug}`, 500);
        }
        for (const row of memberRows ?? []) {
          if (row.user_id) activeIdSet.add(row.user_id);
        }
        if (activeIdSet.size > MAX_MEMBERS_PER_CREW) {
          return jsonError(`Faculty ${slug} exceeds the ${MAX_MEMBERS_PER_CREW}-member safety limit`, 400);
        }
        if ((memberRows ?? []).length < MEMBER_PAGE_SIZE) break;
      }
      const activeIds = [...activeIdSet];
      const assigneeIds = requestedAssignees === undefined
        ? activeIds
        : activeIds.filter((id) => (requestedAssignees as string[]).includes(id));
      if (requestedAssignees !== undefined && assigneeIds.length !== requestedAssignees.length) {
        return jsonError(`assignedUserIds contains a non-active member of ${slug}`, 400);
      }
      membersByCrew.set(slug, { activeIds, assigneeIds });
    }

    for (const slug of crewSlugs) {
      const crew = crewBySlug.get(slug)!;
      const { activeIds, assigneeIds } = membersByCrew.get(slug)!;
      if (assigneeIds.length === 0) {
        results.push({ slug, members: activeIds.length, created: 0, skipped: 0, reason: "no eligible active members" });
        continue;
      }

      // A repeated requestId is a no-op per faculty, including after a prior
      // successful run released its lease. This is the durable idempotency check.
      const { data: prior, error: priorError } = await supabaseAdmin
        .from("crew_todos")
        .select("id")
        .eq("crew_id", crew.id)
        .eq("category", REELS_DAILY_CATEGORY)
        .ilike("description", `%${marker}%`)
        .limit(1);
      if (priorError) {
        console.error(`[reels-boss-tasks] idempotency lookup failed (${slug}):`, priorError.message);
        results.push({ slug, members: assigneeIds.length, created: 0, skipped: 0, reason: "idempotency lookup failed" });
        continue;
      }
      if (prior?.length) {
        results.push({ slug, members: assigneeIds.length, created: 0, skipped: tasks.length * assigneeIds.length, reason: "request already applied" });
        continue;
      }

      const inserts = tasks.flatMap((task) => assigneeIds.map((userId) => ({
        id: randomUUID(),
        crew_id: crew.id,
        assigned_to: userId,
        title: task.title,
        description: [task.description, marker].filter(Boolean).join("\n\n"),
        category: REELS_DAILY_CATEGORY,
        status: "pending",
        priority: task.priority ?? "medium",
        due_date: dueDate,
        created_by: crew.owner_id ?? null,
      })));

      const { error: insertError } = await supabaseAdmin.from("crew_todos").insert(inserts);
      if (insertError) {
        console.error(`[reels-boss-tasks] insert failed (${slug}):`, insertError.message);
        results.push({ slug, members: assigneeIds.length, created: 0, skipped: 0, reason: "insert failed" });
        continue;
      }
      totalCreated += inserts.length;
      results.push({ slug, members: assigneeIds.length, created: inserts.length, skipped: 0 });
    }

    const failed = results.some((result) => result.reason && result.reason !== "request already applied" && result.reason !== "no eligible active members");
    return NextResponse.json({
      ok: !failed,
      requestId,
      day: dayWindow.day,
      category: REELS_DAILY_CATEGORY,
      taskDefinitions: tasks.length,
      crews: results,
      created: totalCreated,
      idempotent: true,
    }, { status: failed ? 207 : 200 });
  } catch (error) {
    console.error("[reels-boss-tasks] unexpected failure:", error);
    return jsonError("Internal task creation error", 500);
  } finally {
    if (leaseClaimed) {
      const { error } = await supabaseAdmin.rpc(
        "release_reels_daily_seed_lease",
        { p_lease_key: leaseKey, p_owner_token: leaseOwner },
      );
      if (error) console.error("[reels-boss-tasks] lease release failed:", error.message);
    }
  }
}
