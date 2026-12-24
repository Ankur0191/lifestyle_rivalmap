import test from "node:test";
import assert from "node:assert/strict";
import { companyWorkspaceHref, readCompanyScope, scopeCompanyRows, setCompanyParam } from "../src/lib/competitors/workspace-links.ts";

const profile = {name:"TÜV SÜD & Partners", slug:"tuv-sud", id:"12345678-1234-1234-1234-123456789abc", externalId:"external-tuv"};
const id = row=>row.id;
const name = row=>row.name;
test("company detail links preserve source identity and open news feed",()=>{
  const url=new URL(companyWorkspaceHref("news",profile),"https://example.test");
  assert.equal(url.pathname,"/news");
  assert.equal(url.searchParams.get("view"),"feed");
  assert.deepEqual(readCompanyScope(url.searchParams),profile);
  assert.equal(new URL(companyWorkspaceHref("hiring",profile),"https://example.test").pathname,"/hiring");
});
test("hiring filters by workspace UUID, even when labels differ",()=>{
  const rows=[{id:profile.id,name:"TUV SUD"},{id:"other-id",name:profile.name}];
  assert.deepEqual(scopeCompanyRows(rows,profile,"hiring",id,name),[rows[0]]);
  assert.deepEqual(scopeCompanyRows(rows.slice(1),profile,"hiring",id,name),[]);
});
test("news uses external company identifiers and does not broaden missing results",()=>{
  const rows=[{id:profile.externalId,name:"TUV SUD"},{id:"other",name:profile.name}];
  assert.deepEqual(scopeCompanyRows(rows,profile,"news",id,name),[rows[0]]);
  assert.deepEqual(scopeCompanyRows(rows.slice(1),profile,"news",id,name),[]);
});
test("legacy name filters are exact and case-insensitive",()=>{
  const rows=[{id:"a",name:" INTERTEK "},{id:"b",name:"Intertek Labs"}];
  assert.deepEqual(scopeCompanyRows(rows,{name:"Intertek"},"news",id,name),[rows[0]]);
  assert.deepEqual(scopeCompanyRows(rows,null,"news",id,name),rows);
});
test("changing or clearing company removes stale identity fields",()=>{
  const params=new URL(companyWorkspaceHref("news",profile),"https://example.test").searchParams;
  setCompanyParam(params,"DNV");
  assert.deepEqual(readCompanyScope(params),{name:"DNV",id:undefined,slug:undefined,externalId:undefined});
  assert.equal(params.get("view"),"feed");
  setCompanyParam(params,"");
  assert.equal(readCompanyScope(params),null);
});
