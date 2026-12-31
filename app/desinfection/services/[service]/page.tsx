import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { ToxicShell } from "../../ToxicMotion";
import { ToxicClosingCTA } from "../../ToxicClosingCTA";
import { ToxicAreaCalculator } from "../../ToxicAreaCalculator";
import { getFranchizeBySlug } from "@/app/franchize/server-actions/catalog";
import { services, steps } from "../../content";
import "../../toxic.css";

type Props = { params: Promise<{ service: string }> };
export function generateStaticParams() { return services.map(({ id }) => ({ service: id })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { service } = await params;
  const item = services.find((s) => s.id === service);
  return { title: item ? `${item.title} — ЧИСТО.` : "Услуга не найдена", robots: { index: false, follow: false } };
}
export default async function ServicePage({ params }: Props) {
  const { service } = await params;
  const item = services.find((s) => s.id === service);
  if (!item) notFound();
  const catalog = await getFranchizeBySlug("desinfection").catch(() => null);
  const serviceItem = catalog?.crew?.isFound
    ? catalog.items.find((entry) => entry.type === "service" && entry.rawSpecs?.service_code === service)
    : undefined;
  const serviceSpecs = (serviceItem?.rawSpecs ?? {}) as Record<string, unknown>;
  const pricePerSqm = Number(serviceSpecs.price_per_m2_rub);
  const minimumPrice = Number(serviceSpecs.minimum_price_rub);
  const imageUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/carpix/desinfection/${item.image}`
    : "";
  return <ToxicShell><main className="min-h-screen">
    <header className="toxic-header"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4"><Link href="/desinfection" className="toxic-brand">ЧИСТО<span>.</span></Link><Link href="/desinfection#services" className="text-sm">Все услуги</Link></div></header>
    <section className="toxic-section toxic-service-section mx-auto max-w-5xl px-5"><Link href="/desinfection#services" className="toxic-acid inline-flex items-center gap-2"><ArrowLeft size={16}/> К услугам</Link><div className="toxic-service-hero mt-8"><div className="toxic-service-hero__copy"><p className="toxic-acid text-sm font-bold">{item.n} / НАПРАВЛЕНИЕ</p><h1 className="mt-4 text-5xl font-black tracking-tight sm:text-7xl">{item.title}</h1><p className="toxic-muted mt-6 max-w-2xl text-lg leading-relaxed">{item.details}</p></div><div className="toxic-service-image">{imageUrl && <Image src={imageUrl} alt={`${item.title} — иллюстрация услуги ЧИСТО.`} fill sizes="(max-width: 1023px) 100vw, 42vw" className="object-cover" priority unoptimized />}</div></div><div className="toxic-card mt-10 p-6"><h2 className="text-2xl font-black">Что подготовить</h2><p className="mt-4">{item.prep}</p></div><div className="mt-8"><ToxicAreaCalculator itemTitle={item.title} description={item.details} pricePerSqm={Number.isFinite(pricePerSqm) ? pricePerSqm : undefined} minimumPrice={Number.isFinite(minimumPrice) ? minimumPrice : undefined}/></div><div className="mt-10"><h2 className="text-2xl font-black">Как проходит обращение</h2><ol className="mt-5 space-y-4">{steps.map(([n,t,d])=><li key={n} className="toxic-card p-5"><span className="toxic-acid font-black">{n}</span><h3 className="mt-2 font-bold">{t}</h3><p className="mt-2">{d}</p></li>)}</ol></div></section>
    <ToxicClosingCTA title="Обсудим обработку?" description="Выберите услугу в каталоге, укажите площадь и обсудите детали с командой."/>
  </main></ToxicShell>;
}
