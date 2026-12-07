import type { Metadata } from "next";
import { CrewPublicLanding } from "../franchize/[slug]/landing/CrewPublicLanding";
import { buildFranchizeSectionMetadata } from "../franchize/[slug]/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildFranchizeSectionMetadata("technoliga", {
    sectionTitle: ({ crew }) => crew.publicLanding?.sections?.find((section) => section.type === "hero" && section.enabled !== false)?.title || crew.header.brandName,
    sectionDescription: ({ crew }) => crew.description || crew.header.tagline || `Публичная страница ${crew.header.brandName}.`,
    pathSuffix: "",
    canonicalPath: "/technoliga",
    image: ({ crew }) => crew.publicLanding?.sections?.find((section) => section.type === "hero" && section.enabled !== false)?.heroImage as string || crew.publicProfile?.image || crew.header.logoUrl || crew.logoUrl,
    imageAlt: ({ crew }) => crew.publicLanding?.sections?.find((section) => section.type === "hero" && section.enabled !== false)?.heroImageAlt as string || (crew.publicProfile?.name ? `${crew.publicProfile.name} · ${crew.header.brandName}` : crew.header.brandName),
  });
}

export default function TechnoligaPage() {
  return <CrewPublicLanding params={Promise.resolve({ slug: "technoliga" })} />;
}
