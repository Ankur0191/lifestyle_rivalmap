export type ServiceArea =
  | "cardholder"
  | "luxury"
  | "travel"
  | "loyalty"
  | "employee"
  | "experiences"
  | "digital";

export type PresenceLevel = "strong" | "established" | "limited" | "none";

export type ServiceMixEntry = {
  companySlug: string;
  serviceArea: ServiceArea;
  presence: PresenceLevel;
  geographies?: string[];
  capabilities?: string[];
  relatedPillar: string;
  sourcesCount: number;
};

export const SERVICE_AREA_LABELS: Record<ServiceArea, string> = {
  cardholder: "Banking & premium cardholder concierge",
  luxury: "Luxury lifestyle & personal concierge",
  travel: "Travel management & travel benefits",
  loyalty: "Rewards, loyalty & benefits management",
  employee: "Employee concierge & corporate benefits",
  experiences: "Experiences, hospitality & lifestyle partnerships",
  digital: "Digital concierge & technology-enabled services",
};

export const SERVICE_AREA_SHORT_LABELS: Record<ServiceArea, string> = {
  cardholder: "Cardholder",
  luxury: "Luxury concierge",
  travel: "Travel benefits",
  loyalty: "Loyalty",
  employee: "Employee benefits",
  experiences: "Experiences",
  digital: "Digital concierge",
};

export const SERVICE_AREA_PILLAR_MAP: Record<ServiceArea, string> = {
  cardholder: "business-client-intelligence",
  luxury: "consumer-sentiment",
  travel: "business-intelligence",
  loyalty: "strategic-movement",
  employee: "commercial-feedback",
  experiences: "business-client-intelligence",
  digital: "digital-social-intelligence",
};

export const SERVICE_AREAS: ServiceArea[] = [
  "cardholder",
  "luxury",
  "travel",
  "loyalty",
  "employee",
  "experiences",
  "digital",
];

// Preview coverage only. Values illustrate possible positioning for the comparison view,
// not a verified assessment of any provider. sourcesCount remains zero until evidence is connected.
const createEntry = (
  companySlug: string,
  serviceArea: ServiceArea,
  presence: PresenceLevel,
  capabilities: string[] = [],
): ServiceMixEntry => ({
  companySlug,
  serviceArea,
  presence,
  relatedPillar: SERVICE_AREA_PILLAR_MAP[serviceArea],
  sourcesCount: 0,
  capabilities,
});

