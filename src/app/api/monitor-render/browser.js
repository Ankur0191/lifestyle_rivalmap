import chromium from '@sparticuz/chromium';
import { chromium as playwright } from 'playwright-core';
import { agent,validate } from '../../../../supabase/functions/aspire-monitor/reader.js';

export async function render(doc) {
  const browser = await playwright.launch({
    executablePath:await chromium.executablePath(),headless:true,timeout:10000,
    args:['--disable-dev-shm-usage','--disable-gpu','--no-zygote']
  });
  try{
    const context=await browser.newContext({userAgent:agent,serviceWorkers:'block',acceptDownloads:false});
    const page=await context.newPage();
    const origin=new URL(doc.url).origin;
    let first=true, remaining=90;
    await context.routeWebSocket('**/*',socket=>socket.close());
    await context.route('**/*',async route=>{
      const req=route.request();
      try{
        if(first && req.url()===doc.url && req.isNavigationRequest()){
          first=false;
          return await route.fulfill({body:Buffer.from(doc.bytes),contentType:doc.type});
        }
        const target=new URL(req.url());
        if(--remaining<0 || req.method()!=='GET' || target.origin!==origin ||
          target.username || target.password || /\/(login|logout|sign-in|auth|register|apply)(\/|$)/i.test(target.pathname) ||
          !['script','stylesheet','xhr','fetch'].includes(req.resourceType()))
          return await route.abort();
        const response=await route.fetch({maxRedirects:0,timeout:6000});
        if(!response.ok())return await route.abort();
        await route.fulfill({response});
      }catch{await route.abort().catch(()=>{});}
    });
    await page.goto(doc.url,{waitUntil:'commit',timeout:8000});
    // Use visible page text and wait for late product cards and newsroom listings.
    await page.waitForFunction(()=>{
      const text=document.body?.innerText||'';
      if(text.length<350)return false;
      if(location.hostname==='www.yes.bank.in' && location.pathname.endsWith('/credit-cards'))return /marquee/i.test(text);
      if(location.hostname==='newsroom.bankofamerica.com')return document.querySelectorAll('h2').length>=5;
      if(location.hostname==='www.uob.com.sg')return /travel concierge/i.test(text);
      return document.readyState==='complete';
    },null,{timeout:12000}).catch(()=>{});
    if(page.url()!==doc.url)throw Error('redirect outside scope');
    const text=await page.evaluate(()=>document.body.innerText.slice(0,180000));
    validate(text,doc.url);
    return text;
  }finally{await browser.close();}
}
