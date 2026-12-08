import type { Metadata } from "next";
import { buildFranchizeSectionMetadata } from "../metadata";
import { CrewPublicLanding } from "./CrewPublicLanding";
import TechnoligaLanding from "@/app/technoliga/TechnoligaLanding";
interface LandingPageProps { params: Promise<{slug:string}> }
export async function generateMetadata({params}:LandingPageProps):Promise<Metadata>{
 const {slug}=await params;
 if(slug==="technoliga") return {
  title:"Технолига — обработка двигателя и трансмиссии ГТМ | Нижний Новгород",
  description:"Официальный дилер ГТМ-технологии в Нижнем Новгороде. Обработка узлов трения двигателя и трансмиссии без разборки — после оценки применимости.",
  alternates:{canonical:"/franchize/technoliga/landing"},
  openGraph:{title:"Технолига — дайте двигателю новую жизнь",description:"Оценим применимость технологии к автомобилю и согласуем дальнейшие действия.",images:[{url:"/images/technoliga/gtm-hero.svg",alt:"Концептуальная иллюстрация двигателя и трансмиссии"}]}
 };
 return buildFranchizeSectionMetadata(slug,{
  sectionTitle:({crew})=>crew.publicLanding?.sections?.find(section=>section.type==="hero")?.title||crew.header.brandName,
  sectionDescription:({crew})=>crew.description||crew.header.tagline||"Публичная страница экипажа.",
  pathSuffix:"/landing",
  image:({crew})=>crew.publicLanding?.sections?.find(section=>section.type==="hero"&&section.enabled!==false)?.heroImage as string||crew.publicProfile?.image||crew.header.logoUrl||crew.logoUrl,
  imageAlt:({crew})=>crew.publicProfile?.name?String(crew.publicProfile.name)+" · "+crew.header.brandName:crew.header.brandName
 });
}
export default async function CrewPublicLandingPage({params}:LandingPageProps){
 const {slug}=await params;
 if(slug==="technoliga") return <TechnoligaLanding/>;
 return <CrewPublicLanding params={Promise.resolve({slug})}/>;
}
