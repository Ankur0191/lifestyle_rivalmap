"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LoaderCircle, ShieldCheck, Sparkles } from "lucide-react";
import { completeInvitedMemberOnboarding } from "./actions";
import { applyWorkspaceTheme, WORKSPACE_THEMES, type WorkspaceThemeId } from "@/lib/workspace/settings";

type Gender = "woman" | "man" | "non_binary" | "prefer_not_to_say";

type Props = {
  email: string;
  organizationId: string;
  organizationName: string;
  initialName: string;
  initialGender: string;
  initialJobTitle: string;
};

const GENDER_OPTIONS: Array<{ value: Gender; label: string }> = [
  { value: "woman", label: "Woman" },
  { value: "man", label: "Man" },
  { value: "non_binary", label: "Non-binary" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

export default function ProfileOnboardingForm({
  email,
  organizationId,
  organizationName,
  initialName,
  initialGender,
  initialJobTitle,
}: Props) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialName);
  const [jobTitle, setJobTitle] = useState(initialJobTitle);
  const [gender, setGender] = useState<Gender>(
    GENDER_OPTIONS.some((option) => option.value === initialGender)
      ? initialGender as Gender
      : "prefer_not_to_say",
  );
  const [theme, setTheme] = useState<WorkspaceThemeId>("executive-light");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await completeInvitedMemberOnboarding({ organizationId, fullName, jobTitle, gender, theme });
      applyWorkspaceTheme(theme, true);
      router.replace("/");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your profile could not be saved.");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <header className="mb-8 flex flex-col gap-5 border-b border-slate-200 pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-violet-700">
            <Sparkles className="h-3.5 w-3.5" /> One-time member setup
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Set up your Rivalmap profile.</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            This is a one-time setup for your account at {organizationName}. Your role and pillar access have already been assigned by your inviter.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600">
          <ShieldCheck className="mr-2 inline h-4 w-4 text-emerald-600" /> {email}
        </div>
      </header>

      <form onSubmit={handleSubmit} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Your details</h2>
            <p className="mt-1 text-xs text-slate-500">These details identify you to your colleagues in the workspace.</p>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-slate-600">Full name</span>
            <input type="text" required minLength={2} maxLength={120} autoComplete="name" value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100" />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-slate-600">Job title</span>
            <input type="text" required minLength={2} maxLength={120} autoComplete="organization-title" value={jobTitle}
              onChange={(event) => setJobTitle(event.target.value)}
              placeholder="e.g. Strategy Analyst, Head of Partnerships"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100" />
          </label>

          <fieldset>
            <legend className="mb-2 block text-[10px] font-extrabold uppercase tracking-wider text-slate-600">Gender</legend>
            <div className="grid grid-cols-2 gap-2">
              {GENDER_OPTIONS.map((option) => (
                <label key={option.value} className={"flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-3 text-xs font-semibold transition " + (gender === option.value ? "border-violet-300 bg-violet-50 text-violet-800" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50")}>
                  <input type="radio" name="gender" value={option.value} checked={gender === option.value}
                    onChange={() => setGender(option.value)} className="accent-violet-600" />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="border-t border-slate-100 pt-4">
            <h2 className="text-base font-extrabold text-slate-900">Choose your default theme</h2>
            <p className="mt-1 text-xs text-slate-500">This is your personal theme. It does not change the theme for other teammates.</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {WORKSPACE_THEMES.map((option) => (
                <button key={option.id} type="button" onClick={() => setTheme(option.id)}
                  aria-pressed={theme === option.id}
                  className={"rounded-xl border p-3 text-left transition " + (theme === option.id ? "border-violet-400 bg-violet-50 ring-2 ring-violet-100" : "border-slate-200 hover:bg-slate-50")}>
                  <div className="mb-2 flex h-9 overflow-hidden rounded-lg border border-black/5">
                    <span className="flex-1" style={{ backgroundColor: option.preview[0] }} />
                    <span className="w-1/3" style={{ backgroundColor: option.preview[1] }} />
                    <span className="w-1/4" style={{ backgroundColor: option.preview[2] }} />
                  </div>
                  <span className="flex items-center justify-between text-xs font-extrabold text-slate-800">
                    {option.name}
                    {theme === option.id && <CheckCircle2 className="h-4 w-4 text-violet-600" />}
                  </span>
                  <span className="mt-1 block text-[10px] leading-4 text-slate-500">{option.description}</span>
                </button>
              ))}
            </div>
          </div>

          {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">{error}</div>}

          <button type="submit" disabled={submitting || fullName.trim().length < 2 || jobTitle.trim().length < 2}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50">
            {submitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {submitting ? "Saving your profile…" : "Complete setup and open workspace"}
          </button>
        </section>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-xs font-extrabold text-slate-900">Your workspace access</h3>
          <p className="mt-2 text-xs leading-5 text-slate-500">
            Your inviter has already selected your workspace role and intelligence pillar permissions. They will be applied when you complete this profile.
          </p>
          <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-[11px] leading-5 text-emerald-800">
            <CheckCircle2 className="mr-1.5 inline h-4 w-4" /> This profile setup is required only once for this account.
          </div>
        </aside>
      </form>
    </div>
  );
}
