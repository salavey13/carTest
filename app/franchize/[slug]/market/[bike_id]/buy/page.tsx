import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFranchizeBySlug } from "@/app/franchize/actions";
import { CrewFooter } from "@/app/franchize/components/CrewFooter";
import { CrewHeader } from "@/app/franchize/components/CrewHeader";
import { FranchizeFloatingCart } from "@/app/franchize/components/FranchizeFloatingCart";
import { getTelegramWebAppPageHref } from "@/app/franchize/lib/telegram-links";
import { getFranchizeRouteCtaPolicy, shouldShowFloatingCart } from "@/app/franchize/lib/route-cta-policy";
import { crewPaletteForSurface } from "@/app/franchize/lib/theme";
import { SaleBikeLanding } from "@/app/franchize/components/SaleBikeLanding";
import { isSameCatalogPropulsion } from "@/app/franchize/lib/catalog-propulsion";
import {
  buildFranchizeSectionMetadata,
  findCatalogItemImage,
} from "../../../metadata";

interface BuyBikePageProps {
  params: Promise<{ slug: string; bike_id: string }>;
  searchParams?: Promise<{ vs?: string }>;
}

const isSaleEnabled = (value: unknown) =>
  value === 1 ||
  value === true ||
  String(value).toLowerCase() === "1" ||
  String(value).toLowerCase() === "true";

export async function generateMetadata({
  params,
}: BuyBikePageProps): Promise<Metadata> {
  const { slug, bike_id } = await params;
  return buildFranchizeSectionMetadata(slug, {
    sectionTitle: ({ items }) => {
      const item = items.find((candidate) => candidate.id === bike_id);
      return item ? `Покупка · ${item.title}` : "Покупка байка";
    },
    sectionDescription: ({ items }) => {
      const item = items.find((candidate) => candidate.id === bike_id);
      return item
        ? `Покупка ${item.title}: характеристики, сравнение, тест-драйв и заявка экипажу.`
        : "Страница покупки выбранного байка: характеристики, сравнение, тест-драйв и заявка экипажу.";
    },
    pathSuffix: `/market/${bike_id}/buy`,
    ogTitle: ({ items, crew }) => {
      const item = items.find((candidate) => candidate.id === bike_id);
      return item
        ? `Купить ${item.title} · ${crew.header.brandName}`
        : "Покупка байка в экипаже oneSitePls";
    },
    ogDescription: ({ items }) => {
      const item = items.find((candidate) => candidate.id === bike_id);
      return item
        ? `Открой карточку ${item.title}, сравни комплектацию и отправь заявку на покупку.`
        : "Открой карточку выбранного байка, сравни комплектацию и отправь заявку на покупку.";
    },
    image: ({ items }) => findCatalogItemImage(items, bike_id),
    imageAlt: ({ items, crew }) =>
      items.find((item) => item.id === bike_id)?.title ||
      `${crew.header.brandName} bike preview`,
  });
}

export default async function BuyBikePage({
  params,
  searchParams,
}: BuyBikePageProps) {
  const { slug, bike_id } = await params;
  const { vs } = (await searchParams) ?? {};
  const { crew, items } = await getFranchizeBySlug(slug);
  const resolvedSlug = crew.slug || slug;
  const surface = crewPaletteForSurface(crew.theme);
  const ctaPolicy = getFranchizeRouteCtaPolicy("product-buy");
  const item = items.find((candidate) => candidate.id === bike_id);
  const contactHref = `/franchize/${resolvedSlug}/contacts`;
  const catalogHref = `/franchize/${resolvedSlug}`;
  const profileHref = getTelegramWebAppPageHref(`franchize/${resolvedSlug}/profile`, crew.contacts.telegramBotUsername) || `/franchize/${resolvedSlug}/profile`;

  if (!item) notFound();
  if (!item.saleAvailable && !isSaleEnabled(item.rawSpecs?.sale)) {
    return (
      <main
          className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-4 p-6 text-center"
        style={surface.page}
      >
        <h1 className="text-2xl font-semibold">
          Этот байк сейчас не продаётся
        </h1>
        <p className="text-sm opacity-80">
          Продажная карточка недоступна: позиция могла остаться только для
          аренды или временно уйти на проверку документов.
        </p>
        <div className="grid w-full gap-2 sm:grid-cols-2">
          <Link
            href={`/franchize/${resolvedSlug}?vehicle=${encodeURIComponent(bike_id)}&flow=rent`}
            className="rounded-xl border px-4 py-2 text-sm font-semibold"
          >
            Вернуться в каталог
          </Link>
          <Link
            href={profileHref}
            className="rounded-xl border px-4 py-2 text-sm font-semibold"
          >
            В профиль
          </Link>
          <a
            href={telegramHref}
            target="_blank"
            rel="noreferrer"
            className="rounded-xl border px-4 py-2 text-sm font-semibold"
          >
            Написать в Telegram
          </a>
          <Link
            href={contactHref}
            className="rounded-xl border px-4 py-2 text-sm font-semibold"
          >
            Поддержка / контакты
          </Link>
        </div>
        <p className="text-xs opacity-70">
          Оплата и договор не запускаются, пока оператор не подтвердит продажный
          статус байка.
        </p>
      </main>
    );
  }

  const showFloatingCart = shouldShowFloatingCart(ctaPolicy, { cartRelevant: true, hasItemContext: true });

  const otherSaleBikes = items.filter(
    (candidate) =>
      candidate.id !== item.id &&
      (candidate.saleAvailable || isSaleEnabled(candidate.rawSpecs?.sale)) &&
      isSameCatalogPropulsion(item, candidate),
  );
  const vsItem = vs
    ? (otherSaleBikes.find((candidate) => candidate.id === vs) ?? null)
    : null;

  return (
    <main className={`min-h-screen ${ctaPolicy.pageBottomSafeAreaClassName}`} style={surface.page}>
      <CrewHeader
        crew={crew}
        activePath={`/franchize/${resolvedSlug}/market/${bike_id}/buy`}
        groupLinks={items.map((candidate) => candidate.category)}
        items={items}
      />
      <SaleBikeLanding
        crew={crew}
        item={item}
        vsItem={vsItem}
        otherSaleBikes={otherSaleBikes}
        campaignStockLabel={
          resolvedSlug === "vip-bike" && bike_id === "sequence-zero"
            ? "2 красных экземпляра · зимнее предложение"
            : resolvedSlug === "vip-bike" && bike_id === "y-volt-surge-v"
              ? "1 белый экземпляр · зимнее предложение"
              : undefined
        }
      />
      <CrewFooter crew={crew} />
      {showFloatingCart && (
        <FranchizeFloatingCart
          slug={resolvedSlug}
          href={`/franchize/${resolvedSlug}/cart`}
          items={items}
          accentColor={crew.theme.isAuto ? "var(--franchize-accent-main)" : crew.theme.palette.accentMain}
          textColor={crew.theme.isAuto ? "var(--franchize-text-primary)" : crew.theme.palette.textPrimary}
          borderColor={crew.theme.isAuto ? "var(--franchize-border-soft)" : crew.theme.palette.borderSoft}
          theme={crew.theme}
          className={ctaPolicy.floatingCartClassName}
        />
      )}
    </main>
  );
}
