import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import { Lightbulb, XOctagon, CheckCircle, ArrowRight } from "lucide-react";

interface ExplanationDisplayProps {
  explanation: string | null;
  isCorrect: boolean;
  onNext: () => void;
  isLastQuestion: boolean;
  isDummyModeExplanation?: boolean;
}

export function ExplanationDisplay({
  explanation,
  isCorrect,
  onNext,
  isLastQuestion,
  isDummyModeExplanation = false,
}: ExplanationDisplayProps) {
  const tone = isDummyModeExplanation
    ? { border: "border-yellow-500/40", bg: "bg-yellow-950/25", text: "text-yellow-300", title: "Подсказка" }
    : isCorrect
      ? { border: "border-green-500/40", bg: "bg-green-950/25", text: "text-green-300", title: "Верно" }
      : { border: "border-red-500/40", bg: "bg-red-950/25", text: "text-red-300", title: "Мимо" };
  const Icon = isDummyModeExplanation ? Lightbulb : isCorrect ? CheckCircle : XOctagon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.25 }}
      className={`mt-6 overflow-hidden rounded-2xl border p-4 ${tone.border} ${tone.bg}`}
    >
      <div className="mb-2 flex items-center gap-2">
        <Icon className={`h-5 w-5 shrink-0 ${tone.text}`} />
        <h3 className={`text-base font-black ${tone.text}`}>{tone.title}</h3>
      </div>
      <div className="prose prose-invert prose-sm mb-4 max-w-none text-zinc-300 prose-p:my-1 prose-img:my-3 prose-img:h-auto prose-img:max-w-full prose-img:rounded-md">
        {explanation ? <ReactMarkdown>{explanation}</ReactMarkdown> : <p>Разбора к этому вопросу нет.</p>}
      </div>
      <button
        type="button"
        onClick={onNext}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-black text-black transition hover:bg-zinc-200 sm:w-auto"
      >
        {isLastQuestion ? "Итог" : "Дальше"}
        <ArrowRight className="h-4 w-4" />
      </button>
    </motion.div>
  );
}
