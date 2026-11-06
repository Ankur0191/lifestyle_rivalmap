"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, CheckCircle2, Copy, Crown, KeyRound, LoaderCircle, Mail, RefreshCw, Shield, Trash2, UserPlus, Users, X } from "lucide-react";
import {
  cancelWorkspaceInvitation,
  createWorkspaceInvitation,
  getTeamPageData,
  updateWorkspaceMemberRole,
} from "./actions";

type AccessLevel = "none" | "read" | "contribute" | "admin";
type TeamData = Awaited<ReturnType<typeof getTeamPageData>>;
type IssuedInvite = { email: string; roleName: string; token: string; expiresAt: string };

const ACCESS_OPTIONS: Array<{ value: AccessLevel; label: string }> = [
  { value: "admin", label: "Admin" },
  { value: "contribute", label: "Contribute" },
  { value: "read", label: "Read only" },
  { value: "none", label: "No access" },
];

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase() || "U";
}

function dateLabel(value: string | null) {
  if (!value) return "Not joined yet";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

export default function TeamPage() {
  const [data, setData] = useState<TeamData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [email, setEmail] = useState("");
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [pillarAccess, setPillarAccess] = useState<Record<string, AccessLevel>>({});
  const [issuedInvite, setIssuedInvite] = useState<IssuedInvite | null>(null);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; message: string } | null>(null);

  async function load() {
    setLoading(true);
    try {
      const result = await getTeamPageData();
      setData(result);
      setSelectedRoleId((current) => current || result.roleOptions[0]?.id || "");
      setPillarAccess((current) => Object.keys(current).length
        ? current
        : result.roleOptions[0]?.pillarDefaults ?? {});
      setNotice(null);
    } catch (error) {
      setNotice({ kind: "error", message: error instanceof Error ? error.message : "Team data could not be loaded." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  function changeRole(roleId: string) {
    setSelectedRoleId(roleId);
    const role = data?.roleOptions.find((item) => item.id === roleId);
    setPillarAccess(role?.pillarDefaults ?? {});
    setIssuedInvite(null);
    setNotice(null);
  }

  async function handleInvite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim() || !selectedRoleId) return;
    setSaving(true);
    setNotice(null);
    setIssuedInvite(null);
    try {
      const result = await createWorkspaceInvitation({ email, roleId: selectedRoleId, pillarAccess });
      setIssuedInvite(result);
      setEmail("");
      setNotice({ kind: "success", message: "Invitation created. Share the token below directly with the invitee." });
      await load();
    } catch (error) {
      setNotice({ kind: "error", message: error instanceof Error ? error.message : "The invitation could not be created." });
    } finally {
      setSaving(false);
    }
  }

  async function handleRevoke(invitationId: string) {
    setSaving(true);
    setNotice(null);
    try {
      await cancelWorkspaceInvitation(invitationId);
      setIssuedInvite(null);
      setNotice({ kind: "success", message: "Invitation revoked. Its token can no longer be used." });
      await load();
    } catch (error) {
      setNotice({ kind: "error", message: error instanceof Error ? error.message : "The invitation could not be revoked." });
    } finally {
      setSaving(false);
    }
  }

  async function handleRoleChange(memberId: string, roleId: string, memberName: string) {
    setSaving(true);
    setNotice(null);
    try {
      await updateWorkspaceMemberRole(memberId, roleId);
      setNotice({ kind: "success", message: memberName + "'s role was updated." });
      await load();
    } catch (error) {
      setNotice({ kind: "error", message: error instanceof Error ? error.message : "The role could not be changed." });
    } finally {
      setSaving(false);
    }
  }

  async function copyToken() {
    if (!issuedInvite) return;
    try {
      await navigator.clipboard.writeText(issuedInvite.token);
      setNotice({ kind: "success", message: "Token copied. It will not be shown again after you leave this screen." });
    } catch {
      setNotice({ kind: "error", message: "Copy was blocked. Select and copy the code manually." });
    }
  }

  if (loading && !data) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-16">
        <div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-6 text-sm font-semibold text-gray-500">
          <LoaderCircle className="h-5 w-5 animate-spin text-violet-600" /> Loading workspace members and invitations…
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-5 py-8 sm:px-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-violet-600">Workspace administration</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-gray-950">Team & access</h1>
          <p className="mt-2 text-sm text-gray-500">{data?.workspaceName ?? "Workspace"} · Manage teammates, roles and intelligence access.</p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading || saving}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-xs font-bold text-gray-600 hover:bg-gray-50 disabled:opacity-50">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </header>

      {notice && (
        <div role="status" className={"flex items-start gap-2 rounded-xl border px-4 py-3 text-sm font-semibold " + (notice.kind === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-700")}>
          {notice.kind === "success" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <X className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>{notice.message}</span>
        </div>
      )}

      <section className="overflow-hidden rounded-3xl border border-violet-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-gray-100 bg-gradient-to-r from-violet-50 to-cyan-50 px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700"><UserPlus className="h-5 w-5" /></div>
          <div>
            <h2 className="text-base font-extrabold text-gray-900">Invite a teammate</h2>
            <p className="mt-0.5 text-xs text-gray-500">The invitee signs in with this email and enters the one-time 8-digit code you receive here.</p>
          </div>
        </div>

        <form onSubmit={handleInvite} className="space-y-5 p-6">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(220px,0.7fr)_auto]">
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-gray-500">Teammate email</span>
              <span className="relative block">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)}
                  placeholder="colleague@company.com" disabled={saving}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-3 text-sm font-medium text-gray-900 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100" />
              </span>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-extrabold uppercase tracking-wider text-gray-500">Workspace role</span>
              <select value={selectedRoleId} onChange={(event) => changeRole(event.target.value)} disabled={saving || !data?.roleOptions.length}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-3 text-sm font-bold text-gray-800 outline-none focus:border-violet-400 focus:bg-white">
                {(data?.roleOptions ?? []).map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
              </select>
            </label>
            <div className="flex items-end">
              <button type="submit" disabled={saving || !email.trim() || !selectedRoleId}
                className="inline-flex h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50 md:w-auto">
                {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />} Send invite
              </button>
            </div>
          </div>

          {!data?.roleOptions.length && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
              Your current role has no delegated invitation roles configured.
            </p>
          )}

          {data?.pillars.length ? (
            <div>
              <div className="mb-3">
                <p className="text-xs font-extrabold text-gray-800">Pillar access</p>
                <p className="mt-0.5 text-[11px] text-gray-400">Choose the permissions included with this invitation.</p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {data.pillars.map((pillar) => (
                  <label key={pillar.id} className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50/80 px-3 py-2.5">
                    <span className="min-w-0 text-xs font-semibold text-gray-700">{pillar.name}</span>
                    <select value={pillarAccess[pillar.code] ?? "none"} disabled={saving}
                      onChange={(event) => setPillarAccess((current) => ({ ...current, [pillar.code]: event.target.value as AccessLevel }))}
                      className="max-w-[130px] rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-[10px] font-bold text-gray-600">
                      {ACCESS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                  </label>
                ))}
              </div>
            </div>
          ) : null}
        </form>

        {issuedInvite && (
          <div className="border-t border-emerald-200 bg-emerald-50/80 px-6 py-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-900"><KeyRound className="h-4 w-4" /> One-time invitation token</div>
                <p className="mt-1 text-xs text-emerald-800">Share this code manually with <strong>{issuedInvite.email}</strong>. It is shown only on this screen and is never stored in readable form.</p>
              </div>
              <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-emerald-800">Expires {dateLabel(issuedInvite.expiresAt)}</span>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="rounded-xl border border-emerald-300 bg-white px-5 py-3 font-mono text-2xl font-black tracking-[0.3em] text-gray-900">{issuedInvite.token}</div>
              <button type="button" onClick={() => void copyToken()} className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-3.5 py-3 text-xs font-extrabold text-emerald-800 hover:bg-emerald-100">
                <Copy className="h-4 w-4" /> Copy token
              </button>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-emerald-800">The invitee enters this code on the sign-in screen after using this exact email. New accounts complete profile onboarding before workspace access is activated.</p>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div className="flex items-center gap-2"><Shield className="h-4 w-4 text-violet-600" /><h2 className="text-sm font-extrabold text-gray-900">Pending invitations</h2></div>
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-black text-amber-700">{data?.invitations.length ?? 0}</span>
        </div>
        {!data?.invitations.length ? (
          <p className="px-6 py-10 text-center text-sm text-gray-400">No pending invitations.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {data.invitations.map((invite) => (
              <div key={invite.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-gray-800">{invite.email}</p>
                  <p className="mt-1 text-[11px] text-gray-400">{invite.roleName} · expires {dateLabel(invite.expiresAt)}</p>
                </div>
                <button type="button" onClick={() => void handleRevoke(invite.id)} disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50">
                  <Trash2 className="h-3.5 w-3.5" /> Revoke
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-6 py-4">
          <div className="flex items-center gap-2"><Users className="h-4 w-4 text-violet-600" /><h2 className="text-sm font-extrabold text-gray-900">Active team members</h2></div>
          <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-black text-violet-700">{data?.members.length ?? 0}</span>
        </div>
        {!data?.members.length ? (
          <p className="px-6 py-10 text-center text-sm text-gray-400">No active team members are available.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {data.members.map((member) => (
              <div key={member.id} className="flex flex-wrap items-start justify-between gap-4 px-6 py-5">
                <div className="flex min-w-0 items-start gap-3">
                  {member.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={member.avatarUrl} alt="" className="h-10 w-10 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 text-xs font-black text-white">{initials(member.name)}</div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-extrabold text-gray-900">{member.name}</p>
                      {member.isCurrentUser && <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[9px] font-black uppercase text-violet-700">You</span>}
                      {member.roleCode === "ceo" && <Crown className="h-3.5 w-3.5 text-amber-500" />}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-gray-500">{member.jobTitle || member.roleName}{member.email ? " · " + member.email : ""}</p>
                    <p className="mt-1 text-[10px] text-gray-400">Joined {dateLabel(member.joinedAt)}</p>
                    {member.pillarAccess.filter((item) => item.access_level !== "none").length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {member.pillarAccess.filter((item) => item.access_level !== "none").slice(0, 6).map((item) => (
                          <span key={item.name} className="rounded-md border border-gray-100 bg-gray-50 px-2 py-1 text-[9px] font-bold text-gray-500">{item.name} · {item.access_level}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  {member.isCurrentUser ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-extrabold text-amber-700"><Shield className="h-3 w-3" /> {member.roleName}</span>
                  ) : (
                    <label className="flex items-center gap-2">
                      <span className="sr-only">Role for {member.name}</span>
                      <select value={member.roleId} disabled={saving || !data?.roleOptions.some((role) => role.id === member.roleId)}
                        onChange={(event) => void handleRoleChange(member.id, event.target.value, member.name)}
                        className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-bold text-gray-700 outline-none focus:border-violet-400 disabled:opacity-60">
                        {data?.roleOptions.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
                        {!data?.roleOptions.some((role) => role.id === member.roleId) && <option value={member.roleId}>{member.roleName}</option>}
                      </select>
                    </label>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <p className="flex items-start gap-2 text-[11px] leading-relaxed text-gray-400">
        <BadgeCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Role assignment and pillar access use the existing workspace permission model. Invitation tokens are email-bound, one-time and expire automatically.
      </p>
    </div>
  );
}
