import { CrewPublicLandingContent, generateMetadata } from "../franchize/[slug]/landing/page";

export { generateMetadata };

export default function TechnoligaPage() {
  return <CrewPublicLandingContent params={Promise.resolve({ slug: "technoliga" })} />;
}
