import { NextRequest, NextResponse } from "next/server";
import { computeTelegramWebAppHash, isTelegramInitDataFresh } from "@/lib/telegram-webapp-auth";
import { supabaseAdmin } from "@/lib/supabase-server";
import { logger } from "@/lib/logger";
import { eventFloorConfig } from "@/app/franchize/lib/event-floor-config";

export const runtime = "nodejs";
const roles = new Set(["owner", "admin", "co_owner"]);
const manifest = {
  version: 1,
  capabilities: {
    read_event: { method: "POST", action: "read", auth: "fresh Telegram initData + active crew owner/admin" },
    configure_floor: { method: "POST", action: "configure_floor", auth: "fresh Telegram initData + active crew owner/admin", effects: ["updates cars.specs.event_floor only"], excludes: ["inventory", "capacity", "booking", "publication", "payment"] },
  },
};

async function actor(raw: unknown) {
  if (typeof raw !== "string" || raw.length > 8192 || !process.env.TELEGRAM_BOT_TOKEN) return null;
  const result = await computeTelegramWebAppHash(raw, process.env.TELEGRAM_BOT_TOKEN);
  if (!result.isValid || !isTelegramInitDataFresh(raw)) return null;
  try {
    const id = String(JSON.parse(new URLSearchParams(raw).get("user") || "{}").id || "");
    return /^\d{4,20}$/.test(id) ? id : null;
  } catch { return null; }
}

export async function GET() { return NextResponse.json(manifest, { headers: { "Cache-Control": "public, max-age=300" } }); }

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const user = await actor(body.initData);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (typeof body.carId !== "string" || body.carId.length > 128) return NextResponse.json({ error: "Invalid event" }, { status: 400 });
    const { data: car, error } = await supabaseAdmin.from("cars").select("id,crew_id,specs").eq("id", body.carId).eq("type", "event").maybeSingle();
    if (error || !car?.crew_id) return NextResponse.json({ error: "Event not found" }, { status: 404 });
    const [crew, membership] = await Promise.all([
      supabaseAdmin.from("crews").select("owner_id").eq("id", car.crew_id).maybeSingle(),
      supabaseAdmin.from("crew_members").select("role,membership_status").eq("crew_id", car.crew_id).eq("user_id", user).maybeSingle(),
    ]);
    if (crew.error || membership.error) return NextResponse.json({ error: "Authorization unavailable" }, { status: 503 });
    if (crew.data?.owner_id !== user && !(membership.data?.membership_status === "active" && typeof membership.data.role === "string" && roles.has(membership.data.role))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (body.action === "read") {
      const { data: occurrences, error: occurrenceError } = await supabaseAdmin.from("franchize_event_occurrences").select("id,starts_at,timezone,capacity,booking_enabled,franchize_event_tables(id,label,seats,enabled)").eq("car_id", car.id).order("starts_at");
      if (occurrenceError) return NextResponse.json({ error: "Event data unavailable" }, { status: 503 });
      return NextResponse.json({ carId: car.id, specs: car.specs, occurrences });
    }
    if (body.action !== "configure_floor") return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
    const input = body.event_floor;
    if (!input || typeof input !== "object" || Array.isArray(input) || JSON.stringify(input).length > 32768) return NextResponse.json({ error: "Invalid floor" }, { status: 400 });
    // Normalize only visual metadata. Never accept booking, inventory or capacity here.
    const normalized = eventFloorConfig({ event_floor: input }, "");
    const specsRecord = (car.specs ?? {}) as Record<string, unknown>;
    const previous = specsRecord.event_floor && typeof specsRecord.event_floor === "object" && !Array.isArray(specsRecord.event_floor)
      ? specsRecord.event_floor as Record<string, unknown> : {};
    // Preserve occurrence overrides and the demo marker; this endpoint cannot promote a concept to inventory.
    const specs = { ...specsRecord, event_floor: { ...previous, ...normalized, occurrences: previous.occurrences, demo: previous.demo === true } };
    const { error: updateError } = await supabaseAdmin.from("cars").update({ specs }).eq("id", car.id).eq("crew_id", car.crew_id);
    if (updateError) return NextResponse.json({ error: "Floor update failed" }, { status: 503 });
    logger.info("[event-agent] floor configured", { carId: car.id, crewId: car.crew_id, actor: user, action: "configure_floor" });
    return NextResponse.json({ ok: true, carId: car.id, event_floor: specs.event_floor });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
