// Importar el Excel RG-CL-001 por la interfaz, con las reglas REALES del servidor para respaldo e importación.
import {startHarness} from './harness.mjs';import {fileURLToPath} from 'node:url';
const h=await startHarness({users:{uq:{email:'calidad@test.local',role:'calidad'}}});
const out=[];const ok=(n,c,d='')=>{out.push({prueba:n,resultado:c?'APROBADA':'FALLIDA',detalle:String(d).slice(0,120)});if(!c)process.exitCode=1};
const {page,errors}=await h.open('uq');await page.waitForTimeout(2500);
await page.click('.side button[data-view="recepcion"]');await page.click('[data-reception-section="dashboard"]');await page.waitForTimeout(800);
await page.setInputFiles('#rgAnalyticsFile',fileURLToPath(new URL('../../assets/reception-templates/TEMPLATE_RG-CL-001.xlsx',import.meta.url)));
await page.waitForFunction(()=>/importad|verificad|No se importó/i.test(document.querySelector('#rgAnalyticsStatus')?.textContent||''),null,{timeout:120000}).catch(()=>{});
await page.waitForTimeout(3000);const status=await page.textContent('#rgAnalyticsStatus');
const saved=[...h.data.values()].filter(d=>d.collection==='receptionAnalyses').length;
ok('Respaldo del Excel original aceptado por las reglas del servidor',[...h.data.values()].some(d=>d.collection==='receptionOriginals'&&d.data.ownerUid==='uq'),status);
ok('Recepciones importadas y guardadas en el servidor (45 hojas válidas de la planilla de prueba)',saved===45,saved+' guardadas');
ok('Lote tomado de la pestaña cuando la celda está vacía (LOTE 2606)',[...h.data.values()].some(d=>d.collection==='receptionAnalyses'&&d.data.lote==='2606'));
await page.click('#rgAnalyticsRefresh');await page.waitForTimeout(1500);const rows=await page.locator('#rgAnalyticsRows tr').count();
const more=await page.locator('#rgAnalyticsToggleAll').count();ok('El dashboard muestra las recepciones importadas',rows>=15&&more===1,`${rows} filas visibles + botón «Ver todos»`);
if(more){await page.click('#rgAnalyticsToggleAll');await page.waitForTimeout(500);const all=await page.locator('#rgAnalyticsRows tr').count();ok('«Ver los N análisis» muestra todas',all===saved,`${all} de ${saved}`)}
console.log(errors.filter(x=>/pageerror|TypeError/.test(x)));console.table(out);await h.close();
