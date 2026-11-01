/**
 * Shared normalizers for live intelligence and dashboard filters.
 * Source feeds use different vocabularies (e.g. acquisition vs M&A).
 */
export function normalizeSearchText(value: unknown): string {
  return String(value ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function normalizeSignalType(...values: unknown[]): string {
  let fallback = "";
  for (const value of values) {
    const raw = String(value ?? "").trim();
    if (!raw) continue;
    const text = normalizeSearchText(raw);
    if (/\b(m a|merger|mergers|acquisition|acquisitions|buyout|divestiture)\b/.test(text)) return "M&A";
    if (/sustainab|\besg\b|carbon|climate|decarbon/.test(text)) return "Sustainability";
    if (/leadership|executive|appointment|appointed|board member|chief executive|\bceo\b|\bcfo\b|management change|director appointed/.test(text)) return "Leadership";
    if (/financial|finance|earnings|revenue|profit|margin|funding|cash flow|quarterly result|half year result|fiscal/.test(text)) return "Financial";
    if (/hiring|job posting|job openings|recruit|talent|workforce|headcount|vacanc/.test(text)) return "Hiring";
    if (/product|service offering|new service|launched|launch|new offering|portfolio|capabilit|concierge|travel|loyalty|experience|hospitality|benefit|reward|member programme|member program/.test(text)) return /service offering|new service|service proposition|concierge|travel|loyalty|experience|hospitality|benefit|reward|member programme|member program/.test(text) ? "Service / Experience" : "Product";
    if (/expansion|expand|geograph|market entry|opened|opening|new location|new region|footprint|office opening|regional presence/.test(text)) return "Expansion";
    if (/partnership|partnered|alliance|collaborat|joint venture/.test(text)) return "Partnership";
    if (/contract|tender|awarded|award|customer win|client win|service agreement/.test(text)) return "Contract";
    if (/regulat|compliance|legislation|directive|legal action|patent|standard update/.test(text)) return "Regulation";
    if (/pricing|price increase|price change|cost change/.test(text)) return "Pricing";
    if (/technology|technolog|software|digital|cyber|artificial intelligence|\bai\b|automation|cloud stack/.test(text)) return "Technology";
    const words = raw.replace(/[_/]+/g, " ").split(/\s+/).filter(Boolean);
    if (!fallback) fallback = words.map((word) => word.length <= 3 ? word.toUpperCase() : word[0].toUpperCase() + word.slice(1).toLowerCase()).join(" ");
  }
  return fallback || "Other";
}

export function normalizeThemeName(...values: unknown[]): string {
  for (const value of values) {
    const raw = String(value ?? "").trim();
    if (!raw) continue;
    const text = normalizeSearchText(raw);
    if (/regulat|compliance|legislation|directive/.test(text)) return "Regulatory";
    const family = normalizeSignalType(raw);
    if (family !== "Other") return family === "Regulation" ? "Regulatory" : family;
    return raw.split(/[_/]+/).filter(Boolean).map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase()).join(" ");
  }
  return "Other";
}

export function parseSignalDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const raw = String(value).trim();
  const match = raw.match(/^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/);
  if (match) {
    const months: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
    const month = months[match[2].slice(0, 3).toLowerCase()];
    if (month !== undefined) {
      const date = new Date(Number(match[3]), month, Number(match[1]));
      return Number.isNaN(date.getTime()) ? null : date;
    }
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function isWithinTimeFilter(
  value: unknown,
  timeFilter: string | undefined,
  customStartDate = "",
  customEndDate = "",
  now = new Date(),
): boolean {
  const date = parseSignalDate(value);
  if (!date) return false;
  if (timeFilter === "Custom") {
    if (customStartDate) {
      const start = new Date(customStartDate + "T00:00:00");
      if (!Number.isNaN(start.getTime()) && date < start) return false;
    }
    if (customEndDate) {
      const end = new Date(customEndDate + "T23:59:59.999");
      if (!Number.isNaN(end.getTime()) && date > end) return false;
    }
    return date <= now;
  }
  const days = timeFilter === "Last 7 Days" ? 7 : timeFilter === "Last 30 Days" ? 30 : timeFilter === "Last 90 Days" ? 90 : null;
  if (days === null) return date <= now;
  const threshold = new Date(now);
  threshold.setDate(threshold.getDate() - days);
  threshold.setHours(0, 0, 0, 0);
  return date >= threshold && date <= now;
}

export function inferSignalFunction(signal: {
  type?: string;
  category?: string;
  pillar?: string;
  title?: string;
  summary?: string;
  businessLine?: string;
  function?: string;
}): string | undefined {
  if (signal.function?.trim()) return signal.function.trim();
  const text = normalizeSearchText([signal.type, signal.category, signal.pillar, signal.title, signal.summary, signal.businessLine].filter(Boolean).join(" "));
  if (/financial|finance|earnings|revenue|profit|margin|cash flow/.test(text)) return "Finance";
  if (/regulat|compliance|legislation|directive|patent|legal/.test(text)) return "Legal";
  if (/hiring|recruit|talent|employee|workforce|job posting/.test(text)) return "HR";
  if (/leadership|executive|appointment|chief executive|\bceo\b|\bcfo\b|board member|director appointed/.test(text)) return "Executive";
  if (/contract|tender|customer win|client win|sales agreement|awarded/.test(text)) return "Sales";
  if (/technology|software|digital|cyber|artificial intelligence|automation|cloud/.test(text)) return "Technology";
  if (/operations|operating model|service delivery|fulfilment|fulfillment|concierge operations|travel operations|member support|customer experience/.test(text)) return "Operations";
  if (/strategy|strategic|partnership|alliance|acquisition|merger|expansion|market entry/.test(text)) return "Strategy";
  return undefined;
}

export function matchesNormalizedOption(values: unknown[], selected: string): boolean {
  const target = normalizeSearchText(selected);
  if (!target) return false;
  const targetFamily = normalizeSignalType(selected);

  // Source records frequently contain a specific country or service proposition while
  // dashboard filters intentionally expose broader, user-friendly groupings.
  const geographyAliases: Record<string, string[]> = {
    "north america": ["north america", "north american", "united states", "u s", "usa", "canada", "mexico"],
    europe: [
      "europe", "european union", "united kingdom", "uk", "germany", "italy", "poland", "spain",
      "france", "netherlands", "belgium", "switzerland", "sweden", "norway", "denmark", "finland",
      "ireland", "portugal", "austria", "czech", "romania", "greece", "hungary",
    ],
    "middle east": ["middle east", "saudi arabia", "saudi", "united arab emirates", "uae", "qatar", "oman", "kuwait", "bahrain", "jordan"],
    apac: ["apac", "asia pacific", "australia", "japan", "china", "india", "south korea", "korea", "singapore", "thailand", "malaysia", "indonesia", "vietnam", "new zealand", "taiwan", "hong kong", "philippines"],
    "latin america": ["latin america", "brazil", "argentina", "chile", "colombia", "peru", "ecuador", "uruguay", "venezuela"],
  };
  const lineKeywords = new Set([
    "concierge", "travel", "loyalty", "benefits", "hospitality", "experiences", "member services", "digital",
  ]);
  const aliases = geographyAliases[target];
  return values.some((value) => {
    if (value === null || value === undefined || String(value).trim() === "") return false;
    const text = normalizeSearchText(value);
    const family = normalizeSignalType(value);
    if (text === target) return true;
    if (aliases?.some((alias) => text.includes(normalizeSearchText(alias)))) return true;
    if (lineKeywords.has(target) && text.includes(target)) return true;
    if (target === "product service" && family === "Product") return true;
    if (family === targetFamily && targetFamily !== "Other") return true;
    return false;
  });
}
