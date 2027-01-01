"use client";

import CompanyLogo from "@/components/ui/CompanyLogo";
import Link from "next/link";
import {useState} from "react";
import {ArrowUpRight, ChevronRight, Search, ArrowLeft, ArrowRight, FileText, Compass, Lightbulb, CircleCheck, ChevronDown, CircleAlert, X} from "lucide-react";

type Account = {
  slug?:string;market:string;bank:string;product:string;focus:string;url:string;disclosure?:string;
  checked:string|null; failed:boolean;
  versions:{observed_at:string;pdf:boolean;baseline:boolean;advice:string|null;
    findings:{name:string|null;quote:string;page:number}[]}[];
};
function date(value:string){
  return new Date(value).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
}
function action(a:Account){
  if(a.disclosure) return a.bank==="American Express" || a.bank==="Citi"
    ? "Compare this programme with other Platinum markets before proposing an extension."
    : "Benchmark dining access and response times against the published programme. Check for revised terms before outreach.";
  if(/concierge/i.test(a.focus)) return "Identify the operator in the current service terms. Compare local language support and fulfilment coverage.";
  if(/private|wealth|affluent|investor/i.test(a.focus)) return "Explore a dedicated lifestyle desk for wealth clients. Check which services relationship managers already provide.";
  if(/flight|travel|airport|airline|miles|hotel/i.test(a.focus)) return "Check whether members receive trip planning and disruption support alongside travel benefits.";
  return "Compare member access to dining and events. Check whether the programme includes personalised fulfilment.";
}
const muted="text-[var(--text-secondary)]";
const panel="min-w-0 rounded-2xl border border-border bg-surface shadow-[0_3px_12px_rgba(18,42,69,0.035)]";
const primary="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-primary px-4 py-2.5 text-sm font-bold text-white hover:brightness-110";

