export type CreativeText = {
  status: "read" | "partial" | "empty" | "unavailable";
  text: string;
  lang?: string | null;
  confidence?: number;
  engine?: string;
};
export type AdIndex = {
  imageKey?: string;
  imageRowId?: string;
  ocr?: CreativeText;
  hasPreview?: boolean;
  id: string;
  ad_id: string;
  competitor: string;
  advertiser: string | null;
  country: string | null;
  status: string;
  first_seen: string;
  last_seen: string;
  format: string | null;
  headline: string | null;
  description: string | null;
  domain: string | null;
};
export type Ad = AdIndex & {
  markets: string[];
  image_url?: string;
  preview_url?: string;
  proxy_url?: string;
  video_url?: string;
  source_url?: string;
  landing_url?: string;
  cta?: string;
  started_on?: string;
  ended_on?: string;
  first_shown?: string;
  last_shown?: string;
  platforms: string[];
  match?: string;
};
export type Catalog = {
  total: number;
  page: number;
  pages: number;
  competitors: string[];
  countries: string[];
  formats: string[];
  statuses: string[];
  brands: number;
  markets: number;
  unknown: number;
  latest?: string;
  items: Ad[];
};
const brands: Record<string, string> = {
  sgs: "SGS",
  dnv: "DNV",
  dekra: "DEKRA",
  applus: "Applus+",
  mistrasgroup: "MISTRAS Group",
  "tuv-sud": "TÜV SÜD",
  "tuv-rheinland": "TÜV Rheinland",
};
export const brand = (slug: string) =>
  brands[slug] ||
  slug.replaceAll("-", " ").replace(/\b\w/g, (c) => c.toUpperCase());
export const clean = (x: unknown) =>
  typeof x === "string" ? x.replace(/\{\{.*?\}\}/g, "").trim() : "";
export function safe(x: unknown) {
  try {
    const u = new URL(String(x));
    if (u.protocol === "https:" && !u.username && !u.password) return u.href;
  } catch {}
  return undefined;
}
export function catalog(rows: AdIndex[], params: URLSearchParams) {
  const distinct = (a: (string | null)[]) =>
    [...new Set(a.filter((x): x is string => !!x))].sort();
  const grouped = new Map<string, AdIndex[]>();
  for (const r of rows) {
    const group = grouped.get(r.ad_id) ?? [];
    group.push(r);
    grouped.set(r.ad_id, group);
  }
  const q = (params.get("q") || "").toLowerCase().trim(),
    country = params.get("country");
  const match = (field: string, value: string | null) =>
    !params.get(field) || params.get(field) === value;
  const result = [];
  for (const group of grouped.values()) {
    const markets = distinct(group.map((r) => r.country));
    if (country === "unknown" && markets.length) continue;
    const scope =
      country && country !== "unknown"
        ? group.filter((r) => r.country === country)
        : group;
    if (!scope.length) continue;
    const row = scope.reduce((a, b) => (a.last_seen > b.last_seen ? a : b));
    if (
      !match("brand", row.competitor) ||
      !match("format", row.format) ||
      !match("status", row.status)
    )
      continue;
    if (
      q &&
      ![
        row.ad_id,
        brand(row.competitor),
        row.advertiser,
        row.headline,
        row.description,
        row.ocr?.text,
        row.domain,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q)
    )
      continue;
    // Use the available image for the same creative without changing market metadata.
    const imageRow = row.hasPreview ? row : group.find((r) => r.hasPreview);
    result.push({
      ...row,
      hasPreview: !!imageRow,
      imageRowId: imageRow?.id,
      imageKey: imageRow?.imageKey,
      ocr: row.ocr ?? imageRow?.ocr,
      markets,
      first_seen: scope.map((a) => a.first_seen).sort()[0],
    });
  }
  const field = params.get("sort") === "new" ? "first_seen" : "last_seen";
  result.sort(
    (a, b) => b[field].localeCompare(a[field]) || a.id.localeCompare(b.id),
  );
  // Start with a cross-competitor view instead of a batch from a single collection job.
  if (!params.get("sort")) {
    const counts = new Map<string, number>();
    const rank = new Map<string, number>();
    result.sort((a, b) => Number(!!b.hasPreview) - Number(!!a.hasPreview));
    for (const row of result) {
      const n = counts.get(row.competitor) ?? 0;
      rank.set(row.id, n);
      counts.set(row.competitor, n + 1);
    }
    result.sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
  }
  const pages = Math.max(1, Math.ceil(result.length / 12)),
    page = Math.min(
      pages,
      Math.max(1, parseInt(params.get("page") || "1") || 1),
    );
  return {
    page,
    pages,
    total: result.length,
    competitors: distinct(rows.map((r) => r.competitor)),
    countries: distinct(rows.map((r) => r.country)),
    formats: distinct(rows.map((r) => r.format)),
    statuses: distinct(rows.map((r) => r.status)),
    brands: distinct(result.map((r) => r.competitor)).length,
    markets: distinct(result.flatMap((r) => r.markets)).length,
    unknown: result.filter((r) => !r.markets.length).length,
    latest: rows.reduce((v, r) => (r.last_seen > v ? r.last_seen : v), ""),
    items: result.slice((page - 1) * 12, page * 12),
  };
}
