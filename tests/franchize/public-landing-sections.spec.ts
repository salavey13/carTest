import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..", "..");
const read = (path: string) => readFileSync(join(repo, path), "utf8");

describe("public crew landing section registry", () => {
  const page = read("app/franchize/[slug]/landing/CrewPublicLanding.tsx");
  const headerMenu = read("app/franchize/modals/HeaderMenu.tsx");
  const footer = read("app/franchize/components/CrewFooter.tsx");
  const runtime = read("app/franchize/actions-runtime.ts");
  const css = read("app/globals.css");
  const motion = read("components/landings/CrewLandingMotion.tsx");
  const restBreak = read("components/landings/RestBreak.tsx");
  const metadata = read("app/franchize/[slug]/metadata.ts");
  const legacyRedirect = read("app/reels/legacy-redirect.ts");
  const reelsRoute = read("app/reels/page.tsx");
  const aiFactoryRoute = read("app/reels/ai-factory/page.tsx");
  const supabaseConfig = read("supabase/config.toml");

  it("renders the reusable editorial sections from explicitly configured public content", () => {
    for (const section of ["portfolio", "gallery", "faq", "partners", "reviews", "rest-break", "interlude"]) {
      expect(page).toContain(`case "${section}"`);
    }
    expect(page).toContain('publicSectionItems(section, ["items", "projects", "gallery"])');
    expect(page).toContain('publicSectionItems(section, ["items", "questions", "faq"])');
    expect(page).toContain('publicSectionItems(section, ["items", "reviews", "testimonials"])');
    expect(page).toContain('data-gallery-layout={projects.length >= 4 ? "editorial-bento" : "standard"}');
    expect(page).toContain('const featured = projects.length >= 4 && projectIndex === 0;');
    expect(page).toContain("sm:col-span-2 sm:min-h-[32rem] 2xl:min-h-[42rem]");
    expect(page).toContain("motion-reduce:transform-none");
  });

  it("supports local and trusted remote editorial imagery in story, process and capability sections", () => {
    expect(page).toContain("function publicLocalImage(section: LandingSection, keys: string[]): string");
    expect(page).toContain('publicLocalImage(section, ["image", "imageUrl", "src"])');
    expect(page).toContain("storyImageAlt");
    expect(page).toContain("processImageAlt");
    expect(page).toContain("capabilityImageAlt");
    expect(page).toContain("lg:grid-cols-[.62fr_1.1fr_.9fr]");
    expect(page).toContain("lg:grid-cols-[minmax(0,1fr)_minmax(18rem,.72fr)]");
    expect(page).toContain("object-contain p-3 transition duration-700 hover:scale-[1.035]");
  });

  it("deduplicates footer social links against footer columns and avoids new-tab tel links", () => {
    expect(footer).toContain("const uniqueColumns = columns.map");
    expect(footer).toContain("const footerColumnHrefs = new Set(");
    expect(footer).toContain("const uniqueSocialLinks = socialLinks.filter");
    expect(footer).toContain("footerColumnHrefs.has(href)");
    expect(footer).toContain('target: "_blank", rel: "noreferrer noopener"');
    expect(footer).not.toContain('target="_blank"\n                    rel="noreferrer"');
  });

  it("routes landing-only menu anchors from the catalogue to the public landing", () => {
    expect(headerMenu).toContain('document.getElementById(internalHref.slice(1))');
    expect(headerMenu).toContain('crew.publicLanding?.sections?.length');
    expect(headerMenu).toContain('crew.slug === "technoliga"');
    expect(headerMenu).toContain('`/franchize/${crew.slug}/landing`');
    expect(headerMenu).toContain('router.push(`${landingPath}${internalHref}`)');
  });

  it("does not turn absent section configuration into an explicitly empty configuration", () => {
    expect(runtime).toContain("sections: sections?.map");
    expect(page).toContain("const sections = configured");
    expect(page).toContain("DEFAULT_SECTIONS_BY_PROFILE[landingProfile]");
    expect(page).toContain('item.type === "bike" || item.type === "equipment" || item.pricePerDay > 0');
    expect(page).toContain('item.type === "metal_stuff" || item.type === "wb_item"');
    expect(page).toContain("item.saleAvailable && (item.salePrice ?? 0) > 0");
    const defaults = page.slice(page.indexOf("const DEFAULT_SECTIONS_BY_PROFILE"), page.indexOf("function sectionTitle"));
    expect(defaults).toContain("service: [");
    expect(defaults).toContain("rental: [");
    expect(defaults).toContain("retail: [");
    expect(defaults).not.toContain('type: "community"');
    expect(defaults).not.toContain('type: "child-crews"');
  });

  it("sanitizes public image and link destinations before rendering", () => {
    expect(page).toContain("safeCardHref(publicText(project, [\"image\", \"imageUrl\", \"src\"], 500))");
    expect(page).toContain("return safeCardHref(record.href ?? record.url ?? record.link)");
    expect(page).toContain("return normalizePublicLandingImageSrc(image)");
    expect(page).toContain("const heroVisual = normalizePublicLandingImageSrc(rawHeroVisual)");
    expect(page).toContain("const hasPartnerConfig = Array.isArray(section.items) || Array.isArray(section.partners)");
    expect(page).toContain("const partners = hasPartnerConfig ? configuredPartners");
    expect(page).toContain("group relative isolate overflow-hidden rounded-[2rem]");
    expect(page).toContain("hover:-translate-y-2");
    expect(page).toContain("const rawImage = safeCardHref(publicText(asPublicRecord(section), [\"src\", \"image\", \"imageUrl\"], 500))");
    // 2026-12-24 (PR #1430 codereview): main extended the hero fallback chain —
    // the sanitized publicText now falls back to the crew's configured
    // heroImageUrl before the "" terminator. Re-anchored to the actual line.
    expect(page).toContain('const rawHeroImage = safeCardHref(publicText(asPublicRecord(section), ["backgroundImage", "image", "imageUrl"], 500) || crew.publicLanding?.heroImageUrl || "")');
    expect(page).toContain("const heroImage = normalizePublicLandingImageSrc(rawHeroImage)");
    expect(page).toContain("backgroundImage");
    expect(page).toContain("const image = normalizePublicLandingImageSrc(rawImage)");
    expect(page).toContain("case \"rest-break\":");
    expect(page).toContain("linear-gradient(155deg, var(--franchize-bg-card)");
    expect(page).toContain("CAPABILITY /");
    expect(page).toContain('case "community":');
    expect(page).toContain('case "cta":');
    expect(page).toContain("Следующий шаг");
    expect(page).toContain("shadow-[0_28px_90px_rgba(0,0,0,0.10)]");
    expect(page).toContain("linear-gradient(125deg, var(--franchize-bg-card)");
    expect(page).toContain("<CrewLandingMotion />");
    expect(page).toContain("data-crew-landing-content");
    expect(page).toContain('crew.header.tagline || "Сообщество"');
    expect(motion).toContain("IntersectionObserver");
    expect(motion).toContain("prefers-reduced-motion");
    expect(restBreak).toContain("useReducedMotion");
    expect(restBreak).toContain("rgba(12, 8, 10, 0.82) 100%");
    expect(restBreak).toContain('color: "#FFFFFF"');
    expect(restBreak).toContain("rgba(255,255,255,0.86)");
    expect(restBreak).not.toContain("color-mix(in srgb, ${bg} 12%, transparent)");
    expect(css).toContain(".crew-public-landing.landing-motion-ready > div > section[data-landing-reveal]");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(page).toContain('const accent = "var(--franchize-accent-main, #7c3aed)"');
    expect(page).toContain('rounded-[2rem] border p-5 shadow-[0_24px_80px_rgba(0,0,0,0.08)]');
    expect(page).toContain('const visual = child.directorImage || child.logoUrl');
    expect(page).toContain('"Открыть факультет"');
    expect(css).toContain(".reels-page :is(h1, h2, h3, h4, h5, h6, .heading)");

  });

  it("does not repeat the crew name when the landing title already equals the brand name", () => {
    expect(metadata).toContain('sectionTitle.trim().toLocaleLowerCase("ru-RU") === crew.header.brandName.trim().toLocaleLowerCase("ru-RU")');
    expect(metadata).toContain('`${sectionTitle} | oneSitePls`');
    expect(metadata).toContain('`${sectionTitle} · ${crew.header.brandName} | oneSitePls`');
  });


  it("registers Technoliga as a crew with a service catalog and dedicated entry routes", () => {
    const seed = read("supabase/seeds/technoliga.sql");
    const hydration = read("docs/crewDocs/technoliga-hydration-2026-12-06.sql");
    const technoligaPage = read("app/technoliga/page.tsx");
    const landingRoute = read("app/franchize/[slug]/landing/page.tsx");
    const catalogPage = read("app/franchize/[slug]/page.tsx");
    const catalogUtils = read("app/franchize/lib/catalog-utils.ts");
    const aboutPage = read("app/franchize/[slug]/about/page.tsx");

    expect(seed).toContain('"variant":"cinematic"');
    expect(seed).toContain('"/images/technoliga/friction-surface-study.svg"');
    expect(seed).toContain('"backgroundImageAlt":"Техническая иллюстрация ГТМ-технологии для двигателя и трансмиссии"');
    expect(seed).toContain('"/images/technoliga/diagnostics-report.svg"');
    expect(seed).toContain("technoliga-svc-engine");
    expect(seed).toContain("technoliga-svc-transmission");
    expect(hydration).toContain("'service'");
    expect(hydration).toContain("'Стоимость после оценки'");
    expect(hydration).toContain("daily_price");
    expect(hydration).toContain("gtm-complex");
    expect(technoligaPage).toContain("TechnoligaLanding");
    expect(technoligaPage).toContain('canonicalPath: "/technoliga"');
    expect(technoligaPage).not.toContain("CrewPublicLanding");
    expect(page).toContain('data-landing-profile={landingProfile}');
    expect(page).toContain('max-w-[1680px]');
    expect(page).toContain('2xl:grid-cols-4');
    expect(page).toContain('xl:grid-cols-4');
    expect(landingRoute).toContain('pathSuffix: "/landing"');
    expect(landingRoute).toContain("return <CrewPublicLanding");
    expect(landingRoute).not.toContain("TechnoligaLanding");
    expect(landingRoute).not.toContain("redirect");
    expect(landingRoute).not.toContain("canonicalPath:");
    expect(page).toContain('const landingPath = `/franchize/${resolvedSlug}/landing`;');
    expect(page).toContain('href={`/franchize/${resolvedSlug}`}');
    expect(catalogPage).toContain("initialMode={firstNonEmptyCatalogMode(items)}");
    expect(catalogUtils).toContain('if (items.some(hasServicePrice)) return "service"');
    expect(aboutPage).toContain('const isServiceBusiness = serviceCount > 0');
    expect(aboutPage).toContain('Услуги в каталоге');
    expect(aboutPage).toContain('Показываем направления работы, порядок оценки и согласования');
    expect(aboutPage).not.toContain('От первой идеи поездки до возврата и повторной покупки');
    expect(hydration).not.toContain("/technoliga/app");
    expect(seed).not.toContain("/technoliga/app");
    expect(page).toContain("const sectionCtaHref = rawSectionCtaHref.startsWith");
    expect(page).toContain('publicText(asPublicRecord(section), ["buttonHref"], 500)');
  });

  it("keeps legacy Reels URLs safe until their crew data is available", () => {
    expect(supabaseConfig).toContain('sql_paths = ["./seed.sql", "./seeds/reels-league.sql", "./seeds/technoliga.sql"]');
    expect(legacyRedirect).toContain("getFranchizeBySlug(slug)");
    expect(legacyRedirect).toContain("result?.crew?.id");
    expect(legacyRedirect).toContain('redirect("/reels-orig")');
    expect(reelsRoute).toContain('redirectLegacyReelsRoute("reels-league")');
    expect(reelsRoute).toContain('dynamic = "force-dynamic"');
    expect(aiFactoryRoute).toContain('redirectLegacyReelsRoute("reels-ai-factory")');
    expect(aiFactoryRoute).toContain('dynamic = "force-dynamic"');
  });
});


describe("shared landing light-theme contrast safeguards", () => {
  it("keeps rest-break artwork and captions legible independent of crew theme", () => {
    const restBreak = read("components/landings/RestBreak.tsx");
    expect(restBreak).toContain("rgba(12, 8, 10, 0.82) 100%");
    expect(restBreak).toContain('color: "#FFFFFF"');
    expect(restBreak).toContain("rgba(255,255,255,0.86)");
    expect(restBreak).not.toContain("color-mix(in srgb, ${bg} 12%, transparent)");
  });

  it("strengthens process and capability secondary copy against primary text", () => {
    const landing = read("app/franchize/[slug]/landing/CrewPublicLanding.tsx");
    expect(landing.match(/color-mix\(in srgb, var\(--franchize-text-secondary\) 72%, var\(--franchize-text-primary\)\)/g)?.length).toBeGreaterThanOrEqual(2);
  });
});
