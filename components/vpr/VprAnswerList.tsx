"use client";

import { useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { AlertCircle, CheckCircle2, XCircle } from "lucide-react";
import { VprAnswerData } from "@/app/vpr-test/[subjectId]/page";

function hashSeed(n: number): number {
  let h = (n ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 2246822507) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let s = (hashSeed(seed) % 2147483647) || 1;
  const rand = () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const LETTERS = "АБВГДЕЖЗИК";

interface VprAnswerListProps {
  answers: VprAnswerData[];
  selectedAnswerId: number | null;
  showFeedback: boolean;
  timeUpModal: boolean;
  handleAnswer: (answer: VprAnswerData) => void;
  isDummyModeActive: boolean;
}

export function VprAnswerList({
  answers,
  selectedAnswerId,
  showFeedback,
  timeUpModal,
  handleAnswer,
  isDummyModeActive,
}: VprAnswerListProps) {
  const displayAnswers = useMemo(() => {
    const real = (answers || []).filter((a) => !/^\[.*\]/.test(a.text));
    return seededShuffle(real, real[0]?.question_id || 1);
  }, [answers]);

  const locked = isDummyModeActive || showFeedback || timeUpModal;

  useEffect(() => {
    if (locked || displayAnswers.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      const n = Number(e.key);
      if (!Number.isInteger(n) || n < 1 || n > displayAnswers.length) return;
      e.preventDefault();
      handleAnswer(displayAnswers[n - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [displayAnswers, handleAnswer, locked]);

  if (!answers?.some((a) => !/^\[.*\]/.test(a.text))) {
    return (
      <div className="my-6 rounded-2xl border border-dashed border-zinc-700 bg-zinc-950/60 p-6 text-center">
        <AlertCircle className="mx-auto mb-3 h-8 w-8 text-zinc-600" />
        <p className="text-sm text-zinc-400">
          Здесь нет вариантов — вопрос с рисунком или свободным ответом.
          <br />
          Жми «Дальше», когда готов.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {displayAnswers.map((answer, index) => {
          const isSelected = answer.id === selectedAnswerId;
          const isCorrect = answer.is_correct;
          const highlightCorrect = (showFeedback && isCorrect) || (isDummyModeActive && isCorrect);
          const highlightWrong = showFeedback && isSelected && !isCorrect;
          return (
            <motion.button
              key={answer.id}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
              whileHover={!locked ? { y: -2 } : undefined}
              whileTap={!locked ? { scale: 0.985 } : undefined}
              disabled={locked}
              onClick={() => handleAnswer(answer)}
              className={`relative min-h-[68px] rounded-2xl border p-4 text-left text-[15px] font-medium leading-snug transition-colors ${
                highlightCorrect
                  ? "border-green-400/70 bg-green-950/40 text-green-100"
                  : highlightWrong
                    ? "border-red-400/70 bg-red-950/40 text-red-100"
                    : isSelected
                      ? "border-cyan-400/70 bg-cyan-950/30 text-white"
                      : "border-zinc-800 bg-zinc-950/80 text-zinc-200 hover:border-zinc-600 hover:bg-zinc-900"
              } ${locked && !highlightCorrect && !highlightWrong ? "opacity-80" : ""} disabled:cursor-default`}
            >
              <span
                className={`mr-2 inline-flex h-6 min-w-6 items-center justify-center rounded-md border px-1.5 font-mono text-[11px] font-bold ${
                  highlightCorrect
                    ? "border-green-400/40 text-green-300"
                    : highlightWrong
                      ? "border-red-400/40 text-red-300"
                      : "border-zinc-700 bg-zinc-900 text-zinc-400"
                }`}
              >
                {LETTERS[index] || index + 1}
              </span>
              {answer.text}
              {highlightCorrect && <CheckCircle2 className="absolute right-3 top-3 h-4 w-4 text-green-400" />}
              {highlightWrong && <XCircle className="absolute right-3 top-3 h-4 w-4 text-red-400" />}
            </motion.button>
          );
        })}
      </div>
      {!locked && (
        <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-600">
          клавиши 1–{displayAnswers.length} — ответ сразу
        </p>
      )}
    </div>
  );
}
