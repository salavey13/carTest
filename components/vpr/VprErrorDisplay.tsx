import { XCircle } from "lucide-react";

interface VprErrorDisplayProps {
  error: string | null;
  onRetry?: () => void;
}

export function VprErrorDisplay({ error, onRetry }: VprErrorDisplayProps) {
  if (!error) return null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#030712] p-4 text-zinc-200">
      <div className="w-full max-w-md rounded-2xl border border-red-500/40 bg-zinc-950 p-6 text-center shadow-[0_0_40px_rgba(239,68,68,0.12)]">
        <XCircle className="mx-auto mb-4 h-12 w-12 text-red-400" />
        <h2 className="mb-2 text-xl font-black text-white">Тест не открылся</h2>
        <p className="mb-5 text-sm leading-relaxed text-zinc-400">{error}</p>
        <button
          type="button"
          onClick={onRetry ? onRetry : () => window.location.reload()}
          className="w-full rounded-xl bg-white px-4 py-3 text-sm font-black text-black transition hover:bg-zinc-200"
        >
          {onRetry ? "Попробовать снова" : "Обновить страницу"}
        </button>
      </div>
    </div>
  );
}
