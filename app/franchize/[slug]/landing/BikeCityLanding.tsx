import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, CalendarDays, MapPin, MessageCircle, Music2, Bike, Users, Ticket } from "lucide-react";
import type { CatalogItemVM, FranchizeCrewVM } from "../../actions";
import { isPublishedEvent } from "../../lib/catalog-utils";
import CrewLeadModal from "../../components/CrewLeadModal";
import { ThemeInitializer } from "../../components/ThemeInitializer";
import { useAppContext } from "@/contexts/AppContext";

const BIKE_CITY_MEDIA = "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/bike-city";
const BIKE_CITY_LOGO = `${BIKE_CITY_MEDIA}/bike-city-logo.png`;
const BIKE_CITY_HERO = `${BIKE_CITY_MEDIA}/hero.webp`;
const BIKE_CITY_STAGE = `${BIKE_CITY_MEDIA}/stage.webp`;
const BIKE_CITY_BAR = `${BIKE_CITY_MEDIA}/bar.webp`;
const BIKE_CITY_CROWD = `${BIKE_CITY_MEDIA}/crowd.webp`;

type EventOccurrence = { starts_at?: string; ends_at?: string; timezone?: string; capacity?: number; ticket_price_rub?: number; booking_enabled?: boolean };
function dateLabel(value: string, timezone = "Europe/Moscow") {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", weekday: "short", timeZone: timezone }).format(date);
  } catch {
    return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", weekday: "short", timeZone: "Europe/Moscow" }).format(date);
  }
}
function timeLabel(value: string, timezone = "Europe/Moscow") {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: timezone }).format(date);
  } catch {
    return new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Moscow" }).format(date);
  }
}
function ticketPriceLabel(item: CatalogItemVM, occurrence: EventOccurrence) {
  const rawPrice = occurrence.ticket_price_rub ?? item.rawSpecs?.ticket_price_rub;
  if (rawPrice !== undefined && rawPrice !== null && rawPrice !== "" && Number(rawPrice) === 0) return "Вход свободный";
  const price = Number(rawPrice);
  return Number.isFinite(price) && price > 0 ? `Билет: ${price.toLocaleString("ru-RU")} ₽` : "Условия участия уточняются";
}
function publicOccurrences(item: CatalogItemVM): EventOccurrence[] {
  const specs = item.rawSpecs ?? {};
  if (!Array.isArray(specs.occurrences)) return [];
  return (specs.occurrences as EventOccurrence[])
    .filter((row) => row && typeof row.starts_at === "string" && Date.parse(row.starts_at) > Date.now())
    .sort((a,b) => Date.parse(a.starts_at || "") - Date.parse(b.starts_at || ""));
}

