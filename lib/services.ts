export type LifecycleStatus = "pending" | "construction" | "live";

export type PlatformService = {
  id: string;
  name: string;
  status: LifecycleStatus;
  description: string;
  purpose: string;
  dependencies: string[];
  acceptance: string[];
};

export type IntelligencePillar = {
  id: string;
  name: string;
  status: LifecycleStatus;
  description: string;
  remit: string[];
  expectedOutputs: string[];
};

export const platformServices: PlatformService[] = [
  {
    id: "competitive-monitoring",
    name: "Existing competitive monitoring foundation",
    status: "construction",
    description: "The existing Rivalmap competitor-monitoring capability, adapted for Aspire's global service and market coverage.",
    purpose: "Retain and extend the existing monitoring foundation rather than replacing it.",
    dependencies: ["Entity registry", "Collection orchestration", "Historical snapshots"],
    acceptance: ["Aspire workspace integration", "Service-line and geography-aware monitoring", "Historical changes verified", "Recovery and monitoring tested"]
  },
  {
    id: "pillar-identity",
    name: "12-pillar identity and navigation",
    status: "construction",
    description: "The twelve established Rivalmap intelligence pillars, individually represented in Aspire's workspace.",
    purpose: "Preserve the existing pillar identities while making their implementation and operational state visible.",
    dependencies: ["Service registry", "Pillar contracts", "Workspace configuration"],
    acceptance: ["All twelve pillars registered", "Individual detail pages available", "Lifecycle states displayed", "Repository ownership mapped"]
  },
  {
    id: "entity-graph",
    name: "Global entity and relationship model",
    status: "pending",
    description: "A canonical model for organisations, brands, subsidiaries, people, programmes, partners and commercial relationships.",
    purpose: "Resolve entities globally and understand how they connect to Aspire's seven service lines.",
    dependencies: ["Workspace model", "Geography taxonomy", "Evidence repository"],
    acceptance: ["Canonical entity identity", "Alias and domain resolution", "Dated relationships", "Evidence-backed relationship confidence"]
  },
  {
    id: "evidence-events",
    name: "Evidence and event infrastructure",
    status: "pending",
    description: "A traceable evidence layer connecting source documents, extracted claims, events and analytical findings.",
    purpose: "Make every important intelligence conclusion inspectable and reproducible.",
    dependencies: ["Source registry", "Entity resolution", "Storage"],
    acceptance: ["Original source retention", "Publication and collection timestamps", "Deduplication", "Claim-to-source traceability"]
  },
  {
    id: "opportunity-lifecycle",
    name: "Opportunity lifecycle engine",
    status: "pending",
    description: "A research-to-commercial workflow for detecting, enriching, reviewing and qualifying opportunities.",
    purpose: "Turn market signals into evidence-backed business-development research.",
    dependencies: ["Entity graph", "Evidence and events", "Opportunity scoring"],
    acceptance: ["Opportunity stages", "Evidence-linked dossiers", "Owner and activity history", "Qualified status requires customer validation"]
  },
  {
    id: "cross-pillar",
    name: "Cross-pillar intelligence orchestration",
    status: "pending",
    description: "A shared orchestration layer that correlates findings across independent intelligence workers.",
    purpose: "Reuse evidence and connect analytical outputs without coupling pillar repositories directly.",
    dependencies: ["Job registry", "Shared contracts", "Pillar findings"],
    acceptance: ["Idempotent job orchestration", "Dependency handling", "Partial failure recovery", "Cross-pillar correlation verified"]
  }
];

