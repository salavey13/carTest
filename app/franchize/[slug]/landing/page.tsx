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
      crew.publicLanding?.sections?.find((section) => section.type === "hero" && section.enabled !== false)?.title ||
      crew.header.brandName,
    sectionDescription: ({ crew }) =>
      crew.publicLanding?.sections?.find((section) => section.type === "hero" && section.enabled !== false)?.subtitle as string ||
      crew.description || crew.header.tagline || `Публичная страница ${crew.header.brandName}.`,
    pathSuffix: "/landing",
    image: ({ crew }) => {
      const hero = crew.publicLanding?.sections?.find((section) => section.type === "hero" && section.enabled !== false);
      return (hero?.backgroundImage || hero?.image || hero?.imageUrl || hero?.heroImage || crew.publicLanding?.heroImageUrl ||
        crew.publicProfile?.image || crew.header.logoUrl || crew.logoUrl) as string;
    },
    imageAlt: ({ crew }) => {
      const hero = crew.publicLanding?.sections?.find((section) => section.type === "hero" && section.enabled !== false);
      return (hero?.backgroundImageAlt || hero?.imageAlt || hero?.heroImageAlt ||
        (crew.publicProfile?.name ? `${crew.publicProfile.name} · ${crew.header.brandName}` : crew.header.brandName)) as string;
    },
  });
}

export default async function CrewPublicLandingPage({ params }: LandingPageProps) {
  const { slug } = await params;
  return <CrewPublicLanding params={Promise.resolve({ slug })} />;
}
