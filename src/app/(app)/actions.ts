"use server";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { HiringJobRow, TechnologyAssetRow, TechnologyObservationRow, TechnologyDetectionRow, DevelopmentRow, CompetitorRow, TechnologyIntelligenceFindingRow, IndustrialFacilityRow, IndustrialEquipmentInventoryRow } from "@/lib/supabase/types";
import { resolveTenant } from "@/lib/tenant/resolveTenant";
import { getTenantContext } from "@/lib/tenant/getTenantContext";
import { fetchDashboardDataForOrganization } from "@/lib/intelligence/dashboardData";

// These server actions use the Service Role key only after verifying the signed-in
// member's workspace, and every read is explicitly scoped to that organization.

export async function fetchAllHiringJobs(): Promise<HiringJobRow[]> {
  const { tenant, serverUser } = await getTenantContext();
  if (!tenant || !serverUser || serverUser.member?.organizationId !== tenant.id) {
    throw new Error("You do not have access to the active workspace.");
  }

  const supabase = await createServerSupabaseClient() as unknown as SupabaseClient;
  const pageSize = 1000;
  const rows: any[] = [];
  let offset = 0;

  // Use stable pagination instead of a single 2,500-row response. Supabase /
  // PostgREST can cap responses, which previously hid part of large career
  // datasets such as SGS's 3,963 active openings.
  while (true) {
    const { data, error } = await supabase
      .from("career_jobs")
      .select("id, organization_id, company_id, company_name, source_type, external_job_id, title, canonical_url, description, location, posted_at, employment_type, work_arrangement, department, first_seen_at, last_seen_at, last_changed_at, is_active, content_hash, raw_data, created_at, updated_at")
      .eq("organization_id", tenant.id)
      .eq("is_active", true)
      .order("company_name", { ascending: true })
      .order("first_seen_at", { ascending: false })
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) throw new Error("Could not load workforce openings: " + error.message);
    const page = data ?? [];
    rows.push(...page);
    if (page.length < pageSize) break;
    offset += page.length;
  }

  return rows.map((job: any) => {
    const raw = job.raw_data && typeof job.raw_data === "object"
      ? job.raw_data as Record<string, unknown>
      : {};
    return {
      id: job.id,
      organization_id: job.organization_id,
      competitor_id: job.company_id,
      source_type: job.source_type,
      external_job_id: job.external_job_id,
      title: job.title,
      canonical_url: job.canonical_url,
      company_name: job.company_name,
      company_verified: null,
      description: job.description,
      location: job.location,
      department: job.department ?? (typeof raw.department === "string" ? raw.department : null),
      category: typeof raw.category === "string" ? raw.category : null,
      posted_text: null,
      posted_at: job.posted_at,
      applicant_count: null,
      employment_type: job.employment_type,
      work_arrangement: job.work_arrangement,
      first_seen_at: job.first_seen_at,
      last_seen_at: job.last_seen_at,
      last_changed_at: job.last_changed_at,
      is_active: job.is_active,
      content_hash: job.content_hash,
      raw_data: job.raw_data,
      created_at: job.created_at,
      updated_at: job.updated_at,
    };
  }) as HiringJobRow[];
}

