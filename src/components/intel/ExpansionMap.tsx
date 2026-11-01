"use client";

import { useMemo, useState } from "react";
import { ComposableMap, Geographies, Geography, Marker } from "react-simple-maps";
import { ExpansionEvent } from "@/data/mockExpansion";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const geoUrl = "https://unpkg.com/world-atlas@2.0.2/countries-110m.json";

const TYPE_COLORS: Record<string, string> = {
  facility: "#A05AFF",
  office: "#1BCFB4",
  "market-entry": "#FE9496",
  "service-expansion": "#4BCBEB",
  acquisition: "#9E58FF",
  hiring: "#1BCFB4",
  contract: "#FE9496",
};

export default function ExpansionMap({
  events,
  selectedRegion,
}: {
  events: ExpansionEvent[];
  selectedRegion: string | null;
}) {
  const [activeEvent, setActiveEvent] = useState<ExpansionEvent | null>(null);

  // When selectedRegion changes, clear active event if it's outside the region
  useMemo(() => {
    if (selectedRegion && activeEvent && activeEvent.geography.region !== selectedRegion) {
      setActiveEvent(null);
    }
  }, [selectedRegion, activeEvent]);

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden relative flex flex-col h-full min-h-[400px]">
      <div className="absolute top-4 left-4 z-10">
        <h3 className="text-[11px] font-black text-gray-500 uppercase tracking-widest bg-white/80 backdrop-blur px-2 py-1 rounded">
          Geographic Footprint
        </h3>
      </div>

      <div className="flex-1 bg-gray-50/20 relative">
        <ComposableMap
          projection="geoMercator"
          projectionConfig={{ scale: 110, center: [0, 20] }}
          className="w-full h-full object-cover"
        >
          <Geographies geography={geoUrl}>
            {({ geographies }) =>
              geographies.map((geo) => (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  fill="#F3F4F6"
                  stroke="#E5E7EB"
                  strokeWidth={0.5}
                  className="outline-none"
                />
              ))
            }
          </Geographies>

          {events.map((event) => {
            const isMuted = selectedRegion && event.geography.region !== selectedRegion;
            const isSelected = activeEvent?.id === event.id;
            const color = TYPE_COLORS[event.type] || "#A05AFF";

            return (
              <Marker
                key={event.id}
                coordinates={[event.geography.longitude, event.geography.latitude]}
                onClick={() => setActiveEvent(isSelected ? null : event)}
                onMouseEnter={() => !activeEvent && setActiveEvent(event)}
                onMouseLeave={() => !activeEvent && setActiveEvent(null)}
              >
                <circle
                  r={isSelected ? 6 : 4}
                  fill={color}
                  stroke="#FFFFFF"
                  strokeWidth={isSelected ? 2 : 1.5}
                  className={cn(
                    "cursor-pointer transition-all duration-300 outline-none",
                    isMuted ? "opacity-20" : "opacity-100 hover:opacity-80"
                  )}
                />
                {!isMuted && (
                  <text
                    textAnchor="middle"
                    y={-12}
                    className={cn(
                      "text-[9px] font-bold fill-gray-600 transition-opacity duration-200 select-none pointer-events-none",
                      isSelected ? "opacity-100" : "opacity-0"
                    )}
                  >
                    {event.companyName}
                  </text>
                )}
              </Marker>
            );
          })}
        </ComposableMap>

        {/* Floating Detail Panel */}
        <AnimatePresence>
          {activeEvent && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:bottom-4 sm:w-[320px] bg-white rounded-lg shadow-xl border border-gray-100 p-4 z-20 pointer-events-auto"
            >
              <div className="flex items-center justify-between gap-4 mb-2">
                <div className="flex flex-col min-w-0">
                  <span className="text-[13px] font-extrabold text-gray-900 truncate">
                    {activeEvent.companyName}
                  </span>
                  <span className="text-[10px] font-bold text-gray-400">
                    {activeEvent.geography.country} · {activeEvent.date}
                  </span>
                </div>
                <span
                  className="px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest whitespace-nowrap"
                  style={{
                    backgroundColor: `${TYPE_COLORS[activeEvent.type]}1A`,
                    color: TYPE_COLORS[activeEvent.type],
                  }}
                >
                  {activeEvent.type.replace("-", " ")}
                </span>
              </div>

              <h4 className="text-[13px] font-bold text-gray-800 leading-tight mb-2">
                {activeEvent.title}
              </h4>
              
              {activeEvent.implication && (
                <div className="mb-4">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">
                    Why it matters
                  </span>
                  <p className="text-[12px] font-medium text-gray-600 leading-relaxed">
                    {activeEvent.implication}
                  </p>
                </div>
              )}

              <Link
                href={`/competitors/${activeEvent.companySlug}?pillar=${activeEvent.pillar}`}
                className="flex items-center justify-between w-full px-3 py-2 bg-gray-50 hover:bg-gray-100 transition-colors rounded-md border border-gray-200/60 group"
              >
                <span className="text-[11px] font-bold text-gray-600 group-hover:text-gray-900">
                  Open {activeEvent.companyName} Intelligence
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-gray-600" />
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
