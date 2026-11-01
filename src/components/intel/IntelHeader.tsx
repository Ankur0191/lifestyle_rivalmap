"use client";

import { useState, useRef, useEffect } from "react";
import { ArrowUpRight, Search, Save, Download, TrendingUp, Users, Layers, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { TIME_FILTERS } from "@/lib/constants";
import dynamic from "next/dynamic";
import type { FilterState, IntelligenceSignal } from "@/lib/types";
import { MOCK_INTELLIGENCE } from "@/data/mockIntelligence";
import { MOCK_COMPETITORS } from "@/data/mockCompetitors";
import type { PulseCompetitor } from "./CompetitivePulse";
import { normalizeThemeName } from "@/lib/intelligence/normalization";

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
  isPrimary: Boolean(competitor.isPrimary),
  isTracked: Boolean(competitor.isTracked),
}));

export default function IntelHeader({
  onCollapseAll,
  onExpandAll,
  timeFilter,
  setTimeFilter,
  title = "Executive Intelligence",
  subtitle = "A global view of competitive moves, service-line shifts and emerging opportunities across concierge, loyalty and premium lifestyle services.",
  intelligence = MOCK_INTELLIGENCE,
  competitors = DEFAULT_HEADER_COMPETITORS,
  trackedCompetitorCount,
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
    { value: activeSignals, label: "Active Signals", sublabel: loading ? "loading intelligence" : "matching items", color: "#A05AFF", bg: "from-[#A05AFF]/10 to-[#A05AFF]/5", border: "border-[#A05AFF]/15", icon: TrendingUp },
    { value: competitorsCt, label: "Competitors", sublabel: "actively tracked", color: "#1BCFB4", bg: "from-[#1BCFB4]/10 to-[#1BCFB4]/5", border: "border-[#1BCFB4]/15", icon: Users },
    { value: keyThemes, label: "Key Themes", sublabel: "signal categories", color: "#4BCBEB", bg: "from-[#4BCBEB]/10 to-[#4BCBEB]/5", border: "border-[#4BCBEB]/15", icon: Layers },
  ];

  return (
    <div className="bg-white border-b border-gray-200/80 shrink-0">

      {/* ── Hero ── */}
      <div className="flex flex-col lg:flex-row">

        {/* ── Left: Info Panel ── */}
        <div className="flex flex-col px-5 lg:px-8 pt-6 pb-5 lg:w-[380px] xl:w-[420px] shrink-0 gap-5">

          {/* Live badge */}
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#A05AFF] bg-[#A05AFF]/8 border border-[#A05AFF]/15 px-2.5 py-1 rounded-full uppercase tracking-wider self-start">
            <span className="w-1.5 h-1.5 rounded-full bg-[#A05AFF] animate-pulse" />
            Aspire Lifestyles · Global Monitoring
          </span>

          {/* Title + action buttons inline */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="font-display text-[32px] font-bold tracking-[-0.045em] text-slate-950 leading-none lg:text-[38px]">
                {title}
              </h1>

              {/* ── Action buttons inline with title ── */}
              <div className="flex items-center gap-1.5 ml-auto">

                {/* Search button + dropdown */}
                <div className="relative" ref={searchRef}>
                  <button
                    onClick={() => setSearchOpen(v => !v)}
                    className={cn(
                      "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold transition-all border",
                      searchOpen
                        ? "bg-[#A05AFF]/10 border-[#A05AFF]/30 text-[#A05AFF]"
                        : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300"
                    )}
                  >
                    <Search className="w-3 h-3" />
                    <span className="hidden sm:inline">Search</span>
                  </button>

                  {/* Search dropdown */}
                  {searchOpen && (
                    <div className="absolute left-0 top-full mt-2 w-[320px] bg-white rounded-xl shadow-xl border border-gray-200 z-50 overflow-hidden">
                      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-gray-100">
                        <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <input
                          ref={inputRef}
                          type="text"
                          value={searchQuery}
                          onChange={e => setSearchQuery(e.target.value)}
                          placeholder="Search signals, companies, themes…"
                          className="flex-1 text-[13px] font-medium outline-none text-gray-800 placeholder-gray-400"
                        />
                        {searchQuery && (
                          <button onClick={() => setSearchQuery("")}>
                            <X className="w-3.5 h-3.5 text-gray-400 hover:text-gray-600" />
                          </button>
                        )}
                      </div>
                      {searchResults.length > 0 ? (
                        <div className="divide-y divide-gray-50">
                          {searchResults.map(r => (
                            <button
                              type="button"
                              key={r.id}
                              onClick={() => {
                                onSelectCompetitor?.(r.company.name, r.type);
                                setSearchOpen(false);
                                setSearchQuery("");
                              }}
                              className="w-full text-left px-4 py-2.5 hover:bg-gray-50 cursor-pointer transition-colors">
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className="text-[11px] font-black text-[#A05AFF] bg-[#A05AFF]/10 px-1.5 py-0.5 rounded uppercase tracking-wide">{r.type}</span>
                                <span className="text-[11px] font-semibold text-gray-500">{r.company.name}</span>
                              </div>
                              <p className="text-[12px] font-semibold text-gray-800 line-clamp-1">{r.title}</p>
                            </button>
                          ))}
                        </div>
                      ) : searchQuery.length > 1 ? (
                        <div className="px-4 py-5 text-center text-[13px] text-gray-400 font-medium">No results found</div>
                      ) : (
                        <div className="px-4 py-3 text-[12px] text-gray-400 font-medium">Start typing to search intelligence…</div>
                      )}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => {
                    try {
                      localStorage.setItem("rivalmap.intel.savedView", JSON.stringify({
                        timeFilter: currentFilter,
                        customStartDate,
                        customEndDate,
                        filters,
                        savedAt: new Date().toISOString(),
                      }));
                      setHasSavedView(true);
                      setSavedViewMessage("View saved in this browser");
                    } catch {
                      setSavedViewMessage("This browser blocked local storage");
                    }
                  }}
                  title={savedViewMessage || "Save this date-range view on this browser"}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg text-[12px] font-semibold text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-all"
                >
                  <Save className="w-3 h-3" />
                  <span className="hidden sm:inline">{savedViewMessage.startsWith("View saved") ? "Saved" : "Save View"}</span>
                </button>
                {hasSavedView && (
                  <button
                    type="button"
                    onClick={loadSavedView}
                    title="Restore the last saved date range and dashboard filters"
                    className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-violet-200 rounded-lg text-[12px] font-semibold text-violet-700 hover:bg-violet-50 transition-all"
                  >
                    <ArrowUpRight className="w-3 h-3" />
                    <span className="hidden sm:inline">Load View</span>
                  </button>
                )}

                <button
                  onClick={handleExport}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[var(--color-brand-primary)] text-white rounded-lg text-[12px] font-semibold hover:opacity-90 transition-all shadow-sm"
                >
                  <Download className="w-3 h-3" />
                  <span className="hidden sm:inline">Export</span>
                </button>
              </div>
            </div>

            <p className="text-[13px] text-gray-500 leading-relaxed font-medium">
              {subtitle}
            </p>
          </div>

          {/* Metric cards */}
          <div className="grid grid-cols-3 gap-2">
            {heroMetrics.map((m) => {
              const Icon = m.icon;
              const metricKey = m.label === "Active Signals" ? "signals" : m.label === "Competitors" ? "competitors" : "themes";
              return (
                <button
                  type="button"
                  key={m.label}
                  onClick={() => onMetricClick?.(metricKey)}
                  aria-label={"Open " + m.label + " details"}
                  className={cn(
                    "group relative overflow-hidden rounded-xl border p-3 bg-gradient-to-b flex flex-col gap-1.5 text-left shadow-[0_1px_3px_rgba(15,23,42,0.035)] hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A05AFF] transition-all cursor-pointer",
                    m.bg, m.border
                  )}
                >
                  <span className="flex w-full items-center justify-between"><Icon className="h-4 w-4" style={{ color: m.color }} strokeWidth={2.5} /><ArrowUpRight className="h-3 w-3 text-slate-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span>
                  <span className="font-display text-[27px] font-bold leading-none tracking-[-0.045em] tabular-nums" style={{ color: m.color }}>
                    {m.value}
                  </span>
                  <span className="text-[10px] font-extrabold text-slate-800 leading-tight">{m.label}</span>
                  <span className="text-[10px] text-gray-400 leading-tight hidden sm:block">{m.sublabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Right: Visualization ── */}
        <div className="relative flex-1 min-h-[240px] lg:min-h-[300px] border-t border-gray-100 lg:border-t-0 lg:border-l lg:border-gray-100 overflow-hidden bg-gradient-to-br from-gray-50/50 to-white">
          <div
            className="absolute inset-0 opacity-[0.015]"
            style={{ backgroundImage: "radial-gradient(circle at 1px 1px, #000 1px, transparent 0)", backgroundSize: "28px 28px" }}
          />
          <CompetitivePulse
            timeFilter={currentFilter}
            intelligence={intelligence}
            competitors={competitors}
            onSelectCompetitor={onSelectCompetitor}
            onSelectSignal={onSelectSignal}
          />
        </div>
      </div>

      {/* ── Time filter bar ── */}
      <div className="px-4 lg:px-8 py-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-t border-gray-100 bg-gray-50/50">
        <div className="inline-flex items-center p-0.5 bg-white rounded-lg border border-gray-200 shrink-0 shadow-sm">
          {TIME_FILTERS.map((filter) => {
            const isActive = currentFilter === filter;
            return (
              <button
                key={filter}
                onClick={() => setFilter(filter)}
                className={cn(
                  "px-3 py-1.5 rounded-md text-[12px] font-bold transition-all whitespace-nowrap",
                  isActive ? "bg-[var(--color-brand-primary)] text-white shadow-sm" : "text-gray-500 hover:text-gray-800"
                )}
              >
                {filter}
              </button>
            );
          })}
        </div>

        {(onCollapseAll || onExpandAll) && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button onClick={onCollapseAll} className="px-2.5 py-1.5 text-[11px] font-semibold text-gray-500 hover:text-gray-800 bg-white border border-gray-200 rounded-lg hover:border-gray-300 transition-colors">
              Collapse All
            </button>
            <button onClick={onExpandAll} className="px-2.5 py-1.5 text-[11px] font-semibold text-gray-500 hover:text-gray-800 bg-white border border-gray-200 rounded-lg hover:border-gray-300 transition-colors">
              Expand All
            </button>
          </div>
        )}
      </div>
      {currentFilter === "Custom" && (
        <div className="flex flex-wrap items-end gap-3 border-t border-gray-100 bg-white px-4 lg:px-8 py-3">
          <label className="flex flex-col gap-1 text-[10px] font-bold uppercase tracking-wider text-gray-500">
            From
            <input
              type="date"
              value={customStartDate}
              max={customEndDate || undefined}
              onChange={(event) => onCustomStartDateChange?.(event.target.value)}
              className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-[12px] font-semibold normal-case tracking-normal text-gray-700 outline-none focus:border-[#A05AFF]"
            />
          </label>
          <label className="flex flex-col gap-1 text-[10px] font-bold uppercase tracking-wider text-gray-500">
            To
            <input
              type="date"
              value={customEndDate}
              min={customStartDate || undefined}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(event) => onCustomEndDateChange?.(event.target.value)}
              className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-[12px] font-semibold normal-case tracking-normal text-gray-700 outline-none focus:border-[#A05AFF]"
            />
          </label>
          <span className="pb-2 text-[11px] text-gray-400">Select either date or both. Clear both to show all available history.</span>
        </div>
      )}
    </div>
  );
}
