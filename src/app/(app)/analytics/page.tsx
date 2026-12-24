import { Suspense } from "react";
import IntelDashboardClient from "../DashboardClient";
import {
  getCachedDashboardDataForOrganization,
  type DashboardDataResult,
} from "@/lib/intelligence/dashboardData";
import { SUPABASE_CONFIGURED } from "@/lib/supabase/server";
import { EMPTY_PILLAR_COUNTS } from "@/lib/intelligence/ticPillars";
import { getTenantContext } from "@/lib/tenant/getTenantContext";

function DashboardLoadingSkeleton() {
  return (
    <div
      aria-label="Loading executive intelligence"
      role="status"
      className="min-h-full bg-[var(--background)] px-3 py-4 sm:px-4 lg:px-5"
    >
      <div className="mx-auto max-w-[1760px] space-y-4">
        <div className="h-32 animate-pulse rounded-[20px] border border-[var(--border)] bg-[var(--surface)]" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-28 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <div className="h-64 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)] lg:col-span-2" />
          <div className="h-64 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]" />
        </div>
      </div>
    </div>
  );
}

function WorkspaceAccessUnavailable() {
  return (
    <div className="min-h-full bg-[var(--background)] px-4 py-8 sm:px-6">
      <div role="alert" className="mx-auto max-w-2xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--card-shadow)]">
        <h1 className="text-lg font-bold text-[var(--text-primary)]">Workspace access unavailable</h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          We could not verify your membership in the workspace selected by this domain. No organization intelligence was loaded.
        </p>
      </div>
    </div>
  );
}

const EMPTY_DASHBOARD_DATA: DashboardDataResult = {
  competitors: [],
  developments: [],
  pillarCounts: EMPTY_PILLAR_COUNTS,
  fetchedAt: "",
  queryTimings: {
    clientInitMs: 0,
    competitorQueryMs: 0,
    developmentsQueryMs: 0,
    totalQueryMs: 0,
  },
};

async function DashboardPageContent() {
  const serverStartedAt = performance.now();

  // Local development without Supabase keeps the existing mock-data experience.
  if (!SUPABASE_CONFIGURED) {
    const serverRenderMs = Math.round((performance.now() - serverStartedAt) * 100) / 100;
    return (
      <IntelDashboardClient
        initialData={EMPTY_DASHBOARD_DATA}
        initialLoadError={null}
        demoMode
        userName={null}
        serverPerformance={{ serverRenderMs, serializationMs: 0, payloadBytes: 0 }}
      />
    );
  }

  const { tenant, serverUser } = await getTenantContext();
  if (!tenant || !serverUser || serverUser.member?.organizationId !== tenant.id) {
    return <WorkspaceAccessUnavailable />;
  }

  let initialData: DashboardDataResult = EMPTY_DASHBOARD_DATA;
  let initialLoadError: string | null = null;
  try {
    initialData = await getCachedDashboardDataForOrganization(tenant.id);
  } catch (error) {
    console.error("[RivalMap] Initial CEO dashboard data load failed.", error);
    initialLoadError = "Initial intelligence data could not be loaded. Retrying in the background.";
  }

  const serializationStartedAt = performance.now();
  const payloadBytes = new TextEncoder().encode(JSON.stringify(initialData)).byteLength;
  const serializationMs = Math.round((performance.now() - serializationStartedAt) * 100) / 100;
  const serverRenderMs = Math.round((performance.now() - serverStartedAt) * 100) / 100;

  const serverPerformance = {
    serverRenderMs,
    serializationMs,
    payloadBytes,
  };

  console.info("[RivalMapPerf] dashboard-server-render", JSON.stringify({
    organizationId: tenant.id,
    ...serverPerformance,
    fetchedAt: initialData.fetchedAt || null,
    initialSignalCount: initialData.developments.length,
    initialCompetitorCount: initialData.competitors.length,
    initialLoadError,
  }));

  return (
    <IntelDashboardClient
      initialData={initialData}
      initialLoadError={initialLoadError}
      userName={serverUser.member?.profile.fullName?.trim() || serverUser.email?.split("@")[0] || null}
      serverPerformance={serverPerformance}
    />
  );
}

export default function IntelPage() {
  return (
    <Suspense fallback={<DashboardLoadingSkeleton />}>
      <DashboardPageContent />
    </Suspense>
  );
}
