"use client";

import { useState, useMemo, Fragment } from "react";
import { Activity, ArrowUpRight, ChevronDown, ChevronRight, Globe2, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { IntelligenceSignal, FilterState } from "@/lib/types";
import { Competitor, MOCK_COMPETITORS } from "@/data/mockCompetitors";
import CompanyLogo from "@/components/ui/CompanyLogo";
import Link from "next/link";
import { parseSignalDate } from "@/lib/intelligence/normalization";

const SIGNAL_THEME: Record<string, { text: string; bg: string; bar: string }> = {
  "M&A":            { text: "text-[#9E58FF]", bg: "bg-[#9E58FF]/10", bar: "bg-[#9E58FF]" },
  "Financial":      { text: "text-[#4BCBEB]", bg: "bg-[#4BCBEB]/10", bar: "bg-[#4BCBEB]" },
  "Leadership":     { text: "text-[#1BCFB4]", bg: "bg-[#1BCFB4]/10", bar: "bg-[#1BCFB4]" },
  "Pricing":        { text: "text-[#FE9496]", bg: "bg-[#FE9496]/10", bar: "bg-[#FE9496]" },
  "Product":        { text: "text-[#A05AFF]", bg: "bg-[#A05AFF]/10", bar: "bg-[#A05AFF]" },
  "Hiring":         { text: "text-[#1BCFB4]", bg: "bg-[#1BCFB4]/10", bar: "bg-[#1BCFB4]" },
  "Expansion":      { text: "text-[#9E58FF]", bg: "bg-[#9E58FF]/10", bar: "bg-[#9E58FF]" },
  "Sustainability": { text: "text-[#A05AFF]", bg: "bg-[#A05AFF]/10", bar: "bg-[#A05AFF]" },
  "Regulation":     { text: "text-[#FE9496]", bg: "bg-[#FE9496]/10", bar: "bg-[#FE9496]" },
  "Contract":       { text: "text-[#4BCBEB]", bg: "bg-[#4BCBEB]/10", bar: "bg-[#4BCBEB]" },
  "Partnership":    { text: "text-[#1BCFB4]", bg: "bg-[#1BCFB4]/10", bar: "bg-[#1BCFB4]" },
};

type SortKey = "activity" | "name" | "revenue" | "growth";

function ExpandedDetail({
  competitor,
  latestSignal,
}: {
  competitor: Competitor;
  latestSignal?: IntelligenceSignal;
}) {
  const theme = latestSignal ? (SIGNAL_THEME[latestSignal.type] ?? { text: "text-gray-500", bg: "bg-gray-100", bar: "bg-gray-300" }) : null;

  return (
    <div className="grid grid-cols-1 border-t border-slate-200 bg-slate-50/80 md:grid-cols-3 md:divide-x md:divide-slate-200">

      {/* Recent Signal */}
      <div className="px-6 py-4">
        <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Recent Activity</div>
        {latestSignal && theme ? (
          <>
            <span className={cn("inline-flex text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded mb-2", theme.text, theme.bg)}>
              {latestSignal.type}
            </span>
            <p className="text-[13px] font-bold text-gray-800 leading-snug mb-1">{latestSignal.title}</p>
            <p className="text-[11px] font-medium text-gray-500 leading-relaxed line-clamp-3">{latestSignal.summary}</p>
            <span className="text-[10px] font-bold text-gray-400 mt-1.5 block">{latestSignal.date} · {latestSignal.geography}</span>
          </>
        ) : (
          <p className="text-[12px] text-gray-400">No recent activity tracked.</p>
        )}
      </div>

      {/* Business & Markets */}
      <div className="px-6 py-4">
        <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Business Lines</div>
        <div className="flex flex-wrap gap-1 mb-4">
          {competitor.coreBusiness.map(b => (
            <span key={b} className="px-2 py-0.5 text-[10px] font-bold text-gray-600 bg-white border border-gray-200 rounded">
              {b}
            </span>
          ))}
        </div>
        <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Key Markets</div>
        <p className="text-[12px] font-semibold text-gray-700">{competitor.keyMarkets.join(" · ")}</p>
      </div>

      {/* Navigate */}
      <div className="px-6 py-4 flex flex-col gap-3">
        <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Investigate</div>
        {latestSignal && (
          <Link
            href={`/competitors/${latestSignal.company.slug}?pillar=${latestSignal.pillar.toLowerCase().replace(/[^a-z0-9]/g, "-")}`}
            className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#1BCFB4] hover:opacity-75 transition-opacity"
            onClick={e => e.stopPropagation()}
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            View {latestSignal.type} Intelligence
          </Link>
        )}
        <Link
          href={`/competitors/${latestSignal?.company.slug ?? competitor.slug}`}
          className="inline-flex items-center gap-1.5 text-[12px] font-bold text-gray-500 hover:text-gray-800 transition-colors"
          onClick={e => e.stopPropagation()}
        >
          <ChevronRight className="w-3.5 h-3.5" />
          Full {competitor.name} Profile
        </Link>
      </div>

    </div>
  );
}

export default function CompetitiveLandscape({
  intelligence,
  filters,
}: {
  intelligence: IntelligenceSignal[];
  filters: FilterState;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("activity");
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);

  const signalById = useMemo(() => {
    const map = new Map<string, IntelligenceSignal>();
    intelligence.forEach(s => map.set(s.id, s));
    return map;
  }, [intelligence]);

  // Latest filtered signal per company (keyed by slug)
  const latestBySlug = useMemo(() => {
    const map = new Map<string, IntelligenceSignal>();
    intelligence.forEach((signal) => {
      const current = map.get(signal.company.slug);
      const incomingDate = parseSignalDate(signal.source?.publishedAt) ?? parseSignalDate(signal.date);
      const currentDate = current
        ? parseSignalDate(current.source?.publishedAt) ?? parseSignalDate(current.date)
        : null;
      if (!current || (incomingDate?.getTime() ?? 0) > (currentDate?.getTime() ?? 0)) {
        map.set(signal.company.slug, signal);
      }
    });
    return map;
  }, [intelligence]);

  const visibleSlugs = useMemo(() => {
    if (filters.competitor.length === 0) return null;
    const s = new Set<string>();
    MOCK_COMPETITORS.forEach(c => { if (filters.competitor.includes(c.name)) s.add(c.slug); });
    return s;
  }, [filters.competitor]);

  const sorted = useMemo(() => {
    const list = [...MOCK_COMPETITORS];
    if (sortKey === "name") return list.sort((a, b) => a.name.localeCompare(b.name));
    if (sortKey === "revenue") return list.sort((a, b) => (b.revenueRaw ?? 0) - (a.revenueRaw ?? 0));
    if (sortKey === "growth") return list.sort((a, b) => (b.growthRaw ?? 0) - (a.growthRaw ?? 0));
    return list.sort((a, b) => {
      if (a.isPrimary) return -1;
      if (b.isPrimary) return 1;
      const aSignal = latestBySlug.get(a.slug);
      const bSignal = latestBySlug.get(b.slug);
      const aDate = parseSignalDate(aSignal?.source?.publishedAt) ?? parseSignalDate(aSignal?.date);
      const bDate = parseSignalDate(bSignal?.source?.publishedAt) ?? parseSignalDate(bSignal?.date);
      return (bDate?.getTime() ?? 0) - (aDate?.getTime() ?? 0);
    });
  }, [sortKey, latestBySlug]);

  const visibleRows = sorted.filter(c => visibleSlugs ? visibleSlugs.has(c.slug) : true);
  const companiesWithSignals = visibleRows.filter((company) => latestBySlug.has(company.slug)).length;
  const marketCount = new Set(visibleRows.flatMap((company) => company.keyMarkets)).size;
  const growthLeader = [...visibleRows]
    .filter((company) => Number.isFinite(company.growthRaw))
    .sort((a, b) => (b.growthRaw ?? 0) - (a.growthRaw ?? 0))[0];

  return (
    <div className="w-full flex flex-col gap-3">

      {/* ── Controls ──────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold tracking-tight text-slate-800">
            {visibleRows.length} company{visibleRows.length === 1 ? "" : "ies"} in the competitive set
          </p>
          <p className="mt-0.5 text-[10px] font-medium text-slate-400">Select a company row to inspect its latest signal and operating footprint.</p>
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-[0_1px_2px_rgba(15,23,42,0.035)]">
          <span className="px-2 text-[9px] font-black uppercase tracking-[0.12em] text-slate-400">Order</span>
          {(["activity", "name", "revenue", "growth"] as SortKey[]).map(key => (
            <button
              key={key}
              type="button"
              onClick={() => setSortKey(key)}
              aria-pressed={sortKey === key}
              className={cn(
                "rounded-lg px-3 py-1.5 text-[10px] font-extrabold capitalize transition-colors",
                sortKey === key ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              )}
            >
              {key === "activity" ? "Activity" : key}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-slate-200 bg-[linear-gradient(110deg,#F8FAFC_0%,#FFFFFF_72%)] px-4 py-3">
        <div className="mr-auto flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Activity className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[9px] font-black uppercase tracking-[0.14em] text-slate-400">Market readout</p>
            <p className="text-[11px] font-bold text-slate-700">Activity and coverage across the tracked set</p>
          </div>
        </div>
        <div className="min-w-[76px]">
          <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">In view</p>
          <p className="mt-0.5 text-[17px] font-black tabular-nums tracking-tight text-slate-900">{visibleRows.length}</p>
        </div>
        <div className="min-w-[92px]">
          <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">With activity</p>
          <p className="mt-0.5 text-[17px] font-black tabular-nums tracking-tight text-slate-900">{companiesWithSignals}</p>
        </div>
        <div className="min-w-[88px]">
          <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400"><Globe2 className="h-3 w-3" /> Markets</p>
          <p className="mt-0.5 text-[17px] font-black tabular-nums tracking-tight text-slate-900">{marketCount}</p>
        </div>
        {growthLeader && (
          <div className="min-w-[110px]">
            <p className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400"><TrendingUp className="h-3 w-3" /> Growth lead</p>
            <p className="mt-0.5 text-[12px] font-extrabold text-emerald-700">{growthLeader.name}</p>
            <p className="text-[10px] font-bold tabular-nums text-emerald-600">{growthLeader.growth ?? "—"}</p>
          </div>
        )}
      </div>

      {/* ── Competitive set ───────────────────────────────────────── */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.035)]">
        <table className="w-full min-w-[1080px] border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/90">
              <th className="py-3 pl-5 pr-3 text-[10px] font-black text-gray-500 uppercase tracking-widest">Company</th>
              <th className="py-3 px-4 text-[10px] font-black text-gray-500 uppercase tracking-widest text-right">Revenue</th>
              <th className="py-3 px-4 text-[10px] font-black text-gray-500 uppercase tracking-widest text-right">Growth</th>
              <th className="py-3 px-4 text-[10px] font-black text-gray-500 uppercase tracking-widest hidden md:table-cell">Core Business</th>
              <th className="py-3 px-4 text-[10px] font-black text-gray-500 uppercase tracking-widest hidden lg:table-cell">Key Markets</th>
              <th className="py-3 px-4 text-[10px] font-black text-gray-500 uppercase tracking-widest">Recent Activity</th>
              <th className="py-3 px-4 text-[10px] font-black text-gray-500 uppercase tracking-widest text-right pr-5">Updated</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((competitor) => {
              const isExpanded = expandedSlug === competitor.slug;
              const latestSignal =
                latestBySlug.get(competitor.slug) ??
                (competitor.latestSignalId ? signalById.get(competitor.latestSignalId) : undefined);
              const theme = latestSignal ? (SIGNAL_THEME[latestSignal.type] ?? null) : null;
              const publishedDate = parseSignalDate(latestSignal?.source?.publishedAt) ?? parseSignalDate(latestSignal?.date);
              const activityDateLabel = publishedDate
                ? publishedDate.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
                : latestSignal?.date ?? "—";

              return (
                <Fragment key={competitor.slug}>
                  <tr
                    onClick={() => setExpandedSlug(isExpanded ? null : competitor.slug)}
                    className={cn(
                      "border-b border-slate-100 cursor-pointer transition-colors group",
                      isExpanded
                        ? "bg-emerald-50/70"
                        : "bg-white hover:bg-slate-50/80",
                      competitor.isPrimary && "!bg-blue-50/45"
                    )}
                  >
                    {/* Company */}
                    <td className="py-3 pl-5 pr-3 align-middle">
                      <div className="flex items-center gap-2.5">
                        {competitor.isPrimary && (
                          <div className="w-1 h-6 rounded-full bg-[#A05AFF] shrink-0" />
                        )}
                        <CompanyLogo
                          name={competitor.name}
                          domain={competitor.domain}
                          logoUrl={competitor.logo_url}
                          size={28}
                          compact
                          className="shrink-0"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={cn(
                              "text-[13px] font-extrabold tracking-tight",
                              competitor.isPrimary ? "text-[#A05AFF]" : "text-gray-900 group-hover:text-gray-700"
                            )}>
                              {competitor.name}
                            </span>
                            {competitor.isPrimary && (
                              <span className="text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-[#A05AFF]/10 text-[#A05AFF]">
                                Primary
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-medium text-gray-400">{competitor.description}</span>
                        </div>
                      </div>
                    </td>

                    {/* Revenue */}
                    <td className="py-3 px-4 align-middle text-right">
                      <span className="text-[13px] font-bold text-gray-800 tabular-nums">
                        {competitor.revenue ?? "—"}
                      </span>
                    </td>

                    {/* Growth */}
                    <td className="py-3 px-4 align-middle text-right">
                      {competitor.growth && competitor.growth !== "—" ? (
                        <span className={cn(
                          "text-[12px] font-black tabular-nums",
                          (competitor.growthRaw ?? 0) > 0 ? "text-[#1BCFB4]" : "text-[#FE9496]"
                        )}>
                          {competitor.growth}
                        </span>
                      ) : (
                        <span className="text-[12px] text-gray-300">—</span>
                      )}
                    </td>

                    {/* Core Business */}
                    <td className="py-3 px-4 align-middle hidden md:table-cell">
                      <div className="flex flex-wrap gap-1">
                        {competitor.coreBusiness.slice(0, 3).map(b => (
                          <span key={b} className="px-1.5 py-0.5 text-[10px] font-bold text-gray-500 bg-gray-100 rounded">
                            {b}
                          </span>
                        ))}
                        {competitor.coreBusiness.length > 3 && (
                          <span className="text-[10px] font-bold text-gray-400">+{competitor.coreBusiness.length - 3}</span>
                        )}
                      </div>
                    </td>

                    {/* Key Markets */}
                    <td className="py-3 px-4 align-middle hidden lg:table-cell">
                      <span className="text-[12px] font-semibold text-gray-500">
                        {competitor.keyMarkets.slice(0, 3).join(" · ")}
                      </span>
                    </td>

                    {/* Recent Activity */}
                    <td className="py-3 px-4 align-middle max-w-[280px]">
                      {latestSignal && theme ? (
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            "shrink-0 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider whitespace-nowrap",
                            theme.text, theme.bg
                          )}>
                            {latestSignal.type}
                          </span>
                          <span className="text-[12px] font-semibold text-gray-700 line-clamp-1">
                            {latestSignal.title}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[12px] text-gray-400">—</span>
                      )}
                    </td>

                    {/* Date + toggle */}
                    <td className="py-3 px-4 pr-5 align-middle text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <span className="text-[11px] font-semibold text-gray-400 hidden sm:inline">
                          {activityDateLabel}
                        </span>
                        <ChevronDown className={cn(
                          "w-4 h-4 text-gray-300 group-hover:text-gray-500 transition-transform duration-200 shrink-0",
                          isExpanded && "rotate-180 text-[#1BCFB4]"
                        )} />
                      </div>
                    </td>
                  </tr>

                  {/* Expanded Detail */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <tr>
                        <td colSpan={7} className="p-0">
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22, ease: "easeInOut" }}
                            className="overflow-hidden"
                          >
                            <ExpandedDetail competitor={competitor} latestSignal={latestSignal} />
                          </motion.div>
                        </td>
                      </tr>
                    )}
                  </AnimatePresence>
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
