import {readXlsx,XLSX_LITE} from './xlsx-lite.js';
// Dashboard RG-CL-063 · Almendra sin cáscara (09-11-2026).
// Indicadores clave definidos por la Jefatura de Calidad: rayada leve, rayada grave, unidades por onza,
// unidades en 100 g y calibre. Humedad contra la tolerancia 5–6 % impresa en la planilla RG-CL-063 (celda Q6).
// Criterios propios de almendra: no se copian los de nuez.
import {RG063_DEFECTS,calculateRg063Total} from './reception-records.js';

export const HUM_MIN=5,HUM_MAX=6;
export const KEY_FIELDS=[['unidadesOnza','Unidades por onza','unid/oz'],['unidades100g','Unidades en 100 g','unid/100 g'],['rayadaLeve','Rayada leve','%'],['rayadaGrave','Rayada grave','%']];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim();
export const num=v=>{if(v===null||v===undefined||String(v).trim()==='')return null;const n=Number(String(v).replace('%','').replace(',','.').trim());return Number.isFinite(n)?n:null};
const fmt=(v,d=1)=>v===null||!Number.isFinite(v)?'—':v.toFixed(d).replace('.',',');
const dmy=iso=>/^\d{4}-\d{2}-\d{2}/.test(iso||'')?`${iso.slice(8,10)}-${iso.slice(5,7)}-${iso.slice(0,4)}`:'—';

// ---------- Datos del registro ----------
// «Rayadas» de la planilla = rayada leve + rayada grave cuando se informan por separado (no se cuenta dos veces).
// Celdas de relleno de la planilla («-», «_», «0», «0.0%») no son datos.
export const filler=v=>/^\s*([-_–—.]+|0+([.,]0+)?%?)?\s*$/.test(String(v??''));
export function almondRow(r){
 const leve=num(r.rayadaLeve),grave=num(r.rayadaGrave);const rayadas=leve!==null||grave!==null?(leve||0)+(grave||0):num(r.rayadas);
 const hum=num(r.humedadPepa);
 return {id:r.id,lote:String(r.lote??''),fecha:String(r.fecha??'').slice(0,10),productor:String(r.productor??r.proveedor??''),variedad:filler(r.variedad)?'':String(r.variedad).trim(),calibre:filler(r.calibre)?'':String(r.calibre).trim(),
  unidadesOnza:num(r.unidadesOnza),unidades100g:num(r.unidades100g),rayadaLeve:leve,rayadaGrave:grave,rayadas,humedad:hum,humOut:hum!==null&&(hum<HUM_MIN||hum>HUM_MAX),
  total:calculateRg063Total({...r,rayadas:rayadas??r.rayadas}),condicion:String(r.condicion??''),estado:String(r.estado??''),origen:r.importado?.archivo?'Excel':'App',
  defects:Object.fromEntries(RG063_DEFECTS.map(([k])=>[k,k==='rayadas'?rayadas:num(r[k])]))};
}
export function filterRows(rows,f={}){return rows.filter(x=>(!f.from||x.fecha>=f.from)&&(!f.to||x.fecha<=f.to)&&(!f.lote||norm(x.lote).includes(norm(f.lote)))&&(!f.productor||norm(x.productor).includes(norm(f.productor)))&&(!f.variedad||x.variedad===f.variedad)&&(!f.calibre||x.calibre===f.calibre))}
export function stats(vals){const v=vals.filter(x=>x!==null&&Number.isFinite(x));return v.length?{n:v.length,avg:v.reduce((a,b)=>a+b,0)/v.length,min:Math.min(...v),max:Math.max(...v)}:{n:0,avg:null,min:null,max:null}}

// ---------- Lectura del Excel RG-CL-063 por TÍTULOS de columna (sirve para distintas versiones de la planilla) ----------
const HEADER_MAP=[[/rayad\w* grave|grave.*rayad/,'rayadaGrave'],[/rayad\w* leve|leve.*rayad/,'rayadaLeve'],[/^rayad/,'rayadas'],[/onza|\boz\b/,'unidadesOnza'],[/100 ?g|100 ?grs?|en 100/,'unidades100g'],
 [/^producto$/,'producto'],[/^lote$|n.? ?lote/,'lote'],[/humedad/,'humedadPepa'],[/^variedad$/,'variedad'],[/^calibre/,'calibre'],[/gemela/,'gemelas'],[/deshidratada leve/,'deshidratadaLeve'],[/deshidratada grave/,'deshidratadaGrave'],
 [/punta goma/,'puntaGoma'],[/^goma$/,'goma'],[/fuera de color/,'fueraDeColor'],[/^mancha/,'mancha'],[/mezcla/,'mezclaVariedad'],[/partida/,'partidas'],[/hongo inactivo/,'hongoInactivo'],[/hongo activo/,'hongoActivo'],
 [/tela/,'danoInsectoTela'],[/chicharo/,'danoInsectoChicharo'],[/orificio/,'danoInsectoOrificio'],[/insecto/,'danoInsecto'],[/rancid/,'rancidez'],[/impureza/,'impurezas'],[/materia extra/,'materiaExtrana'],[/condici/,'condicion'],[/observacion/,'observacionesFila'],[/total defecto/,'totalDefectosExcel']];
