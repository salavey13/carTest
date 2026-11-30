"use server";

// Compatibility surface for existing franchize routes/components.
// New code should import from the focused modules in `app/franchize/server-actions/*`.

import {
  getFranchizeBySlug as getFranchizeBySlugRuntime,
  markCrewBikesAvailable as markCrewBikesAvailableRuntime,
} from "@/app/franchize/actions-runtime";
import type { FranchizeBySlugResult } from "@/app/franchize/actions-runtime";
import {
  invalidateFranchizeCatalogMemo,
  normalizeCatalogMemoKey,
  readFranchizeCatalogMemo,
  writeFranchizeCatalogMemo,
} from "@/app/franchize/lib/catalog-memo";

// ── SPEED FIX (task131, 2026-10-24): in-process memo for the catalog read ──
//
// `getFranchizeBySlugRuntime` is `noStore()` + FOUR sequential Supabase
// roundtrips (crews → cars → rentals → rental_reviews) + availability/review
// mapping. A single navigation to /franchize/[slug] used to run it THREE
// times — app/franchize/[slug]/layout.tsx, page.tsx and metadata.ts all call
// it per request — i.e. 12 sequential cross-region roundtrips before the
// catalog could paint. That was the «выбрать байк takes forever» tail.
//
// The memo dedupes those three same-request calls (all three hit the same
// instance within the render pass) AND repeat navigations within the TTL.
// Catalog and availability snapshots now expire after 5s because crew menu
// flags are editable live; targeted metadata mutations bust the local entry.
// structuredClone on every hit so no caller can mutate shared state across
// requests.
//
// Why not unstable_cache: the runtime action calls `noStore()` internally,
// which errors inside an unstable_cache scope; unwrapping it in the
// 7000-line actions-runtime was too much blast radius for this pass.

export async function getFranchizeBySlug(slug: string): Promise<FranchizeBySlugResult> {
  const key = normalizeCatalogMemoKey(slug);
  const hit = readFranchizeCatalogMemo(key);
  if (hit) return hit;

  const data = await getFranchizeBySlugRuntime(slug);
  writeFranchizeCatalogMemo(key, data);
  // Same clone-on-return contract for the fresh fetch: the memoized copy and
  // the returned copy must never alias.
  return data?.crew?.id ? structuredClone(data) : data;
}

export async function markCrewBikesAvailable(slug: string) {
  // Bust before AND after: the action mutates availability rows, and any
  // render that races the mutation must not resurrect the stale entry.
  invalidateFranchizeCatalogMemo(slug);
  const result = await markCrewBikesAvailableRuntime(slug);
  invalidateFranchizeCatalogMemo(slug);
  return result;
}
