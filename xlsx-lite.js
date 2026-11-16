/* Lector mínimo de .xlsx para el importador RG-CL-001 (auditoría 23-10-2026, h3).
 * Reemplaza a SheetJS 0.18.5 (CVE-2023-30533 contaminación de prototipo, CVE-2024-22363 ReDoS) en la lectura
 * de archivos que suben los usuarios. Usa JSZip 3.10.2 (ya incluido en assets/) y no ejecuta nada del archivo:
 *  - Solo lee valores en caché, tipos y formato numérico de cada celda (no evalúa fórmulas, no lee macros).
 *  - Guarda las celdas en Map / objetos sin prototipo: un nombre como «__proto__» no puede contaminar nada.
 *  - Límites contra archivos bomba: 25 MB comprimido, 200 hojas, 40 MB de XML por hoja, 200.000 celdas por hoja.
 * Devuelve la misma forma que usa parseRg001Sheet: {SheetNames, Sheets} y un adaptador XLSX compatible
 * (utils.sheet_to_json con header:1, SSF.parse_date_code).
 */
export const LIMITS={fileBytes:25*1024*1024,sheets:200,sheetXmlChars:40*1024*1024,cellsPerSheet:200000,maxRow:5000,maxCol:200};
const ENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};
export function decodeXml(s){return String(s).replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g,(_,e)=>e[0]==='#'?String.fromCodePoint(e[1]==='x'?parseInt(e.slice(2),16):parseInt(e.slice(1),10)):ENT[e])}
const attr=(tag,name)=>{const m=tag.match(new RegExp(`\\s${name}="([^"]*)"`));return m?decodeXml(m[1]):null};
// Texto de <si>/<is>: concatena <t> de corridas, sin las guías fonéticas <rPh>.
const richText=x=>{let out='';const clean=x.replace(/<rPh\b[\s\S]*?<\/rPh>/g,'');for(const m of clean.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>|<t(?:\s[^>]*)?\/>/g))out+=decodeXml(m[1]??'');return out};
const BUILTIN_FMT={0:'General',1:'0',2:'0.00',3:'#,##0',4:'#,##0.00',9:'0%',10:'0.00%',11:'0.00E+00',12:'# ?/?',13:'# ??/??',14:'m/d/yy',15:'d-mmm-yy',16:'d-mmm',17:'mmm-yy',18:'h:mm AM/PM',19:'h:mm:ss AM/PM',20:'h:mm',21:'h:mm:ss',22:'m/d/yy h:mm',37:'#,##0 ;(#,##0)',38:'#,##0 ;[Red](#,##0)',39:'#,##0.00;(#,##0.00)',40:'#,##0.00;[Red](#,##0.00)',45:'mm:ss',46:'[h]:mm:ss',47:'mmss.0',48:'##0.0E+0',49:'@'};
export function colToNum(c){let n=0;for(const ch of c)n=n*26+(ch.charCodeAt(0)-64);return n}
export function isDateFormat(z){if(!z)return false;const s=String(z).replace(/"[^"]*"/g,'').replace(/\[[^\]]*\]/g,'').replace(/\\./g,'');return /[dmy]/i.test(s)&&!/^[#0.,%\s]*$/.test(s)}
function normPath(base,target){if(target.startsWith('/'))return target.slice(1);const parts=base.split('/');parts.pop();for(const p of target.split('/')){if(p==='..')parts.pop();else if(p&&p!=='.')parts.push(p)}return parts.join('/')}
export async function readXlsx(buffer,JSZip){
 const size=buffer?.byteLength??buffer?.length??0;
 if(size>LIMITS.fileBytes)throw Error(`El archivo supera ${LIMITS.fileBytes/1048576} MB`);
 const head=new Uint8Array(buffer instanceof ArrayBuffer?buffer:buffer.buffer??buffer).subarray(0,4);
 if(!(head[0]===0x50&&head[1]===0x4b))throw Error('No es un archivo .xlsx (Excel 2007 o posterior). Abra el archivo en Excel y guárdelo como .xlsx.');
 const zip=await JSZip.loadAsync(buffer);
 const text=async(path,max=LIMITS.sheetXmlChars)=>{const f=zip.file(path);if(!f)return null;const declared=f._data?.uncompressedSize;if(typeof declared==='number'&&declared>max*4)throw Error(`Parte demasiado grande en el archivo: ${path}`);const s=await f.async('string');if(s.length>max)throw Error(`Parte demasiado grande en el archivo: ${path}`);return s};
 const wbXml=await text('xl/workbook.xml');if(!wbXml)throw Error('El archivo no contiene xl/workbook.xml');
 const relsXml=await text('xl/_rels/workbook.xml.rels')||'';
 const rels=Object.create(null);for(const m of relsXml.matchAll(/<Relationship\b[^>]*>/g)){const id=attr(m[0],'Id'),t=attr(m[0],'Target');if(id&&t)rels[id]=normPath('xl/workbook.xml',t)}
 const date1904=/<workbookPr\b[^>]*\bdate1904="(1|true)"/.test(wbXml);
 const sheets=[];for(const m of wbXml.matchAll(/<sheet\b[^>]*>/g)){const name=attr(m[0],'name'),rid=attr(m[0],'r:id')??attr(m[0],'id');if(name!==null&&rid&&rels[rid])sheets.push({name,path:rels[rid]})}
 if(sheets.length>LIMITS.sheets)throw Error(`El archivo tiene más de ${LIMITS.sheets} hojas`);
 const sst=[];const sstXml=await text('xl/sharedStrings.xml');if(sstXml)for(const m of sstXml.matchAll(/<si\b([^>]*?)(?:\/>|>([\s\S]*?)<\/si>)/g))sst.push(richText(m[2]??''));
 const stXml=await text('xl/styles.xml')||'';const fmts=Object.assign(Object.create(null),BUILTIN_FMT);
 for(const m of stXml.matchAll(/<numFmt\b[^>]*>/g)){const id=attr(m[0],'numFmtId'),code=attr(m[0],'formatCode');if(id!==null&&code!==null)fmts[id]=code}
 const xfs=[];const cellXfs=stXml.match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/);if(cellXfs)for(const m of cellXfs[1].matchAll(/<xf\b[^>]*>/g))xfs.push(fmts[attr(m[0],'numFmtId')??'0']??'General');
 const Sheets=Object.create(null),SheetNames=[];
 for(const sh of sheets){const xml=await text(sh.path);if(xml===null)continue;const ws=Object.create(null);let count=0,maxR=0,maxC=0;
  for(const m of xml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
   const a=m[1],body=m[2]||'';const ref=attr(a,'r');if(!ref)continue;const rc=ref.match(/^([A-Z]{1,3})(\d{1,7})$/);if(!rc)continue;
   const r=Number(rc[2]),c=colToNum(rc[1]);if(r>LIMITS.maxRow||c>LIMITS.maxCol)continue;
   if(++count>LIMITS.cellsPerSheet)throw Error(`La hoja «${sh.name}» tiene demasiadas celdas`);
   const t=attr(a,'t')||'n',s=Number(attr(a,'s')||0),z=xfs[s]??'General';const vm=body.match(/<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/);const raw=vm?decodeXml(vm[1]):null;const hasF=/<f\b/.test(body);
   let cell=null;
   if(t==='s'){if(raw!==null){const i=Number(raw);cell={t:'s',v:Number.isInteger(i)&&i>=0&&i<sst.length?sst[i]:''}}}
   else if(t==='inlineStr'){const is=body.match(/<is>([\s\S]*?)<\/is>/);cell={t:'s',v:is?richText(is[1]):''}}
   else if(t==='str'){if(raw!==null)cell={t:'s',v:raw}}
   else if(t==='b'){if(raw!==null)cell={t:'b',v:raw==='1'}}
   else if(t==='e'){cell={t:'e',v:raw??'#ERROR',w:raw??'#ERROR'}}
   else if(raw!==null&&raw!==''){const n=Number(raw);if(Number.isFinite(n))cell={t:'n',v:n,z}}
   if(cell&&cell.t==='n')cell.w=/%/.test(z)?String(+(cell.v*100).toPrecision(12))+'%':String(+cell.v.toPrecision(12));
   if(cell){if(hasF)cell.f=true;if(cell.t==='n'&&isDateFormat(z)&&n1904ok(cell.v)){cell.d=true;if(date1904)cell.v+=1462}ws[ref]=cell;if(r>maxR)maxR=r;if(c>maxC)maxC=c}
  }
  ws['!dims']={rows:maxR,cols:maxC};if(maxR&&maxC)ws['!ref']='A1:'+COL(maxC)+maxR;ws['!date1904']=date1904;Sheets[sh.name]=ws;SheetNames.push(sh.name)}
 return {SheetNames,Sheets};
}
const n1904ok=v=>v>=0&&v<2958466;
const COL=n=>{let s='';while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
/** Adaptador con la parte de la API de SheetJS que usa parseRg001Sheet. */
export const XLSX_LITE={
 utils:{decode_range(ref){const [a,b=a]=String(ref).split(':');const p=x=>{const m=/^([A-Z]{1,3})(\d+)$/.exec(x);return {c:colToNum(m[1])-1,r:Number(m[2])-1}};return {s:p(a),e:p(b)}},  encode_cell({r,c}){return COL(c+1)+(r+1)},sheet_to_json(ws){const {rows=0,cols=0}=ws['!dims']||{};const out=[];for(let r=1;r<=rows;r++){const row=new Array(cols).fill(null);for(let c=1;c<=cols;c++){const cell=ws[COL(c)+r];if(!cell)continue;row[c-1]=cell.t==='e'?null:cell.v}out.push(row)}return out}},
 SSF:{parse_date_code(v){const d=new Date(Date.UTC(1899,11,30)+Math.floor(v)*86400000);return {y:d.getUTCFullYear(),m:d.getUTCMonth()+1,d:d.getUTCDate()}}}
};