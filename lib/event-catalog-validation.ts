export type EventSpecs = Record<string, unknown>;

const EVENT_STATUSES = new Set(["draft", "published", "cancelled", "archived"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/**
 * Validates public event catalogue specs before they are saved.
 * Ticket checkout is intentionally disabled until the event reservation adapter ships.
 */
export function validateEventSpecs(specs: EventSpecs, now = Date.now()): string | null {
  const title = typeof specs.title === "string" ? specs.title.trim() : "";
  if (!title) return "Укажите название события в specs.title";

  const status = String(specs.event_status ?? "draft");
  if (!EVENT_STATUSES.has(status)) {
    return "event_status должен быть draft, published, cancelled или archived";
  }

  if (specs.event_category !== undefined && typeof specs.event_category !== "string") {
    return "event_category должен быть строкой";
  }

  const rawOccurrences = specs.occurrences;
  if (rawOccurrences !== undefined && !Array.isArray(rawOccurrences)) {
    return "occurrences должен быть JSON-массивом";
  }

  let hasFutureOccurrence = false;
  for (const [index, rawOccurrence] of (Array.isArray(rawOccurrences) ? rawOccurrences : []).entries()) {
    if (!isRecord(rawOccurrence)) return `occurrences[${index}] должен быть JSON-объектом`;

    const startsAt = typeof rawOccurrence.starts_at === "string" ? rawOccurrence.starts_at : "";
    const endsAt = typeof rawOccurrence.ends_at === "string" ? rawOccurrence.ends_at : "";
    if (!startsAt && !endsAt) continue;

    const hasOffset = (value: string) => /(Z|[+-]\d{2}:\d{2})$/i.test(value);
    if (!startsAt || !endsAt || !hasOffset(startsAt) || !hasOffset(endsAt)) {
      return `occurrences[${index}]: starts_at и ends_at должны быть ISO-8601 с часовым смещением`;
    }

    const start = Date.parse(startsAt);
    const end = Date.parse(endsAt);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
      return `occurrences[${index}]: окончание должно быть позже начала`;
    }

    const timezone = typeof rawOccurrence.timezone === "string" ? rawOccurrence.timezone : "";
    if (!timezone) return `occurrences[${index}]: укажите timezone`;
    try {
      new Intl.DateTimeFormat("ru-RU", { timeZone: timezone }).format(new Date(start));
    } catch {
      return `occurrences[${index}]: некорректный timezone ${timezone}`;
    }

    if (String(rawOccurrence.booking_enabled).toLowerCase() === "true") {
      return "Ticket checkout ещё не подключён. Оставьте booking_enabled=false";
    }

    if (rawOccurrence.capacity !== undefined && rawOccurrence.capacity !== null && rawOccurrence.capacity !== "") {
      const capacity = Number(rawOccurrence.capacity);
      if (!Number.isInteger(capacity) || capacity < 0) {
        return `occurrences[${index}]: capacity должен быть целым числом не меньше нуля`;
      }
    }

    if (start > now) hasFutureOccurrence = true;
  }

  if (status === "published" && !hasFutureOccurrence) {
    return "Для публикации события добавьте хотя бы один будущий occurrence";
  }

  const rawTicketPrice = specs.ticket_price_rub;
  if (rawTicketPrice !== undefined && rawTicketPrice !== null && rawTicketPrice !== "") {
    const ticketPrice = Number(rawTicketPrice);
    if (!Number.isFinite(ticketPrice) || ticketPrice < 0) {
      return "ticket_price_rub должен быть числом не меньше нуля";
    }
  }

  return null;
}
