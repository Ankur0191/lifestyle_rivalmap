"use client";

import { useMemo, useRef, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Building2, ChevronRight, ExternalLink, Globe2, Layers3, X } from "lucide-react";
import CompanyLogo from "@/components/ui/CompanyLogo";
import type { IntelligenceSignal } from "@/lib/types";
import { normalizeSignalType, parseSignalDate } from "@/lib/intelligence/normalization";

export type PulseCompetitor = {
  id: string;
  slug: string;
  name: string;
  domain?: string | null;
  logoUrl?: string | null;
  description?: string | null;
  revenue?: string | null;
  employees?: string | null;
  growth?: string | null;
  coreBusiness?: string[];
  keyMarkets?: string[];
  isPrimary: boolean;
  isTracked: boolean;
};

const SIGNAL_CATEGORIES = [
  { key: "Expansion", color: "#A78BFA" },
  { key: "M&A", color: "#FB8299" },
  { key: "Financial", color: "#45C9EC" },
  { key: "Leadership", color: "#F4B34F" },
  { key: "Sustainability", color: "#2DD4BF" },
  { key: "Partnership", color: "#C084FC" },
  { key: "Regulation", color: "#67D3E8" },
  { key: "Product", color: "#FDA4AF" },
  { key: "Hiring", color: "#34D399" },
  { key: "Contract", color: "#FBBF24" },
] as const;

function getCategoryConfig(type: string) {
  return SIGNAL_CATEGORIES.find((category) => category.key === type) ?? {
    key: type || "Other",
    color: "#9CA3AF",
  };
}

type CategoryCount = Record<string, number>;

type NodeData = {
  id: string;
  slug: string;
  name: string;
  x: number;
  y: number;
  radius: number;
  isPrimary: boolean;
  signalCount: number;
  categoryCounts: CategoryCount;
  topSignalType: string;
  domain?: string | null;
  logoUrl?: string | null;
  description?: string | null;
  revenue?: string | null;
  employees?: string | null;
  growth?: string | null;
  coreBusiness?: string[];
  keyMarkets?: string[];
};

type EdgeData = {
  fromId: string;
  toId: string;
  signalType: string;
  color: string;
};

type Particle = {
  edgeIdx: number;
  progress: number;
  speed: number;
};

const COMPETITOR_POSITIONS = [
  { angle: -90, radius: 1 },
  { angle: -54, radius: 1 },
  { angle: -18, radius: 1 },
  { angle: 18, radius: 1 },
  { angle: 54, radius: 1 },
  { angle: 90, radius: 1 },
  { angle: 126, radius: 1 },
  { angle: 162, radius: 1 },
  { angle: 198, radius: 1 },
  { angle: 234, radius: 1 },
];

type PanelTab = "Overview" | "Developments" | "Analysis";

interface CompetitivePulseProps {
  timeFilter: string;
  intelligence: IntelligenceSignal[];
  competitors: PulseCompetitor[];
  onSelectCompetitor?: (name: string) => void;
  onSelectSignal?: (type: string) => void;
}

