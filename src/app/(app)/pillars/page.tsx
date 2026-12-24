import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getTenantContext } from "@/lib/tenant/getTenantContext";
import { getCachedDashboardDataForOrganization } from "@/lib/intelligence/dashboardData";
import { TIC_PILLARS, getPillarHref } from "@/lib/intelligence/ticPillars";

const groups = [
  [
    "Company",
    "business-description",
    "corporate-intelligence",
    "governance-intelligence",
  ],
  ["Financial", "financial-intelligence", "ma-intelligence"],
  ["Commercial", "commercial-intelligence", "business-clients-intelligence"],
  ["Market", "business-insights", "market-competitive"],
  ["Technology", "digital-social-intelligence", "technology-intelligence"],
  ["Predictive", "threat-predictive-ai"],
];
export default async function Library() {
  const { tenant, serverUser } = await getTenantContext();
  if (!tenant || serverUser?.member?.organizationId !== tenant.id)
    return <p>Workspace access unavailable</p>;
  const data = await getCachedDashboardDataForOrganization(tenant.id).catch(
    () => null,
  );
  return (
    <section className="mx-auto max-w-6xl p-5 md:p-7 text-[var(--text-primary)]">
      <h1 className="text-3xl font-bold tracking-tight">
        Intelligence library
      </h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        {data
          ? "12 pillars · Records may appear in more than one pillar."
          : "Record counts are temporarily unavailable."}
      </p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {groups.flatMap(([name, ...slugs]) =>
          TIC_PILLARS.filter((p) => slugs.includes(p.slug)).map((p) => (
            <Link
              key={p.slug}
              prefetch={false}
              href={getPillarHref(p.slug)}
              className="flex min-h-36 flex-col gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--accent)]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {name}
                </span>
                <ArrowUpRight className="text-[var(--accent)]" size={16} />
              </div>
              <h2 className="font-semibold">{p.shortName}</h2>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {p.description}
              </p>
              {data && (
                <small className="mt-auto pt-1 font-medium text-[var(--accent)]">
                  {data.pillarCounts[p.slug].toLocaleString()} records
                </small>
              )}
            </Link>
          )),
        )}
      </div>
    </section>
  );
}
