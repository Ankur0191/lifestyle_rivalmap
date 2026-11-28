"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, Globe2, MapPin, Radio, Users } from "lucide-react";
import { FilterState } from "@/lib/types";
import { MOCK_EXPANSION_EVENTS, ExpansionEvent } from "@/data/mockExpansion";
import { CollapsibleSection } from "@/components/ui/CollapsibleSection";
import ExpansionMap, { ExpansionRegion } from "./ExpansionMap";

const REGION_META: Record<string, { coordinates: [number, number]; color: string }> = {
  "North America": { coordinates: [-101, 37], color: "#7EA5D8" },
  Europe: { coordinates: [14, 49], color: "#9B8BD8" },
  "Middle East": { coordinates: [47, 27], color: "#E5AC59" },
  APAC: { coordinates: [121, 9], color: "#75AC8C" },
  India: { coordinates: [78, 21], color: "#58C5D2" },
  "Latin America": { coordinates: [-61, -15], color: "#D98C7C" },
};

function formatType(type: string) {
  return type.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function sortByDate(a: ExpansionEvent, b: ExpansionEvent) {
  return new Date(b.date).getTime() - new Date(a.date).getTime();
}

function getRegionSummary(events: ExpansionEvent[], competitors: Array<{ slug: string; name: string }>) {
  const locations = Array.from(new Set(events.map((event) => event.geography.country)));
  const activityTypes = Array.from(new Set(events.map((event) => formatType(event.type).toLowerCase())));
  const locationText = locations.length > 3
    ? locations.slice(0, 3).join(", ") + " and " + (locations.length - 3) + " more"
    : locations.join(", ");
  return events.length + " signals across " + competitors.length + " competitors. Recent activity spans " +
    locationText + " and includes " + activityTypes.slice(0, 3).join(", ") + ".";
}

function compactDate(value: string) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value
    : parsed.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default function CompetitiveExpansion({
  filters,
  isCollapsed,
  onToggle,
}: {
  filters: FilterState;
  isCollapsed: boolean;
  onToggle: () => void;
}) {
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);

  const filteredEvents = useMemo(() => {
    return MOCK_EXPANSION_EVENTS.filter((event) => {
      if (filters.competitor.length > 0 && !filters.competitor.includes(event.companyName)) return false;

      if (filters.signal.length > 0) {
        const wantsMA = filters.signal.includes("M&A");
        const wantsHiring = filters.signal.includes("Hiring");
        const wantsContract = filters.signal.includes("Contract");
        const wantsExpansion = filters.signal.includes("Expansion");
        const matchesType =
          (wantsMA && event.type === "acquisition") ||
          (wantsHiring && event.type === "hiring") ||
          (wantsContract && event.type === "contract") ||
          (wantsExpansion && ["facility", "office", "market-entry", "service-expansion"].includes(event.type));

        if ((wantsMA || wantsHiring || wantsContract || wantsExpansion) && !matchesType) return false;
      }

      if (filters.geography.length > 0 && !filters.geography.some((value) =>
        value.toLowerCase() === event.geography.region.toLowerCase() ||
        value.toLowerCase() === event.geography.country.toLowerCase()
      )) return false;

      if (filters.businessLine.length > 0 && event.businessLine && !filters.businessLine.includes(event.businessLine)) return false;
      return true;
    });
  }, [filters]);

  const regions = useMemo<ExpansionRegion[]>(() => {
    const grouped = new Map<string, ExpansionEvent[]>();
    filteredEvents.forEach((event) => {
      const name = event.geography.region;
      if (!grouped.has(name)) grouped.set(name, []);
      grouped.get(name)!.push(event);
    });

    return Array.from(grouped.entries()).map(([name, regionEvents]) => {
      const events = [...regionEvents].sort(sortByDate);
      const competitorMap = new Map<string, { slug: string; name: string }>();
      events.forEach((event) => competitorMap.set(event.companySlug, { slug: event.companySlug, name: event.companyName }));
      const competitors = Array.from(competitorMap.values()).sort((a, b) => a.name.localeCompare(b.name));
      const meta = REGION_META[name] ?? { coordinates: [0, 0] as [number, number], color: "#9AAAB6" };

      return {
        name,
        color: meta.color,
        coordinates: meta.coordinates,
        events,
        competitors,
        summary: getRegionSummary(events, competitors),
      };
    }).sort((a, b) => b.events.length - a.events.length);
  }, [filteredEvents]);

  const activeRegion = regions.find((region) => region.name === hoveredRegion) ??
    regions.find((region) => region.name === selectedRegion) ??
    regions[0] ?? null;

  const activeCompetitorCount = new Set(filteredEvents.map((event) => event.companySlug)).size;
  const activeCountryCount = new Set(filteredEvents.map((event) => event.geography.country)).size;
  const topRegion = regions[0];

  const executiveTakeaway = topRegion
    ? topRegion.name + " leads tracked expansion with " + topRegion.events.length +
      " signals across " + topRegion.competitors.length + " competitors."
    : "No expansion signals match the current filters.";

  const selectRegion = (region: string) => {
    setSelectedRegion((current) => current === region ? null : region);
    setHoveredRegion(null);
  };

  const metricCards = [
    { label: "Expanding competitors", value: activeCompetitorCount, icon: Users },
    { label: "Expansion signals", value: filteredEvents.length, icon: Radio },
    { label: "Active regions", value: regions.length, icon: MapPin },
    { label: "Countries covered", value: activeCountryCount, icon: Globe2 },
  ];

  return (
    <CollapsibleSection
      id="expansion"
      title="Competitive Expansion"
      subtitle="Where competitors are building presence and increasing activity."
      isOpen={!isCollapsed}
      onToggle={onToggle}
      darkHeader
      accentClass="bg-[#D6B36C]"
      headerRight={
        <div className="hidden sm:flex items-center gap-2 rounded-md border border-[#344654] bg-[#101B26] px-2.5 py-1.5 text-[8px] font-extrabold uppercase tracking-[0.15em] text-[#B5C3CE]">
          <Globe2 className="h-3 w-3 text-[#D6B36C]" />
          <span>Global</span>
          <span className="h-1 w-1 rounded-full bg-[#718594]" />
          <span>{filters.time || "Last 90 Days"}</span>
        </div>
      }
      themeClass="border-[#283744] bg-[#0B131C] shadow-[0_18px_50px_rgba(15,23,42,0.16)]"
    >
      <div className="space-y-3.5">
        <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
          {metricCards.map((metric, index) => {
            const Icon = metric.icon;
            return (
              <div key={metric.label} className="flex items-center gap-3 rounded-lg border border-[#2A3946] bg-[#111C26] px-3.5 py-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#354653] bg-[#172531] text-[#D6B36C]">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[21px] font-extrabold leading-none tracking-tight text-[#F0F4F7] tabular-nums">{metric.value}</p>
                  <p className="mt-1 truncate text-[9px] font-semibold text-[#91A1AE]">{metric.label}</p>
                </div>
                <span className="ml-auto hidden text-[8px] font-bold uppercase tracking-[0.12em] text-[#607382] 2xl:block">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 rounded-lg border border-[#314150] border-l-[3px] border-l-[#D6B36C] bg-[#111C26] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[8px] font-black uppercase tracking-[0.18em] text-[#D6B36C]">Global readout</p>
            <p className="mt-1 text-[11px] font-semibold leading-relaxed text-[#DCE4EA]">{executiveTakeaway}</p>
          </div>
          <p className="shrink-0 text-[8px] font-semibold uppercase tracking-[0.13em] text-[#6F8291]">
            Based on active filters
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.7fr)_minmax(310px,0.86fr)]">
          <ExpansionMap
            events={filteredEvents}
            regions={regions}
            activeRegion={activeRegion?.name ?? null}
            onHoverRegion={setHoveredRegion}
            onSelectRegion={selectRegion}
          />

          <aside className="flex min-h-[470px] flex-col overflow-hidden rounded-xl border border-[#314150] bg-[#101A24] xl:min-h-[510px]">
            {activeRegion ? (
              <>
                <div className="flex items-start justify-between gap-3 border-b border-[#2B3A47] px-4 py-3.5">
                  <div className="min-w-0">
                    <p className="text-[8px] font-black uppercase tracking-[0.18em] text-[#D6B36C]">Regional intelligence</p>
                    <h3 className="mt-1 text-[18px] font-extrabold leading-tight text-[#EEF3F6]">{activeRegion.name}</h3>
                    <p className="mt-1 text-[9px] font-medium text-[#8395A3]">
                      {activeRegion.events.length} signals · {activeRegion.competitors.length} competitors
                    </p>
                  </div>
                  {selectedRegion && (
                    <button
                      type="button"
                      onClick={() => setSelectedRegion(null)}
                      className="shrink-0 rounded-md border border-[#354653] px-2 py-1 text-[8px] font-bold uppercase tracking-wide text-[#9EADB8] hover:bg-[#1A2A36] hover:text-white"
                    >
                      Unpin
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 divide-x divide-[#2B3A47] border-b border-[#2B3A47]">
                  <div className="px-3 py-3">
                    <p className="text-[18px] font-extrabold leading-none text-[#EAF0F4] tabular-nums">{activeRegion.events.length}</p>
                    <p className="mt-1 text-[8px] font-bold uppercase tracking-[0.1em] text-[#718493]">Signals</p>
                  </div>
                  <div className="px-3 py-3">
                    <p className="text-[18px] font-extrabold leading-none text-[#EAF0F4] tabular-nums">{activeRegion.competitors.length}</p>
                    <p className="mt-1 text-[8px] font-bold uppercase tracking-[0.1em] text-[#718493]">Competitors</p>
                  </div>
                  <div className="px-3 py-3">
                    <p className="text-[18px] font-extrabold leading-none text-[#EAF0F4] tabular-nums">{new Set(activeRegion.events.map((event) => event.geography.country)).size}</p>
                    <p className="mt-1 text-[8px] font-bold uppercase tracking-[0.1em] text-[#718493]">Markets</p>
                  </div>
                </div>

                <div className="border-b border-[#2B3A47] px-4 py-3">
                  <p className="text-[8px] font-black uppercase tracking-[0.16em] text-[#D6B36C]">Regional readout</p>
                  <p className="mt-1.5 text-[10px] leading-[1.65] text-[#C0CBD3]">{activeRegion.summary}</p>
                </div>

                <div className="flex items-center justify-between px-4 pb-2 pt-3">
                  <h4 className="flex items-center gap-2 text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#DCE5EB]">
                    <Activity className="h-3.5 w-3.5 text-[#D6B36C]" />
                    Recent signals
                  </h4>
                  <span className="text-[8px] font-semibold text-[#718392]">{activeRegion.events.length} tracked</span>
                </div>

                <div className="min-h-0 flex-1 space-y-0 overflow-y-auto px-3 pb-2">
                  {activeRegion.events.slice(0, 4).map((event) => (
                    <Link
                      key={event.id}
                      href={"/competitors/" + event.companySlug + "?pillar=geography"}
                      className="group flex items-start gap-2.5 border-b border-[#253440] px-2 py-2.5 last:border-0 hover:bg-[#172530] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D6B36C]"
                      title={"Open " + event.companyName + " intelligence"}
                    >
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: {
                        facility: "#58C5D2",
                        office: "#7EA5D8",
                        "market-entry": "#E5AC59",
                        "service-expansion": "#9B8BD8",
                        acquisition: "#D98C7C",
                        hiring: "#75AC8C",
                        contract: "#C8B36D",
                      }[event.type] ?? "#9AAAB6" }} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[10px] font-bold leading-snug text-[#E0E8ED] group-hover:text-white">{event.title}</span>
                        <span className="mt-1 block text-[8px] font-semibold text-[#8D9EAA]">
                          {event.companyName} · {event.geography.country} · {compactDate(event.date)}
                        </span>
                        {event.implication && <span className="mt-1 block line-clamp-2 text-[8px] leading-relaxed text-[#718493]">{event.implication}</span>}
                      </span>
                      <ArrowUpRight className="mt-0.5 h-3 w-3 shrink-0 text-[#657A89] group-hover:text-[#D6B36C]" />
                    </Link>
                  ))}
                </div>

                <div className="border-t border-[#2B3A47] px-4 py-3">
                  <p className="mb-2 text-[8px] font-black uppercase tracking-[0.15em] text-[#718392]">Competitors active here</p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeRegion.competitors.map((competitor) => (
                      <Link
                        key={competitor.slug}
                        href={"/competitors/" + competitor.slug + "?pillar=geography"}
                        className="rounded-md border border-[#3A4B59] bg-[#172530] px-2 py-1 text-[8px] font-bold text-[#C1CDD5] hover:border-[#D6B36C]/60 hover:text-white"
                      >
                        {competitor.name}
                      </Link>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <Globe2 className="mb-3 h-8 w-8 text-[#526574]" />
                <p className="text-[12px] font-bold text-[#E5ECF1]">No regional signals</p>
                <p className="mt-1 text-[9px] leading-relaxed text-[#7E909E]">Adjust the dashboard filters to see expansion intelligence here.</p>
              </div>
            )}
          </aside>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[#273743] pt-3">
          <span className="mr-1 text-[8px] font-black uppercase tracking-[0.16em] text-[#718391]">Select region</span>
          {regions.map((region) => {
            const isActive = activeRegion?.name === region.name;
            const isPinned = selectedRegion === region.name;
            return (
              <button
                key={region.name}
                type="button"
                onMouseEnter={() => setHoveredRegion(region.name)}
                onMouseLeave={() => setHoveredRegion(null)}
                onFocus={() => setHoveredRegion(region.name)}
                onBlur={() => setHoveredRegion(null)}
                onClick={() => selectRegion(region.name)}
                aria-pressed={isPinned}
                className={"inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-[8px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6B36C] " +
                  (isActive
                    ? "border-[#D6B36C]/70 bg-[#D6B36C]/10 text-[#E5D2A6]"
                    : "border-[#354653] bg-[#101A24] text-[#9EADB8] hover:border-[#607483] hover:text-[#E3EAF0]")}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: region.color }} />
                {region.name}
                <span className="tabular-nums text-[#6F8291]">{region.events.length}</span>
              </button>
            );
          })}
          {selectedRegion && (
            <span className="ml-auto text-[8px] font-bold uppercase tracking-[0.12em] text-[#D6B36C]">Pinned · {selectedRegion}</span>
          )}
        </div>
      </div>
    </CollapsibleSection>
  );
}
