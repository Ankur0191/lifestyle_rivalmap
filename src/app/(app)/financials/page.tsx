"use client";

import { useState, useMemo } from "react";
import IntelHeader from "@/components/intel/IntelHeader";
import IntelFilters from "@/components/intel/IntelFilters";
import { FilterState } from "@/lib/types";
import { FINANCIALS_2025, formatMetric } from "@/data/mockFinancials";
import {
  TrendingUp,
  TrendingDown,
  Users,
  Building2,
  ExternalLink,
  ChevronRight,
  BarChart3,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const MARGIN_METRICS = [
  { key: "adjustedOperatingMargin", label: "Adj. Op. Margin" },
  { key: "adjustedEbitdaMargin", label: "Adj. EBITDA Margin" },
  { key: "ebitdaMargin", label: "EBITDA Margin" },
  { key: "ebitMargin", label: "EBIT Margin" },
];

function getMargin(f: (typeof FINANCIALS_2025)[0]): number | null {
  for (const m of MARGIN_METRICS) {
    const val = (f as any)[m.key];
    if (val !== null && val !== undefined) return val;
  }
  return null;
}

function getMarginLabel(f: (typeof FINANCIALS_2025)[0]): string {
  for (const m of MARGIN_METRICS) {
    const val = (f as any)[m.key];
    if (val !== null && val !== undefined) return m.label;
  }
  return "Margin";
}

function GrowthBadge({ value }: { value: number | null }) {
  if (value === null) return <span className="text-gray-400 text-[12px] font-bold">—</span>;
  const positive = value >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[12px] font-extrabold",
        positive ? "text-emerald-600" : "text-red-500"
      )}
    >
      {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
      {positive ? "+" : ""}{value.toFixed(1)}%
    </span>
  );
}

function MarginBar({ value }: { value: number | null }) {
  if (value === null) return <div className="text-gray-400 text-[11px]">—</div>;
  const pct = Math.min(value, 30); // cap at 30% for bar width
  return (
    <div className="mt-1">
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#A05AFF] to-[#4BCBEB]"
          style={{ width: `${(pct / 30) * 100}%` }}
        />
      </div>
    </div>
  );
}

