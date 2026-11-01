import type { ComponentType } from "react";
import type { Competitor } from "@/lib/competitors/types";
import type { CompetitorIntelligence } from "@/lib/intelligence/types";
import IntelligenceItem from "@/components/intel/IntelligenceItem";
import { Activity, CalendarDays, Layers3, TrendingUp } from "lucide-react";

type Props = {
  competitor: Competitor;
  intelligence: CompetitorIntelligence;
};

function formatLabel(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, character => character.toUpperCase()) || "—";
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  hint: string;
  icon: ComponentType<{ className?: string }>;
  accent: string;
}) {
  return (
    <div className="relative min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.025)]">
      <div className={`absolute inset-x-0 top-0 h-[3px] ${accent}`} />
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.11em] text-slate-400">{label}</p>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
          <Icon className="h-3.5 w-3.5" />
        </span>
      </div>
      <p className="truncate text-[19px] font-extrabold leading-tight tracking-tight text-slate-950" title={value}>{value}</p>
      <p className="mt-1.5 truncate text-[10px] font-medium text-slate-400">{hint}</p>
    </div>
  );
}

export default function OverviewSection({ competitor, intelligence }: Props) {
  const { signals, governance } = intelligence;
  const totalSignals = signals.length;
  const recentSignal = signals[0];

  const pillarCounts = signals.reduce<Record<string, number>>((counts, signal) => {
    const pillar = signal.pillar || signal.type || "Other";
    counts[pillar] = (counts[pillar] ?? 0) + 1;
    return counts;
  }, {});
  const mostActiveEntry = Object.entries(pillarCounts).sort((a, b) => b[1] - a[1])[0];
  const mostActivePillar = mostActiveEntry ? formatLabel(mostActiveEntry[0]) : "—";
  const latestType = recentSignal ? formatLabel(recentSignal.type) : "—";
  const recentDate = recentSignal?.date || "No recent publication";

  return (
    <div className="space-y-7">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Signals tracked"
          value={String(totalSignals)}
          hint="Developments in this workspace"
          icon={Activity}
          accent="bg-violet-500"
        />
        <StatCard
          label="Latest event"
          value={latestType}
          hint={recentSignal?.title ?? "Waiting for the first signal"}
          icon={TrendingUp}
          accent="bg-sky-500"
        />
        <StatCard
          label="Most active theme"
          value={mostActivePillar}
          hint={mostActiveEntry ? `${mostActiveEntry[1]} signals in this theme` : "No signals classified yet"}
          icon={Layers3}
          accent="bg-teal-500"
        />
        <StatCard
          label="Most recent date"
          value={recentDate}
          hint="Publication date from available records"
          icon={CalendarDays}
          accent="bg-amber-500"
        />
      </div>

      <section aria-labelledby="recent-signals-title" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 id="recent-signals-title" className="text-[16px] font-extrabold tracking-tight text-slate-950">Recent signals</h3>
            <p className="mt-1 text-[12px] font-medium text-slate-500">
              Latest developments involving {competitor.name}, with direct source links for verification.
            </p>
          </div>
          <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] font-bold text-slate-600">
            {totalSignals} {totalSignals === 1 ? "signal" : "signals"}
          </span>
        </div>

        {signals.length > 0 ? (
          <div className="space-y-3">
            {signals.slice(0, 3).map(item => <IntelligenceItem key={item.id} item={item} />)}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-400">
              <Activity className="h-5 w-5" />
            </div>
            <p className="text-[13px] font-bold text-slate-800">No signals yet</p>
            <p className="mt-1 text-[12px] text-slate-500">
              New developments will appear here once a source has been collected and verified.
            </p>
          </div>
        )}
      </section>

      {governance && (
        <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5" aria-labelledby="governance-snapshot-title">
          <div className="mb-4">
            <h3 id="governance-snapshot-title" className="text-[14px] font-extrabold text-slate-950">Governance snapshot</h3>
            <p className="mt-1 text-[11px] font-medium text-slate-500">Current leadership and ownership indicators</p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-slate-400">Board members</p>
              <p className="mt-1 text-[20px] font-extrabold tabular-nums text-slate-900">{governance.metrics.boardCount}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-slate-400">Executives</p>
              <p className="mt-1 text-[20px] font-extrabold tabular-nums text-slate-900">{governance.metrics.executiveCount}</p>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-slate-400">Largest shareholder</p>
              <p className="mt-1 truncate text-[14px] font-bold text-slate-900" title={governance.metrics.largestShareholder}>
                {governance.metrics.largestShareholder}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
