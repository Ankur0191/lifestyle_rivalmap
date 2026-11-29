"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity, ArrowLeft, ArrowUpRight, BarChart3, BriefcaseBusiness, Building2,
  CalendarDays, CheckCircle2, ChevronRight, CircleDollarSign, Cpu, Database, Layers3,
  ExternalLink, FileSearch, Filter, Handshake, Landmark, Lightbulb, Network,
  MessageCircle, MessageSquare, X, Search, ShieldAlert, Sparkles, Users, type LucideIcon,
} from "lucide-react";
import CompanyLogo from "@/components/ui/CompanyLogo";
import type { PillarCompetitor, PillarRecord, PillarWorkspaceData } from "@/lib/intelligence/pillarWorkspace";
import type { TicPillar } from "@/lib/intelligence/ticPillars";
import { getDevelopmentSection } from "@/lib/intelligence/ticPillars";

type Props = { pillar: TicPillar; initialData: PillarWorkspaceData };
type Range = "30" | "90" | "365" | "all";

type TabConfig = { id: string; label: string; hint?: string };

const ICONS: Record<string, LucideIcon> = {
  building: Building2, chart: CircleDollarSign, handshake: Handshake, lightbulb: Lightbulb,
  landmark: Landmark, briefcase: BriefcaseBusiness, network: Network, users: Users,
  shield: ShieldAlert, "file-search": FileSearch, cpu: Cpu, "bar-chart": BarChart3,
};

const COLORS: Record<string, { accent: string; soft: string; border: string; bar: string }> = {
  blue: { accent: "#1d4ed8", soft: "bg-blue-50", border: "border-blue-100", bar: "bg-blue-600" },
  emerald: { accent: "#059669", soft: "bg-emerald-50", border: "border-emerald-100", bar: "bg-emerald-600" },
  violet: { accent: "#7c3aed", soft: "bg-violet-50", border: "border-violet-100", bar: "bg-violet-600" },
  amber: { accent: "#b77908", soft: "bg-amber-50", border: "border-amber-100", bar: "bg-amber-500" },
  slate: { accent: "#475569", soft: "bg-slate-100", border: "border-slate-200", bar: "bg-slate-600" },
  cyan: { accent: "#0891b2", soft: "bg-cyan-50", border: "border-cyan-100", bar: "bg-cyan-600" },
  teal: { accent: "#0f9488", soft: "bg-teal-50", border: "border-teal-100", bar: "bg-teal-600" },
  indigo: { accent: "#4f46e5", soft: "bg-indigo-50", border: "border-indigo-100", bar: "bg-indigo-600" },
  rose: { accent: "#e11d48", soft: "bg-rose-50", border: "border-rose-100", bar: "bg-rose-600" },
  purple: { accent: "#9333ea", soft: "bg-purple-50", border: "border-purple-100", bar: "bg-purple-600" },
};

const TABS: Record<string, TabConfig[]> = {
  "business-description": [
    { id: "overview", label: "Overview" }, { id: "profile", label: "Company Profile" },
    { id: "business-lines", label: "Business Lines" }, { id: "markets", label: "Markets & Footprint" },
    { id: "all", label: "All Records" }, { id: "analysis", label: "AI Analysis" },
  ],
  "financial-intelligence": [
    { id: "overview", label: "Overview" }, { id: "metrics", label: "Key Metrics" },
    { id: "segments", label: "Segments" }, { id: "filings", label: "Filings & Sources" },
    { id: "signals", label: "Financial Signals" }, { id: "all", label: "All Records" },
    { id: "analysis", label: "AI Analysis" },
  ],
  "ma-intelligence": [
    { id: "overview", label: "Overview" }, { id: "deals", label: "Deal Flow" },
    { id: "acquisitions", label: "Acquisitions" }, { id: "divestments", label: "Divestments" },
    { id: "partnerships", label: "Partnerships" }, { id: "all", label: "All Records" },
    { id: "analysis", label: "AI Analysis" },
  ],
  "business-insights": [
    { id: "overview", label: "Overview" }, { id: "recent", label: "Recent Developments" },
    { id: "themes", label: "Themes & Trends" }, { id: "hiring", label: "Hiring Signals" }, { id: "all", label: "All Developments" },
    { id: "analysis", label: "AI Analysis" },
  ],
  "commercial-intelligence": [
    { id: "overview", label: "Overview" }, { id: "opportunities", label: "Opportunities" },
    { id: "commercial-moves", label: "Commercial Moves" }, { id: "evidence", label: "Evidence" },
    { id: "all", label: "All Records" }, { id: "analysis", label: "AI Analysis" },
  ],
  "digital-social-intelligence": [
    { id: "overview", label: "Overview" }, { id: "profiles", label: "Social Profiles" },
    { id: "posts", label: "Recent Posts" }, { id: "engagement", label: "Engagement" },
    { id: "all", label: "All Activity" }, { id: "analysis", label: "AI Analysis" },
  ],
  "business-clients-intelligence": [
    { id: "overview", label: "Overview" }, { id: "prospects", label: "Prospect Signals" },
    { id: "evidence", label: "Opportunity Evidence" }, { id: "all", label: "All Opportunities" },
    { id: "analysis", label: "AI Analysis" },
  ],
  "threat-predictive-ai": [
    { id: "overview", label: "Risk Overview" }, { id: "regulatory", label: "Regulatory Watch" },
    { id: "operational", label: "Operational Alerts" }, { id: "all", label: "All Signals" },
    { id: "analysis", label: "AI Analysis" },
  ],
  "corporate-intelligence": [
    { id: "overview", label: "Corporate Profile" }, { id: "governance", label: "Leadership & Ownership" },
    { id: "developments", label: "Corporate Changes" }, { id: "all", label: "All Records" },
    { id: "analysis", label: "AI Analysis" },
  ],
  "technology-intelligence": [
    { id: "overview", label: "Overview" }, { id: "assets", label: "Technology Assets" },
    { id: "stack", label: "Technology Findings" }, { id: "facilities", label: "Facilities" },
    { id: "equipment", label: "Equipment" }, { id: "all", label: "All Records" },
    { id: "analysis", label: "AI Analysis" },
  ],
  "market-competitive": [
    { id: "overview", label: "Market Overview" }, { id: "developments", label: "Market Developments" },
    { id: "position", label: "Company Comparison" }, { id: "themes", label: "Themes & Trends" },
    { id: "all", label: "All Records" }, { id: "analysis", label: "AI Analysis" },
  ],
};

function fmtDate(value: string | null) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}
function safeUrl(value: string | null) {
  if (!value) return null;
  try { const url = new URL(value); return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null; }
  catch { return null; }
}
function inRange(record: PillarRecord, range: Range) {
  if (range === "all") return true;
  const raw = record.date || record.detectedAt;
  if (!raw) return false;
  const date = new Date(raw).getTime();
  return Number.isFinite(date) && date >= Date.now() - Number(range) * 86400000 && date <= Date.now();
}
function pct(part: number, total: number) { return total > 0 ? Math.round(part / total * 100) : 0; }
function attr(record: PillarRecord, key: string) { return record.attributes?.[key] ?? null; }
function numericAttr(record: PillarRecord, key: string) {
  const value = attr(record, key);
  return value == null || value === "" ? null : Number(value);
}

function getRecordHref(record: PillarRecord) {
  if (!record.companySlug) return null;
  const query = new URLSearchParams();
  if (record.sourceTable === "developments" || record.sourceTable === "news_engine_articles" || record.sourceTable === "news_events") {
    query.set("section", getDevelopmentSection(record.category, record.recordType));
    query.set("development", record.id);
  } else if (record.sourceTable.startsWith("social_")) {
    query.set("section", "social"); query.set("record", record.id); query.set("source", record.sourceTable);
  } else {
    query.set("section", record.section || "overview");
    query.set("record", record.id);
  }
  return "/competitors/" + encodeURIComponent(record.companySlug) + "?" + query.toString();
}

function Metric({ icon: Icon, value, label, tone = "blue" }: { icon: LucideIcon; value: string | number; label: string; tone?: string }) {
  const color = COLORS[tone] || COLORS.blue;
  return <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-3 shadow-[0_2px_10px_rgba(15,23,42,.03)]">
    <span className={"flex h-9 w-9 shrink-0 items-center justify-center rounded-xl " + color.soft} style={{ color: color.accent }}><Icon className="h-4 w-4"/></span>
    <div className="min-w-0"><p className="text-[20px] font-black leading-none tracking-tight text-slate-950 tabular-nums">{value}</p><p className="mt-1 text-[12px] font-semibold text-slate-500">{label}</p></div>
  </div>;
}

