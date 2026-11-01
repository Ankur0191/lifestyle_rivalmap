"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDownWideNarrow,
  ArrowUpRight,
  Building2,
  ChevronDown,
  CircleDot,
  Cpu,
  Factory,
  Gauge,
  Globe2,
  RefreshCw,
  Search,
  ShieldCheck,
  Signal,
  SlidersHorizontal,
  Sparkles,
  TerminalSquare,
  TriangleAlert,
  Workflow,
} from "lucide-react";
import {
  fetchAllTechnologyData,
  fetchPillarIntelligenceData,
} from "@/app/(app)/actions";
import type {
  TechnologyAssetRow,
  TechnologyObservationRow,
  TechnologyDetectionRow,
  TechnologyIntelligenceFindingRow,
  IndustrialFacilityRow,
  IndustrialEquipmentInventoryRow,
  CompetitorRow,
} from "@/lib/supabase/types";
import { TechnologyNotificationFeed } from "@/components/notifications/NotificationCenter";
import RivalMapLoader from "@/components/ui/RivalMapLoader";

type PillarTab = "overview" | "digital" | "industrial" | "operational";
type ConfidenceFilter = "all" | "high" | "medium" | "low";
type AssetStatusFilter = "all" | "active" | "inactive";
type CompetitorSummary = Pick<CompetitorRow, "id" | "name" | "domain" | "description" | "is_tracked" | "status">;

type TerminalAsset = {
  asset: TechnologyAssetRow;
  companyId: string;
  companyName: string;
  companyDomain: string;
  detections: TechnologyDetectionRow[];
  observedAt: string | null;
  reachable: boolean | null;
};

type CompanyCoverage = {
  company: CompetitorSummary;
  assetCount: number;
  activeAssets: number;
  assetsWithDetections: number;
  technologyCount: number;
  facilityCount: number;
  equipmentCount: number;
  findingCount: number;
  latestObservation: string | null;
};

type IntelligenceRecord = {
  id: string;
  companyId: string;
  companyName: string;
  companyDomain: string;
  title: string;
  category: string;
  summary: string;
  status: string;
  confidence: number;
  location: string;
  sourceTitle: string;
  sourceUrl: string | null;
  updatedAt: string | null;
  detail: string;
};

const PAGE_SIZE = 20;

