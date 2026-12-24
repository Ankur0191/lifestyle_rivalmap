import { notFound } from "next/navigation";
import { getTenantContext } from "@/lib/tenant/getTenantContext";
import { getPillarWorkspaceData } from "@/lib/intelligence/pillarWorkspace";
import { getTicPillar } from "@/lib/intelligence/ticPillars";
import PillarCompanyWorkspace from "@/components/intel/PillarCompanyWorkspace";
import GovernanceIntelligenceWorkspace from "@/components/intel/GovernanceIntelligenceWorkspace";
import { getGovernanceDirectoryData } from "@/lib/intelligence/governanceDirectory";

export const dynamic = "force-dynamic";

export default async function PillarPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pillar = getTicPillar(slug);
  if (!pillar) notFound();

  const { tenant, serverUser } = await getTenantContext();
  if (!tenant || !serverUser || serverUser.member?.organizationId !== tenant.id) {
    return (
      <div className="mx-auto my-10 max-w-2xl rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <h1 className="text-lg font-extrabold text-slate-900">Workspace access unavailable</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">We could not verify your membership in this Lifestyle workspace, so no pillar intelligence was loaded.</p>
      </div>
    );
  }

  if (slug === "governance-intelligence") {
    const governanceData = await getGovernanceDirectoryData(tenant.id);
    return <GovernanceIntelligenceWorkspace initialData={governanceData} />;
  }

  const initialData = await getPillarWorkspaceData(tenant.id, slug);
  return <PillarCompanyWorkspace pillar={pillar} initialData={initialData} organizationId={tenant.id} />;
}
