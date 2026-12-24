import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {recurringProviders} from '../src/lib/intelligence/recurrence.js';
import {channelFindings} from '../supabase/functions/aspire-monitor/core.js';

const samples = (text,hosts=['www.natwest.com','rbs.co.uk']) => hosts.map(host=>({text,label:host,url:'https://'+host}));
test('groups related issuers, consolidates trading names',()=>{
  const result=recurringProviders(samples('Airport lounge benefits. Provided by Assurant (a trading name of Lifestyle Services Group Limited) and DragonPass International Limited.'),[]);
  assert.deepEqual(result.map(r=>[r.name,r.families,r.direct]),[['Assurant',1,false],['DragonPass',1,false]]);
});
test('discovers new providers and suppresses existing names and aliases',()=>{
  const docs=samples('Concierge service provided by Aurora Lifestyle Limited. Travel benefits provided by Priority Pass.');
  assert.deepEqual(recurringProviders(docs,['Collinson']).map(r=>r.name),['Aurora Lifestyle Limited']);
  assert.deepEqual(recurringProviders(docs,['Aurora Lifestyle','Collinson']),[]);
});
test('repeated pages and unsafe URLs do not qualify',()=>{
  const docs=samples('Thriwe golf benefits',['www.a.com/page','a.com/other']);
  assert.deepEqual(recurringProviders([...docs,{...docs[0],url:'javascript:alert(1)'}],[]),[]);
});
test('corporate sources are unique, HTTPS and classified by evidence',()=>{
  const sources=JSON.parse(readFileSync('supabase/functions/aspire-monitor/sources.json'));
  assert.equal(new Set(sources.map(s=>s.url)).size,118);
  assert.ok(sources.every(s=>s.url.startsWith('https://')));
  const pages=['See our annual report for this year. Open roles in customer experience.'];
  assert.equal(channelFindings(pages,'Hiring')[0].quote,'Open roles in customer experience.');
  assert.equal(channelFindings(pages,'Financials')[0].quote,'See our annual report for this year.');
  assert.deepEqual(channelFindings(pages,'Governance'),[]);
});
