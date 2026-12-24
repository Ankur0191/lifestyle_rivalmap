"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, ArrowUpRight, BadgeCheck, Building2, CalendarDays,
  ChevronRight, CircleHelp, ExternalLink, GitBranch, Landmark, Layers3,
  Network, Search, ShieldCheck, Sparkles, Users, X, type LucideIcon,
} from "lucide-react";
import CompanyLogo from "@/components/ui/CompanyLogo";
import type { GovernanceCompany, GovernanceDirectoryData, GovernancePerson } from "@/lib/intelligence/governanceDirectory";

type Props = { initialData: GovernanceDirectoryData };
type GlobalTab = "company" | "developments" | "board" | "executives" | "shareholders" | "analysis";
type CompanyTab = "overview" | "org" | "board" | "executives" | "ownership" | "events" | "analysis";
type ChartMode = "hierarchy" | "list";

const GLOBAL_TABS: Array<{ id: GlobalTab; label: string }> = [
  { id: "company", label: "Company View" },
  { id: "developments", label: "Developments" },
  { id: "board", label: "Board Members" },
  { id: "executives", label: "Executives" },
  { id: "shareholders", label: "Shareholders" },
  { id: "analysis", label: "AI Analysis" },
];

const COMPANY_TABS: Array<{ id: CompanyTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "org", label: "Org Structure" },
  { id: "board", label: "Board" },
  { id: "executives", label: "Executives" },
  { id: "ownership", label: "Ownership" },
  { id: "events", label: "Governance Events" },
  { id: "analysis", label: "AI Analysis" },
];

function personKey(value: string) {
  return value.toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "?";
}

function dateLabel(value: string | null) {
  if (!value) return "Tenure date not supplied";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function isChiefExecutive(person: GovernancePerson) {
  return /\bchief executive officer\b/i.test(person.role) || /^\s*CEO\s*$/i.test(person.role);
}

function isChair(person: GovernancePerson) {
  return /chair|president of the board/i.test(person.role);
}

function categoryForPerson(person: GovernancePerson) {
  if (isChair(person)) return "Board leadership";
  if (/chief financial|cfo|finance/i.test(person.role)) return "Finance";
  if (/chief operating|coo|operations/i.test(person.role)) return "Operations";
  if (/technology|information|digital|cio|cto/i.test(person.role)) return "Technology";
  if (/legal|compliance|risk|general counsel/i.test(person.role)) return "Legal & risk";
  if (/people|human resources|hr/i.test(person.role)) return "People";
  if (/region|asia|europe|america|pacific|africa|middle east/i.test(person.role)) return "Regional leadership";
  return "Other leadership";
}

function safeProfileUrl(value: string | null) {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function PersonCard({ person, selected, onClick, compact = false }: {
  person: GovernancePerson & { companyName?: string };
  selected: boolean;
  onClick: () => void;
  compact?: boolean;
}) {
  const profile = safeProfileUrl(person.profileUrl);
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "group flex min-w-0 w-full flex-col items-center rounded-2xl border bg-white text-center transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 " +
        (selected ? "border-blue-400 bg-blue-50/60 shadow-[0_0_0_3px_rgba(59,130,246,.10)]" : "border-slate-200")
      }
    >
      <span className={"mt-3 flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-slate-100 to-blue-100 font-black text-slate-700 ring-2 ring-white " + (compact ? "h-9 w-9 text-[14px]" : "h-12 w-12 text-[14px]")}>
        {initials(person.name)}
      </span>
      <span className={"mt-2 line-clamp-2 px-2 font-extrabold leading-tight text-slate-900 " + (compact ? "text-[14px]" : "text-[15px]")}>{person.name}</span>
      {person.companyName && <span className="mt-1 px-2 text-[11px] font-extrabold text-blue-700">{person.companyName}</span>}
      <span className="mt-1 line-clamp-3 px-2 text-[12px] leading-snug text-slate-600">{person.role}</span>
      {person.subRole && <span className="mt-2 rounded-full bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-500">{person.subRole}</span>}
      <span className="mb-3 mt-2 text-[11px] font-semibold text-slate-400">{dateLabel(person.since)}</span>
      {profile && <span className="mb-3 inline-flex items-center gap-1 text-[11px] font-bold text-blue-700"><ExternalLink className="h-3 w-3"/> Source profile</span>}
    </button>
  );
}

