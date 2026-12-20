import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFranchizeBySlug } from "@/app/franchize/actions";
import { BikeCityLanding } from "@/app/franchize/[slug]/landing/BikeCityLanding";
import { resolveFranchizeSiteUrl } from "@/app/franchize/[slug]/metadata";

const canonical = `${resolveFranchizeSiteUrl()}/bike-city`;
const heroImage = "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/bike-city/hero.webp";

export const metadata: Metadata = {
  title: "Bike City — рок-бар на Большой Покровской | oneSitePls",
  description: "Рок-бар в центре Нижнего Новгорода. Афиша событий, музыка и связь с командой Bike City.",
  alternates: { canonical: "/bike-city" },
  openGraph: {
    type: "website",
    locale: "ru_RU",
    siteName: "Bike City",
    title: "Bike City — рок. Мото. Свои люди.",
    description: "Рок-бар на Большой Покровской в Нижнем Новгороде.",
    url: canonical,
    images: [{ url: heroImage, alt: "Концептуальный визуальный образ Bike City, не фотография реального заведения" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Bike City — рок. Мото. Свои люди.",
    description: "Рок-бар на Большой Покровской в Нижнем Новгороде.",
    images: [heroImage],
  },
};

export default async function BikeCityPage() {
  const { crew, items } = await getFranchizeBySlug("bike-city");
  if (!crew.isFound) notFound();
  return <BikeCityLanding crew={crew} items={items} />;
}
