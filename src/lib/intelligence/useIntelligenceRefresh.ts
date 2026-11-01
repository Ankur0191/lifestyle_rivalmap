"use client";

import { useState, useCallback, useRef, useEffect } from "react";

export type RefreshState = "idle" | "loading" | "success" | "failed";

export type RefreshStatus = {
  state: RefreshState;
  /** ISO string of last successful refresh, or null if none this session. */
  lastSuccessfulAt: string | null;
  /** ISO string of last failed refresh, or null if never failed. */
  lastFailedAt: string | null;
  /** Error message from the last failure, if any. */
  lastError?: string;
};

type UseIntelligenceRefreshProps = {
  competitorId: string;
  /**
   * Called with the new updatedAt timestamp when a refresh succeeds.
   * The caller should re-fetch intelligence and update displayed data.
   * On failure this callback is NOT called — existing data must stay visible.
   */
  onSuccess?: (updatedAt: string) => void;
};

export function useIntelligenceRefresh({
  competitorId,
  onSuccess,
}: UseIntelligenceRefreshProps) {
  const [status, setStatus] = useState<RefreshStatus>({
    state: "idle",
    lastSuccessfulAt: null,
    lastFailedAt: null,
  });

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const trigger = useCallback(async () => {
    if (status.state === "loading") return;

    setStatus(prev => ({ ...prev, state: "loading" }));

    try {
      // TODO Stage 3: replace with real API call
      // await fetch(`/api/competitors/${competitorId}/refresh`, { method: "POST" });
      await new Promise<void>(resolve => setTimeout(resolve, 1500));

      const now = new Date().toISOString();
      setStatus(prev => ({
        ...prev,
        state: "success",
        lastSuccessfulAt: now,
        lastError: undefined,
      }));
      onSuccess?.(now);

      // Auto-revert to idle after 4 seconds
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        setStatus(prev => ({ ...prev, state: "idle" }));
      }, 4000);
    } catch (err) {
      const now = new Date().toISOString();
      setStatus(prev => ({
        ...prev,
        state: "failed",
        lastFailedAt: now,
        lastError: err instanceof Error ? err.message : "Refresh failed",
        // lastSuccessfulAt is intentionally preserved — never cleared on failure
      }));
    }
  }, [competitorId, status.state, onSuccess]);

  return { status, trigger };
}
