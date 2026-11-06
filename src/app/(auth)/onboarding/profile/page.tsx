import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import ProfileOnboardingForm from "./ProfileOnboardingForm";

type Props = {
  searchParams: Promise<{ organizationId?: string }>;
};

export const dynamic = "force-dynamic";

export default async function InvitedMemberOnboardingPage({ searchParams }: Props) {
  const { organizationId: requestedOrganizationId } = await searchParams;
  const session = await createServerSupabaseClient();
  const { data: { user }, error: authError } = await session.auth.getUser();

  if (authError || !user) redirect("/login?mode=invite");

  const database = session as unknown as SupabaseClient;
  let membershipQuery = database
    .from("organization_members")
    .select("id, organization_id, title")
    .eq("user_id", user.id)
    .eq("status", "invited");

  if (requestedOrganizationId) {
    membershipQuery = membershipQuery.eq("organization_id", requestedOrganizationId);
  }

  const { data: membership, error: membershipError } = await membershipQuery
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle() as unknown as {
      data: { id: string; organization_id: string; title: string | null } | null;
      error: { message: string } | null;
    };

  if (membershipError || !membership) redirect("/login?mode=invite");

  const [organizationResult, profileResult] = await Promise.all([
    database.from("organizations").select("id, name").eq("id", membership.organization_id).maybeSingle() as unknown as Promise<{
      data: { id: string; name: string } | null;
      error: { message: string } | null;
    }>,
    database.from("profiles").select("full_name, gender, onboarding_completed_at").eq("id", user.id).maybeSingle() as unknown as Promise<{
      data: { full_name: string | null; gender: string | null; onboarding_completed_at: string | null } | null;
      error: { message: string } | null;
    }>,
  ]);

  if (organizationResult.error || !organizationResult.data) redirect("/login?mode=invite");
  if (profileResult.data?.onboarding_completed_at) redirect("/");

  return (
    <main className="min-h-screen bg-[#F7F9FC] px-4 py-10 text-slate-900 sm:px-6">
      <ProfileOnboardingForm
        email={user.email ?? ""}
        organizationId={membership.organization_id}
        organizationName={organizationResult.data.name}
        initialName={profileResult.data?.full_name ?? String(user.user_metadata?.full_name ?? "")}
        initialGender={profileResult.data?.gender ?? "prefer_not_to_say"}
        initialJobTitle={membership.title ?? ""}
      />
    </main>
  );
}
