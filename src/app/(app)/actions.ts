"use server";

import { createServiceRoleClient, createServerSupabaseClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { HiringJobRow, TechnologyAssetRow, TechnologyObservationRow, TechnologyDetectionRow, DevelopmentRow, CompetitorRow, TechnologyIntelligenceFindingRow, Json } from "@/lib/supabase/types";
import { resolveTenant } from "@/lib/tenant/resolveTenant";

// These actions use the Service Role key to bypass RLS, ensuring we can fetch 
// all data across all mock organizations for demonstration purposes.

export async function fetchAllHiringJobs() {
  const supabase = await createServiceRoleClient();
  const { data, error } = await supabase
    .from("hiring_jobs")
    .select("*")
    .order("company_name", { ascending: true })
    .order("first_seen_at", { ascending: false })
    .limit(1000);
  
  if (error) throw new Error(error.message);
  return data as HiringJobRow[];
}

export async function fetchAllTechnologyData() {
  const tenant = await resolveTenant();
  if (!tenant) {
    throw new Error("Could not resolve the active workspace. Check the domain-to-workspace configuration.");
  }

  const supabase = await createServiceRoleClient();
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


type WorkspaceIntelligenceItem = {
  id: string;
  organization_id: string;
  competitor_id: string | null;
  pillar_id: string;
  title: string;
  summary: string | null;
  item_type: string;
  category: string | null;
  confidence: number | null;
  severity: string;
  source_title: string | null;
  source_url: string | null;
  source_published_at: string | null;
  detected_at: string;
  event_date: string | null;
  geography: string | null;
  business_line: string | null;
  function_area: string | null;
  why_it_matters: string | null;
  implication: string | null;
  recommended_action: string | null;
  verification_status: string;
  metadata: Json;
  created_at: string;
};

type WorkspaceCompetitorReference = {
  id: string;
  name: string;
  slug: string;
  external_reference: string | null;
};

type WorkspacePillarReference = {
  id: string;
  code: string;
  name: string;
};

/**
 * Reads the current workspace's canonical intelligence feed.
 *
 * The old developments table is not part of the multi-tenant schema. Use the
 * authenticated SSR client so workspace membership and pillar permissions are
 * enforced by PostgreSQL RLS; never use the service-role key for this read.
 */
export async function fetchAllDevelopments(organizationId?: string | null): Promise<DevelopmentRow[]> {
  const tenant = await resolveTenant();
  const requestedOrganizationId = organizationId ?? tenant?.id ?? null;
  if (!tenant || !requestedOrganizationId || tenant.id !== requestedOrganizationId) return [];

  const supabase = await createServerSupabaseClient();
  const database = supabase as unknown as SupabaseClient;

  const [itemsResult, competitorsResult, pillarsResult] = await Promise.all([
    database
      .from("intelligence_items")
      .select("*")
      .eq("organization_id", tenant.id)
      .order("detected_at", { ascending: false })
      .limit(2000),
    database
      .from("competitors")
      .select("id, name, slug, external_reference")
      .eq("organization_id", tenant.id),
    database
      .from("pillars")
      .select("id, code, name")
      .eq("is_active", true),
  ]);

  if (itemsResult.error) {
    throw new Error("Could not load workspace intelligence: " + itemsResult.error.message);
  }
  if (competitorsResult.error) {
    throw new Error("Could not load workspace competitors: " + competitorsResult.error.message);
  }
  if (pillarsResult.error) {
    throw new Error("Could not load active intelligence pillars: " + pillarsResult.error.message);
  }

  const items = (itemsResult.data ?? []) as unknown as WorkspaceIntelligenceItem[];
  const competitorById = new Map(
    ((competitorsResult.data ?? []) as unknown as WorkspaceCompetitorReference[]).map((row) => [row.id, row])
  );
  const pillarById = new Map(
    ((pillarsResult.data ?? []) as unknown as WorkspacePillarReference[]).map((row) => [row.id, row])
  );

  return items.map((item): DevelopmentRow => {
    const competitor = item.competitor_id ? competitorById.get(item.competitor_id) : undefined;
    const pillar = pillarById.get(item.pillar_id);
    const metadata =
      item.metadata && typeof item.metadata === "object" && !Array.isArray(item.metadata)
        ? item.metadata as Record<string, Json>
        : {};

    return {
      id: item.id,
      company_id: competitor?.external_reference ?? competitor?.id ?? item.competitor_id ?? "",
      company_name: competitor?.name ?? "Workspace intelligence",
      category: item.category ?? pillar?.code ?? "general",
      event_type: item.item_type,
      title: item.title,
      summary: item.summary ?? "",
      published_at: item.source_published_at ?? item.event_date ?? item.detected_at,
      geography: item.geography,
      business_line: item.business_line,
      source_title: item.source_title ?? "",
      source_url: item.source_url ?? "",
      source_type: "workspace_intelligence",
      source_reliability: 0,
      confidence: item.confidence ?? 0,
      importance: item.severity === "critical" ? 4 : item.severity === "high" ? 3 : item.severity === "medium" ? 2 : 1,
      why_it_matters: item.why_it_matters,
      details: {
        ...metadata,
        function_area: item.function_area ?? metadata.function_area ?? null,
        implication: item.implication ?? metadata.implication ?? null,
        recommended_action: item.recommended_action ?? metadata.recommended_action ?? null,
        verification_status: item.verification_status,
      } as Json,
      created_at: item.detected_at ?? item.created_at,
      source_engine: "workspace_intelligence",
    };
  });
}
