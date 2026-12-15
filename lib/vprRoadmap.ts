// task212c/213: общие константы VPR-дорожки. Живут в lib (НЕ в "use server"
// файле): Next.js разрешает экспортировать из server actions только async
// функции — константы/типы ломают next build на Vercel (молча для tsc).

export const VPR_ROADMAP_ORDER = [
  "algebra",
  "geometry",
  "probability",
  "russian",
  "worldhistory",
  "literature",
  // task219: История России — второе полугодие; в 1-м полугодии 8 класса
  // по программе идёт ВСЕОБЩАЯ история (Новое время), поэтому в лестнице
  // разблокировки она раньше, а российская — финальный уровень.
  "history",
] as const;

export type VprRoadmapSlug = (typeof VPR_ROADMAP_ORDER)[number];

export interface VprRoadmapProgress {
  unlocked: string[];
  completed: Record<string, { score: number; total: number; at: string }>;
  /** Полученные ачивки (task214) — для дедупликации повторных уведомлений. */
  achievements?: string[];
  /** Число неудачных попыток по предмету (task214) — для ачивки Iron Will. */
  fails?: Record<string, number>;
  /**
   * task221: персональный порядок дорожки от супертеста (слабейшие предметы
   * вперёд). UI хаба/матрицы при наличии рисует дорожку в этом порядке и
   * вешает бейдж «личный порядок». unlocked остаётся префиксом порядка.
   */
  personalOrder?: string[];
}

/** Порог сдачи: не больше 30% ошибок. */
export const VPR_PASS_RATIO = 0.7;

/** Deeplink Telegram WebApp (создаст юзер: t.me/oneBikePlsBot/vpr → /vpr-matrix). */
export const VPR_TG_DEEPLINK = "https://t.me/oneBikePlsBot/vpr";

export const VPR_ROADMAP_LABELS: Record<string, string> = {
  algebra: "Алгебра",
  geometry: "Геометрия",
  probability: "Вероятность и статистика",
  russian: "Русский язык",
  worldhistory: "Всеобщая история",
  literature: "Литература",
  history: "История России",
};

/**
 * Hero-картинки предметов (task212, storage) — прикрепляются к TG-уведомлениям.
 * Telegram качает URL сам через sendPhoto, inline-кнопки вешаются на фото.
 */
export const VPR_HERO_IMAGES: Record<string, string> = {
  // task220: переведены на новые hero-иллюстрации (те же слаги дорожки)
  algebra: "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/vprtests/task220/algebra-8.jpg",
  geometry: "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/vprtests/task220/geometry-8.jpg",
  probability: "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/vprtests/task220/probability-8.jpg",
  russian: "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/vprtests/task220/russian-8.jpg",
  worldhistory: "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/vprtests/task220/worldhistory-8.jpg",
  literature: "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/vprtests/task220/literature-8.jpg",
  history: "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/vprtests/task220/history-8.jpg",
};

/** Ачивки заметных чекпоинтов (task214). Ключи хранятся в progress.achievements. */export interface VprAchievementDef {
  key: string;
  title: string;
  text: (subjectLabel: string, pct: number) => string;
}

