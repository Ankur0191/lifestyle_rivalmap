"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, ChevronRight, Orbit, Search } from "lucide-react";
import { intelligencePillars, type LifecycleStatus } from "@/lib/services";
import { StatusBadge } from "@/components/status-badge";

const filters: { label: string; value: "all" | LifecycleStatus }[] = [
  { label: "All pillars", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Under construction", value: "construction" },
  { label: "Live", value: "live" }
];

export function IntelligenceClient() {
  const [filter, setFilter] = useState<"all" | LifecycleStatus>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(intelligencePillars[0].id);

  const visible = useMemo(() => intelligencePillars.filter((pillar) => {
    return (filter === "all" || pillar.status === filter) &&
      `${pillar.name} ${pillar.description}`.toLowerCase().includes(query.toLowerCase());
  }), [filter, query]);

  const selected = intelligencePillars.find((pillar) => pillar.id === selectedId) ?? intelligencePillars[0];

  return (
    <div className="page-stack">
      <div className="page-intro">
        <div>
          <div className="eyebrow">INTELLIGENCE / SYSTEMS</div>
          <h1>Twelve perspectives.<br /><em>One connected picture.</em></h1>
          <p>Each pillar is an independently versioned intelligence service. All twelve share the same evidence, entity and orchestration foundation.</p>
        </div>
        <div className="intro-aside"><strong>12</strong><span>INTELLIGENCE PILLARS</span><small>11 analytical · 01 synthesis</small></div>
      </div>

      <div className="intelligence-explainer">
        <div className="explainer-orbit"><Orbit size={28} strokeWidth={1.3} /></div>
        <div><strong>Independent execution. Shared intelligence.</strong><p>Pillars publish structured findings into the shared intelligence layer. Executive Reports synthesises persisted findings from the other eleven pillars.</p></div>
        <span className="explainer-tag">ARCHITECTURE PRINCIPLE</span>
      </div>

      <div className="registry-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="Filter pillars by lifecycle">
          {filters.map((item) => <button key={item.value} className={filter === item.value ? "filter-tab active" : "filter-tab"} onClick={() => setFilter(item.value)}>{item.label}</button>)}
        </div>
        <label className="registry-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a pillar..." /></label>
      </div>

      <div className="pillar-layout">
        <div className="pillar-list">
          {visible.map((pillar, index) => (
            <button className={selectedId === pillar.id ? "pillar-row selected" : "pillar-row"} key={pillar.id} onClick={() => setSelectedId(pillar.id)}>
              <span className="pillar-index">{String(intelligencePillars.findIndex((item) => item.id === pillar.id) + 1).padStart(2, "0")}</span>
              <span className="pillar-row-copy"><strong>{pillar.name}</strong><small>{pillar.description}</small></span>
              <StatusBadge status={pillar.status} />
              <ChevronRight size={15} />
            </button>
          ))}
          {!visible.length && <div className="quiet-empty">No pillars match this filter.</div>}
        </div>

        <aside className="pillar-inspector">
          <div className="inspector-top"><span className="eyebrow">PILLAR INSPECTOR</span><span className="inspector-id">{selected.id}</span></div>
          <div className="inspector-symbol"><Orbit size={27} /></div>
          <div className="inspector-title"><h2>{selected.name}</h2><StatusBadge status={selected.status} /></div>
          <p className="inspector-description">{selected.description}</p>
          <div className="inspector-divider" />
          <div className="eyebrow">ANALYTICAL REMIT</div>
          <ul className="inspector-list">{selected.remit.map((item) => <li key={item}>{item}</li>)}</ul>
          <div className="eyebrow inspector-section-label">EXPECTED OUTPUTS</div>
          <ul className="inspector-list">{selected.expectedOutputs.map((item) => <li key={item}>{item}</li>)}</ul>
          <div className="inspector-meta">
            <div><span>Repository</span><strong>{selected.id}</strong></div>
            <div><span>Execution mode</span><strong>GitHub Actions / Hybrid</strong></div>
            <div><span>Data layer</span><strong>Shared Supabase</strong></div>
          </div>
          <a className="inspector-link" href="https://github.com/Ankur0191/lifestyle_rivalmap" target="_blank" rel="noreferrer">View main repository <ArrowUpRight size={14} /></a>
        </aside>
      </div>
    </div>
  );
}
