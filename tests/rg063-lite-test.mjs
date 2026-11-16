// 16-11-2026 · La 063 se lee con el lector propio (xlsx-lite), sin SheetJS. Ida y vuelta con la plantilla oficial,
// y la fila «%» de la planilla real no se toma como otra recepción.
import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
import {buildRg063Workbook} from '../reception-records.js';
import {parseRg063Sheet} from '../almond-analytics.js';
import {readXlsx,XLSX_LITE} from '../xlsx-lite.js';
async function loadJSZip(){try{return (await import('jszip')).default}catch{const ctx={module:{exports:{}},setTimeout,clearTimeout,Uint8Array,ArrayBuffer,Promise};ctx.exports=ctx.module.exports;ctx.self=ctx;ctx.window=ctx;vm.runInNewContext(readFileSync(new URL('../assets/jszip.min.js',import.meta.url),'utf8'),ctx);return ctx.module.exports.loadAsync?ctx.module.exports:ctx.JSZip}}
const JSZip=await loadJSZip();
const rec={productor:'HUERTO SUR',fecha:'2026-10-15',tamLote:'20000',producto:'Almendra',lote:'3051',humedadPepa:'5.4',variedad:'Nonpareil',calibre:'23/25',gemelas:'1.2',goma:'0.4',rayadas:'2.1',condicion:'A',mercado:'exportacion'};
const bytes=await buildRg063Workbook(readFileSync(new URL('../assets/reception-templates/TEMPLATE_RG-CL-063.xlsx',import.meta.url)),rec,JSZip);
const book=await readXlsx(bytes,JSZip);const p=parseRg063Sheet(book.Sheets[book.SheetNames[0]],XLSX_LITE,'LOTE 3051');
assert.equal(p.rows.length,1,'una recepción');const r=p.rows[0];
assert.equal(r.lote,'3051');assert.equal(r.fecha,'2026-10-15');assert.equal(r.productor,'HUERTO SUR');assert.equal(r.variedad,'Nonpareil');assert.equal(r.calibre,'23/25');
assert.equal(r.humedadPepa,5.4);assert.equal(r.gemelas,1.2);assert.equal(r.rayadas,2.1);assert.equal(r.condicion,'A');assert.equal(r.mercado,'exportacion');assert.equal(r.needsFix,'');
// Hoja sintética con la forma de la planilla real (fila GRS + fila %).
const C=(t,v,z)=>z?{t,v,z,w:String(v)}:{t,v};const ws={'!ref':'A1:H6','!dims':{rows:6,cols:8},
 A1:C('s','PRODUCTOR'),B1:C('s','Los Manantiales'),A2:C('s','FECHA'),B2:C('n',46339,'dd-mm-yyyy'),
 A4:C('s','PRODUCTO'),B4:C('s','LOTE'),C4:C('s','UNIDAD'),D4:C('s','HUMEDAD PEPA (%)'),E4:C('s','VARIEDAD'),F4:C('s','DEFECTOS LEVES (GRAMOS)'),
 F5:C('s','GEMELAS'),A5:C('s',''),
 A6:C('s','ASC'),B6:C('s','2732M'),C6:C('s','GRS'),D6:C('n',6.1),E6:C('s','Carmel'),F6:C('n',3.2)};
ws.A7=C('s','');ws.C7=C('s','%');ws.F7=C('n',0.0064,'0.00%');ws['!ref']='A1:H7';ws['!dims']={rows:7,cols:8};
const q=parseRg063Sheet(ws,XLSX_LITE,'13-11-26');
assert.equal(q.rows.length,1,'la fila % no es otra recepción');assert.equal(q.rows[0].lote,'2732M');assert.equal(q.rows[0].fecha,'2026-11-13');assert.equal(q.rows[0].gemelas,3.2);
console.log('RG-CL-063 con lector propio: OK');
