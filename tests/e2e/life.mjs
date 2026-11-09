// Vida útil no debe mostrar recepciones RG-CL-001/063 (controles de calidad sin vencimiento).
import {startHarness} from './harness.mjs';
const recs=[{id:'n1',type:'recepcion',kind:'rg-cl-001',fecha:'2026-11-05',lote:'2710',rg001_recepcion:'2710',proveedor:'PROV NUEZ',producto:'Nuez con Cáscara Seca',estado:'Pendiente'},
 {id:'m1',type:'recepcion',kind:'materia',fecha:'2026-11-05',lote:'MP-1',proveedor:'PROV MP',producto:'Pasas',fechaElaboracion:'2026-01-01',fechaVencimiento:'2026-12-01',estado:'Conforme'}];
const h=await startHarness({users:{uq:{email:'calidad@test.local',role:'calidad'}},seed:{qualityRecords:recs}});
const {page}=await h.open('uq');await page.waitForTimeout(2500);await page.click('.side button[data-view="vida"]');await page.waitForTimeout(600);
const t=await page.textContent('#vida');const ok1=!t.includes('PROV NUEZ'),ok2=t.includes('Pasas');
console.table([{prueba:'Vida útil · no muestra la recepción de nuez con cáscara (RG-CL-001)',resultado:ok1?'APROBADA':'FALLIDA'},{prueba:'Vida útil · sí muestra materia prima con vencimiento',resultado:ok2?'APROBADA':'FALLIDA'}]);
if(!ok1||!ok2)process.exitCode=1;await h.close();
