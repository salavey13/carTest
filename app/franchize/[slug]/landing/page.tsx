import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { buildFranchizeSectionMetadata } from "../metadata";
import { CrewPublicLanding } from "./CrewPublicLanding";

interface LandingPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: LandingPageProps): Promise<Metadata> {
  const { slug } = await params;
  return buildFranchizeSectionMetadata(slug, {
    sectionTitle: ({ crew }) => crew.publicLanding?.sections?.find((section) => section.type === "hero")?.title || crew.header.brandName,
    sectionDescription: ({ crew }) => crew.description || crew.header.tagline || `Публичная страница ${crew.header.brandName}.`,
    pathSuffix: "/landing",
    canonicalPath: slug === "technoliga" ? "/technoliga" : undefined,
    image: ({ crew }) => crew.publicLanding?.sections?.find((section) => section.type === "hero" && section.enabled !== false)?.heroImage as string || crew.publicProfile?.image || crew.header.logoUrl || crew.logoUrl,
    imageAlt: ({ crew }) => crew.publicLanding?.sections?.find((section) => section.type === "hero" && section.enabled !== false)?.heroImageAlt as string || (crew.publicProfile?.name ? `${crew.publicProfile.name} · ${crew.header.brandName}` : crew.header.brandName),
  });
}

export default async function CrewPublicLandingPage({ params }: LandingPageProps) {
  const { slug } = await params;
  if (slug === "technoliga") redirect("/technoliga");
  return <CrewPublicLanding params={Promise.resolve({ slug })} />;
}
