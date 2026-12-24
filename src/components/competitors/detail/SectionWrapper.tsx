import SectionActionBar from "./SectionActionBar";

type Props = {
  id: string; label: string; badge?: number; children: React.ReactNode;
  onDelegate: () => void; onChat: () => void; onComments: (itemId?: string) => void; onExport?: () => void;
};
export default function SectionWrapper({ id, label, badge, children, onDelegate, onChat, onComments, onExport }: Props) {
  return <section id={id} aria-labelledby={id+"-heading"} className="min-w-0 scroll-mt-40 2xl:scroll-mt-4">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
      <div className="flex min-w-0 items-center gap-2"><h2 id={id+"-heading"} className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">{label}</h2>{badge !== undefined && <span className="rounded-md bg-surface-muted px-2 py-1 text-xs font-semibold text-slate-600">{badge}</span>}</div>
      <SectionActionBar onExport={onExport} onDelegate={onDelegate} onChat={onChat} onComments={()=>onComments()}/>
    </div>
    <div className="min-w-0">{children}</div>
  </section>;
}
