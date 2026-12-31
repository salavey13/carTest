"use client";

import type { ReactNode } from "react";
import { useAppContext } from "@/contexts/AppContext";

const TELEGRAM_ENTRY = "https://t.me/oneBikePlsBot/app?startapp=desinfection";

type Props = {
  children: ReactNode;
  className: string;
  href?: string;
};

/**
 * Public browser visitors get a Telegram entry point. Once Telegram initData
 * has been verified and its users row is present, that entry point disappears:
 * the visitor is already inside the app and the extra button is misleading.
 */
export function DesinfectionTelegramCta({ children, className, href = TELEGRAM_ENTRY }: Props) {
  const { isAuthenticated, isInTelegramContext, isAuthenticating, isLoading, dbUser } = useAppContext();

  if (isInTelegramContext && isAuthenticated && dbUser?.user_id) return null;
  if (isInTelegramContext && (isAuthenticating || isLoading)) return null;

  return (
    <a
      href={href}
      className={className}
      aria-label={isInTelegramContext ? "Повторить подключение Telegram" : undefined}
    >
      {isInTelegramContext ? "Повторить подключение" : children}
    </a>
  );
}
