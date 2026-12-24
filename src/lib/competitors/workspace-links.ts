/** Shareable navigation context between company profiles and intelligence hubs. */
export type CompanyScope = { name: string; id?: string; slug?: string; externalId?: string };
type Workspace = "news" | "hiring";

export function companyWorkspaceHref(workspace: Workspace, company: CompanyScope) {
  const params = new URLSearchParams({ company: company.name });
  if (company.id) params.set("companyId", company.id);
  if (company.slug) params.set("companySlug", company.slug);
  if (company.externalId) params.set("externalId", company.externalId);
  if (workspace === "news") params.set("view", "feed");
  return "/" + workspace + "?" + params.toString();
}

export function readCompanyScope(params: Pick<URLSearchParams, "get">): CompanyScope | null {
  const name = params.get("company")?.trim();
  if (!name) return null;
  return { name, id: params.get("companyId") || undefined, slug: params.get("companySlug") || undefined, externalId: params.get("externalId") || undefined };
}

const normalize = (value: string | null | undefined) => (value ?? "").trim().normalize("NFKC").toLocaleLowerCase("en-US");
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Use the identifier appropriate to each feed. Never broaden a missing company to all rows. */
export function scopeCompanyRows<T>(
  rows: T[], scope: CompanyScope | null, workspace: Workspace,
  getId: (row: T) => string | null | undefined, getName: (row: T) => string | null | undefined,
): T[] {
  if (!scope) return rows;
  if (workspace === "hiring" && scope.id && uuid.test(scope.id)) {
    return rows.filter(row => normalize(getId(row)) === normalize(scope.id));
  }
  const identifiers = (workspace === "news" ? [scope.externalId, scope.id, scope.slug] : [scope.id, scope.slug]).filter(Boolean).map(normalize);
  if (identifiers.length) {
    const byId = rows.filter(row => identifiers.includes(normalize(getId(row))));
    if (byId.length || (workspace === "news" && scope.externalId)) return byId;
  }
  // Legacy data and demo rows may only carry the displayed company name.
  return rows.filter(row => normalize(getName(row)) === normalize(scope.name));
}

export function setCompanyParam(params: URLSearchParams, name: string) {
  for (const key of ["company", "companyId", "companySlug", "externalId"]) params.delete(key);
  if (name) params.set("company", name);
  return params;
}
