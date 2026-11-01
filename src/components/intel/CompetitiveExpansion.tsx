"use client";

import { useMemo, useState } from "react";
import { FilterState } from "@/lib/types";
import { MOCK_EXPANSION_EVENTS, ExpansionEvent } from "@/data/mockExpansion";
import { MOCK_COMPETITORS } from "@/data/mockCompetitors";
import { CollapsibleSection } from "@/components/ui/CollapsibleSection";
import ExpansionMap from "./ExpansionMap";
import RegionalActivity from "./RegionalActivity";
import { cn } from "@/lib/utils";
import { MapPin } from "lucide-react";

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

  // Filter events based on global filters + local region selection
  const filteredEvents = useMemo(() => {
    return MOCK_EXPANSION_EVENTS.filter((event) => {
      if (filters.competitor.length > 0 && !filters.competitor.includes(event.companyName)) return false;
      
      // The global signal filter uses different names than expansion type, 
      // but if the user explicitly clicked "Expansion" globally we show everything here, 
      // otherwise we could filter. For now, since this is the Expansion section, 
      // we assume all these events are relevant unless we want to map them specifically.
      // E.g., if global signal filter includes "M&A", maybe we only show acquisitions.
      if (filters.signal.length > 0) {
        const wantsMA = filters.signal.includes("M&A");
        const wantsHiring = filters.signal.includes("Hiring");
        const wantsContract = filters.signal.includes("Contract");
        const wantsExpansion = filters.signal.includes("Expansion");
        
        // If they filtered by something else entirely (like "Pricing"), this section might be empty.
        // We do a simple permissive mapping here.
        const matchesType = 
          (wantsMA && event.type === "acquisition") ||
          (wantsHiring && event.type === "hiring") ||
          (wantsContract && event.type === "contract") ||
          (wantsExpansion && ["facility", "office", "market-entry", "service-expansion"].includes(event.type));
        
        // Only enforce if the global filter has ANY of our mapped types.
        if ((wantsMA || wantsHiring || wantsContract || wantsExpansion) && !matchesType) {
          return false;
        }
      }

      if (filters.businessLine.length > 0 && event.businessLine && !filters.businessLine.includes(event.businessLine)) return false;
      
      // Note: time filter could be applied here by parsing event.date vs filters.time.
      // Assuming mock data is recent enough for demo.

      return true;
    });
  }, [filters]);

  // Derived list that also applies the local region click
  const displayEvents = useMemo(() => {
    if (!selectedRegion) return filteredEvents;
    return filteredEvents.filter(e => e.geography.region === selectedRegion);
  }, [filteredEvents, selectedRegion]);

  const activeCompetitorCount = new Set(filteredEvents.map(e => e.companySlug)).size;

  return (
    <CollapsibleSection
      id="expansion"
      title="Competitive Expansion"
      subtitle="Where competitors are building presence and increasing activity."
      isOpen={!isCollapsed}
      onToggle={onToggle}
      headerRight={
        <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-black text-[#4BCBEB] uppercase tracking-widest bg-[#4BCBEB]/10 px-2.5 py-1 rounded-full">
          <span>Global</span>
          <span className="w-1 h-1 bg-[#4BCBEB] rounded-full mx-0.5" />
          <span>{filters.time}</span>
        </div>
      }
      themeClass="bg-[#4BCBEB]/[0.02] border-[#4BCBEB]/20"
    >
      <div className="flex flex-col gap-4">
        
        {/* Executive Summary Strip */}
        <div className="flex flex-wrap items-center gap-4 bg-white border border-gray-200 rounded-lg px-5 py-3 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-[#A05AFF]" />
            <span className="text-[12px] font-bold text-gray-700">
              <strong className="text-gray-900">{activeCompetitorCount}</strong> competitors expanding
            </span>
          </div>
          <div className="w-px h-4 bg-gray-200 hidden sm:block" />
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-[#1BCFB4]" />
            <span className="text-[12px] font-bold text-gray-700">
              <strong className="text-gray-900">{filteredEvents.filter(e => e.geography.region === "Europe").length}</strong> signals in Europe
            </span>
          </div>
          <div className="w-px h-4 bg-gray-200 hidden sm:block" />
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-[#FE9496]" />
            <span className="text-[12px] font-bold text-gray-700">
              <strong className="text-gray-900">{filteredEvents.filter(e => e.geography.region === "APAC").length}</strong> signals in APAC
            </span>
          </div>
        </div>

        {/* Map & Regional Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">
          <ExpansionMap events={filteredEvents} selectedRegion={selectedRegion} />
          <RegionalActivity 
            events={filteredEvents} 
            selectedRegion={selectedRegion} 
            onSelectRegion={setSelectedRegion} 
          />
        </div>

        {/* Event Table */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden mt-2">
          <div className="px-5 py-3 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
            <h4 className="text-[11px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              Recent Expansion Events
            </h4>
            <span className="text-[10px] font-bold text-gray-400">
              {displayEvents.length} Event{displayEvents.length !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="py-2.5 px-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">Competitor</th>
                  <th className="py-2.5 px-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Geography</th>
                  <th className="py-2.5 px-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Activity</th>
                  <th className="py-2.5 px-4 text-[10px] font-black text-gray-400 uppercase tracking-widest hidden sm:table-cell">Business Area</th>
                  <th className="py-2.5 px-5 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {displayEvents.map((event, i) => (
                  <tr key={event.id} className={cn("transition-colors hover:bg-gray-50/70", i % 2 === 1 && "bg-gray-50/30")}>
                    <td className="py-3 px-5 text-[12px] font-extrabold text-gray-900 whitespace-nowrap">
                      {event.companyName}
                    </td>
                    <td className="py-3 px-4 text-[12px] font-semibold text-gray-600">
                      {event.geography.country}
                    </td>
                    <td className="py-3 px-4 text-[12px] font-semibold text-gray-700">
                      {event.title}
                    </td>
                    <td className="py-3 px-4 text-[12px] font-medium text-gray-500 hidden sm:table-cell">
                      {event.businessLine || "—"}
                    </td>
                    <td className="py-3 px-5 text-[11px] font-bold text-gray-400 text-right whitespace-nowrap">
                      {event.date}
                    </td>
                  </tr>
                ))}
                {displayEvents.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-[12px] font-medium text-gray-400">
                      No expansion events found for current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </CollapsibleSection>
  );
}
