"use client";

import { Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { scopeCompanyRows } from "@/lib/competitors/workspace-links";
import { useCompanyScope } from "@/lib/competitors/use-company-scope";
import { ArrowLeft, ArrowDownRight, ArrowUpRight, Briefcase, Building2, CalendarDays, ChevronDown, Download, ExternalLink, Info, Laptop, Layers, MapPin, RefreshCw, Search, Sparkles, Users } from "lucide-react";
import { BarChart, Bar, Cell, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fetchAllHiringJobs } from "../actions";
import type { HiringJobRow } from "@/lib/supabase/types";
import { buildHiringAnalytics, classifyHiringSeniority, isHiringLeadershipRole } from "@/lib/supabase/queries/hiring";
import CompanyLogo from "@/components/ui/CompanyLogo";
import RivalMapLoader from "@/components/ui/RivalMapLoader";
import { MOCK_COMPETITORS } from "@/data/mockCompetitors";

const PALETTE = ["#1559e8", "#169f9e", "#f2b544", "#6479d8", "#8190a9", "#a6b9d4"];
const number = (n: number) => n.toLocaleString("en-US");
const percentage = (n: number, total: number) => total ? n / total * 100 : 0;
const company = (j: HiringJobRow) => j.company_name?.trim() || "Unknown";
const location = (j: HiringJobRow) => j.location?.trim() || "Unspecified";
const region = (j: HiringJobRow) => location(j).split(",").at(-1)?.trim() || "Unspecified";
const work = (j: HiringJobRow) => {
  const value = j.work_arrangement?.trim().toLowerCase().replace(/[_-]/g, " ");
  if (!value || /^(unknown|unspecified|n\/a|not specified|other)$/.test(value)) return "Unspecified";
  return value === "onsite" || value === "on site" ? "On-site" : value.replace(/\b\w/g, s => s.toUpperCase());
};
const detected = (j: HiringJobRow) => Date.parse(j.first_seen_at);
const fmt = (value: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
const formatPosted = (postedText: string | null, postedAt: string | null) => {
  const value = postedText?.trim();
  if (!value) return fmt(postedAt);
  // Some sources put a raw ISO timestamp in posted_text instead of a human label.
  if (/^\\d{4}-\\d{2}-\\d{2}(?:[Tt ]|$)/.test(value)) return fmt(value);
  return value;
};

function roleFunction(title: string) {
  if (/\b(engineer\w*|developer\w*|software|architect\w*|technician\w*|data|qa)\b/i.test(title)) return "Engineering";
  if (/\b(design\w*|ux|ui)\b/i.test(title)) return "Design";
  if (/\b(product manager|product owner|head of product)\b/i.test(title)) return "Product";
  if (/\b(sales|business development|account executive)\b/i.test(title)) return "Sales";
  if (/\b(marketing|growth|content|seo)\b/i.test(title)) return "Marketing";
  return "Operations & Other";
}
const seniority = classifyHiringSeniority;
function rank(jobs: HiringJobRow[], key: (j: HiringJobRow) => string) {
  const counts = new Map<string, number>();
  for (const job of jobs) { const name = key(job); counts.set(name, (counts.get(name) || 0) + 1); }
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
type Ranked = ReturnType<typeof rank>;
const panel = "min-w-0 rounded-lg border border-[#cbd5e3] bg-white p-4 shadow-[0_1px_2px_#192b4b08]";
const control = "h-10 w-full rounded-lg border border-[#bdcbdc] bg-white text-sm text-[#13223c] focus-visible:outline-2 focus-visible:outline-blue-600";
const button = "inline-flex items-center justify-center gap-2 rounded-lg border border-[#bdcbdc] bg-white px-4 py-2 text-sm font-semibold text-[#162643] hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-50";
const link = "text-[#1559e8] hover:underline focus-visible:outline-2 focus-visible:outline-blue-600";
function Card({ title, children, className = "", id }: { title: string; children: ReactNode; className?: string; id?: string }) {
  return <section id={id} className={panel + " " + className}><h2 className="mb-3 text-lg font-bold tracking-tight text-[#0d1b35]">{title}</h2>{children}</section>;
}
function Logo({ name }: { name: string }) {
  const c = MOCK_COMPETITORS.find(item => item.name.toLowerCase() === name.toLowerCase());
  return <CompanyLogo name={name} domain={c?.domain} logoUrl={c?.logo_url} size={26} className="shrink-0" />;
}
function Filter({ icon, label, value, options, onChange }: { icon: ReactNode; label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  return <label className="relative min-w-0"><span className="pointer-events-none absolute left-3 top-3 text-[#314966]">{icon}</span><select aria-label={label} className={control + " appearance-none pl-10 pr-8"} value={value} onChange={e => onChange(e.target.value)}>{options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select><ChevronDown size={16} className="pointer-events-none absolute right-3 top-3 text-slate-600" /></label>;
}
function RankedBars({ rows, onSelect, logos = false }: { rows: Ranked; onSelect: (name: string) => void; logos?: boolean }) {
  const max = rows[0]?.count || 1;
  return <div className="space-y-1.5">{rows.map((row, i) => <button key={row.name} onClick={() => onSelect(row.name)} title={row.name + ": " + number(row.count) + " openings — view listings"} className="group grid w-full grid-cols-[minmax(80px,1.1fr)_minmax(40px,2.6fr)_auto] items-center gap-2 rounded px-1 py-0.5 text-left text-sm hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-600"><span className="flex min-w-0 items-center gap-2">{logos && <Logo name={row.name}/>}<span className="truncate">{row.name}</span></span><span className="h-3.5 overflow-hidden rounded-sm bg-[#e7edf5]"><span className="block h-full rounded-sm" style={{ width: Math.max(0.5, row.count / max * 100) + "%", background: i === 0 ? "#1559e8" : "#3979ed" }}/></span><span className="min-w-12 text-right font-semibold tabular-nums">{number(row.count)}</span></button>)}{!rows.length && <p className="text-sm text-slate-500">No matching openings.</p>}</div>;
}
function Mix({ rows, total, onSelect }: { rows: Ranked; total: number; onSelect: (name: string) => void }) {
  return <><div className="flex h-7 overflow-hidden rounded-md bg-slate-100">{rows.map((r, i) => <button key={r.name} aria-label={r.name + " " + percentage(r.count,total).toFixed(1) + "%"} title={r.name + ": " + number(r.count)} onClick={() => onSelect(r.name)} style={{ width: percentage(r.count,total) + "%", background: PALETTE[i % PALETTE.length] }} className="overflow-hidden text-xs font-semibold text-white focus-visible:outline focus-visible:outline-white">{percentage(r.count,total) >= 12 ? percentage(r.count,total).toFixed(1) + "%" : ""}</button>)}</div><div className="mt-3 flex flex-wrap gap-x-3 gap-y-2">{rows.map((r,i) => <button key={r.name} onClick={() => onSelect(r.name)} className="flex items-center gap-1.5 rounded text-left text-xs text-slate-700 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600"><span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: PALETTE[i % PALETTE.length] }}/>{r.name} ({percentage(r.count,total).toFixed(1)}%)</button>)}</div></>;
}
function safeUrl(value: string | null) { try { const u = new URL(value || ""); return /^https?:$/.test(u.protocol) ? u.href : null; } catch { return null; } }
function Source({ job }: { job: HiringJobRow }) { const url = safeUrl(job.canonical_url); return url ? <a className={link + " inline-flex items-center gap-1"} href={url} target="_blank" rel="noopener noreferrer" aria-label={"Open source for " + job.title}><ExternalLink size={15}/><span className="sr-only">Open source</span></a> : <span className="text-slate-400">—</span>; }
function exportCsv(jobs: HiringJobRow[]) {
  const cell = (v: unknown) => { let t = String(v ?? ""); if (/^[\s]*[=+@-]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
  const rows = [["Company","Role","Location","Function","Seniority","Work arrangement","Employment type","Applicants","Posted","First detected","Source","URL"], ...jobs.map(j => [company(j), j.title, location(j), roleFunction(j.title), seniority(j.title), work(j), j.employment_type, j.applicant_count, formatPosted(j.posted_text, j.posted_at), fmt(j.first_seen_at), j.source_type, safeUrl(j.canonical_url)])];
  const url = URL.createObjectURL(new Blob(["\uFEFF" + rows.map(r => r.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = "rivalmap-hiring.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function HiringPage() {
  return <Suspense fallback={<RivalMapLoader/>}><HiringWorkspace/></Suspense>;
}
function HiringWorkspace() {
  const [jobs, setJobs] = useState<HiringJobRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);
  const {scope,setCompany}=useCompanyScope();
  const selectedCompany=scope?.name??"";
  const [selectedRegion, setRegion] = useState("");
  const [selectedFunction, setFunction] = useState("");
  const [period, setPeriod] = useState("4");
  const [selectedSeniority, setSeniority] = useState("");
  const [selectedWork, setWork] = useState("");
  const [selectedMonth, setMonth] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setJobs((await fetchAllHiringJobs()).filter(j => j.is_active)); setNow(Date.now()); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load hiring data."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const frame = requestAnimationFrame(() => { void load(); }); return () => cancelAnimationFrame(frame); }, [load]);
  const base = useMemo(() => scopeCompanyRows(jobs,scope,"hiring",j=>j.competitor_id,company).filter(j => (!selectedRegion || region(j) === selectedRegion) && (!selectedFunction || roleFunction(j.title) === selectedFunction)), [jobs, scope, selectedRegion, selectedFunction]);
  const analytics = useMemo(() => buildHiringAnalytics(base.map(job => ({
    id: job.id, title: job.title, location: job.location, firstSeenAt: job.first_seen_at,
    canonicalUrl: job.canonical_url, companyName: job.company_name, isActive: job.is_active,
  })), now), [base, now]);
  const metrics = useMemo(() => ({
    companies: rank(base, company), functions: rank(base, j => roleFunction(j.title)),
    geography: rank(base, region),
    locations: analytics.topLocationCounts.map(item => ({ name: item.location, count: item.count })),
    seniority: analytics.seniorityBreakdown.map(item => ({ name: item.level, count: item.count })),
    work: rank(base, work),
    leadership: base.filter(j => isHiringLeadershipRole(j.title)).sort((a,b) => detected(b)-detected(a)),
    recent: analytics.newLast7Days,
  }), [base, analytics]);
  const trend = useMemo(() => {
    if (!now) return [];
    const end = new Date(now);
    const endIndex = end.getUTCFullYear()*12 + end.getUTCMonth();
    // Trend window, not active-stock filter: active listings remain current.
    const startIndex = endIndex - Number(period) + 1;
    const buckets = new Map<string, number>();
    const key = (d: Date) => d.toISOString().slice(0,7);
    for (let i = startIndex; i <= endIndex; i++) buckets.set(key(new Date(Date.UTC(Math.floor(i/12), i%12, 1))), 0);
    for (const j of base) { const dt = new Date(detected(j)); if (!Number.isFinite(dt.getTime()) || dt.getTime() > now) continue; const k = key(dt); if (buckets.has(k)) buckets.set(k, (buckets.get(k)||0)+1); }
    return [...buckets].map(([month, count]) => ({ month, count, label: new Date(month+"-01T00:00:00Z").toLocaleDateString("en-US",{ month:"short", timeZone:"UTC" }) + (month === key(end) ? " (MTD)" : ""), current: month === key(end) }));
  }, [base, now, period]);
  const visible = useMemo(() => base.filter(j => (!selectedSeniority || seniority(j.title) === selectedSeniority) && (!selectedWork || work(j) === selectedWork) && (!selectedMonth || (Number.isFinite(detected(j)) && new Date(detected(j)).toISOString().slice(0,7) === selectedMonth)) && (!search.trim() || [j.title, company(j), location(j)].join(" ").toLowerCase().includes(search.trim().toLowerCase()))).sort((a,b) => (detected(b)||0)-(detected(a)||0)), [base, selectedSeniority, selectedWork, selectedMonth, search]);
  const pageCount = Math.max(1, Math.ceil(visible.length/25));
  const currentPage = Math.min(page,pageCount);
  const go = () => { setPage(1); requestAnimationFrame(() => document.getElementById("hiring-listings")?.scrollIntoView({ behavior:"smooth", block:"start" })); };
  const clear = () => { setCompany(""); setRegion(""); setFunction(""); setSeniority(""); setWork(""); setMonth(""); setSearch(""); setPage(1); };
  const selectCompany = (v: string) => { setCompany(v); go(); };
  const selectRegion = (v: string) => { setRegion(v); go(); };
  const selectFunction = (v: string) => { setFunction(v); go(); };
  const selectSeniority = (v: string) => { setSeniority(v); go(); };
  const selectWork = (v: string) => { setWork(v); go(); };
  const allOptions = (key: (j: HiringJobRow) => string, label: string) => [{value:"",label}, ...rank(jobs,key).map(r=>({value:r.name,label:r.name}))];
  const companyOptions=allOptions(company,"All companies");
  if(selectedCompany&&!companyOptions.some(option=>option.value===selectedCompany)) companyOptions.splice(1,0,{value:selectedCompany,label:selectedCompany});
  const total = analytics.totalActive, top = metrics.companies[0], topFunction = metrics.functions[0], topSenior = metrics.seniority[0], topLocation = metrics.locations[0];
  const unknown = metrics.work.find(r=>r.name==="Unspecified")?.count || 0;
  const change = analytics.weeklyChangePercent;
  const kpis = [
    {label:"Active openings", value:number(total), icon:<Briefcase size={25}/>, color:"bg-blue-50 text-blue-700"},
    {label:"Newly detected (7d)", value:number(metrics.recent), icon:<Sparkles size={25}/>, color:"bg-teal-50 text-teal-700"},
    {label:"Week-on-week", value:change === null ? "—" : (change > 0 ? "+" : "")+change.toFixed(1)+"%", icon:change !== null && change>0 ? <ArrowUpRight size={25}/> : <ArrowDownRight size={25}/>, color:"bg-amber-50 text-amber-700", note:"First detection"},
    {label:"Companies with openings", value:number(metrics.companies.filter(r=>r.name!=="Unknown").length), icon:<Users size={25}/>, color:"bg-blue-50 text-blue-700"},
  ];
  return <div className="min-h-full w-full min-w-0 overflow-x-clip bg-[#edf2fa] p-4 text-[#122039] sm:p-6">
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3"><div>{scope?.slug&&<Link href={"/competitors/"+encodeURIComponent(scope.slug)+"#hiring"} className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-700"><ArrowLeft size={14}/> Back to {scope.name}</Link>}<h1 className="text-3xl font-bold tracking-tight text-[#0b1931]">Hiring Intelligence</h1><p className="mt-1 text-sm text-[#455873]">Monitor competitor hiring activity and emerging talent priorities.</p></div><div className="flex flex-wrap gap-2"><button className={button} disabled={loading || !visible.length} onClick={()=>exportCsv(visible)}><Download size={17}/>Export</button><button className={button} onClick={()=>void load()} disabled={loading}><RefreshCw size={17} className={loading?"animate-spin":""}/>Refresh data</button></div></header>
    {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error} <button className="underline" onClick={()=>void load()}>Retry</button></div>}
    {loading && !jobs.length ? <div className="flex min-h-[45vh] items-center justify-center"><RivalMapLoader/></div> : <>
    <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"><Filter icon={<Building2 size={16}/>} label="Company" value={selectedCompany} options={companyOptions} onChange={v=>{setCompany(v);setPage(1);}}/><Filter icon={<MapPin size={16}/>} label="Location" value={selectedRegion} options={allOptions(region,"All locations")} onChange={v=>{setRegion(v);setPage(1);}}/><Filter icon={<Layers size={16}/>} label="Function" value={selectedFunction} options={allOptions(j=>roleFunction(j.title),"All functions")} onChange={v=>{setFunction(v);setPage(1);}}/><Filter icon={<CalendarDays size={16}/>} label="Trend history window" value={period} options={[{value:"4",label:"Last 4 months (trend)"},{value:"6",label:"Last 6 months (trend)"},{value:"12",label:"Last 12 months (trend)"}]} onChange={setPeriod}/></div>
    <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">{kpis.map(k=><div key={k.label} className={panel+" flex items-center gap-3"}><span className={"flex h-12 w-12 shrink-0 items-center justify-center rounded-lg "+k.color}>{k.icon}</span><div className="min-w-0"><p className="text-sm font-medium">{k.label}</p><div className="flex flex-wrap items-baseline gap-x-2"><strong className="text-2xl font-bold tabular-nums tracking-tight">{k.value}</strong>{k.note&&<span className="text-[10px] text-slate-500">{k.note}</span>}</div></div></div>)}</div>
    <div className="mb-3 grid gap-3 lg:grid-cols-[1.4fr_1fr]">
      <Card title="Competitor hiring volume"><RankedBars rows={metrics.companies.slice(0,6)} logos onSelect={selectCompany}/><button className={link+" mt-2 text-xs font-semibold"} onClick={()=>{setCompany("");go();}}>View all companies and openings</button></Card>
      <Card title="Hiring signals"><div className="divide-y divide-[#e1e8f1]">
        {[{icon:<Building2 size={22}/>, color:"bg-blue-50 text-blue-700", text:top?top.name+" accounts for "+percentage(top.count,total).toFixed(1)+"% of active openings.":"No company data.", action:()=>top&&selectCompany(top.name)}, {icon:<Layers size={22}/>,color:"bg-teal-50 text-teal-700",text:topFunction?topFunction.name+" accounts for "+percentage(topFunction.count,total).toFixed(1)+"% of openings.":"No function data.",action:()=>topFunction&&selectFunction(topFunction.name)}, {icon:<Users size={22}/>,color:"bg-amber-50 text-amber-700",text:number(metrics.leadership.length)+" leadership vacancies (title-based).",action:()=>selectSeniority("Director / Executive")}].map((s,i)=><button key={i} onClick={s.action} className="flex w-full items-center gap-2 py-3 text-left text-sm hover:bg-blue-50"><span className={"flex h-10 w-10 shrink-0 items-center justify-center rounded-md "+s.color}>{s.icon}</span><span className="rounded-md bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-950">Observed</span><span>{s.text}</span></button>)}</div><p className="mt-1 text-[11px] text-slate-500">Signals describe observed vacancies, not verified expansion plans.</p></Card>
    </div>
    <div className="mb-3 grid gap-3 lg:grid-cols-[1.1fr_1.25fr_1fr]">
      <Card title="Newly detected openings"><div className="h-[142px] w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={trend} margin={{left:-20,right:4,top:6,bottom:0}}><CartesianGrid vertical={false} stroke="#dbe4ef"/><XAxis dataKey="label" tick={{fontSize:10,fill:"#41536d"}} tickLine={false} axisLine={false}/><YAxis allowDecimals={false} tick={{fontSize:10,fill:"#41536d"}} tickLine={false} axisLine={false}/><Tooltip formatter={(v)=>[number(Number(v)),"Openings"]}/><Bar dataKey="count" radius={[3,3,0,0]} maxBarSize={56}>{trend.map(t=><Cell key={t.month} fill={t.current?"#a8cbff":"#1559e8"} stroke={t.current?"#1559e8":undefined} strokeDasharray={t.current?"4 3":undefined} cursor="pointer" onClick={()=>{setMonth(t.month);go();}}/>)}</Bar></BarChart></ResponsiveContainer></div><p className="mt-1 text-[11px] text-slate-500">First detected among current active listings · current month is partial. Historical backfills can skew comparisons.</p></Card>
      <Card title="Seniority mix"><div className="mb-3 flex flex-wrap items-center gap-2 rounded-md bg-[#e5f5f3] p-3 text-sm"><Users size={20} className="text-teal-700"/><strong className="text-xl">{percentage(topSenior?.count||0,total).toFixed(1)}%</strong><span>{topSenior?.name||"No data"}</span><span className="ml-auto font-semibold">{number(topSenior?.count||0)} listings</span></div><Mix rows={metrics.seniority} total={total} onSelect={selectSeniority}/><p className="mt-2 text-[11px] text-slate-500">Estimated from job titles.</p></Card>
      <Card title="Work arrangement"><button className="mb-3 flex w-full items-center gap-3 rounded-md border border-[#d4dfed] p-3 text-left text-sm font-semibold hover:bg-blue-50" onClick={()=>selectWork("Unspecified")}><Laptop size={27} className="shrink-0 text-blue-700"/>{total?percentage(unknown,total).toFixed(1)+"% of listings do not specify work arrangement.":"No matching listings."}</button><div className="mb-3 flex gap-2 rounded-md bg-blue-50 p-2 text-xs text-[#304565]"><Info className="shrink-0 text-blue-700" size={16}/>Data quality: unknown values are not treated as on-site or remote.</div><Mix rows={metrics.work} total={total} onSelect={selectWork}/></Card>
    </div>
    <div className="mb-3 grid gap-3 lg:grid-cols-[0.9fr_1.2fr]">
      <Card title="Geographic distribution"><div className="grid items-center gap-3 sm:grid-cols-[1.5fr_1fr]"><RankedBars rows={metrics.geography.slice(0,6)} onSelect={selectRegion}/><div className="rounded-md bg-[#dcf3f0] p-3 text-sm"><MapPin size={18} className="mb-1 text-teal-700"/><p className="font-semibold">{topLocation?.name||"No known location"}</p><strong className="text-xl">{number(topLocation?.count||0)}</strong><p>openings at top known location</p></div></div><p className="mt-2 text-[11px] text-slate-500">Last reported location component; may be a region rather than country.</p></Card>
      <Card title="Leadership watch"><div className="overflow-x-auto"><table className="w-full min-w-[480px] text-left text-xs"><thead className="bg-[#e8edf5] text-[#20334f]"><tr>{["Company","Role","Location","Source"].map(h=><th key={h} className="px-2 py-2 font-semibold">{h}</th>)}</tr></thead><tbody>{metrics.leadership.slice(0,3).map(j=><tr key={j.id} className="border-b border-slate-100 hover:bg-blue-50"><td className="px-2 py-2"><span className="flex items-center gap-2"><Logo name={company(j)}/>{company(j)}</span></td><td className="px-2 py-2 font-medium">{j.title}</td><td className="px-2 py-2 text-slate-600">{location(j)}</td><td className="px-2 py-2"><Source job={j}/></td></tr>)}</tbody></table>{!metrics.leadership.length&&<p className="py-3 text-sm text-slate-500">No title-based leadership vacancies detected.</p>}</div><button className={link+" mt-2 text-xs font-semibold"} onClick={()=>selectSeniority("Director / Executive")}>View all {number(metrics.leadership.length)} leadership listings</button></Card>
    </div>
    <Card title="Function mix" className="mb-3"><Mix rows={metrics.functions} total={total} onSelect={selectFunction}/><p className="mt-2 text-xs text-slate-500">Title-based classification; Operations &amp; Other includes unclassified roles.</p></Card>
    <section id="hiring-listings" className={panel+" scroll-mt-4"}><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Job listings</h2><p className="text-xs text-slate-500">{number(visible.length)} matching active openings</p></div><div className="flex flex-wrap items-center gap-2"><label className="relative"><Search size={16} className="absolute left-3 top-3 text-slate-500"/><input className={control+" pl-9 pr-3"} aria-label="Search roles, companies or locations" placeholder="Search roles, companies…" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/></label><button className={button} onClick={clear}>Clear filters</button></div></div><div className="mb-3 flex flex-wrap gap-2">{[selectedCompany,selectedRegion,selectedFunction,selectedSeniority,selectedWork,selectedMonth].filter(Boolean).map((s,i)=><span key={i} className="rounded bg-blue-50 px-2 py-1 text-xs font-medium text-blue-800">{s}</span>)}</div><div className="max-w-full overflow-x-auto overscroll-x-contain"><table aria-label="Hiring job listings" className="w-full min-w-[1180px] table-fixed text-left text-xs"><colgroup><col style={{width:"10%"}}/><col style={{width:"20%"}}/><col style={{width:"15%"}}/><col style={{width:"10%"}}/><col style={{width:"10%"}}/><col style={{width:"9%"}}/><col style={{width:"6%"}}/><col style={{width:"8%"}}/><col style={{width:"7%"}}/><col style={{width:"5%"}}/></colgroup><thead className="bg-[#e8edf5]"><tr>{["Company","Role","Location","Seniority","Work arrangement","Employment type","Applicants","Posted","First detected","Source"].map(h=><th scope="col" className="px-2 py-2 font-semibold leading-tight" key={h}>{h}</th>)}</tr></thead><tbody>
{visible.slice((currentPage-1)*25,currentPage*25).map(j=>(
  <tr key={j.id} className="border-b border-slate-100 hover:bg-blue-50">
    <td className="px-2 py-2 align-top">
      <span className="flex min-w-0 items-center gap-2">
        <Logo name={company(j)}/>
        <span className="min-w-0 break-words">{company(j)}</span>
      </span>
    </td>
    <td className="px-2 py-2 align-top break-words font-medium leading-snug">{j.title}</td>
    <td className="px-2 py-2 align-top break-words">{location(j)}</td>
    <td className="px-2 py-2 align-top break-words">{seniority(j.title)}</td>
    <td className="px-2 py-2 align-top break-words">{work(j)}</td>
    <td className="px-2 py-2 align-top break-words">{j.employment_type||"—"}</td>
    <td className="px-2 py-2 align-top whitespace-nowrap">{j.applicant_count??"—"}</td>
    <td className="px-2 py-2 align-top whitespace-nowrap">{formatPosted(j.posted_text,j.posted_at)}</td>
    <td className="px-2 py-2 align-top whitespace-nowrap">{fmt(j.first_seen_at)}</td>
    <td className="px-2 py-2 align-top break-words"><span className="flex items-center gap-1">{j.source_type}<Source job={j}/></span></td>
  </tr>
))}
</tbody></table>{!visible.length&&<p className="p-6 text-center text-sm text-slate-500">No matching active openings. Try clearing filters.</p>}</div><div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600"><span>{visible.length?number((currentPage-1)*25+1):"0"}–{number(Math.min(currentPage*25,visible.length))} of {number(visible.length)}</span><div className="flex items-center gap-2"><button className={button} onClick={()=>setPage(currentPage-1)} disabled={currentPage===1}>Previous</button><span>Page {currentPage} / {pageCount}</span><button className={button} onClick={()=>setPage(currentPage+1)} disabled={currentPage===pageCount}>Next</button></div></div></section>
    </>}
  </div>;
}
