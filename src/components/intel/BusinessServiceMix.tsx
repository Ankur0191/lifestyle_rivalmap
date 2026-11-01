"use client";

import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import { FilterState } from "@/lib/types";
import { MOCK_SERVICE_MIX, SERVICE_AREAS, SERVICE_AREA_LABELS, SERVICE_AREA_SHORT_LABELS, ServiceArea } from "@/data/mockServiceMix";
import { MOCK_COMPETITORS } from "@/data/mockCompetitors";
import { CollapsibleSection } from "@/components/ui/CollapsibleSection";
import Link from "next/link";
import { CheckCircle2, Hexagon, BarChart3, Database } from "lucide-react";

type PresenceConfig = { label: string; count: number; opacity: string };
const PRESENCE_MAP: Record<string, PresenceConfig> = {
  strong: { label: "Strong", count: 3, opacity: "opacity-100" },
  established: { label: "Established", count: 2, opacity: "opacity-75" },
  limited: { label: "Limited", count: 1, opacity: "opacity-40" },
  none: { label: "None", count: 0, opacity: "opacity-20" },
};

function DotIndicator({ count, activeColorClass = "bg-[#A05AFF]" }: { count: number; activeColorClass?: string }) {
  if (count === 0) return <span className="text-gray-300 font-bold text-[14px] leading-none">—</span>;
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3].map(i => (
        <div 
          key={i} 
          className={cn("w-1.5 h-1.5 rounded-full transition-colors", i <= count ? activeColorClass : "bg-transparent")} 
        />
      ))}
    </div>
  );
}

