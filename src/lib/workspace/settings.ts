export const WORKSPACE_THEMES = [
  {
    id: "executive-light",
    name: "Signal & Evidence",
    description: "RivalMap's standard light system: precise, calm and information-led.",
    mode: "light",
    accent: "#234F9B",
    accentSoft: "#EAF1FA",
    surface: "#FFFFFF",
    preview: ["#F5F7F9", "#234F9B", "#D5DEE7"],
  },
  {
    id: "midnight",
    name: "Midnight Intelligence",
    description: "The same RivalMap colour language, calibrated for focused dark work.",
    mode: "dark",
    accent: "#477CBF",
    accentSoft: "#1D3551",
    surface: "#142338",
    preview: ["#0C1726", "#477CBF", "#2A3D54"],
  },
] as const;

export type WorkspaceThemeId = (typeof WORKSPACE_THEMES)[number]["id"];
export const WORKSPACE_THEME_IDS = WORKSPACE_THEMES.map((theme) => theme.id);
export type PriorityLevel = "critical" | "high" | "normal" | "low";

export const SERVICE_LINES = [
  { id: "cardholder_concierge", label: "Banking & premium cardholder concierge" },
  { id: "luxury_lifestyle", label: "Luxury lifestyle & personal concierge" },
  { id: "travel_benefits", label: "Travel management & travel benefits" },
  { id: "loyalty_rewards", label: "Rewards, loyalty & benefits management" },
  { id: "employee_benefits", label: "Employee concierge & corporate benefits" },
  { id: "experiences_partnerships", label: "Experiences, hospitality & lifestyle partnerships" },
  { id: "digital_concierge", label: "Digital concierge & technology-enabled services" },
] as const;

export const GEOGRAPHIES = [
  { id: "north_america", label: "North America" },
  { id: "latin_america", label: "Latin America" },
  { id: "europe", label: "Europe" },
  { id: "middle_east_africa", label: "Middle East & Africa" },
  { id: "asia_pacific", label: "Asia Pacific" },
] as const;

export const PRIORITY_TOPICS = [
  { id: "client_programme_wins", label: "Client wins & programme launches", description: "New issuer, employer, brand and client relationships." },
  { id: "partnerships_alliances", label: "Partnerships & alliances", description: "Airline, hotel, payments, hospitality and experience partners." },
  { id: "service_innovation", label: "Service & experience innovation", description: "New concierge, travel, lifestyle and member propositions." },
  { id: "geographic_expansion", label: "Geographic expansion", description: "New markets, local operations and regional coverage." },
  { id: "loyalty_rewards", label: "Loyalty, rewards & benefits", description: "Programme design, benefit changes and redemption propositions." },
  { id: "digital_concierge", label: "Digital concierge & AI", description: "Apps, messaging, automation, personalisation and AI capabilities." },
  { id: "leadership_talent", label: "Leadership & talent", description: "Executive changes, specialist hiring and workforce signals." },
  { id: "ma_investment", label: "M&A & investment", description: "Acquisitions, divestments, investments and ownership changes." },
  { id: "pricing_offers", label: "Pricing & competitive offers", description: "Membership, service pricing and premium benefit packages." },
  { id: "member_sentiment", label: "Member experience & sentiment", description: "Reviews, satisfaction, customer expectations and service quality." },
] as const;

export type PriorityTopicId = (typeof PRIORITY_TOPICS)[number]["id"];

export type WorkspaceSettings = {
  theme: WorkspaceThemeId;
  serviceLines: string[];
  geographies: string[];
  prioritySettings: Record<PriorityTopicId, PriorityLevel>;
  notifications: {
    inApp: boolean;
    criticalAlerts: boolean;
    highAlerts: boolean;
    weeklyDigest: boolean;
  };
};

export const DEFAULT_WORKSPACE_SETTINGS: WorkspaceSettings = {
  theme: "executive-light",
  serviceLines: SERVICE_LINES.map((item) => item.id),
  geographies: GEOGRAPHIES.map((item) => item.id),
  prioritySettings: {
    client_programme_wins: "critical",
    partnerships_alliances: "high",
    service_innovation: "critical",
    geographic_expansion: "high",
    loyalty_rewards: "high",
    digital_concierge: "high",
    leadership_talent: "normal",
    ma_investment: "high",
    pricing_offers: "normal",
    member_sentiment: "normal",
  },
  notifications: {
    inApp: true,
    criticalAlerts: true,
    highAlerts: true,
    weeklyDigest: true,
  },
};

export function isWorkspaceTheme(value: unknown): value is WorkspaceThemeId {
  return WORKSPACE_THEMES.some((theme) => theme.id === value);
}

const PRIORITY_LEVELS: PriorityLevel[] = ["critical", "high", "normal", "low"];

export function normalizeWorkspaceSettings(value: unknown): WorkspaceSettings {
  const source = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const rawPriorities = source.prioritySettings && typeof source.prioritySettings === "object"
    ? source.prioritySettings as Record<string, unknown>
    : {};
  const rawNotifications = source.notifications && typeof source.notifications === "object"
    ? source.notifications as Record<string, unknown>
    : {};
  const allowedServiceLines = new Set<string>(SERVICE_LINES.map((item) => item.id));
  const allowedGeographies = new Set<string>(GEOGRAPHIES.map((item) => item.id));
  const serviceLines = Array.isArray(source.serviceLines)
    ? [...new Set(source.serviceLines.filter((item): item is string => typeof item === "string" && allowedServiceLines.has(item)))]
    : [...DEFAULT_WORKSPACE_SETTINGS.serviceLines];
  const geographies = Array.isArray(source.geographies)
    ? [...new Set(source.geographies.filter((item): item is string => typeof item === "string" && allowedGeographies.has(item)))]
    : [...DEFAULT_WORKSPACE_SETTINGS.geographies];

  const prioritySettings = { ...DEFAULT_WORKSPACE_SETTINGS.prioritySettings };
  for (const topic of PRIORITY_TOPICS) {
    const candidate = rawPriorities[topic.id];
    if (typeof candidate === "string" && PRIORITY_LEVELS.includes(candidate as PriorityLevel)) {
      prioritySettings[topic.id] = candidate as PriorityLevel;
    }
  }

  return {
    theme: isWorkspaceTheme(source.theme) ? source.theme : DEFAULT_WORKSPACE_SETTINGS.theme,
    serviceLines: serviceLines.length ? serviceLines : [...DEFAULT_WORKSPACE_SETTINGS.serviceLines],
    geographies: geographies.length ? geographies : [...DEFAULT_WORKSPACE_SETTINGS.geographies],
    prioritySettings,
    notifications: {
      inApp: typeof rawNotifications.inApp === "boolean" ? rawNotifications.inApp : true,
      criticalAlerts: typeof rawNotifications.criticalAlerts === "boolean" ? rawNotifications.criticalAlerts : true,
      highAlerts: typeof rawNotifications.highAlerts === "boolean" ? rawNotifications.highAlerts : true,
      weeklyDigest: typeof rawNotifications.weeklyDigest === "boolean" ? rawNotifications.weeklyDigest : true,
    },
  };
}

export function applyWorkspaceTheme(theme: WorkspaceThemeId, persist = true) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  if (persist && typeof window !== "undefined") {
    try {
      window.localStorage.setItem("rivalmap:workspace-theme", theme);
    } catch {
      // Theme remains applied for the current page when storage is unavailable.
    }
  }
}
