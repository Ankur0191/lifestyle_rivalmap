"use client";

import { useState, useMemo, Fragment } from "react";
import { ChevronDown, ChevronRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { IntelligenceSignal, FilterState } from "@/lib/types";
import { Competitor, MOCK_COMPETITORS } from "@/data/mockCompetitors";
import CompanyLogo from "@/components/ui/CompanyLogo";
import Link from "next/link";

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
    <div className="grid grid-cols-1 md:grid-cols-3 gap-0 divide-y md:divide-y-0 md:divide-x divide-gray-100 bg-gray-50/70 border-t border-gray-100">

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
    intelligence.forEach(s => {
      if (!map.has(s.company.slug)) map.set(s.company.slug, s);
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
      return (latestBySlug.has(a.slug) ? 0 : 1) - (latestBySlug.has(b.slug) ? 0 : 1);
    });
  }, [sortKey, latestBySlug]);

  const visibleRows = sorted.filter(c => visibleSlugs ? visibleSlugs.has(c.slug) : true);

  return (
    <div className="w-full flex flex-col gap-3">

      {/* ── Controls ──────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-bold text-gray-500">
          {visibleRows.length} compan{visibleRows.length === 1 ? "y" : "ies"} in view
        </span>
        <div className="flex items-center gap-1">
          <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mr-2">Sort</span>
          {(["activity", "name", "revenue", "growth"] as SortKey[]).map(key => (
            <button
              key={key}
              onClick={() => setSortKey(key)}
              className={cn(
                "px-3 py-1.5 rounded text-[11px] font-bold capitalize transition-colors",
                sortKey === key ? "bg-[#1BCFB4]/10 text-[#1BCFB4]" : "text-gray-500 hover:text-gray-800"
              )}
            >
              {key === "activity" ? "Most Recent" : key.charAt(0).toUpperCase() + key.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* ── Table ─────────────────────────────────────────────────── */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b-2 border-gray-200 bg-gray-50">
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
            {visibleRows.map((competitor, rowIdx) => {
              const isExpanded = expandedSlug === competitor.slug;
              const latestSignal =
                latestBySlug.get(competitor.slug) ??
                (competitor.latestSignalId ? signalById.get(competitor.latestSignalId) : undefined);
              const theme = latestSignal ? (SIGNAL_THEME[latestSignal.type] ?? null) : null;
              const isEven = rowIdx % 2 === 0;

              return (
                <Fragment key={competitor.slug}>
                  <tr
                    onClick={() => setExpandedSlug(isExpanded ? null : competitor.slug)}
                    className={cn(
                      "border-b border-gray-100 cursor-pointer transition-colors group",
                      isExpanded
                        ? "bg-[#1BCFB4]/[0.04]"
                        : isEven
                        ? "bg-white hover:bg-gray-50/70"
                        : "bg-gray-50/40 hover:bg-gray-100/50",
                      competitor.isPrimary && "!bg-[#A05AFF]/[0.03]"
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
                          {latestSignal?.date ?? "—"}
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
