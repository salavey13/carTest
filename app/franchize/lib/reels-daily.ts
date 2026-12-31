// app/franchize/lib/reels-daily.ts
// ─────────────────────────────────────────────────────────────────────────────
// Ежедневки REELS LEAGUE: автосев + авто-верификация (reels league, 2026-12-18).
//
// Контракт лиги (спека очков — scripts/reels_league_leaderboard.py):
//   +3 очка = crew_todos, category='reels_daily', done СЕГОДНЯ (completed_at).
// Две половины конвейера живут здесь:
//
//   1. СЕВ ПО ЗАПРОСУ — app/api/cron/reels-daily-seed (ручной fallback) или
//      league_ops.py seed (основной агентский путь) создаёт на каждый
//      факультет (crews с metadata.league.parent='reels-league') по N задач
//      'reels_daily' каждому активному члену, due — конец дня по МСК.
//      Идемпотентно: уже созданные за день досчитываются, а не дублируются.
//
//   2. АВТО-ВЕРИФИКАЦИЯ — createCommunityPostAction вызывает
//      autoVerifyReelsDaily ПОСЛЕ вставки поста: в теле есть публичная
//      IG-ссылка (metadata.instagram_post уже извлечён lib/wall-instagram) →
//      старейшая открытая 'reels_daily' задача АВТОРА в этом экипаже уходит
//      в done, в description дописывается маркер с id поста-доказательства.
//      Убирает споры «а я сделал»: done ставит только факт поста на стене.
//
// Правила верификации (сознательно строгие):
//   · закрывается МАКСИМУМ ОДНА задача на пост (пост = единица работы;
//     вторая IG-ссылка в том же посте вторую ежедневку не закрывает —
//     докажи вторым постом);
//   · задача со сроком закрывается только доказательством ЕЁ дня (МСК);
//     просроченные ежедневки автозакрытием не реанимируются;
//   · недатированные (due_date IS NULL) открытые ежедневки закрываются
//     любым дневным доказательством — директор не обязан проставлять дату;
//   · только свой экипаж и только свой автор: assigned_to = автор поста,
//     crew_id = экипаж поста (доказательство живёт в волне факультета);
//   · функция НИКОГДА не бросает: пост не должен пропадать из-за верификации
//     (урок d275c52: падение сателлита не роняет основную операцию).
// ─────────────────────────────────────────────────────────────────────────────

/**
 * ЧИСТЫЕ хелперы ежедневок (без Supabase — тестируются в vitest напрямую).
 * Серверная половина (запросы) — lib/reels-daily-verify.ts и
 * app/api/cron/reels-daily-seed/route.ts.
 */

/** Категория ежедневок лиги. Тот же литерал — в скрипте борда и в доке лиги. */
export const REELS_DAILY_CATEGORY = "reels_daily";

/** Заголовок задачи по умолчанию (переопределяется metadata.league.daily_title). */
export const REELS_DAILY_DEFAULT_TITLE =
  "Ежедневка лиги: снял reel → ссылку в волну экипажа";

/** Сколько ежедневок в день на человека по умолчанию (metadata.league.daily_count). */
export const REELS_DAILY_DEFAULT_COUNT = 1;

/** Input for resolving operational leads notified after a verified daily task. */
export interface ReelsDailyLeadershipRecipientsInput {
  authorId: string;
  facultyOwnerId?: string | null;
  parentOwnerId?: string | null;
  facultyLeadUserIds?: readonly (string | null | undefined)[];
}

/** Stable, deduplicated lead recipients; the task author gets only the personal confirmation. */
export function resolveReelsDailyLeadershipRecipients(
  input: ReelsDailyLeadershipRecipientsInput,
): string[] {
  const authorId = input.authorId.trim();
  const recipients = new Set<string>();
  const add = (candidate: string | null | undefined) => {
    const userId = candidate?.trim();
    if (userId && userId !== authorId) recipients.add(userId);
  };

  add(input.facultyOwnerId);
  add(input.parentOwnerId);
  for (const userId of input.facultyLeadUserIds ?? []) add(userId);
  return [...recipients];
}

/** Описание маркера-доказательства: максимум символов в description после склейки. */
const PROOF_DESC_CAP = 20_000;

const MSK_OFFSET_MS = 3 * 60 * 60 * 1000; // МСК = UTC+3, без перехода на летнее время

