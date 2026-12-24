"use client";

import { useMemo, useState, type ComponentType } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Download,
  ExternalLink,
  FileText,
  Filter,
  Globe2,
  Layers3,
  Search,
  ShieldAlert,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import type { IntelligenceSignal } from "@/lib/types";
import type { FilterState } from "@/lib/types";
import { normalizeSearchText, parseSignalDate } from "@/lib/intelligence/normalization";
import CompanyLogo from "@/components/ui/CompanyLogo";

export type SnapshotView = "moves" | "opportunities" | "risks";

type Competitor = {
  id: string;
  slug: string;
  name: string;
  domain?: string | null;
  logoUrl?: string | null;
  isPrimary: boolean;
  isTracked: boolean;
};

type Props = {
  view: SnapshotView;
  intelligence: IntelligenceSignal[];
  competitors: Competitor[];
  dateBasis: "detected" | "event";
  filters: FilterState;
  trackedCompetitorCount: number;
  onBack: () => void;
  onOpenExplorer: () => void;
  onSelectCompetitor: (name: string, signalType?: string) => void;
  onSelectSignal: (type: string) => void;
};

const PAGE_CONFIG = {
  moves: {
    title: "New Developments",
    eyebrow: "Competitor Moves",
    subtitle: "Strategic moves, launches, partnerships and market activity across tracked competitors.",
    accent: "#2457B8",
    soft: "#EEF4FF",
    icon: BriefcaseBusiness,
    primaryLabel: "Developments",
    emptyTitle: "No competitor moves in this view",
    emptyBody: "Broaden the selected date range or clear a dashboard filter to see more developments.",
    related: [
      { label: "M&A Intelligence", href: "/pillars/ma-intelligence", detail: "Acquisitions, divestments and ownership changes" },
      { label: "Commercial Intelligence", href: "/pillars/commercial-intelligence", detail: "Contracts, partnerships and routes to market" },
      { label: "Technology Intelligence", href: "/pillars/technology-intelligence", detail: "New services, products and innovation" },
    ],
  },
  opportunities: {
    title: "Key Updates",
    eyebrow: "Opportunity Signals",
    subtitle: "Growth, demand, partnerships and commercial wins worth exploring across tracked markets.",
    accent: "#079B79",
    soft: "#E9F8F3",
    icon: Target,
    primaryLabel: "Opportunities",
    emptyTitle: "No opportunity signals in this view",
    emptyBody: "Try a wider date range or remove a dashboard filter to reveal more commercial signals.",
    related: [
      { label: "Commercial Intelligence", href: "/pillars/commercial-intelligence", detail: "Contracts, partnerships and routes to market" },
      { label: "Business Insights", href: "/pillars/business-insights", detail: "Company developments and strategic context" },
      { label: "Market & Competitive", href: "/pillars/market-competitive", detail: "Market shifts and competitive positioning" },
    ],
  },
  risks: {
    title: "Executive Actions",
    eyebrow: "Strategic Risks",
    subtitle: "A leadership review of regulatory, compliance, operational and legal signals requiring attention.",
    accent: "#D65B16",
    soft: "#FFF2E9",
    icon: ShieldAlert,
    primaryLabel: "Risk records",
    emptyTitle: "No strategic risk records in this view",
    emptyBody: "Broaden the date range or clear a dashboard filter to inspect more risk-related developments.",
    related: [
      { label: "Threat & Predictive AI", href: "/pillars/threat-predictive-ai", detail: "Emerging risks and forward-looking signals" },
      { label: "Corporate Intelligence", href: "/pillars/corporate-intelligence", detail: "Corporate structure and leadership context" },
      { label: "Governance Intelligence", href: "/pillars/governance-intelligence", detail: "Board oversight, leadership and governance" },
    ],
  },
} satisfies Record<SnapshotView, {
  title: string;
  eyebrow: string;
  subtitle: string;
  accent: string;
  soft: string;
  icon: ComponentType<{ className?: string }>;
  primaryLabel: string;
  emptyTitle: string;
  emptyBody: string;
  related: Array<{ label: string; href: string; detail: string }>;
}>;

function searchableText(signal: IntelligenceSignal) {
  return normalizeSearchText([
    signal.type,
    signal.category,
    signal.pillar,
    signal.title,
    signal.summary,
    signal.implication,
    signal.whyItMatters,
  ].filter(Boolean).join(" "));
}

