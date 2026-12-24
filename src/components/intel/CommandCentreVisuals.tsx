"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Activity, ArrowUpRight, Globe2, Maximize2, X } from "lucide-react";
import type { IntelligenceSignal } from "@/lib/types";
import CompanyLogo from "@/components/ui/CompanyLogo";
import { normalizeSearchText, parseSignalDate } from "@/lib/intelligence/normalization";

type CountEntry = [string, number];
type CompetitorEntry = { slug: string; name: string; domain?: string | null; logoUrl?: string | null; signalCount: number; isPrimary?: boolean; growthLabel?: string | null; growthPositive?: boolean | null };

type Props = {
  intelligence: IntelligenceSignal[];
  chartIntelligence: IntelligenceSignal[];
  dateBasis: "detected" | "event";
  themeCounts: CountEntry[];
  competitorRows: CompetitorEntry[];
  geographyCounts: CountEntry[];
  onSelectSignal: (type: string) => void;
  onSelectCompetitor: (name: string) => void;
  onSelectGeography: (geography: string) => void;
  onOpenExplorer: () => void;
};

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

function PanelHeader({ eyebrow, title, detail, action }: {
  eyebrow: string;
  title: string;
  detail: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="mb-1 text-[12px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">{eyebrow}</p>
        <h2 className="text-[18px] font-extrabold tracking-[-0.025em] text-[var(--text-primary)]">{title}</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">{detail}</p>
      </div>
      {action}
    </div>
  );
}

function ChartModal({ open, onClose, title, subtitle, insight, children }: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  insight: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[3100] flex items-center justify-center bg-slate-950/75 p-2 backdrop-blur-md sm:p-4"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex h-[min(96vh,980px)] w-full max-w-[1500px] flex-col overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] shadow-[0_30px_100px_rgba(0,0,0,.5)]"
      >
        <header className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <p className="text-[12px] font-black uppercase tracking-[0.18em] text-[var(--accent)]">RivalMap analytics · Expanded view</p>
            <h2 className="mt-1 truncate text-[18px] font-black tracking-tight sm:text-[21px]">{title}</h2>
            <p className="mt-1 text-[13px] text-[var(--text-secondary)]">{subtitle}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close expanded chart" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-secondary)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--text-primary)]">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-7 sm:py-6">
          {children}
          <div className="mt-6 rounded-[18px] border border-[var(--accent)]/15 bg-[var(--accent-soft)] px-4 py-4 sm:px-5">
            <p className="text-[12px] font-black uppercase tracking-[0.15em] text-[var(--accent)]">What this shows</p>
            <p className="mt-2 max-w-5xl text-[14px] leading-[1.8] text-[var(--text-primary)] sm:text-[12px]">{insight}</p>
          </div>
        </div>
        <footer className="flex items-center justify-between gap-3 border-t border-[var(--border)] px-5 py-3 text-[12px] text-[var(--text-secondary)] sm:px-7">
          <span>Based on current workspace records and filters</span>
          <span>Press Esc to close</span>
        </footer>
      </section>
    </div>,
    document.body
  );
}

type TrendKey = "signals" | "moves" | "opportunities" | "risks";

const TREND_SERIES: Array<{ key: TrendKey; label: string; color: string }> = [
  { key: "signals", label: "All signals", color: "var(--chart-1)" },
  { key: "moves", label: "Competitor moves", color: "var(--chart-2)" },
  { key: "opportunities", label: "Opportunities", color: "var(--chart-3)" },
  { key: "risks", label: "Strategic risks", color: "var(--chart-4)" },
];

function movementText(signal: IntelligenceSignal) {
  return normalizeSearchText([
    signal.type, signal.category, signal.pillar, signal.title, signal.summary,
    signal.implication, signal.whyItMatters,
  ].filter(Boolean).join(" "));
}

function matchesMove(signal: IntelligenceSignal) {
  return /acquisition|acquire|merger|m&a|expansion|expand|launch|partnership|new facility|capacity|contract|investment|market entry|new service|product launch|leadership appointment/.test(movementText(signal));
}

function matchesOpportunity(signal: IntelligenceSignal) {
  return /opportunit|partnership|expansion|growth|market entry|new service|capacity|demand|investment|contract win|new product/.test(movementText(signal));
}

function matchesRisk(signal: IntelligenceSignal) {
  return /risk|threat|regulat|compliance|lawsuit|penalty|investigation|sanction|pricing pressure|disruption|recall|cyber|security|litigation|fine|exposure/.test(movementText(signal));
}

