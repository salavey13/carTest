// tests/franchize/wall-instagram.spec.ts
//
// Instagram-превью в постах стены: pure-парсер ссылок → shortcode + kind
// (unit) + source-контракт рендера в CommunityWallClient (ленивая карточка →
// официальный embed) + тег shortcodes в metadata при создании поста.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  extractInstagramRefs,
  extractInstagramShortcodes,
  instagramEmbedUrl,
  instagramPostUrl,
  isInstagramShortcode,
  WALL_INSTAGRAM_MAX,
} from "@/app/franchize/lib/wall-instagram";

const CLIENT = "app/franchize/[slug]/community/CommunityWallClient.tsx";
const ACTION = "app/franchize/server-actions/community-wall.ts";

describe("extractInstagramRefs", () => {
  it("empty / hostile input", () => {
    expect(extractInstagramRefs("")).toEqual([]);
    expect(extractInstagramRefs("   ")).toEqual([]);
    expect(extractInstagramRefs("javascript:alert(1) https://evil.com/p/AAAAAA")).toEqual([]);
  });

  it("classic /p/<code> form", () => {
    expect(extractInstagramRefs("пост тут https://www.instagram.com/p/C_xYzAbCdEf/")).toEqual([
      { shortcode: "C_xYzAbCdEf", kind: "post" },
    ]);
  });

  it("/reel/ and /reels/ → kind reel", () => {
    expect(extractInstagramRefs("https://www.instagram.com/reel/C_xYzAbCdEf/")).toEqual([
      { shortcode: "C_xYzAbCdEf", kind: "reel" },
    ]);
    expect(extractInstagramRefs("https://www.instagram.com/reels/C_xYzAbCdEf/")).toEqual([
      { shortcode: "C_xYzAbCdEf", kind: "reel" },
    ]);
  });

  it("/tv/<code> → legacy post", () => {
    expect(extractInstagramRefs("https://www.instagram.com/tv/C_xYzAbCdEf/")).toEqual([
      { shortcode: "C_xYzAbCdEf", kind: "post" },
    ]);
  });

  it("www-less host and query params (?igsh, ?utm) do not break the code", () => {
    expect(extractInstagramRefs("https://instagram.com/p/C_xYzAbCdEf/?igsh=MTk4zQ%3D%3D")).toEqual([
      { shortcode: "C_xYzAbCdEf", kind: "post" },
    ]);
    expect(extractInstagramRefs("https://www.instagram.com/reel/C_xYzAbCdEf/?utm_source=ig_web")).toEqual([
      { shortcode: "C_xYzAbCdEf", kind: "reel" },
    ]);
  });

  it("trailing punctuation is trimmed", () => {
    expect(extractInstagramRefs("…вот работа https://www.instagram.com/reel/C_xYzAbCdEf/.")).toEqual([
      { shortcode: "C_xYzAbCdEf", kind: "reel" },
    ]);
  });

  it("invalid codes (charset/length) are rejected", () => {
    // 5 символов — короткий, 26 — длинный, с $ — чужой charset
    expect(extractInstagramRefs("https://www.instagram.com/p/C_xYz/")).toEqual([]);
    expect(extractInstagramRefs("https://www.instagram.com/p/C_xYzAbCdEf1234567890abcde/")).toEqual([]);
    expect(extractInstagramRefs("https://www.instagram.com/p/C_xYzAbC$Ef/")).toEqual([]);
    expect(isInstagramShortcode("C_xYzAbCdEf")).toBe(true);
    expect(isInstagramShortcode("C_xYz")).toBe(false);
  });

  it("stories / explore / share / embed forms are ignored (stay plain links)", () => {
    expect(extractInstagramRefs("https://www.instagram.com/stories/crew/123456/")).toEqual([]);
    expect(extractInstagramRefs("https://www.instagram.com/explore/tags/reels/")).toEqual([]);
    expect(extractInstagramRefs("https://www.instagram.com/share/reel/C_xYzAbCdEf/")).toEqual([]);
    expect(extractInstagramRefs("https://www.instagram.com/p/C_xYzAbCdEf/embed/")).toEqual([]);
  });

  it("non-instagram links are ignored", () => {
    expect(extractInstagramRefs("https://vimeo.com/123456789 и https://youtu.be/dQw4w9WgXcQ")).toEqual([]);
  });

  it("http (non-https) links are ignored", () => {
    expect(extractInstagramRefs("http://www.instagram.com/p/C_xYzAbCdEf/")).toEqual([]);
  });

  it("dedupes repeats, caps at WALL_INSTAGRAM_MAX, keeps text order", () => {
    const two = "https://www.instagram.com/p/C_xYzAbCdEf/ и https://instagram.com/p/C_xYzAbCdEf";
    expect(extractInstagramRefs(two)).toEqual([{ shortcode: "C_xYzAbCdEf", kind: "post" }]);
    const three =
      "https://www.instagram.com/p/C_xYzAbCdEf/ https://www.instagram.com/reel/C9bZkp7q19f0 https://www.instagram.com/p/CkJQP7kiw5Fk";
    expect(extractInstagramRefs(three)).toHaveLength(WALL_INSTAGRAM_MAX);
    expect(extractInstagramShortcodes(three)).toEqual(["C_xYzAbCdEf", "C9bZkp7q19f0"]);
    // limit=0 → nothing
    expect(extractInstagramRefs(three, 0)).toEqual([]);
    // order follows the text
    expect(extractInstagramShortcodes(three.split(" ").reverse().join(" "))).toEqual([
      "CkJQP7kiw5Fk",
      "C9bZkp7q19f0",
    ]);
  });
});