function formatDate(value: string | null | undefined) {
  if (!value) return "Not observed";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not observed";
  return date.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return "No timestamp";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No timestamp";
  return date.toLocaleString(undefined, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

function confidenceLabel(value: number) {
  if (value >= 0.8) return "High";
  if (value >= 0.5) return "Medium";
  return "Low";
}

function confidenceTone(value: number) {
  if (value >= 0.8) return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (value >= 0.5) return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-slate-200 bg-slate-50 text-slate-600";
}

function statusTone(value: string) {
  const normalized = value.toLowerCase();
  if (["verified", "supported", "observed", "active"].includes(normalized)) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (["candidate", "inferred", "needs_review", "unknown"].includes(normalized)) {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }
  if (["rejected", "inactive", "discontinued"].includes(normalized)) {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }
  return "border-slate-200 bg-slate-50 text-slate-600";
}

function matchesConfidence(value: number, filter: ConfidenceFilter) {
  if (filter === "high") return value >= 0.8;
  if (filter === "medium") return value >= 0.5 && value < 0.8;
  if (filter === "low") return value < 0.5;
  return true;
}

function StatCard({
  label,
  value,
  description,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string | number;
  description: string;
  icon: typeof Activity;
  tone: "violet" | "teal" | "blue" | "amber";
}) {
  const tones = {
    violet: "bg-violet-50 text-violet-700",
    teal: "bg-teal-50 text-teal-700",
    blue: "bg-sky-50 text-sky-700",
    amber: "bg-amber-50 text-amber-700",
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">{label}</p>
          <p className="mt-2 text-2xl font-black tracking-tight text-slate-900 tabular-nums">{value}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{description}</p>
        </div>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
    </div>
  );
}

function StatusBadge({ value }: { value: string }) {
  return (
    <span className={`inline-flex whitespace-nowrap items-center rounded-md border px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide ${statusTone(value)}`}>
      {value.replaceAll("_", " ")}
    </span>
  );
}

function ConfidenceBadge({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-extrabold tabular-nums ${confidenceTone(value)}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {pct}% {confidenceLabel(value)}
    </span>
  );
}

function PillarCard({
  active,
  label,
  descriptor,
  count,
  icon: Icon,
  onClick,
  tone,
}: {
  active: boolean;
  label: string;
  descriptor: string;
  count: string | number;
  icon: typeof Activity;
  onClick: () => void;
  tone: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-md ${
        active ? "border-violet-300 bg-violet-50/60 shadow-sm ring-1 ring-violet-200" : "border-slate-200 bg-white hover:border-slate-300"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}><Icon className="h-4 w-4" /></span>
        <span className="text-xl font-black tabular-nums text-slate-900">{count}</span>
      </div>
      <p className="mt-3 text-[12px] font-extrabold text-slate-900">{label}</p>
      <p className="mt-1 text-[10px] leading-relaxed text-slate-500">{descriptor}</p>
    </button>
  );
}

function HelpStrip() {
  return (
    <details className="group rounded-xl border border-slate-200 bg-white">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-[11px] font-bold text-slate-600">
        <Sparkles className="h-4 w-4 text-violet-500" />
        How to read this terminal
        <ChevronDown className="ml-auto h-4 w-4 transition-transform group-open:rotate-180" />
      </summary>
      <div className="grid gap-3 border-t border-slate-100 p-4 md:grid-cols-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-wider text-violet-700">Digital</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-600">Observed website technologies, hosting, analytics, frameworks, versions and changes on the company’s monitored domains.</p>
        </div>
        <div>
          <p className="text-[10px] font-black uppercase tracking-wider text-amber-700">Industrial</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-600">Facilities, labs, equipment and technical capabilities extracted from sources. Candidate records are leads to review, not proven owned assets.</p>
        </div>
        <div>
          <p className="text-[10px] font-black uppercase tracking-wider text-sky-700">Operational</p>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-600">Signals about a company’s processes, operating model and execution. Check each source and the evidence status before drawing conclusions.</p>
        </div>
        <div className="md:col-span-3 rounded-lg bg-slate-50 p-3">
          <p className="text-[10px] leading-relaxed text-slate-600">
            <strong>Confidence</strong> estimates evidence strength, not truth. <strong>Observed / supported</strong> indicates source-backed evidence; <strong>inferred / candidate</strong> means the record needs validation; <strong>verified</strong> reflects the source workflow’s verification state. “No record” means no matching record is currently stored — it does not prove the company lacks that capability.
          </p>
        </div>
      </div>
    </details>
  );
}

function DigitalInventory({
  assets,
  totalMatches,
  onOpenCompany,
}: {
  assets: TerminalAsset[];
  totalMatches: number;
  onOpenCompany: (companyId: string) => void;
}) {
  if (!assets.length) {
    return <EmptyState title="No assets match these filters" description="Change the company, technology, confidence or status filters to broaden the search." />;
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
        <div>
          <h3 className="text-[12px] font-extrabold text-slate-900">Digital asset register</h3>
          <p className="mt-0.5 text-[10px] text-slate-400">Grouped by tracked company · expand a row to inspect detected stack evidence</p>
        </div>
        <span className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] font-bold text-slate-600">{totalMatches.toLocaleString()} matching assets · showing {assets.length.toLocaleString()}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[970px] text-left">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/80">
              {["Company / monitored domain", "Asset", "Latest detected stack", "State", "Confidence", "Observed"].map((label) => (
                <th key={label} className="whitespace-nowrap px-4 py-3 text-[9px] font-black uppercase tracking-[0.12em] text-slate-400">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {assets.map((record) => {
              const sortedDetections = [...record.detections].sort((a, b) => b.confidence - a.confidence);
              const average = sortedDetections.length
                ? sortedDetections.reduce((sum, item) => sum + item.confidence, 0) / sortedDetections.length
                : 0;
              return (
                <tr key={record.asset.id} className="group border-b border-slate-100 last:border-0 hover:bg-violet-50/20">
                  <td className="px-4 py-3 align-top">
                    <button type="button" onClick={() => onOpenCompany(record.companyId)} className="block text-left text-[11px] font-extrabold text-slate-800 hover:text-violet-700">
                      {record.companyName}
                    </button>
                    <span className="mt-0.5 block text-[10px] text-slate-400">{record.companyDomain || "Domain unavailable"}</span>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <details className="min-w-[170px]">
                      <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[11px] font-bold text-slate-800">
                        <Globe2 className="h-3.5 w-3.5 shrink-0 text-violet-500" />
                        <span className="break-all">{record.asset.hostname}</span>
                        <ChevronDown className="h-3 w-3 shrink-0 text-slate-400" />
                      </summary>
                      <div className="mt-2 rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-[10px] leading-relaxed text-slate-600">
                        <p><strong>Asset type:</strong> {record.asset.asset_type || "Not classified"}</p>
                        <p><strong>Environment:</strong> {record.asset.environment || "Not classified"}</p>
                        <p><strong>First seen:</strong> {formatDate(record.asset.first_seen_at)}</p>
                        <p><strong>Last seen:</strong> {formatDate(record.asset.last_seen_at)}</p>
                        <p><strong>Reachable:</strong> {record.reachable === null ? "Unknown" : record.reachable ? "Yes" : "No"}</p>
                        <button type="button" onClick={() => onOpenCompany(record.companyId)} className="mt-2 inline-flex items-center gap-1 font-extrabold text-violet-700">Open company profile <ArrowUpRight className="h-3 w-3" /></button>
                      </div>
                    </details>
                  </td>
                  <td className="px-4 py-3 align-top">
                    {sortedDetections.length ? (
                      <div className="flex max-w-[330px] flex-wrap gap-1.5">
                        {sortedDetections.slice(0, 3).map((detection) => (
                          <span key={detection.id} title={`${detection.category} · ${detection.vendor || "Unknown vendor"}`} className="rounded-md border border-violet-100 bg-violet-50/70 px-2 py-1 text-[9px] font-bold text-violet-800">
                            {detection.technology}{detection.version ? ` ${detection.version}` : ""}
                          </span>
                        ))}
                        {sortedDetections.length > 3 && <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[9px] font-bold text-slate-600">+{sortedDetections.length - 3} more</span>}
                        <details className="w-full">
                          <summary className="mt-1 cursor-pointer text-[9px] font-extrabold text-violet-700">View full stack ({sortedDetections.length})</summary>
                          <div className="mt-2 space-y-1.5 rounded-lg border border-slate-100 bg-slate-50 p-2.5">
                            {sortedDetections.map((detection) => (
                              <div key={detection.id} className="flex flex-wrap items-start justify-between gap-2 text-[10px]">
                                <div>
                                  <p className="font-bold text-slate-800">{detection.technology}{detection.version ? ` · ${detection.version}` : ""}</p>
                                  <p className="text-slate-500">{detection.category} · {detection.vendor || "Vendor unknown"}</p>
                                </div>
                                <span className="font-bold tabular-nums text-slate-500">{Math.round(detection.confidence * 100)}%</span>
                              </div>
                            ))}
                          </div>
                        </details>
                      </div>
                    ) : <span className="text-[10px] text-slate-400">No current detections</span>}
                  </td>
                  <td className="px-4 py-3 align-top">
                    <StatusBadge value={record.asset.is_active ? "active" : "inactive"} />
                    <p className="mt-1 text-[9px] text-slate-400">{record.reachable === null ? "Reachability unknown" : record.reachable ? "Endpoint reachable" : "Endpoint not reachable"}</p>
                  </td>
                  <td className="px-4 py-3 align-top">
                    {sortedDetections.length ? <ConfidenceBadge value={average} /> : <span className="text-[10px] text-slate-400">—</span>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 align-top text-[10px] text-slate-500">{formatDate(record.observedAt || record.asset.last_seen_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center">
      <CircleDot className="mx-auto h-6 w-6 text-slate-300" />
      <p className="mt-3 text-[13px] font-extrabold text-slate-700">{title}</p>
      <p className="mx-auto mt-1 max-w-xl text-[11px] leading-relaxed text-slate-400">{description}</p>
    </div>
  );
}

function IntelligenceRegister({
  records,
  emptyTitle,
  emptyDescription,
}: {
  records: IntelligenceRecord[];
  emptyTitle: string;
  emptyDescription: string;
}) {
  if (records.length === 0) return <EmptyState title={emptyTitle} description={emptyDescription} />;
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div>
          <h3 className="text-[12px] font-extrabold text-slate-900">Intelligence register</h3>
          <p className="mt-0.5 text-[10px] text-slate-400">Every row retains its company, status, confidence and source link.</p>
        </div>
        <span className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] font-bold text-slate-600">{records.length.toLocaleString()} records</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[970px] text-left">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/80">
              {["Company", "Record / meaning", "Category & location", "Evidence state", "Confidence", "Last observed"].map((label) => (
                <th key={label} className="whitespace-nowrap px-4 py-3 text-[9px] font-black uppercase tracking-[0.12em] text-slate-400">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/70">
                <td className="px-4 py-3 align-top">
                  <p className="text-[11px] font-extrabold text-slate-800">{record.companyName}</p>
                  <p className="mt-0.5 text-[9px] text-slate-400">{record.companyDomain}</p>
                </td>
                <td className="max-w-[360px] px-4 py-3 align-top">
                  <p className="text-[11px] font-extrabold text-slate-800">{record.title}</p>
                  <p className="mt-1 text-[10px] leading-relaxed text-slate-500">{record.summary}</p>
                  {record.detail && <p className="mt-1 text-[9px] leading-relaxed text-slate-400">{record.detail}</p>}
                  {(record.sourceUrl || record.sourceTitle) && (
                    <a href={record.sourceUrl || "#"} target={record.sourceUrl ? "_blank" : undefined} rel={record.sourceUrl ? "noreferrer" : undefined} className="mt-1.5 inline-flex items-center gap-1 text-[9px] font-extrabold text-violet-700 hover:text-violet-900">
                      {record.sourceTitle || "Open source"} {record.sourceUrl && <ArrowUpRight className="h-3 w-3" />}
                    </a>
                  )}
                </td>
                <td className="px-4 py-3 align-top">
                  <span className="text-[10px] font-bold text-slate-700">{record.category || "Unclassified"}</span>
                  <p className="mt-1 max-w-[180px] text-[9px] leading-relaxed text-slate-400">{record.location || "Location not available"}</p>
                </td>
                <td className="px-4 py-3 align-top"><StatusBadge value={record.status || "unknown"} /></td>
                <td className="px-4 py-3 align-top"><ConfidenceBadge value={record.confidence} /></td>
                <td className="whitespace-nowrap px-4 py-3 align-top text-[10px] text-slate-500">{formatDate(record.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function TechnologyTerminal() {
  const [pillar, setPillar] = useState<PillarTab>("overview");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastLoadedAt, setLastLoadedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [assets, setAssets] = useState<TerminalAsset[]>([]);
  const [competitors, setCompetitors] = useState<CompetitorSummary[]>([]);
  const [findings, setFindings] = useState<TechnologyIntelligenceFindingRow[]>([]);
  const [facilities, setFacilities] = useState<IndustrialFacilityRow[]>([]);
  const [equipment, setEquipment] = useState<IndustrialEquipmentInventoryRow[]>([]);
  const [search, setSearch] = useState("");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [vendorFilter, setVendorFilter] = useState("all");
  const [confidenceFilter, setConfidenceFilter] = useState<ConfidenceFilter>("all");
  const [assetStatusFilter, setAssetStatusFilter] = useState<AssetStatusFilter>("all");
  const [reviewStatusFilter, setReviewStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("company");
  const [industrialView, setIndustrialView] = useState<"facilities" | "equipment" | "findings">("facilities");
  const [page, setPage] = useState(1);

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [technology, intelligence] = await Promise.all([
        fetchAllTechnologyData(),
        fetchPillarIntelligenceData(),
      ]);
      const competitorMap = new Map(technology.competitors.map((competitor) => [competitor.id, competitor]));
      const latestObservationByAsset = new Map<string, TechnologyObservationRow>();
      for (const observation of technology.obs) {
        const current = latestObservationByAsset.get(observation.asset_id);
        if (!current || new Date(observation.observed_at).getTime() > new Date(current.observed_at).getTime()) {
          latestObservationByAsset.set(observation.asset_id, observation);
        }
      }
      const detectionsByObservation = new Map<string, TechnologyDetectionRow[]>();
      for (const detection of technology.dets) {
        const current = detectionsByObservation.get(detection.observation_id) ?? [];
        current.push(detection);
        detectionsByObservation.set(detection.observation_id, current);
      }
      const nextAssets: TerminalAsset[] = technology.assets.map((asset) => {
        const observation = latestObservationByAsset.get(asset.id);
        const company = competitorMap.get(asset.competitor_id);
        return {
          asset,
          companyId: asset.competitor_id,
          companyName: company?.name ?? "Unmapped company",
          companyDomain: company?.domain ?? "",
          detections: observation ? detectionsByObservation.get(observation.id) ?? [] : [],
          observedAt: observation?.observed_at ?? null,
          reachable: observation?.reachable ?? null,
        };
      });
      nextAssets.sort((a, b) => a.companyName.localeCompare(b.companyName) || a.asset.hostname.localeCompare(b.asset.hostname));
      setAssets(nextAssets);
      setCompetitors(technology.competitors);
      setFindings(intelligence.findings);
      setFacilities(intelligence.facilities);
      setEquipment(intelligence.equipment);
      setLastLoadedAt(new Date().toISOString());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The intelligence workspace could not be loaded.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    setPage(1);
    setCategoryFilter("all");
    setVendorFilter("all");
    setConfidenceFilter("all");
    setAssetStatusFilter("all");
    setReviewStatusFilter("all");
  }, [pillar]);

  const companyById = useMemo(() => new Map(competitors.map((company) => [company.id, company])), [competitors]);

  const coverage: CompanyCoverage[] = useMemo(() => competitors.map((company) => {
    const companyAssets = assets.filter((asset) => asset.companyId === company.id);
    const companyFacilities = facilities.filter((facility) => facility.competitor_id === company.id);
    const companyEquipment = equipment.filter((item) => item.competitor_id === company.id);
    const companyFindings = findings.filter((finding) => finding.competitor_id === company.id);
    const observed = companyAssets.map((asset) => asset.observedAt ?? asset.asset.last_seen_at).filter(Boolean).sort().reverse()[0] ?? null;
    return {
      company,
      assetCount: companyAssets.length,
      activeAssets: companyAssets.filter((asset) => asset.asset.is_active).length,
      assetsWithDetections: companyAssets.filter((asset) => asset.detections.length > 0).length,
      technologyCount: new Set(companyAssets.flatMap((asset) => asset.detections.map((detection) => detection.technology))).size,
      facilityCount: companyFacilities.length,
      equipmentCount: companyEquipment.length,
      findingCount: companyFindings.length,
      latestObservation: observed,
    };
  }).sort((a, b) => b.assetCount - a.assetCount), [competitors, assets, facilities, equipment, findings]);

  const allDigitalCategories = useMemo(() => [...new Set(assets.flatMap((asset) => asset.detections.map((detection) => detection.category)).filter(Boolean))].sort(), [assets]);
  const allVendors = useMemo(() => [...new Set(assets.flatMap((asset) => asset.detections.map((detection) => detection.vendor).filter((vendor): vendor is string => Boolean(vendor))))].sort(), [assets]);

  const filteredDigitalAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((record) => {
      if (companyFilter !== "all" && record.companyId !== companyFilter) return false;
      if (assetStatusFilter === "active" && !record.asset.is_active) return false;
      if (assetStatusFilter === "inactive" && record.asset.is_active) return false;
      const matches = record.detections.filter((detection) =>
        (categoryFilter === "all" || detection.category === categoryFilter) &&
        (vendorFilter === "all" || detection.vendor === vendorFilter) &&
        matchesConfidence(detection.confidence, confidenceFilter)
      );
      const hasDetectionFilter = categoryFilter !== "all" || vendorFilter !== "all" || confidenceFilter !== "all";
      if (hasDetectionFilter && matches.length === 0) return false;
      const searchable = [
        record.companyName,
        record.companyDomain,
        record.asset.hostname,
        record.asset.asset_type,
        record.asset.environment ?? "",
        ...record.detections.flatMap((detection) => [detection.technology, detection.category, detection.vendor ?? "", detection.version ?? ""]),
      ].join(" ").toLowerCase();
      if (q && !searchable.includes(q)) return false;
      return true;
    }).map((record) => ({
      ...record,
      detections: record.detections.filter((detection) =>
        (categoryFilter === "all" || detection.category === categoryFilter) &&
        (vendorFilter === "all" || detection.vendor === vendorFilter) &&
        matchesConfidence(detection.confidence, confidenceFilter)
      ),
    })).sort((a, b) => {
      if (sortBy === "latest") return new Date(b.observedAt ?? b.asset.last_seen_at).getTime() - new Date(a.observedAt ?? a.asset.last_seen_at).getTime();
      if (sortBy === "confidence") {
        const aConfidence = a.detections.length ? Math.max(...a.detections.map((item) => item.confidence)) : 0;
        const bConfidence = b.detections.length ? Math.max(...b.detections.map((item) => item.confidence)) : 0;
        return bConfidence - aConfidence;
      }
      return a.companyName.localeCompare(b.companyName) || a.asset.hostname.localeCompare(b.asset.hostname);
    });
  }, [assets, search, companyFilter, categoryFilter, vendorFilter, confidenceFilter, assetStatusFilter, sortBy]);

  const industrialRecords: IntelligenceRecord[] = useMemo(() => {
    const companyDetails = (companyId: string) => companyById.get(companyId);
    let records: IntelligenceRecord[] = [];
    if (pillar === "industrial" && industrialView === "facilities") {
      records = facilities.map((facility) => {
        const company = companyDetails(facility.competitor_id);
        return {
          id: facility.id,
          companyId: facility.competitor_id,
          companyName: company?.name ?? "Unmapped company",
          companyDomain: company?.domain ?? "",
          title: facility.canonical_name,
          category: facility.facility_type,
          summary: [facility.address, facility.city, facility.region, facility.country].filter(Boolean).join(", ") || "Facility location was not resolved from available source data.",
          status: facility.discovery_status || "candidate",
          confidence: Number(facility.confidence ?? 0),
          location: [facility.city, facility.region, facility.country].filter(Boolean).join(", "),
          sourceTitle: facility.source_title || facility.source_domain || "",
          sourceUrl: facility.source_url,
          updatedAt: facility.last_seen_at || facility.updated_at,
          detail: "Facility record · last seen " + formatDate(facility.last_seen_at),
        };
      });
    } else if (pillar === "industrial" && industrialView === "equipment") {
      records = equipment.map((item) => {
        const company = companyDetails(item.competitor_id);
        return {
          id: item.id,
          companyId: item.competitor_id,
          companyName: company?.name ?? "Unmapped company",
          companyDomain: company?.domain ?? "",
          title: item.equipment_name,
          category: item.category,
          summary: [item.manufacturer, item.model].filter(Boolean).join(" · ") || "Manufacturer and model have not been confirmed.",
          status: item.inventory_status || "candidate",
          confidence: Number(item.confidence ?? 0),
          location: item.facility_key || "Facility not linked",
          sourceTitle: item.reviewer_notes || "",
          sourceUrl: null,
          updatedAt: item.last_seen_at || item.updated_at,
          detail: "Relationship: " + (item.relationship || "unknown") + (item.quantity ? " · Quantity: " + item.quantity : ""),
        };
      });
    } else {
      const wantedPillar = pillar === "operational" ? "operational" : "industrial";
      records = findings.filter((finding) => finding.pillar === wantedPillar).map((finding) => {
        const company = companyDetails(finding.competitor_id);
        return {
          id: finding.id,
          companyId: finding.competitor_id,
          companyName: company?.name ?? "Unmapped company",
          companyDomain: company?.domain ?? "",
          title: finding.item_name,
          category: finding.category,
          summary: finding.description || "No narrative summary was provided with this finding.",
          status: finding.status || "inferred",
          confidence: Number(finding.confidence ?? 0),
          location: finding.location || "",
          sourceTitle: finding.source_title || finding.source_domain || "",
          sourceUrl: finding.source_url,
          updatedAt: finding.observed_at || finding.updated_at || finding.created_at,
          detail: [finding.evidence_type, finding.manufacturer, finding.model, finding.operational_role].filter(Boolean).join(" · "),
        };
      });
    }

    const q = search.trim().toLowerCase();
    return records.filter((record) => {
      if (companyFilter !== "all" && record.companyId !== companyFilter) return false;
      if (categoryFilter !== "all" && record.category !== categoryFilter) return false;
      if (reviewStatusFilter !== "all" && record.status.toLowerCase() !== reviewStatusFilter.toLowerCase()) return false;
      if (!matchesConfidence(record.confidence, confidenceFilter)) return false;
      const searchable = [record.companyName, record.companyDomain, record.title, record.category, record.summary, record.location, record.status, record.sourceTitle, record.detail].join(" ").toLowerCase();
      return !q || searchable.includes(q);
    }).sort((a, b) => {
      if (sortBy === "confidence") return b.confidence - a.confidence;
      if (sortBy === "company") return a.companyName.localeCompare(b.companyName) || a.title.localeCompare(b.title);
      return new Date(b.updatedAt ?? 0).getTime() - new Date(a.updatedAt ?? 0).getTime();
    });
  }, [pillar, industrialView, facilities, equipment, findings, companyFilter, categoryFilter, reviewStatusFilter, confidenceFilter, search, sortBy, companyById]);

  const currentCategories = useMemo(() => {
    if (pillar === "digital") return allDigitalCategories;
    if (pillar === "industrial" && industrialView === "facilities") {
      return [...new Set(facilities.map((record) => record.facility_type).filter(Boolean))].sort();
    }
    if (pillar === "industrial" && industrialView === "equipment") {
      return [...new Set(equipment.map((record) => record.category).filter(Boolean))].sort();
    }
    const targetPillar = pillar === "operational" ? "operational" : "industrial";
    return [...new Set(findings.filter((finding) => finding.pillar === targetPillar).map((record) => record.category).filter(Boolean))].sort();
  }, [pillar, industrialView, allDigitalCategories, facilities, equipment, findings]);
  const currentStatuses = useMemo(() => {
    if (pillar === "industrial" && industrialView === "facilities") {
      return [...new Set(facilities.map((record) => record.discovery_status).filter(Boolean))].sort();
    }
    if (pillar === "industrial" && industrialView === "equipment") {
      return [...new Set(equipment.map((record) => record.inventory_status).filter(Boolean))].sort();
    }
    const targetPillar = pillar === "operational" ? "operational" : "industrial";
    return [...new Set(findings.filter((finding) => finding.pillar === targetPillar).map((record) => record.status).filter(Boolean))].sort();
  }, [pillar, industrialView, facilities, equipment, findings]);

  const totalTechnologyCount = new Set(assets.flatMap((asset) => asset.detections.map((detection) => detection.technology))).size;
  const assetCountWithCurrentStack = assets.filter((asset) => asset.detections.length > 0).length;
  const currentMaxPage = pillar === "digital"
    ? Math.max(1, Math.ceil(filteredDigitalAssets.length / PAGE_SIZE))
    : Math.max(1, Math.ceil(industrialRecords.length / PAGE_SIZE));
  const pagedDigitalAssets = filteredDigitalAssets.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pagedIndustrialRecords = industrialRecords.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const chooseCompany = (companyId: string) => {
    setCompanyFilter(companyId);
    setPillar("digital");
    setPage(1);
  };

  const pillarTabs: { value: PillarTab; label: string; icon: typeof Activity; caption: string }[] = [
    { value: "overview", label: "Overview", icon: Gauge, caption: "Coverage and live signals" },
    { value: "digital", label: "Digital", icon: Cpu, caption: "Website stack & change events" },
    { value: "industrial", label: "Industrial", icon: Factory, caption: "Facilities & equipment" },
    { value: "operational", label: "Operational", icon: Workflow, caption: "Operating model & process signals" },
  ];

  if (loading) {
    return (
      <RivalMapLoader
        variant="page"
        title="Mapping the technology landscape"
        subtitle="Loading monitored assets, observed technologies and operating signals."
      />
    );
  }

  return (
    <div className="min-h-full bg-[#F4F8FB] text-slate-900">
      <header className="border-b border-slate-200 bg-white px-4 py-5 sm:px-6 xl:px-8">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.18em] text-slate-400">
              <TerminalSquare className="h-3.5 w-3.5 text-violet-500" /> Market intelligence / competitive monitoring
            </div>
            <h1 className="text-[24px] font-black tracking-tight text-slate-950 sm:text-[28px]">Competitive Intelligence Terminal</h1>
            <p className="mt-1 max-w-3xl text-[12px] leading-relaxed text-slate-500">One evidence-led view of competitors’ digital footprint, industrial capacity and operational signals.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-[9px] font-black uppercase tracking-wider text-slate-600"><ShieldCheck className="h-3.5 w-3.5" /> Workspace-scoped</span>
            <button type="button" onClick={() => void load(true)} disabled={refreshing} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[11px] font-extrabold text-slate-600 shadow-sm transition-colors hover:border-violet-200 hover:text-violet-700 disabled:opacity-60">
              {refreshing ? <RivalMapLoader variant="inline" title="Refreshing technology intelligence" /> : <RefreshCw className="h-3.5 w-3.5" />} Refresh data
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-5 px-4 py-5 sm:px-6 xl:px-8">
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[11px] text-rose-800">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <div><p className="font-extrabold">Could not refresh the intelligence inventory</p><p className="mt-1">{error}</p><p className="mt-1 text-rose-700">The most recent successfully loaded snapshot remains visible where available.</p></div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Tracked companies" value={competitors.length} description="Competitors in this workspace" icon={Building2} tone="violet" />
          <StatCard label="Digital assets" value={assets.length.toLocaleString()} description={assetCountWithCurrentStack.toLocaleString() + " with a current detected stack"} icon={Globe2} tone="teal" />
          <StatCard label="Unique technologies" value={totalTechnologyCount.toLocaleString()} description="Distinct technology names in the latest observations" icon={Cpu} tone="blue" />
          <StatCard label="Industrial records" value={(facilities.length + equipment.length).toLocaleString()} description={facilities.length.toLocaleString() + " facilities · " + equipment.length.toLocaleString() + " equipment records"} icon={Factory} tone="amber" />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <PillarCard active={pillar === "overview"} label="Overview" descriptor="Company coverage, signal flow and key definitions" count={findings.length.toLocaleString() + " findings"} icon={Gauge} tone="bg-slate-100 text-slate-700" onClick={() => setPillar("overview")} />
          <PillarCard active={pillar === "digital"} label="Digital intelligence" descriptor="Observed web stack, vendors, versions and changes" count={assets.length.toLocaleString() + " assets"} icon={Cpu} tone="bg-violet-50 text-violet-700" onClick={() => setPillar("digital")} />
          <PillarCard active={pillar === "industrial"} label="Industrial intelligence" descriptor="Facilities, labs, equipment and capabilities" count={(facilities.length + equipment.length).toLocaleString() + " records"} icon={Factory} tone="bg-amber-50 text-amber-700" onClick={() => setPillar("industrial")} />
          <PillarCard active={pillar === "operational"} label="Operational intelligence" descriptor="Operating-model findings with source and evidence state" count={findings.filter((finding) => finding.pillar === "operational").length.toLocaleString() + " signals"} icon={Workflow} tone="bg-sky-50 text-sky-700" onClick={() => setPillar("operational")} />
        </div>

        <TechnologyNotificationFeed />
        <HelpStrip />

        <nav className="flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm" aria-label="Intelligence pillars">
          {pillarTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button key={tab.value} type="button" onClick={() => setPillar(tab.value)} className={`flex min-w-[145px] flex-1 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors ${pillar === tab.value ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}>
                <Icon className="h-4 w-4 shrink-0" />
                <span className="min-w-0"><span className="block text-[11px] font-extrabold">{tab.label}</span><span className={`mt-0.5 block truncate text-[9px] ${pillar === tab.value ? "text-slate-300" : "text-slate-400"}`}>{tab.caption}</span></span>
              </button>
            );
          })}
        </nav>

        {pillar === "overview" && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><p className="text-[10px] font-black uppercase tracking-[0.15em] text-violet-600">Executive coverage</p><h2 className="mt-1 text-[17px] font-black tracking-tight text-slate-900">Company intelligence matrix</h2><p className="mt-1 text-[11px] text-slate-500">Select a company to open its Digital asset profile. Counts represent records currently stored in Supabase.</p></div>
              <span className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-500">{coverage.length} companies mapped</span>
            </div>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-left">
                  <thead><tr className="border-b border-slate-100 bg-slate-50/80">{["Company", "Digital assets", "Stack breadth", "Facilities", "Equipment", "Findings", "Latest digital observation", ""].map((label) => <th key={label} className="whitespace-nowrap px-4 py-3 text-[9px] font-black uppercase tracking-[0.12em] text-slate-400">{label}</th>)}</tr></thead>
                  <tbody>
                    {coverage.map((row) => (
                      <tr key={row.company.id} className="border-b border-slate-100 last:border-0 hover:bg-violet-50/20">
                        <td className="px-4 py-3"><p className="text-[11px] font-extrabold text-slate-800">{row.company.name}</p><p className="mt-0.5 text-[10px] text-slate-400">{row.company.domain}</p></td>
                        <td className="px-4 py-3"><p className="text-[12px] font-black tabular-nums text-slate-800">{row.assetCount.toLocaleString()}</p><p className="text-[9px] text-slate-400">{row.activeAssets.toLocaleString()} active</p></td>
                        <td className="px-4 py-3"><span className="text-[12px] font-black tabular-nums text-violet-700">{row.technologyCount}</span><p className="text-[9px] text-slate-400">{row.assetsWithDetections} assets with detections</p></td>
                        <td className="px-4 py-3 text-[12px] font-bold tabular-nums text-slate-700">{row.facilityCount}</td>
                        <td className="px-4 py-3 text-[12px] font-bold tabular-nums text-slate-700">{row.equipmentCount}</td>
                        <td className="px-4 py-3 text-[12px] font-bold tabular-nums text-slate-700">{row.findingCount}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-[10px] text-slate-500">{formatDateTime(row.latestObservation)}</td>
                        <td className="px-4 py-3"><button type="button" onClick={() => chooseCompany(row.company.id)} className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-extrabold text-slate-600 hover:border-violet-200 hover:text-violet-700">Open company <ArrowUpRight className="h-3 w-3" /></button></td>
                      </tr>
                    ))}
                    {coverage.length === 0 && <tr><td colSpan={8} className="px-4 py-10 text-center text-[11px] text-slate-400">No competitors are configured for this workspace.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-2xl border border-violet-100 bg-white p-4"><div className="flex items-center gap-2 text-violet-700"><Cpu className="h-4 w-4" /><h3 className="text-[11px] font-extrabold">Digital: what technology do they use?</h3></div><p className="mt-2 text-[10px] leading-relaxed text-slate-500">Compare monitored domains, detected vendor stack, confidence, asset reachability and changes over time. Use it to spot technology adoption or changes in their web estate.</p><button type="button" onClick={() => setPillar("digital")} className="mt-3 inline-flex items-center gap-1 text-[10px] font-extrabold text-violet-700">Explore Digital <ArrowUpRight className="h-3 w-3" /></button></div>
              <div className="rounded-2xl border border-amber-100 bg-white p-4"><div className="flex items-center gap-2 text-amber-700"><Factory className="h-4 w-4" /><h3 className="text-[11px] font-extrabold">Industrial: what can they operate?</h3></div><p className="mt-2 text-[10px] leading-relaxed text-slate-500">Compare candidate and supported facilities, labs, equipment types, manufacturers and source evidence. Validate candidates before treating them as owned or operated assets.</p><button type="button" onClick={() => setPillar("industrial")} className="mt-3 inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-700">Explore Industrial <ArrowUpRight className="h-3 w-3" /></button></div>
              <div className="rounded-2xl border border-sky-100 bg-white p-4"><div className="flex items-center gap-2 text-sky-700"><Workflow className="h-4 w-4" /><h3 className="text-[11px] font-extrabold">Operational: how do they work?</h3></div><p className="mt-2 text-[10px] leading-relaxed text-slate-500">Review the current operating-model signals and their source, confidence and evidence state. Sparse data is shown explicitly instead of silently blending it into another pillar.</p><button type="button" onClick={() => setPillar("operational")} className="mt-3 inline-flex items-center gap-1 text-[10px] font-extrabold text-sky-700">Explore Operational <ArrowUpRight className="h-3 w-3" /></button></div>
            </div>
          </section>
        )}

        {pillar !== "overview" && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.15em] text-violet-600">{pillar} intelligence / search and screening</p>
                <h2 className="mt-1 text-[17px] font-black tracking-tight text-slate-900">{pillar === "digital" ? "Digital footprint register" : pillar === "industrial" ? "Industrial capability register" : "Operational signal register"}</h2>
                <p className="mt-1 max-w-3xl text-[11px] text-slate-500">{pillar === "digital" ? "Every monitored asset is associated with its competitor; expand an asset to inspect the latest detected technologies." : pillar === "industrial" ? "Facilities and equipment are separated into their own evidence-backed inventories, with candidate vs supported status preserved." : "Operational findings are not mixed into Digital or Industrial. Source, confidence and inferred/observed status remain visible."}</p>
              </div>
              <span className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-500">{lastLoadedAt ? "Data loaded " + formatDateTime(lastLoadedAt) : "Load time unavailable"}</span>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
              <div className="mb-3 flex items-center gap-2 px-1"><SlidersHorizontal className="h-4 w-4 text-violet-600" /><span className="text-[11px] font-extrabold text-slate-700">Screen & filter</span><span className="text-[10px] text-slate-400">Filters apply to the active pillar</span></div>
              <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-6">
                <label className="relative md:col-span-2 xl:col-span-2">
                  <span className="sr-only">Search intelligence</span>
                  <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search companies, domains, items, vendors…" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-[11px] text-slate-800 outline-none transition focus:border-violet-300 focus:bg-white focus:ring-2 focus:ring-violet-100" />
                </label>
                <label>
                  <span className="sr-only">Filter by company</span>
                  <select value={companyFilter} onChange={(event) => { setCompanyFilter(event.target.value); setPage(1); }} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[11px] text-slate-700 outline-none focus:border-violet-300">
                    <option value="all">All companies</option>
                    {competitors.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
                  </select>
                </label>
                <label>
                  <span className="sr-only">Filter by category</span>
                  <select value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value); setPage(1); }} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[11px] text-slate-700 outline-none focus:border-violet-300">
                    <option value="all">All categories</option>
                    {currentCategories.map((category) => <option key={category} value={category}>{category.replaceAll("_", " ")}</option>)}
                  </select>
                </label>
                {pillar === "digital" ? (
                  <label>
                    <span className="sr-only">Filter by vendor</span>
                    <select value={vendorFilter} onChange={(event) => { setVendorFilter(event.target.value); setPage(1); }} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[11px] text-slate-700 outline-none focus:border-violet-300">
                      <option value="all">All vendors</option>
                      {allVendors.map((vendor) => <option key={vendor} value={vendor}>{vendor}</option>)}
                    </select>
                  </label>
                ) : (
                  <label>
                    <span className="sr-only">Filter by evidence status</span>
                    <select value={reviewStatusFilter} onChange={(event) => { setReviewStatusFilter(event.target.value); setPage(1); }} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[11px] text-slate-700 outline-none focus:border-violet-300">
                      <option value="all">All evidence states</option>
                      {currentStatuses.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}
                    </select>
                  </label>
                )}
                <label>
                  <span className="sr-only">Filter by confidence</span>
                  <select value={confidenceFilter} onChange={(event) => { setConfidenceFilter(event.target.value as ConfidenceFilter); setPage(1); }} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[11px] text-slate-700 outline-none focus:border-violet-300">
                    <option value="all">Any confidence</option><option value="high">High ≥80%</option><option value="medium">Medium 50–79%</option><option value="low">Low &lt;50%</option>
                  </select>
                </label>
                <label>
                  <span className="sr-only">Sort intelligence</span>
                  <select value={sortBy} onChange={(event) => { setSortBy(event.target.value); setPage(1); }} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[11px] text-slate-700 outline-none focus:border-violet-300">
                    <option value="company">Sort: Company</option><option value="latest">Sort: Latest</option><option value="confidence">Sort: Confidence</option>
                  </select>
                </label>
                {pillar === "digital" && (
                  <label>
                    <span className="sr-only">Filter asset state</span>
                    <select value={assetStatusFilter} onChange={(event) => { setAssetStatusFilter(event.target.value as AssetStatusFilter); setPage(1); }} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[11px] text-slate-700 outline-none focus:border-violet-300">
                      <option value="all">Active & inactive</option><option value="active">Active only</option><option value="inactive">Inactive only</option>
                    </select>
                  </label>
                )}
                <button type="button" onClick={() => { setSearch(""); setCompanyFilter("all"); setCategoryFilter("all"); setVendorFilter("all"); setConfidenceFilter("all"); setAssetStatusFilter("all"); setReviewStatusFilter("all"); setSortBy("company"); setPage(1); }} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-[10px] font-extrabold text-slate-500 hover:border-violet-200 hover:text-violet-700"><ArrowDownWideNarrow className="h-3.5 w-3.5" /> Reset filters</button>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <p className="text-[10px] text-slate-400">{pillar === "digital" ? filteredDigitalAssets.length.toLocaleString() + " matching assets · " + currentCategories.length + " categories" : industrialRecords.length.toLocaleString() + " matching records"}</p>
                <p className="inline-flex items-center gap-1 text-[9px] text-slate-400"><ShieldCheck className="h-3.5 w-3.5" /> Company-scoped workspace data</p>
              </div>
            </div>

            {pillar === "industrial" && (
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm">
                {([
                  ["facilities", "Facilities", facilities.length],
                  ["equipment", "Equipment", equipment.length],
                  ["findings", "Industrial findings", findings.filter((finding) => finding.pillar === "industrial").length],
                ] as const).map(([value, label, count]) => (
                  <button key={value} type="button" onClick={() => { setIndustrialView(value); setPage(1); }} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[10px] font-extrabold transition-colors ${industrialView === value ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}>
                    {label}<span className={`rounded-full px-1.5 py-0.5 text-[9px] ${industrialView === value ? "bg-white/15 text-white" : "bg-slate-100 text-slate-500"}`}>{count}</span>
                  </button>
                ))}
              </div>
            )}

            {pillar === "digital" ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {coverage.slice(0, 8).map((row) => (
                    <button key={row.company.id} type="button" onClick={() => setCompanyFilter(companyFilter === row.company.id ? "all" : row.company.id)} className={`rounded-xl border p-3 text-left transition-colors ${companyFilter === row.company.id ? "border-violet-300 bg-violet-50" : "border-slate-200 bg-white hover:border-violet-200"}`}>
                      <span className="block truncate text-[11px] font-extrabold text-slate-800">{row.company.name}</span>
                      <span className="mt-1 block text-[10px] text-slate-400">{row.assetCount} assets · {row.technologyCount} technologies</span>
                      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-violet-500" style={{ width: assets.length ? `${Math.min(100, row.assetCount / assets.length * 100)}%` : "0%" }} /></span>
                    </button>
                  ))}
                </div>
                <DigitalInventory assets={pagedDigitalAssets} totalMatches={filteredDigitalAssets.length} onOpenCompany={(id) => { setCompanyFilter(id); setPage(1); }} />
              </>
            ) : (
              <IntelligenceRegister
                records={pagedIndustrialRecords}
                emptyTitle={pillar === "operational" ? "No operational records currently stored" : "No industrial records match these filters"}
                emptyDescription={pillar === "operational"
                  ? "The operational pillar is kept separate from digital and industrial findings. No record does not mean no operational risk; it means no matching signal has been stored yet."
                  : "Try another company, category, confidence level or evidence status. Candidate and supported records are retained as distinct states."}
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
              <p className="text-[10px] text-slate-500">Page <strong>{page}</strong> of <strong>{currentMaxPage}</strong> · {PAGE_SIZE} rows per page maximum</p>
              <div className="flex items-center gap-2">
                <button type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-extrabold text-slate-600 hover:bg-slate-50 disabled:opacity-40">Previous</button>
                <button type="button" disabled={page >= currentMaxPage} onClick={() => setPage((current) => Math.min(currentMaxPage, current + 1))} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-extrabold text-slate-600 hover:bg-slate-50 disabled:opacity-40">Next</button>
              </div>
            </div>
          </section>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 py-3 text-[9px] text-slate-400">
          <span>RivalMap Intelligence Terminal · Evidence-led competitive monitoring</span>
          <span className="inline-flex items-center gap-1.5"><Signal className="h-3.5 w-3.5" /> Latest known observation: {formatDateTime(assets.map((asset) => asset.observedAt).filter(Boolean).sort().reverse()[0] ?? null)}</span>
        </footer>
      </main>
    </div>
  );
}
