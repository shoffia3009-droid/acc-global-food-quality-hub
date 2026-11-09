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
export function almondRow(r){
 const leve=num(r.rayadaLeve),grave=num(r.rayadaGrave);const rayadas=leve!==null||grave!==null?(leve||0)+(grave||0):num(r.rayadas);
 const hum=num(r.humedadPepa);
 return {id:r.id,lote:String(r.lote??''),fecha:String(r.fecha??'').slice(0,10),productor:String(r.productor??r.proveedor??''),variedad:String(r.variedad??''),calibre:String(r.calibre??'').trim(),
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
 [/insecto/,'danoInsecto'],[/rancid/,'rancidez'],[/impureza/,'impurezas'],[/materia extra/,'materiaExtrana'],[/condici/,'condicion'],[/observacion/,'observacionesFila'],[/total defecto/,'totalDefectosExcel']];
const PERCENT=new Set([...RG063_DEFECTS.map(([k])=>k),'humedadPepa','rayadaLeve','rayadaGrave','totalDefectosExcel']);
function cellText(ws,XLSX,r,c){const x=ws[XLSX.utils.encode_cell({r,c})];return x?String(x.w??x.v??'').trim():''}
function cellValue(ws,XLSX,r,c,key){const x=ws[XLSX.utils.encode_cell({r,c})];if(!x||x.v===null||x.v===undefined||String(x.v).trim()==='')return null;
 if(PERCENT.has(key)){if(typeof x.v==='number'){const pct=/%/.test(String(x.z||''))||/%/.test(String(x.w||''));return pct?Math.round(x.v*100000)/1000:x.v}return num(x.v)}
 if(['unidadesOnza','unidades100g'].includes(key))return typeof x.v==='number'?x.v:num(x.v);
 return String(x.w??x.v).trim()}
function parseDate(x){if(!x)return '';if(x.v instanceof Date)return x.v.toISOString().slice(0,10);if(typeof x.v==='number'&&x.v>30000&&x.v<80000){const d=new Date(Math.round((x.v-25569)*86400000));return d.toISOString().slice(0,10)}
 const m=String(x.w??x.v).trim().match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/);if(!m)return '';const y=m[3].length===2?'20'+m[3]:m[3];const iso=`${y}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;return /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(iso)?iso:''}
export function parseRg063Sheet(ws,XLSX,sheetName=''){
 if(!ws?.['!ref'])return {rows:[],skipped:'hoja vacía'};
 const range=XLSX.utils.decode_range(ws['!ref']);let hr=-1;
 for(let r=range.s.r;r<=Math.min(range.e.r,40)&&hr<0;r++)for(let c=range.s.c;c<=Math.min(range.e.c,40);c++)if(norm(cellText(ws,XLSX,r,c))==='lote'){hr=r;break}
 if(hr<0)return {rows:[],skipped:'sin encabezado «LOTE»'};
 const cols={};for(let c=range.s.c;c<=Math.min(range.e.c,60);c++){for(const label of [cellText(ws,XLSX,hr+1,c),cellText(ws,XLSX,hr,c)]){const t=norm(label);if(!t)continue;const hit=HEADER_MAP.find(([re])=>re.test(t));if(hit&&!(hit[1] in cols)){cols[hit[1]]=c;break}}}
 const head=label=>{for(let r=range.s.r;r<hr;r++)for(let c=range.s.c;c<=Math.min(range.e.c,10);c++){if(norm(cellText(ws,XLSX,r,c)).startsWith(label)){for(let k=c+1;k<=Math.min(range.e.c,c+8);k++){const a=XLSX.utils.encode_cell({r,c:k});if(ws[a]&&String(ws[a].v??'').trim())return ws[a]}}}return null};
 const productor=head('productor'),fechaCell=head('fecha'),tamLote=head('tam');
 const fecha=parseDate(fechaCell);const mercado=(()=>{for(let r=range.s.r;r<hr;r++)for(let c=range.s.c;c<=range.e.c;c++){const t=norm(cellText(ws,XLSX,r,c));if(t==='x'){const left=norm(cellText(ws,XLSX,r,c-1)+cellText(ws,XLSX,r,c-2)+cellText(ws,XLSX,r,c-3));if(/export/.test(left))return 'exportacion';if(/nacional/.test(left))return 'nacional'}}return ''})();
 const rows=[];
 for(let r=hr+2;r<=Math.min(range.e.r,hr+40);r++){
  const first=norm(cellText(ws,XLSX,r,range.s.c));if(/verificacion|observacion|realizado/.test(first))break;
  const rec={};for(const [key,c] of Object.entries(cols))rec[key]=cellValue(ws,XLSX,r,c,key);
  // Fila de recepción: lote, humedad o unidades informados, o algún defecto > 0 (los ceros de la plantilla vacía no cuentan).
  const hasData=['lote','humedadPepa','unidadesOnza','unidades100g'].some(k=>rec[k]!=null&&rec[k]!=='')||[...RG063_DEFECTS.map(([k])=>k),'rayadaLeve','rayadaGrave'].some(k=>typeof rec[k]==='number'&&rec[k]>0);if(!hasData)continue;
  const alertas=[];let lote=String(rec.lote??'').trim();
  if(!lote){const t=(String(sheetName).match(/\d{3,8}/)||[])[0];if(t){lote=t;alertas.push(`Lote tomado del nombre de la pestaña («${sheetName}»): la celda LOTE está vacía`)}}
  if(rec.rayadas==null&&(rec.rayadaLeve!=null||rec.rayadaGrave!=null))rec.rayadas=(rec.rayadaLeve||0)+(rec.rayadaGrave||0);
  const out={...Object.fromEntries(Object.entries(rec).filter(([,v])=>v!=null&&v!=='')),lote,fecha,productor:productor?String(productor.w??productor.v).trim():'',tamLote:tamLote?String(tamLote.w??tamLote.v).trim():'',mercado,alertas};
  delete out.totalDefectosExcel;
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
  const XLSX=window.XLSX;if(!XLSX)throw new Error('No se pudo cargar la biblioteca para leer Excel.');
  const book=XLSX.read(new Uint8Array(await file.arrayBuffer()),{type:'array',cellDates:false});
  const found=[],fix=[],empty=[];
  for(const name of book.SheetNames){const p=parseRg063Sheet(book.Sheets[name],XLSX,name);if(!p.rows.length){empty.push(name);continue}for(const r of p.rows)(r.needsFix?fix:found).push({...r,hoja:name})}
  const existing=new Set(api.records().filter(r=>r?.kind==='rg-cl-063').map(r=>`${String(r.lote).trim()}|${String(r.fecha).slice(0,10)}`));
  const nuevos=found.filter(r=>!existing.has(`${r.lote}|${r.fecha}`)),repetidos=found.length-nuevos.length;
  const resumen=`${book.SheetNames.length} hoja(s) revisadas · ${found.length} recepción(es) leídas · ${nuevos.length} nuevas · ${repetidos} ya estaban en la app · ${fix.length} con lote o fecha a corregir · ${empty.length} hoja(s) sin datos.`;
  status.innerHTML=`<b>${esc(resumen)}</b>`;
  if(!nuevos.length){renderReport(fix,empty);return}
  if(!confirm(`${resumen}\n\n¿Guardar ${nuevos.length} recepción(es) de almendra en el servidor? Quedan como registros RG-CL-063 normales (se pueden ver, editar y aparecen en el libro).`)){status.textContent='Importación cancelada.';return}
  let ok=0;const fail=[];
  for(const r of nuevos){status.textContent=`Guardando ${ok+fail.length+1} de ${nuevos.length}…`;
   try{await api.save({...r,hoja:undefined,needsFix:undefined,alertas:undefined,kind:'rg-cl-063',observacion:[r.observacionesFila,...(r.alertas||[])].filter(Boolean).join(' · ')||undefined,importado:{archivo:file.name,hoja:r.hoja,alertas:r.alertas||[]},estado:r.condicion==='R'?'Rechazado':r.condicion==='A'?'Conforme':'Pendiente'});ok++}
   catch(e){fail.push(`${r.hoja} (lote ${r.lote}): ${e.message}`)}}
  status.innerHTML=`<b>${ok} recepción(es) guardadas en el servidor.</b>${fail.length?` <span class="bad">${fail.length} con error.</span>`:''}`;
  renderReport(fix,empty,fail);refreshAlmondDashboard();
 }catch(e){status.innerHTML=`<span class="bad">No se pudo importar: ${esc(e.message)}</span>`}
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
