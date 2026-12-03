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
