"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BellRing,
  Building2,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Globe2,
  Handshake,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Workflow,
} from "lucide-react";
import { fetchAllTechnologyData } from "@/app/(app)/actions";
import type {
  CompetitorRow,
  TechnologyAssetRow,
  TechnologyDetectionRow,
  TechnologyIntelligenceFindingRow,
  TechnologyObservationRow,
} from "@/lib/supabase/types";
import { TechnologyNotificationFeed } from "@/components/notifications/NotificationCenter";
import RivalMapLoader from "@/components/ui/RivalMapLoader";

type View = "overview" | "digital" | "service" | "operational";
type Company = Pick<CompetitorRow, "id" | "name" | "domain" | "is_tracked" | "status">;

type DigitalAsset = {
  asset: TechnologyAssetRow;
  company: Company | undefined;
  observedAt: string | null;
  reachable: boolean | null;
  detections: TechnologyDetectionRow[];
};

const VIEW_CONFIG: { id: View; label: string; description: string; icon: typeof Activity }[] = [
  { id: "overview", label: "Overview", description: "Workspace coverage and recent signals", icon: Activity },
  { id: "digital", label: "Digital platforms", description: "Web platforms, vendors and technology changes", icon: Cpu },
  { id: "service", label: "Service & experience", description: "Concierge, travel, loyalty and experience propositions", icon: Sparkles },
  { id: "operational", label: "Operational signals", description: "Leadership, delivery models and operating changes", icon: Workflow },
];

function formatDate(value: string | null | undefined) {
  if (!value) return "Not observed";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not observed";
  return date.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
}

function StatCard({
  label,
  value,
  note,
  icon: Icon,
  accent,
}: {
  label: string;
  value: number;
  note: string;
  icon: typeof Activity;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[9px] font-black uppercase tracking-[0.14em] text-slate-400">{label}</p>
          <p className="mt-2 text-2xl font-black tracking-tight text-slate-900 tabular-nums">{value.toLocaleString()}</p>
          <p className="mt-1 text-[10px] leading-relaxed text-slate-500">{note}</p>
        </div>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${accent}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
    </div>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center">
      <Sparkles className="mx-auto h-6 w-6 text-slate-300" />
      <p className="mt-3 text-[13px] font-extrabold text-slate-700">{title}</p>
      <p className="mx-auto mt-1 max-w-xl text-[11px] leading-relaxed text-slate-400">{description}</p>
    </div>
  );
}

