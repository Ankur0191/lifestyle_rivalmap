"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, Search, Target, Swords, Globe2, Network, ArrowRight } from "lucide-react";
import Link from "next/link";
import { FiveMinuteBriefing } from "@/components/five-minute-briefing";

const quickLinks = [
  { href: "/opportunities", label: "Opportunity Radar", detail: "Discover and qualify new opportunities", icon: Target, tone: "gold" },
  { href: "/competitors", label: "Competitor War Room", detail: "Track competitors and strategic moves", icon: Swords, tone: "violet" },
  { href: "/markets", label: "Global Markets", detail: "Explore countries and service markets", icon: Globe2, tone: "blue" },
  { href: "/relationships", label: "Relationship Graph", detail: "Map entities, clients and partnerships", icon: Network, tone: "green" }
];

export default function CommandTerminalPage() {
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!query.trim()) return;
    setNotice("Command captured. Research execution will be enabled when the API and intelligence workers are connected.");
  };

  return (
    <div className="command-page">
      <section className="command-hero">
        <div className="hero-earth" aria-hidden="true" />
        <div className="hero-copy">
          <div className="eyebrow hero-eyebrow">GLOBAL INTELLIGENCE TERMINAL / ASPIRE LIFESTYLES</div>
          <h1>See the signal.<br /><em>Understand the move.</em></h1>
          <p>Strategic, competitive and commercial intelligence for Aspire Lifestyles.</p>
          <form className="command-input-wrap" onSubmit={submit}>
            <Search size={20} />
            <input value={query} onChange={(event) => { setQuery(event.target.value); setNotice(""); }} placeholder="Investigate a company, market, competitor or opportunity..." aria-label="Enter an intelligence command" />
            <kbd>ENTER</kbd>
            <button type="submit" aria-label="Submit investigation"><ArrowUpRight size={19} /></button>
          </form>
          {notice && <div className="command-notice" role="status">{notice}</div>}
        </div>
        <div className="hero-coordinate">WORLDWIDE COVERAGE / 7 SERVICE LINES</div>
      </section>

      <FiveMinuteBriefing />

      <section className="quick-access-section" aria-label="Primary intelligence workspaces">
        <div className="quick-access-heading"><span className="eyebrow">GO DEEPER</span><span>Choose a workspace to investigate</span></div>
        <div className="quick-access-grid">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link className={`quick-access-card quick-${item.tone}`} href={item.href} key={item.href}>
                <span className="quick-icon"><Icon size={25} strokeWidth={1.65} /></span>
                <span className="quick-copy"><strong>{item.label}</strong><small>{item.detail}</small></span>
                <ArrowRight className="quick-arrow" size={19} />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
