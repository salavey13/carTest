// tests/franchize/community-wall-league-feed.spec.ts
//
// Лига на волне парента (reels league, 2026-12-18): чистый парсер
// metadata.league.children + source-контракты — union-запрос ленты, чип
// факультета в карточке, read-only гейтинг чужих постов (комментарии и
// модерация — только на своей волне, сердечки лигою-wide).

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  leagueChildrenSlugs,
  WALL_LEAGUE_CHILDREN_CAP,
} from "@/app/franchize/lib/community-wall";

const ACTION = "app/franchize/server-actions/community-wall.ts";
const CLIENT = "app/franchize/[slug]/community/CommunityWallClient.tsx";

describe("leagueChildrenSlugs", () => {
  it("parses the live shape: slugs list under metadata.league.children", () => {
    const metadata = { league: { children: ["reels-ugc", "reels-ai-factory", "reels-mama"] } };
    expect(leagueChildrenSlugs(metadata)).toEqual(["reels-ugc", "reels-ai-factory", "reels-mama"]);
  });

  it("empty / hostile input → [] (no league = plain own-crew feed)", () => {
    expect(leagueChildrenSlugs(null)).toEqual([]);
    expect(leagueChildrenSlugs(undefined)).toEqual([]);
    expect(leagueChildrenSlugs({})).toEqual([]);
    expect(leagueChildrenSlugs({ league: {} })).toEqual([]);
    expect(leagueChildrenSlugs({ league: { children: "reels-ugc" } })).toEqual([]);
    expect(leagueChildrenSlugs({ league: { children: [42, null, true] } })).toEqual([]);
  });

  it("rejects garbage slugs, dedupes, trims, lowercases", () => {
    expect(leagueChildrenSlugs({ league: { children: ["", "  ", "../etc", "a".repeat(50)] } })).toEqual([]);
    expect(
      leagueChildrenSlugs({ league: { children: ["Reels-Ugc ", "reels-ugc", "reels-mama"] } }),
    ).toEqual(["reels-ugc", "reels-mama"]);
  });

  it("caps at WALL_LEAGUE_CHILDREN_CAP", () => {
    const many = Array.from({ length: 100 }, (_, i) => `faculty-${i}`);
    expect(leagueChildrenSlugs({ league: { children: many } })).toHaveLength(WALL_LEAGUE_CHILDREN_CAP);
  });
});

describe("league feed source contracts", () => {
  it("feed query unions children into one keyset; author filter scopes back to own crew", () => {
    const src = readFileSync(ACTION, "utf8");
    expect(src).toContain(".in(\"crew_id\", scopeCrewIds)");
    expect(src).toContain("leagueChildrenSlugs");
    expect(src).toMatch(/authorId\s*\n\s*\?\s*\[\]/);
    // child crews resolved by slug → id for the chip map
    expect(src).toContain('.from("crews")\n      .select("id, slug, name")\n      .in("slug", childSlugs)');
  });

  it("all WallPostView builders set sourceCrew (feed fills it, single-post views stay null)", () => {
    const src = readFileSync(ACTION, "utf8");
    expect(src).toContain("sourceCrew: childCrew ? { slug: childCrew.slug, name: childCrew.name ?? \"Факультет\" } : null");
    expect(src).toContain("sourceCrew: null");
  });

  it("foreign posts: crew chip links to the faculty wall, moderation and composer hidden", () => {
    const src = readFileSync(CLIENT, "utf8");
    expect(src).toContain("const foreignCrew = post.sourceCrew && post.sourceCrew.slug !== slug ? post.sourceCrew : null;");
    // chip → child community page
    expect(src).toContain("href={`/franchize/${foreignCrew.slug}/community`}");
    // moderation (pin/hide/delete) suppressed on foreign cards
    expect(src).toContain("{!foreignCrew && (canModerate || isOwnPost) && (");
    expect(src).toContain("{!foreignCrew && canModerate && (");
    expect(src).toContain("const postCrewSlug = foreignCrew?.slug ?? slug;");
    expect(src).toContain("href={`/franchize/${postCrewSlug}/rider/${post.author.userId}`}");
    // composer + reply suppressed, hint points to the faculty wall
    expect(src).toContain("{expanded && viewer?.userId && !foreignCrew && (");
    expect(src).toContain("Комментарии — на волне факультета");
    // geo chip leads to the child crew map, meetup button suppressed
    expect(src).toContain("href={`/franchize/${foreignCrew?.slug ?? slug}/map-riders?post=${post.id}`}");
    expect(src).toContain("{!foreignCrew && props.onMakeMeetupPoint ? (");
  });

  it("reactions stay league-wide (no foreign gate on ReactionBar)", () => {
    const src = readFileSync(CLIENT, "utf8");
    expect(src).toContain("canReact={!!viewer?.userId}");
  });
});
