/**
 * useDevelopments — React hook for live intelligence feed.
 *
 * Resolves competitor external_ids from the org, then queries
 * `developments` by company_id (developments has NO organization_id).
 *
 * Falls back to news_items (org-scoped) if no developments found.
 */

"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createClient, SUPABASE_CONFIGURED } from "@/lib/supabase/client";
import { getDevelopmentsAsSignals, getNewsItemsAsSignals } from "@/lib/supabase/queries/developments";
import { useOrgContext } from "@/lib/context/OrgContext";
import type { IntelligenceSignal } from "@/lib/types";

type UseDevelopmentsResult = {
  signals: IntelligenceSignal[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
};

export function useDevelopments(
  options: { competitorId?: string; limit?: number } = {}
): UseDevelopmentsResult {
  const { organizationId } = useOrgContext();
  const [signals, setSignals] = useState<IntelligenceSignal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const supabaseRef = useRef(SUPABASE_CONFIGURED ? createClient() : null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const load = useCallback(async () => {
    if (!organizationId || !supabaseRef.current) {
      setSignals([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);

    // developments resolves external_ids internally
    const devResult = await getDevelopmentsAsSignals(supabaseRef.current, organizationId, optionsRef.current);

    if (!devResult.error && devResult.data.length > 0) {
      setSignals(devResult.data);
      setLoading(false);
      return;
    }

    // Fallback to news_items (org-scoped)
    const newsResult = await getNewsItemsAsSignals(
      supabaseRef.current,
      organizationId,
      optionsRef.current.competitorId,
      optionsRef.current.limit
    );

    if (!newsResult.error) {
      setSignals(newsResult.data);
    } else {
      setError(newsResult.error);
    }
    setLoading(false);
  }, [organizationId]);

  useEffect(() => { load(); }, [load]);

  // Realtime: developments has no org_id so we can't filter server-side cleanly.
  // Just reload when the org's competitors might get new developments.
  // (Realtime on developments is optional — it's a background pipeline table)

  return { signals, loading, error, reload: load };
}
