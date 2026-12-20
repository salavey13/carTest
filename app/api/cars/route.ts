import { NextResponse } from "next/server";

// Query-param driven GET (reads request.url) → never statically prerender.
export const dynamic = "force-dynamic";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { validateEventSpecs } from "@/lib/event-catalog-validation";
import { resolveServerActorUserId } from "@/app/franchize/server-actions/shared/auth-helpers";
import type { Database } from "@/types/database.types";

type CrewAccessTarget = { id: string; owner_id?: string | null };
type VehicleAccessTarget = { owner_id?: string | null; crew_id?: string | null };

async function isPlatformAdmin(actorUserId: string): Promise<boolean> {
  const { data: user } = await supabaseAdmin
    .from("users")
    .select("role, status, metadata")
    .eq("user_id", actorUserId)
    .maybeSingle();
  const metadata = (user?.metadata ?? {}) as Record<string, unknown>;
  return user?.status === "admin"
    || user?.role === "admin"
    || user?.role === "vprAdmin"
    || metadata.role === "admin"
    || metadata.status === "admin";
}

async function canManageCrew(actorUserId: string, crew: CrewAccessTarget): Promise<boolean> {
  if (await isPlatformAdmin(actorUserId)) return true;
  if (crew.owner_id === actorUserId) return true;
  const { data: membership } = await supabaseAdmin
    .from("crew_members")
    .select("role, membership_status")
    .eq("crew_id", crew.id)
    .eq("user_id", actorUserId)
    .maybeSingle();
  return membership?.membership_status === "active"
    && ["owner", "admin", "co_owner"].includes(membership.role || "");
}

async function canManageVehicle(actorUserId: string, vehicle: VehicleAccessTarget): Promise<boolean> {
  if (await isPlatformAdmin(actorUserId)) return true;
  if (vehicle.owner_id === actorUserId) return true;
  if (!vehicle.crew_id) return false;
  const { data: crew } = await supabaseAdmin
    .from("crews")
    .select("id, owner_id")
    .eq("id", vehicle.crew_id)
    .maybeSingle();
  return crew ? canManageCrew(actorUserId, crew) : false;
}

