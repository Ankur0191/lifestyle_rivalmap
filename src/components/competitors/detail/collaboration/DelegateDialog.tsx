"use client";

import { useState } from "react";
import { X, UserCheck, CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { MOCK_ORG_MEMBERS, CURRENT_MOCK_USER } from "@/data/mockOrganizationMembers";
import { collaborationService } from "@/lib/collaboration/mockCollaborationService";
import type { TaskPriority } from "@/lib/collaboration/CollaborationService";

type Props = {
  competitorId: string;
  competitorName: string;
  sectionType: string;
  intelligenceId?: string;
  onClose: () => void;
};

const PRIORITY_OPTIONS: { value: TaskPriority; label: string; className: string }[] = [
  { value: "high",   label: "High",   className: "bg-[#FE9496]/10 text-[#FE9496] border-[#FE9496]/30" },
  { value: "medium", label: "Medium", className: "bg-amber-100 text-amber-700 border-amber-200" },
  { value: "low",    label: "Low",    className: "bg-gray-100 text-gray-600 border-gray-200" },
];

export default function DelegateDialog({ competitorId, competitorName, sectionType, intelligenceId, onClose }: Props) {
  const [assigneeId, setAssigneeId] = useState(MOCK_ORG_MEMBERS[1].id);
  const [title, setTitle] = useState(`Review ${sectionType} intelligence — ${competitorName}`);
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim() || !assigneeId) return;
    setSubmitting(true);

    const assignee = MOCK_ORG_MEMBERS.find(m => m.id === assigneeId)!;
    await collaborationService.createTask({
      competitorId,
      competitorName,
      sectionType,
      intelligenceId,
      assignedToId: assigneeId,
      assignedToName: assignee.name,
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      dueDate: dueDate || undefined,
    });

    setSubmitting(false);
    setSubmitted(true);
    setTimeout(onClose, 1400);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-md flex flex-col max-h-[90vh] overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          <div className="px-6 pt-6 pb-4 border-b border-gray-100 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[17px] font-extrabold text-gray-900 tracking-tight">Delegate Task</h2>
              <p className="text-[12px] font-medium text-gray-500 mt-0.5 capitalize">
                {sectionType} · {competitorName}
              </p>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          {submitted ? (
            <div className="flex flex-col items-center justify-center py-10 gap-3">
              <div className="w-12 h-12 rounded-full bg-[#1BCFB4]/10 flex items-center justify-center">
                <UserCheck className="w-6 h-6 text-[#1BCFB4]" />
              </div>
              <p className="text-[14px] font-extrabold text-gray-900">Task delegated!</p>
            </div>
          ) : (
            <div className="px-6 py-5 space-y-4 overflow-y-auto flex-1">
              {/* Assignee */}
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-2">Assign To</label>
                <div className="grid grid-cols-1 gap-2 max-h-52 overflow-y-auto pr-1">
                  {MOCK_ORG_MEMBERS.filter(m => m.id !== CURRENT_MOCK_USER.id).map(m => (
                    <button
                      key={m.id}
                      onClick={() => setAssigneeId(m.id)}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-colors",
                        assigneeId === m.id
                          ? "border-[#A05AFF]/40 bg-[#A05AFF]/5"
                          : "border-gray-200 hover:bg-gray-50"
                      )}
                    >
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[11px] font-black shrink-0"
                        style={{ background: `linear-gradient(135deg, ${m.avatarGradient[0]}, ${m.avatarGradient[1]})` }}>
                        {m.initials}
                      </div>
                      <div>
                        <div className="text-[13px] font-bold text-gray-900">{m.name}</div>
                        <div className="text-[11px] font-medium text-gray-400">{m.role}</div>
                      </div>
                      {assigneeId === m.id && <div className="ml-auto w-4 h-4 rounded-full bg-[#A05AFF] flex items-center justify-center"><div className="w-2 h-2 rounded-full bg-white" /></div>}
                    </button>
                  ))}
                </div>
              </div>

              {/* Task title */}
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1">Task Title</label>
                <input value={title} onChange={e => setTitle(e.target.value)} className="w-full text-[13px] font-medium bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 text-gray-900" />
              </div>

              {/* Description */}
              <div>
                <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1">Description (optional)</label>
                <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className="w-full text-[13px] font-medium bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 text-gray-900 resize-none" />
              </div>

              {/* Priority + Due date */}
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1">Priority</label>
                  <div className="flex gap-2">
                    {PRIORITY_OPTIONS.map(opt => (
                      <button key={opt.value} onClick={() => setPriority(opt.value)}
                        className={cn("flex-1 py-1.5 text-[11px] font-black rounded-lg border transition-all", priority === opt.value ? opt.className : "border-gray-200 text-gray-400 hover:bg-gray-50")}>
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="w-36">
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-1">Due Date</label>
                  <div className="relative">
                    <CalendarDays className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                    <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="w-full pl-8 text-[12px] font-medium bg-gray-50 border border-gray-200 rounded-xl py-2 focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 text-gray-700" />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <button onClick={onClose} className="flex-1 py-2.5 text-[13px] font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors">Cancel</button>
                <button
                  onClick={handleSubmit}
                  disabled={submitting || !title.trim()}
                  className={cn("flex-1 py-2.5 text-[13px] font-bold rounded-xl transition-all", title.trim() ? "bg-[#A05AFF] text-white hover:bg-[#A05AFF]/90 shadow-sm" : "bg-gray-100 text-gray-400 cursor-not-allowed")}
                >
                  {submitting ? "Delegating…" : "Delegate Task"}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
