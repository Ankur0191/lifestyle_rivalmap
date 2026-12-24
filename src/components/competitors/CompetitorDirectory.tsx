"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Building2, ChartNoAxesColumnIncreasing, Check, ChevronDown, Globe2, LayoutGrid, List, Plus, Search, SlidersHorizontal, Star, X } from "lucide-react";
import CompanyLogo from "@/components/ui/CompanyLogo";
import CompetitorRowActions from "./CompetitorRowActions";
import type { CompetitorFilterState } from "./CompetitorFilters";
import type { Competitor } from "@/lib/competitors/types";
import type { IntelligenceSignal } from "@/lib/types";
import { cn } from "@/lib/utils";

export type DirectoryRow = { competitor: Competitor; signal?: IntelligenceSignal };
type Props = {
  primary: DirectoryRow | null;
  rows: DirectoryRow[];
  universe: DirectoryRow[];
  filters: CompetitorFilterState;
  setFilters: (filters: CompetitorFilterState) => void;
  sortBy: string;
  setSortBy: (sort: string) => void;
  followedIds: Set<string>;
  onFollow: (id: string) => void;
  onRemove: (id: string) => void;
  onEdit: (id: string) => void;
  onAdd: () => void;
};

const panel = "rounded-xl border border-border bg-surface";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary";
const control = cn(focus, "rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground");
const primaryButton = cn(focus, "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-brand-primary px-4 text-sm font-semibold text-white hover:brightness-95");
const emptyFilters: CompetitorFilterState = { search: "", geography: [], businessLine: [], activityType: "All", status: "all" };
const statusLabel = { tracked: "Tracked", "recently-added": "Recently added", paused: "Paused" };
const profile = (c: Competitor) => "/competitors/" + encodeURIComponent(c.slug);

