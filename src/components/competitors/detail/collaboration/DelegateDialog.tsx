"use client";

import { useEffect, useState } from "react";
import { X, UserCheck, CalendarDays, LoaderCircle, AlertCircle, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { createDelegatedTask, getDelegationTargets } from "@/app/(app)/team/actions";

type Props = {
  competitorId: string;
  competitorName: string;
  sectionType: string;
  sourceLabel?: string;
  intelligenceId?: string;
  onClose: () => void;
};

type Target = Awaited<ReturnType<typeof getDelegationTargets>>[number];
type TaskPriority = "low" | "normal" | "high" | "critical";

const PRIORITY_OPTIONS: Array<{ value: TaskPriority; label: string; className: string }> = [
  { value: "high", label: "High", className: "bg-rose-50 text-rose-700 border-rose-200" },
  { value: "normal", label: "Medium", className: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "low", label: "Low", className: "bg-gray-100 text-gray-600 border-gray-200" },
];

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase() || "U";
}

export default function DelegateDialog({
  competitorId,
  competitorName,
  sectionType,
  sourceLabel,
  onClose,
}: Props) {
  const displaySource = sourceLabel || (sectionType.charAt(0).toUpperCase() + sectionType.slice(1) + " · " + competitorName);
  const [targets, setTargets] = useState<Target[]>([]);
  const [assigneeId, setAssigneeId] = useState("");
  const [title, setTitle] = useState("Review " + displaySource);
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("normal");
  const [dueDate, setDueDate] = useState("");
  const [loadingTargets, setLoadingTargets] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getDelegationTargets()
      .then((rows) => {
        if (!active) return;
        setTargets(rows);
        setAssigneeId(rows.find((row) => row.status === "active")?.id ?? "");
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Workspace members could not be loaded.");
      })
      .finally(() => {
        if (active) setLoadingTargets(false);
      });
    return () => { active = false; };
  }, []);

  const handleSubmit = async () => {
    if (!title.trim() || !assigneeId || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await createDelegatedTask({
        assigneeMemberId: assigneeId,
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        dueDate: dueDate || undefined,
        competitorId,
        competitorName,
        sectionType,
        sourceLabel: displaySource,
        intelligenceId: undefined,
        labels: ["Delegated", displaySource, competitorName],
      });
      if (!result.ok) {
        setError(result.error);
        setSubmitting(false);
        return;
      }
      setSubmitted(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The task could not be delegated.");
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-6 pb-4 pt-6">
            <div>
              <h2 className="text-[17px] font-extrabold tracking-tight text-gray-900">Delegate Task</h2>
              <p className="mt-0.5 text-[12px] font-medium text-gray-500">{displaySource}</p>
            </div>
            <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700">
              <X className="h-4 w-4" />
            </button>
          </div>

          {submitted ? (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50"><UserCheck className="h-6 w-6 text-emerald-600" /></div>
              <p className="text-sm font-extrabold text-gray-900">Task delegated successfully</p>
              <p className="max-w-xs text-xs leading-5 text-gray-500">
                The selected teammate has been assigned this task and will receive a notification labelled “{displaySource}”.
              </p>
              <button onClick={onClose} className="mt-2 rounded-xl bg-violet-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-violet-700">Done</button>
            </div>
          ) : (
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <div>
                <label className="mb-2 block text-[11px] font-bold uppercase tracking-widest text-gray-500">Workspace teammates & pending invitations</label>
                {loadingTargets ? (
                  <div className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-4 text-xs font-semibold text-gray-500">
                    <LoaderCircle className="h-4 w-4 animate-spin" /> Loading real workspace members…
                  </div>
                ) : targets.length === 0 ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-4 text-xs leading-5 text-amber-800">
                    <Users className="mr-1.5 inline h-4 w-4" /> No other teammates or pending invitations are available yet. Invite a colleague first.
                  </div>
                ) : (
                  <div className="grid max-h-52 grid-cols-1 gap-2 overflow-y-auto pr-1">
                    {targets.map((member) => (
                      <button key={member.id} type="button"
                        disabled={member.status !== "active"}
                        onClick={() => { if (member.status === "active") setAssigneeId(member.id); }}
                        className={cn(
                          "flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors",
                          member.status === "pending" ? "cursor-not-allowed border-dashed border-amber-200 bg-amber-50/60 opacity-80" :
                            assigneeId === member.id ? "border-violet-300 bg-violet-50" : "border-gray-200 hover:bg-gray-50",
                        )}>
                        {member.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={member.avatarUrl} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
                        ) : (
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 text-[10px] font-black text-white">{initials(member.name)}</div>
                        )}
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-bold text-gray-900">{member.name}</div>
                          <div className="truncate text-[11px] font-medium text-gray-400">{member.status === "pending" ? "Pending invitation · " + member.roleName : (member.title || member.roleName)}{member.email ? " · " + member.email : ""}</div>
                        </div>
                        {member.status === "pending" ? (
                          <span className="ml-auto shrink-0 rounded-full bg-amber-100 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide text-amber-800">Not joined</span>
                        ) : assigneeId === member.id ? (
                          <div className="ml-auto flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-violet-600"><div className="h-2 w-2 rounded-full bg-white" /></div>
                        ) : null}
                      </button>
                    ))}
                  </div>
                )}
                {targets.some((member) => member.status === "pending") && (
                  <p className="mt-2 text-[10px] leading-4 text-amber-700">
                    Pending invitees are visible here but can receive tasks only after they accept the invitation and complete their profile setup.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-widest text-gray-500">Task title</label>
                <input value={title} onChange={(event) => setTitle(event.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-[13px] font-medium text-gray-900 focus:border-violet-300 focus:outline-none focus:ring-2 focus:ring-violet-100" />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-widest text-gray-500">Instructions (optional)</label>
                <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={2}
                  className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-[13px] font-medium text-gray-900 focus:border-violet-300 focus:outline-none focus:ring-2 focus:ring-violet-100" />
              </div>

              <div className="flex gap-3">
                <div className="min-w-0 flex-1">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-widest text-gray-500">Priority</label>
                  <div className="flex gap-2">
                    {PRIORITY_OPTIONS.map((option) => (
                      <button key={option.value} type="button" onClick={() => setPriority(option.value)}
                        className={cn("flex-1 rounded-lg border py-1.5 text-[11px] font-black transition-all", priority === option.value ? option.className : "border-gray-200 text-gray-400 hover:bg-gray-50")}>
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="w-36">
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-widest text-gray-500">Due date</label>
                  <div className="relative">
                    <CalendarDays className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                    <input type="date" min={new Date().toISOString().slice(0, 10)} value={dueDate} onChange={(event) => setDueDate(event.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-8 pr-2 text-[12px] font-medium text-gray-700 focus:border-violet-300 focus:outline-none" />
                  </div>
                </div>
              </div>

              {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>}

              <div className="flex gap-3 pt-1">
                <button onClick={onClose} className="flex-1 rounded-xl bg-gray-100 py-2.5 text-[13px] font-bold text-gray-600 transition-colors hover:bg-gray-200">Cancel</button>
                <button onClick={() => void handleSubmit()} disabled={submitting || loadingTargets || !targets.some((member) => member.status === "active") || !assigneeId || !title.trim()}
                  className="flex-1 rounded-xl bg-violet-600 py-2.5 text-[13px] font-bold text-white transition-all hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50">
                  {submitting ? "Delegating…" : "Delegate task"}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