const rows: Record<string, Record<ServiceArea, [PresenceLevel, string[]]>> = {
  "aspire-lifestyles": {
    cardholder: ["strong", ["Premium cardholder programmes", "24/7 concierge"]],
    luxury: ["strong", ["Personal lifestyle concierge", "High-touch fulfilment"]],
    travel: ["strong", ["Bespoke travel", "Travel assistance"]],
    loyalty: ["strong", ["Programme design", "Benefits and partnerships"]],
    employee: ["strong", ["Employee concierge", "Work-life benefits"]],
    experiences: ["strong", ["Dining and events", "Global lifestyle partners"]],
    digital: ["strong", ["Digital concierge", "CRM and knowledge systems"]],
  },
  "ten-technologies-group": {
    cardholder: ["strong", ["Financial institution programmes"]],
    luxury: ["established", ["Lifestyle management"]],
    travel: ["strong", ["Travel and destination support"]],
    loyalty: ["strong", ["Customer experience platform"]],
    employee: ["limited", ["Corporate client programmes"]],
    experiences: ["established", ["Dining and entertainment"]],
    digital: ["strong", ["Digital platform", "AI-enabled products"]],
  },
  "john-paul": {
    cardholder: ["established", ["Premium client programmes"]],
    luxury: ["strong", ["Luxury concierge"]],
    travel: ["strong", ["Travel planning"]],
    loyalty: ["strong", ["Loyalty and customer engagement"]],
    employee: ["established", ["Corporate concierge"]],
    experiences: ["strong", ["Events and exclusive access"]],
    digital: ["established", ["Member-facing digital services"]],
  },
  quintessentially: {
    cardholder: ["limited", ["Premium brand programmes"]],
    luxury: ["strong", ["Luxury lifestyle management"]],
    travel: ["strong", ["In-house travel expertise"]],
    loyalty: ["established", ["Membership benefits"]],
    employee: ["strong", ["Corporate employee concierge"]],
    experiences: ["strong", ["Events and exclusive access"]],
    digital: ["established", ["Membership portal and app"]],
  },
  "knightsbridge-circle": {
    cardholder: ["limited", ["Private client services"]],
    luxury: ["strong", ["Ultra-high-net-worth concierge"]],
    travel: ["established", ["Bespoke travel"]],
    loyalty: ["limited", ["Private membership"]],
    employee: ["limited", ["Executive lifestyle support"]],
    experiences: ["strong", ["Exclusive access"]],
    digital: ["limited", ["Member service channels"]],
  },
  "one-concierge": {
    cardholder: ["established", ["Premium client programmes"]],
    luxury: ["established", ["Personal concierge"]],
    travel: ["strong", ["Travel assistance"]],
    loyalty: ["established", ["Membership services"]],
    employee: ["established", ["Corporate concierge"]],
    experiences: ["established", ["Event access"]],
    digital: ["established", ["Digital request channels"]],
  },
  collinsongroup: {
    cardholder: ["strong", ["Cardholder and membership services"]],
    luxury: ["limited", ["Premium customer experiences"]],
    travel: ["strong", ["Airport and travel experiences"]],
    loyalty: ["strong", ["Loyalty programmes"]],
    employee: ["limited", ["Corporate programmes"]],
    experiences: ["strong", ["Airport experiences"]],
    digital: ["established", ["Digital membership platforms"]],
  },
  visa: {
    cardholder: ["strong", ["Visa Infinite Concierge"]],
    luxury: ["limited", ["Premium lifestyle benefits"]],
    travel: ["established", ["Travel benefits"]],
    loyalty: ["strong", ["Cardholder benefits"]],
    employee: ["none", []],
    experiences: ["established", ["Dining and entertainment access"]],
    digital: ["established", ["Cardholder digital services"]],
  },
  mastercard: {
    cardholder: ["strong", ["Mastercard Concierge"]],
    luxury: ["limited", ["Premium lifestyle services"]],
    travel: ["strong", ["Travel & Lifestyle Services"]],
    loyalty: ["strong", ["Cardholder benefits"]],
    employee: ["none", []],
    experiences: ["established", ["Airport and event experiences"]],
    digital: ["established", ["Digital cardholder services"]],
  },
  "american-express": {
    cardholder: ["strong", ["Premium cardmember services"]],
    luxury: ["strong", ["Premium lifestyle concierge"]],
    travel: ["strong", ["Travel services"]],
    loyalty: ["strong", ["Membership Rewards"]],
    employee: ["limited", ["Corporate travel and services"]],
    experiences: ["strong", ["Exclusive experiences"]],
    digital: ["established", ["Digital membership services"]],
  },
  innerplace: {
    cardholder: ["limited", ["Private client services"]],
    luxury: ["strong", ["Private members’ concierge"]],
    travel: ["established", ["Travel planning"]],
    loyalty: ["established", ["Membership benefits"]],
    employee: ["established", ["Corporate services"]],
    experiences: ["strong", ["Hospitality and events"]],
    digital: ["limited", ["Member service channels"]],
  },
};

export const MOCK_SERVICE_MIX: ServiceMixEntry[] = Object.entries(rows).flatMap(
  ([companySlug, areas]) =>
    SERVICE_AREAS.map((serviceArea) => {
      const [presence, capabilities] = areas[serviceArea];
      return createEntry(companySlug, serviceArea, presence, capabilities);
    }),
);
