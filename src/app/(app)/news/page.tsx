"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { Activity, ArrowDownToLine, ArrowLeft, ArrowRight, Building2, Calendar, ChevronDown, ExternalLink, Filter, Info, Newspaper, RefreshCw, Search, Target, X } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Link from "next/link";
import { useCompanyScope } from "@/lib/competitors/use-company-scope";
import { scopeCompanyRows } from "@/lib/competitors/workspace-links";
import { useOrgContext } from "@/lib/context/OrgContext";
import { fetchAllDevelopments } from "../actions";
import type { DevelopmentRow } from "@/lib/supabase/types";
import { isDigitalTechnologyRecord } from "@/lib/intelligence/visibility";
import { MOCK_INTELLIGENCE } from "@/data/mockIntelligence";
import RivalMapLoader from "@/components/ui/RivalMapLoader";
import { cn } from "@/lib/utils";
import { buildTrend, categoryOf, cleanSummary, companyOf, dateOf, deduplicate, eventOf, filterRows, geographyOf, humanize, isHighImpact, isMA, matchesDrill, ranked, sortRecent, type Drill, type RankedItem, type TimeRange, type TrendPoint } from "./analytics";

type View = "overview" | "feed" | "competitors" | "signals";
const VIEWS: {id:View;label:string}[] = [{id:"overview",label:"Overview"},{id:"feed",label:"Live feed"},{id:"competitors",label:"Competitors"},{id:"signals",label:"Strategic signals"}];
const RANGES: {id:TimeRange;label:string}[] = [{id:"7d",label:"Last 7 days"},{id:"30d",label:"Last 30 days"},{id:"90d",label:"Last 90 days"},{id:"1y",label:"Last year"},{id:"all",label:"All time"}];
const panel = "min-w-0 rounded-xl border border-border bg-surface";
const control = "min-h-10 rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-foreground outline-none transition hover:border-[var(--border-strong)] focus-visible:ring-2 focus-visible:ring-brand-primary";
const focus = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]";
const fmt = (time: number) => Number.isFinite(time) ? new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(time) : "Date unavailable";

