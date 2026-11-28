import "server-only";

import { unstable_cache } from "next/cache";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type { CompetitorRow, DevelopmentRow } from "@/lib/supabase/types";
import { getTicPillarCounts } from "@/lib/intelligence/pillarWorkspace";
import type { PillarCountMap } from "@/lib/intelligence/ticPillars";

const COMPETITOR_COLUMNS =
  "id, slug, name, domain, description, revenue, employees, growth, core_business, key_markets, is_primary, is_tracked, external_id";

const DEVELOPMENT_COLUMNS =
  "id, company_id, company_name, category, event_type, title, summary, published_at, geography, business_line, source_title, source_url, source_type, source_reliability, confidence, importance, why_it_matters, details, created_at, source_engine";

const DASHBOARD_DATA_CACHE_SECONDS = 45;

export type DashboardCompetitorRow = Pick<
  CompetitorRow,
  | "id"
  | "slug"
  | "name"
  | "domain"
  | "description"
  | "revenue"
  | "employees"
  | "growth"
  | "core_business"
  | "key_markets"
  | "is_primary"
  | "is_tracked"
  | "external_id"
>;

export type DashboardQueryTimings = {
  clientInitMs: number;
  competitorQueryMs: number;
  developmentsQueryMs: number;
  totalQueryMs: number;
};

export type DashboardDataResult = {
  competitors: DashboardCompetitorRow[];
  developments: DevelopmentRow[];
  pillarCounts: PillarCountMap;
  fetchedAt: string;
  queryTimings: DashboardQueryTimings;
};

export function getDashboardDataCacheTag(organizationId: string): string {
  return `rivalmap-command-centre-${organizationId}`;
}

/**
 * The developments table has no organization_id. Its company_id references
 * competitor external IDs/slugs, so every read must be constrained to keys
 * derived from the authenticated organization's competitors.
 *
 * We retain both sort windows because detected-date and published-date
 * filtering are separate dashboard capabilities. The two bounded result sets
 * are merged and deduplicated here on the server, never in the browser.
 */
export async function fetchAllDevelopments(
  supabase: Awaited<ReturnType<typeof createServiceRoleClient>>,
  companyIdentifiers: string[],
): Promise<DevelopmentRow[]> {
  const identifiers = [...new Set(companyIdentifiers.filter(Boolean))];
  if (identifiers.length === 0) return [];

  const queryStartedAt = performance.now();

  // A single created_at-ordered read contains every row while the workspace
  // has fewer than 2,000 developments. Only fetch the published_at window if
  // the first window reaches its cap; this preserves older ingestion / newer
  // publication cases without paying for a second read on normal workspaces.
  const readSortedWindow = async (column: "created_at" | "published_at") => {
    const rows: DevelopmentRow[] = [];
    for (let from = 0; from < 2000; from += 1000) {
      const { data, error } = await supabase
        .from("developments")
        .select(DEVELOPMENT_COLUMNS)
        .in("company_id", identifiers)
        .order(column, { ascending: false })
        .range(from, from + 999);

      if (error) {
        throw new Error(
          column === "created_at"
            ? "Could not load recently detected signals: " + error.message
            : "Could not load recently published signals: " + error.message
        );
      }

      const page = (data ?? []) as unknown as DevelopmentRow[];
      rows.push(...page);
      if (page.length < 1000) break;
    }
    return rows;
  };

  const detectedRows = await readSortedWindow("created_at");
  const publishedRows = detectedRows.length === 2000
    ? await readSortedWindow("published_at")
    : [];

  const byId = new Map<string, DevelopmentRow>();
  for (const row of [...detectedRows, ...publishedRows]) {
    byId.set(row.id, row);
  }

  const developments = [...byId.values()].sort((a, b) =>
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  console.info("[RivalMapPerf] developments-query", JSON.stringify({
    durationMs: Math.round((performance.now() - queryStartedAt) * 100) / 100,
    organizationCompanyKeyCount: identifiers.length,
    detectedRows: detectedRows.length,
    publishedRows: publishedRows.length,
    deduplicatedRows: developments.length,
  }));

  return developments;
}

export async function fetchDashboardDataForOrganization(
  organizationId: string,
): Promise<DashboardDataResult> {
  const totalStartedAt = performance.now();
  const clientStartedAt = performance.now();
  const supabase = await createServiceRoleClient();
  const clientInitMs = performance.now() - clientStartedAt;

  const competitorsStartedAt = performance.now();
  const { data: competitorData, error: competitorError } = await supabase
    .from("competitors")
    .select(COMPETITOR_COLUMNS)
    .eq("organization_id", organizationId)
    .order("is_primary", { ascending: false })
    .order("name", { ascending: true });

  if (competitorError) {
    throw new Error("Could not load workspace competitors: " + competitorError.message);
  }

  const competitors = (competitorData ?? []) as unknown as DashboardCompetitorRow[];
  const competitorQueryMs = performance.now() - competitorsStartedAt;

  const companyIdentifiers = competitors.flatMap((competitor) => [
    competitor.id,
    competitor.external_id ?? "",
    competitor.slug,
    competitor.name,
  ]);

  const developmentsStartedAt = performance.now();
  const developments = await fetchAllDevelopments(supabase, companyIdentifiers);
  const developmentsQueryMs = performance.now() - developmentsStartedAt;
  const pillarCounts = await getTicPillarCounts(
    supabase,
    organizationId,
    competitors as unknown as Array<Record<string, any>>,
    developments as unknown as Array<Record<string, any>>,
  );
  const totalQueryMs = performance.now() - totalStartedAt;
  const fetchedAt = new Date().toISOString();

  const result: DashboardDataResult = {
    competitors,
    developments,
    pillarCounts,
    fetchedAt,
    queryTimings: {
      clientInitMs: Math.round(clientInitMs * 100) / 100,
      competitorQueryMs: Math.round(competitorQueryMs * 100) / 100,
      developmentsQueryMs: Math.round(developmentsQueryMs * 100) / 100,
      totalQueryMs: Math.round(totalQueryMs * 100) / 100,
    },
  };

  console.info("[RivalMapPerf] dashboard-supabase", JSON.stringify({
    organizationId,
    ...result.queryTimings,
    competitorCount: competitors.length,
    developmentCount: developments.length,
  }));

  return result;
}

/**
 * Cache key and tag both include the validated organization ID. The cached
 * function receives no headers/cookies and can never infer a tenant itself.
 * A short TTL keeps navigation fast while the client refresh action revalidates
 * stale data in the background.
 */
export async function getCachedDashboardDataForOrganization(
  organizationId: string,
): Promise<DashboardDataResult> {
  const loadForOrganization = unstable_cache(
    async () => fetchDashboardDataForOrganization(organizationId),
    ["rivalmap-command-centre-initial-v1", organizationId],
    {
      revalidate: DASHBOARD_DATA_CACHE_SECONDS,
      tags: [getDashboardDataCacheTag(organizationId)],
    },
  );

  return loadForOrganization();
}
