import type { Metadata } from "next";
import { buildFranchizeSectionMetadata } from "../metadata";
import { CrewPublicLanding } from "./CrewPublicLanding";

interface LandingPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: LandingPageProps): Promise<Metadata> {
  const { slug } = await params;
  return buildFranchizeSectionMetadata(slug, {
    sectionTitle: ({ crew }) =>
      slug === "bike-city"
        ? "Bike City — рок-бар на Большой Покровской"
        : crew.publicLanding?.sections?.find((section) => section.type === "hero" && section.enabled !== false)?.title ||
          crew.header.brandName,
    sectionDescription: ({ crew }) =>
      slug === "bike-city"
        ? "Рок-бар в центре Нижнего Новгорода. Афиша событий и связь с командой Bike City."
        : crew.description || crew.header.tagline || `Публичная страница ${crew.header.brandName}.`,
    pathSuffix: "/landing",
    image: ({ crew }) =>
      slug === "bike-city"
        ? "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/bike-city/hero.webp"
        : crew.publicLanding?.sections?.find((section) => section.type === "hero" && section.enabled !== false)?.heroImage as string ||
          crew.publicProfile?.image ||
          crew.header.logoUrl ||
          crew.logoUrl,
    imageAlt: ({ crew }) =>
      slug === "bike-city"
        ? "AI-концепт интерьера рок-бара с мотоциклом, не реальная фотография Bike City"
        : crew.publicLanding?.sections?.find((section) => section.type === "hero" && section.enabled !== false)?.heroImageAlt as string ||
          (crew.publicProfile?.name ? `${crew.publicProfile.name} · ${crew.header.brandName}` : crew.header.brandName),
  });
}

export default async function CrewPublicLandingPage({ params }: LandingPageProps) {
  const { slug } = await params;
  return <CrewPublicLanding params={Promise.resolve({ slug })} />;
}