const PERCENT=new Set([...RG063_DEFECTS.map(([k])=>k),'danoInsectoTela','danoInsectoChicharo','danoInsectoOrificio','humedadPepa','rayadaLeve','rayadaGrave','totalDefectosExcel']);
function cellText(ws,XLSX,r,c){const x=ws[XLSX.utils.encode_cell({r,c})];return x?String(x.w??x.v??'').trim():''}
function cellValue(ws,XLSX,r,c,key){const x=ws[XLSX.utils.encode_cell({r,c})];if(!x||x.v===null||x.v===undefined||String(x.v).trim()==='')return null;
 if(PERCENT.has(key)){if(typeof x.v==='number'){const pct=/%/.test(String(x.z||''))||/%/.test(String(x.w||''));return pct?Math.round(x.v*100000)/1000:x.v}return num(x.v)}
 if(['unidadesOnza','unidades100g'].includes(key))return typeof x.v==='number'?x.v:num(x.v);
 return String(x.w??x.v).trim()}
function parseDate(x){if(!x)return '';if(x.v instanceof Date)return x.v.toISOString().slice(0,10);if(typeof x.v==='number'&&x.v>30000&&x.v<80000){const d=new Date(Math.round((x.v-25569)*86400000));return d.toISOString().slice(0,10)}
 const m=String(x.w??x.v).trim().match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/);if(!m)return '';const y=m[3].length===2?'20'+m[3]:m[3];const iso=`${y}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;return /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(iso)?iso:''}
const timeText=x=>{if(!x||x.v===null||x.v===undefined)return '';if(typeof x.v==='number'&&x.v>=0&&x.v<1){const m=Math.round(x.v*1440);return `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`}const t=String(x.w??x.v).trim();const m=t.match(/^(\d{1,2})[:.](\d{2})/);return m?`${m[1].padStart(2,'0')}:${m[2]}`:t};
const blank=t=>!t||/^[-–—\s]+$/.test(t);
function sheetExtras(ws,XLSX,range,hr){
 const out={};const cell=(r,c)=>ws[XLSX.utils.encode_cell({r,c})];const txt=(r,c)=>{const x=cell(r,c);return x?String(x.w??x.v??'').trim():''};
 let r0=-1;for(let r=hr+1;r<=Math.min(range.e.r,hr+60)&&r0<0;r++)for(let c=range.s.c;c<=Math.min(range.e.c,10);c++)if(norm(txt(r,c)).startsWith('verificacion pesaje')){r0=r;break}
 if(r0>=0){let pesoRow=0;
  for(let r=r0;r<=Math.min(range.e.r,r0+4);r++){const labels=[];for(let c=range.s.c;c<=Math.min(range.e.c,40);c++){const t=norm(txt(r,c));if(t==='hora'||t==='peso')labels.push([c,t])}
   if(!labels.length)continue;const kind=labels[0][1];const suffix=kind==='hora'?'Hora':(pesoRow++===0?'Peso1_':'Peso2_');
   // Bloque izquierdo: las 8 columnas antes de la 2.ª etiqueta (en la plantilla G–N); bloque derecho: las 8 siguientes a su etiqueta (P–W).
   // Plantilla oficial (etiquetas en E y P): mismas columnas que escribe la app (G–N y Q,R,S,V,W,X,Y,Z; T y U no existen en la hoja).
   const range8=(f)=>Array.from({length:8},(_,j)=>f+j);
   const blocks=labels.length>1&&labels[0][0]===4&&labels[1][0]===15?[range8(6),[16,17,18,21,22,23,24,25]]
     :labels.length>1?[range8(labels[1][0]-8),range8(labels[1][0]+1)]:[range8(labels[0][0]+1)];
   blocks.forEach((cols,side)=>{cols.forEach((k,j)=>{const i=j+1;const x=cell(r,k),t=txt(r,k);
     const v=kind==='hora'?timeText(x):(x&&typeof x.v==='number'&&!/[dmy]/i.test(String(x.z||''))?String(x.v):t.replace(',','.'));
     if(!blank(v))out[`pesaje${side?'Derecha':'Izquierda'}${suffix}${i}`]=v})})}
  // Observación: primer texto bajo el pesaje que no sea etiqueta; firmas: fila sobre «VERIFICADO POR» / «REALIZADO POR».
  let rFirma=-1;for(let r=r0+1;r<=Math.min(range.e.r,r0+15)&&rFirma<0;r++)for(let c=range.s.c;c<=Math.min(range.e.c,40);c++)if(/verificado por|realizado por/.test(norm(txt(r,c)))){rFirma=r;break}
  for(let r=r0+3;r<=(rFirma>0?rFirma-2:Math.min(range.e.r,r0+8));r++){const t=txt(r,range.s.c);if(t&&!/^(hora|peso|observacion(es)?:?)$/.test(norm(t))&&!blank(t)){out.observacion=t.replace(/^observaci[oó]n(es)?\s*:\s*/i,'');break}}
  // La plantilla v2 no tiene columnas para unid/oz, unid/100 g ni rayada leve/grave: la app los deja en la observación («Datos adicionales: …»). Se recuperan.
  // Notas que la app agrega sola al exportar (registros antiguos sin desglose): no son parte de la observación escrita.
  if(out.observacion){out.observacion=out.observacion.replace(/\s*·?\s*(Rayadas [\d.,]+% sin desglose leve\/grave \(anotado en RAYADA LEVE\)|Daño de insecto [\d.,]+% sin desglose \(anotado en TELA\))/g,'').replace(/^\s*·\s*/,'').trim();if(!out.observacion)delete out.observacion}
  if(out.observacion){const m=out.observacion.match(/(?:·\s*)?Datos adicionales:\s*(.+)$/i);if(m){for(const [re,k] of [[/Unid\/oz:\s*([\d.,]+)/i,'unidadesOnza'],[/Unid\/100 g:\s*([\d.,]+)/i,'unidades100g'],[/Rayada leve:\s*([\d.,]+)/i,'rayadaLeve'],[/Rayada grave:\s*([\d.,]+)/i,'rayadaGrave']]){const v=m[1].match(re);if(v)out[k]=num(v[1])}
   out.observacion=out.observacion.slice(0,m.index).replace(/\s*·\s*$/,'').trim();if(!out.observacion)delete out.observacion}}
  if(rFirma>0){let vc=-1;for(let c=range.s.c;c<=Math.min(range.e.c,40);c++)if(/verificado por/.test(norm(txt(rFirma,c)))){vc=c;break}
   const split=vc>0?Math.max(range.s.c+1,vc-4):15;
   for(let c=range.s.c;c<split;c++){const t=txt(rFirma-1,c);if(t&&!blank(t)){out.realizadoPor=t;break}}
   for(let c=split;c<=Math.min(range.e.c,40);c++){const t=txt(rFirma-1,c);if(t&&!blank(t)){out.verificadoPor=t;break}}}
 }
 return out;
}
// Lee los indicadores escritos a mano en las observaciones. Varias lecturas («109-110-108») → promedio; se guardan también las lecturas.
// «Unidades en 28 g» se toma como unidades por onza (1 onza = 28,35 g).
export function textIndicators(text){const t=String(text||'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');const out={};if(!t.trim())return out;
 const n=v=>{const x=Number(String(v).replace(',','.'));return Number.isFinite(x)?x:null};
 const lecturas=s=>(String(s).match(/\d+(?:[.,]\d+)?/g)||[]).map(n).filter(x=>x!==null&&x>0&&x<1000);
 const avg=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length*10)/10:null;
 let m=t.match(/RAYAD[AO]S?\s*(?:LEVES?)\s*:?\s*(\d+(?:[.,]\d+)?)/)||t.match(/LEVE\s*(?:RAYAD[AO]S?)\s*:?\s*(\d+(?:[.,]\d+)?)/);if(m)out.rayadaLeve=n(m[1]);
 m=t.match(/RAYAD[AO]S?\s*(?:GRAVES?|SEVERO|SEVERA)\s*:?\s*(\d+(?:[.,]\d+)?)/);if(m)out.rayadaGrave=n(m[1]);
 const NUMS='((?:\\d+(?:[.,]\\d+)?\\s*[-/;]?\\s*)+)';
 m=t.match(new RegExp(`(?:UNIDADES\\s*(?:X|POR|EN)?\\s*(?:1\\s*)?ONZA|\\bOZ\\b|UNIDADES\\s*(?:EN|POR|X)\\s*28\\s*G(?:R|RS|RAMOS)?\\.?)\\s*:?\\s*${NUMS}`));
 if(m){const l=lecturas(m[1]);if(l.length){out.unidadesOnza=avg(l);if(l.length>1)out.unidadesOnzaLecturas=l.join('-')}}
 m=t.match(new RegExp(`(?:UNIDADES\\s*(?:EN|POR|X)?\\s*100\\s*G(?:R|RS|RAMOS)?\\.?|\\bX\\s*100)\\s*:?\\s*${NUMS}`));
 if(m){const l=lecturas(m[1]);if(l.length){out.unidades100g=avg(l);if(l.length>1)out.unidades100gLecturas=l.join('-')}}
 else{m=t.match(/(\d+)\s*UNIDADES\s*(?:EN|POR)\s*100\s*G/);if(m)out.unidades100g=n(m[1])}
 return out}
export function parseRg063Sheet(ws,XLSX,sheetName=''){
 if(!ws?.['!ref'])return {rows:[],skipped:'hoja vacía'};
 const range=XLSX.utils.decode_range(ws['!ref']);let hr=-1;
 for(let r=range.s.r;r<=Math.min(range.e.r,40)&&hr<0;r++)for(let c=range.s.c;c<=Math.min(range.e.c,40);c++)if(norm(cellText(ws,XLSX,r,c))==='lote'){hr=r;break}
 if(hr<0)return {rows:[],skipped:'sin encabezado «LOTE»'};
 const cols={};for(let c=range.s.c;c<=Math.min(range.e.c,60);c++){for(const label of [cellText(ws,XLSX,hr+1,c),cellText(ws,XLSX,hr,c)]){const t=norm(label);if(!t)continue;const hit=HEADER_MAP.find(([re])=>re.test(t));if(hit&&!(hit[1] in cols)){cols[hit[1]]=c;break}}}
 const head=label=>{for(let r=range.s.r;r<hr;r++)for(let c=range.s.c;c<=Math.min(range.e.c,10);c++){if(norm(cellText(ws,XLSX,r,c)).startsWith(label)){for(let k=c+1;k<=Math.min(range.e.c,c+8);k++){const a=XLSX.utils.encode_cell({r,c:k});if(ws[a]&&String(ws[a].v??'').trim())return ws[a]}}}return null};
 const productor=head('productor'),fechaCell=head('fecha'),tamLote=head('tam');
 const fecha=parseDate(fechaCell);const mercado=(()=>{for(let r=range.s.r;r<hr;r++)for(let c=range.s.c;c<=range.e.c;c++){const t=norm(cellText(ws,XLSX,r,c));if(t==='x'){const left=norm([1,2,3,4,5,6].map(k=>c-k>=0?cellText(ws,XLSX,r,c-k):'').join(''));if(/export/.test(left))return 'exportacion';if(/nacional/.test(left))return 'nacional'}}return ''})();
 // Datos de la hoja completa (10-11-2026): verificación de pesaje (16 lecturas HORA / PESO / PESO), observación y firmas.
 const extra=sheetExtras(ws,XLSX,range,hr);
 let unitCol=-1;for(let c=range.s.c;c<=Math.min(range.e.c,60)&&unitCol<0;c++)if(norm(cellText(ws,XLSX,hr,c))==='unidad')unitCol=c;
 const rows=[];
 for(let r=hr+2;r<=Math.min(range.e.r,hr+40);r++){
  const first=norm(cellText(ws,XLSX,r,range.s.c));if(/verificacion|observacion|realizado/.test(first))break;
  // Fila de unidades bajo la recepción (plantilla con desglose, dic 2026): «UNIDADES EN 100 G» lecturas · promedio · unidades por onza.
  if(/^unidades en 100/.test(first)){const last=rows[rows.length-1];if(last){const at=(c)=>{const x=ws[XLSX.utils.encode_cell({r,c})];return x?x.v:null};
   const l=String(at(range.s.c+3)??'').split(/[^\d.,]+/).map(x=>Number(x.replace(',','.'))).filter(n=>n>0);if(l.length){last.unidades100gLecturas=l.join('-');last.unidades100g=Math.round(l.reduce((a,b)=>a+b,0)/l.length*10)/10}else{const pv=Number(String(at(range.s.c+10)??'').replace(',','.'));if(pv>0)last.unidades100g=pv}
   const on=Number((String(at(range.s.c+13)??'').match(/[\d.,]+/)||[''])[0].replace(',','.'));if(on>0)last.unidadesOnza=on}
   continue}
  // 16-11-2026: en la planilla real cada recepción tiene una 2.ª fila «%» (los mismos defectos en porcentaje); no es otra recepción.
  if(unitCol>=0&&cellText(ws,XLSX,r,unitCol)==='%')continue;
  const rec={};for(const [key,c] of Object.entries(cols))rec[key]=cellValue(ws,XLSX,r,c,key);
  // Fila de recepción: lote, humedad o unidades informados, o algún defecto > 0 (los ceros de la plantilla vacía no cuentan).
  const hasData=['lote','humedadPepa','unidadesOnza','unidades100g'].some(k=>rec[k]!=null&&rec[k]!=='')||[...RG063_DEFECTS.map(([k])=>k),'rayadaLeve','rayadaGrave'].some(k=>typeof rec[k]==='number'&&rec[k]>0);if(!hasData)continue;
  const alertas=[];let lote=String(rec.lote??'').trim();if(/^(-+|S\/?I|S\/?L|SIN LOTE|N\/?A)$/i.test(lote))lote='';
  if(!lote){const t=(String(sheetName).match(/\d{3,8}/)||[])[0];if(t&&!/^\d{1,2}-\d{1,2}-\d{4}/.test(String(sheetName).trim())){lote=t;alertas.push(`Lote tomado del nombre de la pestaña («${sheetName}»): la celda LOTE está vacía`)}}
  // Recepción sin N° de lote (p. ej. fruta de productor por bins): se importa igual, identificada por la pestaña, con aviso.
  if(!lote&&fecha&&(rec.humedadPepa!=null||rec.producto)){lote=`S/L ${String(sheetName).trim()}`;alertas.push('Sin N° de lote en la planilla')}
  if(/^20\d\d$/.test(lote)&&fecha&&lote===fecha.slice(0,4))alertas.push(`El LOTE dice «${lote}» (igual al año): revise el N° de lote`);
  if(rec.rayadas==null&&(rec.rayadaLeve!=null||rec.rayadaGrave!=null))rec.rayadas=(rec.rayadaLeve||0)+(rec.rayadaGrave||0);
  if(rec.danoInsecto==null&&(rec.danoInsectoTela!=null||rec.danoInsectoChicharo!=null||rec.danoInsectoOrificio!=null))rec.danoInsecto=Math.round(((rec.danoInsectoTela||0)+(rec.danoInsectoChicharo||0)+(rec.danoInsectoOrificio||0))*100)/100;
  const out={...extra,...Object.fromEntries(Object.entries(rec).filter(([,v])=>v!=null&&v!=='')),lote,fecha,productor:productor?String(productor.w??productor.v).trim():'',tamLote:tamLote?String(tamLote.w??tamLote.v).trim():'',mercado,alertas};
  delete out.totalDefectosExcel;
  // En la planilla real los indicadores clave van escritos en OBSERVACIONES («RAYADA LEVE: 4,8%», «UNIDADES EN 100 GRS: 109-110-108», «OZ: 31-31-33»…).
  Object.assign(out,Object.fromEntries(Object.entries(textIndicators([out.observacionesFila,out.observacion].filter(Boolean).join(' · '))).filter(([k])=>out[k]===undefined||out[k]===null||out[k]==='')));
  if(out.rayadas==null&&(out.rayadaLeve!=null||out.rayadaGrave!=null))out.rayadas=(out.rayadaLeve||0)+(out.rayadaGrave||0);
  for(const k of ['variedad','calibre','producto','observacionesFila'])if(out[k]!==undefined&&filler(out[k]))delete out[k];
  out.needsFix=!lote?'sin número de lote':!fecha?`fecha no legible («${fechaCell?String(fechaCell.w??fechaCell.v):'vacía'}»)`:'';
  rows.push(out);
 }
 return {rows,skipped:rows.length?'':'sin filas con datos',columns:Object.keys(cols)};
}

// ---------- Interfaz ----------
let api=null,rows=[],sortKey='fecha',sortDir=-1,showAll=false;
const $=id=>document.getElementById(id);
function filters(){const g=id=>$(id)?.value?.trim()||'';return {from:g('rg063From'),to:g('rg063To'),lote:g('rg063Lote'),productor:g('rg063Productor'),variedad:g('rg063Variedad'),calibre:g('rg063Calibre')}}
function kpi(label,s,unit,extra='',main=false){return `<div class="rgd-kpi${main?' main':''}"><span>${esc(label)}</span><b>${s.avg===null?'—':fmt(s.avg,unit==='unid/oz'||unit==='unid/100 g'?0:1)}${s.avg===null?'':`<i>${esc(unit)}</i>`}</b><small>${s.n?`rango ${fmt(s.min,unit.startsWith('unid')?0:1)} – ${fmt(s.max,unit.startsWith('unid')?0:1)} · ${s.n} lote(s)`:'sin datos'}</small>${extra}</div>`}
function bars(list,unit='%'){if(!list.length)return '<p class="muted">Sin datos disponibles.</p>';const max=Math.max(...list.map(x=>x[1]),0.0001);return `<ul class="rg063-bars">${list.map(([k,v,n])=>`<li><span>${esc(k)}</span><i><em style="width:${Math.max(2,v*100/max)}%"></em></i><b>${fmt(v,unit==='n'?0:1)}${unit==='n'?'':' %'}</b>${n!==undefined?`<small>${n}</small>`:''}</li>`).join('')}</ul>`}
function render(){
 const all=rows,list=filterRows(all,filters());
 const recep=list.length;
 const hum=stats(list.map(x=>x.humedad)),out=list.filter(x=>x.humOut).length;
 const tot=stats(list.map(x=>x.total));
 $('rg063Headline').innerHTML=recep?`<p><b>${recep} recepción(es) de almendra</b>${list.length?` entre el ${dmy([...list].sort((a,b)=>a.fecha.localeCompare(b.fecha))[0].fecha)} y el ${dmy([...list].sort((a,b)=>b.fecha.localeCompare(a.fecha))[0].fecha)}`:''} · total defectos promedio <b>${fmt(tot.avg)} %</b> · ${out?`<span class="bad"><b>${out}</b> fuera de la humedad 5–6 %</span>`:'<span class="good">humedad dentro de 5–6 % en los lotes con dato</span>'}</p>`:'';
 const st=k=>stats(list.map(x=>x[k]));
 $('rg063Kpis').innerHTML=recep?[`<div class="rgd-kpi main"><span>Recepciones</span><b>${recep}</b><small>${all.length} en total</small></div>`,kpi('Unidades por onza',st('unidadesOnza'),'unid/oz'),kpi('Unidades en 100 g',st('unidades100g'),'unid/100 g'),kpi('Rayada leve',st('rayadaLeve'),'%'),kpi('Rayada grave',st('rayadaGrave'),'%'),kpi('Humedad pepa',hum,'%',out?`<em class="bad">${out} fuera de 5–6 %</em>`:(hum.n?'<em class="good">todos en 5–6 %</em>':''))].join(''):'<div class="qhd-empty"><b>Sin datos disponibles</b><p>No hay recepciones de almendra para los filtros. Importe el Excel RG-CL-063 o ingrese recepciones en la app.</p></div>';
 // Calibre: cantidad de lotes por calibre informado
 const cal=new Map();for(const x of list){const k=x.calibre||'Sin calibre';cal.set(k,(cal.get(k)||0)+1)}
 $('rg063CalibreChart').innerHTML=bars([...cal.entries()].sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,v]),'n');
 const defs=RG063_DEFECTS.map(([k,l])=>{const s=stats(list.map(x=>x.defects[k]));return [l,s.avg,s.n]}).filter(x=>x[1]!==null);
 const rl=stats(list.map(x=>x.rayadaLeve)),rg=stats(list.map(x=>x.rayadaGrave));if(rl.n)defs.push(['Rayada leve',rl.avg,rl.n]);if(rg.n)defs.push(['Rayada grave',rg.avg,rg.n]);
 $('rg063Defectos').innerHTML=bars(defs.sort((a,b)=>b[1]-a[1]));
 // tabla
 const sorted=[...list].sort((a,b)=>{const x=a[sortKey],y=b[sortKey];return (typeof x==='number'||typeof y==='number'?((x??-1)-(y??-1)):String(x??'').localeCompare(String(y??'')))*sortDir});
 const shown=showAll?sorted:sorted.slice(0,25);
 $('rg063Rows').innerHTML=shown.length?shown.map((x,i)=>`<tr role="button" tabindex="0" data-i="${i}"><td><b>${esc(x.lote||'—')}</b><small>${esc(x.origen==='Excel'?'Importado de Excel':'Ingresado en la app')}</small></td><td>${dmy(x.fecha)}</td><td>${esc(x.productor||'—')}</td><td>${esc(x.variedad||'—')}</td><td>${esc(x.calibre||'—')}</td><td class="num">${fmt(x.unidadesOnza,0)}</td><td class="num">${fmt(x.unidades100g,0)}</td><td class="num">${fmt(x.rayadaLeve)}</td><td class="num">${fmt(x.rayadaGrave)}</td><td class="num${x.humOut?' rgd-out':''}">${fmt(x.humedad)}</td><td class="num"><b>${fmt(x.total)}</b></td><td>${x.condicion==='R'?'<span class="rg063-chip bad">Rechazado</span>':x.condicion==='A'?'<span class="rg063-chip ok">Aprobado</span>':'—'}</td></tr>`).join(''):'<tr><td colspan="12" class="muted">Sin lotes para los filtros seleccionados</td></tr>';
 $('rg063Count').textContent=`${list.length} de ${all.length} recepciones${sorted.length>25&&!showAll?' · mostrando 25':''}`;
 const more=$('rg063More');more.hidden=sorted.length<=25;more.textContent=showAll?'Ver menos':`Ver las ${sorted.length} recepciones`;
 $('rg063Rows').querySelectorAll('tr[data-i]').forEach(tr=>{const open=()=>api?.openRecord?.(shown[Number(tr.dataset.i)].id);tr.onclick=open;tr.onkeydown=e=>{if(e.key==='Enter')open()}});
}
function fillSelect(id,values){const s=$(id);if(!s)return;const cur=s.value;s.innerHTML='<option value="">Todos</option>'+[...new Set(values.filter(Boolean))].sort().map(v=>`<option>${esc(v)}</option>`).join('');s.value=cur}
export function refreshAlmondDashboard(){if(!api)return;rows=api.records().filter(r=>r?.kind==='rg-cl-063'&&r.eliminado!==true&&r.estado!=='Anulado').map(r=>({...almondRow(r),importado:r.importado}));fillSelect('rg063Variedad',rows.map(x=>x.variedad));fillSelect('rg063Calibre',rows.map(x=>x.calibre));try{render()}catch(e){console.error('Dashboard RG-CL-063',e);$('rg063Count').textContent='⚠ No se pudo dibujar el dashboard: '+e.message}}
async function importFile(file){
 const status=$('rg063Status');status.textContent='Leyendo el Excel…';
 try{
  // 16-11-2026: lector propio (xlsx-lite), igual que la 01. SheetJS 0.18.5 tiene vulnerabilidades conocidas al LEER archivos.
  if(/\.xls$/i.test(file.name))throw new Error('El archivo es .xls (Excel 97-2003). Ábralo en Excel y guárdelo como .xlsx.');
  if(!window.JSZip)throw new Error('No se cargó el lector de Excel (JSZip). Recargue la página.');
  const XLSX=XLSX_LITE;const book=await readXlsx(await file.arrayBuffer(),window.JSZip);
  const found=[],fix=[],empty=[];
  for(const name of book.SheetNames){const p=parseRg063Sheet(book.Sheets[name],XLSX,name);if(!p.rows.length){empty.push(name);continue}for(const r of p.rows)(r.needsFix?fix:found).push({...r,hoja:name})}
  // Hojas resumen (p. ej. «MATRIZ»): repiten lotes que ya tienen su propia pestaña con fecha → no se importan dos veces.
  const conHoja=new Set(found.map(r=>r.lote));const filasResumen=fix.filter(r=>conHoja.has(r.lote));for(const r of filasResumen)fix.splice(fix.indexOf(r),1);
  const key=r=>`${String(r.lote).trim()}|${String(r.fecha).slice(0,10)}|${String(r.lote).startsWith('S/L ')?norm(r.producto):''}`;const byKey=new Map(api.records().filter(r=>r?.kind==='rg-cl-063'&&r.estado!=='Anulado').map(r=>[key(r),r]));const existing=new Set(byKey.keys());
  const nuevos=found.filter(r=>!existing.has(key(r))),repetidos=found.length-nuevos.length;
  // Recepciones ya importadas: se completan SOLO los datos que les faltan (pesajes, firmas, observación, unid/oz…); nada se sobrescribe.
  const SKIP=new Set(['hoja','needsFix','alertas','estado','lote','fecha']);
  const completar=found.filter(r=>existing.has(key(r))).map(r=>{const prev=byKey.get(key(r));const add={};for(const [k,v] of Object.entries(r)){if(SKIP.has(k)||v===null||v===undefined||v==='')continue;if(prev[k]===undefined||prev[k]===null||prev[k]==='')add[k]=v}// Importaciones anteriores quedaron «Conforme / Rechazado», estado que el servidor rechaza para formularios oficiales: se reparan a «Pendiente».
   const repair=!['Pendiente','Anulado'].includes(prev.estado);if(repair)add.estado='Pendiente';return Object.keys(add).length?{prev,add,hoja:r.hoja}:null}).filter(Boolean);
  const resumen=`${book.SheetNames.length} hoja(s) revisadas · ${found.length} recepción(es) leídas · ${nuevos.length} nuevas · ${repetidos} ya estaban en la app${completar.length?` (${completar.length} con datos por completar)`:''} · ${fix.length} con lote o fecha a corregir${filasResumen.length?` · ${filasResumen.length} fila(s) de hojas resumen omitidas (sus lotes ya tienen pestaña)`:''} · ${empty.length} hoja(s) sin datos.`;
  status.innerHTML=`<b>${esc(resumen)}</b>`;
  if(!nuevos.length&&!completar.length){renderReport(fix,empty);return}
  if(!confirm(`${resumen}\n\n${nuevos.length?`¿Guardar ${nuevos.length} recepción(es) nuevas de almendra`:'¿Guardar'}${nuevos.length&&completar.length?' y ':''}${completar.length?`completar ${completar.length} recepción(es) ya importadas con los datos que les faltan (no se cambia nada de lo que ya tienen)`:''}?`)){status.textContent='Importación cancelada.';return}
  let ok=0,okc=0;const fail=[],sent=[];
  for(const c of completar){status.textContent=`Completando ${okc+1} de ${completar.length}…`;try{const saved=await api.save({...c.prev,...c.add});sent.push({id:saved?.id||c.prev.id,hoja:c.hoja,lote:c.prev.lote});okc++}catch(e){fail.push(`${c.hoja} (lote ${c.prev.lote}): ${e.message}`);void api.logError?.({mensaje:e.message,detalle:e.serverMessage,archivo:file.name,hoja:c.hoja,lote:String(c.prev.lote||'')})}}
  for(const r of nuevos){status.textContent=`Guardando ${ok+fail.length+1} de ${nuevos.length}…`;
   // El servidor guarda los formularios oficiales como borrador («Pendiente»); la condición A / R queda en su propio campo.
   try{const saved=await api.save({...r,hoja:undefined,needsFix:undefined,alertas:undefined,kind:'rg-cl-063',observacion:[r.observacion,...(r.alertas||[])].filter(Boolean).join(' · ')||undefined,importado:{archivo:file.name,hoja:r.hoja,alertas:r.alertas||[]},estado:'Pendiente'});if(saved?.id)sent.push({id:saved.id,hoja:r.hoja,lote:r.lote});ok++}
   catch(e){fail.push(`${r.hoja} (lote ${r.lote}): ${e.message}`);void api.logError?.({mensaje:e.message,detalle:e.serverMessage,archivo:file.name,hoja:r.hoja,lote:String(r.lote||'')})}}
  // 16-11-2026: «guardado» antes podía significar solo «en este equipo». Ahora se espera la respuesta del servidor.
  let confirmed=sent.length,pend=0;
  if(sent.length&&api.confirm){status.textContent='Confirmando con el servidor…';const res=await api.confirm(sent.map(x=>x.id));confirmed=0;
   res.forEach((x,i)=>{const it=sent[i];if(x.estado==='confirmado')confirmed++;else if(x.estado==='rechazado'){fail.push(`${it.hoja} (lote ${it.lote}): ${x.motivo||'el servidor no lo aceptó'}`);void api.logError?.({mensaje:x.motivo||'El servidor no aceptó la recepción',archivo:file.name,hoja:it.hoja,lote:String(it.lote||''),codigo:'rechazado'})}else pend++})}
  status.innerHTML=`<b>${confirmed} recepción(es) guardadas en el servidor${okc?` (incluye ${okc} completada(s) con datos que faltaban)`:''}.</b>${pend?` <span class="warn">${pend} quedaron en este equipo y se reintentarán solas.</span>`:''}${fail.length?` <span class="bad">${fail.length} con error: revise la lista de abajo.</span>`:''}`;
  renderReport(fix,empty,fail);refreshAlmondDashboard();
 }catch(e){status.innerHTML=`<span class="bad">No se pudo importar: ${esc(e.message)}</span>`;void api.logError?.({mensaje:`No se importó el Excel: ${e.message}`,detalle:e.serverMessage,archivo:file?.name||''})}
}
function renderReport(fix,empty,fail=[]){const box=$('rg063Report');box.innerHTML=(fix.length||fail.length)?`<h4>Revise en el Excel</h4><ul>${fix.map(r=>`<li><b>${esc(r.hoja)}</b>: ${esc(r.needsFix)}</li>`).join('')}${fail.map(f=>`<li class="bad">${esc(f)}</li>`).join('')}</ul>`:'';if(empty.length)box.innerHTML+=`<p class="muted">Hojas sin datos de recepción: ${esc(empty.slice(0,20).join(', '))}${empty.length>20?'…':''}</p>`}
export function initAlmondDashboard(adapter){
 api=adapter;
 ['rg063From','rg063To','rg063Lote','rg063Productor','rg063Variedad','rg063Calibre'].forEach(id=>$(id)?.addEventListener('input',()=>{try{render()}catch(e){console.error(e)}}));
 $('rg063Clear')?.addEventListener('click',()=>{['rg063From','rg063To','rg063Lote','rg063Productor','rg063Variedad','rg063Calibre'].forEach(id=>{if($(id))$(id).value=''});render()});
 $('rg063More')?.addEventListener('click',()=>{showAll=!showAll;render()});
 $('rg063File')?.addEventListener('change',e=>{const f=e.target.files?.[0];e.target.value='';if(f)void importFile(f)});
 document.querySelectorAll('#rg063Table th[data-sort]').forEach(th=>th.onclick=()=>{const k=th.dataset.sort;sortDir=sortKey===k?-sortDir:-1;sortKey=k;render()});
 $('rg063BookBtn')?.addEventListener('click',()=>api?.openBook?.());
}

/** Filas del dashboard RG-CL-063 (para el «Correo del día»). */
export function rg063Rows(){return rows}
