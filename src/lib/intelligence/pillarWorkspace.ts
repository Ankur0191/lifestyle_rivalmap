import "server-only";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { EMPTY_PILLAR_COUNTS, type PillarCountMap, type TicPillarSlug, getDevelopmentSection } from "@/lib/intelligence/ticPillars";

type DbRow = Record<string, any>;

export type PillarCompetitor = {
  id: string;
  slug: string;
  name: string;
  domain: string | null;
  website: string | null;
  logoUrl: string | null;
  description: string | null;
  revenue: string | null;
  employees: string | null;
  coreBusiness: string[];
  keyMarkets: string[];
  isPrimary: boolean;
  isTracked: boolean;
};

export type PillarRecord = {
  id: string;
  title: string;
  summary: string;
  category: string;
  recordType: string;
  status: string | null;
  confidence: number | null;
  date: string | null;
  detectedAt: string | null;
  companyName: string;
  companySlug: string | null;
  geography: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  sourceTable: string;
  section: string;
  attributes: Record<string, string | number | boolean | null>;
};

export type PillarWorkspaceData = {
  records: PillarRecord[];
  competitors: PillarCompetitor[];
  generatedAt: string;
  coverageNote: string;
};

const text = (value: unknown): string => value == null ? "" : String(value).trim();
const nullableText = (value: unknown): string | null => text(value) || null;
const numberOrNull = (value: unknown): number | null => {
  if (value == null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

function newestDate(row: DbRow, fields: string[]): string | null {
  for (const field of fields) {
    const value = nullableText(row[field]);
    if (value) return value;
  }
  return null;
}

function buildCompanyLookups(competitors: PillarCompetitor[], rows: DbRow[]) {
  const byId = new Map<string, PillarCompetitor>();
  const byAlias = new Map<string, PillarCompetitor>();
  competitors.forEach((company) => {
    byId.set(company.id, company);
    [company.slug, company.name].forEach((alias) => byAlias.set(alias.toLowerCase(), company));
  });
  rows.forEach((company) => {
    const id = text(company.id);
    const slug = text(company.slug);
    const externalId = text(company.external_reference || company.external_id);
    const name = text(company.name);
    const current = competitors.find((item) => item.id === id);
    if (current) {
      [slug, externalId, name].filter(Boolean).forEach((alias) => byAlias.set(alias.toLowerCase(), current));
      if (externalId) byAlias.set(externalId.toLowerCase(), current);
    }
  });
  return { byId, byAlias };
}

function resolveCompany(row: DbRow, lookups: ReturnType<typeof buildCompanyLookups>) {
  const id = text(row.competitor_id || row.company_id);
  const alias = text(row.company_slug || row.slug || row.external_id || row.company_name || row.company || row.name);
  return lookups.byId.get(id) || lookups.byAlias.get(id.toLowerCase()) || lookups.byAlias.get(alias.toLowerCase()) || null;
}

function mapRow(
  row: DbRow,
  sourceTable: string,
  lookups: ReturnType<typeof buildCompanyLookups>,
  defaults: { recordType?: string; section?: string } = {},
): PillarRecord {
  const company = resolveCompany(row, lookups);
  const metadata = row.metadata && typeof row.metadata === "object" ? row.metadata as DbRow : {};
  const title = text(
    row.title || row.item_name || row.signal_title || row.metric_name || row.segment_name || row.equipment_name ||
    row.canonical_name || row.hostname || row.handle || row.author_username || row.tracked_handle || row.name ||
    row.subject_name || row.client_name || row.company || row.company_name || row.topic ||
    row.statement || row.guidance_text || row.post_text || row.source_title
  ) || "Intelligence record";
  const financialValue = (row.numeric_value ?? row.value) != null
    ? "Reported value: " + text(row.numeric_value ?? row.value) + (text(row.unit) ? " " + text(row.unit) : "")
    : row.revenue != null
      ? "Revenue: " + text(row.revenue) + (text(row.revenue_currency) ? " " + text(row.revenue_currency) : "")
      : "";
  const summary = text(
    row.summary || row.description || row.signal_summary || row.statement || row.post_text ||
    row.guidance_text || row.evidence_excerpt || row.snippet || row.content || row.business_line ||
    row.role || row.operational_role || row.assessment || row.why_it_matters || row.address || financialValue ||
    (row.metrics ? JSON.stringify(row.metrics) : "")
  );
  const category = text(row.category || row.event_type || row.signal_type || row.source_type || row.platform || row.asset_type || row.facility_type || row.segment_type || defaults.recordType) || "Intelligence";
  const date = newestDate(row, ["published_at", "document_date", "observed_at", "announced_at", "last_seen_at", "updated_at", "created_at", "first_seen_at", "posted_at"]);
  const detectedAt = newestDate(row, ["created_at", "first_seen_at", "observed_at", "last_seen_at"]);
  const sourceUrl = nullableText(row.source_url || metadata.source_url || row.article_source_url || row.url || row.article_url || row.post_url || row.profile_url || row.canonical_url || row.homepage_url || row.website);
  const sourceName = nullableText(row.source_title || row.article_source_name || row.source_name || row.publisher || row.platform || row.source_type || row.author_username);
  return {
    id: text(row.id) || sourceTable + "-" + title,
    title,
    summary,
    category,
    recordType: defaults.recordType || category,
    status: nullableText(row.status || row.extraction_status || row.verification_status || row.discovery_status || row.inventory_status),
    confidence: numberOrNull(row.confidence ?? row.confidence_score ?? row.reliability_score),
    date,
    detectedAt,
    companyName: company?.name || text(row.company_name || row.company || row.name) || "Unassigned company",
    companySlug: company?.slug || null,
    geography: nullableText(row.geography || row.location || row.city || row.country || row.region),
    sourceName,
    sourceUrl,
    sourceTable,
    section: defaults.section || (
      sourceTable.startsWith("financial_") ? "financials" :
      sourceTable.startsWith("governance_") || sourceTable === "pillar_governance_intelligence" ? "governance" :
      sourceTable.startsWith("social_") ? "social" :
      sourceTable.startsWith("technology_") || sourceTable.startsWith("industrial_") ? "technology" :
      (sourceTable === "hiring_jobs" || sourceTable === "career_jobs") ? "hiring" :
      sourceTable === "competitors" ? "overview" :
      sourceTable === "developments" ? getDevelopmentSection(row.category, row.event_type) :
      sourceTable === "news_events" ? "news" : "news"
    ),
    attributes: {
      value: numberOrNull(row.value ?? row.numeric_value ?? row.original_value ?? row.target_value ?? row.revenue),
      unit: nullableText(row.unit || row.target_unit || row.revenue_currency || row.original_currency || row.normalized_currency),
      metricName: nullableText(row.metric_name || row.signal_title || row.metric_code || row.topic),
      metricCode: nullableText(row.metric_code),
      textValue: nullableText(row.text_value),
      workforceBasis: nullableText(metadata.basis_note || metadata.extraction_note),
      workforceScope: nullableText(metadata.scope),
      fiscalYear: numberOrNull(row.fiscal_year),
      fiscalPeriod: nullableText(row.fiscal_period || row.period_type || row.guidance_period),
      segmentName: nullableText(row.segment_name || row.segment_type),
      growth: numberOrNull(row.revenue_growth ?? row.organic_growth ?? row.growth),
      margin: numberOrNull(row.operating_margin),
      validationStatus: nullableText(row.validation_status || row.extraction_status),
      platform: nullableText(row.platform),
      handle: nullableText(row.handle || row.author_username || row.tracked_handle),
      engagement: numberOrNull(row.applicant_count),
      employmentType: nullableText(row.employment_type),
      workArrangement: nullableText(row.work_arrangement),
      location: nullableText(row.location || row.city || row.country || row.region),
      manufacturer: nullableText(row.manufacturer),
      model: nullableText(row.model),
      assetType: nullableText(row.asset_type || row.category),
      facilityType: nullableText(row.facility_type),
      priority: nullableText(row.priority || row.severity),
      score: numberOrNull(row.score || row.confidence),
      recommendedAction: nullableText(row.recommended_action),
      opportunityType: nullableText(row.opportunity_type),
      targetCustomer: nullableText(row.target_customer_name || row.client_name),
      target: nullableText(row.target),
      sourceType: nullableText(row.source_type),
      author: nullableText(row.author_username || row.tracked_handle),
      isActive: typeof row.is_active === "boolean" ? row.is_active : null,
      importance: numberOrNull(row.importance || row.signal_strength),
      direction: nullableText(row.direction),
      eventType: nullableText(row.event_type),
      whyItMatters: nullableText(row.why_it_matters),
    },
  };
}

function sortNewest(records: PillarRecord[]): PillarRecord[] {
  return records.sort((a, b) => {
    const left = new Date(a.date || a.detectedAt || 0).getTime();
    const right = new Date(b.date || b.detectedAt || 0).getTime();
    return right - left;
  });
}

export async function getPillarWorkspaceData(organizationId: string, slug: string): Promise<PillarWorkspaceData> {
  const supabase = await createServerSupabaseClient() as any;
  const { data: competitorRows, error: competitorError } = await supabase
    .from("competitors")
    .select("*")
    .eq("organization_id", organizationId)
    .order("name", { ascending: true })
    .limit(200);
  if (competitorError) throw new Error("Could not load workspace providers: " + competitorError.message);

  const companies = (competitorRows || []) as DbRow[];
  const competitors: PillarCompetitor[] = companies.map((row) => ({
    id: text(row.id),
    slug: text(row.slug),
    name: text(row.name),
    domain: nullableText(row.domain),
    website: nullableText(row.website),
    logoUrl: nullableText(row.logo_url),
    description: nullableText(row.description),
    revenue: nullableText(row.revenue),
    employees: nullableText(row.employees),
    coreBusiness: Array.isArray(row.core_services ?? row.core_business) ? (row.core_services ?? row.core_business).map(text).filter(Boolean) : [],
    keyMarkets: Array.isArray(row.key_markets) ? row.key_markets.map(text).filter(Boolean) : [],
    isPrimary: Boolean(row.is_primary),
    isTracked: Boolean(row.is_tracked),
  }));
  const ids = companies.map((row) => text(row.id)).filter(Boolean);
  const companyKeys = [...new Set(companies.flatMap((row) => [row.id, row.external_reference, row.external_id, row.slug, row.name]).map(text).filter(Boolean))];
  const lookups = buildCompanyLookups(competitors, companies);

  const queryOrg = async (table: string, orderBy = "created_at", limit = 1000): Promise<DbRow[]> => {
    const { data, error } = await supabase.from(table).select("*").eq("organization_id", organizationId).order(orderBy, { ascending: false }).limit(limit);
    if (error) throw new Error("Could not load " + table + ": " + error.message);
    return (data || []) as DbRow[];
  };
  const queryOpportunityEvidence = async (): Promise<DbRow[]> => {
    const opportunities = await queryOrg("sales_opportunities", "created_at");
    const opportunityIds = opportunities.map((row) => text(row.id)).filter(Boolean);
    if (!opportunityIds.length) return [];
    const { data, error } = await supabase
      .from("opportunity_evidence")
      .select("*")
      .in("opportunity_id", opportunityIds)
      .order("created_at", { ascending: false })
      .limit(1000);
    if (error) throw new Error("Could not load opportunity evidence: " + error.message);
    return (data || []) as DbRow[];
  };
  const queryCompetitors = async (table: string, orderBy = "created_at", limit = 1000): Promise<DbRow[]> => {
    if (!ids.length) return [];
    const { data, error } = await supabase.from(table).select("*").eq("organization_id", organizationId).in("competitor_id", ids).order(orderBy, { ascending: false }).limit(limit);
    if (error) throw new Error("Could not load " + table + ": " + error.message);
    return (data || []) as DbRow[];
  };
  const queryCompanyKeys = async (table: string, orderBy = "created_at", limit = 1000): Promise<DbRow[]> => {
    if (!companyKeys.length) return [];
    const { data, error } = await supabase.from(table).select("*").in("company_id", companyKeys).order(orderBy, { ascending: false }).limit(limit);
    if (error) throw new Error("Could not load " + table + ": " + error.message);
    return (data || []) as DbRow[];
  };

  let records: PillarRecord[] = [];
  let coverageNote = "Records are drawn from this Lifestyle workspace and retain their original source and verification state.";

  const add = (rows: DbRow[], table: string, recordType?: string, section?: string) => {
    records.push(...rows.map((row) => mapRow(row, table, lookups, { recordType, section })));
  };
  const loadDevelopments = async (): Promise<DbRow[]> => {
    const { data, error } = await supabase
      .from("intelligence_items")
      .select("id, organization_id, competitor_id, title, summary, item_type, category, severity, confidence, source_title, source_url, source_published_at, detected_at, event_date, geography, business_line, function_area, why_it_matters, metadata")
      .eq("organization_id", organizationId)
      .order("detected_at", { ascending: false })
      .limit(1000);
    if (error) throw new Error("Could not load workspace intelligence items: " + error.message);
    return ((data || []) as DbRow[]).map((row) => ({
      ...row,
      company_id: row.competitor_id,
      company_name: "",
      event_type: row.item_type,
      published_at: row.source_published_at || (row.event_date ? String(row.event_date) + "T00:00:00.000Z" : row.detected_at),
      created_at: row.detected_at,
      source_type: row.item_type,
    }));
  };
  const loadNewsEvents = async () => {
    const events = await queryCompanyKeys("news_events", "created_at", 1000);
    const articleIds = [...new Set(events.map((row) => text(row.article_id)).filter(Boolean))];
    if (!articleIds.length) return events;
    const { data: articles, error } = await supabase
      .from("news_articles")
      .select("id, title, source_name, source_url, article_url")
      .in("id", articleIds);
    if (error) throw new Error("Could not load linked news articles: " + error.message);
    const byId = new Map<string, DbRow>((articles || []).map((article: DbRow) => [text(article.id), article]));
    return events.map((event) => {
      const article = byId.get(text(event.article_id));
      return {
        ...event,
        article_title: article?.title,
        article_source_name: article?.source_name,
        article_source_url: article?.article_url || article?.source_url,
      };
    });
  };
  const loadGovernance = async () => {
    const [board, executives, shareholders] = await Promise.all([
      queryOrg("governance_board_members", "created_at"),
      queryOrg("governance_executives", "created_at"),
      queryOrg("governance_shareholders", "created_at"),
    ]);
    add(board, "governance_board_members", "Board member", "governance");
    add(executives, "governance_executives", "Executive", "governance");
    add(shareholders, "governance_shareholders", "Shareholder", "governance");
  };
  const loadCompetitorProfiles = () => add(companies, "competitors", "Company profile", "overview");

  if (slug === "business-description") {
    loadCompetitorProfiles();
    coverageNote = "Provider profiles are sourced from this workspace registry. Profile completeness varies by company.";
  } else if (slug === "financial-intelligence") {
    const [documents, profiles, facts, ratios, segments, guidance, commentary, signals] = await Promise.all([
      queryCompetitors("financial_documents", "document_date", 2000),
      queryCompetitors("financial_entity_profiles", "updated_at", 1000),
      queryCompetitors("financial_facts", "period_end", 5000),
      queryCompetitors("financial_ratios", "as_of_date", 5000),
      queryCompetitors("financial_segments", "period_end", 2000),
      queryCompetitors("financial_guidance", "announced_at", 1000),
      queryCompetitors("financial_commentary", "created_at", 1000),
      queryCompetitors("financial_signals", "created_at", 1000),
    ]);
    add(profiles, "financial_entity_profiles", "Financial entity profile", "financials");
    add(documents, "financial_documents", "Financial disclosure", "financials");
    add(facts, "financial_facts", "Financial fact", "financials");
    add(ratios, "financial_ratios", "Financial ratio", "financials");
    add(segments, "financial_segments", "Financial segment", "financials");
    add(guidance, "financial_guidance", "Financial guidance", "financials");
    add(commentary, "financial_commentary", "Financial commentary", "financials");
    add(signals, "financial_signals", "Financial signal", "financials");
    if (documents.length && facts.length === 0) coverageNote = documents.length + " financial documents are connected, but no normalized financial facts have been extracted from those documents yet.";
    if (facts.length === 0 && documents.length === 0) coverageNote = "No financial disclosures have been connected to this workspace. Private providers remain visible with their source-coverage status.";
  } else if (slug === "ma-intelligence") {
    const [developments, events] = await Promise.all([loadDevelopments(), loadNewsEvents()]);
    add(developments.filter((row) => /m&a|acquisition|divest|merger|buyout/i.test(text(row.category) + " " + text(row.event_type) + " " + text(row.title))), "developments", "M&A development", "ma");
    add(events.filter((row) => /m&a|acquisition|divest|merger|buyout/i.test(text(row.category) + " " + text(row.event_type) + " " + text(row.title))), "news_events", "M&A news event", "ma");
    coverageNote = "M&A records are selected by transaction category and event language. Open the source record before treating a detected transaction as confirmed.";
  } else if (slug === "business-insights") {
    const [developments, events, notifications, hiring] = await Promise.all([
      loadDevelopments(),
      loadNewsEvents(),
      queryOrg("intelligence_notifications", "created_at"),
      queryOrg("career_jobs", "last_seen_at"),
    ]);
    add(developments, "developments", "Company development", "news");
    add(events, "news_events", "News event", "news");
    add(notifications, "intelligence_notifications", "Intelligence notification", "news");
    add(hiring, "hiring_jobs", "Hiring signal", "hiring");
    coverageNote = "This feed combines company developments, news-event classifications, workspace notifications and competitor hiring signals. A story may appear in more than one source system.";
  } else if (slug === "governance-intelligence") {
    await loadGovernance();
    coverageNote = "Board, executive and shareholder rows are shown separately so appointments, current roles and ownership disclosures are not conflated.";
  } else if (slug === "commercial-intelligence") {
    const [opportunities, developments, opportunityEvidence] = await Promise.all([
      queryOrg("sales_opportunities", "created_at"),
      loadDevelopments(),
      queryOpportunityEvidence(),
    ]);
    add(opportunities, "sales_opportunities", "Sales opportunity", "news");
    add(opportunityEvidence, "opportunity_evidence", "Opportunity evidence", "news");
    add(developments.filter((row) => /partnership|contract|customer win|commercial|award/i.test(text(row.category) + " " + text(row.event_type) + " " + text(row.title))), "developments", "Commercial development", "news");
    coverageNote = "Commercial opportunity records are leads for analyst qualification; they are not treated as signed contracts or realized revenue.";
  } else if (slug === "digital-social-intelligence") {
    const [profiles, posts, snapshots] = await Promise.all([
      queryOrg("social_profiles", "last_verified_at"),
      queryOrg("social_posts", "published_at"),
      queryOrg("social_post_engagement_snapshots", "snapshot_at"),
    ]);
    add(profiles, "social_profiles", "Social profile", "social");
    add(posts, "social_posts", "Social post", "social");
    add(snapshots, "social_post_engagement_snapshots", "Engagement snapshot", "social");
    coverageNote = "Public social posts and profile records are shown with platform, handle and collection metadata. Private or follower-only content is not inferred.";
  } else if (slug === "business-clients-intelligence") {
    const [opportunities, evidence] = await Promise.all([
      queryOrg("sales_opportunities", "created_at"),
      queryOpportunityEvidence(),
    ]);
    add(opportunities, "sales_opportunities", "Prospective buyer opportunity", "overview");
    add(evidence, "opportunity_evidence", "Opportunity evidence", "overview");
    coverageNote = records.length
      ? "The available data represents prospective buyer or sales opportunities. No dedicated confirmed-client relationship records are populated in this TIC database."
      : "No confirmed client or relationship records are populated in this TIC database yet. Do not interpret the absence of records as proof that no client relationships exist.";
  } else if (slug === "threat-predictive-ai") {
    const [developments, notifications] = await Promise.all([
      loadDevelopments(),
      queryOrg("intelligence_notifications", "created_at"),
    ]);
    add(developments.filter((row) => /regulat|sustainab|compliance|risk|investigation|penalty|legal/i.test(text(row.category) + " " + text(row.event_type) + " " + text(row.title) + " " + text(row.summary))), "developments", "Regulatory / risk development", "news");
    add(notifications.filter((row) => /operational|risk|threat|regulat|compliance|investigation|penalty|violation/i.test(text(row.pillar) + " " + text(row.event_type) + " " + text(row.title) + " " + text(row.summary))), "intelligence_notifications", "Operational risk notification", "news");
    coverageNote = "This is a watchlist of regulatory and operational-risk candidates. It is not a validated probability-of-risk model or an automated forecast.";
  } else if (slug === "corporate-intelligence") {
    loadCompetitorProfiles();
    await loadGovernance();
    const developments = await loadDevelopments();
    add(developments.filter((row) => /m&a|acquisition|divest|merger|leadership|appointment|corporate/i.test(text(row.category) + " " + text(row.event_type) + " " + text(row.title))), "developments", "Corporate development", "news");
    coverageNote = "Corporate context combines the company registry with recorded governance and corporate-change disclosures. It does not imply a complete legal-entity graph.";
  } else if (slug === "technology-intelligence") {
    const [assets, findings, facilities, equipment] = await Promise.all([
      queryOrg("technology_assets", "last_seen_at"),
      queryOrg("technology_intelligence_findings", "observed_at"),
      queryOrg("industrial_facilities", "last_seen_at"),
      queryOrg("industrial_equipment_inventory", "last_seen_at"),
    ]);
    add(assets, "technology_assets", "Technology asset", "technology");
    add(findings, "technology_intelligence_findings", "Technology / industrial finding", "technology");
    add(facilities, "industrial_facilities", "Industrial facility", "technology");
    add(equipment, "industrial_equipment_inventory", "Industrial equipment", "technology");
    coverageNote = "Observed technology assets and industrial capability candidates are evidence-backed leads. A discovered facility or technology is not automatically proof of ownership or deployment.";
  } else if (slug === "market-competitive") {
    const [developments, events] = await Promise.all([loadDevelopments(), loadNewsEvents()]);
    loadCompetitorProfiles();
    add(developments, "developments", "Competitive development", "news");
    add(events, "news_events", "Competitive news event", "news");
    coverageNote = "Market coverage combines tracked provider profiles and developments matched to this workspace's company identifiers.";
  }

  const sortedRecords = sortNewest(records);
  const recordCounts = new Map<string, number>();
  sortedRecords.forEach((record) => {
    if (record.companySlug) recordCounts.set(record.companySlug, (recordCounts.get(record.companySlug) || 0) + 1);
  });
  competitors.sort((a, b) =>
    (recordCounts.get(b.slug) || 0) - (recordCounts.get(a.slug) || 0) ||
    Number(b.isPrimary) - Number(a.isPrimary) ||
    a.name.localeCompare(b.name)
  );

  return {
    records: sortedRecords,
    competitors,
    generatedAt: new Date().toISOString(),
    coverageNote,
  };
}

export async function getTicPillarCounts(
  supabaseInput: unknown,
  organizationId: string,
  competitors: DbRow[],
  developments: DbRow[],
): Promise<PillarCountMap> {
  const supabase = supabaseInput as any;
  const ids = competitors.map((row) => text(row.id)).filter(Boolean);
  const companyKeys = [...new Set(competitors.flatMap((row) => [row.id, row.external_id, row.slug, row.name]).map(text).filter(Boolean))];

  const countOrg = async (table: string, extra?: { column: string; value: string }) => {
    try {
      let query = supabase.from(table).select("id", { count: "exact", head: true }).eq("organization_id", organizationId);
      if (extra) query = query.eq(extra.column, extra.value);
      const { count, error } = await query;
      if (error) return 0;
      return Number(count || 0);
    } catch { return 0; }
  };
  const countCompetitor = async (table: string) => {
    if (!ids.length) return 0;
    try {
      const { count, error } = await supabase.from(table).select("id", { count: "exact", head: true }).eq("organization_id", organizationId).in("competitor_id", ids);
      if (error) return 0;
      return Number(count || 0);
    } catch { return 0; }
  };
  const countCompany = async (table: string) => {
    if (!companyKeys.length) return 0;
    try {
      const { count, error } = await supabase.from(table).select("id", { count: "exact", head: true }).in("company_id", companyKeys);
      if (error) return 0;
      return Number(count || 0);
    } catch { return 0; }
  };

  const [
    financialDocuments, financialProfiles, financialFacts, financialRatios, financialSegments, financialGuidance, financialCommentary, financialSignals,
    board, executives, shareholders, opportunities, socialProfiles, socialPosts, socialSnapshots, allNotifications, operationalNotifications,
    technologyAssets, technologyFindings, facilities, equipment, newsEvents,
  ] = await Promise.all([
    countCompetitor("financial_documents"), countCompetitor("financial_entity_profiles"), countCompetitor("financial_facts"), countCompetitor("financial_ratios"),
    countCompetitor("financial_segments"), countCompetitor("financial_guidance"), countCompetitor("financial_commentary"), countCompetitor("financial_signals"),
    countOrg("governance_board_members"), countOrg("governance_executives"), countOrg("governance_shareholders"),
    countOrg("sales_opportunities"), countOrg("social_profiles"), countOrg("social_posts"),
    countOrg("social_post_engagement_snapshots"), countOrg("intelligence_notifications"),
    countOrg("intelligence_notifications", { column: "pillar", value: "operational" }),
    countOrg("technology_assets"), countOrg("technology_intelligence_findings"), countOrg("industrial_facilities"),
    countOrg("industrial_equipment_inventory"), countCompany("news_events"),
  ]);

  let opportunityEvidence = 0;
  try {
    const { data: opportunityRows, error: opportunityError } = await supabase
      .from("sales_opportunities")
      .select("id")
      .eq("organization_id", organizationId);
    if (!opportunityError && opportunityRows?.length) {
      const { count, error } = await supabase
        .from("opportunity_evidence")
        .select("id", { count: "exact", head: true })
        .in("opportunity_id", opportunityRows.map((row: DbRow) => text(row.id)));
      if (!error) opportunityEvidence = Number(count || 0);
    }
  } catch {
    opportunityEvidence = 0;
  }
  const commercialDevelopments = developments.filter((row) => /partnership|contract|customer win|commercial|award/i.test(text(row.category) + " " + text(row.event_type) + " " + text(row.title))).length;
  const governanceCount = board + executives + shareholders;
  const regulatoryCount = developments.filter((row) => /regulat|compliance|risk|investigation|penalty|legal/i.test(text(row.category) + " " + text(row.event_type))).length;
  const maDevelopmentCount = developments.filter((row) => /m&a|acquisition|divest|merger|buyout/i.test(text(row.category) + " " + text(row.event_type))).length;
  let mnaNewsEventCount = 0;
  if (companyKeys.length) {
    try {
      const { data: eventRows, error } = await supabase
        .from("news_events")
        .select("category,event_type,title,summary")
        .in("company_id", companyKeys)
        .limit(1000);
      if (!error) {
        mnaNewsEventCount = (eventRows || []).filter((row: DbRow) =>
          /m&a|acquisition|divest|merger|buyout/i.test(text(row.category) + " " + text(row.event_type) + " " + text(row.title) + " " + text(row.summary))
        ).length;
      }
    } catch { mnaNewsEventCount = 0; }
  }
  const maCount = maDevelopmentCount + mnaNewsEventCount;
  const corporateDevelopments = developments.filter((row) => /m&a|acquisition|divest|merger|leadership|appointment|corporate/i.test(text(row.category) + " " + text(row.event_type) + " " + text(row.title))).length;
  const businessInsightCount = developments.length + newsEvents + allNotifications;

  const counts: PillarCountMap = { ...EMPTY_PILLAR_COUNTS };
  counts["business-description"] = competitors.length;
  counts["financial-intelligence"] = financialDocuments + financialProfiles + financialFacts + financialRatios + financialSegments + financialGuidance + financialCommentary + financialSignals;
  counts["ma-intelligence"] = maCount;
  counts["business-insights"] = businessInsightCount;
  counts["governance-intelligence"] = governanceCount;
  counts["commercial-intelligence"] = opportunities + opportunityEvidence + commercialDevelopments;
  counts["digital-social-intelligence"] = socialProfiles + socialPosts + socialSnapshots;
  // This workspace has opportunity leads, but no populated confirmed-client relationship table.
  counts["business-clients-intelligence"] = opportunities + opportunityEvidence;
  counts["threat-predictive-ai"] = regulatoryCount + operationalNotifications;
  counts["corporate-intelligence"] = competitors.length + governanceCount + corporateDevelopments;
  counts["technology-intelligence"] = technologyAssets + technologyFindings + facilities + equipment;
  counts["market-competitive"] = competitors.length + developments.length + newsEvents;
  return counts;
}
