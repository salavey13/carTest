"use client";

import React, { useEffect, useState } from "react";
import { ReadProgress } from "@/components/vpr/ReadProgress";
import { VprPriorityBanner } from "@/components/vpr/VprPriorityBanner";
import { AiHelpCopyButton } from "@/components/vpr/AiHelpCopyButton";
import { VprCtaTest } from "@/components/vpr/VprCtaTest";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Calculator, Zap, BookOpen, 
  RotateCcw, CheckCircle2, AlertTriangle, 
  Terminal, Hash, Layers, 
  Code, Sparkles, Brain, Lightbulb,
  TrendingUp, MoveRight, Infinity
} from "lucide-react";
import { cn } from '@/lib/utils';

// --- МИНИ-ИГРА: КОНСТРУКТОР ДИСКРИМИНАНТА ---
const FRAGMENTS = [
  { id: 1, text: "D =", type: "start" },
  { id: 2, text: "b²", type: "val" },
  { id: 3, text: "−", type: "op" },
  { id: 4, text: "4", type: "num" },
  { id: 5, text: "a", type: "val" },
  { id: 6, text: "c", type: "val" },
];
const CORRECT_SEQ = [1, 2, 3, 4, 5, 6];

// task217: конструктор раньше рендерил фрагменты в постоянном порядке —
// игрок запоминал позицию «b²» вместо формулы. Fisher-Yates; в useState —
// исходный порядок, перемешивание в useEffect (SSR/hydration-safe).
const shuffleFrags = () => {
  const a = [...FRAGMENTS];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// --- НОВАЯ МИНИ-ИГРА: РЕШЕНИЕ ЛИНЕЙНОГО УРАВНЕНИЯ ---
const EQUATION_STEPS = [
  { id: 1, eq: "2x + 5 = 13", action: "Начальное уравнение" },
  { id: 2, eq: "2x = 13 - 5", action: "Переносим +5 вправо с изменением знака" },
  { id: 3, eq: "2x = 8", action: "Вычисляем 13 - 5 = 8" },
  { id: 4, eq: "x = 8 ÷ 2", action: "Делим обе части на 2" },
  { id: 5, eq: "x = 4", action: "Получаем ответ" },
];

export default function Algebra8FriendlyCheatsheet() {
  const [seq, setSeq] = useState<number[]>([]);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [stepIndex, setStepIndex] = useState(0);
  const [shuffledFrags, setShuffledFrags] = useState(FRAGMENTS);
  useEffect(() => { setShuffledFrags(shuffleFrags()); }, []);

  const handleFragClick = (id: number) => {
    if (status === 'success') return;
    setSeq(prev => [...prev, id]);
    setStatus('idle');
  };

  const checkResult = () => {
    setStatus(seq.join(',') === CORRECT_SEQ.join(',') ? 'success' : 'error');
  };

  const nextStep = () => {
    setStepIndex(prev => Math.min(prev + 1, EQUATION_STEPS.length - 1));
  };

  const prevStep = () => {
    setStepIndex(prev => Math.max(prev - 1, 0));
  };

  const aiHelpPrompt = [
    "Ты — терпеливый репетитор по математике для ученика 8 класса. Помоги разобраться самому: объясняй маленькими шагами, не выдавай сразу готовое решение.",
    "Раздел: Алгебра 8 класс — линейные уравнения и дискриминант.",
    `Текущий интерактивный шаг: ${stepIndex + 1} из ${EQUATION_STEPS.length}.`,
    `Пример: ${EQUATION_STEPS[stepIndex].eq}.`,
    `Подсказка к текущему шагу: ${EQUATION_STEPS[stepIndex].action}.`,
    `Собранные фрагменты формулы дискриминанта: ${seq.map(id => FRAGMENTS.find(item => item.id === id)?.text ?? id).join(" ")}.`,
    `Состояние проверки формулы: ${status}.`,
    "Объясни, что именно нужно понять на этом шаге, покажи один похожий пример и задай один короткий проверочный вопрос. Если я ошибся, сначала помоги найти ошибку, а не исправляй всё за меня.",
    "Пиши на русском, дружелюбно и понятно восьмикласснику. Не используй сложные термины без объяснения.",
  ].join("\n\n");

  return (
    <div className="min-h-screen bg-[#030303] text-zinc-300 font-sans p-4 md:p-8 selection:bg-brand-cyan/30 relative overflow-hidden">
      <ReadProgress />
      <VprPriorityBanner slug="algebra" />
      {/* Background Decor */}
      <div className="absolute inset-0 pointer-events-none opacity-5" 
           style={{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '30px 30px' }}>
      </div>

      <div className="max-w-4xl mx-auto relative z-10">
        {/* HERO BAND */}
        <div className="relative mb-10 rounded-2xl overflow-hidden border border-cyan-500/20 h-48 md:h-64 shadow-[0_0_40px_rgba(34,211,238,0.08)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/vprtests/task212/algebra-hero.jpg"
            alt="Неоновые формулы и параболы"
            className="absolute inset-0 w-full h-full object-cover"
            loading="eager"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-[#030303]/40 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-5 md:p-7">
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-cyan-400 mb-1">Algebra Master // 8 класс</div>
            <div className="text-white font-black text-2xl md:text-4xl drop-shadow-lg">Корни, дискриминант, свобода</div>
          </div>
        </div>

        {/* HEADER */}
        <header className="mb-12 text-center">
          <motion.div 
            initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 bg-zinc-900 border border-zinc-800 px-4 py-1.5 rounded-full text-xs font-medium mb-6"
          >
            <Sparkles className="w-4 h-4 text-brand-cyan" /> 
            <span>Помощник по Алгебре • 8 класс • Все темы</span>
          </motion.div>
          <h1 className="text-4xl md:text-6xl font-black text-white mb-4 tracking-tight">
            Algebra <span className="text-brand-cyan">Master</span>
          </h1>
          {/* HERO-иллюстрация (task220) */}
          <div className="relative mb-6 overflow-hidden rounded-none border" style={{ borderColor: "#22d3ee33" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/vprtests/task220/algebra-8.jpg"
              alt="Алгебра 8 класс — неоновая иллюстрация"
              className="w-full h-auto opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#030712] via-transparent to-transparent" />
          </div>
          <p className="text-zinc-500 text-lg">Всё, что нужно для контрольных и ВПР, в одном месте.</p>\n          <div className="mt-5 flex justify-center"><AiHelpCopyButton prompt={aiHelpPrompt} className="border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10" /></div>
        </header>

        {/* TOPIC 0: LINEAR EQUATIONS (НОВЫЙ РАЗДЕЛ) */}
        <section className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <TrendingUp className="text-green-400" /> 0. Линейные уравнения (3 четверть)
            </h2>
            
            {/* ВИЗУАЛИЗАЦИЯ РЕШЕНИЯ */}
            <Card className="bg-zinc-900/50 border-green-500/30 mb-6">
              <CardHeader className="border-b border-green-500/10">
                <CardTitle className="text-lg flex items-center gap-2">
                    <MoveRight className="w-5 h-5 text-green-400" /> Пошаговый разбор
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="mb-6 p-4 bg-black border border-green-500/20 rounded-xl">
                  <div className="text-center mb-2">
                    <span className="text-xs text-green-400 bg-green-500/10 px-2 py-1 rounded-full">Шаг {stepIndex + 1} из {EQUATION_STEPS.length}</span>
                  </div>
                  <div className="text-2xl font-bold text-center font-mono text-white mb-2">
                    {EQUATION_STEPS[stepIndex].eq}
                  </div>
                  <div className="text-sm text-center text-zinc-400">
                    {EQUATION_STEPS[stepIndex].action}
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <Button 
                    onClick={prevStep} 
                    disabled={stepIndex === 0}
                    variant="outline" 
                    size="sm"
                    className="border-green-500/30 text-green-400"
                  >
                    ← Назад
                  </Button>
                  <div className="flex gap-2">
                    {EQUATION_STEPS.map((_, idx) => (
                      <div 
                        key={idx}
                        className={cn(
                          "w-2 h-2 rounded-full transition-all",
                          idx === stepIndex ? "bg-green-500" : "bg-zinc-700"
                        )}
                      />
                    ))}
                  </div>
                  <Button 
                    onClick={nextStep} 
                    disabled={stepIndex === EQUATION_STEPS.length - 1}
                    variant="outline" 
                    size="sm"
                    className="border-green-500/30 text-green-400"
                  >
                    Дальше →
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* ФОРМУЛЫ И ПРАВИЛА */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <Card className="bg-zinc-900/50 border-zinc-800">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-green-400">Стандартный вид</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-center font-mono">ax + b = 0</div>
                        <div className="text-xs text-zinc-500 mt-2 text-center">
                            a ≠ 0, x — переменная
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-zinc-900/50 border-zinc-800">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-green-400">Алгоритм решения</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm space-y-2">
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            <span>1. Переносим числа вправо</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            <span>2. Делим на коэффициент</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            <span>3. Получаем x = -b/a</span>
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-zinc-900/50 border-zinc-800">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-green-400">Особые случаи</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="flex items-center gap-2">
                            <Infinity className="w-4 h-4 text-blue-400" />
                            <span className="text-xs">0x = 0 → бесконечно много решений</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-red-400" />
                            <span className="text-xs">0x = 5 → нет решений</span>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* БЫСТРЫЕ ПРИМЕРЫ */}
            <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl">
                <h4 className="font-bold text-white mb-3 text-sm flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-yellow-400" /> Примеры на скорость
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm font-mono">
                    <div className="space-y-2">
                        <div className="text-zinc-500">3x - 6 = 0</div>
                        <div className="text-white">x = 2</div>
                    </div>
                    <div className="space-y-2">
                        <div className="text-zinc-500">2x + 8 = 4</div>
                        <div className="text-white">x = -2</div>
                    </div>
                    <div className="space-y-2">
                        <div className="text-zinc-500">5(x - 1) = 10</div>
                        <div className="text-white">x = 3</div>
                    </div>
                    <div className="space-y-2">
                        <div className="text-zinc-500">x/2 + 3 = 7</div>
                        <div className="text-white">x = 8</div>
                    </div>
                </div>
            </div>
        </section>

        {/* TOPIC 1: RATIONAL FRACTIONS */}
        <section className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <Layers className="text-brand-pink" /> 1. Рациональные дроби
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="bg-zinc-900/50 border-zinc-800">
                    <CardHeader><CardTitle className="text-sm text-brand-pink">ОДЗ (Это важно!)</CardTitle></CardHeader>
                    <CardContent className="text-sm leading-relaxed">
                        Знаменатель <b>никогда</b> не может быть равен нулю. Если видишь <code className="text-white">A / (x-3)</code>, то <code className="text-brand-pink">x ≠ 3</code>.
                    </CardContent>
                </Card>
                <Card className="bg-zinc-900/50 border-zinc-800">
                    <CardHeader><CardTitle className="text-sm text-brand-pink">Основное свойство</CardTitle></CardHeader>
                    <CardContent className="text-sm">
                        Числитель и знаменатель можно умножать или делить на одно и то же число (кроме нуля). Так мы сокращаем дроби!
                    </CardContent>
                </Card>
            </div>
            {/* Examples */}
            <div className="mt-4 p-4 bg-zinc-950 border border-zinc-800 rounded-xl font-mono text-xs text-zinc-400">
                <p className="mb-2 text-zinc-200">// Примеры операций:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>Умножение: (a/b) * (c/d) = (ac)/(bd)</div>
                    <div>Деление: (a/b) : (c/d) = (ad)/(bc)</div>
                </div>
            </div>
        </section>

        {/* TOPIC 2: SQUARE ROOTS */}
        <section className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <Hash className="text-brand-yellow" /> 2. Квадратные корни
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl text-center">
                    <div className="text-xs text-zinc-500 mb-1">Произведение</div>
                    <div className="text-xl font-bold text-white">√a · √b = √ab</div>
                </div>
                <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl text-center">
                    <div className="text-xs text-zinc-500 mb-1">Частное</div>
                    <div className="text-xl font-bold text-white">√a / √b = √(a/b)</div>
                </div>
                <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl text-center">
                    <div className="text-xs text-zinc-500 mb-1">Квадрат корня</div>
                    <div className="text-xl font-bold text-white">(√a)² = a</div>
                </div>
            </div>
            <Card className="bg-yellow-900/10 border-brand-yellow/20">
                <CardContent className="p-4 flex items-start gap-3">
                    <Lightbulb className="text-brand-yellow w-10 h-10 flex-shrink-0" />
                    <div className="text-sm">
                        <p className="font-bold text-white mb-1">Хак: Вынос множителя</p>
                        <p>√50 = √(25 · 2) = 5√2. Всегда ищи внутри корня числа, из которых корень извлекается нацело (4, 9, 16, 25, 36, 49...).</p>
                    </div>
                </CardContent>
            </Card>
        </section>

        {/* TOPIC 3: QUADRATIC EQUATIONS (GAME) */}
        <section className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <Brain className="text-brand-cyan" /> 3. Квадратные уравнения
            </h2>
            
            {/* GAME BLOCK */}
            <Card className="bg-zinc-900 border-brand-cyan/30 shadow-xl mb-6 overflow-hidden">
              <CardHeader className="bg-brand-cyan/5 border-b border-brand-cyan/10">
                <CardTitle className="text-lg flex items-center gap-2">
                    <Calculator className="w-5 h-5" /> Конструктор Формулы
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <p className="text-sm text-zinc-400 mb-6">Собери формулу Дискриминанта — главного ключа к решению уравнений:</p>

                <div className={cn(
                    "flex items-center justify-center h-20 border-2 rounded-xl mb-6 font-mono text-3xl transition-all",
                    status === 'success' ? "border-green-500 text-green-400 bg-green-500/5" :
                    status === 'error' ? "border-red-500 text-red-500 bg-red-500/5" :
                    "border-zinc-800 bg-black text-zinc-600"
                )}>
                    {seq.map(id => FRAGMENTS.find(f => f.id === id)?.text).join(' ') || "???"}
                </div>

                <div className="flex flex-wrap gap-2 justify-center mb-8">
                    {shuffledFrags.map(f => (
                        <button
                            key={f.id}
                            onClick={() => handleFragClick(f.id)}
                            disabled={seq.includes(f.id) || status === 'success'}
                            className={cn(
                                "px-5 py-2 rounded-lg border font-bold transition-all",
                                seq.includes(f.id) ? "opacity-20" : "bg-zinc-800 border-zinc-700 hover:border-brand-cyan hover:text-white"
                            )}
                        >
                            {f.text}
                        </button>
                    ))}
                </div>

                <div className="flex justify-center gap-4">
                    <Button variant="ghost" onClick={() => {setSeq([]); setStatus('idle'); setShuffledFrags(shuffleFrags());}} size="sm">Сброс</Button>
                    <Button onClick={checkResult} disabled={seq.length === 0 || status === 'success'} className="bg-brand-cyan text-black font-bold">Проверить</Button>
                </div>
              </CardContent>
            </Card>

            {/* ROOTS LOGIC */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-zinc-900 rounded-xl border-l-4 border-green-500">
                    <div className="font-bold text-white">D {'>'} 0</div>
                    <div className="text-xs text-zinc-500 uppercase mt-1">2 разных корня</div>
                </div>
                <div className="p-4 bg-zinc-900 rounded-xl border-l-4 border-zinc-500">
                    <div className="font-bold text-white">D = 0</div>
                    <div className="text-xs text-zinc-500 uppercase mt-1">1 корень (два совпавших)</div>
                </div>
                <div className="p-4 bg-zinc-900 rounded-xl border-l-4 border-red-500">
                    <div className="font-bold text-white">D {'<'} 0</div>
                    <div className="text-xs text-zinc-500 uppercase mt-1">Корней нет</div>
                </div>
            </div>
        </section>

        {/* TOPIC 4: СТЕПЕНИ (task215) */}
        <section className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <Layers className="text-green-400" /> 4. Степени и свойства
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                {[
                    { f: "aᵐ · aⁿ", r: "aᵐ⁺ⁿ", l: "умножение" },
                    { f: "aᵐ : aⁿ", r: "aᵐ⁻ⁿ", l: "деление" },
                    { f: "(aᵐ)ⁿ", r: "aᵐ·ⁿ", l: "степень степени" },
                    { f: "(ab)ⁿ", r: "aⁿbⁿ", l: "произведение" },
                ].map((item) => (
                    <div key={item.f} className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl text-center">
                        <div className="text-sm text-zinc-500 mb-1">{item.f}</div>
                        <div className="text-xl font-bold text-white font-mono">{item.r}</div>
                        <div className="text-[10px] text-zinc-600 uppercase mt-1">{item.l}</div>
                    </div>
                ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="bg-zinc-900/50 border-zinc-800">
                    <CardHeader><CardTitle className="text-sm text-green-400">Отрицательная степень</CardTitle></CardHeader>
                    <CardContent className="text-sm font-mono space-y-1">
                        <div>a⁻ⁿ = 1 / aⁿ</div>
                        <div className="text-zinc-500 text-xs">// 2⁻³ = 1/8 — минус в степени ≠ минус в ответе</div>
                    </CardContent>
                </Card>
                <Card className="bg-zinc-900/50 border-zinc-800">
                    <CardHeader><CardTitle className="text-sm text-green-400">Нулевая и первая</CardTitle></CardHeader>
                    <CardContent className="text-sm font-mono space-y-1">
                        <div>a⁰ = 1 (a ≠ 0)</div>
                        <div className="text-zinc-500 text-xs">// любое число в нулевой = единица</div>
                    </CardContent>
                </Card>
            </div>
        </section>

        {/* TOPIC 5: НЕРАВЕНСТВА (task215) */}
        <section className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <TrendingUp className="text-brand-pink" /> 5. Неравенства
            </h2>
            <Card className="bg-zinc-900/50 border-brand-pink/30 mb-4">
                <CardHeader className="border-b border-brand-pink/10">
                    <CardTitle className="text-lg flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-brand-pink" /> Главное правило
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-6 text-sm leading-relaxed">
                    При делении/умножении обеих частей на <b>отрицательное</b> число — знак неравенства <b className="text-brand-pink">разворачивается</b>.<br />
                    <span className="font-mono text-zinc-400">−2x {'>'} 6 → x {'<'} −3</span> (делили на −2, знак развернулся).
                </CardContent>
            </Card>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-zinc-900 rounded-xl border-l-4 border-brand-pink">
                    <div className="font-bold text-white text-sm">Строгие</div>
                    <div className="text-xs text-zinc-500 mt-1 font-mono">a {'<'} b → (a; b)</div>
                    <div className="text-[11px] text-zinc-600 mt-1">Скобки круглые, точка выколота</div>
                </div>
                <div className="p-4 bg-zinc-900 rounded-xl border-l-4 border-brand-cyan">
                    <div className="font-bold text-white text-sm">Нестрогие</div>
                    <div className="text-xs text-zinc-500 mt-1 font-mono">a ≤ b → [a; b]</div>
                    <div className="text-[11px] text-zinc-600 mt-1">Скобка квадратная, точка закрашена</div>
                </div>
                <div className="p-4 bg-zinc-900 rounded-xl border-l-4 border-yellow-500">
                    <div className="font-bold text-white text-sm">Двойные</div>
                    <div className="text-xs text-zinc-500 mt-1 font-mono">−1 {'<'} x ≤ 3</div>
                    <div className="text-[11px] text-zinc-600 mt-1">Пересечение двух ответов</div>
                </div>
            </div>
        </section>

        {/* TOPIC 6: ЛИНЕЙНАЯ ФУНКЦИЯ (task215) */}
        <section className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <Zap className="text-brand-cyan" /> 6. Линейная функция y = kx + b
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <Card className="bg-zinc-900/50 border-zinc-800">
                    <CardHeader><CardTitle className="text-sm text-brand-cyan">Коэффициент k — наклон</CardTitle></CardHeader>
                    <CardContent className="text-sm leading-relaxed space-y-1">
                        <div>• k {'>'} 0 → прямая <b>возрастает</b> (вправо-вверх)</div>
                        <div>• k {'<'} 0 → <b>убывает</b> (вправо-вниз)</div>
                        <div>• k = 0 → горизонталь y = b</div>
                    </CardContent>
                </Card>
                <Card className="bg-zinc-900/50 border-zinc-800">
                    <CardHeader><CardTitle className="text-sm text-brand-cyan">Коэффициент b — сдвиг</CardTitle></CardHeader>
                    <CardContent className="text-sm leading-relaxed space-y-1">
                        <div>• b — точка пересечения с осью Y: (0; b)</div>
                        <div>• y = kx (b=0) — прямая через начало координат</div>
                        <div>• Параллельные прямые: k₁ = k₂, b₁ ≠ b₂</div>
                    </CardContent>
                </Card>
            </div>
            <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl text-sm font-mono text-zinc-400">
                <p className="mb-2 text-zinc-200">// Хак: принадлежит ли точка графику?</p>
                <p>Точка (2; 7) и y = 3x + 1 → подставь: 3·2 + 1 = 7 ✓ — принадлежит.</p>
            </div>
        </section>

        {/* TOPIC 7: МОДУЛЬ (task215) */}
        <section className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <Hash className="text-indigo-400" /> 7. Модуль числа
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl text-center">
                    <div className="text-xs text-zinc-500 mb-1">Определение</div>
                    <div className="text-lg font-bold text-white font-mono">|x| = x, x ≥ 0</div>
                    <div className="text-lg font-bold text-white font-mono">|x| = −x, x {'<'} 0</div>
                </div>
                <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl text-center">
                    <div className="text-xs text-zinc-500 mb-1">Всегда</div>
                    <div className="text-xl font-bold text-white font-mono">|x| ≥ 0</div>
                    <div className="text-[11px] text-zinc-600">модуль не бывает отрицательным</div>
                </div>
                <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl text-center">
                    <div className="text-xs text-zinc-500 mb-1">Уравнение</div>
                    <div className="text-xl font-bold text-white font-mono">|x| = a → x = ±a</div>
                    <div className="text-[11px] text-zinc-600">два корня при a {'>'} 0</div>
                </div>
            </div>
            <Card className="bg-indigo-900/10 border-indigo-500/20">
                <CardContent className="p-4 flex items-start gap-3">
                    <Lightbulb className="text-indigo-400 w-10 h-10 flex-shrink-0" />
                    <div className="text-sm">
                        <p className="font-bold text-white mb-1">Хак: |x| = −5 не имеет корней</p>
                        <p>Модуль — это расстояние, а расстояние не бывает отрицательным. Видишь минус справа в уравнении с модулем — сразу пиши «нет решений», не считай.</p>
                    </div>
                </CardContent>
            </Card>
        </section>

        {/* TOPIC 8: ДРОБНО-РАЦИОНАЛЬНЫЕ УРАВНЕНИЯ (task215b) */}
        <section className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <BookOpen className="text-brand-yellow" /> 8. Дробно-рациональные уравнения и ОДЗ
            </h2>
            <Card className="bg-zinc-900/50 border-brand-yellow/30 mb-4">
                <CardHeader className="border-b border-brand-yellow/10">
                    <CardTitle className="text-lg flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-brand-yellow" /> Правило №1: сначала ОДЗ
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-6 text-sm leading-relaxed">
                    Знаменатель ≠ 0 — выпиши это <b>до</b> решения: <span className="font-mono text-zinc-400">x/(x−3) = 2/(x−3) → ОДЗ: x ≠ 3</span>.<br />
                    После приведения к квадратному уравнению отбрось корни из ОДЗ — это <b className="text-brand-yellow">половина баллов</b> на ВПР.
                </CardContent>
            </Card>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-zinc-900 rounded-xl border-l-4 border-brand-yellow">
                    <div className="font-bold text-white text-sm">1. ОДЗ</div>
                    <div className="text-xs text-zinc-500 mt-1">знаменатели ≠ 0</div>
                </div>
                <div className="p-4 bg-zinc-900 rounded-xl border-l-4 border-brand-cyan">
                    <div className="font-bold text-white text-sm">2. Общий знаменатель</div>
                    <div className="text-xs text-zinc-500 mt-1">всё в одну дробь, числитель = 0</div>
                </div>
                <div className="p-4 bg-zinc-900 rounded-xl border-l-4 border-green-500">
                    <div className="font-bold text-white text-sm">3. Фильтр</div>
                    <div className="text-xs text-zinc-500 mt-1">корни ∉ ОДЗ → в ответ</div>
                </div>
            </div>
            <div className="mt-4 p-4 bg-zinc-950 border border-zinc-800 rounded-xl text-sm font-mono text-zinc-400">
                <p className="mb-2 text-zinc-200">// Классика: (x² − 9) дробь = 0</p>
                <p>Числитель 0 при x = ±3, но x = 3 обнуляет знаменатель → ответ только x = −3.</p>
            </div>
        </section>

        {/* TOPIC 9: КВАДРАТНЫЙ ТРЁХЧЛЕН (task215b) */}
        <section className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <Layers className="text-purple-400" /> 9. Квадратный трёхчлен: разложение
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <Card className="bg-zinc-900/50 border-zinc-800">
                    <CardHeader><CardTitle className="text-sm text-purple-400">Формула разложения</CardTitle></CardHeader>
                    <CardContent className="text-sm leading-relaxed space-y-1 font-mono">
                        <div>ax² + bx + c = a(x − x₁)(x − x₂)</div>
                        <div className="text-zinc-500 text-xs">где x₁, x₂ — корни через дискриминант</div>
                    </CardContent>
                </Card>
                <Card className="bg-zinc-900/50 border-zinc-800">
                    <CardHeader><CardTitle className="text-sm text-purple-400">Сокращение дроби</CardTitle></CardHeader>
                    <CardContent className="text-sm leading-relaxed space-y-1">
                        <div>Разложи числитель и знаменатель → одинаковые скобки <b>сокращаются</b></div>
                        <div className="font-mono text-zinc-400 text-xs">(x²−5x+6)/(x−2) = (x−2)(x−3)/(x−2) = x−3</div>
                    </CardContent>
                </Card>
            </div>
            <Card className="bg-purple-900/10 border-purple-500/20">
                <CardContent className="p-4 flex items-start gap-3">
                    <Lightbulb className="text-purple-400 w-10 h-10 flex-shrink-0" />
                    <div className="text-sm">
                        <p className="font-bold text-white mb-1">Хак: проверка разложения</p>
                        <p>Раскрой скобки обратно — должен получиться исходный трёхчлен. И помни: если D = 0, то a(x − x₁)² — корень «двойной», в разложении одна скобка в квадрате.</p>
                    </div>
                </CardContent>
            </Card>
        </section>

        {/* TOPIC 10: ВИЕТА (BONUS) */}
        <section className="mb-16">
            <div className="p-6 bg-gradient-to-br from-indigo-900/20 to-zinc-900 border border-indigo-500/30 rounded-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-5"><Brain className="w-32 h-32" /></div>
                <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                    <Zap className="text-indigo-400 w-5 h-5" /> 10. Теорема Виета (Чит-код)
                </h3>
                <p className="text-sm text-zinc-400 mb-6 max-w-xl">
                    Для уравнений, где <code className="text-white">a = 1</code> (приведённых), корни можно найти в уме!
                </p>
                <div className="space-y-4 font-mono">
                    <div className="flex items-center gap-4">
                        <span className="text-indigo-400">x₁ + x₂ = −b</span>
                        <span className="text-zinc-600 text-xs">// Сумма корней</span>
                    </div>
                    <div className="flex items-center gap-4">
                        <span className="text-indigo-400">x₁ · x₂ = c</span>
                        <span className="text-zinc-600 text-xs">// Произведение корней</span>
                    </div>
                </div>
            </div>
        </section>

        {/* TOPIC 6: СИСТЕМЫ УРАВНЕНИЙ (task218) */}
        <section className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <Hash className="text-brand-cyan" /> 7. Системы уравнений
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl">
                    <div className="text-xs text-zinc-500 mb-2 font-mono">// Способ 1: Графический</div>
                    <div className="text-sm text-zinc-300 leading-relaxed">Строишь оба графика → точка пересечения = ответ. Прямые параллельны — решений нет, совпадают — бесконечно много.</div>
                </div>
                <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl">
                    <div className="text-xs text-zinc-500 mb-2 font-mono">// Способ 2: Подстановка</div>
                    <div className="text-sm text-zinc-300 leading-relaxed">Из одного уравнения выражаешь y (или x) и подставляешь во второе. Универсален, но бывает громоздким.</div>
                </div>
                <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl">
                    <div className="text-xs text-zinc-500 mb-2 font-mono">// Способ 3: Сложение</div>
                    <div className="text-sm text-zinc-300 leading-relaxed">Складываешь уравнения так, чтобы одна переменная исчезла. Быстрый путь, когда коэффициенты противоположны.</div>
                </div>
            </div>
            <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl font-mono text-xs text-zinc-400 mb-4">
                <p className="mb-2 text-zinc-200">// Классика сложением: уничтожаем y</p>
                <p className="mb-1">x + y = 7 &nbsp;·(-3) → -3x - 3y = -21</p>
                <p className="mb-1">3x + 5y = 27</p>
                <p className="mb-1">───────────────── сложение</p>
                <p className="mb-1">2y = 6 → y = 3, тогда x = 7 - 3 = 4</p>
                <p className="text-zinc-500">Ответ: (4; 3). Проверка: 4 + 3 = 7 ✓, 12 + 15 = 27 ✓</p>
            </div>
            <Card className="bg-yellow-900/10 border-brand-yellow/20">
                <CardContent className="p-4 flex items-start gap-3">
                    <Lightbulb className="text-brand-yellow w-10 h-10 flex-shrink-0" />
                    <div className="text-sm">
                        <p className="font-bold text-white mb-1">Хак: когда какой способ</p>
                        <p>Коэффициенты при одной переменной противоположны (3 и −3) → сложение. Одна переменная уже выражена (y = ...) → подстановка. ВПР просит «построй графики» → графический. В ответ всегда пиши пару в скобках: (x; y).</p>
                    </div>
                </CardContent>
            </Card>
        </section>

        {/* CTA: тест-бой предмета + межлинковка (task217, legacy-промо убрано) */}
        <VprCtaTest
          slug="algebra-8"
          subjectTitle="Алгебра"
          nextHref="/vpr/geometry/8/cheatsheet"
          nextTitle="Геометрия"
          accentShadow="rgba(0,194,255,1)"
        />
        {/* FOOTER */}
        <footer className="text-center pb-20 text-zinc-700 text-[10px] font-mono uppercase tracking-widest">
            Generated with AI in CyberVibe Studio // Full 8th Grade Curriculum // No copyright, just Vibe.
        </footer>

      </div>
    </div>
  );
}