export interface MskDayWindow {
  /** Начало суток по МСК (момент UTC). */
  start: Date;
  /** Конец суток (исключающая граница), момент UTC. */
  end: Date;
  /** Календарная дата МСК в формате YYYY-MM-DD. */
  day: string;
}

/** Окно «сегодня по МСК» вокруг произвольного момента. */
export function mskDayWindowUtc(now: Date): MskDayWindow {
  const shifted = new Date(now.getTime() + MSK_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = shifted.getUTCMonth();
  const d = shifted.getUTCDate();
  const start = new Date(Date.UTC(y, m, d) - MSK_OFFSET_MS);
  return {
    start,
    end: new Date(start.getTime() + 24 * 60 * 60 * 1000),
    day: `${String(y).padStart(4, "0")}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
  };
}

/** Окно конкретной календарной даты МСК (YYYY-MM-DD). Бросает на мусорной дате. */
export function mskDateWindowUtc(dateStr: string): MskDayWindow {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) throw new Error(`bad date: ${dateStr}`);
  const y = Number(match[1]);
  const m = Number(match[2]) - 1;
  const d = Number(match[3]);
  // Date.UTC сам нормализует переполнения (32.01 → 01.02) — валидация через round-trip.
  const start = new Date(Date.UTC(y, m, d) - MSK_OFFSET_MS);
  const rt = new Date(start.getTime() + MSK_OFFSET_MS);
  if (
    rt.getUTCFullYear() !== y ||
    rt.getUTCMonth() !== m ||
    rt.getUTCDate() !== d
  ) {
    throw new Error(`bad date: ${dateStr}`);
  }
  return {
    start,
    end: new Date(start.getTime() + 24 * 60 * 60 * 1000),
    day: dateStr,
  };
}

/** Открытая ежедневка, как она приходит из выборки-кандидата. */
export interface ReelsDailyCandidateRow {
  id: string;
  description: string | null;
  due_date: string | null;
  created_at: string | null;
}

/**
 * Кого закрывать: предпочитаем задачу СО СРОКОМ на день доказательства
 * (среди них — старейшую по created_at), иначе недатированную (тоже старейшую).
 *
 * Границы окна — (start, end]: срок «конец суток» (ровно end = 00:00 МСК
 * следующего дня) принадлежит СВОЕМУ дню, а «конец предыдущих суток»
 * (ровно start) — предыдущему. Иначе задача, засеянная со сроком
 * 2026-12-17T21:00Z (= конец дня 17-го МСК), считалась бы «на сегодня 18-го»
 * и закрывалась бы чужим доказательством. Чистая функция — тестируется без БД.
 */
export function pickDailyTodo(
  rows: ReelsDailyCandidateRow[],
  proofWindow: { start: Date; end: Date },
): ReelsDailyCandidateRow | null {
  if (rows.length === 0) return null;
  const inWindow = (row: ReelsDailyCandidateRow): boolean => {
    if (!row.due_date) return false;
    const due = new Date(row.due_date);
    return (
      !Number.isNaN(due.getTime()) &&
      due > proofWindow.start &&
      due <= proofWindow.end
    );
  };
  const byCreated = (a: ReelsDailyCandidateRow, b: ReelsDailyCandidateRow): number =>
    (a.created_at ?? "").localeCompare(b.created_at ?? "");
  const dated = rows.filter(inWindow).sort(byCreated)[0];
  if (dated) return dated;
  return rows.filter((row) => !row.due_date).sort(byCreated)[0] ?? null;
}

/** Маркер-доказательство, дописываемый в description закрытой задачи. */
export function buildProofMarker(postId: string, at: Date): string {
  const stamp = at.toISOString().replace("T", " ").slice(0, 16);
  return `\n\n✅ Авто-верификация: доказательство на стене экипажа — пост ${postId} (IG-ссылка в теле), ${stamp} UTC`;
}

export function appendProofMarker(
  description: string | null,
  postId: string,
  at: Date,
): string {
  const merged = `${description ?? ""}${buildProofMarker(postId, at)}`;
  return merged.length > PROOF_DESC_CAP ? merged.slice(merged.length - PROOF_DESC_CAP) : merged;
}

export interface AutoVerifyInput {
  crewId: string;
  authorId: string;
  postId: string;
  /** Сколько IG-ссылок извлечено из тела (>0 — есть что верифицировать). */
  igCount: number;
  at?: Date;
}

export interface AutoVerifyResult {
  /** Id закрытой задачи или null. */
  closed: string | null;
  reason: "no-ig" | "no-open-todo" | "updated-failed" | "closed" | "error";
}