export default function BusinessServiceMix({
  filters,
  isCollapsed,
  onToggle,
}: {
  filters: FilterState;
  isCollapsed: boolean;
  onToggle: () => void;
}) {
  const [selectedService, setSelectedService] = useState<ServiceArea | "all">("all");

  // Determine active global business line if it matches our 7 categories
  const activeGlobalService = useMemo(() => {
    if (filters.businessLine.length === 1) {
      const selected = filters.businessLine[0].toLowerCase();
      const match = SERVICE_AREAS.find((area) =>
        area === selected || SERVICE_AREA_LABELS[area].toLowerCase() === selected
      );
      if (match) return match;
    }
    return null;
  }, [filters.businessLine]);

  const effectiveServiceFilter = activeGlobalService || selectedService;

  // Derive visible companies based on global competitor filter
  const visibleCompetitors = useMemo(() => {
    let list = MOCK_COMPETITORS.filter(c => MOCK_SERVICE_MIX.some(s => s.companySlug === c.slug));
    if (filters.competitor.length > 0) {
      list = list.filter(c => filters.competitor.includes(c.name));
    }
    return list;
  }, [filters.competitor]);

  const companySlugs = visibleCompetitors.map(c => c.slug);

  // Derive active companies for summary
  const summary = useMemo(() => {
    const strongestLuxury = MOCK_SERVICE_MIX
      .filter(s => s.serviceArea === "luxury" && s.presence === "strong")
      .map(s => visibleCompetitors.find(c => c.slug === s.companySlug)?.name)
      .filter(Boolean)
      .slice(0, 3)
      .join(" · ");

    const strongDigital = MOCK_SERVICE_MIX
      .filter(s => s.serviceArea === "digital" && (s.presence === "strong" || s.presence === "established"))
      .sort((a, b) => (a.presence === "strong" ? -1 : 1))
      .map(s => visibleCompetitors.find(c => c.slug === s.companySlug)?.name)
      .filter(Boolean)
      .slice(0, 3)
      .join(" · ");

    // Broadest coverage: count of strong/established
    const coverage = visibleCompetitors.map(c => {
      const count = MOCK_SERVICE_MIX.filter(s => s.companySlug === c.slug && (s.presence === "strong" || s.presence === "established")).length;
      return { name: c.name, count };
    }).sort((a, b) => b.count - a.count);

    return {
      broadest: coverage.slice(0, 3).map(c => c.name).join(" · "),
      luxury: strongestLuxury,
      digital: strongDigital
    };
  }, [visibleCompetitors]);

  return (
    <CollapsibleSection
      id="service-mix"
      title="Business & Service Mix"
      subtitle="Compare service-line positioning across concierge specialists, loyalty platforms and adjacent premium-benefit ecosystems."
      isOpen={!isCollapsed}
      onToggle={onToggle}
      headerRight={
        <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-black text-[#1BCFB4] uppercase tracking-widest bg-[#1BCFB4]/10 px-2.5 py-1 rounded-full">
          <span>{visibleCompetitors.length} Companies</span>
          <span className="w-1 h-1 bg-[#1BCFB4] rounded-full mx-0.5" />
          <span>7 Service Lines</span>
        </div>
      }
      themeClass="bg-[#1BCFB4]/[0.02] border-[#1BCFB4]/20"
    >
      <div className="flex flex-col gap-5">
        
        {/* Local Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-hide">
          <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mr-2 shrink-0">Focus Area</span>
          <button
            onClick={() => setSelectedService("all")}
            className={cn(
              "px-3 py-1.5 rounded-md text-[11px] font-bold capitalize transition-colors shrink-0",
              effectiveServiceFilter === "all" ? "bg-[#1BCFB4]/15 text-[#1BCFB4]" : "text-gray-500 hover:bg-gray-100 hover:text-gray-700"
            )}
          >
            All Areas
          </button>
          {SERVICE_AREAS.map(area => (
            <button
              key={area}
              onClick={() => setSelectedService(area)}
              className={cn(
                "px-3 py-1.5 rounded-md text-[11px] font-bold capitalize transition-colors shrink-0",
                effectiveServiceFilter === area ? "bg-[#1BCFB4]/15 text-[#1BCFB4]" : "text-gray-500 hover:bg-gray-100 hover:text-gray-700"
              )}
            >
              {SERVICE_AREA_SHORT_LABELS[area]}
            </button>
          ))}
        </div>

        {/* Matrix Container */}
        <div className="bg-white border border-[#1BCFB4]/20 rounded-xl shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b-2 border-gray-100 bg-gray-50/50">
                <th className="py-3 px-5 text-[10px] font-black text-gray-500 uppercase tracking-widest sticky left-0 bg-gray-50/95 backdrop-blur z-20 border-r border-gray-100 min-w-[160px]">
                  Company
                </th>
                {SERVICE_AREAS.map(area => {
                  const isFocused = effectiveServiceFilter === area;
                  const isMuted = effectiveServiceFilter !== "all" && !isFocused;
                  return (
                    <th 
                      key={area} 
                      className={cn(
                        "py-3 px-4 text-[10px] font-black uppercase tracking-widest text-center transition-opacity duration-300",
                        isFocused ? "text-[#1BCFB4]" : "text-gray-400",
                        isMuted && "opacity-40"
                      )}
                    >
                      <span title={SERVICE_AREA_LABELS[area]}>{SERVICE_AREA_SHORT_LABELS[area]}</span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {visibleCompetitors.map((competitor, rowIdx) => {
                const isEven = rowIdx % 2 === 0;
                const isPrimary = competitor.isPrimary;

                return (
                  <tr 
                    key={competitor.slug} 
                    className={cn(
                      "border-b border-gray-100 transition-colors group/row",
                      isEven ? "bg-white" : "bg-gray-50/30",
                      isPrimary && "!bg-[#A05AFF]/[0.02]"
                    )}
                  >
                    {/* Sticky Company Column */}
                    <td className={cn(
                      "py-3 px-5 sticky left-0 z-10 border-r border-gray-100 transition-colors flex items-center justify-between",
                      isEven ? "bg-white group-hover/row:bg-gray-50/80" : "bg-gray-50/90 group-hover/row:bg-gray-100",
                      isPrimary && "!bg-[#FAFAFF]"
                    )}>
                      <span className={cn(
                        "text-[12px] font-extrabold tracking-tight",
                        isPrimary ? "text-[#A05AFF]" : "text-gray-900"
                      )}>
                        {competitor.name}
                      </span>
                      {isPrimary && (
                        <span className="text-[9px] font-black text-[#A05AFF] bg-[#A05AFF]/10 px-1.5 py-0.5 rounded ml-2">
                          PRIMARY
                        </span>
                      )}
                    </td>

                    {/* Service Cells */}
                    {SERVICE_AREAS.map(area => {
                      const cellData = MOCK_SERVICE_MIX.find(s => s.companySlug === competitor.slug && s.serviceArea === area);
                      const presence = cellData?.presence || "none";
                      const pConfig = PRESENCE_MAP[presence];
                      
                      const isFocused = effectiveServiceFilter === area;
                      const isMuted = effectiveServiceFilter !== "all" && !isFocused;
                      
                      const activeColor = isPrimary ? "bg-[#A05AFF]" : (presence === "strong" ? "bg-gray-800" : "bg-gray-400");

                      return (
                        <td 
                          key={area} 
                          className={cn(
                            "py-3 px-4 text-center relative group/cell transition-all duration-300",
                            isMuted ? "opacity-30" : "opacity-100",
                            "hover:bg-[#1BCFB4]/5"
                          )}
                        >
                          {cellData ? (
                            <Link
                              href={`/competitors/${competitor.slug}?pillar=${cellData.relatedPillar}`}
                              className="w-full h-full flex items-center justify-center p-2 outline-none focus:ring-2 ring-[#1BCFB4]/50 rounded"
                            >
                              <DotIndicator count={pConfig.count} activeColorClass={activeColor} />
                            </Link>
                          ) : (
                            <div className="flex items-center justify-center p-2"><DotIndicator count={0} /></div>
                          )}

                          {/* Hover Tooltip */}
                          {cellData && presence !== "none" && (
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-[220px] bg-white border border-gray-200 rounded-lg shadow-xl opacity-0 invisible group-hover/cell:opacity-100 group-hover/cell:visible transition-all duration-200 z-50 pointer-events-none p-3 text-left">
                              <div className="flex items-center gap-1.5 mb-2">
                                <span className="text-[12px] font-extrabold text-gray-900">{competitor.name}</span>
                                <span className="text-[10px] font-black text-gray-400 capitalize">· {SERVICE_AREA_LABELS[area]}</span>
                              </div>
                              <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1.5">Capabilities</div>
                              <ul className="flex flex-col gap-1 mb-2">
                                {cellData.capabilities && cellData.capabilities.length > 0 ? (
                                  cellData.capabilities.map((cap, i) => (
                                    <li key={i} className="text-[12px] font-medium text-gray-700 flex items-start gap-1.5">
                                      <CheckCircle2 className="w-3.5 h-3.5 text-[#1BCFB4] shrink-0 mt-0.5" />
                                      <span className="leading-tight">{cap}</span>
                                    </li>
                                  ))
                                ) : (
                                  <li className="text-[12px] font-medium text-gray-400 italic">Presence documented</li>
                                )}
                              </ul>
                              <div className="text-[10px] font-bold text-gray-400 pt-2 border-t border-gray-100">
                                {cellData.sourcesCount} Verified Source{cellData.sourcesCount !== 1 ? 's' : ''}
                              </div>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-[#1BCFB4]/10 flex items-center justify-center shrink-0">
              <Hexagon className="w-4 h-4 text-[#1BCFB4]" />
            </div>
            <div>
              <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Broadest Coverage</div>
              <div className="text-[12px] font-extrabold text-gray-800">{summary.broadest || "—"}</div>
            </div>
          </div>
          <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-[#A05AFF]/10 flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4 text-[#A05AFF]" />
            </div>
            <div>
              <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Strongest Concierge Offering</div>
              <div className="text-[12px] font-extrabold text-gray-800">{summary.luxury || "—"}</div>
            </div>
          </div>
          <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-[#4BCBEB]/10 flex items-center justify-center shrink-0">
              <Database className="w-4 h-4 text-[#4BCBEB]" />
            </div>
            <div>
              <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-0.5">Digital Service Positioning</div>
              <div className="text-[12px] font-extrabold text-gray-800">{summary.digital || "—"}</div>
            </div>
          </div>
        </div>

      </div>
    </CollapsibleSection>
  );
}
