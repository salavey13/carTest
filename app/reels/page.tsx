import type { Metadata } from "next";
import Link from "next/link";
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
} from "lucide-react";
import { crewLandingMetadata } from "@/app/franchize/lib/landing-meta";

const CHAT_URL = "https://t.me/+Cm8UjLPriCwwMDEy";
const BOT_URL = "https://t.me/mediadvizh_bot";
const PRESIDENT_URL = "https://t.me/katyaPRO_smm";
const CATALOG_URL = "/franchize/reels-league?mode=service";

export const metadata: Metadata = crewLandingMetadata({
  slug: "reels",
  siteName: "REELS LEAGUE",
  title: "REELS LEAGUE — Мастерская контента с ИИ",
  description:
    "Факультет Мастерская контента с ИИ: идеи для Reels, развитие блога, современные форматы и AI-инструменты. Вступай в команду Reels-лиги.",
  ogTitle: "REELS LEAGUE — приручи свой блог",
  ogDescription:
    "Творчество, эксперименты, Reels и AI-инструменты. Учимся, пробуем новое и поддерживаем друг друга.",
  ogImage: "/favicon.png",
  ogImageAlt: "REELS LEAGUE — Мастерская контента с ИИ",
});

const tracks = [
  {
    number: "01",
    icon: Compass,
    title: "Приручи свой блог",
    text: "Разберись, для кого ты создаёшь контент, какие темы раскрывать и как превратить блог в понятный инструмент развития.",
    tag: "Блог и стратегия",
  },
  {
    number: "02",
    icon: Clapperboard,
    title: "Создавай Reels с идеей",
    text: "Ищи темы, разбирай актуальные форматы и собирай короткие видео из сильного начала, понятной истории и точного финала.",
    tag: "Идеи и сценарии",
  },
  {
    number: "03",
    icon: BrainCircuit,
    title: "Подружись с ИИ",
    text: "Осваивай AI-инструменты и технические приёмы, которые помогают быстрее проходить путь от задумки до готового контента.",
    tag: "AI-инструменты",
  },
  {
    number: "04",
    icon: Users,
    title: "Расти вместе с командой",
    text: "Обсуждай сложные моменты, делись находками, задавай вопросы и помогай другим находить решения.",
    tag: "Практика и поддержка",
  },
];

const principles = [
  "Не просто смотрим уроки — пробуем инструменты на своих задачах.",
  "Не соревнуемся друг с другом — усиливаем общую команду.",
  "Не гонимся за каждой новинкой — выбираем то, что действительно помогает.",
];

