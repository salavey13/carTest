import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase-server";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const maxDuration = 60;

type NotificationJob = {
  id: string;
  lease_token: string;
  chat_id: string;
  title: string;
  starts_at: string;
  timezone: string;
  attempts: number;
};

function formatEventDate(iso: string, timezone: string): string {
  try {
    return new Date(iso).toLocaleString("ru-RU", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: timezone,
    });
  } catch {
    return new Date(iso).toLocaleString("ru-RU", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: "Europe/Moscow",
    });
  }
}

/**
 * Durable ticket-confirmation outbox worker.
 * Supabase pg_cron invokes this endpoint with the CRON_SECRET stored in Vault.
 * The registration RPC enqueues in the same DB transaction as ticket issue;
 * Telegram is deliberately outside the user's registration request.
 */
export async function POST(request: NextRequest) {
  const expectedSecret = process.env.CRON_SECRET;
  const suppliedSecret = request.headers.get("x-cron-secret");
  const expectedBytes = Buffer.from(expectedSecret || "");
  const suppliedBytes = Buffer.from(suppliedSecret || "");
  if (!expectedSecret || !suppliedSecret || expectedBytes.length !== suppliedBytes.length || !timingSafeEqual(expectedBytes, suppliedBytes)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    logger.error("[event-ticket-outbox] TELEGRAM_BOT_TOKEN is not configured");
    return NextResponse.json({ error: "Notification worker is not configured" }, { status: 503 });
  }

  const { data, error } = await supabaseAdmin.rpc("franchize_event_claim_notifications", {
    // Four sequential 10s Telegram calls plus DB acknowledgements fit the
    // route's 60s execution budget with room for overhead.
    p_limit: 4,
  });
  if (error) {
    logger.error("[event-ticket-outbox] claim failed", { error: error.message });
    return NextResponse.json({ error: "Unable to claim notifications" }, { status: 500 });
  }

  const jobs = Array.isArray(data) ? (data as NotificationJob[]) : [];
  let sent = 0;
  let retried = 0;
  let failed = 0;

  for (const job of jobs) {
    if (!job.id || !job.lease_token || !/^\d{4,20}$/.test(String(job.chat_id)) || !job.starts_at) {
      if (job.id && job.lease_token) {
        const { error: failError } = await supabaseAdmin.rpc("franchize_event_fail_notification", {
          p_id: job.id,
          p_lease_token: job.lease_token,
          p_error: "Invalid outbox payload",
          p_retry_after: 3600,
        });
        if (failError) logger.warn("[event-ticket-outbox] invalid job could not be marked failed", { id: job.id, error: failError.message });
      } else {
        logger.error("[event-ticket-outbox] claimed job is missing its lease token", { id: job.id });
      }
      failed += 1;
      continue;
    }

    const text = [
      "🎟 Билет получен!",
      job.title ? `Событие: ${job.title}` : "",
      `Дата: ${formatEventDate(job.starts_at, job.timezone || "Europe/Moscow")}`,
      "Покажите QR-код в профиле бота — раздел «Мои билеты».",
    ].filter(Boolean).join("\n");

    try {
      const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: job.chat_id, text, disable_web_page_preview: true }),
        signal: AbortSignal.timeout(10_000),
      });
      const result = await response.json().catch(() => null) as {
        ok?: boolean;
        description?: string;
        parameters?: { retry_after?: number };
      } | null;

      if (response.ok && result?.ok) {
        const { data: completed, error: completeError } = await supabaseAdmin.rpc("franchize_event_complete_notification", {
          p_id: job.id,
          p_lease_token: job.lease_token,
        });
        if (completeError || completed !== true) {
          logger.error("[event-ticket-outbox] sent notification could not be acknowledged by its lease", { id: job.id, error: completeError?.message || "stale lease" });
          // The lease will expire and retry. This is at-least-once delivery.
          retried += 1;
        } else {
          sent += 1;
        }
      } else {
        const retryAfter = result?.parameters?.retry_after;
        const { data: failedLease, error: failError } = await supabaseAdmin.rpc("franchize_event_fail_notification", {
          p_id: job.id,
          p_lease_token: job.lease_token,
          p_error: result?.description || `Telegram HTTP ${response.status}`,
          p_retry_after: Number.isInteger(retryAfter) ? retryAfter : null,
        });
        if (failError || failedLease !== true) logger.error("[event-ticket-outbox] failure acknowledgement rejected by lease", { id: job.id, error: failError?.message || "stale lease" });
        retried += 1;
      }
    } catch (sendError) {
      const { data: failedLease, error: failError } = await supabaseAdmin.rpc("franchize_event_fail_notification", {
        p_id: job.id,
        p_lease_token: job.lease_token,
        p_error: sendError instanceof Error ? sendError.message : String(sendError),
        p_retry_after: null,
      });
      if (failError || failedLease !== true) logger.error("[event-ticket-outbox] retry scheduling rejected by lease", { id: job.id, error: failError?.message || "stale lease" });
      retried += 1;
    }
  }

  return NextResponse.json({ ok: true, claimed: jobs.length, sent, retried, failed });
}
