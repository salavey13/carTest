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
  status: "active" | "planned";
  href?: string;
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

function normalizeSlug(value: unknown): string {
  return stringValue(value, 80).toLowerCase().replace(/[^a-z0-9-]/g, "");
}

/**
 * Public directory lookup for direct child crews.
 *
 * Live child records are discovered through each child's hierarchy.parentSlug.
 * Editorial directory entries on the parent can also represent planned faculties
 * that do not have a crew record yet. Membership and authorization are never
 * inferred from this presentation relationship.
 */
export async function getPublicChildCrews(parentSlug: string): Promise<PublicChildCrewCard[]> {
  const safeParentSlug = normalizeSlug(parentSlug);
  if (!safeParentSlug) return [];

  try {
    const [childrenResult, parentResult] = await Promise.all([
      supabaseAdmin
        .from("crews")
        .select("id, slug, name, description, logo_url, metadata")
        .contains("metadata", {
          franchize: { hierarchy: { parentSlug: safeParentSlug } },
        })
        .order("name", { ascending: true })
        .limit(24),
      supabaseAdmin
        .from("crews")
        .select("metadata")
        .eq("slug", safeParentSlug)
        .maybeSingle(),
    ]);

    if (childrenResult.error) {
      logger.warn("[public-landing] child crew lookup failed", {
        parentSlug: safeParentSlug,
        error: childrenResult.error.message,
      });
    }
    if (parentResult.error) {
      logger.warn("[public-landing] parent directory lookup failed", {
        parentSlug: safeParentSlug,
        error: parentResult.error.message,
      });
    }

    const liveCards: PublicChildCrewCard[] = (childrenResult.data ?? []).flatMap((row) => {
      const metadata = record(row.metadata);
      const franchize = record(metadata.franchize ?? metadata);
      const hierarchy = record(franchize.hierarchy);
      const landing = record(franchize.landing);
      const legacyLeague = record(metadata.reelsLeague);
      const profile = record(franchize.publicProfile ?? franchize.director ?? metadata.publicProfile ?? legacyLeague.director);
      const slug = normalizeSlug(row.slug);
      const status = stringValue(landing.status ?? hierarchy.status ?? metadata.status, 40).toLowerCase();

      if (!slug || normalizeSlug(hierarchy.parentSlug) !== safeParentSlug) return [];
      if (landing.public === false || hierarchy.public === false || metadata.public === false) return [];
      if (["draft", "hidden", "archived", "inactive"].includes(status)) return [];

      const director = record(franchize.director ?? legacyLeague.director);
      const publicProfile = Object.keys(profile).length ? profile : director;
      const branding = record(franchize.branding);
      const image = safeCardHref(stringValue(publicProfile.image ?? publicProfile.imageUrl, 500));
      const logo = safeCardHref(stringValue(branding.logoUrl, 500) || stringValue(row.logo_url, 500));

      return [{
        id: stringValue(row.id, 100),
        slug,
        name: stringValue(branding.name, 120) || stringValue(row.name, 120) || slug,
        description: stringValue(row.description, 260),
        logoUrl: logo,
        directorName: stringValue(publicProfile.name, 100),
        directorRole: stringValue(publicProfile.role, 120),
        directorImage: image,
        status: "active" as const,
        href: `/franchize/${encodeURIComponent(slug)}/landing`,
      }];
    });

    const liveBySlug = new Map(liveCards.map((card) => [card.slug, card]));
    const parentMetadata = record(parentResult.data?.metadata);
    const parentFranchize = record(parentMetadata.franchize);
    const parentLanding = record(parentFranchize.landing);
    const parentLeague = record(parentMetadata.reelsLeague);
    const editorialDirectory = Array.isArray(parentLanding.directory)
      ? parentLanding.directory
      : Array.isArray(parentLanding.children)
        ? parentLanding.children
        : Array.isArray(parentLeague.faculties)
          ? parentLeague.faculties
          : [];
    const directoryCards: PublicChildCrewCard[] = editorialDirectory.flatMap((entry) => {
      const faculty = record(entry);
      const slug = normalizeSlug(faculty.slug);
      const name = stringValue(faculty.name, 120);
      if (!slug || !name) return [];

      const live = liveBySlug.get(slug);
      if (live) {
        liveBySlug.delete(slug);
        return [live];
      }

      const status = stringValue(faculty.status, 40).toLowerCase();
      if (["hidden", "archived", "inactive", "draft", "private"].includes(status)) return [];
      const directorName = stringValue(faculty.director, 100);
      const directorImage = safeCardHref(stringValue(faculty.directorImage, 500));
      return [{
        id: `planned:${slug}`,
        slug,
        name,
        description: stringValue(faculty.description, 260),
        logoUrl: "",
        directorName,
        directorRole: directorName ? "Директор факультета" : "",
        directorImage,
        status: "planned" as const,
      }];
    });

    // Preserve live child crews omitted from the parent's editorial ordering.
    return [...directoryCards, ...Array.from(liveBySlug.values())].slice(0, 24);
  } catch (error) {
    logger.warn("[public-landing] child crew lookup threw", {
      parentSlug: safeParentSlug,
      error: error instanceof Error ? error.message : String(error),
    });
    return [];
  }
}
