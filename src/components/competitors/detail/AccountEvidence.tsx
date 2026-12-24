import {createServerSupabaseClient} from "@/lib/supabase/server";
import type {SupabaseClient} from "@supabase/supabase-js";
import Link from "next/link";
import markets from "../../../../supabase/functions/aspire-monitor/markets.json";

export default async function AccountEvidence({companyId,org}:{companyId:string;org:string}){
  const db:SupabaseClient=await createServerSupabaseClient();
  const [sources,feedback,jobs,finance,posts,mentions]=await Promise.all([
    db.from("rm_monitors").select("id,checked_at,url,channel,label,failure").eq("enabled",true).eq("organization_id",org).eq("competitor_id",companyId).order("channel"),
    db.from("rm_account_feedback").select("*").eq("organization_id",org).eq("competitor_id",companyId).maybeSingle(),
    db.from("career_jobs").select("id",{head:true,count:"exact"}).eq("company_id",companyId).eq("organization_id",org).eq("is_active",true),
    db.from("financial_facts").select("id",{head:true,count:"exact"}).eq("competitor_id",companyId).eq("organization_id",org),
    db.from("social_posts").select("id",{head:true,count:"exact"}).eq("competitor_id",companyId).eq("organization_id",org),
    db.from("rm_account_mentions").select("title,source_url,source_published_at").eq("organization_id",org).eq("competitor_id",companyId).order("source_published_at",{ascending:false,nullsFirst:false}).limit(6),
  ]);
  const rows=sources.data??[];
  const versions=rows.length?await db.from("rm_monitor_versions").select("monitor_id,observed_at,findings,advice,baseline").eq("organization_id",org).in("monitor_id",rows.map(r=>r.id)).order("observed_at",{ascending:false}).limit(100):null;
  const metrics=[["Active jobs",jobs.count],["Financial facts",finance.count],["Social records",posts.count],["Recent replies",feedback.error?null:feedback.data?.total??0]];
  return <section className="mb-4 space-y-4 rounded-2xl border border-border bg-surface p-5">
    <div className="flex flex-wrap justify-between gap-2"><h2 className="text-lg font-extrabold">Account evidence</h2><Link className="text-sm font-bold text-brand-primary" href="/discovery">Potential competitors ↗</Link></div>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{metrics.map(([label,value])=><div className="rounded-xl bg-[var(--background)] p-3" key={label}><div className="text-xs font-bold">{label}</div><div className="text-xl font-extrabold">{value??"—"}</div></div>)}</div>
    <p className="text-xs text-[var(--text-secondary)]">Counts reflect accessible records. A zero can mean coverage is missing. Page excerpts are observations, not verified events.</p>
    {feedback.data && <p className="text-sm">Public replies · 90 days · English keyword signals · {feedback.data.positive} positive · {feedback.data.negative} negative · {feedback.data.unclear} unclear. Replies may concern unrelated services.</p>}
    {(sources.error||versions?.error||mentions.error)&&<p className="text-sm">Some account evidence could not be loaded.</p>}
    {rows.map(r=>{
      const latest=versions?.data?.find(v=>v.monitor_id===r.id);
      const programme=markets.find(p=>p.url===r.url);
      return <details key={r.id} className="border-t border-border pt-3 text-sm">
        <summary className="cursor-pointer font-semibold">{r.channel} · {programme?r.label:r.url.split("/")[2]} · {r.failure?"Refresh unavailable":r.checked_at?"Checked "+r.checked_at.slice(0,10):"Awaiting first scan"}</summary>
        <a className="my-2 inline-block font-bold text-brand-primary underline" href={r.url} target="_blank" rel="noreferrer">Official source ↗</a>
        {programme?.disclosure&&<p className="font-semibold">{programme.disclosure}</p>}
        {latest && <p className="my-2">{latest.baseline?"Baseline":"Updated evidence"} · {latest.observed_at.slice(0,10)}</p>}
        {latest?.findings.map((f:{quote:string},i:number)=><p className="mb-2 break-words border-l-2 border-indigo-400 pl-3" key={i}>{f.quote}</p>)}
        {latest?.advice&&<p>AI suggestion · {latest.advice}</p>}
      </details>;
    })}
    {!!mentions.data?.length&&<details><summary className="cursor-pointer text-sm font-bold">Mentions in other companies’ news</summary>
      {mentions.data.map((m,i)=><a key={i} href={m.source_url} target="_blank" rel="noreferrer" className="mt-2 block text-sm underline">{m.title}</a>)}</details>}
  </section>;
}
