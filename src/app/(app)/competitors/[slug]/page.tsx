import AccountEvidence from "@/components/competitors/detail/AccountEvidence";
import { notFound } from "next/navigation";
import { competitorRepository } from "@/lib/competitors/repository";
import { dbRowToCompetitor } from "@/lib/competitors/mapper";
import { createServerSupabaseClient, SUPABASE_CONFIGURED } from "@/lib/supabase/server";
import { resolveTenant } from "@/lib/tenant/resolveTenant";
import type { CompetitorRow } from "@/lib/supabase/types";
import { getCompetitorIntelligence } from "@/lib/intelligence/getCompetitorIntelligence";
import CompetitorDetailClient from "@/components/competitors/detail/CompetitorDetailClient";

export default async function CompetitorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let databaseCompetitor: ReturnType<typeof dbRowToCompetitor> | null = null;
  let resolvedOrganizationId: string | null = null;

  if (SUPABASE_CONFIGURED) {
    const tenant=await resolveTenant();
    if (!tenant) notFound();
    resolvedOrganizationId=tenant.id;
    const db=await createServerSupabaseClient();
    const {data,error}=await db.from("competitors").select("*").eq("organization_id",tenant.id).eq("slug",slug).maybeSingle();
    if (error || !data) notFound();
    databaseCompetitor=dbRowToCompetitor(data as CompetitorRow);
  }
  const competitor = SUPABASE_CONFIGURED ? databaseCompetitor : competitorRepository.getBySlug(slug);
  if (!competitor) notFound();

  const intelligence = await getCompetitorIntelligence(competitor.id);

  return (
    <div className="mx-auto min-h-full w-full max-w-[1600px] bg-background px-3 pt-3 pb-5 sm:px-5 lg:px-6">
      <CompetitorDetailClient
        evidence={resolvedOrganizationId ? <AccountEvidence org={resolvedOrganizationId} companyId={competitor.id}/> : null}
        key={competitor.id}
        competitor={competitor}
        seeded={!databaseCompetitor}
        initialIntelligence={intelligence}
        organizationId={resolvedOrganizationId}
      />
    </div>
  );
}
