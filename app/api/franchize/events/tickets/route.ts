import { NextRequest, NextResponse } from "next/server";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { computeTelegramWebAppHash, isTelegramInitDataFresh } from "@/lib/telegram-webapp-auth";
import { supabaseAdmin } from "@/lib/supabase-server";
import { logger } from "@/lib/logger";
import { eventTicketQrDataUrl } from "@/app/franchize/lib/qr-code";

export const runtime = "nodejs";

// Bike City / franchize event ticketing — one POST endpoint with explicit
// actions: layout (public, pre-auth browsing) / staff / register / scan /
// mine / cancel. Every write goes through server-only RPCs
// (franchize_event_register, franchize_event_checkin) that are revoked from
// public/anon/authenticated and granted to service_role only — browsers never
// touch the tables directly. The QR payload is {id, v: ticket version} signed
// with HMAC-SHA256; the RPC compares the embedded version against the live
// row, so a reissued/revoked ticket instantly invalidates older printed codes.
const TICKET_PREFIX = "franchize_event_";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function secret(): string {
  const s = process.env.FRANCHIZE_TICKET_SECRET;
  if (!s || s.length < 32) throw Error("Ticket signing not configured");
  return s;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function ticketQr(id: string, version: string): string {
  const payload = Buffer.from(JSON.stringify({ id, v: version })).toString("base64url");
  return TICKET_PREFIX + payload + "." + sign(payload);
}

/** Server-rendered scannable QR for the signed payload (see lib/qr-code.ts).
 * Returns null instead of throwing — the profile panel then degrades to the
 * copyable payload blob, so a QR rendering bug can never 500 the ticket list. */
function ticketQrImage(payload: string): string | null {
  try {
    return eventTicketQrDataUrl(payload);
  } catch (err) {
    logger.warn("[event-tickets] qr image render failed", {
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

/** Crew staff = the crew owner or an active member with a staff role. */
async function isStaff(crewId: string, user: string): Promise<boolean> {
  const [c, m] = await Promise.all([
    supabaseAdmin.from("crews").select("owner_id").eq("id", crewId).maybeSingle(),
    supabaseAdmin.from("crew_members").select("role,membership_status").eq("crew_id", crewId).eq("user_id", user).maybeSingle(),
  ]);
  if (c.error || m.error) {
    logger.warn("[event-tickets] staff lookup failed", {
      crewId,
      user,
      crewError: c.error?.message,
      memberError: m.error?.message,
    });
    return false;
  }
  return c.data?.owner_id === user || (m.data?.membership_status === "active" && ["owner", "member", "admin"].includes(m.data.role));
}

/** Validate fresh Telegram initData → user id, or null (never throws). */
async function authUser(raw: string): Promise<string | null> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!raw || !token) return null;
  const auth = await computeTelegramWebAppHash(raw, token);
  if (!auth.isValid || !isTelegramInitDataFresh(raw)) return null;
  try {
    const parsed = JSON.parse(new URLSearchParams(raw).get("user") || "{}");
    const id = String(parsed?.id || "");
    return /^\d{4,20}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  let action = "";
  try {
    const b = await req.json();
    action = typeof b.action === "string" ? b.action : "";

    // Public floor layout — pre-auth browsing of a PUBLISHED event only.
    if (action === "layout") {
      const carId = typeof b.carId === "string" ? b.carId : "";
      if (!carId || carId.length > 128) {
        return NextResponse.json({ error: "Неверное событие" }, { status: 400 });
      }
      const { data: car, error: carError } = await supabaseAdmin
        .from("cars")
        .select("id,specs")
        .eq("id", carId)
        .eq("type", "event")
        .maybeSingle();
      if (carError) {
        // A DB outage must not masquerade as "no events" (the old behavior
        // returned an empty 200 on lookup errors) — answer 5xx and log it.
        logger.warn("[event-tickets] layout car lookup failed", { carId, error: carError.message });
        return NextResponse.json({ error: "Не удалось загрузить расписание" }, { status: 500 });
      }
      if (!car || car.specs?.event_status !== "published") {
        return NextResponse.json({ occurrences: [] });
      }
      const { data: occ, error: occError } = await supabaseAdmin
        .from("franchize_event_occurrences")
        .select("id,starts_at,ends_at,capacity")
        .eq("car_id", carId)
        .eq("booking_enabled", true)
        .gt("starts_at", new Date().toISOString())
        .order("starts_at");
      if (occError) {
        logger.warn("[event-tickets] layout occurrences lookup failed", { carId, error: occError.message });
        return NextResponse.json({ error: "Не удалось загрузить расписание" }, { status: 500 });
      }
      // Batched floor fan-out: exactly TWO queries (tables + busy seats across
      // all occurrences) instead of 2N round-trips in the old Promise.all loop.
      const ids = (occ || []).map((o) => o.id);
      const [tablesRes, busyRes] = await Promise.all([
        supabaseAdmin.from("franchize_event_tables").select("id,occurrence_id,label,x,y,seats").in("occurrence_id", ids).eq("enabled", true),
        supabaseAdmin.from("franchize_event_tickets").select("occurrence_id,table_id").in("occurrence_id", ids).in("status", ["ok", "checked_in"]),
      ]);
      if (tablesRes.error || busyRes.error) {
        logger.warn("[event-tickets] layout floor lookup failed", {
          carId,
          tableError: tablesRes.error?.message,
          busyError: busyRes.error?.message,
        });
        return NextResponse.json({ error: "Не удалось загрузить расписание" }, { status: 500 });
      }
      const busyByOcc = new Map<string, number>();
      const busyByTable = new Map<string, number>();
      for (const row of busyRes.data || []) {
        busyByOcc.set(row.occurrence_id, (busyByOcc.get(row.occurrence_id) || 0) + 1);
        if (row.table_id) busyByTable.set(row.table_id, (busyByTable.get(row.table_id) || 0) + 1);
      }
      const tablesByOcc = new Map<string, Array<{ id: string; label: string; x: unknown; y: unknown; seats: number }>>();
      for (const t of tablesRes.data || []) {
        const list = tablesByOcc.get(t.occurrence_id) || [];
        list.push(t);
        tablesByOcc.set(t.occurrence_id, list);
      }
      const occurrences = (occ || []).map((o) => ({
        ...o,
        remaining: o.capacity === null ? null : Math.max(0, o.capacity - (busyByOcc.get(o.id) || 0)),
        tables: (tablesByOcc.get(o.id) || []).map((t) => ({
          id: t.id,
          label: t.label,
          x: Number(t.x),
          y: Number(t.y),
          seats: t.seats,
          remaining: Math.max(0, t.seats - (busyByTable.get(t.id) || 0)),
        })),
      }));
      return NextResponse.json({ occurrences });
    }

    // Everything below requires a fresh Telegram WebApp session.
    const raw = typeof b.initData === "string" ? b.initData : "";
    if (!raw || !process.env.TELEGRAM_BOT_TOKEN) {
      return NextResponse.json({ error: "Откройте через Telegram" }, { status: 401 });
    }
    const user = await authUser(raw);
    if (!user) {
      return NextResponse.json({ error: "Сессия устарела" }, { status: 401 });
    }

    if (action === "staff") {
      // Scanner page gate: a cheap "may this user check tickets here" probe so
      // the /franchize/[slug]/qr page can refuse non-staff before rendering.
      const slug = typeof b.slug === "string" ? b.slug.trim().toLowerCase() : "";
      if (!/^[a-z0-9-]{1,64}$/.test(slug)) {
        return NextResponse.json({ error: "Неверный экипаж" }, { status: 400 });
      }
      const { data: crew, error: crewError } = await supabaseAdmin
        .from("crews")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();
      if (crewError || !crew) {
        logger.warn("[event-tickets] staff crew lookup failed", { slug, error: crewError?.message });
        return NextResponse.json({ staff: false });
      }
      return NextResponse.json({ staff: await isStaff(crew.id, user) });
    }

    if (action === "register") {
      if (!UUID_RE.test(b.occurrenceId) || (b.tableId && !UUID_RE.test(b.tableId))) {
        return NextResponse.json({ error: "Неверные данные" }, { status: 400 });
      }
      const hash = createHash("sha256").update(randomBytes(32)).digest("hex");
      const { data, error } = await supabaseAdmin.rpc("franchize_event_register", {
        p_occurrence: b.occurrenceId,
        p_user: user,
        p_table: b.tableId || null,
        p_hash: hash,
      });
      if (error) {
        logger.warn("[event-tickets] register rpc failed", { user, occurrence: b.occurrenceId, error: error.message });
        return NextResponse.json({ error: "Регистрация недоступна или место занято" }, { status: 409 });
      }
      return NextResponse.json({
        ticket: { ...data, qr: data.status === "ok" ? ticketQr(data.id, data.issued_at) : null },
      });
    }

    if (action === "scan") {
      const rawCode = String(b.code || "");
      if (!rawCode.startsWith(TICKET_PREFIX)) {
        return NextResponse.json({ error: "Неизвестный QR" }, { status: 400 });
      }
      const [payload, sig] = rawCode.slice(TICKET_PREFIX.length).split(".");
      if (!payload || !sig) {
        return NextResponse.json({ error: "Неверный QR" }, { status: 400 });
      }
      const expected = sign(payload);
      const a = Buffer.from(sig);
      const c = Buffer.from(expected);
      if (a.length !== c.length || !timingSafeEqual(a, c)) {
        logger.info("[event-tickets] scan rejected: bad signature", { user });
        return NextResponse.json({ error: "Неверная подпись" }, { status: 403 });
      }
      let decoded: { id?: string; v?: string };
      try {
        decoded = JSON.parse(Buffer.from(payload, "base64url").toString());
      } catch {
        return NextResponse.json({ error: "Неверный QR" }, { status: 400 });
      }
      if (!decoded?.id || !UUID_RE.test(decoded.id) || typeof decoded.v !== "string") {
        return NextResponse.json({ error: "Неверный QR" }, { status: 400 });
      }
      const { data, error } = await supabaseAdmin.rpc("franchize_event_checkin", {
        p_ticket: decoded.id,
        p_version: decoded.v,
        p_actor: user,
      });
      if (error) {
        logger.warn("[event-tickets] checkin rpc failed", { user, ticket: decoded.id, error: error.message });
        return NextResponse.json({ error: "Не удалось проверить билет" }, { status: 403 });
      }
      return NextResponse.json({ result: data });
    }

    if (action === "mine") {
      if (!UUID_RE.test(b.crewId)) {
        return NextResponse.json({ error: "Неверный экипаж" }, { status: 400 });
      }
      const { data: occ, error: occError } = await supabaseAdmin
        .from("franchize_event_occurrences")
        .select("id,car_id,starts_at")
        .eq("crew_id", b.crewId);
      if (occError) {
        logger.warn("[event-tickets] mine occurrences lookup failed", { user, crewId: b.crewId, error: occError.message });
        return NextResponse.json({ error: "Не удалось загрузить билеты" }, { status: 500 });
      }
      const ids = (occ || []).map((o) => o.id);
      if (!ids.length) return NextResponse.json({ tickets: [] });
      const { data, error } = await supabaseAdmin
        .from("franchize_event_tickets")
        .select("id,status,created_at,table_id,occurrence_id")
        .eq("user_id", user)
        .in("occurrence_id", ids)
        .order("created_at", { ascending: false });
      if (error) {
        logger.warn("[event-tickets] mine tickets lookup failed", { user, crewId: b.crewId, error: error.message });
        return NextResponse.json({ error: "Не удалось загрузить билеты" }, { status: 500 });
      }
      const carIds = Array.from(new Set((occ || []).map((o) => o.car_id)));
      const tableIds = Array.from(new Set((data || []).map((t) => t.table_id).filter(Boolean)));
      const [cr, tr] = await Promise.all([
        supabaseAdmin.from("cars").select("id,model,specs").in("id", carIds),
        tableIds.length
          ? supabaseAdmin.from("franchize_event_tables").select("id,label").in("id", tableIds)
          : Promise.resolve({ data: [], error: null }),
      ]);
      if (cr.error || tr.error) {
        logger.warn("[event-tickets] mine enrichment failed", {
          user,
          crewId: b.crewId,
          carError: cr.error?.message,
          tableError: tr.error?.message,
        });
        return NextResponse.json({ error: "Не удалось загрузить билеты" }, { status: 500 });
      }
      return NextResponse.json({
        tickets: await Promise.all(
          (data || []).map(async (t) => {
            const o = occ?.find((x) => x.id === t.occurrence_id);
            const car = cr.data?.find((x) => x.id === o?.car_id);
            const qr = t.status === "ok" ? ticketQr(t.id, t.created_at) : null;
            return {
              ...t,
              title: car?.specs?.title || car?.model,
              starts_at: o?.starts_at,
              table_label: tr.data?.find((x) => x.id === t.table_id)?.label || null,
              qr,
              // Scannable image rendered server-side (worklog TODO #2, Round 3):
              // the client stays dependency-free and the signed payload never
              // leaves the server unrendered.
              qrImage: qr ? ticketQrImage(qr) : null,
            };
          }),
        ),
      });
    }

    // Self-service cancellation (worklog TODO #4, Round 5). Safe without the
    // TODO #3 version column: the check-in RPC already answers «revoked» for
    // any status<>'ok' ticket, and register counts capacity over
    // status<>'revoked' — so a cancelled seat is refunded automatically and
    // its printed QR dies at the RPC. Re-registering later goes through the
    // existing reissue path (new created_at ⇒ old codes stay dead).
    if (action === "cancel") {
      if (!UUID_RE.test(b.ticketId)) {
        return NextResponse.json({ error: "Неверные данные" }, { status: 400 });
      }
      const { data: ticket, error: ticketError } = await supabaseAdmin
        .from("franchize_event_tickets")
        .select("id,status,occurrence_id")
        .eq("id", b.ticketId)
        .eq("user_id", user)
        .maybeSingle();
      if (ticketError) {
        logger.warn("[event-tickets] cancel ticket lookup failed", { user, ticket: b.ticketId, error: ticketError.message });
        return NextResponse.json({ error: "Не удалось отменить билет" }, { status: 500 });
      }
      if (!ticket || ticket.status !== "ok") {
        return NextResponse.json({ error: "Билет не найден или уже отменён" }, { status: 404 });
      }
      // Only before the event starts — after start, attendance is staff's call.
      const { data: occ, error: occError } = await supabaseAdmin
        .from("franchize_event_occurrences")
        .select("starts_at")
        .eq("id", ticket.occurrence_id)
        .maybeSingle();
      if (occError || !occ) {
        logger.warn("[event-tickets] cancel occurrence lookup failed", { user, ticket: ticket.id, error: occError?.message });
        return NextResponse.json({ error: "Не удалось отменить билет" }, { status: 500 });
      }
      if (new Date(occ.starts_at).getTime() <= Date.now()) {
        return NextResponse.json({ error: "Событие уже началось — обратитесь к команде экипажа" }, { status: 409 });
      }
      const { error: updError } = await supabaseAdmin
        .from("franchize_event_tickets")
        .update({ status: "revoked" })
        .eq("id", ticket.id)
        .eq("user_id", user)
        .eq("status", "ok");
      if (updError) {
        logger.warn("[event-tickets] cancel update failed", { user, ticket: ticket.id, error: updError.message });
        return NextResponse.json({ error: "Не удалось отменить билет" }, { status: 500 });
      }
      const { error: auditError } = await supabaseAdmin
        .from("franchize_event_ticket_audit")
        .insert({ ticket_id: ticket.id, actor_id: user, action: "revoked" });
      if (auditError) {
        // The ticket IS cancelled (seat refunded, QR dead) — an audit gap is
        // logged for the operator, never thrown back at the user.
        logger.warn("[event-tickets] cancel audit insert failed", { user, ticket: ticket.id, error: auditError.message });
      }
      return NextResponse.json({ cancelled: true });
    }

    return NextResponse.json({ error: "Неизвестное действие" }, { status: 400 });
  } catch (err) {
    // Safety net for escaped throws (malformed JSON body, secret misconfig…).
    // Never silent: the old `catch {}` swallowed every failure without a trace.
    logger.error("[event-tickets] unhandled error", {
      action,
      error: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json({ error: "Ошибка сервера" }, { status: 500 });
  }
}
