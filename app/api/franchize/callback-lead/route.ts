import { NextRequest, NextResponse } from "next/server";
import {
  createHash,
  createHmac,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";

import { normalizePhone, normalizePhoneDigits } from "@/app/franchize/lib/phone-utils";
import { recordLeadEvent } from "@/app/franchize/lib/lead-events";
import {
  leadDeeplinkUrl,
  notifyNewLead,
  resolveLeadNotifyRecipients,
} from "@/app/franchize/lib/new-lead-notify";
import { logger } from "@/lib/logger";
import { enforceRateLimit } from "@/lib/rate-limit";
import { supabaseAdmin } from "@/lib/supabase-server";
import { telegramDeliver } from "@/lib/telegram-transport";
import {
  buildVipBikeCallbackMessage,
  callbackLeadRequestSchema,
  formatQuizComment,
  QUIZ_NOTE_AUTHOR,
  type CallbackLeadRequest,
} from "@/lib/vip-bike-callback-lead";

const MAX_BODY_BYTES = 32_000;
const DUPLICATE_WINDOW_MS = 2 * 60 * 1_000;
const FALLBACK_RATE_WINDOW_MS = 10 * 60 * 1_000;
const FALLBACK_NOTIFICATION_LOCK_MS = 2 * 60 * 1_000;

/**
 * Shared secret for trusted server-to-server ingests (e.g. the marketing
 * site vip-bike.ru proxying its form into this endpoint). When the request
 * carries the matching `x-callback-ingest-secret` header:
 *  - the local per-IP rate limit is skipped (the proxy is ONE fixed IP —
 *    real customers would otherwise share its 4/min budget),
 *  - the per-IP RPC quota is neutralized via a per-request hash (the global
 *    30/10min RPC cap still applies),
 *  - metadata gets ingest="site_proxy" for traceability.
 * Absent env → trusted mode is off, behavior is byte-identical to before.
 */
const TRUSTED_INGEST_HEADER = "x-callback-ingest-secret";

function isTrustedIngest(request: NextRequest): boolean {
  const expected = process.env.CALLBACK_INGEST_SECRET;
  if (!expected) return false;
  const provided = request.headers.get(TRUSTED_INGEST_HEADER);
  if (!provided) return false;
  // Timing-safe compare via sha256 digests (fixed length, no early exit).
  return timingSafeEqual(
    createHash("sha256").update(provided).digest(),
    createHash("sha256").update(expected).digest(),
  );
}

type CallbackCaptureStatus =
  | "created"
  | "retry_claimed"
  | "duplicate_sent"
  | "pending"
  | "rate_limited";

type CallbackCapture = {
  result_status: CallbackCaptureStatus;
  intent_id: string;
  intent_metadata: Record<string, unknown> | null;
  retry_after_seconds: number;
};

type CallbackCaptureOutcome = {
  capture: CallbackCapture | null;
  error: unknown;
  notificationLockId?: string;
};

function clientIpFromRequest(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  return (
    request.headers.get("x-real-ip") ||
    forwarded.split(",")[0]?.trim() ||
    "unknown"
  ).slice(0, 128);
}

function hashClientIp(ip: string): string | null {
  const secret =
    process.env.CALLBACK_RATE_LIMIT_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.TELEGRAM_BOT_TOKEN;
  if (!secret) return null;
  return createHmac("sha256", secret).update(ip).digest("hex");
}

function deterministicIntentId(phone: string, at: Date, slug = "vip-bike", source = ""): string {
  const bucket = Math.floor(at.getTime() / DUPLICATE_WINDOW_MS);
  const key = source ? `${slug}:${phone}:${source}:${bucket}` : `${slug}:${phone}:${bucket}`;
  const bytes = createHash("sha256")
    .update(key)
    .digest()
    .subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function rateLimitResponse(retryAfterSeconds: number) {
  return NextResponse.json(
    {
      success: false,
      error: "Слишком много заявок. Попробуйте ещё раз через несколько минут.",
    },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSeconds) },
    },
  );
}

function metadataRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function isMissingCallbackRpc(error: { code?: string; message?: string } | null) {
  return Boolean(
    error &&
      (error.code === "PGRST202" ||
        error.message?.includes("capture_vip_bike_callback_intent")),
  );
}

async function removeFallbackToken(tokenId?: string) {
  if (!tokenId) return;
  const { error } = await supabaseAdmin
    .from("temp_franchize_carts")
    .delete()
    .eq("cart_id", tokenId);
  if (error) {
    logger.warn("[callback-lead] fallback token cleanup failed", {
      code: error.code,
    });
  }
}

async function acquireFallbackSlot(
  prefix: string,
  slotCount: number,
  expiresAt: string,
): Promise<{ status: "acquired" | "limited" | "error"; tokenId?: string; error?: unknown }> {
  for (let slot = 0; slot < slotCount; slot += 1) {
    const tokenId = `${prefix}:${slot}`;
    const { error } = await supabaseAdmin.from("temp_franchize_carts").insert({
      cart_id: tokenId,
      cart_by_slug: {
        __vipBikeCallback: true,
        kind: "rate_limit",
        expiresAt,
      },
    });
    if (!error) return { status: "acquired", tokenId };
    if (error.code !== "23505") return { status: "error", error };
  }
  return { status: "limited" };
}

