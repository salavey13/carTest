import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ToxicShell, ToxicStats } from "./ToxicMotion";
import { ToxicCockroach } from "./ToxicCockroach";
import { DesinfectionTelegramCta } from "./DesinfectionTelegramCta";
import { DesinfectionShare } from "./DesinfectionShare";
import { services, steps, faq } from "./content";
import "./toxic.css";
import { ToxicClosingCTA } from "./ToxicClosingCTA";
import { getFranchizeBySlug } from "../franchize/server-actions/catalog";
import { ArrowDown, ArrowUpRight, Building2, CalendarDays, ClipboardList, ShieldCheck } from "lucide-react";

export const metadata: Metadata = { title: "Дезинфекция в Нижнем Новгороде — ЧИСТО.", description: "Санитарные услуги для дома и бизнеса: насекомые, грызуны, дезинфекция.", robots: { index: false, follow: false } };
const storageBaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/carpix/desinfection` : "";
const heroUrl = storageBaseUrl ? `${storageBaseUrl}/hero.png` : "";
const serviceImageUrl = (fileName: string) => storageBaseUrl ? `${storageBaseUrl}/${fileName}` : "";
const stats = [
  { value: services.length, label: "Направления", detail: "Дом и организация" },
  { value: steps.length, label: "Шага", detail: "До согласования работ" },
  { value: 1, label: "Город", detail: "Нижний Новгород" },
];
export default async function DesinfectionPage() {
  const catalog = await getFranchizeBySlug("desinfection").catch(() => null);
  const catalogItems = catalog?.crew?.isFound ? catalog.items : [];
  const telegramShareUrl = catalog?.crew?.contacts?.telegramShareUrl;
  return <ToxicShell><main className="min-h-screen">
    <header className="toxic-header"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4"><a href="#top" className="toxic-brand">ЧИСТО<span>.</span></a><nav aria-label="Навигация" className="toxic-menu"><a href="#services">Услуги</a><Link href="/desinfection/services/insects">Насекомые</Link><Link href="/desinfection/services/rodents">Грызуны</Link><Link href="/desinfection/services/sanitation">Дезинфекция</Link><a href="#process">Как это работает</a><a href="#business">Для бизнеса</a><a href="#faq">FAQ</a></nav><details className="toxic-mobile-menu"><summary>Меню</summary><nav aria-label="Мобильная навигация"><a href="#services">Услуги</a><Link href="/desinfection/services/insects">Насекомые</Link><Link href="/desinfection/services/rodents">Грызуны</Link><Link href="/desinfection/services/sanitation">Дезинфекция</Link><a href="#process">Как это работает</a><a href="#business">Для бизнеса</a><a href="#faq">FAQ</a></nav></details><a href="#services" className="inline-flex items-center gap-1 text-sm font-semibold">Выбрать услугу <ArrowUpRight size={16}/></a></div></header>
    <section id="top" className="toxic-hero">
      {heroUrl && <div className="toxic-art" aria-hidden="true"><Image src={heroUrl} alt="" width={1024} height={1536} priority unoptimized /></div>}
      <div className="toxic-hero-inner">
        <p className="toxic-kicker">☣ Нижний Новгород / операция ЧИСТО</p>
        <h1><span className="toxic-title-main">Проблема<br/>есть<span>.</span></span><em>Понятное<br/><span className="toxic-title-overlap">решение — тоже.</span></em></h1>
        <p className="toxic-copy">Насекомые, грызуны и дезинфекция помещений в Нижнем Новгороде. Сначала уточняем задачу и объём — затем согласуем метод, стоимость и дату.</p>
        <div className="toxic-actions"><a href="#services" className="toxic-btn">Выбрать услугу <ArrowDown size={18}/></a><DesinfectionTelegramCta className="toxic-btn secondary">Открыть в Telegram <ArrowUpRight size={18}/></DesinfectionTelegramCta><DesinfectionShare url={telegramShareUrl}/></div>
      </div>
      <ToxicStats stats={stats} />
    </section>
    <section id="services" className="toxic-section mx-auto max-w-7xl px-5"><p className="toxic-acid text-sm font-bold">01 / УСЛУГИ</p><h2 className="mt-3 text-4xl font-black tracking-tight">Что вас беспокоит?</h2><p className="toxic-muted mt-3 max-w-xl">Три направления для частных и коммерческих объектов. Выберите задачу — специалист уточнит детали до согласования условий.</p><div className="toxic-hole mt-10"><p><strong>ОПАСНОСТЬ НЕ ЖДЁТ.</strong><br/>Загляните внутрь операции.</p></div><div className="mt-8 grid gap-5 md:grid-cols-3">{services.map(s=>{ const liveItem=catalogItems.find(item=>item.type==="service" && item.rawSpecs?.service_code===s.id); const href=liveItem?`/franchize/desinfection?mode=service&vehicle=${encodeURIComponent(liveItem.id)}`:"/franchize/desinfection?mode=service"; const imageUrl=serviceImageUrl(s.image); return <article key={s.id} id={s.id} className="toxic-card flex flex-col p-6"><div className="toxic-card-image">{imageUrl && <Image src={imageUrl} alt={`${s.title} — иллюстрация услуги ЧИСТО.`} fill sizes="(max-width: 767px) 100vw, 33vw" className="object-cover" unoptimized />}<span className="toxic-card-image__index">{s.n} / ЧИСТО.</span></div><span className="toxic-acid text-sm font-bold">{s.n} / НАПРАВЛЕНИЕ</span><h3 className="mt-3 text-2xl font-bold">{s.title}</h3><p className="mt-3 flex-1 leading-relaxed">{s.text}</p><p className="mt-6 border-t pt-4 text-sm" style={{borderColor:"var(--line)"}}>{s.tag}</p><Link href={href} className="toxic-acid mt-5 inline-flex items-center gap-2 font-semibold">{liveItem?"Открыть карточку":"Открыть каталог"} <ArrowUpRight size={16}/></Link><Link href={`/desinfection/services/${s.id}`} className="toxic-muted mt-3 text-sm">Подробнее об услуге →</Link></article>})}</div></section>
    <section id="process" className="toxic-process py-20"><div className="mx-auto max-w-7xl px-5"><p className="toxic-acid text-sm font-bold">02 / ПРОЦЕСС</p><h2 className="mt-3 text-4xl font-black tracking-tight">Три понятных шага</h2><div className="mt-8 grid gap-5 md:grid-cols-3">{steps.map(([n,t,d])=><article key={n} className="border-t-2 pt-5"><p className="toxic-acid text-sm">{n}</p><h3 className="mt-2 text-xl font-bold">{t}</h3><p className="toxic-muted mt-3 leading-relaxed">{d}</p></article>)}</div><div className="toxic-muted mt-10 flex flex-wrap gap-5 text-sm"><span className="flex items-center gap-2"><ClipboardList size={18}/> Понятный объём работ</span><span className="flex items-center gap-2"><CalendarDays size={18}/> Дата после подтверждения</span><span className="flex items-center gap-2"><ShieldCheck size={18}/> Условия до начала</span></div></div></section>
    <section id="business" className="toxic-business py-20"><div className="mx-auto grid max-w-7xl gap-8 px-5 md:grid-cols-2"><div className="toxic-business-copy"><p className="toxic-acid text-sm font-bold">03 / ДЛЯ ОРГАНИЗАЦИЙ</p><h2 className="mt-3 text-4xl font-black tracking-tight">Не только разовый выезд.</h2><p className="toxic-muted mt-5 leading-relaxed">Для кафе, магазинов, складов и других объектов можно обсудить разовую обработку или регулярное обслуживание. Доступность формата и объём работ подтверждает специалист.</p></div><div className="toxic-business-panel p-7"><Building2 size={28}/><h3 className="mt-4 text-xl font-bold">Что подготовить</h3><ul className="toxic-muted mt-4 space-y-3"><li>Тип и примерную площадь объекта.</li><li>Задачу и желаемую периодичность.</li><li>Требования к документам и графику.</li></ul></div></div></section>
    <section id="faq" className="toxic-section toxic-faq mx-auto max-w-7xl px-5"><p className="toxic-acid text-sm font-bold">04 / FAQ</p><h2 className="mt-3 text-4xl font-black tracking-tight">Вопросы до выезда</h2><div className="mt-8">{faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>
    <ToxicClosingCTA title="Проблема есть?" description="Выберите направление и опишите ситуацию. Стоимость, метод обработки и время согласуются после уточнения объекта и объёма работ."/>
    <footer className="border-t"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-8"><span className="font-black">ЧИСТО.</span><p className="text-sm">ЧИСТО. · Санитарные услуги · Нижний Новгород · Стоимость и время подтверждаются после уточнения задачи.</p><a href="#top" className="text-sm font-semibold">Наверх ↑</a></div></footer>
  </main><ToxicCockroach /></ToxicShell>;
}
