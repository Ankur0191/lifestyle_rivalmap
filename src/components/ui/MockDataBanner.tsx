import { AlertTriangle } from "lucide-react";

type Props = {
  /** compact=true renders a small inline badge instead of a full banner. */
  compact?: boolean;
};

/**
 * Shown on any intelligence section or chart that is rendering demo/mock data.
 * Never shown when isMock is false (real backend data).
 */
export function MockDataBanner({ compact = false }: Props) {
  if (compact) {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-100 px-2 py-0.5 rounded">
        <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
        Demo
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2 px-4 py-2.5 mb-4 bg-amber-50 border border-amber-100 rounded-xl">
      <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
      <span className="text-[11px] font-bold text-amber-700">
        Preview data — illustrative only. Not sourced from live market records.{" "}
        <span className="font-medium opacity-80">
          Connect approved sources to activate verified intelligence.
        </span>
      </span>
    </div>
  );
}
