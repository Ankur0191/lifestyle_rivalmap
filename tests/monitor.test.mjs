import {test} from "node:test";
import assert from "node:assert/strict";
import {inspect,changes,discover,bounded} from "../supabase/functions/aspire-monitor/core.js";

test("provider cue requires both service context and a nearby role",()=>{
  assert.deepEqual(inspect(["Ten Lifestyle announced quarterly earnings."]),[]);
  assert.equal(inspect(["Ten Lifestyle discussed concierge trends"])[0].roleCue,false);
  const hit=inspect(["Cover","Concierge is provided by Aspire Lifestyles."])[0];
  assert.equal(hit.page,2);
  assert.equal(hit.roleCue,true);
});
test("mention changes do not infer a contractual award",()=>{
  const a=inspect(["Concierge provided by Ten Lifestyle Management"]);
  const b=inspect(["Concierge provided by International SOS"]);
  assert.deepEqual(changes(a,b),{added:["international sos"],removed:["ten lifestyle management"]});
  assert.deepEqual(changes(a,a),{added:[],removed:[]});
});
test("discovery ignores external, credentialed and transactional links",()=>{
  const links=["/world-elite.pdf","/world-elite.pdf#p1","https://other.com/platinum","https://joe@issuer.com/benefits","/apply/benefits","/benefits?token=x","javascript:alert(1)"];
  assert.deepEqual(discover("https://issuer.com/",links.map(h=>[h,"card"])).map(x=>x.url),["https://issuer.com/world-elite.pdf"]);
});
test("streaming size limit works without Content-Length",async()=>{
  await assert.rejects(bounded(new Response("abc"),2),/size/);
});
