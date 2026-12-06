import { CrewPublicLanding } from "../franchize/[slug]/landing/CrewPublicLanding";
import { generateMetadata as generateCrewLandingMetadata } from "../franchize/[slug]/landing/page";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  return generateCrewLandingMetadata({ params: Promise.resolve({ slug: "technoliga" }) });
}

export default function TechnoligaPage() {
  return <CrewPublicLanding params={Promise.resolve({ slug: "technoliga" })} />;
}
