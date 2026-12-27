import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..", "..");
const read = (path: string) => readFileSync(join(repo, path), "utf8");

describe("Bike City hospitality landing and event catalogue adapter", () => {
  const landing = read("app/franchize/[slug]/landing/BikeCityLanding.tsx");
  const renderer = read("app/franchize/[slug]/landing/CrewPublicLanding.tsx");
  const crewRoot = read("app/franchize/[slug]/page.tsx");
  const metadataPage = read("app/franchize/[slug]/landing/page.tsx");
  const bespokeRoute = read("app/bike-city/page.tsx");
  const runtime = read("app/franchize/actions-runtime.ts");
  const submissionForm = read("components/CarSubmissionForm.tsx");
  const eventValidation = read("lib/event-catalog-validation.ts");
  const catalogUtils = read("app/franchize/lib/catalog-utils.ts");
  const carsApi = read("app/api/cars/route.ts");
  const stageArt = read("public/images/bike-city/bike-city-stage.svg");
  const motoArt = read("public/images/bike-city/bike-city-moto.svg");

  it("keeps the bespoke hospitality page and generated crew landing on distinct canonical routes", () => {
    expect(bespokeRoute).toContain('getFranchizeBySlug("bike-city")');
    expect(bespokeRoute).toContain('<BikeCityLanding crew={crew} items={items} />');
    expect(bespokeRoute).toContain('canonical: "/bike-city"');
    expect(renderer).not.toContain('BikeCityLanding');
    expect(crewRoot).not.toContain('BikeCityLanding');
    expect(metadataPage).toContain('pathSuffix: "/landing"');
    expect(metadataPage).not.toContain('carpix/bike-city/hero.webp');
    expect(landing).toContain('landingPath="/bike-city"');
    expect(landing).toContain('href="/bike-city" aria-label="Bike City — главная"');
    expect(renderer).toContain('crew.publicLanding?.heroImageUrl');
    expect(renderer).toContain('Boolean(heroImage && (heroVisual || !section.variant))');
    expect(runtime).toContain('["branding", "heroImageUrl"]');
    expect(landing).toContain('BIKE_CITY_HERO');
    expect(landing).toContain("carpix/bike-city");
    expect(landing).toContain("BIKE_CITY_STAGE");
    expect(landing).toContain("BIKE_CITY_BAR");
    expect(landing).toContain("BIKE_CITY_CROWD");
    expect(landing).toContain('id="events"');
    expect(landing).toContain('id="contacts"');
    expect(landing).toContain('aria-label="Разделы Bike City"');
    expect(landing).toContain("CrewLeadModal");
    expect(read("scripts/upload-bike-city-assets.mjs")).toContain("SUPABASE_SERVICE_ROLE_KEY");
  });

  it("loads event catalogue rows without treating them as rental vehicles", () => {
    expect(runtime).toContain('"equipment", "event"');
    expect(runtime).toContain('.filter((car) => car.type !== "event")');
    expect(runtime).toContain('if (car.type === "event")');
    expect(runtime).toContain('category: car.type === "event"');
    expect(runtime).toContain('availabilityLabel: car.type === "event" ? "Анонс"');
    expect(submissionForm).toContain('type CarType = "car" | "bike" | "cross" | "sauna" | "blog" | "stream" | "massage" | "massage_master" | "equipment" | "service" | "event"');
    expect(submissionForm).toContain('<option value="event">Event / Событие</option>');
    expect(submissionForm).toContain('(crewId || vehicleToEdit?.type === "event")');
    expect(submissionForm).toContain('obj.event_status = obj.event_status || "draft"');
    expect(submissionForm).toContain('daily_price: type === "event" ? 0');
    expect(submissionForm).toContain("validateEventSpecs(specsObject)");
    expect(eventValidation).toContain("Ticket checkout ещё не подключён. Оставьте booking_enabled=false");
    expect(eventValidation).toContain("Для публикации события добавьте хотя бы один будущий occurrence");
    expect(submissionForm).toContain('type !== "event"');
    expect(carsApi).toContain("validateEventSpecs(mergedSpecs)");
    expect(carsApi).toContain("validateEventSpecs(nextSpecs)");
    expect(carsApi).toContain("Event catalogue items must belong to a crew.");
    expect(runtime).toContain('["ticket_price_rub"]');
    expect(landing).toContain("filter(isPublishedEvent)");
    expect(catalogUtils).toContain('item.type !== "event"');
    expect(catalogUtils).toContain('item.rawSpecs?.event_status !== "published"');
    expect(landing).toContain('Date.parse(row.starts_at) > Date.now()');
    expect(landing).toContain('occurrence.timezone || item.eventTimezone || "Europe/Moscow"');
    expect(landing).toContain("ticketPriceLabel(item, occurrence)");
    expect(landing).toContain("Вход свободный");
    // 2026-12-25: confident empty state — the New Year evening is real
    // (event row + occurrence in production DB, booking flow E2E-proven in
    // Rounds 6-7), only the operator's date/program input is pending, so the
    // copy promises the event without inventing a date.
    expect(landing).toContain("Скоро встретимся под громкий звук.");
  });

  it("does not invent an event or claim that a lead is a ticket reservation", () => {
    expect(landing).toContain("Афиша обновляется");
    // 2026-12-25: the published-event CTA deep-links the real Telegram
    // web app (where table booking actually runs) instead of pretending to
    // check out on the landing itself.
    expect(landing).toContain("Подробнее и участие");
    expect(landing).toContain("?mode=events&vehicle=${encodeURIComponent(item.id)}");
    expect(landing).toContain("t.me/oneBikePlsBot/bikecity");
    const catalogClient = read("app/franchize/components/CatalogClient.tsx");
    expect(catalogClient).toContain('searchParams.get("vehicle")');
    expect(catalogClient).toContain("setSelectedItem(target)");
    expect(catalogClient).toContain('displayMode === "events"');
    expect(landing).not.toMatch(/28 декабря|20:00|купить билет|билет забронирован/i);
    // 2026-12-24 (PR #1430 codereview): real photography landed in
    // carpix/bike-city (hero/bar/stage/crowd .webp), so the «ВИЗУАЛЬНАЯ
    // КОНЦЕПЦИЯ» disclaimers were honestly replaced by real-photo copy.
    // The honesty contract now pins: the landing uses the real carpix media,
    // the concept SVGs survive only as last-resort background fallbacks,
    // and the stale «мы заменим концепт-кадры» promise is gone.
    expect(landing).toContain("carpix/bike-city");
    expect(landing).toContain(".webp");
    expect(landing).toContain('url("/images/bike-city/bike-city-hero.svg")');
    expect(landing).not.toContain("заменим концепт-кадры");
  });

  it("labels original SVG artwork as concept art", () => {
    expect(stageArt).toContain("концептуальная графика");
    expect(motoArt).toContain("Стилизованный силуэт");
  });
});
