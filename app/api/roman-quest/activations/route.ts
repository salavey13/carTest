// app/api/roman-quest/activations/route.ts — per-crew feature activation for
// the BESTSELLER tour (task164, boss audio «BESTESTCONFIGURER»: «для
// владельца криу показывать галочки, чтобы активировать его криу — даже если
// он по чужой криу лазит»). The flags land in crews.metadata.feature_tour of
// the crew the session user OWNS — never the crew whose page he is browsing.
//
//   GET   → { crews, crewSlug, features, purchases } — list of owned crews,
 //           selected crew's flags plus
//           the session user's ⭐ purchase receipts (task165: paid vouchers).
//   POST  { crewSlug, featureKey, value } → owner-only toggle; resolves the
//           requested crew inside the authenticated owner's own crew list and validates the key
//           against TOUR_MENU_FEATURE_KEYS and crew support; merges metadata (never overwrites the
//           rest of the crew's config); returns the fresh flag set.
//           task165: toggling ON a feature the user PAID for (an unapplied
//           voucher in users.metadata.feature_tour_purchases) redeems it —
//           the flag goes on, the receipt marks applied+crew_slug, no charge.
//
// This is the first real per-crew feature-flag store: the tour sells it, the
// menu link (crews.metadata.franchize.header.menuLinks) shows it, and the
// XTR webhook (app/webhook-handlers/feature-tour.ts) writes paid activations
// through the same flag store.

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  verifyTelegramActorCookieValue,
  TELEGRAM_ACTOR_COOKIE,
} from "@/lib/telegram-actor-cookie";
import { supabaseAdmin } from "@/lib/supabase-server";
import { invalidateFranchizeCatalogMemo } from "@/app/franchize/lib/catalog-memo";
import {
  TOUR_MENU_FEATURE_KEYS,
  tourFeatureSupportsCrew,
} from "@/components/roman-gift/tourFeatures";

export const dynamic = "force-dynamic";

type CrewMeta = Record<string, unknown> & { feature_tour?: Record<string, boolean> };

export interface TourPurchaseReceipt {
  status?: string;
  price?: string;
  transaction_id?: string;
  purchased_at?: string;
  feature_title?: string;
  crew_slug?: string | null;
  applied?: boolean;
}

type PurchasesMap = Record<string, TourPurchaseReceipt>;

async function sessionUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  return verifyTelegramActorCookieValue(
    cookieStore.get(TELEGRAM_ACTOR_COOKIE)?.value,
  );
}

type OwnedCrew = { id: string; slug: string; metadata: CrewMeta };

async function ownedCrews(userId: string): Promise<OwnedCrew[]> {
  const { data, error } = await supabaseAdmin
    .from("crews")
    .select("id, slug, metadata")
    .eq("owner_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data || []).filter((row) => Boolean(row?.id && row?.slug)).map((row) => ({
    id: row.id,
    slug: row.slug,
    metadata: (row.metadata || {}) as CrewMeta,
  }));
}

async function ownedCrew(userId: string, slug: string, crews?: OwnedCrew[]): Promise<OwnedCrew | null> {
  const available = crews ?? await ownedCrews(userId);
  if (slug) return available.find((crew) => crew.slug === slug) ?? null;
  return available.find((crew) => crew.slug === slug) ?? null;
}

function flagsOf(meta: CrewMeta): Record<string, boolean> {
  const raw = (meta.feature_tour || {}) as Record<string, unknown>;
  const flags: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === "boolean") flags[k] = v;
  }
  return flags;
}

/** The session user's own paid vouchers — read-side for the CTA states. */
async function purchasesOf(userId: string): Promise<PurchasesMap> {
  const { data } = await supabaseAdmin
    .from("users")
    .select("metadata")
    .eq("user_id", userId)
    .maybeSingle();
  const meta = (data?.metadata || {}) as Record<string, unknown>;
  const raw = (meta.feature_tour_purchases || {}) as Record<string, unknown>;
  const out: PurchasesMap = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v && typeof v === "object") out[k] = v as TourPurchaseReceipt;
  }
  return out;
}

