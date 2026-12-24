"use client";

import { useParams } from "next/navigation";
import { useMemo, useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, ReferenceLine, LabelList,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  PieChart, Pie, Sector, Legend,
} from "recharts";
import {
  ArrowLeft, ExternalLink, TrendingUp, TrendingDown,
  Users, DollarSign, BarChart3, Zap, CheckCircle2,
  AlertCircle, Activity, ChevronRight, PieChart as PieIcon,
  BarChart2, Maximize2, X, Download, Bookmark, BookmarkCheck,
  Trophy, Lightbulb, Info,
} from "lucide-react";
import { formatMetric, formatMillions, formatFinancialFact, type CompetitorFinancials } from "@/data/mockFinancials";
import { useFinancialCurrency } from "@/lib/financial-currency/FinancialCurrencyContext";
import { useFinancialIntelligence } from "@/lib/financials/useFinancialIntelligence";
import { cn } from "@/lib/utils";

// ─── Palette ──────────────────────────────────────────────────────────────────
const BRAND  = "#A05AFF";
const TEAL   = "#4BCBEB";
const GREEN  = "#1BCFB4";
const AMBER  = "#F5A623";
const RED    = "#FF6B6B";
const INDIGO = "#6366F1";

const PEER_COLORS = [
  "#A05AFF","#4BCBEB","#1BCFB4","#F5A623",
  "#FF6B6B","#6366F1","#34D399","#F87171",
  "#60A5FA","#FBBF24","#A78BFA",
];

// ─── localStorage helpers ─────────────────────────────────────────────────────
function getStorageKey(slug: string, chartKey: string) {
  return `fin-chart-type:${slug}:${chartKey}`;
}
function loadDefault(slug: string, chartKey: string): "bar" | "pie" {
  if (typeof window === "undefined") return "bar";
  const v = localStorage.getItem(getStorageKey(slug, chartKey));
  return (v === "pie" ? "pie" : "bar");
}
function saveDefault(slug: string, chartKey: string, type: "bar" | "pie") {
  if (typeof window === "undefined") return;
  localStorage.setItem(getStorageKey(slug, chartKey), type);
}

// ─── Tooltip ──────────────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label, suffix = "" }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#1a1a2e] text-white rounded-2xl shadow-2xl px-5 py-3.5 text-[13px] border border-white/10 backdrop-blur-sm min-w-[160px]">
      <p className="font-extrabold text-white/80 mb-2 text-[11px] uppercase tracking-widest">{label}</p>
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 font-semibold" style={{ color: p.color ?? "#fff" }}>
            <span className="w-2 h-2 rounded-full inline-block" style={{ background: p.color ?? "#fff" }} />
            {p.name}
          </span>
          <span className="font-extrabold text-white">
            {typeof p.value === "number"
              ? p.value >= 1000
                ? `${(p.value / 1000).toFixed(1)}B`
                : `${p.value.toLocaleString("en-US", { maximumFractionDigits: 1 })}${suffix}`
              : "—"}
          </span>
        </div>
      ))}
    </div>
  );
}
function PctTooltip(props: any) { return <ChartTooltip {...props} suffix="%" />; }
function RevTooltip(props: any) { return <ChartTooltip {...props} suffix="M" />; }

