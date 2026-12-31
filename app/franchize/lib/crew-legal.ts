/**
 * Crew legal publication model. Pure functions only; server adapters must enforce
 * crew authorization and never serialize private operator input to clients.
 */
export const LEGAL_DOCUMENT_KINDS = ["privacy", "cookies", "consent"] as const;
export type LegalDocumentKind = (typeof LEGAL_DOCUMENT_KINDS)[number];

export interface LegalOperatorDraft {
  legalName?: string;
  taxId?: string;
  legalAddress?: string;
  privacyEmail?: string;
}
export interface LegalPublicOperator {
  legalName: string;
  legalAddress: string;
  privacyEmail: string;
  taxId?: string;
}
export interface LegalPublication {
  version: string;
  publishedAt: string;
  operator: LegalPublicOperator;
  documents: Partial<Record<LegalDocumentKind, string>>;
}
const clean = (v: unknown): string => typeof v === "string" ? v.trim() : "";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const taxPattern = /^(?:\d{10}|\d{12})$/;

export function getLegalDraftIssues(draft: LegalOperatorDraft): string[] {
  const issues: string[] = [];
  if (!clean(draft.legalName)) issues.push("legalName");
  if (!clean(draft.legalAddress)) issues.push("legalAddress");
  if (!emailPattern.test(clean(draft.privacyEmail))) issues.push("privacyEmail");
  if (clean(draft.taxId) && !taxPattern.test(clean(draft.taxId))) issues.push("taxId");
  return issues;
}

/** Explicit allowlist; tax ID is omitted unless operator approves publication. */
export function buildPublicOperator(
  draft: LegalOperatorDraft,
  publishTaxId = false,
): LegalPublicOperator {
  const issues = getLegalDraftIssues(draft);
  if (publishTaxId && !clean(draft.taxId)) issues.push("taxId");
  if (issues.length) throw new Error("Incomplete legal operator: " + issues.join(", "));
  return {
    legalName: clean(draft.legalName),
    legalAddress: clean(draft.legalAddress),
    privacyEmail: clean(draft.privacyEmail),
    ...(publishTaxId ? { taxId: clean(draft.taxId) } : {}),
  };
}

export function isLegalDocumentKind(value: string): value is LegalDocumentKind {
  return (LEGAL_DOCUMENT_KINDS as readonly string[]).includes(value);
}

/** Unpublished/malformed snapshots fail closed. Empty content is never published. */
export function readPublishedDocument(
  publication: unknown,
  kind: LegalDocumentKind,
): string | null {
  if (!publication || typeof publication !== "object") return null;
  const record = publication as Record<string, unknown>;
  if (!clean(record.version) || typeof record.publishedAt !== "string" ||
      !Number.isFinite(Date.parse(record.publishedAt)) || !isLegalDocumentKind(kind) ||
      !record.documents || typeof record.documents !== "object") return null;
  const text = clean((record.documents as Record<string, unknown>)[kind]);
  return text || null;
}

export const COOKIE_CONSENT_VERSION = 1;
export interface CookiePreference {
  version: typeof COOKIE_CONSENT_VERSION;
  analytics: boolean;
  decidedAt: string;
}
export function parseCookiePreference(raw: string | null): CookiePreference | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return null;
    const record = value as Record<string, unknown>;
    if (record.version !== COOKIE_CONSENT_VERSION ||
        typeof record.analytics !== "boolean" ||
        typeof record.decidedAt !== "string" ||
        !Number.isFinite(Date.parse(record.decidedAt))) return null;
    return { version: COOKIE_CONSENT_VERSION, analytics: record.analytics, decidedAt: record.decidedAt };
  } catch { return null; }
}
export function makeCookiePreference(analytics: boolean, now = new Date()): CookiePreference {
  return { version: COOKIE_CONSENT_VERSION, analytics, decidedAt: now.toISOString() };
}
export function mayLoadAnalytics(preference: CookiePreference | null): boolean {
  return preference?.analytics === true;
}
