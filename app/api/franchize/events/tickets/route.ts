import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { computeTelegramWebAppHash, isTelegramInitDataFresh } from "@/lib/telegram-webapp-auth";
import { supabaseAdmin } from "@/lib/supabase-server";
import { logger } from "@/lib/logger";
import { eventTicketQrDataUrl } from "@/app/franchize/lib/qr-code";
import { isEventTicketStaffRole } from "@/app/franchize/lib/event-ticket-permissions";

export const runtime = "nodejs";

// Bike City / franchize event ticketing — one POST endpoint with explicit
// actions: layout (public, pre-auth browsing) / staff / register / scan /
// mine / cancel. Every write goes through server-only RPCs
// (franchize_event_register, franchize_event_checkin, franchize_event_cancel)
// that are revoked from public/anon/authenticated and granted to service_role
// only — browsers never touch the tables directly. The QR payload is
// {id, v: integer ticket version} signed with HMAC-SHA256; the RPC compares
// the embedded version against the live row, so a reissued/revoked ticket
// instantly invalidates older printed codes.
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

function ticketQr(id: string, version: number): string {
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
  return c.data?.owner_id === user || (m.data?.membership_status === "active" && isEventTicketStaffRole(m.data.role));
}

/** Resolve an occurrence/crew IANA timezone; Europe/Moscow is the documented platform fallback. */
function validTimezone(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 64) return null;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return value;
  } catch {
    return null;
  }
}

