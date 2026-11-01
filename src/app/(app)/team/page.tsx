"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  UserPlus, Crown, Shield, User, Eye,
  Check, X, Mail, Trash2, Clock, Lock,
  ChevronDown, ChevronUp, BarChart3, Newspaper,
  Building2, Briefcase, Tag, Globe, FileText, Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import RivalMapLoader from "@/components/ui/RivalMapLoader";

// ─── Types ────────────────────────────────────────────────────────────────────

type Role = "owner" | "admin" | "member" | "viewer";

const PILLARS = [
  { id: "business-intelligence", label: "Business Intelligence", icon: BarChart3, desc: "Market structure, service positioning and strategic context" },
  { id: "financial-intelligence", label: "Financial Intelligence", icon: BarChart3, desc: "Revenue, margins, funding and financial disclosures" },
  { id: "ma-intelligence", label: "M&A Intelligence", icon: Newspaper, desc: "Acquisitions, divestments, investments and consolidation" },
  { id: "strategic-movement", label: "Strategic Movement", icon: Globe, desc: "Market entry, partnerships and strategic expansion" },
  { id: "governance-intelligence", label: "Governance Intelligence", icon: Building2, desc: "Leadership, ownership and corporate governance" },
  { id: "commercial-feedback", label: "Commercial Feedback", icon: Briefcase, desc: "Client wins, tenders, contracts and commercial signals" },
  { id: "digital-social-intelligence", label: "Digital & Social Intelligence", icon: Tag, desc: "Digital propositions, platforms, product and social signals" },
  { id: "business-client-intelligence", label: "Business & Client Intelligence", icon: Users, desc: "Client relationships, programmes and partner ecosystems" },
  { id: "threat-intelligence", label: "Threat Intelligence", icon: Shield, desc: "Competitive threats, disruption and emerging risks" },
  { id: "corporate-intelligence", label: "Corporate Intelligence", icon: Building2, desc: "Corporate structure, entities, locations and footprint" },
  { id: "consumer-sentiment", label: "Consumer Sentiment", icon: User, desc: "Member experience, reviews, loyalty and customer expectations" },
  { id: "executive-reports", label: "Executive Reports", icon: FileText, desc: "Cross-pillar synthesis, implications and recommended action" },
] as const;

type PillarId = typeof PILLARS[number]["id"];
type PillarAccess = "full" | "read" | "none";

interface Member {
  id: string;
  role: Role;
  joined_at: string;
  user_id: string;
  profiles: { full_name: string | null; avatar_url: string | null } | null;
  email?: string;
  pillar_access?: Record<PillarId, PillarAccess>;
}

