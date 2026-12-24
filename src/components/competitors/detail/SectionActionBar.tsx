"use client";
import { Download, ArrowRightCircle, MessageSquare, MessageCircle } from "lucide-react";
type Props = { onExport?: () => void; onDelegate: () => void; onChat: () => void; onComments: () => void; commentCount?: number };
export default function SectionActionBar({ onExport, onDelegate, onChat, onComments, commentCount }: Props) {
  const actions = [{icon: Download, label:"Export", run:onExport},{icon:ArrowRightCircle,label:"Delegate",run:onDelegate},{icon:MessageSquare,label:"Chat",run:onChat},{icon:MessageCircle,label:commentCount ? "Comments ("+commentCount+")" : "Comments",run:onComments}];
  return <div className="flex flex-wrap items-center gap-1.5">{actions.filter(a=>a.run).map(({icon:Icon,label,run})=><button key={label} aria-label={label} title={label} onClick={run} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:border-brand-primary hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-brand-primary"><Icon size={15}/><span>{label}</span></button>)}</div>;
}
