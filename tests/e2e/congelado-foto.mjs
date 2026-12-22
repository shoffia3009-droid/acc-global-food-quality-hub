// 21-12-2026 · Congelado: adjuntar foto de evidencia a un análisis PT (campo dedicado, igual que NSC).
import {startHarness} from './harness.mjs';
const D=new Date().toISOString().slice(0,10);let n=0;
const ev=(kind,proceso,data)=>({id:'e'+(++n),at:`${D}T1${n%9}:0${n%6}:00Z`,kind,proceso,modulo:'congelado',by:'Yeniffer',owner:'ua',data});
const P=`${D}-DEMO`;
const seed={piscinasEventos:[ev('proceso',P,{fecha:D,cliente:'DEMO',loteCliente:'L1'}),ev('pt',P,{fecha:D,hora:'10:00',linea:'1',brix:'20',cal20:'97',pedicelo:'2',carozo:'1',color:'4',oxidacion:'no'})]};
const h=await startHarness({users:{uq:{email:'calidad@test.local',role:'administrador',nombre:'Cristina Demo'}},seed});
const out=[];const ok=(k,c,d='')=>{out.push({prueba:k,resultado:c?'APROBADA':'FALLIDA',detalle:String(d).slice(0,140)});if(!c)process.exitCode=1};
const {page,errors}=await h.open('uq',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});await page.waitForTimeout(2500);
await page.evaluate(()=>{const b=[...document.querySelectorAll('[data-go="congelado"]')][0];b&&b.click();});await page.waitForTimeout(1500);
await page.evaluate(()=>document.querySelector('[data-step="pt"]')?.click());await page.waitForTimeout(1000);
ok('Campo dedicado de foto (#cgEv) existe',await page.evaluate(()=>!!document.querySelector('#cgEv')));
const btn=await page.$('[data-fev^="pt:"]');ok('Botón 📎 Foto en el análisis PT',!!btn);
if(btn){
  await btn.click();await page.waitForTimeout(200);
  await page.setInputFiles('#cgEv', new URL('./foto-prueba.png',import.meta.url).pathname);
  await page.waitForTimeout(600);
  ok('Se abre el diálogo de adjuntar foto',await page.evaluate(()=>!!document.querySelector('#cgForm')&&/Adjuntar foto al registro/.test(document.querySelector('#cgForm').textContent||'')));
  await page.evaluate(()=>document.querySelector('#cgForm #cgOk')?.click());
  await page.waitForTimeout(2500);
  const err=await page.evaluate(()=>document.querySelector('#cgErr')?.textContent||'');
  ok('Sin error al adjuntar (la foto se sube)',!err,err);
  const badge=await page.evaluate(()=>[...document.querySelectorAll('[data-fev^="pt:"]')].map(b=>b.textContent).join(' '));
  ok('El botón muestra la foto adjunta (· 1)',/·\s*1/.test(badge),badge);
}
const bad=errors.filter(e=>/pageerror|TypeError|ReferenceError/.test(e));ok('Sin errores de página',!bad.length,bad.join(' | '));
console.table(out);await h.close();
