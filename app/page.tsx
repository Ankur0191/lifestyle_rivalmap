"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, Activity, Command, FileSearch,
  Globe, Network, Orbit, Search, ShieldCheck, Sparkles, Target, Terminal, Zap
} from "lucide-react";
import { platformServices, intelligencePillars, serviceLineNames } from "@/lib/services";
import { StatusBadge } from "@/components/status-badge";

const prompts = [
  "Find premium banking opportunities in Singapore",
  "Compare concierge competitors across the UAE",
  "Investigate a company's global subsidiaries",
  "Show recent loyalty and travel-benefit developments"
];

export default function CommandTerminalPage() {
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!query.trim()) return;
    setNotice("Command captured in the interface. Research execution will be enabled when the API and worker orchestration are connected.");
  };

  const underConstruction = [...platformServices, ...intelligencePillars].filter((service) => service.status === "construction").length;
  const pending = [...platformServices, ...intelligencePillars].filter((service) => service.status === "pending").length;

  return (
    <div className="page-stack">
      <section className="command-hero">
        <div className="hero-orbit hero-orbit-one" />
        <div className="hero-orbit hero-orbit-two" />
        <div className="hero-content">
          <div className="eyebrow"><span className="eyebrow-line" /> GLOBAL INTELLIGENCE / ASPIRE LIFESTYLES</div>
          <h1>See the signal.<br /><em>Understand the move.</em></h1>
          <p className="hero-description">A connected intelligence workspace for discovering opportunity, understanding competition and exploring the relationships that move global markets.</p>
          <form className="command-input-wrap" onSubmit={submit}>
            <Search size={18} />
            <input
              value={query}
              onChange={(event) => { setQuery(event.target.value); setNotice(""); }}
              placeholder="Investigate a company, market, competitor or opportunity..."
              aria-label="Enter an intelligence command"
            />
            <kbd>↵</kbd>
            <button type="submit" aria-label="Submit command"><ArrowUpRight size={17} /></button>
          </form>
          {notice && <div className="inline-notice" role="status">{notice}</div>}
          <div className="suggestion-row">
            <span>TRY</span>
            {prompts.slice(0, 3).map((prompt) => (
              <button key={prompt} onClick={() => { setQuery(prompt); setNotice(""); }}>{prompt}</button>
            ))}
          </div>
        </div>
        <div className="hero-coordinate">GLOBAL / 00—WORLDWIDE</div>
        <div className="hero-mark"><Orbit size={112} strokeWidth={0.7} /></div>
      </section>

      <section className="section-heading-row">
        <div>
          <div className="eyebrow">THE INTELLIGENCE PICTURE</div>
          <h2>Built to investigate.<br /><em>Designed to decide.</em></h2>
        </div>
        <div className="section-heading-note">One shared intelligence foundation.<br />Two commercial outcomes.</div>
      </section>

      <section className="outcome-grid">
        <Link href="/opportunities" className="outcome-panel opportunity-panel">
          <div className="outcome-top"><span className="outcome-icon"><Target size={19} /></span><span className="outcome-index">01 / GROWTH</span></div>
          <div>
            <h3>Opportunity<br /><em>Intelligence</em></h3>
            <p>Discover accounts, commercial triggers, partnership prospects and evidence-backed routes to growth.</p>
          </div>
          <div className="outcome-bottom"><span>Explore opportunity radar</span><ArrowUpRight size={17} /></div>
        </Link>
        <Link href="/competitors" className="outcome-panel competitor-panel">
          <div className="outcome-top"><span className="outcome-icon"><ShieldCheck size={19} /></span><span className="outcome-index">02 / DEFENCE</span></div>
          <div>
            <h3>Competitor<br /><em>Intelligence</em></h3>
            <p>Understand competitor movements, service overlap, client networks and changing market positions.</p>
          </div>
          <div className="outcome-bottom"><span>Enter competitor war room</span><ArrowUpRight size={17} /></div>
        </Link>
      </section>

      <section className="workspace-grid">
        <div className="surface-panel intelligence-feed">
          <div className="panel-heading">
            <div><div className="eyebrow">LIVE INTELLIGENCE</div><h3>Signal stream</h3></div>
            <span className="not-connected"><span className="status-dot" /> NOT CONNECTED</span>
          </div>
          <div className="empty-state">
            <div className="empty-state-mark"><Orbit size={25} /></div>
            <h4>The signal stream is being prepared.</h4>
            <p>No live findings are connected yet. Once the evidence pipeline is operational, verified events will appear here with their sources, geography and related service lines.</p>
            <Link href="/evidence" className="text-link">Explore evidence architecture <ArrowRight size={14} /></Link>
          </div>
        </div>

        <div className="surface-panel system-overview">
          <div className="panel-heading">
            <div><div className="eyebrow">PLATFORM READINESS</div><h3>System registry</h3></div>
            <Link href="/registry" className="icon-link" aria-label="Open service registry"><ArrowUpRight size={17} /></Link>
          </div>
          <div className="registry-counts">
            <div><strong>{underConstruction}</strong><span>Under construction</span></div>
            <div><strong>{pending}</strong><span>Pending</span></div>
            <div><strong>0</strong><span>Live in Aspire</span></div>
          </div>
          <div className="registry-progress-track"><span style={{ width: `${(underConstruction / 18) * 100}%` }} /></div>
          <div className="registry-progress-copy"><span>18 tracked services</span><span>Initial workspace baseline</span></div>
          <div className="mini-service-list">
            {platformServices.slice(0, 3).map((service) => (
              <div className="mini-service-row" key={service.id}>
                <span>{service.name}</span><StatusBadge status={service.status} />
              </div>
            ))}
          </div>
          <Link href="/registry" className="panel-footer-link">Open complete service registry <ArrowRight size={14} /></Link>
        </div>
      </section>

      <section className="service-lines-section">
        <div className="section-heading-row compact-heading">
          <div><div className="eyebrow">CUSTOMER INTELLIGENCE SCOPE</div><h2>Seven service lines.<br /><em>One global view.</em></h2></div>
          <span className="scope-label"><Globe size={14} /> GLOBAL COVERAGE SELECTED</span>
        </div>
        <div className="service-line-grid">
          {serviceLineNames.map((name, index) => (
            <div className="service-line-item" key={name}>
              <span className="service-line-number">{String(index + 1).padStart(2, "0")}</span>
              <span>{name}</span>
              <ArrowDownRight size={14} />
            </div>
          ))}
        </div>
      </section>

      <section className="system-bottom-grid">
        <Link href="/intelligence" className="quiet-link-panel">
          <div className="quiet-panel-icon"><Orbit size={21} /></div>
          <div><div className="eyebrow">ANALYTICAL LAYER</div><h3>12 intelligence systems</h3><p>Independent pillars. Shared evidence. Connected analysis.</p></div>
          <ArrowUpRight size={17} />
        </Link>
        <Link href="/relationships" className="quiet-link-panel">
          <div className="quiet-panel-icon"><Network size={21} /></div>
          <div><div className="eyebrow">RELATIONSHIP LAYER</div><h3>Explore the network</h3><p>Organisations, subsidiaries, people, clients and partnerships.</p></div>
          <ArrowUpRight size={17} />
        </Link>
      </section>

      <div className="home-footnote"><span><Command size={12} /> COMMAND-LED WORKSPACE</span><span><Activity size={12} /> BACKEND INTEGRATION PENDING</span><span><FileSearch size={12} /> EVIDENCE-FIRST DESIGN</span><span><Zap size={12} /> {intelligencePillars.length} PILLARS REGISTERED</span></div>
    </div>
  );
}
