"use client";

import { Upload, ArrowRightCircle, MessageSquare, MessageCircle } from "lucide-react";

type Props = {
  onExport: () => void;
  onDelegate: () => void;
  onChat: () => void;
  onComments: () => void;
  commentCount?: number;
};

function ActionBtn({
  icon: Icon,
  label,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={e => { e.stopPropagation(); onClick(); }}
      className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold text-gray-400 hover:text-[#A05AFF] hover:bg-[#A05AFF]/5 transition-colors"
    >
      <Icon className="w-3.5 h-3.5" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

export default function SectionActionBar({ onExport, onDelegate, onChat, onComments, commentCount }: Props) {
  return (
    <div className="flex items-center gap-0.5" onClick={e => e.stopPropagation()}>
      <ActionBtn icon={Upload}           label="Export"   onClick={onExport} />
      <ActionBtn icon={ArrowRightCircle} label="Delegate" onClick={onDelegate} />
      <ActionBtn icon={MessageSquare}    label="Chat"     onClick={onChat} />
      <ActionBtn
        icon={MessageCircle}
        label={commentCount ? `Comments (${commentCount})` : "Comments"}
        onClick={onComments}
      />
    </div>
  );
}
