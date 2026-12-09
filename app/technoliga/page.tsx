import type { Metadata } from "next";
import TechnoligaLanding from "./TechnoligaLanding";
import { buildFranchizeSectionMetadata } from "../franchize/[slug]/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildFranchizeSectionMetadata("technoliga", {
    sectionTitle: () => "Обработка двигателя и трансмиссии ГТМ",
    sectionDescription: () =>
      "Официальный дилер ГТМ-технологии в Нижнем Новгороде. Обработка узлов трения двигателя и трансмиссии без разборки — после оценки применимости.",
    pathSuffix: "",
    canonicalPath: "/technoliga",
    image: () => "https://inmctohsodgdohamhzag.supabase.co/storage/v1/object/public/carpix/technoliga/technoliga-hero-bg.webp",
    imageAlt: () => "Концептуальная иллюстрация двигателя и трансмиссии",
  });
}

export default function TechnoligaPage() {
  return <TechnoligaLanding />;
}
