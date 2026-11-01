"use client";

import { useState, useRef, useEffect } from "react";
import { MoreHorizontal, ExternalLink, Star, StarOff, Trash2, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

type Props = {
  competitorName: string;
  competitorSlug: string;
  isFollowing: boolean;
  onFollow: () => void;
  onRemove: () => void;
  onEdit?: () => void;
};

export default function CompetitorRowActions({
  competitorName,
  competitorSlug,
  isFollowing,
  onFollow,
  onRemove,
  onEdit,
}: Props) {
  const [open, setOpen] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setConfirmRemove(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative" onClick={e => e.stopPropagation()}>
      <button
        onClick={() => setOpen(v => !v)}
        className="w-7 h-7 flex items-center justify-center rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
        aria-label="More actions"
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>

      <AnimatePresence>
        {open && !confirmRemove && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute right-0 top-8 z-50 w-44 bg-white border border-gray-200 rounded-xl shadow-xl py-1 overflow-hidden"
          >
            <a
              href={`/competitors/${competitorSlug}`}
              className="flex items-center gap-2.5 px-4 py-2.5 text-[13px] font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-gray-400" />
              Open Profile
            </a>
            {onEdit && (
              <button
                onClick={() => { onEdit(); setOpen(false); }}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[13px] font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <Pencil className="w-3.5 h-3.5 text-gray-400" />
                Edit
              </button>
            )}
            <button
              onClick={() => { onFollow(); setOpen(false); }}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[13px] font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              {isFollowing ? (
                <><StarOff className="w-3.5 h-3.5 text-gray-400" />Unfollow</>
              ) : (
                <><Star className="w-3.5 h-3.5 text-[#A05AFF]" />Follow</>
              )}
            </button>
            <div className="h-px bg-gray-100 my-1" />
            <button
              onClick={() => setConfirmRemove(true)}
              className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[13px] font-semibold text-red-500 hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove
            </button>
          </motion.div>
        )}

        {open && confirmRemove && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="absolute right-0 top-8 z-50 w-64 bg-white border border-gray-200 rounded-xl shadow-xl p-4"
          >
            <p className="text-[13px] font-extrabold text-gray-900 mb-1">Remove Competitor?</p>
            <p className="text-[12px] font-medium text-gray-500 mb-4 leading-relaxed">
              Remove <span className="font-bold text-gray-700">{competitorName}</span> from your tracked competitive set?
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => { setOpen(false); setConfirmRemove(false); }}
                className="flex-1 px-3 py-2 text-[12px] font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => { onRemove(); setOpen(false); setConfirmRemove(false); }}
                className="flex-1 px-3 py-2 text-[12px] font-bold text-white bg-red-500 hover:bg-red-600 rounded-lg transition-colors"
              >
                Remove
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
