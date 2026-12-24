import type { DevelopmentRow } from "@/lib/supabase/types";

export type TimeRange = "7d" | "30d" | "90d" | "1y" | "all";
export type BucketSize = "day" | "week" | "month" | "quarter" | "year";
export type RankedItem = { name: string; count: number };
export type TrendPoint = { key: string; label: string; count: number };
export type Drill = { field: "company" | "category" | "event" | "geography" | "period" | "impact" | "ma" | "recent"; value: string; label: string };
const DAY = 86_400_000;
export const RANGE_DAYS: Record<Exclude<TimeRange, "all">, number> = { "7d": 7, "30d": 30, "90d": 90, "1y": 365 };

export function dateOf(row: DevelopmentRow): number {
  const published = Date.parse(row.published_at);
  return Number.isFinite(published) ? published : Date.parse(row.created_at);
}
export const companyOf = (row: DevelopmentRow) => row.company_name?.trim() || "Unknown";
export const categoryOf = (row: DevelopmentRow) => row.category?.trim() || "Uncategorized";
export const eventOf = (row: DevelopmentRow) => row.event_type?.trim() || "Other";
export const geographyOf = (row: DevelopmentRow) => row.geography?.trim() || "Unspecified";
export const isMA = (row: DevelopmentRow) => categoryOf(row).toUpperCase() === "M&A" || /merger|acquisition/i.test(eventOf(row));
export const isHighImpact = (row: DevelopmentRow) => Number.isFinite(row.importance) && row.importance >= 4;
export const humanize = (value: string) => value === "M&A" ? value : value.replace(/_/g, " ").toLowerCase().replace(/^./, s => s.toUpperCase());
export const cleanSummary = (value: string | null | undefined) => (value ?? "").replace(/^\s*What are you looking for\?\s*Some topics you might be interested in\s*/i, "").trim();

export function sortRecent(rows: DevelopmentRow[]) {
  return [...rows].sort((a,b) => (Number.isFinite(dateOf(b)) ? dateOf(b) : -Infinity) - (Number.isFinite(dateOf(a)) ? dateOf(a) : -Infinity));
}

// Only collapse source duplicates with the same company, normalized title and
// canonical article URL. Do not merge different events or guess classifications.
export function deduplicate(rows: DevelopmentRow[]) {
  const seen = new Set<string>();
  return sortRecent(rows).filter(row => {
    let canonical = "";
    try {
      const url = new URL(row.source_url);
      if (url.protocol === "http:" || url.protocol === "https:") {
        url.hash = "";
        for (const key of [...url.searchParams.keys()]) if (/^utm_/i.test(key)) url.searchParams.delete(key);
        url.pathname = url.pathname.replace(/^\/[a-z]{2}(?:-[a-z]{2})?(?=\/)/i, "").replace(/\/$/, "");
        url.searchParams.sort();
        canonical = url.toString();
      }
    } catch { /* records without source URLs stay distinct */ }
    // Strip a leading locale only if it really is a locale variant.
    const key = canonical ? [companyOf(row).toLowerCase(), row.title.trim().toLowerCase(), canonical].join("|") : "id:" + row.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function filterRows(rows: DevelopmentRow[], filters: { range: TimeRange; company: string; category: string; search: string }, now: number) {
  const query = filters.search.trim().toLowerCase();
  const cutoff = filters.range === "all" ? -Infinity : now - RANGE_DAYS[filters.range] * DAY;
  return rows.filter(row => {
    if (filters.range !== "all" && !(dateOf(row) >= cutoff && dateOf(row) <= now)) return false;
    if (filters.company !== "all" && companyOf(row) !== filters.company) return false;
    if (filters.category !== "all" && categoryOf(row) !== filters.category) return false;
    return !query || [row.title, cleanSummary(row.summary), companyOf(row), geographyOf(row), row.business_line, eventOf(row)].join(" ").toLowerCase().includes(query);
  });
}
export function ranked(rows: DevelopmentRow[], getKey: (row: DevelopmentRow) => string): RankedItem[] {
  const counts = new Map<string, number>();
  for (const row of rows) { const key = getKey(row); counts.set(key, (counts.get(key) ?? 0) + 1); }
  return [...counts].map(([name,count]) => ({ name,count })).sort((a,b) => b.count - a.count || a.name.localeCompare(b.name));
}
export function bucketStart(timestamp: number, size: BucketSize) {
  const d = new Date(timestamp), y = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate();
  if (size === "year") return Date.UTC(y,0,1);
  if (size === "quarter") return Date.UTC(y,Math.floor(m/3)*3,1);
  if (size === "month") return Date.UTC(y,m,1);
  if (size === "week") return Date.UTC(y,m,day - (d.getUTCDay()+6)%7);
  return Date.UTC(y,m,day);
}
function nextBucket(timestamp: number, size: BucketSize) {
  const d = new Date(timestamp);
  if (size === "day" || size === "week") return timestamp + DAY * (size === "day" ? 1 : 7);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + (size === "year" ? 12 : size === "quarter" ? 3 : 1),1);
}
function bucketLabel(timestamp: number, size: BucketSize) {
  const d = new Date(timestamp);
  if (size === "year") return String(d.getUTCFullYear());
  if (size === "quarter") return "Q" + (Math.floor(d.getUTCMonth()/3)+1) + " " + d.getUTCFullYear();
  return new Intl.DateTimeFormat("en-GB",size === "month" ? { month:"short",year:"2-digit",timeZone:"UTC" } : { day:"numeric",month:"short",timeZone:"UTC" }).format(d);
}
export function buildTrend(rows: DevelopmentRow[], range: TimeRange, now: number): { size: BucketSize; points: TrendPoint[]; undated: number } {
  const dated = rows.map(dateOf).filter(Number.isFinite);
  const undated = rows.length - dated.length;
  if (!dated.length && range === "all") return { size:"month",points:[],undated };
  const first = range === "all" ? Math.min(...dated) : now - RANGE_DAYS[range]*DAY;
  const last = range === "all" ? Math.max(...dated) : now;
  const span = (last-first)/DAY;
  const size: BucketSize = range === "7d" || range === "30d" ? "day" : range === "90d" ? "week" : range === "1y" ? "month" : span <= 90 ? "week" : span <= 365*3 ? "month" : span <= 365*10 ? "quarter" : "year";
  const counts = new Map<number,number>();
  for (const timestamp of dated) { const key = bucketStart(timestamp,size); counts.set(key,(counts.get(key)??0)+1); }
  const points: TrendPoint[] = [];
  for (let t=bucketStart(first,size); t<=bucketStart(last,size); t=nextBucket(t,size)) points.push({key:String(t),label:bucketLabel(t,size),count:counts.get(t)??0});
  return {size,points,undated};
}
export function matchesDrill(row: DevelopmentRow, drill: Drill | null, size: BucketSize, now: number) {
  if (!drill) return true;
  switch(drill.field) {
    case "company": return companyOf(row) === drill.value;
    case "category": return categoryOf(row) === drill.value;
    case "event": return eventOf(row) === drill.value;
    case "geography": return geographyOf(row) === drill.value;
    case "period": return Number.isFinite(dateOf(row)) && String(bucketStart(dateOf(row),size)) === drill.value;
    case "impact": return isHighImpact(row);
    case "ma": return isMA(row);
    case "recent": return dateOf(row) >= now - 7*DAY && dateOf(row) <= now;
  }
}
