"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, CheckCircle2, ChevronRight, CircleDot, Search, Shield, Wrench } from "lucide-react";
import { platformServices, intelligencePillars, type LifecycleStatus, type PlatformService, type IntelligencePillar } from "@/lib/services";
import { StatusBadge } from "@/components/status-badge";

type Service = (PlatformService | IntelligencePillar) & { category: "Platform capability" | "Intelligence pillar" };

const allServices: Service[] = [
  ...platformServices.map((service) => ({ ...service, category: "Platform capability" as const })),
  ...intelligencePillars.map((service) => ({ ...service, category: "Intelligence pillar" as const }))
];

const filters: { label: string; value: "all" | LifecycleStatus }[] = [
  { label: "All services", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Under construction", value: "construction" },
  { label: "Live", value: "live" }
];

export function RegistryClient() {
  const [filter, setFilter] = useState<"all" | LifecycleStatus>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Service | null>(null);

  const visible = useMemo(() => allServices.filter((service) => {
    const matchesStatus = filter === "all" || service.status === filter;
    const matchesQuery = `${service.name} ${service.description}`.toLowerCase().includes(query.toLowerCase());
    return matchesStatus && matchesQuery;
  }), [filter, query]);

  const platform = visible.filter((service) => service.category === "Platform capability");
  const pillars = visible.filter((service) => service.category === "Intelligence pillar");
  const selectedDependencies = selected && "dependencies" in selected
    ? selected.dependencies
    : ["Shared evidence", "Entity registry", "Job orchestration"];
  const selectedAcceptance = selected && "acceptance" in selected
    ? selected.acceptance
    : ["Repository established", "Worker contract implemented", "Collection and analysis tested", "Findings persisted with evidence", "Integration and recovery tested", "Production acceptance approved"];

  return (
    <div className="page-stack">
      <div className="page-intro">
        <div>
          <div className="eyebrow">SYSTEM / SERVICE REGISTRY</div>
          <h1>Know what is built.<br /><em>Know what comes next.</em></h1>
          <p>The live record of Rivalmap's platform capabilities and intelligence services. Lifecycle labels reflect implementation maturity, not temporary operational health.</p>
        </div>
        <div className="intro-aside"><strong>18</strong><span>TRACKED SERVICES</span><small>06 platform · 12 intelligence</small></div>
      </div>

      <div className="registry-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="Filter services by lifecycle">
          {filters.map((item) => (
            <button key={item.value} className={filter === item.value ? "filter-tab active" : "filter-tab"} onClick={() => setFilter(item.value)}>{item.label}</button>
          ))}
        </div>
        <label className="registry-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a service..." /></label>
      </div>

      <section className="registry-section">
        <div className="registry-section-title"><div><div className="eyebrow">FOUNDATION</div><h2>Platform capabilities <span>{String(platform.length).padStart(2, "0")}</span></h2></div><span className="section-caption">Shared infrastructure and orchestration</span></div>
        {platform.length ? <div className="service-list">
          {platform.map((service, index) => <ServiceRow key={service.id} service={service} index={index} onSelect={() => setSelected(service)} selected={selected?.id === service.id} />)}
        </div> : <div className="quiet-empty">No platform capabilities match this filter.</div>}
      </section>

      <section className="registry-section">
        <div className="registry-section-title"><div><div className="eyebrow">ANALYTICAL LAYER</div><h2>Intelligence systems <span>{String(pillars.length).padStart(2, "0")}</span></h2></div><span className="section-caption">Independent services · Shared contracts</span></div>
        {pillars.length ? <div className="service-list">
          {pillars.map((service, index) => <ServiceRow key={service.id} service={service} index={index} onSelect={() => setSelected(service)} selected={selected?.id === service.id} />)}
        </div> : <div className="quiet-empty">No intelligence systems match this filter.</div>}
      </section>

      {selected && (
        <div className="detail-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
          <aside className="detail-drawer">
            <div className="drawer-top"><span className="eyebrow">SERVICE DETAIL / {selected.category.toUpperCase()}</span><button className="icon-button" onClick={() => setSelected(null)} aria-label="Close service details">×</button></div>
            <div className="drawer-title-row"><div><h2>{selected.name}</h2><StatusBadge status={selected.status} /></div><span className="drawer-symbol"><Shield size={22} /></span></div>
            <p className="drawer-description">{selected.description}</p>
            {"purpose" in selected && <div className="drawer-block"><div className="eyebrow">PURPOSE</div><p>{selected.purpose}</p></div>}
            {"remit" in selected && <div className="drawer-block"><div className="eyebrow">INTELLIGENCE REMIT</div><ul>{selected.remit.map((item) => <li key={item}>{item}</li>)}</ul></div>}
            <div className="drawer-block"><div className="eyebrow">DEPENDENCIES</div><div className="drawer-tags">{selectedDependencies.map((item) => <span key={item}>{item}</span>)}</div></div>
            <div className="drawer-block"><div className="eyebrow">ACCEPTANCE CHECKLIST</div><ul className="checklist">{selectedAcceptance.map((item) => <li key={item}><CircleDot size={14} />{item}</li>)}</ul></div>
            <div className="drawer-note"><Wrench size={15} /> Status is maintained against verified implementation and acceptance evidence. This screen does not mark services Live automatically.</div>
            <div className="drawer-actions"><a href="https://github.com/Ankur0191/lifestyle_rivalmap" target="_blank" rel="noreferrer">Main repository <ArrowUpRight size={14} /></a><button onClick={() => setSelected(null)}>Close</button></div>
          </aside>
        </div>
      )}
    </div>
  );
}

function ServiceRow({ service, index, onSelect, selected }: { service: Service; index: number; onSelect: () => void; selected: boolean }) {
  return (
    <button className={`service-row ${selected ? "service-row-selected" : ""}`} onClick={onSelect}>
      <span className="service-row-index">{String(index + 1).padStart(2, "0")}</span>
      <span className="service-row-main"><strong>{service.name}</strong><small>{service.description}</small></span>
      <StatusBadge status={service.status} />
      <ChevronRight className="service-chevron" size={16} />
    </button>
  );
}
