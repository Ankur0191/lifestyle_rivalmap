"use client";

import { useState, useMemo } from "react";
import CompetitorsHeader from "@/components/competitors/CompetitorsHeader";
import CompetitorMetrics from "@/components/competitors/CompetitorMetrics";
import CompetitorFilters, { CompetitorFilterState } from "@/components/competitors/CompetitorFilters";
import CompetitorTable from "@/components/competitors/CompetitorTable";
import AddCompetitorDialog from "@/components/competitors/AddCompetitorDialog";
import EditCompetitorDialog from "@/components/competitors/EditCompetitorDialog";
import {
  Competitor,
  CreateCompetitorInput,
  UpdateCompetitorInput,
  UntrackableCompetitor,
} from "@/data/mockCompetitors";
import { competitorRepository } from "@/lib/competitors/repository";
import { MOCK_INTELLIGENCE } from "@/data/mockIntelligence";
import { addCompetitorToSupabase, updateCompetitorSources } from "./actions";

// Client-side debug logger
const DEBUG = process.env.NODE_ENV === "development";
function dbg(label: string, ...args: unknown[]) {
  if (DEBUG) console.log(`[CompetitorsPage] ${label}`, ...args);
}

export default function CompetitorsPage() {
  // Session state initialised from seed data via repository.
  // Changes survive client-side navigation but reset on hard reload (Stage 1).
  const [competitors, setCompetitors] = useState<Competitor[]>(() => competitorRepository.getAll());
  const [editingCompetitor, setEditingCompetitor] = useState<Competitor | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [followedIds, setFollowedIds] = useState<Set<string>>(new Set());
  const [sortBy, setSortBy] = useState("activity");
  const [filters, setFilters] = useState<CompetitorFilterState>({
    search: "",
    geography: [],
    businessLine: [],
    activityType: "All",
    status: "all",
  });

  // Build a fast lookup: companySlug → latest signal
  const signalBySlug = useMemo(() => {
    const map = new Map<string, (typeof MOCK_INTELLIGENCE)[0]>();
    MOCK_INTELLIGENCE.forEach(s => {
      if (!map.has(s.company.slug)) map.set(s.company.slug, s);
    });
    return map;
  }, []);

  // Also support latestSignalId lookup
  const signalById = useMemo(() => {
    const map = new Map<string, (typeof MOCK_INTELLIGENCE)[0]>();
    MOCK_INTELLIGENCE.forEach(s => map.set(s.id, s));
    return map;
  }, []);

  const getSignal = (c: Competitor) =>
    (c.latestSignalId ? signalById.get(c.latestSignalId) : undefined) ??
    signalBySlug.get(c.slug);

  // Handlers
  const handleFollow = (id: string) =>
    setFollowedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const handleRemove = (id: string) => {
    competitorRepository.remove(id);
    setCompetitors(competitorRepository.getAll());
  };

  const handleAdd = async (input: CreateCompetitorInput | UntrackableCompetitor) => {
    let createdComp: Competitor;
    let payload: any = {};

    // UntrackableCompetitor (Browse tab): re-activate or create from minimal data
    if ("domain" in input) {
      // Full CreateCompetitorInput from the Add New form
      createdComp = competitorRepository.create(input as CreateCompetitorInput);
      payload = {
        name: createdComp.name,
        slug: createdComp.slug,
        domain: createdComp.domain,
        description: createdComp.description,
        website: createdComp.website,
        is_tracked: true,
        is_primary: false,
        status: "recently-added",
        core_business: createdComp.coreBusiness,
        key_markets: createdComp.keyMarkets,
        scraping_urls: createdComp.scrapingUrls,
      };
    } else {
      const untracked = input as UntrackableCompetitor;
      const existing = competitorRepository.getById(untracked.id);
      if (existing) {
        createdComp = competitorRepository.update(existing.id, { isTracked: true, status: "recently-added" } as UpdateCompetitorInput);
      } else {
        createdComp = competitorRepository.create({
          name: untracked.name,
          domain: `${untracked.slug}.com`,
          description: untracked.description,
          coreBusiness: untracked.coreBusiness,
          keyMarkets: untracked.keyMarkets,
        });
      }
      payload = {
        name: createdComp.name,
        slug: createdComp.slug,
        domain: createdComp.domain,
        description: createdComp.description,
        is_tracked: true,
        is_primary: false,
        status: "recently-added",
        core_business: createdComp.coreBusiness,
        key_markets: createdComp.keyMarkets,
      };
    }
    setCompetitors(competitorRepository.getAll());

    // Sync to Supabase in the background
    addCompetitorToSupabase(payload).catch(err => {
      console.error("Failed to sync new competitor to Supabase:", err);
    });
  };

  const handleEdit = (id: string, patch: UpdateCompetitorInput) => {
    dbg("handleEdit", id, patch);
    competitorRepository.update(id, patch);
    setCompetitors(competitorRepository.getAll());
    setEditingCompetitor(null);

    // Persist scrapingUrls to Supabase in background if they changed
    if (patch.scrapingUrls) {
      dbg("handleEdit syncing scrapingUrls to Supabase", patch.scrapingUrls);
      updateCompetitorSources(id, patch.scrapingUrls).then(result => {
        if (!result.ok) {
          console.warn("[CompetitorsPage] Supabase scrapingUrls sync:", result.reason, result.message);
        }
      });
    }
  };

  // Filter + sort pipeline
  const { primary, rows } = useMemo(() => {
    const searchQ = filters.search.toLowerCase().trim();

    const visible = competitors.filter(c => {
      // Split primary
      if (c.isPrimary) return true;

      // Must be tracked
      if (!c.isTracked) return false;

      // Status filter
      if (filters.status !== "all" && c.status !== filters.status) return false;

      // Search — across name, business lines, markets, signal title
      if (searchQ) {
        const signal = getSignal(c);
        const haystack = [
          c.name,
          c.description,
          ...c.coreBusiness,
          ...c.keyMarkets,
          signal?.title ?? "",
          signal?.summary ?? "",
          signal?.geography ?? "",
          signal?.type ?? "",
        ].join(" ").toLowerCase();
        if (!haystack.includes(searchQ)) return false;
      }

      // Geography filter
      if (filters.geography.length > 0) {
        const hasMarket = filters.geography.some(g => c.keyMarkets.includes(g));
        if (!hasMarket) return false;
      }

      // Business line filter
      if (filters.businessLine.length > 0) {
        const hasBiz = filters.businessLine.some(b => c.coreBusiness.includes(b));
        if (!hasBiz) return false;
      }

      // Activity type filter
      if (filters.activityType !== "All") {
        const signal = getSignal(c);
        if (!signal || signal.type !== filters.activityType) return false;
      }

      return true;
    });

    const sorted = [...visible].sort((a, b) => {
      if (a.isPrimary) return -1;
      if (b.isPrimary) return 1;

      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "revenue") return (b.revenueRaw ?? 0) - (a.revenueRaw ?? 0);
      if (sortBy === "employees") return (b.employeesRaw ?? 0) - (a.employeesRaw ?? 0);
      if (sortBy === "added") {
        return new Date(b.addedAt ?? 0).getTime() - new Date(a.addedAt ?? 0).getTime();
      }
      // Default: sort by most recent signal date (or keep original order)
      const sigA = getSignal(a);
      const sigB = getSignal(b);
      if (!sigA && !sigB) return 0;
      if (!sigA) return 1;
      if (!sigB) return -1;
      return sigB.date > sigA.date ? 1 : -1;
    });

    const primaryCompany = sorted.find(c => c.isPrimary);
    const trackedRows = sorted.filter(c => !c.isPrimary);

    return {
      primary: primaryCompany
        ? { competitor: primaryCompany, signal: getSignal(primaryCompany) }
        : null,
      rows: trackedRows.map(c => ({ competitor: c, signal: getSignal(c) })),
    };
  }, [competitors, filters, sortBy]);

  return (
    <div className="flex flex-col min-h-full bg-[#F0FAFB]">
      <CompetitorsHeader onAddCompetitor={() => setShowAddDialog(true)} />

      <div className="flex-1 px-6 py-6 lg:px-10 flex flex-col gap-4">
        <CompetitorMetrics competitors={competitors} signals={MOCK_INTELLIGENCE} />

        <CompetitorFilters
          filters={filters}
          setFilters={setFilters}
          sortBy={sortBy}
          setSortBy={setSortBy}
        />

        {primary ? (
          <CompetitorTable
            primary={primary}
            rows={rows}
            followedIds={followedIds}
            onFollow={handleFollow}
            onRemove={handleRemove}
            onEdit={(id) => setEditingCompetitor(competitorRepository.getById(id) ?? null)}
          />
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-16 flex flex-col items-center text-center">
            <h3 className="text-[16px] font-extrabold text-gray-900 mb-2">No competitors tracked</h3>
            <p className="text-[13px] font-medium text-gray-500 mb-5 max-w-sm leading-relaxed">
              Add competitors to start monitoring the competitive landscape.
            </p>
            <button
              onClick={() => setShowAddDialog(true)}
              className="px-5 py-2.5 bg-[#A05AFF] text-white text-[13px] font-bold rounded-lg hover:bg-[#A05AFF]/90 transition-colors shadow-sm"
            >
              Add Competitor
            </button>
          </div>
        )}
      </div>

      {showAddDialog && (
        <AddCompetitorDialog
          onAdd={handleAdd}
          onClose={() => setShowAddDialog(false)}
        />
      )}

      {editingCompetitor && (
        <EditCompetitorDialog
          competitor={editingCompetitor}
          onSave={(patch) => handleEdit(editingCompetitor.id, patch)}
          onClose={() => setEditingCompetitor(null)}
        />
      )}
    </div>
  );
}
