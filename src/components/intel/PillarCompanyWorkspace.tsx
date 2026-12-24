"use client";

import { useEffect, useMemo, useState, type DragEvent } from "react";
import Link from "next/link";
import {
  Activity, ArrowDown, ArrowLeft, ArrowUp, ArrowUpRight, BarChart3, BriefcaseBusiness, Building2,
  CalendarDays, CheckCircle2, ChevronRight, CircleDollarSign, Cpu, Database, GripVertical, Layers3,
  ExternalLink, FileSearch, Filter, Handshake, Landmark, Lightbulb, Network, Pencil, Save,
  Search, ShieldAlert, Sparkles, Users, X, type LucideIcon,
} from "lucide-react";
import CompanyLogo from "@/components/ui/CompanyLogo";
import type { PillarCompetitor, PillarRecord, PillarWorkspaceData } from "@/lib/intelligence/pillarWorkspace";
import type { TicPillar } from "@/lib/intelligence/ticPillars";
import { getDevelopmentSection } from "@/lib/intelligence/ticPillars";
import { useFinancialCurrency } from "@/lib/financial-currency/FinancialCurrencyContext";
import { createClient } from "@/lib/supabase/client";

type Props = { pillar: TicPillar; initialData: PillarWorkspaceData; organizationId: string };
type Range = "30" | "90" | "365" | "all";

type TabConfig = { id: string; label: string; hint?: string };

const ICONS: Record<string, LucideIcon> = {
  building: Building2, chart: CircleDollarSign, handshake: Handshake, lightbulb: Lightbulb,
  landmark: Landmark, briefcase: BriefcaseBusiness, network: Network, users: Users,
  shield: ShieldAlert, "file-search": FileSearch, cpu: Cpu, "bar-chart": BarChart3,
};

const COLORS: Record<string, { accent: string; soft: string; border: string; bar: string }> = {
  blue: { accent: "#1d4ed8", soft: "bg-blue-50", border: "border-blue-100", bar: "bg-blue-600" },
  emerald: { accent: "#059669", soft: "bg-emerald-50", border: "border-emerald-100", bar: "bg-emerald-600" },
  violet: { accent: "#7c3aed", soft: "bg-violet-50", border: "border-violet-100", bar: "bg-violet-600" },
  amber: { accent: "#b77908", soft: "bg-amber-50", border: "border-amber-100", bar: "bg-amber-500" },
  slate: { accent: "#475569", soft: "bg-slate-100", border: "border-slate-200", bar: "bg-slate-600" },
  cyan: { accent: "#0891b2", soft: "bg-cyan-50", border: "border-cyan-100", bar: "bg-cyan-600" },
  teal: { accent: "#0f9488", soft: "bg-teal-50", border: "border-teal-100", bar: "bg-teal-600" },
  indigo: { accent: "#4f46e5", soft: "bg-indigo-50", border: "border-indigo-100", bar: "bg-indigo-600" },
  rose: { accent: "#e11d48", soft: "bg-rose-50", border: "border-rose-100", bar: "bg-rose-600" },
  purple: { accent: "#9333ea", soft: "bg-purple-50", border: "border-purple-100", bar: "bg-purple-600" },
};

const TABS: Record<string, TabConfig[]> = {
  "business-description": [
    { id: "overview", label: "Overview" }, { id: "profile", label: "Company Profile" },
    { id: "business-lines", label: "Business Lines" }, { id: "markets", label: "Markets & Footprint" },
    { id: "all", label: "All Records" }, { id: "analysis", label: "AI Analysis" },
  ],
  "financial-intelligence": [
    { id: "overview", label: "Overview" }, { id: "metrics", label: "Key Metrics" },
    { id: "segments", label: "Segments" }, { id: "filings", label: "Filings & Sources" },
    { id: "signals", label: "Financial Signals" }, { id: "all", label: "All Records" },
    { id: "analysis", label: "AI Analysis" },
  ],
  "ma-intelligence": [
    { id: "overview", label: "Overview" }, { id: "deals", label: "Deal Flow" },
    { id: "acquisitions", label: "Acquisitions" }, { id: "divestments", label: "Divestments" },
    { id: "partnerships", label: "Partnerships" }, { id: "all", label: "All Records" },
    { id: "analysis", label: "AI Analysis" },
  ],
  "business-insights": [
    { id: "overview", label: "Overview" }, { id: "recent", label: "Recent Developments" },
    { id: "themes", label: "Themes & Trends" }, { id: "hiring", label: "Hiring Signals" }, { id: "all", label: "All Developments" },
    { id: "analysis", label: "AI Analysis" },
  ],
  "commercial-intelligence": [
    { id: "overview", label: "Overview" }, { id: "opportunities", label: "Opportunities" },
    { id: "commercial-moves", label: "Commercial Moves" }, { id: "evidence", label: "Evidence" },
    { id: "all", label: "All Records" }, { id: "analysis", label: "AI Analysis" },
  ],
  "digital-social-intelligence": [
    { id: "overview", label: "Overview" }, { id: "profiles", label: "Social Profiles" },
    { id: "posts", label: "Recent Posts" }, { id: "engagement", label: "Engagement" },
    { id: "all", label: "All Activity" }, { id: "analysis", label: "AI Analysis" },
  ],
  "business-clients-intelligence": [
    { id: "overview", label: "Overview" }, { id: "prospects", label: "Prospect Signals" },
    { id: "evidence", label: "Opportunity Evidence" }, { id: "all", label: "All Opportunities" },
    { id: "analysis", label: "AI Analysis" },
  ],
  "threat-predictive-ai": [
    { id: "overview", label: "Risk Overview" }, { id: "regulatory", label: "Regulatory Watch" },
    { id: "operational", label: "Operational Alerts" }, { id: "all", label: "All Signals" },
    { id: "analysis", label: "AI Analysis" },
  ],
  "corporate-intelligence": [
    { id: "overview", label: "Corporate Profile" }, { id: "governance", label: "Leadership & Ownership" },
    { id: "developments", label: "Corporate Changes" }, { id: "all", label: "All Records" },
    { id: "analysis", label: "AI Analysis" },
  ],
  "technology-intelligence": [
    { id: "overview", label: "Overview" }, { id: "assets", label: "Technology Assets" },
    { id: "stack", label: "Technology Findings" }, { id: "facilities", label: "Facilities" },
    { id: "equipment", label: "Equipment" }, { id: "all", label: "All Records" },
    { id: "analysis", label: "AI Analysis" },
  ],
  "market-competitive": [
    { id: "overview", label: "Market Overview" }, { id: "developments", label: "Market Developments" },
    { id: "position", label: "Company Comparison" }, { id: "themes", label: "Themes & Trends" },
    { id: "all", label: "All Records" }, { id: "analysis", label: "AI Analysis" },
  ],
};

function fmtDate(value: string | null) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}
function safeUrl(value: string | null) {
  if (!value) return null;
  try { const url = new URL(value); return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null; }
  catch { return null; }
}
function inRange(record: PillarRecord, range: Range) {
  if (range === "all") return true;
  const raw = record.date || record.detectedAt;
  if (!raw) return false;
  const date = new Date(raw).getTime();
  return Number.isFinite(date) && date >= Date.now() - Number(range) * 86400000 && date <= Date.now();
}
function pct(part: number, total: number) { return total > 0 ? Math.round(part / total * 100) : 0; }
function attr(record: PillarRecord, key: string) { return record.attributes?.[key] ?? null; }
function numericAttr(record: PillarRecord, key: string) {
  const value = attr(record, key);
  return value == null || value === "" ? null : Number(value);
}

function getRecordHref(record: PillarRecord) {
  if (!record.companySlug) return null;
  const query = new URLSearchParams();
  if (record.sourceTable === "developments" || record.sourceTable === "news_events") {
    query.set("section", getDevelopmentSection(record.category, record.recordType));
    query.set("development", record.id);
  } else if (record.sourceTable.startsWith("social_")) {
    query.set("section", "social"); query.set("record", record.id); query.set("source", record.sourceTable);
  } else {
    query.set("section", record.section || "overview");
    query.set("record", record.id);
  }
  return "/competitors/" + encodeURIComponent(record.companySlug) + "?" + query.toString();
}

