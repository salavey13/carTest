"use client";

import { Share2 } from "lucide-react";

const FALLBACK = "https://t.me/oneBikePlsBot/desinfection";

/** Only direct HTTPS Telegram URLs may enter the public share link. */
export function DesinfectionShare({ url }: { url?: string }) {
  let destination = FALLBACK;
  try {
    const parsed = new URL(url || FALLBACK);
    if (parsed.protocol === "https:" && parsed.hostname.toLowerCase() === "t.me" && !parsed.username && !parsed.password && parsed.pathname !== "/share/url") destination = parsed.href;
  } catch { /* malformed metadata falls back to the canonical Mini App */ }

  const share = new URL("https://t.me/share/url");
  share.searchParams.set("url", destination);
  share.searchParams.set("text", "ЧИСТО. — санитарные услуги в Нижнем Новгороде");

  return <a className="toxic-share" href={share.href} target="_blank" rel="noopener noreferrer" aria-label="Поделиться в Telegram" title="Поделиться в Telegram"><Share2 size={20} aria-hidden="true"/></a>;
}
