import { chromium } from 'playwright';
import fs from 'fs';
const b=await chromium.launch();const out={};
for(const m of ['local','cargando','rapido']){
const p=await b.newPage({viewport:{width:412,height:915},deviceScaleFactor:2,isMobile:true});
const logs=[];p.on('console',x=>logs.push(x.type()+' '+x.text()));p.on('pageerror',e=>logs.push('pageerror '+e.stack));
await p.goto('http://localhost:8080/qa/nds.html?m='+m);await p.waitForTimeout(2500);
out[m]=await p.evaluate(()=>({log:window.__log,view:document.querySelector('[data-panel=nsc] #nxView')?.innerText?.slice(0,300),live:document.querySelector('[data-panel=nsc] #nxLive')?.textContent}));out[m].logs=logs;
await p.screenshot({path:'qa-out/nds-'+m+'.png'});await p.close();}
fs.writeFileSync('qa-out/nds.json',JSON.stringify(out,null,1));await b.close();
