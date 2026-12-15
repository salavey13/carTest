"use client";

// task245 (2026-12-15): бейнер приоритета на шпаргалках «открытого сезона».
// Прогноз четвертных отметок от босса: почти двойка — высокий приоритет.
// Критичные (прогноз ≤2.3) и важные (≤2.6) предметы получают на шпаргалке
// «план спасения» из трёх вечеров + CTA на тест. Остальные тиры: баннер
// не рендерится (предмет не горит — шпаргалка просто открыта).

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { BookOpen, Flame, Swords, Target } from "lucide-react";
import {
  VPR_PROJECTED_MARKS,
  VPR_PRIORITY_TIERS,
  vprPriorityTierKey,
  vprFormatMark,
  type VprPriorityTierKey,
} from "@/lib/vprRoadmap";

interface PlanDef {
  headline: string;
  steps: [string, string, string];
  /** /vpr-test/<id> если тест загружен в БД, иначе хаб /vpr-tests. */
  testHref: string;
}

/** Индивидуальные планы спасения — только для горящих предметов. */
const RESCUE_PLANS: Record<string, PlanDef> = {
  geometry: {
    headline: "Геометрия — самый горячий фронт. Прогноз «2» — но это лечится тремя вечерами.",
    steps: [
      "Вечер 1: проглоти шпаргалку сверху вниз — определения, углы и треугольники должны узнаваться в лицо. Мини-игры — до автоматизма.",
      "Вечер 2: сразись с тестом. Каждое объяснение после ответа — разбор твоей техники в slow-motion, не пролистывай.",
      "Вечер 3: добей слабые зоны из разбора и переиграй тест на ≥70%. Прогноз «2» — не приговор, это стартовая точка.",
    ],
    testHref: "/vpr-test/75",
  },
  probability: {
    headline: "Вероятность и статистика — прогноз «2». Самая дешёвая двойка для исправления: темы короткие.",
    steps: [
      "Вечер 1: шпаргалка целиком — вероятности, диаграммы, средние. Мини-игры закрепляют формулы лучше зубрёжки.",
      "Вечер 2: тест-прогон. Разбирай каждое объяснение — в ВПР здесь часто ловят на одной и той же ловушке.",
      "Вечер 3: повтор слабых зон + пересдача на ≥70%. Темы короткие — «3» поднимается за неделю.",
    ],
    testHref: "/vpr-test/79",
  },
  literature: {
    headline: "Литература — прогноз «2». Чаще всего это не «не читал», а «не помню деталей» — шпаргалка чинит именно это.",
    steps: [
      "Вечер 1: проглоти шпаргалку — таймлайн произведений, герои, эпитеты. Играй в определители до автоматизма.",
      "Вечер 2: тест-прогон — сопоставь вопросы ВПР с тем, что вспомнил. Дыры видны сразу.",
      "Вечер 3: перечитай только слабые зоны (фаза REPEAT) и сдай тест на ≥70%.",
    ],
    testHref: "/vpr-test/78",
  },
  chemistry: {
    headline: "Химия — прогноз «2». Новый предмет, поэтому двойка — от незнания базы, а база грузится за пару вечеров.",
    steps: [
      "Вечер 1: шпаргалка сверху вниз — знаки элементов, Ar/Mr, валентность. Конструктор формул — пока не щёлкает, не выходи.",
      "Вечер 2: квиз шпаргалки + тест. Признаки реакций и массовая доля — топ ошибок ВПР.",
      "Вечер 3: добей слабые зоны, пересдай. Новый предмет исправить проще всего — тот, кто начал, уже опережает класс.",
    ],
    testHref: "/vpr-tests",
  },
  algebra: {
    headline: "Алгебра — прогноз 2.25. На грани: один хороший прогон отделяет «2» от «3».",
    steps: [
      "Вечер 1: шпаргалка целиком — формулы должны узнаваться, а не вспоминаться. Мини-игры — до автоматизма.",
      "Вечер 2: тест-прогон и разбор каждого промаха в объяснениях.",
      "Вечер 3: REPEAT — только слабые зоны, пересдача на ≥70%.",
    ],
    testHref: "/vpr-test/71",
  },
  informatics: {
    headline: "Информатика — прогноз 2.5. Важный фронт: в ВПР всё решается алгоритмами из шпаргалки.",
    steps: [
      "Проглоти шпаргалку — блок-схемы и алгоритмы до автоматизма (мини-игры закрепляют).",
      "Прогони тест и разбери ошибки — объяснения показывают, где логика сломалась.",
      "REPEAT: слабые зоны + пересдача. Информатика поднимается быстрее всех — здесь меньше теории.",
    ],
    testHref: "/vpr-tests",
  },
  history: {
    headline: "История России — прогноз 2.5. Даты и события — это память, а память тренируется таймлайном.",
    steps: [
      "Вечер 1: шпаргалка-таймлайн целиком — события должны вставать на свои места века.",
      "Вечер 2: тест-прогон, разбор ошибок по персонам и датам.",
      "Вечер 3: REPEAT слабых зон, пересдача на ≥70%.",
    ],
    testHref: "/vpr-test/77",
  },
  worldhistory: {
    headline: "Всеобщая история — прогноз 2.5. Новое время — длинный таймлайн, шпаргалка сжимает его в опорные точки.",
    steps: [
      "Вечер 1: проглоти шпаргалку — революции и реформы по порядку, истории-миниатюры закрепляют контекст.",
      "Вечер 2: тест-прогон и разбор объяснений.",
      "Вечер 3: слабые зоны + пересдача на ≥70%.",
    ],
    testHref: "/vpr-tests",
  },
};

