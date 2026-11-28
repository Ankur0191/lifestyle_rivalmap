"use client";

import { useEffect, useMemo, useState } from "react";
import { ComposableMap, Geographies, Geography, Graticule, Marker, Sphere } from "react-simple-maps";
import { Minus, Pause, Play, Plus, RotateCcw } from "lucide-react";
import type { ExpansionEvent } from "@/data/mockExpansion";

const geoUrl = "https://unpkg.com/world-atlas@2.0.2/countries-110m.json";

export type ExpansionRegion = {
  name: string;
  color: string;
  coordinates: [number, number];
  events: ExpansionEvent[];
  competitors: Array<{ slug: string; name: string }>;
  summary: string;
};

const TYPE_COLORS: Record<string, string> = {
  facility: "#58C5D2",
  office: "#7EA5D8",
  "market-entry": "#E5AC59",
  "service-expansion": "#9B8BD8",
  acquisition: "#D98C7C",
  hiring: "#75AC8C",
  contract: "#C8B36D",
};

type EventCluster = {
  id: string;
  region: string;
  coordinates: [number, number];
  events: ExpansionEvent[];
  color: string;
};

export default function ExpansionMap({
  events,
  regions,
  activeRegion,
  onHoverRegion,
  onSelectRegion,
}: {
  events: ExpansionEvent[];
  regions: ExpansionRegion[];
  activeRegion: string | null;
  onHoverRegion: (region: string | null) => void;
  onSelectRegion: (region: string) => void;
}) {
  const [globeRotation, setGlobeRotation] = useState(15);
  const [rotationEnabled, setRotationEnabled] = useState(true);
  const [isMapHovered, setIsMapHovered] = useState(false);
  const [scale, setScale] = useState(258);

  const clusters = useMemo<EventCluster[]>(() => {
    const grouped = new Map<string, ExpansionEvent[]>();

    events.forEach((event) => {
      const key = [
        event.geography.region,
        event.geography.latitude.toFixed(2),
        event.geography.longitude.toFixed(2),
      ].join(":");
      const current = grouped.get(key) ?? [];
      current.push(event);
      grouped.set(key, current);
    });

    return Array.from(grouped.entries()).map(([id, items]) => {
      const ordered = [...items].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      const latest = ordered[0];
      return {
        id,
        region: latest.geography.region,
        coordinates: [latest.geography.longitude, latest.geography.latitude],
        events: ordered,
        color: TYPE_COLORS[latest.type] ?? "#A6B3C0",
      };
    });
  }, [events]);

  // The globe turns slowly enough to feel alive without competing with the data.
  // It pauses while the user inspects the map or uses keyboard focus.
  useEffect(() => {
    if (!rotationEnabled || isMapHovered) return;

    const timer = window.setInterval(() => {
      setGlobeRotation((current) => (current + 0.08) % 360);
    }, 80);

    return () => window.clearInterval(timer);
  }, [rotationEnabled, isMapHovered]);

  const resetView = () => {
    setGlobeRotation(15);
    setScale(258);
  };

  return (
    <section className="relative flex min-h-[470px] flex-col overflow-hidden rounded-xl border border-[#314150] bg-[#0A121B] shadow-[0_12px_30px_rgba(0,0,0,0.22)] xl:min-h-[510px]">
      <div className="flex items-center justify-between gap-3 border-b border-[#263542] bg-[#101B26] px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-black uppercase tracking-[0.19em] text-[#D6B36C]">Geo / 05</span>
            <span className="h-1 w-1 rounded-full bg-[#647584]" />
            <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[#8FA0AF]">Global footprint</span>
          </div>
          <h3 className="mt-1 text-[13px] font-bold tracking-[0.01em] text-[#E8EEF3]">Expansion activity by location</h3>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="hidden rounded-md border border-[#314150] bg-[#0B151F] px-2 py-1.5 text-[9px] font-semibold tabular-nums text-[#A7B5C1] sm:inline-flex">
            {clusters.length} LOCATIONS · {regions.length} REGIONS
          </span>
          <button
            type="button"
            onClick={() => setRotationEnabled((current) => !current)}
            aria-pressed={rotationEnabled}
            aria-label={rotationEnabled ? "Pause globe rotation" : "Resume globe rotation"}
            title={rotationEnabled ? "Pause rotation" : "Resume rotation"}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#354653] bg-[#15222E] px-2.5 text-[9px] font-bold text-[#D5DEE6] transition-colors hover:border-[#D6B36C]/60 hover:bg-[#1C2B37]"
          >
            {rotationEnabled ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span className="hidden sm:inline">{rotationEnabled ? "Pause" : "Rotate"}</span>
          </button>
          <div className="hidden h-5 w-px bg-[#314150] sm:block" />
          <button
            type="button"
            onClick={() => setScale((current) => Math.min(340, current + 18))}
            aria-label="Zoom in"
            title="Zoom in"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#354653] bg-[#15222E] text-[#C4CFD8] hover:bg-[#1C2B37]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setScale((current) => Math.max(210, current - 18))}
            aria-label="Zoom out"
            title="Zoom out"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#354653] bg-[#15222E] text-[#C4CFD8] hover:bg-[#1C2B37]"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Reset globe view"
            title="Reset view"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#354653] bg-[#15222E] text-[#C4CFD8] hover:bg-[#1C2B37]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div
        className="relative flex min-h-[340px] flex-1 items-center justify-center overflow-hidden px-2 py-2 sm:min-h-[390px] sm:px-4"
        onMouseEnter={() => setIsMapHovered(true)}
        onMouseLeave={() => {
          setIsMapHovered(false);
          onHoverRegion(null);
        }}
        onFocusCapture={() => setIsMapHovered(true)}
        onBlurCapture={() => setIsMapHovered(false)}
      >
        <div className="pointer-events-none absolute inset-x-[8%] top-[8%] h-[80%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(85,112,132,0.12),transparent_68%)]" />
        <div className="pointer-events-none absolute left-4 top-4 z-20 flex flex-col gap-1 text-[8px] font-bold uppercase tracking-[0.15em] text-[#647787]">
          <span>World view</span>
          <span className="font-medium tracking-[0.08em] text-[#536574]">Interactive projection</span>
        </div>

        <ComposableMap
          width={860}
          height={570}
          projection="geoOrthographic"
          projectionConfig={{ rotate: [globeRotation, -8, 0], scale }}
          className="relative z-10 h-auto max-h-[460px] w-full overflow-visible"
        >
          <Sphere id="competitive-expansion-globe" fill="#111D28" stroke="#536675" strokeWidth={0.8} />
          <Graticule stroke="#293B49" strokeWidth={0.42} />
          <Geographies geography={geoUrl}>
            {({ geographies }) =>
              geographies.map((geo) => (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  fill={activeRegion ? "#263846" : "#223341"}
                  stroke="#435666"
                  strokeWidth={0.48}
                  style={{
                    default: { outline: "none", transition: "fill 160ms ease" },
                    hover: { outline: "none", fill: "#344B5B" },
                    pressed: { outline: "none", fill: "#344B5B" },
                  }}
                />
              ))
            }
          </Geographies>

          {clusters.map((cluster) => {
            const isActive = activeRegion === cluster.region;
            const count = cluster.events.length;
            return (
              <Marker
                key={cluster.id}
                coordinates={cluster.coordinates}
                onMouseEnter={() => onHoverRegion(cluster.region)}
                onFocus={() => onHoverRegion(cluster.region)}
                onClick={() => onSelectRegion(cluster.region)}
              >
                <g
                  role="button"
                  tabIndex={0}
                  aria-label={
                    "Open " + cluster.region + ": " + count +
                    (count === 1 ? " expansion signal" : " expansion signals")
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelectRegion(cluster.region);
                    }
                  }}
                  className="cursor-pointer outline-none"
                >
                  {isActive && (
                    <circle r={17} fill={cluster.color} opacity={0.12} />
                  )}
                  <circle
                    r={isActive ? 8 : 6.3}
                    fill="#0B151F"
                    stroke={cluster.color}
                    strokeWidth={isActive ? 2.1 : 1.55}
                  />
                  <circle r={2.2} fill={cluster.color} />
                  {count > 1 && (
                    <g transform="translate(9 -18)">
                      <rect width="17" height="14" rx="3" fill="#172632" stroke={cluster.color} strokeWidth="0.8" />
                      <text x="8.5" y="9.8" textAnchor="middle" fill="#F1F5F8" fontSize="8" fontWeight="700">
                        {count}
                      </text>
                    </g>
                  )}
                  {isActive && (
                    <g transform="translate(12 11)">
                      <rect width={Math.max(112, cluster.region.length * 6.4 + 54)} height="29" rx="3" fill="#111F2A" stroke="#718695" strokeWidth="0.85" />
                      <text x="8" y="11.5" fill="#E7EEF3" fontSize="9" fontWeight="700">
                        {cluster.region}
                      </text>
                      <text x="8" y="22" fill="#9EAFBC" fontSize="7.5">
                        {count} {count === 1 ? "signal" : "signals"} · click to inspect
                      </text>
                    </g>
                  )}
                </g>
              </Marker>
            );
          })}
        </ComposableMap>

        <div className="pointer-events-none absolute bottom-3 left-4 z-20 text-[8px] font-semibold uppercase tracking-[0.13em] text-[#607483]">
          Drag-free view · Hover a location to inspect · Select to pin
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[#263542] bg-[#101B26] px-4 py-2.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {Object.entries(TYPE_COLORS)
            .filter(([type]) => events.some((event) => event.type === type))
            .map(([type, color]) => (
              <span key={type} className="inline-flex items-center gap-1.5 text-[8px] font-semibold capitalize text-[#9AAAB6]">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
                {type.replace(/-/g, " ")}
              </span>
            ))}
        </div>
        <span className="text-[8px] font-bold uppercase tracking-[0.14em] text-[#687B8A]">
          {rotationEnabled && !isMapHovered ? "Auto rotation · 0.8°/sec" : "Rotation paused"}
        </span>
      </div>
    </section>
  );
}
