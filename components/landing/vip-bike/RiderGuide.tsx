import Link from "next/link";

const base = "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix";
const choices = [
  { id: "electric", number: "01", title: "ЭЛЕКТРО", image: "falcon-gt-2026", description: "Тяга с первых метров. Выбирай по маршруту, опыту и требованиям к модели.", href: "/franchize/vip-bike?propulsion=electric", action: "Смотреть электро" },
  { id: "petrol", number: "02", title: "БЕНЗИН", image: "yamaha-r7", description: "Дорожные и спортивные мотоциклы. Посадка, характер и категория — до брони.", href: "/franchize/vip-bike?propulsion=petrol", action: "Смотреть бензин" },
  { id: "help", number: "03", title: "НЕ ЗНАЮ", image: "sequence-zero", description: "Расскажи про рост, опыт и маршрут. Менеджер поможет подобрать технику и проверит доступность.", href: "https://t.me/I_O_S_NN", action: "Помочь с выбором" },
] as const;

/** Editorial decision point; existing catalog and operator links remain authoritative. */
export function RiderGuide() {
  return (
    <section aria-labelledby="rider-guide-title" className="px-4 py-16 md:py-24" style={{ background: "var(--vip-bg-base)", color: "var(--vip-text-primary)" }}>
      <div className="mx-auto max-w-7xl">
        <p className="mb-3 text-xs font-bold tracking-[0.22em] uppercase" style={{ color: "var(--vip-accent-main)" }}>VIP BIKE / 01 — ПОДБОР</p>
        <h2 id="rider-guide-title" className="max-w-4xl text-4xl font-black uppercase tracking-tight md:text-7xl" style={{ lineHeight: 0.94 }}>Не знаешь, с чего начать?</h2>
        <p className="mt-4 max-w-xl text-base md:text-lg" style={{ color: "var(--vip-text-secondary)" }}>Не обязательно разбираться во всех характеристиках. Выбери направление или попроси нас помочь.</p>
        <div className="mt-8 grid gap-px border md:grid-cols-3" style={{ borderColor: "var(--vip-border-soft)", background: "var(--vip-border-soft)" }}>
          {choices.map((choice) => (
            <article key={choice.id} className="group relative flex min-w-0 flex-col overflow-hidden" style={{ background: "var(--vip-bg-card)" }}>
              <div className="relative aspect-[4/3] overflow-hidden">
                {/* Existing catalogue image; no new stock or performance claims. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${base}/${choice.image}/image_1.jpg`} alt={`Мотоцикл VIP BIKE: ${choice.title}`} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 motion-reduce:transition-none md:group-hover:scale-105" />
                <span aria-hidden="true" className="absolute left-3 top-3 bg-black px-2 py-1 font-mono text-xs text-white">{choice.number}</span>
              </div>
              <div className="flex flex-1 flex-col p-5 md:p-7">
                <h3 className="text-3xl font-black tracking-tight">{choice.title}</h3>
                <p className="mt-2 mb-6 text-sm leading-relaxed" style={{ color: "var(--vip-text-secondary)" }}>{choice.description}</p>
                <Link href={choice.href} className="mt-auto inline-flex min-h-11 items-center justify-between gap-3 border-t py-3 font-bold transition-opacity hover:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" style={{ borderColor: "var(--vip-border-soft)", color: "var(--vip-text-primary)", outlineColor: "var(--vip-accent-main)" }}>
                  {choice.action}<span aria-hidden="true" style={{ color: "var(--vip-accent-main)" }}>↗</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-4 text-xs" style={{ color: "var(--vip-text-secondary)" }}>Посадка, документы и доступность зависят от конкретной модели. Уточните до бронирования.</p>
      </div>
    </section>
  );
}