export async function fetchFinancialIntelligenceData() {
  const { tenant, serverUser } = await getTenantContext();
  if (!tenant || !serverUser || serverUser.member?.organizationId !== tenant.id) {
    throw new Error("You do not have access to the active workspace.");
  }

  const supabase = await createServerSupabaseClient() as unknown as SupabaseClient;
  const organizationId = tenant.id;

  const [
    competitorsResult,
    profilesResult,
    factsResult,
    ratiosResult,
    documentsResult,
    sourcesResult,
    signalsResult,
    commentaryResult,
    guidanceResult,
    segmentsResult,
    careerJobsResult,
  ] = await Promise.all([
    supabase.from("competitors")
      .select("id, organization_id, name, slug, domain, website, description, provider_type, is_tracked, is_primary, core_services, key_markets, metadata")
      .eq("organization_id", organizationId).eq("is_tracked", true).order("name"),
    supabase.from("financial_entity_profiles")
      .select("*").eq("organization_id", organizationId),
    supabase.from("financial_facts")
      .select("*").eq("organization_id", organizationId).order("period_end", { ascending: false }).limit(5000),
    supabase.from("financial_ratios")
      .select("*").eq("organization_id", organizationId).order("as_of_date", { ascending: false }).limit(5000),
    supabase.from("financial_documents")
      .select("*").eq("organization_id", organizationId).order("document_date", { ascending: false }).limit(2000),
    supabase.from("intelligence_sources")
      .select("*").eq("organization_id", organizationId).order("created_at", { ascending: false }).limit(3000),
    supabase.from("financial_signals")
      .select("*").eq("organization_id", organizationId).order("created_at", { ascending: false }).limit(1000),
    supabase.from("financial_commentary")
      .select("*").eq("organization_id", organizationId).order("created_at", { ascending: false }).limit(1000),
    supabase.from("financial_guidance")
      .select("*").eq("organization_id", organizationId).order("announced_at", { ascending: false }).limit(1000),
    supabase.from("financial_segments")
      .select("*").eq("organization_id", organizationId).order("period_end", { ascending: false }).limit(2000),
    supabase.from("career_jobs")
      .select("id, company_id, company_name, title, location, posted_at, employment_type, work_arrangement, department, seniority, first_seen_at, last_seen_at, is_active, source_type, canonical_url")
      .eq("organization_id", organizationId).eq("is_active", true)
      .order("last_seen_at", { ascending: false }).limit(2500),
  ]);

  const results = [
    ["competitors", competitorsResult],
    ["financial profiles", profilesResult],
    ["financial facts", factsResult],
    ["financial ratios", ratiosResult],
    ["financial documents", documentsResult],
    ["financial sources", sourcesResult],
    ["financial signals", signalsResult],
    ["financial commentary", commentaryResult],
    ["financial guidance", guidanceResult],
    ["financial segments", segmentsResult],
    ["career jobs", careerJobsResult],
  ] as const;

  for (const [label, result] of results) {
    if (result.error) throw new Error("Could not load " + label + ": " + result.error.message);
  }

  return {
    organizationId,
    organizationName: tenant.name,
    competitors: competitorsResult.data ?? [],
    profiles: profilesResult.data ?? [],
    facts: factsResult.data ?? [],
    ratios: ratiosResult.data ?? [],
    documents: documentsResult.data ?? [],
    sources: sourcesResult.data ?? [],
    signals: signalsResult.data ?? [],
    commentary: commentaryResult.data ?? [],
    guidance: guidanceResult.data ?? [],
    segments: segmentsResult.data ?? [],
    careerJobs: careerJobsResult.data ?? [],
    generatedAt: new Date().toISOString(),
  };
}

