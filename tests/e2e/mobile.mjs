import {startHarness} from './harness.mjs';
const rec={id:'m1',type:'recepcion',kind:'rg-cl-001',fecha:'2026-11-05',lote:'M-1',rg001_recepcion:'M-1',proveedor:'PROV',estado:'Pendiente',rg001_humedadFinal:'4.8'};
const h=await startHarness({users:{uq:{email:'calidad@test.local',role:'calidad'}},seed:{qualityRecords:[rec]}});
const {page}=await h.open('uq',{viewport:{width:390,height:844}});await page.waitForTimeout(2500);
const ov=async n=>console.log(n,await page.evaluate(()=>({sw:document.documentElement.scrollWidth,vw:innerWidth})));
await ov('home');await page.evaluate(()=>window.scrollTo(0,0));
await page.evaluate(()=>document.querySelector('.side button[data-view="registros"]').click());await page.waitForTimeout(400);await ov('registros');
await page.click('.rec-card [data-view-record]');await page.waitForSelector('.qhv-detail[open]');await page.screenshot({path:process.env.SHOTS+'/movil-detalle.png'});
console.log('dialog fits',await page.evaluate(()=>{const d=document.querySelector('.qhv-detail').getBoundingClientRect();return d.width<=innerWidth}));await h.close();
