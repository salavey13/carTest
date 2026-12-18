// app/franchize/lib/wall-instagram.ts
// ─────────────────────────────────────────────────────────────────────────────
// Instagram-ссылки в постах стены («can we preview instagram public posts
// inside crew community wall posts if present?» — reels league, 2026-12-18).
//
// Пост-тело остаётся обычным текстом: парсер достаёт из него публичные ссылки
// на посты/reels, а UI рисует под телом карточку «Показать» → официальный
// <iframe> embed Instagram (instagram.com/p/<code>/embed — без ключей и без
// обращений к Graph API, работает для публичных аккаунтов).
//
// Безопасность:
//  · в iframe попадает ТОЛЬКО валидированный shortcode по строгому charset
//    [A-Za-z0-9_-]{6,25} — никакого текста поста, никаких параметров запроса
//    (?igsh=, ?utm_… отбрасываются при парсинге URL);
//  · только https; принимаются ровно два сегмента пути (/p/<code>,
//    /reel/<code>, /reels/<code>, /tv/<code>) — share-ссылки, /stories/,
//    /explore/ и embed-ссылки молча пропускаются (остаются обычными ссылками);
//  · приватные/удалённые посты IG отдаёт заглушкой «sign up» — деградация
//    честная: под iframe всегда живёт обычная ссылка «Открыть в Instagram»;
//  · ничего не грузится с instagram.com до тапа юзера (приватность + TG
//    WebView дружелюбие: сторонние куки IG в webview капризны);
//  · функция pure — тестируется без DOM (см. tests/franchize/wall-instagram.spec).
// ─────────────────────────────────────────────────────────────────────────────

/** Сколько IG-карточек показываем под одним постом (остальные остаются ссылками). */
export const WALL_INSTAGRAM_MAX = 2;

/** Instagram shortcode: безопасный charset, длина 6–25 (старые ~11, новые длиннее). */
export function isInstagramShortcode(code: string): boolean {
  return /^[A-Za-z0-9_-]{6,25}$/.test(code);
}

export interface InstagramRef {
  shortcode: string;
  /** reel — /reel/ или /reels/ (вертикалка), post — /p/ или /tv/. */
  kind: "post" | "reel";
}

/** Внутренний: вытащить shortcode из одной уже найденной IG-ссылки. */
function refFromUrl(raw: string): InstagramRef | null {
  // Отрезаем хвост-пунктуацию (пост мог закончиться «…/reel/Cxyz.»).
  const url = raw.replace(/[.,;:!?)»”']+$/, "");
  if (!url) return null;

  // Только https — никаких протокольных трюков.
  if (!/^https:\/\//i.test(url)) return null;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  if (host !== "instagram.com") return null;

  const segments = parsed.pathname.split("/").filter(Boolean);

  // Ровно <type>/<code> — без хвостов (share/, explore/, stories/, embed/).
  if (segments.length !== 2) return null;

  const [type, code] = segments;
  if (!isInstagramShortcode(code)) return null;

  if (type === "reel" || type === "reels") return { shortcode: code, kind: "reel" };
  if (type === "p" || type === "tv") return { shortcode: code, kind: "post" };
  return null;
}

const IG_URL_RE = /https?:\/\/[^\s<>"']+/gi;

/**
 * Все Instagram-ссылки в тексте поста → уникальные ref (до `limit`).
 * Порядок сохраняется (первая ссылка в тексте = первая под постом).
 * Не-IG ссылки, приватные типы (/stories/) и не-https молча пропускаются —
 * они остаются обычными ссылками в WallRichText.
 */
export function extractInstagramRefs(text: string, limit: number = WALL_INSTAGRAM_MAX): InstagramRef[] {
  if (!text || limit <= 0) return [];
  const seen = new Set<string>();
  const refs: InstagramRef[] = [];
  for (const match of text.matchAll(IG_URL_RE)) {
    const ref = refFromUrl(match[0]);
    if (!ref || seen.has(ref.shortcode)) continue;
    seen.add(ref.shortcode);
    refs.push(ref);
    if (refs.length >= limit) break;
  }
  return refs;
}

/** Короткие коды (для metadata-тега поста — server-only bookkeeping). */
export function extractInstagramShortcodes(text: string, limit: number = WALL_INSTAGRAM_MAX): string[] {
  return extractInstagramRefs(text, limit).map((r) => r.shortcode);
}

/** Куда ведёт ссылка «Открыть в Instagram» (reel открываем как /reel/). */
export function instagramPostUrl(ref: InstagramRef): string {
  const path = ref.kind === "reel" ? "reel" : "p";
  return `https://www.instagram.com/${path}/${encodeURIComponent(ref.shortcode)}/`;
}

/** Официальный embed-эндпоинт IG (публичные посты; без ключей, без Graph API). */
export function instagramEmbedUrl(ref: InstagramRef): string {
  return `https://www.instagram.com/p/${encodeURIComponent(ref.shortcode)}/embed/captioned/`;
}
