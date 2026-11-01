"use client";

import { useMemo, useRef, useEffect, useState, useCallback } from "react";
import CompanyLogo from "@/components/ui/CompanyLogo";
import type { IntelligenceSignal } from "@/lib/types";
import { normalizeSignalType } from "@/lib/intelligence/normalization";

export type PulseCompetitor = {
  id: string;
  slug: string;
  name: string;
  domain?: string | null;
  logoUrl?: string | null;
  isPrimary: boolean;
  isTracked: boolean;
};

// ── Signal category config ───────────────────────────────────────────────────
const SIGNAL_CATEGORIES = [
  { key: "Expansion", color: "#A05AFF", glow: "rgba(160,90,255,0.35)", bg: "rgba(160,90,255,0.08)" },
  { key: "Hiring", color: "#1BCFB4", glow: "rgba(27,207,180,0.35)", bg: "rgba(27,207,180,0.08)" },
  { key: "M&A", color: "#FE9496", glow: "rgba(254,148,150,0.35)", bg: "rgba(254,148,150,0.08)" },
  { key: "Financial", color: "#4BCBEB", glow: "rgba(75,203,235,0.35)", bg: "rgba(75,203,235,0.08)" },
  { key: "Leadership", color: "#F5A623", glow: "rgba(245,166,35,0.35)", bg: "rgba(245,166,35,0.08)" },
  { key: "Sustainability", color: "#1BCFB4", glow: "rgba(27,207,180,0.35)", bg: "rgba(27,207,180,0.08)" },
  { key: "Partnership", color: "#9E58FF", glow: "rgba(158,88,255,0.35)", bg: "rgba(158,88,255,0.08)" },
  { key: "Regulation", color: "#4BCBEB", glow: "rgba(75,203,235,0.35)", bg: "rgba(75,203,235,0.08)" },
  { key: "Product", color: "#FE9496", glow: "rgba(254,148,150,0.35)", bg: "rgba(254,148,150,0.08)" },
  { key: "Contract", color: "#A05AFF", glow: "rgba(160,90,255,0.35)", bg: "rgba(160,90,255,0.08)" },
] as const;

function getCategoryConfig(type: string) {
  return (
    SIGNAL_CATEGORIES.find((c) => c.key === type) ??
    { key: type, color: "#A05AFF", glow: "rgba(160,90,255,0.35)", bg: "rgba(160,90,255,0.08)" }
  );
}

