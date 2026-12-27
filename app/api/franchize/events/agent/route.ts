import { NextRequest, NextResponse } from "next/server";
import { computeTelegramWebAppHash, isTelegramInitDataFresh } from "@/lib/telegram-webapp-auth";
import { supabaseAdmin } from "@/lib/supabase-server";
import { logger } from "@/lib/logger";
import { eventFloorConfig } from "@/app/franchize/lib/event-floor-config";

export const runtime = "nodejs";
const roles = new Set(["owner", "admin", "co_owner"]);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const bounded = (v: unknown, n: number) => typeof v === "string" && v.trim().length > 0 && v.length <= n ? v.trim() : null;
async function canManage(crewId: string, user: string) {
  const [crew, membership] = await Promise.all([
    supabaseAdmin.from("crews").select("owner_id").eq("id", crewId).maybeSingle(),
    supabaseAdmin.from("crew_members").select("role,membership_status").eq("crew_id", crewId).eq("user_id", user).maybeSingle(),
  ]);
  if (crew.error || membership.error) return null;
  return crew.data?.owner_id === user || (membership.data?.membership_status === "active" && typeof membership.data.role === "string" && roles.has(membership.data.role));
}
const manifest = {
  version: 1,
  capabilities: {
    create_draft: { method: "POST", action: "create_draft", auth: "fresh Telegram initData + active crew owner/admin", effects: ["creates free draft catalogue event"], excludes: ["occurrence", "inventory", "booking", "payment"] },
    create_occurrence: { method: "POST", action: "create_occurrence", auth: "fresh Telegram initData + active crew owner/admin", effects: ["creates disabled occurrence from explicit date/time"], excludes: ["inventory", "booking", "payment"] },
    create_table: { method: "POST", action: "create_table", auth: "fresh Telegram initData + active crew owner/admin", effects: ["creates explicit occurrence table inventory"], excludes: ["booking", "payment"] },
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
    const declaredLength = Number(req.headers.get("content-length") || 0);
    if (declaredLength > 32768) return NextResponse.json({ error: "Payload too large" }, { status: 413 });
    const rawBody = await req.text();
    if (Buffer.byteLength(rawBody, "utf8") > 32768) return NextResponse.json({ error: "Payload too large" }, { status: 413 });
    let body: Record<string, any>;
    try { body = JSON.parse(rawBody); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    const user = await actor(body.initData);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    logger.info("[event-agent] request", { actor: user, action: bounded(body.action, 32) ?? "invalid", carId: bounded(body.carId, 128), requestId: typeof body.requestId === "string" && uuid.test(body.requestId) ? body.requestId : null });
    if (body.action === "create_draft") {
      const slug = bounded(body.crewSlug, 64), title = bounded(body.title, 120), description = bounded(body.description, 4000), imageUrl = bounded(body.imageUrl, 2048);
      if (!slug || !/^[a-z0-9-]+$/.test(slug) || !title || !description || !imageUrl || !imageUrl.startsWith("https://") || typeof body.requestId !== "string" || !uuid.test(body.requestId)) return NextResponse.json({ error: "Invalid draft input" }, { status: 400 });
      const { data: crew, error: crewError } = await supabaseAdmin.from("crews").select("id,name").eq("slug", slug).maybeSingle();
      if (crewError || !crew) return NextResponse.json({ error: "Crew not found" }, { status: 404 });
      const allowed = await canManage(crew.id, user);
      if (allowed === null) return NextResponse.json({ error: "Authorization unavailable" }, { status: 503 });
      if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      const id = "event-" + body.requestId;
      const { data: existing, error: existingError } = await supabaseAdmin.from("cars").select("id,crew_id,type,model").eq("id", id).maybeSingle();
      if (existingError) return NextResponse.json({ error: "Lookup unavailable" }, { status: 503 });
      if (existing) return existing.crew_id === crew.id && existing.type === "event" && existing.model === title ? NextResponse.json({ ok: true, carId: id, existing: true }) : NextResponse.json({ error: "Request ID conflict" }, { status: 409 });
      const { error: insertError } = await supabaseAdmin.from("cars").insert({ id, crew_id: crew.id, make: crew.name, model: title, description, image_url: imageUrl, type: "event", daily_price: 0, specs: { title, event_status: "draft", booking_enabled: false, ticket_price_rub: 0 } });
      if (insertError) return NextResponse.json({ error: "Draft creation failed" }, { status: 503 });
      logger.info("[event-agent] draft created", { carId: id, crewId: crew.id, actor: user, action: "create_draft" });
      return NextResponse.json({ ok: true, carId: id }, { status: 201 });
    }
    if (typeof body.carId !== "string" || body.carId.length > 128) return NextResponse.json({ error: "Invalid event" }, { status: 400 });
    const { data: car, error } = await supabaseAdmin.from("cars").select("id,crew_id,specs").eq("id", body.carId).eq("type", "event").maybeSingle();
    if (error || !car?.crew_id) return NextResponse.json({ error: "Event not found" }, { status: 404 });
    const allowed = await canManage(car.crew_id, user);
    if (allowed === null) return NextResponse.json({ error: "Authorization unavailable" }, { status: 503 });
    if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (body.action === "create_occurrence") {
      const startsAt = bounded(body.startsAt, 64), timezone = bounded(body.timezone, 64);
      const capacity = body.capacity == null ? null : body.capacity;
      if (typeof body.requestId !== "string" || !uuid.test(body.requestId) || !startsAt || !Number.isFinite(Date.parse(startsAt)) || !/(?:Z|[+-]\d{2}:\d{2})$/i.test(startsAt) || !timezone || (capacity !== null && (!Number.isInteger(capacity) || capacity < 1 || capacity > 10000))) return NextResponse.json({ error: "Invalid occurrence" }, { status: 400 });
      try { new Intl.DateTimeFormat("en-US", { timeZone: timezone }); } catch { return NextResponse.json({ error: "Invalid timezone" }, { status: 400 }); }
      const { data: existing, error: lookupError } = await supabaseAdmin.from("franchize_event_occurrences").select("id,car_id,starts_at,timezone,capacity").eq("id", body.requestId).maybeSingle();
      if (lookupError) return NextResponse.json({ error: "Lookup unavailable" }, { status: 503 });
      if (existing) return existing.car_id === car.id && new Date(existing.starts_at).getTime() === Date.parse(startsAt) && existing.timezone === timezone && existing.capacity === capacity ? NextResponse.json({ ok: true, occurrenceId: existing.id, existing: true }) : NextResponse.json({ error: "Request ID conflict" }, { status: 409 });
      const { error: insertError } = await supabaseAdmin.from("franchize_event_occurrences").insert({ id: body.requestId, crew_id: car.crew_id, car_id: car.id, starts_at: startsAt, timezone, capacity, booking_enabled: false });
      if (insertError) return NextResponse.json({ error: "Occurrence creation failed" }, { status: 503 });
      logger.info("[event-agent] occurrence created", { carId: car.id, crewId: car.crew_id, actor: user, occurrenceId: body.requestId, action: "create_occurrence" });
      return NextResponse.json({ ok: true, occurrenceId: body.requestId }, { status: 201 });
    }
    if (body.action === "create_table") {
      const occurrenceId = typeof body.occurrenceId === "string" ? body.occurrenceId : "";
      const label = bounded(body.label, 64);
      const seats = body.seats, x = body.x, y = body.y;
      if (!uuid.test(occurrenceId) || typeof body.requestId !== "string" || !uuid.test(body.requestId) || !label || !Number.isInteger(seats) || seats < 1 || seats > 100 || typeof x !== "number" || !Number.isFinite(x) || x < 0 || x > 100 || typeof y !== "number" || !Number.isFinite(y) || y < 0 || y > 100) return NextResponse.json({ error: "Invalid table" }, { status: 400 });
      const { data: occurrence, error: occurrenceError } = await supabaseAdmin.from("franchize_event_occurrences").select("id,booking_enabled").eq("id", occurrenceId).eq("car_id", car.id).maybeSingle();
      if (occurrenceError || !occurrence) return NextResponse.json({ error: "Occurrence not found" }, { status: 404 });
      if (occurrence.booking_enabled) return NextResponse.json({ error: "Disable booking before inventory changes" }, { status: 409 });
      const { data: existing, error: lookupError } = await supabaseAdmin.from("franchize_event_tables").select("id,occurrence_id,label,seats,x,y").eq("id", body.requestId).maybeSingle();
      if (lookupError) return NextResponse.json({ error: "Lookup unavailable" }, { status: 503 });
      if (existing) return existing.occurrence_id === occurrenceId && existing.label === label && existing.seats === seats && Number(existing.x) === x && Number(existing.y) === y ? NextResponse.json({ ok: true, tableId: existing.id, existing: true }) : NextResponse.json({ error: "Request ID conflict" }, { status: 409 });
      const { error: insertError } = await supabaseAdmin.from("franchize_event_tables").insert({ id: body.requestId, occurrence_id: occurrenceId, label, seats, x, y, enabled: true });
      if (insertError) return NextResponse.json({ error: "Table creation failed" }, { status: 503 });
      logger.info("[event-agent] table created", { carId: car.id, crewId: car.crew_id, actor: user, occurrenceId, tableId: body.requestId, action: "create_table" });
      return NextResponse.json({ ok: true, tableId: body.requestId }, { status: 201 });
    }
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
    const specs = { ...specsRecord, event_floor: { ...previous, ...normalized, stage: input.stage === false ? false : normalized.stage, occurrences: previous.occurrences, demo: previous.demo === true } };
    const { error: updateError } = await supabaseAdmin.from("cars").update({ specs }).eq("id", car.id).eq("crew_id", car.crew_id);
    if (updateError) return NextResponse.json({ error: "Floor update failed" }, { status: 503 });
    logger.info("[event-agent] floor configured", { carId: car.id, crewId: car.crew_id, actor: user, action: "configure_floor" });
    return NextResponse.json({ ok: true, carId: car.id, event_floor: specs.event_floor });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
