// /app/api/validate-telegram-auth/route.ts
import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/logger";
import { computeTelegramWebAppHash, isTelegramInitDataFresh } from "@/lib/telegram-webapp-auth";
import { isTrustedTelegramBypassDeployment } from "@/lib/telegram-bypass-context";
import {
  createTelegramActorCookieValue,
  TELEGRAM_ACTOR_COOKIE,
  TELEGRAM_ACTOR_COOKIE_MAX_AGE_SECONDS,
} from "@/lib/telegram-actor-cookie";
import { fetchUserData, createOrUpdateUser } from "@/lib/supabase-server";
import type { Database } from "@/types/database.types";

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const BYPASS_VALIDATION_ENV =
  process.env.TEMP_BYPASS_TG_AUTH_VALIDATION === "true";
if (BYPASS_VALIDATION_ENV) {
  logger.warn(
    "API_VALIDATE_INIT: TEMP_BYPASS_TG_AUTH_VALIDATION is TRUE, but bypass will only activate for trusted preview deployment metadata.",
  );
}

async function validateTelegramHash(
  initDataString: string,
  bypassValidation: boolean,
): Promise<{ isValid: boolean; user?: any; error?: string }> {
  if (!BOT_TOKEN) {
    logger.error("API_VALIDATE_HASH_FN_ERROR: TELEGRAM_BOT_TOKEN is not set.");
    return { isValid: false, error: "Bot token not configured on server." };
  }

  const params = new URLSearchParams(initDataString);

  try {
    const validation = await computeTelegramWebAppHash(
      initDataString,
      BOT_TOKEN,
    );
    const hashFromClient = validation.hashFromClient;
    const isStrictlyValid = validation.isValid;

    if (!hashFromClient) {
      logger.warn("[API_VALIDATE_HASH_FN_WARN] Hash missing in initData.");
      return {
        isValid: false,
        error: validation.error || "Hash not found in initData.",
      };
    }

    if (bypassValidation) {
      if (!isStrictlyValid) {
        logger.warn(
          "[API_VALIDATE_HASH_FN_WARN] Hash mismatch detected during trusted bypass.",
        );
      }
      logger.warn(
        "[API_VALIDATE_HASH_FN_INFO] BYPASS ACTIVE: Proceeding anyway.",
      );
      const userParam = params.get("user");
      if (userParam) {
        try {
          const user = JSON.parse(userParam);
          return { isValid: true, user };
        } catch (e) {
          logger.error(
            "[API_VALIDATE_HASH_FN_ERROR] (Bypass Mode) Failed to parse user:",
            e,
          );
          return {
            isValid: true,
            error: "Bypassed hash, but user parse failed.",
          };
        }
      }
      return { isValid: true };
    }

    if (isStrictlyValid) {
      const userParam = params.get("user");
      if (userParam) {
        try {
          const user = JSON.parse(userParam);
          return { isValid: true, user };
        } catch (e) {
          logger.error(
            "[API_VALIDATE_HASH_FN_ERROR] Hash valid, but user parse failed:",
            e,
          );
          return { isValid: true, error: "Hash valid, user parse failed." };
        }
      }
      return { isValid: true };
    }

    logger.error("[API_VALIDATE_HASH_FN_ERROR] Hash mismatch.");
    return {
      isValid: false,
      error: "Hash mismatch (strict check failed).",
    };
  } catch (e: any) {
    logger.error(
      "[API_VALIDATE_HASH_FN_ERROR] Crypto failure:",
      e.message,
      e.stack,
    );
    return { isValid: false, error: `Crypto error: ${e.message}` };
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { initData } = body;

    if (typeof initData !== "string" || !initData) {
      logger.warn(
        "[API_VALIDATE_POST_WARN] Invalid input. initData must be non-empty string.",
      );
      return NextResponse.json(
        { isValid: false, error: "initData must be a non-empty string." },
        { status: 400 },
      );
    }

    if (!BOT_TOKEN) {
      logger.error("[API_VALIDATE_POST_ERROR] TELEGRAM_BOT_TOKEN missing.");
      return NextResponse.json(
        { isValid: false, error: "Server bot token misconfigured." },
        { status: 500 },
      );
    }

    const bypassValidation =
      BYPASS_VALIDATION_ENV && isTrustedTelegramBypassDeployment();

    if (BYPASS_VALIDATION_ENV && !bypassValidation) {
      logger.warn(
        "[API_VALIDATE_POST_WARN] TEMP bypass requested but denied because server deployment metadata is not an allowed preview host.",
      );
    }

    const result = await validateTelegramHash(initData, bypassValidation);

    // A valid HMAC alone does not prevent replay: Telegram initData is signed
    // when the Mini App opens and can be captured. Never mint a fresh six-hour
    // actor cookie from stale or missing auth_date. Keep the trusted preview
    // bypass behavior isolated to its existing deployment-only guard.
    if (result.isValid && !isTelegramInitDataFresh(initData)) {
      logger.warn("[API_VALIDATE_POST_WARN] Telegram initData rejected because auth_date is stale or missing (including trusted preview bypass).");
      return NextResponse.json(
        { isValid: false, error: "Telegram session expired. Reopen the Mini App and try again." },
        { status: 401 },
      );
    }

    // ── AUTH IN ONE ROUNDTRIP (2026-09-22 routing speed fix) ──
    // The client used to chain validate → fetchDbUserAction → (maybe)
    // upsertTelegramUserAction — 2–3 sequential roundtrips BEFORE any
    // startapp deep link behind the auth gate could route. We already know
    // the validated tg user here, so resolve (and lazily sync) the
    // users-table row in THIS request and hand it back. The hook falls back
    // to the legacy server actions when dbUser is null (DB hiccup / bypass
    // without user payload) — semantics unchanged, just fewer roundtrips.
    let dbUser: Database["public"]["Tables"]["users"]["Row"] | null = null;
    const validatedId = result.user?.id;
    if (result.isValid && validatedId != null && !bypassValidation) {
      const userId = String(validatedId);
      const username = result.user.username || null;
      const fullName = `${result.user.first_name || ""} ${result.user.last_name || ""}`.trim() || null;
      const avatarUrl = result.user.photo_url || null;
      const languageCode = result.user.language_code || null;
      try {
        const existing = await fetchUserData(userId);
        const syncPayload = {
          username: username || undefined,
          first_name: fullName || undefined,
          last_name: "", // legacy upsert contract: full name is pre-concatenated
          photo_url: avatarUrl || undefined,
          language_code: languageCode || undefined,
        };
        const changed =
          !existing ||
          existing.username !== username ||
          existing.full_name !== fullName ||
          existing.avatar_url !== avatarUrl ||
          existing.language_code !== languageCode;
        dbUser = changed ? await createOrUpdateUser(userId, syncPayload) : existing;
      } catch (dbError) {
        // Non-fatal: the client falls back to fetchDbUserAction/upsert actions.
        logger.warn("[API_VALIDATE_POST_WARN] inline dbUser resolve failed:", dbError);
      }
    }

    const status = bypassValidation ? 200 : result.isValid ? 200 : 401;
    const response = NextResponse.json({ ...result, dbUser }, { status });
    const userId = result.user?.id;
    const actorCookie =
      result.isValid &&
      !bypassValidation &&
      (typeof userId === "number" || typeof userId === "string")
        ? createTelegramActorCookieValue(String(userId))
        : null;

    if (actorCookie) {
      // TELEGRAM WEB (desktop) FIX: the Mini App runs inside a web.telegram.org
      // IFRAME, making every request to this origin third-party. A SameSite=Lax
      // cookie is NOT attached to cross-site subrequests, so server actions
      // (getFranchizeLeads & co) saw "no cookie" → "Не авторизован" → the leads
      // page stayed empty on PC while working fine in the mobile apps (native
      // WebView = first-party context). SameSite=None (+Secure in prod) is the
      // standard Mini App setting; on localhost/dev we keep Lax because
      // browsers reject Secure-less SameSite=None over plain http.
      const isProd = process.env.NODE_ENV === "production";
      response.cookies.set(TELEGRAM_ACTOR_COOKIE, actorCookie, {
        httpOnly: true,
        sameSite: isProd ? "none" : "lax",
        secure: isProd,
        path: "/",
        maxAge: TELEGRAM_ACTOR_COOKIE_MAX_AGE_SECONDS,
      });
    } else {
      response.cookies.delete(TELEGRAM_ACTOR_COOKIE);
    }

    return response;
  } catch (e: any) {
    logger.error(
      "[API_VALIDATE_POST_ERROR] JSON parsing or logic error:",
      e.message,
      e.stack,
    );
    return NextResponse.json(
      { isValid: false, error: `Server error: ${e.message}` },
      { status: 500 },
    );
  }
}
