"use client";

import { useEffect } from "react";
import Link from "next/link";
import type { IntelligenceSignal } from "@/lib/types";
import { Settings, InboxIcon } from "lucide-react";
import IntelligenceItem from "@/components/intel/IntelligenceItem";
import { MockDataBanner } from "@/components/ui/MockDataBanner";

type Props = {
  id: string;
  label: string;
  signals: IntelligenceSignal[];
  selectedItemId?: string | null;
  /** Used for filtering; not for display. */
  pillarFilter: string;
  configured: boolean;
  isMock: boolean;
  onConfigureSources?: () => void;
};

/**
 * Shell section for any non-Governance pillar.
 * Shows intelligence signals when available; otherwise shows a "not configured"
 * or "no signals" state with a Configure Sources CTA.
 */
export default function GenericSection({
  label, signals, configured, isMock, onConfigureSources, selectedItemId = null,
}: Props) {
  useEffect(() => {
    if (!selectedItemId) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const target = Array.from(document.querySelectorAll<HTMLElement>("[data-intelligence-id]"))
        .find((element) => element.dataset.intelligenceId === selectedItemId);
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
    }));
  }, [selectedItemId, signals.length]);

  // Not configured: show setup CTA
  if (!configured && signals.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center px-6">
        <div className="w-12 h-12 bg-surface-muted border border-border rounded-xl flex items-center justify-center mb-3">
          <Settings className="w-5 h-5 text-slate-500" />
        </div>
        <p className="text-[13px] font-extrabold text-foreground mb-1">{label} sources not configured</p>
        <p className="text-[12px] font-medium text-slate-500 max-w-xs leading-relaxed mb-4">
          Add scraping sources in the competitor settings to start collecting {label.toLowerCase()} intelligence.
        </p>
        {onConfigureSources ? <button onClick={onConfigureSources} className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-brand-primary">Configure sources</button> : <Link href="/competitors" className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-brand-primary">Manage companies in directory</Link>}
      </div>
    );
  }

  // Configured but no signals yet
  if (signals.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center px-6">
        <div className="w-12 h-12 bg-surface-muted border border-border rounded-xl flex items-center justify-center mb-3">
          <InboxIcon className="w-5 h-5 text-slate-500" />
        </div>
        <p className="text-[13px] font-extrabold text-foreground mb-1">No {label.toLowerCase()} signals yet</p>
        <p className="text-[12px] font-medium text-slate-500 max-w-xs leading-relaxed">
          Sources are configured. Intelligence will appear here after the next crawl.
        </p>
      </div>
    );
  }

  // Has signals
  return (
    <div className="space-y-3">
      {isMock && <MockDataBanner />}
      <div className="border border-border rounded-xl overflow-hidden">
        {signals.map(item => <IntelligenceItem key={item.id} item={item} isSelected={item.id === selectedItemId} />)}
      </div>
    </div>
  );
}