export async function GET(request: Request) {
  try {
    const userId = await sessionUserId();
    if (!userId) return NextResponse.json(
      { crewSlug: null, features: {}, purchases: {} },
      { headers: { "Cache-Control": "no-store" } },
    );
    const [crews, purchases] = await Promise.all([
      ownedCrews(userId),
      purchasesOf(userId),
    ]);
    const requestedSlug = new URL(request.url).searchParams.get("crewSlug");
    // A multi-crew owner must choose explicitly; never silently mutate the
    // first crew just because it was created earlier.
    const crew = requestedSlug
      ? crews.find((candidate) => candidate.slug === requestedSlug) ?? null
      : crews.length === 1 ? crews[0] : null;
    return NextResponse.json(
      {
        crews: crews.map(({ slug }) => ({ slug })),
        crewSlug: crew?.slug ?? null,
        features: crew ? flagsOf(crew.metadata) : {},
        purchases,
        requiresCrewSelection: crews.length > 1 && !requestedSlug,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { crewSlug: null, features: {}, purchases: {} },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
}

export async function POST(request: Request) {
  try {
    const userId = await sessionUserId();
    if (!userId) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    const body = (await request.json().catch(() => null)) as
      | { featureKey?: string; value?: unknown; crewSlug?: string }
      | null;
    const requestedSlug = typeof body?.crewSlug === "string" ? body.crewSlug : "";
    if (!requestedSlug) {
      return NextResponse.json({ error: "crew-selection-required" }, { status: 400 });
    }
    const crew = await ownedCrew(userId, requestedSlug);
    if (!crew) {
      return NextResponse.json(
        { error: "not-owner", message: "Этот экипаж не принадлежит вашему аккаунту." },
        { status: 403 },
      );
    }
    const featureKey = typeof body?.featureKey === "string" ? body.featureKey : "";
    if (!featureKey || !TOUR_MENU_FEATURE_KEYS.has(featureKey)) {
      return NextResponse.json({ error: "bad-feature-key" }, { status: 400 });
    }
    if (!tourFeatureSupportsCrew(featureKey, crew.slug)) {
      return NextResponse.json(
        { error: "feature-unavailable", message: "Эта страница пока доступна только экипажу VIP BIKE." },
        { status: 400 },
      );
    }
    if (typeof body?.value !== "boolean") {
      return NextResponse.json({ error: "bad-value" }, { status: 400 });
    }
    const value = body.value;

    // Re-read right before the write (the GET at page load may be stale) and
    // MERGE — the same metadata also carries franchize UI config (menuLinks,
    // theme, contacts): a blind overwrite would nuke the crew's storefront.
    const [{ data: fresh, error: freshReadError }, purchases] = await Promise.all([
      supabaseAdmin.from("crews").select("metadata").eq("id", crew.id).maybeSingle(),
      purchasesOf(userId),
    ]);
    // Never turn a failed metadata read into an empty object and overwrite the
    // crew's storefront configuration.
    if (freshReadError || !fresh) {
      return NextResponse.json({ error: "crew-read-failed" }, { status: 500 });
    }
    const meta = (fresh.metadata || {}) as CrewMeta;
    const nextFlags = { ...flagsOf(meta), [featureKey]: value };
    const merged = { ...meta, feature_tour: nextFlags };

    const { data: updatedCrew, error: updateError } = await supabaseAdmin
      .from("crews")
      .update({ metadata: merged })
      .eq("id", crew.id)
      .select("id")
      .maybeSingle();
    if (updateError || !updatedCrew) {
      return NextResponse.json({ error: "write-failed" }, { status: 500 });
    }

    // The crew VM includes filtered menuLinks and is memoized independently
    // from this API route. Bust this instance, then invalidate the crew layout
    // so the next navigation renders the newly enabled/hidden menu entry.
    invalidateFranchizeCatalogMemo(crew.slug);
    revalidatePath(`/franchize/${crew.slug}`, "layout");

    // Voucher redemption: the owner toggled ON something they PAID for while
    // crew-less. Mark the receipt applied — no charge, honest bookkeeping.
    const receipt = purchases[featureKey];
    if (value && receipt && receipt.status === "active" && receipt.applied !== true) {
      const { data: freshUser, error: userReadError } = await supabaseAdmin
        .from("users")
        .select("metadata")
        .eq("user_id", userId)
        .maybeSingle();
      if (userReadError || !freshUser) {
        return NextResponse.json(
          { ok: true, crewSlug: crew.slug, features: nextFlags, purchases, receiptWarning: true },
          { headers: { "Cache-Control": "no-store" } },
        );
      }
      const userMeta = (freshUser.metadata || {}) as Record<string, unknown>;
      const nextPurchases = {
        ...((userMeta.feature_tour_purchases || {}) as Record<string, TourPurchaseReceipt>),
        [featureKey]: { ...receipt, applied: true, crew_slug: crew.slug },
      };
      const { data: updatedUser, error: receiptUpdateError } = await supabaseAdmin
        .from("users")
        .update({ metadata: { ...userMeta, feature_tour_purchases: nextPurchases } })
        .eq("user_id", userId)
        .select("user_id")
        .maybeSingle();
      if (receiptUpdateError || !updatedUser) {
        return NextResponse.json(
          { ok: true, crewSlug: crew.slug, features: nextFlags, purchases, receiptWarning: true },
          { headers: { "Cache-Control": "no-store" } },
        );
      }
      purchases[featureKey] = nextPurchases[featureKey];
    }

    return NextResponse.json({ ok: true, crewSlug: crew.slug, features: nextFlags, purchases });
  } catch {
    return NextResponse.json({ error: "internal" }, { status: 500 });
  }
}