// ─── Pie label ────────────────────────────────────────────────────────────────
const RADIAN = Math.PI / 180;
function PieLabel({ cx, cy, midAngle, innerRadius, outerRadius, percent, name, value, isCurrent }: any) {
  if (percent < 0.05) return null;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text x={x} y={y} fill={isCurrent ? "#fff" : "#374151"} textAnchor="middle" dominantBaseline="central"
      style={{ fontSize: 10, fontWeight: 800, fontFamily: "inherit" }}>
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

// ─── Rank badge ───────────────────────────────────────────────────────────────
function RankBadge({ rank, total, ascending = false }: { rank: number; total: number; ascending?: boolean }) {
  const isTop = ascending ? rank === total : rank === 1;
  const color = isTop ? GREEN : rank <= Math.ceil(total / 3) ? BRAND : rank <= Math.ceil((2 * total) / 3) ? AMBER : RED;
  return (
    <div
      className="flex items-center gap-1.5 text-[11px] font-extrabold px-3 py-1 rounded-full border animate-fadein"
      style={{ color, background: `${color}12`, borderColor: `${color}30` }}
    >
      <Trophy className="w-3 h-3" />
      #{rank} of {total}
    </div>
  );
}

// ─── Insight callout ──────────────────────────────────────────────────────────
function InsightCallout({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2.5 mt-4 px-4 py-3 rounded-xl border border-[#A05AFF]/20 bg-[#A05AFF]/5">
      <Lightbulb className="w-4 h-4 mt-0.5 shrink-0" style={{ color: BRAND }} />
      <p className="text-[12px] font-semibold text-gray-700 leading-relaxed">{text}</p>
    </div>
  );
}

// ─── Chart type toggle ────────────────────────────────────────────────────────
function ChartTypeToggle({
  chartKey, slug, value, onChange,
}: {
  chartKey: string; slug: string; value: "bar" | "pie"; onChange: (v: "bar" | "pie") => void;
}) {
  const [savedDefault, setSavedDefault] = useState<"bar" | "pie">(() => loadDefault(slug, chartKey));
  const isDefault = savedDefault === value;

  function handleSetDefault() {
    saveDefault(slug, chartKey, value);
    setSavedDefault(value);
  }

  return (
    <div className="flex items-center gap-2">
      {/* Bar / Pie toggle pill */}
      <div className="relative flex items-center bg-gray-100 rounded-xl p-1 gap-0.5">
        <div
          className="absolute top-1 bottom-1 rounded-lg transition-all duration-200 shadow-sm"
          style={{
            background: "white",
            width: "calc(50% - 2px)",
            left: value === "bar" ? "4px" : "calc(50% + 2px)",
          }}
        />
        <button
          onClick={() => onChange("bar")}
          className={cn(
            "relative z-10 flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors duration-150",
            value === "bar" ? "text-gray-900" : "text-gray-400 hover:text-gray-600"
          )}
          title="Bar chart"
        >
          <BarChart2 className="w-3.5 h-3.5" /> Bar
        </button>
        <button
          onClick={() => onChange("pie")}
          className={cn(
            "relative z-10 flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors duration-150",
            value === "pie" ? "text-gray-900" : "text-gray-400 hover:text-gray-600"
          )}
          title="Pie chart"
        >
          <PieIcon className="w-3.5 h-3.5" /> Pie
        </button>
      </div>

      {/* Set as default */}
      <button
        onClick={handleSetDefault}
        title={isDefault ? "This is your default view" : "Set as default view"}
        className={cn(
          "flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg border transition-all duration-150",
          isDefault
            ? "text-emerald-600 bg-emerald-50 border-emerald-200"
            : "text-gray-400 bg-gray-50 border-gray-200 hover:text-[#A05AFF] hover:border-[#A05AFF]/30"
        )}
      >
        {isDefault ? <BookmarkCheck className="w-3 h-3" /> : <Bookmark className="w-3 h-3" />}
        {isDefault ? "Default" : "Set default"}
      </button>
    </div>
  );
}

// ─── Fullscreen modal ─────────────────────────────────────────────────────────
function FullscreenModal({ title, subtitle, onClose, children }: {
  title: string; subtitle?: string; onClose: () => void; children: React.ReactNode;
}) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(6px)" }}>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden
        animate-modal-in border border-gray-200">
        <div className="flex items-start justify-between px-8 py-5 border-b border-gray-100">
          <div>
            <h3 className="text-[18px] font-extrabold text-gray-900">{title}</h3>
            {subtitle && <p className="text-[12px] text-gray-400 font-medium mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-gray-200 transition-colors">
            <X className="w-4 h-4 text-gray-600" />
          </button>
        </div>
        <div className="flex-1 overflow-auto px-8 py-6">{children}</div>
      </div>
    </div>
  );
}

// ─── Peer flyout ──────────────────────────────────────────────────────────────
function PeerFlyout({ peer, onClose }: { peer: CompetitorFinancials | null; onClose: () => void }) {
  if (!peer) return null;
  const margin =
    peer.adjustedOperatingMargin ?? peer.adjustedEbitdaMargin ?? peer.ebitdaMargin ?? peer.ebitMargin ?? null;

  return (
    <div className="absolute z-40 top-2 right-2 bg-[#1a1a2e] text-white rounded-2xl shadow-2xl p-4 min-w-[220px]
      border border-white/10 backdrop-blur-xl animate-fadein"
      onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-[13px] font-extrabold text-white">{peer.name}</p>
        <button onClick={onClose} className="text-white/40 hover:text-white">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="space-y-1.5 text-[11px]">
        {[
          { l: "Revenue", v: formatMetric(peer.revenue) },
          { l: "Margin", v: margin != null ? `${margin.toFixed(1)}%` : "—" },
          { l: "Growth", v: peer.revenueGrowth != null ? `${peer.revenueGrowth > 0 ? "+" : ""}${peer.revenueGrowth.toFixed(1)}%` : "—" },
          { l: "Employees", v: peer.employees?.toLocaleString() ?? "—" },
        ].map(r => (
          <div key={r.l} className="flex justify-between">
            <span className="text-white/50 font-semibold">{r.l}</span>
            <span className="text-white font-extrabold">{r.v}</span>
          </div>
        ))}
      </div>
      <a href={peer.source.url} target="_blank" rel="noreferrer"
        className="flex items-center gap-1 text-[10px] font-bold text-[#A05AFF] hover:underline mt-3">
        <ExternalLink className="w-3 h-3" /> View source
      </a>
    </div>
  );
}

// ─── Chart card wrapper ───────────────────────────────────────────────────────
function ChartCard({
  title, subtitle, children, accent = BRAND,
  chartKey, slug, chartType, onChartTypeChange, rank, rankTotal,
  insight, showTypeToggle = true,
}: {
  title: string; subtitle?: string; children: React.ReactNode; accent?: string;
  chartKey: string; slug: string; chartType: "bar" | "pie";
  onChartTypeChange: (key: string, type: "bar" | "pie") => void;
  rank?: number; rankTotal?: number;
  insight?: string;
  showTypeToggle?: boolean;
}) {
  const [fullscreen, setFullscreen] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  // Scroll-in animation
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: 0.1 }
    );
    if (cardRef.current) obs.observe(cardRef.current);
    return () => obs.disconnect();
  }, []);

  // Export to PNG
  const handleExport = useCallback(async () => {
    if (!cardRef.current) return;
    try {
      const { toPng } = await import("html-to-image");
      const url = await toPng(cardRef.current, { quality: 0.95, backgroundColor: "#fff" });
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title.replace(/\s+/g, "-").toLowerCase()}.png`;
      a.click();
    } catch {
      console.warn("Export failed");
    }
  }, [title]);

  const content = (
    <>
      <div className="px-6 pt-6 pb-2">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className="w-1 h-8 rounded-full shrink-0 mt-0.5"
              style={{ background: `linear-gradient(180deg, ${accent}, ${TEAL})` }} />
            <div className="min-w-0">
              <h3 className="text-[16px] font-extrabold text-gray-900 tracking-tight truncate">{title}</h3>
              {subtitle && <p className="text-[11px] font-medium text-gray-400 mt-0.5 leading-relaxed">{subtitle}</p>}
            </div>
          </div>

          {/* Right toolbar */}
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {rank != null && rankTotal != null && (
              <RankBadge rank={rank} total={rankTotal} />
            )}
            {showTypeToggle && (
              <ChartTypeToggle
                chartKey={chartKey}
                slug={slug}
                value={chartType}
                onChange={(v) => onChartTypeChange(chartKey, v)}
              />
            )}
            <button
              onClick={handleExport}
              title="Export as PNG"
              className="w-8 h-8 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-[#A05AFF] hover:text-white text-gray-500 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setFullscreen(true)}
              title="Expand fullscreen"
              className="w-8 h-8 flex items-center justify-center rounded-xl bg-gray-100 hover:bg-[#A05AFF] hover:text-white text-gray-500 transition-all"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="px-4 pb-6 pt-2">
        {children}
        {insight && <InsightCallout text={insight} />}
      </div>
    </>
  );

  return (
    <>
      <div
        ref={cardRef}
        className={cn(
          "bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden relative transition-all duration-700",
          visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
        )}
      >
        {content}
      </div>

      {fullscreen && (
        <FullscreenModal title={title} subtitle={subtitle} onClose={() => setFullscreen(false)}>
          <div style={{ height: "60vh" }}>{children}</div>
          {insight && <InsightCallout text={insight} />}
        </FullscreenModal>
      )}
    </>
  );
}

// ─── KPI metric card ─────────────────────────────────────────────────────────
function KpiCard({
  label, value, sub, accent, icon: Icon, trend,
}: {
  label: string; value: string; sub?: string;
  accent?: string; icon?: any; trend?: "up" | "down" | null;
}) {
  return (
    <div
      className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 hover:shadow-md transition-all group"
      style={{ borderTop: `3px solid ${accent || BRAND}` }}
    >
      {Icon && (
        <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4" style={{ background: `${accent || BRAND}15` }}>
          <Icon className="w-5 h-5" style={{ color: accent || BRAND }} strokeWidth={2.2} />
        </div>
      )}
      <p className="text-[28px] font-extrabold text-gray-900 tracking-tight leading-none">{value}</p>
      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mt-2">{label}</p>
      {sub && (
        <p className="text-[12px] text-gray-500 mt-1 flex items-center gap-1 font-medium">
          {trend === "up" && <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />}
          {trend === "down" && <TrendingDown className="w-3.5 h-3.5 text-red-500" />}
          {sub}
        </p>
      )}
    </div>
  );
}

// ─── Highlight banner ─────────────────────────────────────────────────────────
function Highlight({ text, index }: { text: string; index: number }) {
  const palette = [
    { dot: BRAND,  bg: `${BRAND}08`,  border: `${BRAND}25`  },
    { dot: TEAL,   bg: `${TEAL}08`,   border: `${TEAL}25`   },
    { dot: GREEN,  bg: `${GREEN}08`,  border: `${GREEN}25`  },
    { dot: AMBER,  bg: `${AMBER}08`,  border: `${AMBER}25`  },
  ];
  const c = palette[index % palette.length];
  return (
    <div className="flex items-start gap-3.5 rounded-2xl px-5 py-4 border" style={{ background: c.bg, borderColor: c.border }}>
      <div className="w-2.5 h-2.5 rounded-full mt-1 shrink-0" style={{ background: c.dot }} />
      <p className="text-[14px] font-semibold text-gray-700 leading-relaxed">{text}</p>
    </div>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────
function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-6">
      <h2 className="text-[20px] font-extrabold text-gray-900 tracking-tight">{title}</h2>
      {sub && <p className="text-[13px] text-gray-500 font-medium mt-0.5">{sub}</p>}
    </div>
  );
}

// ─── Axis helpers ─────────────────────────────────────────────────────────────
const axisStyle = { fontSize: 11, fontWeight: 700, fill: "#9ca3af", fontFamily: "inherit" };

// ─── Main page ────────────────────────────────────────────────────────────────
export default function CompetitorFinancialPage() {
  const params = useParams();
  const slug = params?.slug as string;
  const { providers, loading, error, updatedAt, refresh } = useFinancialIntelligence();
  const { formatMetric, formatMillions } = useFinancialCurrency();
  const comp = providers.find((provider) => provider.slug === slug);

  // ── Chart type state (initialized from localStorage) ─────────────────────
  const CHART_KEYS = ["revenue", "margin", "growth", "fcf", "workforce"] as const;
  type ChartKey = typeof CHART_KEYS[number];

  const [chartTypes, setChartTypes] = useState<Record<ChartKey, "bar" | "pie">>(() => ({
    revenue:   "bar",
    margin:    "bar",
    growth:    "bar",
    fcf:       "bar",
    workforce: "bar",
  }));

  // Load from localStorage after mount
  useEffect(() => {
    setChartTypes({
      revenue:   loadDefault(slug, "revenue"),
      margin:    loadDefault(slug, "margin"),
      growth:    loadDefault(slug, "growth"),
      fcf:       loadDefault(slug, "fcf"),
      workforce: loadDefault(slug, "workforce"),
    });
  }, [slug]);

  function handleChartTypeChange(key: string, type: "bar" | "pie") {
    setChartTypes(prev => ({ ...prev, [key]: type }));
  }

  // ── Peer flyout state ─────────────────────────────────────────────────────
  const [flyoutPeer, setFlyoutPeer] = useState<CompetitorFinancials | null>(null);

  // ── Peer datasets ─────────────────────────────────────────────────────────
  const getMargin = (f: CompetitorFinancials) =>
    f.adjustedOperatingMargin ?? f.adjustedEbitdaMargin ?? f.ebitdaMargin ?? f.ebitMargin ?? null;

  const revenueData = useMemo(() =>
    providers
      .filter(f => f.revenue?.value != null)
      .map((f, i) => ({
        name: f.name,
        fullName: f.name,
        value: f.revenue!.value!,
        currency: f.revenue!.currency,
        isCurrent: f.slug === slug,
        slug: f.slug,
        color: PEER_COLORS[i % PEER_COLORS.length],
      }))
      .sort((a, b) => b.value - a.value),
  [slug]);

  const marginData = useMemo(() =>
    providers
      .map((f, i) => ({
        name: f.name,
        fullName: f.name,
        value: getMargin(f),
        isCurrent: f.slug === slug,
        slug: f.slug,
        color: PEER_COLORS[i % PEER_COLORS.length],
      }))
      .filter(d => d.value != null)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0)),
  [slug]);

  const growthData = useMemo(() =>
    providers
      .map(f => ({
        name: f.name,
        fullName: f.name,
        reported: f.revenueGrowth,
        organic: f.organicGrowth,
        isCurrent: f.slug === slug,
        slug: f.slug,
      }))
      .filter(d => d.reported != null || d.organic != null)
      .sort((a, b) => (b.reported ?? b.organic ?? 0) - (a.reported ?? a.organic ?? 0)),
  [slug]);

  const fcfData = useMemo(() =>
    providers
      .filter(f => (f.freeCashFlow ?? f.adjustedFreeCashFlow)?.value != null)
      .map((f, i) => {
        const fcf = f.freeCashFlow ?? f.adjustedFreeCashFlow;
        return {
          name: f.name,
          fullName: f.name,
          value: fcf!.value!,
          isCurrent: f.slug === slug,
          slug: f.slug,
          color: PEER_COLORS[i % PEER_COLORS.length],
        };
      })
      .sort((a, b) => b.value - a.value),
  [slug]);

  const employeeData = useMemo(() =>
    providers
      .filter(f => f.employees != null)
      .map((f, i) => ({
        name: f.name,
        fullName: f.name,
        value: f.employees!,
        isCurrent: f.slug === slug,
        slug: f.slug,
        color: PEER_COLORS[i % PEER_COLORS.length],
      }))
      .sort((a, b) => b.value - a.value),
  [slug]);

  // ── Radar data ────────────────────────────────────────────────────────────
  const radarData = useMemo(() => {
    if (!comp) return [];
    const rev   = comp.revenue?.value ?? 0;
    const maxRev = Math.max(...providers.map(f => f.revenue?.value ?? 0));
    const marg  = getMargin(comp) ?? 0;
    const maxMarg = Math.max(...providers.map(f => getMargin(f) ?? 0));
    const grw   = comp.revenueGrowth ?? comp.organicGrowth ?? 0;
    const maxGrw = Math.max(...providers.map(f => f.revenueGrowth ?? f.organicGrowth ?? 0));
    const fcf   = (comp.freeCashFlow ?? comp.adjustedFreeCashFlow)?.value ?? 0;
    const maxFcf = Math.max(...providers.map(f => (f.freeCashFlow ?? f.adjustedFreeCashFlow)?.value ?? 0));
    const emp   = comp.employees ?? 0;
    const maxEmp = Math.max(...providers.map(f => f.employees ?? 0));
    return [
      { metric: "Revenue Scale",   score: maxRev  ? Math.round((rev  / maxRev)  * 100) : 0 },
      { metric: "Margin Quality",  score: maxMarg ? Math.round((marg / maxMarg) * 100) : 0 },
      { metric: "Revenue Growth",  score: maxGrw  ? Math.round((grw  / maxGrw)  * 100) : 0 },
      { metric: "Cash Generation", score: maxFcf  ? Math.round((fcf  / maxFcf)  * 100) : 0 },
      { metric: "Workforce Scale", score: maxEmp  ? Math.round((emp  / maxEmp)  * 100) : 0 },
    ];
  }, [comp, slug]);

  // ── Waterfall ─────────────────────────────────────────────────────────────
  const profitWaterfall = useMemo(() => {
    if (!comp) return [];
    const rows = [
      { name: "Revenue",           value: comp.revenue?.value ?? null,                          fill: BRAND  },
      { name: "Adj. Op. Profit",   value: comp.adjustedOperatingProfit?.value ?? null,          fill: TEAL   },
      { name: "EBIT / Op. Profit", value: (comp.operatingProfit ?? comp.ebit)?.value ?? null,   fill: GREEN  },
      { name: "EBITDA",            value: (comp.ebitda ?? comp.adjustedEbitda)?.value ?? null,  fill: AMBER  },
      { name: "Net Profit",        value: (comp.netProfitAttributable ?? comp.netProfit)?.value ?? null, fill: INDIGO },
      { name: "Free Cash Flow",    value: (comp.freeCashFlow ?? comp.adjustedFreeCashFlow)?.value ?? null, fill: "#10B981" },
      { name: "Op. Cash Flow",     value: comp.operatingCashFlow?.value ?? null,                fill: "#3B82F6" },
    ].filter(r => r.value != null);
    return rows as { name: string; value: number; fill: string }[];
  }, [comp]);

  // ── Rank computations ─────────────────────────────────────────────────────
  const revRank = useMemo(() => {
    const idx = revenueData.findIndex(d => d.isCurrent);
    return idx >= 0 ? idx + 1 : null;
  }, [revenueData]);

  const marginRank = useMemo(() => {
    const idx = marginData.findIndex(d => d.isCurrent);
    return idx >= 0 ? idx + 1 : null;
  }, [marginData]);

  const fcfRank = useMemo(() => {
    const idx = fcfData.findIndex(d => d.isCurrent);
    return idx >= 0 ? idx + 1 : null;
  }, [fcfData]);

  const workforceRank = useMemo(() => {
    const idx = employeeData.findIndex(d => d.isCurrent);
    return idx >= 0 ? idx + 1 : null;
  }, [employeeData]);

  // ── Smart insights ────────────────────────────────────────────────────────
  const insights = useMemo(() => {
    if (!comp) return {} as Record<string, string>;
    const name = comp.name;

    // Revenue insight
    let revenueInsight = "";
    if (revRank != null) {
      if (revRank === 1) {
        revenueInsight = `${name} leads the current peer set by disclosed revenue.`;
      } else {
        const leader = revenueData[0];
        const ratio = leader.value > 0 && comp.revenue?.value
          ? (leader.value / comp.revenue.value).toFixed(1) : null;
        revenueInsight = `${name} ranks #${revRank} of ${revenueData.length} by revenue. The market leader is ${leader.fullName}${ratio ? `, generating ${ratio}× more revenue` : ""}.`;
      }
    }

    // Margin insight
    let marginInsight = "";
    if (marginRank != null) {
      const compMargin = getMargin(comp) ?? 0;
      if (marginRank === 1) {
        marginInsight = `${name} has the highest margin in the peer set at ${compMargin.toFixed(1)}%, signalling exceptional operational efficiency.`;
      } else {
        const leader = marginData[0];
        const gap = ((leader.value ?? 0) - compMargin).toFixed(1);
        marginInsight = `${name} ranks #${marginRank} of ${marginData.length} by margin. Closing the ${gap}pp gap to leader ${leader.fullName} would represent a significant efficiency opportunity.`;
      }
    }

    // FCF insight
    let fcfInsight = "";
    if (fcfRank != null) {
      if (fcfRank === 1) {
        fcfInsight = `${name} generates the most free cash flow in the competitive set, reflecting strong capital conversion capabilities.`;
      } else {
        const leader = fcfData[0];
        const compFcf = (comp.freeCashFlow ?? comp.adjustedFreeCashFlow)?.value ?? 0;
        const ratio = compFcf > 0 ? (leader.value / compFcf).toFixed(1) : null;
        fcfInsight = `${name} ranks #${fcfRank} of ${fcfData.length} for free cash flow. The leader ${leader.fullName} generates${ratio ? ` ${ratio}× more FCF` : " more FCF"}, suggesting stronger cash conversion.`;
      }
    }

    // Growth insight
    let growthInsight = "";
    const compGrowth = comp.revenueGrowth ?? comp.organicGrowth;
    if (compGrowth != null) {
      const sortedGrowth = [...growthData].sort((a, b) => (b.reported ?? b.organic ?? 0) - (a.reported ?? a.organic ?? 0));
      const gRank = sortedGrowth.findIndex(d => d.isCurrent) + 1;
      if (gRank === 1) {
        growthInsight = `${name} is the fastest-growing company in the current peer set at ${compGrowth > 0 ? "+" : ""}${compGrowth.toFixed(1)}% reported growth.`;
      } else if (gRank > 0) {
        growthInsight = `${name} ranks #${gRank} of ${growthData.length} for revenue growth at ${compGrowth > 0 ? "+" : ""}${compGrowth.toFixed(1)}%. The fastest-growing peer is ${sortedGrowth[0].fullName}.`;
      }
    }

    return { revenue: revenueInsight, margin: marginInsight, fcf: fcfInsight, growth: growthInsight };
  }, [comp, slug, revRank, marginRank, fcfRank, revenueData, marginData, fcfData, growthData]);

  // ── Peer click handler ────────────────────────────────────────────────────
  function handleBarClick(data: any) {
    if (!data?.activePayload?.[0]) return;
    const entry = data.activePayload[0].payload;
    if (entry.isCurrent || !entry.slug) return;
    const peer = providers.find(f => f.slug === entry.slug);
    if (peer) setFlyoutPeer(peer);
  }

  // Loading and genuine not-found states only. Partial/private disclosure no longer blocks this route.
  if (loading && providers.length === 0) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center bg-[#F8F9FC]">
        <div className="flex items-center gap-3 text-[13px] font-semibold text-slate-500">
          <Activity className="h-5 w-5 animate-pulse text-[#A05AFF]" />
          Loading financial records from the active workspace…
        </div>
      </div>
    );
  }

  if (!comp) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center bg-[#F8F9FC] px-6 text-center">
        <h1 className="mb-2 text-2xl font-extrabold text-slate-900">Provider not found in this workspace</h1>
        <p className="mb-6 max-w-lg text-[13px] text-slate-500">{error ?? "This company is not part of the active organization’s tracked competitor set."}</p>
        <Link href="/financials" className="rounded-xl bg-[#A05AFF] px-5 py-2.5 text-[13px] font-bold text-white">← Back to Financials</Link>
      </div>
    );
  }

  const margin = getMargin(comp);
  const marginLabel =
    comp.adjustedOperatingMargin != null ? "Adj. Op. Margin" :
    comp.adjustedEbitdaMargin    != null ? "Adj. EBITDA Margin" :
    comp.ebitdaMargin            != null ? "EBITDA Margin" :
    comp.ebitMargin              != null ? "EBIT Margin" : "Margin";

  // ── Shared chart props ────────────────────────────────────────────────────
  const sharedCardProps = {
    slug,
    onChartTypeChange: handleChartTypeChange,
  };

  return (
    <>
      {/* Global animation styles */}
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes modalIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
        .animate-fadein { animation: fadeIn 0.3s ease forwards; }
        .animate-modal-in { animation: modalIn 0.2s ease forwards; }
      `}</style>

      <div className="flex flex-col min-h-full bg-[#F8F9FC]">

        {/* ── Hero Header ──────────────────────────────────────────────────── */}
        <div className="bg-white border-b border-gray-200 px-8 lg:px-12 py-8 shrink-0">
          <div className="flex items-center gap-2 text-[12px] font-bold text-gray-400 mb-6">
            <Link href="/financials" className="hover:text-[#A05AFF] flex items-center gap-1.5 transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" /> Financial Intelligence
            </Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-gray-700">{comp.name}</span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-8">
            <div className="flex-1">
              <div className="flex items-center flex-wrap gap-3 mb-2">
                <h1 className="text-[38px] font-extrabold text-gray-900 tracking-tight leading-none">{comp.name}</h1>
                {comp.source.verified
                  ? <span className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100"><CheckCircle2 className="w-3.5 h-3.5" /> Verified</span>
                  : <span className="flex items-center gap-1.5 text-[11px] font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-100"><AlertCircle className="w-3.5 h-3.5" /> Estimated</span>
                }
              </div>
              <p className="text-[15px] text-gray-500 font-medium mb-4">{comp.period} · {comp.source.type}</p>
              {comp.source.note && (
                <p className="text-[12px] text-amber-700 bg-amber-50 rounded-xl px-4 py-2 border border-amber-100 max-w-2xl">
                  ⚠️ {comp.source.note}
                </p>
              )}
            </div>

            {/* Hero KPI trio */}
            <div className="flex items-stretch gap-4 shrink-0 flex-wrap">
              <div className="text-center bg-gray-50 rounded-2xl px-7 py-5 border border-gray-100 min-w-[130px]">
                <p className="text-[32px] font-extrabold text-gray-900 tracking-tight leading-none">{formatMetric(comp.revenue)}</p>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-2">Revenue</p>
              </div>
              {margin != null && (
                <div className="text-center rounded-2xl px-7 py-5 border min-w-[130px]" style={{ background: `${BRAND}08`, borderColor: `${BRAND}25` }}>
                  <p className="text-[32px] font-extrabold tracking-tight leading-none" style={{ color: BRAND }}>{margin.toFixed(1)}%</p>
                  <p className="text-[10px] font-bold uppercase tracking-widest mt-2" style={{ color: `${BRAND}99` }}>{marginLabel}</p>
                </div>
              )}
              <div className="text-center bg-gray-50 rounded-2xl px-7 py-5 border border-gray-100 min-w-[130px]">
                <p className="text-[32px] font-extrabold text-gray-900 tracking-tight leading-none">{comp.employees?.toLocaleString() ?? "—"}</p>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-2">Employees</p>
              </div>
            </div>
          </div>

          {/* Growth strip */}
          <div className="mt-6 flex items-center gap-10 flex-wrap">
            {[
              { v: comp.revenueGrowth, l: "Revenue Growth" },
              { v: comp.organicGrowth, l: "Organic Growth" },
              { v: comp.revenueGrowthConstantCurrency, l: "Const. Currency" },
            ].filter(x => x.v != null).map(x => (
              <div key={x.l} className="text-center">
                <p className={cn("text-[26px] font-extrabold", (x.v ?? 0) >= 0 ? "text-emerald-500" : "text-red-500")}>
                  {(x.v ?? 0) >= 0 ? "+" : ""}{x.v!.toFixed(1)}%
                </p>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">{x.l}</p>
              </div>
            ))}
            <a href={comp.source.url} target="_blank" rel="noreferrer"
              className="ml-auto flex items-center gap-1.5 text-[12px] font-bold text-gray-400 hover:text-[#A05AFF] transition-colors">
              <ExternalLink className="w-3.5 h-3.5" /> Source
            </a>
          </div>
        </div>

        {/* ── Page body ───────────────────────────────────────────────────── */}
        <div className="flex-1 px-8 lg:px-12 py-10 space-y-10">

          {/* ── KPI Cards ── */}
          <div>
            <SectionTitle title="Key Performance Indicators" sub={`${comp.name} · latest available reporting period verified data`} />
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5">
              {comp.revenue && <KpiCard label="Revenue" value={formatMetric(comp.revenue)} sub={comp.revenueGrowth != null ? `${comp.revenueGrowth > 0 ? "+" : ""}${comp.revenueGrowth.toFixed(1)}% YoY` : undefined} trend={comp.revenueGrowth != null ? (comp.revenueGrowth >= 0 ? "up" : "down") : null} icon={BarChart3} accent={BRAND} />}
              {margin != null && <KpiCard label={marginLabel} value={`${margin.toFixed(1)}%`} sub="Operating efficiency" icon={TrendingUp} accent={TEAL} />}
              {(comp.freeCashFlow ?? comp.adjustedFreeCashFlow) && <KpiCard label="Free Cash Flow" value={formatMetric(comp.freeCashFlow ?? comp.adjustedFreeCashFlow)} icon={Zap} accent={GREEN} />}
              {(comp.ebitda ?? comp.adjustedEbitda) && <KpiCard label={comp.adjustedEbitda ? "Adj. EBITDA" : "EBITDA"} value={formatMetric(comp.ebitda ?? comp.adjustedEbitda)} sub={(comp.ebitdaMargin ?? comp.adjustedEbitdaMargin) != null ? `${(comp.ebitdaMargin ?? comp.adjustedEbitdaMargin)!.toFixed(1)}% margin` : undefined} icon={Activity} accent={AMBER} />}
              {(comp.netProfitAttributable ?? comp.netProfit) && <KpiCard label="Net Profit" value={formatMetric(comp.netProfitAttributable ?? comp.netProfit)} icon={DollarSign} accent={INDIGO} />}
              {comp.operatingCashFlow && <KpiCard label="Operating Cash Flow" value={formatMetric(comp.operatingCashFlow)} icon={TrendingUp} accent="#3B82F6" />}
              {(comp.netDebt ?? comp.netFinancialDebt) && <KpiCard label="Net Debt" value={formatMetric(comp.netDebt ?? comp.netFinancialDebt)} icon={BarChart3} accent={RED} />}
              {comp.employees && <KpiCard label="Employees" value={comp.employees.toLocaleString()} icon={Users} accent="#7C3AED" />}
              {(comp.ebit ?? comp.operatingProfit) && <KpiCard label="EBIT / Op. Profit" value={formatMetric(comp.ebit ?? comp.operatingProfit)} icon={Activity} accent="#0EA5E9" />}
            </div>
          </div>

          {/* Live data status and one shared set of records across every financial view */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <div className="text-[11px] text-slate-500">
              {error ? <span className="font-semibold text-rose-600">{error}</span> : <>Live workspace data · {comp.facts.length} financial facts · {comp.ratios.length} ratios · {comp.documents.length} linked sources</>}
              {updatedAt && <span className="ml-2 text-slate-400">Synced {new Date(updatedAt).toLocaleString()}</span>}
            </div>
            <button onClick={() => void refresh()} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:border-violet-300 hover:text-violet-700">
              <Activity className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>

          {/* Valuation and market ratios */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <SectionTitle title="Valuation & Financial Ratios" sub="Market-date multiples and reported or calculated operating ratios; private-company P/E remains explicitly unavailable." />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                { label: "Trailing P/E", value: comp.trailingPe === null ? (comp.listingStatus === "private" ? "Not listed" : "—") : comp.trailingPe.toFixed(2) + "x" },
                { label: "Forward P/E", value: comp.forwardPe === null ? (comp.listingStatus === "private" ? "Not listed" : "—") : comp.forwardPe.toFixed(2) + "x" },
                { label: "Market Capitalization", value: formatMetric(comp.marketCap) },
                { label: "Share Price", value: formatMetric(comp.sharePrice) },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-slate-50 p-4">
                  <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">{item.label}</p>
                  <p className="mt-1 text-[18px] font-extrabold text-slate-900">{item.value}</p>
                </div>
              ))}
            </div>
            {comp.ratios.length > 0 ? (
              <div className="mt-5 max-h-[420px] overflow-auto rounded-xl border border-slate-100">
                <table className="w-full min-w-[620px] text-left text-[11px]">
                  <thead className="sticky top-0 bg-slate-50 text-[9px] uppercase tracking-wider text-slate-400">
                    <tr><th className="px-4 py-3">Ratio</th><th className="px-4 py-3">Value</th><th className="px-4 py-3">Period / As of</th><th className="px-4 py-3">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {comp.ratios.map((ratio) => (
                      <tr key={ratio.id}>
                        <td className="px-4 py-3 font-semibold text-slate-700">{ratio.metric_code.replace(/_/g, " ")}</td>
                        <td className="px-4 py-3 font-extrabold text-slate-900">
                          {ratio.numeric_value === null ? "Not publicly available" : ratio.unit === "percent" ? ratio.numeric_value.toFixed(2) + "%" : ratio.numeric_value.toFixed(2) + "x"}
                        </td>
                        <td className="px-4 py-3 text-slate-500">{ratio.fiscal_period ?? ratio.as_of_date ?? ratio.period_type}</td>
                        <td className="px-4 py-3 text-slate-500">{ratio.calculation_status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="mt-4 text-[12px] text-slate-400">No public valuation or operating ratios are available for this provider yet.</p>}
          </section>

          {/* Workforce and hiring intelligence */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <SectionTitle title="Workforce & Talent" sub="Reported employee counts retain their reporting basis and date. Parent-company headcount is labelled separately from a subsidiary." />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                { label: "Employees", value: comp.employees !== null ? comp.employees.toLocaleString() : (comp.employeeRange ?? "Not disclosed") },
                { label: "Contingent Workers", value: comp.contingentWorkers !== null ? comp.contingentWorkers.toLocaleString() : "Not disclosed" },
                { label: "Active Job Listings", value: comp.activeJobs.toLocaleString() },
                { label: "Reporting Basis", value: comp.employeeBasis ?? "No source note" },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-slate-50 p-4">
                  <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">{item.label}</p>
                  <p className="mt-1 text-[15px] font-extrabold text-slate-900">{item.value}</p>
                </div>
              ))}
            </div>
            {comp.profileNotes && <p className="mt-4 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">{comp.profileNotes}</p>}
            <p className="mt-3 text-[10px] text-slate-400">{comp.employeeAsOf ? "Headcount disclosure date: " + comp.employeeAsOf + ". " : ""}{comp.employeeBasis ?? "Workforce count not disclosed by reviewed sources."}</p>
          </section>

          {/* Every source-linked financial fact is visible, not trapped in the database */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <SectionTitle title="Reported Financial Data" sub="Underlying facts from annual reports, issuer releases and market-data snapshots, with each source and period retained." />
            {comp.facts.length > 0 ? (
              <div className="max-h-[560px] overflow-auto rounded-xl border border-slate-100">
                <table className="w-full min-w-[720px] text-left text-[11px]">
                  <thead className="sticky top-0 bg-slate-50 text-[9px] uppercase tracking-wider text-slate-400">
                    <tr><th className="px-4 py-3">Metric</th><th className="px-4 py-3">Reported value</th><th className="px-4 py-3">Reporting period</th><th className="px-4 py-3">Source / section</th><th className="px-4 py-3">Basis</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {comp.facts.map((fact) => (
                      <tr key={fact.id}>
                        <td className="px-4 py-3 font-semibold capitalize text-slate-700">{fact.metric_name}</td>
                        <td className="px-4 py-3 font-extrabold text-slate-900">{formatFinancialFact(fact)}</td>
                        <td className="px-4 py-3 text-slate-500">{fact.fiscal_period ?? fact.period_end ?? fact.period_type}</td>
                        <td className="px-4 py-3 text-slate-500">
                          {fact.source_url ? <a href={fact.source_url} target="_blank" rel="noreferrer" className="font-semibold text-violet-600 hover:underline">{fact.source_name ?? fact.source_section ?? "Open source"}</a> : (fact.source_section ?? "—")}
                        </td>
                        <td className="px-4 py-3 text-slate-500">{fact.is_reported ? "Issuer / filed" : "Market data / derived"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="text-[12px] text-slate-400">No attributable numeric financial facts were found. The provider profile and source-coverage status remain available above.</p>}
          </section>

          {/* Linked source documents */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <SectionTitle title="Source Documents & Verification" sub="Documents connected to this provider in the financial intelligence registry." />
            {comp.documents.length > 0 ? (
              <div className="space-y-2">
                {comp.documents.map((document) => (
                  <a key={document.id} href={document.canonical_url} target="_blank" rel="noreferrer" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 px-4 py-3 hover:border-violet-200 hover:bg-violet-50/40">
                    <span className="min-w-0">
                      <span className="block text-[12px] font-bold text-slate-800">{document.title}</span>
                      <span className="mt-1 block text-[10px] capitalize text-slate-400">{document.document_type.replace(/_/g, " ")} · {document.document_date ?? "Undated"} · {document.publisher ?? "Publisher not recorded"}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-violet-600">{document.extraction_status} <ExternalLink className="h-3 w-3" /></span>
                  </a>
                ))}
              </div>
            ) : <p className="text-[12px] text-slate-400">No financial documents are currently connected. This does not block the provider page.</p>}
          </section>

          {/* ── P&L Waterfall ── */}
          {profitWaterfall.length >= 2 && (
            <ChartCard
              title="Income Cascade"
              subtitle={`From Revenue down through each profit metric · ${comp.name} · latest available reporting period`}
              accent={BRAND}
              chartKey="waterfall"
              chartType={chartTypes.revenue}
              showTypeToggle={false}
              {...sharedCardProps}
            >
              <div style={{ width: "100%", height: 380 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={profitWaterfall} margin={{ top: 24, right: 24, left: 24, bottom: 16 }}>
                    <CartesianGrid strokeDasharray="4 4" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="name" tick={axisStyle} axisLine={false} tickLine={false} />
                    <YAxis tick={axisStyle} axisLine={false} tickLine={false} tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(0)}B` : `${v}M`} />
                    <Tooltip content={<RevTooltip />} cursor={{ fill: "#f8fafc" }} />
                    <Bar dataKey="value" name="Amount" radius={[8, 8, 0, 0]}>
                      {profitWaterfall.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} />
                      ))}
                      <LabelList
                        dataKey="value"
                        position="top"
                        formatter={(v: any) => typeof v === "number" ? (v >= 1000 ? `${(v / 1000).toFixed(1)}B` : `${v.toLocaleString()}M`) : ""}
                        style={{ fontSize: 11, fontWeight: 800, fill: "#374151" }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          )}

          {/* ── Revenue vs Peers ── */}
          <div className="relative" onClick={() => setFlyoutPeer(null)}>
            <ChartCard
              title="Revenue vs Peers"
              subtitle="All tracked providers · latest available reporting period · Click a peer bar to see quick stats"
              accent={BRAND}
              chartKey="revenue"
              chartType={chartTypes.revenue}
              rank={revRank ?? undefined}
              rankTotal={revenueData.length}
              insight={insights.revenue}
              {...sharedCardProps}
            >
              {chartTypes.revenue === "bar" ? (
                <div style={{ width: "100%", height: 420 }} className="relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueData} margin={{ top: 24, right: 24, left: 24, bottom: 70 }} onClick={handleBarClick}>
                      <defs>
                        <linearGradient id="barCurrent" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={BRAND} stopOpacity={1} />
                          <stop offset="100%" stopColor="#6d28d9" stopOpacity={0.9} />
                        </linearGradient>
                        <linearGradient id="barPeer" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#d1d5db" stopOpacity={0.8} />
                          <stop offset="100%" stopColor="#e5e7eb" stopOpacity={0.6} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="4 4" stroke="#f1f5f9" vertical={false} />
                      <XAxis dataKey="name" tick={axisStyle} angle={-40} textAnchor="end" interval={0} height={70} axisLine={false} tickLine={false} />
                      <YAxis tick={axisStyle} axisLine={false} tickLine={false} tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(0)}B` : `${v}M`} />
                      <Tooltip content={<RevTooltip />} cursor={{ fill: "#f8fafc" }} />
                      <Bar dataKey="value" name="Revenue" radius={[8, 8, 0, 0]} style={{ cursor: "pointer" }}>
                        {revenueData.map((entry, i) => (
                          <Cell key={i} fill={entry.isCurrent ? "url(#barCurrent)" : "url(#barPeer)"}
                            style={{ cursor: entry.isCurrent ? "default" : "pointer" }} />
                        ))}
                        <LabelList
                          dataKey="value"
                          position="top"
                          formatter={(v: any) => typeof v === "number" ? (v >= 1000 ? `${(v / 1000).toFixed(1)}B` : `${v.toLocaleString()}M`) : ""}
                          style={{ fontSize: 10, fontWeight: 800, fill: "#6b7280" }}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                  {flyoutPeer && <PeerFlyout peer={flyoutPeer} onClose={() => setFlyoutPeer(null)} />}
                </div>
              ) : (
                <div style={{ width: "100%", height: 420 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={revenueData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={160}
                        labelLine={false}
                        label={PieLabel}
                      >
                        {revenueData.map((entry, i) => (
                          <Cell key={i}
                            fill={entry.isCurrent ? BRAND : PEER_COLORS[i % PEER_COLORS.length]}
                            stroke={entry.isCurrent ? "#fff" : "transparent"}
                            strokeWidth={entry.isCurrent ? 3 : 0}
                            opacity={entry.isCurrent ? 1 : 0.7}
                          />
                        ))}
                      </Pie>
                      <Tooltip content={<RevTooltip />} />
                      <Legend
                        formatter={(value) => <span style={{ fontSize: 11, fontWeight: 700, color: "#6b7280" }}>{value}</span>}
                        iconSize={10}
                        iconType="circle"
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartCard>
          </div>

          {/* ── Margin vs Peers ── */}
          {marginData.length > 1 && (
            <div className="relative" onClick={() => setFlyoutPeer(null)}>
              <ChartCard
                title="Operating Margin vs Peers"
                subtitle="Best available margin metric per company · latest available reporting period · No universal industry benchmark applied · Click a peer bar to see quick stats"
                accent={TEAL}
                chartKey="margin"
                chartType={chartTypes.margin}
                rank={marginRank ?? undefined}
                rankTotal={marginData.length}
                insight={insights.margin}
                {...sharedCardProps}
              >
                {chartTypes.margin === "bar" ? (
                  <div style={{ width: "100%", height: 400 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={marginData} margin={{ top: 24, right: 24, left: 10, bottom: 70 }} onClick={handleBarClick}>
                        <defs>
                          <linearGradient id="marginCurrent" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={BRAND} stopOpacity={1} />
                            <stop offset="100%" stopColor={TEAL} stopOpacity={0.9} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="4 4" stroke="#f1f5f9" vertical={false} />
                        <XAxis dataKey="name" tick={axisStyle} angle={-40} textAnchor="end" interval={0} height={70} axisLine={false} tickLine={false} />
                        <YAxis tick={axisStyle} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} domain={[0, 30]} />
                        <Tooltip content={<PctTooltip />} cursor={{ fill: "#f8fafc" }} />
                        
                        <Bar dataKey="value" name="Margin" radius={[8, 8, 0, 0]} style={{ cursor: "pointer" }}>
                          {marginData.map((entry, i) => (
                            <Cell key={i} fill={entry.isCurrent ? "url(#marginCurrent)" : "#e5e7eb"}
                              style={{ cursor: entry.isCurrent ? "default" : "pointer" }} />
                          ))}
                          <LabelList
                            dataKey="value"
                            position="top"
                            formatter={(v: any) => typeof v === "number" ? `${v.toFixed(1)}%` : ""}
                            style={{ fontSize: 10, fontWeight: 800, fill: "#6b7280" }}
                          />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div style={{ width: "100%", height: 400 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={marginData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={150} labelLine={false} label={PieLabel}>
                          {marginData.map((entry, i) => (
                            <Cell key={i}
                              fill={entry.isCurrent ? BRAND : PEER_COLORS[i % PEER_COLORS.length]}
                              stroke={entry.isCurrent ? "#fff" : "transparent"}
                              strokeWidth={entry.isCurrent ? 3 : 0}
                              opacity={entry.isCurrent ? 1 : 0.7}
                            />
                          ))}
                        </Pie>
                        <Tooltip content={<PctTooltip />} />
                        <Legend formatter={(v) => <span style={{ fontSize: 11, fontWeight: 700, color: "#6b7280" }}>{v}</span>} iconSize={10} iconType="circle" />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </ChartCard>
            </div>
          )}

          {/* ── Revenue Growth ── */}
          {growthData.length > 1 && (
            <ChartCard
              title="Revenue Growth Comparison"
              subtitle="Reported growth vs organic growth · latest available reporting period · Current company highlighted"
              accent={GREEN}
              chartKey="growth"
              chartType={chartTypes.growth}
              insight={insights.growth}
              {...sharedCardProps}
            >
              {chartTypes.growth === "bar" ? (
                <>
                  <div className="flex items-center gap-6 px-4 mb-2">
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm" style={{ background: BRAND }} /><span className="text-[11px] font-bold text-gray-500">Reported Growth</span></div>
                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm" style={{ background: TEAL }} /><span className="text-[11px] font-bold text-gray-500">Organic Growth</span></div>
                  </div>
                  <div style={{ width: "100%", height: 380 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={growthData} margin={{ top: 16, right: 24, left: 10, bottom: 70 }}>
                        <CartesianGrid strokeDasharray="4 4" stroke="#f1f5f9" vertical={false} />
                        <XAxis dataKey="name" tick={axisStyle} angle={-40} textAnchor="end" interval={0} height={70} axisLine={false} tickLine={false} />
                        <YAxis tick={axisStyle} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
                        <Tooltip content={<PctTooltip />} cursor={{ fill: "#f8fafc" }} />
                        <ReferenceLine y={0} stroke="#d1d5db" strokeWidth={1.5} />
                        <Bar dataKey="reported" name="Reported %" radius={[6, 6, 0, 0]} fill={BRAND} fillOpacity={0.85} />
                        <Bar dataKey="organic" name="Organic %" radius={[6, 6, 0, 0]} fill={TEAL} fillOpacity={0.85} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </>
              ) : (
                <div style={{ width: "100%", height: 400 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={growthData.filter(d => d.reported != null).map(d => ({ ...d, value: Math.max(d.reported ?? 0, 0) }))}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={150}
                        labelLine={false}
                        label={PieLabel}
                      >
                        {growthData.map((entry, i) => (
                          <Cell key={i}
                            fill={entry.isCurrent ? BRAND : PEER_COLORS[i % PEER_COLORS.length]}
                            stroke={entry.isCurrent ? "#fff" : "transparent"}
                            strokeWidth={entry.isCurrent ? 3 : 0}
                            opacity={entry.isCurrent ? 1 : 0.7}
                          />
                        ))}
                      </Pie>
                      <Tooltip content={<PctTooltip />} />
                      <Legend formatter={(v) => <span style={{ fontSize: 11, fontWeight: 700, color: "#6b7280" }}>{v}</span>} iconSize={10} iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartCard>
          )}

          {/* ── Free Cash Flow ── */}
          {fcfData.length > 1 && (
            <div className="relative" onClick={() => setFlyoutPeer(null)}>
              <ChartCard
                title="Free Cash Flow vs Peers"
                subtitle="Reported or adjusted FCF · latest available reporting period · Click a peer bar to see quick stats"
                accent={GREEN}
                chartKey="fcf"
                chartType={chartTypes.fcf}
                rank={fcfRank ?? undefined}
                rankTotal={fcfData.length}
                insight={insights.fcf}
                {...sharedCardProps}
              >
                {chartTypes.fcf === "bar" ? (
                  <div style={{ width: "100%", height: 380 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={fcfData} margin={{ top: 24, right: 24, left: 24, bottom: 70 }} onClick={handleBarClick}>
                        <defs>
                          <linearGradient id="fcfCurrent" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={GREEN} stopOpacity={1} />
                            <stop offset="100%" stopColor="#059669" stopOpacity={0.8} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="4 4" stroke="#f1f5f9" vertical={false} />
                        <XAxis dataKey="name" tick={axisStyle} angle={-40} textAnchor="end" interval={0} height={70} axisLine={false} tickLine={false} />
                        <YAxis tick={axisStyle} axisLine={false} tickLine={false} tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(1)}B` : `${v}M`} />
                        <Tooltip content={<RevTooltip />} cursor={{ fill: "#f8fafc" }} />
                        <Bar dataKey="value" name="Free Cash Flow" radius={[8, 8, 0, 0]} style={{ cursor: "pointer" }}>
                          {fcfData.map((entry, i) => (
                            <Cell key={i} fill={entry.isCurrent ? "url(#fcfCurrent)" : "#e5e7eb"}
                              style={{ cursor: entry.isCurrent ? "default" : "pointer" }} />
                          ))}
                          <LabelList
                            dataKey="value"
                            position="top"
                            formatter={(v: any) => typeof v === "number" ? (v >= 1000 ? `${(v / 1000).toFixed(1)}B` : `${v}M`) : ""}
                            style={{ fontSize: 10, fontWeight: 800, fill: "#6b7280" }}
                          />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div style={{ width: "100%", height: 380 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={fcfData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={150} labelLine={false} label={PieLabel}>
                          {fcfData.map((entry, i) => (
                            <Cell key={i}
                              fill={entry.isCurrent ? GREEN : PEER_COLORS[i % PEER_COLORS.length]}
                              stroke={entry.isCurrent ? "#fff" : "transparent"}
                              strokeWidth={entry.isCurrent ? 3 : 0}
                              opacity={entry.isCurrent ? 1 : 0.7}
                            />
                          ))}
                        </Pie>
                        <Tooltip content={<RevTooltip />} />
                        <Legend formatter={(v) => <span style={{ fontSize: 11, fontWeight: 700, color: "#6b7280" }}>{v}</span>} iconSize={10} iconType="circle" />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </ChartCard>
            </div>
          )}

          {/* ── Workforce ── */}
          {employeeData.length > 1 && (
            <div className="relative" onClick={() => setFlyoutPeer(null)}>
              <ChartCard
                title="Workforce Scale vs Peers"
                subtitle="Employee headcount · latest available reporting period · Click a peer bar to see quick stats"
                accent={INDIGO}
                chartKey="workforce"
                chartType={chartTypes.workforce}
                rank={workforceRank ?? undefined}
                rankTotal={employeeData.length}
                {...sharedCardProps}
              >
                {chartTypes.workforce === "bar" ? (
                  <div style={{ width: "100%", height: 360 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={employeeData} margin={{ top: 24, right: 24, left: 24, bottom: 70 }} layout="vertical" onClick={handleBarClick}>
                        <CartesianGrid strokeDasharray="4 4" stroke="#f1f5f9" horizontal={false} />
                        <XAxis type="number" tick={axisStyle} axisLine={false} tickLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}K`} />
                        <YAxis type="category" dataKey="name" tick={{ ...axisStyle, fill: "#6b7280" }} width={90} axisLine={false} tickLine={false} />
                        <Tooltip content={<RevTooltip />} cursor={{ fill: "#f8fafc" }} />
                        <Bar dataKey="value" name="Employees" radius={[0, 8, 8, 0]} style={{ cursor: "pointer" }}>
                          {employeeData.map((entry, i) => (
                            <Cell key={i} fill={entry.isCurrent ? INDIGO : "#e5e7eb"} fillOpacity={entry.isCurrent ? 1 : 0.6}
                              style={{ cursor: entry.isCurrent ? "default" : "pointer" }} />
                          ))}
                          <LabelList
                            dataKey="value"
                            position="right"
                            formatter={(v: any) => typeof v === "number" ? `${v.toLocaleString()}` : ""}
                            style={{ fontSize: 10, fontWeight: 800, fill: "#6b7280" }}
                          />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div style={{ width: "100%", height: 400 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={employeeData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={160} labelLine={false} label={PieLabel}>
                          {employeeData.map((entry, i) => (
                            <Cell key={i}
                              fill={entry.isCurrent ? INDIGO : PEER_COLORS[i % PEER_COLORS.length]}
                              stroke={entry.isCurrent ? "#fff" : "transparent"}
                              strokeWidth={entry.isCurrent ? 3 : 0}
                              opacity={entry.isCurrent ? 1 : 0.7}
                            />
                          ))}
                        </Pie>
                        <Tooltip content={<RevTooltip />} />
                        <Legend formatter={(v) => <span style={{ fontSize: 11, fontWeight: 700, color: "#6b7280" }}>{v}</span>} iconSize={10} iconType="circle" />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </ChartCard>
            </div>
          )}

          {/* ── Radar ── */}
          {radarData.length > 0 && radarData.some(d => d.score > 0) && (
            <ChartCard
              title="Competitive Profile Radar"
              subtitle={`${comp.name} scored against the best-in-class peer in each dimension · latest available reporting period`}
              accent={BRAND}
              chartKey="radar"
              chartType="bar"
              showTypeToggle={false}
              {...sharedCardProps}
            >
              <div style={{ width: "100%", height: 420 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData} margin={{ top: 20, right: 60, left: 60, bottom: 20 }}>
                    <PolarGrid stroke="#e5e7eb" strokeDasharray="3 3" />
                    <PolarAngleAxis
                      dataKey="metric"
                      tick={{ fontSize: 12, fontWeight: 700, fill: "#6b7280", fontFamily: "inherit" }}
                    />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9, fill: "#9ca3af" }} tickCount={5} />
                    <Radar
                      name={comp.name}
                      dataKey="score"
                      stroke={BRAND}
                      fill={BRAND}
                      fillOpacity={0.18}
                      strokeWidth={3}
                      dot={{ fill: BRAND, strokeWidth: 2, r: 5 }}
                    />
                    <Tooltip content={<PctTooltip />} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[11px] text-gray-400 text-center pb-2">
                Each axis = score relative to best-performing peer (100 = top of set)
              </p>
            </ChartCard>
          )}

          {/* ── Margin Breakdown ── */}
          {[
            { label: "Adj. Operating Margin",   value: comp.adjustedOperatingMargin },
            { label: "Adj. EBITDA Margin",       value: comp.adjustedEbitdaMargin },
            { label: "EBITDA Margin",            value: comp.ebitdaMargin },
            { label: "EBIT Margin",              value: comp.ebitMargin },
          ].some(m => m.value != null) && (
            <ChartCard
              title="Margin Breakdown"
              subtitle={`All disclosed margin metrics · ${comp.name} · latest available reporting period`}
              accent={TEAL}
              chartKey="margbrk"
              chartType="bar"
              showTypeToggle={false}
              {...sharedCardProps}
            >
              <div className="px-4 space-y-5 pt-4 pb-2">
                {[
                  { label: "Adj. Operating Margin",   value: comp.adjustedOperatingMargin },
                  { label: "Adj. EBITDA Margin",       value: comp.adjustedEbitdaMargin },
                  { label: "EBITDA Margin",            value: comp.ebitdaMargin },
                  { label: "EBIT Margin",              value: comp.ebitMargin },
                ].filter(m => m.value != null).map((m, i) => {
                  const cols = [BRAND, TEAL, GREEN, AMBER];
                  const col = cols[i % cols.length];
                  return (
                    <div key={i}>
                      <div className="flex justify-between mb-2">
                        <span className="text-[14px] font-bold text-gray-700">{m.label}</span>
                        <span className="text-[18px] font-extrabold text-gray-900">{m.value!.toFixed(1)}%</span>
                      </div>
                      <div className="h-4 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min((m.value! / 30) * 100, 100)}%`,
                            background: `linear-gradient(90deg, ${col}, ${col}aa)`,
                          }}
                        />
                      </div>
                      <div className="flex justify-between mt-1">
                        <span className="text-[10px] text-gray-300">0%</span>
                        <span className="text-[10px] text-gray-400 font-medium">No universal concierge benchmark</span>
                        <span className="text-[10px] text-gray-300">30%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </ChartCard>
          )}

          {/* ── Financial Statement ── */}
          <div>
            <SectionTitle title="Financial Statement" sub={`${comp.name} · ${comp.period} · ${comp.source.type}`} />
            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-8 py-4 border-b border-gray-100 bg-gray-50/60">
                <p className="text-[12px] font-extrabold text-gray-500 uppercase tracking-widest">Income & Cash Flow Summary</p>
              </div>
              <div className="divide-y divide-gray-50">
                {[
                  { label: "Revenue",               metric: comp.revenue,                                bold: true  },
                  { label: "Adj. Operating Profit",  metric: comp.adjustedOperatingProfit,               bold: false },
                  { label: "Operating Profit / EBIT",metric: comp.operatingProfit ?? comp.ebit,          bold: false },
                  { label: "EBITDA",                 metric: comp.ebitda ?? comp.adjustedEbitda,         bold: false },
                  { label: "Net Profit",             metric: comp.netProfitAttributable ?? comp.netProfit,bold: false},
                  { label: "Operating Cash Flow",    metric: comp.operatingCashFlow,                     bold: false },
                  { label: "Free Cash Flow",         metric: comp.freeCashFlow ?? comp.adjustedFreeCashFlow, bold: false },
                  { label: "Net Debt",               metric: comp.netDebt ?? comp.netFinancialDebt,      bold: false },
                  { label: "CapEx",                  metric: comp.capex ?? comp.netCapex,                bold: false },
                ].filter(r => r.metric != null && r.metric != undefined).map((row, i) => {
                  const rev = comp.revenue?.value ?? 1;
                  const pct = row.metric?.value && !row.bold && rev ? ((row.metric.value / rev) * 100).toFixed(1) : null;
                  return (
                    <div key={i} className={cn("px-8 py-4 flex items-center justify-between hover:bg-gray-50/40 transition-colors", row.bold && "bg-[#A05AFF]/3")}>
                      <div>
                        <p className={cn("text-[14px] font-semibold text-gray-700", row.bold && "text-[16px] font-extrabold text-gray-900")}>{row.label}</p>
                        {pct && <p className="text-[11px] text-gray-400 mt-0.5">{pct}% of revenue</p>}
                      </div>
                      <p className={cn("text-[15px] font-extrabold text-gray-900", row.bold && "text-[20px]")}>{formatMillions(row.metric ?? null)}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── Intelligence Highlights ── */}
          <div>
            <SectionTitle title="Intelligence Highlights" sub="Key strategic and financial signals derived from disclosed data" />
            <div className="space-y-3">
              {comp.highlights.map((h, i) => <Highlight key={i} text={h} index={i} />)}
            </div>
          </div>

          {/* ── Source ── */}
          <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-8">
            <p className="text-[12px] font-extrabold text-gray-500 uppercase tracking-widest mb-5">Data Source Attribution</p>
            <div className="space-y-3">
              {[
                { l: "Period",  v: comp.period },
                { l: "Type",    v: comp.source.type },
                { l: "Verified", v: comp.source.verified ? "Yes — official source" : "No — estimated / third-party" },
              ].map(r => (
                <div key={r.l} className="flex gap-6">
                  <span className="text-[13px] font-bold text-gray-400 w-20 shrink-0">{r.l}</span>
                  <span className="text-[13px] text-gray-700 font-medium">{r.v}</span>
                </div>
              ))}
              <div className="flex gap-6">
                <span className="text-[13px] font-bold text-gray-400 w-20 shrink-0">Source</span>
                <a href={comp.source.url} target="_blank" rel="noreferrer"
                  className="text-[13px] text-[#A05AFF] font-medium hover:underline flex items-center gap-1 break-all">
                  {comp.source.url}<ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
              {comp.source.note && (
                <div className="mt-4 pt-4 border-t border-gray-100 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <p className="text-[12px] text-amber-700">{comp.source.note}</p>
                </div>
              )}
            </div>
          </div>

          {/* ── Competitor nav ── */}
          <div className="border-t border-gray-200 pt-8">
            <p className="text-[13px] font-extrabold text-gray-700 mb-4">Explore Other Competitors</p>
            <div className="flex flex-wrap gap-2">
              {providers.filter(f => f.slug !== slug).map(f => (
                <Link key={f.slug} href={`/financials/${f.slug}`}
                  className="px-4 py-1.5 rounded-xl border border-gray-200 text-[12px] font-bold text-gray-600 hover:bg-[#A05AFF] hover:text-white hover:border-[#A05AFF] transition-all">
                  {f.name}
                </Link>
              ))}
            </div>
          </div>

        </div>
      </div>
    </>
  );
}