function ProgrammeDetail({account:a,historyError,back}:{account:Account;historyError:boolean;back:()=>void}){
  const latest=a.versions[0];
  const evidence=latest?.findings??[];
  return <article className={panel+" overflow-hidden"} aria-label="Programme details">
    <button onClick={back} className="flex items-center gap-2 p-4 text-sm font-bold text-brand-primary lg:hidden"><ArrowLeft size={16}/> All results</button>
    <div className="relative isolate overflow-hidden bg-[linear-gradient(112deg,#102844,#194878_68%,#116673)] p-5 text-white sm:p-6">
      <svg viewBox="0 0 220 170" fill="none" aria-hidden="true" className="pointer-events-none absolute -right-3 top-0 -z-10 h-full opacity-30 sm:opacity-60">
        {Array.from({length:18},(_,i)=><path key={i} d={`M${i*5} 190 Q${130+i*3} ${185-i*6} ${120+i*5} 90 T240 ${-5+i*4}`} stroke="#83dbda" strokeWidth=".85"/>)}
      </svg>
      <p className="text-sm font-semibold text-blue-100">{a.bank} · {a.market}</p>
      <h2 className="my-1.5 text-2xl font-extrabold leading-tight tracking-tight sm:text-[28px]">{a.product}</h2>
      <p className="text-sm text-blue-100">{a.focus}</p>
    </div>
    <div className="space-y-5 p-5 sm:p-6">
      <section>
        <h3 className="flex items-center gap-2 font-extrabold">{a.disclosure?<CircleCheck size={18} className="text-[#0a9282]"/>:<Search size={17}/>} {a.disclosure?"Provider named in terms":"Provider unconfirmed"}</h3>
        <p className={"mt-2 text-[15px] leading-6 "+muted}>{a.disclosure??"The reviewed material does not establish who delivers this service."}</p>
        {a.disclosure&&<p className={"mt-1 text-xs "+muted}>Reviewed 24 Dec 2026 · Contract duration unknown</p>}
      </section>
      <section className="rounded-xl bg-[var(--accent-soft)] p-4">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-brand-primary"><Lightbulb size={17}/> Suggested next step</h3>
        <p className="mt-1.5 text-sm leading-relaxed">{latest?.advice||action(a)}</p>
      </section>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <a className={primary} target="_blank" rel="noopener noreferrer" href={a.url}>Official source <ArrowUpRight size={16}/></a>
        {a.slug&&<Link prefetch={false} href={"/competitors/"+a.slug} className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-primary hover:underline">Company profile <ArrowRight size={16}/></Link>}
      </div>
      <section className="border-t border-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-extrabold"><FileText size={17}/> Source history</h3>
          <span className={"text-xs font-semibold "+muted}>{a.failed?"Refresh failed":a.checked?"Checked "+date(a.checked):"First check pending"}</span>
        </div>
        {a.failed&&<p className="mt-3 flex items-start gap-2 text-sm"><CircleAlert size={17} className="mt-0.5 shrink-0 text-amber-600"/>The latest check failed. Verify any earlier evidence before outreach.</p>}
        {historyError?<p role="alert" className="mt-3 text-sm">Source history unavailable.</p>:a.versions.map((v,index)=>
          <details key={v.observed_at} className="group mt-3 rounded-xl border border-border text-sm">
            <summary className="flex cursor-pointer list-none items-center gap-2 p-3 font-bold">
              <span className="flex-1">{index?"Earlier scan":"Latest scan"} · {date(v.observed_at)}</span>
              <span className={muted}>{v.findings.length} {v.findings.length===1?"excerpt":"excerpts"}</span><ChevronDown size={15} className="group-open:rotate-180"/>
            </summary>
            <div className="space-y-3 px-3 pb-4 leading-relaxed">
              <p className={muted}>{v.baseline?"Initial scan":"Updated scan"}{!v.findings.length?" · No matching excerpts.":""}</p>
              {v.findings.map((f,i)=><blockquote key={i} className="break-words border-l-2 border-brand-primary pl-3">{v.pdf?"Page "+f.page+" · ":""}{f.quote}</blockquote>)}
            </div>
          </details>)}
        {!historyError&&!evidence.length&&!latest&&<p className={"mt-2 text-sm "+muted}>No excerpts saved yet.</p>}
      </section>
    </div>
  </article>
}

export default function MarketDirectory({accounts,historyError}:{accounts:Account[];historyError:boolean}){
  const [market,setMarket]=useState("All");
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState("All programmes");
  const [selected,setSelected]=useState("");
  const [reading,setReading]=useState(false);
  const regions=Array.from(new Set(accounts.map(a=>a.market)));
  const matching=accounts.filter(a=>{
    if(filter==="Provider named"&&!a.disclosure)return false;
    if(filter==="Has excerpts"&&!a.versions[0]?.findings.length)return false;
    if(filter==="Refresh failed"&&!a.failed)return false;
    return [a.bank,a.product,a.focus,a.market,a.disclosure].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  });
  const visible=matching.filter(a=>market==="All"||market===a.market)
    .sort((a,b)=>Number(!!b.disclosure)-Number(!!a.disclosure)||a.bank.localeCompare(b.bank));
  const current=visible.find(a=>a.url===selected)??visible[0];
  const reset=()=>{setQuery("");setMarket("All");setFilter("All programmes");setSelected("")};
  function show(value:boolean){
    setReading(value);
    if(window.innerWidth<1024)requestAnimationFrame(()=>{
      const el=document.getElementById(value?"programme-reader":"programme-list");
      el?.focus({preventScroll:true});
      el?.scrollIntoView({block:"start"});
      if(!value){const row=el?.querySelector<HTMLButtonElement>("button[aria-pressed=true]");row?.focus({preventScroll:true});row?.scrollIntoView({block:"nearest"});}
    });
  }
  return <div className="mx-auto w-full max-w-[1440px] space-y-5 p-4 text-foreground sm:p-6 xl:p-8">
    <header className={(reading?"hidden lg:flex":"flex")+" flex-wrap items-center justify-between gap-3"}>
      <div><h1 className="text-[28px] font-extrabold leading-tight tracking-tight sm:text-[32px]">Opportunities</h1>
        <p className={"mt-1 text-sm "+muted}>{accounts.length} programmes · {regions.length} markets · {accounts.filter(a=>a.disclosure).length} with a named provider</p>
      </div>
      <Link prefetch={false} href="/discovery" className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-bold text-brand-primary hover:border-brand-primary"><Compass size={17}/> Potential competitors <ArrowRight size={15}/></Link>
    </header>
    <div className={(reading?"hidden lg:flex":"flex")+" flex-wrap items-center gap-3 border-b border-border pb-3"}>
      <nav aria-label="Markets" className="flex flex-wrap gap-1">
        {["All",...regions].map(r=><button key={r} aria-pressed={market===r} onClick={()=>{setMarket(r);setSelected("")}}
          className={"cursor-pointer rounded-lg px-3 py-2 text-sm font-bold "+(market===r?"bg-brand-primary text-white":"hover:bg-surface-muted")}>
          {r==="All"?"All markets":r} <span className="ml-1 text-xs opacity-80">{r==="All"?matching.length:matching.filter(a=>a.market===r).length}</span>
        </button>)}
      </nav>
    </div>
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(370px,0.9fr)_minmax(0,1.2fr)]">
      <section id="programme-list" tabIndex={-1} className={panel+" scroll-mt-4 outline-none "+(reading?"hidden lg:block":"")}>
        <div className="space-y-3 border-b border-border p-4">
          <label className="flex items-center gap-2 rounded-lg border border-border px-3 py-2.5 focus-within:border-brand-primary">
            <Search size={17} className={muted}/><input aria-label="Search programmes" type="search" placeholder="Search banks, cards or services" className="min-w-0 flex-1 bg-transparent text-sm outline-none" value={query} onChange={e=>setQuery(e.target.value)}/>
          </label>
          <div className="flex items-center justify-between gap-2 text-sm">
            <span aria-live="polite" className="font-bold">{visible.length} {visible.length===1?"result":"results"}</span>
            <select aria-label="Filter by evidence" className="cursor-pointer rounded-lg bg-surface-muted px-2 py-1.5 font-semibold" value={filter} onChange={e=>setFilter(e.target.value)}>
              {["All programmes","Provider named","Has excerpts","Refresh failed"].map(f=><option key={f}>{f}</option>)}
            </select>
          </div>
        </div>
        <div key={market+query+filter} className="divide-y divide-border overflow-y-auto rounded-b-2xl lg:max-h-[max(330px,calc(100dvh-380px))]">
          {visible.map(a=><button key={a.url} onClick={()=>{setSelected(a.url);show(true)}} aria-pressed={current.url===a.url}
            className={"flex w-full cursor-pointer items-center gap-2 border-l-[3px] border-b-border px-4 py-3.5 text-left focus-visible:outline-offset-[-3px] "+(a===current?"border-brand-primary bg-[var(--accent-soft)]":"border-transparent hover:bg-surface-muted")}>
            <CompanyLogo name={a.bank} domain={a.url} size={32} compact lookupOnly />
            <span className="min-w-0 flex-1"><span className="block font-extrabold">{a.bank}</span><span className={"mt-0.5 block text-sm "+muted}>{market==="All"?a.market+" · ":""}{a.product}</span></span>
            {a.disclosure&&<span className="inline-flex max-w-28 items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-800"><CircleCheck size={13}/> Provider named</span>}
            {a.failed&&<CircleAlert aria-label="Refresh failed" size={16} className="text-amber-600"/>}
            <ChevronRight aria-hidden="true" size={16} className={muted}/>
          </button>)}
        </div>
        {!current&&<div className="p-8 text-center text-sm">No matching programmes.<button onClick={reset} className="mx-auto mt-3 flex items-center gap-1 font-bold text-brand-primary"><X size={15}/> Reset filters</button></div>}
      </section>
      {current&&<div id="programme-reader" tabIndex={-1} className={"min-w-0 scroll-mt-4 outline-none "+(reading?"":"hidden lg:block")}>
        <ProgrammeDetail key={current.url} account={current} historyError={historyError} back={()=>show(false)}/>
        <p className={"mt-3 text-xs leading-5 "+muted}>A listing does not establish a client relationship, an open tender or product availability.</p>
      </div>}
    </div>
  </div>
}
