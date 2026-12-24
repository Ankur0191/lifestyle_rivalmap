"use client";

import { RefreshCw, CheckCircle, XCircle } from "lucide-react";
import { useIntelligenceRefresh } from "@/lib/intelligence/useIntelligenceRefresh";
import { formatUpdatedAt } from "@/lib/competitors/helpers";
import RivalMapLoader from "@/components/ui/RivalMapLoader";

type Props = {
  competitorId: string;
  initialUpdatedAt: string;
  onSuccess: () => void;
};

export default function RefreshButton({ competitorId, initialUpdatedAt, onSuccess }: Props) {
  const { status, trigger } = useIntelligenceRefresh({ competitorId, onSuccess });

  if (status.state === "success") {
    return (
      <div className="flex items-center gap-2 text-[12px] font-bold text-status-positive">
        <CheckCircle className="w-4 h-4" />
        Updated just now
      </div>
    );
  }

  if (status.state === "failed") {
    return (
      <div className="flex flex-col items-end gap-1">
        <div className="flex items-center gap-2">
          <XCircle className="w-4 h-4 text-status-critical" />
          <span className="text-[12px] font-bold text-status-critical">Refresh failed</span>
          <button
            onClick={() => trigger()}
            className="px-3 py-1.5 text-[11px] font-bold text-brand-primary border border-border rounded-lg hover:bg-surface-muted transition-colors"
          >
            Retry
          </button>
        </div>
        <span className="text-[10px] text-gray-400">
          {status.lastFailedAt && `Failed ${formatUpdatedAt(status.lastFailedAt)} · `}
          Last success:{" "}
          {status.lastSuccessfulAt
            ? formatUpdatedAt(status.lastSuccessfulAt)
            : "never this session"}
        </span>
      </div>
    );
  }

  if (status.state === "loading") {
    return (
      <button disabled className="inline-flex items-center gap-1.5 min-h-10 px-3 py-2 text-sm font-semibold text-gray-400 bg-surface border border-border rounded-lg  cursor-not-allowed">
        <RivalMapLoader variant="inline" title="Refreshing intelligence" />
        Refreshing...
      </button>
    );
  }

  // Idle
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={() => trigger()}
        className="inline-flex items-center gap-1.5 min-h-10 px-3 py-2 text-sm font-semibold text-gray-600 bg-surface border border-border rounded-lg hover:bg-surface-muted transition-colors "
      >
        <RefreshCw className="w-3.5 h-3.5 text-gray-400" />
        Refresh
      </button>
      <span className="text-[10px] text-gray-400">
        {status.lastSuccessfulAt
          ? `Updated ${formatUpdatedAt(status.lastSuccessfulAt)}`
          : `Sourced ${formatUpdatedAt(initialUpdatedAt)}`}
      </span>
    </div>
  );
}
