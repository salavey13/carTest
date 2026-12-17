import Link from "next/link";
import { ArrowUpRight, Bike, Snowflake, Zap } from "lucide-react";
import { FogBand } from "./FogBand";

const TELEGRAM_APP = "https://t.me/oneBikePlsBot/app";
const SALES_HREF = "/franchize/vip-bike?mode=sale#catalog-sections";
const CARPIX = "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix";
const WINTER_CAMPAIGN_IMAGE = "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/campaigns/vip-bike-winter-garage-sale.webp";

type WinterBike = {
  id: string;
  title: string;
  subtitle: string;
  price: string;
  quantity: string;
  image: string;
  accent: string;
  featured?: boolean;
  note?: string;
};

const WINTER_STOCK: WinterBike[] = [
  {
    id: "sequence-zero",
    title: "Sequence Zero",
    subtitle: "Премиальный электрический спорт",
    price: "800 000 ₽",
    quantity: "2 красных мотоцикла в наличии",
    image: "sequence-zero",
    accent: "#F04444",
    featured: true,
    note: "Два красных экземпляра",
  },
  {
    id: "y-volt-surge-v",
    title: "Y-VOLT Surge V",
    subtitle: "Флагманский электрический эндуро",
    price: "495 000 ₽",
    quantity: "1 белый экземпляр в наличии",
    image: "y-volt-surge-v",
    accent: "#22D3EE",
    note: "Белый",
  },
  {
    id: "falcon-gt-2026",
    title: "Falcon GT",
    subtitle: "Динамика и мощность",
    price: "372 000 ₽",
    quantity: "1 экземпляр",
    image: "falcon-gt-2026",
    accent: "#EAB308",
  },
  {
    id: "falcon-pro-2026",
    title: "Falcon Pro",
    subtitle: "Баланс для активных маршрутов",
    price: "310 000 ₽",
    quantity: "1 экземпляр",
    image: "falcon-pro",
    accent: "#A3E635",
  },
  {
    id: "falcon-lite-2026",
    title: "Falcon Lite",
    subtitle: "Лёгкий вход в мир электроэндуро",
    price: "280 000 ₽",
    quantity: "1 экземпляр",
    image: "falcon-lite-2026",
    accent: "#38BDF8",
  },
];

function saleDeepLink(id: string) {
  return `${TELEGRAM_APP}?startapp=sale_${id}`;
}

