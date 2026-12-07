const LEGACY_PRODUCTION_HOST = "v0-car-test.vercel.app";

function stripLegacyHostPathPrefix(path: string): string {
  return path.replace(new RegExp(`^/?(?:${LEGACY_PRODUCTION_HOST.replace(/\./g, "\\\\.")}/)+(?=images/)`, "i"), "/");
}

/**
 * Normalize public landing image URLs before they reach <Image>.
 * Historical crew rows occasionally contain the production hostname as a
 * path segment (or an absolute URL), which the browser resolves as a
 * duplicated /v0-car-test.vercel.app/images/... path. Local public assets are
 * always emitted as root-relative paths; valid external HTTPS URLs survive.
 */
export function normalizePublicLandingImageSrc(value: unknown): string {
  if (typeof value !== "string") return "";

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
      return `${normalizedPath}${url.search}${url.hash}`;
    }

    return url.toString();
  } catch {
    return "";
  }
}
