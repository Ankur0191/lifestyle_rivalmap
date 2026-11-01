import type { Competitor } from "@/lib/competitors/types";
import type { CompetitorIntelligence, IntelligenceStatus } from "@/lib/intelligence/types";
import { cn } from "@/lib/utils";

type Props = {
  competitor: Competitor;
  intelligence: CompetitorIntelligence;
};

function StatusPill({ label, status }: { label: string; status: IntelligenceStatus }) {
  const live = status === "available";
  const configured = status === "pending";
  const stateLabel = live
    ? "Live data available"
    : configured
      ? "Sources configured; waiting for data"
      : status === "failed"
        ? "Collection needs attention"
        : "No source configured";

  return (
    <div
      title={stateLabel}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold",
        live
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : configured
            ? "border-amber-200 bg-amber-50 text-amber-800"
            : status === "failed"
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-slate-200 bg-slate-50 text-slate-500",
      )}
    >
      <span className={cn(
        "h-1.5 w-1.5 rounded-full",
        live ? "bg-emerald-500" : configured ? "bg-amber-500" : status === "failed" ? "bg-rose-500" : "bg-slate-300",
      )} />
      <span>{label}</span>
      <span className="font-medium opacity-70">· {live ? "Live" : configured ? "Configured" : status === "failed" ? "Error" : "Not configured"}</span>
    </div>
  );
}

export default function DataSourceStatus({ intelligence }: Props) {
  const statuses = intelligence.sectionStatus;

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2.5 border-b border-slate-200 bg-white px-6 py-3 lg:px-10">
      <div className="mr-1 shrink-0">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.13em] text-slate-400">Data connections</p>
        <p className="mt-0.5 text-[10px] font-medium text-slate-400">Workspace evidence</p>
      </div>
      <div className="flex flex-1 flex-wrap items-center gap-2">
        <StatusPill label="Governance" status={statuses.governance} />
        <StatusPill label="News" status={statuses.news} />
        <StatusPill label="LinkedIn" status={statuses.linkedin} />
      </div>
      <p className="hidden max-w-[250px] text-right text-[10px] font-medium leading-relaxed text-slate-400 xl:block">
        Shows data available in this workspace, not just saved source URLs.
      </p>
    </div>
  );
}
