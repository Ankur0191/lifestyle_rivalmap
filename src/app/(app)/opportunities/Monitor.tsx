import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";

type Finding = { name: string|null; quote: string; page: number; roleCue: boolean };
type Version = { monitor_id:string; observed_at:string; baseline:boolean; pdf:boolean;
  delta:{added:string[];removed:string[]}; findings:Finding[]; advice:string|null; ai_failed:boolean };
type MonitorRow = {id:string;label:string;url:string;failure:string|null;checked_at:string|null};
type Feedback = {topic:string;positive:number;negative:number;unclear:number;total:number};
const date = (s:string) => new Date(s).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short",timeZone:"UTC"})+" UTC";
const actions:Record<string,string> = {
  Support:"Review handoff delays and time to first reply.",
  Dining:"Check reservation success and alternatives offered.",
  Airport:"Check lounge eligibility and denied entry reasons.",
  Concierge:"Review response times and request fulfilment.",
};

export default async function Monitor({organizationId}:{organizationId:string}) {
  // Keep the session-bound client. Postgres applies the caller's original read policies.
  const db:SupabaseClient = await createServerSupabaseClient();
  const [sources,history,feedback]=await Promise.all([
    db.from("rm_monitors").select("id,label,url,failure,checked_at").eq("organization_id",organizationId).eq("enabled",true).order("label").returns<MonitorRow[]>(),
    db.from("rm_monitor_versions").select("monitor_id,observed_at,baseline,pdf,delta,findings,advice,ai_failed").eq("organization_id",organizationId).order("observed_at",{ascending:false}).limit(180).returns<Version[]>(),
    db.from("rm_service_feedback").select("*").eq("organization_id",organizationId).order("total",{ascending:false}).returns<Feedback[]>(),
  ]);
  const monitors=sources.data??[];
  const versions=history.data??[];
  const alerts=versions.filter(v=>!v.baseline && (v.delta.added.length||v.delta.removed.length));
  const count=monitors.filter(m=>m.checked_at && !m.failure).length;
  const errors=monitors.filter(m=>m.failure).length;
  return <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
    <section className="min-w-0 rounded-2xl border border-border bg-surface p-5">
      <h2 className="text-lg font-extrabold">Card benefits & providers</h2>
      {sources.error || history.error ? <p role="alert">Source history unavailable.</p> : <>
        <p className="my-2 text-sm text-[var(--text-secondary)]">{count} checked · {monitors.length-count-errors} pending · {errors} need attention</p>
        <p className="mb-4 text-xs leading-5">Recent clause history · {alerts.length} changes in named providers. Mentions alone cannot confirm a deal or a supplier switch.</p>
        <div className="max-h-96 divide-y divide-[var(--border)] overflow-y-auto">
        {monitors.map(m=>{
          const records=versions.filter(v=>v.monitor_id===m.id);
          const latest=records[0];
          return <details key={m.id} className="py-3 text-sm">
            <summary className="cursor-pointer font-bold">{m.label}
              <span className="mt-1 block text-xs font-medium text-[var(--text-secondary)]">
                {m.failure ? "Check failed · "+m.failure : !m.checked_at ? "Awaiting scan" : latest?.findings.length ? latest.findings.length+" relevant excerpts" : "No recent excerpts"}
              </span></summary>
            <a className="my-2 block font-semibold text-brand-primary underline" href={m.url} target="_blank" rel="noreferrer">Open source ↗</a>
            {m.checked_at && <p>Last check · {date(m.checked_at)}</p>}
            {records.map(v=><details key={v.observed_at} className="my-2 rounded-xl bg-[var(--background)] p-3">
              <summary className="cursor-pointer">{v.baseline?"Baseline":"Clause update"} · {date(v.observed_at)}</summary>
              {!v.baseline && <p className="my-2">New mentions · {v.delta.added.join(", ")||"None"}<br/>No longer detected · {v.delta.removed.join(", ")||"None"}</p>}
              {v.findings.map((f,i)=><blockquote key={i} className="my-3 break-words border-l-2 border-indigo-300 pl-3">
                <strong>{f.name||"Benefit mention"}{f.roleCue?" · Role wording nearby":""}{v.pdf?" · Page "+f.page:""}</strong>
                <p className="mt-1">{f.quote}</p></blockquote>)}
              {v.advice && <p>AI suggestion · {v.advice}</p>}
              {v.ai_failed && <p>AI suggestion unavailable.</p>}
            </details>)}
          </details>;
        })}
        </div>
      </>}
    </section>
    <section className="min-w-0 rounded-2xl border border-border bg-surface p-5">
      <h2 className="text-lg font-extrabold">Service feedback</h2>
      <p className="mb-4 mt-2 text-xs leading-5 text-[var(--text-secondary)]">Public replies · 90 days · English keyword matches. Replies may cover several topics. These counts do not establish customer status or responsibility.</p>
      {feedback.error ? <p role="alert">Feedback unavailable.</p> : !feedback.data?.length ? <p>No matching replies.</p> :
        feedback.data.map(f=><div key={f.topic} className="mb-4">
          <div className="flex justify-between text-sm font-bold"><span>{f.topic}</span><span>{f.total}</span></div>
          <div aria-hidden className="my-2 flex h-2 overflow-hidden rounded-full bg-slate-200">
            <div className="bg-rose-500" style={{width:100*f.negative/f.total+"%"}}/>
            <div className="bg-emerald-500" style={{width:100*f.positive/f.total+"%"}}/>
          </div>
          <p className="text-xs">{f.negative} negative · {f.positive} positive · {f.unclear} unclear</p>
          {f.negative>0 && <p className="mt-1 text-sm font-semibold">{actions[f.topic]}</p>}
        </div>)}
    </section>
  </div>;
}
