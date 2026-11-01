// ── Mock Organisation Members ─────────────────────────────────────────────────
// Represents the current user's organisation team for the Delegate dialog.
// In Stage 3 this data comes from the organization_members + profiles tables.

export type OrgMember = {
  id: string;
  name: string;
  initials: string;
  role: string;
  /** CSS linear-gradient from/to colours for the avatar bubble. */
  avatarGradient: [string, string];
};

export const MOCK_ORG_MEMBERS: OrgMember[] = [
  {
    id: "u1",
    name: "Hinda Gharbi",
    initials: "HG",
    role: "Chief Executive Officer",
    avatarGradient: ["#A05AFF", "#9E58FF"],
  },
  {
    id: "u2",
    name: "François Chabas",
    initials: "FC",
    role: "Executive Vice-President, Chief Financial Officer",
    avatarGradient: ["#1BCFB4", "#4BCBEB"],
  },
  {
    id: "u3",
    name: "Philipp Karmires",
    initials: "PK",
    role: "Executive Vice-President, Chief Digital & Innovation Officer",
    avatarGradient: ["#FE9496", "#FF8C42"],
  },
  {
    id: "u4",
    name: "Maria Lorente Fraguas",
    initials: "ML",
    role: "Executive Vice-President, Chief People Officer",
    avatarGradient: ["#4BCBEB", "#1BCFB4"],
  },
  {
    id: "u5",
    name: "Béatrice Place-Faget",
    initials: "BP",
    role: "Executive Vice-President, Legal & Internal Audit",
    avatarGradient: ["#9E58FF", "#A05AFF"],
  },
  {
    id: "u6",
    name: "Marios Broustas",
    initials: "MB",
    role: "Executive Vice-President, Corporate Development",
    avatarGradient: ["#A05AFF", "#4BCBEB"],
  },
  {
    id: "u7",
    name: "Catherine Chen",
    initials: "CC",
    role: "Executive Vice-President, Consumer Products Services",
    avatarGradient: ["#1BCFB4", "#9E58FF"],
  },
  {
    id: "u8",
    name: "Matthieu Gondallier de Tugny",
    initials: "MG",
    role: "Executive Vice-President, Industrials & Commodities",
    avatarGradient: ["#FE9496", "#A05AFF"],
  },
  {
    id: "u9",
    name: "Marc Roussel",
    initials: "MR",
    role: "Executive Vice-President, Urbanization & Assurance",
    avatarGradient: ["#4BCBEB", "#FE9496"],
  },
  {
    id: "u10",
    name: "Santiago Arias Duval",
    initials: "SA",
    role: "Executive Vice-President, Americas",
    avatarGradient: ["#9E58FF", "#1BCFB4"],
  },
  {
    id: "u11",
    name: "Khurram Majeed",
    initials: "KM",
    role: "Executive Vice-President, Middle East, Caspian & Africa",
    avatarGradient: ["#A05AFF", "#FE9496"],
  },
  {
    id: "u12",
    name: "Surachet Tanwongsval",
    initials: "ST",
    role: "Executive Vice-President, Asia Pacific",
    avatarGradient: ["#1BCFB4", "#A05AFF"],
  },
  {
    id: "u13",
    name: "Vincent Bourdil",
    initials: "VB",
    role: "Executive Vice-President, Europe",
    avatarGradient: ["#4BCBEB", "#9E58FF"],
  },
  {
    id: "u14",
    name: "Noor Sait",
    initials: "NS",
    role: "Chief Performance Officer",
    avatarGradient: ["#FE9496", "#1BCFB4"],
  },
];

/** Convenience lookup by member ID. */
export const ORG_MEMBER_MAP = new Map<string, OrgMember>(
  MOCK_ORG_MEMBERS.map(m => [m.id, m])
);

/** The currently authenticated mock user (used as message author in Stage 1). */
export const CURRENT_MOCK_USER: OrgMember = MOCK_ORG_MEMBERS[0];
