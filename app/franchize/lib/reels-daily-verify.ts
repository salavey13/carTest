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
import { telegramDeliver } from "@/lib/telegram-transport";
import { escapeTelegramHtml } from "@/app/franchize/lib/community-wall";
import {
  appendProofMarker,
  mskDayWindowUtc,
  pickDailyTodo,
  resolveReelsDailyLeadershipRecipients,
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
  claimAttempt = 0,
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
    if (!claimed) {
      // Another proof may have claimed the same oldest task after our read.
      // Re-query so this post can claim the next eligible task instead. The seed
      // endpoint caps daily_count at 10, so allow at most 10 total CAS attempts.
      if (claimAttempt < 9) return autoVerifyReelsDaily(input, claimAttempt + 1);
      return { closed: null, reason: "no-open-todo" };
    }

    // completed_at проставит триггер crew_todos_updated_at (борд считает по нему).
    logger.info("[reels-daily] daily auto-verified", { todoId: target.id, postId });
    // Only the compare-and-set winner reaches this block. The author's
    // personal confirmation stays intact; operational leads also get the proof.
    try {
      const [{ data: author }, { data: faculty }] = await Promise.all([
        supabaseAdmin.from("users").select("full_name").eq("user_id", authorId).maybeSingle(),
        supabaseAdmin.from("crews").select("id, slug, name, owner_id").eq("id", crewId).maybeSingle(),
      ]);
      const name = typeof author?.full_name === "string" && author.full_name.trim()
        ? author.full_name.trim()
        : "Автор";

      // A failed personal DM must not suppress the operational notifications.
      try {
        const personal = await telegramDeliver("sendMessage", authorId, {
          text: `✅ <b>Ежедневка выполнена!</b>\\n\\n${escapeTelegramHtml(name)}, публикация с Instagram-ссылкой принята как доказательство.\\n+3 очка в зачёт REELS LEAGUE.\\n\\nПродолжай — следующий шаг уже рядом 🚀`,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        });
        if (!personal.ok) {
          logger.warn("[reels-daily] author completion DM not delivered", {
            todoId: target.id,
            error: personal.error,
          });
        }
      } catch (authorNotifyError) {
        logger.warn("[reels-daily] author completion DM failed (task remains done)", authorNotifyError);
      }

      if (faculty?.id && faculty.slug) {
        const [{ data: parent }, { data: facultyLeads }] = await Promise.all([
          supabaseAdmin.from("crews").select("owner_id").eq("slug", "reels-league").maybeSingle(),
          supabaseAdmin.from("crew_members").select("user_id, role").eq("crew_id", faculty.id)
            .eq("membership_status", "active").in("role", ["owner", "admin", "co_owner"]).not("user_id", "is", null),
        ]);
        const recipients = resolveReelsDailyLeadershipRecipients({
          authorId,
          facultyOwnerId: faculty.owner_id,
          parentOwnerId: parent?.owner_id,
          facultyLeadUserIds: (facultyLeads ?? []).map((lead) => lead.user_id),
        });
        if (recipients.length > 0) {
          const wallUrl = `https://v0-car-test.vercel.app/franchize/${encodeURIComponent(faculty.slug)}/community?post=${encodeURIComponent(postId)}`;
          const message = `🎯 <b>Ежедневка закрыта</b>\\n\\nФакультет: <b>${escapeTelegramHtml(faculty.name || faculty.slug)}</b>\\nУчастник: ${escapeTelegramHtml(name)}\\nНачислено: <b>+3 очка</b>\\n\\n<a href="${wallUrl}">Открыть публикацию</a>`;
          const deliveries = await Promise.allSettled(recipients.map((chatId) =>
            telegramDeliver("sendMessage", chatId, {
              text: message,
              parse_mode: "HTML",
              disable_web_page_preview: true,
            }),
          ));
          const failed = deliveries.filter((delivery) =>
            delivery.status === "rejected" || !delivery.value.ok,
          ).length;
          if (failed) {
            logger.warn("[reels-daily] leadership notification failures", {
              todoId: target.id,
              failed,
              recipients: recipients.length,
            });
          }
        }
      }
    } catch (notifyError) {
      logger.warn("[reels-daily] completion notification failed (task remains done)", notifyError);
    }
    return { closed: target.id, reason: "closed" };
  } catch (error) {
    logger.warn("[reels-daily] auto-verify crashed (post unaffected)", error);
    return { closed: null, reason: "error" };
  }
}
