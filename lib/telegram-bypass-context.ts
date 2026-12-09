function normalizeHost(value: string | undefined | null): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return null;

  try {
    return new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`).host;
  } catch {
    return trimmed.split("/")[0] || null;
  }
}

function trustedByExplicitAllowlist(host: string | null): boolean {
  if (!host) return false;

  const allowedHosts = (process.env.TELEGRAM_AUTH_BYPASS_ALLOWED_HOSTS || "")
    .split(",")
    .map((item) => normalizeHost(item))
    .filter(Boolean);

  return allowedHosts.includes(host);
}

export function isTrustedTelegramBypassDeployment(): boolean {
  // Bypass is preview-only and requires an exact host allowlist. A broad
  // project/owner substring would trust every preview deployment and let
  // arbitrary visitors mint identities on unrelated feature branches.
  if (process.env.VERCEL_ENV !== "preview") return false;

  const deploymentHosts = [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
  ].map((value) => normalizeHost(value));

  return deploymentHosts.some((host) => trustedByExplicitAllowlist(host));
}
