// Outlook directo: tarjeta de conexión, «Conectar Outlook», revisión y OV leída desde el PDF guardado en Neon (Microsoft simulado).
import {startHarness} from './harness.mjs';
let connected=false,syncs=0;const fid='00000088-0000-0000-0000-000000000000';
const routes=async({p,method,role,put,files})=>{
 if(!p.startsWith('/api/outlook/'))return null;
 if(!['administrador','calidad'].includes(role))return {status:403,body:{error:'Solo Calidad o Administrador'}};
 if(p==='/api/outlook/status')return {body:{configured:true,connected,account:connected?'cparraguez@acc-globalfood.com':'',senders:['a','b','c','d']}};
 if(p==='/api/outlook/connect'&&method==='POST')return {body:{url:'/?outlook=conectado'}};
 if(p==='/api/outlook/sync'&&method==='POST'){syncs++;
  files.set(fid,{meta:{contentType:'application/pdf'},bytes:Buffer.from('%PDF-1.4'),status:'complete'});
  put('mailInbox','sha_outlook1',{kind:'revisar',source:'Outlook',filename:'SM-3657.pdf',subject:'DESPACHOS 10/11',from:'mfarias@acc-globalfood.com',receivedAt:new Date().toISOString(),storageRef:'neon:'+fid,text:'',number:'SM-3657',numberConfidence:'media',senderVerification:'m365-interno'});
  put('systemStatus','mailBridge',{lastRun:new Date().toISOString(),status:'ok',source:'Outlook',version:'2026-11-10-outlook'});
  return {body:{status:'ok',guardados:1}};}
 return {status:404,body:{error:'no'}};};
const h=await startHarness({users:{uq:{email:'calidad@test.local',role:'calidad'},ug:{email:'gerencia@test.local',role:'gerencia'}},routes});
const out=[];const ok=(n,c,d='')=>{out.push({prueba:n,resultado:c?'APROBADA':'FALLIDA',detalle:String(d).slice(0,140)});if(!c)process.exitCode=1};
const {page,errors}=await h.open('uq');await page.waitForTimeout(2500);
// El texto del PDF se simula: la app lo lee del original guardado y con eso confirma que es una OV.
await page.addInitScript(()=>{window.__pdfText='NOTA DE VENTA SM-3657 Cliente: SUPERMERCADO NORTE'});
await page.route('**/pdf.min.mjs',r=>r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:'export const GlobalWorkerOptions={};export function getDocument(){return {promise:Promise.resolve({numPages:1,getPage:async()=>({getTextContent:async()=>({items:[{str:window.__pdfText}]})})})}}'}));
await page.click('.side button[data-view="despacho"]');await page.click('[data-dispatch-kind="nacional"]');await page.click('[data-dispatch-tab="form"]');await page.waitForTimeout(1500);
ok('Tarjeta Outlook visible para Calidad',await page.isVisible('#outlookCard'));
ok('Sin conectar: ofrece «Conectar Outlook» y no «Revisar»',await page.isVisible('#outlookConnect')&&!(await page.isVisible('#outlookSync')),await page.textContent('#outlookConnState'));

await page.click('#outlookConnect');await page.waitForTimeout(3000);connected=true;
ok('«Conectar Outlook» lleva a Microsoft y vuelve a la app limpia',!/outlook=/.test(page.url()),page.url());
await page.reload();await page.waitForTimeout(2500);await page.click('.side button[data-view="despacho"]');await page.click('[data-dispatch-kind="nacional"]');await page.click('[data-dispatch-tab="form"]');await page.waitForTimeout(3500);
ok('Conectado: muestra la cuenta y solo lectura',/cparraguez@acc-globalfood\.com · solo lectura/.test(await page.textContent('#outlookConnState')),await page.textContent('#outlookConnState'));
ok('Al abrir Despachos revisa Outlook sola',syncs>=1,syncs+' revisión(es)');
const inbox=await page.textContent('#ovInbox').catch(()=>'');
ok('La OV leída del PDF de Outlook aparece en Despachos (contenido confirma que es OV)',/SM-3657/.test(inbox)&&/Ver PDF original/.test(inbox),inbox.slice(0,120));
await page.screenshot({path:process.env.SHOTS+'/outlook-despachos.png'});
const g=await h.open('ug');await g.page.waitForTimeout(2500);await g.page.click('.side button[data-view="despacho"]').catch(()=>{});await g.page.waitForTimeout(1000);
ok('Gerencia no ve la tarjeta de Outlook',!(await g.page.isVisible('#outlookCard')));
console.log(errors.filter(x=>/pageerror|TypeError|ReferenceError/.test(x)));console.table(out);await h.close();
