"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import RivalMapLoader from "@/components/ui/RivalMapLoader";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);\n  const [claimDestination, setClaimDestination] = useState("/login?mode=invite");\n\n  useEffect(() => {\n    const requested = new URLSearchParams(window.location.search).get("next");\n    const safe = requested && requested.startsWith("/") && !requested.startsWith("//") && !requested.includes("\\\\")\n      ? requested\n      : "/login?mode=invite";\n    setClaimDestination(safe);\n  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const requestedNext = new URLSearchParams(window.location.search).get("next");
    const nextPath =
      requestedNext?.startsWith("/") &&
      !requestedNext.startsWith("//") &&
      !requestedNext.includes("\\")
        ? requestedNext
        : "/login?mode=invite";

    try {
      const supabase = createClient();
      const callbackUrl = new URL("/auth/callback", window.location.origin);
      callbackUrl.searchParams.set("next", nextPath);
      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: callbackUrl.toString(),
        },
      });

      if (authError) {
        setError(authError.message);
        setLoading(false);
        return;
      }

      // Projects with email confirmation disabled receive a session immediately.
      // Otherwise the PKCE callback will send the user to the same internal path.
      if (data.session) {
        router.replace("/login?mode=invite&redirect=" + encodeURIComponent(nextPath));
        router.refresh();
        return;
      }

      setDone(true);
    } catch {
      setError("An unexpected error occurred. Please try again.");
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
            your email, then sign in with this same address. If someone invited
            you, enter the 8-digit invitation code on the sign-in screen. The
            code must match the email address that received the invitation.
          </p>
          <Link
            href={"/login?mode=invite&redirect=" + encodeURIComponent(claimDestination)}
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
              <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-sm text-red-700 font-medium">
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
