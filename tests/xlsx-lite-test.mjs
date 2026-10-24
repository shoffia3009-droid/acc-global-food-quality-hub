// Lector propio de .xlsx (reemplaza a SheetJS 0.18.5 en el importador RG-CL-001).
// 1) Libro real de la planta: mismos resultados esperados que la lectura con SheetJS (comparada el 23-10-2026: 60/60 hojas idénticas).
// 2) Archivos hostiles o raros: no contaminan prototipos, no se cuelgan y rechazan lo que no es .xlsx.
import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
import {readXlsx,XLSX_LITE,decodeXml,isDateFormat,LIMITS} from '../xlsx-lite.js';
import {parseRg001Sheet,analysisId} from '../reception-analytics.js';
async function loadJSZip(){try{return (await import('jszip')).default}catch{const ctx={module:{exports:{}},setTimeout,clearTimeout,Uint8Array,ArrayBuffer,Promise};ctx.exports=ctx.module.exports;ctx.self=ctx;ctx.window=ctx;vm.runInNewContext(readFileSync(new URL('../assets/jszip.min.js',import.meta.url),'utf8'),ctx);return ctx.module.exports.loadAsync?ctx.module.exports:ctx.JSZip}}
const JSZip=await loadJSZip();

// 1) Libro real (assets/reception-templates/TEMPLATE_RG-CL-001.xlsx, 60 hojas).
const real=readFileSync(new URL('../assets/reception-templates/TEMPLATE_RG-CL-001.xlsx',import.meta.url));
const book=await readXlsx(real,JSZip);
assert.equal(book.SheetNames.length,60);
const parsed=book.SheetNames.map(n=>({hoja:n,...parseRg001Sheet(book.Sheets[n],XLSX_LITE)}));
const valid=parsed.filter(p=>p.valid),fix=parsed.filter(p=>p.needsFix),none=parsed.filter(p=>!p.valid&&!p.needsFix);
assert.deepEqual([valid.length,fix.length,none.length],[42,13,5],'42 importables, 13 por corregir, 5 sin análisis');
assert.equal(new Set(valid.map(p=>analysisId(p.data,p.hoja))).size,42,'IDs únicos');
const sn=valid.filter(p=>p.data.lote==='2629');assert.equal(sn.length,4,'4 submuestras del lote 2629');
const s11=sn.find(p=>p.hoja==='SN FCO 1.1').data;
assert.equal(s11.fecha,'2026-10-08');assert(Math.abs(s11.presentacion.mariposas-69.36)<0.01);assert(Math.abs(s11.rendimiento-40.8)<1e-9);
assert(valid.every(p=>p.data.alertas.length===0),'Formato % real en todas las celdas: sin alertas');
assert.match(parsed.find(p=>p.hoja==='2645.1').reason,/fecha de B14 es ilegible/);

