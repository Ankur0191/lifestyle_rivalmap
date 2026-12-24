"use client";

import { useResearch } from "@/components/layout/Research";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Activity, ArrowUpRight, BarChart3, Building2, ChevronRight, FileText, Globe2, LayoutDashboard, Network, Newspaper, Users, Workflow, Cpu } from "lucide-react";
import { cn } from "@/lib/utils";

export const SECTION_GROUPS = [
  { label: "Company", sections: [{ id: "overview", label: "Overview", icon: LayoutDashboard }, { id: "financials", label: "Financials", icon: BarChart3 }, { id: "governance", label: "Governance", icon: Building2 }] },
  { label: "Market activity", sections: [{ id: "news", label: "News & intelligence", icon: Newspaper }, { id: "ma", label: "M&A", icon: Workflow }, { id: "expansion", label: "Expansion", icon: Globe2 }] },
  { label: "Operating signals", sections: [{ id: "hiring", label: "Hiring", icon: Users }, { id: "technology", label: "Technology", icon: Cpu }, { id: "linkedin", label: "LinkedIn", icon: Network }, { id: "social", label: "Digital & social", icon: Activity }] },
  { label: "Outputs", sections: [{ id: "reports", label: "Reports", icon: FileText }] },
] as const;
export const SECTION_IDS = SECTION_GROUPS.flatMap(group => group.sections.map(section => section.id));
export type SectionId = typeof SECTION_IDS[number];

type Props = { activeSection: SectionId; slug: string; onNavigate: (id: SectionId) => void };
export default function SectionNavbar({ activeSection, slug, onNavigate }: Props) {
  const router = useRouter();
  const { companies } = useResearch();
  const navRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLButtonElement>('[aria-current="page"]');
    if (nav && active && nav.scrollWidth > nav.clientWidth) {
      const left = active.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft;
      nav.scrollLeft = Math.max(0, left - 16);
    }
  }, [activeSection]);
  const switcher = companies.some(c => c.slug === slug) && (
    <label className="block min-w-0">
      <span className="mb-1.5 hidden text-xs font-semibold text-slate-500 2xl:block">Switch company</span>
      <select aria-label="Switch company, keep current section" value={slug} className="w-full max-w-52 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-brand-primary" onChange={e => router.push("/competitors/" + encodeURIComponent(e.target.value) + "#" + activeSection)}>
        {companies.map(c => <option key={c.id} value={c.slug}>{c.name}</option>)}
      </select>
    </label>
  );
  return <nav aria-label="Competitor sections" className="sticky top-0 z-30 min-w-0 self-start rounded-xl border border-border bg-surface 2xl:top-3">
    <div className="flex flex-wrap items-center gap-2 p-3 2xl:block">{switcher}<span className="text-xs font-semibold text-slate-500 2xl:hidden">Explore company</span></div>
    <div ref={navRef} className="scrollbar-hide flex gap-2 overflow-x-auto border-t border-border p-2 2xl:block 2xl:space-y-4 2xl:border-0 2xl:p-3 2xl:pt-1">
      {SECTION_GROUPS.map(group => <div key={group.label} className="flex shrink-0 items-center gap-1 border-r border-border pr-2 last:border-0 2xl:block 2xl:border-0 2xl:pr-0">
        <p className="mb-1 hidden px-2 text-xs font-semibold text-slate-500 2xl:block">{group.label}</p>
        {group.sections.map(({id,label,icon:Icon}) => <button key={id} onClick={() => onNavigate(id)} aria-current={activeSection === id ? "page" : undefined} className={cn("flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-left text-sm font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-brand-primary 2xl:w-full 2xl:whitespace-normal", activeSection === id ? "bg-[var(--accent-soft)] text-brand-primary" : "text-slate-600 hover:bg-surface-muted hover:text-foreground")}>
          <Icon size={16} className="shrink-0" aria-hidden="true"/><span className="flex-1">{label}</span>{activeSection === id && <ChevronRight size={14} className="hidden shrink-0 2xl:block"/>}
        </button>)}
      </div>)}
    </div>
    <Link href="/competitors" className="hidden items-center gap-1 border-t border-border p-4 text-xs font-semibold text-slate-500 hover:text-brand-primary 2xl:flex">Competitor directory <ArrowUpRight size={14}/></Link>
  </nav>;
}
