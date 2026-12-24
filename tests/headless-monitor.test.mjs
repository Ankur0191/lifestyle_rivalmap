import test from 'node:test';
import assert from 'node:assert/strict';
import robots from 'robots-parser';
import {documentFor,eligible,validate,reason} from '../supabase/functions/aspire-monitor/reader.js';
import {inspect} from '../supabase/functions/aspire-monitor/core.js';
import {render} from '../src/app/api/monitor-render/browser.js';

const url='https://www.yes.bank.in/personal-banking/yes-individual/cards/credit-cards';
const redirect=location=>new Response(null,{status:301,headers:{location}});
test('checks redirected robots and applies rules to document redirects',async()=>{
  const get=async u=>u.pathname==='/robots.txt'?redirect('/rules'):
    u.pathname==='/rules'?new Response('User-agent: *\nDisallow: /private'):redirect('/private');
  await assert.rejects(documentFor(url,robots,get),/^Error: robots$/);
  await assert.rejects(documentFor(url,robots,async()=>redirect('https://outside.example')),/outside scope/);
});
test('same-origin PDF redirect preserves binary document',async()=>{
  const get=async u=>u.pathname==='/robots.txt'?new Response(null,{status:404}):
    u.pathname==='/guide.pdf'?new Response('%PDF-1.7'):redirect('/guide.pdf');
  assert.equal((await documentFor(url,robots,get)).pdf,true);
});
test('never renders access denials or challenges',()=>{
  for(const issue of ['robots','robots 403','source 403','source 429','challenge','size','scope'])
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
  const text=await render({url,type:'text/html',bytes,permits:()=>true});
  assert.match(text,/MARQUEE/);
  assert.doesNotMatch(text,/Ten Lifestyle/);
});
