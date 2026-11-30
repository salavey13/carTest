// /app/franchize/server-actions/get-crew-vehicles.ts
"use server";

import { createClient } from "@supabase/supabase-js";
import { logger } from "@/lib/logger";
import { resolveServerActorUserId } from "@/app/franchize/server-actions/shared/auth-helpers";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

/**
 * Fetch all vehicles belonging to a crew by its slug.
 * Used by the admin page to show the correct fleet per crew.
 *
 * 2026-08-19 review: use .maybeSingle() instead of .single() so we
 * gracefully handle the (impossible-by-constraint but defensively
 * possible) case of duplicate slugs. .single() would throw and the
 * admin page would silently fall back to getEditableVehiclesForUser
 * (showing only the user's personally-owned cars).
 */
export async function getCrewVehicles(
  crewSlug: string,
  claimedActorUserId?: string,
  initData?: string,
): Promise<{ success: boolean; data?: any[]; error?: string }> {
  try {
    const actorUserId = await resolveServerActorUserId({ claimedActorUserId, initData });
    if (!actorUserId) {
      return { success: false, error: "Не удалось подтвердить аккаунт. Откройте приложение из Telegram и повторите." };
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

    // Resolve crew and verify admin-level access before using the service role.
    const { data: crew, error: crewError } = await supabase
      .from("crews")
      .select("id, owner_id")
      .eq("slug", crewSlug)
      .maybeSingle();

    if (crewError) {
      logger.error("Error resolving crew by slug:", crewError);
      return { success: false, error: `Ошибка поиска экипажа: ${crewError.message}` };
    }

    if (!crew) {
      return { success: false, error: "Экипаж не найден" };
    }

    const [{ data: user }, { data: membership }] = await Promise.all([
      supabase.from("users").select("role, status, metadata").eq("user_id", actorUserId).maybeSingle(),
      supabase.from("crew_members").select("role, membership_status")
        .eq("crew_id", crew.id).eq("user_id", actorUserId).maybeSingle(),
    ]);
    const userMetadata = (user?.metadata ?? {}) as Record<string, unknown>;
    const isPlatformAdmin = user?.status === "admin"
      || user?.role === "admin"
      || user?.role === "vprAdmin"
      || userMetadata.role === "admin"
      || userMetadata.status === "admin";
    const isCrewAdmin = crew.owner_id === actorUserId
      || (membership?.membership_status === "active"
        && ["owner", "admin", "co_owner"].includes(membership.role || ""));
    if (!isPlatformAdmin && !isCrewAdmin) {
      return { success: false, error: "Недостаточно прав для просмотра парка экипажа." };
    }

    const { data, error } = await supabase
      .from("cars")
      .select("*")
      .eq("crew_id", crew.id);

    if (error) {
      logger.error("Error fetching crew vehicles:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data: data || [] };
  } catch (error) {
    logger.error("getCrewVehicles error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Внутренняя ошибка",
    };
  }
}
