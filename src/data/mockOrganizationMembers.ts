// ── Local preview teammates ───────────────────────────────────────────────────
// These generic profiles are used only by the session-only collaboration preview.
// Production workspace membership is sourced from organization_members + profiles.

export type OrgMember = {
  id: string;
  name: string;
  initials: string;
  role: string;
  avatarGradient: [string, string];
};

export const MOCK_ORG_MEMBERS: OrgMember[] = [
  { id: "u1", name: "Workspace Admin", initials: "WA", role: "Workspace owner", avatarGradient: ["#3478D4", "#245DAA"] },
  { id: "u2", name: "Travel Programme Lead", initials: "TP", role: "Travel & benefits", avatarGradient: ["#39856C", "#286A54"] },
  { id: "u3", name: "Concierge Operations Lead", initials: "CO", role: "Concierge operations", avatarGradient: ["#C46652", "#A64E3B"] },
  { id: "u4", name: "Digital Experience Lead", initials: "DE", role: "Digital experience", avatarGradient: ["#7959B6", "#604293"] },
  { id: "u5", name: "Partnerships Manager", initials: "PM", role: "Partnerships", avatarGradient: ["#3478D4", "#245DAA"] },
  { id: "u6", name: "Loyalty Programme Manager", initials: "LP", role: "Loyalty & rewards", avatarGradient: ["#39856C", "#286A54"] },
  { id: "u7", name: "Member Experience Analyst", initials: "ME", role: "Member experience", avatarGradient: ["#C46652", "#A64E3B"] },
  { id: "u8", name: "Regional Research Lead", initials: "RR", role: "Market research", avatarGradient: ["#7959B6", "#604293"] },
];

export const ORG_MEMBER_MAP = new Map<string, OrgMember>(
  MOCK_ORG_MEMBERS.map((member) => [member.id, member])
);

export const CURRENT_MOCK_USER: OrgMember = MOCK_ORG_MEMBERS[0];
