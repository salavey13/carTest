import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ToxicShell, ToxicStats } from "./ToxicMotion";
import { services, steps, faq } from "./content";
import "./toxic.css";
import CrewLeadModal from "../franchize/components/CrewLeadModal";
import { ArrowDown, ArrowUpRight, Building2, CalendarDays, ClipboardList, ShieldCheck } from "lucide-react";

export const metadata: Metadata = { title: "Дезинфекция в Нижнем Новгороде — концепция", description: "Понятный выбор санитарных услуг для дома и бизнеса. Демонстрационная концепция без действующей записи.", robots: { index: false, follow: false } };
const heroUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/carpix/desinfection/hero.png` : "";
const grimeUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/carpix/desinfection/grime_all.png` : "";
function ToxicSeam() { return <div className="toxic-seam" aria-hidden="true">{grimeUrl && <Image src={grimeUrl} alt="" width={2172} height={724} unoptimized className="toxic-grime" />}</div>; }
const stats = [
  { value: 100, suffix: "%", label: "Уровень драмы", detail: "Режим кадра / визуальный код" },
  { value: 120, label: "Пульс операции", detail: "Игровой индекс кампании" },
  { value: 36, label: "Код протокола", detail: "Визуальная серия / X-36" },
];
export default function DesinfectionPage() {
  return <ToxicShell><main className="min-h-screen">
    <header className="toxic-header"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4"><a href="#top" className="toxic-brand">ЧИСТО<span>.</span></a><nav aria-label="Навигация" className="toxic-menu"><a href="#services">Услуги</a><Link href="/desinfection/services/insects">Насекомые</Link><Link href="/desinfection/services/rodents">Грызуны</Link><Link href="/desinfection/services/sanitation">Дезинфекция</Link><a href="#process">Как это работает</a><a href="#business">Для бизнеса</a><a href="#faq">FAQ</a></nav><details className="toxic-mobile-menu"><summary>Меню</summary><nav aria-label="Мобильная навигация"><a href="#services">Услуги</a><Link href="/desinfection/services/insects">Насекомые</Link><Link href="/desinfection/services/rodents">Грызуны</Link><Link href="/desinfection/services/sanitation">Дезинфекция</Link><a href="#process">Как это работает</a><a href="#business">Для бизнеса</a><a href="#faq">FAQ</a></nav></details><a href="#services" className="inline-flex items-center gap-1 text-sm font-semibold">Выбрать услугу <ArrowUpRight size={16}/></a></div></header>
    <section id="top" className="toxic-hero">
      {heroUrl && <div className="toxic-art" aria-hidden="true"><Image src={heroUrl} alt="" width={1024} height={1536} priority unoptimized /></div>}
      <div className="toxic-hero-inner">
        <p className="toxic-kicker">☣ Нижний Новгород / операция ЧИСТО</p>
        <h1>Проблема<br/>есть<span>.</span><em>Понятное<br/>решение — тоже.</em></h1>
        <p className="toxic-copy">Профессиональные санитарные услуги для дома и бизнеса. От насекомых и грызунов до комплексной обработки помещений.</p>
        <div className="toxic-actions"><a href="#services" className="toxic-btn">Выбрать услугу <ArrowDown size={18}/></a><a href="https://t.me/oneBikePlsBot/desinfection" className="toxic-btn secondary">Открыть в Telegram <ArrowUpRight size={18}/></a></div>
      </div>
      <aside className="toxic-annotation"><span>PRESSURE / 120</span><small>РЕЖИМ КАДРА • X-36<br/>Визуальный код кампании</small></aside>
      <ToxicStats stats={stats} />
    </section>
    <ToxicSeam />
    <section id="services" className="toxic-section mx-auto max-w-7xl px-5"><p className="toxic-acid text-sm font-bold">01 / УСЛУГИ</p><h2 className="mt-3 text-4xl font-black tracking-tight">Что вас беспокоит?</h2><p className="toxic-muted mt-3 max-w-xl">От квартир до коммерческих объектов. Выберите проблему и откройте карточку услуги в каталоге.</p><div className="toxic-hole mt-10"><p><strong>ОПАСНОСТЬ НЕ ЖДЁТ.</strong><br/>Загляните внутрь операции.</p></div><div className="mt-8 grid gap-4 md:grid-cols-3">{services.map(s=><article key={s.id} id={s.id} className="toxic-card flex flex-col p-6"><span className="toxic-acid text-sm font-bold">{s.n}</span><h3 className="mt-5 text-2xl font-bold">{s.title}</h3><p className="mt-3 flex-1 leading-relaxed">{s.text}</p><p className="mt-6 border-t pt-4 text-sm" style={{borderColor:"var(--line)"}}>{s.tag}</p><Link href={`/franchize/desinfection?mode=service&vehicle=${encodeURIComponent("desinfection-svc-"+s.id)}`} className="toxic-acid mt-5 inline-flex items-center gap-2 font-semibold">Открыть карточку <ArrowUpRight size={16}/></Link><Link href={`/desinfection/services/${s.id}`} className="toxic-muted mt-3 text-sm">Подробнее об услуге →</Link></article>)}</div></section>
    <ToxicSeam />
    <section id="process" className="toxic-process py-20"><div className="mx-auto max-w-7xl px-5"><p className="toxic-acid text-sm font-bold">02 / ПРОЦЕСС</p><h2 className="mt-3 text-4xl font-black tracking-tight">Три понятных шага</h2><div className="mt-8 grid gap-5 md:grid-cols-3">{steps.map(([n,t,d])=><article key={n} className="border-t-2 pt-5"><p className="toxic-acid text-sm">{n}</p><h3 className="mt-2 text-xl font-bold">{t}</h3><p className="toxic-muted mt-3 leading-relaxed">{d}</p></article>)}</div><div className="toxic-muted mt-10 flex flex-wrap gap-5 text-sm"><span className="flex items-center gap-2"><ClipboardList size={18}/> Понятный объём работ</span><span className="flex items-center gap-2"><CalendarDays size={18}/> Дата после подтверждения</span><span className="flex items-center gap-2"><ShieldCheck size={18}/> Условия до начала</span></div></div></section>
    <ToxicSeam />
    <section id="business" className="toxic-business mx-auto grid max-w-7xl gap-8 px-5 py-20 md:grid-cols-2"><div><p className="toxic-acid text-sm font-bold">03 / ДЛЯ ОРГАНИЗАЦИЙ</p><h2 className="mt-3 text-4xl font-black tracking-tight">Не только разовый выезд.</h2><p className="toxic-muted mt-5 leading-relaxed">Кафе, магазины, склады и другие объекты: обсудите разовые работы или регулярное обслуживание.</p></div><div className="p-7"><Building2 size={28}/><h3 className="mt-4 text-xl font-bold">Что подготовить</h3><ul className="toxic-muted mt-4 space-y-3"><li>Тип и примерную площадь объекта.</li><li>Задачу и желаемую периодичность.</li><li>Требования к документам и графику.</li></ul></div></section>
    <ToxicSeam />
    <section id="faq" className="toxic-section toxic-faq mx-auto max-w-7xl px-5"><p className="toxic-acid text-sm font-bold">04 / FAQ</p><h2 className="mt-3 text-4xl font-black tracking-tight">Вопросы до выезда</h2><div className="mt-8">{faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
    <ToxicSeam />
    <section className="toxic-cta"><div className="toxic-cta-inner"><div><p>05 / ПЕРВЫЙ ШАГ</p><h2>Проблема есть?</h2><p>Выберите услугу, рассчитайте ориентир при наличии тарифов или обсудите детали в приложении.</p></div><div className="flex flex-wrap gap-3"><Link href="/franchize/desinfection?mode=service" className="toxic-btn">Каталог и расчёт <ArrowUpRight size={20}/></Link><button type="button" data-lead-modal-open className="toxic-btn secondary">Оставить контакты <ArrowUpRight size={20}/></button><a href="https://t.me/oneBikePlsBot/desinfection" className="toxic-acid inline-flex items-center gap-2">Открыть приложение <ArrowUpRight size={18}/></a></div></div></section>
    <CrewLeadModal slug="desinfection" name="ЧИСТО." accent="#e2fa00" accentSoft="#f1ff77" landingPath="/desinfection" copy={{eyebrow:"ОПЕРАЦИЯ ЧИСТО",title:"Обсудить обработку",description:"Опишите задачу — команда уточнит детали.",successTitle:"Обращение принято",successMessage:"Детали можно уточнить с командой.",submitLabel:"Отправить",consentLabel:"Соглашаюсь на обработку персональных данных для ответа на обращение",telegramHint:"Открыть приложение в Telegram"}}/><footer className="border-t"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-8"><span className="font-black">ЧИСТО.</span><p className="text-sm">Концепция · не действующая служба · контакты и запись не опубликованы.</p><a href="#top" className="text-sm font-semibold">Наверх ↑</a></div></footer>
  </main></ToxicShell>;
}