function existingCaptureState(
  requestId: string,
  metadata: Record<string, unknown>,
  nowMs: number,
): CallbackCapture | null {
  if (metadata.notificationStatus === "sent") {
    return {
      result_status: "duplicate_sent",
      intent_id: requestId,
      intent_metadata: metadata,
      retry_after_seconds: 0,
    };
  }
  const lastAttemptAt = Date.parse(String(metadata.notificationLastAttemptAt || ""));
  if (
    metadata.notificationStatus === "pending" &&
    Number.isFinite(lastAttemptAt) &&
    nowMs - lastAttemptAt < 30_000
  ) {
    return {
      result_status: "pending",
      intent_id: requestId,
      intent_metadata: metadata,
      retry_after_seconds: Math.max(
        1,
        Math.ceil((30_000 - (nowMs - lastAttemptAt)) / 1_000),
      ),
    };
  }
  return null;
}

async function claimExistingFallback(input: {
  requestId: string;
  notificationAttemptId: string;
  slug: string;
  now: string;
}): Promise<CallbackCaptureOutcome> {
  const readExisting = () =>
    supabaseAdmin
      .from("franchize_intents")
      .select("id, metadata")
      .eq("id", input.requestId)
      .eq("slug", input.slug)
      .maybeSingle();

  const firstRead = await readExisting();
  if (firstRead.error || !firstRead.data?.id) {
    return { capture: null, error: firstRead.error || new Error("missing intent") };
  }
  const firstMetadata = metadataRecord(firstRead.data.metadata);
  const firstState = existingCaptureState(
    input.requestId,
    firstMetadata,
    Date.now(),
  );
  if (firstState) return { capture: firstState, error: null };

  const notificationLockId = `vip-bike-callback-notify:${input.requestId}`;
  await supabaseAdmin
    .from("temp_franchize_carts")
    .delete()
    .eq("cart_id", notificationLockId)
    .lt(
      "created_at",
      new Date(Date.now() - FALLBACK_NOTIFICATION_LOCK_MS).toISOString(),
    );
  const { error: lockError } = await supabaseAdmin
    .from("temp_franchize_carts")
    .insert({
      cart_id: notificationLockId,
      cart_by_slug: {
        __vipBikeCallback: true,
        kind: "notification_lock",
        expiresAt: new Date(
          Date.now() + FALLBACK_NOTIFICATION_LOCK_MS,
        ).toISOString(),
      },
    });
  if (lockError?.code === "23505") {
    return {
      capture: {
        result_status: "pending",
        intent_id: input.requestId,
        intent_metadata: firstMetadata,
        retry_after_seconds: 30,
      },
      error: null,
    };
  }
  if (lockError) return { capture: null, error: lockError };

  const lockedRead = await readExisting();
  if (lockedRead.error || !lockedRead.data?.id) {
    await removeFallbackToken(notificationLockId);
    return { capture: null, error: lockedRead.error || new Error("missing intent") };
  }
  const lockedMetadata = metadataRecord(lockedRead.data.metadata);
  const lockedState = existingCaptureState(
    input.requestId,
    lockedMetadata,
    Date.now(),
  );
  if (lockedState) {
    await removeFallbackToken(notificationLockId);
    return { capture: lockedState, error: null };
  }

  const attempts = Number(lockedMetadata.notificationAttempts || 0);
  const claimedMetadata = {
    ...lockedMetadata,
    notificationStatus: "pending",
    notificationAttempts: Number.isFinite(attempts) ? attempts + 1 : 1,
    notificationLastAttemptAt: input.now,
    notificationAttemptId: input.notificationAttemptId,
  };
  const { data: claimed, error: claimError } = await supabaseAdmin
    .from("franchize_intents")
    .update({ metadata: claimedMetadata, last_seen_at: input.now })
    .eq("id", input.requestId)
    .select("id")
    .single();
  if (claimError || !claimed?.id) {
    await removeFallbackToken(notificationLockId);
    return { capture: null, error: claimError || new Error("claim failed") };
  }

  return {
    capture: {
      result_status: "retry_claimed",
      intent_id: input.requestId,
      intent_metadata: claimedMetadata,
      retry_after_seconds: 0,
    },
    error: null,
    notificationLockId,
  };
}

