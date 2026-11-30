// Server-side image upload for vehicle and character administration.
// The service-role key is never exposed to the browser. Every upload is bound
// to a verified Telegram actor and an authorized vehicle/crew (or platform admin).

import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabaseAdmin";
import { resolveServerActorUserId } from "@/app/franchize/server-actions/shared/auth-helpers";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ALLOWED_BUCKETS = new Set(["carpix", "character-images"]);

async function isPlatformAdmin(supabase: ReturnType<typeof createSupabaseAdminClient>, actorUserId: string): Promise<boolean> {
  const { data: user } = await supabase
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

async function canManageCrew(
  supabase: ReturnType<typeof createSupabaseAdminClient>,
  actorUserId: string,
  crew: { id: string; owner_id?: string | null },
): Promise<boolean> {
  if (await isPlatformAdmin(supabase, actorUserId)) return true;
  if (crew.owner_id === actorUserId) return true;
  const { data: membership } = await supabase
    .from("crew_members")
    .select("role, membership_status")
    .eq("crew_id", crew.id)
    .eq("user_id", actorUserId)
    .maybeSingle();
  return membership?.membership_status === "active"
    && ["owner", "admin", "co_owner"].includes(membership.role || "");
}

async function canManageVehicle(
  supabase: ReturnType<typeof createSupabaseAdminClient>,
  actorUserId: string,
  vehicle: { owner_id?: string | null; crew_id?: string | null },
): Promise<boolean> {
  if (await isPlatformAdmin(supabase, actorUserId)) return true;
  if (vehicle.owner_id === actorUserId) return true;
  if (!vehicle.crew_id) return false;
  const { data: crew } = await supabase
    .from("crews")
    .select("id, owner_id")
    .eq("id", vehicle.crew_id)
    .maybeSingle();
  return crew ? canManageCrew(supabase, actorUserId, crew) : false;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const claimedActorUserId = String(formData.get("actorUserId") || "").trim() || undefined;
    const initData = String(formData.get("initData") || "").trim() || undefined;
    const actorUserId = await resolveServerActorUserId({ claimedActorUserId, initData });
    if (!actorUserId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized — нужен подтверждённый вход через Telegram WebApp." },
        { status: 401 },
      );
    }

    const file = formData.get("file");
    const bucket = String(formData.get("bucket") || "carpix");
    const path = String(formData.get("path") || "");
    const upsert = String(formData.get("upsert") || "true") === "true";
    const ownerId = String(formData.get("ownerId") || "").trim();
    const crewId = String(formData.get("crewId") || "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, error: "file is required" }, { status: 400 });
    }
    if (!ALLOWED_BUCKETS.has(bucket)) {
      return NextResponse.json({ success: false, error: "Недопустимое хранилище для этого endpoint." }, { status: 400 });
    }

    const segments = path.split("/");
    if (
      path.startsWith("/")
      || path.includes(String.fromCharCode(92))
      || segments.length !== 2
      || !segments[0]
      || segments[0] === "."
      || segments[0] === ".."
      || segments[0].includes("..")
      || segments[1] !== "image_1.jpg"
    ) {
      return NextResponse.json({ success: false, error: "invalid image path" }, { status: 400 });
    }
    const sanitizedPath = `${segments[0]}/image_1.jpg`;

    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);
    if (!allowedTypes.has(file.type)) {
      return NextResponse.json({ success: false, error: `unsupported content type: ${file.type}` }, { status: 400 });
    }

    // Keep the cap below Vercel's default 4.5 MB request-body limit.
    const MAX_BYTES = 4 * 1024 * 1024;
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { success: false, error: `Файл слишком большой (${(file.size / 1024 / 1024).toFixed(1)} МБ); макс. 4 МБ.` },
        { status: 413 },
      );
    }

    const supabaseAdmin = createSupabaseAdminClient();

    if (bucket === "character-images") {
      if (!await isPlatformAdmin(supabaseAdmin, actorUserId)) {
        return NextResponse.json({ success: false, error: "Недостаточно прав для управления персонажами." }, { status: 403 });
      }
    } else {
      const vehicleId = segments[0];
      const { data: vehicle, error: vehicleError } = await supabaseAdmin
        .from("cars")
        .select("id, owner_id, crew_id")
        .eq("id", vehicleId)
        .maybeSingle();
      if (vehicleError) {
        return NextResponse.json({ success: false, error: vehicleError.message }, { status: 500 });
      }

      if (vehicle) {
        if (!await canManageVehicle(supabaseAdmin, actorUserId, vehicle)) {
          return NextResponse.json({ success: false, error: "Недостаточно прав для загрузки фото этой техники." }, { status: 403 });
        }
      } else if (crewId) {
        const { data: crew, error: crewError } = await supabaseAdmin
          .from("crews")
          .select("id, owner_id")
          .eq("id", crewId)
          .maybeSingle();
        if (crewError || !crew) {
          return NextResponse.json({ success: false, error: crewError?.message || "Экипаж не найден." }, { status: 404 });
        }
        if (!await canManageCrew(supabaseAdmin, actorUserId, crew)) {
          return NextResponse.json({ success: false, error: "Недостаточно прав для загрузки фото в этот экипаж." }, { status: 403 });
        }
      } else if (!ownerId || ownerId !== actorUserId) {
        return NextResponse.json({ success: false, error: "Для новой личной техники ownerId должен совпадать с подтверждённым пользователем." }, { status: 403 });
      }
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const { error: uploadError } = await supabaseAdmin.storage.from(bucket).upload(sanitizedPath, buffer, {
      contentType: file.type,
      upsert,
      cacheControl: "3600",
    });
    if (uploadError) {
      console.error("[/api/cars/upload-image] storage upload failed:", uploadError);
      return NextResponse.json({ success: false, error: uploadError.message || "Storage upload failed" }, { status: 500 });
    }

    if (!SUPABASE_URL) {
      return NextResponse.json({ success: false, error: "NEXT_PUBLIC_SUPABASE_URL not set" }, { status: 500 });
    }
    const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${sanitizedPath}`;
    return NextResponse.json({ success: true, publicUrl, path: sanitizedPath, bucket, uploadedBy: actorUserId });
  } catch (err: unknown) {
    console.error("[/api/cars/upload-image] unhandled error:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
