"use server";

import { createServiceRoleClient } from "@/lib/supabase/server";
import type { HiringJobRow, TechnologyAssetRow, TechnologyObservationRow, TechnologyDetectionRow, DevelopmentRow, CompetitorRow, TechnologyIntelligenceFindingRow, IndustrialFacilityRow, IndustrialEquipmentInventoryRow } from "@/lib/supabase/types";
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

  const [{ data: assets, error: aErr }, { data: competitorData, error: cErr }] = await Promise.all([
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
  ]);

  if (aErr) throw new Error(aErr.message);
  if (cErr) throw new Error(cErr.message);

  const assetsList = (assets as TechnologyAssetRow[] | null) ?? [];
  const competitors = (competitorData ?? []) as Pick<CompetitorRow, "id" | "name" | "domain" | "description" | "is_tracked" | "status">[];
  if (assetsList.length === 0) {
    return { assets: [], obs: [], dets: [], competitors };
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

  return { assets: assetsList, obs: latestObservations, dets: detections, competitors };
}

/** Workspace-scoped industrial and cross-pillar signal records for the intelligence terminal. */
export async function fetchPillarIntelligenceData() {
  const tenant = await resolveTenant();
  if (!tenant) {
    throw new Error("Could not resolve the active workspace. Check the domain-to-workspace configuration.");
  }

  const supabase = await createServiceRoleClient();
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

export async function fetchAllDevelopments() {
  const supabase = await createServiceRoleClient();

  // Load both sides of the timeline: recent discoveries can refer to older
  // articles, while recent publication dates may have been ingested earlier.
  // Merging both bounded sets prevents a publish-date sort from hiding newly
  // discovered back-catalog records once the table grows beyond a small demo.
  const [detectedResult, publishedResult] = await Promise.all([
    supabase
      .from("developments")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(2000),
    supabase
      .from("developments")
      .select("*")
      .order("published_at", { ascending: false })
      .limit(2000),
  ]);

  if (detectedResult.error) throw new Error("Could not load recently detected signals: " + detectedResult.error.message);
  if (publishedResult.error) throw new Error("Could not load recently published signals: " + publishedResult.error.message);

  const byId = new Map<string, DevelopmentRow>();
  for (const row of [...(detectedResult.data ?? []), ...(publishedResult.data ?? [])] as DevelopmentRow[]) {
    byId.set(row.id, row);
  }
  return [...byId.values()].sort((a, b) =>
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}
