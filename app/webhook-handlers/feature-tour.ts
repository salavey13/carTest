import type { WebhookHandler } from "./types";
import { sendTelegramMessage } from "../actions";
import { logger } from "@/lib/logger";
import { revalidatePath } from "next/cache";
import { invalidateFranchizeCatalogMemo } from "@/app/franchize/lib/catalog-memo";
import { tourFeatureByKey, TOUR_MENU_FEATURE_KEYS, tourFeatureSupportsCrew } from "@/components/roman-gift/tourFeatures";

// app/webhook-handlers/feature-tour.ts — grants the ⭐ purchase of a BESTSELLER
// tour feature (task165). Payload family: featuretour_<key>_<userId>_<ts>,
// invoice type "feature_tour". Mirrors protocardPurchaseHandler's discipline:
// idempotent (the proxy refuses already-paid invoices), access grant BEFORE
// the invoice status flip (worst case: a re-run re-grants the same flag),
// user + admin notifications, honest error messages.

type PurchaseReceipt = {
  status: "active";
  price: string;
  transaction_id: string;
  purchased_at: string;
  feature_key: string;
  feature_title: string;
  crew_slug: string | null;
  applied: boolean;
};

export const featureTourHandler: WebhookHandler = {
  canHandle: (invoice, payload) =>
    invoice.type === "feature_tour" ||
    (typeof payload === "string" && payload.startsWith("featuretour_")),

  handle: async (invoice, userId, userData, totalAmountXTR, supabase, telegramToken, adminChatId, baseUrl) => {
    const featureKey = invoice.subscription_id;
    if (!featureKey || !TOUR_MENU_FEATURE_KEYS.has(featureKey)) {
      logger.error(`[FeatureTourHandler] Unknown feature key in invoice ${invoice.id}: ${featureKey}`);
      await sendTelegramMessage(
        telegramToken,
        `🚨 feature_tour: оплаченный инвойс ${invoice.id} указывает на неизвестную фичу «${featureKey}» (${totalAmountXTR} XTR от ${userId}) — разберись вручную.`,
        [],
        undefined,
        adminChatId,
      );
      return;
    }
    const feature = tourFeatureByKey(featureKey)!;
    // Configurator used to be sold before it became a VIP BIKE-included
    // feature. Honour already-created paid invoices, but never create new
    // Stars CTAs for it (purchaseTourFeatureAction now rejects price 0).
    const legacyPaidConfigurator = featureKey === "configurator" && Number(invoice.amount) > 0;
    if (feature.priceStars <= 0 && !legacyPaidConfigurator) {
      logger.error(`[FeatureTourHandler] Free feature invoice rejected: ${invoice.id} / ${featureKey}`);
      return;
    }

    try {
      // 1. Resolve the payer's crew NOW (they may have created/joined since
      //    the invoice was issued — the owner check must be payment-time).
      const { data: crewRow } = await supabase
        .from("crews")
        .select("id, slug")
        .eq("owner_id", userId)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      const crew = crewRow ? { id: crewRow.id as string, slug: crewRow.slug as string } : null;
      let appliedCrew: { id: string; slug: string } | null = null;

      // 2. Personal receipt (the hotvibes-style access record) — MERGE, the
      //    users.metadata carries unrelated config (cyberFitness, behavior…).
      const receipt: PurchaseReceipt = {
        status: "active",
        price: `${totalAmountXTR} XTR`,
        transaction_id: invoice.id,
        purchased_at: new Date().toISOString(),
        feature_key: featureKey,
        feature_title: feature.title,
        // Persist the receipt as unapplied first. It becomes applied only
        // after the crew flag write succeeds.
        crew_slug: null,
        applied: false,
      };
      const { data: userRow, error: userReadError } = await supabase
        .from("users")
        .select("metadata")
        .eq("user_id", userId)
        .maybeSingle();
      if (userReadError || !userRow) {
        logger.error(`[FeatureTourHandler] Failed to read user metadata for ${userId}:`, userReadError);
        await sendTelegramMessage(
          telegramToken,
          `⚠️ Оплата ${totalAmountXTR} XTR получена, но профиль не удалось прочитать. Поддержка уведомлена — не оплачивайте повторно.`,
          [],
          undefined,
          userId,
        );
        await sendTelegramMessage(
          telegramToken,
          `🚨 [XTR·tour] Не удалось прочитать users.metadata для чека ${invoice.id}; активация остановлена.`,
          [],
          undefined,
          adminChatId,
        );
        return;
      }
      const userMeta = (userRow.metadata || {}) as Record<string, unknown>;
      const purchases = { ...((userMeta.feature_tour_purchases || {}) as Record<string, PurchaseReceipt>), [featureKey]: receipt };
      const { data: savedUser, error: userUpdateError } = await supabase
        .from("users")
        .update({ metadata: { ...userMeta, feature_tour_purchases: purchases } })
        .eq("user_id", userId)
        .select("user_id")
        .maybeSingle();
      if (userUpdateError || !savedUser) {
        logger.error(`[FeatureTourHandler] Failed to write purchase receipt for ${userId}:`, userUpdateError);
        await sendTelegramMessage(
          telegramToken,
          `⚠️ Оплата ${totalAmountXTR} XTR получена, но чек «${feature.title}» не удалось сохранить. Поддержка уведомлена — не оплачивайте повторно.`,
          [],
          undefined,
          userId,
        );
        await sendTelegramMessage(
          telegramToken,
          `🚨 [XTR·tour] Не удалось сохранить чек ${invoice.id} для ${userId}; активация остановлена до ручной сверки.`,
          [],
          undefined,
          adminChatId,
        );
        return;
      }

      // 3. The REAL item: paid activation for the payer's own crew.
      if (crew && tourFeatureSupportsCrew(featureKey, crew.slug)) {
        const { data: freshCrew, error: crewReadError } = await supabase
          .from("crews")
          .select("metadata")
          .eq("id", crew.id)
          .maybeSingle();
        if (crewReadError || !freshCrew) {
          logger.error(`[FeatureTourHandler] Failed to read crew metadata for ${crew.slug}:`, crewReadError);
          await sendTelegramMessage(
            telegramToken,
            `⚠️ Оплата прошла, чек сохранён, но экипаж ${crew.slug} не удалось прочитать. Поддержка уведомлена — не оплачивайте повторно.`,
            [],
            undefined,
            userId,
          );
          await sendTelegramMessage(
            telegramToken,
            `🚨 [XTR·tour] Чек ${invoice.id} сохранён, но не удалось прочитать crews.metadata для ${crew.slug}.`,
            [],
            undefined,
            adminChatId,
          );
          return;
        }
        const crewMeta = (freshCrew.metadata || {}) as Record<string, unknown>;
        const flags = { ...((crewMeta.feature_tour || {}) as Record<string, unknown>), [featureKey]: true };
        const { data: updatedCrew, error: crewUpdateError } = await supabase
          .from("crews")
          .update({ metadata: { ...crewMeta, feature_tour: flags } })
          .eq("id", crew.id)
          .select("id")
          .maybeSingle();
        if (crewUpdateError || !updatedCrew) {
          logger.error(`[FeatureTourHandler] Failed to activate ${featureKey} for crew ${crew.slug}:`, crewUpdateError);
          await sendTelegramMessage(
            telegramToken,
            `⚠️ Оплата прошла (${totalAmountXTR} XTR, ${feature.title}), но активация для экипажа ${crew.slug} не записалась. Чек сохранён — поддержка уведомлена, не оплачивайте повторно.`,
            [],
            undefined,
            userId,
          );
          await sendTelegramMessage(
            telegramToken,
            `🚨 [XTR·tour] Чек ${invoice.id} сохранён, но флаг ${featureKey} не включился для ${crew.slug}; требуется ручная активация.`,
            [],
            undefined,
            adminChatId,
          );
          return;
        }
        appliedCrew = crew;
        invalidateFranchizeCatalogMemo(crew.slug);
        revalidatePath(`/franchize/${crew.slug}`, "layout");
      }

      // Mark the personal receipt applied only after the crew flag is live.
      if (appliedCrew) {
        const { data: latestUser, error: latestUserReadError } = await supabase
          .from("users")
          .select("metadata")
          .eq("user_id", userId)
          .maybeSingle();
        if (latestUserReadError || !latestUser) {
          logger.error(`[FeatureTourHandler] Failed to read receipt metadata for ${userId}:`, latestUserReadError);
          await sendTelegramMessage(
            telegramToken,
            `⚠️ Фича «${feature.title}» уже включена для ${appliedCrew.slug}, но статус чека не синхронизировался. Поддержка уведомлена.`,
            [],
            undefined,
            userId,
          );
          await sendTelegramMessage(
            telegramToken,
            `🚨 [XTR·tour] Флаг ${featureKey} включён для ${appliedCrew.slug}, но не удалось прочитать чек ${invoice.id}.`,
            [],
            undefined,
            adminChatId,
          );
        } else {
          const latestMeta = (latestUser.metadata || {}) as Record<string, unknown>;
          const latestPurchases = (latestMeta.feature_tour_purchases || {}) as Record<string, PurchaseReceipt>;
          const { data: updatedUser, error: applyReceiptError } = await supabase
            .from("users")
            .update({
              metadata: {
                ...latestMeta,
                feature_tour_purchases: {
                  ...latestPurchases,
                  [featureKey]: { ...(latestPurchases[featureKey] || receipt), applied: true, crew_slug: appliedCrew.slug },
                },
              },
            })
            .eq("user_id", userId)
            .select("user_id")
            .maybeSingle();
          if (applyReceiptError || !updatedUser) {
            logger.error(`[FeatureTourHandler] Failed to mark receipt applied for ${userId}:`, applyReceiptError);
            await sendTelegramMessage(
              telegramToken,
              `⚠️ Фича «${feature.title}» уже включена для ${appliedCrew.slug}, но статус чека не обновился. Поддержка уведомлена.`,
              [],
              undefined,
              userId,
            );
            await sendTelegramMessage(
              telegramToken,
              `🚨 [XTR·tour] Флаг ${featureKey} включён для ${appliedCrew.slug}, но чек ${invoice.id} не помечен applied.`,
              [],
              undefined,
              adminChatId,
            );
          }
        }
      }

      // 4. Invoice → paid (grant already landed).
      await supabase
        .from("invoices")
        .update({ status: "paid", updated_at: new Date().toISOString() })
        .eq("id", invoice.id)
        .neq("status", "paid");

      // 5. Notifications.
      const featureLink = `${baseUrl}${feature.href}`;
      const userMessage = appliedCrew
        ? `⭐ Оплачено: «${feature.title}» (${totalAmountXTR} XTR). Фича включена для экипажа ${appliedCrew.slug} — уже работает.\nСтраница фичи: ${featureLink}`
        : `⭐ Оплачено: «${feature.title}» (${totalAmountXTR} XTR). Чек сохранён как ваучер: применить его можно к совместимому экипажу.\nСтраница фичи: ${featureLink}`;
      await sendTelegramMessage(telegramToken, userMessage, [], undefined, userId);
      await sendTelegramMessage(
        telegramToken,
        `🔔 [XTR·tour] ${userData?.username || userId} (${userId}) оплатил «${feature.title}» за ${totalAmountXTR} XTR${appliedCrew ? ` → активировано для ${appliedCrew.slug}` : " → ваучер (ожидает совместимый экипаж)"}. Инвойс: ${invoice.id}.`,
        [],
        undefined,
        adminChatId,
      );
    } catch (error) {
      logger.error(`[FeatureTourHandler] Critical error for invoice ${invoice.id}:`, error);
      await sendTelegramMessage(
        telegramToken,
        `🚨 КРИТИЧЕСКАЯ ОШИБКА обработки feature_tour платежа! Invoice: ${invoice.id}, User: ${userId}. Ошибка: ${error instanceof Error ? error.message : String(error)}`,
        [],
        undefined,
        adminChatId,
      );
    }
  },
};
