"use client";

import { useMemo, useState } from "react";
import CompetitorDirectory from "@/components/competitors/CompetitorDirectory";
import type { CompetitorFilterState } from "@/components/competitors/CompetitorFilters";
import dynamic from "next/dynamic";
import type { Competitor, CreateCompetitorInput, UntrackableCompetitor, UpdateCompetitorInput } from "@/lib/competitors/types";
import { normalizeScrapingUrls } from "@/lib/competitors/mapper";
import {
  addCompetitorToSupabase,
  archiveCompetitorInSupabase,
  fetchAllCompetitors,
  updateCompetitorInSupabase,
  updateCompetitorSources,
} from "./actions";

const AddCompetitorDialog=dynamic(()=>import("@/components/competitors/AddCompetitorDialog"));
const EditCompetitorDialog=dynamic(()=>import("@/components/competitors/EditCompetitorDialog"));

type WorkspaceCompetitorRow = Record<string, unknown>;

function textValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function mapWorkspaceCompetitor(row: WorkspaceCompetitorRow): Competitor {
  const createdAt = textValue(row.created_at) || new Date().toISOString();
  const rawStatus = textValue(row.status);
  const status: Competitor["status"] =
    rawStatus === "recently_added" ? "recently-added" :
    rawStatus === "paused" || rawStatus === "archived" ? "paused" :
    "tracked";

  return {
    id: textValue(row.id),
    name: textValue(row.name),
    slug: textValue(row.slug),
    isPrimary: row.is_primary === true,
    accountRole: textValue((row.metadata as {account_role?:string}|null)?.account_role),
    providerType: row.provider_type === "partner" || row.provider_type === "client" || row.provider_type === "supplier" || row.provider_type === "market_reference" ? row.provider_type : "competitor",
    isTracked: row.is_tracked !== false && rawStatus !== "archived",
    status,
    description: textValue(row.description),
    website: textValue(row.website) || undefined,
    domain: textValue(row.domain),
    logo_url: textValue(row.logo_url) || null,
    coreBusiness: stringArray(row.core_services),
    keyMarkets: stringArray(row.key_markets),
    scrapingUrls: normalizeScrapingUrls(row.scraping_urls),
    addedAt: createdAt.slice(0, 10),
    createdAt,
    updatedAt: textValue(row.updated_at) || createdAt,
    externalId: textValue(row.external_reference) || undefined,
  };
}

// The competitor registry may be populated before intelligence has been collected.
// Do not display mock signals as though they came from this workspace.
function getSignal(_competitor: Competitor): undefined {
  return undefined;
}

