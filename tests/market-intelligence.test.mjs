import test from "node:test";
import assert from "node:assert/strict";
import { buildTrend, filterRows, deduplicate, matchesDrill, ranked, companyOf, cleanSummary } from "../src/app/(app)/news/analytics.ts";

const row = (id,date,extra={})=>({id,company_name:"SGS",title:"Title "+id,summary:"",category:"REGULATORY",event_type:"CERTIFICATION",published_at:date,created_at:date,source_url:"",importance:0,...extra});
const now=Date.UTC(2026,11,20,12);
test("all-time timeline is ordered, not insertion order, and empty months are preserved",()=>{
 const rows=[row("1","2026-04-01"),row("2","2025-12-01"),row("3","2026-01-01")];
 const trend=buildTrend(rows,"all",now);
 assert.equal(trend.size,"month");
 assert.deepEqual(trend.points.map(p=>p.count),[1,1,0,0,1]);
 assert.ok(trend.points.every((p,i)=>i===0||Number(p.key)>Number(trend.points[i-1].key)));
});
test("short-range timeline uses days and supports exact bucket drill-down",()=>{
 const rows=[row("1","2026-12-15T01:00:00Z"),row("2","2026-12-20T00:00:00Z"),row("3","2026-12-16T21:00:00Z")];
 const trend=buildTrend(rows,"7d",now);
 assert.equal(trend.size,"day");
 assert.equal(trend.points.reduce((s,p)=>s+p.count,0),3);
 const point=trend.points.find(p=>p.label==="16 Dec");
 assert.ok(point);assert.deepEqual(rows.filter(r=>matchesDrill(r,{field:"period",value:point.key,label:point.label},trend.size,now)).map(r=>r.id),["3"]);
});
test("invalid dates are not counted in time-filtered rows or chart buckets",()=>{
 const rows=[row("1","invalid"),row("2","2026-12-19")];
 const filtered=filterRows(rows,{range:"7d",company:"all",category:"all",search:""},now);
 assert.deepEqual(filtered.map(r=>r.id),["2"]);
 assert.equal(buildTrend(rows,"all",now).undated,1);
});
test("locale URL duplicates are removed only for matching company and title",()=>{
 const rows=[row("1","2026-11-01",{title:"Same event",source_url:"https://sgs.com/en-in/news/story?utm_source=x"}),row("2","2026-11-01",{title:"Same event",source_url:"https://sgs.com/en/news/story"}),row("3","2026-11-01",{title:"A different event",source_url:"https://sgs.com/en/news/story"}),row("4","2026-11-01",{title:"Same event",source_url:"https://sgs.com/en/news/story",company_name:"DNV"})];
 assert.equal(deduplicate(rows).length,3);
 assert.deepEqual(ranked(deduplicate(rows),companyOf),[{name:"SGS",count:2},{name:"DNV",count:1}]);
});
test("scope filters and boilerplate cleanup are deterministic",()=>{
 const rows=[row("1","2026-12-19",{summary:"What are you looking for? Some topics you might be interested in New lab"}),row("2","2026-12-19",{company_name:"DNV",summary:"New lab"})];
 const result=filterRows(rows,{range:"7d",company:"SGS",category:"REGULATORY",search:"new lab"},now);
 assert.equal(result.length,1);assert.equal(cleanSummary(result[0].summary),"New lab");
});
