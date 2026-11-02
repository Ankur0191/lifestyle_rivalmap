/**
 * useCompetitors — React hook for live competitor data.
 * Reads organizationId from OrgContext (server-resolved).
 */

"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createClient, SUPABASE_CONFIGURED } from "@/lib/supabase/client";
import { useOrgContext } from "@/lib/context/OrgContext";
import type { Competitor } from "@/lib/competitors/types";
import { fetchAllCompetitors } from "@/app/(app)/competitors/actions";

// ── Row → domain type mapper ──────────────────────────────────────────────────

type WorkspaceDashboardCompetitor = Awaited<ReturnType<typeof fetchAllCompetitors>>[number];

export function dbRowToCompetitor(row: WorkspaceDashboardCompetitor): Competitor {
  const status = row.status === "paused" ? "paused" : row.is_tracked ? "tracked" : "recently-added";
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    domain: row.domain ?? "",
    description: row.description ?? "",
    website: row.website ?? undefined,
    isPrimary: row.is_primary,
    isTracked: row.is_tracked,
    status,
    coreBusiness: row.core_services ?? [],
    keyMarkets: row.key_markets ?? [],
    scrapingUrls: (row.scraping_urls as Competitor["scrapingUrls"]) ?? {},
    addedAt: row.created_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    externalId: row.external_reference ?? undefined,
    latestSignalId: undefined,
    logo_url: row.logo_url ?? undefined,
  };
}

// ── Queries ───────────────────────────────────────────────────────────────────

async function fetchCompetitorsWrapper(organizationId: string | null): Promise<{ data: Competitor[]; error: string | null }> {
  try {
    const data = await fetchAllCompetitors(organizationId);
    return {
      data: (data ?? []).map(dbRowToCompetitor),
      error: null,
    };
  } catch (err: any) {
    return { data: [], error: err.message };
  }
}

// ── Hook ─────────────────────────────────────────────────────────────────────

type UseCompetitorsResult = {
  competitors: Competitor[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
};

export function useCompetitors(): UseCompetitorsResult {
  const { organizationId } = useOrgContext();
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabaseRef = useRef(SUPABASE_CONFIGURED ? createClient() : null);

  const load = useCallback(async () => {
    if (!organizationId || !supabaseRef.current) {
      setCompetitors([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: err } = await fetchCompetitorsWrapper(organizationId);
    setCompetitors(data);
    setError(err);
    setLoading(false);
  }, [organizationId]);

  useEffect(() => { load(); }, [load]);

  // Realtime subscription
  useEffect(() => {
    if (!organizationId || !supabaseRef.current) return;
    const supabase = supabaseRef.current;

    const channel = supabase
      .channel(`competitors:${organizationId}`)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "competitors",
        filter: `organization_id=eq.${organizationId}`,
      }, (payload) => {
        if (payload.eventType === "INSERT") {
          setCompetitors(prev => [...prev, dbRowToCompetitor(payload.new as WorkspaceDashboardCompetitor)]);
        } else if (payload.eventType === "UPDATE") {
          const updated = dbRowToCompetitor(payload.new as WorkspaceDashboardCompetitor);
          setCompetitors(prev => prev.map(c => c.id === updated.id ? updated : c));
        } else if (payload.eventType === "DELETE") {
          const deleted = payload.old as { id: string };
          setCompetitors(prev => prev.filter(c => c.id !== deleted.id));
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [organizationId]);

  return { competitors, loading, error, reload: load };
}
