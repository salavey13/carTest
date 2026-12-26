import Link from "next/link";
import { ArrowUpRight, Snowflake, Zap } from "lucide-react";
import { FogBand } from "./FogBand";

/* ══ IRBIS DROP (task: root landing «новинки каталога») ══
   Поступление зимы 2026: снегоходы, квадроциклы и кроссовые мотоциклы
   IRBIS в ПРОДАЖУ (не аренда). Данные — витрина из public.cars
   (crew vip-bike, specs.sale = true, specs.sale_price — розница по
   прайсу IRBIS, проверено 2026-12-15/16). CTA — та же механика, что у
   WinterSale: карточка в Telegram через startapp=sale_<id> (роутер
   useStartParamRouter.ts обрабатывает префикс sale_), витрина целиком —
   /franchize/vip-bike?mode=sale#catalog-sections. */

const TELEGRAM_APP = "https://t.me/oneBikePlsBot/app";
const SALES_HREF = "/franchize/vip-bike?mode=sale#catalog-sections";
const OPERATOR_HREF = "https://t.me/I_O_S_NN";
const CARPIX = "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix";

type IrbisClass = "snow" | "quad" | "cross";

type IrbisBike = {
  id: string;            // slug из public.cars.id → startapp=sale_<id>
  model: string;         // модель для заголовка (год добавлен там, где в прайсе их две)
  subtitle: string;      // specs.subtitle — класс/особенности
  chips: string[];       // specs-строка карточки: объём · мощность · скорость
  specsLine: string;     // цвет (specs.color)
  price: string;         // specs.sale_price, розница по прайсу IRBIS
  image: string;         // public.cars.image_url
  klass: IrbisClass;
  stock: "in" | "preorder" | "soldout";
  promo?: boolean;       // specs.badge === "Акция"
  featured?: boolean;
};

const IRBIS_STOCK: Record<IrbisBike["stock"], { label: string; color: string; bg: string; border: string }> = {
  in: { label: "В наличии", color: "#4ADE80", bg: "rgba(74,222,128,.14)", border: "rgba(74,222,128,.38)" },
  preorder: { label: "Под предзаказ", color: "#FBBF24", bg: "rgba(251,191,36,.14)", border: "rgba(251,191,36,.38)" },
  soldout: { label: "Распродан", color: "rgba(255,255,255,.85)", bg: "rgba(255,255,255,.10)", border: "rgba(255,255,255,.28)" },
};

const IRBIS_CLASS: Record<IrbisClass, { label: string; accent: string }> = {
  snow: { label: "Снегоход", accent: "#22D3EE" },
  quad: { label: "Квадроцикл", accent: "#F59E0B" },
  cross: { label: "Кроссовый", accent: "#EF4444" },
};

/* Витрина = выборка из Supabase (14 позиций, crew vip-bike). Порядок:
   флагман SK700 PRO открывает сетку (на md — во всю ширину), дальше
   снегоходы → квадроциклы → кросс. */
