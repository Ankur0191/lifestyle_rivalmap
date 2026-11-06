import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { competitorRepository } from "@/lib/competitors/repository";
import { dbRowToCompetitor } from "@/lib/competitors/mapper";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { resolveTenant } from "@/lib/tenant/resolveTenant";
import type { CompetitorRow } from "@/lib/supabase/types";
import { getCompetitorIntelligence } from "@/lib/intelligence/getCompetitorIntelligence";
import CompetitorDetailClient from "@/components/competitors/detail/CompetitorDetailClient";

export default async function CompetitorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let databaseCompetitor: ReturnType<typeof dbRowToCompetitor> | null = null;
  let resolvedOrganizationId: string | null = null;

  // Resolve URL slugs to the real workspace row before rendering any sections.
  // Technology and hiring tables key competitor_id as UUID, never as "sgs".
  try {
    const [tenant, supabase] = await Promise.all([resolveTenant(), createServerSupabaseClient()]);
    resolvedOrganizationId = tenant?.id ?? null;
    const database = supabase as any;
    let query = database.from("competitors").select("*").eq("slug", slug);
    if (tenant?.id) query = query.eq("organization_id", tenant.id);
    const { data, error } = await query.limit(1).maybeSingle();
    if (error) {
      console.error("[CompetitorPage] Could not resolve database competitor:", error.message);
    } else if (data) {
      databaseCompetitor = dbRowToCompetitor(data as CompetitorRow);
    }
  } catch (error) {
    console.error("[CompetitorPage] Database lookup failed; checking seeded competitor fallback.", error);
  }

  // The seed repository remains a fallback for demo-only entries; live database
  // competitors always win so their UUID, source settings and timestamps survive.
  const competitor = databaseCompetitor ?? competitorRepository.getBySlug(slug);
  if (!competitor) notFound();

  const intelligence = await getCompetitorIntelligence(competitor.id, competitor);

  return (
    <div className="min-h-full bg-[#F0FAFB] flex flex-col">
      <div className="bg-white border-b border-gray-200 px-6 lg:px-10 pt-5 pb-0 shrink-0">
        <Link
          href="/competitors"
          className="inline-flex items-center gap-1.5 text-[12px] font-bold text-gray-500 hover:text-gray-800 transition-colors mb-4"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to Competitors Index
        </Link>
      </div>

      <CompetitorDetailClient
        competitor={competitor}
        initialIntelligence={intelligence}
        organizationId={resolvedOrganizationId}
      />
    </div>
  );
}
