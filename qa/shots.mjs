import { chromium } from 'playwright';
const b=await chromium.launch();
const shot=async(n,w,h,m,url)=>{const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:2,isMobile:m});const logs=[];p.on('pageerror',e=>logs.push(e.message));await p.goto('http://localhost:8080/qa/vu.html'+url);await p.waitForFunction(()=>window.__ready,null,{timeout:10000}).catch(()=>{});await p.waitForTimeout(2500);await p.screenshot({path:'qa-out/'+n+'.png'});console.log(n,logs);await p.close()};
await shot('nuevo-computador',1440,900,false,'?nuevo');
await shot('nuevo-celular',412,915,true,'?nuevo');
await shot('lista-computador',1440,900,false,'?lista');
await shot('ficha-celular',412,915,true,'');
await b.close();
