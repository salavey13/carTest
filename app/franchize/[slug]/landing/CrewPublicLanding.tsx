import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  type LucideIcon,
  Sparkles,
  Users,
} from "lucide-react";
import { notFound } from "next/navigation";
import { getFranchizeBySlug } from "../../actions";
import { CrewFooter } from "../../components/CrewFooter";
import { CrewHeader } from "../../components/CrewHeader";
import CrewLeadModal from "../../components/CrewLeadModal";
import { DisplayModeProvider } from "../../components/DisplayModeContext";
import { ThemeInitializer } from "../../components/ThemeInitializer";
import { crewPaletteWithCssVars } from "../../lib/theme";
import { safeCardHref } from "../../lib/catalog-cards-shared";
import { normalizePublicLandingImageSrc } from "../../lib/public-image-src";
import { resolveFranchizeSiteUrl, toAbsoluteFranchizeUrl } from "../metadata";
import { getPublicChildCrews, type PublicChildCrewCard } from "../../server-actions/public-landing";
import { RestBreak } from "@/components/landings/RestBreak";
import { CrewLandingMotion } from "@/components/landings/CrewLandingMotion";

interface LandingPageProps {
  params: Promise<{ slug: string }>;
}

type LandingSection = {
  type: string;
  enabled?: boolean;
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  limit?: number;
  variant?: string;
  [key: string]: unknown;
};

type PublicLandingCard = Record<string, unknown>;

function asPublicRecord(value: unknown): PublicLandingCard {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as PublicLandingCard
    : {};
}

function publicText(record: PublicLandingCard, keys: string[], maxLength = 600): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim().slice(0, maxLength);
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

function publicSectionItems(section: LandingSection, keys: string[]): PublicLandingCard[] {
  for (const key of keys) {
    const value = section[key];
    if (Array.isArray(value)) {
      return value.slice(0, 24).map(asPublicRecord).filter((item) => Object.keys(item).length > 0);
    }
  }
  return [];
}

function publicCardHref(record: PublicLandingCard): string {
  return safeCardHref(record.href ?? record.url ?? record.link);
}

function publicLocalImage(section: LandingSection, keys: string[]): string {
  const image = safeCardHref(publicText(asPublicRecord(section), keys, 500));
  return image.startsWith("/") && !image.startsWith("//") && !image.includes("..") ? image : "";
}

const DEFAULT_SECTIONS_BY_PROFILE: Record<string, LandingSection[]> = {
  service: [
    { type: "hero", enabled: true },
    { type: "story", enabled: true },
    { type: "capabilities", enabled: true },
    { type: "process", enabled: true },
    { type: "services", enabled: true, limit: 6 },
    { type: "faq", enabled: true },
    { type: "contacts", enabled: true },
    { type: "cta", enabled: true },
  ],
  rental: [
    { type: "hero", enabled: true },
    { type: "story", enabled: true },
    { type: "services", enabled: true, limit: 6 },
    { type: "process", enabled: true },
    { type: "capabilities", enabled: true },
    { type: "faq", enabled: true },
    { type: "contacts", enabled: true },
    { type: "cta", enabled: true },
  ],
  retail: [
    { type: "hero", enabled: true },
    { type: "story", enabled: true },
    { type: "services", enabled: true, limit: 8 },
    { type: "portfolio", enabled: true },
    { type: "faq", enabled: true },
    { type: "contacts", enabled: true },
    { type: "cta", enabled: true },
  ],
  hybrid: [
    { type: "hero", enabled: true },
    { type: "story", enabled: true },
    { type: "services", enabled: true, limit: 6 },
    { type: "process", enabled: true },
    { type: "capabilities", enabled: true },
    { type: "contacts", enabled: true },
    { type: "cta", enabled: true },
  ],
  general: [
    { type: "hero", enabled: true },
    { type: "story", enabled: true },
    { type: "services", enabled: true, limit: 6 },
    { type: "process", enabled: true },
    { type: "contacts", enabled: true },
    { type: "cta", enabled: true },
  ],
};

function sectionTitle(section: LandingSection, fallback: string) {
  return section.title?.trim() || fallback;
}

function PublicImage({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const normalizedSrc = normalizePublicLandingImageSrc(src);
  if (!normalizedSrc) return null;
  return (
    <Image
      src={normalizedSrc}
      alt={alt}
      width={1200}
      height={900}
      unoptimized
      className={className}
    />
  );
}

function SectionHeading({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  return (
    <div className="max-w-3xl">
      {eyebrow && <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--franchize-accent-main)]">{eyebrow}</p>}
      <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl" style={{ color: "var(--franchize-text-primary)" }}>{title}</h2>
      {subtitle && <p className="mt-3 text-sm leading-7 sm:text-base" style={{ color: "var(--franchize-text-secondary)" }}>{subtitle}</p>}
    </div>
  );
}

function resolvePublicTelegramHref(value: string, botUsername: string) {
  const raw = value.trim();
  const candidate = raw || botUsername.trim();
  if (!candidate) return "";
  if (/^https:\/\//i.test(candidate)) {
    try {
      const url = new URL(candidate);
      if (url.protocol === "https:" && ["t.me", "www.t.me", "telegram.me", "www.telegram.me"].includes(url.hostname.toLowerCase())) return url.toString();
    } catch { /* Invalid public contact URL. */ }
    return "";
  }
  const username = candidate.replace(/^@/, "");
  return /^[A-Za-z0-9_]{5,32}$/.test(username) ? `https://t.me/${username}` : "";
}

function PublicContactLink({ href, label, icon: Icon }: { href: string; label: string; icon: LucideIcon }) {
  if (!href) return null;
  const external = /^https?:\/\//i.test(href);
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
      className="inline-flex min-h-12 items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold transition hover:-translate-y-0.5"
      style={{ borderColor: "var(--franchize-border-soft)", background: "var(--franchize-bg-card)", color: "var(--franchize-text-primary)" }}
    >
      <Icon className="h-4 w-4 shrink-0" style={{ color: "var(--franchize-accent-main)" }} />
      {label}
      {external && <ArrowUpRight className="ml-auto h-4 w-4 opacity-50" />}
    </a>
  );
}

