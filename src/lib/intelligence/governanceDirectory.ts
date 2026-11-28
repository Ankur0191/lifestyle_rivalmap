import "server-only";

import { createServerSupabaseClient } from "@/lib/supabase/server";

type Row = Record<string, any>;

export type GovernancePerson = {
  id: string;
  name: string;
  role: string;
  subRole: string | null;
  since: string | null;
  profileUrl: string | null;
  sourceId: string | null;
  sourceTable: "governance_board_members" | "governance_executives";
  isBoard: boolean;
  isExecutive: boolean;
  highlightImportance: string | null;
  highlightSignalType: string | null;
  highlightReason: string | null;
};

export type GovernanceShareholder = {
  id: string;
  name: string;
  percentage: number | null;
  previousPercentage: number | null;
  asOfDate: string | null;
  sourceId: string | null;
};

export type GovernanceCompany = {
  id: string;
  slug: string;
  name: string;
  domain: string | null;
  website: string | null;
  logoUrl: string | null;
  isPrimary: boolean;
  isTracked: boolean;
  boardMembers: GovernancePerson[];
  executives: GovernancePerson[];
  shareholders: GovernanceShareholder[];
};

export type GovernanceDirectoryData = {
  companies: GovernanceCompany[];
  totalBoardMembers: number;
  totalExecutives: number;
  totalShareholders: number;
  governanceEvents: Array<{
    id: string;
    companyName: string;
    companySlug: string;
    title: string;
    summary: string;
    date: string | null;
    sourceName: string | null;
    sourceUrl: string | null;
  }>;
  generatedAt: string;
  coverageNote: string;
};

const toText = (value: unknown): string => value == null ? "" : String(value).trim();
const toNullableText = (value: unknown): string | null => toText(value) || null;
const normalizePerson = (value: string) => value.toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");

function mapPerson(row: Row, sourceTable: GovernancePerson["sourceTable"]): GovernancePerson {
  const role = toText(row.role) || "Designation not provided";
  const subRole = toNullableText(row.sub_role);
  const roleText = role.toLowerCase();
  const subText = (subRole || "").toLowerCase();
  const isBoard = /board|chair|non.?executive director/i.test(role) ||
    /independent|non.?executive/i.test(subText);
  const isExecutive = sourceTable === "governance_executives" ||
    /chief|ceo|cfo|coo|cto|president|managing director|vice president|\bvp\b|\bevp\b|\bsvp\b|head of|general counsel|executive/i.test(roleText);
  return {
    id: toText(row.id),
    name: toText(row.name) || "Name unavailable",
    role,
    subRole,
    since: toNullableText(row.since),
    profileUrl: toNullableText(row.profile_url),
    sourceId: toNullableText(row.source_id),
    sourceTable,
    isBoard,
    isExecutive,
    highlightImportance: toNullableText(row.highlight_importance),
    highlightSignalType: toNullableText(row.highlight_signal_type),
    highlightReason: toNullableText(row.highlight_reason),
  };
}