function Logo({ company, size = 44 }: { company: Competitor; size?: number }) {
  return <CompanyLogo name={company.name} companyId={company.id} domain={company.domain} logoUrl={company.logo_url} size={size} compact className="shrink-0" />;
}
function Metric({ label, value }: { label: string; value?: string }) {
  return <div className="min-w-0"><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 break-words text-lg font-bold tabular-nums tracking-tight text-foreground">{value || "—"}</dd></div>;
}
function Signal({ signal }: { signal?: IntelligenceSignal }) {
  return <div className="min-w-0">
    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
      <span className="font-semibold text-foreground">{signal ? signal.type : "Latest activity"}</span>
      {signal && <time dateTime={signal.date}>{signal.date}</time>}
    </div>
    <p className="mt-1 text-sm leading-snug text-slate-600">{signal?.title || "Open profile for evidence"}</p>
  </div>;
}
function groupOf(c:Competitor) {
  if (c.accountRole==="prospect") return "Priority accounts";
  if (c.accountRole==="network" || c.providerType==="partner") return "Networks & partners";
  return c.providerType==="competitor" ? "Competitors" : "Market references";
}
function CompanyCard({ row, following, selected, full, list, onCompare, onFollow, onEdit, onRemove }: {
  row: DirectoryRow; following: boolean; selected: boolean; full: boolean; list: boolean;
  onCompare: () => void; onFollow: () => void; onEdit: () => void; onRemove: () => void;
}) {
  const c = row.competitor;
  return <article className={cn(panel, "relative min-w-0 flex flex-col gap-4 p-4 sm:p-5", selected && "border-brand-primary ring-1 ring-brand-primary", list && "xl:grid xl:grid-cols-[minmax(180px,1.3fr)_minmax(125px,1fr)_minmax(160px,1.3fr)_auto] xl:items-center")}>
    <div className="flex min-w-0 items-start gap-3">
      <Logo company={c}/>
      <div className="min-w-0 flex-1">
        <Link href={profile(c)} className={cn(focus, "block break-words text-base font-bold tracking-tight text-foreground hover:text-brand-primary")}>{c.name}</Link>
        <p className="mt-0.5 break-words text-xs text-slate-500">{c.domain}</p>
        <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600"><span className={cn("size-2 rounded-full", c.status === "paused" ? "bg-slate-400" : "bg-teal-500")}/>{groupOf(c)} · {statusLabel[c.status]}</span>
      </div>
      <button type="button" aria-label={following ? "Unfollow " + c.name : "Follow " + c.name} aria-pressed={following} onClick={onFollow} className={cn(focus, "rounded-md p-2 text-slate-500 hover:bg-surface-muted", following && "text-brand-primary")}><Star size={18} fill={following ? "currentColor" : "none"}/></button>
    </div>
    <dl className={cn("grid grid-cols-2 gap-3 rounded-lg bg-surface-muted p-3", list && "xl:bg-transparent xl:p-0")}><Metric label="Revenue" value={c.revenue}/><Metric label="Employees" value={c.employees}/></dl>
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap gap-1.5">{c.coreBusiness.slice(0, 3).map(b => <span key={b} className="rounded-md border border-border px-2 py-1 text-xs text-slate-600">{b}</span>)}{c.coreBusiness.length > 3 && <span className="self-center text-xs text-slate-500">+{c.coreBusiness.length - 3}</span>}</div>
      <p className="flex items-start gap-1.5 text-xs leading-relaxed text-slate-500"><Globe2 size={14} className="mt-0.5 shrink-0"/>{c.keyMarkets.join(" · ") || "Markets not available"}</p>
      <Signal signal={row.signal}/>
    </div>
    <div className={cn("mt-auto flex flex-wrap items-center gap-2 border-t border-border pt-3", list && "xl:mt-0 xl:border-0 xl:pt-0")}>
      <button type="button" onClick={onCompare} disabled={full && !selected} aria-pressed={selected} className={cn(control, "inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40", selected && "border-brand-primary text-brand-primary")}>{selected ? <Check size={15}/> : <Plus size={15}/>} Compare</button>
      <Link href={profile(c)} className={cn(focus, "ml-auto inline-flex items-center gap-1 rounded-md py-2 text-xs font-bold text-brand-primary")}>Profile <ArrowRight size={15}/></Link>
      <CompetitorRowActions competitorName={c.name} competitorSlug={c.slug} isFollowing={following} onFollow={onFollow} onEdit={onEdit} onRemove={onRemove}/>
    </div>
  </article>;
}
function Comparison({ rows, onClear }: { rows: DirectoryRow[]; onClear: () => void }) {
  const maximum = Math.max(0, ...rows.map(({ competitor: c }) => c.employeesRaw ?? 0));
  const fields: { label: string; value: (c: Competitor) => string | undefined }[] = [
    { label: "Revenue (reported)", value: c => c.revenue },
    { label: "Reported growth", value: c => c.growth },
    { label: "Employees", value: c => c.employees },
    { label: "Capabilities", value: c => c.coreBusiness.join(" · ") },
    { label: "Markets", value: c => c.keyMarkets.join(" · ") },
  ];
  return <section id="competitor-comparison" className={cn(panel, "scroll-mt-6 p-4 sm:p-5")} aria-label="Company comparison">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-lg font-bold text-foreground">Side-by-side comparison</h2><p className="mt-1 text-xs text-slate-500">Reported sample figures; currencies and reporting periods may differ.</p></div><button onClick={onClear} className={cn(control, "text-xs font-semibold")}>Clear comparison</button></div>
    <div className="overflow-x-auto"><table className="w-full min-w-[460px] border-collapse text-left text-sm">
      <thead><tr><th scope="col" className="w-32 p-3 text-xs text-slate-500">Metric</th>{rows.map(({competitor:c}) => <th scope="col" key={c.id} className="min-w-[140px] p-3 align-top"><Link href={profile(c)} className="flex flex-wrap items-center gap-2 text-foreground hover:text-brand-primary"><Logo company={c} size={32}/>{c.name}</Link></th>)}</tr></thead>
      <tbody>{fields.map(field => <tr key={field.label} className="border-t border-border"><th scope="row" className="p-3 text-xs font-medium text-slate-500">{field.label}</th>{rows.map(({competitor:c}) => <td key={c.id} className="p-3 align-top text-sm text-foreground">{field.value(c) || "—"}</td>)}</tr>)}</tbody>
    </table></div>
    <div className="mt-5 rounded-lg border border-border p-4"><h3 className="text-sm font-bold text-foreground">Workforce size</h3><p className="mb-4 mt-1 text-xs text-slate-500">Employees · zero-based scale · reported figures</p>
      {maximum > 0 ? <div className="space-y-3">{rows.map(({competitor:c}) => <div key={c.id} className="grid grid-cols-[minmax(70px,1fr)_minmax(70px,2fr)_5.5rem] items-center gap-3 text-xs"><span className="break-words font-medium text-foreground">{c.name}</span><div className="h-3 rounded-sm bg-surface-muted" aria-hidden="true">{c.employeesRaw != null && <div className="h-full rounded-sm" style={{width: Math.max(0, c.employeesRaw) / maximum * 100 + "%", background: c.isPrimary ? "var(--chart-4)" : "var(--chart-1)"}}/>}</div><span className="font-bold tabular-nums text-foreground">{c.employeesRaw != null ? c.employeesRaw.toLocaleString("en-US") : "—"}</span></div>)}</div> : <p className="text-sm text-slate-500">No comparable employee counts available.</p>}
    </div>
  </section>;
}
export default function CompetitorDirectory(p: Props) {
  const [view, setView] = useState<"grid" | "list">("grid");
  const [watchOnly, setWatchOnly] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const compared = p.universe.filter(r => selected.includes(r.competitor.id));
  const ids = compared.map(r => r.competitor.id);
  const [group,setGroup]=useState("All");
  const shown = p.rows.filter(r=>group==="All"||groupOf(r.competitor)===group).filter(r => !watchOnly || p.followedIds.has(r.competitor.id));
  const peers = p.universe.filter(r => !r.competitor.isPrimary);
  const markets = useMemo(() => [...new Set(p.universe.flatMap(r => r.competitor.keyMarkets))].sort(), [p.universe]);
  const businesses = useMemo(() => [...new Set(p.universe.flatMap(r => r.competitor.coreBusiness))].sort(), [p.universe]);
  const activities = [...new Set(p.universe.flatMap(r => r.signal ? [r.signal.type] : []))].sort();
  const followed = peers.filter(r => p.followedIds.has(r.competitor.id)).length;
  const activeCount = p.filters.geography.length + p.filters.businessLine.length + Number(p.filters.activityType !== "All") + Number(p.filters.status !== "all");
  const toggleCompare = (id: string) => setSelected(ids.includes(id) ? ids.filter(x => x !== id) : ids.length < 3 ? [...ids, id] : ids);
  const reset = () => { p.setFilters(emptyFilters); setWatchOnly(false); setGroup("All"); };
  return <main className="mx-auto w-full max-w-[1600px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Company intelligence</h1><p className="mt-1 text-sm text-slate-500">Explore companies, monitor activity and benchmark your position.</p></div>
      <button onClick={p.onAdd} className={primaryButton}><Plus size={18}/> Add competitor</button>
    </header>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {[{ label: "Tracked companies", value: peers.length, icon: Building2 }, { label: "Markets covered", value: new Set(peers.flatMap(r => r.competitor.keyMarkets)).size, icon: Globe2 }, { label: "Companies with activity", value: peers.filter(r => r.signal).length, icon: ChartNoAxesColumnIncreasing }, { label: "Following this session", value: followed, icon: Star }].map(({label,value,icon:Icon}) => <div key={label} className={cn(panel, "flex min-w-0 items-start gap-3 p-4")}><span className="hidden shrink-0 rounded-lg bg-[var(--accent-soft)] p-2 text-brand-primary sm:block"><Icon size={19}/></span><div><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-foreground">{value}</p></div></div>)}
    </div>
    <div className="flex flex-wrap gap-2">
      {["All","Competitors","Priority accounts","Networks & partners","Market references"].map(g=><button type="button" key={g} onClick={()=>setGroup(g)} aria-pressed={g===group} className={cn(control,g===group&&"bg-indigo-100 text-indigo-900")}>{g} · {peers.filter(r=>g==="All"||groupOf(r.competitor)===g).length}</button>)}
      <Link className="inline-flex items-center gap-1 rounded-xl bg-indigo-700 px-4 py-2 text-sm font-bold text-white" href="/discovery">Potential competitors <ArrowRight size={15}/></Link>
    </div>
    {p.primary && <section className={cn(panel, "flex flex-wrap items-center gap-4 border-l-4 border-l-brand-primary p-5")}>
      <Logo company={p.primary.competitor} size={52}/>
      <div className="min-w-0 flex-1 basis-48"><p className="text-xs font-semibold text-brand-primary">Your benchmark</p><Link href={profile(p.primary.competitor)} className="mt-1 block text-lg font-bold text-foreground hover:text-brand-primary">{p.primary.competitor.name}</Link><p className="mt-1 text-xs leading-relaxed text-slate-500">{p.primary.competitor.description}</p></div>
      <dl className="flex flex-wrap gap-6"><Metric label="Revenue" value={p.primary.competitor.revenue}/><Metric label="Employees" value={p.primary.competitor.employees}/></dl>
      <div className="flex flex-wrap gap-2"><button onClick={() => toggleCompare(p.primary!.competitor.id)} disabled={ids.length === 3 && !ids.includes(p.primary.competitor.id)} aria-pressed={ids.includes(p.primary.competitor.id)} className={cn(control, "text-xs font-semibold disabled:opacity-40")}>{ids.includes(p.primary.competitor.id) ? "✓ Selected" : "+ Compare"}</button><Link href={profile(p.primary.competitor)} className={cn(control, "inline-flex items-center gap-2 text-xs font-semibold text-brand-primary")}>View profile <ArrowRight size={15}/></Link></div>
    </section>}
    <section className="space-y-3" aria-label="Competitor directory">
      <div className="flex flex-wrap items-end justify-between gap-2"><div><h2 className="text-lg font-bold text-foreground">Competitor directory</h2><p className="mt-1 text-xs text-slate-500">Sample directory data · follows and removals are session-only</p></div><div className="flex gap-1 rounded-lg border border-border bg-surface p-1">{([{value:"grid",Icon:LayoutGrid},{value:"list",Icon:List}] as const).map(({value,Icon}) => <button key={value} onClick={() => setView(value)} aria-label={value + " view"} aria-pressed={view === value} className={cn(focus,"rounded-md p-2 text-slate-500", view === value && "bg-[var(--accent-soft)] text-brand-primary")}><Icon size={17}/></button>)}</div></div>
      <div className={cn(panel,"space-y-3 p-3 sm:p-4")}>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] flex-1"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input aria-label="Search competitors" placeholder="Search companies, markets, activity…" value={p.filters.search} onChange={e=>p.setFilters({...p.filters,search:e.target.value})} className={cn(control,"w-full pl-9 pr-9")}/>{p.filters.search && <button aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1" onClick={()=>p.setFilters({...p.filters,search:""})}><X size={16}/></button>}</div>
          <button onClick={()=>setShowFilters(v=>!v)} aria-expanded={showFilters} className={cn(control,"flex items-center gap-2")}><SlidersHorizontal size={16}/> Filters{activeCount ? " (" + activeCount + ")" : ""}<ChevronDown size={14}/></button>
          <label className="sr-only" htmlFor="competitor-sort">Sort competitors</label><select id="competitor-sort" value={p.sortBy} onChange={e=>p.setSortBy(e.target.value)} className={control}><option value="activity">Recent activity</option><option value="name">Company A–Z</option><option value="revenue">Revenue (EUR equivalent)</option><option value="employees">Employees</option><option value="added">Recently added</option></select>
        </div>
        {showFilters && <div className="space-y-3 border-t border-border pt-3">
          {([{key:"geography",label:"Markets",options:markets},{key:"businessLine",label:"Capabilities",options:businesses}] as const).map(({key,label,options})=><fieldset key={key}><legend className="mb-2 text-xs font-semibold text-slate-500">{label}</legend><div className="flex flex-wrap gap-1.5">{options.map(o=><button type="button" key={o} aria-pressed={p.filters[key].includes(o)} onClick={()=>p.setFilters({...p.filters,[key]:p.filters[key].includes(o)?p.filters[key].filter(x=>x!==o):[...p.filters[key],o]})} className={cn(control,"px-2 py-1 text-xs",p.filters[key].includes(o)&&"border-brand-primary text-brand-primary")}>{o}</button>)}</div></fieldset>)}
          <div className="flex flex-wrap gap-3"><label className="flex items-center gap-2 text-xs text-slate-500">Activity<select value={p.filters.activityType} onChange={e=>p.setFilters({...p.filters,activityType:e.target.value})} className={control}><option value="All">All types</option>{activities.map(a=><option key={a}>{a}</option>)}</select></label><label className="flex items-center gap-2 text-xs text-slate-500">Status<select value={p.filters.status} onChange={e=>p.setFilters({...p.filters,status:e.target.value as CompetitorFilterState["status"]})} className={control}><option value="all">All statuses</option>{Object.entries(statusLabel).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>
        </div>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <div className="flex gap-1.5">{[false,true].map(value=><button key={String(value)} aria-pressed={watchOnly === value} onClick={()=>setWatchOnly(value)} className={cn(focus,"rounded-md px-3 py-1.5 text-xs font-semibold text-slate-500",watchOnly===value&&"bg-[var(--accent-soft)] text-brand-primary")}>{value?"Following ("+followed+")":"All competitors ("+peers.length+")"}</button>)}</div>
          <div className="flex items-center gap-3"><span aria-live="polite" className="text-xs text-slate-500">{shown.length} results</span>{(activeCount>0||p.filters.search||watchOnly)&&<button onClick={reset} className="text-xs font-semibold text-brand-primary">Reset</button>}</div>
        </div>
      </div>
      {ids.length>0 && <div className={cn(panel,"flex flex-wrap items-center gap-2 border-brand-primary p-3")}><span className="text-sm font-bold text-foreground">{ids.length}/3 selected</span>{compared.map(({competitor:c})=><button key={c.id} onClick={()=>toggleCompare(c.id)} className="flex items-center gap-1 rounded-md bg-surface-muted px-2 py-1 text-xs text-foreground" aria-label={"Remove "+c.name+" from comparison"}>{c.name}<X size={12}/></button>)}<button onClick={()=>setCompareOpen(v=>!v)} disabled={ids.length<2} className={cn(primaryButton,"ml-auto disabled:opacity-40")}>{compareOpen&&ids.length>=2?"Hide comparison":"Compare companies"}</button><button onClick={()=>{setSelected([]);setCompareOpen(false);}} className="px-2 text-xs font-semibold text-slate-500">Clear</button></div>}
      {compareOpen && ids.length>=2 && <Comparison rows={compared} onClear={()=>{setSelected([]);setCompareOpen(false);}}/>}
      {shown.length ? <div className={cn("grid gap-3",view==="grid"?"md:grid-cols-2 2xl:grid-cols-3":"grid-cols-1")}>{shown.map(row=><CompanyCard key={row.competitor.id} row={row} selected={ids.includes(row.competitor.id)} full={ids.length===3} following={p.followedIds.has(row.competitor.id)} list={view==="list"} onCompare={()=>toggleCompare(row.competitor.id)} onFollow={()=>p.onFollow(row.competitor.id)} onEdit={()=>p.onEdit(row.competitor.id)} onRemove={()=>p.onRemove(row.competitor.id)}/>)}</div> : <div className={cn(panel,"flex flex-col items-center py-14 text-center")}><Building2 size={28} className="mb-3 text-slate-400"/><h3 className="font-bold text-foreground">{peers.length?"No matching companies":"No competitors yet"}</h3><p className="mt-1 text-sm text-slate-500">{peers.length?"Try changing your search or filters.":"Add a company to begin monitoring."}</p><button onClick={peers.length?reset:p.onAdd} className={cn(control,"mt-4 text-sm font-semibold")}>{peers.length?"Reset filters":"Add competitor"}</button></div>}
    </section>
  </main>;
}
