/**
 * Supabase Data Access Layer — Technology Intelligence
 *
 * Queries technology_assets + technology_observations + technology_detections
 * to build a tech stack picture per competitor.
 *
 * NOTE: Uses explicit type casts because Supabase's TypeScript inference
 * can return `never` for partial-select queries. We cast to our own Row types.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Database,
  TechnologyAssetRow,
  TechnologyObservationRow,
  TechnologyDetectionRow,
  TechnologyChangeEventRow,
} from "@/lib/supabase/types";

type SB = SupabaseClient<Database>;

export type TechStackEntry = {
  technology: string;
  category: string;
  vendor: string | null;
  version: string | null;
  confidence: number;
  hostname: string;
  environment: string | null;
  firstSeen: string | null;
  lastSeen: string | null;
  isNew: boolean;
  isRemoved: boolean;
};

export type TechSummary = {
  competitorId: string;
  totalTechnologies: number;
  categoryCounts: Record<string, number>;
  recentChanges: number;
  assets: TechnologyAssetRow[];
  stack: TechStackEntry[];
  changeEvents: TechnologyChangeEventRow[];
};

type ObsPartial = Pick<TechnologyObservationRow, "id" | "asset_id" | "observed_at" | "reachable">;

const ID_FILTER_BATCH_SIZE = 100;
const ROW_PAGE_SIZE = 1000;

function chunkIds(ids: string[], size = ID_FILTER_BATCH_SIZE): string[][] {
  const batches: string[][] = [];
  for (let index = 0; index < ids.length; index += size) {
    batches.push(ids.slice(index, index + size));
  }
  return batches;
}

/**
 * PostgREST sends .in() values as URL query parameters. Sending hundreds of UUIDs
 * in one request can exceed proxy/request-line limits and return HTTP 400.
 * Batch ID filters and page each batch so large competitors stay queryable.
 */
async function fetchAllRowsForIdBatches<Row>(
  ids: string[],
  queryPage: (
    batchIds: string[],
    from: number,
    to: number,
  ) => Promise<{ data: Row[] | null; error: { message: string } | null }>,
): Promise<{ data: Row[]; error: string | null }> {
  if (ids.length === 0) return { data: [], error: null };

  const results = await Promise.all(chunkIds(ids).map(async batchIds => {
    const batchRows: Row[] = [];
    for (let from = 0; ; from += ROW_PAGE_SIZE) {
      const { data, error } = await queryPage(batchIds, from, from + ROW_PAGE_SIZE - 1);
      if (error) return { data: [] as Row[], error: error.message };

      const page = (data ?? []) as Row[];
      batchRows.push(...page);
      if (page.length < ROW_PAGE_SIZE) break;
    }
    return { data: batchRows, error: null as string | null };
  }));

  const failed = results.find(result => result.error);
  if (failed?.error) return { data: [], error: failed.error };

  return { data: results.flatMap(result => result.data), error: null };
}

/**
 * Fetch full technology stack for a competitor.
 */