export async function fetchAllTechnologyData() {
  const { tenant, serverUser } = await getTenantContext();
  if (!tenant || !serverUser || serverUser.member?.organizationId !== tenant.id) {
    throw new Error("You do not have access to the active workspace.");
  }

  const supabase = await createServerSupabaseClient() as unknown as SupabaseClient;
  const organizationId = tenant.id;

  const [
    { data: assets, error: aErr },
    { data: competitorData, error: cErr },
    { data: findingsData, error: findingsError },
  ] = await Promise.all([
    supabase
      .from("technology_assets")
      .select("*")
      .eq("organization_id", organizationId)
      .order("hostname"),
    supabase
      .from("competitors")
      .select("id, name, domain, description, is_tracked, status")
      .eq("organization_id", organizationId)
      .order("name"),
    supabase
      .from("technology_intelligence_findings")
      .select("*")
      .eq("organization_id", organizationId)
      .order("observed_at", { ascending: false })
      .limit(2000),
  ]);

  if (aErr) throw new Error(aErr.message);
  if (cErr) throw new Error(cErr.message);
  if (findingsError) throw new Error(findingsError.message);

  const findings = (findingsData ?? []) as TechnologyIntelligenceFindingRow[];
  const assetsList = (assets as TechnologyAssetRow[] | null) ?? [];
  const competitors = (competitorData ?? []) as Pick<CompetitorRow, "id" | "name" | "domain" | "description" | "is_tracked" | "status">[];
  if (assetsList.length === 0) {
    return { assets: [], obs: [], dets: [], competitors, findings };
  }

  const assetIds = assetsList.map((asset) => asset.id);
  const chunkArray = <T,>(arr: T[], size: number): T[][] =>
    Array.from({ length: Math.ceil(arr.length / size) }, (_, i) => arr.slice(i * size, (i + 1) * size));

  // Keep the number of in-flight requests bounded. Sequential network round-trips
  // for each ID chunk made this page wait tens of seconds from the Vercel region.
  const readChunks = async <T,>(
    chunks: string[][],
    readChunk: (chunk: string[]) => Promise<T[]>,
  ): Promise<T[]> => {
    if (chunks.length === 0) return [];
    const output: T[][] = new Array(chunks.length);
    let nextIndex = 0;
    const workerCount = Math.min(8, chunks.length);

    await Promise.all(Array.from({ length: workerCount }, async () => {
      while (true) {
        const index = nextIndex++;
        if (index >= chunks.length) return;
        const chunk = chunks[index];
        if (!chunk) continue;
        output[index] = await readChunk(chunk);
      }
    }));

    return output.flat();
  };

  // Read workspace observations in bounded batches and page them explicitly so
  // PostgREST's per-request row limit cannot silently drop observations.
  const allObs = await readChunks<TechnologyObservationRow>(
    chunkArray(assetIds, 50),
    async (chunk) => {
      const rows: TechnologyObservationRow[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase
          .from("technology_observations")
          .select("id, asset_id, scan_id, observed_at, reachable, scheme, requested_url, final_url, status_code, content_type, content_length, server, powered_by, response_time_ms, body_truncated, observation_json, fingerprint_hash, created_at")
          .in("asset_id", chunk)
          .order("observed_at", { ascending: false })
          .range(from, from + 999);
        if (error) throw new Error(error.message);
        const page = (data ?? []) as TechnologyObservationRow[];
        rows.push(...page);
        if (page.length < 1000) break;
      }
      return rows;
    },
  );

  // The terminal only displays detections for each asset's most recent
  // observation. Select those observations here instead of downloading history
  // and discarding it in the browser.
  const latestObservationByAsset = new Map<string, TechnologyObservationRow>();
  for (const observation of allObs) {
    const current = latestObservationByAsset.get(observation.asset_id);
    if (!current || new Date(observation.observed_at).getTime() > new Date(current.observed_at).getTime()) {
      latestObservationByAsset.set(observation.asset_id, observation);
    }
  }
  const latestObservations = Array.from(latestObservationByAsset.values());
  const latestObservationIds = latestObservations.map((observation) => observation.id);

  const detections = await readChunks<TechnologyDetectionRow>(
    chunkArray(latestObservationIds, 50),
    async (chunk) => {
      const rows: TechnologyDetectionRow[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase
          .from("technology_detections")
          .select("*")
          .in("observation_id", chunk)
          .order("confidence", { ascending: false })
          .range(from, from + 999);
        if (error) throw new Error(error.message);
        const page = (data ?? []) as TechnologyDetectionRow[];
        rows.push(...page);
        if (page.length < 1000) break;
      }
      return rows;
    },
  );

  return { assets: assetsList, obs: latestObservations, dets: detections, competitors, findings };
}

type WorkspaceIntelligenceItem = Record<string, any>;

