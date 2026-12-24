import test from 'node:test';
import assert from 'node:assert/strict';
import {documentFor,eligible,validate,reason} from '../supabase/functions/aspire-monitor/reader.js';
import {inspect} from '../supabase/functions/aspire-monitor/core.js';
import {render} from '../src/app/api/monitor-render/browser.js';

const url='https://www.yes.bank.in/personal-banking/yes-individual/cards/credit-cards';
const redirect=location=>new Response(null,{status:301,headers:{location}});
test('requests the configured document directly and stops on access denials',async()=>{
  for(const status of [401,403,429]){
    const seen=[];
    await assert.rejects(documentFor(url,async u=>{
      seen.push(u.href);
      return new Response(null,{status});
    }),new RegExp('source '+status));
    assert.deepEqual(seen,[url]);
  }
});
test('rejects loops, authentication redirects and cross-origin destinations',async()=>{
  await assert.rejects(documentFor(url,async()=>redirect(url)),/redirect loop/);
  for(const href of ['/login','https://outside.example','http://www.yes.bank.in/']){
    await assert.rejects(documentFor(url,async()=>redirect(href)),/outside scope/);
  }
});
test('large pages can be read within the separate renderer budget',async()=>{
  const get=async()=>new Response('abcd',{headers:{'content-type':'text/html'}});
  await assert.rejects(documentFor(url,get,1000,3),/size/);
  assert.equal(eligible('size'),true);
  assert.equal((await documentFor(url,get,1000,5)).bytes.length,4);
});
test('same-origin PDF redirect preserves binary document',async()=>{
  const get=async u=>u.pathname==='/guide.pdf'?new Response('%PDF-1.7'):redirect('/guide.pdf');
  assert.equal((await documentFor(url,get)).pdf,true);
});
test('never renders access denials or challenges',()=>{
  for(const issue of ['source 401','source 403','source 429','challenge','scope'])
    assert.equal(eligible(issue),false);
  assert.throws(()=>validate('Access denied '.repeat(50),url),/challenge/);
  assert.equal(eligible(reason(new Error('timed out'),'source')),true);
  assert.throws(()=>validate('Credit cards '.repeat(30),url),/empty dynamic/);
});
test('captures Maybank and UOB benefit phrases without inventing a provider',()=>{
  for(const s of ['Complimentary Airport Limousine Transfer','Digital Priority Pass Membership','Golf Privileges','UOB Travel Concierge'])
    assert.equal(inspect([s])[0].name,null);
});
test('Chromium waits for delayed card data and excludes hidden text',{skip:process.platform!=='linux'},async()=>{
  const bytes=Buffer.from('<body><div hidden>Ten Lifestyle</div><p>Loading</p><script>setTimeout(()=>document.querySelector("p").innerText="MARQUEE Credit Card ".repeat(30),300)</script></body>');
  const text=await render({url,type:'text/html',bytes});
  assert.match(text,/MARQUEE/);
  assert.doesNotMatch(text,/Ten Lifestyle/);
});
