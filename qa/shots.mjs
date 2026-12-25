import { chromium } from 'playwright';
import fs from 'fs';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:412,height:915},deviceScaleFactor:2,isMobile:true});
const logs=[];p.on('console',m=>logs.push('console '+m.type()+' '+m.text()));p.on('pageerror',e=>logs.push('pageerror '+e.stack));
await p.goto('http://localhost:8080/qa/nds.html');await p.waitForTimeout(3000);
const info=await p.evaluate(()=>({log:window.__log,procs:document.querySelector('[data-panel=nsc] #nxProcs')?.outerHTML?.slice(0,600),live:document.querySelector('[data-panel=nsc] #nxLive')?.textContent}));
fs.writeFileSync('qa-out/nds.json',JSON.stringify({info,logs},null,1));
await p.screenshot({path:'qa-out/nds.png',fullPage:true});await b.close();
