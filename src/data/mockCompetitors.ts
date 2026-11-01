// Aspire Lifestyles competitive universe.
// Provider profiles are workspace seed records; numeric company metrics are intentionally omitted
// until validated public disclosures or approved customer research are connected.

export type {
  Competitor,
  CompetitorStatus,
  CreateCompetitorInput,
  UpdateCompetitorInput,
  UntrackableCompetitor,
  ScrapingUrls,
} from "@/lib/competitors/types";

import type { Competitor, UntrackableCompetitor } from "@/lib/competitors/types";

const timestamp = "2026-11-01T00:00:00Z";
const markets = ["Global"];
const emptySources = {};

function provider(
  id: string,
  name: string,
  domain: string,
  description: string,
  coreBusiness: string[],
  options: { primary?: boolean; latestSignalId?: string; keyMarkets?: string[] } = {},
): Competitor {
  return {
    id,
    name,
    slug: id,
    isPrimary: Boolean(options.primary),
    isTracked: true,
    status: "tracked",
    description,
    domain,
    website: `https://${domain}`,
    revenue: "Not disclosed",
    employees: "Not disclosed",
    growth: "Not disclosed",
    coreBusiness,
    keyMarkets: options.keyMarkets ?? markets,
    latestSignalId: options.latestSignalId,
    addedAt: "2026-11-01",
    createdAt: timestamp,
    updatedAt: timestamp,
    scrapingUrls: emptySources,
  };
}

export const ASPIRE_SERVICE_LINES = [
  "Banking & Premium Cardholder Concierge",
  "Luxury Lifestyle & Personal Concierge",
  "Travel Management & Travel Benefits",
  "Rewards, Loyalty & Benefits Management",
  "Employee Concierge & Corporate Benefits",
  "Experiences, Hospitality & Lifestyle Partnerships",
  "Digital Concierge & Technology-enabled Services",
] as const;

export const MOCK_COMPETITORS: Competitor[] = [
  provider(
    "aspire-lifestyles",
    "Aspire Lifestyles",
    "aspirelifestyles.com",
    "Primary customer workspace. Global loyalty solutions, premium concierge programmes, employee concierge, travel services and lifestyle partnerships.",
    [...ASPIRE_SERVICE_LINES],
    { primary: true },
  ),
  provider(
    "ten-technologies-group",
    "Ten Technologies Group",
    "tenlifestylegroup.com",
    "Premium customer-experience and loyalty platform serving financial institutions and other premium brands; formerly Ten Lifestyle Group.",
    ["Cardholder Concierge", "Travel & Lifestyle", "Rewards & Loyalty", "Digital Concierge"],
    { latestSignalId: "sig-001", keyMarkets: ["Global", "Europe", "North America", "Asia Pacific"] },
  ),
  provider(
    "john-paul",
    "John Paul",
    "johnpaul.com",
    "Accor group concierge and loyalty specialist with premium travel, lifestyle, events and corporate concierge propositions.",
    ["Luxury Concierge", "Travel", "Rewards & Loyalty", "Experiences", "Corporate Concierge"],
    { latestSignalId: "sig-002", keyMarkets: ["Global", "Europe", "North America", "Middle East"] },
  ),
  provider(
    "quintessentially",
    "Quintessentially",
    "quintessentially.com",
    "Luxury lifestyle management and concierge provider spanning travel, exclusive access, events, dining and corporate services.",
    ["Luxury Concierge", "Travel", "Experiences", "Corporate Concierge", "Membership"],
    { latestSignalId: "sig-003", keyMarkets: ["Global", "Europe", "North America", "Middle East", "Asia Pacific"] },
  ),
  provider(
    "knightsbridge-circle",
    "Knightsbridge Circle",
    "knightsbridgecircle.com",
    "Ultra-high-net-worth private concierge and lifestyle management specialist.",
    ["Luxury Concierge", "Travel", "Experiences", "Private Membership"],
    { latestSignalId: "sig-004", keyMarkets: ["Global", "Europe", "Middle East", "Asia Pacific"] },
  ),
  provider(
    "one-concierge",
    "One Concierge",
    "oneconcierge.com",
    "Global concierge-services provider across personal, corporate, travel and lifestyle programme needs.",
    ["Personal Concierge", "Corporate Concierge", "Travel", "Experiences"],
    { latestSignalId: "sig-005", keyMarkets: ["Global", "North America", "Europe", "Middle East", "Asia Pacific"] },
  ),
  provider(
    "collinson",
    "Collinson",
    "collinsongroup.com",
    "Adjacent loyalty and travel-experience ecosystem spanning airport experiences, membership programmes and customer engagement.",
    ["Travel Benefits", "Airport Experiences", "Rewards & Loyalty", "Digital Platforms"],
    { latestSignalId: "sig-006", keyMarkets: ["Global", "Europe", "North America", "Asia Pacific"] },
  ),
  provider(
    "visa",
    "Visa",
    "visa.com",
    "Card-network benchmark for premium cardholder benefits, Visa Infinite Concierge and travel, dining and entertainment services.",
    ["Cardholder Benefits", "Premium Concierge", "Travel", "Experiences"],
    { latestSignalId: "sig-007", keyMarkets: ["Global"] },
  ),
  provider(
    "mastercard",
    "Mastercard",
    "mastercard.com",
    "Card-network benchmark for Mastercard Concierge and Travel & Lifestyle Services, airport benefits and cardholder engagement.",
    ["Cardholder Benefits", "Concierge", "Travel", "Rewards & Benefits"],
    { latestSignalId: "sig-008", keyMarkets: ["Global"] },
  ),
  provider(
    "american-express",
    "American Express",
    "americanexpress.com",
    "Premium payments and travel ecosystem with cardholder concierge, travel services, Membership Rewards and exclusive experiences.",
    ["Premium Cardholder Services", "Travel", "Rewards & Loyalty", "Experiences"],
    { latestSignalId: "sig-009", keyMarkets: ["Global", "North America", "Europe", "Asia Pacific"] },
  ),
  provider(
    "innerplace",
    "Innerplace",
    "innerplace.co.uk",
    "Private members’ concierge and lifestyle service with hospitality, dining, events and travel access.",
    ["Luxury Concierge", "Hospitality", "Experiences", "Membership"],
    { latestSignalId: "sig-010", keyMarkets: ["Europe", "United Kingdom"] },
  ),
];