export function VprPriorityBanner({ slug }: { slug: string }) {
  const mark = VPR_PROJECTED_MARKS[slug] ?? null;
  const tier: VprPriorityTierKey = vprPriorityTierKey(mark);
  // Тиры без огня баннера не получают — предмет не горит, шпаргалка просто открыта.
  if (tier !== "critical" && tier !== "high") return null;
  const plan = RESCUE_PLANS[slug];
  const def = VPR_PRIORITY_TIERS[tier];
  if (!plan) return null;
  const accent = def.color;
  const isCritical = tier === "critical";

  return (
    <div
      className="mb-8 relative overflow-hidden rounded-2xl border p-5 sm:p-6"
      style={{
        borderColor: `${accent}55`,
        background: `linear-gradient(135deg, ${accent}14, transparent 55%), rgba(9,9,11,0.85)`,
        boxShadow: isCritical ? `0 0 35px ${accent}22` : undefined,
      }}
    >
      {isCritical && (
        <div
          className="absolute -top-10 -right-10 w-36 h-36 rounded-full blur-3xl pointer-events-none"
          style={{ backgroundColor: `${accent}20` }}
        />
      )}
      <div className="relative">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.2em] border"
            style={{ color: accent, borderColor: `${accent}50`, backgroundColor: `${accent}12` }}
          >
            <Flame className="w-3 h-3" /> приоритет Матрицы
          </span>
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border"
            style={{ color: accent, borderColor: `${accent}40`, backgroundColor: `${accent}0d` }}
          >
            {def.emoji} прогноз: {vprFormatMark(mark)} · {def.label}
          </span>
        </div>
        <h2 className="text-lg sm:text-xl font-black text-white leading-snug mb-4">{plan.headline}</h2>
        <ol className="space-y-2.5 mb-5">
          {plan.steps.map((step, i) => (
            <li key={i} className="flex items-start gap-3">
              <span
                className="mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-black border shrink-0"
                style={{ color: accent, borderColor: `${accent}45`, backgroundColor: `${accent}10` }}
              >
                {i + 1}
              </span>
              <p className="text-[13px] text-zinc-300 leading-relaxed">{step}</p>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2.5">
          <Link href={plan.testHref}>
            <Button size="sm" className="font-black text-black border-0" style={{ backgroundColor: accent }}>
              <Swords className="w-3.5 h-3.5 mr-1.5" /> Сразиться с тестом
            </Button>
          </Link>
          <Link href="/vpr-tests">
            <Button size="sm" variant="outline" className="border-zinc-700 text-zinc-300 hover:text-white font-bold">
              <Target className="w-3.5 h-3.5 mr-1.5" /> Вся дорожка приоритетов
            </Button>
          </Link>
          <span className="inline-flex items-center text-[10px] font-mono text-zinc-500 uppercase tracking-wider gap-1.5 self-center">
            <BookOpen className="w-3 h-3" /> открытый сезон: замков нет — есть приоритет
          </span>
        </div>
      </div>
    </div>
  );
}
