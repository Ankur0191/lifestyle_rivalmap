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

export type HiringAnalyticsJob = {
  id?: string;
  title: string;
  location: string | null;
  firstSeenAt: string;
  canonicalUrl?: string | null;
  companyName?: string | null;
  isActive?: boolean;
};
export type HiringLocationCount = { location: string; count: number };
export type HiringSeniorityCount = { level: string; count: number; sharePercent: number };

export type HiringAnalytics = {
  totalActive: number;
  newLast7Days: number;
  previous7Days: number;
  weeklyChangePercent: number | null;
  newLast30Days: number;
  previous30Days: number;
  monthlyChangePercent: number | null;
  topLocations: string[];
  topLocationCounts: HiringLocationCount[];
  seniorityBreakdown: HiringSeniorityCount[];
  dominantSeniority: string | null;
  leadershipRoleCount: number;
  leadershipRoles: HiringAnalyticsJob[];
  comparisonNote: string;
};

export type HiringSummary = HiringAnalytics & {
  competitorId: string;
  topRoles: string[];
  lastCrawledAt: string | null;
  jobs: HiringJobDisplay[];
};

export function classifyHiringSeniority(title: string): string {
  const value = title.normalize("NFKC").toLocaleLowerCase();
  if (/\b(chief|ceo|cfo|cto|coo|cmo|cio|chro|president|vice president|vp|director|head of|managing director|general manager|country manager|global capability center)\b/.test(value)) {
    return "Director / Executive";
  }
  if (/\b(manager|supervisor)\b/.test(value)) return "Manager";
  if (/\b(senior|sr\.?|lead|principal|staff)\b/.test(value)) return "Senior / Lead";
  if (/\b(junior|jr\.?|intern|internship|trainee|graduate|entry[\s-]?level|apprentice)\b/.test(value)) {
    return "Early Career";
  }
  return "Mid-level / Specialist";
}

export function isHiringLeadershipRole(title: string): boolean {
  return /\b(chief|ceo|cfo|cto|coo|cmo|cio|chro|president|vice president|vp|director|head of|managing director|general manager|country manager|global capability center)\b/i.test(title);
}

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
export function buildHiringAnalytics(jobs: readonly HiringAnalyticsJob[], now = Date.now()): HiringAnalytics {
  const activeJobs = jobs.filter(job => job.isActive !== false);
  const day = 24 * 60 * 60 * 1000;
  const current7Start = now - 7 * day;
  const previous7Start = now - 14 * day;
  const current30Start = now - 30 * day;
  const previous30Start = now - 60 * day;
  const firstSeen = (job: HiringAnalyticsJob) => {
    const timestamp = new Date(job.firstSeenAt).getTime();
    return Number.isFinite(timestamp) ? timestamp : 0;
  };
  const newLast7Days = activeJobs.filter(job => firstSeen(job) >= current7Start && firstSeen(job) <= now).length;
  const previous7Days = activeJobs.filter(job => firstSeen(job) >= previous7Start && firstSeen(job) < current7Start).length;
  const newLast30Days = activeJobs.filter(job => firstSeen(job) >= current30Start && firstSeen(job) <= now).length;
  const previous30Days = activeJobs.filter(job => firstSeen(job) >= previous30Start && firstSeen(job) < current30Start).length;

  const locationCounts = new Map<string, number>();
  const seniorityCounts = new Map<string, number>();
  for (const job of activeJobs) {
    const location = cleanText(job.location);
    if (location) locationCounts.set(location, (locationCounts.get(location) ?? 0) + 1);
    const level = classifyHiringSeniority(job.title ?? "");
    seniorityCounts.set(level, (seniorityCounts.get(level) ?? 0) + 1);
  }

  const topLocationCounts = [...locationCounts.entries()]
    .map(([location, count]) => ({ location, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const seniorityBreakdown = [...seniorityCounts.entries()]
    .map(([level, count]) => ({
      level,
      count,
      sharePercent: activeJobs.length ? Math.round((count / activeJobs.length) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.count - a.count);
  const leadershipRoles = activeJobs
    .filter(job => isHiringLeadershipRole(job.title))
    .sort((a, b) => firstSeen(b) - firstSeen(a))
    .slice(0, 6);

  return {
    totalActive: activeJobs.length,
    newLast7Days,
    previous7Days,
    weeklyChangePercent: previous7Days > 0
      ? Math.round(((newLast7Days - previous7Days) / previous7Days) * 1000) / 10
      : null,
    newLast30Days,
    previous30Days,
    monthlyChangePercent: previous30Days > 0
      ? Math.round(((newLast30Days - previous30Days) / previous30Days) * 1000) / 10
      : null,
    topLocations: topLocationCounts.map(item => item.location),
    topLocationCounts,
    seniorityBreakdown,
    dominantSeniority: seniorityBreakdown[0]?.level ?? null,
    leadershipRoleCount: activeJobs.filter(job => isHiringLeadershipRole(job.title)).length,
    leadershipRoles,
    comparisonNote: "Period movement is based on first_seen_at (when RivalMap first detected a listing), not the employer's original posting date. Historical backfills can skew week-on-week and month-on-month percentages.",
  };
}

export function buildHiringSummary(
  competitorId: string,
  jobs: HiringJobDisplay[],
  targets: HiringTargetRow[]
): HiringSummary {
  const analytics = buildHiringAnalytics(jobs);
  const roleCounts = new Map<string, number>();
  jobs.forEach(job => {
    const words = job.title.split(/[\s,/&-]+/).filter(word => word.length > 3);
    words.forEach(word => roleCounts.set(word, (roleCounts.get(word) ?? 0) + 1));
  });
  const topRoles = [...roleCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([role]) => role);
  const lastCrawledAt = targets
    .filter(target => target.competitor_id === competitorId && target.last_successful_crawl_at)
    .map(target => target.last_successful_crawl_at!)
    .sort()
    .pop() ?? null;
  return { ...analytics, competitorId, topRoles, lastCrawledAt, jobs };
}