function WinterBikeCard({ bike }: { bike: WinterBike }) {
  return (
    <article
      className={`group relative isolate flex min-h-[390px] flex-col justify-end overflow-hidden rounded-[1.75rem] border transition duration-500 hover:-translate-y-1 hover:shadow-2xl ${bike.featured ? "md:col-span-2 md:min-h-[490px]" : "min-h-[390px]"}`}
      style={{
        backgroundColor: "var(--vip-bg-card)",
        borderColor: "var(--vip-border-soft)",
        ["--bike-accent" as string]: bike.accent,
      }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
        style={{ backgroundImage: `url(${CARPIX}/${bike.image}/image_1.jpg)` }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background: bike.featured
            ? "linear-gradient(90deg, rgba(5,5,5,.94) 0%, rgba(5,5,5,.72) 48%, rgba(5,5,5,.12) 100%), linear-gradient(0deg, rgba(5,5,5,.75), transparent 70%)"
            : "linear-gradient(0deg, rgba(5,5,5,.96) 0%, rgba(5,5,5,.68) 42%, rgba(5,5,5,.08) 100%)",
        }}
      />
      <div className="absolute left-5 top-5 flex flex-wrap gap-2">
        <span
          className="rounded-full border px-3 py-1.5 text-[10px] font-black uppercase tracking-[.18em] text-white backdrop-blur-md"
          style={{ borderColor: bike.accent, backgroundColor: "rgba(5,5,5,.58)" }}
        >
          В наличии
        </span>
        {bike.note ? (
          <span className="rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-black">
            {bike.note}
          </span>
        ) : null}
      </div>

      <div className={`w-full p-5 sm:p-7 ${bike.featured ? "md:max-w-[62%] md:p-10" : ""}`}>
        <p className="mb-2 text-[10px] font-black uppercase tracking-[.24em]" style={{ color: bike.accent }}>
          VIP BIKE · WINTER GARAGE SALE
        </p>
        <h3 className={`font-black leading-[.95] tracking-tight text-white ${bike.featured ? "text-4xl sm:text-6xl" : "text-3xl"}`}>
          {bike.title}
        </h3>
        <p className="mt-3 max-w-md text-sm text-white/75">{bike.subtitle}</p>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-2xl font-black tracking-tight text-white sm:text-3xl">{bike.price}</p>
            <p className="mt-1 text-xs font-medium text-white/65">{bike.quantity}</p>
          </div>
          <a
            href={saleDeepLink(bike.id)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-black text-black transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
            style={{ backgroundColor: bike.accent }}
            aria-label={`Открыть ${bike.title} для покупки в Telegram`}
          >
            Выбрать байк <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    </article>
  );
}

export function WinterSale() {
  return (
    <section
      id="winter-sale"
      className="relative overflow-hidden px-4 py-20 md:py-28"
      style={{ backgroundColor: "var(--vip-card-a40)" }}
      aria-labelledby="winter-sale-title"
    >
      <div className="pointer-events-none absolute -right-32 top-12 h-80 w-80 rounded-full blur-3xl" style={{ background: "rgba(34,211,238,.08)" }} />
      <div className="pointer-events-none absolute -left-32 bottom-0 h-80 w-80 rounded-full blur-3xl" style={{ background: "rgba(240,68,68,.08)" }} />
      {/* Дымка у земли — зимний туман для витрины продаж */}
      <FogBand opacity={0.4} />

      <div className="relative mx-auto max-w-7xl">
        <div
          role="img"
          aria-label="Зимняя витрина VIP BIKE: электрические мотоциклы в наличии"
          className="relative mb-9 aspect-[16/7] overflow-hidden rounded-[1.75rem] border bg-cover bg-center shadow-2xl md:mb-12 md:aspect-[16/5]"
          style={{
            backgroundImage: `linear-gradient(90deg, rgba(5,8,14,.78) 0%, rgba(5,8,14,.22) 58%, rgba(5,8,14,.08) 100%), url(${WINTER_CAMPAIGN_IMAGE})`,
            borderColor: "var(--vip-border-soft)",
          }}
        >
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 md:p-10">
            <p className="text-[10px] font-black uppercase tracking-[.24em] text-cyan-300">VIP BIKE · WINTER GARAGE SALE</p>
            <p className="mt-2 max-w-xl text-2xl font-black leading-tight text-white drop-shadow-lg sm:text-4xl md:text-5xl">Весна ближе, чем кажется.</p>
            <p className="mt-2 max-w-lg text-sm font-medium text-white/85 sm:text-base">Выбери свой электрический байк заранее — шесть экземпляров ждут новых владельцев.</p>
          </div>
        </div>
        <div className="mb-9 flex flex-col gap-6 md:mb-12 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[10px] font-black uppercase tracking-[.22em]" style={{ borderColor: "var(--vip-border-soft)", color: "var(--vip-accent-main)" }}>
              <Snowflake className="h-3.5 w-3.5" /> Winter garage sale · 6 мотоциклов
            </div>
            <h2 id="winter-sale-title" className="text-4xl font-black uppercase leading-[.95] tracking-tight sm:text-6xl md:text-7xl" style={{ color: "var(--vip-text-primary)" }}>
              Забери свой байк зимой.
              <span className="block" style={{ color: "var(--vip-accent-main)" }}>К весне уже будешь готов.</span>
            </h2>
            <p className="mt-5 max-w-2xl text-base leading-7 sm:text-lg" style={{ color: "var(--vip-text-secondary)" }}>
              Шесть электрических мотоциклов уже в наличии в VIP BIKE. Выбирай модель, открывай её карточку прямо в Telegram и оставляй заявку на покупку.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row md:flex-col">
            <Link href={SALES_HREF} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-black transition hover:brightness-110" style={{ backgroundColor: "var(--vip-accent-main)", color: "var(--vip-bg-base)" }}>
              Вся витрина продаж <ArrowUpRight className="h-4 w-4" />
            </Link>
            <a href="https://t.me/I_O_S_NN" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border px-6 py-3 text-sm font-bold transition hover:border-current" style={{ borderColor: "var(--vip-border-soft)", color: "var(--vip-text-primary)" }}>
              <Bike className="h-4 w-4" /> Помощь с выбором
            </a>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {WINTER_STOCK.map((bike) => <WinterBikeCard key={bike.id} bike={bike} />)}
        </div>

        <div className="mt-8 flex flex-col gap-3 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6" style={{ borderColor: "var(--vip-border-soft)", backgroundColor: "var(--vip-bg-card)" }}>
          <div className="flex items-start gap-3">
            <Zap className="mt-1 h-5 w-5 shrink-0" style={{ color: "var(--vip-accent-main)" }} />
            <div>
              <p className="font-bold" style={{ color: "var(--vip-text-primary)" }}>Выбирай сейчас — готовься к сезону заранее.</p>
              <p className="mt-1 text-sm" style={{ color: "var(--vip-text-secondary)" }}>Наличие и комплектацию конкретного экземпляра подтвердит менеджер.</p>
            </div>
          </div>
          <Link href={SALES_HREF} className="inline-flex shrink-0 items-center gap-2 text-sm font-black" style={{ color: "var(--vip-accent-main)" }}>
            Перейти к покупке <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
