"use client";

import { useState } from "react";
import { Check, ClipboardCopy, AlertCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

type AiHelpCopyButtonProps = {
  prompt: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
};

export function AiHelpCopyButton({
  prompt,
  label = "AI-помощь · скопировать запрос",
  copiedLabel = "Запрос скопирован",
  className,
}: AiHelpCopyButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  const copyPrompt = async () => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API is unavailable");
      }
      await navigator.clipboard.writeText(prompt);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" onClick={copyPrompt} className={className}>
        {status === "copied" ? <Check className="mr-2 h-4 w-4" /> : <Sparkles className="mr-2 h-4 w-4" />}
        {status === "copied" ? copiedLabel : label}
      </Button>
      {status === "error" && (
        <span role="status" className="inline-flex items-center gap-1 text-xs text-amber-500">
          <AlertCircle className="h-3.5 w-3.5" />
          Не удалось скопировать — проверьте разрешение браузера
        </span>
      )}
    </div>
  );
}
