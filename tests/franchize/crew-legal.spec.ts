import { describe, expect, it } from "vitest";
import {
  buildPublicOperator, getLegalDraftIssues, isLegalDocumentKind,
  makeCookiePreference, mayLoadAnalytics, parseCookiePreference, readPublishedDocument,
} from "../../app/franchize/lib/crew-legal";

const draft = { legalName: "Example LLC", legalAddress: "Example address", privacyEmail: "privacy@example.com", taxId: "1234567890" };

describe("crew legal publication", () => {
  it("blocks incomplete or invalid operator data", () => {
    expect(getLegalDraftIssues({ ...draft, privacyEmail: "bad", taxId: "" })).toEqual(["privacyEmail"]);
    expect(() => buildPublicOperator({})).toThrow();
    expect(() => buildPublicOperator({ ...draft, taxId: "" }, true)).toThrow();
    expect(getLegalDraftIssues({ ...draft, taxId: "invalid" })).toEqual(["taxId"]);
  });
  it("publishes only allowlisted fields and optional tax ID", () => {
    const source = { ...draft, secret: "never publish" };
    expect(buildPublicOperator(source)).toEqual({ legalName: draft.legalName, legalAddress: draft.legalAddress, privacyEmail: draft.privacyEmail });
    expect(buildPublicOperator(source, true).taxId).toBe(draft.taxId);
    expect(buildPublicOperator(source, true)).not.toHaveProperty("secret");
  });
  it("fails closed for missing, invalid or empty publication", () => {
    expect(readPublishedDocument(null, "privacy")).toBeNull();
    expect(readPublishedDocument({ version: "", publishedAt: "bad", operator: buildPublicOperator(draft), documents: { privacy: "text" } }, "privacy")).toBeNull();
    expect(readPublishedDocument({ version: "1", publishedAt: "2026-12-29T00:00:00Z", operator: buildPublicOperator(draft), documents: { privacy: "  " } }, "privacy")).toBeNull();
    expect(readPublishedDocument({ version: "1", publishedAt: "2026-12-29T00:00:00Z", operator: buildPublicOperator(draft), documents: { privacy: "text" } }, "privacy")).toBe("text");
    expect(isLegalDocumentKind("secret")).toBe(false);
  });
});

describe("cookie consent", () => {
  it("defaults analytics off for missing, corrupt and stale choices", () => {
    for (const raw of [null, "{", '{"version":0,"analytics":true}', '{"version":1,"analytics":"true"}']) {
      expect(mayLoadAnalytics(parseCookiePreference(raw))).toBe(false);
    }
  });
  it("roundtrips explicit accept and reject", () => {
    for (const accepted of [true, false]) {
      const preference = makeCookiePreference(accepted, new Date("2026-12-29T00:00:00Z"));
      expect(mayLoadAnalytics(parseCookiePreference(JSON.stringify(preference)))).toBe(accepted);
    }
  });
});
