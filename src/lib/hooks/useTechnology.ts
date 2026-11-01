/**
 * useTechnology — cached and realtime technology intelligence for one competitor.
 * Shows the last successful stack immediately and refreshes it in the background.
 */
"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createClient, SUPABASE_CONFIGURED } from "@/lib/supabase/client";
import { getTechStackForCompetitor } from "@/lib/supabase/queries/technology";
import { useOrgContext } from "@/lib/context/OrgContext";
import { fetchClientCached, readClientCache } from "@/lib/cache/clientDataCache";
import type { TechSummary } from "@/lib/supabase/queries/technology";

type UseTechResult = {
  techSummary: TechSummary | null;
  loading: boolean;
  refreshing: boolean;
  realtimeConnected: boolean;
  error: string | null;
  reload: () => Promise<void>;
};

export function useTechnology(
  competitorId: string | null,
  organizationIdOverride?: string | null,
): UseTechResult {
  const { organizationId: contextOrganizationId } = useOrgContext();
  const organizationId = organizationIdOverride !== undefined ? organizationIdOverride : contextOrganizationId;
  const cacheKey = organizationId && competitorId ? `technology:${organizationId}:${competitorId}` : "";
  const cachedAtMount = cacheKey ? readClientCache<TechSummary | null>(cacheKey) : null;

  const [techSummary, setTechSummary] = useState<TechSummary | null>(() => cachedAtMount?.value ?? null);
  const [loading, setLoading] = useState(() => !cachedAtMount);
  const [refreshing, setRefreshing] = useState(() => Boolean(cachedAtMount));
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const realtimeConnectedRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const supabaseRef = useRef<ReturnType<typeof createClient> | null>(null);
  if (!supabaseRef.current && SUPABASE_CONFIGURED) supabaseRef.current = createClient();

  const load = useCallback(async () => {
    const cached = cacheKey ? readClientCache<TechSummary | null>(cacheKey) : null;
    if (!supabaseRef.current) {
      setError("Supabase is not configured for this deployment.");
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (!organizationId || !competitorId) {
      setTechSummary(cached?.value ?? null);
      setError(!organizationId ? "Workspace context is unavailable. Reload the competitor page to resolve its workspace." : "Competitor ID is missing.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    setLoading(!cached);
    setRefreshing(Boolean(cached));
    try {
      const nextSummary = await fetchClientCached(cacheKey, async () => {
        const result = await getTechStackForCompetitor(
          supabaseRef.current!,
          organizationId,
          competitorId,
        );
        if (result.error) throw new Error(result.error);
        return result.data;
      });
      setTechSummary(nextSummary);
      setError(null);
    } catch (caught) {
      // Preserve the last successful stack when a refresh cannot complete.
      setTechSummary(cached?.value ?? null);
      setError(caught instanceof Error ? caught.message : "Unable to load technology records.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [cacheKey, organizationId, competitorId]);

  useEffect(() => {
    const cached = cacheKey ? readClientCache<TechSummary | null>(cacheKey) : null;
    if (cached) {
      setTechSummary(cached.value);
      setLoading(false);
      setRefreshing(true);
    } else {
      setTechSummary(null);
      setLoading(true);
    }
    void load();
  }, [cacheKey, load]);

  useEffect(() => {
    if (!organizationId || !competitorId || !supabaseRef.current) return;
    const supabase = supabaseRef.current;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const scheduleRefresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => { void load(); }, 350);
    };

    const channel = supabase
      .channel(`technology:${organizationId}:${competitorId}`)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "technology_assets",
        filter: `organization_id=eq.${organizationId}`,
      }, scheduleRefresh)
      // These child tables have no organization_id column. Their SELECT RLS
      // policies join through technology_assets and restrict events per tenant.
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "technology_observations",
      }, scheduleRefresh)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "technology_detections",
      }, scheduleRefresh)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "technology_change_events",
      }, scheduleRefresh)
      .subscribe((status) => {
        const connected = status === "SUBSCRIBED";
        realtimeConnectedRef.current = connected;
        setRealtimeConnected(connected);
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.warn("[useTechnology] Realtime subscription status:", status);
        }
      });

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

  return { techSummary, loading, refreshing, realtimeConnected, error, reload: load };
}
