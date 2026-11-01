// ── Competitor Helper Utilities ───────────────────────────────────────────────
// Pure, side-effect-free functions. No React, no imports from the codebase.
// Safe to use in any context: server, client, or test.

/**
 * Convert a company name to a URL-safe slug.
 * Normalises unicode (ü → u, ä → a, etc.), lowercases, replaces
 * non-alphanumeric runs with a single hyphen, and strips leading/trailing hyphens.
 *
 * Verified against all seed competitors:
 *   "Bureau Veritas"            → "bureau-veritas"
 *   "SGS"                       → "sgs"
 *   "Intertek"                  → "intertek"
 *   "TÜV SÜD"                  → "tuv-sud"
 *   "TÜV Rheinland"            → "tuv-rheinland"
 *   "DEKRA"                     → "dekra"
 *   "DNV"                       → "dnv"
 *   "UL Solutions"              → "ul-solutions"
 *   "Applus+"                   → "applus"
 *   "Eurofins"                  → "eurofins"
 *   "LRQA"                      → "lrqa"
 */
export function generateSlug(name: string): string {
  return name
    .normalize("NFD")                         // decompose unicode (ü → u + combining)
    .replace(/[\u0300-\u036f]/g, "")          // strip combining diacritics
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")             // non-alphanumeric runs → hyphen
    .replace(/^-+|-+$/g, "");                // strip leading/trailing hyphens
}

/**
 * Generate a cryptographically random UUID.
 * Available natively in all modern browsers and Node 19+.
 */
export function generateId(): string {
  return crypto.randomUUID();
}

/**
 * Ensure a URL has a scheme. Returns the URL unchanged if it already starts
 * with http:// or https://. Trims whitespace first.
 */
export function normalizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/**
 * Append a non-empty URL to a list. Returns the list unchanged if the URL is blank.
 */
export function addUrlToList(list: string[], url: string): string[] {
  const trimmed = url.trim();
  if (!trimmed) return list;
  return [...list, trimmed];
}

/**
 * Remove a URL from a list by index.
 */
export function removeUrlFromList(list: string[], index: number): string[] {
  return list.filter((_, i) => i !== index);
}

/**
 * Format an ISO datetime string as a human-readable relative time.
 * Examples: "just now", "3 minutes ago", "2 hours ago", "5 days ago"
 */
export function formatUpdatedAt(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60)  return "just now";
  if (diffMin < 60)  return `${diffMin} minute${diffMin !== 1 ? "s" : ""} ago`;
  if (diffHour < 24) return `${diffHour} hour${diffHour !== 1 ? "s" : ""} ago`;
  return `${diffDay} day${diffDay !== 1 ? "s" : ""} ago`;
}

/**
 * Make a slug unique within an existing slug set.
 * If "tuv-sud" is taken, tries "tuv-sud-2", "tuv-sud-3", etc.
 */
export function uniqueSlug(base: string, existingSlugs: Set<string>): string {
  if (!existingSlugs.has(base)) return base;
  let i = 2;
  while (existingSlugs.has(`${base}-${i}`)) i++;
  return `${base}-${i}`;
}