// 2) Archivos construidos a mano.
async function build(sheetsXml,{sst=[],styles='',wbExtra='',names}={}){const z=new JSZip();
 const list=sheetsXml.map((_,i)=>names?.[i]??`H${i+1}`);
 z.file('[Content_Types].xml','<Types/>');
 z.file('xl/workbook.xml',`<workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${wbExtra}<sheets>${list.map((n,i)=>`<sheet name="${n}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`);
 z.file('xl/_rels/workbook.xml.rels',`<Relationships>${list.map((_,i)=>`<Relationship Id="rId${i+1}" Target="worksheets/sheet${i+1}.xml"/>`).join('')}</Relationships>`);
 sheetsXml.forEach((x,i)=>z.file(`xl/worksheets/sheet${i+1}.xml`,`<worksheet><sheetData>${x}</sheetData></worksheet>`));
 if(sst.length)z.file('xl/sharedStrings.xml',`<sst>${sst.map(s=>`<si>${s}</si>`).join('')}</sst>`);
 z.file('xl/styles.xml',styles||'<styleSheet><numFmts><numFmt numFmtId="164" formatCode="0.0%"/></numFmts><cellXfs><xf numFmtId="0"/><xf numFmtId="164"/><xf numFmtId="14"/></cellXfs></styleSheet>');
 return z.generateAsync({type:'uint8array'})}
{ // Prototipo: hoja «__proto__», referencias y textos raros
  const f=await build(['<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>99</v></c><c r="C1" t="inlineStr"><is><t>&lt;b&gt; &amp; &#241;</t></is></c><c r="D1" s="1"><v>0.643</v></c><c r="E1" t="e"><v>#DIV/0!</v></c><c r="F1" s="2"><v>46203</v></c><c r="G1" t="b"><v>1</v></c><c r="__proto__"><v>1</v></c></row>'],{names:['__proto__'],sst:['<r><t>Hola </t></r><r><t xml:space="preserve">mundo</t></r><rPh><t>ほ</t></rPh>']});
  const b=await readXlsx(f,JSZip);
  assert.deepEqual(b.SheetNames,['__proto__']);assert.equal(({}).polluted,undefined);assert.equal(Object.prototype.v,undefined);
  const ws=b.Sheets['__proto__'];assert.equal(Object.getPrototypeOf(b.Sheets),null);
  assert.equal(ws.A1.v,'Hola mundo','texto enriquecido sin guía fonética');assert.equal(ws.B1.v,'','índice de texto fuera de rango → vacío');
  assert.equal(ws.C1.v,'<b> & ñ');assert.deepEqual([ws.D1.v,ws.D1.z],[0.643,'0.0%']);assert.equal(ws.E1.t,'e');assert.equal(ws.F1.d,true);assert.equal(ws.G1.v,true);
  assert.deepEqual(XLSX_LITE.utils.sheet_to_json(ws)[0].slice(0,5),['Hola mundo','','<b> & ñ',0.643,null]);}
{ // Fechas 1904
  const f=await build(['<row r="1"><c r="A1" s="2"><v>0</v></c></row>'],{wbExtra:'<workbookPr date1904="1"/>'});const b=await readXlsx(f,JSZip);
  const d=XLSX_LITE.SSF.parse_date_code(b.Sheets.H1.A1.v);assert.deepEqual([d.y,d.m,d.d],[1904,1,1]);}
{ // <si/> vacío no desplaza los índices de texto
  const z=new JSZip();z.file('xl/workbook.xml','<workbook xmlns:r="r"><sheets><sheet name="H" sheetId="1" r:id="rId1"/></sheets></workbook>');z.file('xl/_rels/workbook.xml.rels','<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>');
  z.file('xl/sharedStrings.xml','<sst><si/><si><t>B</t></si></sst>');z.file('xl/worksheets/sheet1.xml','<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row></sheetData></worksheet>');
  const b=await readXlsx(await z.generateAsync({type:'uint8array'}),JSZip);assert.equal(b.Sheets.H.A1.v,'');assert.equal(b.Sheets.H.B1.v,'B');}
await assert.rejects(readXlsx(new TextEncoder().encode('no es zip'),JSZip),/No es un archivo \.xlsx/);
await assert.rejects(readXlsx(new Uint8Array(LIMITS.fileBytes+1),JSZip),/supera/);
assert.equal(decodeXml('&#x41;&#66;&quot;'),'AB"');assert.equal(isDateFormat('0.0%'),false);assert.equal(isDateFormat('mm-dd-yy'),true);assert.equal(isDateFormat('"Día" 0'),false);
{ // Muchas celdas: se detiene con error claro (sin colgarse)
  const many=Array.from({length:LIMITS.cellsPerSheet+1},(_,i)=>`<c r="A${(i%LIMITS.maxRow)+1}"><v>1</v></c>`).join('');
  const t=Date.now();await assert.rejects(readXlsx(await build([`<row>${many}</row>`]),JSZip),/demasiadas celdas/);assert(Date.now()-t<20000);}
console.log('xlsx-lite OK: libro real 60 hojas (42 / 13 / 5, lote 2629 con 4 submuestras), prototipo protegido, textos y fechas, archivos no .xlsx y límites.');