export default function FinancialsPage() {
  const [filters, setFilters] = useState<FilterState>({
    competitor: [],
    signal: [],
    geography: [],
    businessLine: [],
    function: [],
    time: "Latest available",
  });

  const filtered = useMemo(() => {
    return FINANCIALS_2025.filter((f) => {
      if (filters.competitor.length > 0 && !filters.competitor.includes(f.name)) return false;
      return true;
    });
  }, [filters]);

  const totalRevCount = filtered.filter((f) => f.revenue !== null).length;
  const marginValues = filtered.map((f) => getMargin(f)).filter((v): v is number => v !== null);
  const growthValues = filtered.map((f) => f.revenueGrowth ?? f.organicGrowth).filter((v): v is number => v !== null);
  const avgMargin = marginValues.length ? marginValues.reduce((a, b) => a + b, 0) / marginValues.length : Number.NaN;
  const avgGrowth = growthValues.length ? growthValues.reduce((a, b) => a + b, 0) / growthValues.length : Number.NaN;

  return (
    <div className="flex flex-col min-h-full bg-[#F8F9FC]">
      <IntelHeader
        timeFilter={filters.time}
        setTimeFilter={(t) => setFilters((f) => ({ ...f, time: t }))}
        title="Financial Intelligence"
        subtitle="Publicly disclosed financials across global concierge, loyalty and premium lifestyle providers. Values remain blank until source-verified."
      />
      <IntelFilters filters={filters} setFilters={setFilters} />

      <div className="flex-1 px-6 py-8 lg:px-10">
        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            {
              label: "Providers Tracked",
              value: `${filtered.length}`,
              sub: "Concierge and loyalty universe",
              icon: Building2,
              color: "text-[#A05AFF]",
              bg: "bg-[#A05AFF]/8",
            },
            {
              label: "Revenue Disclosed",
              value: `${totalRevCount} / ${filtered.length}`,
              sub: "Pending verified disclosures",
              icon: BarChart3,
              color: "text-[#4BCBEB]",
              bg: "bg-[#4BCBEB]/8",
            },
            {
              label: "Avg. Operating Margin",
              value: isNaN(avgMargin) ? "—" : `${avgMargin.toFixed(1)}%`,
              sub: "Where margin disclosed",
              icon: TrendingUp,
              color: "text-emerald-600",
              bg: "bg-emerald-50",
            },
            {
              label: "Avg. Revenue Growth",
              value: isNaN(avgGrowth) ? "—" : `${avgGrowth.toFixed(1)}%`,
              sub: "Reported or organic",
              icon: TrendingUp,
              color: "text-blue-600",
              bg: "bg-blue-50",
            },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
              <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center mb-3", kpi.bg)}>
                <kpi.icon className={cn("w-4.5 h-4.5", kpi.color)} strokeWidth={2.5} />
              </div>
              <p className="text-[22px] font-extrabold text-gray-900 tracking-tight leading-none">
                {kpi.value}
              </p>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mt-1">
                {kpi.label}
              </p>
              <p className="text-[11px] text-gray-400 mt-0.5">{kpi.sub}</p>
            </div>
          ))}
        </div>

        {/* Section Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-[17px] font-extrabold text-gray-900 tracking-tight">
              Provider Universe
            </h2>
            <p className="text-[12px] text-gray-500 font-medium mt-0.5">
              Click any company to explore detailed financials, charts, and intelligence
            </p>
          </div>
          <div className="text-[12px] font-bold text-gray-400 uppercase tracking-widest bg-gray-100 px-3 py-1.5 rounded-full">
            {filtered.length} Companies · Latest available
          </div>
        </div>

        {/* Competitor Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((comp) => {
            const margin = getMargin(comp);
            const marginLabel = getMarginLabel(comp);
            const hasFullData = comp.revenue !== null;

            return (
              <Link
                key={comp.slug}
                href={`/financials/${comp.slug}`}
                className="bg-white border border-gray-200 rounded-2xl shadow-sm hover:shadow-lg hover:border-[#A05AFF]/30 transition-all duration-200 group flex flex-col overflow-hidden"
              >
                {/* Card Header */}
                <div className="p-5 pb-4">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#A05AFF]/10 to-[#4BCBEB]/10 flex items-center justify-center text-[#A05AFF] shrink-0 group-hover:from-[#A05AFF]/20 group-hover:to-[#4BCBEB]/20 transition-all">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-[15px] font-extrabold text-gray-900 group-hover:text-[#A05AFF] transition-colors leading-tight">
                          {comp.name}
                        </h3>
                        <p className="text-[11px] font-semibold text-gray-400 mt-0.5">
                          {comp.period} · {comp.source.type}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {comp.source.verified ? (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
                          <CheckCircle2 className="w-3 h-3" />
                          Verified
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-full">
                          <AlertCircle className="w-3 h-3" />
                          Estimated
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Primary Revenue Metric */}
                  <div className="bg-gray-50 rounded-xl p-3.5 mb-4">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                      Revenue · latest disclosed period
                    </p>
                    {hasFullData ? (
                      <p className="text-[22px] font-extrabold text-gray-900 tracking-tight">
                        {formatMetric(comp.revenue)}
                      </p>
                    ) : (
                      <p className="text-[16px] font-bold text-gray-400 italic">Not publicly disclosed</p>
                    )}
                  </div>

                  {/* KPI Grid */}
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                        Growth
                      </p>
                      <GrowthBadge value={comp.revenueGrowth ?? comp.revenueGrowthConstantCurrency} />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                        Organic
                      </p>
                      <GrowthBadge value={comp.organicGrowth} />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                        Employees
                      </p>
                      <span className="text-[12px] font-extrabold text-gray-700 flex items-center gap-1">
                        <Users className="w-3 h-3 text-gray-400" />
                        {comp.employees ? comp.employees.toLocaleString() : "—"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Margin Bar Section */}
                {margin !== null && (
                  <div className="px-5 pb-4">
                    <div className="flex justify-between items-center mb-1">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        {marginLabel}
                      </p>
                      <p className="text-[13px] font-extrabold text-gray-900">{margin.toFixed(1)}%</p>
                    </div>
                    <MarginBar value={margin} />
                  </div>
                )}

                {/* Card Footer CTA */}
                <div className="mt-auto border-t border-gray-100 px-5 py-3 flex items-center justify-between bg-gray-50/50 group-hover:bg-[#A05AFF]/3 transition-colors">
                  <span className="text-[12px] font-bold text-gray-500 group-hover:text-[#A05AFF] transition-colors">
                    View Full Intelligence
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-[#A05AFF] group-hover:translate-x-0.5 transition-all" />
                </div>
              </Link>
            );
          })}
        </div>

        {/* Source Attribution */}
        <div className="mt-10 border-t border-gray-200 pt-6">
          <p className="text-[11px] text-gray-400 font-medium">
            All financial data is sourced from official company annual reports, investor relations pages, regulatory filings, and verified third-party analyses (where indicated).
            Data reflects fiscal year 2025. Figures are in reported currencies — no cross-currency normalization applied.
          </p>
        </div>
      </div>
    </div>
  );
}
