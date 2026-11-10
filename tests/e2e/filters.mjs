// Filtros del Dashboard RG-CL-001 con datos reales "sucios" (lote numérico, fecha Timestamp, fecha vacía).
import {startHarness} from './harness.mjs';
const an=Array.from({length:8},(_,i)=>({id:'a'+i,lote:i===0?2280:String(2280+i),fecha:i===1?{__acsaTimestamp:'2026-10-08T03:00:00.000Z'}:i===2?'':`2026-10-${String(5+i*3).padStart(2,'0')}`,productor:['San Francisco','El Retiro'][i%2],variedad:['Chandler','Serr'][i%2],presentacion:{mariposas:48+i},color:{extraLight:30},defectos:3,humedadFinal:4.5,rendimiento:46+i,muestraPepaGr:500,source:{hoja:'LOTE '+(2280+i)}}));
const h=await startHarness({users:{uq:{email:'calidad@test.local',role:'calidad'}},seed:{receptionAnalyses:an}});
const out=[];const ok=(n,c,d='')=>{out.push({prueba:n,resultado:c?'APROBADA':'FALLIDA',detalle:d});if(!c)process.exitCode=1};
const {page,errors}=await h.open('uq');await page.waitForTimeout(2500);
await page.click('.side button[data-view="recepcion"]');await page.click('[data-reception-section="dashboard"]');await page.waitForTimeout(1500);
const n=async()=>page.locator('#rgAnalyticsRows tr').count();
ok('Dashboard carga con datos irregulares',await n()===8,String(await n()));
await page.fill('#rgAnalyticsLote','2283');await page.waitForTimeout(300);ok('Filtro lote 2283 → 1 recepción',await n()===1);
await page.fill('#rgAnalyticsLote','2280');await page.waitForTimeout(300);ok('Filtro lote numérico 2280 → 1',await n()===1);
await page.fill('#rgAnalyticsLote','');await page.fill('#rgAnalyticsFrom','2026-10-15');await page.fill('#rgAnalyticsTo','2026-10-20');await page.waitForTimeout(300);ok('Filtro de fechas 15-10 a 20-10 → 2',await n()===2,String(await n()));
const k=(await page.textContent('#rgAnalyticsKpis')).replace(/\s+/g,' ');ok('Indicadores cambian con el filtro',/Recepciones\s*2/.test(k),k.slice(0,50));
await page.click('#rgAnalyticsClear');await page.waitForTimeout(300);ok('Limpiar filtros → 8',await n()===8);
{const bad=errors.filter(x=>!/open-meteo|ERR_FAILED/.test(x));ok('Sin errores de página',!bad.length,bad.join('|').slice(0,160));}
console.table(out);await h.close();
