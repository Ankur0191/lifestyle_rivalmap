export const TIC_PILLARS = [
  { slug: "business-description", name: "Business Description", shortName: "Business", description: "Company profiles, business lines, footprint and operating context.", icon: "building", section: "overview", accent: "blue" },
  { slug: "financial-intelligence", name: "Financial Intelligence", shortName: "Financial", description: "Financial disclosures, extracted metrics, segments, guidance and performance signals.", icon: "chart", section: "financials", accent: "emerald" },
  { slug: "ma-intelligence", name: "M&A Intelligence", shortName: "M&A", description: "Acquisitions, divestments, mergers, ownership changes and transaction evidence.", icon: "handshake", section: "ma", accent: "violet" },
  { slug: "business-insights", name: "Business Insights", shortName: "Insights", description: "A consolidated view of the latest company developments, news and strategic movements.", icon: "lightbulb", section: "news", accent: "amber" },
  { slug: "governance-intelligence", name: "Governance Intelligence", shortName: "Governance", description: "Board composition, executives, leadership changes and shareholder structure.", icon: "landmark", section: "governance", accent: "slate" },
  { slug: "commercial-intelligence", name: "Commercial Intelligence", shortName: "Commercial", description: "Commercial opportunities, partnerships, contracts and routes to market.", icon: "briefcase", section: "news", accent: "cyan" },
  { slug: "digital-social-intelligence", name: "Digital & Social Intelligence", shortName: "Digital & Social", description: "Social profiles, public posts, engagement snapshots and digital activity.", icon: "network", section: "social", accent: "teal" },
  { slug: "business-clients-intelligence", name: "Business & Clients Intelligence", shortName: "Business & Clients", description: "Potential buyers, client opportunities and relationship evidence. Prospects are not treated as confirmed clients.", icon: "users", section: "overview", accent: "indigo" },
  { slug: "threat-predictive-ai", name: "Threat & Predictive AI", shortName: "Threats", description: "Regulatory exposure, operational alerts and emerging risk evidence.", icon: "shield", section: "news", accent: "rose" },
  { slug: "corporate-intelligence", name: "Corporate Intelligence", shortName: "Corporate", description: "Company identity, ownership context, governance and corporate developments.", icon: "file-search", section: "governance", accent: "slate" },
  { slug: "technology-intelligence", name: "Technology Intelligence", shortName: "Technology", description: "Observed technology assets, detected stack, industrial facilities and capability findings.", icon: "cpu", section: "technology", accent: "blue" },
  { slug: "market-competitive", name: "Market & Competitive", shortName: "Market", description: "Competitive activity, market movements, tracked companies and comparative signals.", icon: "bar-chart", section: "news", accent: "purple" },
] as const;

export type TicPillar = (typeof TIC_PILLARS)[number];
export type TicPillarSlug = TicPillar["slug"];
export type PillarCountMap = Record<TicPillarSlug, number>;

export const EMPTY_PILLAR_COUNTS: PillarCountMap = {
  "business-description": 0,
  "financial-intelligence": 0,
  "ma-intelligence": 0,
  "business-insights": 0,
  "governance-intelligence": 0,
  "commercial-intelligence": 0,
  "digital-social-intelligence": 0,
  "business-clients-intelligence": 0,
  "threat-predictive-ai": 0,
  "corporate-intelligence": 0,
  "technology-intelligence": 0,
  "market-competitive": 0,
};

export function getTicPillar(slug: string): TicPillar | undefined {
  return TIC_PILLARS.find((pillar) => pillar.slug === slug);
}

export function getDevelopmentSection(category?: string | null, eventType?: string | null): string {
  const text = [category, eventType].filter(Boolean).join(" ").toLowerCase();
  if (/acquisition|divest|merger|m&a|buyout/.test(text)) return "ma";
  // All other source-published developments are presented in the company News & Intelligence feed.
  // Dedicated financial/governance/technology sections contain their own structured records.
  return "news";
}

export function getPillarHref(slug: TicPillarSlug): string {
  return "/pillars/" + slug;
}
