"use client";

import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type CollapsibleSectionProps = {
  id: string;
  title: string;
  subtitle?: string;
  eyebrow?: string;
  accentClass?: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  headerRight?: React.ReactNode;
  themeClass?: string;
  darkHeader?: boolean;
};

function sectionPresentation(title: string) {
  const value = title.toLowerCase();
  if (value.includes("changed")) return { eyebrow: "02 / PUBLISHED SIGNALS", accent: "bg-cyan-500" };
  if (value.includes("landscape")) return { eyebrow: "03 / MARKET POSITION", accent: "bg-emerald-500" };
  if (value.includes("service") || value.includes("business mix")) return { eyebrow: "04 / PORTFOLIO MIX", accent: "bg-amber-500" };
  if (value.includes("expansion")) return { eyebrow: "05 / GEOGRAPHIC MOVES", accent: "bg-indigo-500" };
  if (value.includes("brief")) return { eyebrow: "01 / EXECUTIVE READOUT", accent: "bg-blue-500" };
  return { eyebrow: "MARKET INTELLIGENCE", accent: "bg-slate-500" };
}

export function CollapsibleSection({
  id,
  title,
  subtitle,
  eyebrow,
  accentClass,
  isOpen,
  onToggle,
  children,
  headerRight,
  themeClass = "bg-white border-slate-200",
  darkHeader = false,
}: CollapsibleSectionProps) {
  const presentation = sectionPresentation(title);
  const sectionEyebrow = eyebrow ?? presentation.eyebrow;
  const accent = accentClass ?? presentation.accent;

  return (
    <section
      id={id}
      className={cn(
        "w-full overflow-hidden rounded-2xl border bg-white transition-all duration-200",
        isOpen
          ? "border-slate-200 shadow-[0_3px_14px_rgba(15,23,42,0.045)]"
          : "border-slate-200 shadow-[0_1px_3px_rgba(15,23,42,0.025)] hover:border-slate-300",
        themeClass
      )}
    >
      <div className={cn("h-[3px] w-full", accent)} />

      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={`${id}-content`}
        onClick={onToggle}
        className={cn(
          "flex w-full items-center justify-between gap-4 px-5 text-left transition-colors sm:px-6",
          isOpen ? "py-4" : darkHeader ? "py-3.5 hover:bg-white/[0.04]" : "py-3.5 hover:bg-slate-50/70"
        )}
      >
        <div className="flex min-w-0 items-start gap-3.5">
          <span className={cn("mt-0.5 shrink-0 rounded-md border px-2 py-1 text-[8px] font-black tracking-[0.12em]", darkHeader ? "border-[#344654] bg-[#121F2A] text-[#91A1AE]" : "border-slate-200 bg-slate-50 text-slate-500")}>
            {sectionEyebrow}
          </span>
          <div className="min-w-0">
            <h2 className={cn("font-display text-[16px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[17px]", darkHeader ? "text-white" : "text-slate-950")}>
              {title}
            </h2>
            {subtitle && (
              <p className={cn("mt-1 max-w-3xl text-[10px] font-medium leading-relaxed sm:text-[11px]", darkHeader ? "text-slate-400" : "text-slate-500")}>
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {headerRight && <div className="hidden sm:block">{headerRight}</div>}
          <span className={cn("flex h-8 w-8 items-center justify-center rounded-full border transition", darkHeader ? "border-white/10 bg-white/[0.05] text-slate-400" : "border-slate-200 bg-white text-slate-400 group-hover:text-slate-700")}>
            <ChevronDown className={cn("h-4 w-4 transition-transform duration-300", isOpen && "rotate-180")} />
          </span>
        </div>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id={`${id}-content`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className={cn("border-t px-4 py-4 sm:px-5 sm:py-5 lg:px-6", darkHeader ? "border-white/10" : "border-slate-100")}>
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
