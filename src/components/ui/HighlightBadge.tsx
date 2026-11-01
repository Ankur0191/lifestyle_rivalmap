import type { IntelligenceImportance, IntelligenceSignalType } from "@/lib/intelligence/types";

type Props = {
  importance?: IntelligenceImportance;
  signalType?: IntelligenceSignalType;
  /** Shown as a tooltip title attribute. */
  reason?: string;
};

const BADGE_CONFIG: Record<
  string,
  { label: string; className: string }
> = {
  new:         { label: "NEW",         className: "bg-[#1BCFB4]/15 text-[#1BCFB4]" },
  risk:        { label: "RISK",        className: "bg-[#FE9496]/15 text-[#FE9496]" },
  watch:       { label: "WATCH",       className: "bg-amber-100 text-amber-700" },
  change:      { label: "CHANGE",      className: "bg-[#A05AFF]/15 text-[#A05AFF]" },
  opportunity: { label: "OPPORTUNITY", className: "bg-[#1BCFB4]/15 text-[#1BCFB4]" },
  positive:    { label: "POSITIVE",    className: "bg-[#1BCFB4]/15 text-[#1BCFB4]" },
  negative:    { label: "NEGATIVE",    className: "bg-[#FE9496]/15 text-[#FE9496]" },
  critical:    { label: "CRITICAL",    className: "bg-[#FE9496]/15 text-[#FE9496]" },
  high:        { label: "HIGH",        className: "bg-amber-100 text-amber-700" },
};

/**
 * Compact badge shown on intelligence rows to flag importance or signal type.
 * Returns null for normal/unset importance with no signal type — renders nothing.
 */
export function HighlightBadge({ importance, signalType, reason }: Props) {
  // Determine which badge to show — signalType takes priority
  const configKey =
    signalType ??
    (importance === "critical" ? "critical" : importance === "high" ? "high" : null);

  if (!configKey) return null;

  const config = BADGE_CONFIG[configKey];
  if (!config) return null;

  const badge = (
    <span
      className={`text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded ${config.className}`}
    >
      {config.label}
    </span>
  );

  if (reason) {
    return <span title={reason}>{badge}</span>;
  }

  return badge;
}
