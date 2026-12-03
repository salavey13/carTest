"use server";

import { supabaseAdmin } from "@/lib/supabase-server";
import { logger } from "@/lib/logger";
import { safeCardHref } from "@/app/franchize/lib/catalog-cards-shared";

export interface PublicChildCrewCard {
  id: string;
  slug: string;
  name: string;
  description: string;
  logoUrl: string;
  directorName: string;
  directorRole: string;
  directorImage: string;
  href: string;
}

type UnknownRecord = Record<string, unknown>;

function record(value: unknown): UnknownRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as UnknownRecord
    : {};
}

function stringValue(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

/**
 * Public directory lookup for a crew's direct children.
 *
 * The relationship is read from each child's metadata.franchize.hierarchy.parentSlug,
 * not from an editable array on the parent. Authorization and membership are not
 * inferred from this presentation relationship.
 */
export async function getPublicChildCrews(parentSlug: string): Promise<PublicChildCrewCard[]> {
  const safeParentSlug = parentSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 80);
  if (!safeParentSlug) return [];

  try {
    const { data, error } = await supabaseAdmin
      .from("crews")
      .select("id, slug, name, description, logo_url, metadata")
      .contains("metadata", {
        franchize: { hierarchy: { parentSlug: safeParentSlug } },
      })
      .order("name", { ascending: true })
      .limit(24);

    if (error) {
      logger.warn("[public-landing] child crew lookup failed", {
        parentSlug: safeParentSlug,
        error: error.message,
      });
      return [];
    }

    return (data ?? []).flatMap((row) => {
      const metadata = record(row.metadata);
      const franchize = record(metadata.franchize ?? metadata);
      const hierarchy = record(franchize.hierarchy);
      const landing = record(franchize.landing);
      const profile = record(franchize.publicProfile ?? franchize.director ?? metadata.publicProfile ?? record(metadata.reelsLeague).director);
      const slug = stringValue(row.slug, 80);
      const status = stringValue(landing.status ?? hierarchy.status ?? metadata.status, 40).toLowerCase();

      // Explicitly hidden, draft or archived children never appear publicly.
      if (!slug || hierarchy.parentSlug !== safeParentSlug) return [];
      if (landing.public === false || hierarchy.public === false || metadata.public === false) return [];
      if (["draft", "hidden", "archived", "inactive"].includes(status)) return [];

      const legacyLeague = record(metadata.reelsLeague);\n      const director = record(franchize.director ?? legacyLeague.director);
      const publicProfile = Object.keys(profile).length ? profile : director;
      const image = safeCardHref(stringValue(publicProfile.image ?? publicProfile.imageUrl, 500));
      const logo = safeCardHref(stringValue(franchize.branding && record(franchize.branding).logoUrl, 500) || stringValue(row.logo_url, 500));

      return [{
        id: stringValue(row.id, 100),
        slug,
        name: stringValue(franchize.branding && record(franchize.branding).name, 120) || stringValue(row.name, 120) || slug,
        description: stringValue(row.description, 260),
        logoUrl: logo,
        directorName: stringValue(publicProfile.name, 100),
        directorRole: stringValue(publicProfile.role, 120),
        directorImage: image,
        href: `/franchize/${encodeURIComponent(slug)}/landing`,
      }];
    });
  } catch (error) {
    logger.warn("[public-landing] child crew lookup threw", {
      parentSlug: safeParentSlug,
      error: error instanceof Error ? error.message : String(error),
    });
    return [];
  }
}
