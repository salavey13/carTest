"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Brain, Swords, RotateCcw, TrendingUp, ArrowRight, Zap,
  Terminal, Lock, Unlock, Trophy, Sparkles, Radar,
} from "lucide-react";
import { SuperTestFlow } from "@/components/vpr/SuperTestFlow";
import { SUPER_SUBJECT_META } from "@/lib/vprSuperTest";
import {
  VPR_ACHIEVEMENTS,
  VPR_UNLOCK_ALL_SEASON,
  VPR_PROJECTED_MARKS,
  VPR_PRIORITY_TIERS,
  vprPriorityTierKey,
  vprFormatMark,
} from "@/lib/vprRoadmap";
import { useVprRoadmap, useRoadmapDisplayOrder } from "@/hooks/useVprRoadmap";
import { cn } from "@/lib/utils";

/* ================================================================
   /vpr-matrix — task212c
   Лендинг-«инициация» в игру подготовки к середине 8 класса.
   Вайб: матричная тренировочная программа. 21st century:
   не зубрёжка, а цикл feed → fight → fail → repeat → upgrade.
   ================================================================ */

const CDN = "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/vprtests/task212";

// --- Цифровая матрица-дождь (лёгкий canvas, без зависимостей) ---
function MatrixRain() {
  const [ref, setRef] = useState<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!ref) return;
    const ctx = ref.getContext("2d");
    if (!ctx) return;
    const w = (ref.width = ref.offsetWidth);
    const h = (ref.height = ref.offsetHeight);
    const cols = Math.floor(w / 16);
    const drops = Array.from({ length: cols }, () => Math.floor(Math.random() * h));
    const glyphs = "01АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩЭЮЯ√πΣ≥≤×";
    let raf = 0;
    const draw = () => {
      ctx.fillStyle = "rgba(3,7,18,0.08)";
      ctx.fillRect(0, 0, w, h);
      ctx.font = "14px monospace";
      for (let i = 0; i < cols; i++) {
        const ch = glyphs[Math.floor(Math.random() * glyphs.length)];
        ctx.fillStyle = Math.random() > 0.97 ? "#a5f3fc" : "#16a34a";
        ctx.fillText(ch, i * 16, drops[i] * 16);
        if (drops[i] * 16 > h && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [ref]);
  return <canvas ref={setRef} className="absolute inset-0 w-full h-full opacity-40" aria-hidden />;
}

// --- Этапы цикла ---
const LOOP_STEPS = [
  {
    key: "feed",
    img: `${CDN}/matrix-feed.jpg`,
    icon: Brain,
    color: "#22d3ee",
    title: "FEED // Проглоти знание",
    text: "Открываешь шпаргалку уровня: теорема Пифагора в пошаговом разборе, Николай I в таймлайне, эпитеты в игре-определителе. Это не учебник — это загрузка программы в Нео. 15 минут — и в голове структура, которой не было.",
    hint: "14 интерактивных шпаргалок — вся Матрица от Алгебры до Обществознания: мини-игры, квизы, пошаговые разборы",
  },
  {
    key: "fight",
    img: `${CDN}/matrix-fight.jpg`,
    icon: Swords,
    color: "#f43f5e",
    title: "FIGHT // Сразись с тестом",
    text: "ВПР-вариант ждёт: 10 вопросов, 4 варианта ответа, таймер. Каждый вопрос — удар. Объяснение после ответа — разбор твоей техники в slow-motion. Здесь проверяется, что реально загрузилось.",
    hint: "Реальные вопросы из базы: вся дорожка + Информатика и Английский",
  },
  {
    key: "fail",
    img: `${CDN}/matrix-fail.jpg`,
    icon: RotateCcw,
    color: "#eab308",
    title: "FAIL // Провались с достоинством",
    text: "Меньше 70%? Ничего страшного: в открытом сезоне всё и так открыто — провал просто показывает, какие именно вопросы тебя убили. Красный экран — не наказание, а карта следующих целей. Запомни их.",
    hint: "Цель — не больше 30% ошибок: сдачи идут в профиль и в ачивки",
  },
  {
    key: "repeat",
    img: `${CDN}/matrix-hero.jpg`,
    icon: Zap,
    color: "#a855f7",
    title: "REPEAT // Вернись сильнее",
    text: "Шпаргалка никуда не делась — она ждёт. Перечитай только слабые зоны, сыграй в мини-игру ещё раз, возьми другой вариант теста. Вторая попытка всегда точнее первой: ты уже знаешь карту.",
    hint: "Каждый предмет — несколько вариантов, счёт и рекорды сохраняются",
  },
  {
    key: "upgrade",
    img: `${CDN}/matrix-upgrade.jpg`,
    icon: TrendingUp,
    color: "#4ade80",
    title: "UPGRADE // Открой следующий уровень",
    text: "Сдал на ≥70% — уровень закрыт: галочка на дорожке и ачивка в профиле. Порядок предметов задаёт приоритет прогноза отметок: сначала то, что горит, потом важное и «следим». Семь уровней — и середина 8 класса в кармане. А Информатика и Английский прокачиваются бонусом — по шпаргалкам и супертесту.",
    hint: "Прогресс хранится в твоём профиле и на устройстве",
  },
];

// --- Дорожка уровней (визуальная мини-версия для лендинга) ---
// task224: slug связывает визуал с живым прогрессом юзера (useVprRoadmap).
// task245 (2026-12-15, boss): порядок уровней = ПРИОРИТЕТ ПРОГНОЗА ОТМЕТОК —
// почти двойки идут первыми (геометрия/вероятность/литература «2» → алгебра
// 2.25 → истории 2.5 → русский 2.75). Замки временно выключены
// (VPR_UNLOCK_ALL_SEASON): подсветка по тиру приоритета вместо замков.
const LEVELS = [
  { n: 1, slug: "geometry", label: "Геометрия", color: "#0bf2f6" },
  { n: 2, slug: "probability", label: "Вероятность", color: "#4ade80" },
  { n: 3, slug: "literature", label: "Литература", color: "#f43f5e" },
  { n: 4, slug: "algebra", label: "Алгебра", color: "#22d3ee" },
  // task219: обе истории несут прогноз «2.5» из списка босса
  { n: 5, slug: "worldhistory", label: "Всеобщая история", color: "#f59e0b" },
  { n: 6, slug: "history", label: "История России", color: "#eab308" },
  { n: 7, slug: "russian", label: "Русский", color: "#a855f7" },
  // task223: бонус-предметы вне дорожки — открыты всегда (информатика 2.5 —
  // «ВАЖНО», английский 2.75 — «СЛЕДИМ» по прогнозу).
  { n: 8, slug: "informatics", label: "Информатика", color: "#60a5fa", bonus: true },
  { n: 9, slug: "english", label: "Английский язык", color: "#2dd4bf", bonus: true },
];

// ── task248 (polish 2026-12-17): реальные ссылки дорожки ────────────────────
// Шпаргалки 8 класса живут на /vpr/<slug>/8/cheatsheet — вся Матрица (14
// предметов). Тесты дорожки — /vpr-test/<id>; id повторяют ROADMAP_META из
// хаба /vpr-tests (канонический источник). null → id резолвится из БД на
// хабе, поэтому ведём на хаб, а не на битую ссылку.
const cheatsheetHref = (slug: string) => `/vpr/${slug}/8/cheatsheet`;

const TEST_IDS: Record<string, number | null> = {
  algebra: 71,
  geometry: 75,
  probability: 79,
  russian: 76,
  literature: 78,
  history: 77,
  worldhistory: null,
  informatics: null,
  english: null,
  chemistry: null,
  physics: null,
  biology: null,
  geography: null,
  socialstudies: null,
};

// Сайд-сектор 8 класса — те же данные, что SIDE_META хаба /vpr-tests:
// вне дорожки, но со своими шпаргалками и тестами (прогноз босса: химия —
// «ГОРИТ», биология/география — «ПОРЯДОК», физика/общество — без прогноза).
const SIDE_SECTOR = [
  { slug: "chemistry", label: "Химия", color: "#34d399" },
  { slug: "physics", label: "Физика", color: "#f97316" },
  { slug: "biology", label: "Биология", color: "#10b981" },
  { slug: "geography", label: "География", color: "#14b8a6" },
  { slug: "socialstudies", label: "Обществознание", color: "#3b82f6" },
] as const;

// Легенда тиров приоритета — расшифровка чипов прямо под дорожкой.
const TIER_LEGEND: { key: keyof typeof VPR_PRIORITY_TIERS; hint: string }[] = [
  { key: "critical", hint: "почти двойка — начинай здесь" },
  { key: "high", hint: "следом" },
  { key: "watch", hint: "не запусти" },
  { key: "stable", hint: "держится" },
];

function testHref(slug: string): string {
  const id = TEST_IDS[slug];
  return id ? `/vpr-test/${id}` : "/vpr-tests";
}

export default function VprMatrixLanding() {
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 400], [0, 120]);
  const heroOpacity = useTransform(scrollY, [0, 300], [1, 0.3]);
  // task222: встроенный СУПЕРТЕСТ — диагностика прямо в Матрице (TG WebApp =
  // авторизованный контекст; прямая ссылка на /vpr-super остаётся гостевой)
  const [superOpen, setSuperOpen] = useState(false);
  // task224: живой прогресс юзера — персонализация лендинга под стадию
  const { progress, isUnlocked, isCompleted } = useVprRoadmap();
  const displayOrder = useRoadmapDisplayOrder();
  const unlockedCount = displayOrder.filter((s) => isUnlocked(s)).length;
  const completedCount = displayOrder.filter((s) => isCompleted(s)).length;
  const nextSlug = displayOrder.find((s) => isUnlocked(s) && !isCompleted(s));
  const nextLevel = nextSlug ? LEVELS.find((l) => l.slug === nextSlug) : null;
  const isReturning = completedCount > 0 || unlockedCount > 1;
  const earned = progress.achievements || [];
  const achDefs = earned
    .map((key) => VPR_ACHIEVEMENTS.find((a) => a.key === key))
    .filter(Boolean) as typeof VPR_ACHIEVEMENTS;

  return (
    <div className="min-h-screen bg-[#030712] text-zinc-300 font-sans overflow-x-hidden">
      {/* ============ HERO ============ */}
      <section className="relative min-h-[92vh] flex items-center justify-center overflow-hidden">
        <MatrixRain />
        {/* Hero-картинка */}
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${CDN}/matrix-hero.jpg`}
            alt="Ученик в матричном потоке знаний"
            className="w-full h-full object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#030712]/60 via-[#030712]/70 to-[#030712]" />
        </div>

        <motion.div style={{ y: heroY, opacity: heroOpacity }} className="relative z-10 text-center px-4 max-w-4xl mx-auto pt-20 pb-32">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 border border-green-500/30 bg-green-950/30 px-4 py-1.5 rounded-full text-xs font-mono text-green-400 mb-8"
          >
            <Terminal className="w-4 h-4" />
            <span>Wake up, восьмиклассник…</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15 }}
            className="text-5xl md:text-7xl font-black text-white leading-[1.05] tracking-tight mb-6"
          >
            Матрица <span className="text-green-400">середины года</span>
            <br />
            <span className="text-2xl md:text-4xl text-zinc-400 font-bold">тренировочная программа 8 класса</span>
          </motion.h1>

          {/* task224: живой бейдж стадии — вернувшийся сразу видит свой прогресс */}
          {isReturning && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.25 }}
              className="flex justify-center mb-8"
            >
              <div className="inline-flex flex-wrap justify-center items-center gap-2 px-4 py-2 rounded-2xl border border-green-500/30 bg-green-950/20 backdrop-blur-sm">
                <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-green-400">твоя стадия</span>
                <span className="text-2xl font-black text-white leading-none">{unlockedCount}<span className="text-zinc-500 text-base">/{displayOrder.length}</span></span>
                <span className="text-[10px] text-zinc-400 font-mono">уровней открыто</span>
                <span className="w-px h-4 bg-zinc-700 mx-1" />
                <Trophy className="w-3.5 h-3.5 text-yellow-400" />
                <span className="text-[10px] text-zinc-400 font-mono">сдано: {completedCount}</span>
                {nextLevel && (
                  <>
                    <span className="w-px h-4 bg-zinc-700 mx-1" />
                    <span className="text-[10px] font-mono" style={{ color: nextLevel.color }}>текущий: {nextLevel.label}</span>
                  </>
                )}
              </div>
            </motion.div>
          )}

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-zinc-400 text-base md:text-lg max-w-2xl mx-auto leading-relaxed mb-10"
          >
            {isReturning ? (
              <>
                Дорожка уже ждёт: {nextLevel ? <>текущий уровень — <b style={{ color: nextLevel.color }}>{nextLevel.label}</b>.</> : "все уровни взяты."}
                {" "}В открытом сезоне замков нет — порядок задаёт приоритет прогноза отметок: сначала то, что почти двойка.
              </>
            ) : (
              <>
                Контрольные за полугодия не сдаются зубрёжкой — они <b className="text-white">дешифруются</b>.
                Семь уровней, два бонуса и сайд-сектор — все 14 предметов 8 класса:
                шпаргалки как загрузка знаний, тесты как бои.
                Провалился — повторил — прокачался. Это не школа, это 21 век.
              </>
            )}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          >
            <Link href="/vpr-tests">
              <Button size="lg" className="bg-green-500 hover:bg-green-400 text-black font-black text-base px-8 py-6 rounded-xl shadow-[0_0_40px_rgba(34,197,94,0.35)]">
                {isReturning ? "Продолжить дорожку" : "Начать тренировку"} <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            <Button
              size="lg"
              variant="outline"
              onClick={() => setSuperOpen(true)}
              className="border-cyan-500/50 text-cyan-300 font-bold text-base px-8 py-6 rounded-xl hover:bg-cyan-950/30"
            >
              <Radar className="mr-2 w-5 h-5" /> Супертест: найти дыры
            </Button>
            <Link href="#loop" className="hidden sm:block">
              <Button size="lg" variant="outline" className="border-zinc-700 text-zinc-300 font-bold text-base px-8 py-6 rounded-xl">
                Как это работает
              </Button>
            </Link>
          </motion.div>

          <div className="mt-10 text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-600">
            {isReturning
              ? "Free // Прогресс сохранён // открытый сезон — приоритет включён"
              : "Free // Без регистрации // Все уровни уже открыты"}
          </div>
          <div className="mt-3 text-[11px] text-zinc-500 font-mono">
            Лучше в Telegram: прогресс сохраняется, а бот присылает уведомления об открытых уровнях —{" "}
            <a
              href="https://t.me/oneBikePlsBot/vpr"
              className="text-green-400 hover:text-green-300 underline underline-offset-4"
              target="_blank"
              rel="noopener noreferrer"
            >
              t.me/oneBikePlsBot/vpr
            </a>
          </div>
        </motion.div>

        {/* Стрелка вниз */}
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 text-zinc-600"
        >
          <ArrowRight className="w-6 h-6 rotate-90" />
        </motion.div>
      </section>

      {/* ============ СУПЕРТЕСТ (task222) ============ */}
      <section id="super" className="relative max-w-5xl mx-auto px-4 py-20">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 border border-cyan-500/30 bg-cyan-950/30 px-4 py-1.5 rounded-full text-xs font-mono text-cyan-400 mb-6">
            <Radar className="w-4 h-4" />
            <span>diagnostic_protocol // 7–15 минут</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-black text-white mb-4">
            Не знаешь, с чего начать? <span className="text-cyan-400">Супертест</span>
          </h2>
          <p className="text-zinc-500 max-w-xl mx-auto text-sm md:text-base leading-relaxed">
            Один прогон — все 9 предметов вперемешку: дорожка <b className="text-white">плюс Информатика и Английский</b> в
            каждом наборе. Система найдёт твои дыры и выстроит <b className="text-white">личную дорожку</b>:
            слабейшие предметы станут первыми уровнями. Без таймера, без наказаний — чистая диагностика.
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-6">
            {Object.values(SUPER_SUBJECT_META).map((m) => (
              <span
                key={m.short}
                className="px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border"
                style={{ color: m.color, borderColor: `${m.color}30`, backgroundColor: `${m.color}0d` }}
              >
                {m.short}
              </span>
            ))}
          </div>
        </div>

        {superOpen ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-cyan-500/25 bg-zinc-950/80 overflow-hidden"
          >
            <SuperTestFlow embedded defaultMode="standard" onExit={() => setSuperOpen(false)} />
          </motion.div>
        ) : (
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              onClick={() => setSuperOpen(true)}
              className="bg-cyan-500 hover:bg-cyan-400 text-black font-black text-base px-8 py-6 rounded-xl shadow-[0_0_40px_rgba(34,211,238,0.3)]"
            >
              <Zap className="mr-2 w-5 h-5" /> Запустить диагностику
            </Button>
            <Link href="/vpr-super">
              <Button size="lg" variant="outline" className="border-zinc-700 text-zinc-300 font-bold text-base px-8 py-6 rounded-xl">
                Полный экран
              </Button>
            </Link>
          </div>
        )}
      </section>

      {/* ============ ДОРОЖКА УРОВНЕЙ ============ */}
      <section className="relative max-w-5xl mx-auto px-4 py-20">
        <h2 className="text-3xl md:text-4xl font-black text-white text-center mb-4">
          {isReturning ? (
            <>Твоя дорожка: <span className="text-green-400">{completedCount} из {displayOrder.length} сдано</span></>
          ) : (
            <>Семь уровней — <span className="text-green-400">одна дорожка</span></>
          )}
          <span className="block text-lg md:text-xl text-zinc-400 font-bold mt-2">плюс два бонус-предмета: <span style={{ color: "#60a5fa" }}>Информатика</span> и <span style={{ color: "#2dd4bf" }}>Английский</span></span>
        </h2>
        <p className="text-zinc-500 text-center max-w-xl mx-auto mb-6 text-sm md:text-base">
          {VPR_UNLOCK_ALL_SEASON
            ? "Открытый сезон: замковая прогрессия временно выключена — все предметы открыты сразу, а порядок задаёт приоритет прогноза отметок."
            : "Дорожечные предметы открываются по цепочке: ключ от замка — сданный тест предыдущего (минимум 70%). Бонус-предметы открыты сразу — их прокачивает супертест и шпаргалки."}
        </p>
        {/* task248: легенда тиров — чипы на карточках читаются без догадок */}
        {VPR_UNLOCK_ALL_SEASON && (
          <div className="flex flex-wrap justify-center gap-2 mb-12">
            {TIER_LEGEND.map(({ key, hint }) => {
              const t = VPR_PRIORITY_TIERS[key];
              return (
                <span
                  key={key}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border"
                  style={{ color: t.color, borderColor: `${t.color}40`, backgroundColor: `${t.color}0d` }}
                >
                  {t.emoji} {t.label}
                  <span className="text-zinc-500 normal-case font-medium">— {hint}</span>
                </span>
              );
            })}
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border border-zinc-700 bg-zinc-900/60 text-zinc-500">
              · без прогноза
            </span>
          </div>
        )}

        <div className="relative">
          {/* Соединительная линия */}
          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-cyan-500/50 via-green-500/50 to-rose-500/50 hidden md:block" />

          <div className="space-y-8">
            {LEVELS.map((lvl, i) => {
              // task224: живой статус из прогресса юзера.
              // task245: в открытый сезон всё открыто — вместо замков тир приоритета.
              const unlocked = lvl.bonus || isUnlocked(lvl.slug);
              const completed = isCompleted(lvl.slug);
              const locked = !unlocked;
              const isCurrent = !lvl.bonus && nextSlug === lvl.slug;
              const mark = VPR_PROJECTED_MARKS[lvl.slug] ?? null;
              const tierDef = VPR_PRIORITY_TIERS[vprPriorityTierKey(mark)];
              const criticalOpen = VPR_UNLOCK_ALL_SEASON && !locked && !completed && tierDef.key === "critical";
              return (
                <motion.div
                  key={lvl.n}
                  initial={{ opacity: 0, x: i % 2 ? 40 : -40 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.5 }}
                  className={cn(
                    "relative flex items-center gap-5 md:gap-8",
                    i % 2 ? "md:flex-row-reverse md:text-right" : ""
                  )}
                >
                  {/* Узел на линии: сдан = залит + галочка, текущий = пульс */}
                  <div className={cn(
                    "hidden md:block absolute left-1/2 -translate-x-1/2 w-4 h-4 rounded-full border-2 z-10",
                    isCurrent && "animate-pulse"
                  )}
                       style={{ borderColor: criticalOpen ? tierDef.color : lvl.color, backgroundColor: locked ? "#030712" : criticalOpen ? tierDef.color : lvl.color, boxShadow: isCurrent ? `0 0 12px ${criticalOpen ? tierDef.color : lvl.color}` : undefined }} />

                  <div className="w-1/2 hidden md:block" />

                  <div className={cn(
                    "flex-1 md:w-[calc(50%-2.5rem)] p-5 rounded-2xl border bg-zinc-950/70 backdrop-blur-sm",
                    locked
                      ? "border-zinc-800/50"
                      : completed
                        ? "border-green-500/40"
                        : lvl.bonus
                          ? "border-dashed"
                          : "border-green-500/30",
                    isCurrent && "shadow-[0_0_25px_rgba(74,222,128,0.15)]"
                  )} style={criticalOpen ? { borderColor: `${tierDef.color}88`, boxShadow: `0 0 25px ${tierDef.color}26` } : (!locked && lvl.bonus && !completed ? { borderColor: `${lvl.color}50` } : undefined)}>
                    <div className={cn("flex items-center gap-3", i % 2 ? "md:flex-row-reverse" : "")}>
                      {locked ? (
                        <div className="w-11 h-11 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
                          <Lock className="w-5 h-5 text-zinc-600" />
                        </div>
                      ) : completed ? (
                        <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border border-green-500/50"
                             style={{ backgroundColor: `${lvl.color}18` }}>
                          <Trophy className="w-5 h-5 text-green-400" />
                        </div>
                      ) : lvl.bonus ? (
                        <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border border-dashed"
                             style={{ backgroundColor: `${lvl.color}12`, borderColor: `${lvl.color}60` }}>
                          <Sparkles className="w-5 h-5" style={{ color: lvl.color }} />
                        </div>
                      ) : (
                        <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border"
                             style={{ backgroundColor: `${lvl.color}12`, borderColor: criticalOpen ? `${tierDef.color}60` : `${lvl.color}30` }}>
                          <Unlock className="w-5 h-5" style={{ color: lvl.color }} />
                        </div>
                      )}
                      <div>
                        <div className="text-[9px] font-mono uppercase tracking-[0.25em] text-zinc-600">
                          {lvl.bonus ? "Bonus" : `Level ${lvl.n}`}{" "}
                          {locked ? "// locked" : completed ? "// сдан ✓" : isCurrent ? "// твой бой" : lvl.bonus ? "// вне дорожки" : VPR_UNLOCK_ALL_SEASON ? "// открытый сезон" : "// открыт"}
                        </div>
                        <div className="text-lg font-black" style={{ color: locked ? "#71717a" : completed ? "#4ade80" : "#fff" }}>
                          {lvl.label}
                        </div>
                      </div>
                      {/* task245: чип приоритета по прогнозу отметки */}
                      {VPR_UNLOCK_ALL_SEASON && !locked && mark !== null && !completed && (
                        <span
                          className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border shrink-0"
                          style={{ color: tierDef.color, borderColor: `${tierDef.color}50`, backgroundColor: `${tierDef.color}12` }}
                        >
                          {tierDef.emoji} {vprFormatMark(mark)} · {tierDef.label}
                        </span>
                      )}
                    </div>
                    {/* task248: действия уровня — шпаргалка (FEED) и тест (FIGHT)
                        прямо на карточке; раньше дорожка была декоративной. */}
                    {!locked && (
                      <div className={cn("mt-4 flex flex-wrap items-center gap-2", i % 2 ? "md:justify-end" : "")}>
                        <Link
                          href={cheatsheetHref(lvl.slug)}
                          className="group inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition hover:-translate-y-0.5"
                          style={{
                            color: criticalOpen ? tierDef.color : lvl.color,
                            borderColor: criticalOpen ? `${tierDef.color}55` : `${lvl.color}40`,
                            backgroundColor: criticalOpen ? `${tierDef.color}10` : `${lvl.color}0d`,
                          }}
                        >
                          📖 Шпаргалка
                          <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                        </Link>
                        <Link
                          href={testHref(lvl.slug)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700/70 bg-zinc-900/60 px-3 py-1.5 text-xs font-bold text-zinc-300 transition hover:-translate-y-0.5 hover:border-zinc-500 hover:text-white"
                        >
                          ⚔ Тест
                        </Link>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
        {/* task248: сайд-сектор — раньше он упоминался только в финальном CTA,
            и 5 предметов 8 класса были физически невидимы на лендинге. Те же
            действия, что на карточках дорожки (шпаргалка/тест) + чип прогноза. */}
        <div className="mt-14">
          <div className="flex items-center justify-center gap-3 mb-6">
            <span className="h-px w-10 bg-zinc-800" aria-hidden />
            <h3 className="text-sm font-black uppercase tracking-[0.3em] text-zinc-400">
              Сайд-сектор · <span className="text-zinc-600">вне дорожки</span>
            </h3>
            <span className="h-px w-10 bg-zinc-800" aria-hidden />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {SIDE_SECTOR.map((s) => {
              const mark = VPR_PROJECTED_MARKS[s.slug] ?? null;
              const tierDef = VPR_PRIORITY_TIERS[vprPriorityTierKey(mark)];
              const isCritical = VPR_UNLOCK_ALL_SEASON && tierDef.key === "critical";
              return (
                <motion.div
                  key={s.slug}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4 }}
                  className="p-4 rounded-2xl border bg-zinc-950/70 backdrop-blur-sm flex flex-col gap-3"
                  style={{ borderColor: isCritical ? `${tierDef.color}66` : "#27272a80", boxShadow: isCritical ? `0 0 22px ${tierDef.color}1f` : undefined }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-black text-white">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.color, boxShadow: `0 0 8px ${s.color}` }} aria-hidden />
                      {s.label}
                    </span>
                    {VPR_UNLOCK_ALL_SEASON && (
                      <span className="text-[9px] font-bold uppercase shrink-0" style={{ color: tierDef.color }} title={tierDef.label}>
                        {tierDef.emoji}
                      </span>
                    )}
                  </div>
                  <div className="mt-auto flex flex-col gap-1.5">
                    <Link
                      href={cheatsheetHref(s.slug)}
                      className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition hover:-translate-y-0.5"
                      style={{ color: s.color, borderColor: `${s.color}40`, backgroundColor: `${s.color}0d` }}
                    >
                      📖 Шпаргалка
                    </Link>
                    <Link
                      href={testHref(s.slug)}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-700/70 bg-zinc-900/60 px-2.5 py-1.5 text-[11px] font-bold text-zinc-300 transition hover:-translate-y-0.5 hover:text-white"
                    >
                      ⚔ Тест
                    </Link>
                  </div>
                </motion.div>
              );
            })}
          </div>
          <p className="text-center text-[11px] font-mono text-zinc-600 mt-4">
            14/14 шпаргалок 8 класса онлайн — читай до боя, пересдавай после
          </p>
        </div>
      </section>

      {/* ============ МЕДАЛИ ОПЕРАТОРА (task224) ============ */}
      {achDefs.length > 0 && (
        <section className="relative max-w-5xl mx-auto px-4 pb-20">
          <div className="rounded-2xl border border-yellow-500/25 bg-gradient-to-b from-yellow-950/10 to-zinc-950/60 p-6 sm:p-8">
            <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-yellow-400" />
                <h3 className="text-xl font-black text-white">Твои медали</h3>
              </div>
              <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-yellow-500/70">
                {achDefs.length} / {VPR_ACHIEVEMENTS.length} получено
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {VPR_ACHIEVEMENTS.map((a) => {
                const got = achDefs.some((d) => d.key === a.key);
                return (
                  <motion.div
                    key={a.key}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className={cn(
                      "p-4 rounded-xl border text-left",
                      got
                        ? "border-yellow-500/40 bg-yellow-500/10"
                        : "border-zinc-800/60 bg-zinc-950/50 opacity-50"
                    )}
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-lg leading-none">{a.title.split(" ")[0]}</span>
                      <span className={cn("text-xs font-black", got ? "text-yellow-300" : "text-zinc-500")}>
                        {a.title.split(" ").slice(1).join(" ")}
                      </span>
                      {!got && <Lock className="w-3 h-3 text-zinc-600 ml-auto" />}
                    </div>
                    <p className="text-[11px] text-zinc-500 leading-relaxed">
                      {got ? a.text("этот уровень") : "Ещё не получена — путь продолжается."}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ============ ЦИКЛ FEED→FIGHT→FAIL→REPEAT→UPGRADE ============ */}
      <section id="loop" className="relative py-20 bg-[#050a18]">
        <div className="max-w-5xl mx-auto px-4">
          <h2 className="text-3xl md:text-4xl font-black text-white text-center mb-4">
            Протокол <span className="text-green-400">прокачки</span>
          </h2>
          <p className="text-zinc-500 text-center max-w-xl mx-auto mb-16 text-sm md:text-base">
            Пять фаз цикла. В Матрице их проходят все — от Нео до топов вашего класса.
          </p>

          <div className="space-y-16 md:space-y-24">
            {LOOP_STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.key}
                  initial={{ opacity: 0, y: 40 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-80px" }}
                  transition={{ duration: 0.6 }}
                  className={cn(
                    "flex flex-col md:flex-row items-center gap-8 md:gap-12",
                    i % 2 ? "md:flex-row-reverse" : ""
                  )}
                >
                  {/* Картинка фазы */}
                  <div className="w-full md:w-1/2 relative group">
                    <div className="relative rounded-2xl overflow-hidden border aspect-[16/10]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={step.img}
                        alt={step.title}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#030712]/80 via-transparent to-transparent" />
                      <div className="absolute top-4 left-4 font-mono text-[10px] uppercase tracking-[0.3em] px-2.5 py-1 rounded-full border"
                           style={{ color: step.color, borderColor: `${step.color}50`, backgroundColor: `${step.color}10` }}>
                        phase_{String(i + 1).padStart(2, "0")}
                      </div>
                    </div>
                  </div>

                  {/* Текст фазы */}
                  <div className="w-full md:w-1/2">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 rounded-xl flex items-center justify-center border shrink-0"
                           style={{ backgroundColor: `${step.color}12`, borderColor: `${step.color}30` }}>
                        <Icon className="w-6 h-6" style={{ color: step.color }} />
                      </div>
                      <h3 className="text-2xl font-black text-white tracking-tight">{step.title}</h3>
                    </div>
                    <p className="text-zinc-400 leading-relaxed mb-4">{step.text}</p>
                    <div className="inline-flex items-center gap-2 text-[11px] font-mono px-3 py-1.5 rounded-full border border-zinc-800 bg-zinc-900/60 text-zinc-400">
                      <Sparkles className="w-3.5 h-3.5" style={{ color: step.color }} />
                      {step.hint}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============ ФИНАЛЬНЫЙ CTA ============ */}
      <section className="relative py-24 overflow-hidden">
        <MatrixRain />
        <div className="absolute inset-0 bg-gradient-to-b from-[#030712] via-transparent to-[#030712]" />
        <div className="relative z-10 max-w-3xl mx-auto px-4 text-center">
          <Trophy className="w-14 h-14 text-yellow-400 mx-auto mb-6" />
          <h2 className="text-4xl md:text-5xl font-black text-white mb-6 leading-tight">
            Середина года — <span className="text-green-400">пройдена</span>
          </h2>
          <p className="text-zinc-400 leading-relaxed mb-10 max-w-xl mx-auto">
            {completedCount === displayOrder.length && completedCount > 0 ? (
              <>Все семь зелёных галочек собраны — контрольные больше не монстр, а пройденный чекпоинт.
              Сайд-сектор уже открыт: химия, физика, биология, география, обществознание.</>
            ) : isReturning ? (
              <>До полной сборки осталось {displayOrder.length - completedCount} {"уровн" + (displayOrder.length - completedCount === 1 ? "ень" : "ей")}.
              Красная или синяя пилюля — найти свои дыры или продолжить дорожку?</>
            ) : (
              <>Семь зелёных галочек на дорожке — и контрольные больше не монстр,
              а чекпоинт, который ты уже прошёл в тренажёре. Красная или синяя пилюля —
              то есть, найти свои дыры или начать первый уровень?</>
            )}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              onClick={() => {
                setSuperOpen(true);
                document.getElementById("super")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="bg-green-500 hover:bg-green-400 text-black font-black text-base px-8 py-6 rounded-xl shadow-[0_0_40px_rgba(34,197,94,0.35)]"
            >
              <Radar className="mr-2 w-5 h-5" /> Пройти Супертест
            </Button>
            <Link href="/vpr-tests">
              <Button size="lg" variant="outline" className="border-green-500/40 text-green-400 font-bold text-base px-8 py-6 rounded-xl">
                {isReturning ? "Продолжить дорожку" : "Начать уровень 1"}
              </Button>
            </Link>
          </div>
          <div className="mt-12 text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-600">
            {isReturning ? "Прогресс: " + completedCount + "/" + displayOrder.length + " // замки помнят тебя" : "I know kung fu… and теорему Пифагора"}
          </div>
        </div>
      </section>
    </div>
  );
}
