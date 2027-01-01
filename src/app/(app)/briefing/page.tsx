"use client";

import CompanyLogo from "@/components/ui/CompanyLogo";
import { createPortal } from "react-dom";
import Morning from "./Morning";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle, ArrowUpRight, Building2, BriefcaseBusiness, CheckCircle2,
  ChevronDown, ChevronLeft, ChevronRight, Clock3, Eye, Star,
  LoaderCircle, Newspaper, Radio, RefreshCw, Search, ShieldCheck, Sparkles, Target,
} from "lucide-react";
import { useOrgContext } from "@/lib/context/OrgContext";
import { createClient, SUPABASE_CONFIGURED } from "@/lib/supabase/client";

type CompetitorOption = {
  id: string; name: string; slug: string; domain: string | null;
  logo_url?: string | null; is_primary: boolean;
};
type SourceItem = {
  id: string; title: string; source_name: string; url: string | null;
  published_at: string; source_table: string;
};
type HiringCheck = {
  id: string; location: string; active_openings: number;
  common_functions: string[];
  examples: { title: string; url: string | null; posted_at: string | null }[];
};
type BriefingCard = {
  highlights?: Highlight[];
  morning_rank?: number;
  headline: string; description: string; why_it_matters: string;
  classification: "signal" | "opportunity" | "risk";
  priority: "high" | "medium" | "low";
  geography: string | null; business_line: string | null;
  source_ids: string[]; sources: SourceItem[];
  cross_checks: { source_table: string; title: string; source_url: string | null }[];
  hiring_checks: HiringCheck[];
  verification_status: "strong_evidence" | "cross_corroborated" | "source_supported" | "cross_checked" | "single_source";
  image_url: string | null;
};
type BriefingInsight = {
  headline: string;
  description: string;
  source_ids: string[];
  sources?: SourceItem[];
};
type BriefingPeriod = {
  highlights?: Highlight[];
  morning_reviewed?: boolean;
  days: number; executive_headline: string; executive_summary: string;
  cards: BriefingCard[];
  metrics: { signals: number; evidence_reviewed?: number; featured_developments?: number; opportunities: number; risks: number };
  opportunities: BriefingInsight[];
  risks: BriefingInsight[];
  financial_readthrough?: BriefingInsight[];
  hiring_validation?: BriefingInsight[];
  governance_readthrough?: BriefingInsight[];
  notification_readthrough?: BriefingInsight[];
  leap_impact?: BriefingInsight[];
  recommended_actions?: BriefingInsight[];
  what_to_watch?: BriefingInsight[];
  latest_developments: {
    date: string; headline: string; description: string; source_url: string | null;
    source_name: string; source_id: string; source_table?: string; category?: string | null;
  }[];
  activity_ranking: {
    competitor_id: string; competitor_name: string; signal_count: number; rank: number;
  }[];
};
export type Snapshot = {
  competitor_id?: string;
  id: string; snapshot_date: string; generated_at: string; model: string;
  periods: Record<string, BriefingPeriod>; source_counts: Record<string, number>;
  status: string;
};

type ManualBriefingRun = {
  id: string;
  organization_id: string;
  competitor_id: string;
  status: "queued" | "running" | "completed" | "failed";
  progress: number;
  stage: string;
  message: string;
  error_message: string | null;
  created_at: string;
  started_at: string | null;
  updated_at: string;
  completed_at: string | null;
};