export default function Companies({initialRows,initialError}:{initialRows:WorkspaceCompetitorRow[];initialError:string|null}) {
  const [competitors, setCompetitors] = useState<Competitor[]>(()=>initialRows.map(mapWorkspaceCompetitor));
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(initialError);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [editingCompetitor, setEditingCompetitor] = useState<Competitor | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [followedIds, setFollowedIds] = useState<Set<string>>(new Set());
  const [sortBy, setSortBy] = useState("name");
  const [filters, setFilters] = useState<CompetitorFilterState>({
    search: "",
    geography: [],
    businessLine: [],
    activityType: "All",
    status: "all",
  });

  async function loadWorkspaceCompetitors() {
    setLoading(true);
    setLoadError(null);
    try {
      const rows = await fetchAllCompetitors(null);
      setCompetitors((rows ?? []).map((row) => mapWorkspaceCompetitor(row as WorkspaceCompetitorRow)));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not load workspace competitors.");
    } finally {
      setLoading(false);
    }
  }



  const handleFollow = (id: string) => {
    setFollowedIds((previous) => {
      const next = new Set(previous);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleRemove = async (id: string) => {
    try {
      await archiveCompetitorInSupabase(id);
      setCompetitors((current) => current.filter((item) => item.id !== id));
      setActionFeedback("Competitor archived in this workspace.");
    } catch (error) {
      setActionFeedback(error instanceof Error ? error.message : "Could not archive competitor.");
    }
  };

  const handleAdd = async (input: CreateCompetitorInput | UntrackableCompetitor) => {
    setActionFeedback(null);
    if (!("domain" in input) || !input.domain.trim()) {
      setShowAddDialog(false);
      setActionFeedback(`${input.name} has no verified website domain yet. Use Add Provider → New to enter its official site before tracking it.`);
      return;
    }
    const result = await addCompetitorToSupabase({
      name: input.name,
      domain: input.domain,
      description: input.description,
      website: input.website,
      core_services: input.coreBusiness ?? [],
      key_markets: input.keyMarkets ?? [],
      scraping_urls: input.scrapingUrls ?? {},
      status: "recently-added",
    });
    const added = mapWorkspaceCompetitor(result.competitor);
    setCompetitors((current) => {
      const next = [added, ...current.filter((item) => item.id !== added.id)];
      return next.sort((a, b) => {
        if (a.isPrimary) return -1;
        if (b.isPrimary) return 1;
        return a.name.localeCompare(b.name);
      });
    });
    setShowAddDialog(false);
    setActionFeedback(
      result.sourceWarning
        ? `${added.name} was saved, but some sources could not be registered: ${result.sourceWarning}`
        : `${added.name} was saved with ${result.sourcesAdded} research source(s).`
    );
  };

  const handleEdit = async (id: string, patch: UpdateCompetitorInput) => {
    try {
      const updated = await updateCompetitorInSupabase(id, patch);
      const mapped = mapWorkspaceCompetitor(updated as WorkspaceCompetitorRow);
      setCompetitors((current) => current.map((item) => item.id === id ? mapped : item));
      if (patch.scrapingUrls) {
        const sourceResult = await updateCompetitorSources(id, patch.scrapingUrls);
        if (!sourceResult.ok) {
          setActionFeedback(sourceResult.message);
        } else {
          setActionFeedback(`Saved competitor details and registered ${sourceResult.sourcesAdded} new source(s).`);
        }
      } else {
        setActionFeedback(`Updated ${mapped.name}.`);
      }
      setEditingCompetitor(null);
    } catch (error) {
      setActionFeedback(error instanceof Error ? error.message : "Could not update competitor.");
    }
  };

  const { primary, rows } = useMemo(() => {
    const searchQuery = filters.search.toLowerCase().trim();
    const visible = competitors.filter((competitor) => {
      if (!competitor.isTracked && !competitor.isPrimary) return false;
      if (filters.status !== "all" && competitor.status !== filters.status) return false;

      if (searchQuery) {
        const haystack = [
          competitor.name,
          competitor.description,
          ...competitor.coreBusiness,
          ...competitor.keyMarkets,
        ].join(" ").toLowerCase();
        if (!haystack.includes(searchQuery)) return false;
      }

      if (filters.geography.length > 0 && !filters.geography.some((market) => competitor.keyMarkets.includes(market))) {
        return false;
      }
      if (filters.businessLine.length > 0 && !filters.businessLine.some((service) => competitor.coreBusiness.includes(service))) {
        return false;
      }
      // Intelligence event filters remain empty until real intelligence items are ingested.
      if (filters.activityType !== "All") return false;
      return true;
    });

    const sorted = [...visible].sort((a, b) => {
      if (a.isPrimary) return -1;
      if (b.isPrimary) return 1;
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "added") return new Date(b.addedAt ?? 0).getTime() - new Date(a.addedAt ?? 0).getTime();
      // Revenue and employee metrics are intentionally not fabricated.
      return a.name.localeCompare(b.name);
    });

    const primaryCompany = competitors.find((competitor) => competitor.isPrimary);
    const trackedRows = sorted.filter((competitor) => !competitor.isPrimary);
    return {
      primary: primaryCompany ? { competitor: primaryCompany, signal: getSignal(primaryCompany) } : null,
      rows: trackedRows.map((competitor) => ({ competitor, signal: getSignal(competitor) })),
    };
  }, [competitors, filters, sortBy]);

  return (
    <div className="flex flex-col min-h-full bg-background">

      <div className="flex-1 flex flex-col gap-4">
        {actionFeedback && (
          <div role="status" className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-[12px] font-semibold text-slate-700">
            {actionFeedback}
          </div>
        )}
        {loadError && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] font-semibold text-rose-700">
            {loadError}
            <button type="button" onClick={() => void loadWorkspaceCompetitors()} className="ml-3 underline">Retry</button>
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-gray-200 bg-white px-6 py-16 text-center text-[13px] font-semibold text-gray-500">
            Loading companies…
          </div>
        ) : loadError ? null : primary ? (
          <CompetitorDirectory
            universe={competitors.filter(c=>c.isTracked || c.isPrimary).map(competitor=>({competitor,signal:getSignal(competitor)}))}
            filters={filters} setFilters={setFilters} sortBy={sortBy} setSortBy={setSortBy} onAdd={()=>setShowAddDialog(true)}
            primary={primary}
            rows={rows}
            followedIds={followedIds}
            onFollow={handleFollow}
            onRemove={(id) => void handleRemove(id)}
            onEdit={(id) => setEditingCompetitor(competitors.find((item) => item.id === id) ?? null)}
          />
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-16 flex flex-col items-center text-center">
            <h3 className="text-[16px] font-extrabold text-gray-900 mb-2">No workspace company configured</h3>
            <p className="text-[13px] font-medium text-gray-500 mb-5 max-w-sm leading-relaxed">
              Add the company represented by this workspace as its primary profile, then add competitors to track.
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
          onSave={(patch) => void handleEdit(editingCompetitor.id, patch)}
          onClose={() => setEditingCompetitor(null)}
        />
      )}
    </div>
  );
}
