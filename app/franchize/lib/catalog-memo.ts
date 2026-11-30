import type { FranchizeBySlugResult } from "@/app/franchize/actions-runtime";

type FranchizeCatalogMemoEntry = {
  at: number;
  data: FranchizeBySlugResult;
};

// Feature-tour menu flags are owner-editable. Keep stale navigation bounded
// to a few seconds across serverless instances; mutations also invalidate the
// local process cache explicitly.
const CATALOG_MEMO_TTL_MS = 5_000;
const CATALOG_MEMO_MAX_KEYS = 50;
const catalogMemo = new Map<string, FranchizeCatalogMemoEntry>();

export function normalizeCatalogMemoKey(slug: string) {
  return (slug ?? "").trim().toLowerCase();
}

/** Bust the per-instance catalog snapshot after crew metadata mutations. */
export function invalidateFranchizeCatalogMemo(slug: string) {
  catalogMemo.delete(normalizeCatalogMemoKey(slug));
}

export function readFranchizeCatalogMemo(key: string): FranchizeBySlugResult | null {
  const hit = catalogMemo.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CATALOG_MEMO_TTL_MS) {
    catalogMemo.delete(key);
    return null;
  }
  return structuredClone(hit.data);
}

export function writeFranchizeCatalogMemo(key: string, data: FranchizeBySlugResult) {
  // Cache only real crew payloads — emptyCrew misses (unknown slug / DB
  // hiccup) stay uncached so a transient failure never sticks.
  if (!data?.crew?.id) return;
  if (catalogMemo.size >= CATALOG_MEMO_MAX_KEYS) {
    const oldestKey = catalogMemo.keys().next().value;
    if (typeof oldestKey === "string") catalogMemo.delete(oldestKey);
  }
  catalogMemo.set(key, { at: Date.now(), data: structuredClone(data) });
}