function rankDailyUpdates(signals: IntelligenceSignal[]) {
  const ranked = signals.map((signal, originalIndex) => {
    const searchable = normalizeSearchText([
      signal.type,
      signal.category,
      signal.pillar,
      signal.title,
      signal.summary,
      signal.implication,
      signal.whyItMatters,
    ].filter(Boolean).join(" "));
    let priority = 0;

    // Rank only from fields that exist in RivalMap's canonical signal schema.
    if (signal.whyItMatters?.trim()) priority += 5;
    if (signal.implication?.trim()) priority += 3;
    if (signal.evidence?.length) priority += Math.min(signal.evidence.length, 3) * 2;
    if (signal.source?.url) priority += 1;
    if (/acquisition|acquire|merger|m a|regulat|fine|penalt|lawsuit|investigation|sanction|contract award|major contract|market entry/.test(searchable)) priority += 4;
    if (/expansion|new facility|capacity|investment|partnership|product launch|new service|earnings|revenue|funding|leadership appointment/.test(searchable)) priority += 2;
    if ((signal.summary || "").length > 140) priority += 1;

    return { signal, priority, originalIndex };
  }).sort((a, b) => b.priority - a.priority || a.originalIndex - b.originalIndex);

  const seen = new Set<string>();
  return ranked.filter(({ signal }) => {
    const key = normalizeSearchText(signal.company.name + " " + signal.title);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 3).map(({ signal }) => signal);
}

function smoothLine(points: Array<{ x: number; y: number }>) {
  if (!points.length) return "";
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    const middle = (previous.x + current.x) / 2;
    path += ` C ${middle} ${previous.y}, ${middle} ${current.y}, ${current.x} ${current.y}`;
  }
  return path;
}

