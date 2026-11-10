// Lectura del Excel RG-CL-063 (por títulos) e indicadores de almendra.
import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
import vm from 'node:vm';
import {buildRg063Workbook,calculateRg063Total} from '../reception-records.js';
import {parseRg063Sheet,almondRow,filterRows,stats} from '../almond-analytics.js';
// Usa la copia de JSZip incluida en assets/ si no se ejecutó npm install.
async function loadJSZip(){try{return (await import('jszip')).default}catch{const ctx={module:{exports:{}},setTimeout,clearTimeout,Uint8Array,ArrayBuffer,Promise};ctx.exports=ctx.module.exports;ctx.self=ctx;ctx.window=ctx;vm.runInNewContext(readFileSync(new URL('../assets/jszip.min.js',import.meta.url),'utf8'),ctx);return ctx.module.exports.loadAsync?ctx.module.exports:ctx.JSZip}}
const JSZip=await loadJSZip();
const XLSX=createRequire(process.env.QH_E2E_DEPS?process.env.QH_E2E_DEPS+'/':import.meta.url)('xlsx');
// 1) Ida y vuelta con la plantilla oficial: lo que la app escribe, el importador lo lee igual.
const rec={productor:'HUERTO SUR',fecha:'2026-10-15',tamLote:'20000',producto:'Almendra',lote:'3051',humedadPepa:'5.4',variedad:'Nonpareil',calibre:'23/25',gemelas:'1.2',goma:'0.4',rayadas:'2.1',condicion:'A',mercado:'exportacion'};
const bytes=await buildRg063Workbook(readFileSync(new URL('../assets/reception-templates/TEMPLATE_RG-CL-063.xlsx',import.meta.url)),rec,JSZip);
const wb=XLSX.read(bytes);const p=parseRg063Sheet(wb.Sheets[wb.SheetNames[0]],XLSX,'LOTE 3051');
assert.equal(p.rows.length,1,'una recepción');const r=p.rows[0];
assert.equal(r.lote,'3051');assert.equal(r.fecha,'2026-10-15');assert.equal(r.productor,'HUERTO SUR');assert.equal(r.variedad,'Nonpareil');assert.equal(r.calibre,'23/25');
assert.equal(r.humedadPepa,5.4);assert.equal(r.gemelas,1.2);assert.equal(r.rayadas,2.1);assert.equal(r.condicion,'A');assert.equal(r.mercado,'exportacion');assert.equal(r.needsFix,'');
// 2) Planilla con columnas nuevas (rayada leve/grave, unidades por onza, unidades en 100 g) en otro orden.
const aoa=[['REGISTRO RECEPCION ALMENDRAS'],[],['PRODUCTOR','','EL ROBLE'],['FECHA','','16-10-2026'],[],['PRODUCTO','LOTE','HUMEDAD PEPA','VARIEDAD','CALIBRE','UNIDADES POR ONZA','UNIDADES EN 100 G','DEFECTOS'],['','','','','','','','RAYADA LEVE','RAYADA GRAVE','GOMA','CONDICIÓN'],
 ['Almendra','3052',0.058,'Carmel','27/30',28,99,0.015,0.005,0.01,'R'],['Almendra','',0.061,'Carmel','27/30',29,102,0.02,0,0,'A'],['VERIFICACION PESAJE']];
const ws=XLSX.utils.aoa_to_sheet(aoa);for(const c of ['C8','H8','I8','J8','C9','H9','I9','J9'])ws[c].z='0.0%';
const q=parseRg063Sheet(ws,XLSX,'L3053');
assert.equal(q.rows.length,2);const [a,b]=q.rows;
assert.equal(a.lote,'3052');assert.equal(a.unidadesOnza,28);assert.equal(a.unidades100g,99);assert.equal(a.rayadaLeve,1.5);assert.equal(a.rayadaGrave,0.5);assert.equal(a.rayadas,2);assert.equal(a.humedadPepa,5.8);assert.equal(a.fecha,'2026-10-16');assert.equal(a.condicion,'R');
assert.equal(b.lote,'3053','lote desde el nombre de la pestaña');assert.match(b.alertas[0],/pestaña/);
// 3) Indicadores: rayadas = leve + grave sin doble conteo; humedad contra 5–6 %.
const row=almondRow({...a,rayadas:'9'});assert.equal(row.rayadas,2);assert.equal(row.total,calculateRg063Total({rayadaLeve:1.5,rayadaGrave:0.5,goma:1}));assert.equal(row.humOut,false);
assert.equal(almondRow({humedadPepa:'6.4'}).humOut,true);
assert.equal(filterRows([row,almondRow({lote:'1',fecha:'2026-01-01'})],{from:'2026-10-01'}).length,1);
assert.equal(stats([28,29,null]).avg,28.5);
console.log('RG-CL-063 analítica: OK');
