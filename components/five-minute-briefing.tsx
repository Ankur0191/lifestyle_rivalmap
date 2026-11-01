"use client";

import { useMemo, useState } from "react";
import {
  Activity, ArrowRight, ArrowUpRight, Building2, ChevronRight, CircleDot,
  Clock3, Globe2, Layers3, MapPin, ShieldAlert, Target, X
} from "lucide-react";

type SignalKind = "Opportunity" | "Competitor" | "Market";

type Signal = {
  id: string;
  rank: number;
  kind: SignalKind;
  title: string;
  service: string;
  region: string;
  impact: "High" | "Medium" | "Watch";
  summary: string;
  implication: string;
  validation: string;
};

const signals: Signal[] = [
  {
    id: "preview-01",
    rank: 1,
    kind: "Opportunity",
    title: "Premium banking proposition announced",
    service: "Banking & premium cardholder concierge",
    region: "Asia Pacific",
    impact: "High",
    summary: "Illustrative scenario: a bank introduces a new premium proposition with lifestyle benefits.",
    implication: "A potential fit for concierge, travel, experiences or benefits-management services.",
    validation: "Verify the programme scope, incumbent provider, launch market and any public procurement or partnership signals."
  },
  {
    id: "preview-02",
    rank: 2,
    kind: "Competitor",
    title: "Hospitality partnership activity expands",
    service: "Experiences, hospitality & lifestyle partnerships",
    region: "Global",
    impact: "Medium",
    summary: "Illustrative scenario: a competitor announces a new hospitality or experience partnership.",
    implication: "May indicate a change in the competitor's partner network or differentiated member benefits.",
    validation: "Confirm the partner, geography, exclusivity, service scope and whether the relationship is new."
  },
  {
    id: "preview-03",
    rank: 3,
    kind: "Market",
    title: "Employee concierge demand emerges",
    service: "Employee concierge & corporate benefits",
    region: "EMEA",
    impact: "Medium",
    summary: "Illustrative scenario: public market signals indicate increased interest in employee lifestyle benefits.",
    implication: "Could reveal a segment worth researching for corporate concierge and employee-benefit solutions.",
    validation: "Seek independent demand indicators, target-account evidence and a confirmed buying trigger."
  },
  {
    id: "preview-04",
    rank: 4,
    kind: "Competitor",
    title: "Service portfolio enters a new market",
    service: "Luxury lifestyle & personal concierge",
    region: "Americas",
    impact: "Watch",
    summary: "Illustrative scenario: a tracked competitor announces a service expansion into another country.",
    implication: "Potential change in market overlap, local partner requirements or competitive pressure.",
    validation: "Confirm operational availability, launch timing, customer segment and the services actually offered."
  },
  {
    id: "preview-05",
    rank: 5,
    kind: "Opportunity",
    title: "Digital loyalty proposition gains attention",
    service: "Rewards, loyalty & benefits management",
    region: "Europe",
    impact: "Watch",
    summary: "Illustrative scenario: a financial-services brand announces a digital loyalty or rewards initiative.",
    implication: "Potential relevance for programme design, benefit fulfilment or technology-enabled engagement.",
    validation: "Determine the programme owner, delivery model, partners and evidence of an external provider need."
  }
];

const regions = [
  { id: "americas", name: "Americas", left: "22%", top: "43%", note: "Illustrative market activity marker" },
  { id: "europe", name: "Europe", left: "48%", top: "34%", note: "Illustrative market activity marker" },
  { id: "mea", name: "Middle East & Africa", left: "54%", top: "57%", note: "Illustrative market activity marker" },
  { id: "apac", name: "Asia Pacific", left: "75%", top: "48%", note: "Illustrative market activity marker" },
  { id: "anz", name: "Australia & New Zealand", left: "83%", top: "77%", note: "Illustrative market activity marker" }
];

const impactPoints = [
  { id: "p1", x: "22%", y: "72%", label: "Watch / longer horizon", color: "blue" },
  { id: "p2", x: "40%", y: "49%", label: "Medium impact / monitor", color: "violet" },
  { id: "p3", x: "66%", y: "27%", label: "High impact / near term", color: "gold" },
  { id: "p4", x: "80%", y: "18%", label: "Priority / investigate", color: "gold" },
  { id: "p5", x: "72%", y: "62%", label: "High priority / validate", color: "green" }
];

