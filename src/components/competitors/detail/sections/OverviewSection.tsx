"use client";

import { useState } from "react";
import Link from "next/link";
import { companyWorkspaceHref } from "@/lib/competitors/workspace-links";
import type { Competitor } from "@/lib/competitors/types";
import type { CompetitorIntelligence } from "@/lib/intelligence/types";
import type { SectionId } from "../SectionNavbar";
import IntelligenceItem from "@/components/intel/IntelligenceItem";
import { Activity, ArrowRight, Building2, Globe2, Layers3 } from "lucide-react";
import { formatPublishedDate } from "@/lib/dateFormat";

type Props = { competitor: Competitor; intelligence: CompetitorIntelligence; onNavigate: (id: SectionId) => void };
const panel = "min-w-0 rounded-xl border border-border bg-surface p-4 sm:p-5";
const label = (s:string) => s.replace(/[_-]+/g," ").replace(/\b\w/g,char=>char.toUpperCase());
const timestamp = (s: CompetitorIntelligence["signals"][number]) => {
  const n = Date.parse(s.source?.publishedAt || s.date || "");
  return Number.isFinite(n) ? n : -Infinity;
};
const themeOf = (s: CompetitorIntelligence["signals"][number]) => label(s.pillar || s.type || "Other");
export default function OverviewSection({ competitor, intelligence, onNavigate }: Props) {
  const [theme, setTheme] = useState<string | null>(null);
  const [limit, setLimit] = useState(5);
  const signals = [...intelligence.signals].sort((a,b) => timestamp(b) - timestamp(a));
  const counts = new Map<string,number>();
  signals.forEach(s=>counts.set(themeOf(s),(counts.get(themeOf(s))??0)+1));
  const ranked = [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  const max = ranked[0]?.[1] || 1;
  const latest = signals.find(s=>Number.isFinite(timestamp(s)));
  const filtered = theme ? signals.filter(s=>themeOf(s)===theme):signals;
  const g = intelligence.governance;
  return <div className="space-y-4">
    {intelligence.isMock && <p className="rounded-lg border border-border bg-[var(--status-watch-soft)] p-3 text-sm text-[var(--status-watch-ink)]">This overview includes sample intelligence, not verified current developments.</p>}
    <div className="grid gap-3 sm:grid-cols-3">
      {[{label:"Recorded signals",value:String(signals.length),detail:"Available development records",Icon:Activity},{label:"Most active theme",value:ranked[0]?.[0]||"—",detail:ranked[0]?ranked[0][1]+" recorded signals":"No classified records",Icon:Layers3},{label:"Latest dated signal",value:latest?formatPublishedDate(latest.source?.publishedAt||latest.date):"—",detail:"From available records",Icon:Globe2}].map(({label,value,detail,Icon})=><div key={label} className={panel}><div className="flex items-center justify-between gap-2"><p className="text-xs font-semibold text-slate-500">{label}</p><Icon size={17} className="text-brand-primary"/></div><p className="mt-3 break-words text-xl font-bold tracking-tight text-foreground tabular-nums">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div>)}
    </div>
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <section className={panel}>
        <h3 className="text-base font-bold text-foreground">Activity by theme</h3><p className="mt-1 text-xs text-slate-500">Recorded signals · select a theme to filter evidence</p>
        {ranked.length ? <div className="mt-4 space-y-1">{ranked.map(([name,count])=><button key={name} aria-pressed={theme===name} onClick={()=>{setTheme(theme===name?null:name);setLimit(5);}} className={"grid w-full grid-cols-[minmax(85px,1fr)_minmax(50px,1.25fr)_3.25rem] items-center gap-2 rounded-lg p-2 text-left text-xs focus-visible:outline-2 focus-visible:outline-brand-primary "+(theme===name?"bg-[var(--accent-soft)]":"hover:bg-surface-muted")}><span className="break-words font-semibold text-foreground">{name}</span><span aria-hidden="true" className="h-3.5 rounded-sm bg-surface-muted"><span className="block h-full rounded-sm" style={{width:100*count/max+"%",background:"var(--chart-1)"}}/></span><span className="text-right font-bold tabular-nums text-foreground">{count}</span></button>)}</div>:<p className="py-8 text-center text-sm text-slate-500">No available signals to chart.</p>}
      </section>
      <section className={panel}>
        <h3 className="text-base font-bold text-foreground">Company footprint</h3>
        <div className="mt-4 space-y-4"><div><p className="flex items-center gap-2 text-xs font-semibold text-slate-500"><Building2 size={15}/> Business capabilities</p><div className="mt-2 flex flex-wrap gap-1.5">{competitor.coreBusiness.length?competitor.coreBusiness.map(v=><span key={v} className="rounded-md border border-border bg-surface-muted px-2.5 py-1.5 text-xs font-medium text-foreground">{v}</span>):<span className="text-sm text-slate-500">Not available</span>}</div></div><div><p className="flex items-center gap-2 text-xs font-semibold text-slate-500"><Globe2 size={15}/> Key markets</p><div className="mt-2 flex flex-wrap gap-1.5">{competitor.keyMarkets.length?competitor.keyMarkets.map(v=><span key={v} className="rounded-md border border-border px-2.5 py-1.5 text-xs text-foreground">{v}</span>):<span className="text-sm text-slate-500">Not available</span>}</div></div></div>
        <Link href={companyWorkspaceHref("hiring", competitor)} className="mr-4 mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand-primary hover:underline">Show all hiring <ArrowRight size={14}/></Link>
        <button onClick={()=>onNavigate("expansion")} className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand-primary hover:underline">Explore expansion signals <ArrowRight size={14}/></button>
        {g && <div className="mt-4 border-t border-border pt-4"><div className="flex items-center justify-between gap-2"><h4 className="text-sm font-bold text-foreground">Governance snapshot</h4><button className="text-xs font-bold text-brand-primary hover:underline" onClick={()=>onNavigate("governance")}>View governance</button></div><dl className="mt-3 grid grid-cols-2 gap-3"><div><dt className="text-xs text-slate-500">Board members</dt><dd className="mt-1 text-lg font-bold text-foreground">{g.metrics?.boardCount??"—"}</dd></div><div><dt className="text-xs text-slate-500">Executives</dt><dd className="mt-1 text-lg font-bold text-foreground">{g.metrics?.executiveCount??"—"}</dd></div></dl></div>}
      </section>
    </div>
    <section className={panel}>
      <header className="mb-3 flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-base font-bold text-foreground">Development evidence</h3><p className="mt-1 text-xs text-slate-500">{filtered.length} records{theme?" · "+theme:" · dated records first"}</p></div><div className="flex flex-wrap items-center gap-3">{theme&&<button className="text-xs font-bold text-brand-primary" onClick={()=>{setTheme(null);setLimit(5);}}>Clear filter</button>}<Link className="inline-flex items-center gap-1 text-xs font-bold text-brand-primary" href={companyWorkspaceHref("news", competitor)}>Show all news <ArrowRight size={14}/></Link></div></header>
      {filtered.length ? <div className="divide-y divide-border">{filtered.slice(0,limit).map(item=><IntelligenceItem key={item.id} item={item} company={{domain:competitor.domain,logoUrl:competitor.logo_url}}/>)}</div>:<div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-slate-500">No development records are available for this selection.</div>}
      {filtered.length>limit&&<button onClick={()=>setLimit(v=>v+10)} className="mt-4 rounded-lg border border-border px-4 py-2 text-sm font-semibold text-brand-primary hover:bg-surface-muted">Show more records</button>}
    </section>
  </div>;
}
