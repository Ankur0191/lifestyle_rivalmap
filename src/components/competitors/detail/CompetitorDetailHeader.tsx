"use client";

import type { Competitor } from "@/lib/competitors/types";
import type { CompetitorIntelligence } from "@/lib/intelligence/types";
import Link from "next/link";
import { Globe, Download, ArrowUpRight, ArrowLeft } from "lucide-react";
import RefreshButton from "./RefreshButton";
import CompanyLogo from "@/components/ui/CompanyLogo";
import { formatPublishedDate } from "@/lib/dateFormat";

type Props = {
  competitor: Competitor;
  intelligence: CompetitorIntelligence;
  onRefreshSuccess: () => void;
  onExportReport: () => void;
  onFinancials: () => void;
  seeded?: boolean;
};
function Metric({label,value}: {label:string;value?:string}) {
  return <div className="min-w-0 p-3 sm:p-4"><dt className="text-xs font-medium text-slate-500">{label}</dt><dd className="mt-1 break-words text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl">{value || "—"}</dd></div>;
}
export default function CompetitorDetailHeader({ competitor: c, intelligence, onRefreshSuccess, onExportReport, onFinancials, seeded }: Props) {
  return <header className="rounded-xl border border-border bg-surface p-3 sm:p-4">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 flex-1 basis-72 items-start gap-3">
        <Link href="/competitors" aria-label="Back to competitors" title="Back to competitors" className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-lg border border-border text-slate-500 hover:bg-surface-muted hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-brand-primary"><ArrowLeft size={18}/></Link>
        <CompanyLogo name={c.name} companyId={c.id} domain={c.domain} logoUrl={c.logo_url} size={52} className="shrink-0"/>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="break-words text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{c.name}</h1>
            <span className="rounded-full border border-border px-2 py-1 text-xs font-semibold text-slate-600">{c.isPrimary ? "Your benchmark" : c.status === "paused" ? "Paused" : c.isTracked ? "Tracked competitor" : "Company profile"}</span>
          </div>
          {c.domain && <a href={"https://" + c.domain} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1.5 break-all text-xs font-semibold text-brand-primary hover:underline"><Globe size={13}/>{c.domain}<ArrowUpRight size={12}/></a>}
          {c.description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">{c.description}</p>}
        </div>
      </div>
      <div className="flex flex-wrap items-start gap-2">
        <RefreshButton competitorId={c.id} initialUpdatedAt={intelligence.updatedAt} onSuccess={onRefreshSuccess}/>
        <button onClick={onExportReport} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-primary px-4 text-sm font-semibold text-white hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"><Download size={16}/> Export report</button>
      </div>
    </div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs font-semibold text-slate-500">{seeded ? "Sample profile figures" : "Company profile figures"} · reported currency · period not specified</p>
      <button onClick={onFinancials} className="inline-flex items-center gap-1 text-xs font-bold text-brand-primary hover:underline">Financial detail <ArrowUpRight size={14}/></button>
    </div>
    <dl className="mt-2 grid grid-cols-2 divide-x divide-border overflow-hidden rounded-lg border border-border bg-surface-muted lg:grid-cols-4"><Metric label="Reported revenue" value={c.revenue}/><Metric label="Employees" value={c.employees}/><Metric label="Growth" value={c.growth}/><Metric label="Intelligence updated" value={formatPublishedDate(intelligence.updatedAt)}/></dl>
  </header>;
}