export async function CrewPublicLanding({ params }: LandingPageProps) {
  const { slug } = await params;
  const { crew, items } = await getFranchizeBySlug(slug);
  if (!crew.isFound) notFound();

  const resolvedSlug = crew.slug || slug;
  const surface = crewPaletteWithCssVars(crew.theme);
  const serviceCatalog = items.filter((item) => item.type === "service");
  const hasRentalItems = items.some((item) =>
    item.type === "bike" || item.type === "equipment" || item.pricePerDay > 0
  );
  const hasSaleItems = items.some((item) =>
    item.type === "metal_stuff" || item.type === "wb_item" ||
    (item.saleAvailable && (item.salePrice ?? 0) > 0)
  );
  const landingProfile = serviceCatalog.length === items.length && serviceCatalog.length > 0
    ? "service"
    : serviceCatalog.length > 0 || (hasSaleItems && hasRentalItems)
      ? "hybrid"
      : hasSaleItems
        ? "retail"
        : hasRentalItems
          ? "rental"
          : "general";
  const configured = crew.publicLanding?.sections;
  // An explicitly supplied empty/fully-disabled section list is intentional.
  // Defaults are selected by catalogue profile only for legacy crews without
  // an editorial section configuration.
  const sections = configured
    ? configured.filter((section) => section.enabled !== false)
    : DEFAULT_SECTIONS_BY_PROFILE[landingProfile] || DEFAULT_SECTIONS_BY_PROFILE.general;
  const hasSection = (type: string) => sections.some((section) => section.type === type);
  const getSection = (type: string): LandingSection => sections.find((section) => section.type === type) ?? { type };
  const featuredLimit = Math.max(1, Math.min(12, Number(getSection("services").limit) || 6));
  const services = (serviceCatalog.length ? serviceCatalog : items).slice(0, featuredLimit);
  const steps = crew.contentBlocks.aboutWorkSteps;
  const capabilities = crew.contentBlocks.aboutCapabilities;
  const profile = crew.publicProfile;
  const showLeaderInHero = !sections.some((section) => section.type === "director" || section.type === "president");
  const children: PublicChildCrewCard[] = (hasSection("child-crews") || hasSection("faculties")) && crew.hierarchy?.childrenEnabled
    ? await getPublicChildCrews(resolvedSlug)
    : [];
  // Keep decorative accents bound to the active CSS palette so auto-theme
  // crews switch their hero glow and CTA gradient together with the surfaces.
  const accent = "var(--franchize-accent-main, #7c3aed)";
  const accentSoft = "var(--franchize-accent-hover, var(--franchize-accent-main, #7c3aed))";
  const phoneRaw = crew.contacts.phone.trim();
  const phoneDigits = phoneRaw.replace(/\D/g, "");
  const phoneHref = phoneDigits.length >= 7 ? `tel:${phoneRaw.startsWith("+") ? "+" : ""}${phoneDigits}` : "";
  const telegramHref = resolvePublicTelegramHref(crew.contacts.telegram, crew.contacts.telegramBotUsername);
  const emailHref = crew.contacts.email ? `mailto:${crew.contacts.email}` : "";
  const ctaHref = safeCardHref(crew.cta.buttonHref);
  const ctaExternal = /^https:\/\//i.test(ctaHref);
  const siteUrl = resolveFranchizeSiteUrl();
  const landingPath = `/franchize/${resolvedSlug}/landing`;
  const canonical = `${siteUrl}${landingPath}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: crew.header.brandName,
    description: crew.description || crew.header.tagline,
    url: canonical,
    logo: toAbsoluteFranchizeUrl(siteUrl, crew.header.logoUrl || crew.logoUrl || "/icon0.svg"),
    ...(profile?.name ? { employee: { "@type": "Person", name: profile.name, jobTitle: profile.role || undefined, image: profile.image ? toAbsoluteFranchizeUrl(siteUrl, profile.image) : undefined } } : {}),
    ...(crew.contacts.phone ? { telephone: crew.contacts.phone } : {}),
    ...(crew.contacts.email ? { email: crew.contacts.email } : {}),
    ...(crew.contacts.address ? { address: crew.contacts.address } : {}),
  };

  return (
    <main
      className="crew-public-landing min-h-screen overflow-x-clip"
      data-landing-profile={landingProfile}
      style={surface.page}
    >
      <ThemeInitializer defaultTheme="dark" />
      <CrewLandingMotion />
      <DisplayModeProvider initialMode="service">
        <CrewHeader
          crew={crew}
          activePath={landingPath}
          groupLinks={items.map((item) => item.category)}
          items={items}
          showRail={false}
          keepVisibleOnScroll
        />
      </DisplayModeProvider>

      <div
        data-crew-landing-content
        className="mx-auto w-full max-w-[1680px] px-3 pb-8 pt-3 sm:px-6 sm:pb-12 sm:pt-6 lg:px-10 lg:pt-8 2xl:px-14 2xl:pb-20"
      >
        {sections.map((section, index) => {
          switch (section.type) {
            case "hero": {
              const rawHeroImage = safeCardHref(publicText(asPublicRecord(section), ["backgroundImage", "image", "imageUrl"], 500));
              const heroImage = rawHeroImage && rawHeroImage.startsWith("/") && !rawHeroImage.startsWith("//") && !rawHeroImage.includes("..") ? rawHeroImage : "";
              // Foreground hero art is separate from the atmospheric background.
              const rawHeroVisual = safeCardHref(publicText(asPublicRecord(section), ["heroImage", "visualImage", "foregroundImage"], 500));
              const heroVisual = rawHeroVisual && rawHeroVisual.startsWith("/") && !rawHeroVisual.startsWith("//") && !rawHeroVisual.includes("..") ? rawHeroVisual : "";
              const heroVisualAlt = publicText(asPublicRecord(section), ["heroImageAlt", "visualAlt"], 180) || crew.header.brandName;
              const heroBackgroundAlt = publicText(asPublicRecord(section), ["backgroundImageAlt", "imageAlt"], 180) || `${crew.header.brandName} — фоновая визуализация`;
              const rawHeroCtaHref = safeCardHref(publicText(asPublicRecord(section), ["primaryCtaHref"], 500));
              const heroCtaHref = rawHeroCtaHref.startsWith("/") && !rawHeroCtaHref.startsWith("//") && !rawHeroCtaHref.includes("..") ? rawHeroCtaHref : "";
              const cinematicHero = section.variant === "cinematic" || Boolean(heroImage && heroVisual);
              return (
                <section key={`hero-${index}`} className={`group relative isolate min-w-0 overflow-hidden border px-4 py-10 shadow-[0_24px_90px_rgba(0,0,0,0.10)] sm:px-8 sm:py-14 lg:px-12 lg:py-16 2xl:px-16 2xl:py-24 ${cinematicHero ? "mx-[calc(50%-50vw)] min-h-[min(88svh,920px)] rounded-none border-x-0 border-y sm:flex sm:items-center sm:py-20 lg:py-24" : "rounded-[1.5rem] sm:rounded-[2rem]"}`} style={{ borderColor: "var(--franchize-border-soft)", background: "linear-gradient(135deg, var(--franchize-bg-card) 0%, color-mix(in srgb, var(--franchize-bg-card) 88%, var(--franchize-accent-main)) 58%, var(--franchize-bg-base) 100%)" }}>
                  {heroImage && <>
                    <PublicImage src={heroImage} alt={heroBackgroundAlt} className={`absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.02] ${cinematicHero ? "opacity-55" : "opacity-30"}`} />
                    <div className="pointer-events-none absolute inset-0" style={{ background: cinematicHero ? "linear-gradient(90deg, var(--franchize-bg-base) 0%, color-mix(in srgb, var(--franchize-bg-base) 82%, transparent) 45%, color-mix(in srgb, var(--franchize-bg-base) 26%, transparent) 100%), linear-gradient(0deg, var(--franchize-bg-base), transparent 42%)" : "linear-gradient(90deg, var(--franchize-bg-card) 0%, color-mix(in srgb, var(--franchize-bg-card) 90%, transparent) 48%, color-mix(in srgb, var(--franchize-bg-base) 52%, transparent) 100%)" }} />
                  </>}
                  <div className="pointer-events-none absolute inset-0 opacity-[0.22]" style={{ backgroundImage: "linear-gradient(to right, var(--franchize-border-soft) 1px, transparent 1px), linear-gradient(to bottom, var(--franchize-border-soft) 1px, transparent 1px)", backgroundSize: "42px 42px", maskImage: "linear-gradient(115deg, black, transparent 78%)" }} />
                  <div className="pointer-events-none absolute -right-24 -top-28 h-96 w-96 rounded-full opacity-25 blur-[90px] transition duration-700 group-hover:opacity-40" style={{ background: accent }} />
                  <div className="pointer-events-none absolute -bottom-36 left-[28%] h-80 w-80 rounded-full opacity-15 blur-[90px]" style={{ background: accentSoft }} />
                  <div className="pointer-events-none absolute inset-x-10 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }} />
                  <div className="relative z-10 grid min-w-0 items-center gap-7 sm:gap-10 xl:grid-cols-[minmax(0,1.08fr)_minmax(24rem,.92fr)] 2xl:gap-16">
                    <div>
                      <p className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.2em] shadow-sm backdrop-blur-md" style={{ borderColor: "var(--franchize-border-soft)", color: "var(--franchize-accent-main)", background: "color-mix(in srgb, var(--franchize-bg-base) 72%, transparent)" }}>
                        <Sparkles className="h-3.5 w-3.5" /> {section.eyebrow || crew.header.tagline || "Знакомьтесь"}
                      </p>
                      <h1 className="mt-6 max-w-4xl break-words text-[clamp(2.35rem,5.2vw,5.75rem)] font-black leading-[0.98] tracking-[-0.045em] sm:mt-7" style={{ color: "var(--franchize-text-primary)", textWrap: "balance" }}>
                        {section.title || crew.header.brandName || crew.name}
                      </h1>
                      <p className="mt-6 max-w-2xl text-base leading-8 sm:text-lg" style={{ color: "var(--franchize-text-secondary)", textWrap: "pretty" }}>
                        {section.subtitle || crew.description || crew.header.tagline}
                      </p>
                      <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                        {heroCtaHref ? (
                          <Link href={heroCtaHref} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4" style={{ background: `linear-gradient(110deg, ${accent}, ${accentSoft})` }}>
                            {section.primaryCtaLabel || "Продолжить"} <ArrowRight className="h-4 w-4" />
                          </Link>
                        ) : (
                          <button data-lead-modal-open type="button" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4" style={{ background: `linear-gradient(110deg, ${accent}, ${accentSoft})` }}>
                            {section.primaryCtaLabel || "Оставить заявку"} <ArrowRight className="h-4 w-4" />
                          </button>
                        )}
                        {items.length > 0 && <Link href={`/franchize/${resolvedSlug}`} className="inline-flex min-h-12 items-center justify-center rounded-2xl border px-6 py-3 text-sm font-bold transition hover:-translate-y-0.5" style={{ borderColor: "var(--franchize-border-soft)", color: "var(--franchize-text-primary)" }}>Все услуги</Link>}
                      </div>
                    </div>
                    {heroVisual ? (
                      <div className="relative mx-auto flex min-h-[15rem] w-full max-w-[42rem] min-w-0 items-center justify-center sm:min-h-[22rem] 2xl:min-h-[30rem]">
                        <div className="pointer-events-none absolute inset-[9%] rounded-full border opacity-35" style={{ borderColor: "var(--franchize-accent-main)", transform: "rotate(-14deg) scaleY(.72)" }} />
                        <div className="pointer-events-none absolute inset-[17%] rounded-full opacity-25 blur-3xl" style={{ background: accent }} />
                        <div className="relative z-10 aspect-[5/4] w-full overflow-hidden rounded-[2rem] border shadow-[0_35px_100px_rgba(0,0,0,0.32)]" style={{ borderColor: "color-mix(in srgb, var(--franchize-accent-main) 48%, var(--franchize-border-soft))", background: "radial-gradient(circle at 50% 42%, color-mix(in srgb, var(--franchize-accent-main) 20%, var(--franchize-bg-card)), var(--franchize-bg-base) 72%)" }}>
                          <PublicImage src={heroVisual} alt={heroVisualAlt} className="h-full w-full object-contain p-3 transition duration-700 group-hover:scale-[1.035] sm:p-5" />
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/10 via-transparent to-white/10" />
                          <div className="pointer-events-none absolute inset-x-8 top-0 h-px" style={{ background: "linear-gradient(90deg, transparent, var(--franchize-accent-main), transparent)" }} />
                        </div>
                        <span className="absolute bottom-[3%] right-[1%] z-20 rounded-full border px-4 py-2 text-[10px] font-black uppercase tracking-[0.18em] shadow-xl backdrop-blur-xl" style={{ borderColor: "var(--franchize-border-soft)", color: "var(--franchize-text-primary)", background: "color-mix(in srgb, var(--franchize-bg-card) 88%, transparent)" }}>TECHNOLOGY · {crew.header.brandName}</span>
                      </div>
                    ) : profile?.image && showLeaderInHero ? (
                      <div className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-[1.7rem] border shadow-2xl" style={{ borderColor: "var(--franchize-border-soft)" }}>
                        <PublicImage src={profile.image} alt={profile.name || crew.header.brandName} className="h-full w-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                        {profile.name && <div className="absolute inset-x-0 bottom-0 p-5 text-white"><p className="text-xs font-bold uppercase tracking-widest text-white/70">{profile.role || "Команда"}</p><p className="mt-2 text-2xl font-black">{profile.name}</p></div>}
                      </div>
                    ) : crew.header.logoUrl ? (
                      <div className="relative mx-auto flex aspect-square w-full max-w-[25rem] items-center justify-center">
                        <div className="absolute inset-[8%] rounded-full border opacity-50" style={{ borderColor: "var(--franchize-accent-main)" }} />
                        <div className="absolute inset-0 rounded-full opacity-20 blur-3xl" style={{ background: accent }} />
                        <div className="relative flex h-[78%] w-[78%] items-center justify-center overflow-hidden rounded-[2.5rem] border p-10 shadow-[0_24px_80px_rgba(0,0,0,0.18)] backdrop-blur-xl" style={{ borderColor: "var(--franchize-border-soft)", background: "color-mix(in srgb, var(--franchize-bg-base) 72%, transparent)" }}>
                          <PublicImage src={crew.header.logoUrl} alt={crew.header.brandName} className="max-h-full w-full object-contain drop-shadow-2xl" />
                        </div>
                        <span className="absolute bottom-[2%] right-[2%] rounded-full border px-4 py-2 text-[10px] font-black uppercase tracking-[0.22em] backdrop-blur-xl" style={{ borderColor: "var(--franchize-border-soft)", color: "var(--franchize-text-secondary)", background: "var(--franchize-bg-card)" }}>CREW · {crew.header.tagline || "Сообщество"}</span>
                      </div>
                    ) : null}
                  </div>
                </section>
              );
            }
            case "rest-break":
            case "interlude": {
              const image = safeCardHref(publicText(asPublicRecord(section), ["src", "image", "imageUrl"], 500));
              // Rest-break media is intentionally local-only: no arbitrary remote image hosts.
              if (!image || !image.startsWith("/") || image.startsWith("//") || image.includes("..")) return null;
              return (
                <RestBreak
                  key={`rest-break-${index}`}
                  src={image}
                  kicker={section.eyebrow || crew.header.brandName}
                  title={section.title || "История продолжается"}
                  accentWord={publicText(asPublicRecord(section), ["accentWord"], 80) || undefined}
                  note={section.subtitle}
                  bg="var(--franchize-bg-base, #ffffff)"
                  accent="var(--franchize-accent-main, #7c3aed)"
                  textPrimary="var(--franchize-text-primary, #171717)"
                  textSecondary={resolvedSlug === "reels-league" ? "#FFF8FF" : "var(--franchize-text-secondary, #525252)"}
                  imageOpacity={Number(section.opacity) > 0 && Number(section.opacity) <= 1 ? Number(section.opacity) : 0.88}
                  className="mx-[calc(50%-50vw)] my-8 min-h-[100svh] rounded-none border-x-0 border-y shadow-none sm:my-12"
                />
              );
            }
            case "story":
            case "about": {
              if (!crew.description && !section.subtitle) return null;
              const storyImage = publicLocalImage(section, ["image", "imageUrl", "src"]);
              const storyImageAlt = publicText(asPublicRecord(section), ["imageAlt", "alt"], 180) || `${crew.header.brandName} — визуальный образ компании`;
              return (
                <section key={`story-${index}`} id="technology" className="py-10 sm:py-16">
                  <div className="relative isolate overflow-hidden rounded-[2rem] border px-6 py-8 shadow-[0_24px_80px_rgba(0,0,0,0.07)] sm:px-10 sm:py-12 lg:px-14" style={{ borderColor: "var(--franchize-border-soft)", background: "linear-gradient(125deg, var(--franchize-bg-card), color-mix(in srgb, var(--franchize-bg-card) 82%, var(--franchize-accent-main)))" }}>
                    <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full opacity-15 blur-[90px]" style={{ background: accent }} />
                    <div className="pointer-events-none absolute inset-y-8 left-0 w-1 rounded-r-full" style={{ background: `linear-gradient(180deg, transparent, ${accent}, transparent)` }} />
                    <div className={`relative grid min-w-0 items-center gap-8 lg:gap-10 ${storyImage ? "lg:grid-cols-[.62fr_1.1fr_.9fr]" : "lg:grid-cols-[.72fr_1.28fr]"}`}>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-[0.24em]" style={{ color: "var(--franchize-accent-main)" }}>{section.eyebrow || "О команде"} <span className="opacity-50">/ 01</span></p>
                        <p className="mt-5 max-w-sm text-3xl font-black leading-[1.02] tracking-[-0.045em] sm:text-4xl" style={{ color: "var(--franchize-text-primary)", textWrap: "balance" }}>{crew.header.brandName}</p>
                        <div className="mt-6 flex items-center gap-3">
                          <span className="h-px w-10" style={{ background: accent }} />
                          <span className="text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: "var(--franchize-text-secondary)" }}>{crew.header.tagline || "Сообщество"}</span>
                        </div>
                      </div>
                      <div className="max-w-3xl">
                        <h2 className="text-2xl font-black tracking-[-0.035em] sm:text-3xl lg:text-4xl" style={{ color: "var(--franchize-text-primary)", textWrap: "balance" }}>{sectionTitle(section, "Здесь начинается наша история")}</h2>
                        <p className="mt-5 whitespace-pre-line text-base leading-8 sm:text-lg" style={{ color: "var(--franchize-text-secondary)", textWrap: "pretty" }}>{section.subtitle || crew.description}</p>
                      </div>
                      {storyImage && (
                        <div className="relative mx-auto aspect-[4/3] w-full max-w-xl overflow-hidden rounded-[1.5rem] border shadow-[0_24px_70px_rgba(0,0,0,0.18)]" style={{ borderColor: "var(--franchize-border-soft)", background: "var(--franchize-bg-base)" }}>
                          <PublicImage src={storyImage} alt={storyImageAlt} className="h-full w-full object-contain p-3 transition duration-700 hover:scale-[1.035] sm:p-5" />
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-transparent to-white/[0.08]" />
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              );
            }
            case "director":
            case "president":
              if (!profile?.name) return null;
              return (
                <section key={`leader-${index}`} className="relative isolate grid items-center gap-8 overflow-hidden rounded-[2rem] border p-5 shadow-[0_24px_80px_rgba(0,0,0,0.08)] sm:p-8 md:grid-cols-[.72fr_1.28fr]" style={{ borderColor: "var(--franchize-border-soft)", background: "linear-gradient(135deg, var(--franchize-bg-card), color-mix(in srgb, var(--franchize-bg-card) 82%, var(--franchize-accent-main)))" }}>
                  <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full opacity-15 blur-[80px]" style={{ background: accent }} />
                  {profile.image ? (
                    <div className="relative mx-auto w-full max-w-sm">
                      <div className="absolute -inset-3 rounded-[2rem] opacity-20 blur-2xl" style={{ background: accent }} />
                      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.6rem] border shadow-2xl" style={{ borderColor: "var(--franchize-border-soft)" }}>
                        <PublicImage src={profile.image} alt={profile.name} className="h-full w-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
                      </div>
                    </div>
                  ) : (
                    <div className="relative mx-auto flex aspect-square w-full max-w-xs items-center justify-center overflow-hidden rounded-[1.6rem] border" style={{ borderColor: "var(--franchize-border-soft)", background: "color-mix(in srgb, var(--franchize-accent-main) 12%, var(--franchize-bg-base))" }}>
                      <Users className="h-20 w-20" style={{ color: "var(--franchize-accent-main)" }} />
                    </div>
                  )}
                  <div className="relative z-10 py-2">
                    <p className="inline-flex rounded-full border px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em]" style={{ borderColor: "var(--franchize-border-soft)", color: "var(--franchize-accent-main)" }}>{profile.role || "Руководитель"}</p>
                    <h2 className="mt-5 text-3xl font-black tracking-[-0.04em] sm:text-4xl lg:text-5xl" style={{ color: "var(--franchize-text-primary)", textWrap: "balance" }}>{sectionTitle(section, profile.name)}</h2>
                    {profile.bio || section.subtitle ? <p className="mt-5 max-w-2xl text-base leading-8" style={{ color: "var(--franchize-text-secondary)" }}>{profile.bio || section.subtitle}</p> : null}
                    <div className="mt-7 h-px w-24" style={{ background: "linear-gradient(90deg, var(--franchize-accent-main), transparent)" }} />
                    <p className="mt-4 text-xs font-bold uppercase tracking-[0.18em]" style={{ color: "var(--franchize-text-secondary)" }}>{crew.header.brandName}</p>
                  </div>
                </section>
              );
            case "services":
            case "catalog":
              if (!services.length) return null;
              return (
                <section key={`services-${index}`} id="services" className="py-14 sm:py-20">
                  <div className="flex flex-wrap items-end justify-between gap-4"><SectionHeading eyebrow={section.eyebrow || "Выбери направление"} title={sectionTitle(section, "Услуги и форматы")} subtitle={section.subtitle} /><Link href={`/franchize/${resolvedSlug}`} className="inline-flex items-center gap-2 text-sm font-bold" style={{ color: "var(--franchize-accent-main)" }}>Все услуги <ArrowRight className="h-4 w-4" /></Link></div>
                  <div className="mt-8 grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                    {services.map((item) => (
                      <Link key={item.id} href={`/franchize/${resolvedSlug}`} className="group relative block h-full overflow-hidden rounded-[1.65rem] border transition duration-500 hover:-translate-y-2 hover:shadow-[0_24px_60px_rgba(0,0,0,0.16)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4" style={{ borderColor: "var(--franchize-border-soft)", background: "linear-gradient(155deg, var(--franchize-bg-card), var(--franchize-bg-base))" }}>
                        <div className="relative aspect-[16/10] overflow-hidden" style={{ background: "color-mix(in srgb, var(--franchize-accent-main) 9%, var(--franchize-bg-base))" }}>
                          {item.imageUrl ? <PublicImage src={item.imageUrl} alt={item.title} className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.06]" /> : <div className="flex h-full items-center justify-center"><Sparkles className="h-12 w-12" style={{ color: "var(--franchize-accent-main)" }} /></div>}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-70" />
                          <span className="absolute left-4 top-4 rounded-full border border-white/20 bg-black/35 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-white backdrop-blur-md">{item.category || "Направление"}</span>
                          <span className="absolute bottom-4 right-4 flex h-10 w-10 translate-y-2 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white opacity-0 backdrop-blur-md transition duration-300 group-hover:translate-y-0 group-hover:opacity-100"><ArrowUpRight className="h-5 w-5" /></span>
                        </div>
                        <div className="flex min-h-[235px] flex-col p-5 sm:p-6">
                          <h3 className="text-lg font-bold tracking-tight sm:text-xl" style={{ color: "var(--franchize-text-primary)" }}>{item.title}</h3>
                          {item.description && <p className="mt-3 line-clamp-3 flex-1 text-sm leading-6" style={{ color: "var(--franchize-text-secondary)" }}>{item.description}</p>}
                          <div className="mt-5 flex items-center justify-between gap-3 border-t pt-4" style={{ borderColor: "var(--franchize-border-soft)" }}>
                            <span className="text-xs font-bold" style={{ color: "var(--franchize-accent-main)" }}>{item.rentPriceLabel && item.rentPriceLabel !== "—" ? item.rentPriceLabel : item.pricePerDay > 0 ? `${item.pricePerDay.toLocaleString("ru-RU")} ₽` : "Уточнить условия"}</span>
                            <span className="inline-flex items-center gap-1 text-xs font-bold" style={{ color: "var(--franchize-text-primary)" }}>Открыть <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" /></span>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              );
            case "process": {
              if (!steps.length) return null;
              const processImage = publicLocalImage(section, ["image", "imageUrl", "src"]);
              const processImageAlt = publicText(asPublicRecord(section), ["imageAlt", "alt"], 180) || `${crew.header.brandName} — этапы работы`;
              return (
                <section key={`process-${index}`} id="process" className="py-10 sm:py-16">
                  <div className={`grid min-w-0 items-center gap-7 ${processImage ? "lg:grid-cols-[minmax(0,1fr)_minmax(18rem,.72fr)] lg:gap-12" : ""}`}>
                    <SectionHeading eyebrow={section.eyebrow || "Понятный путь"} title={sectionTitle(section, "Как всё устроено")} subtitle={section.subtitle} />
                    {processImage && (
                      <div className="relative mx-auto aspect-[16/9] w-full max-w-2xl overflow-hidden rounded-[1.7rem] border shadow-[0_24px_65px_rgba(0,0,0,0.14)]" style={{ borderColor: "var(--franchize-border-soft)", background: "var(--franchize-bg-card)" }}>
                        <PublicImage src={processImage} alt={processImageAlt} className="h-full w-full object-contain p-3 transition duration-700 hover:scale-[1.035] sm:p-5" />
                      </div>
                    )}
                  </div>
                  <div className="relative mt-8 grid min-w-0 gap-3 sm:mt-9 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="pointer-events-none absolute left-8 right-8 top-7 hidden h-px xl:block" style={{ background: "linear-gradient(90deg, var(--franchize-accent-main), var(--franchize-border-soft) 72%, transparent)" }} />
                    {steps.map((step, stepIndex) => (
                      <article key={`${step.title}-${stepIndex}`} className="group relative isolate overflow-hidden rounded-[1.6rem] border p-6 transition duration-500 hover:-translate-y-1 hover:shadow-[0_22px_55px_rgba(0,0,0,0.10)] sm:p-7" style={{ borderColor: "var(--franchize-border-soft)", background: "linear-gradient(155deg, var(--franchize-bg-card), color-mix(in srgb, var(--franchize-bg-base) 82%, var(--franchize-accent-main)))" }}>
                        <div className="absolute inset-x-0 top-0 h-1 opacity-70 transition group-hover:opacity-100" style={{ background: `linear-gradient(90deg, ${accent}, transparent)` }} />
                        <span className="absolute -right-1 -top-4 text-7xl font-black tracking-[-0.08em] opacity-[0.07]" style={{ color: "var(--franchize-accent-main)" }}>0{stepIndex + 1}</span>
                        <span className="relative grid h-11 w-11 place-items-center rounded-2xl border text-sm font-black shadow-sm" style={{ borderColor: "var(--franchize-border-soft)", color: "var(--franchize-accent-main)", background: "var(--franchize-bg-base)" }}>0{stepIndex + 1}</span>
                        <h3 className="relative mt-7 text-lg font-extrabold tracking-tight" style={{ color: "var(--franchize-text-primary)" }}>{step.title}</h3>
                        <p className="relative mt-3 text-sm leading-7" style={{ color: "color-mix(in srgb, var(--franchize-text-secondary) 72%, var(--franchize-text-primary))" }}>{step.text}</p>
                      </article>
                    ))}
                  </div>
                </section>
              );
            }
            case "capabilities": {
              if (!capabilities.length) return null;
              const capabilityImage = publicLocalImage(section, ["image", "imageUrl", "src"]);
              const capabilityImageAlt = publicText(asPublicRecord(section), ["imageAlt", "alt"], 180) || `${crew.header.brandName} — направления работы`;
              return (
                <section key={`capabilities-${index}`} id="capabilities" className="py-10 sm:py-16">
                  <div className={`grid min-w-0 items-center gap-7 ${capabilityImage ? "lg:grid-cols-[minmax(0,1fr)_minmax(18rem,.72fr)] lg:gap-12" : ""}`}>
                    <SectionHeading eyebrow={section.eyebrow || "Что мы умеем"} title={sectionTitle(section, "Возможности команды")} subtitle={section.subtitle} />
                    {capabilityImage && (
                      <div className="relative mx-auto aspect-[16/9] w-full max-w-2xl overflow-hidden rounded-[1.7rem] border shadow-[0_24px_65px_rgba(0,0,0,0.14)]" style={{ borderColor: "var(--franchize-border-soft)", background: "var(--franchize-bg-card)" }}>
                        <PublicImage src={capabilityImage} alt={capabilityImageAlt} className="h-full w-full object-contain p-3 transition duration-700 hover:scale-[1.035] sm:p-5" />
                      </div>
                    )}
                  </div>
                  <div className="mt-8 grid min-w-0 gap-3 sm:mt-9 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                    {capabilities.map((item, capabilityIndex) => (
                      <article key={`${item.title}-${capabilityIndex}`} className="group relative isolate overflow-hidden rounded-[1.6rem] border p-6 transition duration-500 hover:-translate-y-1 hover:shadow-[0_22px_55px_rgba(0,0,0,0.10)] sm:p-7" style={{ borderColor: "var(--franchize-border-soft)", background: "linear-gradient(145deg, var(--franchize-bg-card), color-mix(in srgb, var(--franchize-bg-card) 86%, var(--franchize-accent-main)))" }}>
                        <div className="pointer-events-none absolute -right-12 -top-14 h-36 w-36 rounded-full opacity-0 blur-3xl transition duration-500 group-hover:opacity-25" style={{ background: accent }} />
                        <div className="relative flex items-center justify-between gap-3">
                          <span className="grid h-11 w-11 place-items-center rounded-2xl" style={{ color: "var(--franchize-accent-main)", background: "color-mix(in srgb, var(--franchize-accent-main) 12%, var(--franchize-bg-base))" }}><CheckCircle2 className="h-5 w-5" /></span>
                          <span className="text-[10px] font-black tracking-[0.2em] opacity-35" style={{ color: "var(--franchize-text-secondary)" }}>CAPABILITY / {String(capabilityIndex + 1).padStart(2,"0")}</span>
                        </div>
                        <h3 className="relative mt-7 text-lg font-extrabold tracking-tight" style={{ color: "var(--franchize-text-primary)" }}>{item.title}</h3>
                        <p className="relative mt-3 text-sm leading-7" style={{ color: "color-mix(in srgb, var(--franchize-text-secondary) 72%, var(--franchize-text-primary))" }}>{item.text}</p>
                      </article>
                    ))}
                  </div>
                </section>
              );
            }
            case "child-crews":
            case "faculties":
              if (!children.length) return null;
              return (
                <section key={`children-${index}`} id="faculties" className="py-14 sm:py-20">
                  <SectionHeading eyebrow={section.eyebrow || "Найди своё направление"} title={sectionTitle(section, "Наши факультеты")} subtitle={section.subtitle || "У каждого направления — своя тема и руководитель. Вместе мы остаёмся частью одной команды."} />
                  <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {children.map((child: PublicChildCrewCard, childIndex) => {
                      const visual = child.directorImage || child.logoUrl;
                      const card = (
                        <div className="group relative h-full overflow-hidden rounded-[1.7rem] border transition duration-500 hover:-translate-y-2 hover:shadow-[0_24px_60px_rgba(0,0,0,0.14)]" style={{ borderColor: "var(--franchize-border-soft)", background: "linear-gradient(155deg, var(--franchize-bg-card), var(--franchize-bg-base))" }}>
                          <div className="absolute inset-x-0 top-0 h-1" style={{ background: "linear-gradient(90deg, var(--franchize-accent-main), transparent)" }} />
                          <div className="relative aspect-[16/9] overflow-hidden" style={{ background: "radial-gradient(circle at 70% 30%, color-mix(in srgb, var(--franchize-accent-main) 28%, transparent), transparent 55%), color-mix(in srgb, var(--franchize-accent-main) 7%, var(--franchize-bg-base))" }}>
                            {visual ? (
                              <PublicImage src={visual} alt={child.directorImage ? child.directorName || child.name : child.name} className={child.directorImage ? "h-full w-full object-cover transition duration-700 group-hover:scale-105" : "h-full w-full object-contain p-10 transition duration-700 group-hover:scale-105"} />
                            ) : (
                              <div className="flex h-full items-center justify-center"><span className="text-6xl font-black tracking-[-0.08em]" style={{ color: "var(--franchize-accent-main)", opacity: 0.65 }}>{String(childIndex + 1).padStart(2, "0")}</span></div>
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                            <span className="absolute right-4 top-4 rounded-full border border-white/20 bg-black/35 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-white backdrop-blur-md">{child.status === "planned" ? "Скоро" : "Факультет лиги"}</span>
                          </div>
                          <div className="p-5 sm:p-6">
                            {child.directorName && <p className="text-[10px] font-extrabold uppercase tracking-[0.18em]" style={{ color: "var(--franchize-accent-main)" }}>{child.directorRole || "Руководитель"} · {child.directorName}</p>}
                            <h3 className="mt-2 text-xl font-black tracking-tight" style={{ color: "var(--franchize-text-primary)" }}>{child.name}</h3>
                            {child.description && <p className="mt-3 text-sm leading-6" style={{ color: "var(--franchize-text-secondary)" }}>{child.description}</p>}
                            <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold" style={{ color: "var(--franchize-accent-main)" }}>
                              {child.status === "planned" ? "Скоро в лиге" : "Открыть факультет"}
                              {child.status === "active" && <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />}
                            </span>
                          </div>
                        </div>
                      );
                      return child.href
                        ? <Link key={child.id} href={child.href}>{card}</Link>
                        : <article key={child.id}>{card}</article>;
                    })}
                  </div>
                </section>
              );
            case "portfolio":
            case "gallery": {
              const projects = publicSectionItems(section, ["items", "projects", "gallery"]);
              if (!projects.length) return null;
              return (
                <section key={`portfolio-${index}`} id="portfolio" className="py-14 sm:py-20">
                  <SectionHeading eyebrow={section.eyebrow || "Примеры работ"} title={sectionTitle(section, "Портфолио")} subtitle={section.subtitle} />
                  <div
                    className="mt-7 grid min-w-0 gap-4 sm:mt-9 sm:grid-cols-2 2xl:grid-cols-3"
                    data-gallery-layout={projects.length >= 4 ? "editorial-bento" : "standard"}
                  >
                    {projects.map((project, projectIndex) => {
                      const title = publicText(project, ["title", "name"], 140);
                      const description = publicText(project, ["description", "text", "summary"], 500);
                      const image = safeCardHref(publicText(project, ["image", "imageUrl", "src"], 500));
                      const href = publicCardHref(project);
                      if (!title && !image) return null;
                      const featured = projects.length >= 4 && projectIndex === 0;
                      const card = (
                        <article className={`group relative isolate h-full min-h-[22rem] overflow-hidden rounded-[1.8rem] border shadow-[0_24px_70px_rgba(0,0,0,0.12)] transition duration-500 hover:-translate-y-1 hover:shadow-[0_32px_90px_rgba(0,0,0,0.2)] motion-reduce:transform-none ${featured ? "sm:col-span-2 sm:min-h-[32rem] 2xl:min-h-[42rem]" : ""}`} style={{ borderColor: "var(--franchize-border-soft)", background: "linear-gradient(145deg, var(--franchize-bg-card), var(--franchize-bg-base))" }}>
                          {image ? (
                            <div className="absolute inset-0 overflow-hidden" style={{ background: "radial-gradient(circle at 50% 38%, color-mix(in srgb, var(--franchize-accent-main) 20%, var(--franchize-bg-card)), var(--franchize-bg-base) 78%)" }}>
                              <PublicImage src={image} alt={title || crew.header.brandName} className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.045]" />
                              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/5 opacity-90" />
                              <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-transparent to-white/[0.08]" />
                            </div>
                          ) : null}
                          <div className={`relative z-10 flex min-h-[22rem] flex-col justify-end p-6 sm:p-7 ${featured ? "sm:min-h-[32rem] 2xl:min-h-[42rem] sm:p-9 lg:p-12" : ""}`}>
                            <span className="mb-4 inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-black/35 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-white backdrop-blur-md">НАПРАВЛЕНИЕ · {String(projectIndex + 1).padStart(2, "0")}</span>
                            {title && <h3 className="max-w-lg text-2xl font-black tracking-tight text-white sm:text-3xl">{title}</h3>}
                            {description && <p className="mt-3 max-w-xl text-sm leading-7 text-white/75">{description}</p>}
                            {href && <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-white">Подробнее <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>}
                          </div>
                        </article>
                      );
                      return href ? <a key={`project-${projectIndex}`} href={href} className={featured ? "sm:col-span-2" : ""} {...(/^https:\/\//i.test(href) ? { target: "_blank", rel: "noreferrer noopener" } : {})}>{card}</a> : <div key={`project-${projectIndex}`} className={featured ? "sm:col-span-2" : ""}>{card}</div>;
                    })}
                  </div>
                </section>
              );
            }
            case "faq": {
              const questions = publicSectionItems(section, ["items", "questions", "faq"]);
              if (!questions.length) return null;
              return (
                <section key={`faq-${index}`} id="faq" className="py-14 sm:py-20">
                  <SectionHeading eyebrow={section.eyebrow || "Частые вопросы"} title={sectionTitle(section, "Вопросы и ответы")} subtitle={section.subtitle} />
                  <div className="mt-8 grid gap-3">
                    {questions.map((item, questionIndex) => {
                      const question = publicText(item, ["question", "q", "title", "name"], 240);
                      const answer = publicText(item, ["answer", "a", "text", "description"], 1600);
                      if (!question || !answer) return null;
                      return <details key={`faq-${questionIndex}`} className="group rounded-2xl border p-5" style={{ borderColor: "var(--franchize-border-soft)", background: "var(--franchize-bg-card)" }}><summary className="cursor-pointer list-none pr-6 font-bold marker:hidden" style={{ color: "var(--franchize-text-primary)" }}>{question}</summary><p className="mt-3 whitespace-pre-line text-sm leading-7" style={{ color: "var(--franchize-text-secondary)" }}>{answer}</p></details>;
                    })}
                  </div>
                </section>
              );
            }
            case "partners": {
              const configuredPartners = publicSectionItems(section, ["items", "partners"]);
              const hasPartnerConfig = Array.isArray(section.items) || Array.isArray(section.partners);
              const partners = hasPartnerConfig ? configuredPartners : crew.contentBlocks.partnerCards.map((partner) => ({ name: partner.name, role: partner.role, description: partner.perk }));
              if (!partners.length) return null;
              return (
                <section key={`partners-${index}`} id="partners" className="py-14 sm:py-20">
                  <SectionHeading eyebrow={section.eyebrow || "Вместе сильнее"} title={sectionTitle(section, "Партнёры")} subtitle={section.subtitle} />
                  <div className="mt-7 grid min-w-0 gap-3 sm:mt-8 sm:grid-cols-2 xl:grid-cols-3">
                    {partners.map((partner, partnerIndex) => {
                      const name = publicText(partner, ["name", "title"], 140);
                      const role = publicText(partner, ["role", "type", "badge"], 140);
                      const description = publicText(partner, ["description", "perk", "text"], 500);
                      const logo = safeCardHref(publicText(partner, ["logo", "logoUrl", "image"], 500));
                      const href = publicCardHref(partner);
                      if (!name) return null;
                      return <article key={`partner-${partnerIndex}`} className="rounded-2xl border p-5" style={{ borderColor: "var(--franchize-border-soft)", background: "var(--franchize-bg-card)" }}><div className="flex items-center gap-3">{logo && <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl"><PublicImage src={logo} alt="" className="h-full w-full object-contain" /></div>}<div><h3 className="font-bold" style={{ color: "var(--franchize-text-primary)" }}>{name}</h3>{role && <p className="mt-1 text-xs" style={{ color: "var(--franchize-accent-main)" }}>{role}</p>}</div></div>{description && <p className="mt-4 text-sm leading-6" style={{ color: "var(--franchize-text-secondary)" }}>{description}</p>}{href && <a href={href} {...(/^https:\/\//i.test(href) ? { target: "_blank", rel: "noreferrer noopener" } : {})} className="mt-4 inline-flex items-center gap-2 text-sm font-bold" style={{ color: "var(--franchize-accent-main)" }}>Сайт партнёра <ArrowUpRight className="h-4 w-4" /></a>}</article>;
                    })}
                  </div>
                </section>
              );
            }
            case "reviews": {
              const reviews = publicSectionItems(section, ["items", "reviews", "testimonials"]);
              if (!reviews.length) return null;
              return (
                <section key={`reviews-${index}`} id="reviews" className="py-14 sm:py-20">
                  <SectionHeading eyebrow={section.eyebrow || "Обратная связь"} title={sectionTitle(section, "Отзывы")} subtitle={section.subtitle} />
                  <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {reviews.map((review, reviewIndex) => {
                      const quote = publicText(review, ["quote", "text", "review", "message"], 1200);
                      const author = publicText(review, ["author", "name", "client"], 140);
                      const detail = publicText(review, ["detail", "role", "date"], 140);
                      const rating = publicText(review, ["rating", "score"], 20);
                      if (!quote) return null;
                      return <article key={`review-${reviewIndex}`} className="flex h-full flex-col rounded-3xl border p-5" style={{ borderColor: "var(--franchize-border-soft)", background: "var(--franchize-bg-card)" }}>{rating && <p className="text-sm font-bold" style={{ color: "var(--franchize-accent-main)" }}>{rating}</p>}<blockquote className="mt-3 flex-1 text-sm leading-7" style={{ color: "var(--franchize-text-primary)" }}>“{quote}”</blockquote>{(author || detail) && <div className="mt-5 border-t pt-4" style={{ borderColor: "var(--franchize-border-soft)" }}>{author && <p className="text-sm font-bold" style={{ color: "var(--franchize-text-primary)" }}>{author}</p>}{detail && <p className="mt-1 text-xs" style={{ color: "var(--franchize-text-secondary)" }}>{detail}</p>}</div>}</article>;
                    })}
                  </div>
                </section>
              );
            }
            case "community":
              if (!crew.contacts.telegram && !crew.contacts.telegramBotUsername) return null;
              return (
                <section key={`community-${index}`} className="group relative isolate overflow-hidden rounded-[2rem] border px-6 py-8 shadow-[0_20px_70px_rgba(0,0,0,0.07)] sm:px-10 sm:py-10" style={{ borderColor: "var(--franchize-border-soft)", background: "linear-gradient(115deg, var(--franchize-bg-card), color-mix(in srgb, var(--franchize-bg-card) 78%, var(--franchize-accent-main)))" }}>
                  <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full opacity-15 blur-[85px] transition group-hover:opacity-30" style={{ background: accent }} />
                  <div className="pointer-events-none absolute inset-x-8 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }} />
                  <div className="relative grid items-center gap-7 md:grid-cols-[1fr_auto]">
                    <div className="max-w-3xl">
                      <p className="text-[10px] font-black uppercase tracking-[0.24em]" style={{ color: "var(--franchize-accent-main)" }}>{section.eyebrow || "Сообщество · На связи"}</p>
                      <h2 className="mt-3 text-3xl font-black tracking-[-0.04em] sm:text-4xl" style={{ color: "var(--franchize-text-primary)", textWrap: "balance" }}>{sectionTitle(section, "Будем на связи")}</h2>
                      <p className="mt-3 text-sm leading-7 sm:text-base" style={{ color: "var(--franchize-text-secondary)" }}>{section.subtitle || "Задавай вопросы, знакомься с командой и следи за новостями."}</p>
                    </div>
                    <a href={telegramHref} target="_blank" rel="noreferrer noopener" className="inline-flex min-h-14 items-center justify-center gap-3 rounded-2xl px-6 py-4 text-sm font-extrabold text-white shadow-lg transition hover:-translate-y-1 hover:shadow-xl" style={{ background: `linear-gradient(110deg, ${accent}, ${accentSoft})` }}>
                      <span className="grid h-9 w-9 place-items-center rounded-xl border border-white/20 bg-white/10"><MessageCircle className="h-4 w-4" /></span>
                      Открыть Telegram <ArrowUpRight className="h-4 w-4" />
                    </a>
                  </div>
                </section>
              );
            case "contacts":
              if (!crew.contacts.phone && !crew.contacts.email && !telegramHref && !crew.contacts.address && !crew.contacts.workingHours) return null;
              return (
                <section key={`contacts-${index}`} id="contacts" className="py-14 sm:py-20">
                  <SectionHeading eyebrow={section.eyebrow || "Связаться"} title={sectionTitle(section, "Контакты")} subtitle={section.subtitle || "Выбери удобный способ связи — ответим и поможем с дальнейшими шагами."} />
                  <div className="mt-7 flex flex-wrap gap-3">
                    <PublicContactLink href={telegramHref} label="Telegram" icon={MessageCircle} />
                    <PublicContactLink href={phoneHref} label={crew.contacts.phone} icon={Phone} />
                    <PublicContactLink href={emailHref} label={crew.contacts.email} icon={Mail} />
                    {crew.contacts.address && <div className="inline-flex min-h-12 items-center gap-3 rounded-2xl border px-4 py-3 text-sm" style={{ borderColor: "var(--franchize-border-soft)", color: "var(--franchize-text-secondary)" }}><MapPin className="h-4 w-4" />{crew.contacts.address}</div>}
                    {crew.contacts.workingHours && <div className="inline-flex min-h-12 items-center gap-3 rounded-2xl border px-4 py-3 text-sm" style={{ borderColor: "var(--franchize-border-soft)", color: "var(--franchize-text-secondary)" }}><Clock3 className="h-4 w-4" />{crew.contacts.workingHours}</div>}
                  </div>
                  <Link href={`/franchize/${resolvedSlug}/contacts`} className="mt-5 inline-flex items-center gap-2 text-sm font-bold" style={{ color: "var(--franchize-accent-main)" }}>Все способы связи <ArrowRight className="h-4 w-4" /></Link>
                </section>
              );
            case "cta": {
              const rawSectionCtaHref = safeCardHref(publicText(asPublicRecord(section), ["buttonHref"], 500));
              const sectionCtaHref = rawSectionCtaHref.startsWith("/") && !rawSectionCtaHref.startsWith("//") && !rawSectionCtaHref.includes("..") ? rawSectionCtaHref : "";
              return (
                <section key={`cta-${index}`} className="group relative isolate overflow-hidden rounded-[2rem] border px-6 py-12 text-center shadow-[0_28px_90px_rgba(0,0,0,0.10)] sm:px-10 sm:py-16 lg:py-20" style={{ borderColor: "var(--franchize-border-soft)", background: "linear-gradient(125deg, var(--franchize-bg-card), color-mix(in srgb, var(--franchize-bg-card) 76%, var(--franchize-accent-main)) 58%, var(--franchize-bg-base))" }}>
                  <div className="pointer-events-none absolute -left-24 -top-28 h-80 w-80 rounded-full opacity-15 blur-[95px] transition duration-700 group-hover:opacity-30" style={{ background: accent }} />
                  <div className="pointer-events-none absolute -bottom-36 -right-20 h-96 w-96 rounded-full opacity-15 blur-[100px]" style={{ background: accentSoft }} />
                  <div className="pointer-events-none absolute inset-x-10 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }} />
                  <div className="relative mx-auto max-w-4xl">
                    <p className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[10px] font-black uppercase tracking-[0.22em] backdrop-blur-md" style={{ borderColor: "var(--franchize-border-soft)", color: "var(--franchize-accent-main)", background: "color-mix(in srgb, var(--franchize-bg-base) 72%, transparent)" }}><Sparkles className="h-3.5 w-3.5" /> {section.eyebrow || "Следующий шаг"}</p>
                    <h2 className="mx-auto mt-6 max-w-4xl text-3xl font-black leading-[1.02] tracking-[-0.045em] sm:text-5xl lg:text-6xl" style={{ color: "var(--franchize-text-primary)", textWrap: "balance" }}>{section.title || crew.cta.title || "Давай обсудим задачу"}</h2>
                    <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 sm:text-base sm:leading-8" style={{ color: "var(--franchize-text-secondary)", textWrap: "pretty" }}>{section.subtitle || crew.cta.description}</p>
                    <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                      {sectionCtaHref ? (
                        <Link href={sectionCtaHref} className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl px-7 py-4 text-sm font-extrabold text-white shadow-xl transition hover:-translate-y-1 hover:shadow-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4" style={{ background: `linear-gradient(110deg, ${accent}, ${accentSoft})` }}>{section.buttonLabel || "Продолжить"} <ArrowRight className="h-4 w-4" /></Link>
                      ) : (
                        <button data-lead-modal-open type="button" className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl px-7 py-4 text-sm font-extrabold text-white shadow-xl transition hover:-translate-y-1 hover:shadow-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4" style={{ background: `linear-gradient(110deg, ${accent}, ${accentSoft})` }}>{section.buttonLabel || "Оставить заявку"} <ArrowRight className="h-4 w-4" /></button>
                      )}
                      {!sectionCtaHref && ctaHref && <a href={ctaHref} {...(ctaExternal ? { target: "_blank", rel: "noreferrer noopener" } : {})} className="inline-flex min-h-14 items-center justify-center rounded-2xl border px-7 py-4 text-sm font-bold backdrop-blur-md transition hover:-translate-y-0.5" style={{ borderColor: "var(--franchize-border-soft)", color: "var(--franchize-text-primary)", background: "color-mix(in srgb, var(--franchize-bg-base) 42%, transparent)" }}>{crew.cta.buttonLabel || "Подробнее"}</a>}
                    </div>
                  </div>
                </section>
              );
            }
            default:
              return null;
          }
        })}
      </div>

      <CrewFooter crew={crew} />
      <CrewLeadModal
        slug={resolvedSlug}
        name={crew.header.brandName}
        accent={accent}
        accentSoft={accentSoft}
        landingPath={landingPath}
        copy={{
          eyebrow: profile?.role ? `${profile.role} · ${profile.name || crew.header.brandName}` : crew.header.brandName,
          title: "Оставить заявку",
          description: resolvedSlug === "technoliga"
            ? "Укажите автомобиль и то, что вас беспокоит. Специалист уточнит применимость ГТМ-технологии и дальнейшие шаги."
            : "Оставьте имя и телефон — команда свяжется с вами и поможет разобраться с дальнейшими шагами.",
          successTitle: "Спасибо! Заявка отправлена",
          successMessage: resolvedSlug === "technoliga"
            ? "Заявка и данные автомобиля получены. Специалист свяжется с вами, чтобы уточнить детали и обсудить применимость технологии."
            : "Команда свяжется с вами по указанным контактам.",
          submitLabel: "Отправить заявку",
          consentLabel: "Соглашаюсь на обработку персональных данных для связи по моему запросу.",
          telegramHint: telegramHref ? "Можно также присоединиться к сообществу в Telegram." : "",
        }}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </main>
  );
}

