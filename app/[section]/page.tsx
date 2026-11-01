import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Compass, FileSearch, Globe, Network, Swords, Target } from "lucide-react";
import { notFound } from "next/navigation";

const sections: Record<string, { title: string; eyebrow: string; description: string; icon: typeof Target; capabilities: string[]; note: string }> = {
  opportunities: {
    title: "Opportunity Radar",
    eyebrow: "COMMAND / OPPORTUNITY INTELLIGENCE",
    description: "Discover target accounts, commercial triggers, partnership prospects and research-backed routes to growth.",
    icon: Target,
    capabilities: ["Global account discovery", "Seven service-line fit assessment", "Opportunity dossiers and evidence", "Research-to-qualification lifecycle"],
    note: "The opportunity experience is scaffolded. Discovery, scoring and account data will be connected after the shared entity and evidence foundations are implemented."
  },
  competitors: {
    title: "Competitor War Room",
    eyebrow: "COMMAND / COMPETITOR INTELLIGENCE",
    description: "Understand competitor movements, service overlap, public client relationships and changing market positions.",
    icon: Swords,
    capabilities: ["Competitor universe and classification", "Service-line and geography comparisons", "Historical change detection", "Client and partnership mapping"],
    note: "The competitor experience is scaffolded. Live profiles and monitoring will be connected after the entity registry and pillar workers are operational."
  },
  markets: {
    title: "Global Markets",
    eyebrow: "COMMAND / MARKET INTELLIGENCE",
    description: "Explore countries, regions and service markets through an evidence-backed global intelligence lens.",
    icon: Globe,
    capabilities: ["Global → region → country navigation", "Country and service-line profiles", "Local competitor and account discovery", "Market events and expansion signals"],
    note: "Global coverage is selected in the product configuration. Country-level collection and market profiles are not connected yet."
  },
  relationships: {
    title: "Relationship Graph",
    eyebrow: "INTELLIGENCE / RELATIONSHIPS",
    description: "Explore the connections between organisations, subsidiaries, people, programmes, clients and partners.",
    icon: Network,
    capabilities: ["Canonical entity identity", "Dated and typed relationships", "Evidence-backed graph edges", "Confidence and provenance inspection"],
    note: "The relationship graph is scaffolded. Nodes and edges will appear after entity resolution and relationship storage are implemented."
  },
  evidence: {
    title: "Evidence Explorer",
    eyebrow: "INTELLIGENCE / EVIDENCE",
    description: "Inspect the source documents, extracted claims and processing history behind every important finding.",
    icon: FileSearch,
    capabilities: ["Source and document registry", "Original and collection timestamps", "Claim-to-source traceability", "Worker and analysis provenance"],
    note: "No evidence repository is connected yet. This page intentionally contains no sample findings or simulated source documents."
  },
  reports: {
    title: "Executive Reports",
    eyebrow: "INTELLIGENCE / REPORTS",
    description: "Synthesize persisted findings into executive briefings, competitor dossiers and market assessments.",
    icon: Compass,
    capabilities: ["Global executive briefings", "Opportunity reports", "Competitor deep dives", "Country and service-line analysis"],
    note: "Report generation will be enabled after the pillar output contracts and evidence validation workflow are implemented."
  },
  settings: {
    title: "Workspace Settings",
    eyebrow: "SYSTEM / CONFIGURATION",
    description: "Configure Aspire's global coverage, seven service lines, monitoring preferences and workspace access.",
    icon: Compass,
    capabilities: ["Global geography configuration", "Seven service-line taxonomy", "Monitoring and research depth", "Workspace membership and preferences"],
    note: "Settings are currently design-level. Persistent configuration and access policies will be connected with the Supabase foundation."
  }
};

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const config = sections[section];
  if (!config) notFound();
  const Icon = config.icon;

  return (
    <div className="page-stack">
      <div className="page-intro">
        <div>
          <div className="eyebrow">{config.eyebrow}</div>
          <h1>{config.title.split(" ").slice(0, -1).join(" ")}<br /><em>{config.title.split(" ").slice(-1)}</em></h1>
          <p>{config.description}</p>
        </div>
        <div className="placeholder-icon"><Icon size={35} strokeWidth={1.2} /></div>
      </div>
      <section className="surface-panel placeholder-panel">
        <div className="placeholder-heading"><div className="placeholder-icon-small"><Icon size={18} /></div><div><div className="eyebrow">EXPERIENCE BLUEPRINT</div><h2>Designed. Not yet connected.</h2></div></div>
        <p>{config.note}</p>
        <div className="placeholder-capabilities">
          {config.capabilities.map((item, index) => <div key={item}><span>{String(index + 1).padStart(2, "0")}</span><strong>{item}</strong></div>)}
        </div>
        <div className="placeholder-actions"><Link href="/registry">Inspect service registry <ArrowUpRight size={14} /></Link><Link href="/" className="subtle-back"><ArrowLeft size={14} /> Return to command terminal</Link></div>
      </section>
    </div>
  );
}
