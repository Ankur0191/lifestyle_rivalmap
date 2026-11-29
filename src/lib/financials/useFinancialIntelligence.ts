"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { fetchFinancialIntelligenceData } from "@/app/(app)/actions";
import { mapFinancialIntelligence } from "./mapper";
import type { FinancialIntelligencePayload, FinancialIntelligenceRaw } from "./types";
import { useOrgContext } from "@/lib/context/OrgContext";

const CACHE_TTL_MS = 60_000;
const POLL_INTERVAL_MS = 60_000;
type Snapshot = {
  data: FinancialIntelligencePayload | null;
  loading: boolean;
  error: string | null;
  updatedAt: number | null;
};
type Store = {
  snapshot: Snapshot;
  listeners: Set<(snapshot: Snapshot) => void>;
  request: Promise<void> | null;
  channel: RealtimeChannel | null;
  refCount: number;
  pollHandle: ReturnType<typeof setInterval> | null;
};
const stores = new Map<string, Store>();

function getStore(orgId: string): Store {
  let store = stores.get(orgId);
  if (!store) {
    store = {
      snapshot: { data: null, loading: true, error: null, updatedAt: null },
      listeners: new Set(),
      request: null,
      channel: null,
      refCount: 0,
      pollHandle: null,
    };
    stores.set(orgId, store);
  }
  return store;
}

function publish(store: Store, snapshot: Snapshot) {
  store.snapshot = snapshot;
  store.listeners.forEach((listener) => listener(snapshot));
}

async function refreshStore(orgId: string, force = false): Promise<void> {
  const store = getStore(orgId);
  const now = Date.now();
  if (!force && store.snapshot.data && store.snapshot.updatedAt && now - store.snapshot.updatedAt < CACHE_TTL_MS) return;
  if (store.request) return store.request;

  publish(store, { ...store.snapshot, loading: true, error: null });
  store.request = (async () => {
    try {
      const raw = await fetchFinancialIntelligenceData() as FinancialIntelligenceRaw;
      if (raw.organizationId !== orgId) throw new Error("Workspace changed. Refresh the page to load its financial data.");
      const data = mapFinancialIntelligence(raw);
      publish(store, { data, loading: false, error: null, updatedAt: Date.now() });
    } catch (error) {
      publish(store, {
        ...store.snapshot,
        loading: false,
        error: error instanceof Error ? error.message : "Could not load financial intelligence.",
      });
    } finally {
      store.request = null;
    }
  })();
  return store.request;
}

function startRealtime(orgId: string, store: Store) {
  if (store.channel || store.refCount === 0) return;
  try {
    const supabase = createClient();
    const tables = [
      "competitors",
      "financial_entity_profiles",
      "financial_documents",
      "financial_facts",
      "financial_ratios",
      "financial_segments",
      "financial_guidance",
      "financial_commentary",
      "financial_signals",
      "intelligence_sources",
      "career_jobs",
    ];
    let channel = supabase.channel("financial-intelligence:" + orgId);
    for (const table of tables) {
      channel = channel.on("postgres_changes", {
        event: "*",
        schema: "public",
        table,
        filter: "organization_id=eq." + orgId,
      }, () => {
        void refreshStore(orgId, true);
      });
    }
    store.channel = channel.subscribe();
  } catch {
    // The 60-second polling and focus refresh remain the fallback if Realtime is unavailable.
  }
}

export function useFinancialIntelligence() {
  const { organizationId } = useOrgContext();
  const orgId = organizationId ?? "";
  const [snapshot, setSnapshot] = useState<Snapshot>(() => orgId
    ? getStore(orgId).snapshot
    : { data: null, loading: true, error: null, updatedAt: null });

  const refresh = useCallback(() => {
    if (!orgId) return Promise.resolve();
    return refreshStore(orgId, true);
  }, [orgId]);

  useEffect(() => {
    if (!orgId) {
      setSnapshot({ data: null, loading: false, error: "No active workspace is selected.", updatedAt: null });
      return;
    }

    const store = getStore(orgId);
    const listener = (next: Snapshot) => setSnapshot(next);
    store.listeners.add(listener);
    store.refCount += 1;
    setSnapshot(store.snapshot);
    void refreshStore(orgId);
    startRealtime(orgId, store);

    if (!store.pollHandle) {
      store.pollHandle = setInterval(() => {
        if (typeof document === "undefined" || document.visibilityState === "visible") {
          void refreshStore(orgId, true);
        }
      }, POLL_INTERVAL_MS);
    }

    const handleFocus = () => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        void refreshStore(orgId);
      }
    };
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleFocus);
      store.listeners.delete(listener);
      store.refCount = Math.max(0, store.refCount - 1);
      if (store.refCount === 0) {
        if (store.pollHandle) clearInterval(store.pollHandle);
        store.pollHandle = null;
        if (store.channel) {
          const client = createClient();
          void client.removeChannel(store.channel);
          store.channel = null;
        }
      }
    };
  }, [orgId]);

  return {
    providers: snapshot.data?.providers ?? [],
    data: snapshot.data,
    loading: snapshot.loading,
    error: snapshot.error,
    updatedAt: snapshot.updatedAt,
    sourceCounts: snapshot.data?.sourceCounts ?? null,
    refresh,
  };
}
