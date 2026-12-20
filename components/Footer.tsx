"use client";

import { motion } from "framer-motion";
import { Gift, Heart, ExternalLink, Code, Sparkles, ShieldQuestion, FileText, Bolt, BrainCircuit, Network, Rocket } from "lucide-react";
import { useAppContext } from "@/contexts/AppContext";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaGithub, FaTelegram } from "react-icons/fa6";

export default function Footer() {
  const { tg, isInTelegramContext } = useAppContext();
  const pathname = usePathname();

  const handleShare = () => {
    const shareUrl =
      "https://t.me/share/url?url=" +
      encodeURIComponent("https://t.me/oneSitePlsBot/app") +
      "&text=" +
      encodeURIComponent("Зацени oneSitePls — твой ИИ-дев ассистент в Телеграме!");

    if (isInTelegramContext && tg) {
      tg.openLink(shareUrl);
      return;
    }

    window.open(shareUrl, "_blank");
  };

  if (pathname?.startsWith("/franchize")) {
    return (
      <footer className="border-t border-border bg-background/90 py-2">
        <div className="mx-auto flex max-w-7xl items-center justify-center px-4 text-center text-[11px] text-muted-foreground">
          oneSitePls :: Nexus-ready operator stack ::{" "}
          <Link href="/nexus" className="ml-1 underline-offset-2 hover:underline">
            /nexus
          </Link>
        </div>
      </footer>
    );
  }

  const subtleLinkClass =
    "inline-flex min-h-9 items-center gap-2 rounded-lg px-2.5 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-white";

  const modules = [
    { href: "/repo-xml", label: "Супервайб Студия", icon: Sparkles },
    { href: "/nexus", label: "Нексус Хаб", icon: Network },
    { href: "/selfdev/gamified", label: "КиберДев ОС", icon: BrainCircuit },
    { href: "/p-plan", label: "Вайб-план", icon: Code },
    { href: "/cybervibe", label: "КиберВайб апгрейд", icon: Bolt },
  ];

  return (
    <footer className="relative isolate overflow-hidden border-t border-slate-200 bg-[#f7f8fb] text-slate-950 dark:border-white/10 dark:bg-[#090b12] dark:text-white">
      <div className="pointer-events-none absolute -right-32 -top-48 h-[28rem] w-[28rem] rounded-full bg-indigo-400/10 blur-[110px] dark:bg-violet-500/10" />
      <div className="pointer-events-none absolute -left-40 bottom-0 h-72 w-72 rounded-full bg-cyan-400/[0.08] blur-[100px]" />
      <div className="relative mx-auto max-w-7xl px-5 pb-7 pt-12 sm:px-8 sm:pt-16 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr_1fr_1fr] lg:gap-8">
          <section className="max-w-sm">
            <Link href="/" className="group inline-flex items-center gap-3 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500">
              <span className="grid h-11 w-11 place-items-center rounded-2xl border border-orange-400/30 bg-orange-400/10 text-orange-500 shadow-sm transition group-hover:-rotate-6">
                <Rocket className="h-5 w-5" />
              </span>
              <span className="text-xl font-black tracking-tight">oneSitePls<span className="text-orange-500">.</span></span>
            </Link>
            <p className="mt-5 text-sm leading-7 text-slate-600 dark:text-slate-400">
              ИИ-дев студия и рабочая платформа: от идеи и интерфейса до продукта, команды и автоматизации.
            </p>
            <button onClick={handleShare} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-slate-950/10 transition hover:-translate-y-0.5 hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:bg-white dark:text-slate-950 dark:hover:bg-indigo-100">
              {isInTelegramContext ? <Gift className="h-4 w-4" /> : <FaTelegram className="h-4 w-4" />}
              {isInTelegramContext ? "Поделиться платформой" : "Открыть Telegram"}
            </button>
          </section>

          <nav aria-label="Ключевые модули">
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Платформа</h3>
            <ul className="mt-4 space-y-1">
              {modules.map(({ href, label, icon: Icon }) => (
                <li key={href}><Link href={href} className={subtleLinkClass}><Icon className="h-4 w-4 shrink-0 text-indigo-500" />{label}</Link></li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Ресурсы">
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Ресурсы</h3>
            <ul className="mt-4 space-y-1">
              <li><Link href="/about" className={subtleLinkClass}><ExternalLink className="h-4 w-4" />О проекте</Link></li>
              <li><a href="https://t.me/oneSitePlsBot" target="_blank" rel="noopener noreferrer" className={subtleLinkClass}><FaTelegram className="h-4 w-4" />Telegram-бот</a></li>
              <li><a href="https://github.com/salavey13/carTest" target="_blank" rel="noopener noreferrer" className={subtleLinkClass}><FaGithub className="h-4 w-4" />GitHub-репозиторий</a></li>
              <li><Link href="/donate" className={subtleLinkClass}><Heart className="h-4 w-4 text-rose-500" />Поддержать проект</Link></li>
              <li><Link href="/veritasium" className={subtleLinkClass}><BrainCircuit className="h-4 w-4 text-cyan-500" />Озарения Veritasium</Link></li>
            </ul>
          </nav>

          <section>
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">На связи</h3>
            <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-400">Идеи лучше работают, когда ими делятся. Открой бота или отправь платформу тому, кому она пригодится.</p>
            <a href="https://t.me/oneSitePlsBot" target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold transition hover:border-indigo-400 hover:text-indigo-700 dark:border-white/15 dark:bg-white/[0.04] dark:hover:text-indigo-300">
              Запустить бота <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </section>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-slate-200 pt-5 text-xs text-slate-500 dark:border-white/10 dark:text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} oneSitePls <span className="mx-1.5 text-slate-300 dark:text-slate-700">/</span> Built to ship useful things.</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link href="/privacy-policy" className="transition hover:text-slate-900 dark:hover:text-white"><ShieldQuestion className="mr-1 inline h-3.5 w-3.5" />Конфиденциальность</Link>
            <Link href="https://github.com/salavey13/carTest/blob/main/LICENSE" target="_blank" rel="noopener noreferrer" className="transition hover:text-slate-900 dark:hover:text-white"><FileText className="mr-1 inline h-3.5 w-3.5" />MIT License</Link>
            <span className="font-medium tracking-wide">SALAVEY13</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
