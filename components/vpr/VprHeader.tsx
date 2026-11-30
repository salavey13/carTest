"use client";

import { BookOpen, Info } from "lucide-react";
import { useRouter } from "next/navigation";
import { TimerDisplay } from "@/components/TimerDisplay";
import { getVprCheatsheetHref } from "@/lib/vprCheatsheet";

interface VprHeaderProps {
  subjectName: string | undefined;
  variantNumber?: number | null;
  showDescriptionButton: boolean;
  isDescriptionShown: boolean;
  onToggleDescription: () => void;
  timerKey: number;
  timeLimit: number;
  onTimeUp: () => void;
  isTimerRunning: boolean;
  subjectSlug?: string;
}

export function VprHeader({
  subjectName,
  variantNumber,
  showDescriptionButton,
  isDescriptionShown,
  onToggleDescription,
  timerKey,
  timeLimit,
  onTimeUp,
  isTimerRunning,
  subjectSlug = "general",
}: VprHeaderProps) {
  const router = useRouter();
  return (
    <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 text-center sm:text-left">
        <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-zinc-500">живой вариант</p>
        <h1 className="truncate text-xl font-black tracking-tight text-white md:text-2xl">
          {subjectName || "Загрузка…"}
        </h1>
        {variantNumber ? (
          <span className="mt-1 inline-flex rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300">
            вариант {variantNumber}
          </span>
        ) : null}
      </div>
      <div className="flex items-center justify-center gap-2">
        {showDescriptionButton && (
          <button
            type="button"
            onClick={onToggleDescription}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition ${
              isDescriptionShown
                ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-300"
                : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:text-white"
            }`}
            title={isDescriptionShown ? "Скрыть описание" : "О чём тест"}
            aria-pressed={isDescriptionShown}
          >
            <Info className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => router.push(getVprCheatsheetHref(subjectSlug))}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-900 px-3 text-[11px] font-bold uppercase tracking-wider text-zinc-300 transition hover:border-cyan-500/40 hover:text-white"
        >
          <BookOpen className="h-3.5 w-3.5 text-cyan-400" />
          Шпаргалка
        </button>
        <TimerDisplay
          key={timerKey}
          initialTime={timeLimit}
          onTimeUp={onTimeUp}
          isRunning={isTimerRunning}
        />
      </div>
    </div>
  );
}
