"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity, ArrowLeft, ArrowUpRight, BarChart3, Building2, BriefcaseBusiness, CalendarDays,
  CheckCircle2, ChevronDown, CircleDollarSign, Cpu, FileSearch, Filter, Handshake, Landmark,
  Lightbulb, Network, Search, ShieldAlert, Sparkles, Users, type LucideIcon,
} from "lucide-react";
import type { PillarWorkspaceData, PillarRecord } from "@/lib/intelligence/pillarWorkspace";
import { TIC_PILLARS, type TicPillar } from "@/lib/intelligence/ticPillars";
import { getDevelopmentSection } from "@/lib/intelligence/ticPillars";

type Props = { pillar: TicPillar; initialData: PillarWorkspaceData };
type View = "recent" | "all" | "analysis";
type Period = "30" | "90" | "365" | "all";

const ICONS: Record<string, LucideIcon> = {
  building: Building2,
  chart: CircleDollarSign,
  handshake: Handshake,
  lightbulb: Lightbulb,
  landmark: Landmark,
  briefcase: BriefcaseBusiness,
  network: Network,
  users: Users,
  shield: ShieldAlert,
  "file-search": FileSearch,
  cpu: Cpu,
  "bar-chart": BarChart3,
};

const ACCENTS: Record<string, { icon: string; chip: string; glow: string; text: string }> = {
  blue: { icon: "bg-blue-50 text-blue-700 border-blue-100", chip: "bg-blue-50 text-blue-700", glow: "from-blue-50/80", text: "text-blue-700" },
  emerald: { icon: "bg-emerald-50 text-emerald-700 border-emerald-100", chip: "bg-emerald-50 text-emerald-700", glow: "from-emerald-50/80", text: "text-emerald-700" },
  violet: { icon: "bg-violet-50 text-violet-700 border-violet-100", chip: "bg-violet-50 text-violet-700", glow: "from-violet-50/80", text: "text-violet-700" },
  amber: { icon: "bg-amber-50 text-amber-700 border-amber-100", chip: "bg-amber-50 text-amber-700", glow: "from-amber-50/80", text: "text-amber-700" },
  slate: { icon: "bg-slate-100 text-slate-700 border-slate-200", chip: "bg-slate-100 text-slate-700", glow: "from-slate-50/80", text: "text-slate-700" },
  cyan: { icon: "bg-cyan-50 text-cyan-700 border-cyan-100", chip: "bg-cyan-50 text-cyan-700", glow: "from-cyan-50/80", text: "text-cyan-700" },
  teal: { icon: "bg-teal-50 text-teal-700 border-teal-100", chip: "bg-teal-50 text-teal-700", glow: "from-teal-50/80", text: "text-teal-700" },
  indigo: { icon: "bg-indigo-50 text-indigo-700 border-indigo-100", chip: "bg-indigo-50 text-indigo-700", glow: "from-indigo-50/80", text: "text-indigo-700" },
  rose: { icon: "bg-rose-50 text-rose-700 border-rose-100", chip: "bg-rose-50 text-rose-700", glow: "from-rose-50/80", text: "text-rose-700" },
  purple: { icon: "bg-purple-50 text-purple-700 border-purple-100", chip: "bg-purple-50 text-purple-700", glow: "from-purple-50/80", text: "text-purple-700" },
};

function formatDate(value: string | null) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function dateWithinPeriod(value: string | null, period: Period) {
  if (period === "all") return true;
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  const cutoff = Date.now() - Number(period) * 24 * 60 * 60 * 1000;
  return date.getTime() >= cutoff && date.getTime() <= Date.now();
}

function safeExternalUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function recordHref(record: PillarRecord) {
  if (!record.companySlug) return null;
  const base = "/competitors/" + encodeURIComponent(record.companySlug);
  const params = new URLSearchParams();
  if (record.sourceTable === "developments") {
    params.set("section", getDevelopmentSection(record.category, record.recordType));
    params.set("development", record.id);
  } else if (record.sourceTable === "news_events") {
    params.set("section", getDevelopmentSection(record.category, record.recordType));
    params.set("development", record.id);
  } else if (record.sourceTable === "social_posts" || record.sourceTable === "social_profiles") {
    params.set("section", "social");
    params.set("record", record.id);
    params.set("source", record.sourceTable);
  } else {
    params.set("section", record.section || "overview");
  }
  return base + "?" + params.toString();
}

