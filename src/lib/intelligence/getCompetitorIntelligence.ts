import { competitorRepository } from "@/lib/competitors/repository";
import type { Competitor } from "@/lib/competitors/types";
import { dbRowToCompetitor } from "@/lib/competitors/mapper";
import { getMockGovernance } from "@/data/mockGovernance";
import { REAL_GOVERNANCE, hasRealGovernance } from "@/data/realGovernance";
import { MOCK_INTELLIGENCE } from "@/data/mockIntelligence";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type {
  CompetitorIntelligence,
  GovernanceIntelligence,
  GovernancePerson,
  GovernanceShareholder,
  IntelligenceSource,
  IntelligenceStatus,
  NewsItem,
} from "@/lib/intelligence/types";
import type { IntelligenceSignal } from "@/lib/types";
import type { CompetitorRow, DevelopmentRow } from "@/lib/supabase/types";
import { formatPublishedDate, isVerifiedPublicationDateSource } from "@/lib/dateFormat";
import { getActualHiringLocation } from "@/lib/supabase/queries/hiring";

type AnyRow = Record<string, any>;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function getMockSignalsForCompetitor(slug: string): IntelligenceSignal[] {
  return MOCK_INTELLIGENCE.filter(signal => signal.company.slug === slug);
}

function normalizeSourceType(value: unknown): IntelligenceSource["type"] {
  const allowed = new Set(["annual_report", "company_website", "press_release", "regulatory", "news", "linkedin", "demo"]);
  const sourceType = String(value ?? "").toLowerCase();
  return allowed.has(sourceType) ? sourceType as IntelligenceSource["type"] : "company_website";
}

function mapSignal(row: DevelopmentRow): IntelligenceSignal {
  const details = row.details && typeof row.details === "object" && !Array.isArray(row.details)
    ? row.details as Record<string, unknown>
    : {};
  const hasVerifiedPublicationDate = isVerifiedPublicationDateSource(details.date_source);

  return {
    id: row.id,
    company: { name: row.company_name, slug: row.company_id },
    pillar: row.category,
    type: row.event_type,
    category: row.category,
    title: row.title,
    summary: row.summary,
    whyItMatters: row.why_it_matters || undefined,
    date: hasVerifiedPublicationDate ? formatPublishedDate(row.published_at) : "Date unavailable",
    geography: row.geography || undefined,
    businessLine: row.business_line || undefined,
    source: {
      name: row.source_title || row.source_type || "Source not specified",
      url: row.source_url || undefined,
      ...(hasVerifiedPublicationDate && row.published_at ? { publishedAt: row.published_at } : {}),
    },
  };
}