const IRBIS_STOCK_LIST: IrbisBike[] = [
  {
    id: "irbis-sk700-pro", model: "SK700 PRO",
    subtitle: "Флагман PRO · реверс-редуктор",
    chips: ["683 см³", "30 л.с.", "до 60 км/ч"],
    specsLine: "Чёрный", price: "583 900 ₽",
    image: `${CARPIX}/irbis-sk700-pro/image_916.jpg`,
    klass: "snow", stock: "preorder", featured: true,
  },
  {
    id: "irbis-sk500-efi", model: "SK500 EFI",
    subtitle: "Утилитарный · впрыск EFI",
    chips: ["460 см³", "21 л.с.", "до 45 км/ч"],
    specsLine: "Белый и синий", price: "528 565 ₽",
    image: `${CARPIX}/irbis-sk500-efi/image_916.jpg`,
    klass: "snow", stock: "in",
  },
  {
    id: "irbis-sf200-superlong", model: "SF200 SUPERLONG",
    subtitle: "Турист SUPERLONG · удлинённая база",
    chips: ["177 см³", "до 50 км/ч"],
    specsLine: "Белый, синий, чёрный", price: "382 865 ₽",
    image: `${CARPIX}/irbis-sf200-superlong/image_916.jpg`,
    klass: "snow", stock: "in",
  },
  {
    id: "irbis-sk500-2024", model: "SK500 · 2024",
    subtitle: "Утилитарный · бак 9 л",
    chips: ["460 см³", "20 л.с.", "до 45 км/ч"],
    specsLine: "Красный", price: "477 735 ₽",
    image: `${CARPIX}/irbis-sk500-2024/image_916.jpg`,
    klass: "snow", stock: "in",
  },
  {
    id: "irbis-sk600-pro", model: "SK600 PRO",
    subtitle: "Утилитарный PRO · реверс",
    chips: ["622 см³", "22 л.с.", "до 60 км/ч"],
    specsLine: "Чёрный", price: "558 900 ₽",
    image: `${CARPIX}/irbis-sk600-pro/image_916.jpg`,
    klass: "snow", stock: "in",
  },
  {
    id: "irbis-sf300-pro-2026", model: "SF300 PRO · 2026",
    subtitle: "Турист PRO · бак 18 л",
    chips: ["290 см³", "29 л.с.", "до 70 км/ч"],
    specsLine: "Белый", price: "553 985 ₽",
    image: `${CARPIX}/irbis-sf300-pro-2026/image_916.jpg`,
    klass: "snow", stock: "soldout",
  },
  {
    id: "irbis-sk600-gen1", model: "SK600 GEN1",
    subtitle: "Утилитарный GEN1 · длинная база",
    chips: ["620 см³", "22 л.с.", "до 45 км/ч"],
    specsLine: "Белый, красный, синий", price: "533 650 ₽",
    image: `${CARPIX}/irbis-sk600-gen1/image_916.jpg`,
    klass: "snow", stock: "in",
  },
  {
    id: "irbis-sf300-pro-2027", model: "SF300 PRO · 2027",
    subtitle: "Турист PRO нового года",
    chips: ["290 см³", "29 л.с.", "до 70 км/ч"],
    specsLine: "Белый", price: "564 000 ₽",
    image: `${CARPIX}/irbis-sf300-pro-2027/image_916.jpg`,
    klass: "snow", stock: "preorder",
  },
  {
    id: "irbis-sk500-gen1", model: "SK500 GEN1",
    subtitle: "Утилитарный GEN1",
    chips: ["460 см³", "20 л.с.", "до 45 км/ч"],
    specsLine: "Белый и синий", price: "503 150 ₽",
    image: `${CARPIX}/irbis-sk500-gen1/image_916.jpg`,
    klass: "snow", stock: "in",
  },
  {
    id: "irbis-ta-f300-efi", model: "TA-F300 EFI",
    subtitle: "Утилитарный · вариатор",
    chips: ["287 см³", "впрыск EFI", "до 75 км/ч"],
    specsLine: "Жёлтый и синий", price: "559 170 ₽",
    image: `${CARPIX}/irbis-ta-f300-efi/image_916.jpg`,
    klass: "quad", stock: "in",
  },
  {
    id: "irbis-atv-250", model: "ATV 250",
    subtitle: "Утилитарный",
    chips: ["250 см³", "18 л.с.", "до 65 км/ч"],
    specsLine: "Синий", price: "259 450 ₽",
    image: `${CARPIX}/irbis-atv-250/image_916.jpg`,
    klass: "quad", stock: "in",
  },
  {
    id: "irbis-atv-200", model: "ATV 200",
    subtitle: "Утилитарный · RWD",
    chips: ["180 см³", "12 л.с.", "до 65 км/ч"],
    specsLine: "Жёлтый", price: "259 450 ₽",
    image: `${CARPIX}/irbis-atv-200/image_916.jpg`,
    klass: "quad", stock: "in",
  },
  {
    id: "irbis-ktr250", model: "KTR250",
    subtitle: "Эндуро · 6-ступка",
    chips: ["249 см³", "24.5 л.с.", "до 110 км/ч"],
    specsLine: "Оранжевый", price: "200 000 ₽",
    image: `${CARPIX}/irbis-ktr250/image_916.jpg`,
    klass: "cross", stock: "in", promo: true,
  },
  {
    id: "irbis-htr250", model: "HTR250",
    subtitle: "Эндуро · лёгкий и цепкий",
    chips: ["249 см³", "24.5 л.с.", "до 110 км/ч"],
    specsLine: "Многоцветный белый", price: "170 000 ₽",
    image: `${CARPIX}/irbis-htr250/image_916.jpg`,
    klass: "cross", stock: "in", promo: true,
  },
];

