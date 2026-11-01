import { cn } from "@/lib/utils";
import SectionActionBar from "./SectionActionBar";

type Props = {
  id: string;
  label: string;
  badge?: number;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  onDelegate: () => void;
  onChat: () => void;
  onComments: (itemId?: string) => void;
  onExport: () => void;
  competitorId: string;
  sectionType: string;
};

/**
 * Wraps a section with: scroll-spy anchor, collapsible header, and action bar.
 * The outer <section> is the IntersectionObserver target.
 * The inner collapse is handled via CSS max-height transition.
 */
export default function SectionWrapper({
  id, label, badge, isOpen, onToggle, children,
  onDelegate, onChat, onComments, onExport,
}: Props) {
  return (
    <section id={id} className="scroll-mt-24">
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 cursor-pointer hover:bg-gray-50/50 transition-colors"
          onClick={onToggle}
        >
          <div className="flex items-center gap-3">
            <span className="text-[13px] font-extrabold text-gray-900 tracking-tight">{label}</span>
            {badge !== undefined && (
              <span className="text-[10px] font-black text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                {badge}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Action bar — stopPropagation inside SectionActionBar */}
            <SectionActionBar
              onExport={onExport}
              onDelegate={onDelegate}
              onChat={onChat}
              onComments={() => onComments(undefined)}
            />
            <svg
              className={cn("w-4 h-4 text-gray-400 transition-transform duration-200 shrink-0", !isOpen && "-rotate-90")}
              fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>

        {/* Collapsible content */}
        <div className={cn("transition-all duration-200", isOpen ? "block" : "hidden")}>
          <div className="p-5">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}