const PERIODS = [
  { value: "7", label: "Last 7 days" },
  { value: "10", label: "Last 10 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

function formatDate(value?: string | null, withTime = false) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleString("en-GB", withTime
    ? { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }
    : { day: "2-digit", month: "short", year: "numeric" });
}
function changeLabel(current: number, previous?: number) {
  if (previous === undefined || previous === null) return null;
  if (previous === 0 && current === 0) return "No change";
  if (previous === 0) return "New";
  const change = Math.round(((current - previous) / previous) * 100);
  return (change > 0 ? "+" : "") + change + "%";
}
function classificationStyle(value: BriefingCard["classification"]) {
  if (value === "opportunity") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (value === "risk") return "border-amber-200 bg-amber-50 text-amber-800";
  return "border-blue-200 bg-blue-50 text-blue-700";
}

function verificationLabel(value: BriefingCard["verification_status"]) {
  if (value === "strong_evidence") return "Multiple independent sources";
  if (value === "cross_corroborated" || value === "cross_checked") return "Cross-corroborated";
  return "Source-supported";
}
function verificationStyle(value: BriefingCard["verification_status"]) {
  if (value === "strong_evidence") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (value === "cross_corroborated" || value === "cross_checked") return "border-sky-200 bg-sky-50 text-sky-700";
  return "border-slate-200 bg-slate-50 text-slate-600";
}
function sourceCategory(table?: string) {
  if (table === "technology_intelligence_findings") return "Technology / operational";
  if (table === "industrial_facilities") return "Facilities";
  if (table === "industrial_equipment_inventory") return "Industrial equipment";
  if (table === "leap_opportunity_assessments") return "LEAP opportunity";
  if (table === "social_posts") return "Social";
  if (table === "hiring_jobs" || table === "hiring_job_snapshots") return "Hiring";
  if (table?.startsWith("financial_")) return "Financial";
  if (table?.startsWith("governance_")) return "Governance";
  if (table === "intelligence_notifications") return "Intelligence alert";
  if (table === "leap_strategy_research") return "LEAP strategy";
  if (["developments", "news_events", "news_items"].includes(table || "")) return "News";
  return "Other";
}
type Highlight = {
  phrase: string;
  urgency: "key" | "watch" | "critical";
  source_id: string;
};

const urgencyTheme = {
  key: { label: "Key point", style: "bg-blue-100 text-blue-950" },
  watch: { label: "Watch closely", style: "bg-amber-100 text-amber-950" },
  critical: { label: "Critical · act now", style: "bg-red-700 text-white" },
};

// Earlier snapshots lack annotations. Emphasize names and figures only,
// without inferring a deadline or urgency from a story's priority.
function readingHighlights(value: string, saved?: Highlight[]): Highlight[] {
  if (Array.isArray(saved)) return saved.filter(item =>
    typeof item?.phrase === "string" && item.phrase.length > 0 && item.phrase.length <= 72 &&
    Object.prototype.hasOwnProperty.call(urgencyTheme, item.urgency)
  ).slice(0, 3);
  const phrases = value.match(/\b(?:[A-Z][a-zA-Z-]+(?:\s+[A-Z][a-zA-Z-]+){1,4}|\d+(?:[.,]\d+)?%)/g) ?? [];
  return [...new Set(phrases)].slice(0, 2).map(phrase => ({ phrase, urgency: "key", source_id: "" }));
}

function emphasize(full: string, visible: string, highlights: Highlight[]) {
  const spans = highlights.flatMap(({ phrase, urgency }) => {
    if (!phrase || !Object.prototype.hasOwnProperty.call(urgencyTheme, urgency)) return [];
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const start = full.search(new RegExp(`(?<![\\p{L}\\p{N}_])${escaped}(?![\\p{L}\\p{N}_])`, "u"));
    const end = start + phrase.length;
    return start < 0 || end > visible.length ? [] : [{ start, end, urgency }];
  }).sort((a, b) => a.start - b.start);
  if (!spans.length) return visible;
  const result: React.ReactNode[] = [];
  let offset = 0;
  for (const { start, end, urgency } of spans) {
    if (start < offset) continue;
    const theme = urgencyTheme[urgency];
    result.push(visible.slice(offset, start),
      <mark key={start} title={theme.label} className={"box-decoration-clone rounded px-0.5 font-semibold " + theme.style}>
        <span className="sr-only">{theme.label}. </span>{visible.slice(start, end)}
      </mark>);
    offset = end;
  }
  return [...result, visible.slice(offset)];
}

function initialCompany(rows: CompetitorOption[], key: string) {
  let saved = "";
  try {
    if (key) saved = localStorage.getItem(key) ?? "";
  } catch { /* Storage may be blocked in a private browser. */ }
  const preferred = rows.find(row => row.id === saved);
  return {
    defaultId: preferred?.id ?? "",
    selectedId: (preferred ?? rows.find(row => row.is_primary) ?? rows[0])?.id ?? "",
  };
}

function EditorialVisual({ companyName, card }: { companyName: string; card: BriefingCard }) {
  const category = sourceCategory(card.sources?.[0]?.source_table);
  const highlights = readingHighlights([card.description, card.why_it_matters].join(". "), card.highlights);
  return (
    <aside className="flex h-full flex-col justify-center gap-5 bg-gradient-to-br from-[#eef5ff] to-[#e3eef7] p-6 text-slate-900 sm:p-8">
      <div className="flex items-center gap-2 text-sm font-bold text-blue-900">
        <Newspaper className="h-4 w-4" />{companyName} · {category}
      </div>
      <div>
        <p className="text-base font-bold leading-snug">{card.business_line || card.sources[0]?.source_name || category}</p>
        {card.geography && <p className="mt-1 text-sm text-slate-700">{card.geography}</p>}
      </div>
      {highlights.length > 0 && (
        <div className="space-y-3 border-t border-blue-900/15 pt-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-600">At a glance</h3>
          {highlights.map(({ phrase, urgency }) => {
            const theme = urgencyTheme[urgency];
            return <div key={phrase} className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className={"rounded-md px-2 py-1 text-xs font-bold " + theme.style}>{theme.label}</span>
              <span className="text-sm font-semibold">{phrase}</span>
            </div>;
          })}
        </div>
      )}
      {card.sources[0]?.url && <a className="inline-flex items-center gap-1 text-sm font-bold text-blue-900 hover:underline" href={card.sources[0].url} target="_blank" rel="noreferrer">
        {card.sources[0].source_name || "Read original source"} <ArrowUpRight className="h-4 w-4" />
      </a>}
    </aside>
  );
}

// Stored summaries may include escaped line breaks or pasted /n separators.
// Normalize before timing the reveal so its final frame matches static text.
function summaryText(value: string) {
  return value.replace(/\\r\\n|\\[rn]|(?:^|\s)\/n(?=\s|[A-Z]|$)/g, " ").replace(/\s+/g, " ").trim();
}

type ReadingState = {
  headline: React.ReactNode;
  description: React.ReactNode;
  why: React.ReactNode;
  outlook: React.ReactNode;
  evidence: boolean;
  metrics: boolean;
  showOutlook: boolean;
  insights: number;
  developments: boolean;
  ranking: boolean;
  finish: () => void;
};

// Build the saved briefing in reading order. The clock belongs to the reader
// so the navigation, profile query and daily intro don't rerender per word.
function BriefingReader({ enabled, card, summary, summaryHighlights, controls, children }: {
  enabled: boolean;
  card?: BriefingCard;
  summary: string;
  summaryHighlights?: Highlight[];
  controls: HTMLDivElement | null;
  children: (state: ReadingState) => React.ReactNode;
}) {
  const timeline = useMemo(() => {
    let time = 0;
    function pause(ms: number) {
      time += ms;
      return time;
    }
    function write(value = "", pace = 42) {
      const words = value.match(/\s*\S+\s*/gu) ?? [];
      const beats = words.map(word => ({
        word,
        at: pause(pace + (/[.!?]\s*$/.test(word) ? 90 : /[,;:]\s*$/.test(word) ? 45 : 0)),
      }));
      return { value, beats, end: pause(words.length ? 110 : 0) };
    }
    const headline = write(card?.headline, 72);
    const description = write(card?.description);
    const why = write(card?.why_it_matters ?? "");
    const evidence = time;
    const metrics = pause(150);
    const outlookStart = pause(130);
    const outlook = write(summaryText(summary), 32);
    const insights = pause(100);
    const developments = pause(9 * 90);
    const end = pause(180);
    return { headline, description, why, evidence, metrics, outlookStart, outlook, insights, developments, end };
  }, [card, summary]);

  const [elapsed, setElapsed] = useState(0);
  const [reduced, setReduced] = useState(false);
  const complete = !enabled || reduced || elapsed >= timeline.end;
  const now = complete ? timeline.end : elapsed;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (complete) return;
    let previous = performance.now();
    const timer = window.setInterval(() => {
      const next = performance.now();
      const delta = Math.min(next - previous, 100);
      previous = next;
      if (!document.hidden && !document.querySelector("dialog[open]")) {
        setElapsed(value => value + delta);
      }
    }, 32);
    return () => window.clearInterval(timer);
  }, [complete]);

  function text(part: typeof timeline.headline, saved?: Highlight[]) {
    const highlights = part === timeline.headline ? [] : readingHighlights(part.value, saved);
    if (now >= part.end) return emphasize(part.value, part.value, highlights);
    if (!part.beats.length || now < part.beats[0].at) return null;
    return <>
      {emphasize(part.value, part.beats.filter(beat => beat.at <= now).map(beat => beat.word).join(""), highlights)}
      <span aria-hidden="true" className="ml-0.5 inline-block h-[1em] w-0.5 align-text-bottom bg-[var(--accent)]" />
    </>;
  }

  const finish = () => setElapsed(Infinity);
  return (
    <>
      {enabled && !reduced && controls && createPortal(
        <button type="button" className="h-8 min-w-16 rounded-lg px-2 text-xs font-bold text-[var(--accent)] hover:bg-[var(--surface)]"
          onClick={complete ? () => setElapsed(0) : finish}>{complete ? "Replay" : "Show all"}</button>,
        controls,
      )}
      {children({
        headline: text(timeline.headline), description: text(timeline.description, card?.highlights),
        why: text(timeline.why, card?.highlights), outlook: text(timeline.outlook, summaryHighlights),
        evidence: now >= timeline.evidence, metrics: now >= timeline.metrics,
        showOutlook: now >= timeline.outlookStart,
        insights: Math.floor((now - timeline.insights) / 90) + 1,
        developments: now >= timeline.developments, ranking: complete, finish,
      })}
    </>
  );
}

