// /app/webhook-handlers/commands/command-handler.ts
import { logger } from "@/lib/logger";
import { startCommand } from "./start";
import { rageCommand } from "./rage";
import { leadsCommand } from "./leads";
import { sauceCommand } from "./sauce";
import { fileCommand } from "./file";
import { offerCommand } from "./offer";
import { howtoCommand } from "./howto";
import { ctxCommand, handleCtxSelection } from "./ctx";
import { profileCommand } from "./profile";
import { helpCommand } from "./help";
import { rageSettingsCommand } from "./rageSettings";
import { sendComplexMessage } from "../actions/sendComplexMessage";
import { supabaseAnon, supabaseAdmin } from "@/hooks/supabase";
import { simCommand } from "./sim";
import { simGoCommand } from "./sim_go";
import { seedMarketCommand } from "./seed_market";
import { simGodCommand } from "./sim_god";
import { leaderboardCommand } from "./leaderboard";
import { sosCommand, handleSosPaymentChoice } from "./sos";
import { actionsCommand, handleActionChoice } from "./actions";
import { shiftCommand } from "./shift";
import { wbCommand } from "./wb";
import { codexCommand } from "./codex";
import { docCommand, handleDocText, handleDocCallback } from "./doc-manual";
import { ekipCommand, handleEkipText, handleEkipCallback } from "./ekip-manual";
import { handleSubrentManualCommand } from "./subrent-manual";
import { handleRentalVerifyCallbackCommand, handleRentalVerifyProposalCallbackCommand, handleRentalVerifyReassignCallbackCommand, handleRentalVerifyTextCommand } from "./rental-verify";
import { handleRentalPayoutCallbackCommand, handlePayoutsCommand, isPayoutStartPayload } from "./rental-payout";
import { analyticsPassCommand } from "./analytics_pass";
import { testDriveCommand, handleTestDriveText, handleTestDriveCallback } from "./testdrive-manual";
import { sampleCommand } from "./sample";
import { getUserCrews, getAllCrews, buildCrewSelectionKeyboard } from "../lib/crew-access";

import { escapeTelegramMarkdown } from "@/lib/utils"; // Helper для Markdown escape
import { telegramDeliver } from "@/lib/telegram-transport";

// Expiry for transient user_states rows (pending_* + crew_selected_*).
// These are intermediate states used by the crew-selection keyboard flow —
// the user types /doc, sees the crew-selection keyboard, picks a crew, then
// the actual /doc command runs and replaces this row with its own state.
//
// 5 minutes is generous: the operator just needs to tap a crew button.
// Previously these rows had NO expires_at → they accumulated in user_states
// forever (one per abandoned /doc, /testdrive, /ekip, /subrent attempt).
// Now they auto-expire and the next /doc starts clean.
//
// NOTE: this matches the DOC/TESTDRIVE/EKIP command-level expiry of 30 min,
// but is shorter because pending_* states are SO transient. If the user
// takes >5 min to pick a crew, they should re-type the command.
const SLY13_QUALIFICATION_LABELS = {
  role: { owner: "Владелец бизнеса", decision: "Принимаю решение", influence: "Влияю на решение" },
  readiness: { ready: "Готов обсуждать запуск" },
  budget: { budget: "Бюджет предусмотрен", discuss: "Готов обсуждать финансирование" },
} as const;

function sly13QualificationLabel(
  group: keyof typeof SLY13_QUALIFICATION_LABELS,
  value: string | null | undefined,
): string {
  if (!value) return "Не указано";
  const labels = SLY13_QUALIFICATION_LABELS[group] as Record<string, string>;
  return labels[value] || value;
}

const PENDING_STATE_EXPIRY_MS = 5 * 60 * 1000;

function pendingExpiryIso(): string {
  return new Date(Date.now() + PENDING_STATE_EXPIRY_MS).toISOString();
}