async function captureCallbackFallback(input: {
  requestId: string;
  notificationAttemptId: string;
  slug: string;
  bikeId?: string;
  phone: string;
  sourceRoute: string;
  ipHash: string;
  metadata: Record<string, unknown>;
  now: string;
}): Promise<CallbackCaptureOutcome> {
  const existing = await supabaseAdmin
    .from("franchize_intents")
    .select("id")
    .eq("id", input.requestId)
    .eq("slug", input.slug)
    .maybeSingle();
  if (existing.error) return { capture: null, error: existing.error };
  if (existing.data?.id) {
    return claimExistingFallback(input);
  }

  const bucket = Math.floor(Date.now() / FALLBACK_RATE_WINDOW_MS);
  const expiresAt = new Date(
    (bucket + 1) * FALLBACK_RATE_WINDOW_MS,
  ).toISOString();
  await supabaseAdmin
    .from("temp_franchize_carts")
    .delete()
    .like("cart_id", "vip-bike-callback-rate:%")
    .lt(
      "created_at",
      new Date(Date.now() - FALLBACK_RATE_WINDOW_MS * 2).toISOString(),
    );

  const ipSlot = await acquireFallbackSlot(
    `vip-bike-callback-rate:${bucket}:ip:${input.ipHash}`,
    5,
    expiresAt,
  );
  if (ipSlot.status === "limited") {
    return {
      capture: {
        result_status: "rate_limited",
        intent_id: input.requestId,
        intent_metadata: null,
        retry_after_seconds: 600,
      },
      error: null,
    };
  }
  if (ipSlot.status === "error") {
    return { capture: null, error: ipSlot.error };
  }

  const globalSlot = await acquireFallbackSlot(
    `vip-bike-callback-rate:${bucket}:global`,
    30,
    expiresAt,
  );
  if (globalSlot.status !== "acquired") {
    await removeFallbackToken(ipSlot.tokenId);
    if (globalSlot.status === "limited") {
      return {
        capture: {
          result_status: "rate_limited",
          intent_id: input.requestId,
          intent_metadata: null,
          retry_after_seconds: 600,
        },
        error: null,
      };
    }
    return { capture: null, error: globalSlot.error };
  }

  const claimedMetadata = {
    ...input.metadata,
    notificationStatus: "pending",
    notificationAttempts: 1,
    notificationLastAttemptAt: input.now,
    notificationAttemptId: input.notificationAttemptId,
  };
  const { data: inserted, error: insertError } = await supabaseAdmin
    .from("franchize_intents")
    .insert({
      id: input.requestId,
      slug: input.slug,
      bike_id: input.bikeId || null,
      intent_type: "callback_request",
      stage: "lead_captured",
      source_route: input.sourceRoute,
      contact_channel: "web_callback",
      urgency_score: 80,
      phone: input.phone,
      last_seen_at: input.now,
      metadata: claimedMetadata,
    })
    .select("id")
    .single();

  if (insertError?.code === "23505") {
    await Promise.all([
      removeFallbackToken(ipSlot.tokenId),
      removeFallbackToken(globalSlot.tokenId),
    ]);
    return claimExistingFallback(input);
  }
  if (insertError || !inserted?.id) {
    await Promise.all([
      removeFallbackToken(ipSlot.tokenId),
      removeFallbackToken(globalSlot.tokenId),
    ]);
    return { capture: null, error: insertError || new Error("insert failed") };
  }

  return {
    capture: {
      result_status: "created",
      intent_id: input.requestId,
      intent_metadata: claimedMetadata,
      retry_after_seconds: 0,
    },
    error: null,
  };
}

/**
 * Заметка с ответами квиза на лид (lead_notes) — то, что оператор видит в CRM
 * как комментарий лида («Прочитать заметки» в списке лидов + шторка лида).
 *
 * Best-effort и идемпотентно: сбой записи не влияет на заявку (only warn),
 * повторная доставка того же лида (retry_claimed в окне дедупа) не создаёт
 * вторую заметку — проверяем существование по автору QUIZ_NOTE_AUTHOR.
 */
async function saveQuizNote(input: {
  slug: string;
  crewId: string | null;
  leadId: string;
  quiz: NonNullable<CallbackLeadRequest["quiz"]>;
  bikeTitle?: string;
}): Promise<void> {
  if (!input.crewId) return;
  try {
    const { data: existing } = await supabaseAdmin
      .from("lead_notes")
      .select("id")
      .eq("lead_id", input.leadId)
      .eq("crew_id", input.crewId)
      .eq("created_by", QUIZ_NOTE_AUTHOR)
      .maybeSingle();
    if (existing?.id) return;

    const text = formatQuizComment(input.quiz, input.bikeTitle);
    if (!text) return;

    const { error } = await supabaseAdmin.from("lead_notes").insert({
      lead_id: input.leadId,
      crew_id: input.crewId,
      text,
      created_by: QUIZ_NOTE_AUTHOR,
    });
    if (error) throw error;

    // Событие в историю лида (best-effort, never-throws; actor не числовой →
    // 0 очков — служебная заметка не влияет на лидерборд).
    await recordLeadEvent({
      crewSlug: input.slug,
      leadId: input.leadId,
      type: "note_added",
      actor: null,
      actorName: "Подбор с сайта",
      label: "Ответы квиза-подбора с сайта",
    });
  } catch (error) {
    logger.warn("[callback-lead] quiz note save failed (best-effort)", error);
  }
}

async function notifyCrewRecipients(input: {
  recipients: string[];
  message: string;
}): Promise<boolean> {
  if (input.recipients.length === 0) {
    logger.error("[callback-lead] no notification recipients configured");
    return false;
  }
  // telegramDeliver: форвард через Vercel + прямой фолбэк — работает и там,
  // где api.telegram.org недоступен (VPS). Plain text — URL в хвосте
  // Telegram линкует сам, parse_mode не нужен.
  let delivered = 0;
  await Promise.allSettled(
    input.recipients.map(async (chatId) => {
      try {
        const result = await telegramDeliver("sendMessage", chatId, {
          text: input.message,
          disable_web_page_preview: true,
        });
        if (result.ok) delivered += 1;
        else {
          logger.error("[callback-lead] Telegram delivery failed", {
            chatId,
            error: result.error,
          });
        }
      } catch (error) {
        logger.error("[callback-lead] Telegram delivery exception", {
          chatId,
          error,
        });
      }
    }),
  );
  return delivered > 0;
}

function sourceRouteFromRequest(request: NextRequest) {
  const referer = request.headers.get("referer");
  if (!referer) return "/franchize/vip-bike";
  try {
    const url = new URL(referer);
    return `${url.pathname}${url.search}${url.hash}`.slice(0, 1_000);
  } catch {
    return "/franchize/vip-bike";
  }
}

