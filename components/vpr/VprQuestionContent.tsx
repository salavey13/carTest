import React from "react";
import ReactMarkdown from "react-markdown";
import Image from "next/image";
import { AlertTriangle, BarChart3 } from "lucide-react";

import { SimpleChart } from "./SimpleChart";
import { ComparisonDisplay } from "./ComparisonDisplay";
import { AxisDisplay } from "./AxisDisplay";
import { PlotDisplay } from "./PlotDisplay";
import { TableDisplay } from "./TableDisplay";
import type { VprVisualDataType } from "@/lib/vprVisualData";

interface VprQuestionContentProps {
  questionData: {
    text: string | undefined;
    visual_data?: VprVisualDataType | any | null;
  };
  questionNumber: number;
  totalQuestions: number;
  subjectSlug?: string;
}

const placeholderRegex = /\[(Диаграмма|Изображение|Рисунок|График|Площадь|Коорд|Таблица).*?\]/gi;

export function VprQuestionContent({
  questionData,
  questionNumber,
  totalQuestions,
}: VprQuestionContentProps) {
  const { text: originalText, visual_data } = questionData;

  if (!originalText && !visual_data) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-zinc-500">
        <BarChart3 className="mb-2 h-8 w-8 animate-pulse" />
        <span>Подгружаем вопрос…</span>
      </div>
    );
  }

  const cleanedQuestionText = originalText ? originalText.replace(placeholderRegex, "").trim() : "";

  const renderVisualComponent = () => {
    if (!visual_data) return null;
    try {
      const data = visual_data as VprVisualDataType;
      return (
        <div className="mt-5 overflow-hidden rounded-2xl border border-zinc-800 bg-black/40">
          <div className="p-4 md:p-5">
            {data.type === "table" && <TableDisplay tableData={data} />}
            {data.type === "chart" && <SimpleChart chartData={data} />}
            {data.type === "compare" && <ComparisonDisplay compareData={data} />}
            {data.type === "axis" && <AxisDisplay axisData={data} />}
            {data.type === "plot" && <PlotDisplay plotData={data} />}
            {data.type === "image" && (
              <div className="flex flex-col items-center">
                <div className="relative max-w-full overflow-hidden rounded-xl border border-zinc-800">
                  <Image
                    src={data.url}
                    alt={data.alt || "Изображение"}
                    width={960}
                    height={640}
                    unoptimized
                    className="h-auto max-h-[400px] max-w-full object-contain"
                  />
                </div>
                {data.caption && (
                  <p className="mt-3 border-b border-cyan-400/30 pb-1 font-mono text-xs text-cyan-200/80">
                    {data.caption}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      );
    } catch {
      return (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-950/20 p-4 text-red-300">
          <AlertTriangle className="h-5 w-5" />
          <span className="text-sm">Картинку к вопросу не удалось показать</span>
        </div>
      );
    }
  };

  return (
    <div className="mb-6">
      <div className="mb-3 flex items-end justify-between gap-3">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300">
          вопрос {questionNumber}
          <span className="text-zinc-600"> / {totalQuestions}</span>
        </span>
        <span className="font-black leading-none text-white/5 text-6xl tabular-nums select-none" aria-hidden>
          {String(questionNumber).padStart(2, "0")}
        </span>
      </div>
      <div className="prose prose-invert prose-lg max-w-none text-zinc-100 prose-headings:text-white prose-strong:text-cyan-200">
        <ReactMarkdown>{cleanedQuestionText || (originalText ?? "")}</ReactMarkdown>
      </div>
      {renderVisualComponent()}
    </div>
  );
}