export async function handleCommand(update: any) {
    if (update.message?.text || update.message?.caption || update.callback_query) {
        const text: string = update.message?.text || update.message?.caption || update.callback_query?.data;
        const chatId: number = update.message?.chat.id || update.callback_query?.message.chat.id;
        const userId: number = update.message?.from.id || update.callback_query?.from.id;
        const userIdStr = String(userId);
        const username: string | undefined = update.message?.from.username || update.callback_query?.from.username;
        const parts = text.split(' ');
        const command = parts[0].toLowerCase();
        const args = parts.slice(1);

        logger.info(`[Command Handler] Received: '${text}' from User: ${userIdStr}`);
        // SLY13 qualification review: only the configured reviewer can decide.
        if (update.callback_query && text.startsWith("s13:")) {
            const callback = update.callback_query;
            const [, decision, leadId] = text.split(":");
            const reviewerId = String(callback.from?.id || "");
            const reviewerChatId = String(callback.message?.chat?.id || "");
            if (reviewerId !== "7813830016" || reviewerChatId !== "7813830016") {
                await telegramDeliver("answerCallbackQuery", "0", { callback_query_id: callback.id, text: "Эта кнопка предназначена для назначенного ревьюера.", show_alert: true });
                return;
            }
            if (!["continue", "reject"].includes(decision) || !/^[a-f0-9]{12}$/.test(leadId || "")) {
                await telegramDeliver("answerCallbackQuery", "0", { callback_query_id: callback.id, text: "Некорректная кнопка." });
                return;
            }
            const { data: lead, error: leadError } = await (supabaseAdmin as any).from("salavey13_qualification_leads").select("*").eq("id", leadId).maybeSingle();
            if (leadError || !lead) {
                await telegramDeliver("answerCallbackQuery", "0", { callback_query_id: callback.id, text: "Заявка не найдена.", show_alert: true });
                return;
            }
            const approved = decision === "continue";
            const retryingApprovedDelivery = approved && lead.status === "approved_delivery_failed";
            if (lead.status !== "pending_review" && !retryingApprovedDelivery) {
                await telegramDeliver("answerCallbackQuery", "0", { callback_query_id: callback.id, text: "Заявка уже обработана.", show_alert: true });
                return;
            }
            const now = new Date().toISOString();
            const expectedStatus = retryingApprovedDelivery ? "approved_delivery_failed" : "pending_review";
            const nextStatus = approved ? "approved_for_pavel" : "rejected";
            const { data: updatedLead, error: updateError } = await (supabaseAdmin as any).from("salavey13_qualification_leads").update({
                status: nextStatus,
                reviewed_by: reviewerId,
                reviewed_at: now,
                updated_at: now,
                review_note: null,
            }).eq("id", leadId).eq("status", expectedStatus).select("id").maybeSingle();
            if (updateError || !updatedLead) {
                logger.error("[s13-review] failed to claim lead decision", { code: updateError?.code, leadId });
                await telegramDeliver("answerCallbackQuery", "0", { callback_query_id: callback.id, text: "Заявка уже обрабатывается или решение не сохранено.", show_alert: true });
                return;
            }
            await telegramDeliver("answerCallbackQuery", "0", { callback_query_id: callback.id, text: approved ? "Решение принято. Передаю контекст…" : "Лид отклонён." });
            if (approved) {
                const problems = Array.isArray(lead.problems) ? lead.problems.map((item: any, index: number) => String(index + 1) + ". " + (item.title || item.id)).join("\n") : "Не указаны";
                const budgetTierLabels: Record<string, string> = { under_100k: "До 100 000 ₽", "100_300k": "100 000–300 000 ₽", "300k_plus": "От 300 000 ₽", custom: "Точная сумма" };
                const budgetSummary = lead.budget_amount_rub != null
                    ? new Intl.NumberFormat("ru-RU").format(Number(lead.budget_amount_rub)) + " ₽ (точная сумма)"
                    : lead.budget_tier ? (budgetTierLabels[lead.budget_tier] || lead.budget_tier) : sly13QualificationLabel("budget", lead.budget);
                const summary = ["🔥 SLY13 · ЛИД ПРОШЁЛ ПЕРВИЧНЫЙ ФИЛЬТР", "Решение Джоруджова: CONTINUE", "Имя: " + lead.display_name, "Telegram: " + (lead.telegram_username ? "@" + lead.telegram_username : "ID " + lead.telegram_user_id), "Проблемы:\n" + problems, "Роль: " + sly13QualificationLabel("role", lead.role) + " · готовность: " + sly13QualificationLabel("readiness", lead.readiness) + " · бюджет: " + budgetSummary, lead.details ? "Контекст: " + lead.details : "", "Lead ID: " + lead.id].filter(Boolean).join("\n");
                const forwarded = await telegramDeliver("sendMessage", "413553377", { text: summary, disable_web_page_preview: true });
                if (!forwarded.ok) {
                    const { error: recoveryError } = await (supabaseAdmin as any).from("salavey13_qualification_leads")
                        .update({ status: "approved_delivery_failed", review_note: String(forwarded.error || "Pavel notification failed").slice(0, 500), updated_at: new Date().toISOString() })
                        .eq("id", leadId).eq("status", "approved_for_pavel");
                    const recoveryHint = recoveryError
                        ? " Не удалось вернуть заявку в состояние повтора; не нажимай кнопку повторно. Нужна ручная проверка Lead ID."
                        : " После проверки нажми CONTINUE ещё раз — отправка будет повторена.";
                    const deliveryWarning = "⚠️ Решение сохранено, но Павлу не удалось доставить лид " + leadId + ". Ошибка: " + String(forwarded.error || "неизвестная ошибка").slice(0, 300) + recoveryHint;
                    await Promise.all([
                        telegramDeliver("sendMessage", String(callback.message?.chat?.id || "7813830016"), { text: deliveryWarning }),
                        telegramDeliver("sendMessage", "413553377", { text: "📎 КОПИЯ УВЕДОМЛЕНИЯ ДЖОРУДЖОВА\n\n" + deliveryWarning }),
                    ]);
                    return;
                }
                const prospectNotice = await telegramDeliver("sendMessage", String(lead.telegram_user_id), { text: "✅ Джоруджов подтвердил, что есть смысл продолжать. Павел получил твои ответы и контекст. С тобой свяжутся в Telegram.", disable_web_page_preview: true });
                const reviewerUpdate = prospectNotice.ok
                    ? "✅ Джоруджов нажал CONTINUE: лид " + leadId + " передан Павлу. Контекст доставлен и проспект уведомлён."
                    : "✅ Джоруджов нажал CONTINUE: лид " + leadId + " передан Павлу. ⚠️ Не удалось отправить подтверждение проспекту: " + String(prospectNotice.error || "неизвестная ошибка").slice(0, 250);
                await Promise.all([
                    telegramDeliver("sendMessage", String(callback.message?.chat?.id || "7813830016"), { text: reviewerUpdate }),
                    telegramDeliver("sendMessage", "413553377", { text: "📎 КОПИЯ УВЕДОМЛЕНИЯ ДЖОРУДЖОВА\n\n" + reviewerUpdate }),
                ]);
            } else {
                await telegramDeliver("sendMessage", String(lead.telegram_user_id), { text: "Спасибо за ответы. Сейчас мы не сможем предложить подходящий формат работы. Если ситуация изменится, можно пройти фильтр ещё раз." });
                const reviewerUpdate = "⛔ Джоруджов отклонил лид " + leadId + ". Повторная обработка этой заявки заблокирована.";
                await Promise.all([
                    telegramDeliver("sendMessage", String(callback.message?.chat?.id || "7813830016"), { text: reviewerUpdate }),
                    telegramDeliver("sendMessage", "413553377", { text: "📎 КОПИЯ УВЕДОМЛЕНИЯ ДЖОРУДЖОВА\n\n" + reviewerUpdate }),
                ]);
            }
            return;
        }


        // ── State-aware callback routing ──────────────────────────────────────
        // Check user's active flow state FIRST to resolve routing conflicts
        // between /subrent and /doc (shared prefixes: cancel, ok, s_*, p_*).
        // Uses supabaseAdmin (bypasses RLS — user_states may not be readable by anon).
        let userFlowState: string | null = null;
        if (update.callback_query) {
            const { data: flowCheck } = await supabaseAdmin
                .from("user_states")
                .select("state")
                .eq("user_id", userIdStr)
                .maybeSingle();
            userFlowState = flowCheck?.state || null;
            logger.info(`[Command Handler] User ${userIdStr} flow state: ${userFlowState || 'none'}`);
        }

        // Handle callback queries for /subrent flow
        // Includes subrent-specific prefixes AND shared prefixes (cancel, ok, s_, p_)
        // when user is confirmed to be in subrent state.
        if (update.callback_query && (
            text.startsWith("bike_") ||
            text.startsWith("pct_") ||
            text.startsWith("price_") ||
            text.startsWith("hourly_") ||
            text.startsWith("seasonal_") ||
            text.startsWith("dur_") ||
            text.startsWith("edit_") ||
            text === "yes" || text === "no" ||
            // State-aware: route shared prefixes to subrent when in subrent flow
            (userFlowState?.startsWith("subrent_") && (
                text === "cancel" || text === "ok" ||
                text.startsWith("s_") || text.startsWith("p_")
            ))
        )) {
            await handleSubrentManualCommand({ userId: userIdStr, userName: username, text: undefined, callbackData: text, messageId: update.callback_query?.message?.message_id, callbackQueryId: update.callback_query?.id, crewId: undefined });
            return;
        }

        // Handle callback queries for the rental-verification flow (task101:
        // «verified» salary state). Unique `vrf_` prefix — routed BEFORE the
        // doc/ekip/subrent routers so no shared-prefix state logic can eat it.
        // Both parties (attributed operator + crew owner) confirm the frozen
        // commission snapshot right after the rental closes.
        // Task 106: `vrfp_*` routes the dispute editor / proposal flow —
        // same unique-prefix logic, checked together with `vrf_`.
        // TASK158: `vrf_re_*` routes the «✍️ Кто выдал / Кто принял» role
        // reassignment (picker + apply) — same family, checked FIRST because
        // `vrf_re_` would otherwise fall into the `vrf_ok_`/`vrf_dis_` startsWith
        // net below and be answered by the wrong handler.
        if (update.callback_query && text.startsWith("vrf_re_")) {
            const handled = await handleRentalVerifyReassignCallbackCommand({
                userIdStr,
                chatId,
                text,
                callbackQueryId: update.callback_query.id,
                messageId: update.callback_query?.message?.message_id,
            });
            if (handled) return;
        }
        if (update.callback_query && (text.startsWith("vrf_ok_") || text.startsWith("vrf_dis_") || text.startsWith("vrfp_"))) {
            const handled = text.startsWith("vrfp_")
                ? await handleRentalVerifyProposalCallbackCommand({
                    userIdStr,
                    chatId,
                    text,
                    callbackQueryId: update.callback_query.id,
                    messageId: update.callback_query?.message?.message_id,
                })
                : await handleRentalVerifyCallbackCommand({
                    userIdStr,
                    chatId,
                    text,
                    callbackQueryId: update.callback_query.id,
                    messageId: update.callback_query?.message?.message_id,
                });
            if (handled) return;
        }

        // Task 107: `payo_*` routes the VERIFIED PAYOUT flow (hub / card /
        // mark / undo / mark-all). Prefix is unique — `pay_` (without the o)
        // stays with the /doc payment-split callbacks; `payo_` must be checked
        // BEFORE the broad /doc router below for symmetry with `vrf_`.
        if (update.callback_query && text.startsWith("payo_")) {
            const handled = await handleRentalPayoutCallbackCommand({
                userIdStr,
                chatId,
                text,
                callbackQueryId: update.callback_query.id,
                messageId: update.callback_query?.message?.message_id,
            });
            if (handled) return;
        }

        // Handle callback queries for /ekip flow (equipment rental)
        // Must come BEFORE /doc routing because they share prefixes (s_, e_, p_, dep_, pay_)
        // Uses same pattern as /doc: checks state internally, not by prefix
        if (update.callback_query) {
            const handled = await handleEkipCallback(userIdStr, chatId, text, update.callback_query.id);
            if (handled) return;
        }

        // Handle callback queries for /doc flow
        // Skip if user is in subrent state (shared prefixes already routed above)
        if (update.callback_query && !userFlowState?.startsWith("subrent_") && (
            text.startsWith("doc_") ||
            text.startsWith("cat_") ||
            text.startsWith("d_") ||
            text.startsWith("c_") ||
            text.startsWith("hl_") ||   // "has license?" Yes/No callbacks
            text.startsWith("e_") ||     // end date callbacks
            text.startsWith("p_") ||
            text.startsWith("s_") ||
            text.startsWith("eq_") ||    // equipment callbacks (eq_helmets, eq_done, etc)
            text.startsWith("pay_") ||   // payment split callbacks (pay_cash, pay_all_cash, pay_all_bank)
            text.startsWith("paydest_") || // payment destination callbacks (paydest_tbank, paydest_sber, paydest_split) — NEW
            text.startsWith("paysplit_") || // payment split card callbacks (paysplit_tbank, paysplit_sber) — NEW
            text.startsWith("dep_") ||   // deposit choice callbacks (dep_confirm, dep_custom, dep_sts)
            text.startsWith("depdest_") || // deposit destination callbacks (depdest_cash, depdest_tbank, depdest_sber, depdest_split) — FIX: was missing!
            text.startsWith("depsplit_") || // deposit split card callbacks (depsplit_tbank, depsplit_sber) — FIX: was missing!
            text.startsWith("delivery_") || // sale delivery method callbacks (delivery_pickup, delivery_tc_buyer, delivery_tc_seller) — FIX: was missing!
            text.startsWith("sr_") ||    // СТС owner-relation callbacks
            text.startsWith("salecol_") || // sale flow color callbacks
            text.startsWith("salevin_") || // sale flow VIN callbacks
            text === "cdone" ||
            text === "cancel" ||
            text === "ok" ||
            text === "restart" ||
            text === "correct_step" ||  // FIX: was missing — caused "неизвестная команда" on "Исправить шаг" button
            text.startsWith("odo_use_") || // FIX (2026-09-11): was missing — the odometer suggestion button ("🔢 1 940 км (последнее известное)") sent odo_use_<km>, which fell through to "Неизвестная кнопка. Используй /help или /doc."
            text === "sts_skip" ||
            text === "ph_skip"           // phone skip callback
        )) {
            const handled = await handleDocCallback(userIdStr, chatId, text, update.callback_query.id);
            if (handled) return;
        }

        // Handle callback queries for /testdrive flow
        if (update.callback_query && text.startsWith("td_")) {
            const handled = await handleTestDriveCallback(userIdStr, chatId, text, update.callback_query.id);
            if (handled) return;
        }

        // ── Crew selection callback (for /doc, /testdrive, /subrent) ──
        if (update.callback_query && text.startsWith("crewsel_")) {
            const crewSlug = text.replace("crewsel_", "");
            const userIdStrLocal = String(update.callback_query.from.id);
            const chatIdLocal = update.callback_query.message.chat.id;

            if (crewSlug === "cancel") {
                await sendComplexMessage(chatIdLocal, "❌ Отменено.", [], { removeKeyboard: true });
                return;
            }

            // Clear any pending state first
            await supabaseAdmin
                .from("user_states")
                .delete()
                .eq("user_id", userIdStrLocal)
                .like("state", "pending_%");

            // Store the selected crew in user_states (using a stable key pattern)
            // NB task110: NO `updated_at` key — the live user_states table has no
            // such column (created by 20250721100000_create_user_states_table.sql);
            // an unknown key makes PostgREST reject the WHOLE upsert silently
            // (supabase-js returns error without throwing).
            const { error: crewSelErr } = await supabaseAdmin
                .from("user_states")
                .upsert({
                    user_id: userIdStrLocal,
                    state: `crew_selected_${crewSlug}`,
                    context: { selectedCrew: crewSlug, selectedAt: Date.now() },
                    expires_at: pendingExpiryIso(),
                }, { onConflict: "user_id" });
            if (crewSelErr) {
                logger.warn(`[command-handler] crew_selected upsert failed (${crewSelErr.code}): ${crewSelErr.message}`);
            }

            // Check if there's a pending command to resume
            const currentState = userFlowState || "";
            if (currentState.startsWith("pending_doc_")) {
                const { docCommand: docCmd } = await import("./doc-manual");
                const bestPhotoVariant = update.callback_query.message?.photo?.length
                    ? [update.callback_query.message.photo[update.callback_query.message.photo.length - 1]]
                    : [];
                const documentFiles = update.callback_query.message?.document ? [update.callback_query.message.document] : [];
                await docCmd(chatIdLocal, Number(userIdStrLocal), undefined, "/doc", bestPhotoVariant, documentFiles);
            } else if (currentState.startsWith("pending_td_")) {
                const { testDriveCommand: tdCmd } = await import("./testdrive-manual");
                await tdCmd(chatIdLocal, Number(userIdStrLocal), undefined, "/testdrive");
            } else if (currentState.startsWith("pending_subrent_")) {
                const { handleSubrentManualCommand: srCmd } = await import("./subrent-manual");
                await srCmd({ userId: userIdStrLocal, userName: undefined, text: "/subrent", callbackData: undefined, crewId: crewSlug });
            } else if (currentState.startsWith("pending_ekip_")) {
                const { ekipCommand: ekipCmd } = await import("./ekip-manual");
                await ekipCmd(chatIdLocal, Number(userIdStrLocal), undefined, "/ekip");
            } else {
                await sendComplexMessage(chatIdLocal, "✅ Выбран экипаж. Используйте команду снова.", [], { removeKeyboard: true });
            }
            return;
        }

        // Новые handlers для rules
        if (command.startsWith('/approve_')) {
            const id = command.split('_')[1];
            await handleApprove(id, chatId, userIdStr);
            return;
        }
        if (command.startsWith('/decline_')) {
            const id = command.split('_')[1];
            await handleDecline(id, chatId, userIdStr);
            return;
        }
        if (command.startsWith('/accept_')) {
            const id = command.split('_')[1];
            await handleAccept(id, chatId, userIdStr);
            return;
        }
        if (command.startsWith('/decline_rigger_')) { // Для rigger decline
            const id = command.split('_')[2];
            await handleRiggerDecline(id, chatId, userIdStr);
            return;
        }

        // Fix для sauna: аналогичные handlers
        if (command.startsWith('/approve_sauna_')) {
            const id = command.split('_')[2];
            await handleApprove(id, chatId, userIdStr, 'sauna');
            return;
        }
        if (command.startsWith('/decline_sauna_')) {
            const id = command.split('_')[2];
            await handleDecline(id, chatId, userIdStr, 'sauna');
            return;
        }

        const commandMap: { [key: string]: Function } = {
            "/start": () => {
                // Task 107: deep links (t.me/<bot>?start=payout) open the payout
                // hub instead of the onboarding survey — the survey parser would
                // treat the payload as bare /start and reset onboarding state.
                if (isPayoutStartPayload(text)) {
                    return handlePayoutsCommand({ userIdStr, chatId });
                }
                return startCommand(chatId, userId, update.message?.from || update.callback_query?.from, text);
            },
            "/payouts": () => handlePayoutsCommand({ userIdStr, chatId }),
            "/payout": () => handlePayoutsCommand({ userIdStr, chatId }),
            "/выплаты": () => handlePayoutsCommand({ userIdStr, chatId }),
            "/help": () => helpCommand(chatId, userId),
            "/shift": () => shiftCommand(chatId, userIdStr, username),
            "/actions": () => actionsCommand(chatId, userIdStr),
            "/sos": () => sosCommand(chatId, userIdStr),
            "/rage": () => rageCommand(chatId, userId),
            "/settings": () => rageSettingsCommand(chatId, userId, text),
            "/sim": () => simCommand(chatId, userIdStr, args),
            "/sim_god": () => simGodCommand(chatId, userIdStr, args),
            "/god": () => simGodCommand(chatId, userIdStr, args),
            "/sim_go": () => simGoCommand(chatId, userIdStr, args),
            "/seed_market": () => seedMarketCommand(chatId, userIdStr),
            "/leaderboard": () => leaderboardCommand(chatId, userIdStr),
            "/board": () => leaderboardCommand(chatId, userIdStr),
            "/wb": () => wbCommand(chatId, userIdStr),
            "/leads": () => leadsCommand(chatId, userId),
            "/sauce": () => sauceCommand(chatId, userId),
            "/file": () => fileCommand(chatId, userId, args),
            "/offer": () => offerCommand(chatId, userId),
            "/howto": () => howtoCommand(chatId, userId),
            "/ctx": () => ctxCommand(chatId, userId),
            "/profile": () => profileCommand(chatId, userId, username),
            "/analytics_pass": () => analyticsPassCommand(chatId, userId, username),
            "/sample": () => sampleCommand(chatId, userId, username),
            "/testdrive": async () => {
                const crews = await getUserCrews(userIdStr);
                if (crews.length === 0) {
                    // General public — show ALL crews for selection
                    const allCrews = await getAllCrews();
                    if (allCrews.length === 0) {
                        await sendComplexMessage(chatId, "🚫 Нет доступных экипажей.", [], { removeKeyboard: true });
                        return;
                    }
                    await supabaseAdmin.from("user_states").upsert({
                        user_id: userIdStr,
                        state: `pending_td_${Date.now()}`,
                        context: { pendingCommand: "/testdrive" },
                        expires_at: pendingExpiryIso(),
                    }, { onConflict: "user_id" });
                    await sendComplexMessage(
                        chatId,
                        "👥 Выберите экипаж для команды /testdrive:",
                        buildCrewSelectionKeyboard(allCrews, false),
                        { keyboardType: "inline" },
                    );
                    return;
                }
                if (crews.length === 1) {
                    // Auto-select single crew
                    await supabaseAdmin.from("user_states").upsert({
                        user_id: userIdStr,
                        state: `crew_selected_${crews[0].slug}`,
                        context: { selectedCrew: crews[0].slug, selectedAt: Date.now() },
                        expires_at: pendingExpiryIso(),
                    }, { onConflict: "user_id" });
                    return testDriveCommand(chatId, userId, username, text);
                }
                // Multiple crews — show selection
                await supabaseAdmin.from("user_states").upsert({
                    user_id: userIdStr,
                    state: `pending_td_${Date.now()}`,
                    context: { pendingCommand: "/testdrive" },
                    expires_at: pendingExpiryIso(),
                }, { onConflict: "user_id" });
                await sendComplexMessage(
                    chatId,
                    "👥 Выберите экипаж для команды /testdrive:",
                    buildCrewSelectionKeyboard(crews),
                    { keyboardType: "inline" },
                );
            },
            "/doc": async () => {
                const crews = await getUserCrews(userIdStr);
                if (crews.length === 0) {
                    // General public — show ALL crews for selection
                    const allCrews = await getAllCrews();
                    if (allCrews.length === 0) {
                        await sendComplexMessage(chatId, "🚫 Нет доступных экипажей.", [], { removeKeyboard: true });
                        return;
                    }
                    await supabaseAdmin.from("user_states").upsert({
                        user_id: userIdStr,
                        state: `pending_doc_${Date.now()}`,
                        context: { pendingCommand: "/doc" },
                        expires_at: pendingExpiryIso(),
                    }, { onConflict: "user_id" });
                    await sendComplexMessage(
                        chatId,
                        "👥 Выберите экипаж для команды /doc:",
                        buildCrewSelectionKeyboard(allCrews, false),
                        { keyboardType: "inline" },
                    );
                    return;
                }
                if (crews.length === 1) {
                    await supabaseAdmin.from("user_states").upsert({
                        user_id: userIdStr,
                        state: `crew_selected_${crews[0].slug}`,
                        context: { selectedCrew: crews[0].slug, selectedAt: Date.now() },
                        expires_at: pendingExpiryIso(),
                    }, { onConflict: "user_id" });
                    const bestPhotoVariant = update.message?.photo?.length
                        ? [update.message.photo[update.message.photo.length - 1]]
                        : [];
                    const documentFiles = update.message?.document ? [update.message.document] : [];
                    return docCommand(chatId, userId, username, text, bestPhotoVariant, documentFiles);
                }
                await supabaseAdmin.from("user_states").upsert({
                    user_id: userIdStr,
                    state: `pending_doc_${Date.now()}`,
                    context: { pendingCommand: "/doc" },
                    expires_at: pendingExpiryIso(),
                }, { onConflict: "user_id" });
                await sendComplexMessage(
                    chatId,
                    "👥 Выберите экипаж для команды /doc:",
                    buildCrewSelectionKeyboard(crews),
                    { keyboardType: "inline" },
                );
            },
            "/codex": () => {
                const bestPhotoVariant = update.message?.photo?.length
                    ? [update.message.photo[update.message.photo.length - 1]]
                    : [];
                const documentFiles = update.message?.document ? [update.message.document] : [];
                return codexCommand(chatId, userIdStr, username, text, bestPhotoVariant, documentFiles);
            },
            "/ekip": async () => {
                const crews = await getUserCrews(userIdStr);
                if (crews.length === 0) {
                    // General public — show ALL crews for selection
                    const allCrews = await getAllCrews();
                    if (allCrews.length === 0) {
                        await sendComplexMessage(chatId, "🚫 Нет доступных экипажей.", [], { removeKeyboard: true });
                        return;
                    }
                    await supabaseAdmin.from("user_states").upsert({
                        user_id: userIdStr,
                        state: `pending_ekip_${Date.now()}`,
                        context: { pendingCommand: "/ekip" },
                        expires_at: pendingExpiryIso(),
                    }, { onConflict: "user_id" });
                    await sendComplexMessage(
                        chatId,
                        "👥 Выберите экипаж для команды /ekip:",
                        buildCrewSelectionKeyboard(allCrews, false),
                        { keyboardType: "inline" },
                    );
                    return;
                }
                if (crews.length === 1) {
                    await supabaseAdmin.from("user_states").upsert({
                        user_id: userIdStr,
                        state: `crew_selected_${crews[0].slug}`,
                        context: { selectedCrew: crews[0].slug, selectedAt: Date.now() },
                        expires_at: pendingExpiryIso(),
                    }, { onConflict: "user_id" });
                    return ekipCommand(chatId, userId, username, text);
                }
                await supabaseAdmin.from("user_states").upsert({
                    user_id: userIdStr,
                    state: `pending_ekip_${Date.now()}`,
                    context: { pendingCommand: "/ekip" },
                    expires_at: pendingExpiryIso(),
                }, { onConflict: "user_id" });
                await sendComplexMessage(
                    chatId,
                    "👥 Выберите экипаж для команды /ekip:",
                    buildCrewSelectionKeyboard(crews),
                    { keyboardType: "inline" },
                );
            },
            "/subrent": async () => {
                const crews = await getUserCrews(userIdStr);
                if (crews.length === 0) {
                    // General public — show ALL crews for selection
                    const allCrews = await getAllCrews();
                    if (allCrews.length === 0) {
                        await sendComplexMessage(chatId, "🚫 Нет доступных экипажей.", [], { removeKeyboard: true });
                        return;
                    }
                    await supabaseAdmin.from("user_states").upsert({
                        user_id: userIdStr,
                        state: `pending_subrent_${Date.now()}`,
                        context: { pendingCommand: "/subrent" },
                        expires_at: pendingExpiryIso(),
                    }, { onConflict: "user_id" });
                    await sendComplexMessage(
                        chatId,
                        "👥 Выберите экипаж для команды /subrent:",
                        buildCrewSelectionKeyboard(allCrews, false),
                        { keyboardType: "inline" },
                    );
                    return;
                }
                if (crews.length === 1) {
                    await supabaseAdmin.from("user_states").upsert({
                        user_id: userIdStr,
                        state: `crew_selected_${crews[0].slug}`,
                        context: { selectedCrew: crews[0].slug, selectedAt: Date.now() },
                        expires_at: pendingExpiryIso(),
                    }, { onConflict: "user_id" });
                    return handleSubrentManualCommand({ userId: userIdStr, userName: username, text, callbackData: undefined, crewId: crews[0].slug });
                }
                await supabaseAdmin.from("user_states").upsert({
                    user_id: userIdStr,
                    state: `pending_subrent_${Date.now()}`,
                    context: { pendingCommand: "/subrent" },
                    expires_at: pendingExpiryIso(),
                }, { onConflict: "user_id" });
                await sendComplexMessage(
                    chatId,
                    "👥 Выберите экипаж для команды /subrent:",
                    buildCrewSelectionKeyboard(crews),
                    { keyboardType: "inline" },
                );
            },
        };

        const commandFunction = commandMap[command]
            || (command.startsWith("/codex@") ? commandMap["/codex"] : undefined)
            || (command.startsWith("/doc@") ? commandMap["/doc"] : undefined)
            || (command.startsWith("/ekip@") ? commandMap["/ekip"] : undefined)
            || (command.startsWith("/subrent@") ? commandMap["/subrent"] : undefined)
            || (command.startsWith("/testdrive@") ? commandMap["/testdrive"] : undefined)
            || (command.startsWith("/payouts@") ? commandMap["/payouts"] : undefined)
            || (command.startsWith("/payout@") ? commandMap["/payout"] : undefined);

        if (commandFunction) {
            logger.info(`[Command Handler] Executing command: ${command}`);
            try {
                await commandFunction();
            } catch (cmdError) {
                logger.error(`[Command Handler] Error executing command ${command}:`, cmdError);
            }
        } else {
            // H1 guard: if this is an unrouted callback_query (button click that
            // wasn't in any whitelist), DON'T feed its data into text handlers —
            // they would silently store the callback_data string as user input
            // and corrupt the flow state. Show "unknown command" instead.
            //
            // 2026-08-19 review: but if the unrouted callback is "cancel",
            // graceful-exit instead of "unknown button". The user clicked
            // "❌ Отменить" — they want out, not a lecture. This catches the
            // case where the flow's state has been cleared (e.g. via expiry
            // or an earlier error) but the user still sees a stale keyboard
            // with the cancel button on it.
            if (update.callback_query) {
                if (text === "cancel" || text === "restart") {
                    // Best-effort state cleanup, then acknowledge.
                    try {
                        await supabaseAdmin.from("user_states").delete().eq("user_id", userIdStr);
                    } catch (e) {
                        logger.warn(`[Command Handler] Failed to clear state on cancel:`, e);
                    }
                    if (text === "restart") {
                        await sendComplexMessage(chatId, "🔄 Начните заново командой /ekip, /doc или /subrent.", [], { removeKeyboard: true });
                    } else {
                        await sendComplexMessage(chatId, "❌ Отменено.", [], { removeKeyboard: true });
                    }
                    return;
                }
                logger.warn(`[Command Handler] Unrouted callback_query: ${text} (user ${userIdStr})`);
                await sendComplexMessage(chatId, "Неизвестная кнопка. Используй /help или /doc.", []);
                return;
            }

            // Check if user is in the verification-editor comment capture mode
            // (task 106): tapped «✍️ Комментарий» → the next plain text message
            // becomes the proposal comment. MUST run before the other text
            // handlers so the comment cannot leak into /doc, /ekip etc.
            const vrfTextHandled = await handleRentalVerifyTextCommand({ userIdStr, chatId, text });
            if (vrfTextHandled) return;

            // Check if user is in /doc flow (awaiting bike selection or schedule)
            const docHandled = await handleDocText(userIdStr, chatId, text);
            if (docHandled) return;

            // Check if user is in /ekip flow (equipment rental)
            const ekipHandled = await handleEkipText(userIdStr, chatId, text);
            if (ekipHandled) return;

            // Check if user is in /testdrive flow
            // NOTE: no supabaseAnon pre-check — handleTestDriveText reads state internally
            // via supabaseAdmin (which bypasses RLS). Safe to call unconditionally.
            const tdHandled = await handleTestDriveText(userIdStr, chatId, text);
            if (tdHandled) return;

            // Check if user is in /subrent flow
            // FIX: Use supabaseAdmin instead of supabaseAnon — user_states may have
            // RLS that blocks anon reads. State is saved with supabaseAdmin (service role),
            // so we must also read with supabaseAdmin to find it reliably.
            // FIX: Check error from maybeSingle() — it returns data:null on error
            // (e.g. PGRST116 = multiple rows due to missing expires_at in old saves).
            // In that case try cleanup + fall-through to handler.
            const { data: subrentState, error: subrentErr } = await supabaseAdmin.from("user_states")
                .select("state")
                .eq("user_id", userIdStr)
                .like("state", "subrent_%")
                .maybeSingle();
            if (subrentErr) {
                logger.warn(`[command-handler] subrent state maybeSingle error (${subrentErr.code}): ${subrentErr.message}`);
                // PGRST116 = multiple rows — likely stale duplicates from missing
                // expires_at in old saveState. Delete all, then route to subrent
                // handler anyway (will start fresh — better than survey handler).
                if (subrentErr.code === "PGRST116") {
                    await supabaseAdmin.from("user_states")
                        .delete()
                        .eq("user_id", userIdStr)
                        .like("state", "subrent_%");
                    // Route to subrent handler — context will be null → fresh start
                    await handleSubrentManualCommand({ userId: userIdStr, userName: username, text, callbackData: undefined, crewId: undefined });
                    return;
                }
                // For other errors, fall through (subrentState is already null)
            }
            if (subrentState) {
                await handleSubrentManualCommand({ userId: userIdStr, userName: username, text, callbackData: undefined, crewId: undefined });
                return;
            }

            const shiftActionMap: { [key: string]: string } = {
                "✅ Начать Смену": "clock_in", "❌ Завершить Смену": "clock_out",
                "🏍️ На Байке": "toggle_ride", "🏢 В Боксе": "toggle_ride",
            };
            if (shiftActionMap[text]) {
                await shiftCommand(chatId, userIdStr, username, shiftActionMap[text]);
                return;
            }

            if (text.startsWith('⛽️') || text.startsWith('🛠️') || text.startsWith('🙏')) {
                await handleSosPaymentChoice(chatId, userIdStr, text); return;
            }
            if (text.startsWith('📸') || text.startsWith('✅') || text.startsWith('🆘') || text.startsWith('棄') || text === '❌ Закрыть') {
                await handleActionChoice(chatId, userIdStr, text); return;
            }
            if (text.startsWith('Set Spread') || text.startsWith('Toggle') || text === 'Done') {
                await rageSettingsCommand(chatId, userId, text); return;
            }
            const ctxKeys = Object.keys(require("./content/subcontexts").subcontexts);
            if (ctxKeys.includes(text)) {
                await handleCtxSelection(chatId, userId, text); return;
            }

            const { data: activeSurvey } = await supabaseAnon.from("user_survey_state").select('user_id').eq('user_id', String(userId)).maybeSingle();
            if (activeSurvey && update.message?.from) {
                await startCommand(chatId, userId, update.message.from, text);
            } else {
                logger.warn(`[Command Handler] Unknown command for user ${userId}. Text: '${text}'`);
                await sendComplexMessage(chatId, "Неизвестная команда. Используй /help.", []);
            }
        }
        return;
    }
    logger.warn("[Command Handler] Received unhandled update type.", { update_id: update.update_id });
}