export default function ReelsLandingPage() {
  return (
    <main className="reels-page min-h-screen overflow-hidden bg-[#090711] text-[#f8f5ff]">
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
        <div className="absolute -left-48 -top-40 h-[34rem] w-[34rem] rounded-full bg-fuchsia-600/20 blur-[130px]" />
        <div className="absolute -right-48 top-[28rem] h-[38rem] w-[38rem] rounded-full bg-violet-600/20 blur-[150px]" />
        <div className="absolute bottom-[-18rem] left-[25%] h-[34rem] w-[34rem] rounded-full bg-cyan-500/10 blur-[140px]" />
        <div className="reels-grid absolute inset-0 opacity-[0.14]" />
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
          <a href="#faculty" className="transition hover:text-white">Факультет</a>
          <a href="#president" className="transition hover:text-white">Президент</a>
          <a href="#community" className="transition hover:text-white">Команда</a>
        </nav>
        <a href={CHAT_URL} target="_blank" rel="noreferrer" className="rounded-full border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-bold text-white transition hover:border-fuchsia-300/50 hover:bg-fuchsia-400/10 sm:text-sm">
          Вступить в лигу <ArrowRight className="ml-1 inline h-4 w-4" />
        </a>
      </header>

      <section className="relative z-10 mx-auto grid min-h-[690px] w-full max-w-7xl items-center gap-12 px-5 pb-20 pt-14 md:grid-cols-[1.05fr_0.95fr] md:px-8 md:pb-28 md:pt-20">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-fuchsia-300/25 bg-fuchsia-300/[0.08] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.2em] text-fuchsia-200">
            <Sparkles className="h-3.5 w-3.5" />
            Факультет · Мастерская контента с ИИ
          </div>
          <h1 className="mt-7 max-w-3xl text-5xl font-black leading-[0.98] tracking-[-0.055em] sm:text-6xl lg:text-[5.3rem]">
            Твой блог.
            <span className="block bg-gradient-to-r from-fuchsia-300 via-violet-300 to-cyan-200 bg-clip-text text-transparent">Твои правила.</span>
            <span className="block text-white/90">Новые возможности.</span>
          </h1>
          <p className="mt-7 max-w-xl text-base leading-8 text-white/65 sm:text-lg">
            Идеи для Reels, современные форматы, AI-инструменты и поддержка команды —
            чтобы создавать контент увереннее, находить свой стиль и развивать блог без вечного «с чего начать?».
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <a href={CHAT_URL} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-fuchsia-500 to-violet-500 px-6 py-4 text-sm font-extrabold text-white shadow-[0_14px_45px_rgba(192,38,211,0.25)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_55px_rgba(192,38,211,0.36)]">
              <Users className="h-4 w-4" /> Войти в команду <ArrowRight className="h-4 w-4" />
            </a>
            <a href={BOT_URL} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.05] px-6 py-4 text-sm font-bold text-white/85 transition hover:border-cyan-200/40 hover:bg-cyan-300/[0.08]">
              <Bot className="h-4 w-4" /> Открыть Telegram-бота
            </a>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/40">
            <span className="inline-flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-300" /> Практика и эксперименты</span>
            <span className="inline-flex items-center gap-2"><Check className="h-3.5 w-3.5 text-emerald-300" /> AI без магии и лишнего шума</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[510px]">
          <div className="absolute inset-8 rounded-[3rem] bg-gradient-to-br from-fuchsia-500/25 via-violet-500/15 to-cyan-400/20 blur-3xl" />
          <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#151020]/90 p-5 shadow-[0_35px_100px_rgba(0,0,0,0.48)] backdrop-blur-xl sm:p-7">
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
              <div className="rounded-2xl border border-cyan-300/15 bg-cyan-400/[0.07] p-4">
                <Clapperboard className="h-5 w-5 text-cyan-200" />
                <p className="mt-5 text-lg font-bold">Reels</p>
                <p className="mt-1 text-xs leading-5 text-white/45">История в коротком формате</p>
              </div>
            </div>
            <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-400/20 to-cyan-300/20"><Lightbulb className="h-4 w-4 text-amber-200" /></div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white/80">Идея → сценарий → публикация</p>
                  <p className="mt-1 text-[11px] text-white/40">Экспериментируй. Анализируй. Повторяй.</p>
                </div>
                <ArrowDownRight className="h-5 w-5 text-fuchsia-200" />
              </div>
            </div>
          </div>
          <div className="absolute -bottom-5 -left-5 hidden rounded-2xl border border-cyan-200/20 bg-[#101c25]/95 px-4 py-3 shadow-xl sm:block">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-200">Team energy</p>
            <p className="mt-1 text-sm font-bold">Вместе сильнее ❤️</p>
          </div>
        </div>
      </section>

      <section id="faculty" className="relative z-10 scroll-mt-24 border-y border-white/[0.07] bg-white/[0.025]">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-200">Твой факультет</p>
            <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">Четыре направления. Один творческий двигатель.</h2>
            <p className="mt-4 leading-7 text-white/55">Не нужно быть блогером-миллионником или знать все нейросети. Начинаем с твоих задач и постепенно собираем рабочую систему контента.</p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {tracks.map((track) => {
              const Icon = track.icon;
              return (
                <article key={track.number} className="group rounded-3xl border border-white/10 bg-[#151020]/75 p-6 transition hover:-translate-y-1 hover:border-fuchsia-300/30 hover:bg-[#1b1428] sm:p-8">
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

      <section id="president" className="relative z-10 border-y border-white/[0.07] bg-gradient-to-r from-fuchsia-500/[0.08] via-violet-500/[0.07] to-cyan-400/[0.06]">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-20 md:grid-cols-[0.7fr_1.3fr] md:items-center md:px-8 md:py-24">
          <div className="relative flex min-h-[260px] items-center justify-center overflow-hidden rounded-[2rem] border border-white/10 bg-[#151020]">
            <div className="absolute h-48 w-48 rounded-full bg-fuchsia-500/25 blur-3xl" />
            <div className="relative text-center">
              <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-fuchsia-200/30 bg-gradient-to-br from-fuchsia-400/20 to-cyan-300/20 text-3xl font-black text-white">ЕБ</div>
              <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.25em] text-fuchsia-200">Президент лиги</p>
              <p className="mt-2 text-xl font-extrabold">Екатерина Быкова</p>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-200">Знакомься с президентом</p>
            <h2 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">Опыт онлайн-проектов. Любопытство к технологиям. Желание делиться.</h2>
            <p className="mt-5 leading-8 text-white/65">За плечами Екатерины — более 10 лет работы в онлайне: от MLM и технического сопровождения онлайн-проектов до освоения современных AI-технологий. Теперь этот опыт становится частью общего пути Reels-лиги.</p>
            <a href={PRESIDENT_URL} target="_blank" rel="noreferrer" className="mt-7 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-5 py-3 text-sm font-bold transition hover:border-cyan-200/35 hover:bg-cyan-300/[0.08]">
              <MessageCircle className="h-4 w-4" /> Написать Екатерине <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      <section id="community" className="relative z-10 mx-auto max-w-7xl px-5 py-20 text-center md:px-8 md:py-28">
        <div className="mx-auto max-w-3xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-fuchsia-300/25 bg-fuchsia-400/10 text-fuchsia-200"><Instagram className="h-7 w-7" /></div>
          <p className="mt-6 text-xs font-bold uppercase tracking-[0.24em] text-fuchsia-200">Твой следующий шаг</p>
          <h2 className="mt-4 text-4xl font-black tracking-tight sm:text-6xl">Хватит откладывать идею на потом.</h2>
          <p className="mx-auto mt-5 max-w-xl leading-8 text-white/55">Заходи в чат, знакомься с командой и начинай экспериментировать. А если хочешь посмотреть направления мастерской — загляни в каталог факультета.</p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <a href={CHAT_URL} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-fuchsia-500 to-violet-500 px-7 py-4 text-sm font-extrabold shadow-[0_14px_45px_rgba(192,38,211,0.25)] transition hover:-translate-y-0.5">
              Вступить в Reels-лигу <ArrowRight className="h-4 w-4" />
            </a>
            <Link href={CATALOG_URL} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.05] px-7 py-4 text-sm font-bold text-white/85 transition hover:border-cyan-200/35 hover:bg-cyan-300/[0.08]">
              Направления и форматы <ArrowRight className="h-4 w-4" />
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
            <Link href="/franchize/reels-league" className="hover:text-white">Страница экипажа</Link>
          </div>
        </div>
      </footer>

      <style jsx global>{`
        .reels-grid {
          background-image: linear-gradient(rgba(255,255,255,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px);
          background-size: 48px 48px;
          mask-image: linear-gradient(to bottom, black, transparent 88%);
        }
        html { scroll-behavior: smooth; }
        @media (prefers-reduced-motion: reduce) {
          html { scroll-behavior: auto; }
        }
      `}</style>
    </main>
  );
}
