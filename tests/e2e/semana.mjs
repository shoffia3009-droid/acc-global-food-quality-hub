// 17-12-2026: "Descargar semana" de cereza congelada arma un Excel con los últimos 7 días
// (recepciones, tinas, refuerzos, descarozadoras, despalilladora, producto terminado) y deja fuera lo más viejo.
import {startHarness} from './harness.mjs';import {writeFileSync} from 'node:fs';
const h=await startHarness({users:{uq:{email:'calidad@test.local',role:'administrador',nombre:'Cristina Demo'}},seed:seed()});
const out=[];const ok=(n,c,d='')=>{out.push({prueba:n,resultado:c?'APROBADA':'FALLIDA',detalle:String(d).slice(0,140)});if(!c)process.exitCode=1};
function seed(){
  const D=(d)=>`2026-12-${d}`, hoy='2026-12-17';let n=0;
  const ev=(kind,proceso,data)=>({id:'e'+(++n),at:`${data.fecha||hoy}T1${n%9}:0${n%6}:00Z`,kind,proceso,modulo:'congelado',by:'Yeniffer',owner:'ua',data});
  const dia=(d,cli,lote)=>{const P=`${D(d)}-${cli}`;return [
    ev('proceso',P,{fecha:D(d),cliente:cli,loteCliente:lote}),
    ev('recepcion','REC',{fecha:D(d),hora:'07:40',productor:'Huerto '+cli,brix:'14,2',c1820:'30',c2022:'45',pitting:'2'}),
    ev('tina',P,{fecha:D(d),hora:'08:00',tina:3,gotas:'90',ph:'4,1'}),
    ev('refuerzo',P,{fecha:D(d),hora:'07:50',tina:3,cantidad:'7,5 kg',quimico:'Ascórbico'}),
    ev('desc',P,{fecha:D(d),hora:'09:00',linea:1,conCarozo:'0',sinCarozo:'100',trozo:'0',impurezas:'0',materia:'0',estado:'si'}),
    ev('despal',P,{fecha:D(d),hora:'09:10',linea:1,conPedicelo:'3',sinPedicelo:'97'}),
    ev('pt',P,{fecha:D(d),hora:'10:00',linea:'1',brix:'20',cal20:'97',pedicelo:'2',carozo:'1',color:'4',oxidacion:'si'}),
  ];};
  return {piscinasEventos:[...dia('17','HOY','L17'),...dia('16','AYER','L16'),...dia('13','CUATRO','L13'),...dia('05','VIEJO','L05')]};
}
const {page,errors}=await h.open('uq',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});await page.waitForTimeout(2500);
// capturar el blob que descarga la app
await page.evaluate(()=>{window.__blobs=[];const o=URL.createObjectURL;URL.createObjectURL=(b)=>{window.__blobs.push(b);return o(b);};});
// ir a Cereza congelada
await page.evaluate(()=>{const b=document.querySelector('.side button[data-view="congelado"]');if(b){b.click();return}document.querySelector('.side button[data-view="procesos"]').click();setTimeout(()=>document.querySelector('[data-go="congelado"]')?.click(),200);});
await page.waitForTimeout(2000);
// ir al último paso (Producto terminado) para que aparezca el Cierre del turno
await page.evaluate(()=>document.querySelector('[data-step="pt"]')?.click());
await page.waitForTimeout(1200);
const hasBtn=await page.$('[data-x="semana"]');ok('Existe el botón "Descargar semana" en Cereza congelada',!!hasBtn);
if(hasBtn){
  await page.click('[data-x="semana"]');
  await page.waitForFunction(()=>window.__blobs&&window.__blobs.length,null,{timeout:20000}).catch(()=>{});
  const b64=await page.evaluate(async()=>{const b=window.__blobs[window.__blobs.length-1];if(!b)return null;const buf=await b.arrayBuffer();let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s);});
  ok('La app generó un archivo para descargar',!!b64);
  if(b64)writeFileSync('/tmp/semana.xlsx',Buffer.from(b64,'base64'));
}
const bad=errors.filter(e=>/pageerror|TypeError|ReferenceError/.test(e));ok('Sin errores de página',!bad.length,bad.join(' | '));
console.table(out);await h.close();