/**
 * Форма маркетингового сайта vip-bike.ru шлёт СВОЙ нативный payload:
 *   { name, contact, nick?, source?, model?, quiz?, requestId,
 *     attribution: {utm_*, yclid, pageUrl, landingUrl, capturedAt, ...},
 *     consent, _website }
 * (обратная разработка чанка формы 2026-09-09: /api/lead → fetch POST).
 * Наша каноническая схема — { name, phone, formSource?, landingPath?,
 * attribution: {first_touch, last_touch, expires_at}? , bikeTitle?, quiz? }.
 *
 * normalizeSiteLeadPayload превращает нативный формат в канонический ДО
 * валидации, чтобы прокси на стороне сайта был «глупым» форвардом (один POST
 * без переписывания полей). Детекция — наличие `contact` / `source` /
 * плоской attribution. Канонический payload проходит насквозь без изменений.
 */
export function normalizeSiteLeadPayload(body: unknown): unknown {
  if (!body || typeof body !== "object" || Array.isArray(body)) return body;
  const raw = body as Record<string, unknown>;
  const attributionIsFlat =
    !!raw.attribution &&
    typeof raw.attribution === "object" &&
    !Array.isArray(raw.attribution) &&
    !("first_touch" in (raw.attribution as object));
  const isSiteShape =
    typeof raw.contact === "string" ||
    typeof raw.source === "string" ||
    attributionIsFlat;
  if (!isSiteShape) return body;

  const out: Record<string, unknown> = {};
  // Прямые поля
  if (typeof raw.slug === "string") out.slug = raw.slug;
  if (typeof raw.bikeId === "string") out.bikeId = raw.bikeId;
  out.name = raw.name;
  out.phone = typeof raw.phone === "string" ? raw.phone : raw.contact;
  if (raw.consent !== undefined) out.consent = raw.consent;
  if (typeof raw.nick === "string") out.nick = raw.nick;
  if (typeof raw.formSource === "string") out.formSource = raw.formSource;
  else if (typeof raw.source === "string") out.formSource = raw.source;
  if (typeof raw.model === "string") out.bikeTitle = raw.model;
  else if (typeof raw.bikeTitle === "string") out.bikeTitle = raw.bikeTitle;

  // Квиз: только примитивы, ≤10 ключей, ключи ≤60 символов.
  if (raw.quiz && typeof raw.quiz === "object" && !Array.isArray(raw.quiz)) {
    const quiz: Record<string, string | number | boolean | null> = {};
    for (const [k, v] of Object.entries(raw.quiz as Record<string, unknown>)) {
      if (Object.keys(quiz).length >= 10) break;
      const key = k.slice(0, 60);
      if (typeof v === "string" || typeof v === "number" || typeof v === "boolean" || v === null) {
        quiz[key] = v;
      }
    }
    if (Object.keys(quiz).length > 0) out.quiz = quiz;
  }

  // Атрибуция: плоский объект сайта → first_touch/last_touch + expires_at.
  if (raw.attribution && typeof raw.attribution === "object" && !Array.isArray(raw.attribution)) {
    const flat = raw.attribution as Record<string, unknown>;
    if (typeof flat.first_touch === "object") {
      out.attribution = raw.attribution; // уже канонический вид
    } else {
      const pageUrl =
        typeof flat.pageUrl === "string" && flat.pageUrl
          ? flat.pageUrl
          : typeof flat.landingUrl === "string"
            ? flat.landingUrl
            : "";
      let landingPath = "";
      try {
        if (pageUrl) {
          const u = new URL(pageUrl);
          landingPath = `${u.pathname}${u.search}`.slice(0, 500);
        }
      } catch {
        landingPath = "";
      }
      if (landingPath && !out.landingPath) out.landingPath = landingPath;
      const capturedAt =
        typeof flat.capturedAt === "string" && flat.capturedAt
          ? flat.capturedAt
          : new Date().toISOString();
      const referrerHost =
        typeof flat.referrer_host === "string"
          ? flat.referrer_host
          : typeof flat.referrer === "string" && flat.referrer
            ? (() => {
                try {
                  return new URL(flat.referrer).host;
                } catch {
                  return undefined;
                }
              })()
            : undefined;
      const touch: Record<string, unknown> = {
        landing_path: landingPath || "/unknown-site",
        captured_at: capturedAt,
      };
      for (const key of [
        "utm_source",
        "utm_medium",
        "utm_campaign",
        "utm_content",
        "utm_term",
        "yclid",
        "campaign_id",
        "ad_id",
        "adgroup_id",
        "gbid",
        "keyword",
        "device",
        "region_name",
      ]) {
        const v = flat[key];
        if (typeof v === "string" && v) touch[key] = v.slice(0, 500);
      }
      if (referrerHost) touch.referrer_host = referrerHost.slice(0, 500);
      let expiresAt: string;
      try {
        expiresAt = new Date(Date.parse(capturedAt) + 90 * 24 * 60 * 60 * 1000).toISOString();
      } catch {
        expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
      }
      out.attribution = { first_touch: touch, last_touch: touch, expires_at: expiresAt };
    }
  }

  // requestId/_website и прочий мусор канонической схемой не нужны — молча роняем.
  return out;
}

