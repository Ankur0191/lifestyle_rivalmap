import {ArrowLeft,ArrowUpRight,ChevronDown,Building2,ArrowRight} from "lucide-react";
import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerSupabaseClient, SUPABASE_CONFIGURED } from "@/lib/supabase/server";
import { getTenantContext } from "@/lib/tenant/getTenantContext";
import { recurringProviders } from "@/lib/intelligence/recurrence";

export default async function Discovery(){
  if(!SUPABASE_CONFIGURED) return <p>Connect a workspace to discover providers.</p>;
  const {tenant,serverUser}=await getTenantContext();
  if(!tenant||serverUser?.member?.organizationId!==tenant.id)return <p>Workspace access required.</p>;
  const db:SupabaseClient=await createServerSupabaseClient();
  const [companies,sources,history,news,relationships]=await Promise.all([
    db.from("competitors").select("name").eq("organization_id",tenant.id),
    db.from("rm_monitors").select("id,label,url").eq("organization_id",tenant.id).eq("enabled",true),
    db.from("rm_monitor_versions").select("monitor_id,findings").eq("organization_id",tenant.id).order("observed_at",{ascending:false}).limit(900),
    db.from("intelligence_items").select("title,summary,source_url").eq("organization_id",tenant.id).in("verification_status",["verified","reported","corroborated"]).order("detected_at",{ascending:false}).limit(750),
    db.from("relationship_evidence").select("page_title,supporting_text,source_url").eq("organization_id",tenant.id).order("observed_at",{ascending:false}).limit(1000)
  ]);
  if(companies.error)return <p>Cannot check the saved company list.</p>;
  const docs:{label:string;url:string;text:string}[]=[];
  for(const s of sources.data??[]){
    const v=history.data?.find(h=>h.monitor_id===s.id);
    if(v)docs.push({label:s.label,url:s.url,text:v.findings.map((f:{quote:string})=>f.quote).join(" ")});
  }
  for(const n of news.data??[])docs.push({label:n.title,url:n.source_url,text:n.title+" "+(n.summary??"")});
  for(const r of relationships.data??[])if(r.supporting_text)docs.push({label:r.page_title||"Relationship evidence",url:r.source_url,text:r.supporting_text});
  const leads=recurringProviders(docs,companies.data.map(c=>c.name));
  return <div className="mx-auto max-w-6xl space-y-5 p-4 text-foreground sm:p-6 xl:p-8">
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm font-bold text-brand-primary">
      <Link className="inline-flex items-center gap-2 hover:underline" href="/opportunities"><ArrowLeft size={16}/> Opportunities</Link>
      <Link className="inline-flex items-center gap-2 hover:underline" href="/competitors">Company intelligence <ArrowRight size={16}/></Link>
    </div>
    <header>
      <h1 className="text-[28px] font-extrabold leading-tight tracking-tight sm:text-[32px]">Potential competitors</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--text-secondary)]">These providers appeared on at least two websites. Check who delivers each benefit before treating a provider as a competitor. Related banks may publish the same terms.</p>
    </header>
    {[sources,history,news,relationships].some(r=>r.error)&&<p role="alert" className="rounded-xl border border-border bg-surface p-4 text-sm">Some sources could not be loaded. Coverage is incomplete.</p>}
    {!leads.length&&<p className="rounded-2xl border border-border bg-surface p-6">No additional providers matched the evidence threshold.</p>}
    {leads.map(item=><section key={item.name} className="overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_3px_12px_rgba(18,42,69,0.035)]">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-[var(--accent-soft)] p-3 text-brand-primary"><Building2 size={21}/></span>
          <div><h2 className="text-xl font-extrabold tracking-tight">{item.name}</h2>
          <p className="text-sm text-[var(--text-secondary)]">{item.sources.length} websites · {item.families} {item.families===1?"group":"groups"}</p></div>
        </div>
        <span className="rounded-lg bg-surface-muted px-3 py-1.5 text-sm font-bold">{item.families===1?"Related issuers only":item.direct?"Concierge mentioned":"Related benefits"}</span>
      </div>
      <p className="px-5 pb-5 text-sm leading-6 sm:px-6"><strong>Next step · </strong>{item.families===1?"Look for evidence from a bank outside this group.":item.direct?"Compare the services and markets covered with Aspire’s offering.":"Check whether this provider competes with Aspire or could deliver a benefit for Aspire."}</p>
      <details className="border-t border-border">
        <summary className="flex cursor-pointer list-none items-center justify-between bg-[var(--accent-soft)] px-5 py-3 text-sm font-bold text-brand-primary sm:px-6">
          <span>Review sources · {item.sources.map((s:{host:string})=>s.host).join(" / ")}</span><ChevronDown size={17} className="shrink-0"/>
        </summary>
        <div className="divide-y divide-border px-5 sm:px-6">
        {item.sources.map((s:{url:string;label:string;host:string;excerpt:string;family:string})=><div key={s.host} className="space-y-2 py-4 text-sm">
          <h3 className="break-words font-bold">{s.label}</h3>
          <blockquote className="break-words border-l-2 border-brand-primary pl-3 leading-relaxed text-[var(--text-secondary)]">{s.excerpt}</blockquote>
          <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-brand-primary hover:underline">{s.host} <ArrowUpRight size={15}/></a>
        </div>)}
        </div>
      </details>
    </section>)}
  </div>;
}