export const AVAILABLE_TO_ADD: UntrackableCompetitor[] = [
  {
    id: "pure-entertainment-group",
    name: "Pure Entertainment Group",
    slug: "pure-entertainment-group",
    description: "Luxury concierge and bespoke travel and experience specialist.",
    coreBusiness: ["Luxury Concierge", "Travel", "Experiences"],
    keyMarkets: ["Global", "North America", "Europe"],
  },
  {
    id: "capital-concierge",
    name: "Capital Concierge",
    slug: "capital-concierge",
    description: "Personal and corporate concierge service provider.",
    coreBusiness: ["Personal Concierge", "Corporate Concierge", "Lifestyle Services"],
    keyMarkets: ["North America"],
  },
  {
    id: "bon-vivant",
    name: "Bon Vivant",
    slug: "bon-vivant",
    description: "Luxury lifestyle and concierge services.",
    coreBusiness: ["Luxury Concierge", "Travel", "Experiences"],
    keyMarkets: ["Global"],
  },
  {
    id: "red-butler",
    name: "Red Butler",
    slug: "red-butler",
    description: "Personal and corporate concierge services.",
    coreBusiness: ["Personal Concierge", "Corporate Concierge", "Lifestyle Services"],
    keyMarkets: ["North America"],
  },
  {
    id: "the-fixer",
    name: "The Fixer Lifestyle Group",
    slug: "the-fixer",
    description: "Lifestyle management and concierge services.",
    coreBusiness: ["Luxury Concierge", "Travel", "Experiences"],
    keyMarkets: ["Global"],
  },
];

export const COMPETITOR_SLUG_MAP = new Map<string, Competitor | UntrackableCompetitor>();
MOCK_COMPETITORS.forEach((company) => COMPETITOR_SLUG_MAP.set(company.slug, company));
AVAILABLE_TO_ADD.forEach((company) => COMPETITOR_SLUG_MAP.set(company.slug, company));
