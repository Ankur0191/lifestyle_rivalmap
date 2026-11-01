export type ExecutiveSignalTheme = {
  theme: string;
  implication: string;
  relatedSignalIds: string[];
};

// Preview themes for the Aspire Lifestyles workspace.
// Each theme groups sample signals; replace these with evidence-backed synthesis when live feeds connect.
export const MOCK_THEMES: ExecutiveSignalTheme[] = [
  {
    theme: "Premium cardholder value",
    implication: "Concierge quality, benefit relevance and issuer relationships shape differentiation",
    relatedSignalIds: ["sig-001", "sig-002", "sig-007"],
  },
  {
    theme: "Luxury lifestyle and access",
    implication: "Local expertise and exclusive experiences can strengthen premium membership value",
    relatedSignalIds: ["sig-003", "sig-004", "sig-010"],
  },
  {
    theme: "Travel and loyalty ecosystems",
    implication: "Travel benefits and partner networks create opportunities to extend member engagement",
    relatedSignalIds: ["sig-006", "sig-008", "sig-009"],
  },
  {
    theme: "Digital concierge delivery",
    implication: "Human service supported by personalisation technology is a core operating-model benchmark",
    relatedSignalIds: ["sig-001", "sig-005"],
  },
];
