import { chromium } from 'playwright';
const b=await chromium.launch();
for(const [n,w,h,m] of [['vu-celular',412,915,true],['vu-computador',1366,860,false]]){const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:2,isMobile:m});await p.goto('http://localhost:8080/qa/vu.html');await p.waitForFunction(()=>window.__ready,null,{timeout:10000}).catch(()=>{});await p.waitForTimeout(800);await p.screenshot({path:'qa-out/'+n+'.png'});await p.close()}
await b.close();
