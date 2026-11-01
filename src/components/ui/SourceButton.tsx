"use client";

import { useState, useRef } from "react";
import type { IntelligenceSource } from "@/lib/intelligence/types";
import { SourcePopover } from "./SourcePopover";

type Props = {
  source: IntelligenceSource;
};

/**
 * A small badge button that opens a SourcePopover on click.
 *
 * For demo records (source.type === "demo"): renders a static "Demo" pill —
 * no popover is opened since there is no real source to display.
 *
 * For real sources: teal badge that opens the evidence popover.
 */
export function SourceButton({ source }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Demo records: static pill, no interaction
  if (source.type === "demo") {
    return (
      <span
        className="inline-flex items-center gap-1 text-[10px] font-bold text-gray-400 bg-gray-100 rounded px-2 py-0.5 cursor-default select-none"
        title="Demo data — no real source"
      >
        Demo
      </span>
    );
  }

  return (
    <div className="relative inline-block">
      <button
        ref={buttonRef}
        onClick={() => setIsOpen(v => !v)}
        className="px-2 py-0.5 text-[10px] font-bold text-[#4BCBEB] bg-[#4BCBEB]/10 rounded border border-[#4BCBEB]/20 hover:bg-[#4BCBEB]/20 cursor-pointer transition-colors"
      >
        Source
      </button>

      {isOpen && (
        <SourcePopover
          source={source}
          onClose={() => setIsOpen(false)}
          anchorRef={buttonRef}
        />
      )}
    </div>
  );
}
