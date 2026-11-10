"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  KeyRound,
  Layers3,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  claimProvisionedWorkspace,
  createLifestyleWorkspace,
  selectWorkspace,
} from "./actions";

type WorkspaceChoice = {
  id: string;
  name: string;
  slug: string;
  industry: string;
};

type Props = {
  email: string | null;
  workspaces: WorkspaceChoice[];
  claimableWorkspaceId: string | null;
};

type Mode = "claim" | "create";

function slugFromName(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export default function OnboardingForm({ email, workspaces, claimableWorkspaceId }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(claimableWorkspaceId ? "claim" : "create");
  const [claimCode, setClaimCode] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [workspaceSlug, setWorkspaceSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const normalizedCode = useMemo(() => claimCode.trim(), [claimCode]);

  function updateCompanyName(value: string) {
    setCompanyName(value);
    if (!slugTouched) setWorkspaceSlug(slugFromName(value));
    setError(null);
    setNotice(null);
  }

  async function handleClaim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    if (!claimableWorkspaceId) {
      setBusy(false);
      setError("Open the company-specific claim link supplied by your platform administrator.");
      return;
    }

    const result = await claimProvisionedWorkspace(claimableWorkspaceId, normalizedCode);
    setBusy(false);

    if (!result.success) {
      setError(result.error);
      return;
    }

    setClaimCode("");
    router.replace("/");
    router.refresh();
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    const result = await createLifestyleWorkspace(companyName, workspaceSlug);
    setBusy(false);

    if (!result.success) {
      setError(result.error);
      return;
    }

    if (result.notice) {
      setNotice(result.notice);
      router.refresh();
      return;
    }

    router.replace("/");
    router.refresh();
  }

  async function handleSelectWorkspace(organizationId: string) {
    setBusy(true);
    setError(null);
    const result = await selectWorkspace(organizationId);
    setBusy(false);

    if (!result.success) {
      setError(result.error);
      return;
    }

    router.replace("/");
    router.refresh();
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <header className="mb-8 flex flex-col gap-5 border-b border-slate-200 pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-blue-700">
            <Sparkles className="h-3.5 w-3.5" />
            Rivalmap workspace setup
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Your intelligence workspace starts here.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Connect to an existing company workspace or create a separate workspace for another lifestyle and concierge business.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          Signed in{email ? ` as ${email}` : ""}
        </div>
      </header>

      {workspaces.length > 0 && (
        <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-4 flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Layers3 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Your existing workspaces</h2>
              <p className="mt-1 text-xs text-slate-500">Choose which company workspace to open.</p>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {workspaces.map((workspace) => (
              <button
                key={workspace.id}
                type="button"
                disabled={busy}
                onClick={() => void handleSelectWorkspace(workspace.id)}
                className="group flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left transition hover:border-[var(--accent)] hover:bg-slate-50 disabled:opacity-50"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-slate-800">{workspace.name}</span>
                  <span className="mt-1 block text-[10px] font-medium text-slate-400">{workspace.slug} · {workspace.industry.replaceAll("_", " ")}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => { setMode("claim"); setError(null); setNotice(null); }}
          disabled={!claimableWorkspaceId}
          aria-pressed={mode === "claim"}
          className={[`rounded-xl px-4 py-2.5 text-xs font-extrabold transition`, mode === "claim" ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"].join(" ")}
        >
          I have an existing claim code
        </button>
        <button
          type="button"
          onClick={() => { setMode("create"); setError(null); setNotice(null); }}
          aria-pressed={mode === "create"}
          className={[`rounded-xl px-4 py-2.5 text-xs font-extrabold transition`, mode === "create" ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"].join(" ")}
        >
          Create a company workspace
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          {mode === "claim" ? (
            <>
              <div className="mb-6 flex items-start gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.16em] text-violet-700">Provisioned workspace</p>
                  <h2 className="mt-1 text-xl font-extrabold text-slate-950">Claim your company workspace</h2>
                  <p className="mt-1 text-xs leading-5 text-slate-500">Complete the one-time CEO claim for the company workspace linked to your invitation.</p>
                </div>
              </div>
              <form onSubmit={handleClaim} className="space-y-4">
                <label className="block">
                  <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-slate-600">One-time CEO claim code</span>
                  <input
                    type="password"
                    autoComplete="one-time-code"
                    autoCapitalize="off"
                    spellCheck={false}
                    required
                    minLength={64}
                    maxLength={64}
                    pattern="[A-Fa-f0-9]{64}"
                    value={claimCode}
                    onChange={(event) => { setClaimCode(event.target.value.replace(/\s/g, "")); setError(null); setNotice(null); }}
                    placeholder="Paste the 64-character claim code"
                    disabled={busy}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-sm tracking-wide text-slate-900 outline-none transition placeholder:font-sans placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                  />
                </label>
                <p className="text-[11px] leading-5 text-slate-500">The code is single-use and expires after its issued validity period. Only the authorised company CEO who received this claim code should complete this step.</p>
                <button type="submit" disabled={busy || normalizedCode.length !== 64} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50">
                  {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                  {busy ? "Verifying claim…" : "Claim company workspace"}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="mb-6 flex items-start gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.16em] text-blue-700">New tenant</p>
                  <h2 className="mt-1 text-xl font-extrabold text-slate-950">Create a company workspace</h2>
                  <p className="mt-1 text-xs leading-5 text-slate-500">A separate database workspace ID, company settings, competitor registry, role hierarchy and 11 intelligence pillars will be created.</p>
                </div>
              </div>
              <form onSubmit={handleCreate} className="space-y-4">
                <label className="block">
                  <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-slate-600">Company / workspace name</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={companyName}
                    onChange={(event) => updateCompanyName(event.target.value)}
                    placeholder="e.g. Aspire Lifestyles"
                    disabled={busy}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-slate-600">Workspace URL slug</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                    value={workspaceSlug}
                    onChange={(event) => { setWorkspaceSlug(event.target.value.toLowerCase()); setSlugTouched(true); setError(null); }}
                    placeholder="company-workspace"
                    disabled={busy}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-sm text-slate-900 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  />
                  <span className="mt-1.5 block text-[10px] text-slate-400">Unique within Rivalmap. This becomes the workspace identifier in URLs and administration.</span>
                </label>
                <button type="submit" disabled={busy || companyName.trim().length < 2 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(workspaceSlug)} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">
                  {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Building2 className="h-4 w-4" />}
                  {busy ? "Creating workspace…" : "Create workspace as CEO"}
                </button>
              </form>
            </>
          )}

          {error && <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">{error}</div>}
          {notice && <div role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700">{notice}</div>}
        </section>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-xs font-extrabold text-slate-900">What gets provisioned</h3>
            <ul className="mt-3 space-y-3 text-[11px] leading-5 text-slate-600">
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> Separate company workspace ID and independent data scope.</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> Dedicated competitor registry, sources, reports and settings.</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> CEO, CFO, CSO, CIO, CTO, project and analyst roles.</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> Role-specific themes, priorities and dashboard defaults.</li>
              <li className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> 11 intelligence pillars, ready to configure.</li>
            </ul>
          </div>
          <p className="px-1 text-[10px] leading-5 text-slate-400">Creating a new workspace makes your account its CEO. Other teammates must be added through the workspace's invitation workflow once that feature is enabled.</p>
        </aside>
      </div>
    </div>
  );
}
