// 11-11-2026: el Excel completo de la 01 adjuntado en «Adjuntar Excel o PDF ya completado» de una recepción vacía
// se lee con el importador del dashboard (no queda un registro vacío con el archivo), con las reglas reales del servidor.
import {startHarness} from './harness.mjs';import {fileURLToPath} from 'node:url';
const h=await startHarness({users:{uq:{email:'calidad@test.local',role:'calidad'}}});
const out=[];const ok=(n,c,d='')=>{out.push({prueba:n,resultado:c?'APROBADA':'FALLIDA',detalle:String(d).slice(0,140)});if(!c)process.exitCode=1};
const {page,errors}=await h.open('uq');await page.waitForTimeout(2500);
const dialogs=[];page.on('dialog',d=>dialogs.push(d.message()));
await page.click('.side button[data-view="recepcion"]');await page.click('[data-reception-section="materia"]');await page.click('[data-reception-record-kind="rg-cl-001"]');
await page.setInputFiles('#rg001Form input[name="adjuntos"]',fileURLToPath(new URL('../../assets/reception-templates/TEMPLATE_RG-CL-001.xlsx',import.meta.url)));
await page.click('#rg001Form button[type="submit"]');
await page.waitForFunction(()=>/Importación completa|No se importó/.test(document.querySelector('#rgAnalyticsStatus')?.textContent||''),null,{timeout:180000}).catch(()=>{});await page.waitForTimeout(2500);
const st=await page.textContent('#rgAnalyticsStatus');
ok('Avisa que el adjunto es el libro RG-CL-001 y cuántas recepciones trae',dialogs.some(m=>/es el libro RG-CL-001: trae 45 recepción/.test(m)),dialogs[0]);
ok('Lleva al dashboard y lee todas las hojas (45 análisis guardados y verificados)',/45 análisis guardados y verificados/.test(st)&&[...h.data.values()].filter(d=>d.collection==='receptionAnalyses').length===45,st);
ok('No crea un registro de recepción vacío con el Excel adjunto',![...h.data.values()].some(d=>d.collection==='qualityRecords'&&d.data.kind==='rg-cl-001'));
ok('El dashboard queda a la vista',await page.isVisible('#rgAnalyticsPanel'));
// Con N° de recepción escrito, el formulario se guarda normal y el Excel queda como evidencia.
await page.click('#rgAnalyticsBack');await page.click('[data-reception-section="materia"]');await page.click('[data-reception-record-kind="rg-cl-001"]');
const lot=await page.$('#rg001Form [name="rg001_recepcion"]');if(lot){await lot.fill('2799');const n0=dialogs.length;
 await page.setInputFiles('#rg001Form input[name="adjuntos"]',fileURLToPath(new URL('../../assets/reception-templates/TEMPLATE_RG-CL-001.xlsx',import.meta.url)));await page.click('#rg001Form button[type="submit"]');await page.waitForTimeout(3000);
 ok('Recepción con N° propio: se guarda normal con el Excel como evidencia',[...h.data.values()].some(d=>d.collection==='qualityRecords'&&d.data.rg001_recepcion==='2799')&&!dialogs.slice(n0).some(m=>/es el libro/.test(m)))}
const bad=errors.filter(e=>/pageerror|TypeError|ReferenceError/.test(e));ok('Sin errores de página',!bad.length,bad.join(' | '));
console.table(out);await h.close();
