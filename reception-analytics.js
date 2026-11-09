/* RG-CL-001: importación de todas las hojas, indicadores independientes y búsqueda.
 * Porcentajes (auditoría 23-10-h2): se decide con el FORMATO de la celda, no adivinando por el valor.
 *  - Celda numérica con formato % (las de la plantilla: 0.0%) → valor × 100 (0,643 → 64,3 %).
 *  - Texto con «%» («1 %», «64,3%») → el número tal como está escrito.
 *  - Número SIN formato %: > 1 y ≤ 100 se toma como porcentaje escrito; 0 es 0; entre 0 y 1 (excluido 0)
 *    es AMBIGUO (¿0,01 = 1 % o 0,01 %?) → no se usa en promedios y queda como alerta del lote.
 *  - Errores de fórmula (#DIV/0!…) y valores fuera de 0–100 % → no se usan, con alerta.
 */
const COLS='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const RG001_PERCENT_CELLS={mariposas:'B44',cuartos:'C44',cuartillos:'E44',extraLight:'C56',light:'D56',lightAmbar:'E56',ambar:'F56',yellowI:'G56',yellowII:'H56',defectos:'L63',humedadFinal:'L12',rendimiento:'D39'};
export function parseRg001Sheet(sheet, XLSX, sheetName=''){
 const rows=XLSX.utils.sheet_to_json(sheet,{header:1,raw:true,defval:null});
 const addr=(r,c)=>`${COLS[c-1]}${r}`;
 const cellObj=(r,c)=>(sheet&&typeof sheet==='object'&&sheet[addr(r,c)])||null;
 const cell=(r,c)=>rows[r-1]?.[c-1]??null;
 const val=(r,c)=>{const v=cell(r,c);return typeof v==='string'?v.trim():v};
 const labeled=(r,c,next)=>{const raw=val(r,c);if(typeof raw==='string'){const m=raw.match(/:\s*(.+)$/);if(m&&m[1].trim())return m[1].trim()}return val(r,next)};
 const number=(v)=>{if(typeof v==='number'&&Number.isFinite(v))return v;if(typeof v==='string'){const t=v.trim().replace(/%/g,'').replace(/\s/g,'').replace(',','.');if(/^-?\d+(\.\d+)?$/.test(t))return Number(t)}return null};
 const alertas=[];
 const pct=(r,c,label)=>{
  const o=cellObj(r,c),v=val(r,c),a=addr(r,c);
  if(o?.t==='e'||/^#(DIV\/0!|VALUE!|REF!|N\/A|NUM!|NAME\?|NULL!)/.test(String(v??o?.w??''))){alertas.push(`${label} (${a}): error de fórmula, no se usa`);return null}
  if(v===null||v==='')return null;
  const fmt=`${o?.z??''} ${o?.w??''}`;
  let n=null;
  if(typeof v==='string'){n=number(v);if(n===null)return null;if(!/%/.test(v)&&n!==0&&!(n>1&&n<=100)){alertas.push(`${label} (${a}): «${v}» sin %, ambiguo; no se usa`);return null}}
  else if(typeof v==='number'){
   if(/%/.test(fmt))n=v*100;
   else if(v===0)n=0;
   else if(v>1&&v<=100)n=v;
   else{alertas.push(`${label} (${a}): ${String(v).replace('.',',')} sin formato %, ambiguo (¿${String(+(v*100).toFixed(4)).replace('.',',')} % o ${String(v).replace('.',',')} %?); no se usa`);return null}
  } else return null;
  if(!Number.isFinite(n)||n<0||n>100.0001){alertas.push(`${label} (${a}): ${String(+n.toFixed(2)).replace('.',',')} % fuera de 0–100; no se usa`);return null}
  return Math.min(n,100);
 };
 const date=(v)=>{if(v instanceof Date)return v.toISOString().slice(0,10);if(typeof v==='number'&&v>35000&&v<90000){const d=XLSX.SSF.parse_date_code(v);return d?`${d.y}-${String(d.m).padStart(2,'0')}-${String(d.d).padStart(2,'0')}`:''}const s=String(v??'').trim();const m=s.match(/\b(0?[1-9]|[12]\d|3[01])[-\/](0?[1-9]|1[0-2])[-\/](20\d\d)\b/);return m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:/^20\d\d-\d\d-\d\d/.test(s)?s.slice(0,10):''};
 const loteRaw=labeled(14,5,7);let lote=String(loteRaw??'').match(/\b\d{3,8}\b/)?.[0]||'';
 // 09-11-2026: si la celda «Nº RECEPCION» está vacía o mal digitada («SI»), se usa el número del nombre de la pestaña (p. ej. «LOTE 2555», «L2637-2»), con alerta.
 const fromTab=!lote?(String(sheetName).match(/\d{3,8}/)||[])[0]||'':'';if(fromTab)lote=fromTab;
 const producer=labeled(11,1,2);const variety=labeled(13,1,2);
 const data={lote,fecha:date(labeled(14,1,2)),productor:String(producer??'').slice(0,160),variedad:String(variety??'').slice(0,80),
 presentacion:{mariposas:pct(44,2,'Mariposas'),cuartos:pct(44,3,'Cuartos'),cuartillos:pct(44,5,'Cuartillos')},
 color:{extraLight:pct(56,3,'Extra Light'),light:pct(56,4,'Light'),lightAmbar:pct(56,5,'Light Ámbar'),ambar:pct(56,6,'Ámbar'),yellowI:pct(56,7,'Yellow I'),yellowII:pct(56,8,'Yellow II')},
 defectos:pct(63,12,'Defectos'),humedadFinal:pct(12,12,'Humedad final'),rendimiento:pct(39,4,'Rendimiento'),
 muestraPepaGr:number(val(43,6)),observaciones:String(labeled(66,1,2)??'').replace(/^OBSERVACIONES:?\s*/i,'').slice(0,1000)};
 if(fromTab)alertas.unshift(`Nº de recepción tomado del nombre de la pestaña («${String(sheetName).slice(0,40)}»): la celda G14 está ${loteRaw===null||loteRaw===undefined||String(loteRaw).trim()===''?'vacía':`con «${String(loteRaw).slice(0,20)}»`}`);
 data.alertas=alertas.slice(0,30).map(x=>x.slice(0,200));
 // Evita convertir hojas de fotos, plantillas vacías y cálculos #DIV/0! en registros.
 const hasAnalysis=Boolean(data.muestraPepaGr>0&&Object.values(data.presentacion).some(v=>v!==null));
 const valid=Boolean(data.lote&&data.fecha&&hasAnalysis);
 const shown=v=>v===null||v===undefined||v===''?'vacío':`«${String(v instanceof Date?v.toISOString().slice(0,10):v).slice(0,30)}»`;
 // Una hoja CON análisis pero sin N° de recepción o con fecha ilegible no se adivina: se informa para corregir el Excel.
 const fix=hasAnalysis&&!valid?(!data.lote?(loteRaw===null||loteRaw===undefined||loteRaw===''?'tiene análisis pero falta el N° de recepción (G14 vacío)':`tiene análisis pero el N° de recepción no es válido (G14 ${shown(loteRaw)}; se esperan 3 a 8 dígitos)`):`tiene análisis pero la fecha de B14 es ilegible (${shown(labeled(14,1,2))})`):'';
 return {valid,needsFix:Boolean(fix),data,reason:fix||(!data.lote?'Sin lote':!data.fecha?'Sin fecha':!(data.muestraPepaGr>0)?'Sin muestra de pepa válida':'Sin resultados de presentación')};
}
export function summarizeRg001(items){
 const keys=[['presentacion','mariposas'],['presentacion','cuartos'],['presentacion','cuartillos'],['color','extraLight'],['color','light'],['color','lightAmbar'],['color','ambar'],['color','yellowI'],['color','yellowII'],['','defectos'],['','humedadFinal'],['','rendimiento']];
 const out={count:items.length,metrics:{}};
 for(const [group,key] of keys){const values=items.map(r=>group?r[group]?.[key]:r[key]).filter(v=>typeof v==='number'&&Number.isFinite(v));out.metrics[key]={value:values.length?values.reduce((a,b)=>a+b,0)/values.length:null,n:values.length}}
 return out;
}
/** ID estable por HOJA analizada. Un mismo lote y fecha puede tener varias hojas distintas (camiones,
 * calibres, submuestras: «SN FCO 1.1»…«1.4»); cada una es un análisis propio y NO se descarta.
 * Reimportar el mismo archivo actualiza los mismos documentos (no duplica). */
export function sheetSlug(name){return String(name??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'hoja'}
export function analysisId(data,hoja){return `rg001_${data.fecha}_${data.lote}_${sheetSlug(hoja)}`}
/** Compara dos extracciones del mismo lote y fecha (hojas repetidas). */
export function sameAnalysis(a,b){const pick=x=>JSON.stringify([x.presentacion,x.color,x.defectos,x.humedadFinal,x.rendimiento,x.muestraPepaGr]);return pick(a)===pick(b)}
/** Importación tolerante a fallos: guarda cada lote por separado, sigue ante errores y devuelve el detalle exacto. */
export async function importRg001(items,{save,verify,timeoutMs=30000,onProgress=()=>{}}){
 const results=[];let i=0;
 const withTimeout=(p)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(Object.assign(new Error(`sin confirmación del servidor en ${timeoutMs/1000} s`),{code:'timeout'})),timeoutMs))]);
 for(const it of items){i++;onProgress(i,items.length);
  const r={hoja:it.hoja,lote:it.data.lote,fecha:it.data.fecha,id:analysisId(it.data,it.hoja),alertas:it.data.alertas?.length||0};
  try{await withTimeout(save(it.data,{hoja:it.hoja},r.id));r.estado='guardado'}catch(e){r.estado=e?.code==='timeout'?'sin confirmar':'fallido';r.motivo=String(e?.code&&e.code!=='timeout'?`${e.code}: ${e.message}`:e?.message||e).slice(0,300)}
  results.push(r)}
 // Lectura desde el servidor (no desde la caché) de lo que se informó como guardado o sin confirmar.
 if(verify)for(const r of results){if(r.estado==='fallido')continue;try{const ok=await withTimeout(verify(r.id,r));if(ok===true)r.estado='verificado';else{r.motivo=(r.motivo?r.motivo+' · ':'')+(ok||'no coincide en el servidor');r.estado=r.estado==='guardado'?'fallido':r.estado}}catch(e){r.motivo=(r.motivo?r.motivo+' · ':'')+`verificación: ${e?.message||e}`;if(r.estado==='guardado')r.estado='sin confirmar'}}
 return results;
}
export function importReportCsv(meta,rows){
 const q=v=>{const s=String(v??'');return /[";\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s};
 const head=[['Archivo',meta.archivo],['SHA-256',meta.sha256],['Importado por',meta.por],['Fecha',meta.fecha],['Original respaldado',meta.storageRef||'NO'],[]];
 const body=[['Hoja','Lote','Fecha','Resultado','Detalle','Alertas'],...rows.map(r=>[r.hoja,r.lote||'',r.fecha||'',r.estado,r.motivo||'',r.detalleAlertas||''])];
 return '﻿'+[...head,...body].map(r=>r.map(q).join(';')).join('\r\n');
}