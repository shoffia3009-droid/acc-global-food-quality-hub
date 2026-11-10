// Libro completo: varias recepciones en un solo Excel, una pestaña por recepción, con el formato original.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {buildBook,safeSheetName,rewriteSheetXml} from '../workbook-merge.js';
import {buildRg063Workbook} from '../reception-records.js';
async function loadJSZip(){try{return (await import('jszip')).default}catch{const ctx={module:{exports:{}},setTimeout,clearTimeout,Uint8Array,ArrayBuffer,Promise};ctx.exports=ctx.module.exports;ctx.self=ctx;ctx.window=ctx;vm.runInNewContext(readFileSync(new URL('../assets/jszip.min.js',import.meta.url),'utf8'),ctx);return ctx.module.exports.loadAsync?ctx.module.exports:ctx.JSZip}}
const JSZip=await loadJSZip();
let XLSX=null;try{XLSX=createRequire(import.meta.url)(process.env.QH_E2E_DEPS?process.env.QH_E2E_DEPS+'/node_modules/xlsx':'xlsx')}catch{}
const t001=readFileSync(new URL('../assets/reception-templates/TEMPLATE_RG-CL-001.xlsx',import.meta.url));
const t063=readFileSync(new URL('../assets/reception-templates/TEMPLATE_RG-CL-063.xlsx',import.meta.url));
let pass=0;const ok=(c,m)=>{assert.ok(c,m);pass++};

// Nombres de pestaña válidos y sin repetir.
const used=new Set();ok(safeSheetName('LOTE 12',used)==='LOTE 12','nombre simple');ok(safeSheetName('lote 12',used)==='lote 12 (2)','repetido (sin distinguir mayúsculas)');
ok(safeSheetName('A/B:C*D?[x]',used)==='A-B-C-D--x-','caracteres prohibidos');ok(safeSheetName('x'.repeat(40),used).length===31,'máx. 31');

// Textos compartidos pasan a la celda y los estilos se remapean.
const rw=rewriteSheetXml('<sheetData><row r="1" s="2"><c r="A1" s="1" t="s"><v>0</v></c><c r="B1" s="2"><v>5</v></c></row></sheetData>',{xf:[0,7,9],dxf:[],sst:['<t>Hola</t>'],keepRel:()=>false});
ok(rw.includes('<c r="A1" s="7" t="inlineStr"><is><t>Hola</t></is></c>'),'texto compartido → celda');ok(rw.includes('<c r="B1" s="9"><v>5</v></c>')&&rw.includes('<row r="1" s="9">'),'estilos remapeados');

// Libro real: 3 hojas del 01 original (de un mismo archivo, leído una vez) + una 063 completada por la app.
const zip001=await JSZip.loadAsync(t001);const names=[...(await zip001.file('xl/workbook.xml').async('string')).matchAll(/<sheet\s[^>]*name="([^"]+)"/g)].map(m=>m[1]);
const lots=names.filter(n=>n!=='PLANTILLA').slice(0,2);
let loads=0;const orig={load:async()=>{loads++;return {bytes:t001}}};
const r063=await buildRg063Workbook(t063,{productor:'Productor Prueba',fecha:'2026-11-10',lote:'L-063-77',humedadPepa:'5,4',condicion:'A',realizadoPor:'QC'},JSZip);
const sources=[{name:'PLANTILLA',sheet:'PLANTILLA',key:'orig',...orig},...lots.map(n=>({name:n,sheet:n,key:'orig',...orig})),{name:'LOTE L-063-77',load:async()=>({bytes:r063})},{name:'Rota',load:async()=>({bytes:new Uint8Array([1,2,3])})}];
const progress=[];const book=await buildBook(JSZip,sources,{onProgress:(i,n)=>progress.push(i)});
ok(book.sheets===4,'4 pestañas armadas');ok(book.skipped.length===1&&book.skipped[0].name==='Rota','la fuente dañada se informa y no bloquea el libro');ok(loads===1,'el Excel original se lee una sola vez');ok(progress.at(-1)===sources.length,'avance informado');

// Paquete coherente: cada parte referenciada existe, cada estilo existe y cada parte tiene su tipo de contenido.
const z=await JSZip.loadAsync(book.bytes);const read=p=>z.file(p).async('string');
const ct=await read('[Content_Types].xml');const styles=await read('xl/styles.xml');const nXf=Number(/<cellXfs count="(\d+)"/.exec(styles)[1]);
ok(nXf===(styles.match(/<cellXfs[\s\S]*?<\/cellXfs>/)[0].match(/<xf\b/g)||[]).length,'conteo de estilos correcto');
for(const f of Object.keys(z.files).filter(f=>!z.files[f].dir)){
 if(/\.rels$/.test(f)){const base=f.replace(/_rels\/|\.rels$/g,'');for(const m of (await read(f)).matchAll(/<Relationship\s[^>]*\/>/g)){if(/TargetMode="External"/.test(m[0]))continue;const tg=/Target="([^"]+)"/.exec(m[0])[1];const parts=(f==='_rels/.rels'?'':base).split('/').slice(0,-1);for(const s of tg.split('/')){if(s==='..')parts.pop();else if(s!=='.')parts.push(s)}ok(z.file(parts.join('/')),`${f} → ${parts.join('/')} existe`)}}
 if(/^xl\/(worksheets|drawings)\/[^/]+\.xml$/.test(f))ok(ct.includes(`PartName="/${f}"`),`tipo de contenido de ${f}`);
 if(/^xl\/worksheets\/[^/]+\.xml$/.test(f)){const x=await read(f);ok(!/t="s"/.test(x),`${f} sin textos compartidos huérfanos`);for(const m of x.matchAll(/\ss="(\d+)"/g))assert.ok(Number(m[1])<nXf,`${f} estilo ${m[1]} existe`);ok(/<mergeCell\b/.test(x),`${f} conserva celdas combinadas`)}
}
ok(Object.keys(z.files).some(f=>/^xl\/media\//.test(f)),'logos copiados');
ok((await read('xl/workbook.xml')).includes('name="LOTE L-063-77"'),'pestaña con el nombre del lote');

if(XLSX){const wb=XLSX.read(book.bytes,{type:'buffer'});ok(wb.SheetNames.length===4&&wb.SheetNames[0]==='PLANTILLA','SheetJS lee el libro');
 const src=XLSX.read(t001,{type:'buffer'});for(const n of lots){const a=src.Sheets[n],b=wb.Sheets[n];let same=0,tot=0;for(const k of Object.keys(a).filter(k=>k[0]!=='!')){tot++;if(String(a[k].v)===String(b[k]?.v))same++}ok(tot>0&&same===tot,`hoja ${n}: ${same}/${tot} valores idénticos al original`)}
 const s63=wb.Sheets['LOTE L-063-77'];ok(String(s63.B12?.v)==='L-063-77'&&String(s63.D5?.v)==='Productor Prueba','datos de la recepción en la pestaña 063')}
else console.log('· SheetJS no disponible: se omiten las comparaciones de valores');
process.env.QH_BOOK_OUT&&(await import('node:fs')).writeFileSync(process.env.QH_BOOK_OUT,book.bytes);
console.log(`workbook-merge: ${pass} comprobaciones OK`);
