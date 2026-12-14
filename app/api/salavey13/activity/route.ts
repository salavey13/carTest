import { NextRequest, NextResponse } from "next/server";
import { computeTelegramWebAppHash, isTelegramInitDataFresh } from "@/lib/telegram-webapp-auth";
import { supabaseAdmin } from "@/lib/supabase-server";
import { telegramDeliver } from "@/lib/telegram-transport";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";

const DJORUDJOV_CHAT_ID = "7813830016";
const EVENTS = {
  visit: {
    title: "🛎️ JUST VISITED",
    body: "Кто-то открыл SLY13. Возможно, это начало прекрасной истории. Пока просто любуемся посещаемостью.",
  },
  gate_1_passed: {
    title: "🚦 FIRST GATE PASSED",
    body: "Посетитель признал, что ручная возня уже достала, и пошёл дальше. Это ещё не лид — но уже не случайный прохожий.",
  },
  gate_2_passed: {
    title: "🔥 GATE 02 PASSED",
    body: "Человек выбрал реальные бизнес-проблемы из уже реализованных контуров. Это уже предметный интерес — продолжаем наблюдение.",
  },
  gate_3_role_passed: {
    title: "🧭 GATE 03 PASSED",
    body: "Определилась роль человека в принятии решения. Воронка движется, надежда крепнет.",
  },
  gate_4_readiness_passed: {
    title: "⚡ GATE 04 PASSED",
    body: "Человек подтвердил готовность обсуждать запуск, а не просто изучать рынок. Уже интереснее.",
  },
  gate_5_budget_passed: {
    title: "💸 GATE 05 PASSED",
    body: "Есть бюджет или готовность обсуждать финансирование. Кажется, у нас тут потенциально живой проект.",
  },
} as const;

type ActivityEvent = keyof typeof EVENTS;

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char] || char);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const initData = typeof body.initData === "string" ? body.initData : "";
    const event = body.event as ActivityEvent;
    const eventId = typeof body.eventId === "string" ? body.eventId : "";
    const botToken = process.env.TELEGRAM_BOT_TOKEN;

    if (!botToken || !initData) return NextResponse.json({ success: false }, { status: 401 });
    if (!Object.prototype.hasOwnProperty.call(EVENTS, event) || !/^[0-9a-f-]{36}$/i.test(eventId)) {
      return NextResponse.json({ success: false }, { status: 400 });
    }

    const validation = await computeTelegramWebAppHash(initData, botToken);
    if (!validation.isValid || !isTelegramInitDataFresh(initData)) {
      return NextResponse.json({ success: false }, { status: 401 });
    }

    const params = new URLSearchParams(initData);
    const user = JSON.parse(params.get("user") || "{}");
    const userId = String(user.id || "");
    if (!/^\d{4,20}$/.test(userId)) return NextResponse.json({ success: false }, { status: 400 });

    const { error: insertError } = await (supabaseAdmin as any)
      .from("salavey13_activity_events")
      .insert({ event_id: eventId, telegram_user_id: userId, event_type: event });

    if (insertError?.code === "23505") return NextResponse.json({ success: true, duplicate: true });
    if (insertError) {
      logger.error("[salavey13-activity] event insert failed", { code: insertError.code, message: insertError.message });
      return NextResponse.json({ success: false }, { status: 500 });
    }

    const profile = user.username ? "@" + escapeHtml(user.username) : escapeHtml([user.first_name, user.last_name].filter(Boolean).join(" ") || "без имени");
    const notification = EVENTS[event];
    const message = notification.title + " · <b>SLY13</b>\n\n" + notification.body
      + "\n\nКто: <b>" + profile + "</b>\nTelegram ID: <code>" + escapeHtml(userId)
      + "</code>\nСобытие: <code>" + event + "</code>";
    const [sent, mirrored] = await Promise.all([
      telegramDeliver("sendMessage", DJORUDJOV_CHAT_ID, {
        text: message,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      telegramDeliver("sendMessage", "413553377", {
        text: "📎 КОПИЯ УВЕДОМЛЕНИЯ ДЛЯ ПАВЛА\n\n" + message,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    ]);

    if (!sent.ok) {
      logger.warn("[salavey13-activity] Djorudjov Telegram notification failed", { event, error: sent.error });
      return NextResponse.json({ success: false, notificationSent: false }, { status: 502 });
    }
    if (!mirrored.ok) {
      logger.warn("[salavey13-activity] Pavel mirror notification failed", { event, error: mirrored.error });
    }

    return NextResponse.json({ success: true, notificationSent: true, mirroredToPavel: mirrored.ok });
  } catch (error) {
    logger.error("[salavey13-activity] unexpected error", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