function mapDatabaseGovernance(
  competitorName: string,
  boardRows: AnyRow[],
  executiveRows: AnyRow[],
  shareholderRows: AnyRow[],
  sourceRows: AnyRow[],
): GovernanceIntelligence | undefined {
  if (boardRows.length + executiveRows.length + shareholderRows.length === 0) return undefined;

  const sources = new Map<string, AnyRow>(sourceRows.map(source => [source.id, source]));
  const sourceFor = (sourceId: string | null | undefined, fallbackId: string): IntelligenceSource => {
    const source = sourceId ? sources.get(sourceId) : undefined;
    return {
      id: source?.id ?? sourceId ?? fallbackId,
      title: source?.title ?? competitorName + " governance record",
      ...(source?.url ? { url: source.url } : {}),
      type: normalizeSourceType(source?.type),
      ...(source?.published_at ? { publishedAt: source.published_at } : {}),
      ...(source?.extracted_evidence ? { extractedEvidence: source.extracted_evidence } : {}),
    };
  };

  const toHighlight = (row: AnyRow) => {
    if (!row.highlight_importance && !row.highlight_signal_type && !row.highlight_reason) return undefined;
    const importanceValues = new Set(["critical", "high", "medium", "normal"]);
    const signalValues = new Set(["new", "change", "risk", "opportunity", "watch", "positive", "negative"]);
    const importance = String(row.highlight_importance ?? "normal").toLowerCase();
    const signalType = String(row.highlight_signal_type ?? "").toLowerCase();
    return {
      importance: (importanceValues.has(importance) ? importance : "normal") as "critical" | "high" | "medium" | "normal",
      ...(signalValues.has(signalType) ? { signalType: signalType as "new" | "change" | "risk" | "opportunity" | "watch" | "positive" | "negative" } : {}),
      ...(row.highlight_reason ? { reason: String(row.highlight_reason) } : {}),
    };
  };

  const boardMembers: GovernancePerson[] = boardRows.map(row => ({
    id: row.id,
    name: row.name,
    role: row.role,
    ...(row.sub_role ? { subRole: row.sub_role } : {}),
    ...(row.since ? { since: row.since } : {}),
    ...(row.nationality ? { nationality: row.nationality } : {}),
    ...(row.profile_url ? { profileUrl: row.profile_url } : {}),
    ...(toHighlight(row) ? { highlight: toHighlight(row) } : {}),
    source: sourceFor(row.source_id, row.id),
  }));

  const executives: GovernancePerson[] = executiveRows.map(row => ({
    id: row.id,
    name: row.name,
    role: row.role,
    ...(row.sub_role ? { subRole: row.sub_role } : {}),
    ...(row.since ? { since: row.since } : {}),
    ...(row.profile_url ? { profileUrl: row.profile_url } : {}),
    source: sourceFor(row.source_id, row.id),
  }));

  const shareholders: GovernanceShareholder[] = shareholderRows.map(row => ({
    id: row.id,
    name: row.name,
    percentage: Number(row.percentage ?? 0),
    ...(row.previous_percentage != null ? { previousPercentage: Number(row.previous_percentage) } : {}),
    ...(row.as_of_date ? { asOfDate: row.as_of_date } : {}),
    ...(toHighlight(row) ? { highlight: toHighlight(row) } : {}),
    source: sourceFor(row.source_id, row.id),
  }));

  const rankedShareholders = [...shareholders].sort((a, b) => b.percentage - a.percentage);
  const leader = rankedShareholders[0];
  const ownershipConcentration = rankedShareholders.slice(0, 5).reduce((sum, holder) => sum + holder.percentage, 0);
  const updatedTimestamps = [...boardRows, ...executiveRows, ...shareholderRows]
    .map(row => String(row.updated_at ?? row.created_at ?? ""))
    .filter(Boolean)
    .sort();

  return {
    boardMembers,
    executives,
    shareholders,
    updatedAt: updatedTimestamps.at(-1) ?? new Date().toISOString(),
    metrics: {
      boardCount: boardMembers.length,
      executiveCount: executives.length,
      csuiteCount: executives.filter(person => /chief|c-suite|\bceo\b|\bcfo\b|\bcto\b|\bcmo\b/i.test(person.role)).length,
      largestShareholder: leader ? `${leader.name} (${leader.percentage.toFixed(2)}%)` : "—",
      ownershipConcentration: Math.round(ownershipConcentration * 100) / 100,
    },
  };
}

function mapNewsItem(event: AnyRow, article: AnyRow | undefined): NewsItem {
  const dateSource = article?.date_source ?? "unknown";
  const hasVerifiedPublicationDate = isVerifiedPublicationDateSource(dateSource);
  const publishedAt = hasVerifiedPublicationDate ? article?.published_at : undefined;
  const sourceTitle = article?.source_name ?? "News source";
  return {
    id: event.id,
    title: event.title || article?.title || "Untitled news event",
    ...(event.summary ? { summary: event.summary } : {}),
    ...(article?.article_url ? { url: article.article_url } : {}),
    ...(publishedAt ? { publishedAt } : {}),
    dateSource,
    category: event.category || event.event_type || "News",
    source: {
      id: article?.id ?? event.article_id ?? event.id,
      title: article?.title || sourceTitle,
      ...(article?.article_url ? { url: article.article_url } : {}),
      type: "news",
      ...(publishedAt ? { publishedAt } : {}),
    },
  };
}

/**
 * Build detail-page intelligence from the same Supabase UUID used by the
 * governance, hiring and technology tables. Slugs are resolved before any
 * UUID-constrained query, so values like "sgs" never reach uuid columns.
 */