function matchesView(signal: IntelligenceSignal, view: SnapshotView) {
  const value = searchableText(signal);
  if (view === "moves") {
    return /acquisition|acquire|merger|m\s*&\s*a|expansion|expand|launch|partnership|new facility|capacity|contract|investment|market entry|new service|product launch|leadership appointment/.test(value);
  }
  if (view === "opportunities") {
    return /opportunit|partnership|expansion|growth|market entry|new service|capacity|demand|investment|contract win|new product/.test(value);
  }
  return /risk|threat|regulat|compliance|lawsuit|penalty|investigation|sanction|pricing pressure|disruption|recall|cyber|security|litigation|fine|exposure/.test(value);
}

function categoryFor(signal: IntelligenceSignal, view: SnapshotView) {
  const value = searchableText(signal);
  if (view === "moves") {
    if (/acquisition|acquire|merger|m\s*&\s*a/.test(value)) return "M&A";
    if (/partnership|alliance|joint venture/.test(value)) return "Partnerships";
    if (/expansion|expand|new facility|capacity|market entry/.test(value)) return "Expansion";
    if (/launch|new product|new service/.test(value)) return "Launches";
    return "Other";
  }
  if (view === "opportunities") {
    if (/growth|expand|expansion|capacity/.test(value)) return "Growth";
    if (/demand|market entry|market opportunity/.test(value)) return "Demand";
    if (/partnership|alliance|joint venture/.test(value)) return "Partnerships";
    if (/award|contract win|won contract|secured contract|win/.test(value)) return "Wins";
    return "Other";
  }
  if (/regulat|policy|legislation|government/.test(value)) return "Regulatory";
  if (/compliance|audit|standard|certification/.test(value)) return "Compliance";
  if (/lawsuit|litigation|fine|penalty|court|legal/.test(value)) return "Legal";
  if (/operational|disruption|recall|cyber|security|safety/.test(value)) return "Operational";
  return "Other";
}

function signalDate(signal: IntelligenceSignal, dateBasis: "detected" | "event") {
  return parseSignalDate(
    dateBasis === "detected"
      ? signal.detectedAt ?? signal.date
      : signal.source?.publishedAt ?? signal.date
  );
}

function formatDate(signal: IntelligenceSignal, dateBasis: "detected" | "event") {
  const date = signalDate(signal, dateBasis);
  return date
    ? date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    : signal.date || "Date unavailable";
}

function relevanceScore(signal: IntelligenceSignal) {
  return (signal.whyItMatters?.trim() ? 4 : 0) +
    (signal.implication?.trim() ? 3 : 0) +
    Math.min(signal.evidence?.length ?? 0, 3) * 2 +
    (signal.source?.url ? 1 : 0);
}

function pillarHref(pillar: string, view: SnapshotView) {
  const value = normalizeSearchText(pillar);
  if (value.includes("financial")) return "/pillars/financial-intelligence";
  if (value.includes("ma") || value.includes("acquisition")) return "/pillars/ma-intelligence";
  if (value.includes("governance") || value.includes("leadership")) return "/pillars/governance-intelligence";
  if (value.includes("commercial") || value.includes("contract")) return "/pillars/commercial-intelligence";
  if (value.includes("digital") || value.includes("social")) return "/pillars/digital-social-intelligence";
  if (value.includes("client") || value.includes("customer")) return "/pillars/business-clients-intelligence";
  if (value.includes("technology") || value.includes("product")) return "/pillars/technology-intelligence";
  if (value.includes("market") || value.includes("competitive")) return "/pillars/market-competitive";
  if (value.includes("risk") || value.includes("threat") || value.includes("regulat")) return "/pillars/threat-predictive-ai";
  return view === "moves"
    ? "/pillars/ma-intelligence"
    : view === "opportunities"
      ? "/pillars/commercial-intelligence"
      : "/pillars/threat-predictive-ai";
}

