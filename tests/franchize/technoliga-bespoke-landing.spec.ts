import {describe,expect,it} from "vitest";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname,join} from "node:path";
const here=dirname(fileURLToPath(import.meta.url));
const repo=join(here,"..","..");
const read=(p:string)=>readFileSync(join(repo,p),"utf8");
describe("Technoliga bespoke landing route",()=>{
 const bespoke=read("app/technoliga/TechnoligaLanding.tsx");
 const route=read("app/franchize/[slug]/landing/page.tsx");
 const alias=read("app/technoliga/page.tsx");
 const logo=read("public/images/technoliga/logo.svg");
 it("renders the authored landing on the franchise URL",()=>{
  expect(route).toContain('if(slug==="technoliga") return <TechnoligaLanding/>');
  expect(route).not.toContain('redirect("/technoliga")');
  expect(bespoke).not.toContain("CrewPublicLanding");
  expect(bespoke).toContain("Дайте двигателю");
  expect(bespoke).toContain('id="technology"');
 });
 it("keeps /technoliga as an alias to the authored landing",()=>{
  expect(alias).toContain('redirect("/franchize/technoliga/landing")');
 });
 it("uses a clean centered vector emblem",()=>{
  expect(logo).toContain('viewBox="0 0 256 256"');
  expect(logo).toContain('circle cx="128" cy="128" r="119"');
 });
});
