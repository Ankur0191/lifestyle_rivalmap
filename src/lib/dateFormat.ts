const VERIFIED_PUBLICATION_DATE_SOURCES = new Set([
  "jsonld",
  "meta",
  "time",
  "time_text",
  "visible_text",
  "listing_text",
  "api_supplied",
  "rss",
]);

/** Returns true only when a timestamp was derived from publication evidence. */
export function isVerifiedPublicationDateSource(value: unknown): boolean {
  return typeof value === "string" && VERIFIED_PUBLICATION_DATE_SOURCES.has(value);
}

/** Format a verified publication date consistently as DD Mon YYYY in UTC. */
export function formatPublishedDate(value?: string | null): string {
  if (!value) return "Date unavailable";

  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return "Date unavailable";

  const day = String(parsed.getUTCDate()).padStart(2, "0");
  const month = new Intl.DateTimeFormat("en-US", {
    month: "short",
    timeZone: "UTC",
  }).format(parsed);
  const year = parsed.getUTCFullYear();

  return `${day} ${month} ${year}`;
}
