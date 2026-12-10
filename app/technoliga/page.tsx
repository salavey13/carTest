import type { Metadata } from "next";
import TechnoligaLanding from "./TechnoligaLanding";
import { buildFranchizeSectionMetadata } from "../franchize/[slug]/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildFranchizeSectionMetadata("technoliga", {
    sectionTitle: () => "Обработка двигателя и трансмиссии ГТМ",
    sectionDescription: () =>
      "ООО «Технолига» в Нижнем Новгороде: о трибологии, геотрибомодификаторах трения, оценке применимости к двигателю и трансмиссии и контроле результата.",
    pathSuffix: "",
    canonicalPath: "/technoliga",
    image: () => "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga/technoliga-hero-bg.webp",
    imageAlt: () => "Концептуальная иллюстрация двигателя и трансмиссии",
  });
}

export default function TechnoligaPage() {
  return <TechnoligaLanding />;
}