export const intelligencePillars: IntelligencePillar[] = [
  {
    id: "business-intelligence",
    name: "Business Intelligence",
    status: "pending",
    description: "Monitors business models, market positioning, service portfolios and strategic business developments.",
    remit: ["Business model and revenue signals", "Market positioning", "Service portfolio changes", "Market and segment attractiveness"],
    expectedOutputs: ["Company and market assessments", "Business-model changes", "Commercial relevance signals"]
  },
  {
    id: "financial-intelligence",
    name: "Financial Intelligence",
    status: "pending",
    description: "Tracks available financial indicators, funding, financial health and commercial capacity signals.",
    remit: ["Financial filings and disclosures", "Funding and investment", "Financial pressure indicators", "Reported growth and profitability"],
    expectedOutputs: ["Financial profile", "Material financial developments", "Source-qualified financial indicators"]
  },
  {
    id: "ma-intelligence",
    name: "M&A Intelligence",
    status: "pending",
    description: "Detects mergers, acquisitions, joint ventures and strategic consolidation.",
    remit: ["Acquisitions and divestments", "Joint ventures", "Strategic alliances", "Ownership changes"],
    expectedOutputs: ["Transaction events", "Ownership changes", "Strategic consolidation analysis"]
  },
  {
    id: "strategic-movement",
    name: "Strategic Movement",
    status: "pending",
    description: "Identifies market entries, launches, expansions, strategic pivots and executive mandate changes.",
    remit: ["Geographic expansion", "New programmes and services", "Strategic pivots", "Major commercial announcements"],
    expectedOutputs: ["Strategic movement timeline", "Expansion signals", "Opportunity and threat triggers"]
  },
  {
    id: "governance-intelligence",
    name: "Governance Intelligence",
    status: "pending",
    description: "Monitors governance structures, regulatory developments, compliance events and public filings.",
    remit: ["Regulatory and policy changes", "Board and governance changes", "Public corporate filings", "Compliance developments"],
    expectedOutputs: ["Governance events", "Regulatory watch items", "Jurisdiction-specific assessments"]
  },
  {
    id: "commercial-feedback",
    name: "Commercial Feedback",
    status: "pending",
    description: "Analyses public customer feedback, service reviews, commercial commentary and provider dissatisfaction signals.",
    remit: ["Customer reviews", "Service complaints", "Public win/loss references", "Commercial feedback patterns"],
    expectedOutputs: ["Feedback themes", "Potential service gaps", "Evidence-qualified displacement signals"]
  },
  {
    id: "digital-social-intelligence",
    name: "Digital & Social Intelligence",
    status: "pending",
    description: "Tracks digital presence, websites, online positioning, search visibility and public social signals.",
    remit: ["Website and product changes", "Digital positioning", "SEO and discoverability", "Public social narratives"],
    expectedOutputs: ["Digital footprint", "Website change history", "Online positioning analysis"]
  },
  {
    id: "business-client-intelligence",
    name: "Business & Client Intelligence",
    status: "pending",
    description: "Maps target accounts, public client relationships, partnerships and commercial ecosystems.",
    remit: ["Target account discovery", "Client and partner mapping", "Subsidiary and brand relationships", "Public contract and programme links"],
    expectedOutputs: ["Account profiles", "Relationship graph updates", "Potential account and partnership dossiers"]
  },
  {
    id: "threat-intelligence",
    name: "Threat Intelligence",
    status: "pending",
    description: "Evaluates competitive threats, displacement risks, substitutes and market disruption.",
    remit: ["Competitor threats", "Service-line overlap", "Market displacement", "Emerging substitutes"],
    expectedOutputs: ["Threat assessments", "Competitive risk signals", "Defensive intelligence briefs"]
  },
  {
    id: "corporate-intelligence",
    name: "Corporate Intelligence",
    status: "pending",
    description: "Monitors company structures, subsidiaries, leadership, hiring and organisational signals.",
    remit: ["Parent and subsidiary structures", "Leadership appointments", "Hiring and organisational changes", "Corporate identity resolution"],
    expectedOutputs: ["Corporate profiles", "Leadership and hiring timelines", "Corporate relationship updates"]
  },
  {
    id: "consumer-sentiment",
    name: "Consumer Sentiment",
    status: "pending",
    description: "Studies public consumer perceptions, brand sentiment and changing lifestyle expectations.",
    remit: ["Public consumer commentary", "Brand perception", "Lifestyle and travel preferences", "Service satisfaction signals"],
    expectedOutputs: ["Sentiment themes", "Emerging preference signals", "Market-level consumer insights"]
  },
  {
    id: "executive-reports",
    name: "Executive Reports",
    status: "pending",
    description: "Synthesises persisted findings from the other eleven pillars into decision-ready reports.",
    remit: ["Cross-pillar synthesis", "Opportunity and competitor briefings", "Country and service-line reports", "Evidence and citation validation"],
    expectedOutputs: ["Executive briefings", "Competitor dossiers", "Opportunity reports", "Strategic assessments"]
  }
];

export const serviceLineNames = [
  "Banking & premium cardholder concierge",
  "Luxury lifestyle & personal concierge",
  "Travel management & travel benefits",
  "Rewards, loyalty & benefits management",
  "Employee concierge & corporate benefits",
  "Experiences, hospitality & lifestyle partnerships",
  "Digital concierge & technology-enabled services"
];

export const lifecycleLabel: Record<LifecycleStatus, string> = {
  pending: "Pending",
  construction: "Under construction",
  live: "Live"
};