async function handleVipBikeRentalCallback(request: NextRequest) {
  try {
    const trusted = isTrustedIngest(request);
    if (!trusted) {
      const localLimit = enforceRateLimit(
        `vip-bike-callback:${clientIpFromRequest(request)}`,
        4,
        60_000,
      );
      if (!localLimit.allowed) {
        return rateLimitResponse(localLimit.retryAfterSeconds);
      }
    }

    const contentLength = Number(request.headers.get("content-length") || "0");
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        { success: false, error: "Слишком большой запрос" },
        { status: 413 },
      );
    }

    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        { success: false, error: "Слишком большой запрос" },
        { status: 413 },
      );
    }

    let requestBody: unknown;
    try {
      requestBody = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { success: false, error: "Некорректный JSON" },
        { status: 400 },
      );
    }

    // Нативный payload формы vip-bike.ru (contact/source/model/flat utm)
    // → каноническая схема; канонический payload проходит насквозь.
    requestBody = normalizeSiteLeadPayload(requestBody);

    const parsed = callbackLeadRequestSchema.safeParse(requestBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Некорректные данные заявки",
        },
        { status: 400 },
      );
    }

    const input = parsed.data;
    const normalizedPhone = normalizePhone(input.phone);
    if (!normalizedPhone || !/^\+[1-9]\d{9,14}$/.test(normalizedPhone)) {
      return NextResponse.json(
        { success: false, error: "Укажите корректный номер телефона" },
        { status: 400 },
      );
    }

    const nowDate = new Date();
    const now = nowDate.toISOString();
    const requestId = deterministicIntentId(normalizedPhone, nowDate);
    const notificationAttemptId = randomUUID();
    // Trusted server-to-server ingests get a per-request hash: the proxy is
    // a single fixed IP, and a shared hash would trip the RPC's 5-per-10min
    // per-IP quota and reject REAL customers. The global 30/10min cap still
    // applies (it counts all callback intents regardless of hash).
    const ipHash = trusted
      ? createHash("sha256")
          .update(`trusted:${requestId}:${notificationAttemptId}`)
          .digest("hex")
      : hashClientIp(clientIpFromRequest(request));
    if (!ipHash) {
      logger.error("[callback-lead] no server secret for IP hashing");
      return NextResponse.json(
        { success: false, error: "Сервис заявок временно недоступен." },
        { status: 503 },
      );
    }

    // Server-to-server POSTs carry no browser Referer — trusted proxies pass
    // the real landing page explicitly; anything path-like and safe wins.
    const landingPath =
      input.landingPath &&
      input.landingPath.startsWith("/") &&
      !/[\s\u0000-\u001F]/.test(input.landingPath)
        ? input.landingPath
        : null;
    const sourceRoute = landingPath || sourceRouteFromRequest(request);
    // Validate bikeId against the DB (not a hard-coded allowlist).
    // Previously this used VIP_BIKE_RENTAL_CATALOG (lib/vip-bike-rental-catalog.ts)
    // — that allowlist was removed 2026-08-21 because it required manual sync
    // every time the catalog-adder skill added a bike (which broke twice in
    // practice — honda-cbr600rr-2003 and ducati-1199-panigale-2012 were in
    // the DB but invisible to customers because the allowlist wasn't updated).
    //
    // Now we just check that the bike exists in public.cars with the right
    // crew + non-hidden + (rent enabled OR sale enabled). The actual
    // rent-vs-sale display logic happens client-side in CatalogClient.tsx.
    let bikeTitle: string | null = null;
    if (input.bikeId) {
      const { data: bikeRow, error: bikeError } = await supabaseAdmin
        .from("cars")
        .select("make, model, specs")
        .eq("id", input.bikeId)
        .maybeSingle();
      if (bikeError || !bikeRow) {
        return NextResponse.json(
          { success: false, error: "Выбранная модель не найдена в каталоге аренды" },
          { status: 400 },
        );
      }
      bikeTitle = `${bikeRow.make} ${bikeRow.model}`.trim();
    }

    const leadMetadata: Record<string, unknown> = {
      name: input.name,
      phone: normalizedPhone,
      requestId,
      bikeTitle: bikeTitle || input.bikeTitle || null,
      sourceRoute,
      attribution: input.attribution || null,
      attributionTrust: "client_supplied",
      consent: true,
      consentAt: now,
      capturedAt: now,
      ipHash,
      ...(input.nick ? { nick: input.nick } : {}),
      ...(input.formSource ? { formSource: input.formSource } : {}),
      ...(input.quiz && Object.keys(input.quiz).length > 0 ? { quiz: input.quiz } : {}),
      ...(trusted ? { ingest: "site_proxy" } : {}),
    };

    const { data: captureRows, error: captureRpcError } = await supabaseAdmin.rpc(
      "capture_vip_bike_callback_intent",
      {
        p_intent_id: requestId,
        p_bike_id: input.bikeId || null,
        p_phone: normalizedPhone,
        p_source_route: sourceRoute,
        p_ip_hash: ipHash,
        p_metadata: leadMetadata,
        p_notification_attempt_id: notificationAttemptId,
      },
    );
    let captureSource: "rpc" | "fallback" = "rpc";
    let fallbackNotificationLockId: string | undefined;
    let capture: CallbackCapture | null = captureRows?.[0]
      ? {
          ...captureRows[0],
          result_status: captureRows[0]
            .result_status as CallbackCaptureStatus,
          intent_metadata: metadataRecord(captureRows[0].intent_metadata),
        }
      : null;
    let captureError: unknown = captureRpcError;

    if (isMissingCallbackRpc(captureRpcError)) {
      captureSource = "fallback";
      logger.warn(
        "[callback-lead] atomic RPC migration is pending; using unique-row fallback",
      );
      const fallback = await captureCallbackFallback({
        requestId,
        notificationAttemptId,
        slug: input.slug,
        bikeId: input.bikeId,
        phone: normalizedPhone,
        sourceRoute,
        ipHash,
        metadata: leadMetadata,
        now,
      });
      capture = fallback.capture;
      captureError = fallback.error;
      fallbackNotificationLockId = fallback.notificationLockId;
    }

    if (captureError || !capture) {
      logger.error("[callback-lead] atomic intent capture failed", captureError);
      return NextResponse.json(
        { success: false, error: "Не удалось проверить заявку. Попробуйте ещё раз." },
        { status: 503 },
      );
    }

    if (capture.result_status === "rate_limited") {
      return rateLimitResponse(capture.retry_after_seconds || 600);
    }
    if (capture.result_status === "duplicate_sent") {
      return NextResponse.json({
        success: true,
        requestId,
        intentId: requestId,
        notificationSent: true,
        deduplicated: true,
      });
    }
    if (capture.result_status === "pending") {
      const retryAfter = capture.retry_after_seconds || 30;
      return NextResponse.json(
        { success: false, saved: true, error: "Заявка уже обрабатывается." },
        { status: 409, headers: { "Retry-After": String(retryAfter) } },
      );
    }
    if (
      capture.result_status !== "created" &&
      capture.result_status !== "retry_claimed"
    ) {
      logger.error("[callback-lead] unexpected atomic capture status", {
        status: capture.result_status,
      });
      return NextResponse.json(
        { success: false, error: "Не удалось проверить заявку. Попробуйте ещё раз." },
        { status: 503 },
      );
    }

    const deduplicated = capture.result_status === "retry_claimed";

    const { data: crew, error: crewError } = await supabaseAdmin
      .from("crews")
      .select("id, owner_id")
      .eq("slug", input.slug)
      .maybeSingle();

    if (crewError) {
      logger.warn("[callback-lead] crew owner lookup failed", crewError);
    }

    // Ответы квиза → комментарий лида (lead_notes). Только для лида с квизом;
    // заметка не влияет на доставку уведомления и ответ клиенту.
    if (input.quiz && Object.keys(input.quiz).length > 0) {
      await saveQuizNote({
        slug: input.slug,
        crewId: crew?.id ?? null,
        leadId: requestId,
        quiz: input.quiz,
        bikeTitle: bikeTitle ?? input.bikeTitle ?? undefined,
      });
    }

    const ownerChatId = crew?.owner_id ? String(crew.owner_id) : "";
    // Уведомление: owner + админы экипажа (без рядовых членов — форма сайта
    // шумнее Авито) + глобальный ADMIN_CHAT_ID. В хвост — deeplink на
    // карточку лида (ключ — цифры телефона: именно по ним lead-страница
    // ищет site-form лида).
    const leadNotifyKey = normalizedPhone
      ? normalizePhoneDigits(normalizedPhone)
      : "";
    const baseMessage = buildVipBikeCallbackMessage({
      slug: input.slug,
      name: input.name,
      phone: normalizedPhone,
      bikeTitle: bikeTitle ?? undefined,
      sourceRoute,
      nick: input.nick,
      formSource: input.formSource,
      quiz: input.quiz,
      attribution: input.attribution,
      createdAt: now,
    });
    const message = leadNotifyKey
      ? `${baseMessage}\n\n👉 Открыть лид: ${leadDeeplinkUrl(leadNotifyKey)}`
      : baseMessage;
    const notifyRecipients = await resolveLeadNotifyRecipients(input.slug, {
      includeMembers: false,
    });
    const notificationSent = notifyRecipients.length
      ? await notifyCrewRecipients({ recipients: notifyRecipients, message })
      : false;

    let notificationStateSaved = false;
    let notificationStateError: unknown = null;
    if (captureSource === "rpc") {
      const finalized = await supabaseAdmin.rpc(
        "finalize_vip_bike_callback_notification",
        {
          p_intent_id: requestId,
          p_notification_attempt_id: notificationAttemptId,
          p_notification_status: notificationSent ? "sent" : "failed",
        },
      );
      notificationStateSaved = finalized.data === true;
      notificationStateError = finalized.error;
    } else {
      const persistedMetadata = metadataRecord(capture.intent_metadata);
      const finalizedMetadata = {
        ...persistedMetadata,
        notificationStatus: notificationSent ? "sent" : "failed",
        notificationLastAttemptAt: new Date().toISOString(),
        notificationDeliveredAt: notificationSent
          ? new Date().toISOString()
          : persistedMetadata.notificationDeliveredAt || null,
      };
      const finalized = await supabaseAdmin
        .from("franchize_intents")
        .update({ metadata: finalizedMetadata })
        .eq("id", requestId)
        .filter(
          "metadata->>notificationAttemptId",
          "eq",
          notificationAttemptId,
        )
        .select("id")
        .maybeSingle();
      notificationStateSaved = Boolean(finalized.data?.id);
      notificationStateError = finalized.error;
      await removeFallbackToken(fallbackNotificationLockId);
    }
    if (notificationStateError || !notificationStateSaved) {
      logger.error(
        "[callback-lead] notification state update failed",
        notificationStateError || { notificationStateSaved },
      );
    }

    if (!ownerChatId) {
      logger.warn("[callback-lead] crew owner is not configured", {
        slug: input.slug,
      });
    }

    if (!notificationSent) {
      return NextResponse.json(
        {
          success: false,
          saved: true,
          requestId,
          intentId: requestId,
          notificationSent: false,
          error: "Заявка сохранена, но уведомление менеджеру не доставлено. Повторите отправку.",
        },
        { status: 502 },
      );
    }

    return NextResponse.json({
      success: true,
      requestId,
      intentId: requestId,
      notificationSent: true,
      deduplicated,
    });
  } catch (error) {
    logger.error("[callback-lead] exception", error);
    return NextResponse.json(
      { success: false, error: "Не удалось обработать заявку. Попробуйте ещё раз." },
      { status: 500 },
    );
  }
}