const serviceImpacts = [
  { name: "Banking & cardholder concierge", value: 88 },
  { name: "Travel & benefits", value: 72 },
  { name: "Experiences & hospitality", value: 63 },
  { name: "Employee & corporate", value: 48 }
];

const kindClass: Record<SignalKind, string> = {
  Opportunity: "signal-kind-opportunity",
  Competitor: "signal-kind-competitor",
  Market: "signal-kind-market"
};

export function FiveMinuteBriefing() {
  const [filter, setFilter] = useState<"All" | SignalKind>("All");
  const [selectedSignal, setSelectedSignal] = useState<Signal | null>(null);
  const [selectedRegion, setSelectedRegion] = useState(regions[3]);
  const [selectedPoint, setSelectedPoint] = useState(impactPoints[2]);
  const [fullBriefingOpen, setFullBriefingOpen] = useState(false);

  const visibleSignals = useMemo(
    () => signals.filter((signal) => filter === "All" || signal.kind === filter),
    [filter]
  );

  return (
    <>
      <section className="briefing-section" aria-labelledby="briefing-title">
        <div className="briefing-heading">
          <div className="briefing-title-block">
            <div className="briefing-title-mark"><Clock3 size={23} /></div>
            <div>
              <div className="briefing-kicker">EXECUTIVE INTELLIGENCE / GLOBAL</div>
              <h2 id="briefing-title">The Five-Minute Briefing</h2>
              <p>What matters to Aspire, distilled into five minutes.</p>
            </div>
          </div>
          <div className="briefing-heading-actions">
            <span className="briefing-readtime"><Clock3 size={14} /> 5 MIN READ</span>
            <button className="briefing-outline-button" onClick={() => setFullBriefingOpen(true)}>
              Open full briefing <ArrowUpRight size={15} />
            </button>
          </div>
        </div>

        <div className="preview-notice">
          <span className="preview-indicator" />
          DESIGN PREVIEW — ILLUSTRATIVE SCENARIOS ONLY · LIVE INTELLIGENCE FEEDS NOT CONNECTED
        </div>

        <div className="briefing-grid">
          <section className="briefing-panel developments-panel">
            <div className="briefing-panel-heading">
              <div>
                <div className="eyebrow">01 / MATERIAL DEVELOPMENTS</div>
                <h3>What deserves attention</h3>
              </div>
              <span className="panel-count">05 EXAMPLES</span>
            </div>
            <div className="signal-filters" role="group" aria-label="Filter illustrative briefing signals">
              {(["All", "Opportunity", "Competitor", "Market"] as const).map((item) => (
                <button key={item} className={filter === item ? "signal-filter active" : "signal-filter"} onClick={() => setFilter(item)}>
                  {item}
                </button>
              ))}
            </div>
            <div className="signal-list">
              {visibleSignals.map((signal) => (
                <button className="signal-row" key={signal.id} onClick={() => setSelectedSignal(signal)}>
                  <span className="signal-rank">{String(signal.rank).padStart(2, "0")}</span>
                  <span className="signal-copy">
                    <strong>{signal.title}</strong>
                    <span>{signal.service}</span>
                    <small><MapPin size={11} /> {signal.region}</small>
                  </span>
                  <span className={`signal-kind ${kindClass[signal.kind]}`}>{signal.kind}</span>
                  <ChevronRight size={17} className="signal-chevron" />
                </button>
              ))}
            </div>
            <div className="briefing-panel-footer">
              <span>Each item opens its research context</span>
              <span className="sample-label">ILLUSTRATIVE</span>
            </div>
          </section>

          <section className="briefing-panel global-panel">
            <div className="briefing-panel-heading">
              <div>
                <div className="eyebrow">02 / GEOGRAPHIC ACTIVITY</div>
                <h3>Where signals are forming</h3>
              </div>
              <Globe2 size={19} className="panel-heading-icon" />
            </div>
            <div className="global-map">
              <svg className="world-map-svg" viewBox="0 0 600 300" role="img" aria-label="Stylised world map used to navigate illustrative regional activity">
                <defs>
                  <pattern id="mapDots" width="7" height="7" patternUnits="userSpaceOnUse">
                    <circle cx="2" cy="2" r="1.5" fill="currentColor" opacity=".42" />
                  </pattern>
                </defs>
                <g fill="url(#mapDots)" stroke="currentColor" strokeWidth="1.2" opacity=".72">
                  <path d="M45 79 L67 54 103 43 132 52 149 67 178 67 190 89 174 110 153 121 148 145 126 156 119 182 94 179 80 158 57 151 42 128 27 112Z" />
                  <path d="M157 177 L181 188 194 214 183 241 177 271 160 288 150 262 143 235 132 215 139 190Z" />
                  <path d="M252 70 L274 56 300 59 315 74 305 92 284 101 272 124 253 117 239 97Z" />
                  <path d="M289 114 L319 105 344 115 357 137 344 163 329 187 308 181 297 156 278 142Z" />
                  <path d="M343 65 L372 49 416 46 456 60 478 79 514 81 539 103 522 120 491 116 469 137 448 132 427 154 401 147 382 126 362 119 348 96Z" />
                  <path d="M455 183 L477 174 501 183 515 203 502 222 476 228 457 213Z" />
                  <path d="M535 232 L549 226 559 238 552 250 538 249Z" />
                </g>
              </svg>
              {regions.map((region) => (
                <button
                  key={region.id}
                  className={selectedRegion.id === region.id ? "map-marker selected" : "map-marker"}
                  style={{ left: region.left, top: region.top }}
                  onClick={() => setSelectedRegion(region)}
                  aria-label={`Select ${region.name}`}
                  title={region.name}
                >
                  <span />
                </button>
              ))}
            </div>
            <div className="map-region-detail">
              <div><span className="eyebrow">SELECTED REGION</span><strong>{selectedRegion.name}</strong></div>
              <span>{selectedRegion.note}</span>
            </div>
            <div className="region-chip-row">
              {regions.map((region) => (
                <button key={region.id} className={selectedRegion.id === region.id ? "region-chip active" : "region-chip"} onClick={() => setSelectedRegion(region)}>
                  {region.name}
                </button>
              ))}
            </div>
          </section>

          <section className="briefing-panel impact-panel">
            <div className="briefing-panel-heading">
              <div>
                <div className="eyebrow">03 / DECISION SUPPORT</div>
                <h3>Priority vs. impact</h3>
              </div>
              <Layers3 size={19} className="panel-heading-icon" />
            </div>
            <div className="impact-matrix" role="group" aria-label="Illustrative impact matrix">
              <div className="matrix-y-label">BUSINESS IMPACT</div>
              <div className="matrix-plot">
                <div className="matrix-quadrant q-top-left" />
                <div className="matrix-quadrant q-top-right" />
                <div className="matrix-quadrant q-bottom-left" />
                <div className="matrix-quadrant q-bottom-right" />
                {impactPoints.map((point) => (
                  <button
                    key={point.id}
                    className={`matrix-point ${point.color} ${selectedPoint.id === point.id ? "selected" : ""}`}
                    style={{ left: point.x, top: point.y }}
                    onClick={() => setSelectedPoint(point)}
                    aria-label={point.label}
                    title={point.label}
                  />
                ))}
              </div>
              <div className="matrix-x-label">PRIORITY / TIME TO ACT</div>
            </div>
            <div className="matrix-selection">
              <span className="matrix-selection-dot" />
              <div><small>SELECTED POSITION</small><strong>{selectedPoint.label}</strong></div>
            </div>
            <div className="impact-legend">
              <span><i className="legend-dot gold" /> Opportunity</span>
              <span><i className="legend-dot violet" /> Competitor</span>
              <span><i className="legend-dot blue" /> Watch</span>
            </div>
          </section>
        </div>

        <div className="briefing-lower-grid">
          <section className="briefing-panel service-impact-panel">
            <div className="briefing-panel-heading">
              <div><div className="eyebrow">04 / ASPIRE SERVICE LINES</div><h3>Where attention may matter</h3></div>
              <Target size={18} className="panel-heading-icon" />
            </div>
            <div className="service-impact-list">
              {serviceImpacts.map((service, index) => (
                <div className="service-impact-row" key={service.name}>
                  <span className="service-impact-index">{String(index + 1).padStart(2, "0")}</span>
                  <span className="service-impact-name">{service.name}</span>
                  <span className="service-impact-track"><i style={{ width: service.value + "%" }} /></span>
                </div>
              ))}
            </div>
            <div className="preview-footnote">Illustrative visual hierarchy — no measured scores yet.</div>
          </section>

          <section className="briefing-panel timeline-panel">
            <div className="briefing-panel-heading">
              <div><div className="eyebrow">05 / EVENT SEQUENCE</div><h3>From signal to decision</h3></div>
              <Activity size={18} className="panel-heading-icon" />
            </div>
            <div className="event-timeline">
              {[
                ["01", "Signal detected", "Source enters the evidence pipeline"],
                ["02", "Pillars analyse", "Relevant services examine the event"],
                ["03", "Decision brief", "Opportunity or threat assessment is prepared"]
              ].map(([number, title, description]) => (
                <div className="timeline-step" key={number}>
                  <span className="timeline-number">{number}</span>
                  <div><strong>{title}</strong><small>{description}</small></div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="briefing-bottomline">
          <span><ShieldAlert size={14} /> No live intelligence is being represented in this preview.</span>
          <button onClick={() => setFullBriefingOpen(true)}>How the five-minute briefing works <ArrowRight size={14} /></button>
        </div>
      </section>

      {selectedSignal && (
        <div className="briefing-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedSignal(null); }}>
          <aside className="briefing-drawer">
            <div className="drawer-topline"><span className="eyebrow">ILLUSTRATIVE RESEARCH SCENARIO</span><button className="icon-button" onClick={() => setSelectedSignal(null)} aria-label="Close signal detail"><X size={18} /></button></div>
            <div className="drawer-rank">DEVELOPMENT {String(selectedSignal.rank).padStart(2, "0")}</div>
            <h2>{selectedSignal.title}</h2>
            <div className="drawer-meta"><span className={`signal-kind ${kindClass[selectedSignal.kind]}`}>{selectedSignal.kind}</span><span>{selectedSignal.region}</span><span>{selectedSignal.impact} impact example</span></div>
            <div className="drawer-section"><div className="eyebrow">SERVICE LINE</div><p>{selectedSignal.service}</p></div>
            <div className="drawer-section"><div className="eyebrow">WHAT THE SIGNAL COULD MEAN</div><p>{selectedSignal.summary}</p><p>{selectedSignal.implication}</p></div>
            <div className="drawer-section"><div className="eyebrow">WHAT MUST BE VERIFIED</div><p>{selectedSignal.validation}</p></div>
            <div className="drawer-warning"><CircleDot size={15} /> Preview content only. No company, contract, buyer intention or market event is being asserted as fact.</div>
            <button className="drawer-close-button" onClick={() => setSelectedSignal(null)}>Return to briefing</button>
          </aside>
        </div>
      )}

      {fullBriefingOpen && (
        <div className="briefing-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setFullBriefingOpen(false); }}>
          <aside className="briefing-drawer full-briefing-drawer">
            <div className="drawer-topline"><span className="eyebrow">ASPIRE / FIVE-MINUTE BRIEFING</span><button className="icon-button" onClick={() => setFullBriefingOpen(false)} aria-label="Close full briefing"><X size={18} /></button></div>
            <div className="drawer-rank">THE EXECUTIVE READING SEQUENCE</div>
            <h2>Five minutes.<br />A clearer picture.</h2>
            <p className="full-briefing-intro">The briefing will rank material developments by business relevance, then connect each one to its service line, geography, competitor context and original evidence.</p>
            <div className="brief-sequence">
              <div><span>01</span><strong>Material developments</strong><small>The five items most worthy of executive attention.</small></div>
              <div><span>02</span><strong>Global activity</strong><small>Where meaningful activity is appearing across markets.</small></div>
              <div><span>03</span><strong>Opportunity and threat</strong><small>What may create upside, competitive pressure or a need to investigate.</small></div>
              <div><span>04</span><strong>Service-line implications</strong><small>Which of Aspire's seven service lines may be affected.</small></div>
              <div><span>05</span><strong>Evidence and next action</strong><small>What is known, what remains uncertain and what to do next.</small></div>
            </div>
            <div className="drawer-warning"><CircleDot size={15} /> Live briefing generation becomes available after evidence ingestion and intelligence orchestration are connected.</div>
            <button className="drawer-close-button" onClick={() => setFullBriefingOpen(false)}>Return to command terminal</button>
          </aside>
        </div>
      )}
    </>
  );
}
