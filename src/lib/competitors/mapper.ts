import type { Competitor, ScrapingUrls } from "@/lib/competitors/types";
import type { CompetitorRow } from "@/lib/supabase/types";

type RecordValue = Record<string, unknown>;

function asRecord(value: unknown): RecordValue | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as RecordValue
    : null;
}

function firstString(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

function stringArray(...values: unknown[]): string[] {
  for (const value of values) {
    if (Array.isArray(value)) {
      return value.filter((item): item is string => typeof item === "string" && !!item.trim()).map(item => item.trim());
    }
  }
  return [];
}

/**
 * Convert both current nested source settings and legacy flat scraping_urls
 * keys into the stable app shape. Unknown keys are preserved for migrations.
 */
export function normalizeScrapingUrls(value: unknown): ScrapingUrls {
  const raw = asRecord(value) ?? {};
  const rawGovernance = asRecord(raw.governance);
  const rawNews = asRecord(raw.news);
  const rawLinkedIn = asRecord(raw.linkedin);
  const rawFinancial = asRecord(raw.financial);

  const governance = rawGovernance ? {
    boardUrls: stringArray(rawGovernance.boardUrls, rawGovernance.board_urls),
    executiveUrls: stringArray(rawGovernance.executiveUrls, rawGovernance.executive_urls),
    shareholderUrls: stringArray(rawGovernance.shareholderUrls, rawGovernance.shareholder_urls),
  } : undefined;

  const news = rawNews ? {
    newsUrls: stringArray(rawNews.newsUrls, rawNews.news_urls),
    acquisitionUrls: stringArray(rawNews.acquisitionUrls, rawNews.acquisition_urls),
    announcementUrls: stringArray(rawNews.announcementUrls, rawNews.announcement_urls),
  } : undefined;

  const companyUrl = firstString(rawLinkedIn?.companyUrl, rawLinkedIn?.company_url, raw.linkedin_company_url);
  const jobsUrl = firstString(rawLinkedIn?.jobsUrl, rawLinkedIn?.jobs_url, raw.linkedin_jobs_url);
  const postsUrl = firstString(rawLinkedIn?.postsUrl, rawLinkedIn?.posts_url, raw.linkedin_posts_url);
  const linkedin = companyUrl || jobsUrl || postsUrl
    ? { companyUrl, jobsUrl, postsUrl }
    : undefined;

  const financial = rawFinancial ? {
    irUrls: stringArray(rawFinancial.irUrls, rawFinancial.ir_urls),
    annualReportUrls: stringArray(rawFinancial.annualReportUrls, rawFinancial.annual_report_urls),
    quarterlyUrls: stringArray(rawFinancial.quarterlyUrls, rawFinancial.quarterly_urls),
    filingUrls: stringArray(rawFinancial.filingUrls, rawFinancial.filing_urls),
  } : undefined;

  return {
    ...raw,
    ...(governance ? { governance } : {}),
    ...(news ? { news } : {}),
    ...(linkedin ? { linkedin } : {}),
    ...(financial ? { financial } : {}),
  } as ScrapingUrls;
}

export function dbRowToCompetitor(row: CompetitorRow): Competitor {
  const extra = row as CompetitorRow & { logo_url?: string | null; core_services?:string[]; external_reference?:string };
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    isPrimary: row.is_primary ?? false,
    isTracked: row.is_tracked ?? true,
    status: row.status ?? "tracked",
    description: row.description ?? "",
    website: row.website ?? undefined,
    domain: row.domain,
    logo_url: extra.logo_url ?? null,
    revenue: row.revenue ?? undefined,
    revenueRaw: row.revenue_raw ?? undefined,
    employees: row.employees ?? undefined,
    employeesRaw: row.employees_raw ?? undefined,
    growth: row.growth ?? undefined,
    growthRaw: row.growth_raw ?? undefined,
    coreBusiness: extra.core_services ?? row.core_business ?? [],
    keyMarkets: row.key_markets ?? [],
    scrapingUrls: normalizeScrapingUrls(row.scraping_urls),
    addedAt: row.added_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    externalId: extra.external_reference ?? row.external_id ?? undefined,
  };
}