// ── Spinning Globe ───────────────────────────────────────────────────────────
function SpinningGlobe({ size = 260 }: { size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotRef = useRef(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const R = size * 0.44;
    const latLines = 8;
    const lonLines = 12;

    function project(lat: number, lon: number, rot: number) {
      const phi = (lat * Math.PI) / 180;
      const lam = ((lon + rot) * Math.PI) / 180;
      const x = R * Math.cos(phi) * Math.sin(lam);
      const y = -R * Math.sin(phi);
      const z = R * Math.cos(phi) * Math.cos(lam);
      return { x: cx + x, y: cy + y, z };
    }

    function draw() {
      ctx!.clearRect(0, 0, size, size);

      const grad = ctx!.createRadialGradient(cx, cy, R * 0.3, cx, cy, R * 1.1);
      grad.addColorStop(0, "rgba(160,90,255,0.04)");
      grad.addColorStop(0.6, "rgba(75,203,235,0.06)");
      grad.addColorStop(1, "rgba(160,90,255,0)");
      ctx!.fillStyle = grad;
      ctx!.beginPath();
      ctx!.arc(cx, cy, R * 1.1, 0, Math.PI * 2);
      ctx!.fill();

      ctx!.save();
      ctx!.beginPath();
      ctx!.arc(cx, cy, R, 0, Math.PI * 2);
      ctx!.clip();

      const rot = rotRef.current;

      for (let i = 0; i <= latLines; i++) {
        const lat = -90 + (180 * i) / latLines;
        const pts: { x: number; y: number; z: number }[] = [];
        for (let j = 0; j <= 72; j++) {
          pts.push(project(lat, (360 * j) / 72, rot));
        }
        ctx!.beginPath();
        pts.forEach((p, idx) => {
          if (idx === 0) ctx!.moveTo(p.x, p.y);
          else ctx!.lineTo(p.x, p.y);
        });
        const avgZ = pts.reduce((a, b) => a + b.z, 0) / pts.length;
        const alpha = Math.max(0, (avgZ / R) * 0.18 + 0.04);
        ctx!.strokeStyle = `rgba(160,90,255,${alpha})`;
        ctx!.lineWidth = 0.6;
        ctx!.stroke();
      }

      for (let j = 0; j < lonLines; j++) {
        const lon = (360 * j) / lonLines;
        const pts: { x: number; y: number; z: number }[] = [];
        for (let i = 0; i <= 36; i++) {
          pts.push(project(-90 + (180 * i) / 36, lon, rot));
        }
        ctx!.beginPath();
        pts.forEach((p, idx) => {
          if (idx === 0) ctx!.moveTo(p.x, p.y);
          else ctx!.lineTo(p.x, p.y);
        });
        const avgZ = pts.reduce((a, b) => a + b.z, 0) / pts.length;
        const alpha = Math.max(0, (avgZ / R) * 0.18 + 0.04);
        ctx!.strokeStyle = `rgba(75,203,235,${alpha})`;
        ctx!.lineWidth = 0.6;
        ctx!.stroke();
      }

      ctx!.restore();

      const ring = ctx!.createRadialGradient(cx, cy, R - 4, cx, cy, R + 8);
      ring.addColorStop(0, "rgba(160,90,255,0.12)");
      ring.addColorStop(1, "rgba(160,90,255,0)");
      ctx!.fillStyle = ring;
      ctx!.beginPath();
      ctx!.arc(cx, cy, R + 8, 0, Math.PI * 2);
      ctx!.fill();
    }

    function animate() {
      rotRef.current += 0.12;
      draw();
      rafRef.current = requestAnimationFrame(animate);
    }

    animate();
    return () => cancelAnimationFrame(rafRef.current);
  }, [size]);

  return <canvas ref={canvasRef} style={{ opacity: 0.55 }} />;
}

// ── Types ────────────────────────────────────────────────────────────────────
type NodeData = {
  id: string;
  slug: string;
  name: string;
  x: number;
  y: number;
  radius: number;
  isPrimary: boolean;
  signalCount: number;
  topSignalType: string;
  domain?: string | null;
  logoUrl?: string | null;
};

type EdgeData = {
  fromId: string;
  toId: string;
  signalType: string;
  color: string;
  glow: string;
};

type Particle = {
  edgeIdx: number;
  progress: number;
  speed: number;
};

const COMPETITOR_POSITIONS = [
  { angle: -70, radiusFraction: 0.38 },
  { angle: -15, radiusFraction: 0.40 },
  { angle: 35, radiusFraction: 0.38 },
  { angle: 80, radiusFraction: 0.41 },
  { angle: 130, radiusFraction: 0.39 },
  { angle: 175, radiusFraction: 0.40 },
  { angle: -125, radiusFraction: 0.38 },
  { angle: -170, radiusFraction: 0.41 },
  { angle: -45, radiusFraction: 0.52 },
  { angle: 10, radiusFraction: 0.52 },
];

const PILL_POSITIONS = [
  { cx: 10, cy: 20, cat: "Expansion" },
  { cx: 10, cy: 80, cat: "Hiring" },
  { cx: 58, cy: 20, cat: "M&A" },
  { cx: 58, cy: 80, cat: "Financial" },
  { cx: 34, cy: 8, cat: "Leadership" },
  { cx: 34, cy: 92, cat: "Sustainability" },
];