function DigitalAssets({ assets }: { assets: DigitalAsset[] }) {
  if (!assets.length) {
    return <EmptyState title="No digital platform records yet" description="Add a provider domain and connect its digital monitoring sources to begin tracking technologies and platform changes." />;
  }
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-4 py-3">
        <h3 className="text-[12px] font-extrabold text-slate-900">Digital platform register</h3>
        <p className="mt-0.5 text-[10px] text-slate-400">Monitored domains and their latest observed technology stack.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/80">
              {["Provider", "Monitored domain", "Detected platforms", "Reachability", "Last observed"].map((label) => (
                <th key={label} className="whitespace-nowrap px-4 py-3 text-[9px] font-black uppercase tracking-[0.12em] text-slate-400">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {assets.map((record) => (
              <tr key={record.asset.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/70">
                <td className="px-4 py-3 text-[11px] font-extrabold text-slate-800">{record.company?.name ?? "Unmapped provider"}</td>
                <td className="px-4 py-3 text-[10px] text-slate-500">{record.asset.hostname}</td>
                <td className="px-4 py-3">
                  <div className="flex max-w-[340px] flex-wrap gap-1.5">
                    {record.detections.slice(0, 5).map((detection) => (
                      <span key={detection.id} className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[9px] font-bold text-slate-700" title={`${detection.category} · ${detection.vendor ?? "Vendor not identified"}`}>
                        {detection.technology}{detection.version ? ` ${detection.version}` : ""}
                      </span>
                    ))}
                    {!record.detections.length && <span className="text-[10px] text-slate-400">No current detections</span>}
                    {record.detections.length > 5 && <span className="text-[9px] font-bold text-slate-500">+{record.detections.length - 5} more</span>}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-1 text-[9px] font-extrabold ${record.reachable ? "bg-emerald-50 text-emerald-700" : record.reachable === false ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-500"}`}>
                    {record.reachable === null ? "Unknown" : record.reachable ? "Reachable" : "Unavailable"}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-[10px] text-slate-500">{formatDate(record.observedAt ?? record.asset.last_seen_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SignalCards({
  records,
  emptyTitle,
  emptyDescription,
}: {
  records: TechnologyIntelligenceFindingRow[];
  emptyTitle: string;
  emptyDescription: string;
}) {
  if (!records.length) return <EmptyState title={emptyTitle} description={emptyDescription} />;
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {records.map((record) => {
        const confidence = Math.max(0, Math.min(100, Math.round(Number(record.confidence ?? 0) * 100)));
        return (
          <article key={record.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-[var(--accent-strong)]">
                {(record.category || record.pillar || "Signal").replaceAll("_", " ")}
              </span>
              <span className="text-[9px] font-bold text-slate-400">{formatDate(record.observed_at ?? record.updated_at)}</span>
            </div>
            <h3 className="mt-3 text-[13px] font-extrabold leading-snug text-slate-900">{record.item_name}</h3>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{record.description || "No additional description was provided."}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
              <span className="text-[10px] font-bold text-slate-700">{record.status.replaceAll("_", " ")}</span>
              <span className="text-slate-300">·</span>
              <span className="text-[10px] text-slate-500">{confidence}% confidence</span>
              {record.location && <><span className="text-slate-300">·</span><span className="text-[10px] text-slate-500">{record.location}</span></>}
              {record.source_url && (
                <a href={record.source_url} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-[10px] font-extrabold text-[var(--accent)] hover:underline">
                  Source <ArrowUpRight className="h-3 w-3" />
                </a>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

function classifyServiceFinding(finding: TechnologyIntelligenceFindingRow) {
  return /service|experience|lifestyle|loyalty|travel|concierge|hospitality|benefit|member|partnership|rewards/i.test(
    [finding.pillar, finding.category, finding.item_name, finding.description].filter(Boolean).join(" ")
  );
}

export default function TechnologyTerminal() {
  const [view, setView] = useState<View>("overview");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [assets, setAssets] = useState<DigitalAsset[]>([]);
  const [competitors, setCompetitors] = useState<Company[]>([]);
  const [findings, setFindings] = useState<TechnologyIntelligenceFindingRow[]>([]);
  const [search, setSearch] = useState("");

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const technology = await fetchAllTechnologyData();
      const companyMap = new Map(technology.competitors.map((company) => [company.id, company]));
      const latestByAsset = new Map<string, TechnologyObservationRow>();
      for (const observation of technology.obs) {
        const current = latestByAsset.get(observation.asset_id);
        if (!current || new Date(observation.observed_at).getTime() > new Date(current.observed_at).getTime()) {
          latestByAsset.set(observation.asset_id, observation);
        }
      }
      const detectionsByObservation = new Map<string, TechnologyDetectionRow[]>();
      for (const detection of technology.dets) {
        const current = detectionsByObservation.get(detection.observation_id) ?? [];
        current.push(detection);
        detectionsByObservation.set(detection.observation_id, current);
      }
      const nextAssets = technology.assets.map((asset) => {
        const observation = latestByAsset.get(asset.id);
        return {
          asset,
          company: companyMap.get(asset.competitor_id),
          observedAt: observation?.observed_at ?? null,
          reachable: observation?.reachable ?? null,
          detections: observation ? detectionsByObservation.get(observation.id) ?? [] : [],
        };
      }).sort((a, b) => (a.company?.name ?? "").localeCompare(b.company?.name ?? "") || a.asset.hostname.localeCompare(b.asset.hostname));
      setAssets(nextAssets);
      setCompetitors(technology.competitors);
      setFindings(technology.findings);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The intelligence workspace could not be loaded.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const digitalAssets = useMemo(() => {
    const query = search.trim().toLowerCase();
    return assets.filter((record) => !query || [
      record.company?.name,
      record.company?.domain,
      record.asset.hostname,
      ...record.detections.flatMap((item) => [item.technology, item.vendor, item.category]),
    ].filter(Boolean).join(" ").toLowerCase().includes(query));
  }, [assets, search]);

  const serviceSignals = useMemo(() => findings.filter(classifyServiceFinding), [findings]);
  const operationalSignals = useMemo(() => findings.filter((record) => (
    /operational|delivery|workforce|leadership|process|customer|member/i.test(
      [record.pillar, record.category, record.item_name, record.description].filter(Boolean).join(" ")
    ) && !classifyServiceFinding(record)
  )), [findings]);

  if (loading) {
    return <RivalMapLoader variant="page" title="Loading lifestyle intelligence" subtitle="Connecting monitored providers, digital platforms and service signals." />;
  }

  const totalTech = new Set(assets.flatMap((asset) => asset.detections.map((detection) => detection.technology))).size;
  const latestObservation = assets.map((asset) => asset.observedAt).filter(Boolean).sort().reverse()[0] ?? null;

  return (
    <div className="min-h-full bg-[#F7FAFC] text-slate-900">
      <header className="border-b border-slate-200 bg-white px-4 py-5 sm:px-6 xl:px-8">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.18em] text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" /> Lifestyle intelligence / provider monitoring
            </div>
            <h1 className="text-[24px] font-black tracking-tight text-slate-950 sm:text-[28px]">Digital & experience intelligence</h1>
            <p className="mt-1 max-w-3xl text-[12px] leading-relaxed text-slate-500">Track how concierge, travel, loyalty and lifestyle providers evolve their platforms, services and operating models.</p>
          </div>
          <button type="button" onClick={() => void load(true)} disabled={refreshing} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[11px] font-extrabold text-slate-600 shadow-sm transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-60">
            {refreshing ? <RivalMapLoader variant="inline" title="Refreshing intelligence" /> : <RefreshCw className="h-3.5 w-3.5" />} Refresh data
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-5 px-4 py-5 sm:px-6 xl:px-8">
        {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[11px] text-rose-800">{error}</div>}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Tracked providers" value={competitors.length} note="Providers configured in this workspace" icon={Building2} accent="bg-slate-100 text-slate-700" />
          <StatCard label="Digital assets" value={assets.length} note="Monitored websites and platforms" icon={Globe2} accent="bg-blue-50 text-blue-700" />
          <StatCard label="Distinct technologies" value={totalTech} note="Detected in the latest observations" icon={Cpu} accent="bg-violet-50 text-violet-700" />
          <StatCard label="Service signals" value={serviceSignals.length} note="Lifestyle, travel, loyalty and experience findings" icon={Handshake} accent="bg-emerald-50 text-emerald-700" />
        </div>

        <nav className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4" aria-label="Lifestyle intelligence views">
          {VIEW_CONFIG.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button key={item.id} type="button" onClick={() => setView(item.id)} aria-pressed={active}
                className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all ${active ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-sm" : "border-slate-200 bg-white hover:border-slate-300"}`}>
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${active ? "bg-white text-[var(--accent)]" : "bg-slate-100 text-slate-500"}`}><Icon className="h-4 w-4" /></span>
                <span><span className="block text-[11px] font-extrabold text-slate-900">{item.label}</span><span className="mt-1 block text-[9px] leading-relaxed text-slate-500">{item.description}</span></span>
              </button>
            );
          })}
        </nav>

        <TechnologyNotificationFeed />

        {view === "overview" && (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.15em] text-[var(--accent)]">Provider coverage</p>
                <h2 className="mt-1 text-[17px] font-black tracking-tight text-slate-900">Digital and service footprint</h2>
                <p className="mt-1 text-[11px] text-slate-500">Counts reflect records currently stored for the active workspace.</p>
              </div>
              <span className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-500">{formatDate(latestObservation)} · latest observation</span>
            </div>
            <div className="grid gap-3 lg:grid-cols-2">
              {competitors.map((company) => {
                const companyAssets = assets.filter((asset) => asset.asset.competitor_id === company.id);
                const companyServices = serviceSignals.filter((signal) => signal.competitor_id === company.id);
                const companyOperations = operationalSignals.filter((signal) => signal.competitor_id === company.id);
                return (
                  <article key={company.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div><h3 className="text-[12px] font-extrabold text-slate-900">{company.name}</h3><p className="mt-0.5 text-[10px] text-slate-400">{company.domain || "Domain not set"}</p></div>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="mt-4 grid grid-cols-3 gap-2">
                      <div className="rounded-xl bg-slate-50 px-3 py-2"><p className="text-[18px] font-black text-slate-900">{companyAssets.length}</p><p className="text-[9px] font-bold text-slate-500">Digital assets</p></div>
                      <div className="rounded-xl bg-slate-50 px-3 py-2"><p className="text-[18px] font-black text-slate-900">{companyServices.length}</p><p className="text-[9px] font-bold text-slate-500">Service signals</p></div>
                      <div className="rounded-xl bg-slate-50 px-3 py-2"><p className="text-[18px] font-black text-slate-900">{companyOperations.length}</p><p className="text-[9px] font-bold text-slate-500">Operational</p></div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}

        {view === "digital" && (
          <section className="space-y-3">
            <div><h2 className="text-[16px] font-black text-slate-900">Digital platform register</h2><p className="mt-1 text-[11px] text-slate-500">Detected web technologies, hosting, analytics and digital changes.</p></div>
            <label className="relative block max-w-xl">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search providers, domains or technologies…" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-[11px] text-slate-800 outline-none focus:border-[var(--accent)]" />
            </label>
            <DigitalAssets assets={digitalAssets} />
          </section>
        )}

        {view === "service" && (
          <section className="space-y-3">
            <div><h2 className="text-[16px] font-black text-slate-900">Service & experience signals</h2><p className="mt-1 text-[11px] text-slate-500">Track member propositions, concierge offerings, travel, loyalty, benefits and partnerships.</p></div>
            <SignalCards records={serviceSignals} emptyTitle="No service or experience signals yet" emptyDescription="Lifestyle and service findings will appear here as source-backed signals are collected." />
          </section>
        )}

        {view === "operational" && (
          <section className="space-y-3">
            <div><h2 className="text-[16px] font-black text-slate-900">Operational signals</h2><p className="mt-1 text-[11px] text-slate-500">Leadership, talent, fulfilment models and changes to how providers operate.</p></div>
            <SignalCards records={operationalSignals} emptyTitle="No operational signals yet" emptyDescription="Operational findings will appear here when evidence is available." />
          </section>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 py-3 text-[9px] text-slate-400">
          <span>Rivalmap · Lifestyle provider intelligence</span>
          <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" /> Workspace-scoped evidence</span>
        </footer>
      </main>
    </div>
  );
}
