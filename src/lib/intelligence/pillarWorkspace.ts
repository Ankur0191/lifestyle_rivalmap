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
  const publicMetrics = row.public_metrics && typeof row.public_metrics === "object"
    ? row.public_metrics as DbRow
    : {};
  const title = text(
    row.title || row.item_name || row.signal_title || row.metric_name || row.segment_name || row.equipment_name ||
    row.canonical_name || row.hostname || row.handle || row.author_username || row.tracked_handle || row.name ||
    row.subject_name || row.client_name || row.company || row.company_name || row.topic ||
    row.technology_name || row.entity_name || row.partner_name || row.programme_name ||
    row.acquirer_name || row.target_name || row.statement || row.guidance_text || row.post_text || row.source_title
  ) || "Intelligence record";
  const financialValue = (row.numeric_value ?? row.value) != null
    ? "Reported value: " + text(row.numeric_value ?? row.value) + (text(row.unit) ? " " + text(row.unit) : "")
    : row.revenue != null
      ? "Revenue: " + text(row.revenue) + (text(row.revenue_currency) ? " " + text(row.revenue_currency) : "")
      : "";
  const summary = text(
    row.summary || row.description || row.signal_summary || row.statement || row.post_text ||
    row.guidance_text || row.evidence_excerpt || row.snippet || row.content || row.business_line ||
    row.role || row.operational_role || row.reasoning || row.mitigation || row.outcome ||
    row.value_proposition || row.assessment || row.why_it_matters || row.address || financialValue ||
    (row.metrics ? JSON.stringify(row.metrics) : "")
  );
  const category = text(row.category || row.event_type || row.signal_type || row.deal_type || row.movement_type ||
    row.relationship_type || row.subject_type || row.entity_type || row.technology_category ||
    row.change_type || row.source_type || row.platform || row.asset_type || row.facility_type ||
    row.segment_type || defaults.recordType) || "Intelligence";
  const date = newestDate(row, ["published_at", "document_date", "observed_at", "announced_at", "announced_on", "effective_from", "effective_at", "appointed_on", "assessed_at", "reported_at", "last_seen_at", "updated_at", "created_at", "first_seen_at", "posted_at"]);
  const detectedAt = newestDate(row, ["detected_at", "created_at", "first_seen_at", "observed_at", "last_seen_at"]);
  const sourceUrl = nullableText(row.source_url || metadata.source_url || row.article_source_url || row.url || row.article_url || row.post_url || row.profile_url || row.canonical_url || row.homepage_url || row.website);
  const sourceName = nullableText(row.source_title || row.article_source_name || row.source_name || row.publisher || row.platform || row.source_type || row.author_username);
  return {
    id: text(row.id) || sourceTable + "-" + title,
    title,
    summary,
    category,
    recordType: defaults.recordType || category,
    status: nullableText(row.status || row.deal_status || row.relationship_status || row.entity_status || row.extraction_status || row.verification_status || row.discovery_status || row.inventory_status || row.assessment),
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
      platform: nullableText(row.platform || row.platform_name),
      handle: nullableText(row.handle || row.author_username || row.tracked_handle),
      authorUsername: nullableText(row.author_username),
      trackedHandle: nullableText(row.tracked_handle),
      externalId: nullableText(row.external_id),
      postType: nullableText(row.post_type),
      isThreadReply: Boolean(row.is_thread_reply),
      isThreadAncestor: Boolean(row.is_thread_ancestor),
      conversationRootExternalId: nullableText(row.conversation_root_external_id),
      parentExternalId: nullableText(row.parent_external_id),
      xReplyCount: numberOrNull(publicMetrics.replies),
      likeCount: numberOrNull(publicMetrics.likes),
      repostCount: numberOrNull(publicMetrics.reposts),
      viewCount: numberOrNull(publicMetrics.views),
      verificationNotes: nullableText(metadata.verification_notes),
      isEnabled: typeof row.is_enabled === "boolean" ? row.is_enabled : null,
      engagement: numberOrNull(row.applicant_count),
      employmentType: nullableText(row.employment_type),
      workArrangement: nullableText(row.work_arrangement),
      location: nullableText(row.location || row.city || row.country || row.region),
      manufacturer: nullableText(row.manufacturer),
      model: nullableText(row.model),
      technologyName: nullableText(row.technology_name),
      technologyCategory: nullableText(row.technology_category),
      changeType: nullableText(row.change_type),
      version: nullableText(row.version),
      assetType: nullableText(row.asset_type || row.category || row.technology_category),
      facilityType: nullableText(row.facility_type),
      relationshipType: nullableText(row.relationship_type),
      assessment: nullableText(row.assessment),
      subjectType: nullableText(row.subject_type),
      roleTitle: nullableText(row.role_title),
      ownershipPercent: numberOrNull(row.ownership_percent),
      buyerFitScore: numberOrNull(row.buyer_fit_score),
      opportunityTimingScore: numberOrNull(row.opportunity_timing_score),
      partnerName: nullableText(row.partner_name),
      priority: nullableText(row.priority || row.severity),
      score: numberOrNull(row.score ?? row.confidence ?? row.buyer_fit_score ?? row.opportunity_timing_score),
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
  const lookups = buildCompanyLookups(competitors, companies);

  const queryOrg = async (table: string, orderBy = "created_at", limit = 1000): Promise<DbRow[]> => {
    const rows: DbRow[] = [];
    const pageSize = 1000;
    for (let offset = 0; offset < limit; offset += pageSize) {
      const pageLimit = Math.min(pageSize, limit - offset);
      const { data, error } = await supabase
        .from(table)
        .select("*")
        .eq("organization_id", organizationId)
        .order(orderBy, { ascending: false })
        .range(offset, offset + pageLimit - 1);
      if (error) throw new Error("Could not load " + table + ": " + error.message);
      rows.push(...((data || []) as DbRow[]));
      if (!data || data.length < pageLimit) break;
    }
    return rows;
  };
  const queryCompetitors = async (table: string, orderBy = "created_at", limit = 1000): Promise<DbRow[]> => {
    if (!ids.length) return [];
    const { data, error } = await supabase.from(table).select("*").eq("organization_id", organizationId).in("competitor_id", ids).order(orderBy, { ascending: false }).limit(limit);
    if (error) throw new Error("Could not load " + table + ": " + error.message);
    return (data || []) as DbRow[];
  };
  const queryPillarDomain = async (table: string, orderBy = "created_at", limit = 2000): Promise<DbRow[]> => {
    const rows = await queryOrg(table, orderBy, limit);
    const itemIds = [...new Set(rows.map((row) => text(row.intelligence_item_id)).filter(Boolean))];
    const itemsById = new Map<string, DbRow>();
    if (itemIds.length) {
      const { data, error } = await supabase
        .from("intelligence_items")
        .select("*")
        .eq("organization_id", organizationId)
        .in("id", itemIds);
      if (error) throw new Error("Could not load linked intelligence items for " + table + ": " + error.message);
      (data || []).forEach((item: DbRow) => itemsById.set(text(item.id), item));
    }
    return rows.map((row) => {
      const item = itemsById.get(text(row.intelligence_item_id));
      const generatedTitle = row.subject_name && row.role_title
        ? text(row.subject_name) + " — " + text(row.role_title)
        : row.acquirer_name && row.target_name
          ? text(row.acquirer_name) + " transaction involving " + text(row.target_name)
          : row.technology_name || row.entity_name || row.metric_name || row.programme_name || row.client_name || row.partner_name;
      const generatedSummary = row.reasoning || row.mitigation || row.outcome || row.value_proposition || row.business_model;
      return {
        ...(item || {}),
        ...row,
        competitor_id: row.competitor_id || item?.competitor_id || null,
        company_id: row.competitor_id || item?.competitor_id || null,
        company_name: row.company_name || row.client_name || row.partner_name || "",
        title: item?.title || row.title || generatedTitle || "Intelligence record",
        summary: item?.summary || row.summary || generatedSummary || "",
        category: row.deal_type || row.movement_type || row.signal_type || row.threat_type ||
          row.subject_type || row.entity_type || row.relationship_type || row.technology_category ||
          row.change_type || row.metric_code || item?.category || item?.item_type || "Intelligence",
        event_type: item?.item_type || row.subject_type || row.relationship_type || row.deal_type ||
          row.movement_type || row.change_type || null,
        source_title: item?.source_title || row.source_title,
        source_url: item?.source_url || row.source_url || row.url || row.profile_url,
        published_at: row.announced_at || row.announced_on || row.effective_from || row.effective_at ||
          row.appointed_on || row.observed_at || row.assessed_at || item?.source_published_at ||
          item?.event_date || item?.detected_at || row.created_at,
        detected_at: item?.detected_at || row.observed_at || row.assessed_at || row.created_at,
        created_at: row.created_at || item?.created_at,
        status: row.deal_status || row.relationship_status || row.entity_status || row.assessment ||
          item?.verification_status || null,
        confidence: row.confidence ?? item?.confidence ?? item?.confidence_score ?? null,
      };
    });
  };
  const loadNewsArticles = async (): Promise<DbRow[]> => {
    const articles = await queryOrg("news_engine_articles", "published_at", 1500);
    return articles.map((row) => ({
      ...row,
      company_id: row.competitor_id,
      summary: row.content,
      source_title: row.source_name,
      source_url: row.source_url,
      created_at: row.discovered_at || row.updated_at || row.created_at,
    }));
  };
  const loadCommercialGraph = async () => {
    const [relationshipRows, eventRows, assessmentRows] = await Promise.all([
      queryOrg("commercial_relationships", "created_at", 1500),
      queryOrg("relationship_events", "detected_at", 1000),
      queryOrg("prospect_assessments", "assessed_at", 500),
    ]);
    const entityIds = [...new Set([
      ...relationshipRows.flatMap((row) => [row.source_entity_id, row.target_entity_id]),
      ...eventRows.flatMap((row) => [row.customer_entity_id, row.provider_entity_id, row.previous_provider_entity_id]),
      ...assessmentRows.map((row) => row.entity_id),
    ].map(text).filter(Boolean))];
    const entitiesById = new Map<string, DbRow>();
    if (entityIds.length) {
      const { data, error } = await supabase
        .from("ecosystem_entities")
        .select("id,name,canonical_domain,entity_kind")
        .eq("organization_id", organizationId)
        .in("id", entityIds)
        .limit(1000);
      if (error) throw new Error("Could not load commercial graph entities: " + error.message);
      (data || []).forEach((entity: DbRow) => entitiesById.set(text(entity.id), entity));
    }
    const relationshipRecords = relationshipRows
      .filter((row) => text(row.relationship_type) !== "links_to")
      .map((row) => {
        const source = entitiesById.get(text(row.source_entity_id));
        const target = entitiesById.get(text(row.target_entity_id));
        const sourceMatches = source && resolveCompany({ name: source.name }, lookups);
        const targetMatches = target && resolveCompany({ name: target.name }, lookups);
        const owner = sourceMatches ? source : targetMatches ? target : source || target;
        const relationship = text(row.relationship_type).replace(/_/g, " ");
        return {
          ...row,
          company_name: owner?.name || "",
          title: [source?.name, relationship, target?.name].filter(Boolean).join(" "),
          summary: row.reasoning || ("Relationship assessment: " + text(row.assessment || "not supplied") + "."),
          category: row.relationship_type,
          event_type: row.assessment,
          published_at: row.announced_on || row.effective_from || row.created_at,
          source_url: row.metadata?.source_url || null,
          source_title: row.metadata?.source_name || null,
        };
      });
    const eventRecords = eventRows.map((row) => {
      const customer = entitiesById.get(text(row.customer_entity_id));
      const provider = entitiesById.get(text(row.provider_entity_id));
      const previousProvider = entitiesById.get(text(row.previous_provider_entity_id));
      const owner = (provider && resolveCompany({ name: provider.name }, lookups) ? provider : null) ||
        (customer && resolveCompany({ name: customer.name }, lookups) ? customer : null) || provider || customer;
      return {
        ...row,
        company_name: owner?.name || "",
        title: row.summary || [customer?.name, text(row.event_type).replace(/_/g, " "), provider?.name].filter(Boolean).join(" ") || "Relationship event",
        summary: row.summary || "",
        category: row.event_type,
        event_type: row.event_type,
        published_at: row.announced_on || row.effective_from || row.detected_at || row.created_at,
        source_url: row.event_metadata?.source_url || null,
        source_title: row.event_metadata?.source_name || null,
        previous_provider_name: previousProvider?.name || null,
      };
    });
    const prospectRecords = assessmentRows.map((row) => {
      const entity = entitiesById.get(text(row.entity_id));
      const reasons = Array.isArray(row.reasons) ? row.reasons.join("; ") :
        typeof row.reasons === "string" ? row.reasons : row.reasons ? JSON.stringify(row.reasons) : "";
      return {
        ...row,
        company_name: entity?.name || "",
        title: "Prospect assessment · " + (entity?.name || "Entity not identified"),
        summary: reasons || "A prospect assessment has been recorded for this entity.",
        category: row.category || "Prospect assessment",
        event_type: "prospect_assessment",
        published_at: row.assessed_at || row.created_at,
        score: row.buyer_fit_score,
        confidence: row.relationship_confidence,
      };
    });
    return { relationships: relationshipRecords, events: eventRecords, prospects: prospectRecords };
  };

  let records: PillarRecord[] = [];
  let coverageNote = "Records are drawn from this Lifestyle workspace and retain their original source and verification state.";

  const add = (rows: DbRow[], table: string, recordType?: string, section?: string) => {
    records.push(...rows.map((row) => mapRow(row, table, lookups, { recordType, section })));
  };
  const loadDevelopments = async (): Promise<DbRow[]> => {
    const { data, error } = await supabase
      .from("intelligence_items")
      .select("id, organization_id, competitor_id, pillar_id, pillar:pillars(code,name), title, summary, item_type, category, severity, confidence, source_title, source_url, source_published_at, detected_at, event_date, geography, business_line, function_area, why_it_matters, metadata")
      .eq("organization_id", organizationId)
      .order("detected_at", { ascending: false })
      .limit(1000);
    if (error) throw new Error("Could not load workspace intelligence items: " + error.message);
    const rows: DbRow[] = ((data || []) as DbRow[]).map((row): DbRow => ({
      ...row,
      company_id: row.competitor_id,
      company_name: "",
      event_type: row.item_type,
      published_at: row.source_published_at || (row.event_date ? String(row.event_date) + "T00:00:00.000Z" : row.detected_at),
      created_at: row.detected_at,
      source_type: row.item_type,
    }));
    // Technology-classified records belong only in the Digital Technology pillar.
    if (slug === "technology-intelligence") return rows;
    return rows.filter((row) => {
      const classifications = [row.pillar?.code, row.category, row.item_type, row.event_type]
        .map((value) => text(value).toLowerCase().replace(/[_-]+/g, " "));
      const technologyClassified = classifications.some((value) => value.includes("technology"));
      const technologyHeadline = /^technology\s+(added|removed|version changed|changed|detected|updated)\b/i.test(text(row.title));
      return !technologyClassified && !technologyHeadline;
    });
  };
  const loadGovernance = async () => {
    const governance = await queryPillarDomain("pillar_governance_intelligence", "created_at", 1500);
    add(governance, "pillar_governance_intelligence", "Governance record", "governance");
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
    const [deals, developments] = await Promise.all([
      queryPillarDomain("pillar_ma_intelligence", "announced_at", 1500),
      loadDevelopments(),
    ]);
    add(deals, "pillar_ma_intelligence", "M&A transaction", "ma");
    const linkedItemIds = new Set(deals.map((row) => text(row.intelligence_item_id)).filter(Boolean));
    add(developments.filter((row) =>
      /m&a|acquisition|divest|merger|buyout/i.test(text(row.category) + " " + text(row.event_type) + " " + text(row.title)) &&
      !linkedItemIds.has(text(row.id))
    ), "developments", "M&A development", "ma");
    coverageNote = "Transaction records combine structured deal data and linked source intelligence. An announced transaction is not treated as completed unless the source record says so.";
  } else if (slug === "business-insights") {
    const [developments, articles, notifications, hiring] = await Promise.all([
      loadDevelopments(),
      loadNewsArticles(),
      queryOrg("intelligence_notifications", "created_at").then((rows) => rows.filter((row) => row.pillar !== "digital")),
      queryOrg("career_jobs", "last_seen_at"),
    ]);
    add(developments, "developments", "Company development", "news");
    add(articles, "news_engine_articles", "News article", "news");
    add(notifications, "intelligence_notifications", "Intelligence notification", "news");
    add(hiring, "career_jobs", "Hiring signal", "hiring");
    coverageNote = "This feed combines normalized company developments, collected news articles, workspace notifications and verified career-job rows. A story may appear in more than one source system.";
  } else if (slug === "governance-intelligence") {
    await loadGovernance();
    coverageNote = "Board, executive and shareholder rows are shown separately so appointments, current roles and ownership disclosures are not conflated.";
  } else if (slug === "commercial-intelligence") {
    const [graph, developments, feedback] = await Promise.all([
      loadCommercialGraph(),
      loadDevelopments(),
      queryPillarDomain("pillar_commercial_feedback", "created_at", 1000),
    ]);
    add(graph.relationships, "commercial_relationships", "Commercial relationship", "news");
    add(graph.events, "relationship_events", "Relationship event", "news");
    add(graph.prospects, "prospect_assessments", "Prospect assessment", "overview");
    add(feedback, "pillar_commercial_feedback", "Commercial feedback", "news");
    add(developments.filter((row) => /partnership|contract|customer win|commercial|award/i.test(text(row.category) + " " + text(row.event_type) + " " + text(row.title))), "developments", "Commercial development", "news");
    coverageNote = "Commercial coverage combines assessed partner and service relationships, relationship events, prospect scores, feedback records and source-published commercial developments. Candidate relationships are not presented as signed contracts.";
  } else if (slug === "digital-social-intelligence") {
    const [profiles, posts, snapshots, digitalRecords] = await Promise.all([
      queryOrg("social_profiles", "updated_at"),
      // Load the complete workspace collection so thread parents and all captured replies
      // are available together for reliable grouping in the pillar view.
      queryOrg("social_posts", "published_at", 5000),
      queryOrg("social_post_engagement_snapshots", "snapshot_at"),
      queryPillarDomain("pillar_digital_social_intelligence", "observed_at", 1500),
    ]);
    add(profiles, "social_profiles", "Social profile", "social");
    add(posts, "social_posts", "Social post", "social");
    add(snapshots, "social_post_engagement_snapshots", "Engagement snapshot", "social");
    // Technology stack observations are displayed only in Technology Intelligence.
    const socialOnlyRecords = digitalRecords.filter((row) =>
      !text(row.technology_name) && !text(row.technology_category) && !text(row.change_type)
    );
    add(socialOnlyRecords, "pillar_digital_social_intelligence", "Digital / social signal", "social");
    coverageNote = "Public social profiles, posts, engagement snapshots and recorded digital-platform changes are shown with their original verification state. Private or follower-only content is not inferred.";
  } else if (slug === "business-clients-intelligence") {
    const [graph, clientRows] = await Promise.all([
      loadCommercialGraph(),
      queryPillarDomain("pillar_business_client_intelligence", "created_at", 1000),
    ]);
    add(graph.prospects, "prospect_assessments", "Prospective buyer assessment", "overview");
    add(graph.relationships, "commercial_relationships", "Relationship candidate", "overview");
    add(graph.events, "relationship_events", "Client / provider relationship event", "overview");
    add(clientRows, "pillar_business_client_intelligence", "Client / partner record", "overview");
    coverageNote = records.length
      ? "The available data represents scored prospects and assessed client / provider relationship candidates. A candidate or graph edge is not proof of a signed client engagement."
      : "No scored prospect or confirmed client relationship records are connected yet. Do not interpret the absence of records as proof that no client relationships exist.";
  } else if (slug === "threat-predictive-ai") {
    const [developments, notifications, threatRows] = await Promise.all([
      loadDevelopments(),
      queryOrg("intelligence_notifications", "created_at"),
      queryPillarDomain("pillar_threat_intelligence", "created_at", 1000),
    ]);
    add(threatRows, "pillar_threat_intelligence", "Threat assessment", "news");
    add(developments.filter((row) => /regulat|sustainab|compliance|risk|investigation|penalty|legal/i.test(text(row.category) + " " + text(row.event_type) + " " + text(row.title) + " " + text(row.summary))), "developments", "Regulatory / risk development", "news");
    add(notifications.filter((row) => row.pillar !== "digital" && /operational|risk|threat|regulat|compliance|investigation|penalty|violation/i.test(text(row.pillar) + " " + text(row.event_type) + " " + text(row.title) + " " + text(row.summary))), "intelligence_notifications", "Operational risk notification", "news");
    coverageNote = "This is a watchlist of sourced regulatory and operational-risk candidates, including any structured assessments. It is not a validated probability-of-risk model or an automated forecast.";
  } else if (slug === "corporate-intelligence") {
    loadCompetitorProfiles();
    const [governance, corporateRows, developments] = await Promise.all([
      queryPillarDomain("pillar_governance_intelligence", "created_at", 1000),
      queryPillarDomain("pillar_corporate_intelligence", "created_at", 1000),
      loadDevelopments(),
    ]);
    add(governance, "pillar_governance_intelligence", "Governance record", "governance");
    add(corporateRows, "pillar_corporate_intelligence", "Corporate entity record", "governance");
    add(developments.filter((row) => /m&a|acquisition|divest|merger|leadership|appointment|corporate/i.test(text(row.category) + " " + text(row.event_type) + " " + text(row.title))), "developments", "Corporate development", "news");
    coverageNote = "Corporate context combines the workspace company registry, sourced legal-entity records, structured governance disclosures and corporate-change intelligence. It does not imply a complete legal-entity graph.";
  } else if (slug === "technology-intelligence") {
    const [digitalRecords, developments] = await Promise.all([
      queryPillarDomain("pillar_digital_social_intelligence", "observed_at", 1500),
      loadDevelopments(),
    ]);
    add(digitalRecords, "pillar_digital_social_intelligence", "Digital / technology finding", "technology");
    add(developments.filter((row) => /technology|digital|software|platform|artificial intelligence|\bai\b|cyber|cloud|app|innovation/i.test(text(row.category) + " " + text(row.event_type) + " " + text(row.title) + " " + text(row.summary))), "developments", "Technology development", "technology");
    coverageNote = "Technology coverage uses structured digital-channel and technology observations plus source-published innovation developments. An observed product or platform is not automatically proof of ownership or deployment.";
  } else if (slug === "market-competitive") {
    const [developments, articles] = await Promise.all([loadDevelopments(), loadNewsArticles()]);
    loadCompetitorProfiles();
    add(developments, "developments", "Competitive development", "news");
    add(articles, "news_engine_articles", "Competitive news article", "news");
    coverageNote = "Market coverage combines tracked provider profiles, normalized developments and collected news articles matched to this workspace's company identifiers.";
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

  const countOrg = async (
    table: string,
    extra?: { column: string; value: string },
    exclude?: { column: string; value: string },
  ) => {
    try {
      let query = supabase.from(table).select("id", { count: "exact", head: true }).eq("organization_id", organizationId);
      if (extra) query = query.eq(extra.column, extra.value);
      if (exclude) query = query.neq(exclude.column, exclude.value);
      const { count, error } = await query;
      if (error) return 0;
      return Number(count || 0);
    } catch { return 0; }
  };
  const countCompetitor = async (table: string) => {
    if (!ids.length) return 0;
    try {
      const { count, error } = await supabase.from(table).select("id", { count: "exact", head: true })
        .eq("organization_id", organizationId).in("competitor_id", ids);
      if (error) return 0;
      return Number(count || 0);
    } catch { return 0; }
  };

  const [
    financialDocuments, financialProfiles, financialFacts, financialRatios, financialSegments,
    financialGuidance, financialCommentary, financialSignals, governanceRecords, socialProfiles,
    socialPosts, socialSnapshots, notifications, operationalNotifications, careerJobs,
    maRecords, newsArticles, commercialRelationships, relationshipEvents, prospectAssessments,
    commercialFeedback, clientRecords, threatRecords, corporateRecords, digitalRecords,
  ] = await Promise.all([
    countCompetitor("financial_documents"),
    countCompetitor("financial_entity_profiles"),
    countCompetitor("financial_facts"),
    countCompetitor("financial_ratios"),
    countCompetitor("financial_segments"),
    countCompetitor("financial_guidance"),
    countCompetitor("financial_commentary"),
    countCompetitor("financial_signals"),
    countOrg("pillar_governance_intelligence"),
    countOrg("social_profiles"),
    countOrg("social_posts"),
    countOrg("social_post_engagement_snapshots"),
    countOrg("intelligence_notifications"),
    countOrg("intelligence_notifications", { column: "pillar", value: "operational" }),
    countOrg("career_jobs"),
    countOrg("pillar_ma_intelligence"),
    countOrg("news_engine_articles"),
    countOrg("commercial_relationships", undefined, { column: "relationship_type", value: "links_to" }),
    countOrg("relationship_events"),
    countOrg("prospect_assessments"),
    countOrg("pillar_commercial_feedback"),
    countOrg("pillar_business_client_intelligence"),
    countOrg("pillar_threat_intelligence"),
    countOrg("pillar_corporate_intelligence"),
    countOrg("pillar_digital_social_intelligence"),
  ]);

  const commercialDevelopments = developments.filter((row) =>
    /partnership|contract|customer win|commercial|award/i.test(text(row.category) + " " + text(row.event_type) + " " + text(row.title))
  ).length;
  const regulatoryCount = developments.filter((row) =>
    /regulat|compliance|risk|investigation|penalty|legal/i.test(text(row.category) + " " + text(row.event_type) + " " + text(row.title))
  ).length;
  const maDevelopmentCount = developments.filter((row) =>
    /m&a|acquisition|divest|merger|buyout/i.test(text(row.category) + " " + text(row.event_type) + " " + text(row.title))
  ).length;
  const corporateDevelopments = developments.filter((row) =>
    /m&a|acquisition|divest|merger|leadership|appointment|corporate/i.test(text(row.category) + " " + text(row.event_type) + " " + text(row.title))
  ).length;
  const technologyDevelopments = developments.filter((row) =>
    /technology|digital|software|platform|artificial intelligence|\\bai\\b|cyber|cloud|innovation/i.test(text(row.category) + " " + text(row.event_type) + " " + text(row.title))
  ).length;

  const counts: PillarCountMap = { ...EMPTY_PILLAR_COUNTS };
  counts["business-description"] = competitors.length;
  counts["financial-intelligence"] = financialDocuments + financialProfiles + financialFacts + financialRatios + financialSegments + financialGuidance + financialCommentary + financialSignals;
  counts["ma-intelligence"] = Math.max(maRecords, maDevelopmentCount);
  counts["business-insights"] = developments.length + newsArticles + notifications + careerJobs;
  counts["governance-intelligence"] = governanceRecords;
  counts["commercial-intelligence"] = commercialRelationships + relationshipEvents + commercialFeedback + commercialDevelopments;
  counts["digital-social-intelligence"] = socialProfiles + socialPosts + socialSnapshots + digitalRecords;
  counts["business-clients-intelligence"] = prospectAssessments + clientRecords;
  counts["threat-predictive-ai"] = threatRecords + regulatoryCount + operationalNotifications;
  counts["corporate-intelligence"] = competitors.length + governanceRecords + corporateRecords + corporateDevelopments;
  counts["technology-intelligence"] = digitalRecords + technologyDevelopments;
  counts["market-competitive"] = competitors.length + developments.length + newsArticles;
  return counts;
}
