// app/franchize/lib/feature-tour-menu.ts — task166: crews.metadata.feature_tour
// flags DRIVE the header menu (boss: «as i said i want this flags to control
// the list of links in header menu (configured in crew metadata;)»).
//
// The rule is deliberately LITERAL and uniform for every crew:
//   · a crew-scoped TOUR FEATURE route is shown only when the crew's
//     metadata.feature_tour[<featureKey>] === true;
//   · enabled features are appended even when their href was absent from
//     metadata.franchize.header.menuLinks; existing custom labels/order win;
//   · everything else is NEVER filtered — the crew's own storefront (the
//     home link), external links, hash anchors, root-relative landings and
//     the ⭐ tour link (/gift/roman-quest) always render;
//   · no flags yet (fresh crew / feature_tour unset) → only the home,
//     ordinary metadata links, and the public tour hub remain;
//   · the owner checkboxes (POST /api/roman-quest/activations) update the
//     same metadata object; SSR turns those flags into visible menu links.
//
// PURE module — no IO, no React. The public VM builder
// (actions-runtime.getFranchizeBySlug) applies it after withSlug() resolution.

import {
  TOUR_MENU_FEATURES,
  tourFeatureSupportsCrew,
} from "@/components/roman-gift/tourFeatures";

export type FeatureTourFlags = Record<string, boolean>;

/** Route suffixes (after /franchize/<slug>) that are flag-controlled. */
const FEATURE_SUFFIX_BY_KEY = new Map(
  TOUR_MENU_FEATURES.map((feature) => [
    feature.key,
    feature.href.slice("/franchize/vip-bike".length).replace(/\/+$/, ""),
  ] as const),
);

/** Reverse index: route suffix → feature key (keys and suffixes are unique). */
const KEY_BY_SUFFIX = new Map<string, string>(
  [...FEATURE_SUFFIX_BY_KEY].map(([key, suffix]) => [suffix, key] as const),
);

/** Booleans-only read of crews.metadata.feature_tour (same dialect as the activations API). */
export function featureTourFlagsOf(metadata: unknown): FeatureTourFlags {
  const raw = (metadata as { feature_tour?: unknown } | null)?.feature_tour;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const flags: FeatureTourFlags = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === "boolean") flags[key] = value;
  }
  return flags;
}

export interface MenuLinkLike {
  label: string;
  href: string;
}

/**
 * Strip the query/hash, then the `/franchize/<slug>` prefix.
 * Returns:
 *   { kind: "home" }            — the crew's own storefront (/franchize/<slug>)
 *   { kind: "crew", suffix }    — a crew-scoped sub-route
 *   { kind: "other" }           — external / global / hash / root-relative
 */
function normalizePath(path: string): string {
  const withoutTrailingSlash = path.replace(/\/+$/, "");
  return withoutTrailingSlash || "/";
}

function classifyHref(href: string, slug: string): { kind: "home" } | { kind: "crew"; suffix: string } | { kind: "other" } {
  const raw = String(href || "").trim();
  if (!raw) return { kind: "other" };
  if (/^(https?:)?\/\//i.test(raw) || raw.startsWith("mailto:") || raw.startsWith("tel:")) return { kind: "other" };
  const path = normalizePath(raw.split("#")[0].split("?")[0]);
  if (!path || path === "/") return { kind: "other" };
  const prefix = `/franchize/${slug}`;
  if (path === prefix) return { kind: "home" };
  if (path.startsWith(`${prefix}/`)) {
    return { kind: "crew", suffix: normalizePath(path.slice(prefix.length)) };
  }
  return { kind: "other" };
}

/**
 * Build the visible main-menu list from the crew's feature_tour flags.
 * This is navigation visibility, not route authorization: pages still own
 * their own access checks for direct URL visits.
 * Links that are not crew-scoped tour features pass through untouched.
 */
export function filterMenuLinksByFeatureTour<T extends MenuLinkLike>(
  links: T[],
  flags: FeatureTourFlags,
  slug: string,
): T[] {
  const safeSlug = String(slug || "").trim();
  if (!safeSlug) return links;

  const hasHomeLink = links.some((link) => classifyHref(link.href, safeSlug).kind === "home");
  const visibleFeatureKeys = new Set<string>();
  const filtered = links.filter((link) => {
    const classified = classifyHref(link.href, safeSlug);
    if (classified.kind !== "crew") return true;
    const key = KEY_BY_SUFFIX.get(classified.suffix);
    if (!key) return true; // ordinary crew page — not controlled by the tour
    if (flags[key] !== true || !tourFeatureSupportsCrew(key, safeSlug)) return false;
    visibleFeatureKeys.add(key);
    return true;
  });

  // The crew storefront is the permanent home entry, even when a partial
  // metadata hydration supplied an empty/custom menu array.
  if (!hasHomeLink) filtered.unshift({ label: "Каталог", href: `/franchize/${safeSlug}` } as unknown as T);

  // A flag must actually GROW the menu, not merely unhide a link that happened
  // to be preconfigured in metadata. Keep custom labels/order where present;
  // append newly enabled entries in the canonical tour order.
  for (const feature of TOUR_MENU_FEATURES) {
    if (visibleFeatureKeys.has(feature.key)) continue;
    if (flags[feature.key] !== true || !tourFeatureSupportsCrew(feature.key, safeSlug)) continue;
    const href = feature.href.replace("/franchize/vip-bike", `/franchize/${safeSlug}`);
    filtered.push({ label: feature.title, href } as unknown as T);
    visibleFeatureKeys.add(feature.key);
  }

  return filtered;
}

/** Test/spec helper: which feature key (if any) does this href map to? */
export function featureKeyForMenuHref(href: string, slug: string): string | null {
  const classified = classifyHref(href, slug);
  if (classified.kind !== "crew") return null;
  return KEY_BY_SUFFIX.get(classified.suffix) ?? null;
}
