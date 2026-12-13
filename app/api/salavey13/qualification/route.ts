import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { computeTelegramWebAppHash, isTelegramInitDataFresh } from "@/lib/telegram-webapp-auth";
import { supabaseAdmin } from "@/lib/supabase-server";
import { telegramDeliver } from "@/lib/telegram-transport";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";

const DJORUDJOV_CHAT_ID = "7813830016";

function esc(value: unknown): string {
  return String(value ?? "").replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char] || char);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const initData = typeof body.initData === "string" ? body.initData : "";
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken || !initData) return NextResponse.json({ success: false, error: "Откройте страницу через Telegram Mini App." }, { status: 401 });

    const validation = await computeTelegramWebAppHash(initData, botToken);
    if (!validation.isValid || !isTelegramInitDataFresh(initData)) {
      return NextResponse.json({ success: false, error: "Сессия Telegram недействительна или устарела. Перезапустите Mini App." }, { status: 401 });
    }
    const params = new URLSearchParams(initData);
    const user = JSON.parse(params.get("user") || "{}");
    const userId = String(user.id || "");
    if (!/^\d{4,20}$/.test(userId)) return NextResponse.json({ success: false, error: "Не удалось определить Telegram-пользователя." }, { status: 400 });

    const problems = Array.isArray(body.problems) ? body.problems.slice(0, 10).map((item: any) => ({
      id: String(item?.id || "").slice(0, 40),
      title: String(item?.title || "").slice(0, 100),
      detail: String(item?.detail || "").slice(0, 120),
    })) : [];
    if (!problems.length) return NextResponse.json({ success: false, error: "Выберите хотя бы одну конкретную задачу." }, { status: 400 });

    const role = ["owner", "decision", "influence"].includes(body.role) ? body.role : "influence";
    const readiness = body.readiness === "ready" ? "ready" : "research";
    const budget = ["budget", "discuss", "none"].includes(body.budget) ? body.budget : "none";
    const details = String(body.details || "").slice(0, 600);
    const leadId = randomBytes(6).toString("hex");
    const username = typeof user.username === "string" ? user.username : null;
    const firstName = typeof user.first_name === "string" ? user.first_name : "";
    const lastName = typeof user.last_name === "string" ? user.last_name : "";
    const fullName = [firstName, lastName].filter(Boolean).join(" ") || username || userId;

    const { error: insertError } = await (supabaseAdmin as any).from("salavey13_qualification_leads").insert({
      id: leadId,
      telegram_user_id: userId,
      telegram_username: username,
      display_name: fullName,
      problems,
      role,
      readiness,
      budget,
      details,
      status: "pending_review",
      landing_path: "/salavey13",
    });
    if (insertError) {
      logger.error("[salavey13-qualification] lead insert failed", { code: insertError.code, message: insertError.message });
      return NextResponse.json({ success: false, error: "Не удалось сохранить заявку. Попробуйте ещё раз." }, { status: 500 });
    }

    const problemLines = problems.map((item: any, index: number) => `${index + 1}. <b>${esc(item.title)}</b>\n   ${esc(item.detail)}`).join("\n");
    const usernameLine = username ? `@ ${esc(username)}` : "username не указан";
    const message = [
      "🔥 <b>НОВЫЙ КВАЛИФИЦИРОВАННЫЙ ЛИД · SLY13</b>",
      `<b>${esc(fullName)}</b> · ${usernameLine}`,
      `Telegram ID: <code>${esc(userId)}</code>`,
      "",
      "<b>Проблемы:</b>",
      problemLines,
      "",
      `Роль: <b>${esc(role)}</b>`,
      `Готовность: <b>${esc(readiness)}</b>`,
      `Бюджет: <b>${esc(budget)}</b>`,
      details ? `\n<b>Контекст:</b>\n${esc(details)}` : "",
      "",
      `Lead ID: <code>${leadId}</code>`,
      "Проверь профиль и задачу. Если есть сомнение — просто не продолжай.",
    ].filter(Boolean).join("\n");

    const sent = await telegramDeliver("sendMessage", DJORUDJOV_CHAT_ID, {
      text: message,
      parse_mode: "HTML",
      disable_web_page_preview: true,
      reply_markup: {
        inline_keyboard: [[
          { text: "⛔ FUCK OFF", callback_data: `s13:reject:${leadId}` },
          { text: "✅ CONTINUE", callback_data: `s13:continue:${leadId}` },
        ]],
      },
    });
    if (!sent.ok) {
      await (supabaseAdmin as any).from("salavey13_qualification_leads").update({ status: "notification_failed", review_note: sent.error || "Telegram delivery failed" }).eq("id", leadId);
      logger.error("[salavey13-qualification] admin notification failed", { error: sent.error });
      return NextResponse.json({ success: false, error: "Заявка сохранена, но уведомление не доставлено. Попробуйте позже или напишите @SALAVEY13." }, { status: 502 });
    }

    await (supabaseAdmin as any).from("salavey13_qualification_leads").update({ admin_message_id: sent.messageId ?? null }).eq("id", leadId);

    // Best-effort reader notification. The on-page confirmation is authoritative;
    // Telegram may reject a bot DM if the reader has never started this bot.
    await telegramDeliver("sendMessage", userId, {
      text: "🎟 Поздравляем — ты получил шанс. Ты прошёл все этапы отбора SLY13, и твоя заявка уже у Дjorudjov на проверке. Если он подтвердит, что задача нам подходит, Павел получит контекст и свяжется с тобой. Пока ничего делать не нужно.",
      disable_web_page_preview: true,
    });

    return NextResponse.json({ success: true, leadId });
  } catch (error) {
    logger.error("[salavey13-qualification] unexpected error", error);
    return NextResponse.json({ success: false, error: "Внутренняя ошибка. Попробуйте ещё раз." }, { status: 500 });
  }
}