export async function getCompetitorIntelligence(competitorIdOrSlug: string, resolvedCompetitor?: Competitor): Promise<CompetitorIntelligence> {
  let dbCompetitor: CompetitorRow | null = null;
  let competitor = resolvedCompetitor ?? competitorRepository.getById(competitorIdOrSlug) ?? competitorRepository.getBySlug(competitorIdOrSlug);
  let supabase: any = null;

  try {
    supabase = await createServiceRoleClient();
    let competitorQuery = supabase.from("competitors").select("*");
    competitorQuery = UUID_RE.test(competitorIdOrSlug)
      ? competitorQuery.eq("id", competitorIdOrSlug)
      : competitorQuery.eq("slug", competitorIdOrSlug);
    const { data, error } = await competitorQuery.limit(1).maybeSingle();
    if (error) throw error;
    if (data) {
      dbCompetitor = data as CompetitorRow;
      competitor = dbRowToCompetitor(dbCompetitor);
    }
  } catch (error) {
    console.error("[CompetitorIntelligence] Could not resolve database competitor.", error);
  }

  if (!competitor) throw new Error(`Competitor not found: ${competitorIdOrSlug}`);

  const slug = competitor.slug;
  const organizationId = dbCompetitor?.organization_id;
  const liveCompetitorId = dbCompetitor?.id ?? (UUID_RE.test(competitor.id) ? competitor.id : null);
  const companyKeys = [...new Set([slug, competitor.externalId].filter((value): value is string => !!value))];

  let signals = getMockSignalsForCompetitor(slug);
  let governance: GovernanceIntelligence | undefined =
    hasRealGovernance(slug) ? REAL_GOVERNANCE[slug] : getMockGovernance(slug);
  let news: CompetitorIntelligence["news"];
  let linkedin: CompetitorIntelligence["linkedin"];
  let liveGovernanceCount = 0;
  let liveNewsCount = 0;
  let liveLinkedInCount = 0;
  let liveDevelopmentsCount = 0;
  let latestLiveTimestamp: string | undefined;

  if (supabase && dbCompetitor && liveCompetitorId) {
    const jobsQuery = (supabase as any).from("career_jobs").select("*")
      .eq("company_id", liveCompetitorId)
      .eq("organization_id", organizationId)
      .order("last_seen_at", { ascending: false }).limit(300);
    const [boardResult, executiveResult, shareholdersResult, developmentsResult, newsEventsResult, jobsResult] = await Promise.all([
      supabase.from("governance_board_members").select("*").eq("competitor_id", liveCompetitorId).order("name"),
      supabase.from("governance_executives").select("*").eq("competitor_id", liveCompetitorId).order("name"),
      supabase.from("governance_shareholders").select("*").eq("competitor_id", liveCompetitorId).order("percentage", { ascending: false }),
      supabase.from("developments").select("*").in("company_id", companyKeys).order("published_at", { ascending: false }).limit(500),
      supabase.from("news_events").select("*").in("company_id", companyKeys).order("created_at", { ascending: false }).limit(300),
      organizationId ? jobsQuery.eq("organization_id", organizationId) : jobsQuery,
    ]);

    for (const [label, result] of [
      ["governance_board_members", boardResult],
      ["governance_executives", executiveResult],
      ["governance_shareholders", shareholdersResult],
      ["developments", developmentsResult],
      ["news_events", newsEventsResult],
      ["career_jobs", jobsResult],
    ] as const) {
      if (result.error) console.error(`[CompetitorIntelligence] ${label} query failed:`, result.error.message);
    }

    const boardRows = (boardResult.data ?? []) as AnyRow[];
    const executiveRows = (executiveResult.data ?? []) as AnyRow[];
    const shareholderRows = (shareholdersResult.data ?? []) as AnyRow[];
    const developmentRows = (developmentsResult.data ?? []) as DevelopmentRow[];
    const newsEvents = (newsEventsResult.data ?? []) as AnyRow[];
    const jobs = (jobsResult.data ?? []) as AnyRow[];

    liveGovernanceCount = boardRows.length + executiveRows.length + shareholderRows.length;
    liveNewsCount = newsEvents.length;
    liveLinkedInCount = jobs.filter(job => String(job.source_type ?? "").toLowerCase() === "linkedin").length;
    liveDevelopmentsCount = developmentRows.length;

    const timestampRows: AnyRow[] = [
      ...boardRows,
      ...executiveRows,
      ...shareholderRows,
      ...(developmentRows as AnyRow[]),
      ...newsEvents,
      ...jobs,
    ];
    const latestTimestamps = timestampRows
      .map(row => String(row.updated_at ?? row.created_at ?? row.published_at ?? row.last_seen_at ?? ""))
      .filter(Boolean)
      .sort();
    latestLiveTimestamp = latestTimestamps.at(-1);

    const sourceIds = [...new Set([
      ...boardRows, ...executiveRows, ...shareholderRows,
    ].map(row => row.source_id).filter((value): value is string => typeof value === "string" && !!value))];
    let sourceRows: AnyRow[] = [];
    if (sourceIds.length > 0) {
      const { data, error } = await supabase.from("intelligence_sources").select("*").in("id", sourceIds);
      if (error) console.error("[CompetitorIntelligence] Source lookup failed:", error.message);
      sourceRows = (data ?? []) as AnyRow[];
    }

    const databaseGovernance = mapDatabaseGovernance(competitor.name, boardRows, executiveRows, shareholderRows, sourceRows);
    if (databaseGovernance) governance = databaseGovernance;

    if (developmentRows.length > 0) signals = developmentRows.map(mapSignal);

    if (newsEvents.length > 0) {
      const articleIds = [...new Set(newsEvents.map(event => event.article_id).filter((value): value is string => typeof value === "string" && !!value))];
      let articles: AnyRow[] = [];
      if (articleIds.length > 0) {
        const { data, error } = await supabase.from("news_articles").select("*").in("id", articleIds);
        if (error) console.error("[CompetitorIntelligence] News article lookup failed:", error.message);
        articles = (data ?? []) as AnyRow[];
      }
      const articleMap = new Map<string, AnyRow>(articles.map(article => [article.id, article]));
      const items = newsEvents.map(event => mapNewsItem(event, event.article_id ? articleMap.get(event.article_id) : undefined));
      const acquisitions = items.filter(item => /acquisition|merger|buyout|divest|m&a/i.test(`${item.category} ${item.title}`));
      const announcements = items.filter(item => /announcement|press release|announces|announced/i.test(`${item.category} ${item.title}`));
      news = {
        articles: items,
        acquisitions,
        announcements,
        updatedAt: items.map(item => item.publishedAt).filter((value): value is string => !!value).sort().at(-1) ?? new Date().toISOString(),
      };
    }

    if (liveLinkedInCount > 0 || competitor.scrapingUrls?.linkedin?.companyUrl || competitor.scrapingUrls?.linkedin?.jobsUrl) {
      const recentJobs = jobs
        .filter(job => String(job.source_type ?? "").toLowerCase() === "linkedin")
        .map(job => {
          const actualLocation = getActualHiringLocation(job);
          return {
            id: job.id,
            title: job.title,
            ...(actualLocation ? { location: actualLocation } : {}),
            ...(job.posted_at ? { postedAt: job.posted_at } : {}),
            ...(job.canonical_url ? { url: job.canonical_url } : {}),
          };
        });
      linkedin = {
        recentJobs,
        recentPosts: [],
        updatedAt: jobs.map(job => job.last_seen_at ?? job.updated_at).filter(Boolean).sort().at(-1) ?? new Date().toISOString(),
      };
    }
  }

  const governanceConfigured = !!(
    liveGovernanceCount ||
    competitor.scrapingUrls?.governance?.boardUrls?.length ||
    competitor.scrapingUrls?.governance?.executiveUrls?.length ||
    competitor.scrapingUrls?.governance?.shareholderUrls?.length
  );
  const newsConfigured = !!(
    liveNewsCount ||
    liveDevelopmentsCount ||
    competitor.scrapingUrls?.news?.newsUrls?.length ||
    competitor.scrapingUrls?.news?.acquisitionUrls?.length ||
    competitor.scrapingUrls?.news?.announcementUrls?.length
  );
  const linkedinConfigured = !!(
    liveLinkedInCount ||
    competitor.scrapingUrls?.linkedin?.companyUrl ||
    competitor.scrapingUrls?.linkedin?.jobsUrl ||
    competitor.scrapingUrls?.linkedin?.postsUrl
  );

  const statusFor = (available: boolean, configured: boolean): IntelligenceStatus =>
    available ? "available" : configured ? "pending" : "not_configured";

  const hasLiveData = liveGovernanceCount + liveNewsCount + liveLinkedInCount + liveDevelopmentsCount > 0;
  const isMock = !hasLiveData;

  return {
    competitorId: competitor.id,
    signals,
    governance,
    news,
    linkedin,
    updatedAt: latestLiveTimestamp ?? competitor.updatedAt,
    status: hasLiveData ? "available" : "pending",
    isMock,
    sectionStatus: {
      governance: statusFor(liveGovernanceCount > 0 || !!(governance && hasRealGovernance(slug)), governanceConfigured),
      news: statusFor(liveNewsCount > 0 || liveDevelopmentsCount > 0, newsConfigured),
      linkedin: statusFor(liveLinkedInCount > 0, linkedinConfigured),
    },
  };
}
