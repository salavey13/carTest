import type { Metadata } from "next";
import TechnoligaLanding from "./TechnoligaLanding";
import { buildFranchizeSectionMetadata } from "../franchize/[slug]/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildFranchizeSectionMetadata("technoliga", {
    sectionTitle: () => "Технолига — обработка двигателя и трансмиссии ГТМ | Нижний Новгород",
    sectionDescription: () =>
      "Официальный дилер ГТМ-технологии в Нижнем Новгороде. Обработка узлов трения двигателя и трансмиссии без разборки — после оценки применимости.",
    pathSuffix: "",
    canonicalPath: "/technoliga",
    image: () => "/images/technoliga/gtm-hero.svg",
    imageAlt: () => "Концептуальная иллюстрация двигателя и трансмиссии",
  });
}

export default function TechnoligaPage() {
  return <TechnoligaLanding />;
}