async function handleApprove(id: string, chatId: number, userId: string, type: string = 'rule') {
  // Простая проверка на admin (расширить по appContext)
  const { data: isAdmin } = await supabaseAnon.from('users').select('role').eq('user_id', userId).single();
  if (isAdmin?.role !== 'admin') {
    await sendComplexMessage(chatId, 'Access denied.', []);
    return;
  }

  const response = await fetch(`/api/rentals/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'confirmed', action: 'approve' }),
  });

  if (response.ok) {
    const { data: rental } = await supabaseAnon.from('rentals').select('*').eq('rental_id', id).single();
    const summaryMd = escapeTelegramMarkdown(`Booking approved! \n**Type:** ${rental.metadata.session_type || type} \n**Time:** ${rental.requested_start_date} - ${rental.requested_end_date}`);
    await sendComplexMessage(rental.user_id, summaryMd, [], { imageQuery: `${type}-confirmed`, parseMode: 'MarkdownV2' });
    if (rental.metadata.rigger_id) await sendComplexMessage(rental.metadata.rigger_id, summaryMd, [], { parseMode: 'MarkdownV2' });
    await sendComplexMessage(chatId, 'Approved.', []);
  } else {
    await sendComplexMessage(chatId, 'Error approving.', []);
  }
}

async function handleDecline(id: string, chatId: number, userId: string, type: string = 'rule') {
  // Admin check аналогично
  const { data: isAdmin } = await supabaseAnon.from('users').select('role').eq('user_id', userId).single();
  if (isAdmin?.role !== 'admin') {
    await sendComplexMessage(chatId, 'Access denied.', []);
    return;
  }

  const response = await fetch(`/api/rentals/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'cancelled', action: 'decline' }),
  });

  if (response.ok) {
    const { data: rental } = await supabaseAnon.from('rentals').select('*').eq('rental_id', id).single();
    const summaryMd = escapeTelegramMarkdown(`Booking declined. \n**Type:** ${rental.metadata.session_type || type} \nRefund initiated.`);
    await sendComplexMessage(rental.user_id, summaryMd, [], { parseMode: 'MarkdownV2' });
    if (rental.metadata.rigger_id) await sendComplexMessage(rental.metadata.rigger_id, summaryMd, [], { parseMode: 'MarkdownV2' });
    await sendComplexMessage(chatId, 'Declined and refunded.', []);
  } else {
    await sendComplexMessage(chatId, 'Error declining.', []);
  }
}

