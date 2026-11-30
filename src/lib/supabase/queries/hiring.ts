/**
 * Supabase Data Access Layer — Hiring Intelligence
 *
 * Queries career_jobs (has organization_id + company_id).
 * Groups by competitor and provides summary stats.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, HiringJobRow, HiringTargetRow } from "@/lib/supabase/types";

type SB = SupabaseClient<Database>;

export type { HiringJobRow };

export type HiringJobDisplay = {
  id: string;
  title: string;
  location: string | null;
  department: string | null;
  category: string | null;
  employmentType: string | null;
  workArrangement: string | null;
  postedAt: string | null;
  postedText: string | null;
  applicantCount: number | null;
  canonicalUrl: string | null;
  companyName: string | null;
  sourceType: string;
  isActive: boolean;
  firstSeenAt: string;
  lastSeenAt: string;
};

export type HiringSummary = {
  competitorId: string;
  totalActive: number;
  newLast7Days: number;
  newLast30Days: number;
  topLocations: string[];
  topRoles: string[];
  lastCrawledAt: string | null;
  jobs: HiringJobDisplay[];
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function cleanText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim().replace(/\s+/g, " ") : null;
}

function sameLocation(left: string, right: string): boolean {
  return left.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase()
    === right.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

/**
 * LinkedIn search filters are not job locations. Older imports accidentally
 * copied searched_location into the location column when extraction returned
 * null. Suppress that legacy shape on every UI surface while retaining the
 * actual location whenever source evidence exists.
 */
export function getActualHiringLocation(input: {
  source_type?: unknown;
  location?: unknown;
  raw_data?: unknown;
}): string | null {
  const rowLocation = cleanText(input.location);
  const raw = asRecord(input.raw_data);
  const sourceType = String(input.source_type ?? "").toLocaleLowerCase();
  const extractedLocation = cleanText(raw?.location);
  const extractedConfidence = cleanText(raw?.location_confidence)?.toLocaleLowerCase();

  const searchedLocations: string[] = [];
  const oneSearch = cleanText(raw?.searched_location);
  if (oneSearch) searchedLocations.push(oneSearch);
  if (Array.isArray(raw?.searched_locations)) {
    for (const item of raw.searched_locations) {
      const value = cleanText(item);
      if (value) searchedLocations.push(value);
    }
  }
  const matchesSearchFilter = (value: string) =>
    searchedLocations.some(searched => sameLocation(value, searched));

  if (extractedLocation) {
    // An unknown-confidence extraction that simply repeats the search filter
    // is not enough evidence to call that the actual job location.
    if (
      sourceType === "linkedin" &&
      matchesSearchFilter(extractedLocation) &&
      !["high", "medium", "verified_external", "structured_data"].includes(extractedConfidence ?? "")
    ) {
      return null;
    }
    return extractedLocation;
  }

  if (!rowLocation) return null;
  if (sourceType !== "linkedin") return rowLocation;

  // Legacy ingests placed the search location in the canonical location field
  // despite a null extracted location. Suppress that known bad shape.
  if (matchesSearchFilter(rowLocation)) return null;

  return rowLocation;
}

function toDisplay(row: HiringJobRow): HiringJobDisplay {
  // Normalize persisted rows at the query boundary so older ingestion payloads
  // cannot crash a panel during search, sorting or role-keyword summaries.
  const firstSeenAt = row.first_seen_at ?? row.created_at ?? new Date(0).toISOString();
  return {
    id: String(row.id),
    title: typeof row.title === "string" && row.title.trim() ? row.title : "Untitled role",
    location: getActualHiringLocation(row),
    department: cleanText((row as any).department) ?? cleanText(asRecord(row.raw_data)?.department),
    category: cleanText(asRecord(row.raw_data)?.category),
    employmentType: row.employment_type ?? null,
    workArrangement: row.work_arrangement ?? null,
    postedAt: row.posted_at ?? null,
    postedText: row.posted_text ?? null,
    applicantCount: typeof row.applicant_count === "number" ? row.applicant_count : null,
    canonicalUrl: row.canonical_url ?? null,
    companyName: row.company_name ?? null,
    sourceType: typeof row.source_type === "string" ? row.source_type : "unknown",
    isActive: Boolean(row.is_active),
    firstSeenAt,
    lastSeenAt: row.last_seen_at ?? row.updated_at ?? firstSeenAt,
  };
}

