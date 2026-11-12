export type ServiceArea =
  | "cardholder"
  | "luxury"
  | "travel"
  | "loyalty"
  | "employee"
  | "experiences"
  | "digital";

export type PresenceLevel = "strong" | "established" | "limited" | "not_evidenced";
export type EvidenceConfidence = "high" | "medium" | "low";

export type ServiceMixEvidenceSource = {
  title: string;
  url: string;
  evidence: string;
};

export type ServiceMixCompany = {
  id: string;
  name: string;
  slug: string;
  isPrimary: boolean;
  displayOrder: number;
};

export type ServiceMixEntry = {
  id: string;
  companyId: string;
  companySlug: string;
  companyName: string;
  serviceArea: ServiceArea;
  presence: PresenceLevel;
  capabilities: string[];
  evidenceSummary: string;
  evidenceSources: ServiceMixEvidenceSource[];
  confidence: EvidenceConfidence;
  checkedAt: string;
  relatedPillar: string;
  sourcesCount: number;
};

export type ServiceMixPayload = {
  companies: ServiceMixCompany[];
  entries: ServiceMixEntry[];
  checkedAt: string | null;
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

export const PRESENCE_LEVELS: Record<PresenceLevel, { label: string; count: number }> = {
  strong: { label: "Core service", count: 3 },
  established: { label: "Established", count: 2 },
  limited: { label: "Limited / adjacent", count: 1 },
  not_evidenced: { label: "No first-party evidence found", count: 0 },
};

export const EMPTY_SERVICE_MIX: ServiceMixPayload = {
  companies: [],
  entries: [],
  checkedAt: null,
};
