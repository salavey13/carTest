"use client";

import { motion } from "framer-motion";

export function VprLoadingIndicator() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#030712] text-zinc-200">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(#22d3ee 1px, transparent 1px), linear-gradient(90deg, #22d3ee 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div className="relative flex flex-col items-center">
        <motion.div
          className="mb-5 h-14 w-14 rounded-2xl border border-cyan-400/40"
          animate={{ rotate: 360 }}
          transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
        >
          <motion.div
            className="m-3 h-8 w-8 rounded-lg bg-cyan-400"
            animate={{ scale: [0.7, 1, 0.7], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.4, repeat: Infinity }}
          />
        </motion.div>
        <p className="text-sm font-semibold text-white">Собираем вариант</p>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-500">вопросы, таймер, шпаргалка рядом</p>
      </div>
    </div>
  );
}