export async function getTechStackForCompetitor(
  supabase: SB,
  organizationId: string,
  competitorId: string
): Promise<{ data: TechSummary | null; error: string | null }> {
  // 1. Get assets
  const { data: rawAssets, error: assetErr } = await supabase
    .from("technology_assets")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("competitor_id", competitorId)
    .eq("is_active", true);

  if (assetErr) return { data: null, error: assetErr.message };
  const assets = (rawAssets as TechnologyAssetRow[] | null) ?? [];
  if (assets.length === 0) return { data: null, error: null };

  const assetIds = assets.map(a => a.id);
  const assetMap = new Map<string, TechnologyAssetRow>(assets.map(a => [a.id, a]));

  // 2. Get observations in bounded batches. A single IN clause for hundreds of
  // assets can produce an oversized URL and fail with "400 Bad Request".
  const observationResult = await fetchAllRowsForIdBatches<ObsPartial>(
    assetIds,
    async (ids, from, to) => await supabase
      .from("technology_observations")
      .select("id, asset_id, observed_at, reachable")
      .in("asset_id", ids)
      .eq("reachable", true)
      .order("observed_at", { ascending: false })
      .range(from, to),
  );

  if (observationResult.error) return { data: null, error: observationResult.error };
  const observations = observationResult.data;

  // Get latest observation id per asset
  const latestObsIdByAsset = new Map<string, string>();
  const obsIdToAssetId = new Map<string, string>();
  for (const obs of observations) {
    obsIdToAssetId.set(obs.id, obs.asset_id);
    if (!latestObsIdByAsset.has(obs.asset_id)) {
      latestObsIdByAsset.set(obs.asset_id, obs.id);
    }
  }

  const latestObsIds = [...latestObsIdByAsset.values()];
  if (latestObsIds.length === 0) return { data: null, error: null };

  // 3. Fetch detections in bounded observation-ID batches too.
  const detectionResult = await fetchAllRowsForIdBatches<TechnologyDetectionRow>(
    latestObsIds,
    async (ids, from, to) => await supabase
      .from("technology_detections")
      .select("*")
      .in("observation_id", ids)
      .order("confidence", { ascending: false })
      .range(from, to),
  );

  if (detectionResult.error) return { data: null, error: detectionResult.error };
  const detections = detectionResult.data;

  // 4. Get recent change events (last 30 days) with the same bounded batching.
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const changeResult = await fetchAllRowsForIdBatches<TechnologyChangeEventRow>(
    assetIds,
    async (ids, from, to) => await supabase
      .from("technology_change_events")
      .select("*")
      .in("asset_id", ids)
      .gte("detected_at", thirtyDaysAgo)
      .order("detected_at", { ascending: false })
      .range(from, to),
  );
  // Change events are an optional enhancement; the current technology stack can
  // still render if this secondary query is temporarily unavailable.
  if (changeResult.error) console.warn("[technology] Change history unavailable:", changeResult.error);
  const changes = changeResult.data;

  // Build tech stack — deduplicate by technology+category, keep highest confidence
  const stackMap = new Map<string, TechStackEntry>();

  for (const det of detections) {
    const assetId = obsIdToAssetId.get(det.observation_id);
    const asset = assetId ? assetMap.get(assetId) : undefined;
    const key = `${det.technology}::${det.category}`;
    const existing = stackMap.get(key);

    if (!existing || existing.confidence < det.confidence) {
      stackMap.set(key, {
        technology: det.technology,
        category: det.category,
        vendor: det.vendor,
        version: det.version,
        confidence: det.confidence,
        hostname: asset?.hostname ?? "unknown",
        environment: asset?.environment ?? null,
        firstSeen: asset?.first_seen_at ?? null,
        lastSeen: asset?.last_seen_at ?? null,
        isNew: asset?.first_seen_at
          ? new Date(asset.first_seen_at).getTime() > Date.now() - 30 * 24 * 60 * 60 * 1000
          : false,
        isRemoved: false,
      });
    }
  }

  // Add recently-removed technologies from change events
  for (const change of changes) {
    if (change.change_type === "removed") {
      const asset = assetMap.get(change.asset_id);
      const key = `${change.technology}::removed`;
      if (!stackMap.has(key)) {
        const currentVal = change.current_value as Record<string, unknown> | null;
        stackMap.set(key, {
          technology: change.technology,
          category: (currentVal?.category as string) ?? "Unknown",
          vendor: null,
          version: null,
          confidence: 1,
          hostname: asset?.hostname ?? "unknown",
          environment: null,
          firstSeen: null,
          lastSeen: null,
          isNew: false,
          isRemoved: true,
        });
      }
    }
  }

  const stack = [...stackMap.values()].sort((a, b) => b.confidence - a.confidence);

  const categoryCounts: Record<string, number> = {};
  stack.filter(s => !s.isRemoved).forEach(s => {
    categoryCounts[s.category] = (categoryCounts[s.category] ?? 0) + 1;
  });

  return {
    data: {
      competitorId,
      totalTechnologies: stack.filter(s => !s.isRemoved).length,
      categoryCounts,
      recentChanges: changes.length,
      assets,
      stack,
      changeEvents: changes,
    },
    error: null,
  };
}

/**
 * Lightweight: get asset counts per competitor for the org.
 */
export async function getTechSummaryForOrg(
  supabase: SB,
  organizationId: string
): Promise<{ data: Record<string, { assetCount: number; lastSeen: string | null }>; error: string | null }> {
  const { data: rawData, error } = await supabase
    .from("technology_assets")
    .select("competitor_id, last_seen_at")
    .eq("organization_id", organizationId)
    .eq("is_active", true);

  if (error) return { data: {}, error: error.message };

  type AssetPartial = { competitor_id: string; last_seen_at: string };
  const rows = (rawData as AssetPartial[] | null) ?? [];

  const result: Record<string, { assetCount: number; lastSeen: string | null }> = {};
  for (const row of rows) {
    if (!result[row.competitor_id]) {
      result[row.competitor_id] = { assetCount: 0, lastSeen: null };
    }
    result[row.competitor_id].assetCount += 1;
    if (!result[row.competitor_id].lastSeen || row.last_seen_at > result[row.competitor_id].lastSeen!) {
      result[row.competitor_id].lastSeen = row.last_seen_at;
    }
  }

  return { data: result, error: null };
}
