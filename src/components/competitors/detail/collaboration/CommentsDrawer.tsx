"use client";

import { useState, useEffect, useRef } from "react";
import { X, Check, MessageCircle, CornerDownRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { collaborationService } from "@/lib/collaboration/mockCollaborationService";
import { CURRENT_MOCK_USER } from "@/data/mockOrganizationMembers";
import type { Comment } from "@/lib/collaboration/CollaborationService";
import { cn } from "@/lib/utils";
import RivalMapLoader from "@/components/ui/RivalMapLoader";

type Props = {
  competitorId: string;
  competitorName: string;
  sectionType: string;
  itemId?: string;
  onClose: () => void;
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function Avatar({ initials }: { initials: string }) {
  return (
    <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[9px] font-black shrink-0 bg-gradient-to-br from-[#A05AFF] to-[#9E58FF]">
      {initials}
    </div>
  );
}

function CommentItem({
  comment,
  onResolve,
  onReply,
}: {
  comment: Comment;
  onResolve: () => void;
  onReply: (parentId: string) => void;
}) {
  return (
    <div className={cn("rounded-xl border p-3.5 space-y-2", comment.resolved ? "bg-gray-50 border-gray-100 opacity-60" : "bg-white border-gray-200")}>
      {/* Top row */}
      <div className="flex items-start gap-2">
        <Avatar initials={comment.authorInitials} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[12px] font-bold text-gray-800">{comment.authorName}</span>
            <span className="text-[10px] text-gray-400">{formatTime(comment.createdAt)}</span>
            {comment.resolved && (
              <span className="text-[9px] font-black text-[#1BCFB4] bg-[#1BCFB4]/10 px-1.5 py-0.5 rounded uppercase tracking-widest">Resolved</span>
            )}
          </div>
          <p className="text-[13px] font-medium text-gray-700 leading-relaxed">{comment.content}</p>
        </div>
      </div>

      {/* Actions */}
      {!comment.resolved && (
        <div className="flex items-center gap-3 pl-8">
          <button onClick={() => onReply(comment.id)} className="flex items-center gap-1 text-[11px] font-bold text-gray-400 hover:text-[#A05AFF] transition-colors">
            <CornerDownRight className="w-3 h-3" />
            Reply
          </button>
          <button onClick={onResolve} className="flex items-center gap-1 text-[11px] font-bold text-gray-400 hover:text-[#1BCFB4] transition-colors">
            <Check className="w-3 h-3" />
            Resolve
          </button>
        </div>
      )}

      {/* Replies */}
      {(comment.replies?.length ?? 0) > 0 && (
        <div className="pl-8 space-y-2 border-l-2 border-gray-100 ml-3">
          {comment.replies!.map(reply => (
            <div key={reply.id} className="flex items-start gap-2">
              <Avatar initials={reply.authorInitials} />
              <div>
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-[11px] font-bold text-gray-800">{reply.authorName}</span>
                  <span className="text-[10px] text-gray-400">{formatTime(reply.createdAt)}</span>
                </div>
                <p className="text-[12px] font-medium text-gray-700">{reply.content}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CommentsDrawer({ competitorId, competitorName, sectionType, itemId, onClose }: Props) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const loadComments = async () => {
    const all = await collaborationService.getComments(competitorId, sectionType, itemId);
    setComments(all);
    setLoading(false);
  };

  useEffect(() => { loadComments(); }, [competitorId, sectionType, itemId]);

  useEffect(() => {
    textareaRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleResolve = async (commentId: string) => {
    await collaborationService.resolveComment(commentId);
    await loadComments();
  };

  const handleSubmit = async () => {
    const content = draft.trim();
    if (!content) return;
    setDraft("");
    await collaborationService.addComment(competitorId, sectionType, {
      authorId: CURRENT_MOCK_USER.id,
      authorName: CURRENT_MOCK_USER.name,
      authorInitials: CURRENT_MOCK_USER.initials,
      content,
      parentId: replyingTo ?? undefined,
    }, itemId);
    setReplyingTo(null);
    await loadComments();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
  };

  const open = comments.filter(c => !c.resolved);
  const resolved = comments.filter(c => c.resolved);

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
          {/* Header */}
          <div className="px-5 py-4 border-b border-gray-200 flex items-start justify-between gap-3 shrink-0">
            <div>
              <p className="text-[15px] font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-[#A05AFF]" />
                Comments
              </p>
              <p className="text-[12px] font-semibold text-gray-400 capitalize mt-0.5">
                {sectionType}{itemId ? ` · item` : ""} · {competitorName}
              </p>
            </div>
            <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Comments list */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {loading && <div className="flex items-center justify-center gap-2 py-8 text-[12px] font-semibold text-slate-400"><RivalMapLoader variant="inline" title="Loading comments" /> Loading comments…</div>}
            {!loading && comments.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-10 h-10 bg-[#A05AFF]/10 rounded-full flex items-center justify-center mb-3">
                  <MessageCircle className="w-4 h-4 text-[#A05AFF]" />
                </div>
                <p className="text-[13px] font-bold text-gray-700 mb-1">No comments yet</p>
                <p className="text-[12px] text-gray-400">Add a comment about this intelligence item.</p>
              </div>
            )}

            {/* Open */}
            {open.length > 0 && open.map(c => (
              <CommentItem
                key={c.id}
                comment={c}
                onResolve={() => handleResolve(c.id)}
                onReply={(parentId) => { setReplyingTo(parentId); textareaRef.current?.focus(); }}
              />
            ))}

            {/* Resolved section */}
            {resolved.length > 0 && (
              <div>
                <div className="flex items-center gap-2 my-2">
                  <div className="h-px flex-1 bg-gray-100" />
                  <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest">Resolved ({resolved.length})</span>
                  <div className="h-px flex-1 bg-gray-100" />
                </div>
                {resolved.map(c => (
                  <CommentItem key={c.id} comment={c} onResolve={() => {}} onReply={() => {}} />
                ))}
              </div>
            )}
          </div>

          {/* Input */}
          <div className="px-4 py-4 border-t border-gray-200 shrink-0">
            {replyingTo && (
              <div className="flex items-center justify-between mb-2 px-2 py-1 bg-[#A05AFF]/5 rounded-lg">
                <span className="text-[11px] font-bold text-[#A05AFF]">Replying to comment…</span>
                <button onClick={() => setReplyingTo(null)} className="text-[#A05AFF] hover:text-[#A05AFF]/70 text-[16px]">&times;</button>
              </div>
            )}
            <div className="flex items-end gap-2">
              <textarea
                ref={textareaRef}
                value={draft}
                onChange={e => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                placeholder={replyingTo ? "Write a reply…" : "Add a comment…"}
                className="flex-1 text-[13px] font-medium bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-[#A05AFF]/30 text-gray-900 placeholder-gray-400 max-h-24 overflow-auto"
              />
              <button
                onClick={handleSubmit}
                disabled={!draft.trim()}
                className="w-9 h-9 rounded-xl bg-[#A05AFF] flex items-center justify-center text-white disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#A05AFF]/90 transition-colors shrink-0"
              >
                <MessageCircle className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