describe("instagram*Url builders", () => {
  it("embed goes through the official /p/<code>/embed/captioned endpoint", () => {
    expect(instagramEmbedUrl({ shortcode: "C_xYzAbCdEf", kind: "post" })).toBe(
      "https://www.instagram.com/p/C_xYzAbCdEf/embed/captioned/",
    );
    // reel embeds via the same canonical /p/ endpoint
    expect(instagramEmbedUrl({ shortcode: "C_xYzAbCdEf", kind: "reel" })).toBe(
      "https://www.instagram.com/p/C_xYzAbCdEf/embed/captioned/",
    );
  });

  it("open-in-ig link keeps the reel kind", () => {
    expect(instagramPostUrl({ shortcode: "C_xYzAbCdEf", kind: "reel" })).toBe(
      "https://www.instagram.com/reel/C_xYzAbCdEf/",
    );
    expect(instagramPostUrl({ shortcode: "C_xYzAbCdEf", kind: "post" })).toBe(
      "https://www.instagram.com/p/C_xYzAbCdEf/",
    );
  });
});

describe("wall instagram render contract (source assertions)", () => {
  const src = readFileSync(CLIENT, "utf8");

  it("PostCard renders WallInstagramEmbeds right after WallPostVideos", () => {
    const videosIdx = src.indexOf("<WallPostVideos body={post.body ?? \"\"} />");
    const igIdx = src.indexOf("<WallInstagramEmbeds body={post.body ?? \"\"} />");
    expect(videosIdx).toBeGreaterThan(-1);
    expect(igIdx).toBeGreaterThan(videosIdx);
  });

  it("embed is the official IG host, lazy, and gated behind user tap", () => {
    expect(src).toContain("instagramEmbedUrl(ig)");
    expect(src).toContain("loading=\"lazy\"");
    expect(src).toContain("allowFullScreen");
    // nothing loads from instagram.com before the user taps the card
    expect(src).toContain("setOpen(true)");
  });

  it("fallback: link-chip card survives a broken embed", () => {
    expect(src).toContain("setFailed(true)");
    expect(src).toContain("instagramPostUrl(ig)");
  });
});

describe("post creation tags instagram shortcodes in metadata", () => {
  const action = readFileSync(ACTION, "utf8");

  it("createCommunityPostAction merges instagram_post into metadata", () => {
    expect(action).toContain("extractInstagramShortcodes(finalBody)");
    expect(action).toContain("metadataInsert.instagram_post = igShortcodes");
    // idempotency nonce is preserved by the merge
    expect(action).toContain("metadataInsert.client_nonce = clientNonce");
  });
});
