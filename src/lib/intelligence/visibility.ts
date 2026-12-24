import type { DevelopmentRow } from "@/lib/supabase/types";

type ClassifiedDevelopment = Pick<DevelopmentRow, "category" | "event_type" | "title" | "details">;

function normalizedClassification(value: unknown): string {
  return typeof value === "string"
    ? value.toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim()
    : "";
}

/**
 * Digital Technology records belong inside the Technology Intelligence pillar.
 * Use explicit pillar/category/event classifications and the known technology
 * change title pattern; do not scan summaries or arbitrary article text, since
 * ordinary commercial developments may legitimately discuss technology.
 */
export function isDigitalTechnologyDevelopment(development: ClassifiedDevelopment): boolean {
  const details = development.details && typeof development.details === "object" && !Array.isArray(development.details)
    ? development.details as Record<string, unknown>
    : {};

  const classifications = [
    development.category,
    development.event_type,
    details.pillar_code,
    details.pillar_name,
  ].map(normalizedClassification);

  const digitalTechnologyLabels = new Set([
    "technology",
    "technology intelligence",
    "digital technology",
    "digital technology intelligence",
    "digital technology intelligence pillar",
    "technology change",
    "technology added",
    "technology removed",
    "technology version changed",
  ]);

  if (classifications.some((value) => digitalTechnologyLabels.has(value))) return true;

  return /^technology\s+(added|removed|version changed|changed|detected|updated)\b/i.test(
    development.title || "",
  );
}
/**
 * Keeps Digital Technology intelligence inside the Technology pillar.
 * Classification uses explicit pillar/category/event fields and known
 * technology-change titles; it deliberately does not scan article summaries,
 * because commercial developments may legitimately mention technology.
 */
function normalizedVisibilityLabel(value: unknown): string {
  return typeof value === "string"
    ? value.toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim()
    : "";
}

const DIGITAL_TECHNOLOGY_LABELS = new Set([
  "technology",
  "technology intelligence",
  "digital",
  "digital technology",
  "digital technology intelligence",
  "technology change",
  "technology added",
  "technology removed",
  "technology version changed",
]);

export function isDigitalTechnologyRecord(record: Record<string, unknown>): boolean {
  const pillar = normalizedVisibilityLabel(record.pillar);
  if (pillar === "digital" || pillar === "technology" || pillar === "technology intelligence") return true;

  const classifications = [
    record.category,
    record.event_type,
    record.type,
    record.item_type,
    record.source_type,
  ].map(normalizedVisibilityLabel);

  if (classifications.some((value) => DIGITAL_TECHNOLOGY_LABELS.has(value))) return true;

  const titles = [record.title, record.article_title]
    .filter((value): value is string => typeof value === "string")
    .join(" ");

  return /technology\s+(added|removed|version changed|changed|detected|updated)\b/i.test(titles);
}