export default function CompetitivePulse({
  timeFilter,
  intelligence,
  competitors: allCompetitors,
  onSelectCompetitor,
  onSelectSignal,
}: CompetitivePulseProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ w: 620, h: 440 });
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedTab, setSelectedTab] = useState<PanelTab>("Overview");
  const [particles, setParticles] = useState<Particle[]>([]);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const element = mapRef.current;
    if (!element) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setDims({ w: rect.width, h: rect.height });
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const primaryCompetitor = allCompetitors.find((competitor) => competitor.isPrimary) ?? {
    id: "aspire-lifestyles",
    slug: "aspire-lifestyles",
    name: "Aspire Lifestyles",
    domain: "aspirelifestyles.com",
    logoUrl: null,
    isPrimary: true,
    isTracked: true,
  };
  const trackedCompetitors = allCompetitors.filter((competitor) => !competitor.isPrimary && competitor.isTracked);

  const signalMap = useMemo(() => {
    const map: Record<string, { count: number; categories: CategoryCount; topSignalType: string }> = {};
    for (const signal of intelligence) {
      const slug = signal.company.slug;
      if (!map[slug]) map[slug] = { count: 0, categories: {}, topSignalType: "" };
      const family = normalizeSignalType(signal.type, signal.category);
      map[slug].count += 1;
      map[slug].categories[family] = (map[slug].categories[family] ?? 0) + 1;
    }
    Object.values(map).forEach((item) => {
      item.topSignalType = Object.entries(item.categories).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
    });
    return map;
  }, [intelligence]);

  const categoryTotals = useMemo(() => {
    const totals: CategoryCount = {};
    for (const signal of intelligence) {
      const category = normalizeSignalType(signal.type, signal.category);
      totals[category] = (totals[category] ?? 0) + 1;
    }
    return totals;
  }, [intelligence]);

  const { w, h } = dims;
  const cx = w * 0.49;
  const cy = h * 0.49;
  const orbitalRadius = Math.min(w, h) * 0.38;

  const nodes = useMemo<NodeData[]>(() => {
    const makeNode = (
      competitor: PulseCompetitor,
      x: number,
      y: number,
      isPrimary: boolean,
    ): NodeData => {
      const metrics = signalMap[competitor.slug];
      return {
        id: competitor.slug,
        slug: competitor.slug,
        name: competitor.name,
        x,
        y,
        radius: isPrimary ? 34 : 24,
        isPrimary,
        signalCount: metrics?.count ?? 0,
        categoryCounts: metrics?.categories ?? {},
        topSignalType: metrics?.topSignalType ?? "",
        domain: competitor.domain,
        logoUrl: competitor.logoUrl,
        description: competitor.description,
        revenue: competitor.revenue,
        employees: competitor.employees,
        growth: competitor.growth,
        coreBusiness: competitor.coreBusiness,
        keyMarkets: competitor.keyMarkets,
      };
    };

    const primary = makeNode(primaryCompetitor, cx, cy, true);
    const peers = trackedCompetitors.slice(0, 10).map((competitor, index) => {
      const position = COMPETITOR_POSITIONS[index % COMPETITOR_POSITIONS.length];
      const distance = orbitalRadius * position.radius;
      const angle = (position.angle * Math.PI) / 180;
      return makeNode(
        competitor,
        cx + distance * Math.cos(angle),
        cy + distance * Math.sin(angle),
        false,
      );
    });
    return [primary, ...peers];
  }, [cx, cy, orbitalRadius, primaryCompetitor, trackedCompetitors, signalMap]);

  useEffect(() => {
    if (selectedNodeId || nodes.length <= 1) return;
    const preferred = nodes.find((node) => node.slug.toLowerCase() === "ten-technologies-group") ??
      nodes.find((node) => !node.isPrimary && node.signalCount > 0) ??
      nodes.find((node) => !node.isPrimary) ??
      nodes[0];
    if (preferred) {
      setSelectedNodeId(preferred.id);
      setSelectedTab("Overview");
    }
  }, [nodes, selectedNodeId]);

  const nodeMap = useMemo(
    () => Object.fromEntries(nodes.map((node) => [node.id, node])) as Record<string, NodeData>,
    [nodes],
  );

  const edges = useMemo<EdgeData[]>(() => {
    return nodes
      .filter((node) => !node.isPrimary && node.signalCount > 0)
      .map((node) => ({
        fromId: primaryCompetitor.slug,
        toId: node.id,
        signalType: node.topSignalType,
        color: getCategoryConfig(node.topSignalType).color,
      }));
  }, [nodes, primaryCompetitor.slug]);

  useEffect(() => {
    setParticles(edges.map((_, index) => ({
      edgeIdx: index,
      progress: (index * 0.173 + 0.11) % 1,
      speed: 0.0011 + (index % 4) * 0.00025,
    })));
  }, [edges]);

  useEffect(() => {
    const animate = () => {
      setParticles((previous) => previous.map((particle) => ({
        ...particle,
        progress: (particle.progress + particle.speed) % 1,
      })));
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const getCurvePoint = (from: NodeData, to: NodeData, progress: number) => {
    const mx = (from.x + to.x) / 2 + (to.y - from.y) * 0.20;
    const my = (from.y + to.y) / 2 - (to.x - from.x) * 0.20;
    const inverse = 1 - progress;
    return {
      x: inverse * inverse * from.x + 2 * inverse * progress * mx + progress * progress * to.x,
      y: inverse * inverse * from.y + 2 * inverse * progress * my + progress * progress * to.y,
    };
  };

  const getCurvePath = (from: NodeData, to: NodeData) => {
    const mx = (from.x + to.x) / 2 + (to.y - from.y) * 0.20;
    const my = (from.y + to.y) / 2 - (to.x - from.x) * 0.20;
    return "M " + from.x + " " + from.y + " Q " + mx + " " + my + " " + to.x + " " + to.y;
  };

  const selectedNode = selectedNodeId ? nodeMap[selectedNodeId] ?? null : null;
  const selectedSignals = useMemo(() => {
    if (!selectedNode) return [];
    return intelligence
      .filter((signal) => signal.company.slug === selectedNode.slug)
      .slice()
      .sort((a, b) => {
        const aDate = parseSignalDate(a.source?.publishedAt || a.detectedAt || a.date)?.getTime() ?? 0;
        const bDate = parseSignalDate(b.source?.publishedAt || b.detectedAt || b.date)?.getTime() ?? 0;
        return bDate - aDate;
      });
  }, [intelligence, selectedNode]);

  const selectedCategoryCounts = selectedNode?.categoryCounts ?? {};
  const selectedCategoryTotal = selectedSignals.length;
  const selectedCategories = SIGNAL_CATEGORIES
    .map((category) => ({ ...category, count: selectedCategoryCounts[category.key] ?? 0 }))
    .filter((category) => category.count > 0)
    .sort((a, b) => b.count - a.count);


  const globalCategories = SIGNAL_CATEGORIES
    .map((category) => ({ ...category, count: categoryTotals[category.key] ?? 0 }))
    .filter((category) => category.count > 0)
    .sort((a, b) => b.count - a.count);
  const globalSignalCount = intelligence.length;

  const selectNode = (node: NodeData) => {
    setSelectedNodeId(node.id);
    setSelectedTab("Overview");
  };

  const isNodeHighlighted = (nodeId: string) => {
    if (hoveredNode) return nodeId === primaryCompetitor.slug || nodeId === hoveredNode;
    if (hoveredCat) {
      return nodeId === primaryCompetitor.slug ||
        !!intelligence.find((signal) =>
          signal.company.slug === nodeId &&
          normalizeSignalType(signal.type, signal.category) === hoveredCat
        );
    }
    return true;
  };

  const isEdgeHighlighted = (edge: EdgeData) => {
    if (hoveredNode) return edge.toId === hoveredNode;
    if (hoveredCat) return edge.signalType === hoveredCat;
    return true;
  };

  const hasDimming = Boolean(hoveredNode || hoveredCat);
  const topRecent = selectedSignals.slice(0, selectedTab === "Developments" ? 12 : 4);

  const ringSegments = (node: NodeData) => {
    const entries = SIGNAL_CATEGORIES
      .map((category) => ({ color: category.color, count: node.categoryCounts[category.key] ?? 0 }))
      .filter((entry) => entry.count > 0);
    const total = entries.reduce((sum, entry) => sum + entry.count, 0);
    if (!total) return null;
    const radius = node.radius + 5;
    const circumference = 2 * Math.PI * radius;
    const gap = Math.min(3.5, circumference / (entries.length * 5));
    const usable = circumference - gap * entries.length;
    let offset = 0;
    return entries.map((entry, index) => {
      const length = (entry.count / total) * usable;
      const segment = (
        <circle
          key={index}
          cx={node.x}
          cy={node.y}
          r={radius}
          fill="none"
          stroke={entry.color}
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeDasharray={length + " " + (circumference - length)}
          strokeDashoffset={-offset}
          transform={"rotate(-90 " + node.x + " " + node.y + ")"}
          opacity={0.98}
        />
      );
      offset += length + gap;
      return segment;
    });
  };

  return (
    <div
      className="relative flex w-full min-h-[560px] flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#08142D] text-white shadow-[0_12px_40px_rgba(15,23,42,0.12)] lg:h-[min(68vh,680px)] lg:min-h-[560px] lg:flex-row"
      data-time-filter={timeFilter}
    >
      <div
        ref={mapRef}
        className="relative min-h-[560px] min-w-0 flex-1 overflow-hidden lg:min-h-0"
        style={{
          background:
            "radial-gradient(ellipse at 48% 48%, rgba(85,76,190,0.18), transparent 45%), radial-gradient(ellipse at 85% 12%, rgba(35,174,216,0.08), transparent 35%), #08142D",
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              "radial-gradient(rgba(143,166,220,0.20) 0.7px, transparent 0.7px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="absolute left-5 top-4 z-10 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.07] text-blue-200">
            <Layers3 className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[12px] font-black tracking-wide text-white">Signal Atlas</p>
            <p className="text-[8px] font-bold uppercase tracking-[0.18em] text-slate-400">Competitive intelligence field</p>
          </div>
        </div>
        <div className="absolute right-4 top-4 z-10 inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-[8px] font-black uppercase tracking-[0.13em] text-emerald-200">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
          Live intelligence
        </div>

        <svg
          className="pointer-events-none absolute inset-0"
          width={w}
          height={h}
          viewBox={"0 0 " + w + " " + h}
          aria-hidden="true"
        >
          {[0.28, 0.39, 0.50].map((fraction, index) => (
            <ellipse
              key={fraction}
              cx={cx}
              cy={cy}
              rx={orbitalRadius * (fraction / 0.39)}
              ry={orbitalRadius * (fraction / 0.39) * 0.43}
              fill="none"
              stroke={index === 1 ? "rgba(153,126,255,0.22)" : "rgba(94,176,219,0.12)"}
              strokeWidth={0.8}
              strokeDasharray={index === 1 ? "3 7" : "2 9"}
            />
          ))}
        </svg>

        <svg
          className="absolute inset-0"
          width={w}
          height={h}
          viewBox={"0 0 " + w + " " + h}
          style={{ overflow: "visible" }}
        >
          <defs>
            <filter id="atlas-node-glow" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <filter id="atlas-primary-glow" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          {edges.map((edge, index) => {
            const from = nodeMap[edge.fromId];
            const to = nodeMap[edge.toId];
            if (!from || !to) return null;
            const highlighted = isEdgeHighlighted(edge);
            const faded = (hoveredNode || hoveredCat) && !highlighted;
            return (
              <g key={edge.toId}>
                <path
                  d={getCurvePath(from, to)}
                  fill="none"
                  stroke={edge.color}
                  strokeWidth={highlighted ? 5 : 2}
                  strokeOpacity={faded ? 0.025 : 0.10}
                />
                <path
                  d={getCurvePath(from, to)}
                  fill="none"
                  stroke={edge.color}
                  strokeWidth={highlighted ? 1.7 : 0.9}
                  strokeOpacity={faded ? 0.05 : 0.72}
                  strokeDasharray="4 7"
                />
              </g>
            );
          })}

          {particles.map((particle) => {
            const edge = edges[particle.edgeIdx];
            if (!edge || ((hoveredNode || hoveredCat) && !isEdgeHighlighted(edge))) return null;
            const from = nodeMap[edge.fromId];
            const to = nodeMap[edge.toId];
            if (!from || !to) return null;
            const point = getCurvePoint(from, to, particle.progress);
            return (
              <circle
                key={particle.edgeIdx}
                cx={point.x}
                cy={point.y}
                r={2.7}
                fill={edge.color}
                opacity={0.95}
                filter="url(#atlas-node-glow)"
              />
            );
          })}

          {nodes.filter((node) => !node.isPrimary).map((node) => {
            const highlighted = isNodeHighlighted(node.id);
            const faded = hasDimming && !highlighted;
            const isHovered = hoveredNode === node.id;
            const isSelected = selectedNodeId === node.id;
            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-label={"Open " + node.name + " intelligence, " + node.signalCount + " signals"}
                aria-pressed={isSelected}
                style={{ cursor: "pointer", outline: "none" }}
                onMouseEnter={() => setHoveredNode(node.id)}
                onMouseLeave={() => setHoveredNode(null)}
                onClick={() => selectNode(node)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    selectNode(node);
                  }
                }}
              >
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.radius + 15}
                  fill={isSelected ? "rgba(167,139,250,0.20)" : "rgba(167,139,250,0.07)"}
                  opacity={faded ? 0.08 : isHovered || isSelected ? 1 : 0.8}
                  style={{ transition: "opacity 0.25s ease" }}
                />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.radius + 1}
                  fill="#F8FAFC"
                  stroke={isSelected ? "#C4B5FD" : "#DCE7FA"}
                  strokeWidth={isSelected ? 2.5 : 1.3}
                  opacity={faded ? 0.25 : 1}
                  filter={isHovered || isSelected ? "url(#atlas-node-glow)" : undefined}
                />
                {ringSegments(node)}
                <foreignObject
                  x={node.x - node.radius + 2}
                  y={node.y - node.radius + 2}
                  width={node.radius * 2 - 4}
                  height={node.radius * 2 - 4}
                  style={{ pointerEvents: "none", opacity: faded ? 0.30 : 1 }}
                >
                  <div className="flex h-full w-full items-center justify-center">
                    <CompanyLogo
                      name={node.name}
                      domain={node.domain ?? undefined}
                      logoUrl={node.logoUrl ?? undefined}
                      size={node.radius * 2 - 5}
                      compact
                      className="!rounded-full !border-0 !bg-white !shadow-none"
                    />
                  </div>
                </foreignObject>
                <text
                  x={node.x}
                  y={node.y + node.radius + 17}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize={9}
                  fontWeight={800}
                  fill={faded ? "#64748B" : "#E2E8F0"}
                >
                  {node.signalCount}
                </text>
                <text
                  x={node.x}
                  y={node.y + node.radius + 28}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize={6.5}
                  fontWeight={700}
                  letterSpacing="0.8"
                  fill="#8192B3"
                >
                  SIGNALS
                </text>
              </g>
            );
          })}

          {(() => {
            const primary = nodeMap[primaryCompetitor.slug];
            if (!primary) return null;
            const selected = selectedNodeId === primary.id;
            return (
              <g
                role="button"
                tabIndex={0}
                aria-label={"Open " + primary.name + " intelligence"}
                aria-pressed={selected}
                style={{ cursor: "pointer", outline: "none" }}
                onClick={() => selectNode(primary)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    selectNode(primary);
                  }
                }}
              >
                <circle cx={primary.x} cy={primary.y} r={primary.radius + 19} fill="rgba(139,92,246,0.10)" />
                <circle cx={primary.x} cy={primary.y} r={primary.radius + 11} fill="rgba(139,92,246,0.13)" />
                <circle
                  cx={primary.x}
                  cy={primary.y}
                  r={primary.radius + 1}
                  fill="#FFFFFF"
                  stroke={selected ? "#FFFFFF" : "#A78BFA"}
                  strokeWidth={selected ? 3 : 2.4}
                  filter="url(#atlas-primary-glow)"
                />
                {ringSegments(primary)}
                <foreignObject
                  x={primary.x - primary.radius + 3}
                  y={primary.y - primary.radius + 3}
                  width={primary.radius * 2 - 6}
                  height={primary.radius * 2 - 6}
                  style={{ pointerEvents: "none" }}
                >
                  <div className="flex h-full w-full items-center justify-center">
                    <CompanyLogo
                      name={primary.name}
                      domain={primary.domain ?? undefined}
                      logoUrl={primary.logoUrl ?? undefined}
                      size={primary.radius * 2 - 6}
                      compact
                      className="!rounded-full !border-0 !bg-white !shadow-none"
                    />
                  </div>
                </foreignObject>
                <text
                  x={primary.x}
                  y={primary.y + primary.radius + 20}
                  textAnchor="middle"
                  fontSize={8}
                  fontWeight={900}
                  fill="#D9D4FF"
                >
                  YOUR COMPANY
                </text>
              </g>
            );
          })()}
        </svg>

        <div className="absolute bottom-3 right-3 z-20 w-[min(220px,45%)] rounded-2xl border border-white/10 bg-[#142342]/90 p-3 shadow-2xl backdrop-blur-xl">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[9px] font-black uppercase tracking-[0.14em] text-slate-200">Global signal activity</p>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-black text-white">{globalSignalCount}</span>
            </div>
            <div className="space-y-1.5">
              {globalCategories.slice(0, 7).map((category) => (
                <button
                  key={category.key}
                  type="button"
                  onMouseEnter={() => setHoveredCat(category.key)}
                  onMouseLeave={() => setHoveredCat(null)}
                  onClick={() => onSelectSignal?.(category.key)}
                  className="flex w-full items-center justify-between gap-3 rounded-md px-1 py-0.5 text-left transition hover:bg-white/[0.07]"
                >
                  <span className="flex min-w-0 items-center gap-2 text-[9px] font-semibold text-slate-300">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: category.color }} />
                    <span className="truncate">{category.key}</span>
                  </span>
                  <span className="text-[9px] font-black tabular-nums" style={{ color: category.color }}>{category.count}</span>
                </button>
              ))}
              {globalCategories.length === 0 && <p className="text-[9px] text-slate-400">No signals in this date range.</p>}
            </div>
          </div>

        <div className="absolute bottom-3 left-4 z-10 flex max-w-[65%] flex-wrap items-center gap-x-3 gap-y-1.5">
          {globalCategories.slice(0, 6).map((category) => (
            <button
              type="button"
              key={category.key}
              onMouseEnter={() => setHoveredCat(category.key)}
              onMouseLeave={() => setHoveredCat(null)}
              onClick={() => onSelectSignal?.(category.key)}
              className="inline-flex items-center gap-1.5 text-[8px] font-semibold text-slate-400 transition hover:text-white"
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: category.color }} />
              {category.key}
            </button>
          ))}
        </div>
      </div>

      {selectedNode && (
        <aside className="relative z-20 flex max-h-[620px] w-full shrink-0 flex-col overflow-hidden border-t border-slate-200 bg-white text-slate-900 shadow-2xl lg:h-full lg:max-h-none lg:w-[390px] lg:border-l lg:border-t-0 xl:w-[420px]">
          <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5">
            <div className="rounded-xl border border-slate-100 bg-white p-1 shadow-sm">
              <CompanyLogo
                name={selectedNode.name}
                domain={selectedNode.domain ?? undefined}
                logoUrl={selectedNode.logoUrl ?? undefined}
                size={46}
                compact
                className="!rounded-lg !border-0 !bg-white !shadow-none"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-[14px] font-black tracking-tight text-slate-950">{selectedNode.name}</h3>
                <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-wide text-blue-700">
                  {selectedNode.isPrimary ? "Your company" : "Tracked"}
                </span>
              </div>
              <p className="mt-1 truncate text-[9px] font-medium text-slate-500">
                {selectedNode.coreBusiness?.slice(0, 3).join(" · ") || selectedNode.domain || "Competitive intelligence profile"}
              </p>
              <p className="mt-1 text-[9px] font-semibold text-slate-400">{selectedSignals.length} signals in {timeFilter.toLowerCase()}</p>
            </div>
            <button type="button" onClick={() => setSelectedNodeId(null)} aria-label="Close competitor details" className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 border-b border-slate-200 px-3 py-2">
            {(["Overview", "Developments", "Analysis"] as PanelTab[]).map((tab) => (
              <button
                type="button"
                key={tab}
                onClick={() => setSelectedTab(tab)}
                className={
                  "rounded-lg px-2 py-2 text-[9px] font-extrabold transition " +
                  (selectedTab === tab
                    ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-800")
                }
              >
                {tab === "Developments" ? "Developments (" + selectedSignals.length + ")" : tab}
              </button>
            ))}
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-slate-50/60 p-3.5">
            {selectedTab === "Overview" && (
              <>
                <section className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.035)]">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="text-[10px] font-extrabold text-slate-900">Signal distribution</p>
                    <span className="text-[8px] font-semibold text-slate-400">Selected period</span>
                  </div>
                  {selectedCategoryTotal > 0 ? (
                    <div className="mb-3 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      {selectedCategories.map((category) => (
                        <span
                          key={category.key}
                          title={category.key + ": " + category.count}
                          style={{ width: ((category.count / selectedCategoryTotal) * 100) + "%", background: category.color }}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="mb-3 h-2.5 rounded-full bg-slate-100" />
                  )}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                    {selectedCategories.slice(0, 8).map((category) => (
                      <div key={category.key} className="flex min-w-0 items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-1.5 text-[8px] font-semibold text-slate-500">
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: category.color }} />
                          <span className="truncate">{category.key}</span>
                        </span>
                        <span className="text-[9px] font-black tabular-nums text-slate-800">{category.count}</span>
                      </div>
                    ))}
                    {selectedCategories.length === 0 && <p className="col-span-2 py-2 text-[9px] text-slate-400">No matching developments in this period.</p>}
                  </div>
                  <div className="mt-3 border-t border-slate-100 pt-2 text-[9px] font-semibold text-slate-400">
                    {selectedCategoryTotal} total matching signal{selectedCategoryTotal === 1 ? "" : "s"}
                  </div>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.035)]">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="text-[10px] font-extrabold text-slate-900">Latest developments</p>
                    <button type="button" onClick={() => setSelectedTab("Developments")} className="inline-flex items-center gap-1 text-[8px] font-extrabold text-blue-700 hover:text-blue-900">
                      View all <ChevronRight className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {topRecent.slice(0, 3).map((signal) => {
                      const category = getCategoryConfig(normalizeSignalType(signal.type, signal.category));
                      return (
                        <article key={signal.id} className="border-b border-slate-100 pb-2.5 last:border-0 last:pb-0">
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[8px] font-extrabold" style={{ background: category.color + "18", color: category.color }}>
                              <span className="h-1.5 w-1.5 rounded-full" style={{ background: category.color }} />
                              {normalizeSignalType(signal.type, signal.category)}
                            </span>
                            <span className="shrink-0 text-[8px] font-medium text-slate-400">{signal.date || "Date unavailable"}</span>
                          </div>
                          <p className="text-[9px] font-extrabold leading-relaxed text-slate-900">{signal.title}</p>
                          {signal.summary && <p className="mt-1 line-clamp-2 text-[8px] leading-relaxed text-slate-500">{signal.summary}</p>}
                          <div className="mt-1.5 flex min-w-0 items-center gap-1.5 truncate text-[8px] text-slate-400">
                            <Globe2 className="h-3 w-3 shrink-0" />
                            <span className="truncate">{signal.source?.name || "Source not specified"}</span>
                            {signal.source?.url && <a href={signal.source.url} target="_blank" rel="noreferrer" className="ml-auto inline-flex shrink-0 items-center gap-1 font-bold text-blue-700 hover:text-blue-900">Source <ExternalLink className="h-2.5 w-2.5" /></a>}
                          </div>
                        </article>
                      );
                    })}
                    {selectedSignals.length === 0 && (
                      <div className="rounded-xl border border-dashed border-slate-200 px-3 py-6 text-center">
                        <Building2 className="mx-auto h-5 w-5 text-slate-300" />
                        <p className="mt-2 text-[9px] font-bold text-slate-600">No signals in this date range</p>
                        <p className="mt-1 text-[8px] text-slate-400">Try a wider timeframe or open the full company profile.</p>
                      </div>
                    )}
                  </div>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.035)]">
                  <p className="mb-3 text-[10px] font-extrabold text-slate-900">Competitor snapshot</p>
                  <div className="grid grid-cols-3 gap-2">
                    <div><p className="text-[8px] font-semibold text-slate-400">Signals</p><p className="mt-1 text-[17px] font-black tabular-nums text-slate-900">{selectedSignals.length}</p></div>
                    <div><p className="text-[8px] font-semibold text-slate-400">Categories</p><p className="mt-1 text-[17px] font-black tabular-nums text-slate-900">{selectedCategories.length}</p></div>
                    <div><p className="text-[8px] font-semibold text-slate-400">Markets</p><p className="mt-1 text-[17px] font-black tabular-nums text-slate-900">{selectedNode.keyMarkets?.length ?? 0}</p></div>
                  </div>
                </section>
              </>
            )}

            {selectedTab === "Developments" && (
              <section className="space-y-2.5">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[10px] font-extrabold text-slate-900">All matching developments</p>
                  <span className="text-[8px] font-semibold text-slate-400">{selectedSignals.length} records</span>
                </div>
                {selectedSignals.map((signal) => {
                  const category = getCategoryConfig(normalizeSignalType(signal.type, signal.category));
                  return (
                    <article key={signal.id} className="rounded-xl border border-slate-200 bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.025)]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full px-2 py-0.5 text-[8px] font-extrabold" style={{ background: category.color + "18", color: category.color }}>
                          {normalizeSignalType(signal.type, signal.category)}
                        </span>
                        <span className="text-[8px] text-slate-400">{signal.date || "Date unavailable"}</span>
                      </div>
                      <h4 className="mt-2 text-[9px] font-extrabold leading-relaxed text-slate-900">{signal.title}</h4>
                      <p className="mt-1 text-[8px] leading-relaxed text-slate-500">{signal.summary}</p>
                      {signal.whyItMatters && <p className="mt-2 border-l-2 border-blue-300 pl-2 text-[8px] leading-relaxed text-blue-800">{signal.whyItMatters}</p>}
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[8px] text-slate-400">
                        <span>{signal.source?.name || "Source not specified"}</span>
                        {signal.source?.url && <a href={signal.source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-blue-700 hover:text-blue-900">Open source <ExternalLink className="h-2.5 w-2.5" /></a>}
                      </div>
                    </article>
                  );
                })}
                {selectedSignals.length === 0 && <p className="rounded-xl border border-dashed border-slate-200 bg-white px-3 py-8 text-center text-[9px] text-slate-400">No developments for this company in the selected timeframe.</p>}
              </section>
            )}

            {selectedTab === "Analysis" && (
              <section className="space-y-3">
                <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Company overview</p>
                  <p className="mt-2 text-[9px] leading-relaxed text-slate-600">{selectedNode.description || "A company overview has not been added for this competitor yet."}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: "Revenue", value: selectedNode.revenue },
                    { label: "Employees", value: selectedNode.employees },
                    { label: "Growth", value: selectedNode.growth },
                    { label: "Domain", value: selectedNode.domain },
                  ].filter((item) => item.value).map((item) => (
                    <div key={item.label} className="rounded-xl border border-slate-200 bg-white p-3">
                      <p className="text-[8px] font-bold uppercase tracking-wider text-slate-400">{item.label}</p>
                      <p className="mt-1 break-words text-[10px] font-extrabold text-slate-900">{item.value}</p>
                    </div>
                  ))}
                </div>
                {selectedNode.coreBusiness && selectedNode.coreBusiness.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="mb-2 text-[9px] font-extrabold text-slate-900">Core capabilities</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedNode.coreBusiness.map((item) => <span key={item} className="rounded-full bg-slate-100 px-2 py-1 text-[8px] font-semibold text-slate-600">{item}</span>)}
                    </div>
                  </div>
                )}
                {selectedNode.keyMarkets && selectedNode.keyMarkets.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="mb-2 text-[9px] font-extrabold text-slate-900">Key markets</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedNode.keyMarkets.map((item) => <span key={item} className="rounded-full bg-slate-100 px-2 py-1 text-[8px] font-semibold text-slate-600">{item}</span>)}
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>

          <div className="border-t border-slate-200 bg-white p-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onSelectCompetitor?.(selectedNode.name)}
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[9px] font-extrabold text-slate-600 transition hover:bg-slate-50"
              >
                Filter dashboard
              </button>
              <Link
                href={"/competitors/" + encodeURIComponent(selectedNode.slug)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2.5 text-[9px] font-extrabold text-white shadow-sm transition hover:bg-blue-700"
              >
                Full profile <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
