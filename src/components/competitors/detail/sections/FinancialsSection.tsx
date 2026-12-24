"use client";

import { useMemo } from "react";
import { formatMetric, formatMillions, type CompetitorFinancials } from "@/data/mockFinancials";
import { useFinancialCurrency } from "@/lib/financial-currency/FinancialCurrencyContext";
import { useFinancialIntelligence } from "@/lib/financials/useFinancialIntelligence";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, LabelList, ReferenceLine,
} from "recharts";
import {
  TrendingUp, TrendingDown, Users, DollarSign, Zap,
  ExternalLink, CheckCircle2, AlertCircle, BarChart3,
  Activity, Minus,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const BRAND = "#A05AFF";
const TEAL  = "#4BCBEB";

interface Props {
  competitorSlug: string;
  competitorName: string;
}

function MetricTile({
  label, value, sub, accent, icon: Icon,
}: {
  label: string; value: string; sub?: string; accent?: string; icon?: any;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 hover:shadow-md transition-shadow">
      {Icon && (
        <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2.5" style={{ background: `${accent || BRAND}15` }}>
          <Icon className="w-4 h-4" style={{ color: accent || BRAND }} strokeWidth={2.5} />
        </div>
      )}
      <p className="text-[22px] font-extrabold text-gray-900 tracking-tight leading-none">{value}</p>
      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1.5">{label}</p>
      {sub && <p className="text-[11px] text-gray-500 mt-0.5">{sub}</p>}
    </div>
  );
}

function Highlight({ text, index }: { text: string; index: number }) {
  const dots = [BRAND, TEAL, "#1BCFB4", "#F5A623"];
  const bgs  = [`${BRAND}07`, `${TEAL}07`, "#1BCFB407", "#F5A62307"];
  const borders = [`${BRAND}25`, `${TEAL}25`, "#1BCFB425", "#F5A62325"];
  const i = index % 4;
  return (
    <div className="flex items-start gap-3 rounded-xl px-4 py-3 border" style={{ background: bgs[i], borderColor: borders[i] }}>
      <div className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ background: dots[i] }} />
      <p className="text-[13px] font-semibold text-gray-700 leading-relaxed">{text}</p>
    </div>
  );
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-gray-900 text-white rounded-xl px-4 py-3 shadow-2xl text-[12px] border border-white/10">
      <p className="font-extrabold mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color ?? "#fff" }} className="font-semibold">
          {p.name}: {typeof p.value === "number" ? p.value.toFixed(1) : "—"}
          {p.name?.includes("%") || p.name?.includes("Margin") || p.name?.includes("Growth") ? "%" : ""}
        </p>
      ))}
    </div>
  );
}