function RecordCard({ record, accent }: { record: PillarRecord; accent: string }) {
  const sourceUrl = safeExternalUrl(record.sourceUrl);
  const href = recordHref(record);
  const date = record.date || record.detectedAt;
  const status = record.status;
  return (
    <article className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_8px_rgba(15,23,42,.025)] transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_10px_24px_rgba(15,23,42,.06)] sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className={"rounded-lg px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[.1em] " + accent}>{record.recordType}</span>
        <span className="text-[10px] font-semibold text-slate-500">{record.companyName}</span>
        {status && <span className="ml-auto rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-[8px] font-bold text-slate-500">{status.replace(/[_-]+/g, " ")}</span>}
      </div>
      <h3 className="mt-3 text-[14px] font-extrabold leading-snug tracking-tight text-slate-900 sm:text-[15px]">{record.title}</h3>
      {record.summary && <p className="mt-2 line-clamp-3 text-[11px] leading-[1.7] text-slate-600">{record.summary}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-slate-100 pt-3 text-[9px] font-medium text-slate-400">
        <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" />{formatDate(date)}</span>
        {record.geography && <span>{record.geography}</span>}
        {record.sourceName && <span className="max-w-[180px] truncate">{record.sourceName}</span>}
        {record.confidence != null && <span>{Math.round(record.confidence * (record.confidence <= 1 ? 100 : 1))}% confidence</span>}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {href ? (
          <Link href={href} className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-[9px] font-extrabold text-white transition hover:bg-blue-700">
            Open in competitor profile <ArrowUpRight className="h-3 w-3" />
          </Link>
        ) : (
          <span className="inline-flex min-h-8 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[9px] font-semibold text-slate-400">Company link unavailable</span>
        )}
        {sourceUrl && <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[9px] font-bold text-slate-600 transition hover:border-blue-200 hover:text-blue-700">Original evidence <ArrowUpRight className="h-3 w-3" /></a>}
      </div>
    </article>
  );
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-6 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-400"><Activity className="h-5 w-5" /></span>
      <h3 className="mt-3 text-[13px] font-extrabold text-slate-800">{title}</h3>
      <p className="mt-1 max-w-md text-[10px] leading-relaxed text-slate-500">{detail}</p>
    </div>
  );
}

