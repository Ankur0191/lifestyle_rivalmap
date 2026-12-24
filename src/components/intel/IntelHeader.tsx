"use client";

import { useState, useRef, useEffect } from "react";
import { ArrowUpRight, Search, Save, Download, TrendingUp, Users, Layers, X, Globe2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { TIME_FILTERS } from "@/lib/constants";
import dynamic from "next/dynamic";
import type { FilterState, IntelligenceSignal } from "@/lib/types";
import { MOCK_INTELLIGENCE } from "@/data/mockIntelligence";
import { MOCK_COMPETITORS } from "@/data/mockCompetitors";
import type { PulseCompetitor } from "./CompetitivePulse";
import { normalizeThemeName } from "@/lib/intelligence/normalization";
import IntelFilters from "@/components/intel/IntelFilters";

const CompetitivePulse = dynamic(
  () => import("@/components/intel/CompetitivePulse"),
  { ssr: false }
);

const DEFAULT_HEADER_COMPETITORS: PulseCompetitor[] = MOCK_COMPETITORS.map((competitor) => ({
  id: competitor.id,
  slug: competitor.slug,
  name: competitor.name,
  domain: competitor.domain ?? null,
  logoUrl: (competitor as typeof competitor & { logoUrl?: string; logo_url?: string }).logoUrl ??
    (competitor as typeof competitor & { logo_url?: string }).logo_url ?? null,
  description: competitor.description ?? null,
  revenue: competitor.revenue ?? null,
  employees: competitor.employees ?? null,
  growth: competitor.growth ?? null,
  coreBusiness: competitor.coreBusiness ?? [],
  keyMarkets: competitor.keyMarkets ?? [],
  isPrimary: Boolean(competitor.isPrimary),
  isTracked: Boolean(competitor.isTracked),
}));

export default function IntelHeader({
  onCollapseAll,
  onExpandAll,
  timeFilter,
  setTimeFilter,
  title = "Executive Intelligence",
  subtitle = "The latest developments across Aspire Lifestyles and its competitive landscape.",
  intelligence = MOCK_INTELLIGENCE,
  competitors = DEFAULT_HEADER_COMPETITORS,
  trackedCompetitorCount,
  totalSignalCount,
  loading = false,
  customStartDate = "",
  customEndDate = "",
  onCustomStartDateChange,
  onCustomEndDateChange,
  onMetricClick,
  onSelectCompetitor,
  onSelectSignal,
  filters,
  onRestoreFilters,
}: {
  onCollapseAll?: () => void;
  onExpandAll?: () => void;
  timeFilter?: string;
  setTimeFilter?: (t: string) => void;
  title?: string;
  subtitle?: string;
  intelligence?: IntelligenceSignal[];
  competitors?: PulseCompetitor[];
  trackedCompetitorCount?: number;
  totalSignalCount?: number;
  loading?: boolean;
  customStartDate?: string;
  customEndDate?: string;
  onCustomStartDateChange?: (value: string) => void;
  onCustomEndDateChange?: (value: string) => void;
  onMetricClick?: (metric: "signals" | "competitors" | "themes") => void;
  onSelectCompetitor?: (name: string, signalType?: string) => void;
  onSelectSignal?: (type: string) => void;
  filters?: FilterState;
  onRestoreFilters?: (filters: FilterState) => void;
}) {
  const [activeTimeFilter, setActiveTimeFilter] = useState(timeFilter || "Last 90 Days");
  const currentFilter = timeFilter || activeTimeFilter;
  const setFilter = setTimeFilter || setActiveTimeFilter;
  const [savedViewMessage, setSavedViewMessage] = useState("");
  const [hasSavedView, setHasSavedView] = useState(false);

  useEffect(() => {
    try {
      setHasSavedView(Boolean(localStorage.getItem("rivalmap.intel.savedView")));
    } catch {
      setHasSavedView(false);
    }
  }, []);

  const loadSavedView = () => {
    try {
      const raw = localStorage.getItem("rivalmap.intel.savedView");
      if (!raw) {
        setHasSavedView(false);
        setSavedViewMessage("No saved view found in this browser");
        return;
      }
      const saved = JSON.parse(raw) as {
        timeFilter?: string;
        customStartDate?: string;
        customEndDate?: string;
        filters?: FilterState;
      };
      if (saved.timeFilter) setFilter(saved.timeFilter);
      onCustomStartDateChange?.(saved.customStartDate ?? "");
      onCustomEndDateChange?.(saved.customEndDate ?? "");
      if (saved.filters) onRestoreFilters?.(saved.filters);
      setSavedViewMessage("Saved view loaded in this browser");
    } catch {
      setSavedViewMessage("Could not load the saved view");
    }
  };

  // Search state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close search on outside click
  useEffect(() => {
    if (!searchOpen) return;
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
        setSearchQuery("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [searchOpen]);

  useEffect(() => {
    if (searchOpen) setTimeout(() => inputRef.current?.focus(), 50);
  }, [searchOpen]);

  // All hero metrics, search, export, and the visualization share the same
  // normalized dataset as the dashboard below.
  const searchResults = searchQuery.trim().length > 1
    ? intelligence.filter((signal) =>
        [signal.title, signal.company.name, signal.type, signal.category, signal.summary]
          .some((value) => String(value ?? "").toLowerCase().includes(searchQuery.toLowerCase()))
      ).slice(0, 5)
    : [];

  const activeSignals = intelligence.length;
  const competitorsCt = trackedCompetitorCount ?? competitors.filter((competitor) => !competitor.isPrimary && competitor.isTracked).length;
  const keyThemes = new Set(intelligence.map((signal) => normalizeThemeName(signal.category, signal.type))).size;
  const geographyCount = new Set(intelligence.map((signal) => signal.geography?.trim()).filter(Boolean)).size;

  // Export handler
  const handleExport = () => {
    const rows = [
      ["Date", "Company", "Type", "Title"],
      ...intelligence.map(s => [s.date, s.company.name, s.type, s.title]),
    ];
    const csv = rows.map(r => r.map(c => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rivalmap-intel-${currentFilter.replace(/\s+/g, "-").toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const heroMetrics = [
    { value: activeSignals, label: "Active Signals", sublabel: loading ? "loading intelligence" : "matching items", color: "#8B5CF6", bg: "from-blue-50 to-white", border: "border-blue-100", icon: TrendingUp, action: "signals" as const },
    { value: competitorsCt, label: "Competitors", sublabel: "actively tracked", color: "#0FAD91", bg: "from-emerald-50 to-white", border: "border-emerald-100", icon: Users, action: "competitors" as const },
    { value: keyThemes, label: "Signal Categories", sublabel: "distinct intelligence themes", color: "#22A9D3", bg: "from-sky-50 to-white", border: "border-sky-100", icon: Layers, action: "themes" as const },
    { value: geographyCount, label: "Geographies", sublabel: "markets represented", color: "#E59A2F", bg: "from-amber-50 to-white", border: "border-amber-100", icon: Globe2 },
  ];

  return (
    <div className="flex shrink-0 flex-col bg-white">
      {/* Executive title and at-a-glance metrics */}
      <section className="flex flex-col gap-5 border-b border-slate-100 bg-white px-5 py-5 sm:px-6 xl:flex-row xl:items-center xl:gap-7 xl:px-8">
        <div className="min-w-0 xl:w-[31%] xl:shrink-0">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-[0.16em] text-blue-700">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blue-500" />
            Live intelligence
          </span>
          <h1 className="mt-2.5 font-display text-[27px] font-black leading-[1.04] tracking-[-0.055em] text-slate-950 sm:text-[32px]">
            {title === "Executive Intelligence" ? (
              <>Executive <span className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-500 bg-clip-text text-transparent">Intelligence.</span></>
            ) : title}
          </h1>
          <p className="mt-2 max-w-[430px] text-[11px] leading-relaxed text-slate-500 sm:text-[12px]">
            {subtitle}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <div className="relative" ref={searchRef}>
              <button
                type="button"
                onClick={() => setSearchOpen((value) => !value)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] font-bold transition",
                  searchOpen ? "border-blue-300 bg-blue-50 text-blue-700" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                )}
              >
                <Search className="h-3 w-3" /> Search intelligence
              </button>
              {searchOpen && (
                <div className="absolute left-0 top-full z-50 mt-2 w-[min(340px,calc(100vw-36px))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
                  <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2.5">
                    <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <input
                      ref={inputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Search signals, companies, themes…"
                      className="min-w-0 flex-1 text-[12px] font-medium text-slate-800 outline-none placeholder:text-slate-400"
                    />
                    {searchQuery && <button type="button" onClick={() => setSearchQuery("")} aria-label="Clear search"><X className="h-3.5 w-3.5 text-slate-400" /></button>}
                  </div>
                  {searchResults.length > 0 ? (
                    <div className="divide-y divide-slate-100">
                      {searchResults.map((signal) => (
                        <button
                          type="button"
                          key={signal.id}
                          onClick={() => {
                            onSelectCompetitor?.(signal.company.name, signal.type);
                            setSearchOpen(false);
                            setSearchQuery("");
                          }}
                          className="w-full px-3.5 py-2.5 text-left transition hover:bg-slate-50"
                        >
                          <div className="mb-0.5 flex items-center gap-2">
                            <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[9px] font-black uppercase text-blue-700">{signal.type}</span>
                            <span className="text-[10px] font-semibold text-slate-500">{signal.company.name}</span>
                          </div>
                          <p className="line-clamp-1 text-[11px] font-bold text-slate-800">{signal.title}</p>
                        </button>
                      ))}
                    </div>
                  ) : searchQuery.length > 1 ? (
                    <div className="px-4 py-5 text-center text-[11px] text-slate-400">No matching intelligence found</div>
                  ) : (
                    <div className="px-4 py-3 text-[10px] text-slate-400">Start typing to search across intelligence.</div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.setItem("rivalmap.intel.savedView", JSON.stringify({
                    timeFilter: currentFilter, customStartDate, customEndDate, filters, savedAt: new Date().toISOString(),
                  }));
                  setHasSavedView(true);
                  setSavedViewMessage("View saved in this browser");
                } catch {
                  setSavedViewMessage("This browser blocked local storage");
                }
              }}
              title={savedViewMessage || "Save this dashboard view in this browser"}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <Save className="h-3 w-3" /> {savedViewMessage.startsWith("View saved") ? "Saved" : "Save view"}
            </button>
            {hasSavedView && (
              <button
                type="button"
                onClick={loadSavedView}
                title="Restore the saved dashboard view"
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[10px] font-bold text-blue-700"
              >
                <ArrowUpRight className="h-3 w-3" /> Load view
              </button>
            )}
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[10px] font-extrabold text-white shadow-sm transition hover:bg-blue-700"
            >
              <Download className="h-3 w-3" /> Export
            </button>
          </div>
        </div>

        <div className="grid min-w-0 flex-1 grid-cols-2 gap-2.5 sm:grid-cols-4 xl:gap-3">
          {heroMetrics.map((metric) => {
            const Icon = metric.icon;
            const content = (
              <>
                <span className="flex w-full items-center justify-between">
                  <Icon className="h-4 w-4" style={{ color: metric.color }} strokeWidth={2.4} />
                  <ArrowUpRight className="h-3 w-3 text-slate-300" />
                </span>
                <span className="mt-1 font-display text-[25px] font-black leading-none tracking-[-0.05em] tabular-nums text-slate-950 sm:text-[29px]">{metric.value}</span>
                <span className="mt-1 text-[10px] font-extrabold leading-tight text-slate-800">{metric.label}</span>
                <span className="text-[9px] leading-tight text-slate-400">{metric.sublabel}</span>
              </>
            );
            const className = cn(
              "flex min-h-[104px] flex-col items-start rounded-xl border bg-gradient-to-b p-3 text-left shadow-[0_1px_3px_rgba(15,23,42,0.035)] transition sm:min-h-[116px] sm:p-3.5",
              metric.bg, metric.border,
              metric.action ? "cursor-pointer hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400" : ""
            );
            return metric.action ? (
              <button type="button" key={metric.label} onClick={() => onMetricClick?.(metric.action)} aria-label={"Open " + metric.label + " details"} className={className}>{content}</button>
            ) : (
              <div key={metric.label} className={className}>{content}</div>
            );
          })}
        </div>
      </section>

      {/* Cross-dashboard filters: placed before the intelligence field, not below it. */}
      {filters && onRestoreFilters && (
        <IntelFilters
          filters={filters}
          setFilters={onRestoreFilters}
          resultCount={intelligence.length}
          totalCount={totalSignalCount ?? intelligence.length}
        />
      )}

      {/* Timeframe and section controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-4 py-2 sm:px-6 lg:px-8">
        <div className="inline-flex shrink-0 items-center rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm">
          {TIME_FILTERS.map((filter) => (
            <button
              type="button"
              key={filter}
              onClick={() => setFilter(filter)}
              className={cn(
                "whitespace-nowrap rounded-md px-3 py-1.5 text-[10px] font-extrabold transition sm:text-[11px]",
                currentFilter === filter ? "bg-blue-600 text-white shadow-sm" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              )}
            >
              {filter}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          {(onCollapseAll || onExpandAll) && (
            <>
              <button type="button" onClick={onCollapseAll} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-slate-500 transition hover:bg-slate-50 hover:text-slate-800">Collapse all</button>
              <button type="button" onClick={onExpandAll} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-slate-500 transition hover:bg-slate-50 hover:text-slate-800">Expand all</button>
            </>
          )}
        </div>
      </div>

      {currentFilter === "Custom" && (
        <div className="flex flex-wrap items-end gap-3 border-b border-slate-200 bg-white px-5 py-3 sm:px-6">
          <label className="flex flex-col gap-1 text-[9px] font-extrabold uppercase tracking-wider text-slate-500">
            From
            <input type="date" value={customStartDate} max={customEndDate || undefined} onChange={(event) => onCustomStartDateChange?.(event.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 outline-none focus:border-blue-400" />
          </label>
          <label className="flex flex-col gap-1 text-[9px] font-extrabold uppercase tracking-wider text-slate-500">
            To
            <input type="date" value={customEndDate} min={customStartDate || undefined} max={new Date().toISOString().slice(0, 10)} onChange={(event) => onCustomEndDateChange?.(event.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 outline-none focus:border-blue-400" />
          </label>
          <span className="pb-2 text-[10px] text-slate-400">Choose a custom intelligence window.</span>
        </div>
      )}

      {/* Primary visual workspace: wide atlas plus its always-visible competitor context. */}
      <div className="px-4 pb-5 pt-4 sm:px-5 lg:px-6">
        <CompetitivePulse
          timeFilter={currentFilter}
          intelligence={intelligence}
          competitors={competitors}
          onSelectCompetitor={onSelectCompetitor}
          onSelectSignal={onSelectSignal}
        />
      </div>
    </div>
  );
}