export default function FinancialsSection({ competitorSlug, competitorName }: Props) {
  const { providers, loading } = useFinancialIntelligence();
  const { formatMetric, formatMillions } = useFinancialCurrency();
  const comp = providers.find((provider) => provider.slug === competitorSlug);

  // ── Peer comparison data ──────────────────────────────────────────────────

  const revenueData = useMemo(() =>
    providers
      .filter(f => f.revenue !== null)
      .map(f => ({
        name: f.name.replace("TÜV ", "TÜV ").replace("UL Solutions", "UL Sol."),
        revenue: f.revenue!.value,
        isCurrent: f.slug === competitorSlug,
      }))
      .sort((a, b) => (b.revenue ?? 0) - (a.revenue ?? 0)),
  [competitorSlug]);

  const marginData = useMemo(() => {
    const getM = (f: CompetitorFinancials) =>
      f.adjustedOperatingMargin ?? f.adjustedEbitdaMargin ?? f.ebitdaMargin ?? f.ebitMargin ?? null;
    return providers
      .map(f => ({ name: f.name.replace("TÜV ", "TÜV ").replace("UL Solutions", "UL Sol."), margin: getM(f), isCurrent: f.slug === competitorSlug }))
      .filter(d => d.margin !== null)
      .sort((a, b) => (b.margin ?? 0) - (a.margin ?? 0));
  }, [competitorSlug]);

  // ── No data state ─────────────────────────────────────────────────────────

  if (!comp) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center px-6">
        <div className="w-12 h-12 bg-gray-50 border border-gray-200 rounded-xl flex items-center justify-center mb-3">
          <BarChart3 className="w-5 h-5 text-gray-300" />
        </div>
        <p className="text-[13px] font-extrabold text-gray-700 mb-1">{loading ? "Loading financial intelligence…" : "Provider not found in this workspace"}</p>
        <p className="text-[12px] text-gray-400 max-w-xs leading-relaxed mb-4">
          {loading ? "Connecting to live financial records." : <><strong>{competitorName}</strong> is not currently in the active provider universe.</>}
        </p>
        <Link href="/financials" className="px-4 py-2 text-[12px] font-bold text-[#A05AFF] border border-[#A05AFF]/30 rounded-lg hover:bg-[#A05AFF]/5 transition-colors">
          View Financial Intelligence Hub →
        </Link>
      </div>
    );
  }

  const margin =
    comp.adjustedOperatingMargin ??
    comp.adjustedEbitdaMargin ??
    comp.ebitdaMargin ??
    comp.ebitMargin;

  const marginLabel =
    comp.adjustedOperatingMargin != null ? "Adj. Op. Margin" :
    comp.adjustedEbitdaMargin != null ? "Adj. EBITDA Margin" :
    comp.ebitdaMargin != null ? "EBITDA Margin" :
    comp.ebitMargin != null ? "EBIT Margin" : "Margin";

  // ── Statement rows ────────────────────────────────────────────────────────

  const statementRows = [
    { label: "Revenue", metric: comp.revenue, bold: true },
    { label: "Adj. Operating Profit", metric: comp.adjustedOperatingProfit },
    { label: "Operating Profit / EBIT", metric: comp.operatingProfit ?? comp.ebit },
    { label: "EBITDA", metric: comp.ebitda ?? comp.adjustedEbitda },
    { label: "Net Profit", metric: comp.netProfitAttributable ?? comp.netProfit },
    { label: "Operating Cash Flow", metric: comp.operatingCashFlow },
    { label: "Free Cash Flow", metric: comp.freeCashFlow ?? comp.adjustedFreeCashFlow },
    { label: "Net Debt", metric: comp.netDebt ?? comp.netFinancialDebt },
  ].filter(r => r.metric !== null && r.metric !== undefined);

  const revenue = comp.revenue?.value ?? 1;

  return (
    <div className="space-y-6 py-2">

      {/* ── Data Quality Banner ── */}
      <div className={cn(
        "flex items-start gap-3 rounded-xl px-4 py-3 border",
        comp.source.verified
          ? "bg-emerald-50/60 border-emerald-200"
          : "bg-amber-50/60 border-amber-200"
      )}>
        {comp.source.verified
          ? <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
          : <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />}
        <div>
          <p className={cn("text-[12px] font-bold", comp.source.verified ? "text-emerald-700" : "text-amber-700")}>
            {comp.source.verified ? "Verified official source" : "Estimated / third-party source"} · {comp.period} · {comp.source.type}
          </p>
          {comp.source.note && (
            <p className="text-[11px] text-amber-600 mt-0.5">{comp.source.note}</p>
          )}
          {comp.source.url && (
            <a href={comp.source.url} target="_blank" rel="noreferrer"
              className="text-[11px] text-gray-500 hover:text-[#A05AFF] flex items-center gap-1 mt-0.5 transition-colors">
              <ExternalLink className="w-3 h-3" /> {comp.source.url}
            </a>
          )}
        </div>
      </div>

      {/* ── Hero KPI Row ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
        {comp.revenue && (
          <MetricTile
            label="Revenue"
            value={formatMetric(comp.revenue)}
            sub={comp.revenueGrowth != null ? `${comp.revenueGrowth > 0 ? "+" : ""}${comp.revenueGrowth.toFixed(1)}% YoY` : undefined}
            icon={BarChart3} accent={BRAND}
          />
        )}
        {margin != null && (
          <MetricTile label={marginLabel} value={`${margin.toFixed(1)}%`} icon={TrendingUp} accent={TEAL} />
        )}
        {(comp.freeCashFlow ?? comp.adjustedFreeCashFlow) && (
          <MetricTile label="Free Cash Flow" value={formatMetric(comp.freeCashFlow ?? comp.adjustedFreeCashFlow)} icon={Zap} accent="#1BCFB4" />
        )}
        {(comp.ebitda ?? comp.adjustedEbitda) && (
          <MetricTile
            label={comp.adjustedEbitda ? "Adj. EBITDA" : "EBITDA"}
            value={formatMetric(comp.ebitda ?? comp.adjustedEbitda)}
            sub={(comp.ebitdaMargin ?? comp.adjustedEbitdaMargin) != null ? `${(comp.ebitdaMargin ?? comp.adjustedEbitdaMargin)!.toFixed(1)}% margin` : undefined}
            icon={Activity} accent="#F5A623"
          />
        )}
        {(comp.employees !== null || comp.employeeRange) && (
          <MetricTile label="Employees" value={comp.employees !== null ? comp.employees.toLocaleString() : comp.employeeRange!} sub={comp.employeeBasis ?? undefined} icon={Users} accent="#6366F1" />
        )}
        {comp.trailingPe !== null && (
          <MetricTile label="Trailing P/E" value={comp.trailingPe.toFixed(2) + "x"} icon={DollarSign} accent="#6366F1" />
        )}
        {(comp.netDebt ?? comp.netFinancialDebt) && (
          <MetricTile label="Net Debt" value={formatMetric(comp.netDebt ?? comp.netFinancialDebt)} icon={DollarSign} accent="#EF4444" />
        )}
        {comp.organicGrowth != null && (
          <MetricTile label="Organic Growth" value={`+${comp.organicGrowth.toFixed(1)}%`} icon={TrendingUp} accent="#10B981" />
        )}
      </div>

      {/* ── Income Statement ── */}
      {statementRows.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-100 bg-gray-50/50">
            <p className="text-[12px] font-extrabold text-gray-700 uppercase tracking-widest">
              Income & Cash Flow Summary · {comp.period}
            </p>
          </div>
          <div className="divide-y divide-gray-50">
            {statementRows.map((row, i) => {
              const pct = row.metric?.value && !row.bold
                ? ((row.metric.value / revenue) * 100).toFixed(1)
                : null;
              return (
                <div key={i} className={cn("px-5 py-3.5 flex items-center justify-between hover:bg-gray-50/40 transition-colors", row.bold && "bg-[#A05AFF]/3")}>
                  <div>
                    <p className={cn("text-[13px] font-semibold text-gray-700", row.bold && "font-extrabold text-gray-900")}>
                      {row.label}
                    </p>
                    {pct && <p className="text-[11px] text-gray-400 mt-0.5">{pct}% of revenue</p>}
                  </div>
                  <p className={cn("text-[14px] font-extrabold text-gray-900", row.bold && "text-[17px]")}>
                    {formatMillions(row.metric ?? null)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Margin Profile ── */}
      {margin != null && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <p className="text-[12px] font-extrabold text-gray-700 uppercase tracking-widest mb-4">Margin Profile</p>
          <div className="space-y-3.5">
            {[
              { label: "Adj. Operating Margin", value: comp.adjustedOperatingMargin },
              { label: "Adj. EBITDA Margin",    value: comp.adjustedEbitdaMargin },
              { label: "EBITDA Margin",          value: comp.ebitdaMargin },
              { label: "EBIT Margin",            value: comp.ebitMargin },
            ].filter(m => m.value != null).map((m, i) => (
              <div key={i}>
                <div className="flex justify-between mb-1">
                  <span className="text-[12px] font-semibold text-gray-600">{m.label}</span>
                  <span className="text-[12px] font-extrabold text-gray-900">{m.value!.toFixed(1)}%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full" style={{
                    width: `${Math.min((m.value! / 30) * 100, 100)}%`,
                    background: `linear-gradient(90deg, ${BRAND}, ${TEAL})`,
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Peer Revenue Comparison ── */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
        <p className="text-[12px] font-extrabold text-gray-700 uppercase tracking-widest mb-4">
          Revenue vs Peers · FY2025 · {comp.name} highlighted
        </p>
        <ResponsiveContainer width="100%" height={230}>
          <BarChart data={revenueData} margin={{ top: 5, right: 5, left: 5, bottom: 50 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 10, fontWeight: 700, fill: "#9ca3af" }} angle={-35} textAnchor="end" interval={0} />
            <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}B` : `${v}M`} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="revenue" name="Revenue" radius={[5, 5, 0, 0]}>
              {revenueData.map((entry, idx) => (
                <Cell key={idx} fill={entry.isCurrent ? BRAND : "#e5e7eb"} opacity={entry.isCurrent ? 1 : 0.6} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* ── Peer Margin Comparison ── */}
      {marginData.length > 1 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <p className="text-[12px] font-extrabold text-gray-700 uppercase tracking-widest mb-4">
            Operating Margin vs Peers · FY2025 — dashed line = 15% benchmark
          </p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={marginData} margin={{ top: 5, right: 5, left: 5, bottom: 50 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fontWeight: 700, fill: "#9ca3af" }} angle={-35} textAnchor="end" interval={0} />
              <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} tickFormatter={v => `${v}%`} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={15} stroke={TEAL} strokeDasharray="4 4" />
              <Bar dataKey="margin" name="Margin %" radius={[5, 5, 0, 0]}>
                {marginData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.isCurrent ? BRAND : "#e5e7eb"} opacity={entry.isCurrent ? 1 : 0.6} />
                ))}
                <LabelList dataKey="margin" position="top" formatter={(v: any) => typeof v === "number" ? `${v.toFixed(0)}%` : ""} style={{ fontSize: 9, fontWeight: 700, fill: "#6b7280" }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ── Valuation & workforce snapshot ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Trailing P/E", value: comp.trailingPe === null ? (comp.listingStatus === "private" ? "Private" : "—") : comp.trailingPe.toFixed(2) + "x" },
          { label: "Forward P/E", value: comp.forwardPe === null ? (comp.listingStatus === "private" ? "Private" : "—") : comp.forwardPe.toFixed(2) + "x" },
          { label: "Contingent Workers", value: comp.contingentWorkers === null ? "—" : comp.contingentWorkers.toLocaleString() },
          { label: "Active Job Listings", value: comp.activeJobs.toLocaleString() },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-gray-200 bg-white p-4">
            <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">{item.label}</p>
            <p className="mt-1 text-[16px] font-extrabold text-gray-900">{item.value}</p>
          </div>
        ))}
      </div>

      {comp.ratios.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
          <div className="border-b border-gray-100 bg-gray-50/60 px-5 py-3">
            <p className="text-[12px] font-extrabold uppercase tracking-widest text-gray-700">Financial ratios · {comp.name}</p>
          </div>
          <div className="max-h-64 overflow-auto divide-y divide-gray-50">
            {comp.ratios.slice(0, 30).map((ratio) => (
              <div key={ratio.id} className="flex items-center justify-between gap-4 px-5 py-2.5">
                <span className="text-[11px] font-semibold capitalize text-gray-600">{ratio.metric_code.replace(/_/g, " ")}</span>
                <span className="text-[11px] font-extrabold text-gray-900">
                  {ratio.numeric_value === null ? "Not publicly available" : ratio.unit === "percent" ? ratio.numeric_value.toFixed(2) + "%" : ratio.numeric_value.toFixed(2) + "x"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Intelligence Highlights ── */}
      <div>
        <p className="text-[12px] font-extrabold text-gray-700 uppercase tracking-widest mb-3">Intelligence Highlights</p>
        <div className="space-y-2.5">
          {comp.highlights.map((h, i) => <Highlight key={i} text={h} index={i} />)}
        </div>
      </div>

      {/* ── Full Detail Link ── */}
      <div className="pt-2">
        <Link
          href={`/financials/${competitorSlug}`}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-[#A05AFF]/30 text-[13px] font-bold text-[#A05AFF] hover:bg-[#A05AFF]/5 transition-colors"
        >
          <BarChart3 className="w-4 h-4" />
          Open Full Financial Intelligence — {comp.name}
        </Link>
      </div>
    </div>
  );
}