function Metric({ icon: Icon, value, label, tone = "blue" }: { icon: LucideIcon; value: string | number; label: string; tone?: string }) {
  const color = COLORS[tone] || COLORS.blue;
  return <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-3 shadow-[0_2px_10px_rgba(15,23,42,.03)]">
    <span className={"flex h-9 w-9 shrink-0 items-center justify-center rounded-xl " + color.soft} style={{ color: color.accent }}><Icon className="h-4 w-4"/></span>
    <div className="min-w-0"><p className="text-[20px] font-black leading-none tracking-tight text-slate-950 tabular-nums">{value}</p><p className="mt-1 text-[12px] font-semibold text-slate-500">{label}</p></div>
  </div>;
}

function Empty({ title, detail }: { title: string; detail: string }) {
  return <div className="flex min-h-[170px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-8 text-center">
    <Database className="h-6 w-6 text-slate-300"/><p className="mt-3 text-[15px] font-extrabold text-slate-800">{title}</p><p className="mt-1 max-w-lg text-[14px] leading-relaxed text-slate-500">{detail}</p>
  </div>;
}

function RecordRow({ record, accent }: { record: PillarRecord; accent: string }) {
  const source = safeUrl(record.sourceUrl);
  const href = getRecordHref(record);
  const target = attr(record, "target");
  const { formatMoney } = useFinancialCurrency();
  const value = numericAttr(record, "value");
  const unit = String(attr(record, "unit") || "");
  const sourceCurrency = String(attr(record, "originalCurrency") || "");
  const isFinancialFact = record.sourceTable === "financial_facts";
  const formattedValue = value == null ? null :
    unit === "currency" ? formatMoney(value, sourceCurrency, { compact: true }) :
    unit === "currency_per_share" ? formatMoney(value, sourceCurrency, { compact: false }) + " / share" :
    unit === "percent" ? value.toFixed(2) + "%" :
    unit === "multiple" ? value.toFixed(2) + "x" :
    value.toLocaleString("en-US") + (unit && unit !== "count" ? " " + unit : "");
  return <article className="rounded-xl border border-slate-200 bg-white p-3 transition hover:border-slate-300 hover:shadow-sm sm:p-4">
    <div className="flex flex-wrap items-center gap-2">
      <span className={"rounded-md px-2 py-1 text-[11px] font-black uppercase tracking-wider " + (COLORS[accent] || COLORS.blue).soft} style={{ color: (COLORS[accent] || COLORS.blue).accent }}>{record.recordType}</span>
      <span className="text-[12px] font-bold text-slate-500">{record.category}</span>
      {record.status && <span className="ml-auto rounded-full bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-500">{record.status.replace(/[_-]+/g, " ")}</span>}
    </div>
    <h4 className="mt-2 text-[15px] font-extrabold leading-snug text-slate-900 sm:text-[14px]">{record.title}</h4>
    {isFinancialFact && formattedValue != null ? (
      <p className="mt-1.5 text-[17px] font-black tabular-nums text-slate-900">{formattedValue}</p>
    ) : record.summary ? (
      <p className="mt-1.5 line-clamp-3 text-[14px] leading-[1.65] text-slate-600">{record.summary}</p>
    ) : null}
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-2.5 text-[11px] font-medium text-slate-400">
      <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3"/>{fmtDate(record.date || record.detectedAt)}</span>
      {record.geography && <span>{record.geography}</span>}
      {record.sourceName && <span>{record.sourceName}</span>}
      {record.confidence != null && <span>{Math.round(record.confidence <= 1 ? record.confidence * 100 : record.confidence)}% confidence</span>}
      {attr(record, "fiscalYear") && <span>FY {attr(record, "fiscalYear")}</span>}
    </div>
    <div className="mt-3 flex flex-wrap gap-2">
      {href && <Link href={href} className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-slate-950 px-3 py-2 text-[11px] font-extrabold text-white hover:bg-blue-800">Open company record <ArrowUpRight className="h-3 w-3"/></Link>}
      {source && <a href={source} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-bold text-slate-600 hover:border-blue-200 hover:text-blue-700">Source evidence <ExternalLink className="h-3 w-3"/></a>}
      {target && <span className="inline-flex items-center rounded-lg bg-violet-50 px-2.5 py-2 text-[11px] font-bold text-violet-700">Target: {String(target)}</span>}
    </div>
  </article>;
}

function Bars({ items, accent, max = 6 }: { items: Array<[string, number]>; accent: string; max?: number }) {
  const color = COLORS[accent] || COLORS.blue;
  const list = items.slice(0, max);
  if (!list.length) return <Empty title="No classified data yet" detail="A category breakdown will appear when source records contain classified values." />;
  const ceiling = Math.max(1, ...list.map((item) => item[1]));
  return <div className="space-y-3">{list.map(([label, value]) => <div key={label}>
    <div className="mb-1.5 flex items-center justify-between gap-2 text-[12px]"><span className="truncate font-semibold text-slate-600">{label}</span><span className="font-extrabold tabular-nums text-slate-800">{value.toLocaleString()}</span></div>
    <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full transition-all" style={{ width: (value / ceiling * 100) + "%", background: color.accent }}/></div>
  </div>)}</div>;
}

function Distribution({ records, keyName, accent, title }: { records: PillarRecord[]; keyName: "category" | "recordType"; accent: string; title: string }) {
  const entries = useMemo(() => {
    const map = new Map<string, number>();
    records.forEach((record) => { const label = record[keyName] || "Unclassified"; map.set(label, (map.get(label) || 0) + 1); });
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [records, keyName]);
  return <section className="rounded-2xl border border-slate-200 bg-white p-4"><div className="mb-4 flex items-center justify-between"><h3 className="text-[14px] font-extrabold text-slate-900">{title}</h3><span className="text-[11px] text-slate-400">{records.length} records</span></div><Bars items={entries} accent={accent}/></section>;
}

function CompanyProfile({ company }: { company: PillarCompetitor }) {
  return <div className="grid gap-3 lg:grid-cols-2">
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center gap-3"><CompanyLogo name={company.name} companyId={company.id} domain={company.domain} logoUrl={company.logoUrl} size={50}/><div><h3 className="text-[14px] font-extrabold text-slate-900">{company.name}</h3><p className="text-[12px] text-slate-500">{company.domain || "Domain not supplied"}</p></div></div>
      <p className="mt-4 text-[14px] leading-[1.75] text-slate-600">{company.description || "A structured company description has not yet been populated in the Lifestyle competitor registry."}</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-slate-50 p-3"><p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Revenue context</p><p className="mt-1 text-[15px] font-extrabold text-slate-800">{company.revenue || "Not supplied"}</p></div>
        <div className="rounded-xl bg-slate-50 p-3"><p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Employees</p><p className="mt-1 text-[15px] font-extrabold text-slate-800">{company.employees || "Not supplied"}</p></div>
      </div>
      {safeUrl(company.website) && <a href={safeUrl(company.website)!} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1 text-[12px] font-bold text-blue-700">Official website <ExternalLink className="h-3 w-3"/></a>}
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-5"><h3 className="text-[14px] font-extrabold text-slate-900">Business lines</h3>
      {company.coreBusiness.length ? <div className="mt-3 flex flex-wrap gap-2">{company.coreBusiness.map((item) => <span key={item} className="rounded-full bg-blue-50 px-3 py-1.5 text-[12px] font-bold text-blue-800">{item}</span>)}</div> : <p className="mt-2 text-[14px] text-slate-400">Business-line data not supplied.</p>}
      <h3 className="mt-5 text-[14px] font-extrabold text-slate-900">Key markets</h3>
      {company.keyMarkets.length ? <div className="mt-3 flex flex-wrap gap-2">{company.keyMarkets.map((item) => <span key={item} className="rounded-full bg-emerald-50 px-3 py-1.5 text-[12px] font-bold text-emerald-800">{item}</span>)}</div> : <p className="mt-2 text-[14px] text-slate-400">Market data not supplied.</p>}
    </section>
  </div>;
}

function FinanceOverview({ records, accent, organizationId, companyId }: {
  records: PillarRecord[];
  accent: string;
  organizationId: string;
  companyId?: string;
}) {
  const { currency, formatMoney } = useFinancialCurrency();
  const facts = records.filter((record) => record.sourceTable === "financial_facts");
  const sources = records.filter((record) => record.sourceTable === "financial_sources");
  const segments = records.filter((record) => record.sourceTable === "financial_segments");
  const signals = records.filter((record) => record.sourceTable === "financial_signals");
  const numeric = facts.filter((record) => numericAttr(record, "value") != null);
  const valuation = numeric.filter((record) => String(attr(record, "unit")) === "multiple");
  const operating = numeric.filter((record) => String(attr(record, "unit")) !== "multiple");
  const displayMetrics = [...operating.slice(0, 18), ...valuation.slice(0, 24)];

  const [layoutOrder, setLayoutOrder] = useState<string[]>([]);
  const [savedLayoutOrder, setSavedLayoutOrder] = useState<string[]>([]);
  const [isEditingLayout, setIsEditingLayout] = useState(false);
  const [isSavingLayout, setIsSavingLayout] = useState(false);
  const [isLayoutReady, setIsLayoutReady] = useState(false);
  const [layoutMessage, setLayoutMessage] = useState("");
  const [draggingMetricId, setDraggingMetricId] = useState<string | null>(null);
  const [dragOverMetricId, setDragOverMetricId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadLayout() {
      setIsLayoutReady(false);
      setLayoutOrder([]);
      setSavedLayoutOrder([]);
      setLayoutMessage("");
      if (!companyId) {
        setIsLayoutReady(true);
        return;
      }
      try {
        const supabase = createClient() as any;
        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (!authData?.user) {
          if (!cancelled) setLayoutMessage("Sign in to load a saved card layout.");
          return;
        }
        const { data, error } = await supabase
          .from("financial_metric_layouts")
          .select("card_order")
          .eq("organization_id", organizationId)
          .eq("user_id", authData.user.id)
          .eq("pillar_slug", "financial-intelligence")
          .eq("company_id", companyId)
          .maybeSingle();
        if (error) throw error;
        const order = Array.isArray(data?.card_order)
          ? data.card_order.filter((id: unknown): id is string => typeof id === "string")
          : [];
        if (!cancelled) {
          setLayoutOrder(order);
          setSavedLayoutOrder(order);
        }
      } catch (error) {
        console.error("[RivalMap] Could not load financial metric layout.", error);
        if (!cancelled) setLayoutMessage("Your saved card layout could not be loaded.");
      } finally {
        if (!cancelled) setIsLayoutReady(true);
      }
    }
    void loadLayout();
    return () => { cancelled = true; };
  }, [organizationId, companyId]);

  const orderedMetrics = [...displayMetrics].sort((a, b) => {
    const aIndex = layoutOrder.indexOf(a.id);
    const bIndex = layoutOrder.indexOf(b.id);
    if (aIndex < 0 && bIndex < 0) return 0;
    if (aIndex < 0) return 1;
    if (bIndex < 0) return -1;
    return aIndex - bIndex;
  });

  const factValue = (record: PillarRecord) => {
    const value = numericAttr(record, "value");
    if (value == null) return "—";
    const unit = String(attr(record, "unit") || "");
    const sourceCurrency = String(attr(record, "originalCurrency") || "");
    if (unit === "currency") return formatMoney(value, sourceCurrency, { compact: true });
    if (unit === "currency_per_share") return formatMoney(value, sourceCurrency, { compact: false }) + " / share";
    if (unit === "percent") return value.toFixed(2) + "%";
    if (unit === "multiple") return value.toFixed(2) + "x";
    return value.toLocaleString("en-US") + (unit && unit !== "count" ? " " + unit : "");
  };

  function updateOrder(fromIndex: number, toIndex: number) {
    if (!isEditingLayout || toIndex < 0 || toIndex >= orderedMetrics.length || fromIndex === toIndex) return;
    const next = orderedMetrics.map((record) => record.id);
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setLayoutOrder(next);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>, targetId: string) {
    event.preventDefault();
    const sourceId = event.dataTransfer.getData("text/plain") || draggingMetricId;
    setDraggingMetricId(null);
    setDragOverMetricId(null);
    if (!sourceId || sourceId === targetId) return;
    const next = orderedMetrics.map((record) => record.id);
    const fromIndex = next.indexOf(sourceId);
    const toIndex = next.indexOf(targetId);
    if (fromIndex < 0 || toIndex < 0) return;
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setLayoutOrder(next);
  }

  function startEditing() {
    setLayoutOrder(orderedMetrics.map((record) => record.id));
    setLayoutMessage("");
    setIsEditingLayout(true);
  }

  function cancelEditing() {
    setLayoutOrder(savedLayoutOrder);
    setIsEditingLayout(false);
    setDraggingMetricId(null);
    setDragOverMetricId(null);
  }

  async function saveLayout() {
    if (!companyId || !organizationId || isSavingLayout) return;
    setIsSavingLayout(true);
    setLayoutMessage("");
    try {
      const supabase = createClient() as any;
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!authData?.user) throw new Error("No authenticated user was found.");
      const nextOrder = orderedMetrics.map((record) => record.id);
      const { error } = await supabase
        .from("financial_metric_layouts")
        .upsert({
          organization_id: organizationId,
          user_id: authData.user.id,
          pillar_slug: "financial-intelligence",
          company_id: companyId,
          card_order: nextOrder,
        }, { onConflict: "organization_id,user_id,pillar_slug,company_id" });
      if (error) throw error;
      setSavedLayoutOrder(nextOrder);
      setLayoutOrder(nextOrder);
      setIsEditingLayout(false);
      setLayoutMessage("Your card order has been saved to your account.");
    } catch (error) {
      console.error("[RivalMap] Could not save financial metric layout.", error);
      setLayoutMessage("We couldn't save this layout. Check that the financial metric layout migration has been applied.");
    } finally {
      setIsSavingLayout(false);
    }
  }

  return <div className="space-y-3">
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      <Metric icon={Database} value={sources.length} label="Financial sources"/>
      <Metric icon={BarChart3} value={facts.length} label="Extracted facts" tone="emerald"/>
      <Metric icon={Layers3} value={segments.length} label="Segments" tone="violet"/>
      <Metric icon={Activity} value={signals.length} label="Financial signals" tone="amber"/>
    </div>

    {numeric.length ? (
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[14px] font-extrabold text-slate-900">Operating & financial metrics</h3>
            <p className="mt-0.5 text-[11px] text-slate-400">Monetary amounts displayed in {currency}; original reporting currency is retained in the source record</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-extrabold text-slate-600">{displayMetrics.length} metrics</span>
            {companyId && !isEditingLayout && (
              <button type="button" onClick={startEditing} disabled={!isLayoutReady} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[11px] font-extrabold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 disabled:cursor-wait disabled:opacity-50">
                <Pencil className="h-3.5 w-3.5"/> {isLayoutReady ? "Edit layout" : "Loading layout…"}
              </button>
            )}
            {companyId && isEditingLayout && (
              <>
                <button type="button" onClick={cancelEditing} disabled={isSavingLayout} className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-[11px] font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50">
                  <X className="h-3.5 w-3.5"/> Cancel
                </button>
                <button type="button" onClick={saveLayout} disabled={isSavingLayout} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-700 px-3 text-[11px] font-extrabold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60">
                  <Save className="h-3.5 w-3.5"/> {isSavingLayout ? "Saving…" : "Save"}
                </button>
              </>
            )}
          </div>
        </div>
        {isEditingLayout && (
          <p className="mb-3 rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-2 text-[11px] font-semibold text-blue-800">
            Drag cards to reorder them. Use the arrows on each card for precise positioning, then save your layout.
          </p>
        )}
        {layoutMessage && <p role="status" className="mb-3 text-[11px] font-semibold text-slate-500">{layoutMessage}</p>}
        <style>{'@keyframes rivalmap-financial-card-shake{0%,100%{transform:translateY(-3px) rotate(-0.4deg)}50%{transform:translateY(-5px) rotate(0.4deg)}} .financial-metric-card--editing{position:relative;border-color:#93c5fd;box-shadow:0 12px 26px rgba(30,64,175,.13);animation:rivalmap-financial-card-shake .24s ease-in-out infinite;cursor:grab}.financial-metric-card--editing:active{cursor:grabbing}@media(prefers-reduced-motion:reduce){.financial-metric-card--editing{animation:none;transform:translateY(-3px)}}'}</style>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {orderedMetrics.map((record, index) => (
            <div
              key={record.id}
              draggable={isEditingLayout}
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", record.id);
                setDraggingMetricId(record.id);
              }}
              onDragOver={(event) => {
                if (!isEditingLayout) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                setDragOverMetricId(record.id);
              }}
              onDrop={(event) => handleDrop(event, record.id)}
              onDragEnd={() => { setDraggingMetricId(null); setDragOverMetricId(null); }}
              style={isEditingLayout ? { animationDelay: ((index % 7) * 35) + "ms" } : undefined}
              className={[
                "relative min-w-0 rounded-xl border border-slate-100 bg-slate-50 p-3 transition",
                isEditingLayout ? "financial-metric-card--editing select-none" : "",
                draggingMetricId === record.id ? "opacity-45" : "",
                dragOverMetricId === record.id ? "ring-2 ring-blue-400 ring-offset-2" : "",
              ].join(" ")}
            >
              {isEditingLayout && (
                <div className="absolute right-2 top-2 z-10 flex items-center gap-0.5 rounded-lg border border-blue-100 bg-white/95 p-0.5 shadow-sm">
                  <span title="Drag to move" className="px-0.5 text-blue-500"><GripVertical className="h-3.5 w-3.5"/></span>
                  <button type="button" aria-label={"Move " + String(attr(record, "metricName") || record.title) + " up"} title="Move up" disabled={index === 0} onClick={() => updateOrder(index, index - 1)} className="rounded p-1 text-slate-500 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-30"><ArrowUp className="h-3 w-3"/></button>
                  <button type="button" aria-label={"Move " + String(attr(record, "metricName") || record.title) + " down"} title="Move down" disabled={index === orderedMetrics.length - 1} onClick={() => updateOrder(index, index + 1)} className="rounded p-1 text-slate-500 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-30"><ArrowDown className="h-3 w-3"/></button>
                </div>
              )}
              <p className={"text-[11px] font-bold uppercase tracking-wider text-slate-400" + (isEditingLayout ? " pr-20" : "")}>{String(attr(record, "metricName") || record.title)}</p>
              <p className="mt-1 text-[17px] font-black tabular-nums text-slate-900">{factValue(record)}</p>
              <p className="mt-1 text-[11px] text-slate-500">{attr(record, "fiscalYear") ? "FY " + attr(record, "fiscalYear") : "Period not supplied"} · {record.status || "Validation not supplied"}</p>
            </div>
          ))}
        </div>
        {!companyId && <p className="mt-2 text-[11px] text-slate-400">Select an individual company to customize and save its metric order.</p>}
      </section>
    ) : (
      <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
        <div className="flex items-start gap-2"><CircleDollarSign className="mt-0.5 h-4 w-4 text-amber-700"/><div><h3 className="text-[14px] font-extrabold text-amber-950">Sources collected; financial extraction is pending</h3><p className="mt-1 text-[12px] leading-relaxed text-amber-900">There are {sources.length} source records for this company, but no normalized financial facts are available yet. Metrics and growth charts will appear after extraction and validation.</p></div></div>
      </section>
    )}

    {segments.length > 0 ? (
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h3 className="mb-3 text-[14px] font-extrabold text-slate-900">Financial segment performance</h3>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {segments.map((record) => {
            const revenue = numericAttr(record, "segmentRevenue");
            const sourceCurrency = String(attr(record, "revenueCurrency") || "");
            const growth = numericAttr(record, "growth");
            const margin = numericAttr(record, "margin");
            return <div key={record.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <p className="text-[12px] font-extrabold text-slate-800">{record.title}</p>
              {revenue != null && <p className="mt-1 text-[17px] font-black tabular-nums text-slate-950">{formatMoney(revenue, sourceCurrency, { compact: true })}</p>}
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
                {growth != null && <span>Growth {growth > 0 ? "+" : ""}{growth.toFixed(1)}%</span>}
                {margin != null && <span>Margin {margin.toFixed(1)}%</span>}
                {attr(record, "fiscalYear") != null && <span>FY {attr(record, "fiscalYear")}</span>}
              </div>
              {record.status === "warning" && <p className="mt-1 text-[10px] font-semibold text-amber-700">Derived / requires analyst review</p>}
            </div>;
          })}
        </div>
      </section>
    ) : (
      <Distribution records={segments} keyName="category" accent={accent} title="Financial segment records"/>
    )}
    <Distribution records={signals} keyName="category" accent={accent} title="Financial signal types"/>
  </div>;
}
function TechOverview({ records, accent }: { records: PillarRecord[]; accent: string }) {
  const assets = records.filter((record) => record.sourceTable === "technology_assets");
  const findings = records.filter((record) => record.sourceTable === "technology_intelligence_findings");
  const facilities = records.filter((record) => record.sourceTable === "industrial_facilities");
  const equipment = records.filter((record) => record.sourceTable === "industrial_equipment_inventory");
  const manufacturers = new Map<string, number>();
  findings.forEach((record) => { const name = String(attr(record,"manufacturer") || record.category || "Unclassified"); manufacturers.set(name,(manufacturers.get(name)||0)+1); });
  return <div className="space-y-3">
    <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4"><Metric icon={Cpu} value={assets.length} label="Observed technology assets"/><Metric icon={Sparkles} value={findings.length} label="Technology findings" tone="violet"/><Metric icon={Building2} value={facilities.length} label="Industrial facilities" tone="teal"/><Metric icon={Database} value={equipment.length} label="Equipment records" tone="amber"/></div>
    <div className="grid gap-3 xl:grid-cols-2"><Distribution records={assets} keyName="category" accent={accent} title="Asset types"/><section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-4 text-[14px] font-extrabold text-slate-900">Observed manufacturers / finding categories</h3><Bars items={[...manufacturers.entries()].sort((a,b)=>b[1]-a[1])} accent={accent}/></section></div>
    <div className="grid gap-3 lg:grid-cols-2"><Distribution records={facilities} keyName="category" accent="teal" title="Facility types"/><Distribution records={equipment} keyName="category" accent="amber" title="Equipment categories"/></div>
  </div>;
}

function MnaOverview({ records, accent }: { records: PillarRecord[]; accent: string }) {
  const deals = records.filter((record) => /acquisition|divest|merger|m&a|buyout|transaction|partnership/i.test(record.category + " " + record.title + " " + record.recordType));
  const byType = new Map<string, number>();
  deals.forEach((record) => byType.set(record.category || record.recordType,(byType.get(record.category || record.recordType)||0)+1));
  return <div className="space-y-3">
    <div className="grid gap-2 sm:grid-cols-3"><Metric icon={Handshake} value={deals.length} label="Deal-related records"/><Metric icon={Activity} value={records.filter((r)=>inRange(r,"365")).length} label="Detected in last 12 months" tone="violet"/><Metric icon={CheckCircle2} value={records.filter((r)=>/completed|closed/i.test(r.status||"")).length} label="Marked completed" tone="emerald"/></div>
    <div className="grid gap-3 xl:grid-cols-[1.2fr_.8fr]"><section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-[14px] font-extrabold text-slate-900">Transaction timeline</h3>{deals.length ? <div className="space-y-3">{deals.slice(0,8).map((record)=> <div key={record.id} className="flex gap-3 border-l-2 border-violet-200 pl-3"><span className="mt-1 h-2 w-2 -translate-x-[18px] rounded-full bg-violet-600"/><div className="-ml-3 min-w-0"><p className="text-[11px] font-semibold text-slate-400">{fmtDate(record.date || record.detectedAt)} · {record.category}</p><p className="mt-1 text-[14px] font-extrabold text-slate-900">{record.title}</p><p className="mt-1 text-[12px] leading-relaxed text-slate-600">{record.summary || "No summary in source record."}</p></div></div>)}</div> : <Empty title="No deal records found" detail="No acquisition, divestment, merger or partnership records are currently linked to this company."/>}</section><section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-4 text-[14px] font-extrabold text-slate-900">Deal activity by category</h3><Bars items={[...byType.entries()].sort((a,b)=>b[1]-a[1])} accent={accent}/></section></div>
  </div>;
}

function GenericOverview({ pillar, records, accent }: { pillar: TicPillar; records: PillarRecord[]; accent: string }) {
  const categories = new Map<string, number>();
  records.forEach((record) => categories.set(record.category || "Unclassified",(categories.get(record.category||"Unclassified")||0)+1));
  const bySource = new Map<string, number>();
  records.forEach((record) => bySource.set(record.recordType,(bySource.get(record.recordType)||0)+1));
  const recent = records.slice(0,6);
  return <div className="space-y-3">
    <div className="grid gap-3 xl:grid-cols-[1fr_1fr]">
      <Distribution records={records} keyName="category" accent={accent} title="Intelligence by category"/>
      <Distribution records={records} keyName="recordType" accent={accent} title="Source coverage"/>
    </div>
    <section className="rounded-2xl border border-slate-200 bg-white p-4"><div className="mb-3 flex items-center justify-between"><div><h3 className="text-[14px] font-extrabold text-slate-900">Recent {pillar.shortName} intelligence</h3><p className="mt-1 text-[11px] text-slate-400">Company-linked records, newest first</p></div><span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-500">{recent.length} shown</span></div>{recent.length ? <div className="grid gap-2 lg:grid-cols-2">{recent.map((record)=><RecordRow key={record.sourceTable+record.id} record={record} accent={accent}/>)}</div> : <Empty title="No records for this company yet" detail="The company remains in the Lifestyle directory. This pillar will populate as its source feeds are connected."/>}</section>
  </div>;
}

function AnalysisView({ pillar, company, records, coverageNote }: { pillar: TicPillar; company?: PillarCompetitor; records: PillarRecord[]; coverageNote: string }) {
  const sourced = records.filter((record)=>Boolean(safeUrl(record.sourceUrl))).length;
  const pending = records.filter((record)=>/pending|queued|awaiting/i.test(record.status||"")).length;
  const recent = records.filter((record)=>inRange(record,"30")).length;
  const types = new Map<string,number>();
  records.forEach((r)=>types.set(r.recordType,(types.get(r.recordType)||0)+1));
  return <div className="space-y-3">
    <section className="relative overflow-hidden rounded-2xl border border-[#30275b] bg-[#14112c] p-5 text-white">
      <div className="flex flex-wrap items-start justify-between gap-4"><div className="max-w-2xl"><span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/20 bg-emerald-200/10 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-200"><Sparkles className="h-3 w-3"/> Evidence-led analysis</span><h2 className="mt-3 text-[19px] font-black"> {pillar.name} · {company?.name || "All companies"}</h2><p className="mt-2 text-[14px] leading-[1.8] text-violet-100/75">A structured reading of the connected records. No unsupported growth, market-share or risk claims are inferred from record volume.</p></div><div className="rounded-xl border border-white/10 bg-white/[.06] px-4 py-3"><p className="text-[11px] font-bold uppercase tracking-wider text-violet-100/60">Records in view</p><p className="mt-1 text-[25px] font-black tabular-nums">{records.length.toLocaleString()}</p></div></div>
      <div className="mt-5 grid gap-2 sm:grid-cols-3"><div className="rounded-xl border border-white/10 bg-white/[.06] p-3"><p className="text-[11px] text-violet-100/60">Last 30 days</p><p className="mt-1 text-xl font-black">{recent}</p></div><div className="rounded-xl border border-white/10 bg-white/[.06] p-3"><p className="text-[11px] text-violet-100/60">Source URL coverage</p><p className="mt-1 text-xl font-black">{pct(sourced,records.length)}%</p></div><div className="rounded-xl border border-white/10 bg-white/[.06] p-3"><p className="text-[11px] text-violet-100/60">Pending / unverified</p><p className="mt-1 text-xl font-black">{pending}</p></div></div>
    </section>
    <div className="grid gap-3 lg:grid-cols-2"><Distribution records={records} keyName="recordType" accent={pillar.accent} title="Connected source mix"/><section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-[14px] font-extrabold text-slate-900">Coverage interpretation</h3><p className="text-[14px] leading-[1.8] text-slate-600">{coverageNote}</p><p className="mt-3 rounded-xl border border-amber-100 bg-amber-50 p-3 text-[12px] leading-relaxed text-amber-900">An empty company/pillar view means no linked records were returned from the connected sources. It does not prove that the activity is absent in the real world.</p></section></div>
    <section className="rounded-2xl border border-violet-100 bg-violet-50/60 p-4"><h3 className="text-[14px] font-extrabold text-violet-950">Generative analysis status</h3><p className="mt-1 text-[12px] leading-relaxed text-violet-900/75">This screen is evidence-led. A generative AI provider is not connected to this demo experience, so it does not present these summaries as live LLM analysis.</p></section>
  </div>;
}

function TabRecords({ records, accent, emptyTitle = "No records in this view" }: { records: PillarRecord[]; accent: string; emptyTitle?: string }) {
  return records.length ? <div className="grid gap-2 xl:grid-cols-2">{records.map((record)=><RecordRow key={record.sourceTable+record.id} record={record} accent={accent}/>)}</div> : <Empty title={emptyTitle} detail="No matching company-linked source records are currently available for this section."/>;
}

function InsightsOverview({ pillar, records, accent }: { pillar: TicPillar; records: PillarRecord[]; accent: string }) {
  const recent = records.slice(0, 8);
  const hiring = records.filter((record) => record.sourceTable === "hiring_jobs");
  const developments = records.filter((record) => record.sourceTable === "developments" || record.sourceTable === "news_events");
  return <div className="space-y-3">
    <div className="grid gap-2 sm:grid-cols-3">
      <Metric icon={Activity} value={developments.length} label="Company developments"/>
      <Metric icon={Users} value={hiring.length} label="Hiring signals" tone="violet"/>
      <Metric icon={Database} value={records.length} label="Connected intelligence" tone="teal"/>
    </div>
    <div className="grid gap-3 xl:grid-cols-[.85fr_1.15fr]">
      <Distribution records={records} keyName="category" accent={accent} title="Development themes"/>
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="mb-3 flex items-center justify-between"><h3 className="text-[14px] font-extrabold text-slate-900">Recent company activity</h3><span className="text-[11px] text-slate-400">{recent.length} latest</span></div>
        {recent.length ? <div className="space-y-2">{recent.map((record) => <RecordRow key={record.sourceTable+record.id} record={record} accent={accent}/>)}</div> : <Empty title="No recent activity linked" detail="No developments or hiring records are currently attached to this company."/>}
      </section>
    </div>
  </div>;
}

function CommercialOverview({ records, accent, company, unassignedCount }: { records: PillarRecord[]; accent: string; company?: PillarCompetitor; unassignedCount: number }) {
  const opportunities = records.filter((record) => record.sourceTable === "sales_opportunities");
  const evidence = records.filter((record) => record.sourceTable === "opportunity_evidence");
  const moves = records.filter((record) => record.sourceTable === "developments");
  return <div className="space-y-3">
    <div className="grid gap-2 sm:grid-cols-3"><Metric icon={BriefcaseBusiness} value={opportunities.length} label="Opportunity records"/><Metric icon={FileSearch} value={evidence.length} label="Evidence records" tone="violet"/><Metric icon={Handshake} value={moves.length} label="Commercial developments" tone="teal"/></div>
    {opportunities.length || evidence.length ? <section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-[14px] font-extrabold text-slate-900">Commercial opportunity signals</h3><TabRecords records={[...opportunities,...evidence].slice(0,8)} accent={accent}/></section> : <Empty title="No company-linked commercial opportunities" detail={company ? "The current Lifestyle opportunity records are not attributed to "+company.name+". They are kept in the workspace-wide pool until a source establishes a competitor relationship." : "No commercial opportunities are currently available in this workspace."}/>}
    {company && unassignedCount>0 && <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-3 text-[12px] leading-relaxed text-amber-900">{unassignedCount} records across this pillar's source set do not have a verified company match. Switch to All Companies to inspect workspace-wide records without assigning them to the wrong competitor.</div>}
    <Distribution records={moves} keyName="category" accent={accent} title="Commercial movement categories"/>
  </div>;
}

function ClientsOverview({ records, accent, company, isAll }: { records: PillarRecord[]; accent: string; company?: PillarCompetitor; isAll: boolean }) {
  const leads = records.filter((record) => record.sourceTable === "sales_opportunities");
  const evidence = records.filter((record) => record.sourceTable === "opportunity_evidence");
  return <div className="space-y-3">
    <div className="grid gap-2 sm:grid-cols-3"><Metric icon={Users} value={leads.length} label="Prospective buyer signals"/><Metric icon={FileSearch} value={evidence.length} label="Evidence items" tone="violet"/><Metric icon={Activity} value={leads.filter((record)=>Number(attr(record,"score"))>=70).length} label="Higher-scored leads" tone="teal"/></div>
    {leads.length ? <section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-[14px] font-extrabold text-slate-900">Prospect and buyer signals</h3><TabRecords records={leads} accent={accent}/></section> : <Empty title={isAll ? "No prospective-buyer records available" : "No prospect records attributed to this company"} detail={company ? "Prospect records are not direct proof of an existing client relationship. The current source does not link this opportunity to "+company.name+"." : "No opportunity or buyer signals are connected to the workspace at present."}/>}
    {evidence.length>0 && <section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-[14px] font-extrabold text-slate-900">Opportunity evidence</h3><TabRecords records={evidence} accent={accent}/></section>}
  </div>;
}

function ThreatOverview({ records, accent }: { records: PillarRecord[]; accent: string }) {
  const regulatory = records.filter((record)=>record.sourceTable==="developments" && /regulat|compliance|legal|sustainab|penalty/i.test(record.category+" "+record.title));
  const operational = records.filter((record)=>record.sourceTable==="intelligence_notifications");
  const urgent = records.filter((record)=>/critical|high|urgent/i.test(String(attr(record,"priority")||record.status||"")));
  return <div className="space-y-3">
    <div className="grid gap-2 sm:grid-cols-3"><Metric icon={ShieldAlert} value={records.length} label="Risk watchlist records" tone="rose"/><Metric icon={Landmark} value={regulatory.length} label="Regulatory candidates" tone="amber"/><Metric icon={Activity} value={operational.length} label="Operational alerts" tone="violet"/></div>
    <div className="grid gap-3 xl:grid-cols-2"><Distribution records={records} keyName="category" accent={accent} title="Risk and regulatory themes"/><section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-2 text-[14px] font-extrabold text-slate-900">Priority / severity labels</h3>{urgent.length ? <TabRecords records={urgent.slice(0,5)} accent={accent}/> : <p className="rounded-xl bg-slate-50 p-3 text-[12px] leading-relaxed text-slate-500">No records currently carry an explicit high / critical priority label. No synthetic risk score is calculated.</p>}</section></div>
    <section className="rounded-xl border border-amber-100 bg-amber-50/70 p-3 text-[12px] leading-relaxed text-amber-900">These are regulatory and operational-risk candidates derived from connected source records, not validated predictions or probability-of-risk scores.</section>
  </div>;
}

function CorporateOverview({ records, company, accent }: { records: PillarRecord[]; company?: PillarCompetitor; accent: string }) {
  const board = records.filter((record)=>record.sourceTable==="governance_board_members");
  const executives = records.filter((record)=>record.sourceTable==="governance_executives");
  const shareholders = records.filter((record)=>record.sourceTable==="governance_shareholders");
  const changes = records.filter((record)=>record.sourceTable==="developments");
  return <div className="space-y-3">
    {company && <CompanyProfile company={company}/>}
    <div className="grid gap-2 sm:grid-cols-4"><Metric icon={Landmark} value={board.length} label="Board records"/><Metric icon={Users} value={executives.length} label="Executive records" tone="violet"/><Metric icon={Layers3} value={shareholders.length} label="Shareholder records" tone="teal"/><Metric icon={Activity} value={changes.length} label="Corporate developments" tone="amber"/></div>
    <Distribution records={records} keyName="recordType" accent={accent} title="Corporate information coverage"/>
  </div>;
}

function PillarSpecificOverview({ pillar, company, records, competitors, accent, isAll, unassignedCount, organizationId }: { pillar: TicPillar; company?: PillarCompetitor; records: PillarRecord[]; competitors: PillarCompetitor[]; accent: string; isAll: boolean; unassignedCount: number; organizationId: string }) {
  if (pillar.slug === "business-description" && company) return <CompanyProfile company={company}/>;
  if (pillar.slug === "financial-intelligence") return <FinanceOverview records={records} accent={accent} organizationId={organizationId} companyId={company?.id}/>;
  if (pillar.slug === "technology-intelligence") return <TechOverview records={records} accent={accent}/>;
  if (pillar.slug === "ma-intelligence") return <MnaOverview records={records} accent={accent}/>;
  if (pillar.slug === "business-insights") return <InsightsOverview pillar={pillar} records={records} accent={accent}/>;
  if (pillar.slug === "commercial-intelligence") return <CommercialOverview records={records} accent={accent} company={company} unassignedCount={unassignedCount}/>;
  if (pillar.slug === "business-clients-intelligence") return <ClientsOverview records={records} accent={accent} company={company} isAll={isAll}/>;
  if (pillar.slug === "threat-predictive-ai") return <ThreatOverview records={records} accent={accent}/>;
  if (pillar.slug === "corporate-intelligence") return <CorporateOverview records={records} company={company} accent={accent}/>;
  if (pillar.slug === "governance-intelligence") return <GenericOverview pillar={pillar} records={records} accent={accent}/>;
  if (pillar.slug === "digital-social-intelligence") {
    const profiles=records.filter((r)=>r.sourceTable==="social_profiles");
    const posts=records.filter((r)=>r.sourceTable==="social_posts");
    const platforms=new Map<string,number>(); profiles.forEach((p)=>platforms.set(String(attr(p,"platform")||p.category),(platforms.get(String(attr(p,"platform")||p.category))||0)+1));
    return <div className="space-y-3"><div className="grid gap-2 sm:grid-cols-3"><Metric icon={Users} value={profiles.length} label="Tracked social profiles"/><Metric icon={Activity} value={posts.length} label="Collected public posts" tone="teal"/><Metric icon={Network} value={platforms.size} label="Platforms represented" tone="violet"/></div><div className="grid gap-3 xl:grid-cols-2"><Distribution records={profiles} keyName="category" accent={accent} title="Profiles by platform"/><section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-[14px] font-extrabold text-slate-900">Tracked accounts</h3>{profiles.length?<div className="space-y-2">{profiles.map((p)=><div key={p.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"><div className="min-w-0"><p className="truncate text-[14px] font-extrabold text-slate-800">{String(attr(p,"handle")||p.title)}</p><p className="text-[11px] text-slate-500">{String(attr(p,"platform")||p.category)} · {p.status||"status unavailable"}</p></div>{safeUrl(p.sourceUrl)&&<a href={safeUrl(p.sourceUrl)!} target="_blank" rel="noopener noreferrer" className="text-[11px] font-bold text-blue-700">Open <ExternalLink className="inline h-3 w-3"/></a>}</div>)}</div>:<Empty title="No social profiles" detail="No public social profile is connected to this company."/>}</section></div><section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-3 text-[14px] font-extrabold text-slate-900">Latest public posts</h3><TabRecords records={posts.slice(0,6)} accent={accent}/></section></div>;
  }
  if (pillar.slug === "market-competitive") {
    const perCompany=competitors.map((item)=>({name:item.name,count:records.filter((r)=>r.companySlug===item.slug).length})).sort((a,b)=>b.count-a.count);
    return <div className="space-y-3"><section className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="mb-4 text-[14px] font-extrabold text-slate-900">Company activity comparison · connected records</h3><Bars items={perCompany.map((item)=>[item.name,item.count])} accent={accent} max={10}/><p className="mt-3 text-[11px] leading-relaxed text-slate-400">This compares the number of records available in this Lifestyle dataset, not market share, revenue or competitive strength.</p></section><TabRecords records={records.slice(0,6)} accent={accent}/></div>;
  }
  return <GenericOverview pillar={pillar} records={records} accent={accent}/>;
}

export default function PillarCompanyWorkspace({ pillar, initialData, organizationId }: Props) {
  const [selectedCompanyId,setSelectedCompanyId]=useState(initialData.competitors[0]?.id || "all");
  const [activeTab,setActiveTab]=useState("overview");
  const [companySearch,setCompanySearch]=useState("");
  const [recordSearch,setRecordSearch]=useState("");
  const [range,setRange]=useState<Range>("all");
  const [category,setCategory]=useState("all");
  const [showOnlyWithData,setShowOnlyWithData]=useState(false);

  const company=initialData.competitors.find((item)=>item.id===selectedCompanyId);
  const isAll=selectedCompanyId==="all" || !company;
  const palette=COLORS[pillar.accent]||COLORS.blue;
  const Icon=ICONS[pillar.icon]||Activity;
  const tabs=TABS[pillar.slug]||[{id:"overview",label:"Overview"},{id:"all",label:"All Records"},{id:"analysis",label:"AI Analysis"}];

  const companyCounts=useMemo(()=>{
    const map=new Map<string,number>();
    initialData.records.forEach((record)=>{if(record.companySlug) map.set(record.companySlug,(map.get(record.companySlug)||0)+1);});
    return map;
  },[initialData.records]);
  const filteredCompanies=useMemo(()=>{
    const q=companySearch.trim().toLowerCase();
    return initialData.competitors.filter((item)=>{
      if(showOnlyWithData && !companyCounts.get(item.slug)) return false;
      return !q || [item.name,item.domain||""].join(" ").toLowerCase().includes(q);
    });
  },[initialData.competitors,companySearch,showOnlyWithData,companyCounts]);

  const companyRecords=useMemo(()=>{
    const base=isAll?initialData.records:initialData.records.filter((record)=>record.companySlug===company?.slug);
    return base.filter((record)=>{
      if(category!=="all" && record.category!==category) return false;
      if(!inRange(record,range)) return false;
      const q=recordSearch.trim().toLowerCase();
      if(!q) return true;
      return [record.title,record.summary,record.category,record.recordType,record.companyName,record.sourceName||"",record.geography||""].join(" ").toLowerCase().includes(q);
    });
  },[initialData.records,isAll,company,category,range,recordSearch]);

  const categories=[...new Set((isAll?initialData.records:initialData.records.filter((r)=>r.companySlug===company?.slug)).map((record)=>record.category).filter(Boolean))].sort();
  const recentCount=companyRecords.filter((record)=>inRange(record,"90")).length;
  const sourcedCount=companyRecords.filter((record)=>Boolean(safeUrl(record.sourceUrl))).length;
  const unassignedCount=initialData.records.filter((record)=>!record.companySlug).length;
  const totalCompanyRecords=company?companyCounts.get(company.slug)||0:initialData.records.length;
  const companyIndex=company?initialData.competitors.findIndex((item)=>item.id===company.id)+1:0;
  const activeTabLabel=tabs.find((tab)=>tab.id===activeTab)?.label||"Overview";

  const recordsForTab=useMemo(()=>{
    const source=companyRecords;
    switch(activeTab){
      case "recent": return source.filter((r)=>inRange(r,"90"));
      case "metrics": return source.filter((r)=>r.sourceTable.startsWith("financial_") && r.sourceTable!=="financial_sources");
      case "segments": return source.filter((r)=>r.sourceTable==="financial_segments");
      case "filings": return source.filter((r)=>r.sourceTable==="financial_sources");
      case "signals": return source.filter((r)=>r.sourceTable==="financial_signals"||r.sourceTable==="financial_guidance"||r.sourceTable==="financial_commentary");
      case "deals": return source.filter((r)=>/acquisition|divest|merger|m&a|buyout|transaction|partnership/i.test(r.category+" "+r.recordType+" "+r.title));
      case "acquisitions": return source.filter((r)=>/acquisition|acquire|merger|buyout/i.test(r.category+" "+r.recordType+" "+r.title));
      case "divestments": return source.filter((r)=>/divest|sale of|disposal/i.test(r.category+" "+r.recordType+" "+r.title));
      case "partnerships": return source.filter((r)=>/partnership|alliance|joint venture/i.test(r.category+" "+r.recordType+" "+r.title));
      case "business-lines": return source.filter((r)=>r.sourceTable==="competitors");
      case "markets": return source.filter((r)=>r.sourceTable==="competitors"||Boolean(r.geography));
      case "profiles": return source.filter((r)=>r.sourceTable==="social_profiles");
      case "posts": return source.filter((r)=>r.sourceTable==="social_posts");
      case "engagement": return source.filter((r)=>r.sourceTable==="social_post_engagement_snapshots");
      case "assets": return source.filter((r)=>r.sourceTable==="technology_assets");
      case "stack": return source.filter((r)=>r.sourceTable==="technology_intelligence_findings");
      case "facilities": return source.filter((r)=>r.sourceTable==="industrial_facilities");
      case "equipment": return source.filter((r)=>r.sourceTable==="industrial_equipment_inventory");
      case "opportunities": case "prospects": return source.filter((r)=>r.sourceTable==="sales_opportunities");
      case "commercial-moves": return source.filter((r)=>r.sourceTable==="developments"&&/partnership|contract|commercial|award/i.test(r.category+" "+r.title));
      case "evidence": return source.filter((r)=>r.sourceTable==="opportunity_evidence");
      case "regulatory": return source.filter((r)=>/regulat|compliance|legal|sustainab/i.test(r.category+" "+r.title));
      case "operational": return source.filter((r)=>r.sourceTable==="intelligence_notifications");
      case "governance": return source.filter((r)=>r.sourceTable.startsWith("governance_"));
      case "developments": case "themes": return source.filter((r)=>r.sourceTable==="developments"||r.sourceTable==="news_events"||r.sourceTable==="intelligence_notifications");
      case "hiring": return source.filter((r)=>r.sourceTable==="hiring_jobs");
      default: return source;
    }
  },[companyRecords,activeTab]);

  const overview = activeTab==="overview";
  const onTab = (id:string)=>{setActiveTab(id);setRecordSearch("");setCategory("all");};
  const recentRecords=companyRecords.slice(0,6);
  const companyForLink=company;

  return <div className="min-h-full bg-[#f5f7fb] px-3 py-4 sm:px-5 lg:px-7">
    <div className="mx-auto max-w-[1780px] space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[12px] font-bold text-slate-400"><Link href="/" className="hover:text-blue-700">Command Center</Link><ChevronRight className="h-3 w-3"/><Link href="/" className="hover:text-blue-700">Intelligence Architecture</Link><ChevronRight className="h-3 w-3"/><span className="text-slate-700">{pillar.name}</span></div>
          <div className="mt-3 flex items-center gap-3"><span className={"flex h-12 w-12 items-center justify-center rounded-2xl border "+palette.soft+" "+palette.border} style={{color:palette.accent}}><Icon className="h-6 w-6"/></span><div><h1 className="text-[22px] font-black tracking-tight text-slate-950 sm:text-[27px]">{pillar.name}</h1><p className="mt-1 text-[14px] leading-relaxed text-slate-500 sm:text-[14px]">{pillar.description}</p></div></div>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4 xl:w-auto">
          <Metric icon={Building2} value={initialData.competitors.length} label="Lifestyle companies"/>
          <Metric icon={Database} value={companyRecords.length} label="Records in view" tone="violet"/>
          <Metric icon={Activity} value={recentCount} label="Last 90 days" tone="teal"/>
          <Metric icon={CheckCircle2} value={pct(sourcedCount,companyRecords.length)+"%"} label="Source-linked" tone="amber"/>
        </div>
      </div>

      <nav className="flex items-center gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[0_2px_10px_rgba(15,23,42,.025)]">
        <button type="button" onClick={()=>setSelectedCompanyId("all")} className={"shrink-0 rounded-xl px-3 py-2.5 text-[12px] font-extrabold "+(isAll?"bg-[#102b64] text-white":"text-slate-500 hover:bg-slate-50")}>All Companies</button>
        <span className="mx-1 h-5 w-px bg-slate-200"/>
        {tabs.map((tab)=><button key={tab.id} type="button" onClick={()=>onTab(tab.id)} className={"shrink-0 rounded-xl px-3 py-2.5 text-[12px] font-extrabold "+(activeTab===tab.id?"bg-[#102b64] text-white":"text-slate-500 hover:bg-slate-50")}>{tab.label}</button>)}
        <label className="ml-auto hidden shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 sm:flex"><CalendarDays className="h-3 w-3 text-slate-400"/><select value={range} onChange={(e)=>setRange(e.target.value as Range)} className="bg-transparent text-[12px] font-bold text-slate-600 outline-none"><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last 12 months</option><option value="all">All time</option></select></label>
      </nav>

      <div className="grid items-start gap-4 xl:grid-cols-[250px_minmax(0,1fr)] 2xl:grid-cols-[275px_minmax(0,1fr)]">
        <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_2px_12px_rgba(15,23,42,.035)]">
          <div className="border-b border-slate-100 p-3"><div className="relative"><Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"/><input value={companySearch} onChange={(e)=>setCompanySearch(e.target.value)} placeholder="Search companies…" className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-[14px] outline-none focus:border-blue-300"/></div><label className="mt-2 flex items-center gap-2 px-1 text-[11px] font-semibold text-slate-500"><input type="checkbox" checked={showOnlyWithData} onChange={(e)=>setShowOnlyWithData(e.target.checked)} className="accent-blue-700"/> Companies with connected data only</label></div>
          <div className="max-h-[720px] divide-y divide-slate-100 overflow-y-auto">
            {filteredCompanies.map((item)=>{
              const active=item.id===selectedCompanyId;
              const count=companyCounts.get(item.slug)||0;
              return <button type="button" key={item.id} onClick={()=>{setSelectedCompanyId(item.id);setActiveTab("overview");setRecordSearch("");setCategory("all");}} className={"flex w-full items-center gap-2.5 px-3 py-3 text-left transition "+(active?"bg-blue-50/90":"bg-white hover:bg-slate-50")}>
                <CompanyLogo name={item.name} companyId={item.id} domain={item.domain} logoUrl={item.logoUrl} size={36}/>
                <span className="min-w-0 flex-1"><span className="flex items-center gap-1"><span className="truncate text-[14px] font-extrabold text-slate-900">{item.name}</span>{item.isPrimary&&<span className="rounded bg-amber-50 px-1 py-0.5 text-[10px] font-black text-amber-700">Primary</span>}</span><span className="mt-1 block text-[11px] text-slate-500">{count.toLocaleString()} linked records</span><span className={"mt-1 inline-flex rounded-full px-1.5 py-0.5 text-[10px] font-bold "+(count?"bg-emerald-50 text-emerald-700":"bg-slate-100 text-slate-500")}>{count?"Data connected":"Coverage gap"}</span></span><ChevronRight className={"h-4 w-4 shrink-0 "+(active?"text-blue-700":"text-slate-300")}/>
              </button>;
            })}
            {!filteredCompanies.length&&<p className="p-6 text-center text-[14px] text-slate-500">No companies match the search.</p>}
          </div>
          <div className="border-t border-slate-100 bg-slate-50/70 px-3 py-2 text-[11px] text-slate-500">{initialData.competitors.length} companies in Lifestyle universe</div>
        </aside>

        <main className="min-w-0 space-y-3">
          {company&&<section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,.035)] sm:px-5">
            <div className="flex min-w-0 items-center gap-3"><CompanyLogo name={company.name} companyId={company.id} domain={company.domain} logoUrl={company.logoUrl} size={48}/><div className="min-w-0"><h2 className="truncate text-[18px] font-black tracking-tight text-slate-950">{company.name}</h2><p className="mt-1 text-[12px] text-slate-500">Testing · Inspection · Certification · {company.domain||"Domain unavailable"}</p></div></div>
            <div className="flex flex-wrap items-center gap-2">{company.website&&safeUrl(company.website)&&<a href={safeUrl(company.website)!} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-[12px] font-bold text-slate-600">Official website <ExternalLink className="h-3 w-3"/></a>}<Link href={"/competitors/"+encodeURIComponent(company.slug)+"?section="+pillar.section} className="inline-flex items-center gap-1 rounded-xl bg-slate-950 px-3 py-2 text-[12px] font-extrabold text-white hover:bg-blue-800">View company profile <ArrowUpRight className="h-3 w-3"/></Link></div>
          </section>}

          <div className="grid items-start gap-3 2xl:grid-cols-[minmax(0,1fr)_280px]">
            <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-[0_2px_12px_rgba(15,23,42,.035)] sm:p-4">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><p className="text-[11px] font-black uppercase tracking-[.16em] text-blue-700">{company?company.name:"Lifestyle company universe"}</p><h3 className="mt-1 text-[14px] font-extrabold text-slate-900">{activeTabLabel}</h3></div><div className="flex w-full flex-wrap items-center gap-2 sm:w-auto"><label className="relative min-w-[170px] flex-1 sm:w-[220px]"><Search className="absolute left-3 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400"/><input value={recordSearch} onChange={(e)=>setRecordSearch(e.target.value)} placeholder="Search this company's records…" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-[12px] outline-none focus:border-blue-300"/></label><label className="relative"><span className="sr-only">Filter by category</span><select value={category} onChange={(e)=>setCategory(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-[12px] font-semibold text-slate-600"><option value="all">All categories</option>{categories.map((item)=><option key={item} value={item}>{item}</option>)}</select></label><button type="button" onClick={()=>{setRecordSearch("");setCategory("all");setRange("all");}} className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[12px] font-bold text-slate-500 hover:text-slate-900"><Filter className="h-3 w-3"/> Reset</button></div></div>

              {activeTab==="analysis"?<AnalysisView pillar={pillar} company={company} records={companyRecords} coverageNote={initialData.coverageNote}/>:activeTab==="profile"&&company?<CompanyProfile company={company}/>:overview?<PillarSpecificOverview pillar={pillar} company={company} records={companyRecords} competitors={initialData.competitors} accent={pillar.accent} isAll={isAll} unassignedCount={unassignedCount} organizationId={organizationId}/>:<div className="space-y-3"><div className="flex items-center justify-between"><div><h4 className="text-[14px] font-extrabold text-slate-900">{activeTabLabel}</h4><p className="mt-1 text-[11px] text-slate-400">{recordsForTab.length} matching records for this company</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500">{recordsForTab.length} records</span></div><TabRecords records={recordsForTab} accent={pillar.accent} emptyTitle={"No "+activeTabLabel.toLowerCase()+" records for this company"}/></div>}
            </section>

            <aside className="space-y-3">
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,.025)]"><div className="flex items-center justify-between"><h3 className="text-[14px] font-extrabold text-slate-900">{pillar.shortName} coverage</h3><CheckCircle2 className="h-4 w-4 text-emerald-600"/></div><div className="mt-3 grid grid-cols-2 gap-2"><div className="rounded-xl bg-blue-50 p-3"><p className="text-[18px] font-black text-blue-900">{companyRecords.length}</p><p className="text-[10px] font-bold text-blue-700">Records</p></div><div className="rounded-xl bg-emerald-50 p-3"><p className="text-[18px] font-black text-emerald-900">{sourcedCount}</p><p className="text-[10px] font-bold text-emerald-700">With source URL</p></div></div><p className="mt-3 text-[11px] leading-relaxed text-slate-500">{company?company.name+" has "+totalCompanyRecords+" records returned by this pillar's connected sources.":initialData.coverageNote}</p></section>
              <Distribution records={companyRecords} keyName="category" accent={pillar.accent} title="Signal mix"/>
              <section className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-4"><div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700"><Sparkles className="h-4 w-4"/></span><div><h3 className="text-[14px] font-extrabold text-slate-900">Intelligence briefing</h3><p className="text-[11px] font-semibold text-violet-700">Evidence-led snapshot</p></div></div><p className="mt-3 text-[12px] leading-[1.7] text-slate-700">{company?company.name+" has "+companyRecords.length+" connected "+pillar.shortName.toLowerCase()+" records. "+recentCount+" fall within the selected recent window.":companyRecords.length+" records across the Lifestyle competitor universe are connected to this pillar."}</p><p className="mt-2 text-[11px] leading-relaxed text-slate-400">Record volumes indicate source coverage, not market leadership or business performance.</p><button type="button" onClick={()=>setActiveTab("analysis")} className="mt-3 inline-flex items-center gap-1 text-[12px] font-extrabold text-violet-800">Open analysis <ArrowUpRight className="h-3 w-3"/></button></section>
            </aside>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2 text-[11px] leading-relaxed text-slate-400"><span>{initialData.competitors.length} Lifestyle companies · {companyRecords.length} records in current view · {unassignedCount} workspace records without a company match</span><span>Source-linked Lifestyle intelligence · Refreshed {fmtDate(initialData.generatedAt)}</span></div>
        </main>
      </div>
    </div>
  </div>;
}