/**
 * Fetch all active hiring jobs for a single competitor.
 */
export async function getHiringJobsForCompetitor(
  supabase: SB,
  organizationId: string,
  competitorId: string,
  options: { activeOnly?: boolean; limit?: number } = {}
): Promise<{ data: HiringJobDisplay[]; error: string | null }> {
  const db = supabase as unknown as SupabaseClient;
  const pageSize = 1000;
  const maxRows = options.limit ?? Number.MAX_SAFE_INTEGER;
  const rows: HiringJobRow[] = [];
  let offset = 0;

  // PostgREST may cap a single response at 1,000 rows. Read stable pages so
  // competitor detail views do not silently stop at the first few hundred roles.
  while (offset < maxRows) {
    let query = db
      .from("career_jobs")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("company_id", competitorId)
      .order("first_seen_at", { ascending: false })
      .order("id", { ascending: true })
      .range(offset, Math.min(offset + pageSize, maxRows) - 1);

    if (options.activeOnly !== false) {
      query = query.eq("is_active", true);
    }

    const { data, error } = await query;
    if (error) return { data: [], error: error.message };
    const page = (data ?? []) as HiringJobRow[];
    rows.push(...page);
    if (page.length < pageSize) break;
    offset += page.length;
  }

  return { data: rows.map(toDisplay), error: null };
}

/**
 * Fetch hiring jobs for ALL competitors in an org, grouped by competitor_id.
 */
export async function getAllHiringJobs(
  supabase: SB,
  organizationId: string,
  options: { activeOnly?: boolean; limit?: number } = {}
): Promise<{ data: HiringJobRow[]; error: string | null }> {
  const db = supabase as unknown as SupabaseClient;
  let query = db
    .from("career_jobs")
    .select("*")
    .eq("organization_id", organizationId)
    .order("first_seen_at", { ascending: false })
    .limit(options.limit ?? 500);

  if (options.activeOnly !== false) {
    query = query.eq("is_active", true);
  }

  const { data, error } = await query;
  return {
    data: (data ?? []).map((row: any) => ({
      ...row,
      competitor_id: row.company_id,
      company_name: row.company_name,
      company_verified: null,
      posted_text: null,
      applicant_count: null,
      location: getActualHiringLocation(row),
    })) as unknown as HiringJobRow[],
    error: error?.message ?? null,
  };
}

/**
 * Build a summary of hiring activity for a competitor.
 */
export function buildHiringSummary(
  competitorId: string,
  jobs: HiringJobDisplay[],
  targets: HiringTargetRow[]
): HiringSummary {
  const now = Date.now();
  const day7 = now - 7 * 24 * 60 * 60 * 1000;
  const day30 = now - 30 * 24 * 60 * 60 * 1000;

  const newLast7Days = jobs.filter(j => j.firstSeenAt && new Date(j.firstSeenAt).getTime() > day7).length;
  const newLast30Days = jobs.filter(j => j.firstSeenAt && new Date(j.firstSeenAt).getTime() > day30).length;

  // Top locations
  const locationCounts = new Map<string, number>();
  jobs.forEach(j => {
    if (j.location) {
      locationCounts.set(j.location, (locationCounts.get(j.location) ?? 0) + 1);
    }
  });
  const topLocations = [...locationCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([loc]) => loc);

  // Top role keywords
  const roleCounts = new Map<string, number>();
  jobs.forEach(j => {
    const words = j.title.split(/[\s,/&-]+/).filter(w => w.length > 3);
    words.forEach(w => roleCounts.set(w, (roleCounts.get(w) ?? 0) + 1));
  });
  const topRoles = [...roleCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([role]) => role);

  const lastCrawledAt = targets
    .filter(t => t.competitor_id === competitorId && t.last_successful_crawl_at)
    .map(t => t.last_successful_crawl_at!)
    .sort()
    .pop() ?? null;

  return {
    competitorId,
    totalActive: jobs.filter(j => j.isActive).length,
    newLast7Days,
    newLast30Days,
    topLocations,
    topRoles,
    lastCrawledAt,
    jobs,
  };
}
