/**
 * useHiring — cached and realtime hiring intelligence for a competitor.
 * Uses organization-scoped RLS and stale-while-revalidate so navigation stays
 * fast without presenting an empty state while a refresh is in flight.
 */
"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createClient, SUPABASE_CONFIGURED } from "@/lib/supabase/client";
import { getActualHiringLocation, getHiringJobsForCompetitor, buildHiringSummary } from "@/lib/supabase/queries/hiring";
import { useOrgContext } from "@/lib/context/OrgContext";
import { fetchClientCached, readClientCache } from "@/lib/cache/clientDataCache";
import type { HiringJobDisplay, HiringSummary } from "@/lib/supabase/queries/hiring";

type UseHiringResult = {
  jobs: HiringJobDisplay[];
  summary: HiringSummary | null;
  loading: boolean;
  refreshing: boolean;
  realtimeConnected: boolean;
  error: string | null;
  reload: () => Promise<void>;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function firstText(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

/**
 * Browser session caches survive deploys. Normalize their payload at the hook
 * boundary so an older/partial cached object cannot crash the entire section
 * when a field like title or location has the wrong shape.
 */
export function normalizeHiringJobs(value: unknown): HiringJobDisplay[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item, index) => {
    const row = asRecord(item);
    if (!row) return [];

    const firstSeenAt = firstText(row.firstSeenAt, row.first_seen_at, row.created_at)
      ?? new Date(0).toISOString();
    const lastSeenAt = firstText(row.lastSeenAt, row.last_seen_at, row.updated_at)
      ?? firstSeenAt;
    const id = firstText(row.id, row.external_job_id) ?? `legacy-hiring-row-${index}`;
    const title = firstText(row.title) ?? "Untitled role";
    const applicantCount = typeof row.applicantCount === "number"
      ? row.applicantCount
      : typeof row.applicant_count === "number" ? row.applicant_count : null;

    return [{
      id,
      title,
      location: getActualHiringLocation({
        source_type: firstText(row.sourceType, row.source_type),
        location: firstText(row.location),
        raw_data: row.raw_data,
      }),
      department: firstText(row.department, asRecord(row.raw_data)?.department as string | undefined),
      category: firstText(row.category, asRecord(row.raw_data)?.category as string | undefined),
      employmentType: firstText(row.employmentType, row.employment_type),
      workArrangement: firstText(row.workArrangement, row.work_arrangement),
      postedAt: firstText(row.postedAt, row.posted_at),
      postedText: firstText(row.postedText, row.posted_text),
      applicantCount,
      canonicalUrl: firstText(row.canonicalUrl, row.canonical_url),
      companyName: firstText(row.companyName, row.company_name),
      sourceType: firstText(row.sourceType, row.source_type) ?? "unknown",
      isActive: typeof row.isActive === "boolean"
        ? row.isActive
        : typeof row.is_active === "boolean" ? row.is_active : false,
      firstSeenAt,
      lastSeenAt,
    }];
  });
}

export function useHiring(
  competitorId: string | null,
  organizationIdOverride?: string | null,
): UseHiringResult {
  const { organizationId: contextOrganizationId } = useOrgContext();
  const organizationId = organizationIdOverride !== undefined ? organizationIdOverride : contextOrganizationId;
  // Bump cache namespace because prior versions cached search-filter countries as job locations.
  const cacheKey = organizationId && competitorId ? `hiring:v2:${organizationId}:${competitorId}` : "";
  const cachedAtMount = cacheKey ? readClientCache<unknown>(cacheKey) : null;
  const normalizedAtMount = normalizeHiringJobs(cachedAtMount?.value);

  const [jobs, setJobs] = useState<HiringJobDisplay[]>(() => normalizedAtMount);
  const [loading, setLoading] = useState(() => !cachedAtMount);
  const [refreshing, setRefreshing] = useState(() => Boolean(cachedAtMount));
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const realtimeConnectedRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const supabaseRef = useRef<ReturnType<typeof createClient> | null>(null);
  if (!supabaseRef.current && SUPABASE_CONFIGURED) supabaseRef.current = createClient();

  const load = useCallback(async () => {
    const cachedEntry = cacheKey ? readClientCache<unknown>(cacheKey) : null;
    const cachedJobs = normalizeHiringJobs(cachedEntry?.value);
    const cached = cachedEntry ? { ...cachedEntry, value: cachedJobs } : null;
    if (!supabaseRef.current) {
      setError("Supabase is not configured for this deployment.");
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (!organizationId || !competitorId) {
      setJobs(cached?.value ?? []);
      setError(!organizationId ? "Workspace context is unavailable. Reload the competitor page to resolve its workspace." : "Competitor ID is missing.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    setLoading(!cached);
    setRefreshing(Boolean(cached));

    try {
      const nextJobs = await fetchClientCached<unknown>(cacheKey, async () => {
        const result = await getHiringJobsForCompetitor(
          supabaseRef.current!,
          organizationId,
          competitorId,
          {},
        );
        if (result.error) throw new Error(result.error);
        return result.data;
      });
      setJobs(normalizeHiringJobs(nextJobs));
      setError(null);
    } catch (caught) {
      // Keep the last successful cache visible during transient failures.
      setJobs(cached?.value ?? []);
      setError(caught instanceof Error ? caught.message : "Unable to load hiring records.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [cacheKey, organizationId, competitorId]);

  useEffect(() => {
    const cachedEntry = cacheKey ? readClientCache<unknown>(cacheKey) : null;
    const cachedJobs = normalizeHiringJobs(cachedEntry?.value);
    if (cachedEntry) {
      setJobs(cachedJobs);
      setLoading(false);
      setRefreshing(true);
    } else {
      setJobs([]);
      setLoading(true);
    }
    void load();
  }, [cacheKey, load]);

  // Live updates. A small debounce coalesces a batch of row changes into one refresh.
  useEffect(() => {
    if (!organizationId || !competitorId || !supabaseRef.current) return;
    const supabase = supabaseRef.current;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const scheduleRefresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => { void load(); }, 300);
    };

    const channel = supabase
      .channel(`hiring:${organizationId}:${competitorId}`)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "career_jobs",
        filter: `organization_id=eq.${organizationId}`,
      }, scheduleRefresh)
      .subscribe((status) => {
        const connected = status === "SUBSCRIBED";
        realtimeConnectedRef.current = connected;
        setRealtimeConnected(connected);
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.warn("[useHiring] Realtime subscription status:", status);
        }
      });

    // Revalidate when the user returns to the tab, plus a gentle 2-minute
    // fallback if a websocket is interrupted by a proxy or sleeping laptop.
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    const fallbackTimer = setInterval(() => {
      if (document.visibilityState === "visible" && !realtimeConnectedRef.current) void load();
    }, 120_000);
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      clearInterval(fallbackTimer);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      void supabase.removeChannel(channel);
    };
  }, [organizationId, competitorId, load]);

  const summary: HiringSummary | null = jobs.length > 0
    ? buildHiringSummary(competitorId ?? "", jobs, [])
    : null;

  return { jobs, summary, loading, refreshing, realtimeConnected, error, reload: load };
}
