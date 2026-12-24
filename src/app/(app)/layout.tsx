import { redirect } from "next/navigation";
import { resolveTenant } from "@/lib/tenant/resolveTenant";
import { getServerUser } from "@/lib/auth/getServerUser";
import { SUPABASE_CONFIGURED } from "@/lib/supabase/server";
import AppShell from "@/components/layout/AppShell";
import { OrgProvider } from "@/lib/context/OrgContext";

/**
 * Authenticated app shell.
 *
 * Every configured session must resolve to an active organization membership.
 * Newly registered users without a workspace are sent to the one-time CEO
 * claim/onboarding route instead of rendering the intelligence workspace.
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const tenant = SUPABASE_CONFIGURED ? await resolveTenant() : null;
  const serverUser = SUPABASE_CONFIGURED
    ? await getServerUser(tenant?.id ?? null)
    : null;

  if (SUPABASE_CONFIGURED) {
    if (!serverUser) redirect("/login");
    if (!tenant || !serverUser.member) redirect("/onboarding/claim");
  }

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