async function handleAccept(id: string, chatId: number, userId: string) {
  // Rigger check: убедиться, что userId == rigger_id
  // Select the full metadata object (not metadata->>rigger_id which
  // returns only { rigger_id: string } and makes rental.metadata undefined).
  const { data: rental } = await supabaseAnon.from('rentals').select('metadata, user_id').eq('rental_id', id).maybeSingle();
  if (!rental) {
    await sendComplexMessage(chatId, 'Аренда не найдена.', []);
    return;
  }
  const metadata = (rental.metadata || {}) as Record<string, any>;
  if (metadata.rigger_id !== userId) {
    await sendComplexMessage(chatId, 'Access denied.', []);
    return;
  }

  const { error } = await supabaseAnon.from('rentals').update({
    metadata: { ...metadata, rigger_confirmed: true }
  }).eq('rental_id', id);

  if (!error) {
    const summaryMd = escapeTelegramMarkdown(`You accepted the booking!`);
    await sendComplexMessage(chatId, summaryMd, [], { parseMode: 'MarkdownV2' });
    // Notify admin/user
    const adminChatId = process.env.ADMIN_CHAT_ID;
    if (adminChatId) {
      await sendComplexMessage(adminChatId, `Rigger accepted ${id}.`, []);
    }
  } else {
    await sendComplexMessage(chatId, 'Error accepting.', []);
  }
}

