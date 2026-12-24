import Link from "next/link";
import {redirect} from "next/navigation";
import {ArrowRight,ArrowUpRight,ChartNoAxesCombined,ChevronRight,Compass,Newspaper} from "lucide-react";
import type {SupabaseClient} from "@supabase/supabase-js";
import {getTenantContext} from "@/lib/tenant/getTenantContext";
import {createServerSupabaseClient,SUPABASE_CONFIGURED} from "@/lib/supabase/server";
import markets from "../../../supabase/functions/aspire-monitor/markets.json";

type Programme = {url:string;checked_at:string|null;failure:string|null};
type Story = {title:string;source_url:string|null;source_published_at:string|null;detected_at:string};
const link="inline-flex items-center gap-1.5 text-sm font-bold text-brand-primary hover:underline";
const panel="overflow-hidden rounded-2xl border border-border bg-surface";
const title="text-xl font-extrabold tracking-tight";
const marketLink=(market:string,bank?:string)=>'/opportunities?'+new URLSearchParams({market,...(bank?{bank}:{})});

async function load(){
  if(!SUPABASE_CONFIGURED)return {rows:markets.map(m=>({url:m.url,checked_at:null,failure:null})),news:[] as Story[],issue:false,newsIssue:false};
  const {tenant,serverUser}=await getTenantContext();
  if(!tenant||serverUser?.member?.organizationId!==tenant.id)redirect('/login');
  if(tenant.id!=='a16128cf-ec00-41b6-a3cb-d6c1600ea356')redirect('/analytics');
  const db:SupabaseClient=await createServerSupabaseClient();
  const [sources,stories]=await Promise.all([
    db.from('rm_monitors').select('url,checked_at,failure').eq('organization_id',tenant.id).eq('enabled',true).eq('channel','Programme').returns<Programme[]>(),
    db.from('intelligence_items').select('title,source_url,source_published_at,detected_at').eq('organization_id',tenant.id)
      .in('verification_status',['verified','reported','corroborated']).order('detected_at',{ascending:false}).limit(12).returns<Story[]>()
  ]);
  const seen=new Set<string>();
  const news=(stories.data??[]).filter(s=>{
    const key=s.title?.trim().toLowerCase();
    if(!key||seen.has(key))return false;
    seen.add(key);return true;
  }).slice(0,4);
  return {rows:sources.data??[],news,issue:!!sources.error,newsIssue:!!stories.error};
}