/**
 * Legacy shared callback endpoint used by non-rental crews and by sale/service
 * flows. Keep this contract separate from the stricter VIP BIKE rental handler.
 */
function safeQuizVehicle(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.vehicle_make === "string" && record.vehicle_make.trim().length >= 1 &&
    typeof record.vehicle_model === "string" && record.vehicle_model.trim().length >= 1
  );
}

async function handleGenericCallback(request: NextRequest) {
  try {
    const body = await request.json();
    const { slug, bikeId, bikeTitle, name, phone, quiz, consent, formSource, landingPath } = body;

    if (!name || !phone) {
      return NextResponse.json(
        { success: false, error: "Name and phone are required" },
        { status: 400 },
      );
    }

    if (slug === "technoliga") {
      if (consent !== true) {
        return NextResponse.json(
          { success: false, error: "Consent is required" },
          { status: 400 },
        );
      }
      if (typeof name !== "string" || name.trim().length < 2 || typeof phone !== "string") {
        return NextResponse.json(
          { success: false, error: "Укажите имя и корректный телефон" },
          { status: 400 },
        );
      }
      const localLimit = enforceRateLimit(
        `technoliga-callback:${clientIpFromRequest(request)}`,
        3,
        60_000,
      );
      if (!localLimit.allowed) return rateLimitResponse(localLimit.retryAfterSeconds);
    }

    const safeName = typeof name === "string" ? name.trim().slice(0, 120) : String(name).slice(0, 120);
    const safeBikeTitle = typeof bikeTitle === "string" ? bikeTitle.trim().slice(0, 240) : null;
    const normalizedPhone = normalizePhone(phone) || phone.replace(/[^\d+]/g, "");
    if (!/^\+[1-9]\d{9,14}$/.test(normalizedPhone)) {
      return NextResponse.json(
        { success: false, error: "Укажите корректный номер телефона" },
        { status: 400 },
      );
    }
    const normalizedPhoneDigits = normalizePhoneDigits(normalizedPhone);
    if (slug === "technoliga" && !safeQuizVehicle(quiz)) {
      return NextResponse.json(
        { success: false, error: "Проверьте телефон и данные автомобиля" },
        { status: 400 },
      );
    }
    const userId = normalizedPhone;
    const crewSlug = slug || "vip-bike";
    const safeFormSource = typeof formSource === "string" ? formSource.slice(0, 80) : null;
    const requestIdInput = typeof body.requestId === "string" ? body.requestId : "";
    const safeQuiz: Record<string, string | number | boolean | null> = {};
    if (quiz && typeof quiz === "object" && !Array.isArray(quiz)) {
      for (const [key, value] of Object.entries(quiz as Record<string, unknown>)) {
        if (Object.keys(safeQuiz).length >= 10) break;
        const safeKey = key.slice(0, 60);
        if (typeof value === "string") safeQuiz[safeKey] = value.slice(0, 500);
        else if (typeof value === "number" || typeof value === "boolean" || value === null) safeQuiz[safeKey] = value;
      }
    }
    const safeLandingPath =
      typeof landingPath === "string" && landingPath.startsWith("/") &&
      !/[\s\u0000-\u001F]/.test(landingPath)
        ? landingPath.slice(0, 500)
        : null;
    const quizSummary = Object.entries(safeQuiz)
      .map(([key, value]) => `${key}: ${String(value ?? "—")}`)
      .join("\n")
      .slice(0, 2_000);
    const dedupeScope = [
      safeFormSource || "",
      typeof bikeId === "string" ? bikeId : "",
      safeBikeTitle || "",
      typeof safeQuiz.vehicle_make === "string" ? safeQuiz.vehicle_make : "",
      typeof safeQuiz.vehicle_model === "string" ? safeQuiz.vehicle_model : "",
    ].join(":");
    const requestId = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestIdInput)
      ? requestIdInput
      : deterministicIntentId(normalizedPhoneDigits, new Date(), crewSlug, dedupeScope);

    const { data: existingIntent, error: existingIntentError } = await supabaseAdmin
      .from("franchize_intents")
      .select("id, slug, metadata")
      .eq("id", requestId)
      .maybeSingle();
    if (existingIntentError) {
      logger.error("[callback-lead] idempotency lookup failed", existingIntentError);
      return NextResponse.json(
        { success: false, error: "Не удалось проверить статус заявки. Попробуйте ещё раз." },
        { status: 503 },
      );
    }
    if (existingIntent?.slug && existingIntent.slug !== crewSlug) {
      return NextResponse.json(
        { success: false, error: "Некорректный идентификатор заявки." },
        { status: 409 },
      );
    }
    const previousIntentMetadata = metadataRecord(existingIntent?.metadata);
    if (previousIntentMetadata.notificationStatus === "sent") {
      return NextResponse.json({
        success: true,
        intentId: requestId,
        notificationSent: true,
        deduplicated: true,
      });
    }

    const nowIso = new Date().toISOString();

    const { error: upsertError } = await supabaseAdmin
      .from("users")
      .upsert(
        {
          user_id: userId,
          full_name: safeName,
          metadata: {
            source: "web_callback",
            phone: normalizedPhone,
            bikeId: bikeId || null,
            bikeTitle: safeBikeTitle,
            slug: slug || null,
            formSource: safeFormSource,
            landingPath: safeLandingPath,
            ...(Object.keys(safeQuiz).length ? { quiz: safeQuiz } : {}),
            consent: slug === "technoliga" ? true : Boolean(consent),
            createdAt: new Date().toISOString(),
          },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );

    if (upsertError) {
      logger.error("[callback-lead] user upsert failed", upsertError);
      return NextResponse.json(
        { success: false, error: "Не удалось сохранить контакт. Попробуйте ещё раз.", retryable: true },
        { status: 503 },
      );
    }

    const intentMetadata = {
      name: safeName,
      phone: normalizedPhone,
      bikeTitle: safeBikeTitle,
      formSource: safeFormSource,
      landingPath: safeLandingPath,
      ...(Object.keys(safeQuiz).length ? { quiz: safeQuiz } : {}),
      consent: slug === "technoliga" ? true : Boolean(consent),
      consentAt: slug === "technoliga" ? nowIso : null,
      notificationStatus: "pending",
      notificationAttempts: Number(previousIntentMetadata.notificationAttempts || 0) + 1,
      notificationLastAttemptAt: nowIso,
      notificationAttemptId: requestId,
    };

    const { data: savedIntent, error: intentError } = await supabaseAdmin
      .from("franchize_intents")
      .upsert({
        id: requestId,
        slug: crewSlug,
        bike_id: bikeId || null,
        intent_type: "callback_request",
        stage: "lead_captured",
        source_route: safeLandingPath || "/franchize/web",
        contact_channel: "web_callback",
        urgency_score: 60,
        telegram_user_id: userId,
        phone: normalizedPhone,
        last_seen_at: nowIso,
        metadata: intentMetadata,
      }, { onConflict: "id" })
      .select("id")
      .maybeSingle();

    if (intentError || !savedIntent?.id) {
      logger.error("[callback-lead] intent persistence failed", intentError || "missing intent id");
      return NextResponse.json(
        { success: false, error: "Не удалось сохранить заявку. Попробуйте ещё раз.", retryable: true },
        { status: 503 },
      );
    }

    // notifyNewLead resolves owner/admin/member recipients and the global
    // admin fallback itself. Do not gate it on a separate owner lookup: that
    // used to suppress the fallback when a crew had no owner chat configured.
    const notification = await notifyNewLead({
      slug: crewSlug,
      title: "Новая заявка на звонок",
      leadKey: normalizedPhoneDigits,
      name: safeName,
      phone: normalizedPhone,
      bikeTitle: safeBikeTitle,
      message: [
        `Источник: ${safeFormSource || "веб-сайт"} · ${new Date().toLocaleString("ru-RU")}`,
        quizSummary ? `Данные заявки:\n${quizSummary}` : "",
      ].filter(Boolean).join("\n\n"),
    });
    const notificationSent = notification.sent > 0;
    const finalIntentMetadata = {
      ...intentMetadata,
      notificationStatus: notificationSent ? "sent" : "failed",
      notificationSentAt: notificationSent ? new Date().toISOString() : null,
      notificationRecipientCount: notification.recipients.length,
      notificationFailureCount: notification.failed,
    };
    const { error: notificationStateError } = await supabaseAdmin
      .from("franchize_intents")
      .update({ metadata: finalIntentMetadata })
      .eq("id", requestId);
    if (notificationStateError) {
      logger.error("[callback-lead] notification state update failed", notificationStateError);
    }

    if (!notificationSent) {
      logger.error("[callback-lead] lead saved but notification was not delivered", {
        requestId,
        recipients: notification.recipients.length,
        failed: notification.failed,
      });
      return NextResponse.json(
        {
          success: false,
          saved: true,
          notificationSent: false,
          requestId,
          retryable: true,
          error: "Заявка сохранена, но оператор ещё не получил уведомление. Нажмите кнопку отправки ещё раз — заявка не продублируется.",
        },
        { status: 502 },
      );
    }

    if (notification.failed > 0) {
      logger.warn("[callback-lead] notification partially delivered", {
        requestId,
        sent: notification.sent,
        failed: notification.failed,
      });
    }

    return NextResponse.json({
      success: true,
      intentId: requestId,
      notificationSent: true,
    });

  } catch (error) {
    logger.error("[callback-lead] exception", error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  if (
    request.nextUrl.pathname ===
    "/api/franchize/vip-bike/callback-lead"
  ) {
    return handleVipBikeRentalCallback(request);
  }
  return handleGenericCallback(request);
}
