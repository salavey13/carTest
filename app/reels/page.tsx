import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowDownRight,
  ArrowRight,
  Bot,
  BrainCircuit,
  Camera,
  Check,
  Clapperboard,
  Compass,
  Instagram,
  Lightbulb,
  MessageCircle,
  Play,
  Sparkles,
  Users,
  WandSparkles,
  ChartNoAxesCombined,
  Repeat2,
  MessagesSquare,
  CalendarDays,
  Globe2,
  Target,
} from "lucide-react";
import { crewLandingMetadata } from "@/app/franchize/lib/landing-meta";

const CHAT_URL = "https://t.me/+Cm8UjLPriCwwMDEy";
const BOT_URL = "https://t.me/mediadvizh_bot";
const PRESIDENT_URL = "https://t.me/katyaPRO_smm";
const CATALOG_URL = "/franchize/reels-league?mode=service";
const LOGO_URL = "/images/reels/reels-league-logo.webp";
const HERO_ART_URL = "https://scalepost.pro/shots/step-2-v2.webp";

export const metadata: Metadata = crewLandingMetadata({
  slug: "reels",
  siteName: "REELS LEAGUE",
  title: "REELS LEAGUE — команда, идеи и Reels с ИИ",
  description:
    "Команда для тех, кто хочет чаще создавать Reels: идеи, челленджи, разборы, AI-инструменты и поддержка на каждом этапе.",
  ogTitle: "REELS LEAGUE — идеи, практика и команда",
  ogDescription:
    "Присоединяйся к творческой команде, участвуй в челленджах, пробуй форматы и создавай контент вместе.",
  ogImage: "/images/reels/ekaterina-bykova.jpg",
  ogImageAlt: "REELS LEAGUE — Мастерская контента с ИИ",
});

const tracks = [
  { number: "01", icon: Target, title: "Пойми свою аудиторию", text: "Разбирай боли, желания, сомнения и мотивы людей. Учись смотреть на блог глазами потенциального клиента и находить темы, которые действительно ему важны.", tag: "Стратегия и ЦА" },
  { number: "02", icon: Clapperboard, title: "Пиши сценарии, которые хочется досмотреть", text: "Собирай Reels вокруг конкретного хука, живого развития мысли, усиления и естественного CTA. Получай идеи, варианты заходов, подписи и рекомендации по съёмке.", tag: "Сценарии Reels" },
  { number: "03", icon: BrainCircuit, title: "Создавай контент с ИИ", text: "Используй нейросети для идей, текстов, изображений, видео, озвучки, музыки и субтитров. Осваивай разные модели и собирай цельный ролик из сцен.", tag: "AI-производство" },
  { number: "04", icon: Repeat2, title: "Автоматизируй публикации", text: "Знакомься с инструментами, которые помогают тестировать форматы, планировать публикации и не терять результаты экспериментов.", tag: "Инструменты по желанию" },
  { number: "05", icon: ChartNoAxesCombined, title: "Анализируй, что работает", text: "Смотри на охваты, активность и динамику аудитории, сравнивай публикации и превращай наблюдения в следующие контент-гипотезы.", tag: "Аналитика" },
  { number: "06", icon: MessagesSquare, title: "Превращай внимание в диалог", text: "Знакомься с автоматизацией комментариев и Direct, Instagram- и Telegram-воронками, которые помогают отвечать аудитории и собирать обращения.", tag: "Чат-боты и воронки" },
];

const principles = [
  "Не просто смотрим уроки — пробуем инструменты на своих задачах.",
  "Не соревнуемся друг с другом — усиливаем общую команду.",
  "Не гонимся за каждой новинкой — выбираем то, что действительно помогает.",
];