function mergePeople(rows: GovernancePerson[]): GovernancePerson[] {
  const byName = new Map<string, GovernancePerson>();
  for (const person of rows) {
    const key = normalizePerson(person.name);
    if (!key) continue;
    const previous = byName.get(key);
    if (!previous) {
      byName.set(key, person);
      continue;
    }
    byName.set(key, {
      ...previous,
      role: previous.role === "Designation not provided" ? person.role : previous.role,
      subRole: previous.subRole || person.subRole,
      since: previous.since || person.since,
      profileUrl: previous.profileUrl || person.profileUrl,
      sourceId: previous.sourceId || person.sourceId,
      isBoard: previous.isBoard || person.isBoard,
      isExecutive: previous.isExecutive || person.isExecutive,
      highlightImportance: previous.highlightImportance || person.highlightImportance,
      highlightSignalType: previous.highlightSignalType || person.highlightSignalType,
      highlightReason: previous.highlightReason || person.highlightReason,
    });
  }
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export async function getGovernanceDirectoryData(organizationId: string): Promise<GovernanceDirectoryData> {
  const supabase = await createServerSupabaseClient() as any;
  const [companyResult, boardResult, executiveResult, shareholderResult] = await Promise.all([
    supabase.from("competitors")
      .select("id,name,slug,domain,website,logo_url,is_primary,is_tracked")
      .eq("organization_id", organizationId)
      .order("name", { ascending: true })
      .limit(200),
    supabase.from("governance_board_members")
      .select("*")
      .eq("organization_id", organizationId)
      .limit(1000),
    supabase.from("governance_executives")
      .select("*")
      .eq("organization_id", organizationId)
      .limit(1000),
    supabase.from("governance_shareholders")
      .select("*")
      .eq("organization_id", organizationId)
      .limit(1000),
  ]);

  for (const [label, result] of [
    ["competitors", companyResult],
    ["governance_board_members", boardResult],
    ["governance_executives", executiveResult],
    ["governance_shareholders", shareholderResult],
  ] as const) {
    if (result.error) throw new Error("Could not load " + label + ": " + result.error.message);
  }

  const companies = (companyResult.data || []) as Row[];
  const boardRows = (boardResult.data || []) as Row[];
  const executiveRows = (executiveResult.data || []) as Row[];
  const shareholderRows = (shareholderResult.data || []) as Row[];
  const byCompany = new Map<string, GovernanceCompany>();

  for (const row of companies) {
    byCompany.set(toText(row.id), {
      id: toText(row.id),
      slug: toText(row.slug),
      name: toText(row.name),
      domain: toNullableText(row.domain),
      website: toNullableText(row.website),
      logoUrl: toNullableText(row.logo_url),
      isPrimary: Boolean(row.is_primary),
      isTracked: Boolean(row.is_tracked),
      boardMembers: [],
      executives: [],
      shareholders: [],
    });
  }

  const peopleByCompany = new Map<string, GovernancePerson[]>();
  for (const row of boardRows) {
    const companyId = toText(row.competitor_id);
    if (!byCompany.has(companyId)) continue;
    const list = peopleByCompany.get(companyId) || [];
    list.push(mapPerson(row, "governance_board_members"));
    peopleByCompany.set(companyId, list);
  }
  for (const row of executiveRows) {
    const companyId = toText(row.competitor_id);
    if (!byCompany.has(companyId)) continue;
    const list = peopleByCompany.get(companyId) || [];
    list.push(mapPerson(row, "governance_executives"));
    peopleByCompany.set(companyId, list);
  }

  for (const [companyId, rows] of peopleByCompany) {
    const company = byCompany.get(companyId);
    if (!company) continue;
    const merged = mergePeople(rows);
    company.boardMembers = merged.filter((person) => person.isBoard);
    company.executives = merged.filter((person) => person.isExecutive);
  }

  for (const row of shareholderRows) {
    const company = byCompany.get(toText(row.competitor_id));
    if (!company) continue;
    company.shareholders.push({
      id: toText(row.id),
      name: toText(row.name) || "Shareholder not named",
      percentage: row.percentage == null ? null : Number(row.percentage),
      previousPercentage: row.previous_percentage == null ? null : Number(row.previous_percentage),
      asOfDate: toNullableText(row.as_of_date),
      sourceId: toNullableText(row.source_id),
    });
  }

  const companyList = [...byCompany.values()];
  // Show the best-covered company first so the initial view opens on a useful, populated example.
  companyList.sort((a, b) => {
    const scoreA = a.boardMembers.length + a.executives.length + a.shareholders.length;
    const scoreB = b.boardMembers.length + b.executives.length + b.shareholders.length;
    return scoreB - scoreA ||
      b.shareholders.length - a.shareholders.length ||
      b.boardMembers.length - a.boardMembers.length ||
      Number(b.isPrimary) - Number(a.isPrimary) ||
      a.name.localeCompare(b.name);
  });

  const totalBoardMembers = companyList.reduce((sum, company) => sum + company.boardMembers.length, 0);
  const totalExecutives = companyList.reduce((sum, company) => sum + company.executives.length, 0);
  const totalShareholders = companyList.reduce((sum, company) => sum + company.shareholders.length, 0);

  return {
    companies: companyList,
    totalBoardMembers,
    totalExecutives,
    totalShareholders,
    // TIC currently has no dedicated governance-events table. Do not relabel unrelated company news as board changes.
    governanceEvents: [],
    generatedAt: new Date().toISOString(),
    coverageNote: "Governance records are company-linked. The current schema stores names, designations, board classification, tenure text and source links, but does not store person-to-person reporting relationships. Org structure therefore separates board oversight from the executive roster and labels unverified reporting lines explicitly.",
  };
}
