export type ExpansionType =
  | "facility"
  | "office"
  | "market-entry"
  | "service-expansion"
  | "acquisition"
  | "hiring"
  | "contract";

export type ExpansionEvent = {
  id: string;
  companySlug: string;
  companyName: string;
  type: ExpansionType;
  pillar: "geography";
  geography: {
    country: string;
    region: string;
    latitude: number;
    longitude: number;
  };
  title: string;
  summary: string;
  implication?: string;
  businessLine?: string;
  date: string;
  source?: {
    name: string;
    url?: string;
  };
};

// Illustrative market-opportunity watchpoints for the map UI.
// These are hypotheses for where concierge demand or partner ecosystems may warrant research,
// not reports of announced moves by Aspire Lifestyles or any competitor.
export const MOCK_EXPANSION_EVENTS: ExpansionEvent[] = [
  {
    id: "exp-001",
    companySlug: "aspire-lifestyles",
    companyName: "Aspire Lifestyles opportunity",
    type: "market-entry",
    pillar: "geography",
    geography: { country: "United Arab Emirates", region: "Middle East", latitude: 24.4539, longitude: 54.3773 },
    title: "Illustrative watch: premium lifestyle programmes in the Gulf",
    summary: "Research hypothesis: examine demand from private banking, premium cards and luxury hospitality partners across the UAE.",
    implication: "Potential opportunity to connect cardholder concierge, travel and experience propositions.",
    businessLine: "Banking & Premium Cardholder Concierge",
    date: "01 Nov 2026",
    source: { name: "Illustrative opportunity hypothesis — no external source linked" },
  },
  {
    id: "exp-002",
    companySlug: "aspire-lifestyles",
    companyName: "Aspire Lifestyles opportunity",
    type: "service-expansion",
    pillar: "geography",
    geography: { country: "Singapore", region: "Asia Pacific", latitude: 1.3521, longitude: 103.8198 },
    title: "Illustrative watch: regional travel and loyalty partnerships",
    summary: "Research hypothesis: map airline, hotel, airport and payments partners serving affluent travellers in Southeast Asia.",
    implication: "Partnership density may create a route to richer travel benefits and faster local fulfilment.",
    businessLine: "Travel Management & Travel Benefits",
    date: "01 Nov 2026",
    source: { name: "Illustrative opportunity hypothesis — no external source linked" },
  },
  {
    id: "exp-003",
    companySlug: "aspire-lifestyles",
    companyName: "Aspire Lifestyles opportunity",
    type: "market-entry",
    pillar: "geography",
    geography: { country: "India", region: "Asia Pacific", latitude: 19.076, longitude: 72.8777 },
    title: "Illustrative watch: affluent cardholder engagement",
    summary: "Research hypothesis: assess demand for outsourced concierge and benefits programmes among premium issuers and wealth brands.",
    implication: "A large premium customer base may support tailored, issuer-funded concierge propositions.",
    businessLine: "Rewards, Loyalty & Benefits Management",
    date: "01 Nov 2026",
    source: { name: "Illustrative opportunity hypothesis — no external source linked" },
  },
  {
    id: "exp-004",
    companySlug: "aspire-lifestyles",
    companyName: "Aspire Lifestyles opportunity",
    type: "service-expansion",
    pillar: "geography",
    geography: { country: "United States", region: "North America", latitude: 38.9072, longitude: -77.0369 },
    title: "Illustrative watch: employee concierge programmes",
    summary: "Research hypothesis: track employer appetite for concierge and work-life benefits for senior leaders and high-value talent.",
    implication: "Corporate programmes can diversify the client mix beyond financial institutions.",
    businessLine: "Employee Concierge & Corporate Benefits",
    date: "01 Nov 2026",
    source: { name: "Illustrative opportunity hypothesis — no external source linked" },
  },
  {
    id: "exp-005",
    companySlug: "aspire-lifestyles",
    companyName: "Aspire Lifestyles opportunity",
    type: "service-expansion",
    pillar: "geography",
    geography: { country: "United Kingdom", region: "Europe", latitude: 51.5072, longitude: -0.1276 },
    title: "Illustrative watch: hospitality and experience partnerships",
    summary: "Research hypothesis: map premium dining, event, arts and sporting partners that can improve member access.",
    implication: "Distinctive access can strengthen programme engagement and renewal value.",
    businessLine: "Experiences, Hospitality & Lifestyle Partnerships",
    date: "01 Nov 2026",
    source: { name: "Illustrative opportunity hypothesis — no external source linked" },
  },
  {
    id: "exp-006",
    companySlug: "aspire-lifestyles",
    companyName: "Aspire Lifestyles opportunity",
    type: "service-expansion",
    pillar: "geography",
    geography: { country: "France", region: "Europe", latitude: 48.8566, longitude: 2.3522 },
    title: "Illustrative watch: luxury personal concierge ecosystem",
    summary: "Research hypothesis: assess local lifestyle managers, cultural access and private hospitality networks.",
    implication: "Locally relevant expertise can support high-touch service in key luxury destinations.",
    businessLine: "Luxury Lifestyle & Personal Concierge",
    date: "01 Nov 2026",
    source: { name: "Illustrative opportunity hypothesis — no external source linked" },
  },
  {
    id: "exp-007",
    companySlug: "aspire-lifestyles",
    companyName: "Aspire Lifestyles opportunity",
    type: "service-expansion",
    pillar: "geography",
    geography: { country: "Hong Kong", region: "Asia Pacific", latitude: 22.3193, longitude: 114.1694 },
    title: "Illustrative watch: digital concierge adoption",
    summary: "Research hypothesis: evaluate demand for multilingual messaging, app-led requests and personalised digital benefit discovery.",
    implication: "Digital access may reduce friction while keeping human concierge expertise at the centre.",
    businessLine: "Digital Concierge & Technology-enabled Services",
    date: "01 Nov 2026",
    source: { name: "Illustrative opportunity hypothesis — no external source linked" },
  },
];
