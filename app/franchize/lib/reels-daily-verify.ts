// app/franchize/lib/reels-daily-verify.ts
// ─────────────────────────────────────────────────────────────────────────────
// Серверная половина авто-верификации ежедневок REELS LEAGUE (запросы к БД).
// Чистые хелперы (окна МСК, выбор задачи, маркер) — lib/reels-daily.ts.
//
// createCommunityPostAction вызывает autoVerifyReelsDaily ПОСЛЕ вставки поста:
// в теле есть публичная IG-ссылка (metadata.instagram_post уже извлечён
// lib/wall-instagram) → старейшая открытая 'reels_daily' задача АВТОРА в этом
// экипаже уходит в done, в description дописывается маркер с id поста.
//
// Правила (см. подробную шапку lib/reels-daily.ts): максимум ОДНА задача на
// пост; со сроком закрывается только задачей ЕЁ дня (МСК), недатированная —
// любым дневным доказательством; только свой экипаж и свой автор.
// ─────────────────────────────────────────────────────────────────────────────

import { logger } from "@/lib/logger";
import { supabaseAdmin } from "@/lib/supabase-server";
import {
  appendProofMarker,
  mskDayWindowUtc,
  pickDailyTodo,
  REELS_DAILY_CATEGORY,
  type AutoVerifyInput,
  type AutoVerifyResult,
  type ReelsDailyCandidateRow,
} from "@/app/franchize/lib/reels-daily";

/**
 * Авто-верификация ежедневки постом-доказательством. НИКОГДА не бросает.
 * Вызывается из createCommunityPostAction после вставки поста (await —
 * fire-and-forget на Vercel подмораживается после ответа — урок d275c52).
 */
export async function autoVerifyReelsDaily(
  input: AutoVerifyInput,
): Promise<AutoVerifyResult> {
  const { crewId, authorId, postId, igCount } = input;
  const at = input.at ?? new Date();
  if (igCount <= 0) return { closed: null, reason: "no-ig" };
  try {
    const window = mskDayWindowUtc(at);
    const startIso = window.start.toISOString();
    const endIso = window.end.toISOString();
    // Окно (start, end] — ТА ЖЕ граница, что в pickDailyTodo: сев ставит
    // due_date РОВНО на конец суток (= end), gte/lt не увидел бы такую
    // задачу и пост-доказательство не закрыл бы ничего.
    const { data: rows, error } = await supabaseAdmin
      .from("crew_todos")
      .select("id, description, due_date, created_at")
      .eq("crew_id", crewId)
      .eq("assigned_to", authorId)
      .eq("category", REELS_DAILY_CATEGORY)
      .neq("status", "done")
      .or(`due_date.is.null,and(due_date.gt.${startIso},due_date.lte.${endIso})`)
      .order("created_at", { ascending: true, nullsFirst: false })
      .limit(20);
    if (error) {
      logger.warn("[reels-daily] candidates query failed:", error.message);
      return { closed: null, reason: "error" };
    }
    const target = pickDailyTodo((rows ?? []) as ReelsDailyCandidateRow[], window);
    if (!target) return { closed: null, reason: "no-open-todo" };

    // Compare-and-set: two posts can race after reading the same candidate.
    // Postgres re-checks this predicate after a concurrent UPDATE commits, so
    // only the first request can claim an unfinished task and append its proof.
    const { data: claimed, error: updError } = await supabaseAdmin
      .from("crew_todos")
      .update({ status: "done", description: appendProofMarker(target.description, postId, at) })
      .eq("id", target.id)
      .neq("status", "done")
      .select("id")
      .maybeSingle();
    if (updError) {
      logger.warn("[reels-daily] close update failed:", updError.message);
      return { closed: null, reason: "updated-failed" };
    }
    if (!claimed) return { closed: null, reason: "no-open-todo" };

    // completed_at проставит триггер crew_todos_updated_at (борд считает по нему).
    logger.info("[reels-daily] daily auto-verified", { todoId: target.id, postId });
    return { closed: target.id, reason: "closed" };
  } catch (error) {
    logger.warn("[reels-daily] auto-verify crashed (post unaffected)", error);
    return { closed: null, reason: "error" };
  }
}
