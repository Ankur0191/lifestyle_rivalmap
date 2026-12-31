import AdLibrary from "@/components/marketing/AdLibrary";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight, Megaphone, Globe, Users } from "lucide-react";
import { getTenantContext } from "@/lib/tenant/getTenantContext";
import { getCachedDashboardDataForOrganization } from "@/lib/intelligence/dashboardData";
import { getTicPillar } from "@/lib/intelligence/ticPillars";

const sections = [
  {
    slug: "digital-social-intelligence",
    title: "Digital & social",
    icon: Megaphone,
    description:
      "Explore public posts, social profiles and competitor communications.",
  },
  {
    slug: "commercial-intelligence",
    title: "Commercial activity",
    icon: Globe,
    description:
      "Review service launches, contract announcements and market activity.",
  },
  {
    slug: "business-clients-intelligence",
    title: "Clients & opportunities",
    icon: Users,
    description:
      "Review customer and partnership evidence, including potential prospects.",
  },
] as const;
export default async function MarketingPage() {
  const { tenant, serverUser } = await getTenantContext();
  if (!tenant || serverUser?.member?.organizationId !== tenant.id)
    return <p className="p-6">Workspace access unavailable.</p>;
  return (
    <section className="mx-auto max-w-6xl p-5 md:p-7 text-[var(--text-primary)]">
      <h1 className="text-2xl font-semibold tracking-tight">
        Marketing intelligence
      </h1>
      <AdLibrary org={tenant.id} />
      <h2 className="mt-10 text-lg font-semibold">
        More marketing intelligence
      </h2>
      <Suspense fallback={null}>
        <OtherSections org={tenant.id} />
      </Suspense>
    </section>
  );
}
async function OtherSections({ org }: { org: string }) {
  const data = await getCachedDashboardDataForOrganization(org).catch(
    () => null,
  );
  return (
    <>
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {sections.map(({ slug, title, icon: Icon, description }) => {
          const pillar = getTicPillar(slug);
          if (!pillar) return null;
          return (
            <Link
              key={slug}
              href={"/pillars/" + slug}
              className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 hover:border-[var(--accent)]"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-xl bg-[var(--surface-muted)] p-2.5 text-[var(--accent)]">
                  <Icon size={21} />
                </span>
                <ArrowUpRight size={17} />
              </div>
              <h2 className="font-semibold">{title}</h2>
              <p className="text-sm text-[var(--text-secondary)]">
                {description}
              </p>
              <span className="mt-auto text-xs font-medium text-[var(--accent)]">
                {data
                  ? data.pillarCounts[slug].toLocaleString() + " records"
                  : "Explore evidence"}
              </span>
            </Link>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-[var(--text-secondary)]">
        Counts reflect existing source records, which may appear in multiple
        categories.
      </p>
    </>
  );
}
