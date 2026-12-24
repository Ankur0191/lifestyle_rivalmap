import type { Competitor } from "@/lib/competitors/types";
import type { CompetitorIntelligence, IntelligenceStatus } from "@/lib/intelligence/types";
import { ChevronDown, Database } from "lucide-react";

type Props = { competitor: Competitor; intelligence: CompetitorIntelligence };
const statusLabels: Record<IntelligenceStatus,string> = { available: "Available", pending: "Awaiting collection", failed: "Needs attention", not_configured: "Not configured" };
export default function DataSourceStatus({ intelligence }: Props) {
  const sections = [{ label:"Governance", status:intelligence.sectionStatus?.governance },{label:"News",status:intelligence.sectionStatus?.news},{label:"LinkedIn",status:intelligence.sectionStatus?.linkedin}];
  const available = sections.filter(s=>s.status==="available").length;
  return <details className="group rounded-xl border border-border bg-surface">
    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 rounded-xl px-4 py-3 text-sm focus-visible:outline-2 focus-visible:outline-brand-primary [&::-webkit-details-marker]:hidden">
      <Database size={17} className="shrink-0 text-slate-500"/><span className="font-semibold text-foreground">Data coverage</span><span className="text-xs text-slate-500">{available}/3 monitored feeds available</span>
      {intelligence.isMock && <span className="rounded-md bg-[var(--status-watch-soft)] px-2 py-1 text-xs font-semibold text-[var(--status-watch-ink)]">Sample intelligence</span>}
      <ChevronDown size={17} className="ml-auto text-slate-500 group-open:rotate-180"/>
    </summary>
    <div className="grid gap-2 border-t border-border p-3 sm:grid-cols-3">{sections.map(({label,status})=><div key={label} className="rounded-lg bg-surface-muted p-3"><p className="text-xs font-semibold text-foreground">{label}</p><p className="mt-1 text-xs text-slate-600">{status==="available" && intelligence.isMock ? "Available (sample)" : status ? statusLabels[status] : "Unknown"}</p></div>)}</div>
    <p className="px-4 pb-3 text-xs text-slate-500">Coverage reflects these three collection feeds only; other sections report their own availability.</p>
  </details>;
}