export default async function Overview({searchParams}:{searchParams:Promise<{search?:string}>}){
  const {search}=await searchParams;
  if(search)redirect('/analytics?search='+encodeURIComponent(search));
  const {rows,news,issue,newsIssue}=await load();
  const pages=new Map(rows.map(r=>[r.url,r]));
  const list=markets.filter(m=>pages.has(m.url));
  const regions=Array.from(new Set(list.map(m=>m.market)));
  const known=list.filter(m=>m.disclosure);
  const ok=(m:typeof list[number])=>pages.get(m.url)?.checked_at&&!pages.get(m.url)?.failure;
  const checked=rows.some(r=>r.checked_at);
  const last=rows.map(r=>r.checked_at||'').sort().at(-1);
  return <div className="rm-view">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="rm-title">Market overview</h1>
        <p className="rm-note">{last?'Last programme check · '+new Date(last).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'})+' IST':SUPABASE_CONFIGURED?'Programme monitoring':'Preview · Programme catalogue'}</p>
      </div>
      <Link href="/analytics" prefetch={false} className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-bold hover:border-brand-primary"><ChartNoAxesCombined size={17}/> Open analytics</Link>
    </header>
    {issue||!list.length?<div role="alert" className={panel+" p-5"}>Programme data is unavailable. <Link className={link} href="/opportunities">Open opportunities</Link></div>:
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(315px,1fr)]">
      <div className="space-y-5">
        <section className={panel}>
          <div className="rm-feature">
            <svg aria-hidden="true" viewBox="0 0 240 240" className="absolute -right-9 -top-8 w-56 opacity-25 sm:opacity-70" fill="none" stroke="#77c4ff" strokeWidth=".8">
              <g transform="rotate(-26 120 120)">{[102,78,44,12].map(r=><ellipse key={r} cx="120" cy="120" rx={r} ry="102" opacity=".52"/>)}
              {[-74,-40,0,40,74].map(y=><ellipse key={y} cx="120" cy={120+y} rx={Math.sqrt(10404-y*y)} ry="15" opacity=".45"/>)}</g>
              <path d="M18 138Q48 48 123 87T220 104M33 185Q70 98 180 58" stroke="#9ff4ed" strokeWidth="2"/>
              {[[18,138],[123,87],[180,58],[33,185]].map(([x,y])=><circle key={x} cx={x} cy={y} r="4" fill="#9ff4ed"/>)}
            </svg>
            <div className="relative sm:pr-36">
              <p className="mb-2 text-xs font-bold uppercase tracking-[.15em] text-teal-200">Business development</p>
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-[27px]">{list.length} programmes in {regions.length} markets</h2>
              <p className="mt-1 text-sm leading-6 text-blue-100">Review card benefits and identify who provides them.</p>
              <Link className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#edf6ff] px-4 py-2.5 text-sm font-extrabold text-[#143966]" href="/opportunities">Explore opportunities <ArrowRight size={16}/></Link>
            </div>
          </div>
          <div className="px-5 pt-5 sm:px-6"><h2 className={title}>Named service providers</h2><p className="rm-note">Published relationships to review before outreach.</p></div>
          <div className="divide-y divide-border px-5 sm:px-6">
          {known.map(m=><Link key={m.url} href={marketLink(m.market,m.bank)} prefetch={false} className="group flex items-center gap-3 py-4">
            <div className="flex-1"><h3 className="font-extrabold group-hover:text-brand-primary">{m.bank} <span className="ml-1 text-sm font-semibold text-[var(--text-secondary)]">· {m.market}</span></h3>
            <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">{m.disclosure}</p></div>
            <ChevronRight size={18} className="text-brand-primary"/>
          </Link>)}
          {!known.length&&<p className="py-5 text-sm">No named providers in the current catalogue.</p>}
          </div>
        </section>
        <Link prefetch={false} href="/discovery" className={panel+" flex items-center gap-4 p-5 hover:border-brand-primary"}>
          <span className="rounded-xl bg-[var(--accent-soft)] p-3 text-brand-primary"><Compass size={23}/></span>
          <div className="flex-1"><h2 className="font-extrabold">Potential competitors</h2><p className="rm-note">Investigate providers mentioned across multiple sources.</p></div><ArrowRight size={18}/>
        </Link>
      </div>
      <div className="space-y-5">
        <section className={panel+" p-5 sm:p-6"}>
          <h2 className={title}>Market coverage</h2>
          <p className="rm-note">{checked?list.filter(ok).length+' of '+list.length+' programme pages read successfully.':'Select a market to explore its programmes.'}</p>
          <div className="mt-3">{regions.map(r=>{
            const group=list.filter(m=>m.market===r), count=group.filter(ok).length;
            return <Link key={r} href={marketLink(r)} prefetch={false} className="group flex items-center gap-3 py-2.5 text-sm font-bold hover:text-brand-primary">
              <span className="w-24">{r}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface-muted)]"><span className="block h-full rounded-full bg-[#13877d]" style={{width:100*count/group.length+'%'}}/></span>
              <span className="w-11 text-right tabular-nums">{checked?count+'/':''}{group.length}</span><ChevronRight size={14}/>
            </Link>
          })}</div>
        </section>
        <section className={panel+" px-5 py-5 sm:px-6"}>
          <div className="flex items-center justify-between gap-3"><h2 className={title}>Recent news</h2><Link prefetch={false} href="/news" className={link}>View all <ArrowRight size={15}/></Link></div>
          {!news.length&&<p className="rm-note py-3">{newsIssue?'News could not be loaded.':'No recent articles available.'}</p>}
          <div className="divide-y divide-border">{news.map(s=>{
            const external=/^https?:\/\//i.test(s.source_url||'');
            return <a key={s.title} href={external?s.source_url!:'/news'} target={external?'_blank':undefined} rel="noreferrer" className="block py-3 last:pb-0 hover:text-brand-primary">
              <span className="mb-1 flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]"><Newspaper size={13}/>{s.source_published_at?'Published':'Detected'} {new Date(s.source_published_at||s.detected_at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}{external&&<ArrowUpRight size={13}/>}</span>
              <span className="line-clamp-2 text-sm font-bold leading-5">{s.title}</span>
            </a>
          })}</div>
        </section>
      </div>
    </div>}
  </div>
}
