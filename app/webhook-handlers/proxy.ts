import type { WebhookHandler } from "./types";
import { subscriptionHandler } from "./subscription";
import { carRentalHandler } from "./car-rental"; 
import { supportHandler } from "./support";
import { donationHandler } from "./donation";
import { scriptAccessHandler } from "./script-access";
import { inventoryScriptAccessHandler } from "./inventory-script-access";
import { selfDevBoostHandler } from "./selfdev-boost";
import { disableDummyModeHandler } from "./disable-dummy-mode";
import { protocardPurchaseHandler } from "./protocard-purchase-handler";
import { featureTourHandler } from "./feature-tour";
import { wbReferralServiceHandler } from "./wb-referral-service";
import { qrMerchantHandler } from "./qr-merchant";
import { bountyHandler } from "./bounty";
import { franchizeOrderHandler } from "./franchize-order";

import { logger } from "@/lib/logger";
import { getBaseUrl } from "@/lib/utils";

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN!; 
const ADMIN_CHAT_ID = process.env.ADMIN_CHAT_ID!;

// Register all handlers here
const handlers: WebhookHandler[] = [
  wbReferralServiceHandler,
  qrMerchantHandler,
  bountyHandler,
  franchizeOrderHandler,
  subscriptionHandler,
  carRentalHandler, 
  supportHandler,
  donationHandler,
  scriptAccessHandler,
  inventoryScriptAccessHandler,
  selfDevBoostHandler,
  disableDummyModeHandler,
  protocardPurchaseHandler, 
  featureTourHandler,
];