async function getCrewTimezone(crewId: string): Promise<string> {
  const { data, error } = await supabaseAdmin
    .from("crews")
    .select("metadata")
    .eq("id", crewId)
    .maybeSingle();
  if (error) {
    logger.warn("[event-tickets] crew timezone lookup failed", { crewId, error: error.message });
    return "Europe/Moscow";
  }
  const metadata = data?.metadata as { franchize?: { timezone?: unknown } } | null;
  return validTimezone(metadata?.franchize?.timezone) || "Europe/Moscow";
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

    // Public layout is a narrow aggregate RPC: no ticket-level rows or user
    // identifiers are read by this unauthenticated action.
    if (action === "layout") {
      const carId = typeof b.carId === "string" ? b.carId : "";
      if (!carId || carId.length > 128) {
        return NextResponse.json({ error: "Неверное событие" }, { status: 400 });
      }
      const { data, error } = await supabaseAdmin.rpc("franchize_event_public_layout", {
        p_car_id: carId,
      });
      if (error) {
        logger.warn("[event-tickets] public layout rpc failed", { carId, error: error.message });
        return NextResponse.json({ error: "Не удалось загрузить расписание" }, { status: 500 });
      }
      return NextResponse.json(data || { occurrences: [] });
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

    if (action === "stats") {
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
        logger.warn("[event-tickets] stats crew lookup failed", { slug, error: crewError?.message });
        return NextResponse.json({ error: "Неверный экипаж" }, { status: 400 });
      }
      if (!(await isStaff(crew.id, user))) {
        return NextResponse.json({ error: "Недостаточно прав" }, { status: 403 });
      }
      const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
      const { data, error } = await supabaseAdmin.rpc("franchize_event_staff_stats", {
        p_crew_id: crew.id,
        p_since: since,
        p_limit: 20,
      });
      if (error) {
        logger.warn("[event-tickets] staff stats rpc failed", { slug, error: error.message });
        return NextResponse.json({ error: "Не удалось загрузить статистику" }, { status: 500 });
      }
      return NextResponse.json(data || { stats: [] });
    }

    if (action === "register") {
      if (!UUID_RE.test(b.occurrenceId) || (b.tableId && !UUID_RE.test(b.tableId))) {
        return NextResponse.json({ error: "Неверные данные" }, { status: 400 });
      }
      const { data, error } = await supabaseAdmin.rpc("franchize_event_register", {
        p_occurrence: b.occurrenceId,
        p_user: user,
        p_table: b.tableId || null,
      });
      if (error) {
        logger.warn("[event-tickets] register rpc failed", { user, occurrence: b.occurrenceId, error: error.message });
        return NextResponse.json({ error: "Регистрация недоступна или место занято" }, { status: 409 });
      }
      // Round 9 (UX review F1): bot confirmation right after a NEW ticket is
      // issued. The auth gate above guarantees TELEGRAM_BOT_TOKEN, and the
      // chat is the visitor's own Telegram id from initData — a silent
      // degradation on notify failure, never a failed registration.
      if (data.status === "ok" && data.existing === false) {
        try {
          const chatId = Number(user);
          if (Number.isFinite(chatId)) {
            const { data: oc } = await supabaseAdmin
              .from("franchize_event_occurrences")
              .select("starts_at,timezone,car_id,crew_id")
              .eq("id", b.occurrenceId)
              .maybeSingle();
            let title = "";
            if (oc?.car_id) {
              const { data: car } = await supabaseAdmin.from("cars").select("model,specs").eq("id", oc.car_id).maybeSingle();
              title = (car?.specs as { title?: string } | null)?.title || car?.model || "";
            }
            const notificationTimezone = oc
              ? validTimezone(oc.timezone) || await getCrewTimezone(oc.crew_id)
              : "Europe/Moscow";
            const when = oc?.starts_at
              ? new Date(oc.starts_at).toLocaleString("ru-RU", { dateStyle: "long", timeStyle: "short", timeZone: notificationTimezone })
              : "";
            const text = [
              "🎟 Билет получен!",
              title ? `Событие: ${title}` : "",
              when ? `Дата: ${when}` : "",
              "Покажите QR-код в профиле бота — раздел «Мои билеты».",
            ]
              .filter(Boolean)
              .join("\n");
            const tg = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ chat_id: chatId, text }),
            });
            if (!tg.ok) {
              logger.warn("[event-tickets] ticket confirmation sendMessage failed", { user, http: tg.status });
            }
          }
        } catch (notifyError) {
          logger.warn("[event-tickets] ticket confirmation notify failed", {
            user,
            error: notifyError instanceof Error ? notifyError.message : String(notifyError),
          });
        }
      }
      return NextResponse.json({
        ticket: { ...data, qr: data.status === "ok" ? ticketQr(data.id, data.version) : null },
      });
    }

    if (action === "scan") {
      const rawCode = typeof b.code === "string" ? b.code : "";
      if (rawCode.length > 512) {
        return NextResponse.json({ error: "Неверный QR" }, { status: 400 });
      }
      if (!rawCode.startsWith(TICKET_PREFIX)) {
        return NextResponse.json({ error: "Неизвестный QR" }, { status: 400 });
      }
      const parts = rawCode.slice(TICKET_PREFIX.length).split(".");
      if (parts.length !== 2) {
        return NextResponse.json({ error: "Неверный QR" }, { status: 400 });
      }
      const [payload, sig] = parts;
      if (!/^[A-Za-z0-9_-]{1,256}$/.test(payload) || !/^[A-Za-z0-9_-]{43}$/.test(sig)) {
        return NextResponse.json({ error: "Неверный QR" }, { status: 400 });
      }
      const expected = sign(payload);
      const actualBytes = Buffer.from(sig);
      const expectedBytes = Buffer.from(expected);
      if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) {
        logger.info("[event-tickets] scan rejected: bad signature", { user });
        return NextResponse.json({ error: "Неверная подпись" }, { status: 403 });
      }

      let decoded: { id?: string; v?: number };
      try {
        const decodedBytes = Buffer.from(payload, "base64url");
        if (decodedBytes.toString("base64url") !== payload) {
          return NextResponse.json({ error: "Неверный QR" }, { status: 400 });
        }
        const parsed: unknown = JSON.parse(decodedBytes.toString("utf8"));
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          return NextResponse.json({ error: "Неверный QR" }, { status: 400 });
        }
        decoded = parsed as { id?: string; v?: number };
      } catch {
        return NextResponse.json({ error: "Неверный QR" }, { status: 400 });
      }
      if (!decoded.id || !UUID_RE.test(decoded.id) || typeof decoded.v !== "number" || !Number.isSafeInteger(decoded.v) || decoded.v < 1) {
        return NextResponse.json({ error: "Неверный QR" }, { status: 400 });
      }

      const slug = typeof b.slug === "string" ? b.slug.trim().toLowerCase() : "";
      if (!/^[a-z0-9-]{1,64}$/.test(slug)) {
        return NextResponse.json({ error: "Не указан экипаж сканера" }, { status: 400 });
      }
      const { data: crew, error: crewError } = await supabaseAdmin
        .from("crews")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();
      if (crewError || !crew) {
        logger.warn("[event-tickets] scan crew lookup failed", { slug, error: crewError?.message });
        return NextResponse.json({ error: "Экипаж сканера не найден" }, { status: 400 });
      }

      const { data, error } = await supabaseAdmin.rpc("franchize_event_checkin", {
        p_ticket: decoded.id,
        p_version: decoded.v,
        p_actor: user,
        p_expected_crew: crew.id,
      });
      if (error) {
        if (/forbidden/.test(error.message)) {
          logger.info("[event-tickets] scan rejected: not staff of this crew", { user, ticket: decoded.id, slug });
          return NextResponse.json({ error: "Недостаточно прав: проверка билетов доступна только команде экипажа" }, { status: 403 });
        }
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
        // Round 9 (UX review F2): + ends_at/timezone — the profile panel builds
        // a calendar deep-link and tz-correct date labels from them.
        .select("id,car_id,starts_at,ends_at,timezone")
        .eq("crew_id", b.crewId);
      if (occError) {
        logger.warn("[event-tickets] mine occurrences lookup failed", { user, crewId: b.crewId, error: occError.message });
        return NextResponse.json({ error: "Не удалось загрузить билеты" }, { status: 500 });
      }
      const fallbackTimezone = await getCrewTimezone(b.crewId);
      const ids = (occ || []).map((o) => o.id);
      if (!ids.length) return NextResponse.json({ tickets: [] });
      const { data, error } = await supabaseAdmin
        .from("franchize_event_tickets")
        .select("id,status,created_at,table_id,occurrence_id,version")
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
            const qr = t.status === "ok" ? ticketQr(t.id, t.version) : null;
            return {
              ...t,
              title: car?.specs?.title || car?.model,
              starts_at: o?.starts_at,
              ends_at: o?.ends_at ?? null,
              timezone: validTimezone(o?.timezone) || fallbackTimezone,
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

    // Self-service cancellation (worklog TODO #4; Round 6 hardened it into the
    // franchize_event_cancel RPC). The whole decision lives in the RPC under
    // the same row lock as checkin — the old route-side check-then-update
    // could match 0 rows after a concurrent check-in and STILL answer
    // «cancelled» with a 'revoked' audit row while the ticket stayed live.
    if (action === "cancel") {
      if (!UUID_RE.test(b.ticketId)) {
        return NextResponse.json({ error: "Неверные данные" }, { status: 400 });
      }
      const { data, error } = await supabaseAdmin.rpc("franchize_event_cancel", {
        p_ticket: b.ticketId,
        p_actor: user,
      });
      if (error) {
        if (/event started/.test(error.message)) {
          // Only before the event starts — after start, attendance is staff's call.
          return NextResponse.json({ error: "Событие уже началось — обратитесь к команде экипажа" }, { status: 409 });
        }
        logger.warn("[event-tickets] cancel rpc failed", { user, ticket: b.ticketId, error: error.message });
        return NextResponse.json({ error: "Не удалось отменить билет" }, { status: 500 });
      }
      if (!data?.cancelled) {
        return NextResponse.json({ error: "Билет не найден или уже отменён" }, { status: 404 });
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
