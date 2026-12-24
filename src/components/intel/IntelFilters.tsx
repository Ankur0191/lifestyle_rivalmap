"use client";

import type { FilterState } from "@/lib/types";
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Filter, Check } from "lucide-react";
import {
  COMPETITORS,
  SIGNALS,
  GEOGRAPHIES,
  BUSINESS_LINES,
  FUNCTIONS,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

type FilterDropdownProps = {
  compact?: boolean;
  label: string;
  options: readonly string[];
  activeValues: string[];
  onChange: (val: string[]) => void;
};

function FilterDropdown({ compact, label, options, activeValues, onChange }: FilterDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });

  const defaultOption = options[0];

  const toggleMenu = () => {
    if (!isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const width = Math.min(Math.max(rect.width, 220), window.innerWidth - 16);
      setCoords({
        top: Math.max(8, Math.min(rect.bottom + 8, window.innerHeight - 264)),
        left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)),
        width,
      });
    }
    setIsOpen(!isOpen);
  };

  useEffect(() => {
    if (!isOpen) return;
    const close = () => setIsOpen(false);
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", escape);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("keydown", escape);
      window.removeEventListener("resize", close);
    };
  }, [isOpen]);

  const handleSelect = (option: string) => {
    if (option === defaultOption) {
      onChange([]);
    } else {
      if (activeValues.includes(option)) {
        onChange(activeValues.filter((v) => v !== option));
      } else {
        onChange([...activeValues, option]);
      }
    }
  };

  const getDisplayText = () => {
    if (activeValues.length === 0) return defaultOption;
    if (activeValues.length === 1) return activeValues[0];
    return `${activeValues.length} Selected`;
  };

  const isActive = activeValues.length > 0;

  return (
    <div className="inline-block shrink-0">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={isOpen}
        onClick={toggleMenu}
        className={cn(
          "inline-flex items-center gap-2 justify-center rounded-lg border px-3.5 py-1.5 text-[12px] font-bold shadow-sm transition-colors",
          isActive
            ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)]/5 text-[var(--color-brand-primary)]"
            : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
        )}
      >
        <span className={compact ? "font-semibold" : "text-gray-400 font-semibold"}>
          {label}{(!compact || isActive) && ":"}
        </span>
        {(!compact || isActive) && (
          <span className="max-w-[100px] truncate" title={getDisplayText()}>{getDisplayText()}</span>
        )}
        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="w-[14px] h-[14px] opacity-50" />
        </motion.div>
      </button>

      {typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {isOpen && (
            <>
              <div className="fixed inset-0 z-[100]" onClick={() => setIsOpen(false)} />
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.15 }}
                style={{
                  top: coords.top,
                  left: coords.left,
                  width: coords.width,
                }}
                className="fixed z-[110] rounded-lg bg-white shadow-xl ring-1 ring-black ring-opacity-5 focus:outline-none border border-gray-200 max-h-64 overflow-y-auto"
              >
                <div className="py-1">
                  {options.map((option) => {
                    const isSelected =
                      (option === defaultOption && activeValues.length === 0) ||
                      activeValues.includes(option);

                    return (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => handleSelect(option)}
                        className={cn(
                          "flex items-center justify-between w-full text-left px-3 py-2 text-[12px] font-bold hover:bg-gray-50 transition-colors",
                          isSelected
                            ? "text-[var(--color-brand-primary)] bg-gray-50"
                            : "text-gray-700"
                        )}
                      >
                        <span className="truncate pr-2">{option}</span>
                        {isSelected && <Check className="w-[14px] h-[14px] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}

export default function IntelFilters({
  filters,
  setFilters,
  resultCount,
  totalCount,
  compact = false,
}: {
  compact?: boolean;
  filters: FilterState;
  setFilters: (f: FilterState) => void;
  resultCount?: number;
  totalCount?: number;
}) {
  const activeFilterCount = [
    filters.competitor,
    filters.signal,
    filters.geography,
    filters.businessLine,
    filters.function,
  ].reduce((total, values) => total + (Array.isArray(values) ? values.length : 0), 0);

  const clearFilters = () => setFilters({
    ...filters,
    competitor: [],
    signal: [],
    geography: [],
    businessLine: [],
    function: [],
  });

  return (
    <div className="bg-white border-b border-gray-200 relative z-10 shadow-sm shrink-0">
      <div className={cn("flex items-center px-4 py-2.5", compact
        ? "flex-wrap gap-2"
        : "flex-nowrap gap-3 overflow-x-auto scrollbar-hide lg:px-10"
      )}>
        <div className="flex items-center gap-1.5 text-gray-400 font-bold text-[12px] shrink-0 mr-1 uppercase tracking-wider">
          <Filter className="w-3.5 h-3.5" />
          <span>Filters</span>
        </div>

        <FilterDropdown
          compact={compact}
          label="Competitor"
          options={COMPETITORS}
          activeValues={filters.competitor}
          onChange={(val) => setFilters({ ...filters, competitor: val })}
        />
        <FilterDropdown
          compact={compact}
          label="Signal"
          options={SIGNALS}
          activeValues={filters.signal}
          onChange={(val) => setFilters({ ...filters, signal: val })}
        />
        <FilterDropdown
          compact={compact}
          label="Geography"
          options={GEOGRAPHIES}
          activeValues={filters.geography}
          onChange={(val) => setFilters({ ...filters, geography: val })}
        />
        <FilterDropdown
          compact={compact}
          label="Business Line"
          options={BUSINESS_LINES}
          activeValues={filters.businessLine}
          onChange={(val) => setFilters({ ...filters, businessLine: val })}
        />
        <FilterDropdown
          compact={compact}
          label="Function"
          options={FUNCTIONS}
          activeValues={filters.function}
          onChange={(val) => setFilters({ ...filters, function: val })}
        />
        {resultCount !== undefined && totalCount !== undefined && (
          <span className="ml-auto shrink-0 whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-1 text-[12px] font-extrabold tabular-nums text-slate-600" aria-live="polite">
            {resultCount.toLocaleString()} of {totalCount.toLocaleString()} signals
          </span>
        )}
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-[11px] font-extrabold text-blue-700 transition-colors hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            aria-label={`Clear all ${activeFilterCount} active filters`}
          >
            Clear filters <span className="rounded-full bg-white px-1.5 py-0.5 tabular-nums">{activeFilterCount}</span>
          </button>
        )}
      </div>
    </div>
  );
}
