import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const read = name => readFileSync(new URL("../supabase/"+name,import.meta.url),"utf8");
const accounts = JSON.parse(read("functions/aspire-monitor/markets.json"));
test("ten institutions in each demo market, no duplicate programme URLs",()=>{
  assert.equal(accounts.length,50);
  assert.equal(new Set(accounts.map(a=>a.url)).size,50);
  for (const market of ["United States","India","Singapore","UK","UAE"]) {
    const rows=accounts.filter(a=>a.market===market);
    assert.equal(new Set(rows.map(a=>a.bank)).size,10);
  }
});
test("every allowlisted source is registered by the migration",()=>{
  const sql=read("migrations/20261224160000_aspire_demo_markets.sql");
  for (const {url,market,bank,product} of accounts) {
    const u=new URL(url);
    assert.equal(u.protocol,"https:");
    assert.equal(u.username+u.password+u.hash,"");
    assert.ok(sql.includes("'"+market+" · "+bank+" · "+product+"','"+url+"'"));
  }
});
test("disclosures stay specific to the documented products",()=>{
  assert.deepEqual(accounts.filter(a=>a.disclosure).map(a=>[a.market,a.bank]),[
    ["India","American Express"],["Singapore","Standard Chartered"],["Singapore","Citi"]
  ]);
});
