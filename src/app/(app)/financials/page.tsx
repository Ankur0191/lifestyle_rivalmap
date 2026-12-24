"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import IntelHeader from "@/components/intel/IntelHeader";
import IntelFilters from "@/components/intel/IntelFilters";
import { FilterState } from "@/lib/types";
import { useFinancialCurrency } from "@/lib/financial-currency/FinancialCurrencyContext";
import { useFinancialIntelligence } from "@/lib/financials/useFinancialIntelligence";
import {
  TrendingUp, Users, Building2, ChevronRight, BarChart3, RefreshCw,
  CheckCircle2, AlertCircle, BriefcaseBusiness, Wallet, Clock3,
} from "lucide-react";
import { cn } from "@/lib/utils";

function WorkforceValue({ employees, range }: { employees: number | null; range: string | null }) {
  if (employees !== null) return <>{employees.toLocaleString("en-US")}</>;
  return <>{range ?? "Not publicly disclosed"}</>;
}

export default function FinancialsPage() {
  const { providers, loading, error, updatedAt, sourceCounts, refresh } = useFinancialIntelligence();
  const { formatMetric } = useFinancialCurrency();
  const [filters, setFilters] = useState<FilterState>({
    competitor: [],
    signal: [],
    geography: [],
    businessLine: [],
    function: [],
    time: "Latest available",
  });

  const filtered = useMemo(() => providers.filter((provider) => (
    filters.competitor.length === 0 || filters.competitor.includes(provider.name)
  )), [providers, filters.competitor]);

  const revenueCount = filtered.filter((provider) => provider.revenue?.value != null).length;
  const workforceCount = filtered.filter((provider) => provider.employees !== null || provider.employeeRange !== null).length;
  const marginValues = filtered
    .map((provider) => provider.adjustedOperatingMargin ?? provider.ebitMargin ?? provider.ebitdaMargin)
    .filter((value): value is number => value !== null);
  const averageMargin = marginValues.length ? marginValues.reduce((sum, value) => sum + value, 0) / marginValues.length : null;
  const peCount = filtered.filter((provider) => provider.trailingPe !== null).length;

  return (
    <div className="flex flex-col min-h-full bg-[#F8F9FC]">
      <IntelHeader
        timeFilter={filters.time}
        setTimeFilter={(time) => setFilters((current) => ({ ...current, time }))}
        title="Financial Intelligence"
        subtitle="Issuer filings, audited accounts, market valuations and workforce disclosures across the concierge and loyalty market."
      />
      <IntelFilters filters={filters} setFilters={setFilters} />

      <div className="flex-1 px-6 py-8 lg:px-10">
        <div className="flex items-center justify-between gap-3 mb-5">
          <p className="text-[11px] text-slate-500">
            {sourceCounts ? `\${sourceCounts.facts} facts · \${sourceCounts.ratios} ratios · \${sourceCounts.documents} linked documents` : "Live financial records"}
          </p>
          <button
            onClick={() => void refresh()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-600 hover:border-[#A05AFF]/40 hover:text-[#8B45E8] disabled:opacity-50"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            Refresh data
          </button>
        </div>

        {error && (
          <div className="mb-5 flex items-start justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] text-rose-700">
            <span>{error}</span>
            <button onClick={() => void refresh()} className="shrink-0 font-bold underline">Retry</button>
          </div>
        )}

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-9">
          {[
            { label: "Providers Tracked", value: String(providers.length), sub: "Competitor and market reference set", icon: Building2, color: "text-violet-600", bg: "bg-violet-50" },
            { label: "Revenue Disclosed", value: `\${revenueCount} / \${filtered.length}`, sub: "Attributable reported or market data", icon: BarChart3, color: "text-cyan-600", bg: "bg-cyan-50" },
            { label: "Workforce Disclosed", value: `\${workforceCount} / \${filtered.length}`, sub: "Headcount, averages or public ranges", icon: Users, color: "text-emerald-600", bg: "bg-emerald-50" },
            { label: "Public P/E Available", value: String(peCount), sub: "Listed companies and parent references", icon: Wallet, color: "text-blue-600", bg: "bg-blue-50" },
          ].map((kpi) => (
            <div key={kpi.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className={cn("mb-3 flex h-9 w-9 items-center justify-center rounded-lg", kpi.bg)}>
                <kpi.icon className={cn("h-4.5 w-4.5", kpi.color)} />
              </div>
              <p className="text-[22px] font-extrabold leading-none tracking-tight text-slate-900">{kpi.value}</p>
              <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">{kpi.label}</p>
              <p className="mt-0.5 text-[11px] text-slate-400">{kpi.sub}</p>
            </div>
          ))}
        </div>

        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-extrabold tracking-tight text-slate-900">Provider Universe</h2>
            <p className="mt-0.5 text-[12px] text-slate-500">Open any provider for financial statements, valuation ratios, workforce, source documents and developments.</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {filtered.length} companies · latest available disclosures
          </span>
        </div>

        {loading && providers.length === 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5">
                <div className="mb-5 h-5 w-2/3 rounded bg-slate-100" />
                <div className="mb-4 h-16 rounded-xl bg-slate-100" />
                <div className="h-4 w-1/2 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center text-[13px] text-slate-500">
            No tracked providers match the selected filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((provider) => {
              const margin = provider.adjustedOperatingMargin ?? provider.ebitMargin ?? provider.ebitdaMargin;
              const hasLinkedSource = provider.documents.length > 0 || provider.facts.length > 0;
              return (
                <Link
                  key={provider.id}
                  href={`/financials/\${provider.slug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-lg"
                >
                  <div className="p-5 pb-4">
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                          <Building2 className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-[14px] font-extrabold leading-tight text-slate-900 group-hover:text-violet-700">{provider.name}</h3>
                          <p className="mt-1 text-[10px] font-semibold capitalize text-slate-400">{provider.period} · {provider.listingStatus}</p>
                        </div>
                      </div>
                      <span className={cn(
                        "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[9px] font-bold",
                        provider.source.verified ? "bg-emerald-50 text-emerald-700" : hasLinkedSource ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500"
                      )}>
                        {provider.source.verified ? <CheckCircle2 className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                        {provider.source.verified ? "Filing linked" : hasLinkedSource ? "Source linked" : "Coverage gap"}
                      </span>
                    </div>

                    <div className="mb-4 rounded-xl bg-slate-50 p-3.5">
                      <p className="mb-1 text-[9px] font-bold uppercase tracking-widest text-slate-400">Revenue · {provider.revenue?.period ?? "latest available"}</p>
                      <p className="text-[22px] font-extrabold tracking-tight text-slate-900">{formatMetric(provider.revenue)}</p>
                      {provider.source.url && (
                        <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-violet-600">
                          {provider.source.type} <span aria-hidden>·</span> source linked
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <p className="mb-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">Operating Margin</p>
                        <p className="text-[12px] font-extrabold text-slate-800">{margin === null ? "—" : `\${margin.toFixed(1)}%`}</p>
                      </div>
                      <div>
                        <p className="mb-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">Trailing P/E</p>
                        <p className="text-[12px] font-extrabold text-slate-800">{provider.trailingPe === null ? (provider.listingStatus === "private" ? "Private" : "—") : `\${provider.trailingPe.toFixed(2)}x`}</p>
                      </div>
                      <div>
                        <p className="mb-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">Employees</p>
                        <p className="text-[12px] font-extrabold text-slate-800"><WorkforceValue employees={provider.employees} range={provider.employeeRange} /></p>
                      </div>
                    </div>
                    <p className="mt-3 line-clamp-2 text-[11px] leading-relaxed text-slate-500">{provider.description}</p>
                  </div>

                  <div className="mt-auto flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-[11px] font-bold text-slate-500 group-hover:bg-violet-50/60 group-hover:text-violet-700">
                    <span className="inline-flex items-center gap-1.5"><BriefcaseBusiness className="h-3.5 w-3.5" /> {provider.activeJobs} active job listings · {provider.documents.length} sources</span>
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-5 text-[10px] text-slate-400">
          <span>Each value retains its own reporting period, currency, scope and source. Private-company ratios are shown as unavailable—not zero.</span>
          <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3 w-3" /> {updatedAt ? `Synced \${new Date(updatedAt).toLocaleString()}` : "Connecting to workspace data"} · 60s cache</span>
        </div>
      </div>
    </div>
  );
}