function PersonDetail({ person, onClose }: { person: GovernancePerson; onClose: () => void }) {
  const profile = safeProfileUrl(person.profileUrl);
  return (
    <div className="fixed inset-0 z-[80] flex justify-end bg-slate-950/25 backdrop-blur-[2px]" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <aside className="flex h-full w-full max-w-[400px] flex-col overflow-y-auto border-l border-slate-200 bg-white shadow-2xl" aria-label="Person details">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <span className="text-[14px] font-black uppercase tracking-[.14em] text-slate-500">Leadership profile</span>
          <button type="button" onClick={onClose} aria-label="Close profile" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4"/></button>
        </div>
        <div className="p-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 text-xl font-black text-blue-900">{initials(person.name)}</div>
          <h3 className="mt-4 text-[21px] font-black tracking-tight text-slate-950">{person.name}</h3>
          <p className="mt-1 text-[15px] leading-relaxed text-slate-600">{person.role}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {person.isBoard && <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[12px] font-bold text-blue-700">Board / oversight</span>}
            {person.isExecutive && <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[12px] font-bold text-violet-700">Executive</span>}
            {person.subRole && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[12px] font-bold text-slate-600">{person.subRole}</span>}
          </div>
          <div className="mt-6 space-y-3">
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Appointment / tenure</p>
              <p className="mt-1 text-[14px] font-semibold text-slate-800">{dateLabel(person.since)}</p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Reporting relationship</p>
              <p className="mt-1 text-[14px] leading-relaxed text-slate-600">Not present in the current Lifestyle governance source. No direct reporting line is asserted.</p>
            </div>
            {person.highlightReason && <div className="rounded-xl border border-violet-100 bg-violet-50/70 p-3"><p className="text-[11px] font-black uppercase tracking-wider text-violet-500">Source note</p><p className="mt-1 text-[14px] leading-relaxed text-violet-950">{person.highlightReason}</p></div>}
          </div>
          {profile ? <a href={profile} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-3 text-[14px] font-extrabold text-white hover:bg-blue-800">Open source profile <ExternalLink className="h-3.5 w-3.5"/></a> : <p className="mt-6 rounded-xl bg-slate-50 p-3 text-[12px] leading-relaxed text-slate-500">No individual profile URL is stored for this person.</p>}
          {person.sourceId && <p className="mt-3 break-all text-[11px] text-slate-400">Source reference: {person.sourceId}</p>}
        </div>
      </aside>
    </div>
  );
}

function Metric({ icon: Icon, value, label, tone = "blue" }: { icon: LucideIcon; value: string | number; label: string; tone?: string }) {
  const tones: Record<string, string> = {
    blue: "bg-blue-50 text-blue-700",
    violet: "bg-violet-50 text-violet-700",
    teal: "bg-teal-50 text-teal-700",
    amber: "bg-amber-50 text-amber-700",
    green: "bg-emerald-50 text-emerald-700",
  };
  return (
    <div className="flex min-h-[82px] min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-[0_2px_12px_rgba(15,23,42,.035)]">
      <span className={"flex h-10 w-10 shrink-0 items-center justify-center rounded-xl " + (tones[tone] || tones.blue)}><Icon className="h-[18px] w-[18px]"/></span>
      <div className="min-w-0 flex-1">
        <p className="text-[22px] font-black leading-none tracking-tight text-slate-950 tabular-nums">{value}</p>
        <p className="mt-1.5 text-[12px] font-semibold leading-snug text-slate-600">{label}</p>
      </div>
    </div>
  );
}

function EmptyPanel({ title, detail }: { title: string; detail: string }) {
  return <div className="flex min-h-[180px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-8 text-center"><CircleHelp className="h-6 w-6 text-slate-300"/><p className="mt-3 text-[15px] font-extrabold text-slate-800">{title}</p><p className="mt-1 max-w-lg text-[14px] leading-relaxed text-slate-500">{detail}</p></div>;
}

function BoardComposition({ company }: { company: GovernanceCompany }) {
  const independent = company.boardMembers.filter((person) => /independent/i.test(person.subRole || "")).length;
  const nonExecutive = company.boardMembers.filter((person) => /non.?executive/i.test(person.subRole || "") || /non.?executive director/i.test(person.role)).length;
  const executive = company.boardMembers.filter((person) => /executive/i.test(person.subRole || "") && !/non.?executive/i.test(person.subRole || "")).length;
  const other = Math.max(0, company.boardMembers.length - independent - nonExecutive - executive);
  const total = company.boardMembers.length;
  const segments = total ? [
    { count: independent, color: "#1d4ed8" },
    { count: nonExecutive, color: "#8baff7" },
    { count: executive, color: "#b5c8f4" },
    { count: other, color: "#d9e2f2" },
  ] : [];
  let accumulated = 0;
  const gradient = segments.map((segment) => {
    const start = accumulated;
    accumulated += segment.count / total * 100;
    return segment.color + " " + start + "% " + accumulated + "%";
  }).join(", ");

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,.025)]">
      <h3 className="text-[14px] font-extrabold text-slate-900">Board composition</h3>
      {total ? (
        <div className="mt-3 flex items-center gap-4">
          <div className="relative flex h-[92px] w-[92px] shrink-0 items-center justify-center rounded-full" style={{ background: "conic-gradient(" + gradient + ")" }}>
            <div className="flex h-[66px] w-[66px] flex-col items-center justify-center rounded-full bg-white">
              <span className="text-[19px] font-black leading-none text-slate-900">{total}</span>
              <span className="mt-1 text-[10px] font-bold text-slate-500">Board records</span>
            </div>
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            {[["Independent", independent, "#1d4ed8"], ["Non-executive", nonExecutive, "#8baff7"], ["Executive / other", executive + other, "#b5c8f4"]].map(([label, count, color]) => (
              <div key={String(label)} className="flex items-center justify-between gap-2 text-[12px]">
                <span className="flex min-w-0 items-center gap-1.5 text-slate-600"><i className="h-2 w-2 shrink-0 rounded-sm" style={{ background: String(color) }}/><span className="truncate">{String(label)}</span></span>
                <span className="font-extrabold tabular-nums text-slate-800">{total ? Math.round(Number(count) / total * 100) : 0}%</span>
              </div>
            ))}
          </div>
        </div>
      ) : <p className="mt-3 text-[12px] leading-relaxed text-slate-500">No board-classified profiles are available for this company.</p>}
      <p className="mt-3 text-[11px] leading-relaxed text-slate-400">Classification reflects the stored role and sub-role fields, not a verified legal board register.</p>
    </section>
  );
}

function CoverageAnalysis({ companies, selectedCompany }: { companies: GovernanceCompany[]; selectedCompany?: GovernanceCompany }) {
  const covered = companies.filter((company) => company.boardMembers.length + company.executives.length + company.shareholders.length > 0).length;
  const noCoverage = companies.length - covered;
  return (
    <section className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50/90 to-white p-4 shadow-[0_2px_12px_rgba(15,23,42,.035)]">
      <div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700"><Sparkles className="h-4 w-4"/></span><div><h3 className="text-[14px] font-extrabold text-slate-900">AI governance analysis</h3><p className="text-[11px] font-semibold text-violet-700">Evidence-led coverage briefing</p></div></div>
      <p className="mt-3 text-[14px] leading-[1.65] text-slate-700">
        {selectedCompany
          ? selectedCompany.boardMembers.length + " board / oversight profiles, " + selectedCompany.executives.length + " executive profiles and " + selectedCompany.shareholders.length + " shareholder records are linked to " + selectedCompany.name + "."
          : "Governance profiles are currently linked to " + covered + " of " + companies.length + " tracked Lifestyle companies."}
      </p>
      <div className="mt-3 rounded-xl border border-violet-100 bg-white/80 p-3">
        <p className="text-[11px] font-black uppercase tracking-wider text-violet-600">Coverage gap</p>
        <p className="mt-1 text-[12px] leading-relaxed text-slate-600">{noCoverage} tracked companies have no governance rows. The source schema does not include reporting-manager relationships, so the chart does not claim person-to-person reporting lines.</p>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-slate-400">This is a deterministic summary of stored records, not a live generative AI response. LLM-generated analysis is not connected in this demo.</p>
    </section>
  );
}

function PersonCollection({ title, people, onSelect, selectedId }: {
  title: string;
  people: Array<GovernancePerson & { companyName?: string }>;
  onSelect: (person: GovernancePerson) => void;
  selectedId?: string;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2"><h3 className="text-[15px] font-extrabold text-slate-900">{title}</h3><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500">{people.length} profiles</span></div>
      {people.length ? <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
        {people.map((person) => <PersonCard key={person.id} person={person} selected={person.id === selectedId} onClick={() => onSelect(person)} compact/>)}
      </div> : <p className="mt-3 rounded-xl bg-slate-50 p-4 text-center text-[12px] text-slate-500">No records are available in this section.</p>}
    </section>
  );
}

export default function GovernanceIntelligenceWorkspace({ initialData }: Props) {
  const [selectedCompanyId, setSelectedCompanyId] = useState(initialData.companies[0]?.id || "");
  const [globalTab, setGlobalTab] = useState<GlobalTab>("company");
  const [companyTab, setCompanyTab] = useState<CompanyTab>("org");
  const [chartMode, setChartMode] = useState<ChartMode>("hierarchy");
  const [companySearch, setCompanySearch] = useState("");
  const [personSearch, setPersonSearch] = useState("");
  const [showAllExecutives, setShowAllExecutives] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<GovernancePerson | null>(null);

  const selectedCompany = initialData.companies.find((company) => company.id === selectedCompanyId) || initialData.companies[0];
  const filteredCompanies = useMemo(() => {
    const query = companySearch.trim().toLowerCase();
    return initialData.companies.filter((company) => !query || company.name.toLowerCase().includes(query) || (company.domain || "").toLowerCase().includes(query));
  }, [initialData.companies, companySearch]);

  const allBoard = useMemo(() => initialData.companies.flatMap((company) => company.boardMembers.map((person) => ({ ...person, companyName: company.name, companySlug: company.slug, companyDomain: company.domain, companyLogoUrl: company.logoUrl }))), [initialData.companies]);
  const allExecutives = useMemo(() => initialData.companies.flatMap((company) => company.executives.map((person) => ({ ...person, companyName: company.name, companySlug: company.slug, companyDomain: company.domain, companyLogoUrl: company.logoUrl }))), [initialData.companies]);
  const allShareholders = useMemo(() => initialData.companies.flatMap((company) => company.shareholders.map((holder) => ({ ...holder, companyName: company.name, companySlug: company.slug, companyDomain: company.domain, companyLogoUrl: company.logoUrl }))), [initialData.companies]);

  const executiveLeader = selectedCompany?.executives.find(isChiefExecutive) ||
    selectedCompany?.executives.find((person) => /\bpresident\b|managing director/i.test(person.role));
  const remainingExecutives = (selectedCompany?.executives || []).filter((person) => person.id !== executiveLeader?.id);
  const searchedPeople = useMemo(() => {
    const query = personSearch.trim().toLowerCase();
    if (!query) return null;
    return [...(selectedCompany?.boardMembers || []), ...(selectedCompany?.executives || [])].filter((person) =>
      [person.name, person.role, person.subRole || ""].join(" ").toLowerCase().includes(query)
    );
  }, [personSearch, selectedCompany]);

  const selectCompany = (company: GovernanceCompany) => {
    setSelectedCompanyId(company.id);
    setGlobalTab("company");
    setCompanyTab("org");
    setPersonSearch("");
    setShowAllExecutives(false);
    setSelectedPerson(null);
  };

  const tabContent = () => {
    if (globalTab === "developments" || companyTab === "events") {
      return <EmptyPanel title="No verified governance-change events are connected" detail="Lifestyle currently stores board, executive and shareholder profiles, but it does not have a dedicated governance-events dataset. General company news is intentionally not relabelled as a board appointment or resignation." />;
    }

    if (globalTab === "board" || companyTab === "board") {
      const people = globalTab === "board" ? allBoard : (selectedCompany?.boardMembers || []).map((person) => ({ ...person, companyName: selectedCompany?.name }));
      return (
        <PersonCollection title={globalTab === "board" ? "Board and oversight directory · all Lifestyle companies" : (selectedCompany?.name || "Company") + " · Board and oversight"} people={people} selectedId={selectedPerson?.id} onSelect={setSelectedPerson}/>
      );
    }

    if (globalTab === "executives" || companyTab === "executives") {
      const people = globalTab === "executives" ? allExecutives : (selectedCompany?.executives || []).map((person) => ({ ...person, companyName: selectedCompany?.name }));
      return <PersonCollection title={globalTab === "executives" ? "Executive directory · all Lifestyle companies" : (selectedCompany?.name || "Company") + " · Executive leadership"} people={people as GovernancePerson[]} selectedId={selectedPerson?.id} onSelect={setSelectedPerson}/>;
    }

    if (globalTab === "shareholders" || companyTab === "ownership") {
      const holders = globalTab === "shareholders" ? allShareholders : allShareholders.filter((holder) => holder.companySlug === selectedCompany?.slug);
      return holders.length ? (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-4 py-3"><h3 className="text-[15px] font-extrabold text-slate-900">Shareholder records</h3></div>
          <div className="divide-y divide-slate-100">
            {holders.map((holder) => <div key={holder.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-3"><CompanyLogo name={holder.companyName} domain={holder.companyDomain} logoUrl={holder.companyLogoUrl} size={34}/><div><p className="text-[14px] font-extrabold text-slate-900">{holder.name}</p><p className="text-[11px] text-slate-500">{holder.companyName} · As of {dateLabel(holder.asOfDate)}</p></div></div>
              <div className="text-right"><p className="text-[15px] font-black tabular-nums text-slate-900">{holder.percentage == null ? "Stake not supplied" : holder.percentage + "%"}</p>{holder.previousPercentage != null && <p className="text-[11px] text-slate-500">Previous: {holder.previousPercentage}%</p>}</div>
            </div>)}
          </div>
        </section>
      ) : <EmptyPanel title="No shareholder records for this view" detail="No shareholder rows are currently linked to the selected company." />;
    }

    if (globalTab === "analysis" || companyTab === "analysis") {
      return (
        <div className="grid gap-3 xl:grid-cols-2">
          <CoverageAnalysis companies={initialData.companies} selectedCompany={globalTab === "analysis" ? undefined : selectedCompany}/>
          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="text-[15px] font-extrabold text-slate-900">Governance data quality</h3>
            <div className="mt-3 space-y-2 text-[14px] leading-relaxed text-slate-600">
              <p><strong>Identity:</strong> Individual profiles are deduplicated by normalized person name within each company.</p>
              <p><strong>Designation:</strong> Roles and sub-roles are displayed from the source records, without inventing missing titles.</p>
              <p><strong>Hierarchy:</strong> The source has no manager / reports-to field. The chart separates board oversight from executive leadership and marks reporting lines as unavailable.</p>
              <p><strong>Events:</strong> No dedicated governance event table is currently connected.</p>
            </div>
          </section>
        </div>
      );
    }

    if (companyTab === "overview") {
      return (
        <div className="grid gap-3 xl:grid-cols-2">
          <div className="space-y-3">
            <PersonCollection title="Board and oversight" people={selectedCompany?.boardMembers || []} selectedId={selectedPerson?.id} onSelect={setSelectedPerson}/>
            <PersonCollection title="Executive leadership" people={selectedCompany?.executives || []} selectedId={selectedPerson?.id} onSelect={setSelectedPerson}/>
          </div>
          <div className="space-y-3">
            {selectedCompany && <BoardComposition company={selectedCompany}/>}
            <CoverageAnalysis companies={initialData.companies} selectedCompany={selectedCompany}/>
          </div>
        </div>
      );
    }

    // Default company org structure view.
    const board = selectedCompany?.boardMembers || [];
    const executives = selectedCompany?.executives || [];
    if (!selectedCompany || (!board.length && !executives.length)) {
      return <EmptyPanel title="No governance profiles for this company yet" detail="This company is in the Lifestyle competitor directory, but no board or executive records are currently linked to it. The company remains visible so coverage gaps are explicit." />;
    }

    const showExecutives = showAllExecutives ? remainingExecutives : remainingExecutives.slice(0, 8);
    if (chartMode === "list" || searchedPeople) {
      const rows = searchedPeople || [...board, ...executives];
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button type="button" onClick={() => setChartMode("hierarchy")} className="rounded-lg bg-slate-950 px-3 py-2 text-[12px] font-extrabold text-white shadow-sm">Hierarchy view</button>
            <button type="button" onClick={() => setChartMode("list")} className="rounded-lg bg-white px-3 py-2 text-[12px] font-extrabold text-slate-700 shadow-sm">List view</button>
          </div>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="grid grid-cols-[minmax(120px,1.2fr)_minmax(130px,1.5fr)_minmax(90px,.8fr)] gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3 text-[11px] font-black uppercase tracking-wider text-slate-400"><span>Person</span><span>Designation</span><span>Classification</span></div>
          {rows.map((person) => <button type="button" key={person.id} onClick={() => setSelectedPerson(person)} className="grid w-full grid-cols-[minmax(120px,1.2fr)_minmax(130px,1.5fr)_minmax(90px,.8fr)] gap-3 border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-blue-50/50">
            <span className="flex min-w-0 items-center gap-2"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[12px] font-black text-blue-800">{initials(person.name)}</span><span className="truncate text-[12px] font-extrabold text-slate-900">{person.name}</span></span>
            <span className="self-center text-[12px] leading-relaxed text-slate-600">{person.role}</span>
            <span className="self-center text-[11px] font-semibold text-slate-500">{person.isBoard && person.isExecutive ? "Board + Executive" : person.isBoard ? "Board / oversight" : "Executive"}</span>
          </button>)}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button type="button" onClick={() => setChartMode("hierarchy")} className="rounded-lg bg-slate-950 px-3 py-2 text-[12px] font-extrabold text-white shadow-sm">Hierarchy view</button>
            <button type="button" onClick={() => setChartMode("list")} className="rounded-lg px-3 py-2 text-[12px] font-extrabold text-slate-500 hover:bg-white">List view</button>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setShowAllExecutives((value) => !value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12px] font-extrabold text-slate-600 hover:border-blue-200 hover:text-blue-700">{showAllExecutives ? "Collapse" : "Expand all"}</button>
            <span className="hidden items-center gap-1 text-[11px] text-slate-400 sm:inline-flex"><GitBranch className="h-3 w-3"/> Relationships from source fields only</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50/80 to-white p-3 sm:p-4">
          <div className="mx-auto flex max-w-[380px] flex-col items-center rounded-2xl border border-blue-200 bg-white px-5 py-4 text-center shadow-[0_6px_20px_rgba(15,23,42,.06)]">
            <CompanyLogo name={selectedCompany.name} domain={selectedCompany.domain} logoUrl={selectedCompany.logoUrl} size={44}/>
            <p className="mt-2 text-[14px] font-black text-slate-950">{selectedCompany.name}</p>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-blue-700">Company governance structure</p>
          </div>

          <div className="mx-auto h-7 w-px border-l border-dashed border-slate-300"/>
          <div className="mx-auto max-w-full border-t border-slate-300"/>
          <div className="grid gap-4 pt-4 xl:grid-cols-2">
            <div className="relative rounded-2xl border border-blue-100 bg-blue-50/35 p-3">
              <div className="absolute -top-4 left-1/2 h-4 border-l border-slate-300"/>
              <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-100 text-blue-800"><Landmark className="h-4 w-4"/></span><div><h3 className="text-[14px] font-extrabold text-slate-900">Board oversight</h3><p className="text-[11px] text-slate-500">Governance body · not an executive reporting chain</p></div></div><span className="rounded-full bg-white px-2 py-1 text-[11px] font-bold text-slate-500">{board.length}</span></div>
              {board.length ? <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {board.map((person) => <PersonCard key={person.id} person={person} selected={selectedPerson?.id === person.id} onClick={() => setSelectedPerson(person)} compact/>)}
              </div> : <p className="mt-3 rounded-xl bg-white/80 p-4 text-center text-[12px] text-slate-500">No board / oversight profiles stored.</p>}
            </div>

            <div className="relative rounded-2xl border border-violet-100 bg-violet-50/35 p-3">
              <div className="absolute -top-4 left-1/2 h-4 border-l border-slate-300"/>
              <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-800"><Network className="h-4 w-4"/></span><div><h3 className="text-[14px] font-extrabold text-slate-900">Executive leadership</h3><p className="text-[11px] text-slate-500">Roles disclosed in the available company sources</p></div></div><span className="rounded-full bg-white px-2 py-1 text-[11px] font-bold text-slate-500">{executives.length}</span></div>
              {executiveLeader && (
                <div className="mx-auto mt-3 max-w-[360px]">
                  <PersonCard person={executiveLeader} selected={selectedPerson?.id === executiveLeader.id} onClick={() => setSelectedPerson(executiveLeader)}/>
                </div>
              )}
              {remainingExecutives.length > 0 && (
                <>
                  <div className="mx-auto h-6 w-px border-l border-dashed border-violet-300"/>
                  <div className="rounded-xl border border-dashed border-violet-200 bg-white/75 px-3 py-2 text-center">
                    <p className="text-[12px] font-extrabold text-violet-900">Other identified executives</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">Their individual reporting lines are not supplied by the source data.</p>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {showExecutives.map((person) => <PersonCard key={person.id} person={person} selected={selectedPerson?.id === person.id} onClick={() => setSelectedPerson(person)} compact/>)}
                  </div>
                  {remainingExecutives.length > 8 && <button type="button" onClick={() => setShowAllExecutives((value) => !value)} className="mt-3 w-full rounded-lg border border-violet-100 bg-white px-3 py-2 text-[11px] font-extrabold text-violet-800 hover:bg-violet-50">{showAllExecutives ? "Show fewer executives" : "Show all " + remainingExecutives.length + " executives"}</button>}
                </>
              )}
              {!executives.length && <p className="mt-3 rounded-xl bg-white/80 p-4 text-center text-[12px] text-slate-500">No executive profiles are stored.</p>}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-start gap-2 rounded-xl border border-amber-100 bg-amber-50/70 p-3">
            <CircleHelp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700"/>
            <p className="text-[11px] leading-relaxed text-amber-900">The source schema does not include a reports-to / manager field. Connectors show company membership and the separate board / executive groups only; they do not imply unverified direct-report relationships.</p>
          </div>
        </div>
      </div>
    );
  };

  const company = selectedCompany;
  const totalUniquePeople = new Set([...allBoard, ...allExecutives].map((person) => person.companySlug + ":" + personKey(person.name))).size;
  const boardDataWarning = initialData.companies.some((item) => item.executives.some((person) => person.sourceTable === "governance_board_members" && person.subRole?.toLowerCase() === "executive" && !isChair(person)));

  return (
    <div className="min-h-full bg-[#f5f7fb] px-3 py-3 sm:px-4 sm:py-4 lg:px-6">
      <div className="mx-auto max-w-[1840px] space-y-3">
        <div className="space-y-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[12px] font-bold text-slate-400"><Link href="/" className="hover:text-blue-700">Command Center</Link><ChevronRight className="h-3 w-3"/><Link href="/" className="hover:text-blue-700">Intelligence Architecture</Link><ChevronRight className="h-3 w-3"/><span className="text-slate-700">Governance Intelligence</span></div>
            <div className="mt-3 flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-cyan-50 text-blue-800"><Landmark className="h-6 w-6"/></span>
              <h1 className="text-[24px] font-black tracking-tight text-slate-950 sm:text-[29px]">Governance Intelligence</h1>
            </div>
          </div>
          <div className="grid w-full min-w-0 grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            <Metric icon={Building2} value={initialData.companies.length} label="Companies"/>
            <Metric icon={Landmark} value={initialData.totalBoardMembers} label="Board / oversight" tone="violet"/>
            <Metric icon={Users} value={initialData.totalExecutives} label="Executives" tone="teal"/>
            <Metric icon={Layers3} value={initialData.totalShareholders} label="Shareholders" tone="amber"/>
            <Metric icon={ShieldCheck} value={initialData.governanceEvents.length} label="Verified events" tone="green"/>
          </div>
        </div>

        <nav className="flex items-center gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[0_2px_10px_rgba(15,23,42,.025)]">
          {GLOBAL_TABS.map((tab) => <button key={tab.id} type="button" onClick={() => { setGlobalTab(tab.id); if (tab.id === "company") setCompanyTab("org"); }} className={"shrink-0 rounded-xl px-3 py-2.5 text-[12px] font-extrabold transition sm:px-4 " + (globalTab === tab.id ? "bg-[#102b64] text-white shadow-sm" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900")}>{tab.label}</button>)}
          <span className="ml-auto hidden shrink-0 items-center gap-1 rounded-xl bg-slate-50 px-3 py-2 text-[12px] font-bold text-slate-500 sm:inline-flex"><CalendarDays className="h-3 w-3"/> Governance dataset</span>
        </nav>

        {globalTab === "company" ? (
          <div className="grid items-start gap-4 xl:grid-cols-[310px_minmax(0,1fr)] 2xl:grid-cols-[330px_minmax(0,1fr)]">
            <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_2px_12px_rgba(15,23,42,.035)]">
              <div className="border-b border-slate-100 p-3">
                <div className="relative"><Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"/><input value={companySearch} onChange={(event) => setCompanySearch(event.target.value)} placeholder="Search companies…" className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-[14px] font-medium text-slate-700 outline-none focus:border-blue-300 focus:bg-white"/></div>
                <p className="mt-2 px-1 text-[11px] font-semibold text-slate-400">Select a company to inspect its governance structure</p>
              </div>
              <div className="max-h-[760px] divide-y divide-slate-100 overflow-y-auto">
                {filteredCompanies.map((item) => {
                  const active = item.id === company?.id;
                  const total = item.boardMembers.length + item.executives.length + item.shareholders.length;
                  return <button type="button" key={item.id} onClick={() => selectCompany(item)} className={"flex w-full items-center gap-2.5 px-3 py-3 text-left transition " + (active ? "bg-blue-50/90" : "bg-white hover:bg-slate-50")}>
                    <CompanyLogo name={item.name} domain={item.domain} logoUrl={item.logoUrl} size={38}/>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5"><span className="truncate text-[14px] font-extrabold text-slate-900">{item.name}</span>{item.isPrimary && <span className="rounded bg-amber-50 px-1 py-0.5 text-[10px] font-black text-amber-700">Primary</span>}</span>
                      <span className="mt-1 block truncate text-[11px] text-slate-500">Board {item.boardMembers.length} <span className="mx-1 text-slate-300">·</span> Exec {item.executives.length} <span className="mx-1 text-slate-300">·</span> Owners {item.shareholders.length}</span>
                      <span className={"mt-1 inline-flex rounded-full px-1.5 py-0.5 text-[10px] font-bold " + (total ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500")}>{total ? total + " linked profiles / records" : "No governance data yet"}</span>
                    </span>
                    <ChevronRight className={"h-4 w-4 shrink-0 " + (active ? "text-blue-700" : "text-slate-300")}/>
                  </button>;
                })}
                {!filteredCompanies.length && <p className="p-6 text-center text-[14px] text-slate-500">No companies match your search.</p>}
              </div>
              <div className="border-t border-slate-100 bg-slate-50/70 px-3 py-2 text-[11px] leading-relaxed text-slate-500">{initialData.companies.filter((item) => item.boardMembers.length + item.executives.length + item.shareholders.length > 0).length} of {initialData.companies.length} companies have governance records.</div>
            </aside>

            <main className="min-w-0 space-y-3">
              {company ? (
                <>
                  <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,.035)] sm:px-5">
                    <div className="flex min-w-0 items-center gap-3">
                      <CompanyLogo name={company.name} domain={company.domain} logoUrl={company.logoUrl} size={50}/>
                      <div className="min-w-0"><h2 className="truncate text-[19px] font-black tracking-tight text-slate-950">{company.name}</h2><p className="mt-1 text-[12px] font-medium text-slate-500">Testing · Inspection · Certification</p><p className="mt-1 text-[11px] text-slate-400">{company.domain || company.website || "Company domain not supplied"}</p></div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={"/competitors/" + encodeURIComponent(company.slug) + "?section=governance"} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[12px] font-extrabold text-slate-700 hover:border-blue-200 hover:text-blue-700">View company profile <ArrowUpRight className="h-3.5 w-3.5"/></Link>
                      {company.website && <a href={company.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950 px-3 py-2.5 text-[12px] font-extrabold text-white hover:bg-blue-800">Official website <ExternalLink className="h-3 w-3"/></a>}
                    </div>
                  </section>

                  <nav className="scrollbar-hide flex items-center gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white px-2 py-1.5">
                    {COMPANY_TABS.map((tab) => <button key={tab.id} type="button" onClick={() => { setCompanyTab(tab.id); setChartMode("hierarchy"); setPersonSearch(""); }} className={"shrink-0 border-b-2 px-3 py-2 text-[12px] font-extrabold transition sm:px-4 " + (companyTab === tab.id ? "border-blue-700 text-blue-800" : "border-transparent text-slate-500 hover:text-slate-900")}>{tab.label}</button>)}
                  </nav>

                  <div className="grid items-start gap-3 2xl:grid-cols-[minmax(0,1fr)_290px]">
                    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-[0_2px_12px_rgba(15,23,42,.035)] sm:p-4">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div><p className="text-[11px] font-black uppercase tracking-[.16em] text-blue-700">Company governance workspace</p><h3 className="mt-1 text-[14px] font-extrabold text-slate-900">{COMPANY_TABS.find((tab) => tab.id === companyTab)?.label || "Org Structure"}</h3></div>
                        <label className="relative block w-full sm:w-[220px]"><span className="sr-only">Search this company governance</span><Search className="absolute left-3 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400"/><input value={personSearch} onChange={(event) => setPersonSearch(event.target.value)} placeholder="Search people and designations…" className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-[12px] outline-none focus:border-blue-300"/></label>
                      </div>
                      {tabContent()}
                    </section>

                    <aside className="space-y-3">
                      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,.025)]">
                        <div className="flex items-center justify-between"><h3 className="text-[14px] font-extrabold text-slate-900">Company governance coverage</h3><BadgeCheck className="h-4 w-4 text-emerald-600"/></div>
                        <div className="mt-3 grid grid-cols-3 gap-2">
                          <div className="rounded-xl bg-blue-50 p-2 text-center"><p className="text-[18px] font-black text-blue-900">{company.boardMembers.length}</p><p className="text-[10px] font-bold text-blue-700">Board</p></div>
                          <div className="rounded-xl bg-violet-50 p-2 text-center"><p className="text-[18px] font-black text-violet-900">{company.executives.length}</p><p className="text-[10px] font-bold text-violet-700">Executives</p></div>
                          <div className="rounded-xl bg-amber-50 p-2 text-center"><p className="text-[18px] font-black text-amber-900">{company.shareholders.length}</p><p className="text-[10px] font-bold text-amber-700">Owners</p></div>
                        </div>
                        <p className="mt-3 text-[11px] leading-relaxed text-slate-500">Counts are based on company-linked source records. Individual people are deduplicated within each company where a name appears in multiple source tables.</p>
                      </section>

                      <BoardComposition company={company}/>

                      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,.025)]">
                        <div className="flex items-center justify-between gap-2"><h3 className="text-[14px] font-extrabold text-slate-900">Recent governance changes</h3><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-500">Verified only</span></div>
                        <div className="mt-3"><EmptyPanel title="No verified changes connected" detail="The Lifestyle database does not yet contain a dedicated governance-change event feed for this company." /></div>
                      </section>

                      <CoverageAnalysis companies={initialData.companies} selectedCompany={company}/>
                    </aside>
                  </div>
                </>
              ) : <EmptyPanel title="No tracked companies" detail="Add a Lifestyle competitor to begin building company-wise governance profiles."/>}
            </main>
          </div>
        ) : (
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-3"><div><p className="text-[11px] font-black uppercase tracking-[.16em] text-blue-700">Lifestyle company universe</p><h2 className="mt-1 text-[15px] font-extrabold text-slate-900">{GLOBAL_TABS.find((tab) => tab.id === globalTab)?.label}</h2></div><button type="button" onClick={() => setGlobalTab("company")} className="inline-flex items-center gap-1 text-[12px] font-bold text-blue-700"><ArrowLeft className="h-3 w-3"/> Company view</button></div>
              {tabContent()}
            </section>
            <aside className="space-y-3"><CoverageAnalysis companies={initialData.companies}/><div className="rounded-2xl border border-slate-200 bg-white p-4"><h3 className="text-[14px] font-extrabold text-slate-900">Governance data coverage</h3><p className="mt-2 text-[12px] leading-relaxed text-slate-600">{initialData.coverageNote}</p></div></aside>
          </div>
        )}
        {boardDataWarning && <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] leading-relaxed text-amber-900"><CircleHelp className="mt-0.5 h-3.5 w-3.5 shrink-0"/> Some records stored in the board-member table are explicitly tagged as Executive. They are classified by designation in this view rather than displayed as independent board directors.</div>}
        <footer className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2 text-[11px] text-slate-400"><span>{initialData.companies.length} tracked Lifestyle companies · {totalUniquePeople} unique board / executive profiles · {initialData.totalShareholders} shareholder records</span><span>Source-linked governance · Refreshed {new Date(initialData.generatedAt).toLocaleString()}</span></footer>
      </div>
      {selectedPerson && <PersonDetail person={selectedPerson} onClose={() => setSelectedPerson(null)}/>}
    </div>
  );
}