function TrendChart({ values, accent }: { values: Array<{ label: string; count: number }>; accent: string }) {
  const max = Math.max(1, ...values.map((point) => point.count));
  const points = values.map((point, index) => ({
    x: 26 + (index * 500) / Math.max(values.length - 1, 1),
    y: 124 - (point.count / max) * 98,
  }));
  const path = points.map((point, index) => (index === 0 ? "M " : "L ") + point.x + " " + point.y).join(" ");
  const area = path + " L 526 132 L 26 132 Z";

  return (
    <div className="min-w-0">
      <svg viewBox="0 0 560 164" role="img" aria-label="Recent activity trend" className="h-[190px] w-full overflow-visible">
        {[24, 58, 92, 126].map((y) => (
          <line key={y} x1="26" x2="526" y1={y} y2={y} stroke="#E6EBF2" strokeWidth="1" />
        ))}
        <path d={area} fill={accent} opacity=".10" />
        <path d={path} fill="none" stroke={accent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((point, index) => (
          <g key={values[index].label}>
            <circle cx={point.x} cy={point.y} r="4" fill={accent} stroke="white" strokeWidth="2" />
            <text x={point.x} y="151" textAnchor="middle" fill="#8490A2" fontSize="9">{values[index].label}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function BreakdownDonut({ counts, accent }: { counts: Array<[string, number]>; accent: string }) {
  const palette = [accent, "#68A4E8", "#9A8BE8", "#67C7B0", "#E6B66E", "#AAB4C4"];
  const total = counts.reduce((sum, item) => sum + item[1], 0);
  let cursor = 0;
  const stops = counts.map((item, index) => {
    const start = cursor;
    cursor += total ? (item[1] / total) * 100 : 0;
    return (palette[index % palette.length] + " " + start + "% " + cursor + "%");
  });
  const background = total
    ? "conic-gradient(" + stops.join(", ") + ")"
    : "conic-gradient(#E7ECF3 0% 100%)";

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative flex h-[138px] w-[138px] shrink-0 items-center justify-center rounded-full" style={{ background }}>
        <div className="flex h-[88px] w-[88px] flex-col items-center justify-center rounded-full bg-white shadow-inner">
          <span className="text-[24px] font-black tracking-tight text-slate-900 tabular-nums">{total}</span>
          <span className="text-[9px] font-bold text-slate-500">Records</span>
        </div>
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        {counts.length ? counts.map(([label, count], index) => (
          <div key={label} className="flex items-center justify-between gap-3 text-[10px]">
            <span className="flex min-w-0 items-center gap-2 font-semibold text-slate-600">
              <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: palette[index % palette.length] }} />
              <span className="truncate">{label}</span>
            </span>
            <span className="shrink-0 font-black tabular-nums text-slate-800">{count} <span className="font-medium text-slate-400">({total ? Math.round((count / total) * 100) : 0}%)</span></span>
          </div>
        )) : <p className="text-[10px] text-slate-400">No categories available for this selection.</p>}
      </div>
    </div>
  );
}

export default function SnapshotDetailWorkspace({
  view,
  intelligence,
  competitors,
  dateBasis,
  filters,
  trackedCompetitorCount,
  onBack,
  onOpenExplorer,
  onSelectCompetitor,
  onSelectSignal,
}: Props) {
  const config = PAGE_CONFIG[view];
  const Icon = config.icon;
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortBy, setSortBy] = useState<"recent" | "relevant">("recent");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const pageSignals = useMemo(() => {
    return intelligence
      .filter((signal) => matchesView(signal, view))
      .sort((a, b) => (signalDate(b, dateBasis)?.getTime() ?? 0) - (signalDate(a, dateBasis)?.getTime() ?? 0));
  }, [intelligence, view, dateBasis]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    pageSignals.forEach((signal) => {
      const category = categoryFor(signal, view);
      counts.set(category, (counts.get(category) ?? 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [pageSignals, view]);

  const filteredSignals = useMemo(() => {
    const query = normalizeSearchText(search);
    const result = pageSignals.filter((signal) => {
      if (categoryFilter !== "All" && categoryFor(signal, view) !== categoryFilter) return false;
      if (!query) return true;
      return normalizeSearchText([
        signal.company.name,
        signal.title,
        signal.summary,
        signal.type,
        signal.category,
        signal.pillar,
        signal.geography,
        signal.source?.name,
      ].filter(Boolean).join(" ")).includes(query);
    });
    return result.sort((a, b) => sortBy === "recent"
      ? (signalDate(b, dateBasis)?.getTime() ?? 0) - (signalDate(a, dateBasis)?.getTime() ?? 0)
      : relevanceScore(b) - relevanceScore(a));
  }, [pageSignals, categoryFilter, search, view, sortBy, dateBasis]);

  const companyCounts = useMemo(() => {
    const counts = new Map<string, { count: number; slug: string }>();
    pageSignals.forEach((signal) => {
      const current = counts.get(signal.company.name) ?? { count: 0, slug: signal.company.slug };
      current.count += 1;
      counts.set(signal.company.name, current);
    });
    return [...counts.entries()]
      .map(([name, value]) => ({ name, ...value }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [pageSignals]);

  const marketCount = new Set(pageSignals.map((signal) => signal.geography?.trim()).filter(Boolean)).size;
  const sourceCount = new Set(pageSignals.map((signal) => signal.source?.name?.trim()).filter(Boolean)).size;
  const evidenceCount = pageSignals.filter((signal) => (signal.evidence?.length ?? 0) > 0).length;

  const trend = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Array.from({ length: 7 }, (_, index) => {
      const day = new Date(today);
      day.setDate(today.getDate() - (6 - index));
      const key = day.toDateString();
      const count = pageSignals.filter((signal) => signalDate(signal, dateBasis)?.toDateString() === key).length;
      return {
        label: day.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
        count,
      };
    });
  }, [pageSignals, dateBasis]);

  const filteredPageCount = Math.max(1, Math.ceil(filteredSignals.length / pageSize));
  const safePage = Math.min(page, filteredPageCount);
  const visibleSignals = filteredSignals.slice((safePage - 1) * pageSize, safePage * pageSize);

  const summaryMetrics = view === "moves"
    ? [
        { label: "New developments", value: pageSignals.length, icon: Activity },
        { label: "Companies moving", value: companyCounts.length, icon: Building2 },
        { label: "Markets involved", value: marketCount, icon: Globe2 },
        { label: "Sources represented", value: sourceCount, icon: FileText },
      ]
    : view === "opportunities"
      ? [
          { label: "Opportunity signals", value: pageSignals.length, icon: Target },
          { label: "Growth themes", value: categoryCounts.find(([name]) => name === "Growth")?.[1] ?? 0, icon: TrendingUp },
          { label: "Commercial partners", value: categoryCounts.find(([name]) => name === "Partnerships")?.[1] ?? 0, icon: Users },
          { label: "Markets represented", value: marketCount, icon: Globe2 },
        ]
      : [
          { label: "Risk records", value: pageSignals.length, icon: ShieldAlert },
          { label: "Regulatory signals", value: categoryCounts.find(([name]) => name === "Regulatory")?.[1] ?? 0, icon: FileText },
          { label: "Companies affected", value: companyCounts.length, icon: Building2 },
          { label: "Evidence-linked", value: evidenceCount, icon: Filter },
        ];

  const tabs = [["All", pageSignals.length] as [string, number], ...categoryCounts] as Array<[string, number]>;
  const maxCompanyCount = Math.max(1, ...companyCounts.map((item) => item.count));

  const exportCsv = () => {
    const header = ["Date", "Company", "Category", "Type", "Development", "Market", "Source", "Source URL"];
    const rows = filteredSignals.map((signal) => [
      formatDate(signal, dateBasis),
      signal.company.name,
      categoryFor(signal, view),
      signal.type,
      signal.title,
      signal.geography ?? "",
      signal.source?.name ?? "",
      signal.source?.url ?? "",
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((value) => '"' + String(value ?? "").replace(/"/g, '""') + '"').join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "rivalmap-" + view + "-" + new Date().toISOString().slice(0, 10) + ".csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="min-h-full bg-[#F7F9FC] px-3 py-4 sm:px-5 lg:px-7">
      <div className="mx-auto max-w-[1760px] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold text-slate-400">
            <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-slate-600 transition hover:bg-white hover:text-slate-950">
              <ArrowLeft className="h-3.5 w-3.5" /> Executive Snapshot
            </button>
            <span>/</span>
            <span className="font-extrabold text-slate-800">{config.eyebrow}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[9px] font-bold text-slate-500">
              <CalendarDays className="h-3 w-3" /> {filters.time || "Current dashboard range"}
            </span>
            <button type="button" onClick={exportCsv} disabled={!filteredSignals.length} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[9px] font-extrabold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
              <Download className="h-3 w-3" /> Export CSV
            </button>
          </div>
        </div>

        <header className="flex flex-col gap-4 rounded-[20px] border border-slate-200 bg-white px-4 py-4 shadow-[0_5px_24px_rgba(15,23,42,.04)] sm:px-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.18em]" style={{ color: config.accent }}>
              <span className="h-1.5 w-5 rounded-full" style={{ background: config.accent }} />
              {config.eyebrow}
            </p>
            <h1 className="mt-1.5 text-[clamp(24px,2.4vw,34px)] font-black leading-tight tracking-[-0.045em] text-slate-950">{config.title}</h1>
            <p className="mt-1 max-w-3xl text-[11px] leading-relaxed text-slate-500">{config.subtitle}</p>
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-extrabold" style={{ color: config.accent, background: config.soft }}>
              <Users className="h-3 w-3" /> {trackedCompetitorCount} tracked competitors · {marketCount} markets in this view
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:min-w-[520px]">
            {summaryMetrics.map((metric) => {
              const MetricIcon = metric.icon;
              return (
                <div key={metric.label} className="min-w-0 rounded-xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 px-3 py-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg" style={{ color: config.accent, background: config.soft }}>
                    <MetricIcon className="h-3.5 w-3.5" />
                  </span>
                  <p className="mt-2 text-[21px] font-black leading-none tracking-tight text-slate-950 tabular-nums">{metric.value.toLocaleString()}</p>
                  <p className="mt-1 text-[8px] font-bold leading-snug text-slate-500">{metric.label}</p>
                </div>
              );
            })}
          </div>
        </header>

        <div className="grid gap-3 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,.9fr)]">
          <section className="min-w-0 rounded-[18px] border border-slate-200 bg-white p-4 shadow-[0_5px_24px_rgba(15,23,42,.035)] sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-[14px] font-extrabold tracking-tight text-slate-900">{view === "moves" ? "Development Trend" : view === "opportunities" ? "Opportunity Trend" : "Risk Activity Trend"}</h2>
                <p className="mt-1 text-[9px] text-slate-400">Records by selected date basis · last 7 days</p>
              </div>
              <span className="rounded-lg px-2.5 py-1.5 text-[9px] font-extrabold" style={{ color: config.accent, background: config.soft }}>{pageSignals.length.toLocaleString()} matching records</span>
            </div>
            <div className="mt-3">
              <TrendChart values={trend} accent={config.accent} />
            </div>
          </section>

          <section className="min-w-0 rounded-[18px] border border-slate-200 bg-white p-4 shadow-[0_5px_24px_rgba(15,23,42,.035)] sm:p-5">
            <div className="mb-4">
              <h2 className="text-[14px] font-extrabold tracking-tight text-slate-900">{view === "moves" ? "By Development Type" : view === "opportunities" ? "By Opportunity Theme" : "By Risk Category"}</h2>
              <p className="mt-1 text-[9px] text-slate-400">Grouped from existing record labels and content</p>
            </div>
            <BreakdownDonut counts={categoryCounts} accent={config.accent} />
          </section>
        </div>

        <div className="grid gap-3 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,.9fr)]">
          <section className="min-w-0 overflow-hidden rounded-[18px] border border-slate-200 bg-white shadow-[0_5px_24px_rgba(15,23,42,.035)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
              <div>
                <h2 className="text-[14px] font-extrabold tracking-tight text-slate-900">{view === "moves" ? "Recent Competitor Moves" : view === "opportunities" ? "Notable Updates" : "Strategic Risk Register"}</h2>
                <p className="mt-1 text-[9px] text-slate-400">{filteredSignals.length.toLocaleString()} records match the current page filters</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="relative block">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                  <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search records..." className="h-8 w-[170px] rounded-lg border border-slate-200 bg-white pl-8 pr-2 text-[9px] font-semibold text-slate-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-50" />
                </label>
                <select value={sortBy} onChange={(event) => setSortBy(event.target.value as "recent" | "relevant")} aria-label="Sort records" className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-[9px] font-bold text-slate-600 outline-none focus:border-blue-300">
                  <option value="recent">Most recent</option>
                  <option value="relevant">Most evidence</option>
                </select>
              </div>
            </div>
            <div className="flex gap-1 overflow-x-auto border-b border-slate-100 px-3 py-2">
              {tabs.map(([label, count]) => (
                <button key={label} type="button" onClick={() => { setCategoryFilter(label); setPage(1); }} aria-pressed={categoryFilter === label} className="shrink-0 rounded-lg px-3 py-2 text-[9px] font-extrabold transition" style={categoryFilter === label ? { color: "white", background: config.accent } : { color: "#64748B", background: "transparent" }}>
                  {label} <span className="ml-1 opacity-70">({count})</span>
                </button>
              ))}
            </div>
            {visibleSignals.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] border-collapse text-left">
                  <thead>
                    <tr className="bg-slate-50 text-[8px] font-black uppercase tracking-[0.1em] text-slate-400">
                      <th className="px-4 py-3">Date</th>
                      <th className="px-3 py-3">Company</th>
                      <th className="px-3 py-3">{view === "moves" ? "Move type" : view === "opportunities" ? "Signal" : "Risk area"}</th>
                      <th className="px-3 py-3">{view === "moves" ? "Development" : view === "opportunities" ? "Opportunity" : "Risk development"}</th>
                      <th className="px-3 py-3">Market</th>
                      <th className="px-3 py-3">Evidence</th>
                      <th className="px-3 py-3">Links</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleSignals.map((signal) => {
                      const company = competitors.find((item) => item.slug === signal.company.slug);
                      const category = categoryFor(signal, view);
                      const evidenceText = (signal.evidence?.length ?? 0) > 0
                        ? signal.evidence?.length + " linked"
                        : signal.source?.url ? "Source linked" : "Record only";
                      return (
                        <tr key={signal.id} className="border-t border-slate-100 align-middle transition hover:bg-slate-50/70">
                          <td className="whitespace-nowrap px-4 py-3 text-[9px] font-semibold text-slate-500">{formatDate(signal, dateBasis)}</td>
                          <td className="px-3 py-3">
                            <Link href={"/competitors/" + encodeURIComponent(signal.company.slug)} className="flex min-w-[142px] items-center gap-2.5 hover:text-blue-700">
                              <CompanyLogo name={signal.company.name} companyId={company?.id} domain={company?.domain} logoUrl={company?.logoUrl} size={28} compact />
                              <span className="text-[10px] font-extrabold text-slate-800">{signal.company.name}</span>
                            </Link>
                          </td>
                          <td className="px-3 py-3">
                            <span className="inline-flex max-w-[130px] rounded-md px-2 py-1 text-[8px] font-extrabold" style={{ color: config.accent, background: config.soft }}>{category}</span>
                          </td>
                          <td className="max-w-[390px] px-3 py-3">
                            <button type="button" onClick={() => { onSelectCompetitor(signal.company.name, signal.type); onOpenExplorer(); }} className="block max-w-full text-left">
                              <span className="line-clamp-2 text-[10px] font-extrabold leading-snug text-slate-800 hover:text-blue-700">{signal.title}</span>
                              <span className="mt-1 line-clamp-2 block text-[9px] leading-relaxed text-slate-500">{signal.summary || signal.whyItMatters || "Open the linked company record for additional context."}</span>
                            </button>
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-[9px] font-semibold text-slate-600">{signal.geography || "Not specified"}</td>
                          <td className="whitespace-nowrap px-3 py-3 text-[9px] font-semibold text-slate-500">{evidenceText}</td>
                          <td className="whitespace-nowrap px-3 py-3">
                            <div className="flex items-center gap-2">
                              <Link href={pillarHref(signal.pillar, view)} className="text-[8px] font-extrabold text-blue-700 hover:underline">Pillar</Link>
                              {signal.source?.url && <a href={signal.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[8px] font-extrabold text-slate-500 hover:text-slate-900">Source <ExternalLink className="h-2.5 w-2.5" /></a>}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="px-5 py-12 text-center">
                <Icon className="mx-auto h-7 w-7" style={{ color: config.accent }} />
                <h3 className="mt-3 text-[12px] font-extrabold text-slate-900">{config.emptyTitle}</h3>
                <p className="mx-auto mt-1 max-w-md text-[10px] leading-relaxed text-slate-500">{config.emptyBody}</p>
                {(search || categoryFilter !== "All") && <button type="button" onClick={() => { setSearch(""); setCategoryFilter("All"); setPage(1); }} className="mt-3 text-[10px] font-extrabold text-blue-700 hover:underline">Clear page filters</button>}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:px-5">
              <p className="text-[9px] font-semibold text-slate-500">
                {filteredSignals.length ? "Showing " + ((safePage - 1) * pageSize + 1) + "–" + Math.min(safePage * pageSize, filteredSignals.length) + " of " + filteredSignals.length : "No records to show"}
              </p>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={safePage <= 1} className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 disabled:opacity-30"><ArrowLeft className="h-3 w-3" /></button>
                <span className="px-2 text-[9px] font-black tabular-nums text-slate-700">{safePage} / {filteredPageCount}</span>
                <button type="button" onClick={() => setPage((value) => Math.min(filteredPageCount, value + 1))} disabled={safePage >= filteredPageCount} className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 disabled:opacity-30"><ArrowRight className="h-3 w-3" /></button>
              </div>
            </div>
          </section>

          <aside className="space-y-3">
            <section className="rounded-[18px] border border-slate-200 bg-white p-4 shadow-[0_5px_24px_rgba(15,23,42,.035)] sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[13px] font-extrabold text-slate-900">{view === "moves" ? "Top Companies by Moves" : view === "opportunities" ? "Companies by Opportunity" : "Risk Concentration"}</h2>
                  <p className="mt-1 text-[9px] text-slate-400">Based on records in the active view</p>
                </div>
                <BarChart3 className="h-4 w-4" style={{ color: config.accent }} />
              </div>
              <div className="mt-4 space-y-3">
                {companyCounts.length ? companyCounts.map((company) => (
                  <div key={company.slug}>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <Link href={"/competitors/" + encodeURIComponent(company.slug)} className="truncate text-[9px] font-extrabold text-slate-700 hover:text-blue-700">{company.name}</Link>
                      <span className="text-[9px] font-black tabular-nums text-slate-600">{company.count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full" style={{ width: (company.count / maxCompanyCount * 100) + "%", background: config.accent }} />
                    </div>
                  </div>
                )) : <p className="text-[10px] text-slate-400">Company coverage appears when matching records are available.</p>}
              </div>
            </section>

            <section className="rounded-[18px] border border-slate-200 bg-white p-4 shadow-[0_5px_24px_rgba(15,23,42,.035)] sm:p-5">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl" style={{ color: config.accent, background: config.soft }}>
                  <Layers3 className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-[13px] font-extrabold text-slate-900">Related pages</h2>
                  <p className="text-[9px] text-slate-400">Continue into existing RivalMap workspaces</p>
                </div>
              </div>
              <div className="mt-3 divide-y divide-slate-100">
                {config.related.map((item) => (
                  <Link key={item.href} href={item.href} className="group flex items-start justify-between gap-3 py-3">
                    <span className="min-w-0">
                      <span className="block text-[10px] font-extrabold text-slate-800 group-hover:text-blue-700">{item.label}</span>
                      <span className="mt-0.5 block text-[8px] leading-relaxed text-slate-500">{item.detail}</span>
                    </span>
                    <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-700" />
                  </Link>
                ))}
              </div>
            </section>

            <section className="rounded-[18px] border p-4 shadow-[0_5px_24px_rgba(15,23,42,.025)] sm:p-5" style={{ borderColor: config.accent + "35", background: "linear-gradient(135deg, " + config.soft + ", white)" }}>
              <div className="flex items-center gap-2">
                <Icon className="h-4 w-4" style={{ color: config.accent }} />
                <h2 className="text-[12px] font-extrabold text-slate-900">{view === "risks" ? "Leadership review" : view === "opportunities" ? "Opportunity context" : "Movement context"}</h2>
              </div>
              <p className="mt-2 text-[10px] leading-[1.7] text-slate-600">
                {view === "risks"
                  ? "This page surfaces records matched to risk-related labels and wording. Treat them as evidence for review, not an automated risk score or a verified action plan."
                  : view === "opportunities"
                    ? "Opportunity groups are derived from the stored signal text and categories. They indicate areas to investigate, not confirmed revenue or probability scores."
                    : "Movement groups are derived from stored signal labels and descriptions. Review the company and source record before treating a development as confirmed strategy."}
              </p>
              <button type="button" onClick={onOpenExplorer} className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[9px] font-extrabold text-white transition hover:opacity-90" style={{ background: config.accent }}>
                Open in Intelligence Explorer <ArrowUpRight className="h-3 w-3" />
              </button>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
