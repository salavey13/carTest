const LEGACY_PRODUCTION_HOST = "v0-car-test.vercel.app";

function stripLegacyHostPathPrefix(path: string): string {
  return path.replace(/^\\/?(?:v0-car-test\\.vercel\\.app\\/)+(?=images\\/)/i, "/");
}

/**
 * Normalize public landing image URLs before they reach next/image.
 * Legacy crew rows may contain a production host copied into a path.
 */
export function normalizePublicLandingImageSrc(value: string): string {
  const raw = value.trim();
  if (!raw) return "";

  const normalizedRaw = stripLegacyHostPathPrefix(raw);
  if (normalizedRaw.startsWith("/") && !normalizedRaw.startsWith("//")) {
    if (normalizedRaw.split("/").includes("..")) return "";
    return normalizedRaw;
  }

  try {
    const url = new URL(normalizedRaw);
    if (url.protocol !== "https:") return "";
    const normalizedPath = stripLegacyHostPathPrefix(url.pathname);
    if (url.hostname.toLowerCase() === LEGACY_PRODUCTION_HOST && normalizedPath.startsWith("/images/")) {
      return normalizedPath + url.search + url.hash;
    }
    return url.toString();
  } catch {
    return "";
  }
}
