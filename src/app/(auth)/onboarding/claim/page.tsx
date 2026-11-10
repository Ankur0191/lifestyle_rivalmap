import { redirect } from "next/navigation";
import { createServerSupabaseClient, SUPABASE_CONFIGURED } from "@/lib/supabase/server";
import { resolveTenant } from "@/lib/tenant/resolveTenant";
import OnboardingForm from "./OnboardingForm";

export const dynamic = "force-dynamic";

type MembershipRow = { organization_id: string };
type Props = { searchParams: Promise<{ organizationId?: string }> };
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type WorkspaceRow = {
  id: string;
  name: string;
  slug: string;
  industry: string;
};

export default async function WorkspaceClaimPage({ searchParams }: Props) {
  const params = await searchParams;
  const candidateId = params.organizationId?.trim() ?? "";
  const claimableWorkspaceId = UUID_PATTERN.test(candidateId) ? candidateId : null;

  if (!SUPABASE_CONFIGURED) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-lg rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <h1 className="text-lg font-extrabold text-slate-900">Supabase is not connected</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Add the Supabase project URL and publishable key to your environment, then restart the application to enable sign-in and workspace onboarding.
          </p>
        </div>
      </main>
    );
  }

  const supabase = await createServerSupabaseClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    const destination = "/onboarding/claim" + (
      claimableWorkspaceId
        ? "?organizationId=" + encodeURIComponent(claimableWorkspaceId)
        : ""
    );
    redirect("/login?redirect=" + encodeURIComponent(destination));
  }

  const database = supabase as any;

  // A company-specific pre-provisioned CEO claim link takes priority over
  // unrelated teammate invitations and any previously selected workspace.
  if (!claimableWorkspaceId) {
    const invitationCheckResult = await database.rpc("accept_workspace_invitation", {
      p_token: "",
    });
    const invitationCheck = invitationCheckResult.data as { status?: string } | null;

    if (invitationCheck?.status === "token_required") {
      redirect("/login?mode=invite");
    }

    const invitedMembershipResult = await database
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", user.id)
      .eq("status", "invited")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const invitedMembership = invitedMembershipResult.data as { organization_id: string } | null;

    if (invitedMembership?.organization_id) {
      redirect("/onboarding/profile?organizationId=" + encodeURIComponent(invitedMembership.organization_id));
    }

    const activeTenant = await resolveTenant();
    if (activeTenant) redirect("/");
  }

  const { data: memberships } = await (database
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", user.id)
    .eq("status", "active")
    .limit(25) as unknown as Promise<{
      data: MembershipRow[] | null;
      error: unknown;
    }>);

  const organizationIds = [...new Set((memberships ?? []).map((row) => row.organization_id))];
  let workspaces: WorkspaceRow[] = [];

  if (organizationIds.length > 0) {
    const { data } = await (database
      .from("organizations")
      .select("id, name, slug, industry")
      .in("id", organizationIds)
      .order("name") as unknown as Promise<{
        data: WorkspaceRow[] | null;
        error: unknown;
      }>);
    workspaces = data ?? [];
  }

  return (
    <main className="min-h-screen bg-[#F7F9FC] text-slate-900">
      <OnboardingForm
        email={user.email ?? null}
        workspaces={workspaces}
        claimableWorkspaceId={claimableWorkspaceId}
      />
    </main>
  );
}
