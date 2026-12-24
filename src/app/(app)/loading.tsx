export default function Loading(){
  return <div role="status" className="rm-view">
    <span className="sr-only">Loading workspace</span>
    <div className="h-8 w-56 rounded-lg bg-[var(--surface-muted)]"/>
    <div className="grid gap-5 motion-safe:animate-pulse lg:grid-cols-[1.6fr_1fr]">
      {[1,2].map(i=><div key={i} className="rounded-2xl border border-border bg-surface p-6">
        <div className="mb-5 h-6 w-2/3 rounded bg-[var(--surface-muted)]"/>
        {[1,2,3,4].map(j=><div key={j} className="my-4 h-12 rounded-lg bg-[var(--surface-muted)]"/>)}
      </div>)}
    </div>
  </div>
}
