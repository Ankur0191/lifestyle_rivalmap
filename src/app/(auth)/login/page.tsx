"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient, SUPABASE_CONFIGURED } from "@/lib/supabase/client";
import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { KeyRound, ShieldCheck } from "lucide-react";
import RivalMapLoader from "@/components/ui/RivalMapLoader";

type InviteResult = {
  status?: string;
  organization_id?: string;
  onboarding_required?: boolean;
};

function safeDestination(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")
    ? value
    : "/";
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteToken, setInviteToken] = useState("");
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [inviteMode, setInviteMode] = useState(false);
  const [signupHref, setSignupHref] = useState("/signup");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setInviteMode(params.get("mode") === "invite");
    const requestedRedirect = safeDestination(params.get("redirect"));
    setSignupHref(requestedRedirect !== "/" ? "/signup?next=" + encodeURIComponent(requestedRedirect) : "/signup");
    const prefilledEmail = params.get("email");
    if (prefilledEmail) setEmail(prefilledEmail);

    if(!SUPABASE_CONFIGURED){setError("Sign-in requires a connected workspace.");return;}
    let active = true;
    const supabase = createClient();
    void supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      if (data.user?.email) {
        setSessionEmail(data.user.email);
        setEmail(data.user.email);
      }
      setCheckingSession(false);
    }).catch(() => {
      if (active) setCheckingSession(false);
    });
    return () => { active = false; };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    if (inviteToken.trim() && !/^[0-9]{8}$/.test(inviteToken.trim())) {
      setError("Invitation codes contain exactly 8 digits.");
      setLoading(false);
      return;
    }

    try {
      const supabase = createClient();
      const database = supabase as any;
      let authenticatedEmail = sessionEmail;

      const { data: currentSession } = await supabase.auth.getUser();
      if (currentSession.user?.email) {
        authenticatedEmail = currentSession.user.email;
        setSessionEmail(currentSession.user.email);
      } else {
        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        if (authError || !data.user) {
          setError(authError?.message ?? "Sign-in failed. Check your email and password.");
          setLoading(false);
          return;
        }
        authenticatedEmail = data.user.email ?? email.trim().toLowerCase();
        setSessionEmail(authenticatedEmail);
      }

      // Always ask the database whether this authenticated email has a pending
      // invitation. The database compares auth.users.email to invitation.email.
      const { data: rawResult, error: inviteError } = await database.rpc(
        "accept_workspace_invitation",
        { p_token: inviteToken.trim() },
      );

      if (inviteError) {
        setError("We could not verify the invitation. Please refresh and try again.");
        setLoading(false);
        return;
      }

      const result = (rawResult ?? {}) as InviteResult;
      const status = result.status ?? "none";

      if (status === "token_required") {
        setError("A pending invitation exists for this email. Enter the 8-digit code supplied by the person who invited you.");
        setLoading(false);
        return;
      }
      if (status === "invalid") {
        setError("That code does not match an invitation for " + authenticatedEmail + ". Check that you are signing in with the exact email address the invitation was sent to.");
        setLoading(false);
        return;
      }
      if (status === "locked") {
        setError("Too many incorrect attempts. This invitation is temporarily locked. Ask the inviter to issue a new code or try again in 15 minutes.");
        setLoading(false);
        return;
      }
      if (status === "expired") {
        setError("This invitation has expired. Ask the inviter to send you a new invitation.");
        setLoading(false);
        return;
      }
      if (status === "no_email") {
        setError("Your signed-in account has no verified email address. Sign in with the email address that received the invitation.");
        setLoading(false);
        return;
      }
      if (status === "none" && inviteToken.trim()) {
        setError("No pending invitation was found for " + authenticatedEmail + ". Check the email address with your inviter.");
        setLoading(false);
        return;
      }

      if ((status === "accepted" || status === "already_member") && result.organization_id) {
        if (!result.onboarding_required) {
          const { data: { user: acceptedUser } } = await database.auth.getUser();
          if (!acceptedUser) {
            setError("Please sign in again to finish joining this workspace.");
            setLoading(false);
            return;
          }
          const { error: preferenceError } = await database
            .from("user_preferences")
            .upsert({
              user_id: acceptedUser.id,
              default_organization_id: result.organization_id,
            }, { onConflict: "user_id" });
          if (preferenceError) {
            setError("Your invitation was accepted, but we could not set your active workspace. Please refresh or contact your workspace administrator.");
            setLoading(false);
            return;
          }
        }

        const destination = result.onboarding_required
          ? "/onboarding/profile?organizationId=" + encodeURIComponent(result.organization_id)
          : "/";
        router.replace(destination);
        router.refresh();
        return;
      }

      const requested = new URLSearchParams(window.location.search).get("redirect");
      router.replace(safeDestination(requested));
      router.refresh();
    } catch {
      setError("An unexpected error occurred. Please try again.");
      setLoading(false);
    }
  }

  const hasAuthenticatedSession = Boolean(sessionEmail);

  return (
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_top,#e3edfc,transparent_65%)] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--color-brand-primary)] to-[var(--color-brand-secondary)] flex items-center justify-center shadow-md">
              <span className="text-white font-black text-sm">R</span>
            </div>
            <span className="text-xl font-black text-gray-900 tracking-tight">RivalMap</span>
          </div>
          <p className="text-sm text-gray-500 font-medium">Sign in to your intelligence workspace</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 mb-2">
            {inviteMode ? "Accept your team invitation" : "Welcome back"}
          </h1>
          <p className="mb-6 text-sm leading-5 text-gray-600">
            {inviteMode
              ? "Use the invited email address and enter the 8-digit code shared by your inviter."
              : "Use your work email and password."}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {hasAuthenticatedSession ? (
              <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-3.5 py-3 text-sm font-semibold text-emerald-800">
                <ShieldCheck className="mr-2 inline h-4 w-4" /> Signed in as {sessionEmail}
              </div>
            ) : (
              <>
                <div>
                  <label htmlFor="login-email" className="block text-sm font-bold text-gray-700 mb-1.5">Email</label>
                  <input id="login-email" type="email" autoComplete="email" required value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-gray-200 bg-gray-50 focus:bg-white focus:border-[var(--color-brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-primary)]/20 transition-all font-medium text-gray-900 placeholder:text-gray-400"
                    placeholder="you@company.com" disabled={loading || checkingSession} />
                </div>
                <div>
                  <label htmlFor="login-password" className="block text-sm font-bold text-gray-700 mb-1.5">Password</label>
                  <input id="login-password" type="password" autoComplete="current-password" required value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-gray-200 bg-gray-50 focus:bg-white focus:border-[var(--color-brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-primary)]/20 transition-all font-medium text-gray-900 placeholder:text-gray-400"
                    placeholder="••••••••" disabled={loading || checkingSession} />
                </div>
              </>
            )}

            <details open={inviteMode||!!inviteToken||hasAuthenticatedSession} className="text-sm">
              <summary className="cursor-pointer font-bold text-brand-primary">Have a team invitation code?</summary>
              <label htmlFor="invite-token" className="mt-3 block text-sm font-bold text-gray-700 mb-1.5">
                Team invitation code
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-500" />
                <input id="invite-token" type="text" inputMode="numeric" autoComplete="one-time-code"
                  pattern="[0-9]{8}" maxLength={8} value={inviteToken}
                  onChange={(event) => setInviteToken(event.target.value.replace(/\D/g, "").slice(0, 8))}
                  className="w-full rounded-lg border border-violet-200 bg-violet-50/50 py-3 pl-10 pr-3 font-mono text-lg font-bold tracking-[0.35em] text-gray-900 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-2 focus:ring-violet-100"
                  placeholder="8-digit code" disabled={loading} />
              </div>
              <p className="mt-1.5 text-[11px] leading-5 text-gray-400">
                Use the code sent by your team and the email address they invited.
              </p>
            </details>

            {error && <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700 font-medium">{error}</div>}

            <button id="login-submit" type="submit" disabled={loading || checkingSession || (!hasAuthenticatedSession && (!email.trim() || !password))}
              className="w-full py-2.5 px-4 rounded-lg bg-[var(--color-brand-primary)] text-white text-sm font-bold hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm mt-2">
              {loading ? <><RivalMapLoader variant="inline" title="Verifying access" /> Verifying…</> : inviteMode || inviteToken ? "Continue to workspace" : "Sign in"}
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-gray-100 text-center">
            <p className="text-sm text-gray-500">
              Don&apos;t have an account?{" "}
              <Link href={signupHref} className="font-bold text-[var(--color-brand-primary)] hover:underline">Create account</Link>
            </p>
            {hasAuthenticatedSession && (
              <button type="button" onClick={async () => { await createClient().auth.signOut(); setSessionEmail(null); setPassword(""); }}
                className="mt-3 text-xs font-bold text-gray-400 hover:text-gray-700">Use a different account</button>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">RivalMap · Executive Competitive Intelligence</p>
      </div>
    </div>
  );
}
