"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient, SUPABASE_CONFIGURED } from "@/lib/supabase/client";
import Link from "next/link";
import RivalMapLoader from "@/components/ui/RivalMapLoader";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    // Keep this stage marker so a failure tells us exactly how far execution got.
    // Never log the password, full email address, access token, or publishable key.
    let stage = "submit_received";
    console.info("[RivalMap signup] Submit received", {
      supabaseConfigured: SUPABASE_CONFIGURED,
      hasSupabaseUrl: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
      hasPublishableKey: Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      ),
      origin: window.location.origin,
    });

    const requestedNext = new URLSearchParams(window.location.search).get("next");
    const nextPath =
      requestedNext?.startsWith("/") &&
      !requestedNext.startsWith("//") &&
      !requestedNext.includes("\\")
        ? requestedNext
        : "/onboarding/claim";

    try {
      stage = "client_initialization";
      console.info("[RivalMap signup] Initializing Supabase browser client");
      const supabase = createClient();
      console.info("[RivalMap signup] Supabase browser client initialized");

      stage = "callback_url_creation";
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("next", nextPath);
      console.info("[RivalMap signup] Callback URL prepared", {
        callbackOrigin: callbackUrl.origin,
        callbackPath: callbackUrl.pathname,
        nextPath,
      });

      stage = "auth_signup_request";
      console.info("[RivalMap signup] Calling supabase.auth.signUp", {
        supabaseConfigured: SUPABASE_CONFIGURED,
      });

      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: callbackUrl.toString(),
        },
      });

      console.info("[RivalMap signup] supabase.auth.signUp resolved", {
        hasUser: Boolean(data?.user),
        hasSession: Boolean(data?.session),
        identityCount: data?.user?.identities?.length ?? null,
        hasAuthError: Boolean(authError),
      });

      if (authError) {
        console.error("[RivalMap signup] Supabase Auth returned an error", {
          name: authError.name,
          message: authError.message,
          status: authError.status,
          code: authError.code,
        });
        setError(
          authError.status
            ? `Supabase signup failed (${authError.status}): ${authError.message}`
            : `Supabase signup failed: ${authError.message}`
        );
        setLoading(false);
        return;
      }

      // Projects with email confirmation disabled receive a session immediately.
      // Otherwise the PKCE callback will send the user to the same internal path.
      if (data.session) {
        console.info("[RivalMap signup] Session returned; redirecting to onboarding");
        router.replace(nextPath);
        router.refresh();
        return;
      }

      console.info("[RivalMap signup] Signup accepted; awaiting email confirmation");
      setDone(true);
    } catch (caughtError: unknown) {
      const errorMessage =
        caughtError instanceof Error
          ? `${caughtError.name}: ${caughtError.message}`
          : String(caughtError);

      console.error("[RivalMap signup] Unexpected exception", {
        stage,
        supabaseConfigured: SUPABASE_CONFIGURED,
        errorMessage,
        stack: caughtError instanceof Error ? caughtError.stack : undefined,
      }, caughtError);

      setError(`Signup failed during ${stage.replace(/_/g, " ")}: ${errorMessage}`);
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] flex items-center justify-center px-4">
        <div className="w-full max-w-md text-center">
          <div className="w-14 h-14 rounded-2xl bg-green-50 border border-green-100 flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">✉️</span>
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-2">Check your email</h1>
          <p className="text-sm text-gray-500 mb-6">
            We sent a confirmation link to <strong>{email}</strong>. Confirm
            your email to activate the account. Rivalmap will then return you
            to workspace onboarding, where you can claim an existing workspace
            or create a separate company workspace. Only the authorised Aspire
            owner should use the Aspire CEO claim code.
          </p>
          <Link
            href="/login"
            className="text-sm font-bold text-[var(--color-brand-primary)] hover:underline"
          >
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-background)] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--color-brand-primary)] to-[var(--color-brand-secondary)] flex items-center justify-center shadow-md">
              <span className="text-white font-black text-sm">R</span>
            </div>
            <span className="text-xl font-black text-gray-900 tracking-tight">
              RivalMap
            </span>
          </div>
          <p className="text-sm text-gray-500 font-medium">
            Request access to your team&apos;s workspace
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <h1 className="text-lg font-bold text-gray-900 mb-6">Create account</h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="signup-name"
                className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5"
              >
                Full name
              </label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-gray-200 bg-gray-50 focus:bg-white focus:border-[var(--color-brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-primary)]/20 transition-all font-medium text-gray-900 placeholder:text-gray-400"
                placeholder="Jane Smith"
                disabled={loading}
              />
            </div>

            <div>
              <label
                htmlFor="signup-email"
                className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5"
              >
                Work email
              </label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-gray-200 bg-gray-50 focus:bg-white focus:border-[var(--color-brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-primary)]/20 transition-all font-medium text-gray-900 placeholder:text-gray-400"
                placeholder="you@company.com"
                disabled={loading}
              />
            </div>

            <div>
              <label
                htmlFor="signup-password"
                className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-1.5"
              >
                Password
              </label>
              <input
                id="signup-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-gray-200 bg-gray-50 focus:bg-white focus:border-[var(--color-brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-primary)]/20 transition-all font-medium text-gray-900 placeholder:text-gray-400"
                placeholder="Min. 8 characters"
                disabled={loading}
              />
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700 font-medium break-words"
              >
                {error}
              </div>
            )}

            <button
              id="signup-submit"
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-[var(--color-brand-primary)] text-white text-sm font-bold hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm mt-2"
            >
              {loading ? <><RivalMapLoader variant="inline" title="Creating account" /> Creating account…</> : "Create account"}
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-gray-100 text-center">
            <p className="text-sm text-gray-500">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-bold text-[var(--color-brand-primary)] hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