export default function ReelsLandingPage() {
  return (
    <main className="reels-page min-h-screen scroll-smooth overflow-hidden bg-[#08050d] text-[#fff9ff] selection:bg-pink-500/40 selection:text-white" style={{ backgroundImage: "radial-gradient(ellipse at 12% 14%, rgba(190,35,255,.20), transparent 34%), radial-gradient(ellipse at 88% 28%, rgba(255,103,30,.14), transparent 34%), radial-gradient(ellipse at 55% 76%, rgba(255,30,125,.13), transparent 38%), linear-gradient(180deg,#090510 0%,#100716 48%,#08050d 100%)" }}>
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
        <div className="absolute -left-48 -top-40 h-[34rem] w-[34rem] rounded-full bg-fuchsia-600/20 blur-[130px]" />
        <div className="absolute -right-48 top-[28rem] h-[38rem] w-[38rem] rounded-full bg-violet-600/20 blur-[150px]" />
        <div className="absolute bottom-[-18rem] left-[25%] h-[34rem] w-[34rem] rounded-full bg-orange-500/10 blur-[140px]" />
        <div className="absolute inset-0 opacity-[0.14]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px)", backgroundSize: "48px 48px", maskImage: "linear-gradient(to bottom, black, transparent 88%)" }} />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 md:px-8">
        <Link href="/reels" className="group flex items-center gap-3" aria-label="REELS LEAGUE — главная">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-fuchsia-300/30 bg-fuchsia-400/10 text-fuchsia-200 shadow-[0_0_28px_rgba(217,70,239,0.16)]">
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </span>
          <span className="leading-none">
            <span className="block text-sm font-black tracking-[0.2em]">REELS</span>
            <span className="mt-1 block text-[10px] font-bold tracking-[0.32em] text-fuchsia-300">LEAGUE</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-white/65 md:flex">
          <a href="#faculty" className="transition hover:text-white">Мастерская</a>
          <a href="#automation" className="transition hover:text-white">Автоматизация</a>
          <a href="#prompts" className="transition hover:text-white">AI-мастерская</a>
          <a href="#president" className="transition hover:text-white">Президент</a>
          <a href="#community" className="transition hover:text-white">Команда</a>
        </nav>
        <a href={CHAT_URL} target="_blank" rel="noreferrer" className="rounded-full border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-bold text-white transition hover:border-fuchsia-300/50 hover:bg-fuchsia-400/10 sm:text-sm">
          Вступить в лигу <ArrowRight className="ml-1 inline h-4 w-4" />
        </a>
      </header>

      <section className="reels-reveal relative z-10 mx-auto grid min-h-[min(850px,calc(100svh-80px))] w-full max-w-7xl items-center gap-12 px-5 pb-20 pt-14 md:grid-cols-[1.05fr_0.95fr] md:px-8 md:pb-28 md:pt-20">
        <div>
          <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-2xl border border-fuchsia-300/25 bg-fuchsia-300/[0.08] px-3 py-2 text-[10px] font-bold uppercase tracking-[0.12em] text-fuchsia-200 sm:rounded-full sm:px-4 sm:text-[11px] sm:tracking-[0.2em]">
            <Sparkles className="h-3.5 w-3.5" />
            Мастерская контента с ИИ
          </div>
          <h1 className="mt-7 max-w-3xl text-[clamp(2.8rem,8vw,5.3rem)] font-black leading-[0.94] tracking-[-0.06em]">
            Твой блог.
            <span className="block bg-gradient-to-r from-[#ff4bc4] via-[#d66cff] to-[#ff9b55] bg-clip-text text-transparent">Твои правила.</span>
            <span className="block text-white/90">Новые возможности.</span>
          </h1>
          <p className="mt-7 max-w-xl text-base leading-8 text-white/65 sm:text-lg">
            Идеи для Reels, современные форматы, AI-инструменты и поддержка команды —
            чтобы создавать контент увереннее, находить свой стиль и развивать блог без вечного «с чего начать?».
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <a href={CHAT_URL} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#ed2cba] via-[#b82cff] to-[#ff7a32] px-6 py-4 text-sm font-extrabold text-white shadow-[0_14px_45px_rgba(192,38,211,0.25)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_55px_rgba(192,38,211,0.36)]">
              <Users className="h-4 w-4" /> Присоединиться к команде <ArrowRight className="h-4 w-4" />
            </a>
            <a href={BOT_URL} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.05] px-6 py-4 text-sm font-bold text-white/85 transition hover:border-orange-200/40 hover:bg-orange-300/[0.08]">
              <Bot className="h-4 w-4" /> Открыть Telegram-бота
            </a>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/40">
            <span className="inline-flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-300" /> Практика и эксперименты</span>
            <span className="inline-flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-300" /> AI без магии и лишнего шума</span>
          </div>
        </div>

        <div className="reels-float group relative mx-auto w-full max-w-[560px]">
          <div className="absolute -inset-8 rounded-[3rem] bg-gradient-to-br from-fuchsia-500/30 via-violet-500/20 to-orange-400/25 blur-3xl transition duration-700 group-hover:scale-105" />
          <div className="relative overflow-hidden rounded-[2rem] border border-fuchsia-200/20 bg-[#170817] shadow-[0_35px_100px_rgba(0,0,0,0.5)]">
            <div className="relative aspect-[4/3] overflow-hidden">
              <img src={HERO_ART_URL} alt="Пример создания и подготовки вариантов коротких видео в контентной студии" className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.035]" loading="eager" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#100511] via-[#100511]/5 to-transparent" />
              <div className="absolute left-4 top-4 rounded-full border border-white/20 bg-black/35 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/85 backdrop-blur-md">Идея → ролик → результат</div>
              <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                <div><p className="text-[10px] font-bold uppercase tracking-[0.22em] text-pink-200">Creator workflow</p><p className="mt-1 text-2xl font-black text-white sm:text-3xl">Создавай. Пробуй. Расти.</p></div>
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/25 bg-fuchsia-500/25 text-white backdrop-blur-md"><Play className="h-5 w-5 fill-current" /></span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-px bg-white/10">
              <div className="bg-[#170817] p-3 sm:p-4"><Camera className="h-5 w-5 text-pink-300" /><p className="mt-2 text-xs font-bold">Снимай</p><p className="mt-1 text-[10px] text-white/45">Свой контент</p></div>
              <div className="bg-[#170817] p-3 sm:p-4"><WandSparkles className="h-5 w-5 text-violet-300" /><p className="mt-2 text-xs font-bold">Экспериментируй</p><p className="mt-1 text-[10px] text-white/45">Пробуй ИИ</p></div>
              <div className="bg-[#170817] p-3 sm:p-4"><ChartNoAxesCombined className="h-5 w-5 text-orange-300" /><p className="mt-2 text-xs font-bold">Анализируй</p><p className="mt-1 text-[10px] text-white/45">Смотри результат</p></div>
            </div>
          </div>
          <div className="absolute -bottom-6 -left-4 hidden w-40 overflow-hidden rounded-2xl border border-fuchsia-200/30 shadow-2xl sm:block"><img src="/images/reels/ekaterina-bykova.jpg" alt="Екатерина Быкова" className="h-44 w-full object-cover object-top" loading="lazy" /><span className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent px-3 pb-2 pt-7 text-xs font-bold text-white">Екатерина Быкова</span></div>
        </div>
            <div className="flex items-center justify-between border-b border-white/10 pb-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-fuchsia-300">Creator mode</p>
                <p className="mt-1 text-sm font-semibold text-white/85">Контент начинается с идеи</p>
              </div>
              <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-[10px] font-bold text-emerald-200">ON AIR</span>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="col-span-2 rounded-2xl border border-fuchsia-300/20 bg-gradient-to-br from-fuchsia-500/15 to-violet-500/10 p-5">
                <div className="flex items-center justify-between">
                  <Camera className="h-6 w-6 text-fuchsia-200" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/35">01 / idea</span>
                </div>
                <p className="mt-7 text-2xl font-black tracking-tight">Зацепи внимание.</p>
                <p className="mt-1 text-sm text-white/50">Найди тему, которая важна твоей аудитории.</p>
              </div>
              <div className="rounded-2xl border border-violet-300/15 bg-violet-400/[0.08] p-4">
                <WandSparkles className="h-5 w-5 text-violet-200" />
                <p className="mt-5 text-lg font-bold">ИИ</p>
                <p className="mt-1 text-xs leading-5 text-white/45">Инструмент, а не волшебная кнопка</p>
              </div>
              <div className="rounded-2xl border border-orange-300/15 bg-orange-400/[0.07] p-4">
                <Clapperboard className="h-5 w-5 text-[#ffb3d5]" />
                <p className="mt-5 text-lg font-bold">Reels</p>
                <p className="mt-1 text-xs leading-5 text-white/45">История в коротком формате</p>
              </div>
            </div>
            <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#f52bbd]/25 to-[#ff8a42]/20"><Lightbulb className="h-4 w-4 text-amber-200" /></div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white/80">Идея → сценарий → публикация</p>
                  <p className="mt-1 text-[11px] text-white/40">Экспериментируй. Анализируй. Повторяй.</p>
                </div>
                <ArrowDownRight className="h-5 w-5 text-fuchsia-200" />
              </div>
            </div>
          </div>
          <div className="absolute -bottom-5 -left-5 hidden rounded-2xl border border-orange-200/20 bg-[#1b1118]/95 px-4 py-3 shadow-xl sm:block">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb3d5]">Team energy</p>
            <p className="mt-1 text-sm font-bold">Вместе сильнее ❤️</p>
          </div>
        </div>
      </section>

      <section id="faculty" className="reels-reveal relative z-10 scroll-mt-24 border-y border-white/[0.07] bg-white/[0.035]">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-200">Твой факультет</p>
            <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">Четыре направления. Один творческий двигатель.</h2>
            <p className="mt-4 leading-7 text-white/55">Не нужно быть блогером-миллионником или знать все нейросети. Начинаем с твоих задач и постепенно собираем рабочую систему контента.</p>
          </div>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href={CATALOG_URL} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-fuchsia-200/30 bg-fuchsia-400/10 px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-fuchsia-400/20">Все форматы мастерской <ArrowRight className="h-4 w-4" /></Link>
            <a href={BOT_URL} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 px-5 py-3 text-sm font-bold text-white/75 transition hover:text-white">Выбрать направление в боте <Bot className="h-4 w-4" /></a>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {tracks.map((track) => {
              const Icon = track.icon;
              return (
                <article key={track.number} className="group rounded-3xl border border-white/10 bg-[#170b1b]/75 p-6 transition hover:-translate-y-1 hover:border-fuchsia-300/30 hover:bg-[#1b1428] sm:p-8">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tracking-[0.2em] text-white/30">{track.number} / 04</span>
                    <Icon className="h-6 w-6 text-fuchsia-200 transition group-hover:scale-110" />
                  </div>
                  <p className="mt-8 text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-200">{track.tag}</p>
                  <h3 className="mt-2 text-2xl font-extrabold">{track.title}</h3>
                  <p className="mt-3 max-w-xl text-sm leading-7 text-white/55">{track.text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="reels-reveal relative z-10 border-y border-white/[0.07] bg-[#100713]/85">
        <div className="mx-auto max-w-7xl px-5 py-16 md:px-8 md:py-20">
          <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.24em] text-orange-200">Как выглядит практика</p><h2 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">Не теория ради теории — пробуем на деле.</h2><p className="mt-4 leading-7 text-white/55">Отбираем идеи, делаем версии, публикуем, смотрим на отклик и решаем, что тестировать дальше.</p></div>
          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["Идеи и референсы","https://scalepost.pro/shots/step-1-v2.webp"],
              ["Варианты ролика","https://scalepost.pro/shots/step-2-v2.webp"],
              ["Публикации и тесты","https://scalepost.pro/shots/step-3.webp"],
            ].map(([title,src],i)=><article key={title} className="group overflow-hidden rounded-3xl border border-white/10 bg-[#170b1b] transition duration-500 hover:-translate-y-1 hover:border-fuchsia-200/30"><div className="relative aspect-[16/10] overflow-hidden"><img src={src} alt={title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" /></div><div className="flex items-center gap-3 p-4"><span className="text-xs font-black text-fuchsia-200">0{i+1}</span><h3 className="font-bold">{title}</h3></div></article>)}
          </div>
          <p className="mt-4 text-[11px] leading-5 text-white/35">Примеры интерфейса ScalePost. Возможности и условия сервисов могут меняться.</p>
        </div>
      </section>

      <section className="reels-reveal relative z-10 border-y border-fuchsia-200/15 bg-gradient-to-r from-fuchsia-500/[0.12] via-violet-500/[0.08] to-orange-400/[0.10]">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 sm:flex-row sm:items-center sm:justify-between md:px-8">
          <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-pink-200">Первый шаг — простой</p><h2 className="mt-2 text-2xl font-black sm:text-3xl">Начни с одного челленджа.</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-white/60">Зайди в чат, познакомься с командой и выбери тему, которую хочется попробовать.</p></div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row"><a href={CHAT_URL} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#ed2cba] via-[#a82cff] to-[#ff7a32] px-5 py-3 text-sm font-extrabold text-white shadow-lg transition hover:-translate-y-0.5">Войти в команду <ArrowRight className="h-4 w-4" /></a><Link href={CATALOG_URL} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-black/15 px-5 py-3 text-sm font-bold text-white/85 transition hover:bg-white/10">Посмотреть форматы <ArrowRight className="h-4 w-4" /></Link></div>
        </div>
      </section>
      <section id="automation" className="reels-reveal relative z-10 border-y border-white/[0.07] bg-[#100713]/90">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-24">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
            <div><p className="text-xs font-bold uppercase tracking-[0.24em] text-fuchsia-200">Инструменты на подхвате</p><h2 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">Когда захочется ускориться — подключай инструменты.</h2></div>
            <p className="max-w-2xl leading-8 text-white/60">Сначала — идеи, практика и команда. А если захочется ускорить отдельные этапы, можно познакомиться с инструментами для тестирования роликов, публикаций, аналитики и AI-производства.</p>
          </div>
          <div className="mt-12 grid gap-5 lg:grid-cols-2">
            <article className="rounded-[2rem] border border-fuchsia-300/20 bg-gradient-to-br from-fuchsia-500/[0.12] to-violet-500/[0.06] p-6 sm:p-8">
              <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-fuchsia-300/10 text-fuchsia-200"><Repeat2 className="h-5 w-5" /></div><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-fuchsia-200">Продвижение и автоматизация</p><h3 className="mt-1 text-2xl font-black">ScalePost</h3></div></div>
              <p className="mt-5 text-sm leading-7 text-white/65">Инструменты для работы с уже созданными роликами и аккаунтом: тестовые варианты Reels, планирование публикаций, автопилот, кросспостинг и сводки по результатам.</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  ["Пробные Reels","Подготовка нескольких вариантов ролика и публикация по расписанию."],
                  ["Автопилот","Повторная публикация выбранных роликов в автоматическом режиме."],
                  ["Кросспостинг","Перенос контента в дополнительные социальные сети."],
                  ["Аналитика","Сводки по охватам, подписчикам и активности."],
                  ["Чат-боты","Автоматизация комментариев и Direct, сценарии для Instagram и Telegram."],
                  ["AI-помощник","Идеи, сценарии, тексты, заголовки и анализ блога."]
                ].map(([title,body])=><div key={title} className="rounded-2xl border border-white/10 bg-black/15 p-4"><p className="text-sm font-bold text-white/90">{title}</p><p className="mt-1 text-xs leading-6 text-white/50">{body}</p></div>)}
              </div>
              <a href="https://scalepost.pro/guides/" target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-fuchsia-200 hover:text-white">Методичка ScalePost <ArrowRight className="h-4 w-4" /></a>
            </article>
            <article className="rounded-[2rem] border border-orange-300/20 bg-gradient-to-br from-orange-500/[0.10] to-fuchsia-500/[0.07] p-6 sm:p-8">
              <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-300/10 text-orange-200"><WandSparkles className="h-5 w-5" /></div><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-200">AI-контент-студия</p><h3 className="mt-1 text-2xl font-black">Scale Studio</h3></div></div>
              <p className="mt-5 text-sm leading-7 text-white/65">Единое пространство для генерации изображений, видео, озвучки и музыки. Можно создавать персонажей, оживлять фотографии, собирать ролики из сцен и менять отдельные фрагменты.</p>
              <div className="mt-6 grid grid-cols-2 gap-3">{["Kling · Veo · Seedance · Wan","Gemini · Grok · GPT Image","ElevenLabs · озвучка","Suno · музыка","Видео из нескольких сцен","Субтитры и визуальные идеи"].map(item=><div key={item} className="rounded-xl border border-white/10 bg-black/15 px-3 py-3 text-xs font-semibold text-white/65">{item}</div>)}</div>
              <a href="https://scalepost.pro/s/basalt777" target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-orange-200 hover:text-white">Открыть Scale Studio <ArrowRight className="h-4 w-4" /></a>
            </article>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5"><CalendarDays className="h-5 w-5 text-fuchsia-200" /><p className="mt-4 font-bold">Планирование и автопилот</p><p className="mt-2 text-xs leading-6 text-white/50">Настрой публикации и следи за результатами. Автоматизация не отменяет проверку качества, правил и реакции аудитории.</p></div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5"><Globe2 className="h-5 w-5 text-cyan-200" /><p className="mt-4 font-bold">Больше одной площадки</p><p className="mt-2 text-xs leading-6 text-white/50">Изучи перенос контента в YouTube Shorts, TikTok, Facebook и Threads — там, где доступны нужные интеграции.</p></div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5"><ChartNoAxesCombined className="h-5 w-5 text-violet-200" /><p className="mt-4 font-bold">Решения по данным</p><p className="mt-2 text-xs leading-6 text-white/50">Сравнивай гипотезы и метрики, а не ориентируйся на обещания гарантированных охватов или вирусности.</p></div>
          </div>
          <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.025] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-fuchsia-200">Хочешь попробовать?</p><p className="mt-2 text-sm leading-6 text-white/60">Возможности, доступность и стоимость могут меняться. Актуальные условия лучше проверить на официальной странице перед регистрацией.</p></div>
            <div className="flex shrink-0 flex-wrap gap-3"><a href="https://scalepost.pro/" target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-fuchsia-200/25 bg-fuchsia-400/10 px-4 py-2 text-xs font-bold text-fuchsia-100 hover:bg-fuchsia-400/20">ScalePost <ArrowRight className="h-3.5 w-3.5" /></a><a href="https://scalepost.pro/s/basalt777" target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-orange-200/25 bg-orange-400/10 px-4 py-2 text-xs font-bold text-orange-100 hover:bg-orange-400/20">Scale Studio <ArrowRight className="h-3.5 w-3.5" /></a></div>
          </div>
          <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.025] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-white/40">О разработчике экосистемы</p><p className="mt-2 font-bold">Стивен Осенья · ScalePost и Scale Studio</p><p className="mt-1 text-xs leading-6 text-white/45">В материалах лиги указан как основатель сервисов и специалист с 11-летним опытом в digital-маркетинге.</p></div>
            <div className="flex flex-wrap gap-3 text-xs font-bold"><a href="https://www.instagram.com/steven2go" target="_blank" rel="noreferrer" className="text-fuchsia-200 hover:text-white">Instagram</a><a href="https://t.me/osenya_marketing" target="_blank" rel="noreferrer" className="text-cyan-200 hover:text-white">Telegram</a><a href="https://www.instagram.com/scalepost.pro" target="_blank" rel="noreferrer" className="text-white/65 hover:text-white">ScalePost</a></div>
          </div>
          <p className="mt-7 text-xs leading-6 text-white/35">Описание функций и тарифов подготовлено по материалам, переданным участниками лиги. Доступность отдельных возможностей, лимиты, цены и условия сервисов могут меняться. Автомонтаж в предоставленной методичке обозначен как бета-функция, поэтому здесь не представлен как гарантированно доступный инструмент.</p>
        </div>
      </section>

      <section id="prompts" className="reels-reveal relative z-10 mx-auto max-w-7xl px-5 py-16 md:px-8 md:py-20">
        <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-200">AI-мастерская</p><h2 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">Не проси ИИ «сделать вирусно». Дай ему контекст.</h2><p className="mt-4 leading-7 text-white/55">В основе сильного контента — понимание человека по ту сторону экрана. В лиге собраны подходы и промпты, которые помогают исследовать аудиторию, находить смыслы и превращать идеи в сценарии.</p></div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <article className="rounded-3xl border border-white/10 bg-[#170b1b]/80 p-6"><Target className="h-6 w-6 text-fuchsia-200" /><h3 className="mt-5 text-xl font-extrabold">Исследование аудитории</h3><p className="mt-3 text-sm leading-7 text-white/55">Боли, желания, сомнения, возражения и мотивы. Смотри на продукт глазами потенциального клиента, проверяй гипотезы и не путай предположения ИИ с реальными интервью.</p></article>
          <article className="rounded-3xl border border-white/10 bg-[#170b1b]/80 p-6"><Clapperboard className="h-6 w-6 text-cyan-200" /><h3 className="mt-5 text-xl font-extrabold">Сценарий Reels</h3><p className="mt-3 text-sm leading-7 text-white/55">Сначала бриф: ниша, аудитория, цель, продукт, главная мысль, стиль, формат и длина. Затем — хук, развитие, усиление, финал и CTA, подписи, идеи съёмки и альтернативные заходы.</p></article>
          <article className="rounded-3xl border border-white/10 bg-[#151020]/80 p-6"><BrainCircuit className="h-6 w-6 text-violet-200" /><h3 className="mt-5 text-xl font-extrabold">Проверка качества</h3><p className="mt-3 text-sm leading-7 text-white/55">Проверяй, звучит ли текст по-человечески, можно ли произнести его в кадре, есть ли конкретика и не обещает ли сценарий того, чего продукт не даёт.</p></article>
        </div>
        <div className="mt-5 rounded-3xl border border-fuchsia-300/15 bg-fuchsia-400/[0.06] p-6 sm:p-8"><p className="text-sm font-bold text-fuchsia-200">Рабочая формула сценария</p><div className="mt-4 flex flex-wrap items-center gap-2 text-sm font-extrabold">{["Бриф","Сильный хук","Развитие мысли","Усиление","Финал + CTA"].map((item,i)=><span key={item} className="contents"><span className="rounded-xl border border-white/10 bg-black/20 px-3 py-2">{item}</span>{i!==4&&<ArrowRight className="h-4 w-4 text-fuchsia-200/60" />}</span>)}</div><p className="mt-4 text-xs leading-6 text-white/45">Это структура для работы над вниманием и ясностью, а не гарантия вирусного результата. Проверяй идеи на своей аудитории и актуальных данных аккаунта.</p></div>
      </section>

      <section className="relative z-10 mx-auto grid max-w-7xl gap-12 px-5 py-20 md:grid-cols-[0.85fr_1.15fr] md:px-8 md:py-24">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-fuchsia-200">Как мы играем</p>
          <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">Лига — это команда, а не гонка в одиночку.</h2>
          <p className="mt-5 leading-7 text-white/55">Здесь можно задавать вопросы, пробовать новое, делиться результатами и вместе искать решения. Успех каждого становится частью общей победы.</p>
          <a href={CHAT_URL} target="_blank" rel="noreferrer" className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-fuchsia-200 transition hover:text-white">Присоединиться к чату <ArrowRight className="h-4 w-4" /></a>
        </div>
        <div className="grid gap-3">
          {principles.map((principle, index) => (
            <div key={principle} className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.035] p-5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-fuchsia-400/10 text-xs font-black text-fuchsia-200">0{index + 1}</span>
              <p className="text-sm leading-7 text-white/70">{principle}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="president" className="reels-reveal relative z-10 border-y border-white/[0.07] bg-gradient-to-r from-fuchsia-500/[0.08] via-violet-500/[0.07] to-orange-400/[0.07]">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-20 md:grid-cols-[0.7fr_1.3fr] md:items-center md:px-8 md:py-24">
          <div className="group relative isolate min-h-[520px] overflow-hidden rounded-[2rem] border border-fuchsia-200/20 bg-[#170817] shadow-[0_28px_90px_rgba(0,0,0,.48)] sm:min-h-[620px]">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_15%_20%,rgba(221,35,255,.35),transparent_42%),radial-gradient(ellipse_at_85%_70%,rgba(255,102,32,.26),transparent_44%)]" />
            <Image src="/images/reels/ekaterina-bykova.jpg" alt="Екатерина Быкова — президент факультета Reels League" fill priority sizes="(max-width: 768px) 100vw, 42vw" className="relative z-0 object-cover object-[center_24%] transition duration-700 group-hover:scale-[1.025]" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#100511] via-[#100511]/10 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 z-10 p-6 sm:p-8">
              <span className="inline-flex rounded-full border border-white/25 bg-black/25 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.22em] text-white/90 backdrop-blur-md">Президент факультета</span>
              <h3 className="mt-4 text-4xl font-black leading-[.95] tracking-[-.04em] text-white sm:text-5xl">Екатерина<br />Быкова</h3>
              <p className="mt-3 text-sm font-semibold text-white/75">Reels League · Мастерская контента с ИИ</p>
            </div>
            <div className="pointer-events-none absolute -right-12 top-12 z-10 h-36 w-36 rounded-full border border-fuchsia-200/30 shadow-[0_0_55px_rgba(255,46,198,.22)]" />
            <div className="pointer-events-none absolute -left-10 bottom-28 z-10 h-28 w-28 rounded-full border border-orange-200/30 shadow-[0_0_55px_rgba(255,126,50,.2)]" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-200">Знакомься с президентом</p>
            <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">Опыт онлайн-проектов. Любопытство к технологиям. Желание делиться.</h2>
            <p className="mt-5 leading-8 text-white/65">За плечами Екатерины — более 10 лет работы в онлайне: от MLM и технического сопровождения онлайн-проектов до освоения современных AI-технологий. Теперь этот опыт становится частью общего пути Reels-лиги.</p>
            <a href={PRESIDENT_URL} target="_blank" rel="noreferrer" className="mt-7 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-5 py-3 text-sm font-bold transition hover:border-orange-200/35 hover:bg-orange-300/[0.08]">
              <MessageCircle className="h-4 w-4" /> Написать Екатерине <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      <section id="community" className="reels-reveal relative z-10 mx-auto max-w-7xl px-5 py-16 pb-[calc(5rem+env(safe-area-inset-bottom))] text-center md:px-8 md:py-24">
        <div className="mx-auto max-w-3xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-fuchsia-300/25 bg-fuchsia-400/10 text-fuchsia-200"><Instagram className="h-7 w-7" /></div>
          <p className="mt-6 text-xs font-bold uppercase tracking-[0.24em] text-fuchsia-200">Твой следующий шаг</p>
          <h2 className="mt-4 text-4xl font-black tracking-tight sm:text-6xl">Хватит откладывать идею на потом.</h2>
          <p className="mx-auto mt-5 max-w-xl leading-8 text-white/55">Заходи в чат, знакомься с командой и начинай экспериментировать. А если хочешь посмотреть направления мастерской — загляни в каталог факультета.</p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <a href={CHAT_URL} target="_blank" rel="noreferrer" className="reels-glow inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#ed2cba] via-[#a82cff] to-[#ff7a32] px-7 py-4 text-sm font-extrabold shadow-[0_14px_45px_rgba(192,38,211,0.25)] transition hover:-translate-y-0.5">
              Вступить в Reels-лигу <ArrowRight className="h-4 w-4" />
            </a>
            <Link href={CATALOG_URL} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.05] px-7 py-4 text-sm font-bold text-white/85 transition hover:border-orange-200/35 hover:bg-orange-300/[0.08]">
              Посмотреть форматы <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <p className="mt-5 text-xs text-white/35">Бот лиги: <a className="text-white/60 hover:text-white" href={BOT_URL} target="_blank" rel="noreferrer">@mediadvizh_bot</a></p>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/10 px-5 py-8 md:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-xs text-white/40 sm:flex-row">
          <p><span className="font-black tracking-[0.18em] text-white/70">REELS LEAGUE</span> · Мастерская контента с ИИ</p>
          <div className="flex flex-wrap justify-center gap-5">
            <a href={CHAT_URL} target="_blank" rel="noreferrer" className="hover:text-white">Чат лиги</a>
            <a href={BOT_URL} target="_blank" rel="noreferrer" className="hover:text-white">Telegram-бот</a>
            <a href={PRESIDENT_URL} target="_blank" rel="noreferrer" className="hover:text-white">Екатерина Быкова</a>
            <Link href="/franchize/reels-league" className="hover:text-white">Страница команды</Link>
          </div>
        </div>
      </footer>

    </main>
  );
}