function firstRelation<T extends Record<string, any>>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function metadataRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function metadataText(metadata: Record<string, unknown>, key: string): string | null {
  const value = metadata[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function importanceFromSeverity(value: unknown): number {
  const severity = String(value ?? "").trim().toLowerCase();
  const numeric = Number(severity);
  if (Number.isFinite(numeric) && severity !== "") return Math.max(1, Math.min(5, numeric));
  if (severity === "critical") return 5;
  if (severity === "high") return 4;
  if (severity === "medium") return 3;
  if (severity === "low") return 2;
  if (severity === "info" || severity === "informational") return 1;
  return 3;
}

/**
 * Read the current workspace intelligence model through the authenticated
 * cookie client. The RLS policy on intelligence_items checks membership and
 * pillar access; this function never uses a service-role key or cross-tenant
 * unscoped reads.
 *
 * A compatibility mapper keeps the existing home and News views working while
 * the UI is progressively moved from the legacy developments model.
 */
export async function fetchAllDevelopments(): Promise<DevelopmentRow[]> {
  const tenant = await resolveTenant();
  if (!tenant) return [];

  const client = await createServerSupabaseClient();
  // Database types in this repository still describe the former schema. This
  // cast changes only compile-time metadata; requests keep the user's cookie
  // JWT and remain subject to Postgres RLS.
  const database = client as unknown as SupabaseClient;
  const { data, error } = await database
    .from("intelligence_items")
    .select(`
      id,
      organization_id,
      competitor_id,
      source_id,
      pillar_id,
      title,
      summary,
      item_type,
      category,
      severity,
      confidence,
      source_title,
      source_url,
      source_published_at,
      detected_at,
      event_date,
      geography,
      business_line,
      function_area,
      why_it_matters,
      metadata,
      competitor:competitors(id, name, slug, domain, external_reference),
      pillar:pillars(code, name),
      source:intelligence_sources(source_name, source_url, source_type, trust_level)
    `)
    .eq("organization_id", tenant.id)
    .order("detected_at", { ascending: false })
    .limit(2000);

  if (error) {
    throw new Error("Could not load workspace intelligence items: " + error.message);
  }

  return ((data ?? []) as WorkspaceIntelligenceItem[]).map((item) => {
    const competitor = firstRelation(item.competitor);
    const pillar = firstRelation(item.pillar);
    const source = firstRelation(item.source);
    const metadata = metadataRecord(item.metadata);
    const detectedAt = String(item.detected_at ?? new Date().toISOString());
    const eventDate = item.event_date ? String(item.event_date) + "T00:00:00.000Z" : null;
    const trustLevel = String(source?.trust_level ?? "").toLowerCase();

    return {
      id: String(item.id),
      company_id: String(competitor?.external_reference ?? competitor?.slug ?? item.competitor_id ?? ""),
      company_name: String(competitor?.name ?? metadataText(metadata, "company_name") ?? metadataText(metadata, "competitor_name") ?? "Unknown competitor"),
      category: String(item.category ?? pillar?.code ?? item.item_type ?? "General"),
      event_type: String(item.item_type ?? "intelligence_item"),
      title: String(item.title ?? "Untitled intelligence item"),
      summary: String(item.summary ?? ""),
      published_at: String(item.source_published_at ?? eventDate ?? detectedAt),
      geography: item.geography == null ? null : String(item.geography),
      business_line: item.business_line == null ? null : String(item.business_line),
      source_title: String(item.source_title ?? source?.source_name ?? "Workspace intelligence"),
      source_url: String(item.source_url ?? source?.source_url ?? ""),
      source_type: String(source?.source_type ?? metadataText(metadata, "source_type") ?? "workspace"),
      source_reliability: trustLevel === "high" ? 1 : trustLevel === "medium" ? 0.75 : trustLevel === "low" ? 0.5 : 0,
      confidence: Number(item.confidence ?? 0),
      importance: importanceFromSeverity(item.severity),
      why_it_matters: item.why_it_matters == null ? null : String(item.why_it_matters),
      details: {
        ...metadata,
        pillar_code: typeof pillar?.code === "string" ? pillar.code : null,
        pillar_name: typeof pillar?.name === "string" ? pillar.name : null,
      } as DevelopmentRow["details"],
      created_at: detectedAt,
      source_engine: String(metadataText(metadata, "source_engine") ?? source?.source_type ?? "workspace"),
    } satisfies DevelopmentRow;
  });
}


/**
 * Secure background refresh for the CEO Command Centre. Tenant identity is
 * resolved from the authenticated session and host; it is never client-supplied.
 */
export async function refreshDashboardData() {
  const { tenant, serverUser } = await getTenantContext();
  if (!tenant || !serverUser || serverUser.member?.organizationId !== tenant.id) {
    throw new Error("You do not have access to the active workspace.");
  }

  const data = await fetchDashboardDataForOrganization(tenant.id);
  return data;
}

export async function fetchPillarIntelligenceData() {
  const { tenant, serverUser } = await getTenantContext();
  if (!tenant || !serverUser || serverUser.member?.organizationId !== tenant.id) {
    throw new Error("You do not have access to the active workspace.");
  }

  const supabase = await createServerSupabaseClient() as unknown as SupabaseClient;
  const organizationId = tenant.id;
  const [findingsResult, facilitiesResult, equipmentResult] = await Promise.all([
    supabase
      .from("technology_intelligence_findings")
      .select("*")
      .eq("organization_id", organizationId)
      .order("observed_at", { ascending: false })
      .limit(2000),
    supabase
      .from("industrial_facilities")
      .select("*")
      .eq("organization_id", organizationId)
      .order("last_seen_at", { ascending: false })
      .limit(2000),
    supabase
      .from("industrial_equipment_inventory")
      .select("*")
      .eq("organization_id", organizationId)
      .order("last_seen_at", { ascending: false })
      .limit(2000),
  ]);

  if (findingsResult.error) throw new Error(findingsResult.error.message);
  if (facilitiesResult.error) throw new Error(facilitiesResult.error.message);
  if (equipmentResult.error) throw new Error(equipmentResult.error.message);

  return {
    findings: (findingsResult.data ?? []) as TechnologyIntelligenceFindingRow[],
    facilities: (facilitiesResult.data ?? []) as IndustrialFacilityRow[],
    equipment: (equipmentResult.data ?? []) as IndustrialEquipmentInventoryRow[],
  };
}

export type CompetitorSocialData = {
  profiles: Array<Record<string, unknown>>;
  posts: Array<Record<string, unknown>>;
};

/** Workspace-scoped social records for an individual competitor profile. */
export async function fetchCompetitorSocialData(competitorId: string): Promise<CompetitorSocialData> {
  const { tenant, serverUser } = await getTenantContext();
  if (!tenant || !serverUser || serverUser.member?.organizationId !== tenant.id) {
    throw new Error("You do not have access to the active workspace.");
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(competitorId)) {
    throw new Error("A valid competitor ID is required.");
  }

  const supabase = await createServerSupabaseClient() as unknown as SupabaseClient;
  const [competitorResult, profilesResult, postsResult] = await Promise.all([
    supabase.from("competitors").select("id")
      .eq("organization_id", tenant.id).eq("id", competitorId).maybeSingle(),
    supabase.from("social_profiles")
      .select("id, platform, handle, profile_url, account_scope, verification_status, is_enabled, metadata, created_at, updated_at")
      .eq("organization_id", tenant.id).eq("competitor_id", competitorId)
      .order("updated_at", { ascending: false }).limit(50),
    supabase.from("social_posts")
      .select("id, platform, external_id, author_username, post_url, post_text, published_at, collected_at, public_metrics, source_kind, post_type, is_thread_reply, tracked_handle")
      .eq("organization_id", tenant.id).eq("competitor_id", competitorId)
      .order("published_at", { ascending: false }).limit(200),
  ]);

  if (competitorResult.error) throw new Error(competitorResult.error.message);
  if (!competitorResult.data) throw new Error("Competitor not found in this workspace.");
  if (profilesResult.error) throw new Error(profilesResult.error.message);
  if (postsResult.error) throw new Error(postsResult.error.message);

  const profiles = (profilesResult.data ?? []).map((profile) => {
    const metadata = profile.metadata && typeof profile.metadata === "object"
      ? profile.metadata as Record<string, unknown>
      : {};
    return {
      ...profile,
      // Verification notes are stored in metadata by the current Lifestyle schema.
      verification_notes: typeof metadata.verification_notes === "string" ? metadata.verification_notes : null,
    };
  });

  return {
    profiles: profiles as Array<Record<string, unknown>>,
    posts: (postsResult.data ?? []) as Array<Record<string, unknown>>,
  };
}