function irbisDeepLink(id: string) {
  return `${TELEGRAM_APP}?startapp=sale_${id}`;
}

function StockChip({ stock }: { stock: IrbisBike["stock"] }) {
  const s = IRBIS_STOCK[stock];
  return (
    <span
      className="rounded-full border px-3 py-1.5 text-[10px] font-black uppercase tracking-[.18em] backdrop-blur-md"
      style={{ borderColor: s.border, backgroundColor: s.bg, color: s.color }}
    >
      {s.label}
    </span>
  );
}

function IrbisCard({ bike }: { bike: IrbisBike }) {
  const klass = IRBIS_CLASS[bike.klass];
  return (
    <article
      className={`group relative isolate flex flex-col justify-end overflow-hidden rounded-[1.75rem] border transition duration-500 hover:-translate-y-1 hover:shadow-2xl ${bike.featured ? "min-h-[300px] md:col-span-2 md:min-h-[380px]" : "min-h-[236px]"}`}
      style={{
        backgroundColor: "var(--vip-bg-card)",
        borderColor: "var(--vip-border-soft)",
        ["--bike-accent" as string]: klass.accent,
      }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
        style={{ backgroundImage: `url(${bike.image})` }}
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

      {/* Статус + акция слева, класс техники справа */}
      <div className="absolute left-5 top-5 flex flex-wrap gap-2">
        <StockChip stock={bike.stock} />
        {bike.promo ? (
          <span className="rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-black">
            Акция
          </span>
        ) : null}
      </div>
      <span
        className="absolute right-5 top-5 rounded-full border px-3 py-1.5 text-[10px] font-black uppercase tracking-[.18em] text-white backdrop-blur-md"
        style={{ borderColor: klass.accent, backgroundColor: "rgba(5,5,5,.58)" }}
      >
        {klass.label}
      </span>

      <div className={`w-full p-4 sm:p-5 ${bike.featured ? "md:max-w-[62%] md:p-8" : ""}`}>
        <p className="mb-1 text-[10px] font-black uppercase tracking-[.24em]" style={{ color: klass.accent }}>
          IRBIS · {klass.label} · продажа
        </p>
        <h4 className={`font-black leading-[.95] tracking-tight text-white ${bike.featured ? "text-3xl sm:text-4xl" : "text-xl sm:text-2xl"}`}>
          {bike.model}
        </h4>
        <p className="mt-1.5 text-xs font-medium text-white/70">{bike.subtitle}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {bike.chips.map((chip) => (
            <span
              key={chip}
              className="rounded-md border px-2 py-0.5 text-[11px] font-bold text-white/85"
              style={{ borderColor: `${klass.accent}55`, backgroundColor: "rgba(5,5,5,.45)" }}
            >
              {chip}
            </span>
          ))}
          <span
            className="rounded-md border px-2 py-0.5 text-[11px] font-bold text-white/60"
            style={{ borderColor: "rgba(255,255,255,.22)", backgroundColor: "rgba(5,5,5,.45)" }}
          >
            {bike.specsLine}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className={`font-black tracking-tight text-white ${bike.featured ? "text-2xl sm:text-3xl" : "text-xl"}`}>{bike.price}</p>
            <p className="mt-0.5 text-[11px] font-medium text-white/55">розница по прайсу IRBIS</p>
          </div>
          <a
            href={irbisDeepLink(bike.id)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-black text-black transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
            style={{ backgroundColor: klass.accent }}
            aria-label={`Открыть ${bike.model} для покупки в Telegram`}
          >
            Купить <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
}

export function IrbisDrop() {
  const inStock = IRBIS_STOCK_LIST.filter((b) => b.stock === "in").length;
  return (
    <section
      id="irbis"
      className="relative overflow-hidden px-4 py-20 md:py-28"
      aria-labelledby="irbis-title"
    >
      {/* Ледяное + грунтовое свечение по углам — рифма к WinterSale */}
      <div className="pointer-events-none absolute -left-32 top-12 h-80 w-80 rounded-full blur-3xl" style={{ background: "rgba(34,211,238,.08)" }} />
      <div className="pointer-events-none absolute -right-32 bottom-0 h-80 w-80 rounded-full blur-3xl" style={{ background: "rgba(245,158,11,.07)" }} />
      {/* Дымка у земли — зимний туман, тот же слой что в WinterSale/#partners */}
      <FogBand opacity={0.45} />

      <div className="relative mx-auto max-w-7xl">
        {/* Шапка: бейдж-новинка + заголовок + честная сноска */}
        <div className="mb-9 flex flex-col gap-6 md:mb-12 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[10px] font-black uppercase tracking-[.22em]" style={{ borderColor: "var(--vip-border-soft)", color: "var(--vip-accent-main)" }}>
              <Snowflake className="h-3.5 w-3.5" /> Новинка · IRBIS · {IRBIS_STOCK_LIST.length} моделей
            </div>
            <h2 id="irbis-title" className="text-4xl font-black uppercase leading-[.95] tracking-tight sm:text-6xl md:text-7xl" style={{ color: "var(--vip-text-primary)" }}>
              Зимняя техника IRBIS.
              <span className="block" style={{ color: "var(--vip-accent-main)" }}>Снегоходы, квадро, кросс.</span>
            </h2>
            <p className="mt-5 max-w-2xl text-base leading-7 sm:text-lg" style={{ color: "var(--vip-text-secondary)" }}>
              Свежее поступление в витрину продаж: {IRBIS_STOCK_LIST.length} моделей IRBIS — от детского кросса до флагманского снегохода. Это покупка, не аренда: цены розничные, по прайсу IRBIS. Наличие по цветам и комплектацию подтвердит менеджер.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row md:flex-col">
            <Link href={SALES_HREF} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-black transition hover:brightness-110" style={{ backgroundColor: "var(--vip-accent-main)", color: "var(--vip-bg-base)" }}>
              Вся витрина продаж <ArrowUpRight className="h-4 w-4" />
            </Link>
            <a href={OPERATOR_HREF} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border px-6 py-3 text-sm font-bold transition hover:border-current" style={{ borderColor: "var(--vip-border-soft)", color: "var(--vip-text-primary)" }}>
              Помощь с выбором
            </a>
          </div>
        </div>

        {/* Стат-полоса: состав поступления */}
        <div className="mb-8 flex flex-wrap gap-2.5">
          {[
            { label: "9 снегоходов", accent: IRBIS_CLASS.snow.accent },
            { label: "3 квадроцикла", accent: IRBIS_CLASS.quad.accent },
            { label: "2 кроссовых", accent: IRBIS_CLASS.cross.accent },
            { label: `${inStock} в наличии в Нижнем`, accent: IRBIS_STOCK.in.color },
            { label: "цены от 170 000 ₽", accent: "var(--vip-accent-main)" },
          ].map((stat) => (
            <span
              key={stat.label}
              className="rounded-xl border px-3.5 py-2 text-xs font-bold"
              style={{ borderColor: `${stat.accent}44`, backgroundColor: "var(--vip-bg-card)", color: stat.accent }}
            >
              {stat.label}
            </span>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {IRBIS_STOCK_LIST.map((bike) => <IrbisCard key={bike.id} bike={bike} />)}
        </div>

        {/* Сноска — та же анатомия, что у WinterSale */}
        <div className="mt-8 flex flex-col gap-3 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6" style={{ borderColor: "var(--vip-border-soft)", backgroundColor: "var(--vip-bg-card)" }}>
          <div className="flex items-start gap-3">
            <Zap className="mt-1 h-5 w-5 shrink-0" style={{ color: "var(--vip-accent-main)" }} />
            <div>
              <p className="font-bold" style={{ color: "var(--vip-text-primary)" }}>Предзаказ — тоже просто: предоплата, и техника едет к сезону.</p>
              <p className="mt-1 text-sm" style={{ color: "var(--vip-text-secondary)" }}>Цены и наличие конкретного цвета подтверждает менеджер до оплаты.</p>
            </div>
          </div>
          <Link href={SALES_HREF} className="inline-flex shrink-0 items-center gap-2 text-sm font-black" style={{ color: "var(--vip-accent-main)" }}>
            Открыть каталог продаж <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
