import { describe, expect, it } from "vitest";
import { localImageSrc, supabaseUrlFromLocal } from "@/lib/image-fallback";

describe("Supabase image URL resolution", () => {
  it("uses the real public Storage URL instead of a missing same-origin mirror route", () => {
    const url = "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga-logo-transparent.png";
    expect(localImageSrc(url)).toBe(url);
    expect(localImageSrc("/images/local.webp")).toBe("/images/local.webp");
  });

  it("still resolves legacy mirror paths using the configured Supabase project URL", () => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://inmctohsodgdohamhzag.supabase.co";
    expect(supabaseUrlFromLocal("/supabase-mirror/carpix/technoliga-logo-transparent.png")).toBe(
      `${supabaseUrl}/storage/v1/object/public/carpix/technoliga-logo-transparent.png`,
    );
  });
});