function demoRows(): DevelopmentRow[] {
  return MOCK_INTELLIGENCE.map(s=>({
    id:s.id,company_id:s.company.slug,company_name:s.company.name,category:s.pillar??s.type,event_type:s.type,title:s.title,summary:s.summary??"",
    published_at:s.source?.publishedAt??s.date??"",geography:s.geography??null,business_line:s.businessLine??null,
    source_title:s.source?.name??"",source_url:"",source_type:"demo",source_reliability:1,confidence:0.9,importance:3,
    why_it_matters:s.whyItMatters??null,details:{},created_at:s.source?.publishedAt??s.date??"",source_engine:"mock",
  }));
}
function visibleRows(rows: DevelopmentRow[]) {
  return rows.filter(row=>!isDigitalTechnologyRecord(row as unknown as Record<string,unknown>));
}
function safeSource(value: string) {
  try {const url=new URL(value);return ["http:","https:"].includes(url.protocol)?url.href:null;}catch{return null;}
}
function CategoryBadge({value}:{value:string}) {
  return <span className="inline-flex max-w-full rounded-md border border-border bg-surface-muted px-2 py-0.5 text-xs font-semibold text-slate-700">{humanize(value)}</span>;
}
function Section({title,description,action,children,className}:{title:string;description?:string;action?:React.ReactNode;children:React.ReactNode;className?:string}) {
  return <section className={cn(panel,"p-4 sm:p-5",className)}>
    <header className="mb-4 flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="text-base font-extrabold tracking-tight text-foreground sm:text-lg">{title}</h2>{description&&<p className="mt-1 text-xs text-slate-500">{description}</p>}</div>{action}</header>
    {children}
  </section>;
}
function Metric({label,value,detail,icon:Icon,onClick}:{label:string;value:number;detail:string;icon:typeof Activity;onClick:()=>void}) {
  return <button type="button" data-activity="Explore metric" onClick={onClick} className={cn(panel,focus,"group flex min-w-0 items-start gap-3 p-4 text-left transition hover:border-brand-primary")}>
    <span className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-brand-primary"><Icon size={18} aria-hidden="true"/></span>
    <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-slate-500">{label}</span><span className="my-1 block text-3xl font-extrabold tabular-nums tracking-tight text-foreground">{value.toLocaleString()}</span><span className="block text-xs text-slate-500">{detail}</span></span>
    <ArrowRight size={14} className="mt-1 shrink-0 text-slate-400 transition group-hover:text-brand-primary" aria-hidden="true"/>
  </button>;
}
function RankedChart({items,total,onSelect,benchmark,limit=10}:{items:RankedItem[];total:number;onSelect:(name:string)=>void;benchmark?:string;limit?:number}) {
  const [expanded,setExpanded]=useState(false);
  const displayed=expanded?items:items.slice(0,limit);
  const max=items[0]?.count??1;
  if(!items.length)return <p className="py-8 text-center text-sm text-slate-500">No matching developments.</p>;
  return <div>
    <div className="space-y-1" aria-label="Ranked development counts">
      {displayed.map(({name,count})=><button type="button" key={name} data-activity="Filter" onClick={()=>onSelect(name)} className={cn(focus,"grid w-full grid-cols-[minmax(82px,1fr)_minmax(64px,1.5fr)_3.4rem] items-center gap-2 rounded-lg px-1.5 py-1.5 text-left transition hover:bg-surface-muted sm:grid-cols-[minmax(100px,1fr)_minmax(100px,1.7fr)_4.2rem]")} aria-label={`${name}: ${count} developments, ${total?(100*count/total).toFixed(1):0}% of current results. View evidence.`}>
        <span className="min-w-0 break-words text-xs font-semibold leading-tight text-foreground">{name.includes("_")?humanize(name):name}{name===benchmark&&<span className="mt-0.5 block text-[10px] font-semibold text-status-high">Benchmark</span>}</span>
        <span className="flex h-3.5 items-center rounded-sm bg-surface-muted" aria-hidden="true"><span className="block h-full rounded-sm" style={{width:`${100*count/max}%`,background:name===benchmark?"var(--chart-4)":"var(--chart-1)"}}/></span>
        <span className="text-right text-xs font-bold tabular-nums text-foreground">{count.toLocaleString()} <span className="font-normal text-slate-500">{total?Math.round(count/total*100):0}%</span></span>
      </button>)}
    </div>
    {items.length>limit&&<button type="button" onClick={()=>setExpanded(v=>!v)} className={cn(focus,"mt-3 inline-flex items-center gap-1 rounded px-1 text-xs font-bold text-brand-primary")}>{expanded?"Show fewer":`Show all ${items.length}`}<ChevronDown size={14} className={expanded?"rotate-180":""}/></button>}
  </div>;
}
function TrendChart({points,size,undated,onSelect}:{points:TrendPoint[];size:string;undated:number;onSelect:(point:TrendPoint)=>void}) {
  const byKey=new Map(points.map(p=>[p.key,p]));
  if(!points.length)return <p className="py-16 text-center text-sm text-slate-500">No dated developments to plot.</p>;
  return <>
    <div className="h-[230px] min-w-0 sm:h-[250px]" aria-label={`Development counts by ${size}, ordered chronologically`}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <AreaChart data={points} margin={{top:12,right:10,bottom:4,left:0}} onClick={state=>{const point=byKey.get(String(state.activeLabel??""));if(point)onSelect(point);}}>
          <CartesianGrid vertical={false} stroke="var(--border)"/>
          <XAxis dataKey="key" tickFormatter={key=>byKey.get(String(key))?.label??""} minTickGap={30} tick={{fontSize:11,fill:"var(--text-secondary)"}} tickLine={false} axisLine={{stroke:"var(--border)"}}/>
          <YAxis width={34} allowDecimals={false} domain={[0,"auto"]} tick={{fontSize:11,fill:"var(--text-secondary)"}} axisLine={false} tickLine={false}/>
          <Tooltip labelFormatter={key=>byKey.get(String(key))?.label??String(key)} contentStyle={{background:"var(--surface-elevated)",border:"1px solid var(--border)",borderRadius:8,color:"var(--foreground)",fontSize:12}} itemStyle={{color:"var(--foreground)"}}/>
          <Area type="linear" dataKey="count" name="Developments" stroke="var(--chart-1)" strokeWidth={2.25} fill="var(--accent-soft)" fillOpacity={1} dot={points.length<=14?{r:3,fill:"var(--surface)",stroke:"var(--chart-1)",strokeWidth:1.5}:false} activeDot={{r:5,stroke:"var(--surface)",strokeWidth:2}} isAnimationActive={false}/>
        </AreaChart>
      </ResponsiveContainer>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3"><p className="text-xs text-slate-500">Developments per {size} · UTC{undated>0?` · ${undated} undated excluded`:""}</p>
      <label className="flex items-center gap-2 text-xs text-slate-500">Inspect period<select className={cn(control,"min-h-8 text-xs")} value="" onChange={e=>{const point=byKey.get(e.target.value);if(point)onSelect(point);}}><option value="">Choose…</option>{points.map(p=><option key={p.key} value={p.key}>{p.label} ({p.count})</option>)}</select></label>
    </div>
  </>;
}
function NewsRow({row,onOpen,selected=false}:{row:DevelopmentRow;onOpen:()=>void;selected?:boolean}) {
  return <button type="button" data-activity="Read development" onClick={onOpen} aria-pressed={selected} className={cn(focus,"group flex w-full items-start gap-3 rounded-lg px-2 py-3 text-left transition",selected?"bg-[var(--accent-soft)]":"hover:bg-surface-muted")}>
    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-muted text-xs font-extrabold text-slate-600">{companyOf(row).split(/\s+/).map(x=>x[0]).join("").slice(0,3).toUpperCase()}</span>
    <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><span className="text-xs font-bold text-foreground">{companyOf(row)}</span><CategoryBadge value={categoryOf(row)}/><span className="text-xs text-slate-500">{fmt(dateOf(row))}</span></span><span className="mt-1 block text-sm font-bold leading-snug text-foreground group-hover:text-brand-primary">{row.title}</span>{cleanSummary(row.summary)&&<span className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">{cleanSummary(row.summary)}</span>}</span>
    <ArrowRight size={15} className="mt-1 shrink-0 text-slate-400 group-hover:text-brand-primary" aria-hidden="true"/>
  </button>;
}
function NewsDetail({row,onClose}:{row:DevelopmentRow;onClose:()=>void}) {
  const source=safeSource(row.source_url);
  return <aside className={cn(panel,"order-first self-start p-5 xl:order-last")} aria-label="Development detail">
    <div className="mb-4 flex items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-500">Development detail</span><button type="button" onClick={onClose} className={cn(focus,"rounded p-1.5 text-slate-500 hover:bg-surface-muted")} aria-label="Close development detail"><X size={18}/></button></div>
    <div className="flex flex-wrap items-center gap-2"><CategoryBadge value={categoryOf(row)}/><span className="text-xs text-slate-500">{fmt(dateOf(row))}</span></div>
    <h2 className="mt-3 text-xl font-extrabold leading-snug text-foreground">{row.title}</h2><p className="mt-2 text-sm font-semibold text-brand-primary">{companyOf(row)}</p>
    <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">{cleanSummary(row.summary)||"No summary provided."}</p>
    {row.why_it_matters&&<div className="mt-4 rounded-lg border border-border bg-[var(--accent-soft)] p-3"><h3 className="text-xs font-bold text-foreground">Source intelligence interpretation</h3><p className="mt-1 text-sm leading-relaxed text-foreground">{row.why_it_matters}</p></div>}
    <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-4 text-sm">{[["Event type",humanize(eventOf(row))],["Geography",geographyOf(row)],["Business line",row.business_line||"Not specified"],["Importance",row.importance>0?`${row.importance}/5`:"Not scored"],["Confidence",row.confidence>0?`${Math.round(row.confidence*100)}% (reported)`:"Not scored"]].map(([k,v])=><div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="mt-1 font-semibold text-foreground">{v}</dd></div>)}</dl>
    <div className="mt-5 border-t border-border pt-4">{source?<a href={source} target="_blank" rel="noopener noreferrer" className={cn(focus,"inline-flex items-center gap-2 rounded text-sm font-bold text-brand-primary")}>Open original source <ExternalLink size={14}/></a>:<p className="text-sm text-slate-500">Original source URL unavailable.</p>}{row.source_title&&<p className="mt-1 text-xs text-slate-500">{row.source_title}</p>}</div>
  </aside>;
}
function exportCSV(rows:DevelopmentRow[]) {
  const cell=(value:unknown)=>{let s=String(value??"");if(/^[\s]*[=+\-@]/.test(s)||/^[\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
  const header=["Date","Company","Category","Event type","Title","Summary","Geography","Business line","Importance","Confidence","Source"];
  const csv=[header,...rows.map(r=>[fmt(dateOf(r)),companyOf(r),categoryOf(r),eventOf(r),r.title,cleanSummary(r.summary),geographyOf(r),r.business_line,r.importance,r.confidence,r.source_url])].map(row=>row.map(cell).join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8;"}));const a=document.createElement("a");a.href=url;a.download="rivalmap-market-intelligence.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export default function NewsPage() {
  return <Suspense fallback={<RivalMapLoader variant="panel" title="Loading market intelligence"/>}><NewsWorkspace/></Suspense>;
}
function NewsWorkspace() {
  const {organizationId}=useOrgContext();
  const {scope,setCompany:setScope,params}=useCompanyScope();
  const company=scope?.name??"all";
  const setCompany=(value:string)=>setScope(value==="all"?"":value);
  const [data,setData]=useState<DevelopmentRow[]>([]),[status,setStatus]=useState<"loading"|"live"|"sample"|"error">("loading"),[error,setError]=useState(""),[refresh,setRefresh]=useState(0);
  const [range,setRange]=useState<TimeRange>("all"),[category,setCategory]=useState("all"),[search,setSearch]=useState(""),[benchmark,setBenchmark]=useState("");
  const [view,setView]=useState<View>(()=>params.get("view")==="feed"?"feed":"overview"),[drill,setDrill]=useState<Drill|null>(null),[selected,setSelected]=useState<string|null>(null),[pageSize,setPageSize]=useState(20);
  const [now,setNow]=useState(()=>Date.now());
  const [loadedOrg,setLoadedOrg]=useState(organizationId);
  useEffect(()=>{
    let active=true;
    async function load(){
      try{
        const rows=await fetchAllDevelopments();
        if(!active)return;
        const hasRows=!!rows?.length;
        setData(visibleRows(hasRows?rows:demoRows()));setLoadedOrg(organizationId);setStatus(hasRows?"live":"sample");setNow(Date.now());
      }catch(e){if(active){setData([]);setLoadedOrg(organizationId);setError(e instanceof Error?e.message:"Could not load market intelligence.");setStatus("error");}}
    }
    void load();return()=>{active=false;};
  },[organizationId,refresh]);
  const unique=useMemo(()=>loadedOrg===organizationId?deduplicate(data):[],[data,loadedOrg,organizationId]);
  const companies=useMemo(()=>ranked(unique,companyOf).map(x=>x.name),[unique]);
  const companyOptions=company!=="all"&&!companies.includes(company)?[company,...companies]:companies;
  const categories=useMemo(()=>ranked(unique,categoryOf).map(x=>x.name),[unique]);
  const filtered=useMemo(()=>filterRows(scopeCompanyRows(unique,scope,"news",row=>row.company_id,companyOf),{range,company:"all",category,search},now),[unique,range,scope,category,search,now]);
  const metrics=useMemo(()=>({companies:ranked(filtered,companyOf),categories:ranked(filtered,categoryOf),types:ranked(filtered,eventOf),geos:ranked(filtered,geographyOf),ma:filtered.filter(isMA).length,high:filtered.filter(isHighImpact).length,unscored:filtered.filter(r=>!(r.importance>0)).length,recent:filtered.filter(r=>dateOf(r)>=now-7*86400000&&dateOf(r)<=now).length,trend:buildTrend(filtered,range,now)}),[filtered,range,now]);
  const feedRows=useMemo(()=>sortRecent(filtered.filter(r=>matchesDrill(r,drill,metrics.trend.size,now))),[filtered,drill,metrics.trend.size,now]);
  const recent=useMemo(()=>sortRecent(filtered).slice(0,3),[filtered]);
  const selectedRow=feedRows.find(r=>r.id===selected);
  const lead=metrics.companies.slice(0,2);
  const leadShare=filtered.length?lead.reduce((s,x)=>s+x.count,0)/filtered.length*100:0;
  const resetDrill=()=>{setDrill(null);setSelected(null);setPageSize(20);};
  const navigate=(next:View)=>{resetDrill();setView(next);};
  const openDrill=(next:Drill|null)=>{setDrill(next);setSelected(null);setPageSize(20);setView("feed");};
  const openRow=(row:DevelopmentRow)=>{setDrill(null);setSelected(row.id);setPageSize(20);setView("feed");};
  const drillRank=(field:Drill["field"],name:string)=>openDrill({field,value:name,label:name.includes("_")?humanize(name):name});
  const clearFilters=()=>{setRange("all");setCompany("all");setCategory("all");setSearch("");resetDrill();};
  const filteredState=range!=="all"||company!=="all"||category!=="all"||search.trim()!=="";
  const isLoading=status==="loading"||loadedOrg!==organizationId;
  return <div className="min-h-full bg-background text-foreground">
    <div className="mx-auto max-w-[1680px] px-4 py-5 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>{scope?.slug&&<Link href={"/competitors/"+encodeURIComponent(scope.slug)+"#overview"} className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-primary"><ArrowLeft size={14}/> Back to {scope.name}</Link>}<div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><Newspaper size={15}/> Market updates</div><h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-[30px]">Market Intelligence</h1><p className="mt-1 text-sm text-slate-500">Track competitor moves and understand their strategic impact.</p></div>
        <div className="flex flex-wrap items-center gap-2"><button type="button" onClick={()=>{setStatus("loading");setError("");setRefresh(v=>v+1);}} disabled={isLoading} className={cn(control,"inline-flex items-center gap-2 disabled:opacity-50")}><RefreshCw size={15} className={isLoading?"animate-spin":""}/> Refresh data</button><button type="button" disabled={isLoading||status==="error"||!filtered.length} onClick={()=>exportCSV(view==="feed"?feedRows:filtered)} className={cn(focus,"inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-primary px-3 text-sm font-bold text-white disabled:opacity-40")}><ArrowDownToLine size={15}/> Export CSV</button></div>
      </header>
      <div className="mt-5 flex items-center gap-5 overflow-x-auto border-b border-border" aria-label="Market intelligence views">
        {VIEWS.map(tab=><button key={tab.id} type="button" aria-current={view===tab.id?"page":undefined} data-activity="Tab" onClick={()=>navigate(tab.id)} className={cn(focus,"shrink-0 border-b-2 px-1 pb-3 pt-1 text-sm font-bold transition",view===tab.id?"border-brand-primary text-brand-primary":"border-transparent text-slate-500 hover:text-foreground")}>{tab.label}</button>)}
      </div>
      <div className={cn(panel,"mt-4 flex flex-wrap items-end gap-3 p-3")}>
        <div className="flex size-9 items-center justify-center text-slate-500" aria-hidden="true"><Filter size={17}/></div>
        <label className="flex min-w-[128px] flex-col gap-1 text-xs font-semibold text-slate-500">Date range<select className={control} value={range} onChange={e=>{setRange(e.target.value as TimeRange);resetDrill();}}>{RANGES.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}</select></label>
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-semibold text-slate-500 sm:flex-none">Company<select className={cn(control,"max-w-[200px]")} value={company} onChange={e=>{setCompany(e.target.value);resetDrill();}}><option value="all">All companies</option>{companyOptions.map(c=><option key={c}>{c}</option>)}</select></label>
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-semibold text-slate-500 sm:flex-none">Category<select className={cn(control,"max-w-[200px]")} value={category} onChange={e=>{setCategory(e.target.value);resetDrill();}}><option value="all">All categories</option>{categories.map(c=><option key={c} value={c}>{humanize(c)}</option>)}</select></label>
        <label className="flex min-w-[180px] flex-1 flex-col gap-1 text-xs font-semibold text-slate-500">Search<span className="relative"><Search size={15} className="pointer-events-none absolute left-3 top-3 text-slate-400"/><input className={cn(control,"w-full pl-9")} placeholder="Search developments…" value={search} onChange={e=>{setSearch(e.target.value);resetDrill();}}/></span></label>
        {filteredState&&<button type="button" onClick={clearFilters} className={cn(focus,"min-h-10 rounded px-2 text-xs font-bold text-brand-primary")}>Clear filters</button>}
      </div>
      {isLoading?<div className="mt-4"><RivalMapLoader variant="panel" title="Loading market intelligence" subtitle="Collecting source-linked developments."/></div>:status==="error"?<div role="alert" className={cn(panel,"mt-4 p-8 text-center")}><h2 className="text-lg font-bold">Unable to load intelligence</h2><p className="mt-2 text-sm text-slate-500">{error}</p><button type="button" className={cn(control,"mt-4")} onClick={()=>{setStatus("loading");setRefresh(v=>v+1);}}>Try again</button></div>:<>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500"><span>{status==="sample"?"Sample data — no live developments returned":"Source-linked data"} · {filtered.length.toLocaleString()} matching records{data.length!==unique.length?` · ${data.length-unique.length} duplicate source records excluded`:""}</span><span>Last loaded {new Date(now).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</span></div>
        {view==="overview"&&<>
          <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Metric label="Developments" value={filtered.length} detail="Current selection" icon={Activity} onClick={()=>openDrill(null)}/>
            <Metric label="Last 7 days" value={metrics.recent} detail="Within selected filters" icon={Calendar} onClick={()=>openDrill({field:"recent",value:"",label:"Last 7 days"})}/>
            <Metric label="M&A events" value={metrics.ma} detail="Mergers and acquisitions" icon={Target} onClick={()=>openDrill({field:"ma",value:"",label:"M&A events"})}/>
            <Metric label="Companies" value={metrics.companies.length} detail="With recorded activity" icon={Building2} onClick={()=>navigate("competitors")}/>
          </div>
          {lead.length>0&&<div className="mt-3 flex items-start gap-2 rounded-lg border border-border bg-[var(--accent-soft)] px-4 py-3 text-sm"><Info size={17} className="mt-0.5 shrink-0 text-brand-primary"/><p><strong>{lead.map(x=>x.name).join(" and ")}</strong> {lead.length===1?"accounts":"account"} for <strong>{leadShare.toFixed(1)}%</strong> of recorded developments in this selection. <span className="text-slate-500">Publication volume is not market share.</span></p></div>}
          <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            <Section title="Development activity" description="Chronological activity · Click a period to inspect its evidence"><TrendChart {...metrics.trend} onSelect={p=>openDrill({field:"period",value:p.key,label:p.label})}/></Section>
            <Section title="Competitor activity" description="Ranked by source-linked development count" action={<label className="flex items-center gap-2 text-xs text-slate-500">Benchmark<select className={cn(control,"min-h-8 max-w-[145px] text-xs")} value={benchmark} onChange={e=>setBenchmark(e.target.value)}><option value="">None</option>{companies.map(c=><option key={c}>{c}</option>)}</select></label>}><RankedChart items={metrics.companies} total={filtered.length} benchmark={benchmark} onSelect={n=>drillRank("company",n)}/></Section>
            <Section title="Activity by category" description="Direct counts and share of current selection"><RankedChart items={metrics.categories} total={filtered.length} limit={8} onSelect={n=>drillRank("category",n)}/></Section>
            <Section title="Latest developments" description="Most recent source-linked records" action={<button type="button" onClick={()=>openDrill(null)} className={cn(focus,"inline-flex items-center gap-1 rounded text-xs font-bold text-brand-primary")}>View live feed <ArrowRight size={14}/></button>}>{recent.length?<div className="divide-y divide-border">{recent.map(row=><NewsRow key={row.id} row={row} onOpen={()=>openRow(row)}/>)}</div>:<p className="py-6 text-sm text-slate-500">No matching developments.</p>}</Section>
            <Section title="Event type mix" description="Ranked event classifications"><RankedChart items={metrics.types} total={filtered.length} limit={7} onSelect={n=>drillRank("event",n)}/></Section>
            <Section title="Reported geography" description="Source classifications; global and unspecified are not countries"><RankedChart items={metrics.geos} total={filtered.length} limit={7} onSelect={n=>drillRank("geography",n)}/></Section>
          </div>
        </>}
        {view==="feed"&&<div className="mt-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><button type="button" onClick={()=>navigate("overview")} className={cn(focus,"mb-2 inline-flex items-center gap-1 rounded text-xs font-bold text-brand-primary")}><ArrowLeft size={14}/> Back to overview</button><h2 className="text-lg font-extrabold">{drill?drill.label:"Live feed"}</h2><p className="text-sm text-slate-500">{feedRows.length} matching developments · Newest first</p></div>{drill&&<button type="button" onClick={resetDrill} className={cn(control,"inline-flex items-center gap-2")}><X size={14}/> Clear drill-down</button>}</div>
          <div className={cn("grid items-start gap-4",selectedRow&&"xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]")}>
            <div className={cn(panel,"divide-y divide-border p-3")}>{feedRows.length?feedRows.slice(0,pageSize).map(row=><NewsRow key={row.id} row={row} selected={selected===row.id} onOpen={()=>setSelected(row.id)}/>):<p className="p-8 text-center text-sm text-slate-500">No records match this selection.</p>}{feedRows.length>pageSize&&<button type="button" onClick={()=>setPageSize(n=>n+20)} className={cn(focus,"w-full rounded-lg py-3 text-sm font-bold text-brand-primary")}>Show more ({feedRows.length-pageSize} remaining)</button>}</div>
            {selectedRow&&<NewsDetail row={selectedRow} onClose={()=>setSelected(null)}/>}
          </div>
        </div>}
        {view==="competitors"&&<div className="mt-4 grid gap-4 lg:grid-cols-2"><Section title="Competitor activity" description="Select a company to explore its underlying developments" action={<label className="flex items-center gap-2 text-xs text-slate-500">Benchmark<select className={control} value={benchmark} onChange={e=>setBenchmark(e.target.value)}><option value="">None</option>{companies.map(c=><option key={c}>{c}</option>)}</select></label>}><RankedChart items={metrics.companies} total={filtered.length} benchmark={benchmark} limit={15} onSelect={n=>drillRank("company",n)}/></Section><Section title="Activity breakdown" description="Competitive signals by category"><RankedChart items={metrics.categories} total={filtered.length} onSelect={n=>drillRank("category",n)}/></Section></div>}
        {view==="signals"&&<div className="mt-4 space-y-4"><div className="grid gap-3 sm:grid-cols-2"><Metric label="High-impact developments" value={metrics.high} detail="Reported importance ≥ 4/5" icon={Target} onClick={()=>openDrill({field:"impact",value:"",label:"High-impact developments"})}/><Metric label="M&A developments" value={metrics.ma} detail="Reported merger or acquisition" icon={Activity} onClick={()=>openDrill({field:"ma",value:"",label:"M&A developments"})}/></div><div className="rounded-lg border border-border bg-surface p-3 text-sm text-slate-500">{metrics.unscored} records have no positive importance score. An empty high-impact list does not establish an absence of strategic risk.</div><Section title="High-impact intelligence" description="Latest records that meet the reported importance threshold">{filtered.some(isHighImpact)?<div className="divide-y divide-border">{sortRecent(filtered.filter(isHighImpact)).slice(0,10).map(row=><NewsRow key={row.id} row={row} onOpen={()=>openRow(row)}/>)}</div>:<p className="py-6 text-sm text-slate-500">No developments meet the current importance threshold.</p>}</Section></div>}
      </>}
    </div>
  </div>;
}
