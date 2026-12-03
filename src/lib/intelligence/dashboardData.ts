import "server-only";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CompetitorRow, DevelopmentRow } from "@/lib/supabase/types";
import { getTicPillarCounts } from "@/lib/intelligence/pillarWorkspace";
import type { PillarCountMap } from "@/lib/intelligence/ticPillars";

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

type WorkspaceIntelligenceItem = Record<string, unknown>;

function firstRelation<T extends Record<string, unknown>>(
  value: T | T[] | null | undefined,
): T | null {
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
 * Read intelligence_items for one already-validated Lifestyle workspace.
 * Unlike the legacy TIC developments table, this source model has an
 * organization_id, so every read is explicitly tenant-scoped.
 */
export async function fetchAllDevelopments(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<DevelopmentRow[]> {
  const queryStartedAt = performance.now();
  // The local generated database types predate the consolidated intelligence_items table.
  // This cast only relaxes compile-time schema metadata; the explicit organization_id
  // predicate remains in the query and access is gated by the authenticated tenant.
  const database = supabase as unknown as SupabaseClient;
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
    .eq("organization_id", organizationId)
    .order("detected_at", { ascending: false })
    .limit(2000);

  if (error) {
    throw new Error("Could not load workspace intelligence items: " + error.message);
  }

  const developments = ((data ?? []) as unknown as WorkspaceIntelligenceItem[]).map((item) => {
    const competitor = firstRelation(item.competitor as Record<string, unknown> | Record<string, unknown>[] | null);
    const pillar = firstRelation(item.pillar as Record<string, unknown> | Record<string, unknown>[] | null);
    const source = firstRelation(item.source as Record<string, unknown> | Record<string, unknown>[] | null);
    const metadata = metadataRecord(item.metadata);
    const detectedAt = String(item.detected_at ?? new Date().toISOString());
    const eventDate = item.event_date ? String(item.event_date) + "T00:00:00.000Z" : null;
    const trustLevel = String(source?.trust_level ?? "").toLowerCase();

    return {
      id: String(item.id),
      company_id: String(competitor?.external_reference ?? competitor?.slug ?? item.competitor_id ?? ""),
      company_name: String(
        competitor?.name ??
        metadataText(metadata, "company_name") ??
        metadataText(metadata, "competitor_name") ??
        "Unknown competitor"
      ),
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

  console.info("[RivalMapPerf] intelligence-items-query", JSON.stringify({
    durationMs: Math.round((performance.now() - queryStartedAt) * 100) / 100,
    organizationId,
    rowCount: developments.length,
  }));

  return developments;
}

export async function fetchDashboardDataForOrganization(
  organizationId: string,
): Promise<DashboardDataResult> {
  const totalStartedAt = performance.now();
  const clientStartedAt = performance.now();
  // Use the signed-in member JWT: this workspace intentionally has no service-role key in Vercel.
  // Postgres RLS remains the authority for every row returned by these queries.
  const supabase = await createServerSupabaseClient() as unknown as SupabaseClient;
  const clientInitMs = performance.now() - clientStartedAt;

  const competitorsStartedAt = performance.now();
  // The generated Database type is older than the deployed provider columns.
  const database = supabase as unknown as SupabaseClient;
  const { data: competitorData, error: competitorError } = await database
    .from("competitors")
    .select("id, slug, name, domain, description, is_primary, is_tracked, core_services, key_markets, external_reference")
    .eq("organization_id", organizationId)
    .order("is_primary", { ascending: false })
    .order("name", { ascending: true });

  if (competitorError) {
    throw new Error("Could not load workspace competitors: " + competitorError.message);
  }

  // Keep the existing DashboardClient view model while adapting the current
  // Lifestyle schema. Financial/headcount metrics remain null unless sourced.
  const competitors = ((competitorData ?? []) as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id ?? ""),
    slug: String(row.slug ?? ""),
    name: String(row.name ?? ""),
    domain: String(row.domain ?? ""),
    description: row.description == null ? null : String(row.description),
    revenue: null,
    employees: null,
    growth: null,
    core_business: Array.isArray(row.core_services) ? row.core_services.filter((item): item is string => typeof item === "string") : [],
    key_markets: Array.isArray(row.key_markets) ? row.key_markets.filter((item): item is string => typeof item === "string") : [],
    is_primary: Boolean(row.is_primary),
    is_tracked: row.is_tracked !== false,
    external_id: row.external_reference == null ? null : String(row.external_reference),
  })) as unknown as DashboardCompetitorRow[];
  const competitorQueryMs = performance.now() - competitorsStartedAt;

  const developmentsStartedAt = performance.now();
  const developments = await fetchAllDevelopments(supabase, organizationId);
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
 * Backward-compatible entry point for the Server Component page.
 *
 * Dashboard reads are deliberately not wrapped in unstable_cache: they use the
 * active member's cookie-backed Supabase client, and a shared cache must never
 * reuse one member's authorization context for another request. The short-lived
 * cache used by older service-role code is not appropriate for this RLS model.
 */
export async function getCachedDashboardDataForOrganization(
  organizationId: string,
): Promise<DashboardDataResult> {
  return fetchDashboardDataForOrganization(organizationId);
}
