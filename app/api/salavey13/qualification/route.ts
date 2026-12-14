import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { computeTelegramWebAppHash, isTelegramInitDataFresh } from "@/lib/telegram-webapp-auth";
import { supabaseAdmin } from "@/lib/supabase-server";
import { telegramDeliver } from "@/lib/telegram-transport";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";

const DJORUDJOV_CHAT_ID = "7813830016";
const PAVEL_CHAT_ID = "413553377";

const QUALIFICATION_LABELS = {
  role: { owner: "Владелец бизнеса", decision: "Принимаю решение", influence: "Влияю на решение" },
  readiness: { ready: "Готов обсуждать запуск" },
  budget: { budget: "Бюджет предусмотрен", discuss: "Готов обсуждать финансирование" },
} as const;

// Never trust display labels or qualification flags supplied by the browser.
// The API accepts only known problem IDs and derives their descriptions here.
const QUALIFICATION_PROBLEMS = {
  leads: { title: "Заявки теряются в чатах", detail: "Единая CRM, история клиента, статусы, источники и ответственные." },
  catalog: { title: "Каталог, сайт и продажи живут отдельно", detail: "Витрина, карточки, корзина, оформление заказа и Telegram Mini App." },
  booking: { title: "Брони и расписание держатся на памяти", detail: "Запись, аренда, доступность, залоги, договоры и статусы." },
  documents: { title: "Документы приходится собирать вручную", detail: "Договоры, акты, шаблоны, QR и документы из операционной карточки." },
  money: { title: "Деньги и выплаты не сходятся", detail: "Касса, платежи, двойная книга, расчёты команды и сверка." },
  team: { title: "Непонятно, кто что сделал и кому платить", detail: "Роли, смены, задачи, атрибуция операций и зарплатная аналитика." },
  stock: { title: "Остатки и склад ведутся вручную", detail: "Ячейки хранения, перемещения, комплектация, инвентаризация." },
  analytics: { title: "Нет честной картины бизнеса", detail: "Воронки, выручка, загрузка, аналитика операций и команды." },
  network: { title: "Несколько точек — несколько хаосов", detail: "Филиалы, экипажи, общие правила и отдельные рабочие пространства." },
  automation: { title: "Одни и те же действия повторяются каждый день", detail: "Автоматизация рутины, Telegram-сценарии и AI-подготовка рабочих модулей." },
} as const;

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

    const problemIds = Array.isArray(body.problems)
      ? [...new Set(body.problems.map((value: unknown) => String(value).slice(0, 40)))]
      : [];
    if (!problemIds.length || problemIds.length > 10 || problemIds.some((id) => !Object.prototype.hasOwnProperty.call(QUALIFICATION_PROBLEMS, id))) {
      return NextResponse.json({ success: false, error: "Выберите от одной до десяти доступных задач." }, { status: 400 });
    }
    const problems = problemIds.map((id) => ({
      id,
      ...QUALIFICATION_PROBLEMS[id as keyof typeof QUALIFICATION_PROBLEMS],
    }));

    const role = ["owner", "decision", "influence"].includes(body.role) ? body.role : null;
    const readiness = body.readiness;
    const budget = body.budget;
    const requestedBudgetTier = typeof body.budgetTier === "string" ? body.budgetTier : null;
    const rawBudgetAmount = body.budgetAmountRub;
    const budgetAmountRub = rawBudgetAmount === null || rawBudgetAmount === undefined || rawBudgetAmount === "" ? null : Number(rawBudgetAmount);
    const allowedBudgetTiers = ["under_100k", "100_300k", "300k_plus", "custom"];
    const budgetTier = budgetAmountRub !== null ? "custom" : requestedBudgetTier;
    if (!role) return NextResponse.json({ success: false, error: "Укажите свою роль в принятии решения." }, { status: 400 });
    if (readiness !== "ready") return NextResponse.json({ success: false, error: "Заявка доступна, когда вы готовы обсуждать запуск решения." }, { status: 403 });
    if (!["budget", "discuss"].includes(budget)) return NextResponse.json({ success: false, error: "Для заявки нужен предусмотренный бюджет или готовность его обсудить." }, { status: 403 });
    if (budgetAmountRub !== null && (!Number.isSafeInteger(budgetAmountRub) || budgetAmountRub < 1000 || budgetAmountRub > 100000000)) return NextResponse.json({ success: false, error: "Укажите бюджет от 1 000 до 100 000 000 ₽." }, { status: 400 });
    if (budget === "budget" && (!budgetTier || !allowedBudgetTiers.includes(budgetTier) || (budgetTier === "custom" && budgetAmountRub === null))) return NextResponse.json({ success: false, error: "Выберите диапазон бюджета или укажите точную сумму." }, { status: 400 });
    if (budget === "discuss" && (budgetTier || budgetAmountRub !== null)) return NextResponse.json({ success: false, error: "Для варианта обсуждения не передавайте сумму." }, { status: 400 });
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
      budget_tier: budgetTier,
      budget_amount_rub: budgetAmountRub,
      details,
      status: "pending_review",
      landing_path: "/salavey13",
    });
    if (insertError) {
      logger.error("[salavey13-qualification] lead insert failed", { code: insertError.code, message: insertError.message });
      return NextResponse.json({ success: false, error: "Не удалось сохранить заявку. Попробуйте ещё раз." }, { status: 500 });
    }

    const problemLines = problems.map((item: any, index: number) => `${index + 1}. <b>${esc(item.title)}</b>\n   ${esc(item.detail)}`).join("\n");
    const usernameLine = username ? `@${esc(username)}` : "username не указан";
    const budgetTierLabels: Record<string, string> = { under_100k: "До 100 000 ₽", "100_300k": "100 000–300 000 ₽", "300k_plus": "От 300 000 ₽", custom: "Точная сумма" };
    const budgetDescription = budget === "discuss" ? "Готов обсудить бюджет после оценки" : budgetAmountRub !== null ? `${new Intl.NumberFormat("ru-RU").format(budgetAmountRub)} ₽ (точная сумма)` : (budgetTier ? budgetTierLabels[budgetTier] : "Не указан");
    const message = [
      "🔥 <b>НОВЫЙ КВАЛИФИЦИРОВАННЫЙ ЛИД · SLY13</b>",
      `<b>${esc(fullName)}</b> · ${usernameLine}`,
      `Telegram ID: <code>${esc(userId)}</code>`,
      "",
      "<b>Проблемы:</b>",
      problemLines,
      "",
      `Роль: <b>${esc(QUALIFICATION_LABELS.role[role as keyof typeof QUALIFICATION_LABELS.role])}</b>`,
      `Готовность: <b>${esc(QUALIFICATION_LABELS.readiness[readiness as keyof typeof QUALIFICATION_LABELS.readiness])}</b>`,
      `Бюджет: <b>${esc(budgetDescription)}</b>`,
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

    const mirrored = await telegramDeliver("sendMessage", PAVEL_CHAT_ID, {
      text: "📎 <b>КОПИЯ НОВОГО ЛИДА · SLY13</b>\nКнопки решения доступны только Джоруджову.\n\n" + message,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    });
    if (!mirrored.ok) {
      logger.warn("[salavey13-qualification] Pavel mirror notification failed", { leadId, error: mirrored.error });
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