export function BikeCityLanding({ crew, items }: { crew: FranchizeCrewVM; items: CatalogItemVM[] }) {
  const { dbUser } = useAppContext();
  const isTelegramAuthenticated = Boolean(dbUser?.user_id);
  const address = crew.contacts.address || crew.hqLocation || "Большая Покровская, 20, Нижний Новгород";
  const telegramHref = "https://t.me/oneBikePlsBot/bikecity";
  // Logo is data-driven (crew metadata → crews.logo_url), the carpix constant
  // is only the last-resort fallback — no hardcoded project URL in markup.
  const logoUrl = crew.header.logoUrl || crew.logoUrl || BIKE_CITY_LOGO;
  const events = items
    .filter(isPublishedEvent)
    .map((item) => ({ item, occurrence: publicOccurrences(item)[0] }))
    .filter((entry) => entry.occurrence);
  const accent = "#F04438";

  return (
    <main className="min-h-screen overflow-hidden bg-[#0b0a0c] text-[#fff8f2] selection:bg-[#f04438] selection:text-white">
      <ThemeInitializer defaultTheme="dark" />
      {/* The logo PNG ships opaque with a pure #000 background (measured: border
          pixels are (0,0,0,255), alpha never < 250). A lighter or translucent header
          reveals its rectangle - keep the header solid black so the logo blends in. */}
      <header className="relative z-40 border-b border-white/10 bg-black">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-5 px-5 py-4 sm:px-8 lg:px-12">
          <Link href="/bike-city" aria-label="Bike City — главная" className="flex shrink-0 items-center">
            <Image src={logoUrl} alt="Bike City Rock Bar" width={190} height={66} priority className="h-12 w-auto sm:h-14" />
          </Link>
          <nav aria-label="Главная навигация" className="hidden items-center gap-7 text-sm font-semibold tracking-[.04em] text-white/70 lg:flex">
            <a href="#about" className="transition hover:text-white">О месте</a>
            <a href="#events" className="transition hover:text-white">Афиша</a>
            <a href="#atmosphere" className="transition hover:text-white">Атмосфера</a>
            <a href="#gallery" className="transition hover:text-white">Галерея</a>
            <a href="#contacts" className="transition hover:text-white">Контакты</a>
          </nav>
          <a href={telegramHref} target="_blank" rel="noreferrer noopener" className="inline-flex min-h-11 items-center gap-2 border border-white/25 px-4 text-sm font-bold tracking-[.03em] transition hover:border-[#f04438] hover:bg-[#f04438]">
            <MessageCircle className="h-4 w-4" /> <span className="hidden sm:inline">Написать</span><ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
        <nav aria-label="Разделы Bike City" className="flex gap-6 overflow-x-auto border-t border-white/10 px-5 py-3 text-xs font-semibold text-white/65 lg:hidden">
          <a href="#about" className="shrink-0">О месте</a>
          <a href="#events" className="shrink-0">Афиша</a>
          <a href="#atmosphere" className="shrink-0">Атмосфера</a>
          <a href="#gallery" className="shrink-0">Галерея</a>
          <a href="#contacts" className="shrink-0">Контакты</a>
        </nav>
      </header>

      <section className="relative isolate flex min-h-[760px] items-end overflow-hidden border-b border-white/10 sm:min-h-[820px] lg:min-h-[min(900px,92svh)]">
        <div role="img" aria-label="Вечер в Bike City: бар и сцена под красным светом" className="absolute inset-0 -z-20 bg-cover bg-center" style={{ backgroundImage: `url("${BIKE_CITY_HERO}"), url("/images/bike-city/bike-city-hero.svg")` }} />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(8,8,10,.96)_0%,rgba(8,8,10,.82)_40%,rgba(8,8,10,.28)_100%),linear-gradient(0deg,#0b0a0c_0%,transparent_44%)]" />
        <div className="mx-auto grid w-full max-w-[1500px] items-end gap-10 px-5 pb-16 pt-28 sm:px-8 sm:pb-20 lg:grid-cols-[1.15fr_.65fr] lg:px-12 lg:pb-24">
          <div className="max-w-4xl">
            <p className="mb-6 flex items-center gap-3 text-xs font-semibold tracking-[.12em] text-[#ff9a83]"><span className="h-px w-9 bg-[#f04438]" /> Рок-бар · Нижний Новгород</p>
            <h1 className="max-w-5xl text-[clamp(4.2rem,11vw,10.5rem)] font-black leading-[.78] tracking-[-.075em] text-[#fff8f2]">
              BIKE<br/>CITY
            </h1>
            <p className="mt-9 max-w-2xl text-xl font-semibold leading-snug text-white/90 sm:text-2xl lg:text-[2rem]">Рок. Мото. Свои люди.</p>
            <p className="mt-4 max-w-xl text-sm leading-7 text-white/65 sm:text-base">Бар для тех, кому близки живой звук, мотоциклы и люди с характером. Заходи на концерт, встречу или просто провести вечер по-своему.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#events" className="inline-flex min-h-14 items-center justify-center gap-3 bg-[#f04438] px-7 text-sm font-bold tracking-[.03em] text-white transition hover:bg-[#ff6553]">Афиша и события <ArrowDown className="h-4 w-4"/></a>
              {!isTelegramAuthenticated && <a href={telegramHref} target="_blank" rel="noreferrer noopener" className="inline-flex min-h-14 items-center justify-center gap-3 border border-white/35 bg-black/20 px-7 text-sm font-bold text-white backdrop-blur transition hover:border-white hover:bg-white/10">Открыть в Telegram <ArrowUpRight className="h-4 w-4"/></a>}
            </div>
            
          </div>
          <aside className="hidden border-l border-[#f04438]/70 pl-6 pb-2 lg:block">
            <p className="text-xs font-semibold tracking-[.08em] text-[#ff9a83]">Афиша и новости</p>
            <p className="mt-4 max-w-xs text-2xl font-black leading-tight text-[#fff8f2]">Выбирай вечер.<br/>Встречаемся у сцены.</p>
            <p className="mt-4 max-w-xs text-xs leading-6 text-white/55">Следи за новыми датами, уточняй детали и пиши команде — ответим в Telegram.</p>
          </aside>
        </div>
      </section>

      <section id="about" className="mx-auto grid max-w-[1500px] gap-10 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[.7fr_1.3fr] lg:gap-20 lg:px-12">
        <div>
          <p className="text-sm font-semibold tracking-[.08em] text-[#f04438]">О месте</p>
          <h2 className="mt-6 max-w-xl text-4xl font-black leading-[.94] tracking-[-.05em] text-[#fff8f2] sm:text-6xl">Рок встречается<br/><span className="text-[#f04438]">с мото-культурой.</span></h2>
        </div>
        <div className="grid gap-8 md:grid-cols-[1fr_.85fr] md:items-end">
          <p className="max-w-2xl text-base leading-8 text-white/70 sm:text-lg">Bike City — место для живого звука, мото-культуры и встреч без формальностей. Здесь можно прийти на концерт, собраться с друзьями или познакомиться с теми, кому близка та же энергия.</p>
          <div className="relative min-h-[260px] overflow-hidden border border-white/10 bg-[#171114]">
            <div role="img" aria-label="Сцена Bike City под красным светом" className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${BIKE_CITY_STAGE}"), url("/images/bike-city/bike-city-stage.svg")` }} />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-5"><p className="text-xs font-semibold tracking-[.06em] text-[#ff9a83]">Музыкальный характер</p><p className="mt-2 text-lg font-black uppercase">Звук. Свет. Свои люди.</p></div>
          </div>
        </div>
      </section>

      <section id="atmosphere" className="relative isolate overflow-hidden border-y border-white/10 bg-[#151013]">
        <Image src={BIKE_CITY_CROWD} alt="Публика на вечере в Bike City под красным светом" fill sizes="100vw" className="absolute inset-0 -z-10 object-cover opacity-35"/>
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(9,8,10,.96),rgba(9,8,10,.68)),linear-gradient(0deg,rgba(9,8,10,.9),transparent)]"/>
        <div className="mx-auto max-w-[1500px] px-5 py-20 sm:px-8 sm:py-28 lg:px-12">
          <p className="text-sm font-semibold tracking-[.08em] text-[#ff9a83]">Атмосфера</p>
          <div className="mt-7 grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-end">
            <h2 className="max-w-3xl text-4xl font-black leading-[.92] tracking-[-.05em] text-[#fff8f2] sm:text-6xl">Рок. Мото.<br/>И вечер, который<br/><span className="text-[#f04438]">запомнится.</span></h2>
            <div className="grid gap-6 border-l border-white/20 pl-6 sm:grid-cols-2">
              <div><Music2 className="h-6 w-6 text-[#f04438]"/><h3 className="mt-4 text-sm font-bold tracking-[.03em] text-[#fff8f2]">Музыка</h3><p className="mt-2 text-sm leading-6 text-white/60">Новые концерты и встречи — в афише. Следи за обновлениями.</p></div>
              <div><Bike className="h-6 w-6 text-[#f04438]"/><h3 className="mt-4 text-sm font-bold tracking-[.03em] text-[#fff8f2]">Мото-характер</h3><p className="mt-2 text-sm leading-6 text-white/60">Мото-культура здесь не декорация, а часть общего характера места.</p></div>
              <div><Users className="h-6 w-6 text-[#f04438]"/><h3 className="mt-4 text-sm font-bold tracking-[.03em] text-[#fff8f2]">Свои люди</h3><p className="mt-2 text-sm leading-6 text-white/60">Приходи своей компанией или знакомься с новыми людьми.</p></div>
              <div><CalendarDays className="h-6 w-6 text-[#f04438]"/><h3 className="mt-4 text-sm font-bold tracking-[.03em] text-[#fff8f2]">События</h3><p className="mt-2 text-sm leading-6 text-white/60">Смотри ближайшие даты и программу. Если нужной информации пока нет — спроси команду.</p></div>
            </div>
          </div>
        </div>
      </section>

      <section id="events" className="mx-auto max-w-[1500px] px-5 py-20 sm:px-8 sm:py-28 lg:px-12">
        <div className="flex flex-col justify-between gap-6 border-b border-white/15 pb-8 md:flex-row md:items-end">
          <div><p className="text-sm font-semibold tracking-[.08em] text-[#f04438]">Афиша</p><h2 className="mt-5 text-4xl font-black tracking-[-.05em] text-[#fff8f2] sm:text-6xl">Ближайшие события</h2></div>
          <p className="max-w-md text-sm leading-7 text-white/55">Концерты, тематические вечера и встречи. Выбирай событие, открывай подробности и уточняй участие.</p>
        </div>
        {events.length ? (
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {events.map(({item,occurrence}) => <article key={item.id} className="grid overflow-hidden border border-white/10 bg-[#171316] sm:grid-cols-[.8fr_1fr]">
              <div className="relative min-h-[240px] bg-black">{item.imageUrl ? <Image src={item.imageUrl} alt={item.title} fill sizes="(max-width: 640px) 100vw, 35vw" className="object-cover"/> : <div className="grid h-full min-h-[240px] place-items-center text-[#f04438]"><Ticket className="h-14 w-14"/></div>}</div>
              <div className="flex flex-col p-6"><p className="text-xs font-semibold tracking-[.06em] text-[#ff9a83]">{dateLabel(occurrence.starts_at || "", occurrence.timezone || item.eventTimezone || "Europe/Moscow")} · {timeLabel(occurrence.starts_at || "", occurrence.timezone || item.eventTimezone || "Europe/Moscow")}</p><h3 className="mt-4 text-2xl font-black uppercase text-[#fff8f2]">{item.title}</h3><p className="mt-3 flex-1 text-sm leading-6 text-white/60">{item.description || "Лайнап и детали вечера — в карточке события в Telegram."}</p><p className="mt-4 text-xs font-semibold text-white/70">{ticketPriceLabel(item, occurrence)}</p><Link href={`/franchize/${crew.slug || "bike-city"}?mode=events&vehicle=${encodeURIComponent(item.id)}`} className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 bg-[#f04438] px-5 text-sm font-bold tracking-[.03em] transition hover:bg-[#ff6553] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff9a83]">Подробнее и участие <ArrowUpRight className="h-4 w-4"/></Link></div>
            </article>)}
          </div>
        ) : (
          <div className="mt-10 grid min-h-[300px] items-center gap-8 border border-dashed border-white/20 bg-[linear-gradient(120deg,#171316,#0e0d0f)] p-8 sm:p-12 md:grid-cols-[1fr_auto]">
            <div><p className="text-xs font-semibold tracking-[.08em] text-[#ff9a83]">Афиша обновляется</p><h3 className="mt-4 max-w-2xl text-3xl font-black leading-tight text-[#fff8f2] sm:text-4xl">Скоро встретимся под громкий звук.</h3><p className="mt-4 max-w-xl text-sm leading-7 text-white/55">Готовим новогодний рок-вечер. Напиши нам — расскажем, что уже известно, и сообщим, когда откроется запись.</p></div>
            <a href={telegramHref} target="_blank" rel="noreferrer noopener" className="inline-flex min-h-14 items-center justify-center gap-3 border border-[#f04438] px-6 text-sm font-bold tracking-[.03em] transition hover:bg-[#f04438]">Спросить в Telegram <ArrowUpRight className="h-4 w-4"/></a>
          </div>
        )}
      </section>

      <section id="gallery" className="border-y border-white/10 bg-[#111012] py-20 sm:py-28">
        <div className="mx-auto max-w-[1500px] px-5 sm:px-8 lg:px-12">
          <p className="text-sm font-semibold tracking-[.08em] text-[#f04438]">Визуальный код</p>
          <div className="mt-5 flex flex-col justify-between gap-6 md:flex-row md:items-end"><h2 className="max-w-2xl text-4xl font-black leading-[.95] tracking-[-.05em] text-[#fff8f2] sm:text-6xl">Ночь. Металл.<br/><span className="text-[#f04438]">Красный свет.</span></h2><p className="max-w-md text-xs leading-6 text-white/45">Рок, мотоциклы и ночная жизнь города.</p></div>
          <div className="mt-10 grid gap-3 md:grid-cols-[1.15fr_.85fr]">
            <figure className="relative min-h-[320px] overflow-hidden border border-white/10 md:min-h-[540px]"><div role="img" aria-label="Интерьер бара" className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${BIKE_CITY_BAR}"), url("/images/bike-city/bike-city-hero.svg")` }} /><figcaption className="absolute bottom-0 left-0 bg-black/75 px-4 py-3 text-xs font-medium tracking-[.04em]">Бар и пространство</figcaption></figure>
            <div className="grid gap-3 sm:grid-rows-2">
              <figure className="relative min-h-[220px] overflow-hidden border border-white/10"><div role="img" aria-label="Сцена и свет" className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${BIKE_CITY_STAGE}"), url("/images/bike-city/bike-city-stage.svg")` }} /><figcaption className="absolute bottom-0 left-0 bg-black/75 px-4 py-3 text-xs font-medium tracking-[.04em]">Сцена</figcaption></figure>
              <figure className="relative min-h-[220px] overflow-hidden border border-white/10"><div role="img" aria-label="Концертная аудитория в красном сценическом свете" className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${BIKE_CITY_CROWD}"), url("/images/bike-city/bike-city-moto.svg")` }} /><figcaption className="absolute bottom-0 left-0 bg-black/75 px-4 py-3 text-xs font-medium tracking-[.04em]">Живой звук</figcaption></figure>
            </div>
          </div>
        </div>
      </section>

      <section id="contacts" className="mx-auto grid max-w-[1500px] gap-10 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1fr_.8fr] lg:px-12">
        <div><p className="text-sm font-semibold tracking-[.08em] text-[#f04438]">Как найти Bike City</p><h2 className="mt-5 text-4xl font-black leading-[.95] tracking-[-.05em] text-[#fff8f2] sm:text-6xl">До встречи<br/>на Покровке.</h2><p className="mt-7 flex items-start gap-3 text-base text-white/75"><MapPin className="mt-1 h-5 w-5 shrink-0 text-[#f04438]"/>{address}</p><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer noopener" className="mt-7 inline-flex min-h-12 items-center gap-3 border border-white/25 px-5 text-sm font-bold tracking-[.03em] transition hover:border-[#f04438]">Открыть карту <ArrowUpRight className="h-4 w-4"/></a></div>
        <div className="flex flex-col justify-between border-l border-[#f04438]/70 pl-7 py-2"><div><p className="text-xs font-semibold tracking-[.08em] text-[#ff9a83]">Есть вопрос или идея?</p><h3 className="mt-4 max-w-lg text-3xl font-black leading-tight text-[#fff8f2]">Напиши команде — мы на связи.</h3><p className="mt-4 max-w-md text-sm leading-7 text-white/55">Хочешь узнать о ближайшем концерте, уточнить детали вечера или задать вопрос по визиту? Напиши нам в Telegram.</p></div><div className="mt-8 flex flex-wrap gap-3"><a href={telegramHref} target="_blank" rel="noreferrer noopener" className="inline-flex min-h-14 items-center gap-3 bg-[#f04438] px-6 text-sm font-bold tracking-[.03em]">Открыть Telegram <MessageCircle className="h-4 w-4"/></a><button type="button" data-lead-modal-open className="inline-flex min-h-14 items-center gap-3 border border-white/25 px-6 text-sm font-bold tracking-[.03em]">Оставить контакты</button></div></div>
      </section>

      <footer className="border-t border-white/10 bg-black px-5 py-8 sm:px-8 lg:px-12"><div className="mx-auto flex max-w-[1500px] flex-col justify-between gap-6 md:flex-row md:items-center"><Image src={logoUrl} alt="Bike City" width={150} height={52} className="h-10 w-auto self-start"/><p className="text-xs font-medium tracking-[.04em] text-white/35">Рок звучит ближе · Нижний Новгород</p><a href={telegramHref} target="_blank" rel="noreferrer noopener" className="text-xs font-bold text-white/70 transition hover:text-white">Telegram <ArrowUpRight className="inline h-3.5 w-3.5"/></a></div></footer>

      <CrewLeadModal slug="bike-city" name={crew.header.brandName || "Bike City"} accent={accent} accentSoft="#ff765e" landingPath="/bike-city" copy={{eyebrow:"BIKE CITY · НИЖНИЙ НОВГОРОД",title:"Связаться с Bike City",description:"Оставь имя и телефон — команда свяжется с тобой, чтобы уточнить детали.",successTitle:"Сообщение отправлено",successMessage:"Команда получила обращение и свяжется с тобой.",submitLabel:"Отправить",consentLabel:"Соглашаюсь на обработку персональных данных для ответа на моё обращение",telegramHint:"Также можно написать через общий Telegram-вход."}}/>
    </main>
  );
}
