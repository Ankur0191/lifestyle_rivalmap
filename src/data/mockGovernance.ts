/**
 * Governance preview data for Aspire Lifestyles.
 *
 * No executive or board records are seeded. Add people only when supported by
 * a current, attributable company or regulatory source.
 */
import type { GovernanceIntelligence } from "@/lib/intelligence/types";

export const MOCK_GOVERNANCE: Record<string, GovernanceIntelligence> = {};

export function getMockGovernance(slug: string): GovernanceIntelligence | undefined {
  return MOCK_GOVERNANCE[slug];
}