function SignalActivityChart({
  chartIntelligence,
  dateBasis,
  onOpenExplorer,
}: {
  chartIntelligence: IntelligenceSignal[];
  dateBasis: "detected" | "event";
  onOpenExplorer: () => void;
}) {
  const [visibleSeries, setVisibleSeries] = useState<TrendKey[]>(["signals", "moves", "opportunities", "risks"]);
  const [expanded, setExpanded] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const closeExpanded = () => {
    setExpanded(false);
    setHoveredIndex(null);
  };
  const plot = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(600);

  const buckets = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(today);
    start.setDate(start.getDate() - 29);
    const dayMs = 24 * 60 * 60 * 1000;
    const days = Array.from({ length: 30 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
    const counts: Record<TrendKey, number[]> = {
      signals: Array.from({ length: 30 }, () => 0),
      moves: Array.from({ length: 30 }, () => 0),
      opportunities: Array.from({ length: 30 }, () => 0),
      risks: Array.from({ length: 30 }, () => 0),
    };
    const recordsByDay: IntelligenceSignal[][] = Array.from({ length: 30 }, () => []);

    chartIntelligence.forEach((signal) => {
      const rawDate = dateBasis === "detected"
        ? signal.detectedAt ?? signal.date
        : signal.source?.publishedAt ?? signal.date;
      const parsed = parseSignalDate(rawDate);
      if (!parsed) return;
      const date = new Date(parsed);
      date.setHours(0, 0, 0, 0);
      const index = Math.floor((date.getTime() - start.getTime()) / dayMs);
      if (index < 0 || index >= 30) return;
      counts.signals[index] += 1;
      recordsByDay[index].push(signal);
      if (matchesMove(signal)) counts.moves[index] += 1;
      if (matchesOpportunity(signal)) counts.opportunities[index] += 1;
      if (matchesRisk(signal)) counts.risks[index] += 1;
    });

    return days.map((date, index) => ({
      date,
      label: date.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
      ...Object.fromEntries(Object.entries(counts).map(([key, values]) => [key, values[index]])) as Record<TrendKey, number>,
      records: recordsByDay[index],
    }));
  }, [chartIntelligence, dateBasis]);

  const active = TREND_SERIES.filter((series) => visibleSeries.includes(series.key));
  const maximum = Math.max(1, ...buckets.flatMap((bucket) => active.map((series) => bucket[series.key])));
  const yMax = Math.max(4, Math.ceil(maximum / 4) * 4);
  const xStart = 38;
  const xEnd = width - 28;
  const step = (xEnd - xStart) / 29;
  const yTop = 20;
  const yBottom = 216;
  const chartHeight = yBottom - yTop;
  const pointsBySeries = Object.fromEntries(active.map((series) => [
    series.key,
    buckets.map((bucket, index) => ({
      x: xStart + (index * (xEnd - xStart)) / 29,
      y: yBottom - (bucket[series.key] / yMax) * chartHeight,
      value: bucket[series.key],
      date: bucket.label,
    })),
  ])) as Record<TrendKey, Array<{ x: number; y: number; value: number; date: string }>>;
  const hasData = buckets.some((bucket) => bucket.signals > 0);
  const totals = Object.fromEntries(TREND_SERIES.map((series) => [
    series.key,
    buckets.reduce((sum, bucket) => sum + bucket[series.key], 0),
  ])) as Record<TrendKey, number>;
  const peak = buckets.reduce((best, bucket) => bucket.signals > best.signals ? bucket : best, buckets[0] || { signals: 0, label: "—" });
  const firstHalf = buckets.slice(0, 15).reduce((sum, bucket) => sum + bucket.signals, 0);
  const secondHalf = buckets.slice(15).reduce((sum, bucket) => sum + bucket.signals, 0);
  const change = firstHalf > 0 ? Math.round(((secondHalf - firstHalf) / firstHalf) * 100) : null;
  const insight = `Over the last 30 days, ${totals.signals.toLocaleString()} matching signals were recorded. The highest single-day volume was ${peak.signals.toLocaleString()} on ${peak.label}. Of the total, ${totals.moves.toLocaleString()} records matched competitor-movement terms, ${totals.opportunities.toLocaleString()} matched opportunity terms and ${totals.risks.toLocaleString()} matched risk terms. ${change === null ? "There is not enough activity in the first half of the period to calculate a reliable half-to-half change." : `Signal volume in the second 15-day period was ${Math.abs(change)}% ${change >= 0 ? "higher" : "lower"} than the first 15 days.`} These classifications are tag/keyword indicators, not AI-generated scores.`;

  const toggleSeries = (key: TrendKey) => {
    setVisibleSeries((current) => current.includes(key)
      ? current.filter((item) => item !== key)
      : [...current, key]);
  };

  const showPlot = hasData && active.length > 0;
  useEffect(() => {
    const svg = plot.current;
    if (!svg) return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.max(200, Math.round(entry.contentRect.width)));
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, [expanded, showPlot]);

  const chartGraphic = showPlot ? (
    <div className="relative">
    <svg
      ref={plot}
      viewBox={`0 0 ${width} 260`}
      role="group"
      aria-label="Rolling 30-day daily intelligence chart. Hover or focus a day to inspect all series; click to expand."
      onClick={() => setExpanded(true)}
      onMouseLeave={() => { if (!expanded) setHoveredIndex(null); }}
      className="mt-1 h-[260px] w-full cursor-zoom-in overflow-visible"
    >
      <title>Click to expand the 30-day intelligence activity chart</title>
      <defs>
        {TREND_SERIES.map((series) => (
          <linearGradient key={series.key} id={`rm-line-fill-${series.key}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={series.color} stopOpacity=".20" />
            <stop offset="100%" stopColor={series.color} stopOpacity="0" />
          </linearGradient>
        ))}
      </defs>
      {[0, 1, 2, 3, 4].map((tick) => {
        const y = yBottom - (tick / 4) * chartHeight;
        const value = Math.round((tick / 4) * yMax);
        return (
          <g key={tick}>
            <line x1={xStart} x2={xEnd} y1={y} y2={y} stroke="var(--border)" strokeDasharray="3 6" />
            <text x="30" y={y + 3} textAnchor="end" fill="var(--text-secondary)" fontSize="12">{value}</text>
          </g>
        );
      })}
      {active.map((series) => {
        const points = pointsBySeries[series.key] || [];
        return (
          <g key={series.key}>
            <path d={smoothLine(points)} fill="none" stroke={series.color} strokeWidth={series.key === "signals" ? 3.5 : 2.8} strokeLinecap="round" strokeLinejoin="round" opacity=".96" />
            {points.filter((_, index) => index % 5 === 0 || index === 29).map((point, index) => (
              <circle key={index} cx={point.x} cy={point.y} r={expanded ? "4.2" : "3.2"} fill="var(--surface)" stroke={series.color} strokeWidth="2">
                <title>{`${series.label}: ${point.value} on ${point.date}`}</title>
              </circle>
            ))}
          </g>
        );
      })}
      <g aria-label="Daily hover targets">
        {buckets.map((bucket, index) => {
          const x = xStart + (index * (xEnd - xStart)) / 29;
          const isActiveDay = hoveredIndex === index;
          return (
            <rect
              key={bucket.label}
              className="rm-chart-day-target"
              x={x - step / 2}
              y={yTop}
              width={step}
              height={chartHeight}
              rx="7"
              fill={isActiveDay ? "var(--accent-soft)" : "transparent"}
              fillOpacity={isActiveDay ? ".72" : "0"}
              stroke={isActiveDay ? "var(--action-primary)" : "transparent"}
              strokeWidth={isActiveDay ? "1.25" : "0"}
              strokeOpacity=".42"
              role="button"
              tabIndex={0}
              aria-label={bucket.label + ": " + bucket.signals + " total signals, " + bucket.moves + " competitor moves, " + bucket.opportunities + " opportunities, " + bucket.risks + " strategic risks"}
              onMouseEnter={() => setHoveredIndex(index)}
              onFocus={() => setHoveredIndex(index)}
              onBlur={() => { if (!expanded) setHoveredIndex(null); }}
              onClick={() => setExpanded(true)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setHoveredIndex(index);
                  setExpanded(true);
                }
              }}
            />
          );
        })}
      </g>
      {hoveredIndex !== null && (
        <>
          <line
            x1={xStart + (hoveredIndex * (xEnd - xStart)) / 29}
            x2={xStart + (hoveredIndex * (xEnd - xStart)) / 29}
            y1={yTop}
            y2={yBottom}
            stroke="var(--action-primary)"
            strokeDasharray="3 5"
            strokeWidth="1.5"
            strokeOpacity=".72"
            pointerEvents="none"
          />
          <circle
            cx={xStart + (hoveredIndex * (xEnd - xStart)) / 29}
            cy={yTop}
            r="4"
            fill="var(--action-primary)"
            stroke="var(--surface)"
            strokeWidth="1.5"
            pointerEvents="none"
          />
        </>
      )}
      {(width < 350 ? [0, 14, 29] : [0, 7, 14, 21, 29]).map((index) => (
        <text key={index} x={xStart + (index * (xEnd - xStart)) / 29} y="244" textAnchor="middle" fill="var(--text-secondary)" fontSize="12" fontWeight="600">{buckets[index].label}</text>
      ))}
    </svg>
    {expanded && hoveredIndex !== null && (
      <div className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12px] font-black uppercase tracking-[0.12em] text-[var(--text-primary)]">{buckets[hoveredIndex].label}</p>
          <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-extrabold text-[var(--accent)]">{buckets[hoveredIndex].records.length} updates</span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 border-b border-[var(--border)] pb-2">
          {active.map((series) => (
            <div key={series.key} className="flex items-center justify-between gap-2 text-[12px]">
              <span className="flex min-w-0 items-center gap-1.5 text-[var(--text-secondary)]"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: series.color }} /><span className="truncate">{series.label}</span></span>
              <strong className="tabular-nums text-[var(--text-primary)]">{buckets[hoveredIndex][series.key]}</strong>
            </div>
          ))}
        </div>
        <div className="mt-2">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <p className="text-[12px] font-black uppercase tracking-[0.13em] text-[var(--text-primary)]">Key updates that day</p>
            <span className="text-[11px] font-semibold text-[var(--text-secondary)]">Top 3</span>
          </div>
          {rankDailyUpdates(buckets[hoveredIndex].records).length ? (
            <div className="space-y-2">
              {rankDailyUpdates(buckets[hoveredIndex].records).map((signal) => (
                <article key={signal.id} className="border-t border-[var(--border)] pt-2 first:border-t-0 first:pt-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[12px] font-black text-[var(--accent)]">{signal.company.name}</span>
                    <span className="shrink-0 rounded-full bg-[var(--surface-muted)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--text-secondary)]">{signal.type || signal.category || signal.pillar}</span>
                  </div>
                  <p className="mt-0.5 text-[12px] font-extrabold leading-snug text-[var(--text-primary)]">{signal.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-[12px] leading-relaxed text-[var(--text-secondary)]">{signal.whyItMatters || signal.implication || signal.summary || "No business implication has been added to this record."}</p>
                  {signal.source?.url && (
                    <a href={signal.source.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex text-[11px] font-extrabold text-[var(--accent)] hover:underline">
                      {signal.source.name ? "Source: " + signal.source.name : "Open source"} ↗
                    </a>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <p className="py-2 text-[12px] text-[var(--text-secondary)]">No matching source records for this day.</p>
          )}
          <p className="mt-2 border-t border-[var(--border)] pt-1.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">Updates are prioritised using available business-implication text, event wording and evidence links—not an AI-generated impact score.</p>
        </div>
      </div>
    )}
    </div>
  ) : (
    <div className="mt-3 flex h-[220px] items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-muted)] text-center">
      <div><Activity className="mx-auto h-6 w-6 text-[var(--text-secondary)]" /><p className="mt-2 text-[14px] font-bold text-[var(--text-primary)]">{hasData ? "Select at least one indicator" : "No signals in the last 30 days"}</p><p className="mt-1 text-[12px] text-[var(--text-secondary)]">The chart follows the current search and facet filters.</p></div>
    </div>
  );

  return (
    <>
      <section className="relative h-full overflow-hidden rounded-[19px] border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-[var(--card-shadow)] sm:p-4">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[var(--accent-soft)] opacity-55 blur-3xl" />
        <div className="relative">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <PanelHeader eyebrow="Market movement · 30 days" title="Intelligence activity" detail={`Last 30 days by ${dateBasis === "detected" ? "detection" : "publication"} date, regardless of selected period.`} action={<button type="button" onClick={() => setExpanded(true)} className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-1 text-[12px] font-bold text-[var(--text-secondary)] hover:text-[var(--accent)]"><Maximize2 className="h-3 w-3" /> Expand</button>} />
            <button type="button" onClick={onOpenExplorer} className="inline-flex items-center gap-1 text-[12px] font-extrabold text-[var(--accent)] hover:underline">Explore <ArrowUpRight className="h-3 w-3" /></button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {TREND_SERIES.map((series) => {
              const selected = visibleSeries.includes(series.key);
              return (
                <button key={series.key} type="button" onClick={() => toggleSeries(series.key)} aria-pressed={selected} className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[12px] font-bold transition ${selected ? "border-[var(--border-strong)] bg-[var(--surface-muted)] text-[var(--text-primary)]" : "border-transparent bg-transparent text-[var(--text-secondary)] opacity-60"}`}>
                  <span className="h-2 w-2 rounded-full" style={{ background: series.color, opacity: selected ? 1 : .35 }} />
                  {series.label}
                  <span className="tabular-nums text-[var(--text-secondary)]">{hoveredIndex === null || expanded ? totals[series.key] : buckets[hoveredIndex][series.key]}</span>
                </button>
              );
            })}
          </div>

          <p className="mt-2 text-[12px] font-semibold text-[var(--text-secondary)]">
            {hoveredIndex === null || expanded ? "30-day totals · Hover or focus a day for counts" : `Showing counts for ${buckets[hoveredIndex].label}`}
          </p>
          <div className={expanded ? "h-[264px]" : ""}>{!expanded && chartGraphic}</div>
          {hasData && (
            <p className="mt-2 rounded-xl bg-[var(--surface-muted)] px-3 py-2 text-[13px] text-[var(--text-secondary)]">
              Peak activity was <strong>{peak.signals} signals on {peak.label}</strong>.
              {change !== null && ` In the last 15 days, volume ${change === 0 ? "was unchanged" : (change > 0 ? "rose " : "fell ") + Math.abs(change) + "%"} compared with the previous 15 days.`}
            </p>
          )}
        </div>
      </section>
      <ChartModal open={expanded} onClose={closeExpanded} title="Intelligence activity" subtitle="Select a day to see its records below the chart." insight={insight}>
        <div className="mb-3 flex flex-wrap gap-2">
          {TREND_SERIES.map((series) => (
            <button key={series.key} type="button" onClick={() => toggleSeries(series.key)} aria-pressed={visibleSeries.includes(series.key)} className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-[13px] font-bold ${visibleSeries.includes(series.key) ? "border-[var(--border-strong)] bg-[var(--surface-muted)]" : "border-[var(--border)] opacity-55"}`}>
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: series.color }} />{series.label}<strong>{totals[series.key]}</strong>
            </button>
          ))}
        </div>
        <div className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-5">{chartGraphic}</div>
      </ChartModal>
    </>
  );
}

function SignalMixChart({ themeCounts, total, onSelectSignal }: {
  themeCounts: CountEntry[];
  total: number;
  onSelectSignal: (type: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [hoveredSlice, setHoveredSlice] = useState<number | null>(null);
  const slices = useMemo(() => {
    const top = themeCounts.slice(0, 5);
    const remainder = themeCounts.slice(5).reduce((sum, [, count]) => sum + count, 0);
    return [...top, ...(remainder ? [["Other", remainder] as CountEntry] : [])];
  }, [themeCounts]);
  const topCategory = slices[0];
  const secondCategory = slices[1];
  const topShare = total && topCategory ? Math.round((topCategory[1] / total) * 100) : 0;
  const focusedSlice = hoveredSlice === null ? null : slices[hoveredSlice];
  const insight = topCategory
    ? `${topCategory[0]} is the largest category with ${topCategory[1].toLocaleString()} records (${topShare}% of the current view).${secondCategory ? ` ${secondCategory[0]} follows with ${secondCategory[1].toLocaleString()} records.` : ""} The distribution reflects source tagging and classification in the current filtered dataset; category share is not a measure of market size.`
    : "No signal categories are available in the current filtered dataset.";

  const radius = 53;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const donut = (
    <div className={`relative mx-auto shrink-0 ${expanded ? "aspect-square w-[min(42vh,360px,64vw)]" : "h-[132px] w-[132px]"}`}>
      <svg viewBox="0 0 140 140" role="img" aria-label="Signal category distribution donut chart" className="h-full w-full -rotate-90">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="var(--surface-subtle)" strokeWidth={expanded ? "11" : "15"} />
        {slices.map(([name, count], index) => {
          const length = total > 0 ? (count / total) * circumference : 0;
          const currentOffset = offset;
          offset += length;
          return (
            <circle key={name} cx="70" cy="70" r={radius} fill="none" stroke={CHART_COLORS[index % CHART_COLORS.length]} strokeLinecap="round" strokeDasharray={`${Math.max(0, length - 2)} ${circumference}`} strokeDashoffset={-currentOffset}
            strokeWidth={hoveredSlice === index ? (expanded ? "15" : "18") : (expanded ? "11" : "15")}
            role="button"
            tabIndex={0}
            aria-label={name + ": " + count + " signals, " + (total ? Math.round((count / total) * 100) : 0) + " percent"}
            onMouseEnter={() => setHoveredSlice(index)}
            onMouseLeave={() => setHoveredSlice(null)}
            onFocus={() => setHoveredSlice(index)}
            onBlur={() => setHoveredSlice(null)}>
              <title>{`${name}: ${count} signals`}</title>
            </circle>
          );
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-2 text-center">
        {focusedSlice ? (
          <>
            <span className="max-w-[65%] truncate text-[12px] font-extrabold leading-tight text-[var(--text-secondary)]">{focusedSlice[0]}</span>
            <span className={`mt-0.5 font-display font-black leading-none tracking-tight text-[var(--text-primary)] ${expanded ? "text-[34px]" : "text-[19px]"}`}>{focusedSlice[1].toLocaleString()}</span>
            <span className="mt-0.5 text-[12px] font-black text-[var(--accent)]">{total ? Math.round((focusedSlice[1] / total) * 100) : 0}% share</span>
          </>
        ) : (
          <>
            <span className={`font-display font-black leading-none tracking-tight text-[var(--text-primary)] ${expanded ? "text-[42px]" : "text-[23px]"}`}>{total.toLocaleString()}</span>
            <span className="mt-1 text-[12px] font-black uppercase tracking-wide text-[var(--text-secondary)]">Signals</span>
          </>
        )}
      </div>
    </div>
  );

  const legend = (
    <div className={`w-full min-w-0 ${expanded ? "space-y-3" : "space-y-1.5"}`}>
      {slices.length ? slices.map(([name, count], index) => {
        const percentage = total ? Math.round((count / total) * 100) : 0;
        return (
          <button key={name} type="button" onClick={() => name !== "Other" && onSelectSignal(name)} disabled={name === "Other"} className={`group flex w-full items-center gap-2 text-left disabled:cursor-default ${expanded ? "rounded-xl px-3 py-2.5 hover:bg-[var(--surface-muted)]" : ""}`}
            onMouseEnter={() => setHoveredSlice(index)}
            onMouseLeave={() => setHoveredSlice(null)}
            onFocus={() => setHoveredSlice(index)}
            onBlur={() => setHoveredSlice(null)}>
            <span className={`shrink-0 rounded-[4px] ${expanded ? "h-3 w-3" : "h-2.5 w-2.5"}`} style={{ background: CHART_COLORS[index % CHART_COLORS.length] }} />
            <span className={`min-w-0 flex-1 break-words font-bold text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] ${expanded ? "text-[12px]" : "text-[12px]"}`}>{name}</span>
            <span className={`font-black tabular-nums text-[var(--text-primary)] ${expanded ? "text-[12px]" : "text-[12px]"}`}>{percentage}%</span>
            <span className={`text-right font-semibold tabular-nums text-[var(--text-secondary)] ${expanded ? "w-12 text-[14px]" : "w-7 text-[12px]"}`}>{count}</span>
          </button>
        );
      }) : <p className="text-[13px] text-[var(--text-secondary)]">No categories available.</p>}
    </div>
  );

  return (
    <>
      <section className="relative h-full overflow-hidden rounded-[19px] border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-[var(--card-shadow)] sm:p-4">
        <div className="pointer-events-none absolute -bottom-20 -right-16 h-48 w-48 rounded-full bg-[var(--info-soft)] opacity-70 blur-3xl" />
        <div className="relative">
          <PanelHeader eyebrow="Signal composition" title="Where attention is moving" detail="Share of intelligence by detected category." action={<button type="button" onClick={() => setExpanded(true)} className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-1 text-[12px] font-bold text-[var(--text-secondary)] hover:text-[var(--accent)]"><Maximize2 className="h-3 w-3" /> Expand</button>} />
          <div className="mt-3 flex flex-col items-center gap-2">
            <button type="button" onClick={() => setExpanded(true)} aria-label="Expand signal composition graph" className="cursor-zoom-in rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]">{donut}</button>
            {legend}
          </div>
          <p className="mt-2 rounded-xl bg-[var(--surface-muted)] px-3 py-2 text-[13px] leading-[1.6] text-[var(--text-secondary)]">{topCategory ? `${topCategory[0]} accounts for ${topShare}% of signals in this view.` : insight}</p>
        </div>
      </section>
      <ChartModal open={expanded} onClose={() => setExpanded(false)} title="Signal composition" subtitle="Distribution of matching records by detected category" insight={insight}>
        <div className="grid grid-cols-1 items-center gap-5 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-4 md:grid-cols-[minmax(260px,.85fr)_minmax(0,1.15fr)] md:p-7">
          <button type="button" onClick={() => setExpanded(false)} aria-label="Close expanded chart" className="mx-auto cursor-zoom-out rounded-full">{donut}</button>
          {legend}
        </div>
      </ChartModal>
    </>
  );
}

function CompetitivePulse({ competitorRows, onSelectCompetitor }: {
  competitorRows: CompetitorEntry[];
  onSelectCompetitor: (name: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const max = Math.max(1, ...competitorRows.map((row) => row.signalCount));
  const displayedTotal = competitorRows.reduce((sum, row) => sum + row.signalCount, 0);
  const leader = competitorRows[0];
  const leaderShare = displayedTotal && leader ? Math.round((leader.signalCount / displayedTotal) * 100) : 0;
  const insight = leader
    ? `${leader.name} leads the tracked competitors shown with ${leader.signalCount.toLocaleString()} matching signals, representing ${leaderShare}% of the displayed top-${competitorRows.length} competitor signal volume. Compare the remaining bars to see relative observed activity. Signal counts reflect source coverage and do not imply market share, revenue or overall competitive strength.`
    : "No tracked competitor activity is available in the current filtered dataset.";

  const bars = (
    <div className={`w-full ${expanded ? "space-y-5" : "space-y-2.5"}`}>
      {competitorRows.length ? competitorRows.map((competitor, index) => (
        <div key={competitor.slug} className={`relative ${expanded ? "rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4" : ""}`}>
          <div className="mb-1 flex items-center justify-between gap-2">
            <button type="button" onClick={() => { onSelectCompetitor(competitor.name); setExpanded(false); }} className="group flex min-w-0 items-center gap-2.5 text-left">
              <span className={`flex shrink-0 items-center justify-center rounded-lg font-black text-white ${expanded ? "h-8 w-8 text-[13px]" : "h-6 w-6 text-[12px]"}`} style={{ background: CHART_COLORS[index % CHART_COLORS.length] }}>{index + 1}</span>
              <CompanyLogo name={competitor.name} domain={competitor.domain} logoUrl={competitor.logoUrl} size={expanded ? 30 : 22} compact />
              <span className="min-w-0 break-words text-[13px] font-bold text-[var(--text-primary)] group-hover:underline">{competitor.name}</span>
              {expanded && competitor.isPrimary && <span className="text-[12px] font-black uppercase tracking-wide text-[var(--accent)]">Primary</span>}
            </button>
            <span className="flex shrink-0 items-center gap-1.5"><span className={`font-black tabular-nums text-[var(--text-primary)] ${expanded ? "text-[14px]" : "text-[13px]"}`}>{competitor.signalCount}</span>{competitor.growthLabel && <span className={`rounded-full px-1.5 py-0.5 font-black ${expanded ? "text-[12px]" : "text-[11px]"} ${competitor.growthPositive === false ? "bg-[var(--negative-soft)] text-[var(--negative)]" : "bg-[var(--positive-soft)] text-[var(--positive)]"}`}>{competitor.growthLabel}</span>}</span>
          </div>
          <button type="button" onClick={() => setExpanded(true)} aria-label={`Expand competitor activity chart for ${competitor.name}`} className={`block w-full overflow-hidden rounded-full bg-[var(--surface-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${expanded ? "h-4" : "h-2"}`} title={competitor.name + ": " + competitor.signalCount + " matching signals"}>
            <span className="block h-full rounded-full transition-all duration-500" style={{ width: `${Math.max(2, (competitor.signalCount / max) * 100)}%`, background: CHART_COLORS[index % CHART_COLORS.length] }} />
          </button>
          {expanded && (
            <div className="mt-2 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-2 text-[12px] leading-relaxed text-[var(--text-secondary)]">
              <span className="font-extrabold text-[var(--text-primary)]">Rank #{index + 1}</span>
              <span className="mx-1.5 text-[var(--text-secondary)]">·</span>
              {competitor.signalCount.toLocaleString()} matching signals
              <span className="mx-1.5 text-[var(--text-secondary)]">·</span>
              {displayedTotal ? Math.round((competitor.signalCount / displayedTotal) * 100) : 0}% of displayed top competitors
              {competitor.growthLabel && <span className={`ml-1.5 font-black ${competitor.growthPositive === false ? "text-[var(--negative)]" : "text-[var(--positive)]"}`}>{competitor.growthLabel} vs prior period</span>}
            </div>
          )}
        </div>
      )) : <p className="py-8 text-center text-[13px] text-[var(--text-secondary)]">No tracked competitor activity in this view.</p>}
    </div>
  );

  return (
    <>
      <section className="relative h-full overflow-hidden rounded-[19px] border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-[var(--card-shadow)] sm:p-4">
        <PanelHeader eyebrow="Competitive pulse" title="Competitor activity" detail="Tracked competitors ranked by matching signals." action={<button type="button" onClick={() => setExpanded(true)} className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-1 text-[12px] font-bold text-[var(--text-secondary)] hover:text-[var(--accent)]"><Maximize2 className="h-3 w-3" /> Expand</button>} />
        <div className="mt-3">{bars}</div>
        <p className="mt-2 rounded-xl bg-[var(--surface-muted)] px-3 py-2 text-[13px] leading-[1.6] text-[var(--text-secondary)]">{leader ? `${leader.name} accounts for ${leaderShare}% of signals among the competitors shown.` : insight}</p>
      </section>
      <ChartModal open={expanded} onClose={() => setExpanded(false)} title="Competitor activity" subtitle="Ranked signal volume across tracked competitors in the current view" insight={insight}>
        <div className="rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">{bars}</div>
      </ChartModal>
    </>
  );
}

function GeographicPulse({ geographyCounts, onSelectGeography }: {
  geographyCounts: CountEntry[];
  onSelectGeography: (geography: string) => void;
}) {
  const max = Math.max(1, ...geographyCounts.map(([, count]) => count));
  return (
    <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-[var(--card-shadow)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Globe2 className="h-4 w-4 text-[var(--accent)]" />
          <span className="text-[12px] font-black uppercase tracking-[0.15em] text-[var(--text-primary)]">Market footprint</span>
        </div>
        <span className="text-[12px] font-medium text-[var(--text-secondary)]">Signal records by reported geography</span>
      </div>
      {geographyCounts.length ? (
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
          {geographyCounts.slice(0, 5).map(([name, count], index) => (
            <button key={name} type="button" onClick={() => onSelectGeography(name)} className="group flex min-w-0 items-center gap-2 rounded-xl bg-[var(--surface-muted)] px-2.5 py-2 text-left transition hover:bg-[var(--accent-soft)]">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: CHART_COLORS[index % CHART_COLORS.length] }} />
              <span className="min-w-0 flex-1 break-words text-[12px] font-bold text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">{name}</span>
              <span className="text-[13px] font-black tabular-nums text-[var(--text-primary)]">{count}</span>
              <span className="hidden h-1 w-9 shrink-0 sm:block overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                <span className="block h-full rounded-full" style={{ width: `${Math.max(3, (count / max) * 100)}%`, background: CHART_COLORS[index % CHART_COLORS.length] }} />
              </span>
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-[12px] text-[var(--text-secondary)]">Geography will appear when source records include a location.</p>
      )}
    </section>
  );
}

export default function CommandCentreVisuals(props: Props) {
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-1 gap-3 @[660px]:grid-cols-2 @[1220px]:grid-cols-[1.8fr_1fr_1fr]">
        <div className="min-w-0 @[660px]:col-span-2 @[1220px]:col-span-1">
          <SignalActivityChart chartIntelligence={props.chartIntelligence} dateBasis={props.dateBasis} onOpenExplorer={props.onOpenExplorer} />
        </div>
        <div className="min-w-0">
          <SignalMixChart themeCounts={props.themeCounts} total={props.intelligence.length} onSelectSignal={props.onSelectSignal} />
        </div>
        <div className="min-w-0">
          <CompetitivePulse competitorRows={props.competitorRows} onSelectCompetitor={props.onSelectCompetitor} />
        </div>
      </div>
      <GeographicPulse geographyCounts={props.geographyCounts} onSelectGeography={props.onSelectGeography} />
    </div>
  );
}
