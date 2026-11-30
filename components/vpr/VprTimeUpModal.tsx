import { motion, AnimatePresence } from "framer-motion";
import { TimerOff } from "lucide-react";

interface VprTimeUpModalProps {
  show: boolean;
  onConfirm: () => void;
}

export function VprTimeUpModal({ show, onConfirm }: VprTimeUpModalProps) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="w-full max-w-sm rounded-3xl border border-red-500/40 bg-[#0b0f17] p-7 text-center text-zinc-100 shadow-[0_0_60px_rgba(239,68,68,0.18)]"
            initial={{ scale: 0.86, y: 16, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
          >
            <motion.div
              animate={{ scale: [1, 1.08, 1] }}
              transition={{ duration: 1.2, repeat: Infinity }}
              className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/15"
            >
              <TimerOff className="h-7 w-7 text-red-400" />
            </motion.div>
            <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-red-300">00:00</p>
            <h3 className="mt-2 text-2xl font-black text-white">Время вышло</h3>
            <p className="mb-6 mt-2 text-sm leading-relaxed text-zinc-400">
              Час на вариант закончился. Ответы, которые успел дать, уже в зачёте.
            </p>
            <button
              type="button"
              onClick={onConfirm}
              className="w-full rounded-xl bg-white py-3 text-sm font-black text-black transition hover:bg-zinc-200"
            >
              Смотреть итог
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