// ── Main Component ───────────────────────────────────────────────────────────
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
  const containerRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ w: 620, h: 340 });
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [particles, setParticles] = useState<Particle[]>([]);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      if (width > 0 && height > 0) setDims({ w: width, h: height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The parent owns loading and filtering, so every dashboard surface sees
  // the exact same live rows (including custom date ranges and active filters).
  const filteredSignals = intelligence;
  const primaryCompetitor = allCompetitors.find((competitor) => competitor.isPrimary) ?? {
    id: "aspire-lifestyles",
    slug: "aspire-lifestyles",
    name: "Aspire Lifestyles",
    domain: "aspirelifestyles.com",
    logoUrl: null,
    isPrimary: true,
    isTracked: true,
  };
  const competitors = allCompetitors.filter((competitor) => !competitor.isPrimary && competitor.isTracked);

  const signalMap = useMemo(() => {
    const map: Record<string, { count: number; topType: string }> = {};
    for (const sig of filteredSignals) {
      const slug = sig.company.slug;
      if (!map[slug]) map[slug] = { count: 0, topType: sig.type };
      map[slug].count++;
    }
    return map;
  }, [filteredSignals]);

  const categoryMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const sig of filteredSignals) {
      const family = normalizeSignalType(sig.type, sig.category);
      map[family] = (map[family] ?? 0) + 1;
    }
    return map;
  }, [filteredSignals]);

  const { w, h } = dims;
  // Reserve a quiet lane on the right for the activity legend. The network
  // stays inside the remaining canvas rather than expanding underneath it.
  const cx = w * 0.36;
  const cy = h * 0.50;

  const nodes = useMemo<NodeData[]>(() => {
    const list: NodeData[] = [{
      id: primaryCompetitor.slug,
      slug: primaryCompetitor.slug,
      name: primaryCompetitor.name,
      x: cx, y: cy, radius: 36,
      isPrimary: true, signalCount: 0, topSignalType: "",
      domain: primaryCompetitor.domain,
      logoUrl: primaryCompetitor.logoUrl,
    }];
    competitors.slice(0, 10).forEach((comp, i) => {
      const pos = COMPETITOR_POSITIONS[i % COMPETITOR_POSITIONS.length];
      const rad = Math.min(w * 0.32, h * 0.35) * (pos.radiusFraction / 0.4);
      const angle = (pos.angle * Math.PI) / 180;
      const sig = signalMap[comp.slug];
      list.push({
        id: comp.slug, slug: comp.slug, name: comp.name,
        x: cx + rad * Math.cos(angle),
        y: cy + rad * Math.sin(angle),
        radius: 18 + Math.min(sig?.count ?? 0, 7) * 1.1,
        isPrimary: false,
        signalCount: sig?.count ?? 0,
        topSignalType: sig?.topType ?? "",
        domain: comp.domain,
        logoUrl: comp.logoUrl,
      });
    });
    return list;
  }, [cx, cy, w, h, competitors, signalMap, primaryCompetitor]);

  const nodeMap = useMemo(
    () => Object.fromEntries(nodes.map((n) => [n.id, n])),
    [nodes]
  );

  const edges = useMemo<EdgeData[]>(() => {
    if (!nodeMap[primaryCompetitor.slug]) return [];
    return nodes
      .filter((n) => !n.isPrimary && n.signalCount > 0)
      .map((n) => {
        const sig = filteredSignals.find((s) => s.company.slug === n.id);
        const cat = getCategoryConfig(sig?.type ?? "");
        return {
          fromId: primaryCompetitor.slug, toId: n.id,
          signalType: normalizeSignalType(sig?.type, sig?.category),
          color: cat.color, glow: cat.glow,
        };
      });
  }, [nodeMap, nodes, filteredSignals, primaryCompetitor.slug]);

  // Init / reinit particles when edge count changes
  useEffect(() => {
    setParticles(
      edges.map((_, i) => ({
        edgeIdx: i,
        progress: Math.random(),
        speed: 0.0014 + Math.random() * 0.0012,
      }))
    );
  }, [edges.length]);

  // Animate particles
  const animate = useCallback(() => {
    setParticles((prev) => prev.map((p) => ({ ...p, progress: (p.progress + p.speed) % 1 })));
    rafRef.current = requestAnimationFrame(animate);
  }, []);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [animate]);

  function getBezierPoint(x1: number, y1: number, x2: number, y2: number, t: number) {
    const mx = (x1 + x2) / 2 + (y2 - y1) * 0.25;
    const my = (y1 + y2) / 2 - (x2 - x1) * 0.25;
    const u = 1 - t;
    return {
      x: u * u * x1 + 2 * u * t * mx + t * t * x2,
      y: u * u * y1 + 2 * u * t * my + t * t * y2,
    };
  }

  function getCurvePath(from: NodeData, to: NodeData) {
    const mx = (from.x + to.x) / 2 + (to.y - from.y) * 0.25;
    const my = (from.y + to.y) / 2 - (to.x - from.x) * 0.25;
    return `M ${from.x} ${from.y} Q ${mx} ${my} ${to.x} ${to.y}`;
  }

  const isNodeHighlighted = (nodeId: string) => {
    if (!hoveredNode && !hoveredCat) return true;
    if (hoveredNode) return nodeId === primaryCompetitor.slug || nodeId === hoveredNode;
    if (hoveredCat) {
      if (nodeId === primaryCompetitor.slug) return true;
      return !!filteredSignals.find((s) => s.company.slug === nodeId && normalizeSignalType(s.type, s.category) === hoveredCat);
    }
    return true;
  };

  const isEdgeHighlighted = (edge: EdgeData) => {
    if (!hoveredNode && !hoveredCat) return true;
    if (hoveredNode) return edge.toId === hoveredNode;
    if (hoveredCat) return edge.signalType === hoveredCat;
    return true;
  };

  const hasDimming = !!hoveredNode || !!hoveredCat;
  const globeSize = Math.min(w, h) * 0.76;
  const topCategories = SIGNAL_CATEGORIES.filter((c) => (categoryMap[c.key] ?? 0) > 0);
  const selectedNode = selectedNodeId ? nodes.find((node) => node.id === selectedNodeId) : null;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden select-none"
      data-time-filter={timeFilter}
      style={{ minHeight: 340 }}
    >
      {selectedNode && (
        <div className="absolute left-3 top-3 z-30 w-[min(260px,calc(100%-24px))] rounded-xl border border-violet-100 bg-white/95 p-3 shadow-lg backdrop-blur">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold text-gray-900">{selectedNode.name}</p>
              <p className="mt-1 text-[10px] text-gray-500">
                {selectedNode.signalCount} matching signal{selectedNode.signalCount === 1 ? "" : "s"}
                {selectedNode.topSignalType ? " · " + selectedNode.topSignalType : ""}
              </p>
            </div>
            <button type="button" onClick={() => setSelectedNodeId(null)} aria-label="Close company details" className="rounded-md px-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700">×</button>
          </div>
          <a
            href={`/competitors/${encodeURIComponent(selectedNode.slug)}`}
            aria-label={`Open complete intelligence for ${selectedNode.name}`}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-2.5 py-2 text-[10px] font-bold text-white shadow-sm transition hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
          >
            Open complete intelligence <span aria-hidden="true">↗</span>
          </a>
        </div>
      )}

      {/* Atmospheric glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 70% 70% at 55% 50%, rgba(160,90,255,0.07) 0%, rgba(75,203,235,0.05) 50%, transparent 80%)",
        }}
      />

      {/* Spinning globe */}
      <div
        className="absolute pointer-events-none"
        style={{
          left: cx - globeSize / 2, top: cy - globeSize / 2,
          width: globeSize, height: globeSize,
          opacity: 0.55,
        }}
      >
        <SpinningGlobe size={globeSize} />
      </div>

      {/* Orbital rings */}
      <svg
        className="absolute inset-0 pointer-events-none"
        width={w} height={h} viewBox={`0 0 ${w} ${h}`}
      >
        {[0.33, 0.43, 0.52].map((frac, i) => (
          <ellipse
            key={i} cx={cx} cy={cy}
            rx={Math.min(w, h) * frac}
            ry={Math.min(w, h) * frac * 0.38}
            fill="none"
            stroke={i === 1 ? "rgba(160,90,255,0.10)" : "rgba(75,203,235,0.07)"}
            strokeWidth={0.8}
            strokeDasharray={i === 0 ? "4 6" : i === 2 ? "2 8" : undefined}
          />
        ))}
      </svg>

      {/* Main SVG */}
      <svg
        className="absolute inset-0"
        width={w} height={h} viewBox={`0 0 ${w} ${h}`}
        style={{ overflow: "visible" }}
      >
        <defs>
          {SIGNAL_CATEGORIES.map((cat) => (
            <filter
              key={cat.key}
              id={`glow-${cat.key.replace(/[^a-zA-Z0-9]/g, "")}`}
              x="-40%" y="-40%" width="180%" height="180%"
            >
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          ))}
          <filter id="node-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="bv-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="7" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <radialGradient id="bv-fill" cx="40%" cy="35%">
            <stop offset="0%" stopColor="#A05AFF" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#4BCBEB" stopOpacity="0.04" />
          </radialGradient>
          {edges.map((edge, i) => {
            const from = nodeMap[edge.fromId];
            const to = nodeMap[edge.toId];
            if (!from || !to) return null;
            return (
              <linearGradient
                key={i} id={`eg-${i}`}
                x1={from.x} y1={from.y} x2={to.x} y2={to.y}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={edge.color} stopOpacity="0.08" />
                <stop offset="50%" stopColor={edge.color} stopOpacity="0.65" />
                <stop offset="100%" stopColor={edge.color} stopOpacity="0.08" />
              </linearGradient>
            );
          })}
        </defs>

        {/* Edges */}
        {edges.map((edge, i) => {
          const from = nodeMap[edge.fromId];
          const to = nodeMap[edge.toId];
          if (!from || !to) return null;
          const hl = isEdgeHighlighted(edge);
          const dim = hasDimming && !hl;
          return (
            <g key={i}>
              <path
                d={getCurvePath(from, to)}
                fill="none" stroke={edge.color}
                strokeWidth={hl ? 5 : 2}
                strokeOpacity={dim ? 0 : hl ? 0.10 : 0.06}
                style={{ transition: "all 0.3s ease" }}
              />
              <path
                d={getCurvePath(from, to)}
                fill="none"
                stroke={`url(#eg-${i})`}
                strokeWidth={hl ? 1.8 : 0.9}
                strokeOpacity={dim ? 0.05 : hl ? 0.95 : 0.35}
                strokeDasharray={hl ? undefined : "5 5"}
                style={{ transition: "all 0.3s ease" }}
              />
            </g>
          );
        })}

        {/* Particles */}
        {particles.map((p, pi) => {
          const edge = edges[p.edgeIdx];
          if (!edge) return null;
          const from = nodeMap[edge.fromId];
          const to = nodeMap[edge.toId];
          if (!from || !to) return null;
          const hl = isEdgeHighlighted(edge);
          const dim = hasDimming && !hl;
          if (dim) return null;
          const pt = getBezierPoint(from.x, from.y, to.x, to.y, p.progress);
          return (
            <circle
              key={pi}
              cx={pt.x} cy={pt.y}
              r={hl ? 3.5 : 2}
              fill={edge.color}
              opacity={hl ? 0.95 : 0.5}
              filter={`url(#glow-${edge.signalType.replace(/[^a-zA-Z0-9]/g, "")})`}
            />
          );
        })}

        {/* Competitor nodes */}
        {nodes.filter((n) => !n.isPrimary).map((node) => {
          const hl = isNodeHighlighted(node.id);
          const dim = hasDimming && !hl;
          const cat = getCategoryConfig(node.topSignalType);
          const hov = hoveredNode === node.id;
          return (
            <g
              key={node.id}
              onMouseEnter={() => setHoveredNode(node.id)}
              onMouseLeave={() => setHoveredNode(null)}
              onClick={() => {
                setSelectedNodeId(node.id);
                onSelectCompetitor?.(node.name);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setSelectedNodeId(node.id);
                  onSelectCompetitor?.(node.name);
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={"Filter intelligence to " + node.name}
              style={{ cursor: "pointer", outline: "none" }}
            >
              <circle
                cx={node.x} cy={node.y} r={node.radius + 10}
                fill={cat.glow}
                opacity={hl ? (hov ? 0.65 : 0.25) : 0}
                style={{ transition: "opacity 0.3s" }}
              />
              <circle
                cx={node.x} cy={node.y} r={node.radius}
                fill="white"
                stroke={hl ? cat.color : "#e5e7eb"}
                strokeWidth={hov ? 2.5 : hl ? 1.5 : 0.7}
                opacity={dim ? 0.25 : 1}
                filter={hov ? "url(#node-glow)" : undefined}
                style={{ transition: "all 0.3s ease" }}
              />
              <foreignObject
                x={node.x - node.radius}
                y={node.y - node.radius}
                width={node.radius * 2}
                height={node.radius * 2}
                style={{ opacity: dim ? 0.3 : 1, transition: "opacity 0.3s ease", pointerEvents: "none" }}
              >
                <div className="w-full h-full flex items-center justify-center p-[1px]">
                  <CompanyLogo
                    name={node.name}
                    domain={node.domain ?? undefined}
                    logoUrl={node.logoUrl ?? undefined}
                    size={node.radius * 2 - 2}
                    compact
                    className="!rounded-full !bg-white !shadow-none !border-0"
                  />
                </div>
              </foreignObject>
              {node.signalCount > 0 && (
                <text
                  x={node.x} y={node.y + node.radius + 8}
                  textAnchor="middle" dominantBaseline="middle"
                  fontSize={8} fontWeight={600}
                  fill={dim ? "#ccc" : cat.color}
                  opacity={0.9}
                  style={{ pointerEvents: "none" }}
                >
                  {node.signalCount}s
                </text>
              )}
            </g>
          );
        })}

        {/* Aspire Lifestyles — center node */}
        {(() => {
          const bv = nodeMap[primaryCompetitor.slug];
          if (!bv) return null;
          return (
            <g
              style={{ cursor: "pointer", outline: "none" }}
              role="button"
              tabIndex={0}
              aria-label={"Show " + bv.name + " intelligence"}
              onClick={() => {
                setSelectedNodeId(bv.id);
                onSelectCompetitor?.(bv.name);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setSelectedNodeId(bv.id);
                  onSelectCompetitor?.(bv.name);
                }
              }}
            >
              <circle cx={bv.x} cy={bv.y} r={bv.radius + 18} fill="rgba(160,90,255,0.05)" />
              <circle cx={bv.x} cy={bv.y} r={bv.radius + 10} fill="rgba(160,90,255,0.09)" />
              <circle
                cx={bv.x} cy={bv.y} r={bv.radius}
                fill="white" stroke="#A05AFF" strokeWidth={2.5}
                filter="url(#bv-glow)"
              />
              <foreignObject
                x={bv.x - bv.radius}
                y={bv.y - bv.radius}
                width={bv.radius * 2}
                height={bv.radius * 2}
                style={{ pointerEvents: "none" }}
              >
                <div className="w-full h-full flex items-center justify-center p-[2px]">
                  <CompanyLogo
                    name={bv.name}
                    domain={bv.domain ?? undefined}
                    logoUrl={bv.logoUrl ?? undefined}
                    size={bv.radius * 2 - 4}
                    compact
                    className="!rounded-full !bg-white !shadow-none !border-0"
                  />
                </div>
              </foreignObject>
            </g>
          );
        })()}
      </svg>

      {/* Floating category pills */}
      {PILL_POSITIONS.map((pill) => {
        const cat = getCategoryConfig(pill.cat);
        const count = categoryMap[pill.cat] ?? 0;
        const isHov = hoveredCat === pill.cat;
        return (
          <div
            key={pill.cat}
            className="absolute flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer"
            style={{
              left: `${pill.cx}%`, top: `${pill.cy}%`,
              transform: "translate(-50%, -50%)",
              background: isHov ? cat.bg : "rgba(255,255,255,0.88)",
              border: `1px solid ${isHov ? cat.color : "rgba(229,231,235,0.8)"}`,
              color: isHov ? cat.color : "#6b7280",
              backdropFilter: "blur(8px)",
              boxShadow: isHov ? `0 0 14px ${cat.glow}` : "0 1px 4px rgba(0,0,0,0.06)",
              transition: "all 0.25s ease",
              zIndex: 10,
              opacity: count === 0 ? 0.3 : 1,
              whiteSpace: "nowrap",
            }}
            onMouseEnter={() => setHoveredCat(pill.cat)}
            onMouseLeave={() => setHoveredCat(null)}
            onClick={() => {
              setHoveredCat(pill.cat);
              onSelectSignal?.(pill.cat);
            }}
            role="button"
            tabIndex={0}
            aria-label={"Filter by " + pill.cat + " signals"}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelectSignal?.(pill.cat);
              }
            }}
          >
            <span
              style={{
                width: 6, height: 6, borderRadius: "50%",
                background: cat.color, display: "inline-block",
                boxShadow: isHov ? `0 0 6px ${cat.glow}` : "none",
                transition: "box-shadow 0.25s",
              }}
            />
            {pill.cat}
          </div>
        );
      })}

      {/* Global Signal Activity panel */}
      <div
        className="absolute right-3 top-1/2 w-[154px] -translate-y-1/2 rounded-2xl border border-slate-100 p-2.5"
        style={{
          background: "rgba(255,255,255,0.93)",
          backdropFilter: "blur(14px)",
          minWidth: 148,
          maxWidth: 154,
          boxShadow: "0 8px 28px rgba(31,41,55,0.07), 0 1px 5px rgba(0,0,0,0.035)",
          zIndex: 20,
        }}
      >
        <p className="text-[10px] font-black text-gray-800 uppercase tracking-widest mb-2 leading-tight">
          Global Signal Activity
        </p>
        <div className="space-y-1.5">
          {topCategories.length === 0 ? (
            <p className="text-[10px] text-gray-400">No signals in range</p>
          ) : (
            topCategories.map((cat) => {
              const count = categoryMap[cat.key] ?? 0;
              const isHov = hoveredCat === cat.key;
              return (
                <div
                  key={cat.key}
                  className="flex items-center justify-between gap-2 cursor-pointer rounded-md px-1 py-1"
                  style={{
                    background: isHov ? cat.bg : "transparent",
                    transition: "background 0.2s",
                  }}
                  onMouseEnter={() => setHoveredCat(cat.key)}
                  onMouseLeave={() => setHoveredCat(null)}
                  onClick={() => onSelectSignal?.(cat.key)}
                  role="button"
                  tabIndex={0}
                  aria-label={"Filter by " + cat.key + " signals"}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelectSignal?.(cat.key);
                    }
                  }}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      style={{
                        width: 7, height: 7, borderRadius: "50%",
                        background: cat.color, display: "inline-block",
                        boxShadow: isHov ? `0 0 6px ${cat.glow}` : "none",
                        flexShrink: 0, transition: "box-shadow 0.2s",
                      }}
                    />
                    <span className="truncate text-[9px] font-semibold text-slate-600">{cat.key}</span>
                  </div>
                  <span className="text-[9px] font-black tabular-nums" style={{ color: cat.color }}>
                    {count}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
