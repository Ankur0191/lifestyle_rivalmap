"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { ExpansionEvent } from "@/data/mockExpansion";
import { ChevronRight } from "lucide-react";

type RegionStats = {
  region: string;
  competitorsActive: Set<string>;
  signals: number;
  latestActivity: ExpansionEvent | null;
};

export default function RegionalActivity({
  events,
  selectedRegion,
  onSelectRegion,
}: {
  events: ExpansionEvent[];
  selectedRegion: string | null;
  onSelectRegion: (region: string | null) => void;
}) {
  const regions = useMemo(() => {
    const map = new Map<string, RegionStats>();

    // Sort events so we can just grab the first one for "latest"
    const sorted = [...events].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    sorted.forEach((event) => {
      const r = event.geography.region;
      if (!map.has(r)) {
        map.set(r, {
          region: r,
          competitorsActive: new Set([event.companySlug]),
          signals: 1,
          latestActivity: event,
        });
      } else {
        const stats = map.get(r)!;
        stats.competitorsActive.add(event.companySlug);
        stats.signals += 1;
      }
    });

    return Array.from(map.values()).sort((a, b) => b.signals - a.signals);
  }, [events]);

  if (regions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-6 bg-white border border-gray-200 rounded-xl shadow-sm">
        <p className="text-[13px] font-medium text-gray-400">No regional activity matches current filters.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-full">
      <div className="px-5 py-3.5 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between shrink-0">
        <h3 className="text-[11px] font-black text-gray-500 uppercase tracking-widest">Regional Activity</h3>
        {selectedRegion && (
          <button 
            onClick={() => onSelectRegion(null)}
            className="text-[10px] font-bold text-[#1BCFB4] hover:text-[#1BCFB4]/80 transition-colors uppercase tracking-widest"
          >
            Clear Filter
          </button>
        )}
      </div>
      
      <div className="flex-1 overflow-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="py-2.5 px-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">Region</th>
              <th className="py-2.5 px-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Competitors</th>
              <th className="py-2.5 px-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Signals</th>
              <th className="py-2.5 px-5 text-[10px] font-black text-gray-400 uppercase tracking-widest hidden sm:table-cell">Latest Activity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {regions.map((r, i) => {
              const isSelected = selectedRegion === r.region;
              const isEven = i % 2 === 0;

              return (
                <tr 
                  key={r.region} 
                  onClick={() => onSelectRegion(isSelected ? null : r.region)}
                  className={cn(
                    "cursor-pointer transition-colors group",
                    isSelected ? "bg-[#1BCFB4]/[0.05]" : (isEven ? "bg-white hover:bg-gray-50/70" : "bg-gray-50/30 hover:bg-gray-50")
                  )}
                >
                  <td className="py-3 px-5 text-[13px] font-extrabold text-gray-900 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className={cn(isSelected ? "text-[#1BCFB4]" : "group-hover:text-[#1BCFB4] transition-colors")}>
                        {r.region}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-[13px] font-bold text-gray-600 text-right tabular-nums">
                    {r.competitorsActive.size}
                  </td>
                  <td className="py-3 px-4 text-[13px] font-black text-gray-900 text-right tabular-nums">
                    {r.signals}
                  </td>
                  <td className="py-3 px-5 text-[12px] font-semibold text-gray-500 hidden sm:table-cell max-w-[200px] truncate">
                    {r.latestActivity ? (
                      <span className="truncate block">
                        <span className="text-gray-900">{r.latestActivity.companyName}</span>{" "}
                        <span className="text-gray-400 font-medium">{r.latestActivity.title.toLowerCase()}</span>
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