export default function BriefingPage() {
  const { organizationId } = useOrgContext();
  const [competitors, setCompetitors] = useState<CompetitorOption[]>([]);
  const [readerControls, setReaderControls] = useState<HTMLDivElement | null>(null);
  const [userId, setUserId] = useState("");
  const [defaultId, setDefaultId] = useState("");
  const defaultKey = userId && organizationId ? `rivalmap:briefing:default:${organizationId}:${userId}` : "";
  const [selectedId, setSelectedId] = useState("");
  const [period, setPeriod] = useState("7");
  const [search, setSearch] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [competitorsLoading, setCompetitorsLoading] = useState(true);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [peerReady, setPeerReady] = useState(false);
  const [peerSnapshots, setPeerSnapshots] = useState<Snapshot[]>([]);
  const [peerRefreshKey, setPeerRefreshKey] = useState(0);
  const [developmentFilter, setDevelopmentFilter] = useState("all");
  const [snapshotLoading, setSnapshotLoading] = useState(false);
  const [manualRun, setManualRun] = useState<ManualBriefingRun | null>(null);
  const [manualRequestLoading, setManualRequestLoading] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [liveEffects, setLiveEffects] = useState(false);
  const [preferenceReady, setPreferenceReady] = useState(!SUPABASE_CONFIGURED);
  const [effectsSaving, setEffectsSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadLiveEffectsPreference() {
      if (!SUPABASE_CONFIGURED) return;
      try {
        const supabase = createClient();
        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (!authData.user) return;
        if (!cancelled) setUserId(authData.user.id);
        if (!cancelled) setLiveEffects(localStorage.getItem("rm:effects:"+authData.user.id)==="true");
      } catch (error) {
        console.warn("Could not load the user's briefing effects preference:", error);
      } finally {
        if (!cancelled) setPreferenceReady(true);
      }
    }
    void loadLiveEffectsPreference();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!preferenceReady) return;
    async function loadCompetitors() {
      setCompetitorsLoading(true);
      setPageError(null);
      if (!organizationId || !SUPABASE_CONFIGURED) {
        setCompetitors([]);
        setCompetitorsLoading(false);
        return;
      }
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("competitors")
          .select("id,name,slug,domain,is_primary,is_tracked")
          .eq("organization_id", organizationId)
          .eq("is_tracked", true)
          .order("is_primary", { ascending: false })
          .order("name", { ascending: true });
        if (error) throw error;
        if (!cancelled) {
          const rows = (data ?? []) as CompetitorOption[];
          setCompetitors(rows);
          const initial = initialCompany(rows, defaultKey);
          setDefaultId(initial.defaultId);
          setSelectedId(initial.selectedId);
        }
      } catch (error) {
        if (!cancelled) setPageError(error instanceof Error ? error.message : "Competitors could not be loaded.");
      } finally {
        if (!cancelled) setCompetitorsLoading(false);
      }
    }
    void loadCompetitors();
    return () => { cancelled = true; };
  }, [organizationId, defaultKey, preferenceReady]);

  useEffect(() => {
    if (!organizationId || !competitors.length || !SUPABASE_CONFIGURED) {
      setPeerSnapshots([]);
      return;
    }
    let cancelled = false;
    async function loadPeerSnapshots() {
      setPeerReady(false);
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("competitor_briefing_snapshots")
          .select("id,snapshot_date,generated_at,model,periods,source_counts,status,competitor_id")
          .eq("organization_id", organizationId!)
          .in("competitor_id", competitors.map((company) => company.id))
          .order("generated_at", { ascending: false })
          .limit(200);
        if (error) throw error;
        if (!cancelled) setPeerSnapshots((data ?? []) as unknown as Snapshot[]);
      } catch (error) {
        if (!cancelled) {
          console.warn("Could not load peer briefing snapshots:", error);
          setPeerSnapshots([]);
        }
      } finally {
        if (!cancelled) setPeerReady(true);
      }
    }
    void loadPeerSnapshots();
    return () => { cancelled = true; };
  }, [organizationId, competitors, peerRefreshKey]);

  useEffect(() => {
    let cancelled = false;
    async function loadPreparedSnapshot() {
      setSnapshots([]);
      setManualRun(null);
      setActiveSlide(0);
      if (!organizationId || !selectedId || !SUPABASE_CONFIGURED) return;
      setSnapshotLoading(true);
      setPageError(null);
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("competitor_briefing_snapshots")
          .select("id,snapshot_date,generated_at,model,periods,source_counts,status")
          .eq("organization_id", organizationId)
          .eq("competitor_id", selectedId)
          .order("snapshot_date", { ascending: false })
          .limit(2);
        if (error) throw error;
        if (!cancelled) setSnapshots((data ?? []) as unknown as Snapshot[]);

        const { data: runs, error: runError } = await supabase
          .from("competitor_briefing_runs")
          .select("id,organization_id,competitor_id,status,progress,stage,message,error_message,created_at,started_at,updated_at,completed_at")
          .eq("organization_id", organizationId)
          .eq("competitor_id", selectedId)
          .order("created_at", { ascending: false })
          .limit(1);
        if (runError) throw runError;
        if (!cancelled && runs?.[0]) {
          const latestRun = runs[0] as ManualBriefingRun;
          const isStale = ["queued", "running"].includes(latestRun.status)
            && Date.now() - new Date(latestRun.updated_at).getTime() > 6 * 60 * 1000;
          setManualRun(isStale ? {
            ...latestRun,
            status: "failed",
            error_message: "This preparation attempt stopped responding. Start it again to retry.",
            message: "The previous preparation attempt stopped responding.",
          } : latestRun);
        }
      } catch (error) {
        if (!cancelled) setPageError(error instanceof Error ? error.message : "Prepared competitor briefing could not be loaded.");
      } finally {
        if (!cancelled) setSnapshotLoading(false);
      }
    }
    void loadPreparedSnapshot();
    return () => { cancelled = true; };
  }, [organizationId, selectedId]);

  const selectedCompetitor = useMemo(
    () => competitors.find((company) => company.id === selectedId) ?? null,
    [competitors, selectedId],
  );
  const filteredCompetitors = useMemo(() => {
    const query = search.trim().toLowerCase();
    return competitors.filter((company) =>
      !query || [company.name, company.domain ?? "", company.slug]
        .some((value) => value.toLowerCase().includes(query))
    );
  }, [competitors, search]);

  const currentSnapshot = snapshots[0] ?? null;
  const previousSnapshot = snapshots[1] ?? null;
  const currentPeriod = currentSnapshot?.periods?.[period] ?? null;
  const previousPeriod = previousSnapshot?.periods?.[period] ?? null;
  const cards = currentPeriod?.cards ?? [];
  const latest = currentPeriod?.latest_developments ?? [];
  const currentMetrics = currentPeriod?.metrics ?? { signals: 0, evidence_reviewed: 0, featured_developments: 0, opportunities: 0, risks: 0 };
  const previousMetrics = previousPeriod?.metrics;
  const evidenceReviewed = currentMetrics.evidence_reviewed ?? currentMetrics.signals ?? 0;
  const featuredDevelopments = currentMetrics.featured_developments ?? cards.length;
  const ranking = useMemo(() => {
    const latestByCompetitor = new Map<string, Snapshot>();
    for (const snapshot of peerSnapshots) {
      const competitorId = (snapshot as Snapshot & { competitor_id?: string }).competitor_id;
      if (competitorId && !latestByCompetitor.has(competitorId)) latestByCompetitor.set(competitorId, snapshot);
    }
    return competitors.map((company) => {
      const snapshot = latestByCompetitor.get(company.id);
      const metric = snapshot?.periods?.[period]?.metrics;
      return { competitor_id: company.id, competitor_name: company.name,
        signal_count: metric?.evidence_reviewed ?? metric?.signals ?? 0, snapshot_available: !!snapshot };
    }).sort((a, b) => Number(b.snapshot_available) - Number(a.snapshot_available)
      || b.signal_count - a.signal_count || a.competitor_name.localeCompare(b.competitor_name))
      .map((item, index) => ({ ...item, rank: index + 1 }));
  }, [competitors, peerSnapshots, period]);
  const maxSignalCount = Math.max(1, ...ranking.map((item) => item.signal_count));
  const visibleLatest = useMemo(() => developmentFilter === "all" ? latest
    : latest.filter((item) => sourceCategory(item.source_table) === developmentFilter),
  [latest, developmentFilter]);

  const activeCard = cards[activeSlide] ?? cards[0];

  useEffect(() => {
    if (cards.length < 2 || paused || liveEffects) return;
    const timer = window.setInterval(() => setActiveSlide((index) => (index + 1) % cards.length), 6500);
    return () => window.clearInterval(timer);
  }, [cards.length, paused, liveEffects]);
  useEffect(() => { setActiveSlide(0); }, [selectedId, period]);

  // Poll durable progress while a manual preparation is running. The run survives
  // page refreshes because status and percentage are written to Supabase.
  useEffect(() => {
    if (!manualRun || !["queued", "running"].includes(manualRun.status) || !organizationId || !selectedId) return;
    let cancelled = false;
    const supabase = createClient();
    const poll = async () => {
      const { data, error } = await supabase
        .from("competitor_briefing_runs")
        .select("id,organization_id,competitor_id,status,progress,stage,message,error_message,created_at,started_at,updated_at,completed_at")
        .eq("id", manualRun.id)
        .eq("organization_id", organizationId)
        .maybeSingle();
      if (cancelled || error || !data) return;
      const run = data as ManualBriefingRun;
      const stale = ["queued", "running"].includes(run.status)
        && Date.now() - new Date(run.updated_at).getTime() > 6 * 60 * 1000;
      if (stale) {
        setManualRun({
          ...run,
          status: "failed",
          error_message: "This preparation attempt stopped responding. Start it again to retry.",
          message: "The previous preparation attempt stopped responding.",
        });
        return;
      }
      setManualRun(run);
      if (run.status === "completed") {
        const { data: prepared } = await supabase
          .from("competitor_briefing_snapshots")
          .select("id,snapshot_date,generated_at,model,periods,source_counts,status")
          .eq("organization_id", organizationId)
          .eq("competitor_id", selectedId)
          .order("snapshot_date", { ascending: false })
          .limit(2);
        if (!cancelled && prepared) setSnapshots(prepared as unknown as Snapshot[]);
        if (!cancelled) setPeerRefreshKey((value) => value + 1);
      }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 1200);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [manualRun?.id, manualRun?.status, organizationId, selectedId]);

  const selectCompetitor = (company: CompetitorOption) => {
    setSelectedId(company.id);
    setDropdownOpen(false);
    setSearch("");
  };

  const toggleDefault = () => {
    if (!selectedId || !defaultKey) return;
    const next = defaultId === selectedId ? "" : selectedId;
    try {
      if (next) localStorage.setItem(defaultKey, next);
      else localStorage.removeItem(defaultKey);
      setDefaultId(next);
    } catch {
      setPageError("This browser blocked saving your default company. Enable site storage and try again.");
    }
  };

  const toggleLiveEffects = async () => {
    if (effectsSaving) return;
    const nextValue = !liveEffects;
    const previousValue = liveEffects;
    setLiveEffects(nextValue);
    setEffectsSaving(true);
    try {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) throw new Error("Sign in to save your personal briefing preference.");
      localStorage.setItem("rm:effects:"+authData.user.id,String(nextValue));
    } catch (error) {
      setLiveEffects(previousValue);
      setPageError(error instanceof Error ? error.message : "Could not save the live reveal preference.");
    } finally {
      setEffectsSaving(false);
    }
  };

  const refreshSnapshot = async () => {
    if (!organizationId || !selectedId) return;
    setSnapshotLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("competitor_briefing_snapshots")
        .select("id,snapshot_date,generated_at,model,periods,source_counts,status")
        .eq("organization_id", organizationId)
        .eq("competitor_id", selectedId)
        .order("snapshot_date", { ascending: false })
        .limit(2);
      if (error) throw error;
      setSnapshots((data ?? []) as unknown as Snapshot[]);
      setPeerRefreshKey((value) => value + 1);
      setPageError(null);
    } catch (error) {
      setPageError(error instanceof Error ? error.message : "Could not refresh the prepared briefing.");
    } finally {
      setSnapshotLoading(false);
    }
  };

  const startManualPreparation = async () => {
    if (!selectedId || !organizationId || manualRequestLoading) return;
    setManualRequestLoading(true);
    setPageError(null);
    const runId = crypto.randomUUID();
    const startedAt = new Date().toISOString();
    setManualRun({
      id: runId,
      organization_id: organizationId,
      competitor_id: selectedId,
      status: "running",
      progress: 2,
      stage: "starting",
      message: "Connecting to the RivalMap intelligence engine.",
      error_message: null,
      created_at: startedAt,
      started_at: startedAt,
      updated_at: startedAt,
      completed_at: null,
    });
    try {
      const supabase = createClient();
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) throw new Error("Your session has expired. Sign in again to prepare this briefing.");

      const apiBase = (process.env.NEXT_PUBLIC_RIVALMAP_AI_API_URL || "").replace(/\/+$/, "");
      if (!apiBase) throw new Error("The RivalMap intelligence API is not configured.");

      const response = await fetch(apiBase + "/briefings/manual", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + accessToken,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ run_id: runId, competitor_id: selectedId }),
      });
      const responseBody = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(responseBody.detail || "The briefing could not be started.");
      }
      await refreshSnapshot();
    } catch (error) {
      const message = error instanceof Error ? error.message : "The briefing could not be prepared.";
      setPageError(message);
      // Prefer the durable server status if the API request ended after the run started.
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from("competitor_briefing_runs")
          .select("id,organization_id,competitor_id,status,progress,stage,message,error_message,created_at,started_at,updated_at,completed_at")
          .eq("id", runId)
          .maybeSingle();
        if (data) {
          setManualRun(data as ManualBriefingRun);
        } else {
          setManualRun((current) => current?.id === runId ? {
            ...current,
            status: "failed",
            stage: "failed",
            message: "The briefing could not be started.",
            error_message: message,
          } : current);
        }
      } catch {
        setManualRun((current) => current?.id === runId ? {
          ...current,
          status: "failed",
          stage: "failed",
          message: "The briefing could not be started.",
          error_message: message,
        } : current);
      }
    } finally {
      setManualRequestLoading(false);
    }
  };

  const manualRunActive = manualRun?.status === "running" || manualRun?.status === "queued";

  return (
    <main className="min-h-full bg-[var(--background)] px-3 py-2.5 sm:px-5 lg:px-6">
      <div className="mx-auto max-w-[1500px]">
            <Morning key={organizationId} companies={competitors} snapshots={peerSnapshots} ready={peerReady || (!competitorsLoading && !competitors.length)} />
      </div>
      <div className="mx-auto max-w-[1440px] [overflow-wrap:anywhere]">
        <header className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <h1 className="shrink-0 text-lg font-extrabold leading-6 tracking-tight text-[var(--text-primary)]">Executive briefing</h1>
          <div className="flex max-w-full flex-wrap items-center gap-1.5 text-xs">
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen((open) => !open)}
                aria-expanded={dropdownOpen}
                className="flex h-8 w-40 max-w-full items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-left text-xs font-semibold text-[var(--text-primary)] shadow-sm transition hover:border-[var(--accent)]"
              >
                <span className="min-w-0 truncate">{selectedCompetitor?.name ?? (competitorsLoading ? "Loading companies..." : "Select competitor")}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
              </button>
              {dropdownOpen && (
                <div className="absolute left-0 top-9 z-30 w-[min(320px,calc(100vw-6rem))] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
                  <div className="border-b border-[var(--border)] p-2.5">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                      <input autoFocus value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search a company..." className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] pl-9 pr-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent)]" />
                    </div>
                  </div>
                  <div className="max-h-72 overflow-y-auto p-1.5">
                    {filteredCompetitors.map((company) => (
                      <button key={company.id} type="button" data-activity="Change company" onClick={() => selectCompetitor(company)} className={"flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2.5 text-left transition " + (company.id === selectedId ? "bg-[var(--accent)]/10 text-[var(--text-primary)]" : "text-[var(--text-secondary)] hover:bg-[var(--background)] hover:text-[var(--text-primary)]")}>
                        <CompanyLogo companyId={company.id} name={company.name} domain={company.domain} size={28} compact />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold">{company.name}{company.id === defaultId && " · Default"}</span>
                          <span className="mt-0.5 block truncate text-xs opacity-70">{company.is_primary ? "Primary company" : company.domain ?? company.slug}</span>
                        </span>
                        {company.id === selectedId && <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />}
                      </button>
                    ))}
                    {!filteredCompetitors.length && <p className="px-2.5 py-4 text-xs text-[var(--text-secondary)]">No matching companies.</p>}
                  </div>
                </div>
              )}
            </div>

            {selectedCompetitor && defaultKey && (
              <button type="button" aria-pressed={defaultId === selectedId} onClick={toggleDefault}
                title={defaultId === selectedId ? "Remove default on this browser" : "Open " + selectedCompetitor.name + " first on this browser"}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-semibold text-[var(--accent)] shadow-sm hover:border-[var(--accent)]">
                <Star className="h-4 w-4" fill={defaultId === selectedId ? "currentColor" : "none"} />
                {defaultId === selectedId ? "Default" : "Set default"}
              </button>
            )}
            <select aria-label="Briefing reporting period" value={period} onChange={(event) => setPeriod(event.target.value)} className="h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-semibold text-[var(--text-primary)] shadow-sm outline-none focus:border-[var(--accent)]">
              {PERIODS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
            <button
              type="button"
              onClick={() => void toggleLiveEffects()}
              disabled={effectsSaving || !preferenceReady}
              aria-pressed={liveEffects}
              title="Save the progressive reading preference to your personal profile"
              className={"inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold shadow-sm transition " + (liveEffects ? "border-violet-300 bg-violet-50 text-violet-800" : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]") + " disabled:opacity-60"}
            >
              {effectsSaving ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Live reveal {liveEffects ? "On" : "Off"}
            </button>
            <div ref={setReaderControls} className="empty:hidden" />
            <button
              type="button"
              onClick={() => void startManualPreparation()}
              disabled={!selectedId || manualRequestLoading || manualRunActive}
              title="Force-generate the selected competitor briefing now"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--accent)] px-2.5 text-xs font-bold text-white shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {manualRunActive || manualRequestLoading ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              {manualRunActive ? "Preparing..." : "Prepare now"}
            </button>
            <button type="button" onClick={() => void refreshSnapshot()} disabled={snapshotLoading || !selectedId} title="Reload the latest prepared snapshot" className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] shadow-sm transition hover:text-[var(--accent)] disabled:opacity-50">
              {snapshotLoading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            </button>
            <details className="relative" onKeyDown={event => {
              if (event.key === "Escape") {
                event.currentTarget.open = false;
                event.currentTarget.querySelector("summary")?.focus();
              }
            }} onBlur={event => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) event.currentTarget.open = false;
            }}>
              <summary className="flex h-8 cursor-pointer list-none items-center gap-1 rounded-lg px-2 font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface)]">
                Details <ChevronDown className="h-3.5 w-3.5" />
              </summary>
              <div className="absolute right-0 top-9 z-30 w-max max-w-[calc(100vw-6rem)] space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-[var(--text-primary)] shadow-lg">
                <div className="flex items-center gap-2">
                  <Clock3 className="h-4 w-4" />
                  {currentSnapshot ? "Prepared " + formatDate(currentSnapshot.generated_at, true) : "No briefing prepared yet"}
                </div>
                <div className="space-y-2 border-t border-[var(--border)] pt-2">
                  <p className="font-bold">Highlight guide</p>
                  {Object.entries(urgencyTheme).map(([key, theme]) => (
                    <p key={key}><span className={"rounded px-1.5 py-0.5 font-semibold " + theme.style}>{theme.label}</span></p>
                  ))}
                </div>
              </div>
            </details>
          </div>
        </header>
        {(manualRunActive || currentSnapshot?.status === "limited_evidence") && (
          <p role="status" className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
            {manualRunActive ? "Preparing · " + manualRun?.progress + "%" : "Limited source coverage"}
          </p>
        )}

        {pageError && (
          <div role="alert" className="mb-4 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><span>{pageError}</span>
          </div>
        )}

        {manualRun?.status === "failed" && currentSnapshot && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
            <span>{manualRun.error_message || "The latest manual preparation failed. Your previous briefing is still available."}</span>
            <button type="button" onClick={() => void startManualPreparation()} disabled={manualRequestLoading} className="inline-flex items-center gap-1.5 font-bold underline underline-offset-2 disabled:opacity-50">
              <Sparkles className="h-3.5 w-3.5" /> Retry preparation
            </button>
          </div>
        )}

        {!preferenceReady || ((competitorsLoading || snapshotLoading) && !currentSnapshot) ? (
          <section className="flex min-h-[330px] items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)]">
            <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)]"><LoaderCircle className="h-5 w-5 animate-spin text-[var(--accent)]" />Loading prepared briefing...</div>
          </section>
        ) : !selectedCompetitor ? (
          <section className="flex min-h-[330px] flex-col items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
            <Newspaper className="h-8 w-8 text-[var(--text-secondary)]" />
            <h2 className="mt-3 text-base font-bold text-[var(--text-primary)]">No tracked competitors found</h2>
            <p className="mt-1 max-w-md text-xs leading-5 text-[var(--text-secondary)]">Add tracked companies to this workspace before preparing competitor briefings.</p>
          </section>
        ) : !currentSnapshot || !currentPeriod ? (
          <section className="flex min-h-[330px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center">
            <CompanyLogo companyId={selectedCompetitor.id} name={selectedCompetitor.name} domain={selectedCompetitor.domain} size={48} className="mb-4" />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              {manualRunActive ? "Preparing the briefing" : manualRun?.status === "failed" ? "Briefing preparation stopped" : "No briefing available yet"}
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-6 text-[var(--text-secondary)]">
              {manualRunActive
                ? manualRun?.message
                : manualRun?.status === "failed"
                  ? manualRun.error_message || "The preparation did not finish. Retry the briefing."
                  : "No prepared " + period + "-day briefing is available for " + selectedCompetitor.name + " yet. You can start a fresh analysis now."}
            </p>
            {manualRunActive && manualRun && (
              <div className="mt-6 w-full max-w-xl text-left" aria-live="polite">
                <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                  <span className="font-semibold text-[var(--text-primary)]">{manualRun.message}</span>
                  <span className="shrink-0 font-black tabular-nums text-[var(--accent)]">{manualRun.progress}%</span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Briefing preparation progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={manualRun.progress}
                  className="h-2.5 overflow-hidden rounded-full bg-[var(--background)]"
                >
                  <div className="h-full rounded-full bg-[var(--accent)] transition-all duration-500" style={{ width: manualRun.progress + "%" }} />
                </div>
                <p className="mt-2 text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                  {manualRun.stage.replaceAll("_", " ")}
                </p>
              </div>
            )}
            {!manualRunActive && (
              <button
                type="button"
                onClick={() => void startManualPreparation()}
                disabled={manualRequestLoading}
                className="mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--accent)] px-5 text-sm font-bold text-white shadow-sm transition hover:opacity-90 disabled:opacity-50"
              >
                {manualRequestLoading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {manualRun?.status === "failed" ? "Retry briefing" : "Prepare briefing now"}
              </button>
            )}
            {manualRun?.status === "completed" && !currentSnapshot && (
              <p className="mt-3 text-xs text-amber-700">The generator completed, but the saved briefing is not visible yet. Refresh the snapshot or run it again.</p>
            )}
          </section>
        ) : (
          <BriefingReader
            key={[selectedId, period, currentSnapshot.id, currentSnapshot.generated_at, liveEffects].join(":")}
            controls={readerControls}
            enabled={liveEffects}
            card={activeCard}
            summaryHighlights={currentPeriod.highlights}
            summary={currentPeriod.executive_summary || ""}
          >
            {reader => (<>
              <section
                className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm"
                onMouseEnter={() => setPaused(true)}
                onMouseLeave={() => setPaused(false)}
                onFocus={() => setPaused(true)}
                onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false); }}
              >
                {cards.length ? (
                  <>
                    {cards.map((card, index) => card !== activeCard ? null : (
                      <article key={index} className="grid min-h-[275px] grid-cols-1 md:grid-cols-[minmax(0,3fr)_minmax(240px,2fr)]">
                          <div className="flex min-w-0 flex-col p-4 sm:p-5">
                            <div>
                              <div className="mb-2 flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.17em] text-[var(--accent)]"><CompanyLogo companyId={selectedCompetitor.id} name={selectedCompetitor.name} domain={selectedCompetitor.domain} size={22} compact />{selectedCompetitor.name}</span>
                                <span className={"rounded-full border px-2 py-1 text-xs font-bold uppercase tracking-wide " + classificationStyle(card.classification)}>{card.classification}</span>
                                <span className={"inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-bold " + verificationStyle(card.verification_status)}>
                                  <ShieldCheck className="h-3 w-3" />{verificationLabel(card.verification_status)}
                                </span>
                              </div>
                              <h2 className="max-w-3xl text-xl font-extrabold leading-[1.2] tracking-tight text-[var(--text-primary)] sm:text-[22px]">{reader.headline}</h2>
                              {reader.description && <p className="mt-2.5 text-[15px] leading-6 text-[var(--text-primary)]">{reader.description}</p>}
                              {reader.why && (
                              <div className="my-3 border-l-[3px] border-[var(--accent)] bg-[var(--background)] rounded-r-xl px-4 py-3">
                                <h3 className="text-sm font-bold text-[var(--text-primary)]">Why it matters</h3>
                                <p className="mt-1 text-sm leading-[1.6] text-[var(--text-primary)]">{reader.why}</p>
                              </div>
                            )}
                              {reader.evidence && (card.hiring_checks.length > 0 || card.cross_checks.length > 0) && (
                                <div className="mt-2.5 max-w-2xl rounded-xl border border-[var(--border)] bg-gradient-to-br from-[var(--background)] to-[var(--surface)] p-2.5 shadow-[0_1px_2px_rgba(16,34,54,0.04)]">
                                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5">
                                      <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                                      <p className="text-xs font-extrabold uppercase tracking-[0.13em] text-[var(--text-primary)]">Corroborating evidence</p>
                                    </div>
                                    <span className="text-xs font-semibold text-[var(--text-secondary)]">
                                      {card.hiring_checks.length} location checks · {card.cross_checks.length} related records
                                    </span>
                                  </div>
                                  {card.hiring_checks.length > 0 && (
                                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                                      {card.hiring_checks.slice(0, 2).map((check) => (
                                        <div key={check.id} className="min-w-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2">
                                          <div className="flex items-start justify-between gap-2">
                                            <p className="min-w-0 truncate text-[13px] font-bold text-[var(--text-primary)]">{check.location}</p>
                                            <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 text-xs font-extrabold tabular-nums text-[var(--accent)]">{check.active_openings.toLocaleString("en-IN")} jobs</span>
                                          </div>
                                          {check.common_functions.length > 0 && (
                                            <p className="mt-1 truncate text-xs text-[var(--text-secondary)]">{check.common_functions.slice(0, 2).join(" · ")}</p>
                                          )}
                                          <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5">
                                            {check.examples.slice(0, 2).map((job, jobIndex) => (
                                              <span key={check.id + "-job-" + jobIndex} className="max-w-full truncate text-xs text-[var(--text-secondary)]">
                                                {job.url ? <a href={job.url} target="_blank" rel="noreferrer" className="hover:text-[var(--accent)] hover:underline">{job.title || "View opening"} ↗</a> : (job.title || "Active opening")}
                                              </span>
                                            ))}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                  {card.cross_checks.length > 0 && (
                                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                                      {card.cross_checks.slice(0, 2).map((check, checkIndex) => (
                                        <a key={check.source_table + "-" + checkIndex} href={check.source_url || undefined} target={check.source_url ? "_blank" : undefined} rel="noreferrer" className="inline-flex max-w-full items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent)]">
                                          <span className="min-w-0">{sourceCategory(check.source_table)} · {check.title}</span>
                                          {check.source_url && <ArrowUpRight className="h-2.5 w-2.5 shrink-0" />}
                                        </a>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                            {reader.evidence && <div className="mt-5 flex flex-wrap items-center gap-2">
                              {card.geography && <span className="rounded-md bg-[var(--background)] px-2.5 py-1.5 text-[13px] font-semibold text-[var(--text-secondary)]">{card.geography}</span>}
                              {card.business_line && <span className="rounded-md bg-[var(--background)] px-2.5 py-1.5 text-[13px] font-semibold text-[var(--text-secondary)]">{card.business_line}</span>}
                              {card.priority === "high" && <span className="rounded-md bg-violet-50 px-2.5 py-1.5 text-[13px] font-bold text-violet-800">High priority</span>}
                              {card.sources.slice(0, 2).map((source) => source.url && (
                                <a key={source.id} href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2.5 py-1.5 text-[13px] font-bold text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]">
                                  {source.source_name || "View source"} <ArrowUpRight className="h-3 w-3" />
                                </a>
                              ))}
                            </div>}
                          </div>
                          <div className="relative min-h-[210px] overflow-hidden bg-slate-100 md:min-h-full">
                            {card.image_url ? (
                              <a href={card.sources[0]?.url || "#"} target="_blank" rel="noreferrer" aria-label={"Open source for " + card.headline} className="absolute inset-0 block">
                                <img key={currentSnapshot.id + "-" + period + "-" + activeSlide + "-" + index} src={card.image_url} alt={card.headline} className="h-full w-full object-cover" loading="eager" />
                                <span className="absolute bottom-3 left-3 rounded-md bg-black/55 px-2 py-1 text-xs font-semibold text-white backdrop-blur">Open source image ↗</span>
                              </a>
                            ) : reader.evidence ? <EditorialVisual companyName={selectedCompetitor.name} card={card} /> : null}
                          </div>
                        </article>
                      ))}

                    {reader.evidence && cards.length > 1 && (
                      <div className="flex items-center justify-between border-t border-[var(--border)] px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <button type="button" onClick={() => { reader.finish(); setActiveSlide((activeSlide - 1 + cards.length) % cards.length); }} aria-label="Previous briefing story" className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--background)]"><ChevronLeft className="h-3.5 w-3.5" /></button>
                          <div className="flex items-center gap-1.5">
                            {cards.map((_, index) => <button key={index} type="button" aria-label={"Show briefing story " + (index + 1)} onClick={() => { reader.finish(); setActiveSlide(index); }} className={"h-1.5 rounded-full transition-all " + (index === activeSlide ? "w-6 bg-[var(--accent)]" : "w-1.5 bg-[var(--border)] hover:bg-[var(--text-secondary)]")} />)}
                          </div>
                          <button type="button" onClick={() => { reader.finish(); setActiveSlide((activeSlide + 1) % cards.length); }} aria-label="Next briefing story" className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--background)]"><ChevronRight className="h-3.5 w-3.5" /></button>
                        </div>
                        <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">{activeSlide + 1} / {cards.length}{!liveEffects && " · Auto briefing"}</span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex min-h-[220px] flex-col items-center justify-center p-8 text-center">
                    <Newspaper className="h-7 w-7 text-[var(--text-secondary)]" />
                    <h2 className="mt-3 text-base font-bold text-[var(--text-primary)]">No material headline for this period</h2>
                    <p className="mt-1 max-w-lg text-xs leading-5 text-[var(--text-secondary)]">RivalMap did not identify a sufficiently significant, source-supported story for {selectedCompetitor.name} in the selected {period}-day window.</p>
                  </div>
                )}
              </section>

              {reader.metrics && <section className="mt-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[var(--text-primary)]">Executive snapshot</h2>
                  <span className="text-[13px] text-[var(--text-secondary)]">
                    {currentSnapshot.source_counts?.total_evidence_records ?? 0} records in 90-day evidence pool
                    {" · "}{(currentSnapshot.source_counts?.active_hiring_openings_observed ?? 0).toLocaleString("en-IN")} active job listings observed
                    {" · "}{currentSnapshot.source_counts?.hiring_locations_observed ?? 0} hiring locations
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <MetricCard icon={<Radio className="h-4 w-4" />} label="Evidence items" value={evidenceReviewed} change={changeLabel(evidenceReviewed, previousMetrics?.evidence_reviewed ?? previousMetrics?.signals)} subtitle="Deduplicated source records in the selected period" tone="blue" />
                  <MetricCard icon={<Newspaper className="h-4 w-4" />} label="Featured developments" value={featuredDevelopments} change={changeLabel(featuredDevelopments, previousMetrics?.featured_developments)} subtitle="Material stories selected for executive attention" tone="violet" />
                  <MetricCard icon={<Target className="h-4 w-4" />} label="Opportunities" value={currentMetrics.opportunities} change={changeLabel(currentMetrics.opportunities, previousMetrics?.opportunities)} subtitle="Evidence-supported opportunities" tone="green" />
                  <MetricCard icon={<AlertTriangle className="h-4 w-4" />} label="Risks" value={currentMetrics.risks} change={changeLabel(currentMetrics.risks, previousMetrics?.risks)} subtitle={currentMetrics.risks === 0 ? "No material risks identified in this period" : "Evidence-supported risk indicators"} tone="amber" />
                </div>
                <p className="mt-2 text-right text-xs text-[var(--text-secondary)]">Change compares with the previous daily briefing snapshot, when available.</p>
              </section>}

              {reader.showOutlook && <section className="mt-4 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
                  <div><h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]"><Eye className="h-4 w-4 text-[var(--accent)]" />Strategic outlook</h2><p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">AI assessment based on the selected period</p></div>
                  <span className="rounded-full border border-[var(--border)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)]">{period}-day view</span>
                </div>
                <div className="px-4 py-4">
                  {currentPeriod.executive_summary ? <p className="w-full whitespace-normal text-[15px] leading-6 text-[var(--text-primary)]">{reader.outlook}</p> : <p className="text-xs text-[var(--text-secondary)]">There is not enough source-backed evidence to produce a broader strategic summary for this period.</p>}
                  <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {reader.insights > 0 && <InsightList title="Recommended actions" icon={<CheckCircle2 className="h-4 w-4 text-emerald-600" />} items={currentPeriod.recommended_actions ?? []} emptyText="No evidence-backed action is recommended for this period." />}
                    {reader.insights > 1 && <InsightList title="Strategic risks" icon={<AlertTriangle className="h-4 w-4 text-amber-600" />} items={currentPeriod.risks} emptyText="No material risks identified in this period." />}
                    {reader.insights > 2 && <InsightList title="Emerging opportunities" icon={<Target className="h-4 w-4 text-emerald-600" />} items={currentPeriod.opportunities} emptyText="No material opportunity identified." />}
                    {reader.insights > 3 && <InsightList title="What to watch next" icon={<Eye className="h-4 w-4 text-sky-600" />} items={currentPeriod.what_to_watch ?? []} emptyText="No specific follow-up trigger was identified." />}
                    {reader.insights > 4 && <InsightList title="LEAP impact assessment" icon={<Target className="h-4 w-4 text-rose-600" />} items={currentPeriod.leap_impact ?? []} emptyText="No relevant LEAP impact could be established from available strategy and evidence." />}
                    {reader.insights > 5 && <InsightList title="Hiring validation" icon={<BriefcaseBusiness className="h-4 w-4 text-violet-600" />} items={currentPeriod.hiring_validation ?? []} emptyText="No hiring signal currently validates or contradicts a strategic move." />}
                    {reader.insights > 6 && <InsightList title="Financial read-through" icon={<Building2 className="h-4 w-4 text-blue-600" />} items={currentPeriod.financial_readthrough ?? []} emptyText="No material financial implication is supported by the available records." />}
                    {reader.insights > 7 && <InsightList title="Governance & decision-makers" icon={<ShieldCheck className="h-4 w-4 text-slate-600" />} items={currentPeriod.governance_readthrough ?? []} emptyText="No source-backed decision-maker connection was identified." />}
                    {reader.insights > 8 && <InsightList title="Intelligence alert analysis" icon={<Radio className="h-4 w-4 text-sky-600" />} items={currentPeriod.notification_readthrough ?? []} emptyText="No material notification-centre alert requires executive interpretation." />}
                  </div>
                </div>
              </section>}

              {reader.developments && <section className="mt-4 grid items-start grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(340px,0.95fr)]">
                <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                  <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
                    <div><h2 className="text-base font-bold text-[var(--text-primary)]">Latest developments</h2><p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">Up to six curated, chronological source-backed updates</p></div>
                    <Newspaper className="h-4 w-4 text-[var(--text-secondary)]" />
                  </div>
                  <div className="flex flex-wrap gap-1.5 border-b border-[var(--border)] px-3 py-2">
                    {[
                      { value: "all", label: "All" },
                      { value: "News", label: "News" },
                      { value: "Technology", label: "Technology" },
                      { value: "Facilities", label: "Facilities" },
                      { value: "Social", label: "Social" },
                    ].map((filter) => <button key={filter.value} type="button" onClick={() => setDevelopmentFilter(filter.value)} className={"rounded-full px-2.5 py-1 text-xs font-bold transition " + (developmentFilter === filter.value ? "bg-[var(--accent)] text-white" : "bg-[var(--background)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]")}>{filter.label}</button>)}
                  </div>
                  <div className="divide-y divide-[var(--border)]">
                    {visibleLatest.length ? visibleLatest.map((item) => (
                      <div key={item.source_id} className="flex flex-col gap-1 sm:flex-row sm:gap-4 px-4 py-3">
                        <span className="sm:w-24 shrink-0 pt-0.5 text-xs font-semibold text-[var(--text-secondary)]">{formatDate(item.date)}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2"><p className="text-[15px] font-bold leading-5 text-[var(--text-primary)]">{item.headline}</p><span className="rounded-full bg-[var(--background)] px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">{sourceCategory(item.source_table)}</span></div>
                          {item.description && <p className="mt-1 text-sm leading-[1.6] text-[var(--text-primary)]">{item.description}</p>}
                          {item.source_url && <a href={item.source_url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[var(--accent)] hover:underline">{item.source_name || "Source"} <ArrowUpRight className="h-2.5 w-2.5" /></a>}
                        </div>
                      </div>
                    )) : <p className="px-4 py-8 text-center text-xs text-[var(--text-secondary)]">{latest.length ? "No developments match this filter." : "No source-backed developments in this window."}</p>}
                  </div>
                </div>

                {reader.ranking && <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                  <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
                    <div><h2 className="text-base font-bold text-[var(--text-primary)]">Competitor activity ranking</h2><p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">Tracked companies ranked by evidence volume</p></div>
                    <Target className="h-4 w-4 text-[var(--text-secondary)]" />
                  </div>
                  <div className="space-y-3 px-4 py-4">
                    {ranking.length ? ranking.map((item) => (
                      <button key={item.competitor_id} type="button" data-activity="Change company" onClick={() => setSelectedId(item.competitor_id)} className="group grid w-full grid-cols-[minmax(90px,120px)_minmax(0,1fr)_70px] items-center gap-2 text-left">
                        <span className={"truncate text-sm font-semibold " + (item.competitor_id === selectedId ? "text-[var(--accent)]" : "text-[var(--text-primary)]")}>{item.competitor_name}</span>
                        <span className="h-2 overflow-hidden rounded-full bg-[var(--background)]">
                          <span className={"block h-full rounded-full group-hover:bg-[var(--accent)] " + (item.competitor_id === selectedId ? "bg-[var(--accent)]" : "bg-slate-300")} style={{ width: item.snapshot_available ? Math.max(2, (item.signal_count / maxSignalCount) * 100) + "%" : "0%" }} />
                        </span>
                        <span className="text-right text-xs font-bold tabular-nums text-[var(--text-secondary)]">{item.snapshot_available ? item.signal_count.toLocaleString("en-IN") : "Pending"}</span>
                      </button>
                    )) : <p className="py-8 text-center text-xs text-[var(--text-secondary)]">Peer briefing snapshots have not been prepared yet.</p>}
                  </div>
                </div>}
              </section>}
            </>)}
          </BriefingReader>
        )}
      </div>
    </main>
  );
}

function MetricCard({
  icon, label, value, change, subtitle, tone,
}: {
  icon: React.ReactNode; label: string; value: number; change: string | null;
  subtitle: string; tone: "blue" | "green" | "amber" | "violet";
}) {
  const styles = {
    blue: "border-t-blue-600 bg-blue-50/40",
    green: "border-t-emerald-600 bg-emerald-50/40",
    amber: "border-t-amber-500 bg-amber-50/40",
    violet: "border-t-violet-600 bg-violet-50/40",
  }[tone];
  return (
    <div className={"rounded-xl border border-[var(--border)] border-t-[3px] p-4 shadow-sm " + styles}>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">{icon}{label}</span>
        {change && <span className="text-xs font-bold text-[var(--text-secondary)]">{change}</span>}
      </div>
      <div className="mt-2 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] tabular-nums">{value.toLocaleString("en-IN")}</div>
      <p className="mt-1 text-xs text-[var(--text-secondary)]">{subtitle}</p>
    </div>
  );
}

function InsightList({
  title, icon, items, emptyText = "No supported items in this period.",
}: {
  title: string; icon: React.ReactNode;
  items: BriefingInsight[];
  emptyText?: string;
}) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="mb-3 flex items-center gap-2">{icon}<h2 className="text-[15px] font-bold text-[var(--text-primary)]">{title}</h2></div>
      <div className="space-y-3">
        {items.length ? items.map((item, index) => (
          <div key={item.headline + "-" + index} className="border-t border-[var(--border)] pt-3 first:border-0 first:pt-0">
            <p className="text-sm font-bold leading-5 text-[var(--text-primary)]">{item.headline}</p>
            <p className="mt-1 text-sm leading-[1.6] text-[var(--text-primary)]">{item.description}</p>
            {item.sources?.length ? (
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                {item.sources.map((source) => source.url ? (
                  <a key={source.id} href={source.url} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1 text-xs font-bold text-[var(--accent)] hover:underline">
                    <span className="truncate">{source.source_name || source.title}</span>
                    <ArrowUpRight className="h-2.5 w-2.5 shrink-0" />
                  </a>
                ) : (
                  <span key={source.id} className="text-xs text-[var(--text-secondary)]">{source.title}</span>
                ))}
              </div>
            ) : null}
          </div>
        )) : <p className="py-2 text-sm leading-[1.6] text-[var(--text-primary)]">{emptyText}</p>}
      </div>
    </div>
  );
}
