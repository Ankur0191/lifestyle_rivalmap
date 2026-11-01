import { resolveTenant } from "@/lib/tenant/resolveTenant";
import { getServerUser } from "@/lib/auth/getServerUser";
import AppShell from "@/components/layout/AppShell";
import { OrgProvider } from "@/lib/context/OrgContext";

/**
 * App layout — authenticated shell with Sidebar + Topbar.
 *
 * Resolves the tenant (organization) server-side and injects its ID via
 * OrgProvider so all client hooks can read organizationId without
 * re-running auth checks that fail due to RLS / cookie timing.
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const tenant = await resolveTenant();
  const serverUser = await getServerUser(tenant?.id ?? null);

  return (
    <OrgProvider
      organizationId={tenant?.id ?? null}
      userId={serverUser?.id ?? null}
    >
      <AppShell serverUser={serverUser}>
        {children}
      </AppShell>
    </OrgProvider>
  );
}