async function resolveRequestActor(body: Record<string, unknown>): Promise<string | null> {
  return resolveServerActorUserId({
    claimedActorUserId: typeof body.actorUserId === "string"
      ? body.actorUserId
      : typeof body.owner_id === "string" ? body.owner_id : undefined,
    initData: typeof body.initData === "string" ? body.initData : undefined,
  });
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const type = url.searchParams.get("type"); // optional filter
    const owner = url.searchParams.get("owner"); // optional
    let q = supabaseAdmin
      .from("cars")
      .select("id, make, model, description, image_url, rent_link, daily_price, type, specs, owner_id, is_test_result, created_at")
      .order("created_at", { ascending: false })
      .limit(200);

    if (type) q = q.eq("type", type);
    if (owner) q = q.eq("owner_id", owner);

    const { data, error } = await q;
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data });
  } catch (err: unknown) {
    return NextResponse.json({ success: false, error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const actorUserId = await resolveRequestActor(body);
    if (!actorUserId) {
      return NextResponse.json({ success: false, error: "Unauthorized — откройте приложение через Telegram." }, { status: 401 });
    }

    const type = typeof body.type === "string" ? body.type.trim() : "";
    const explicitMake = typeof body.make === "string" ? body.make.trim() : "";
    const explicitModel = typeof body.model === "string" ? body.model.trim() : "";
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!type || (!title && !explicitMake && !explicitModel)) {
      return NextResponse.json({ success: false, error: "type and a title or make/model are required" }, { status: 400 });
    }

    const rawId = body.slug || body.id || `${type}-${Date.now()}`;
    const rowId = String(rawId).trim();
    if (!rowId || rowId.length > 200 || rowId.includes("/") || rowId.includes(String.fromCharCode(92))) {
      return NextResponse.json({ success: false, error: "invalid vehicle id" }, { status: 400 });
    }

    const dailyPrice = Number(body.daily_price ?? 0);
    if (!Number.isFinite(dailyPrice) || dailyPrice < 0) {
      return NextResponse.json({ success: false, error: "daily_price must be a non-negative number" }, { status: 400 });
    }
    const incomingSpecs = body.specs === undefined ? {} : body.specs;
    if (!incomingSpecs || typeof incomingSpecs !== "object" || Array.isArray(incomingSpecs)) {
      return NextResponse.json({ success: false, error: "specs must be a JSON object" }, { status: 400 });
    }

    const { data: existing, error: existingError } = await supabaseAdmin
      .from("cars")
      .select("id, owner_id, crew_id, specs, type, make")
      .eq("id", rowId)
      .maybeSingle();
    if (existingError) {
      return NextResponse.json({ success: false, error: existingError.message }, { status: 500 });
    }

    let targetCrew: CrewAccessTarget | null = null;
    const requestedCrewId = typeof body.crew_id === "string" && body.crew_id.trim()
      ? body.crew_id.trim()
      : null;

    if (existing) {
      if (!await canManageVehicle(actorUserId, existing)) {
        return NextResponse.json({ success: false, error: "Недостаточно прав для изменения этой техники." }, { status: 403 });
      }
      // Moving an existing vehicle between crews is a separate, deliberate
      // operation. A generic upsert must never silently reassign ownership.
      if (requestedCrewId && requestedCrewId !== existing.crew_id) {
        return NextResponse.json({ success: false, error: "Перенос техники между экипажами через этот endpoint запрещён." }, { status: 403 });
      }
    } else if (requestedCrewId) {
      const { data: crew, error: crewError } = await supabaseAdmin
        .from("crews")
        .select("id, owner_id")
        .eq("id", requestedCrewId)
        .maybeSingle();
      if (crewError || !crew) {
        return NextResponse.json({ success: false, error: crewError?.message || "Экипаж не найден." }, { status: 404 });
      }
      if (!await canManageCrew(actorUserId, crew)) {
        return NextResponse.json({ success: false, error: "Недостаточно прав для добавления техники в этот экипаж." }, { status: 403 });
      }
      targetCrew = crew;
    }

    const mergedSpecs = existing?.specs && typeof existing.specs === "object" && !Array.isArray(existing.specs)
      ? { ...(existing.specs as Record<string, unknown>), ...(incomingSpecs as Record<string, unknown>) }
      : incomingSpecs as Record<string, unknown>;
    if (type === "event" && !(existing?.crew_id || requestedCrewId)) {
      return NextResponse.json({ success: false, error: "Event catalogue items must belong to a crew." }, { status: 400 });
    }
    if (type === "event") {
      if (typeof mergedSpecs.title !== "string" || !mergedSpecs.title.trim()) {
        mergedSpecs.title = explicitMake || title;
      }
      const eventSpecsError = validateEventSpecs(mergedSpecs);
      if (eventSpecsError) return NextResponse.json({ success: false, error: eventSpecsError }, { status: 400 });
    }
    const platformAdmin = await isPlatformAdmin(actorUserId);
    if (!existing && !targetCrew && typeof body.owner_id === "string" && body.owner_id !== actorUserId && !platformAdmin) {
      return NextResponse.json({ success: false, error: "Нельзя создавать технику от имени другого владельца." }, { status: 403 });
    }

    const writeRow: Database["public"]["Tables"]["cars"]["Update"] = {
      make: (explicitMake || type).slice(0, 128),
      model: (explicitModel || title).slice(0, 256),
      description: typeof body.description === "string" ? body.description : "",
      image_url: typeof body.image_url === "string" ? body.image_url : "",
      rent_link: typeof body.rent_link === "string" ? body.rent_link : "",
      daily_price: dailyPrice,
      type,
      specs: mergedSpecs as Database["public"]["Tables"]["cars"]["Row"]["specs"],
      is_test_result: typeof body.is_test_result === "boolean" ? body.is_test_result : false,
      // Ownership is server-derived. A crew vehicle belongs to the crew owner;
      // a personal vehicle belongs to the authenticated actor.
      owner_id: existing ? existing.owner_id : targetCrew?.owner_id ?? (platformAdmin && typeof body.owner_id === "string" ? body.owner_id : actorUserId),
      crew_id: existing ? existing.crew_id : targetCrew?.id ?? null,
    };

    const write = existing
      ? await supabaseAdmin.from("cars").update(writeRow).eq("id", rowId).select("*").single()
      : await supabaseAdmin.from("cars").insert({ id: rowId, ...writeRow } as Database["public"]["Tables"]["cars"]["Insert"]).select("*").single();

    if (write.error) return NextResponse.json({ success: false, error: write.error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: write.data });
  } catch (err: unknown) {
    return NextResponse.json({ success: false, error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}

// Backward-compatible alias for older clients that still send PUT for upsert.
export async function PUT(request: Request) {
  return POST(request);
}

// PATCH /api/cars?id=<vehicleId> — only the authenticated owner, crew admin,
// or platform admin may update a vehicle. owner_id/crew_id are never patchable.
export async function PATCH(request: Request) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "?id=<vehicleId> query param is required" }, { status: 400 });
    }

    const body = await request.json() as Record<string, unknown>;
    const actorUserId = await resolveRequestActor(body);
    if (!actorUserId) {
      return NextResponse.json({ success: false, error: "Unauthorized — откройте приложение через Telegram." }, { status: 401 });
    }

    const { data: existing, error: readError } = await supabaseAdmin
      .from("cars")
      .select("id, owner_id, crew_id, specs, type, make")
      .eq("id", id)
      .maybeSingle();
    if (readError) return NextResponse.json({ success: false, error: readError.message }, { status: 500 });
    if (!existing) return NextResponse.json({ success: false, error: `No car row found with id=${id}` }, { status: 404 });
    if (!await canManageVehicle(actorUserId, existing)) {
      return NextResponse.json({ success: false, error: "Недостаточно прав для изменения этой техники." }, { status: 403 });
    }

    const allowedKeys = ["make", "model", "description", "image_url", "rent_link", "daily_price", "specs", "is_test_result", "type"] as const;
    const patch: Record<string, unknown> = {};
    for (const key of allowedKeys) {
      if (key in body) patch[key] = body[key];
    }
    if (Object.keys(patch).length === 0) {
      return NextResponse.json({ success: false, error: "No valid fields to update" }, { status: 400 });
    }

    if ("daily_price" in patch) {
      const price = Number(patch.daily_price);
      if (!Number.isFinite(price) || price < 0) {
        return NextResponse.json({ success: false, error: "daily_price must be a non-negative number" }, { status: 400 });
      }
      patch.daily_price = price;
    }
    if ("specs" in patch) {
      if (!patch.specs || typeof patch.specs !== "object" || Array.isArray(patch.specs)) {
        return NextResponse.json({ success: false, error: "specs must be a JSON object" }, { status: 400 });
      }
      const existingSpecs = existing.specs && typeof existing.specs === "object" && !Array.isArray(existing.specs)
        ? existing.specs as Record<string, unknown>
        : {};
      patch.specs = { ...existingSpecs, ...(patch.specs as Record<string, unknown>) };
    }

    const nextType = typeof patch.type === "string" ? patch.type : existing.type;
    if (nextType === "event" && !existing.crew_id) {
      return NextResponse.json({ success: false, error: "Event catalogue items must belong to a crew." }, { status: 400 });
    }
    if (nextType === "event") {
      const nextSpecs = (patch.specs && typeof patch.specs === "object" && !Array.isArray(patch.specs)
        ? patch.specs
        : existing.specs && typeof existing.specs === "object" && !Array.isArray(existing.specs)
          ? existing.specs
          : {}) as Record<string, unknown>;
      if (typeof nextSpecs.title !== "string" || !nextSpecs.title.trim()) {
        nextSpecs.title = typeof patch.make === "string" ? patch.make : existing.make;
      }
      const eventSpecsError = validateEventSpecs(nextSpecs);
      if (eventSpecsError) return NextResponse.json({ success: false, error: eventSpecsError }, { status: 400 });
      patch.specs = nextSpecs;
    }

    const { data, error } = await supabaseAdmin
      .from("cars")
      .update(patch as Database["public"]["Tables"]["cars"]["Update"])
      .eq("id", id)
      .select("id, make, model, specs, type, owner_id, crew_id")
      .single();

    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data, updatedCount: 1 });
  } catch (err: unknown) {
    return NextResponse.json({ success: false, error: err instanceof Error ? err.message : String(err) }, { status: 500 });
  }
}