function AnalysisPanel({ records, coverageNote, pillarName }: { records: PillarRecord[]; coverageNote: string; pillarName: string }) {
  const now = Date.now();
  const last30Days = records.filter((record) => {
    const value = record.date || record.detectedAt;
    if (!value) return false;
    const timestamp = new Date(value).getTime();
    return Number.isFinite(timestamp) && timestamp >= now - 30 * 24 * 60 * 60 * 1000;
  });
  const withSources = records.filter((record) => Boolean(safeExternalUrl(record.sourceUrl))).length;
  const byCompany = new Map<string, number>();
  const byCategory = new Map<string, number>();
  records.forEach((record) => {
    byCompany.set(record.companyName, (byCompany.get(record.companyName) || 0) + 1);
    byCategory.set(record.category, (byCategory.get(record.category) || 0) + 1);
  });
  const topCompany = [...byCompany.entries()].sort((a, b) => b[1] - a[1])[0];
  const topCategory = [...byCategory.entries()].sort((a, b) => b[1] - a[1])[0];
  const pending = records.filter((record) => /pending|queued|awaiting/i.test(record.status || "")).length;
  const sourceRate = records.length ? Math.round((withSources / records.length) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border border-[#30275b] bg-[#14112c] p-5 text-white sm:p-7">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-violet-200/10" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/20 bg-emerald-200/10 px-2.5 py-1 text-[8px] font-extrabold uppercase tracking-[.13em] text-emerald-200"><Sparkles className="h-3 w-3" /> Evidence mode</span>
            <h2 className="mt-3 text-[18px] font-black tracking-tight sm:text-[21px]">AI analysis · {pillarName}</h2>
            <p className="mt-2 text-[11px] leading-[1.8] text-violet-100/75">
              This workspace synthesizes observable concentrations, recency and source coverage from the connected Lifestyle records. It does not invent missing evidence or forecast outcomes.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[.06] px-4 py-3">
            <p className="text-[8px] font-bold uppercase tracking-[.14em] text-violet-100/55">Records analysed</p>
            <p className="mt-1 text-[26px] font-black tabular-nums">{records.length.toLocaleString()}</p>
          </div>
        </div>
        <div className="relative mt-5 grid gap-2 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-white/[.055] p-3"><p className="text-[8px] font-bold uppercase tracking-wider text-violet-100/55">Last 30 days</p><p className="mt-1 text-xl font-black tabular-nums">{last30Days.length.toLocaleString()}</p><p className="mt-1 text-[9px] text-violet-100/55">Records with an in-range date</p></div>
          <div className="rounded-xl border border-white/10 bg-white/[.055] p-3"><p className="text-[8px] font-bold uppercase tracking-wider text-violet-100/55">Source URL coverage</p><p className="mt-1 text-xl font-black tabular-nums">{sourceRate}%</p><p className="mt-1 text-[9px] text-violet-100/55">{withSources.toLocaleString()} of {records.length.toLocaleString()} records</p></div>
          <div className="rounded-xl border border-white/10 bg-white/[.055] p-3"><p className="text-[8px] font-bold uppercase tracking-wider text-violet-100/55">Pending records</p><p className="mt-1 text-xl font-black tabular-nums">{pending.toLocaleString()}</p><p className="mt-1 text-[9px] text-violet-100/55">Awaiting extraction or review</p></div>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-slate-400"><BarChart3 className="h-4 w-4" /><p className="text-[9px] font-black uppercase tracking-[.15em]">Observed concentration</p></div>
          <h3 className="mt-3 text-[14px] font-extrabold text-slate-900">Where the records cluster</h3>
          <div className="mt-4 space-y-3">
            <div><p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Most represented competitor</p><p className="mt-1 text-[13px] font-extrabold text-slate-800">{topCompany ? topCompany[0] + " · " + topCompany[1] + " records" : "No competitor-linked records"}</p></div>
            <div className="border-t border-slate-100 pt-3"><p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Most represented category</p><p className="mt-1 text-[13px] font-extrabold text-slate-800">{topCategory ? topCategory[0] + " · " + topCategory[1] + " records" : "No classified records"}</p></div>
          </div>
          <p className="mt-4 text-[9px] leading-relaxed text-slate-500">Record concentration measures the connected dataset, not market share, company performance or competitive strength.</p>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-slate-400"><CheckCircle2 className="h-4 w-4" /><p className="text-[9px] font-black uppercase tracking-[.15em]">Coverage & evidence</p></div>
          <h3 className="mt-3 text-[14px] font-extrabold text-slate-900">What the data can support</h3>
          <p className="mt-2 text-[10px] leading-[1.8] text-slate-600">{coverageNote}</p>
          <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50/70 p-3 text-[9px] leading-relaxed text-amber-900">
            <strong>Interpretation guardrail:</strong> a missing record is a coverage gap, not evidence that an activity, relationship or risk does not exist.
          </div>
        </section>
      </div>

      <div className="rounded-2xl border border-violet-100 bg-violet-50/60 p-4">
        <p className="text-[10px] font-extrabold text-violet-950">Generative AI availability</p>
        <p className="mt-1 text-[9px] leading-relaxed text-violet-900/75">The production demo does not currently expose a configured LLM provider to this screen. This is an evidence-led analysis view, not a generative model response. A model connection is required before enabling free-form AI answers.</p>
      </div>
    </div>
  );
}

export default function PillarWorkspaceClient({ pillar, initialData }: Props) {
  const [view, setView] = useState<View>("recent");
  const [search, setSearch] = useState("");
  const [selectedCompany, setSelectedCompany] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedPeriod, setSelectedPeriod] = useState<Period>("all");
  const [visibleCount, setVisibleCount] = useState(24);
  const Icon = ICONS[pillar.icon] || Activity;
  const pillarNumber = String(TIC_PILLARS.findIndex((item) => item.slug === pillar.slug) + 1).padStart(2, "0");
  const accent = ACCENTS[pillar.accent] || ACCENTS.blue;

  const categories = useMemo(() => [...new Set(initialData.records.map((record) => record.category).filter(Boolean))].sort(), [initialData.records]);
  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return initialData.records.filter((record) => {
      if (selectedCompany !== "all" && record.companySlug !== selectedCompany) return false;
      if (selectedCategory !== "all" && record.category !== selectedCategory) return false;
      if (!dateWithinPeriod(record.date || record.detectedAt, selectedPeriod)) return false;
      if (query) {
        const searchable = [record.title, record.summary, record.companyName, record.category, record.recordType, record.sourceName, record.geography].join(" ").toLowerCase();
        if (!searchable.includes(query)) return false;
      }
      return true;
    });
  }, [initialData.records, search, selectedCompany, selectedCategory, selectedPeriod]);

  const recentRecords = filteredRecords.slice(0, 9);
  const allRecords = filteredRecords.slice(0, visibleCount);
  const activeFilters = Boolean(search || selectedCompany !== "all" || selectedCategory !== "all" || selectedPeriod !== "all");
  const clearFilters = () => {
    setSearch("");
    setSelectedCompany("all");
    setSelectedCategory("all");
    setSelectedPeriod("all");
    setVisibleCount(24);
  };

  const views: Array<{ id: View; label: string; detail: string }> = [
    { id: "recent", label: "Recent", detail: "Latest signals" },
    { id: "all", label: "All records", detail: "Search and filter" },
    { id: "analysis", label: "AI analysis", detail: "Evidence-led view" },
  ];

  return (
    <div className="min-h-full bg-[#F5F7FB] px-3 py-4 sm:px-5 lg:px-7">
      <div className="mx-auto max-w-[1500px] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2 rounded-lg px-1 py-1.5 text-[10px] font-extrabold text-slate-500 transition hover:text-slate-900"><ArrowLeft className="h-3.5 w-3.5" /> Command Center</Link>
          <div className="flex items-center gap-2 text-[9px] font-semibold text-slate-400"><span>Lifestyle intelligence</span><span>/</span><span>{pillar.name}</span></div>
        </div>

        <header className={"relative overflow-hidden rounded-[22px] border border-slate-200 bg-gradient-to-br " + accent.glow + " via-white to-white p-5 shadow-[0_8px_30px_rgba(15,23,42,.035)] sm:p-7"}>
          <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full border border-slate-200/70" />
          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className={"flex h-12 w-12 items-center justify-center rounded-2xl border " + accent.icon}><Icon className="h-6 w-6" /></span>
                <span className="rounded-full border border-slate-200 bg-white/80 px-2.5 py-1 text-[8px] font-black uppercase tracking-[.15em] text-slate-500">Lifestyle pillar {pillarNumber} / 12</span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[8px] font-extrabold text-emerald-700">Workspace connected</span>
              </div>
              <h1 className="mt-4 text-[25px] font-black tracking-[-.045em] text-slate-950 sm:text-[31px]">{pillar.name}</h1>
              <p className="mt-2 max-w-2xl text-[11px] leading-[1.8] text-slate-600">{pillar.description}</p>
              <p className="mt-3 text-[9px] text-slate-400">Data refreshed {formatDate(initialData.generatedAt)} · {initialData.competitors.length} competitor profiles in this workspace</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:w-[390px]">
              <div className="rounded-xl border border-slate-200 bg-white/90 p-3"><p className="text-[8px] font-bold uppercase tracking-wider text-slate-400">All records</p><p className="mt-1 text-[22px] font-black tabular-nums text-slate-900">{initialData.records.length.toLocaleString()}</p></div>
              <div className="rounded-xl border border-slate-200 bg-white/90 p-3"><p className="text-[8px] font-bold uppercase tracking-wider text-slate-400">Recent · 30d</p><p className="mt-1 text-[22px] font-black tabular-nums text-slate-900">{initialData.records.filter((record) => dateWithinPeriod(record.date || record.detectedAt, "30")).length.toLocaleString()}</p></div>
              <div className="col-span-2 rounded-xl border border-slate-200 bg-white/90 p-3 sm:col-span-1"><p className="text-[8px] font-bold uppercase tracking-wider text-slate-400">Companies linked</p><p className="mt-1 text-[22px] font-black tabular-nums text-slate-900">{new Set(initialData.records.filter((record) => record.companySlug).map((record) => record.companySlug)).size.toLocaleString()}</p></div>
            </div>
          </div>
        </header>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
            <div>
              <p className="text-[8px] font-black uppercase tracking-[.16em] text-blue-700">Intelligence workspace</p>
              <h2 className="mt-0.5 text-[14px] font-extrabold text-slate-900">Explore {pillar.shortName}</h2>
            </div>
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
              {views.map((item) => (
                <button key={item.id} type="button" onClick={() => setView(item.id)} aria-pressed={view === item.id} className={"rounded-lg px-3 py-2 text-left transition " + (view === item.id ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:bg-white hover:text-slate-900")}>
                  <span className="block text-[9px] font-extrabold">{item.label}</span>
                  <span className={"mt-0.5 hidden text-[7px] sm:block " + (view === item.id ? "text-slate-300" : "text-slate-400")}>{item.detail}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-2 border-b border-slate-100 bg-slate-50/70 p-3 sm:grid-cols-2 xl:grid-cols-[minmax(260px,1.6fr)_repeat(3,minmax(135px,1fr))_auto] sm:p-4">
            <label className="relative block">
              <span className="sr-only">Search pillar records</span>
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(event) => { setSearch(event.target.value); setVisibleCount(24); }} placeholder="Search titles, companies, categories or sources…" className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-[10px] font-medium text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:ring-2 focus:ring-blue-50" />
            </label>
            <label className="relative">
              <span className="sr-only">Filter competitor</span>
              <select value={selectedCompany} onChange={(event) => setSelectedCompany(event.target.value)} className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 pr-8 text-[10px] font-semibold text-slate-600 outline-none focus:border-blue-300">
                <option value="all">All competitors</option>
                {initialData.competitors.map((company) => <option key={company.id} value={company.slug}>{company.name}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </label>
            <label className="relative">
              <span className="sr-only">Filter category</span>
              <select value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)} className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 pr-8 text-[10px] font-semibold text-slate-600 outline-none focus:border-blue-300">
                <option value="all">All categories</option>
                {categories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </label>
            <label className="relative">
              <span className="sr-only">Filter date range</span>
              <select value={selectedPeriod} onChange={(event) => setSelectedPeriod(event.target.value as Period)} className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 pr-8 text-[10px] font-semibold text-slate-600 outline-none focus:border-blue-300">
                <option value="all">All time</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
                <option value="365">Last 12 months</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </label>
            <button type="button" onClick={clearFilters} disabled={!activeFilters} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-[9px] font-extrabold text-slate-500 transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"><Filter className="h-3 w-3" /> Clear</button>
          </div>

          <div className="p-3 sm:p-5">
            {view === "recent" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div><h3 className="text-[14px] font-extrabold text-slate-900">Recent developments</h3><p className="mt-1 text-[9px] text-slate-500">Latest available records across the selected pillar, newest first.</p></div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[8px] font-bold text-slate-500">{recentRecords.length} shown · {filteredRecords.length} matched</span>
                </div>
                {recentRecords.length ? <div className="grid gap-3 xl:grid-cols-2">{recentRecords.map((record) => <RecordCard key={record.sourceTable + record.id} record={record} accent={accent.chip} />)}</div> : <EmptyState title="No recent records match these filters" detail="Clear a filter or switch to All records to inspect the complete stored history." />}
                <div className="flex justify-center"><button type="button" onClick={() => setView("all")} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[9px] font-extrabold text-slate-600 transition hover:border-blue-200 hover:text-blue-700">View all {filteredRecords.length.toLocaleString()} records <ArrowUpRight className="h-3 w-3" /></button></div>
              </div>
            )}

            {view === "all" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div><h3 className="text-[14px] font-extrabold text-slate-900">All {pillar.shortName} records</h3><p className="mt-1 text-[9px] text-slate-500">Search, filter and open the source context for each record.</p></div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[8px] font-bold text-slate-500">{filteredRecords.length.toLocaleString()} matching records</span>
                </div>
                {allRecords.length ? <div className="grid gap-3 xl:grid-cols-2">{allRecords.map((record) => <RecordCard key={record.sourceTable + record.id} record={record} accent={accent.chip} />)}</div> : <EmptyState title="No records found" detail="Try a broader search or remove one of the active filters." />}
                {visibleCount < filteredRecords.length && <div className="flex justify-center"><button type="button" onClick={() => setVisibleCount((value) => value + 24)} className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-[9px] font-extrabold text-slate-600 transition hover:border-blue-200 hover:text-blue-700">Load more records</button></div>}
              </div>
            )}

            {view === "analysis" && <AnalysisPanel records={filteredRecords} coverageNote={initialData.coverageNote} pillarName={pillar.name} />}
          </div>
        </section>

        <footer className="flex flex-wrap items-start justify-between gap-3 px-1 pb-2 text-[8px] leading-relaxed text-slate-400">
          <p className="max-w-4xl">{initialData.coverageNote}</p>
          <p className="shrink-0">Source-linked Lifestyle intelligence · {formatDate(initialData.generatedAt)}</p>
        </footer>
      </div>
    </div>
  );
}
