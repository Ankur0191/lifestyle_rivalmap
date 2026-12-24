"use client";

import Link from "next/link";
import {useRef,useState} from "react";
import {ArrowUpRight, ChevronRight, Search} from "lucide-react";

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
  if(a.bank==="Citi"&&a.disclosure) return "Compare Prestige concierge benefits across markets and check whether Aspire could support additional card tiers.";
  if(a.disclosure) return a.bank==="American Express"
    ? "Compare this programme with other Platinum markets before proposing an extension."
    : "Benchmark dining access and response times against the published programme. Check for revised terms before outreach.";
  if(/concierge/i.test(a.focus)) return "Identify the operator in the current service terms. Compare local language support and fulfilment coverage.";
  if(/private|wealth|affluent|investor/i.test(a.focus)) return "Explore a dedicated lifestyle desk for wealth clients. Check which services relationship managers already provide.";
  if(/flight|travel|airport|airline|miles|hotel/i.test(a.focus)) return "Check whether members receive trip planning and disruption support alongside travel benefits.";
  return "Compare member access to dining and events. Check whether the programme includes personalised fulfilment.";
}
export default function MarketDirectory({accounts,historyError,initialMarket,initialBank}:{accounts:Account[];historyError:boolean;initialMarket?:string;initialBank?:string}){
  const [market,setMarket]=useState(initialMarket&&accounts.some(a=>a.market===initialMarket)?initialMarket:"All");
  const [query,setQuery]=useState("");
  const [selected,setSelected]=useState(accounts.find(a=>a.bank===initialBank&&a.market===initialMarket)?.url??"");
  const [filter,setFilter]=useState("All programmes");
  const detail=useRef<HTMLElement>(null);
  const regions=Array.from(new Set(accounts.map(a=>a.market)));
  const visible=accounts.filter(a=>(market==="All"||a.market===market)&&
    (filter==="All programmes"||(filter==="Provider named"&&!!a.disclosure)||(filter==="Excerpts available"&&!!a.versions[0]?.findings.length)||(filter==="Refresh failed"&&a.failed))&&
    [a.bank,a.product,a.focus,a.disclosure,a.market].join(" ").toLowerCase().includes(query.toLowerCase().trim()))
    .sort((a,b)=>Number(!!b.disclosure)-Number(!!a.disclosure)||a.bank.localeCompare(b.bank));
  const current=visible.find(a=>a.url===selected)??visible[0];
  const tab=(value:string)=>{setMarket(value);setSelected("");};
  return <div className="rm-view">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="rm-title">Opportunities</h1>
        <p className="rm-note">Explore {accounts.length} programmes across {regions.length} markets. Select a programme to review its benefits and sources.</p></div>
      <Link className="inline-flex items-center gap-1 text-sm font-bold text-brand-primary hover:underline" href="/discovery">Potential competitors <ChevronRight size={16}/></Link>
    </header>
    <div className="flex flex-wrap gap-3">
      <label className="flex min-w-0 basis-64 grow items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2.5">
        <Search size={17}/><input className="min-w-0 flex-1 bg-transparent text-sm" aria-label="Search programmes" placeholder="Search banks, cards or services" type="search" value={query} onChange={e=>setQuery(e.target.value)}/>
      </label>
      <select aria-label="Evidence filter" className="rounded-xl border border-border bg-surface px-3 py-2.5 text-sm font-bold" value={filter} onChange={e=>setFilter(e.target.value)}>
        {["All programmes","Provider named","Excerpts available","Refresh failed"].map(f=><option key={f}>{f}</option>)}
      </select>
    </div>
    <nav aria-label="Markets" className="flex flex-wrap gap-2">
      {["All",...regions].map(r=><button key={r} type="button" aria-pressed={market===r} onClick={()=>tab(r)}
        className={`rounded-full border border-border px-4 py-2 text-sm font-bold ${market===r?"bg-brand-primary text-white":"bg-surface hover:border-brand-primary"}`}>
        {r} <span className="ml-1 opacity-70">{r==="All"?accounts.length:accounts.filter(a=>a.market===r).length}</span></button>)}
    </nav>
    {current ? <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)]">
      <div className="max-h-[36vh] divide-y divide-[var(--border)] overflow-y-auto rounded-2xl border border-border bg-surface lg:max-h-[68vh]" key={market+filter+query}>
        <div aria-live="polite" className="sticky top-0 bg-surface px-4 py-2 text-sm font-bold text-[var(--text-secondary)]">{visible.length} results</div>
        {visible.map(a=><button type="button" key={a.url} aria-pressed={current.url===a.url} onClick={()=>{setSelected(a.url);if(window.innerWidth<1024)requestAnimationFrame(()=>detail.current?.scrollIntoView({block:"start"}))}}
          className={`flex w-full items-center justify-between gap-3 border-l-4 px-4 py-3 text-left ${current.url===a.url?"border-l-brand-primary bg-[var(--accent-soft)]":"border-l-transparent hover:bg-slate-500/5"}`}>
          <span><span className="block text-base font-bold">{a.bank}</span><span className="text-sm text-[var(--text-secondary)]">{market==="All"?a.market+" · ":""}{a.product}</span></span>
          {a.disclosure && <span className="ml-auto shrink-0 rounded-lg bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-800">Provider named</span>}
          <ChevronRight size={16} className="shrink-0"/></button>)}
      </div>
      <article ref={detail} key={current.url} className="space-y-5 rounded-2xl border border-border bg-surface p-5 sm:p-7">
        <div><p className="text-sm font-bold text-brand-primary">{current.market} · {current.bank}</p>
          <h2 className="mt-1 text-2xl font-extrabold">{current.product}</h2><p className="mt-1 text-sm">{current.focus}</p></div>
        {current.slug && <Link className="inline-flex items-center gap-1 font-bold text-brand-primary" href={"/competitors/"+current.slug}>Open company intelligence <ChevronRight size={16}/></Link>}
        <div className="border-y border-border py-4">
          <h3 className="mb-2 text-sm font-extrabold">Provider evidence</h3>
          <p>{current.disclosure??"The available evidence does not confirm an operator."}</p>
          {current.disclosure && <p className="mt-1 text-xs text-[var(--text-secondary)]">Document reviewed 24 Dec 2026 · Contract duration unknown</p>}
          <a className="mt-3 inline-flex items-center gap-1 font-bold text-brand-primary underline" target="_blank" rel="noopener noreferrer" href={current.url}>Official source <ArrowUpRight size={16}/></a>
        </div>
        <div className="rounded-xl bg-[var(--background)] p-4"><h3 className="mb-1 font-extrabold">Suggested next step</h3><p className="text-sm leading-6">{current.versions[0]?.advice||action(current)}</p></div>
        {current.failed&&<p role="status" className="text-sm font-bold text-[var(--text-secondary)]">The latest refresh failed. Check the official page before using older evidence.</p>}
        <details className="text-sm"><summary className="cursor-pointer font-semibold">Source history · {current.failed?"Refresh unavailable":current.checked?"Checked "+date(current.checked):"First scan pending"}</summary>
          {historyError&&<p>Source history unavailable.</p>}
          {current.versions.map(v=><div key={v.observed_at} className="mt-3 space-y-2"><strong>{v.baseline?"Baseline":"Updated excerpts"} · {date(v.observed_at)}</strong>
            {!v.findings.length&&<p>No matching excerpts detected.</p>}
            {v.findings.map((f,i)=><blockquote key={i} className="break-words border-l-2 border-indigo-400 pl-3">{v.pdf?"Page "+f.page+" · ":""}{f.quote}</blockquote>)}</div>)}
        </details>
      </article>
    </div>:<p>No matches in this market. <button className="underline" onClick={()=>{tab("All");setFilter("All programmes");setQuery("")}}>Show all accounts</button></p>}
    <p className="text-xs text-[var(--text-secondary)]">Selected for commercial relevance. Inclusion does not establish a client relationship, open tender or current product availability.</p>
  </div>;
}