function Empty({ title, detail }: { title: string; detail: string }) {
  return <div className="flex min-h-[170px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-8 text-center">
    <Database className="h-6 w-6 text-slate-300"/><p className="mt-3 text-[15px] font-extrabold text-slate-800">{title}</p><p className="mt-1 max-w-lg text-[14px] leading-relaxed text-slate-500">{detail}</p>
  </div>;
}

function RecordRow({ record, accent }: { record: PillarRecord; accent: string }) {
  const source = safeUrl(record.sourceUrl);
  const href = getRecordHref(record);
  const target = attr(record, "target");
  return <article className="rounded-xl border border-slate-200 bg-white p-3 transition hover:border-slate-300 hover:shadow-sm sm:p-4">
    <div className="flex flex-wrap items-center gap-2">
      <span className={"rounded-md px-2 py-1 text-[11px] font-black uppercase tracking-wider " + (COLORS[accent] || COLORS.blue).soft} style={{ color: (COLORS[accent] || COLORS.blue).accent }}>{record.recordType}</span>
      <span className="text-[12px] font-bold text-slate-500">{record.category}</span>
      {record.status && <span className="ml-auto rounded-full bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-500">{record.status.replace(/[_-]+/g, " ")}</span>}
    </div>
    <h4 className="mt-2 text-[15px] font-extrabold leading-snug text-slate-900 sm:text-[14px]">{record.title}</h4>
    {record.summary && <p className="mt-1.5 line-clamp-3 text-[14px] leading-[1.65] text-slate-600">{record.summary}</p>}
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-2.5 text-[11px] font-medium text-slate-400">
      <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3"/>{fmtDate(record.date || record.detectedAt)}</span>
      {record.geography && <span>{record.geography}</span>}
      {record.sourceName && <span>{record.sourceName}</span>}
      {record.confidence != null && <span>{Math.round(record.confidence <= 1 ? record.confidence * 100 : record.confidence)}% confidence</span>}
      {attr(record, "fiscalYear") && <span>FY {attr(record, "fiscalYear")}</span>}
    </div>
    <div className="mt-3 flex flex-wrap gap-2">
      {href && <Link href={href} className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-slate-950 px-3 py-2 text-[11px] font-extrabold text-white hover:bg-blue-800">Open company record <ArrowUpRight className="h-3 w-3"/></Link>}
      {source && <a href={source} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600 hover:border-blue-200 hover:text-blue-700">Source evidence <ExternalLink className="h-3 w-3"/></a>}
      {target && <span className="inline-flex items-center rounded-lg bg-violet-50 px-2.5 py-2 text-[11px] font-bold text-violet-700">Target: {String(target)}</span>}
    </div>
  </article>;
}

function Bars({ items, accent, max = 6 }: { items: Array<[string, number]>; accent: string; max?: number }) {
  const color = COLORS[accent] || COLORS.blue;
  const list = items.slice(0, max);
  if (!list.length) return <Empty title="No classified data yet" detail="A category breakdown will appear when source records contain classified values." />;
  const ceiling = Math.max(1, ...list.map((item) => item[1]));
  return <div className="space-y-3">{list.map(([label, value]) => <div key={label}>
    <div className="mb-1.5 flex items-center justify-between gap-2 text-[12px]"><span className="truncate font-semibold text-slate-600">{label}</span><span className="font-extrabold tabular-nums text-slate-800">{value.toLocaleString()}</span></div>
    <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full transition-all" style={{ width: (value / ceiling * 100) + "%", background: color.accent }}/></div>
  </div>)}</div>;
}

function Distribution({ records, keyName, accent, title }: { records: PillarRecord[]; keyName: "category" | "recordType"; accent: string; title: string }) {
  const entries = useMemo(() => {
    const map = new Map<string, number>();
    records.forEach((record) => { const label = record[keyName] || "Unclassified"; map.set(label, (map.get(label) || 0) + 1); });
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [records, keyName]);
  return <section className="rounded-2xl border border-slate-200 bg-white p-4"><div className="mb-4 flex items-center justify-between"><h3 className="text-[14px] font-extrabold text-slate-900">{title}</h3><span className="text-[11px] text-slate-400">{records.length} records</span></div><Bars items={entries} accent={accent}/></section>;
}

function CompanyProfile({ company }: { company: PillarCompetitor }) {
  return <div className="grid gap-3 lg:grid-cols-2">
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center gap-3"><CompanyLogo name={company.name} domain={company.domain} logoUrl={company.logoUrl} size={50}/><div><h3 className="text-[14px] font-extrabold text-slate-900">{company.name}</h3><p className="text-[12px] text-slate-500">{company.domain || "Domain not supplied"}</p></div></div>
      <p className="mt-4 text-[14px] leading-[1.75] text-slate-600">{company.description || "A structured company description has not yet been populated in the provider registry."}</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-slate-50 p-3"><p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Revenue context</p><p className="mt-1 text-[15px] font-extrabold text-slate-800">{company.revenue || "Not supplied"}</p></div>
        <div className="rounded-xl bg-slate-50 p-3"><p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Employees</p><p className="mt-1 text-[15px] font-extrabold text-slate-800">{company.employees || "Not supplied"}</p></div>
      </div>
      {safeUrl(company.website) && <a href={safeUrl(company.website)!} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1 text-[12px] font-bold text-blue-700">Official website <ExternalLink className="h-3 w-3"/></a>}
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-5"><h3 className="text-[14px] font-extrabold text-slate-900">Business lines</h3>
      {company.coreBusiness.length ? <div className="mt-3 flex flex-wrap gap-2">{company.coreBusiness.map((item) => <span key={item} className="rounded-full bg-blue-50 px-3 py-1.5 text-[12px] font-bold text-blue-800">{item}</span>)}</div> : <p className="mt-2 text-[14px] text-slate-400">Business-line data not supplied.</p>}
      <h3 className="mt-5 text-[14px] font-extrabold text-slate-900">Key markets</h3>
      {company.keyMarkets.length ? <div className="mt-3 flex flex-wrap gap-2">{company.keyMarkets.map((item) => <span key={item} className="rounded-full bg-emerald-50 px-3 py-1.5 text-[12px] font-bold text-emerald-800">{item}</span>)}</div> : <p className="mt-2 text-[14px] text-slate-400">Market data not supplied.</p>}
    </section>
  </div>;
}

function FinanceOverview({ records, accent }: { records: PillarRecord[]; accent: string }) {
  const facts = records.filter((record) => record.sourceTable === "financial_facts");
  const documents = records.filter((record) => record.sourceTable === "financial_documents");
  const ratios = records.filter((record) => record.sourceTable === "financial_ratios");
  const profiles = records.filter((record) => record.sourceTable === "financial_entity_profiles");
  const segments = records.filter((record) => record.sourceTable === "financial_segments");
  const signals = records.filter((record) => record.sourceTable === "financial_signals");
  const workforce = facts.filter((record) => /employee_count|contingent_worker_count|employee_count_range/.test(String(attr(record,"metricCode") ?? "")));
  const numeric = facts.filter((record) => numericAttr(record, "value") != null);
  const valuation = ratios.filter((record) => /pe_ratio|ps_ratio|pb_ratio|ev_|market_cap|share_price/.test(String(attr(record,"metricCode") ?? "")));
  return <div className="space-y-3">
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      <Metric icon={Database} value={documents.length} label="Linked financial documents"/>
      <Metric icon={BarChart3} value={facts.length} label="Extracted financial facts" tone="emerald"/>
      <Metric icon={Activity} value={ratios.length} label="Valuation & operating ratios" tone="violet"/>
      <Metric icon={Users} value={workforce.length} label="Workforce disclosures" tone="amber"/>
    </div>
    {numeric.length ? <section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-[14px] font-extrabold text-slate-900">Reported financial metrics</h3><div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{numeric.slice(0, 12).map((record) => <div key={record.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3"><p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{String(attr(record,"metricName") || record.title)}</p><p className="mt-1 text-[17px] font-black tabular-nums text-slate-900">{numericAttr(record,"value")?.toLocaleString()} <span className="text-[12px] font-bold text-slate-500">{String(attr(record,"unit") || "")}</span></p><p className="mt-1 text-[11px] text-slate-500">{attr(record,"fiscalYear") ? "FY "+attr(record,"fiscalYear") : "Period not supplied"} · {record.status || "Validation not supplied"}</p></div>)}</div></section>
      : <section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="text-[14px] font-extrabold text-slate-900">No numeric financial facts attached to this record set</h3><p className="mt-1 text-[12px] leading-relaxed text-slate-500">{documents.length} linked documents are registered. Private issuers may disclose only partial accounts; open the filings below to inspect the available source records.</p></section>}
    {workforce.length > 0 && <section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-[14px] font-extrabold text-slate-900">Workforce disclosures</h3><div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{workforce.map((record) => <div key={record.id} className="rounded-xl bg-emerald-50/50 p-3"><p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">{String(attr(record,"metricName") || record.title)}</p><p className="mt-1 text-[17px] font-black text-slate-900">{numericAttr(record,"value")?.toLocaleString() ?? String(attr(record,"textValue") ?? "—")}</p><p className="mt-1 text-[10px] text-slate-500">{attr(record,"fiscalPeriod") ?? "Reporting period not supplied"}</p></div>)}</div></section>}
    {ratios.length > 0 && <section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-[14px] font-extrabold text-slate-900">Valuation & operating ratios</h3><div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{ratios.slice(0, 18).map((record) => <div key={record.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{String(attr(record,"metricCode") ?? record.title).replace(/_/g," ")}</p><p className="mt-1 text-[16px] font-black text-slate-900">{numericAttr(record,"value") === null ? "Not publicly available" : numericAttr(record,"value")?.toFixed(2) + (String(attr(record,"unit") ?? "").toLowerCase()==="percent" ? "%" : "x")}</p><p className="mt-1 text-[10px] text-slate-500">{attr(record,"fiscalPeriod") ?? "Period not supplied"}</p></div>)}</div></section>}
    <div className="grid gap-3 lg:grid-cols-2"><Distribution records={segments} keyName="category" accent={accent} title="Financial segment records"/><Distribution records={signals} keyName="category" accent={accent} title="Financial signal types"/></div>
    {documents.length > 0 && <section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-[14px] font-extrabold text-slate-900">Linked filings and source documents</h3><div className="space-y-2">{documents.slice(0, 12).map((record) => <RecordRow key={record.sourceTable+record.id} record={record} accent={accent}/>)}</div></section>}
    {profiles.length > 0 && <p className="text-[10px] text-slate-400">{profiles.length} financial entity profile record(s) are registered for this company universe.</p>}
  </div>;
}
function TechOverview({ records, accent }: { records: PillarRecord[]; accent: string }) {
  const digital = records.filter((record) => record.sourceTable === "pillar_digital_social_intelligence");
  const assets = records.filter((record) => record.sourceTable === "technology_assets").concat(
    digital.filter((record) => Boolean(attr(record, "technologyName") || attr(record, "technologyCategory")))
  );
  const findings = records.filter((record) => record.sourceTable === "technology_intelligence_findings").concat(digital);
  const facilities = records.filter((record) => record.sourceTable === "industrial_facilities");
  const equipment = records.filter((record) => record.sourceTable === "industrial_equipment_inventory");
  const manufacturers = new Map<string, number>();
  findings.forEach((record) => { const name = String(attr(record,"manufacturer") || record.category || "Unclassified"); manufacturers.set(name,(manufacturers.get(name)||0)+1); });
  return <div className="space-y-3">
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4"><Metric icon={Cpu} value={assets.length} label="Observed technology assets"/><Metric icon={Sparkles} value={findings.length} label="Technology findings" tone="violet"/><Metric icon={Building2} value={facilities.length} label="Industrial facilities" tone="teal"/><Metric icon={Database} value={equipment.length} label="Equipment records" tone="amber"/></div>
    <div className="grid gap-3 xl:grid-cols-2"><Distribution records={assets} keyName="category" accent={accent} title="Asset types"/><section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-4 text-[14px] font-extrabold text-slate-900">Observed manufacturers / finding categories</h3><Bars items={[...manufacturers.entries()].sort((a,b)=>b[1]-a[1])} accent={accent}/></section></div>
    <div className="grid gap-3 lg:grid-cols-2"><Distribution records={facilities} keyName="category" accent="teal" title="Facility types"/><Distribution records={equipment} keyName="category" accent="amber" title="Equipment categories"/></div>
  </div>;
}

function MnaOverview({ records, accent }: { records: PillarRecord[]; accent: string }) {
  const deals = records.filter((record) => /acquisition|divest|merger|m&a|buyout|transaction|partnership/i.test(record.category + " " + record.title + " " + record.recordType));
  const byType = new Map<string, number>();
  deals.forEach((record) => byType.set(record.category || record.recordType,(byType.get(record.category || record.recordType)||0)+1));
  return <div className="space-y-3">
    <div className="grid gap-2 sm:grid-cols-3"><Metric icon={Handshake} value={deals.length} label="Deal-related records"/><Metric icon={Activity} value={records.filter((r)=>inRange(r,"365")).length} label="Detected in last 12 months" tone="violet"/><Metric icon={CheckCircle2} value={records.filter((r)=>/completed|closed/i.test(r.status||"")).length} label="Marked completed" tone="emerald"/></div>
    <div className="grid gap-3 xl:grid-cols-[1.2fr_.8fr]"><section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-[14px] font-extrabold text-slate-900">Transaction timeline</h3>{deals.length ? <div className="space-y-3">{deals.slice(0,8).map((record)=> <div key={record.id} className="flex gap-3 border-l-2 border-violet-200 pl-3"><span className="mt-1 h-2 w-2 -translate-x-[18px] rounded-full bg-violet-600"/><div className="-ml-3 min-w-0"><p className="text-[11px] font-semibold text-slate-400">{fmtDate(record.date || record.detectedAt)} · {record.category}</p><p className="mt-1 text-[14px] font-extrabold text-slate-900">{record.title}</p><p className="mt-1 text-[12px] leading-relaxed text-slate-600">{record.summary || "No summary in source record."}</p></div></div>)}</div> : <Empty title="No deal records found" detail="No acquisition, divestment, merger or partnership records are currently linked to this company."/>}</section><section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-4 text-[14px] font-extrabold text-slate-900">Deal activity by category</h3><Bars items={[...byType.entries()].sort((a,b)=>b[1]-a[1])} accent={accent}/></section></div>
  </div>;
}

function GenericOverview({ pillar, records, accent }: { pillar: TicPillar; records: PillarRecord[]; accent: string }) {
  const categories = new Map<string, number>();
  records.forEach((record) => categories.set(record.category || "Unclassified",(categories.get(record.category||"Unclassified")||0)+1));
  const bySource = new Map<string, number>();
  records.forEach((record) => bySource.set(record.recordType,(bySource.get(record.recordType)||0)+1));
  const recent = records.slice(0,6);
  return <div className="space-y-3">
    <div className="grid gap-3 xl:grid-cols-[1fr_1fr]">
      <Distribution records={records} keyName="category" accent={accent} title="Intelligence by category"/>
      <Distribution records={records} keyName="recordType" accent={accent} title="Source coverage"/>
    </div>
    <section className="rounded-2xl border border-slate-200 bg-white p-4"><div className="mb-3 flex items-center justify-between"><div><h3 className="text-[14px] font-extrabold text-slate-900">Recent {pillar.shortName} intelligence</h3><p className="mt-1 text-[11px] text-slate-400">Company-linked records, newest first</p></div><span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-500">{recent.length} shown</span></div>{recent.length ? <div className="grid gap-2 lg:grid-cols-2">{recent.map((record)=><RecordRow key={record.sourceTable+record.id} record={record} accent={accent}/>)}</div> : <Empty title="No records for this company yet" detail="The company remains in the provider directory. This pillar will populate as its source feeds are connected."/>}</section>
  </div>;
}

function AnalysisView({ pillar, company, records, coverageNote }: { pillar: TicPillar; company?: PillarCompetitor; records: PillarRecord[]; coverageNote: string }) {
  const sourced = records.filter((record)=>Boolean(safeUrl(record.sourceUrl))).length;
  const pending = records.filter((record)=>/pending|queued|awaiting/i.test(record.status||"")).length;
  const recent = records.filter((record)=>inRange(record,"30")).length;
  const types = new Map<string,number>();
  records.forEach((r)=>types.set(r.recordType,(types.get(r.recordType)||0)+1));
  return <div className="space-y-3">
    <section className="relative overflow-hidden rounded-2xl border border-[#30275b] bg-[#14112c] p-5 text-white">
      <div className="flex flex-wrap items-start justify-between gap-4"><div className="max-w-2xl"><span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/20 bg-emerald-200/10 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-200"><Sparkles className="h-3 w-3"/> Evidence-led analysis</span><h2 className="mt-3 text-[19px] font-black"> {pillar.name} · {company?.name || "All companies"}</h2><p className="mt-2 text-[14px] leading-[1.8] text-violet-100/75">A structured reading of the connected records. No unsupported growth, market-share or risk claims are inferred from record volume.</p></div><div className="rounded-xl border border-white/10 bg-white/[.06] px-4 py-3"><p className="text-[11px] font-bold uppercase tracking-wider text-violet-100/60">Records in view</p><p className="mt-1 text-[25px] font-black tabular-nums">{records.length.toLocaleString()}</p></div></div>
      <div className="mt-5 grid gap-2 sm:grid-cols-3"><div className="rounded-xl border border-white/10 bg-white/[.06] p-3"><p className="text-[11px] text-violet-100/60">Last 30 days</p><p className="mt-1 text-xl font-black">{recent}</p></div><div className="rounded-xl border border-white/10 bg-white/[.06] p-3"><p className="text-[11px] text-violet-100/60">Source URL coverage</p><p className="mt-1 text-xl font-black">{pct(sourced,records.length)}%</p></div><div className="rounded-xl border border-white/10 bg-white/[.06] p-3"><p className="text-[11px] text-violet-100/60">Pending / unverified</p><p className="mt-1 text-xl font-black">{pending}</p></div></div>
    </section>
    <div className="grid gap-3 lg:grid-cols-2"><Distribution records={records} keyName="recordType" accent={pillar.accent} title="Connected source mix"/><section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-[14px] font-extrabold text-slate-900">Coverage interpretation</h3><p className="text-[14px] leading-[1.8] text-slate-600">{coverageNote}</p><p className="mt-3 rounded-xl border border-amber-100 bg-amber-50 p-3 text-[12px] leading-relaxed text-amber-900">An empty company/pillar view means no linked records were returned from the connected sources. It does not prove that the activity is absent in the real world.</p></section></div>
    <section className="rounded-2xl border border-violet-100 bg-violet-50/60 p-4"><h3 className="text-[14px] font-extrabold text-violet-950">Generative analysis status</h3><p className="mt-1 text-[12px] leading-relaxed text-violet-900/75">This screen is evidence-led. A generative AI provider is not connected to this demo experience, so it does not present these summaries as live LLM analysis.</p></section>
  </div>;
}

function TabRecords({ records, accent, emptyTitle = "No records in this view" }: { records: PillarRecord[]; accent: string; emptyTitle?: string }) {
  return records.length ? <div className="grid gap-2 xl:grid-cols-2">{records.map((record)=><RecordRow key={record.sourceTable+record.id} record={record} accent={accent}/>)}</div> : <Empty title={emptyTitle} detail="No matching company-linked source records are currently available for this section."/>;
}

function InsightsOverview({ pillar, records, accent }: { pillar: TicPillar; records: PillarRecord[]; accent: string }) {
  const recent = records.slice(0, 8);
  const hiring = records.filter((record) => record.sourceTable === "career_jobs");
  const developments = records.filter((record) => ["developments", "news_engine_articles", "intelligence_notifications"].includes(record.sourceTable));
  return <div className="space-y-3">
    <div className="grid gap-2 sm:grid-cols-3">
      <Metric icon={Activity} value={developments.length} label="Company developments"/>
      <Metric icon={Users} value={hiring.length} label="Hiring signals" tone="violet"/>
      <Metric icon={Database} value={records.length} label="Connected intelligence" tone="teal"/>
    </div>
    <div className="grid gap-3 xl:grid-cols-[.85fr_1.15fr]">
      <Distribution records={records} keyName="category" accent={accent} title="Development themes"/>
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="mb-3 flex items-center justify-between"><h3 className="text-[14px] font-extrabold text-slate-900">Recent company activity</h3><span className="text-[11px] text-slate-400">{recent.length} latest</span></div>
        {recent.length ? <div className="space-y-2">{recent.map((record) => <RecordRow key={record.sourceTable+record.id} record={record} accent={accent}/>)}</div> : <Empty title="No recent activity linked" detail="No developments or hiring records are currently attached to this company."/>}
      </section>
    </div>
  </div>;
}

function CommercialOverview({ records, accent, company, unassignedCount }: { records: PillarRecord[]; accent: string; company?: PillarCompetitor; unassignedCount: number }) {
  const opportunities = records.filter((record) => ["commercial_relationships", "prospect_assessments", "pillar_business_client_intelligence"].includes(record.sourceTable));
  const evidence = records.filter((record) => ["pillar_commercial_feedback", "commercial_relationship_evidence"].includes(record.sourceTable));
  const moves = records.filter((record) => ["developments", "relationship_events"].includes(record.sourceTable));
  return <div className="space-y-3">
    <div className="grid gap-2 sm:grid-cols-3"><Metric icon={BriefcaseBusiness} value={opportunities.length} label="Relationship candidates"/><Metric icon={FileSearch} value={evidence.length} label="Feedback & evidence" tone="violet"/><Metric icon={Handshake} value={moves.length} label="Commercial developments" tone="teal"/></div>
    {opportunities.length || evidence.length ? <section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-[14px] font-extrabold text-slate-900">Commercial relationship signals</h3><TabRecords records={[...opportunities,...evidence].slice(0,8)} accent={accent}/></section> : <Empty title="No company-linked commercial relationships" detail={company ? "No current relationship or prospect records are attributed to "+company.name+"." : "No commercial relationship candidates are currently available in this workspace."}/>}
    {company && unassignedCount>0 && <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-3 text-[12px] leading-relaxed text-amber-900">{unassignedCount} records across this pillar's source set do not have a verified company match. Switch to All Companies to inspect workspace-wide records without assigning them to the wrong competitor.</div>}
    <Distribution records={moves} keyName="category" accent={accent} title="Commercial movement categories"/>
  </div>;
}

function ClientsOverview({ records, accent, company, isAll }: { records: PillarRecord[]; accent: string; company?: PillarCompetitor; isAll: boolean }) {
  const leads = records.filter((record) => ["prospect_assessments", "commercial_relationships", "pillar_business_client_intelligence"].includes(record.sourceTable));
  const evidence = records.filter((record) => ["relationship_events", "commercial_relationship_evidence"].includes(record.sourceTable));
  return <div className="space-y-3">
    <div className="grid gap-2 sm:grid-cols-3"><Metric icon={Users} value={leads.length} label="Prospect / relationship signals"/><Metric icon={FileSearch} value={evidence.length} label="Relationship events" tone="violet"/><Metric icon={Activity} value={leads.filter((record)=>Number(attr(record,"score"))>=70).length} label="Higher-scored leads" tone="teal"/></div>
    {leads.length ? <section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-[14px] font-extrabold text-slate-900">Prospect and buyer signals</h3><TabRecords records={leads} accent={accent}/></section> : <Empty title={isAll ? "No prospective-buyer records available" : "No prospect records attributed to this company"} detail={company ? "Prospect records are not direct proof of an existing client relationship. The current source does not link this opportunity to "+company.name+"." : "No opportunity or buyer signals are connected to the workspace at present."}/>}
    {evidence.length>0 && <section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-[14px] font-extrabold text-slate-900">Opportunity evidence</h3><TabRecords records={evidence} accent={accent}/></section>}
  </div>;
}

function ThreatOverview({ records, accent }: { records: PillarRecord[]; accent: string }) {
  const regulatory = records.filter((record)=>record.sourceTable==="developments" && /regulat|compliance|legal|sustainab|penalty/i.test(record.category+" "+record.title));
  const operational = records.filter((record)=>record.sourceTable==="intelligence_notifications");
  const urgent = records.filter((record)=>/critical|high|urgent/i.test(String(attr(record,"priority")||record.status||"")));
  return <div className="space-y-3">
    <div className="grid gap-2 sm:grid-cols-3"><Metric icon={ShieldAlert} value={records.length} label="Risk watchlist records" tone="rose"/><Metric icon={Landmark} value={regulatory.length} label="Regulatory candidates" tone="amber"/><Metric icon={Activity} value={operational.length} label="Operational alerts" tone="violet"/></div>
    <div className="grid gap-3 xl:grid-cols-2"><Distribution records={records} keyName="category" accent={accent} title="Risk and regulatory themes"/><section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-2 text-[14px] font-extrabold text-slate-900">Priority / severity labels</h3>{urgent.length ? <TabRecords records={urgent.slice(0,5)} accent={accent}/> : <p className="rounded-xl bg-slate-50 p-3 text-[12px] leading-relaxed text-slate-500">No records currently carry an explicit high / critical priority label. No synthetic risk score is calculated.</p>}</section></div>
    <section className="rounded-xl border border-amber-100 bg-amber-50/70 p-3 text-[12px] leading-relaxed text-amber-900">These are regulatory and operational-risk candidates derived from connected source records, not validated predictions or probability-of-risk scores.</section>
  </div>;
}

function CorporateOverview({ records, company, accent }: { records: PillarRecord[]; company?: PillarCompetitor; accent: string }) {
  const governance = records.filter((record)=>record.sourceTable==="pillar_governance_intelligence");
  const board = governance.filter((record)=>/board|chair|director/i.test(String(attr(record,"roleTitle") || attr(record,"subjectType") || "")));
  const executives = governance.filter((record)=>/executive|chief|ceo|cfo|coo|cto|president|managing director/i.test(String(attr(record,"roleTitle") || attr(record,"subjectType") || "")));
  const shareholders = governance.filter((record)=>/shareholder|owner|ownership/i.test(String(attr(record,"subjectType") || "")) || attr(record,"ownershipPercent") != null);
  const changes = records.filter((record)=>record.sourceTable==="developments" || record.sourceTable==="pillar_corporate_intelligence");
  return <div className="space-y-3">
    {company && <CompanyProfile company={company}/>}
    <div className="grid gap-2 sm:grid-cols-4"><Metric icon={Landmark} value={board.length} label="Board records"/><Metric icon={Users} value={executives.length} label="Executive records" tone="violet"/><Metric icon={Layers3} value={shareholders.length} label="Shareholder records" tone="teal"/><Metric icon={Activity} value={changes.length} label="Corporate developments" tone="amber"/></div>
    <Distribution records={records} keyName="recordType" accent={accent} title="Corporate information coverage"/>
  </div>;
}

type SocialThreadView = {
  id: string;
  parent: PillarRecord;
  replies: PillarRecord[];
  company?: PillarCompetitor;
};

function SocialThreadsOverview({
  records,
  competitors,
  accent,
}: {
  records: PillarRecord[];
  competitors: PillarCompetitor[];
  accent: string;
}) {
  const [activeThread, setActiveThread] = useState<SocialThreadView | null>(null);

  const threads = useMemo(() => {
    const posts = records.filter((record) => record.sourceTable === "social_posts");
    const byExternalId = new Map<string, PillarRecord>();
    posts.forEach((post) => {
      const externalId = String(attr(post, "externalId") || "");
      if (externalId) byExternalId.set(externalId, post);
    });

    const repliesByRoot = new Map<string, PillarRecord[]>();
    posts.forEach((post) => {
      if (attr(post, "isThreadReply") !== true) return;
      const rootId = String(
        attr(post, "conversationRootExternalId") || attr(post, "parentExternalId") || ""
      );
      if (!rootId) return;
      const replies = repliesByRoot.get(rootId) || [];
      replies.push(post);
      repliesByRoot.set(rootId, replies);
    });

    const result: SocialThreadView[] = [];
    const representedParents = new Set<string>();

    repliesByRoot.forEach((replies, rootId) => {
      const parent = byExternalId.get(rootId);
      if (!parent) return;

      const parentAuthor = String(attr(parent, "authorUsername") || "").toLowerCase();
      const trackedHandle = String(attr(parent, "trackedHandle") || "").toLowerCase();
      // A thread card is anchored only to the tracked company's own original post.
      if (parentAuthor && trackedHandle && parentAuthor !== trackedHandle) return;

      const sortedReplies = [...replies].sort((a, b) =>
        new Date(a.date || a.detectedAt || 0).getTime() -
        new Date(b.date || b.detectedAt || 0).getTime()
      );
      result.push({
        id: rootId,
        parent,
        replies: sortedReplies,
        company: competitors.find((item) => item.slug === parent.companySlug),
      });
      representedParents.add(rootId);
    });

    // Keep company-authored posts that have no captured replies visible as standalone cards.
    posts.forEach((post) => {
      const externalId = String(attr(post, "externalId") || "");
      const author = String(attr(post, "authorUsername") || "").toLowerCase();
      const trackedHandle = String(attr(post, "trackedHandle") || "").toLowerCase();
      if (!externalId || !author || !trackedHandle || author !== trackedHandle || representedParents.has(externalId)) return;
      result.push({
        id: externalId,
        parent: post,
        replies: [],
        company: competitors.find((item) => item.slug === post.companySlug),
      });
    });

    return result.sort((a, b) =>
      new Date(b.parent.date || b.parent.detectedAt || 0).getTime() -
      new Date(a.parent.date || a.parent.detectedAt || 0).getTime()
    );
  }, [records, competitors]);

  useEffect(() => {
    if (!activeThread) return;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveThread(null);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [activeThread]);

  const totalReplies = threads.reduce((sum, thread) => sum + thread.replies.length, 0);

  const renderParentIdentity = (thread: SocialThreadView, compact = false) => {
    const handle = String(attr(thread.parent, "authorUsername") || attr(thread.parent, "trackedHandle") || "company");
    return (
      <div className="flex min-w-0 items-center gap-3">
        {thread.company ? (
          <CompanyLogo name={thread.company.name} domain={thread.company.domain} logoUrl={thread.company.logoUrl} size={compact ? 34 : 42} />
        ) : (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-sm font-black text-white">𝕏</span>
        )}
        <div className="min-w-0">
          <p className="truncate text-[13px] font-extrabold text-slate-900">{thread.company?.name || thread.parent.companyName}</p>
          <p className="truncate text-[11px] font-semibold text-slate-500">@{handle} · X</p>
        </div>
      </div>
    );
  };

  const renderReply = (reply: PillarRecord, parent: PillarRecord) => {
    const author = String(attr(reply, "authorUsername") || attr(reply, "trackedHandle") || "unknown");
    const officialHandle = String(attr(parent, "trackedHandle") || attr(parent, "authorUsername") || "");
    const isOfficial = author.toLowerCase() === officialHandle.toLowerCase();
    const source = safeUrl(reply.sourceUrl);
    const likes = attr(reply, "likeCount");
    const reposts = attr(reply, "repostCount");
    return (
      <article key={reply.id} data-social-record-id={reply.id} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] font-extrabold text-slate-900">@{author}</span>
          {isOfficial && <span className="rounded-full bg-blue-50 px-2 py-1 text-[9px] font-black text-blue-700">Official account</span>}
          <span className="ml-auto text-[10px] font-medium text-slate-400">{fmtDate(reply.date || reply.detectedAt)}</span>
        </div>
        <p className="mt-3 whitespace-pre-wrap break-words text-[13px] leading-[1.75] text-slate-700">
          {reply.summary || "Reply text unavailable in the collected record."}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-[10px] font-semibold text-slate-400">
          {typeof likes === "number" && <span>{likes.toLocaleString()} likes</span>}
          {typeof reposts === "number" && <span>{reposts.toLocaleString()} reposts</span>}
          {source && <a href={source} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-1 font-bold text-blue-700 hover:text-blue-900">Open reply <ExternalLink className="h-3 w-3" /></a>}
        </div>
      </article>
    );
  };

  return (
    <>
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-[14px] font-extrabold text-slate-900">Company posts & public replies</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">Each card starts with the company’s original X post. Open its thread to read the collected replies in context.</p>
          </div>
          <div className="flex gap-2 text-[10px] font-bold text-slate-500">
            <span className="rounded-full bg-slate-100 px-2.5 py-1">{threads.length.toLocaleString()} company posts</span>
            <span className="rounded-full bg-slate-100 px-2.5 py-1">{totalReplies.toLocaleString()} replies captured</span>
          </div>
        </div>

        {threads.length ? (
          <div className="mt-4 grid gap-3 xl:grid-cols-2">
            {threads.map((thread) => {
              const parentText = thread.parent.summary || "";
              const platformReplies = attr(thread.parent, "xReplyCount");
              const replyMetric = typeof platformReplies === "number" ? platformReplies : thread.replies.length;
              const parentUrl = safeUrl(thread.parent.sourceUrl);
              const date = fmtDate(thread.parent.date || thread.parent.detectedAt);
              return (
                <article key={thread.id} className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_8px_rgba(15,23,42,.025)] transition hover:border-blue-200 hover:shadow-sm sm:p-5">
                  {renderParentIdentity(thread, true)}
                  <p className="mt-4 whitespace-pre-wrap break-words text-[13px] leading-[1.8] text-slate-800">
                    {parentText || "The original company post was captured, but its text is unavailable in this record."}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-2 text-[10px] font-bold text-slate-600">
                      <CalendarDays className="h-3.5 w-3.5 text-slate-400" /> {date}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-2 text-[10px] font-extrabold text-blue-800">
                      <MessageCircle className="h-3.5 w-3.5" /> {replyMetric.toLocaleString()} replies on X
                    </span>
                    <span className="text-[10px] font-medium text-slate-400">{thread.replies.length.toLocaleString()} captured here</span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => setActiveThread(thread)} className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-[#102b64] px-3.5 py-2 text-[11px] font-extrabold text-white transition hover:bg-blue-900">
                      <MessageSquare className="h-3.5 w-3.5" />
                      Expand replies
                      <span className="rounded bg-white/15 px-1.5 py-0.5 tabular-nums">{thread.replies.length.toLocaleString()}</span>
                    </button>
                    {parentUrl && <a href={parentUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-bold text-slate-600 hover:border-blue-200 hover:text-blue-700">Open parent post <ExternalLink className="h-3 w-3" /></a>}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <Empty title="No company-originated threads found" detail="Tracked company posts and their linked public replies will appear here when conversation-root records are available." />
        )}
      </section>

      {activeThread && (
        <div className="fixed inset-0 z-[100] bg-slate-950/55" onClick={() => setActiveThread(null)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-label={"Replies to " + String(attr(activeThread.parent, "authorUsername") || activeThread.parent.companyName)}
            className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#f5f7fb]"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
              <div className="min-w-0">
                <p className="text-[9px] font-black uppercase tracking-[.18em] text-blue-700">X conversation viewer</p>
                <h2 className="mt-1 truncate text-[16px] font-black text-slate-950 sm:text-[19px]">Replies to {activeThread.company?.name || activeThread.parent.companyName}</h2>
                <p className="mt-0.5 text-[10px] text-slate-500">@{String(attr(activeThread.parent, "authorUsername") || "company")} · {fmtDate(activeThread.parent.date || activeThread.parent.detectedAt)}</p>
              </div>
              <button type="button" onClick={() => setActiveThread(null)} aria-label="Close reply viewer" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-950">
                <X className="h-5 w-5" />
              </button>
            </header>

            <div className="shrink-0 border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
              <div className="mx-auto max-w-6xl">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {renderParentIdentity(activeThread)}
                  <span className="rounded-full bg-blue-50 px-3 py-1.5 text-[10px] font-extrabold text-blue-800">
                    {activeThread.replies.length.toLocaleString()} replies captured
                  </span>
                </div>
                <div className="mt-3 max-h-[22vh] overflow-y-auto pr-2">
                  <p className="whitespace-pre-wrap break-words text-[13px] leading-[1.8] text-slate-800">
                    {activeThread.parent.summary || "The original company post text is unavailable in this collected record."}
                  </p>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] font-semibold text-slate-500">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-2"><CalendarDays className="h-3.5 w-3.5" /> {fmtDate(activeThread.parent.date || activeThread.parent.detectedAt)}</span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-2 text-blue-800"><MessageCircle className="h-3.5 w-3.5" /> {String(attr(activeThread.parent, "xReplyCount") ?? activeThread.replies.length)} replies on X</span>
                  {safeUrl(activeThread.parent.sourceUrl) && <a href={safeUrl(activeThread.parent.sourceUrl)!} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-2 font-bold hover:text-blue-700">Open parent post <ExternalLink className="h-3 w-3" /></a>}
                </div>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
              <div className="mx-auto max-w-6xl">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[13px] font-extrabold text-slate-900">Conversation replies</h3>
                  <span className="text-[10px] font-semibold text-slate-400">Oldest first · {activeThread.replies.length.toLocaleString()} captured</span>
                </div>
                {activeThread.replies.length ? (
                  <div className="space-y-3">
                    {activeThread.replies.map((reply) => renderReply(reply, activeThread.parent))}
                  </div>
                ) : (
                  <Empty title="No replies collected for this post" detail="The original company post is available, but no replies have been captured in this workspace." />
                )}
              </div>
            </div>
            <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
              <p className="text-[10px] text-slate-500">Public replies captured by RivalMap · Source data is not modified</p>
              <button type="button" onClick={() => setActiveThread(null)} className="rounded-lg bg-[#102b64] px-4 py-2.5 text-[11px] font-extrabold text-white hover:bg-blue-900">Close viewer</button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}

function PillarSpecificOverview({ pillar, company, records, competitors, accent, isAll, unassignedCount }: { pillar: TicPillar; company?: PillarCompetitor; records: PillarRecord[]; competitors: PillarCompetitor[]; accent: string; isAll: boolean; unassignedCount: number }) {
  if (pillar.slug === "business-description" && company) return <CompanyProfile company={company}/>;
  if (pillar.slug === "financial-intelligence") return <FinanceOverview records={records} accent={accent}/>;
  if (pillar.slug === "technology-intelligence") return <TechOverview records={records} accent={accent}/>;
  if (pillar.slug === "ma-intelligence") return <MnaOverview records={records} accent={accent}/>;
  if (pillar.slug === "business-insights") return <InsightsOverview pillar={pillar} records={records} accent={accent}/>;
  if (pillar.slug === "commercial-intelligence") return <CommercialOverview records={records} accent={accent} company={company} unassignedCount={unassignedCount}/>;
  if (pillar.slug === "business-clients-intelligence") return <ClientsOverview records={records} accent={accent} company={company} isAll={isAll}/>;
  if (pillar.slug === "threat-predictive-ai") return <ThreatOverview records={records} accent={accent}/>;
  if (pillar.slug === "corporate-intelligence") return <CorporateOverview records={records} company={company} accent={accent}/>;
  if (pillar.slug === "governance-intelligence") return <GenericOverview pillar={pillar} records={records} accent={accent}/>;
  if (pillar.slug === "digital-social-intelligence") {
    const profiles=records.filter((r)=>r.sourceTable==="social_profiles");
    const posts=records.filter((r)=>r.sourceTable==="social_posts");
    const digital=records.filter((r)=>r.sourceTable==="pillar_digital_social_intelligence");
    const platforms=new Map<string,number>(); profiles.forEach((p)=>platforms.set(String(attr(p,"platform")||p.category),(platforms.get(String(attr(p,"platform")||p.category))||0)+1));
    return <div className="space-y-3"><div className="grid gap-2 sm:grid-cols-4"><Metric icon={Users} value={profiles.length} label="Tracked social profiles"/><Metric icon={Activity} value={posts.length} label="Collected public posts" tone="teal"/><Metric icon={Network} value={platforms.size} label="Platforms represented" tone="violet"/><Metric icon={Layers3} value={digital.length} label="Digital / tech signals" tone="amber"/></div><div className="grid gap-3 xl:grid-cols-2"><Distribution records={profiles} keyName="category" accent={accent} title="Profiles by platform"/><section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-[14px] font-extrabold text-slate-900">Tracked accounts</h3>{profiles.length?<div className="space-y-2">{profiles.map((p)=><div key={p.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"><div className="min-w-0"><p className="truncate text-[14px] font-extrabold text-slate-800">{String(attr(p,"handle")||p.title)}</p><p className="text-[11px] text-slate-500">{String(attr(p,"platform")||p.category)} · {p.status||"status unavailable"}</p></div>{safeUrl(p.sourceUrl)&&<a href={safeUrl(p.sourceUrl)!} target="_blank" rel="noopener noreferrer" className="text-[11px] font-bold text-blue-700">Open <ExternalLink className="inline h-3 w-3"/></a>}</div>)}</div>:<Empty title="No social profiles" detail="No public social profile is connected to this company."/>}</section></div><SocialThreadsOverview records={records} competitors={competitors} accent={accent}/></div>;
  }
  if (pillar.slug === "market-competitive") {
    const perCompany=competitors.map((item)=>({name:item.name,count:records.filter((r)=>r.companySlug===item.slug).length})).sort((a,b)=>b.count-a.count);
    return <div className="space-y-3"><section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-4 text-[14px] font-extrabold text-slate-900">Company activity comparison · connected records</h3><Bars items={perCompany.map((item)=>[item.name,item.count])} accent={accent} max={10}/><p className="mt-3 text-[11px] leading-relaxed text-slate-400">This compares the number of records available in this workspace dataset, not market share, revenue or competitive strength.</p></section><TabRecords records={records.slice(0,6)} accent={accent}/></div>;
  }
  return <GenericOverview pillar={pillar} records={records} accent={accent}/>;
}

export default function PillarCompanyWorkspace({ pillar, initialData }: Props) {
  const [selectedCompanyId,setSelectedCompanyId]=useState(initialData.competitors[0]?.id || "all");
  const [activeTab,setActiveTab]=useState("overview");
  const [companySearch,setCompanySearch]=useState("");
  const [recordSearch,setRecordSearch]=useState("");
  const [range,setRange]=useState<Range>("all");
  const [category,setCategory]=useState("all");
  const [showOnlyWithData,setShowOnlyWithData]=useState(false);

  const company=initialData.competitors.find((item)=>item.id===selectedCompanyId);
  const isAll=selectedCompanyId==="all" || !company;
  const palette=COLORS[pillar.accent]||COLORS.blue;
  const Icon=ICONS[pillar.icon]||Activity;
  const tabs=TABS[pillar.slug]||[{id:"overview",label:"Overview"},{id:"all",label:"All Records"},{id:"analysis",label:"AI Analysis"}];

  const companyCounts=useMemo(()=>{
    const map=new Map<string,number>();
    initialData.records.forEach((record)=>{if(record.companySlug) map.set(record.companySlug,(map.get(record.companySlug)||0)+1);});
    return map;
  },[initialData.records]);
  const filteredCompanies=useMemo(()=>{
    const q=companySearch.trim().toLowerCase();
    return initialData.competitors.filter((item)=>{
      if(showOnlyWithData && !companyCounts.get(item.slug)) return false;
      return !q || [item.name,item.domain||""].join(" ").toLowerCase().includes(q);
    });
  },[initialData.competitors,companySearch,showOnlyWithData,companyCounts]);

  const companyRecords=useMemo(()=>{
    const base=isAll?initialData.records:initialData.records.filter((record)=>record.companySlug===company?.slug);
    return base.filter((record)=>{
      if(category!=="all" && record.category!==category) return false;
      if(!inRange(record,range)) return false;
      const q=recordSearch.trim().toLowerCase();
      if(!q) return true;
      return [record.title,record.summary,record.category,record.recordType,record.companyName,record.sourceName||"",record.geography||""].join(" ").toLowerCase().includes(q);
    });
  },[initialData.records,isAll,company,category,range,recordSearch]);

  const categories=[...new Set((isAll?initialData.records:initialData.records.filter((r)=>r.companySlug===company?.slug)).map((record)=>record.category).filter(Boolean))].sort();
  const recentCount=companyRecords.filter((record)=>inRange(record,"90")).length;
  const sourcedCount=companyRecords.filter((record)=>Boolean(safeUrl(record.sourceUrl))).length;
  const unassignedCount=initialData.records.filter((record)=>!record.companySlug).length;
  const totalCompanyRecords=company?companyCounts.get(company.slug)||0:initialData.records.length;
  const companyIndex=company?initialData.competitors.findIndex((item)=>item.id===company.id)+1:0;
  const activeTabLabel=tabs.find((tab)=>tab.id===activeTab)?.label||"Overview";

  const recordsForTab=useMemo(()=>{
    const source=companyRecords;
    switch(activeTab){
      case "recent": return source.filter((r)=>inRange(r,"90"));
      case "metrics": return source.filter((r)=>r.sourceTable.startsWith("financial_") && r.sourceTable!=="financial_documents" && r.sourceTable!=="financial_entity_profiles");
      case "segments": return source.filter((r)=>r.sourceTable==="financial_segments");
      case "filings": return source.filter((r)=>r.sourceTable==="financial_documents");
      case "signals": return source.filter((r)=>r.sourceTable==="financial_signals"||r.sourceTable==="financial_guidance"||r.sourceTable==="financial_commentary");
      case "deals": return source.filter((r)=>/acquisition|divest|merger|m&a|buyout|transaction|partnership/i.test(r.category+" "+r.recordType+" "+r.title));
      case "acquisitions": return source.filter((r)=>/acquisition|acquire|merger|buyout/i.test(r.category+" "+r.recordType+" "+r.title));
      case "divestments": return source.filter((r)=>/divest|sale of|disposal/i.test(r.category+" "+r.recordType+" "+r.title));
      case "partnerships": return source.filter((r)=>/partnership|alliance|joint venture/i.test(r.category+" "+r.recordType+" "+r.title));
      case "business-lines": return source.filter((r)=>r.sourceTable==="competitors");
      case "markets": return source.filter((r)=>r.sourceTable==="competitors"||Boolean(r.geography));
      case "profiles": return source.filter((r)=>r.sourceTable==="social_profiles");
      case "posts": return source.filter((r)=>r.sourceTable==="social_posts");
      case "engagement": return source.filter((r)=>r.sourceTable==="social_post_engagement_snapshots");
      case "assets": return source.filter((r)=>r.sourceTable==="technology_assets" || (r.sourceTable==="pillar_digital_social_intelligence" && Boolean(attr(r,"technologyName") || attr(r,"technologyCategory"))));
      case "stack": return source.filter((r)=>r.sourceTable==="technology_intelligence_findings" || (r.sourceTable==="pillar_digital_social_intelligence" && Boolean(attr(r,"changeType") || attr(r,"technologyName") || attr(r,"technologyCategory"))));
      case "facilities": return source.filter((r)=>r.sourceTable==="industrial_facilities");
      case "equipment": return source.filter((r)=>r.sourceTable==="industrial_equipment_inventory");
      case "opportunities": case "prospects": return source.filter((r)=>["prospect_assessments","commercial_relationships","pillar_business_client_intelligence"].includes(r.sourceTable));
      case "commercial-moves": return source.filter((r)=>(r.sourceTable==="relationship_events" || r.sourceTable==="developments") && /partnership|contract|commercial|award|service/i.test(r.category+" "+r.title));
      case "evidence": return source.filter((r)=>["pillar_commercial_feedback","relationship_events","commercial_relationship_evidence"].includes(r.sourceTable));
      case "regulatory": return source.filter((r)=>/regulat|compliance|legal|sustainab/i.test(r.category+" "+r.title));
      case "operational": return source.filter((r)=>r.sourceTable==="intelligence_notifications");
      case "governance": return source.filter((r)=>r.sourceTable.startsWith("governance_") || r.sourceTable==="pillar_governance_intelligence");
      case "developments": case "themes": return source.filter((r)=>["developments","news_engine_articles","intelligence_notifications"].includes(r.sourceTable));
      case "hiring": return source.filter((r)=>r.sourceTable==="career_jobs");
      default: return source;
    }
  },[companyRecords,activeTab]);

  const overview = activeTab==="overview";
  const onTab = (id:string)=>{setActiveTab(id);setRecordSearch("");setCategory("all");};
  const recentRecords=companyRecords.slice(0,6);
  const companyForLink=company;

  return <div className="min-h-full bg-[#f5f7fb] px-3 py-4 sm:px-5 lg:px-7">
    <div className="mx-auto max-w-[1780px] space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[12px] font-bold text-slate-400"><Link href="/" className="hover:text-blue-700">Command Center</Link><ChevronRight className="h-3 w-3"/><Link href="/" className="hover:text-blue-700">Intelligence Architecture</Link><ChevronRight className="h-3 w-3"/><span className="text-slate-700">{pillar.name}</span></div>
          <div className="mt-3 flex items-center gap-3"><span className={"flex h-12 w-12 items-center justify-center rounded-2xl border "+palette.soft+" "+palette.border} style={{color:palette.accent}}><Icon className="h-6 w-6"/></span><div><h1 className="text-[22px] font-black tracking-tight text-slate-950 sm:text-[27px]">{pillar.name}</h1><p className="mt-1 text-[14px] leading-relaxed text-slate-500 sm:text-[14px]">{pillar.description}</p></div></div>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4 xl:w-auto">
          <Metric icon={Building2} value={initialData.competitors.length} label="providers"/>
          <Metric icon={Database} value={companyRecords.length} label="Records in view" tone="violet"/>
          <Metric icon={Activity} value={recentCount} label="Last 90 days" tone="teal"/>
          <Metric icon={CheckCircle2} value={pct(sourcedCount,companyRecords.length)+"%"} label="Source-linked" tone="amber"/>
        </div>
      </div>

      <nav className="flex items-center gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[0_2px_10px_rgba(15,23,42,.025)]">
        <button type="button" onClick={()=>setSelectedCompanyId("all")} className={"shrink-0 rounded-xl px-3 py-2.5 text-[12px] font-extrabold "+(isAll?"bg-[#102b64] text-white":"text-slate-500 hover:bg-slate-50")}>All Companies</button>
        <span className="mx-1 h-5 w-px bg-slate-200"/>
        {tabs.map((tab)=><button key={tab.id} type="button" onClick={()=>onTab(tab.id)} className={"shrink-0 rounded-xl px-3 py-2.5 text-[12px] font-extrabold "+(activeTab===tab.id?"bg-[#102b64] text-white":"text-slate-500 hover:bg-slate-50")}>{tab.label}</button>)}
        <label className="ml-auto hidden shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 sm:flex"><CalendarDays className="h-3 w-3 text-slate-400"/><select value={range} onChange={(e)=>setRange(e.target.value as Range)} className="bg-transparent text-[12px] font-bold text-slate-600 outline-none"><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last 12 months</option><option value="all">All time</option></select></label>
      </nav>

      <div className="grid items-start gap-4 xl:grid-cols-[250px_minmax(0,1fr)] 2xl:grid-cols-[275px_minmax(0,1fr)]">
        <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_2px_12px_rgba(15,23,42,.035)]">
          <div className="border-b border-slate-100 p-3"><div className="relative"><Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"/><input value={companySearch} onChange={(e)=>setCompanySearch(e.target.value)} placeholder="Search companies…" className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-[14px] outline-none focus:border-blue-300"/></div><label className="mt-2 flex items-center gap-2 px-1 text-[11px] font-semibold text-slate-500"><input type="checkbox" checked={showOnlyWithData} onChange={(e)=>setShowOnlyWithData(e.target.checked)} className="accent-blue-700"/> Companies with connected data only</label></div>
          <div className="max-h-[720px] divide-y divide-slate-100 overflow-y-auto">
            {filteredCompanies.map((item)=>{
              const active=item.id===selectedCompanyId;
              const count=companyCounts.get(item.slug)||0;
              return <button type="button" key={item.id} onClick={()=>{setSelectedCompanyId(item.id);setActiveTab("overview");setRecordSearch("");setCategory("all");}} className={"flex w-full items-center gap-2.5 px-3 py-3 text-left transition "+(active?"bg-blue-50/90":"bg-white hover:bg-slate-50")}>
                <CompanyLogo name={item.name} domain={item.domain} logoUrl={item.logoUrl} size={36}/>
                <span className="min-w-0 flex-1"><span className="flex items-center gap-1"><span className="truncate text-[14px] font-extrabold text-slate-900">{item.name}</span>{item.isPrimary&&<span className="rounded bg-amber-50 px-1 py-0.5 text-[10px] font-black text-amber-700">Primary</span>}</span><span className="mt-1 block text-[11px] text-slate-500">{count.toLocaleString()} linked records</span><span className={"mt-1 inline-flex rounded-full px-1.5 py-0.5 text-[10px] font-bold "+(count?"bg-emerald-50 text-emerald-700":"bg-slate-100 text-slate-500")}>{count?"Data connected":"Coverage gap"}</span></span><ChevronRight className={"h-4 w-4 shrink-0 "+(active?"text-blue-700":"text-slate-300")}/>
              </button>;
            })}
            {!filteredCompanies.length&&<p className="p-6 text-center text-[14px] text-slate-500">No companies match the search.</p>}
          </div>
          <div className="border-t border-slate-100 bg-slate-50/70 px-3 py-2 text-[11px] text-slate-500">{initialData.competitors.length} providers in this workspace</div>
        </aside>

        <main className="min-w-0 space-y-3">
          {company&&<section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,.035)] sm:px-5">
            <div className="flex min-w-0 items-center gap-3"><CompanyLogo name={company.name} domain={company.domain} logoUrl={company.logoUrl} size={48}/><div className="min-w-0"><h2 className="truncate text-[18px] font-black tracking-tight text-slate-950">{company.name}</h2><p className="mt-1 text-[12px] text-slate-500">Testing · Inspection · Certification · {company.domain||"Domain unavailable"}</p></div></div>
            <div className="flex flex-wrap items-center gap-2">{company.website&&safeUrl(company.website)&&<a href={safeUrl(company.website)!} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-[12px] font-bold text-slate-600">Official website <ExternalLink className="h-3 w-3"/></a>}<Link href={"/competitors/"+encodeURIComponent(company.slug)+"?section="+pillar.section} className="inline-flex items-center gap-1 rounded-xl bg-slate-950 px-3 py-2 text-[12px] font-extrabold text-white hover:bg-blue-800">View company profile <ArrowUpRight className="h-3 w-3"/></Link></div>
          </section>}

          <div className="grid items-start gap-3 2xl:grid-cols-[minmax(0,1fr)_280px]">
            <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-[0_2px_12px_rgba(15,23,42,.035)] sm:p-4">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><p className="text-[11px] font-black uppercase tracking-[.16em] text-blue-700">{company?company.name:"provider universe"}</p><h3 className="mt-1 text-[14px] font-extrabold text-slate-900">{activeTabLabel}</h3></div><div className="flex w-full flex-wrap items-center gap-2 sm:w-auto"><label className="relative min-w-[170px] flex-1 sm:w-[220px]"><Search className="absolute left-3 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400"/><input value={recordSearch} onChange={(e)=>setRecordSearch(e.target.value)} placeholder="Search this company's records…" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-[12px] outline-none focus:border-blue-300"/></label><label className="relative"><span className="sr-only">Filter by category</span><select value={category} onChange={(e)=>setCategory(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-[12px] font-semibold text-slate-600"><option value="all">All categories</option>{categories.map((item)=><option key={item} value={item}>{item}</option>)}</select></label><button type="button" onClick={()=>{setRecordSearch("");setCategory("all");setRange("all");}} className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[12px] font-bold text-slate-500 hover:text-slate-900"><Filter className="h-3 w-3"/> Reset</button></div></div>

              {activeTab==="analysis"?<AnalysisView pillar={pillar} company={company} records={companyRecords} coverageNote={initialData.coverageNote}/>:activeTab==="profile"&&company?<CompanyProfile company={company}/>:overview?<PillarSpecificOverview pillar={pillar} company={company} records={companyRecords} competitors={initialData.competitors} accent={pillar.accent} isAll={isAll} unassignedCount={unassignedCount}/>:<div className="space-y-3"><div className="flex items-center justify-between"><div><h4 className="text-[14px] font-extrabold text-slate-900">{activeTabLabel}</h4><p className="mt-1 text-[11px] text-slate-400">{recordsForTab.length} matching records for this company</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500">{recordsForTab.length} records</span></div><TabRecords records={recordsForTab} accent={pillar.accent} emptyTitle={"No "+activeTabLabel.toLowerCase()+" records for this company"}/></div>}
            </section>

            <aside className="space-y-3">
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,.025)]"><div className="flex items-center justify-between"><h3 className="text-[14px] font-extrabold text-slate-900">{pillar.shortName} coverage</h3><CheckCircle2 className="h-4 w-4 text-emerald-600"/></div><div className="mt-3 grid grid-cols-2 gap-2"><div className="rounded-xl bg-blue-50 p-3"><p className="text-[18px] font-black text-blue-900">{companyRecords.length}</p><p className="text-[10px] font-bold text-blue-700">Records</p></div><div className="rounded-xl bg-emerald-50 p-3"><p className="text-[18px] font-black text-emerald-900">{sourcedCount}</p><p className="text-[10px] font-bold text-emerald-700">With source URL</p></div></div><p className="mt-3 text-[11px] leading-relaxed text-slate-500">{company?company.name+" has "+totalCompanyRecords+" records returned by this pillar's connected sources.":initialData.coverageNote}</p></section>
              <Distribution records={companyRecords} keyName="category" accent={pillar.accent} title="Signal mix"/>
              <section className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-4"><div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700"><Sparkles className="h-4 w-4"/></span><div><h3 className="text-[14px] font-extrabold text-slate-900">Intelligence briefing</h3><p className="text-[11px] font-semibold text-violet-700">Evidence-led snapshot</p></div></div><p className="mt-3 text-[12px] leading-[1.7] text-slate-700">{company?company.name+" has "+companyRecords.length+" connected "+pillar.shortName.toLowerCase()+" records. "+recentCount+" fall within the selected recent window.":companyRecords.length+" records across the provider universe are connected to this pillar."}</p><p className="mt-2 text-[11px] leading-relaxed text-slate-400">Record volumes indicate source coverage, not market leadership or business performance.</p><button type="button" onClick={()=>setActiveTab("analysis")} className="mt-3 inline-flex items-center gap-1 text-[12px] font-extrabold text-violet-800">Open analysis <ArrowUpRight className="h-3 w-3"/></button></section>
            </aside>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2 text-[11px] leading-relaxed text-slate-400"><span>{initialData.competitors.length} providers · {companyRecords.length} records in current view · {unassignedCount} workspace records without a company match</span><span>Source-linked workspace intelligence · Refreshed {fmtDate(initialData.generatedAt)}</span></div>
        </main>
      </div>
    </div>
  </div>;
}