interface Invite {
  id: string;
  email: string;
  role: Role;
  created_at: string;
  pillar_access?: Record<PillarId, PillarAccess>;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const ROLE_CONFIG: Record<Role, {
  label: string; icon: React.ElementType; color: string;
  bg: string; border: string; description: string;
}> = {
  owner:  { label: "Owner",  icon: Crown,  color: "text-amber-600", bg: "bg-amber-50",      border: "border-amber-200",      description: "Full access — billing, org settings, delete org" },
  admin:  { label: "Admin",  icon: Shield, color: "text-[#A05AFF]", bg: "bg-[#A05AFF]/5",   border: "border-[#A05AFF]/20",   description: "Manage competitors, team members, and intelligence" },
  member: { label: "Member", icon: User,   color: "text-blue-600",  bg: "bg-blue-50",       border: "border-blue-200",       description: "Add/edit intelligence, run scraping, view all data" },
  viewer: { label: "Viewer", icon: Eye,    color: "text-gray-500",  bg: "bg-gray-50",       border: "border-gray-200",       description: "Read-only access to all intelligence" },
};
const ROLE_ORDER: Role[] = ["owner", "admin", "member", "viewer"];

const ACCESS_STYLES: Record<PillarAccess, string> = {
  full: "bg-[#A05AFF]/10 border-[#A05AFF]/30 text-[#A05AFF]",
  read: "bg-blue-50 border-blue-200 text-blue-600",
  none: "bg-gray-50 border-gray-200 text-gray-400",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name: string | null, email?: string): string {
  if (name) {
    const p = name.trim().split(/\s+/);
    return p.length >= 2 ? (p[0][0] + p[p.length - 1][0]).toUpperCase() : name.slice(0, 2).toUpperCase();
  }
  return (email ?? "?").slice(0, 2).toUpperCase();
}

function defaultAccess(role: Role): Record<PillarId, PillarAccess> {
  const level: PillarAccess = role === "viewer" ? "read" : "full";
  return Object.fromEntries(PILLARS.map(p => [p.id, level])) as Record<PillarId, PillarAccess>;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function RoleBadge({ role }: { role: Role }) {
  const cfg = ROLE_CONFIG[role];
  const Icon = cfg.icon;
  return (
    <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border", cfg.bg, cfg.border, cfg.color)}>
      <Icon className="w-3 h-3" />{cfg.label}
    </span>
  );
}

function PillarGrid({
  access, onChange, disabled,
}: {
  access: Record<PillarId, PillarAccess>;
  onChange?: (pa: Record<PillarId, PillarAccess>) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {PILLARS.map(pillar => {
        const Icon = pillar.icon;
        const current = access[pillar.id] ?? "read";
        return (
          <div key={pillar.id} className="flex items-center justify-between gap-3 bg-gray-50/80 rounded-xl px-3.5 py-3 border border-gray-100">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center shrink-0">
                <Icon className="w-3.5 h-3.5 text-gray-500" />
              </div>
              <div className="min-w-0">
                <p className="text-[12px] font-bold text-gray-800">{pillar.label}</p>
                <p className="text-[10px] text-gray-400 truncate">{pillar.desc}</p>
              </div>
            </div>
            {disabled ? (
              <span className={cn("text-[11px] font-bold px-2.5 py-1 rounded-lg border shrink-0", ACCESS_STYLES[current])}>
                {current === "full" ? "Full" : current === "read" ? "Read" : "None"}
              </span>
            ) : (
              <select
                value={current}
                onChange={e => onChange?.({ ...access, [pillar.id]: e.target.value as PillarAccess })}
                className={cn("text-[11px] font-bold rounded-lg border px-2.5 py-1 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 transition-all cursor-pointer shrink-0", ACCESS_STYLES[current])}
              >
                <option value="full">Full Access</option>
                <option value="read">Read Only</option>
                <option value="none">No Access</option>
              </select>
            )}
          </div>
        );
      })}
    </div>
  );
}

function MemberPillarPanel({
  memberId, role, access, canManage,
}: {
  memberId: string; role: Role;
  access: Record<PillarId, PillarAccess>; canManage: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [localAccess, setLocalAccess] = useState(access);

  if (role === "owner" || role === "admin") {
    return <p className="text-[11px] text-gray-400 flex items-center gap-1.5 mt-1"><Lock className="w-3 h-3" />Full access to all pillars</p>;
  }

  return (
    <div className="mt-2">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 text-[12px] font-bold text-gray-500 hover:text-[#A05AFF] transition-colors"
      >
        <Lock className="w-3.5 h-3.5" />
        Pillar Permissions
        {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span className="text-[10px] font-normal text-gray-400 ml-1">
          ({Object.values(localAccess).filter(v => v === "full").length} full, {Object.values(localAccess).filter(v => v === "read").length} read)
        </span>
      </button>
      {open && (
        <div className="mt-3">
          <PillarGrid
            access={localAccess}
            onChange={canManage ? setLocalAccess : undefined}
            disabled={!canManage}
          />
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function TeamPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentRole, setCurrentRole] = useState<Role | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // ── Invite form state ──────────────────────────────────────────────────────
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("member");
  const [inviteAccess, setInviteAccess] = useState<Record<PillarId, PillarAccess>>(defaultAccess("member"));
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteSuccess, setInviteSuccess] = useState<string | null>(null);

  // Reset pillar access when role changes
  useEffect(() => { setInviteAccess(defaultAccess(inviteRole)); }, [inviteRole]);

  useEffect(() => { loadTeam(); }, []);

  async function loadTeam() {
    setLoading(true);
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setCurrentUserId(user.id);

      type MyRow = { organization_id: string; role: string };
      const { data: myMember } = await (supabase
        .from("organization_members")
        .select("organization_id, role")
        .eq("user_id", user.id)
        .limit(1)
        .maybeSingle() as unknown as Promise<{ data: MyRow | null; error: unknown }>);

      if (myMember) {
        setOrgId(myMember.organization_id);
        setCurrentRole(myMember.role as Role);

        const { data: allMembers } = await (supabase
          .from("organization_members")
          .select("id, role, joined_at, user_id, profiles ( full_name, avatar_url )")
          .eq("organization_id", myMember.organization_id)
          .order("joined_at", { ascending: true }) as unknown as Promise<{ data: Member[] | null; error: unknown }>);
        setMembers((allMembers ?? []) as unknown as Member[]);

        try {
          const { data: pending } = await (supabase
            .from("organization_invites")
            .select("id, email, role, created_at, pillar_access")
            .eq("organization_id", myMember.organization_id)
            .eq("status", "pending")
            .order("created_at", { ascending: false }) as unknown as Promise<{ data: Invite[] | null; error: unknown }>);
          setInvites(pending ?? []);
        } catch { /* invites table may not exist */ }
      } else {
        // No org record — treat as owner of their own workspace
        setCurrentRole("owner");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviting(true);
    setInviteError(null);
    setInviteSuccess(null);

    try {
      if (!orgId) {
        // No org yet — show a clear message rather than silently failing
        setInviteError("Your workspace hasn't been fully set up yet. Apply the DB migrations first, then try again.");
        return;
      }

      const supabase = createClient();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase.from("organization_invites").insert({
        organization_id: orgId,
        email: inviteEmail.trim().toLowerCase(),
        role: inviteRole,
        invited_by: currentUserId,
        pillar_access: inviteAccess,
      } as any) as unknown as Promise<{ error: { code: string; message: string } | null }>);

      if (error) {
        if (error.code === "23505") setInviteError("An invite for this email is already pending.");
        else if (error.code === "42P01") setInviteError("Invite system not configured — apply the DB migrations first.");
        else setInviteError(error.message);
      } else {
        setInviteSuccess(`Invite sent to ${inviteEmail.trim()}`);
        setInviteEmail("");
        setInviteRole("member");
        setInviteAccess(defaultAccess("member"));
        await loadTeam();
      }
    } finally {
      setInviting(false);
    }
  }

  async function updateRole(memberId: string, newRole: Role) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const supabase = createClient() as any;
    await supabase.from("organization_members").update({ role: newRole }).eq("id", memberId);
    await loadTeam();
  }

  async function removeMember(memberId: string) {
    if (!confirm("Remove this team member?")) return;
    await createClient().from("organization_members").delete().eq("id", memberId);
    await loadTeam();
  }

  async function cancelInvite(inviteId: string) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const supabase = createClient() as any;
    await supabase.from("organization_invites").update({ status: "cancelled" }).eq("id", inviteId);
    await loadTeam();
  }

  // canManage: owners and admins can manage. If no org record exists,
  // the current user is treated as owner of their own workspace.
  const canManage = currentRole === "owner" || currentRole === "admin";

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-6 py-8">
        <RivalMapLoader
          variant="panel"
          title="Loading your workspace team"
          subtitle="Checking member roles, invitations and access permissions."
        />
      </div>
    );
  }

  return (
    <div className="px-6 py-8 max-w-4xl mx-auto space-y-8">

      {/* ── Header ── */}
      <div>
        <h1 className="text-[28px] font-extrabold text-gray-900 tracking-tight">Team Access</h1>
        <p className="text-[14px] text-gray-500 font-medium mt-1">
          Invite colleagues and control which intelligence pillars they can access.
        </p>
      </div>

      {/* ── Role reference ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {ROLE_ORDER.map(role => {
          const cfg = ROLE_CONFIG[role];
          const Icon = cfg.icon;
          return (
            <div key={role} className={cn("p-4 rounded-2xl border", cfg.bg, cfg.border)}>
              <div className={cn("flex items-center gap-1.5 font-extrabold text-[13px] mb-1.5", cfg.color)}>
                <Icon className="w-3.5 h-3.5" />{cfg.label}
              </div>
              <p className="text-[11px] text-gray-500 leading-relaxed">{cfg.description}</p>
            </div>
          );
        })}
      </div>

      {/* ── Success / error feedback ── */}
      {inviteSuccess && (
        <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-3.5">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <p className="text-[13px] font-bold text-emerald-700">{inviteSuccess}</p>
          <button onClick={() => setInviteSuccess(null)} className="ml-auto text-emerald-400 hover:text-emerald-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── INVITE FORM — always visible ── */}
      <div className="bg-white rounded-3xl border-2 border-[#A05AFF]/20 shadow-sm overflow-hidden">
        {/* Form header */}
        <div className="px-7 py-5 border-b border-gray-100 bg-gradient-to-r from-[#A05AFF]/5 to-[#4BCBEB]/5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#A05AFF]/10 flex items-center justify-center shrink-0">
            <UserPlus className="w-4.5 h-4.5 text-[#A05AFF]" />
          </div>
          <div>
            <h2 className="text-[15px] font-extrabold text-gray-900">Invite Team Member</h2>
            <p className="text-[12px] text-gray-500">Enter their email, choose a role, then configure per-pillar access</p>
          </div>
        </div>

        <form onSubmit={handleInvite} className="px-7 py-6 space-y-6">
          {/* Email + Role row */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              <input
                id="invite-email"
                type="email"
                required
                value={inviteEmail}
                onChange={e => setInviteEmail(e.target.value)}
                placeholder="colleague@company.com"
                disabled={inviting}
                className="w-full pl-10 pr-4 py-3 text-[13px] rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#A05AFF] focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/20 transition-all font-medium text-gray-900 placeholder:text-gray-400"
              />
            </div>
            <div className="flex gap-3">
              <select
                id="invite-role"
                value={inviteRole}
                onChange={e => setInviteRole(e.target.value as Role)}
                disabled={inviting}
                className="px-4 py-3 text-[13px] rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#A05AFF] focus:outline-none font-bold text-gray-700 transition-all"
              >
                <option value="admin">Admin</option>
                <option value="member">Member</option>
                <option value="viewer">Viewer</option>
              </select>
              <button
                id="invite-submit"
                type="submit"
                disabled={inviting || !inviteEmail.trim()}
                className="flex items-center gap-2 px-5 py-3 bg-[#A05AFF] text-white text-[13px] font-bold rounded-xl hover:bg-[#A05AFF]/90 transition-all disabled:opacity-50 shadow-sm whitespace-nowrap"
              >
                {inviting ? <RivalMapLoader variant="inline" title="Sending invitation" /> : <UserPlus className="w-4 h-4" />}
                Send Invite
              </button>
            </div>
          </div>

          {/* ── Pillar Access ── */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Lock className="w-4 h-4 text-[#A05AFF]" />
              <p className="text-[13px] font-extrabold text-gray-800">
                Pillar Access
                <span className="ml-2 text-[12px] font-normal text-gray-400">
                  — set what this person can see and edit
                </span>
              </p>
            </div>

            {inviteRole === "admin" ? (
              <div className="bg-[#A05AFF]/5 border border-[#A05AFF]/15 rounded-xl px-4 py-3 flex items-center gap-2">
                <Check className="w-4 h-4 text-[#A05AFF] shrink-0" />
                <p className="text-[12px] font-semibold text-[#A05AFF]">
                  Admins automatically receive <strong>Full Access</strong> to all pillars.
                </p>
              </div>
            ) : (
              <PillarGrid access={inviteAccess} onChange={setInviteAccess} />
            )}
          </div>

          {/* Error */}
          {inviteError && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <X className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <p className="text-[12px] font-semibold text-red-700">{inviteError}</p>
            </div>
          )}

          {/* Info banner when no org yet */}
          {!orgId && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
              <p className="text-[12px] font-semibold text-amber-700">
                ⚠️ Your workspace organisation record hasn't been created yet. Invites require the
                <code className="mx-1 bg-amber-100 px-1 rounded text-[11px]">organization_invites</code>
                table — apply your DB migrations to enable sending invites.
              </p>
            </div>
          )}
        </form>
      </div>

      {/* ── Pending Invites ── */}
      {invites.length > 0 && (
        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-7 py-4 border-b border-gray-100 bg-amber-50/40 flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            <h2 className="text-[14px] font-extrabold text-gray-900">Pending Invites</h2>
            <span className="text-[11px] font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full ml-1">
              {invites.length}
            </span>
          </div>
          <ul className="divide-y divide-gray-50">
            {invites.map(inv => {
              const pa: Record<PillarId, PillarAccess> = inv.pillar_access ?? defaultAccess(inv.role as Role);
              return (
                <li key={inv.id} className="px-7 py-5">
                  <div className="flex items-center justify-between gap-4 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 font-extrabold text-[13px] shrink-0">
                        {inv.email[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="text-[13px] font-bold text-gray-800">{inv.email}</p>
                        <p className="text-[11px] text-gray-400 mt-0.5">
                          Invited as {inv.role} · {new Date(inv.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <RoleBadge role={inv.role as Role} />
                      {canManage && (
                        <button onClick={() => cancelInvite(inv.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors" title="Cancel invite">
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  {/* Pillar access preview */}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {PILLARS.map(p => {
                      const a = pa[p.id] ?? "read";
                      if (a === "none") return null;
                      return (
                        <span key={p.id} className={cn("text-[10px] font-bold px-2 py-0.5 rounded-md border", ACCESS_STYLES[a])}>
                          {p.label}: {a === "full" ? "Full" : "Read"}
                        </span>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* ── Team Members ── */}
      <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-7 py-4 border-b border-gray-100 flex items-center gap-2">
          <Users className="w-4 h-4 text-[#A05AFF]" />
          <h2 className="text-[14px] font-extrabold text-gray-900">Team Members</h2>
          <span className="text-[11px] font-bold bg-[#A05AFF]/10 text-[#A05AFF] px-2 py-0.5 rounded-full ml-1">
            {members.length}
          </span>
        </div>

        {members.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center px-8">
            <div className="w-16 h-16 bg-gray-50 border border-gray-200 rounded-2xl flex items-center justify-center mb-4">
              <Users className="w-7 h-7 text-gray-300" />
            </div>
            <p className="text-[16px] font-extrabold text-gray-700 mb-1">No team members yet</p>
            <p className="text-[13px] text-gray-400 max-w-xs leading-relaxed">
              Use the invite form above to add colleagues and configure their pillar access.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-50">
            {members.map(m => {
              const name = (m.profiles as any)?.full_name ?? null;
              const initials = getInitials(name, m.email);
              const isMe = m.user_id === currentUserId;
              const isOwner = m.role === "owner";
              const pa: Record<PillarId, PillarAccess> = m.pillar_access ?? defaultAccess(m.role as Role);
              return (
                <li key={m.id} className="px-7 py-5">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#A05AFF] to-[#4BCBEB] text-white flex items-center justify-center font-extrabold text-[13px] shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[14px] font-extrabold text-gray-900 flex items-center gap-2">
                          {name ?? <span className="text-gray-400 italic font-medium text-[13px]">No name set</span>}
                          {isMe && <span className="text-[10px] font-bold text-[#A05AFF] bg-[#A05AFF]/10 px-1.5 py-0.5 rounded tracking-wider">You</span>}
                        </p>
                        <p className="text-[11px] text-gray-400 mt-0.5">Joined {new Date(m.joined_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {canManage && !isMe && !isOwner ? (
                        <select
                          value={m.role}
                          onChange={e => updateRole(m.id, e.target.value as Role)}
                          className="text-[12px] font-bold rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 focus:outline-none focus:border-[#A05AFF] transition-all"
                        >
                          <option value="admin">Admin</option>
                          <option value="member">Member</option>
                          <option value="viewer">Viewer</option>
                        </select>
                      ) : (
                        <RoleBadge role={m.role as Role} />
                      )}
                      {canManage && !isMe && !isOwner && (
                        <button onClick={() => removeMember(m.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors" title="Remove">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <MemberPillarPanel memberId={m.id} role={m.role as Role} access={pa} canManage={canManage && !isMe && !isOwner} />
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* ── Pillars legend ── */}
      <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-7">
        <p className="text-[12px] font-extrabold text-gray-500 uppercase tracking-widest mb-4">Intelligence Pillars</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {PILLARS.map(p => {
            const Icon = p.icon;
            return (
              <div key={p.id} className="flex items-center gap-2.5 bg-gray-50 rounded-xl px-3.5 py-3 border border-gray-100">
                <div className="w-8 h-8 rounded-xl bg-[#A05AFF]/10 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-[#A05AFF]" />
                </div>
                <div>
                  <p className="text-[12px] font-bold text-gray-800">{p.label}</p>
                  <p className="text-[10px] text-gray-400 leading-snug">{p.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