async function handleRiggerDecline(id: string, chatId: number, userId: string) {
  // Аналогично accept, но decline: notify admin to reassign
  const { data: rental } = await supabaseAnon.from('rentals').select('metadata, user_id').eq('rental_id', id).maybeSingle();
  if (!rental) {
    await sendComplexMessage(chatId, 'Аренда не найдена.', []);
    return;
  }
  const metadata = (rental.metadata || {}) as Record<string, any>;
  if (metadata.rigger_id !== userId) {
    await sendComplexMessage(chatId, 'Access denied.', []);
    return;
  }

  const { error } = await supabaseAnon.from('rentals').update({
    status: 'pending_reassign', // Или cancelled, по логике
    metadata: { ...metadata, rigger_confirmed: false }
  }).eq('rental_id', id);

  if (!error) {
    await sendComplexMessage(chatId, 'Declined.', []);
    // Notify admin
    const adminChatId = process.env.ADMIN_CHAT_ID;
    if (adminChatId) {
      await sendComplexMessage(adminChatId, `Rigger declined ${id}. Reassign?`, [[{ text: '/reassign_' + id }]]);
    }
    // Notify user
    const summaryMd = escapeTelegramMarkdown(`Rigger declined. Admin will reassign.`);
    const renterChatId = rental.user_id;
    if (renterChatId) {
      await sendComplexMessage(renterChatId, summaryMd, [], { parseMode: 'MarkdownV2' });
    }
  } else {
    await sendComplexMessage(chatId, 'Error declining.', []);
  }
}