export const VPR_ACHIEVEMENTS: VprAchievementDef[] = [
  {
    key: "first_blood",
    title: "🩸 First Blood",
    text: (s) => `Первый уровень дорожки сдан (${s}) — машина завелась, дальше только разгон.`,
  },
  {
    key: "flawless",
    title: "🎯 Flawless Victory",
    text: (s) => `Идеальная сдача ${s} — 100% без единой ошибки. Мастерство, достойное Нео.`,
  },
  {
    key: "iron_will",
    title: "🔥 Iron Will",
    text: (s) => `Провал → повторная попытка → сдано (${s}). Сила воли сильнее красной таблетки поражения.`,
  },
  {
    key: "half_matrix",
    title: "🌗 Половина Матрицы",
    text: () => `Три из ${VPR_ROADMAP_ORDER.length} уровней сданы. Экватор пройден — обратной дороги к «не хочу учиться» больше нет.`,
  },
  {
    key: "one_to_go",
    title: "⏳ Один до конца",
    text: () => `${VPR_ROADMAP_ORDER.length - 1} из ${VPR_ROADMAP_ORDER.length}! Остался последний уровень — добей и стань Избранным.`,
  },
  {
    key: "the_one",
    title: "🕶️ The One",
    text: () => `ВСЕ ${VPR_ROADMAP_ORDER.length} УРОВНЕЙ СДАНЫ. Ты — Избранный. Матрица 8 класса покорена полностью.`,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// task245 (2026-12-15, boss): «ОТКРЫТЫЙ СЕЗОН» + приоритеты по прогнозу отметок.
//
// Босс прислал прогноз четвертных отметок по главе. Правило: «почти двойка —
// высокий приоритет». Поэтому:
//   1) VPR_UNLOCK_ALL_SEASON = true — геймифицированная замковая прогрессия
//      ВЫКЛЮЧЕНА: все шпаргалки и тесты открыты сразу (isUnlocked → true,
//      сайд-сектор открыт без сдачи дорожки). Вернуть игру — false.
//   2) Дорожка и сайд-сектор рисуются в порядке приоритета, карточки самых
//      нужных предметов «горят» (VPR_PRIORITY_TIERS).
//
// Предметы без шпаргалок из того же прогноза (в Матрицу не входят):
//   ОБЗР 3 · Физкультура 2.63 · Труд(технология) 4 ·
//   Трудные вопросы орфографии и пунктуации 3 (сверхкурс русского).
// «История 2.5» в прогнозе одна — весит на оба курса (worldhistory + history).
// ─────────────────────────────────────────────────────────────────────────────

export const VPR_UNLOCK_ALL_SEASON = true;

/** Прогноз отметки за главу (босс, 2026-12-15). null — предмета нет в прогнозе. */
export const VPR_PROJECTED_MARKS: Record<string, number | null> = {
  probability: 2,
  geometry: 2,
  literature: 2,
  chemistry: 2,
  algebra: 2.25,
  informatics: 2.5,
  history: 2.5,
  worldhistory: 2.5,
  russian: 2.75,
  english: 2.75,
  biology: 3,
  geography: 3.5,
  physics: null, // нет в прогнозе
  socialstudies: null, // нет в прогнозе (в списке ОБЗР — другой предмет)
};

/** Все 14 предметов Матрицы: дорожка + бонус + сайд-сектор (канонический порядок). */
export const VPR_ALL_SUBJECT_ORDER = [
  ...VPR_ROADMAP_ORDER,
  "informatics",
  "english",
  "chemistry",
  "physics",
  "biology",
  "geography",
  "socialstudies",
] as const;

export type VprPriorityTierKey = "critical" | "high" | "watch" | "stable" | "neutral";

export interface VprPriorityTier {
  key: VprPriorityTierKey;
  /** Chip-текст бейджа на карточке. */
  label: string;
  color: string;
  emoji: string;
}

/** Чем ближе к двойке — тем горячее (правило босса). */
export const VPR_PRIORITY_TIERS: Record<VprPriorityTierKey, VprPriorityTier> = {
  critical: { key: "critical", label: "ГОРИТ", color: "#f43f5e", emoji: "🔥" },
  high: { key: "high", label: "ВАЖНО", color: "#f59e0b", emoji: "⚠" },
  watch: { key: "watch", label: "СЛЕДИМ", color: "#eab308", emoji: "👀" },
  stable: { key: "stable", label: "ПОРЯДОК", color: "#4ade80", emoji: "✓" },
  neutral: { key: "neutral", label: "БЕЗ ПРОГНОЗА", color: "#71717a", emoji: "·" },
};

export function vprPriorityTierKey(mark: number | null | undefined): VprPriorityTierKey {
  if (mark == null || !Number.isFinite(mark)) return "neutral";
  if (mark <= 2.3) return "critical";
  if (mark <= 2.6) return "high";
  if (mark <= 2.8) return "watch";
  if (mark <= 3.1) return "stable";
  return "stable";
}

/** Отметка для показа: 2 → «2», 2.25 → «2.25», 2.5 → «2.5». */
export function vprFormatMark(mark: number | null | undefined): string {
  if (mark == null || !Number.isFinite(mark)) return "—";
  return String(mark);
}

/** Приоритетный порядок ВСЕХ предметов: по прогнозу ↑, без прогноза — в конец. */
export const VPR_PRIORITY_ORDER: string[] = [...VPR_ALL_SUBJECT_ORDER].sort((a, b) => {
  const ma = VPR_PROJECTED_MARKS[a] ?? 99;
  const mb = VPR_PROJECTED_MARKS[b] ?? 99;
  if (ma !== mb) return ma - mb;
  return VPR_ALL_SUBJECT_ORDER.indexOf(a as (typeof VPR_ALL_SUBJECT_ORDER)[number]) -
    VPR_ALL_SUBJECT_ORDER.indexOf(b as (typeof VPR_ALL_SUBJECT_ORDER)[number]);
});

/** Приоритетный порядок дорожки (7 предметов) — display-порядок на сезон. */
export const VPR_TRACK_PRIORITY_ORDER: string[] = VPR_PRIORITY_ORDER.filter((s) =>
  (VPR_ROADMAP_ORDER as readonly string[]).includes(s),
);
