"use client";

import { motion } from "framer-motion";

interface VprProgressIndicatorProps {
  current: number;
  total: number;
}

export const VprProgressIndicator = ({ current, total }: VprProgressIndicatorProps) => {
  if (total === 0) return null;
  const donePct = Math.round((current / total) * 100);
  const compact = total > 16;

  return (
    <div className="mb-6">
      <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
        <span>
          идёшь по варианту <span className="text-zinc-300">{current + 1}/{total}</span>
        </span>
        <span>{donePct}% позади</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full border border-zinc-800 bg-zinc-900">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-violet-400"
          initial={false}
          animate={{ width: `${Math.max((current / total) * 100, current === 0 ? 6 : 0)}%` }}
          transition={{ type: "spring", stiffness: 140, damping: 22 }}
        />
      </div>
      {!compact && (
        <div className="mt-3 flex gap-1">
          {Array.from({ length: total }).map((_, index) => (
            <span
              key={index}
              title={`Вопрос ${index + 1}`}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                index < current ? "bg-cyan-400" : index === current ? "bg-white" : "bg-zinc-800"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};
