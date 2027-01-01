"use client";

import type { ReactNode, MouseEvent } from "react";
import { useAppContext } from "@/contexts/AppContext";

const TELEGRAM_ENTRY = "https://t.me/oneBikePlsBot/desinfection";

type Props = {
  children: ReactNode;
  className: string;
  href?: string;
  /** Optional side-effect on click (e.g. service enquiry lead enrichment). Does not block navigation. */
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
};

/**
 * Public browser visitors get a Telegram entry point. Once Telegram initData
 * has been verified and its users row is present, that entry point disappears:
 * the visitor is already inside the app and the extra button is misleading.
 */
export function DesinfectionTelegramCta({ children, className, href = TELEGRAM_ENTRY, onClick }: Props) {
  const { isAuthenticated, isInTelegramContext, isAuthenticating, isLoading, dbUser } = useAppContext();

  if (isInTelegramContext && isAuthenticated && dbUser?.user_id) return null;
  if (isInTelegramContext && (isAuthenticating || isLoading)) return null;

  return (
    <a
      href={href}
      className={className}
      onClick={onClick}
      aria-label={isInTelegramContext ? "Повторить подключение Telegram" : undefined}
    >
      {isInTelegramContext ? "Повторить подключение" : children}
    </a>
  );
}
