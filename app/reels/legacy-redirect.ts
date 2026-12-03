import { permanentRedirect, redirect } from "next/navigation";
import { getFranchizeBySlug } from "@/app/franchize/actions";

/**
 * Keep legacy Reels URLs usable while a fresh/restored database is being
 * provisioned. A canonical redirect is permanent only after the target crew
 * can actually be resolved; otherwise the preserved editorial page remains
 * the safe public fallback.
 */
export async function redirectLegacyReelsRoute(slug: "reels-league" | "reels-ai-factory"): Promise<never> {
  let crewExists = false;

  try {
    const result = await getFranchizeBySlug(slug);
    crewExists = Boolean(result?.crew?.id);
  } catch {
    // A transient database/configuration failure must not strand legacy links.
  }

  if (crewExists) {
    permanentRedirect(`/franchize/${slug}/landing`);
  }

  redirect("/reels-orig");
}
