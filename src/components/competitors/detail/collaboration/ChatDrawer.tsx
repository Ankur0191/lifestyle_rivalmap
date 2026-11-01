"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { X, Send, AtSign } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { collaborationService } from "@/lib/collaboration/mockCollaborationService";
import { CURRENT_MOCK_USER, MOCK_ORG_MEMBERS, type OrgMember } from "@/data/mockOrganizationMembers";
import type { Message } from "@/lib/collaboration/CollaborationService";
import { cn } from "@/lib/utils";
import RivalMapLoader from "@/components/ui/RivalMapLoader";

type Props = {
  competitorId: string;
  competitorName: string;
  sectionType: string;
  onClose: () => void;
};

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function Avatar({ initials, gradient }: { initials: string; gradient?: [string, string] }) {
  const bg = gradient
    ? `linear-gradient(135deg, ${gradient[0]}, ${gradient[1]})`
    : "linear-gradient(135deg, #64748b, #94a3b8)";
  return (
    <div
      className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-black shrink-0"
      style={{ background: bg }}
    >
      {initials}
    </div>
  );
}

/** Parse "@mention" segments from a message string for rendering */
function renderMessageContent(content: string) {
  const parts = content.split(/(@\w[\w\s]*)/g);
  return parts.map((part, i) =>
    part.startsWith("@") ? (
      <span key={i} className="text-[#A05AFF] font-bold bg-[#A05AFF]/10 px-1 rounded">
        {part}
      </span>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// @mention Dropdown
// ─────────────────────────────────────────────────────────────────────────────

type MentionDropdownProps = {
  query: string;
  onSelect: (member: OrgMember) => void;
  anchorRef: React.RefObject<HTMLTextAreaElement | null>;
};

function MentionDropdown({ query, onSelect, anchorRef }: MentionDropdownProps) {
  const filtered = MOCK_ORG_MEMBERS.filter(
    m => m.name.toLowerCase().includes(query.toLowerCase()) && m.id !== CURRENT_MOCK_USER.id
  );

  if (filtered.length === 0) return null;

  return (
    <div className="absolute bottom-full left-0 mb-1 w-56 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden z-50">
      <div className="px-3 py-1.5 border-b border-gray-100 bg-gray-50">
        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Mention someone</span>
      </div>
      {filtered.map(m => (
        <button
          key={m.id}
          onMouseDown={e => { e.preventDefault(); onSelect(m); }}
          className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-[#A05AFF]/5 transition-colors text-left"
        >
          <div
            className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[9px] font-black shrink-0"
            style={{ background: `linear-gradient(135deg, ${m.avatarGradient[0]}, ${m.avatarGradient[1]})` }}
          >
            {m.initials}
          </div>
          <div>
            <div className="text-[12px] font-bold text-gray-900">{m.name}</div>
            <div className="text-[10px] font-medium text-gray-400">{m.role}</div>
          </div>
        </button>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main ChatDrawer
// ─────────────────────────────────────────────────────────────────────────────

export default function ChatDrawer({ competitorId, competitorName, sectionType, onClose }: Props) {
  const [messages, setMessages]   = useState<Message[]>([]);
  const [draft, setDraft]         = useState("");
  const [loading, setLoading]     = useState(true);

  // @mention state
  const [mentionQuery, setMentionQuery]       = useState<string | null>(null);
  const [mentionStart, setMentionStart]       = useState<number>(-1);
  const [highlightIndex, setHighlightIndex]   = useState(0);

  const bottomRef  = useRef<HTMLDivElement>(null);
  const inputRef   = useRef<HTMLTextAreaElement>(null);

  // ── Load messages ──────────────────────────────────────────────────────────
  useEffect(() => {
    collaborationService.getMessages(competitorId, sectionType).then(msgs => {
      setMessages(msgs);
      setLoading(false);
    });
  }, [competitorId, sectionType]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── Escape / focus ─────────────────────────────────────────────────────────
  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (mentionQuery !== null) { setMentionQuery(null); return; }
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, mentionQuery]);

  // ── Send message ───────────────────────────────────────────────────────────
  const handleSend = useCallback(async () => {
    const content = draft.trim();
    if (!content) return;
    setDraft("");
    setMentionQuery(null);

    const msg = await collaborationService.sendMessage(competitorId, sectionType, {
      authorId: CURRENT_MOCK_USER.id,
      authorName: CURRENT_MOCK_USER.name,
      authorInitials: CURRENT_MOCK_USER.initials,
      content,
    });
    setMessages(prev => [...prev, msg]);
  }, [draft, competitorId, sectionType]);

  // ── @mention: detect trigger and update query ──────────────────────────────
  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    const caret = e.target.selectionStart ?? val.length;
    setDraft(val);

    // Find the "@" immediately before the caret (no space between)
    const slice = val.slice(0, caret);
    const atIdx = slice.lastIndexOf("@");
    if (atIdx !== -1 && !slice.slice(atIdx).includes(" ")) {
      setMentionStart(atIdx);
      setMentionQuery(slice.slice(atIdx + 1));
      setHighlightIndex(0);
    } else {
      setMentionQuery(null);
    }
  };

  // ── @mention: select a member ──────────────────────────────────────────────
  const handleMentionSelect = (member: OrgMember) => {
    const before = draft.slice(0, mentionStart);
    const after  = draft.slice(mentionStart + (mentionQuery?.length ?? 0) + 1);
    const newDraft = `${before}@${member.name} ${after}`;
    setDraft(newDraft);
    setMentionQuery(null);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  // ── Filtered mention list ─────────────────────────────────────────────────
  const mentionFiltered = mentionQuery !== null
    ? MOCK_ORG_MEMBERS.filter(
        m => m.name.toLowerCase().includes(mentionQuery.toLowerCase()) &&
             m.id !== CURRENT_MOCK_USER.id
      )
    : [];

  // ── Keyboard nav for dropdown ──────────────────────────────────────────────
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionQuery !== null && mentionFiltered.length > 0) {
      if (e.key === "ArrowDown") { e.preventDefault(); setHighlightIndex(i => Math.min(i + 1, mentionFiltered.length - 1)); return; }
      if (e.key === "ArrowUp")   { e.preventDefault(); setHighlightIndex(i => Math.max(i - 1, 0)); return; }
      if (e.key === "Tab" || e.key === "Enter") {
        e.preventDefault();
        handleMentionSelect(mentionFiltered[highlightIndex]);
        return;
      }
    }
    if (e.key === "Enter" && !e.shiftKey && mentionQuery === null) {
      e.preventDefault();
      handleSend();
    }
  };

  const isOwn = (msg: Message) => msg.authorId === CURRENT_MOCK_USER.id;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/30 z-50 flex justify-end"
        onClick={onClose}
      >
        <motion.div
          initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
          transition={{ type: "tween", duration: 0.25, ease: "easeOut" }}
          className="relative w-full max-w-sm bg-white h-full flex flex-col shadow-2xl"
          onClick={e => e.stopPropagation()}
        >
          {/* ── Header ── */}
          <div className="px-5 py-4 border-b border-gray-200 flex items-start justify-between gap-3 shrink-0">
            <div>
              <p className="text-[15px] font-extrabold text-gray-900 tracking-tight">Section Chat</p>
              <p className="text-[12px] font-semibold text-gray-400 capitalize">
                {sectionType} · {competitorName}
              </p>
            </div>
            <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* ── Team pills ── */}
          <div className="px-4 py-2 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2 overflow-x-auto scrollbar-hide shrink-0">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest shrink-0">Team</span>
            {MOCK_ORG_MEMBERS.map(m => (
              <button
                key={m.id}
                onClick={() => {
                  const newDraft = draft + `@${m.name} `;
                  setDraft(newDraft);
                  setMentionQuery(null);
                  setTimeout(() => inputRef.current?.focus(), 0);
                }}
                title={`Mention ${m.name}`}
                className={cn(
                  "flex items-center gap-1.5 px-2 py-1 rounded-full text-[11px] font-bold shrink-0 transition-colors",
                  m.id === CURRENT_MOCK_USER.id
                    ? "bg-[#A05AFF] text-white"
                    : "bg-white border border-gray-200 text-gray-600 hover:border-[#A05AFF]/40 hover:text-[#A05AFF]"
                )}
              >
                <div
                  className="w-4 h-4 rounded-full flex items-center justify-center text-white text-[8px] font-black shrink-0"
                  style={{ background: `linear-gradient(135deg, ${m.avatarGradient[0]}, ${m.avatarGradient[1]})` }}
                >
                  {m.initials}
                </div>
                {m.id === CURRENT_MOCK_USER.id ? `${m.name} (you)` : m.name.split(" ")[0]}
              </button>
            ))}
          </div>

          {/* ── Messages ── */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {loading && <div className="flex items-center justify-center gap-2 py-8 text-[12px] font-semibold text-slate-400"><RivalMapLoader variant="inline" title="Loading messages" /> Loading conversation…</div>}
            {!loading && messages.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-10 h-10 bg-[#A05AFF]/10 rounded-full flex items-center justify-center mb-3">
                  <AtSign className="w-4 h-4 text-[#A05AFF]" />
                </div>
                <p className="text-[13px] font-bold text-gray-700 mb-1">Start the conversation</p>
                <p className="text-[12px] text-gray-400">Type <span className="font-bold text-[#A05AFF]">@name</span> to mention a teammate.</p>
              </div>
            )}
            {messages.map(msg => (
              <div key={msg.id} className={`flex items-start gap-2.5 ${isOwn(msg) ? "flex-row-reverse" : ""}`}>
                <Avatar
                  initials={msg.authorInitials}
                  gradient={isOwn(msg) ? CURRENT_MOCK_USER.avatarGradient : undefined}
                />
                <div className={`max-w-[78%] flex flex-col gap-0.5 ${isOwn(msg) ? "items-end" : "items-start"}`}>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-gray-400">{msg.authorName}</span>
                    <span className="text-[9px] text-gray-300">{formatTime(msg.createdAt)}</span>
                  </div>
                  <div className={cn(
                    "rounded-2xl px-3.5 py-2.5 text-[13px] font-medium leading-relaxed",
                    isOwn(msg) ? "bg-[#A05AFF] text-white rounded-tr-sm" : "bg-gray-100 text-gray-800 rounded-tl-sm"
                  )}>
                    {renderMessageContent(msg.content)}
                  </div>
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* ── Input + @mention dropdown ── */}
          <div className="px-4 py-4 border-t border-gray-200 shrink-0">
            <div className="relative flex items-end gap-2">

              {/* @mention dropdown */}
              {mentionQuery !== null && mentionFiltered.length > 0 && (
                <div className="absolute bottom-full left-0 mb-2 w-56 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden z-50">
                  <div className="px-3 py-1.5 border-b border-gray-100 bg-gray-50 flex items-center gap-1.5">
                    <AtSign className="w-3 h-3 text-[#A05AFF]" />
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Mention someone</span>
                  </div>
                  {mentionFiltered.map((m, idx) => (
                    <button
                      key={m.id}
                      onMouseDown={e => { e.preventDefault(); handleMentionSelect(m); }}
                      className={cn(
                        "w-full flex items-center gap-2.5 px-3 py-2 transition-colors text-left",
                        idx === highlightIndex ? "bg-[#A05AFF]/8" : "hover:bg-gray-50"
                      )}
                    >
                      <div
                        className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[9px] font-black shrink-0"
                        style={{ background: `linear-gradient(135deg, ${m.avatarGradient[0]}, ${m.avatarGradient[1]})` }}
                      >
                        {m.initials}
                      </div>
                      <div>
                        <div className="text-[12px] font-bold text-gray-900">{m.name}</div>
                        <div className="text-[10px] font-medium text-gray-400">{m.role}</div>
                      </div>
                    </button>
                  ))}
                  <div className="px-3 py-1.5 border-t border-gray-100 bg-gray-50/70">
                    <span className="text-[9px] font-bold text-gray-300 uppercase tracking-widest">↑↓ navigate · Tab/Enter to select · Esc to dismiss</span>
                  </div>
                </div>
              )}

              <textarea
                ref={inputRef}
                value={draft}
                onChange={handleInput}
                onKeyDown={handleKeyDown}
                rows={1}
                placeholder="Message… type @ to mention someone"
                className="flex-1 text-[13px] font-medium bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 text-gray-900 placeholder-gray-400 max-h-24 overflow-auto"
              />
              <button
                onClick={handleSend}
                disabled={!draft.trim()}
                className="w-9 h-9 rounded-xl bg-[#A05AFF] flex items-center justify-center text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#A05AFF]/90 transition-colors shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>

            {/* @mention hint when no dropdown is open */}
            {mentionQuery === null && (
              <p className="mt-1.5 text-[10px] font-bold text-gray-300 flex items-center gap-1">
                <AtSign className="w-3 h-3" />
                type @ to mention a teammate · Enter to send
              </p>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
