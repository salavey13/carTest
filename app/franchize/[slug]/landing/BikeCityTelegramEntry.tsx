"use client";
import { useAppContext } from "@/contexts/AppContext";

export function BikeCityTelegramEntry({ href }: { href: string }) {
  const { dbUser } = useAppContext();
  if (dbUser?.user_id) return null;
  return <a href={href} target="_blank" rel="noreferrer noopener" className="inline-flex min-h-14 items-center justify-center gap-3 border border-white/35 bg-black/20 px-7 text-sm font-bold text-white backdrop-blur transition hover:border-white hover:bg-white/10">Открыть в Telegram <span aria-hidden="true">↗</span></a>;
}