export async function handleWebhookProxy(update: any) {
  // Dynamic imports to avoid circular deps in some edge cases, good practice for heavy handlers
  const { supabaseAdmin } = await import("@/hooks/supabase");
  const { sendTelegramMessage } = await import("../actions"); 

  logger.log("Webhook Proxy: Received update", { update_id: update.update_id, type: Object.keys(update).join(',') });

  // 1. Handle Pre-Checkout (Validation before payment)
  if (update.pre_checkout_query) {
    const query = update.pre_checkout_query;
    logger.log("Webhook Proxy: Handling pre_checkout_query", query.id);
    let ok = true;
    let errorMessage: string | undefined;
    const payload = query.invoice_payload;
    if (typeof payload === "string" && payload.startsWith("featuretour_")) {
      try {
        const { data: invoice, error } = await supabaseAdmin
          .from("invoices")
          .select("*")
          .eq("id", payload)
          .maybeSingle();
        const payerId = String(query.from?.id ?? "");
        const expectedStars = Number(invoice?.amount);
        const valid =
          !error &&
          invoice &&
          invoice.type === "feature_tour" &&
          invoice.status === "pending" &&
          String(invoice.user_id ?? "") === payerId &&
          String(invoice.currency ?? "").toUpperCase() === "XTR" &&
          String(query.currency ?? "").toUpperCase() === "XTR" &&
          Number.isSafeInteger(expectedStars) &&
          expectedStars === query.total_amount;
        if (!valid) {
          ok = false;
          errorMessage = "Счёт не прошёл проверку. Запросите новый счёт в фича-туре.";
          logger.warn("Webhook Proxy: Rejected invalid feature-tour pre-checkout", {
            payload,
            payerId,
            invoiceFound: Boolean(invoice),
            invoiceError: error?.message,
          });
        }
      } catch (error) {
        ok = false;
        errorMessage = "Не удалось проверить счёт. Попробуйте запросить новый.";
        logger.error("Webhook Proxy: Feature-tour pre-checkout validation failed:", error);
      }
    }
    try {
      await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/answerPreCheckoutQuery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pre_checkout_query_id: query.id,
          ok,
          ...(ok ? {} : { error_message: errorMessage }),
        }),
      });
      logger.log("Webhook Proxy: Answered pre_checkout_query", { id: query.id, ok });
    } catch (error) {
      logger.error("Webhook Proxy: Failed to answer pre_checkout_query:", error);
    }
    return;
  }

  // 2. Handle Successful Payment (The Money Shot)
  if (update.message?.successful_payment) {
    const payment = update.message.successful_payment;
    const userId = update.message.chat.id.toString(); 
    const { invoice_payload, total_amount: totalAmountInStars } = payment; 
    
    logger.info(`Webhook Proxy: 💰 PAYMENT RECEIVED. Payload: ${invoice_payload}, Amount: ${totalAmountInStars} XTR, User: ${userId}`);

    try {
      // A. Verify Invoice in DB
      const { data: invoice, error: invoiceError } = await supabaseAdmin
        .from("invoices")
        .select("*") 
        .eq("id", invoice_payload)
        .maybeSingle(); 

      if (invoiceError) throw new Error(`Invoice DB fetch error: ${invoiceError.message}`);

      if (!invoice) {
        logger.error(`Webhook Proxy: 🛑 Invoice NOT FOUND for payload: ${invoice_payload}`);
        await sendTelegramMessage(
          `🚨 ALARM: Оплата ${totalAmountInStars} XTR без инвойса в БД! Payload: ${invoice_payload}, User: ${userId}`,
          [], undefined, ADMIN_CHAT_ID 
        );
        throw new Error(`Invoice not found: ${invoice_payload}`);
      }

      if (invoice.status === 'paid') {
        logger.warn(`Webhook Proxy: ⚠️ Invoice ${invoice_payload} already processed. Idempotency check triggered.`);
        return; 
      }

      // Feature-tour activations are paid entitlements. Bind the Telegram
      // successful_payment to the exact pending invoice before any handler
      // can grant access: forwarded invoices, stale payloads or mismatched
      // invoice rows must never activate a feature for the wrong account.
      const isFeatureTourInvoice =
        invoice.type === "feature_tour" ||
        (typeof invoice_payload === "string" && invoice_payload.startsWith("featuretour_"));
      if (isFeatureTourInvoice) {
        const paymentMismatches: string[] = [];
        if (String(invoice.user_id ?? "") !== userId) {
          paymentMismatches.push(`payer ${userId} != invoice owner ${String(invoice.user_id ?? "missing")}`);
        }
        if (
          String(invoice.currency ?? "").toUpperCase() !== "XTR" ||
          String(payment.currency ?? "").toUpperCase() !== "XTR"
        ) {
          paymentMismatches.push(`currency invoice=${String(invoice.currency ?? "missing")} payment=${String(payment.currency ?? "missing")}`);
        }
        const expectedStars = Number(invoice.amount);
        if (!Number.isSafeInteger(expectedStars) || expectedStars !== totalAmountInStars) {
          paymentMismatches.push(`amount invoice=${String(invoice.amount ?? "missing")} payment=${totalAmountInStars}`);
        }

        if (paymentMismatches.length > 0) {
          const invoiceMetadata =
            invoice.metadata && typeof invoice.metadata === "object" && !Array.isArray(invoice.metadata)
              ? invoice.metadata
              : {};
          const review = {
            reason: paymentMismatches,
            payer_user_id: userId,
            invoice_user_id: invoice.user_id ?? null,
            expected_amount: invoice.amount ?? null,
            received_amount: totalAmountInStars,
            expected_currency: invoice.currency ?? null,
            received_currency: payment.currency ?? null,
            reviewed_at: new Date().toISOString(),
          };
          // Payment really happened, so stop automatic retries; leave a
          // durable review marker and notify both sides for manual resolution.
          const { error: reviewWriteError } = await supabaseAdmin
            .from("invoices")
            .update({
              status: "paid",
              updated_at: new Date().toISOString(),
              metadata: { ...invoiceMetadata, feature_tour_payment_review: review },
            })
            .eq("id", invoice_payload)
            .neq("status", "paid");
          if (reviewWriteError) {
            logger.error("Webhook Proxy: failed to persist feature-tour payment review", reviewWriteError);
          }

          logger.error("Webhook Proxy: feature-tour payment mismatch; activation withheld", {
            invoice_payload,
            review,
          });
          await sendTelegramMessage(
            `⚠️ Платёж за фичу получен, но автоматическая активация остановлена из-за несовпадения данных счёта. Не оплачивайте повторно — поддержка проверит платёж.`,
            [],
            undefined,
            userId,
          );
          await sendTelegramMessage(
            `🚨 [XTR·tour] Платёж требует ручной сверки. Инвойс: ${invoice_payload}. ${paymentMismatches.join("; ")}`,
            [],
            undefined,
            ADMIN_CHAT_ID,
          );
          return;
        }
      }

      // Feature-tour payments need an atomic claim. The earlier read-only
      // "already paid" check is not sufficient: Telegram may redeliver the same
      // successful_payment concurrently, allowing two handlers to grant/write
      // the same entitlement before either marks the invoice paid. Claim only
      // pending feature-tour invoices with a conditional UPDATE; the handler
      // moves processing → paid after the receipt/activation writes complete.
      // Other invoice families retain their existing lifecycle.
      if (isFeatureTourInvoice) {
        const { data: claimedInvoice, error: claimError } = await supabaseAdmin
          .from("invoices")
          .update({ status: "processing", updated_at: new Date().toISOString() })
          .eq("id", invoice_payload)
          .eq("status", "pending")
          .select("id")
          .maybeSingle();

        if (claimError) {
          throw new Error(`Feature-tour invoice claim failed: ${claimError.message}`);
        }
        let activeClaim = claimedInvoice;
        if (!activeClaim) {
          // Recover a worker that crashed after claiming but before marking
          // the invoice paid. A fresh processing lease is never stolen, so
          // simultaneous Telegram retries still have a single handler.
          const staleBefore = new Date(Date.now() - 10 * 60 * 1000).toISOString();
          const { data: recoveredClaim, error: recoveryError } = await supabaseAdmin
            .from("invoices")
            .update({ status: "processing", updated_at: new Date().toISOString() })
            .eq("id", invoice_payload)
            .eq("status", "processing")
            .lt("updated_at", staleBefore)
            .select("id")
            .maybeSingle();

          if (recoveryError) {
            throw new Error(`Feature-tour invoice recovery failed: ${recoveryError.message}`);
          }
          activeClaim = recoveredClaim;
        }
        if (!activeClaim) {
          logger.warn("Webhook Proxy: feature-tour invoice already claimed or processed", {
            invoice_payload,
            status: invoice.status,
          });
          return;
        }
      }

      // B. Fetch User Data
      const { data: userData, error: userError } = await supabaseAdmin
        .from("users")
        .select("*") 
        .eq("user_id", userId)
        .single(); 

      if (userError && userError.code !== 'PGRST116') { 
         logger.error(`Webhook Proxy: User DB error for ${userId}:`, userError);
      }

      // C. Find & Execute Handler
      const handler = handlers.find(h => h.canHandle(invoice, invoice_payload));

      if (handler) {
        logger.info(`Webhook Proxy: 🟢 Delegating to handler for type: ${invoice.type}`);
        const baseUrl = getBaseUrl(); 
        
        await handler.handle(
          invoice,
          userId,
          userData || { user_id: userId, metadata: {}, username: `tg_user_${userId}` }, // Fallback user obj
          totalAmountInStars, 
          supabaseAdmin,
          TELEGRAM_BOT_TOKEN, 
          ADMIN_CHAT_ID,
          baseUrl
        );
        
        logger.info(`Webhook Proxy: ✅ Handler finished for ${invoice_payload}`);
      } else {
        logger.warn(`Webhook Proxy: 🔴 No handler matched for type: ${invoice.type}`);
        await sendTelegramMessage( 
          `⚠️ UNHANDLED PAYMENT! Type: ${invoice.type}, Payload: ${invoice_payload}, Amount: ${totalAmountInStars}`,
          [], undefined, ADMIN_CHAT_ID
        );
      }

    } catch (error) {
      logger.error("Webhook Proxy: 🔥 FATAL ERROR processing payment:", error);
      await sendTelegramMessage( 
        `🚨 CRITICAL PAYMENT ERROR! Payload: ${invoice_payload}. Error: ${error instanceof Error ? error.message : String(error)}`,
        [], undefined, ADMIN_CHAT_ID
      );
    }
  } else {
    // Debug log for other updates (messages, etc) - can be noisy
    // logger.debug("Webhook Proxy: Ignoring non-payment update.");
  }
}
