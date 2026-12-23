// Quality Hub · vistas de consulta (09-11-2026).
// Ver ≠ Editar ≠ Descargar: este módulo solo LEE. Nunca escribe registros, evidencias ni límites.
// Las funciones puras (searchByLot, computeDashboard, evaluateCompliance, recordMeasurements) se prueban en tests/quality-hub-views-test.mjs.
import {calculateRg001,calculateRg063Total,RG063_DEFECTS} from './reception-records.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dmy=iso=>/^\d{4}-\d{2}-\d{2}/.test(String(iso||''))?`${String(iso).slice(8,10)}-${String(iso).slice(5,7)}-${String(iso).slice(0,4)}`:String(iso||'');
const n1=v=>Number.isFinite(v)?v.toFixed(1).replace('.',','):'—';
const numOrNull=v=>{if(v===null||v===undefined||String(v).trim()==='')return null;const n=Number(String(v).replace(',','.'));return Number.isFinite(n)?n:null};
// Datos históricos: ítems que no son lista y fechas guardadas como Timestamp/Date no deben romper los cálculos.
const arr=v=>Array.isArray(v)?v:[];
export function isoOf(v){if(!v)return '';if(typeof v==='string')return v.slice(0,10);if(v instanceof Date)return v.toISOString().slice(0,10);if(typeof v.toDate==='function'){try{return v.toDate().toISOString().slice(0,10)}catch{return ''}}if(typeof v.seconds==='number')return new Date(v.seconds*1000).toISOString().slice(0,10);if(typeof v.__acsaTimestamp==='string')return v.__acsaTimestamp.slice(0,10);return ''}
export const recordIso=r=>isoOf(r?.fecha)||isoOf(r?.fechaFinal)||isoOf(r?.fechaProceso)||isoOf(r?.createdAt);
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').trim();

// ---------- Perfiles ----------
// Matriz explícita. Gerencia y Consulta son de solo lectura (el servidor y las reglas lo exigen, no solo la interfaz).
export const ROLE_MATRIX={
 gerencia:{label:'Gerencia',home:'Dashboard ejecutivo',write:false,approve:false,users:false,audit:true,views:['home','tablero','reclamos','recepcion','despacho','procesos','piscinas','congelado','almendra','grandesind','retail','registros','trazabilidad','documentos','requisitos','bloqueados','vida','laboratorios']},
 calidad:{label:'Calidad',home:'Dashboard de Calidad',write:true,approve:false,users:false,audit:true,views:null},
 administrador:{label:'Administración',home:'Dashboard administrativo',write:true,approve:true,users:true,audit:true,views:null},
 consulta:{label:'Consulta',home:'Consulta',write:false,approve:false,users:false,audit:false,views:['home','tablero','recepcion','despacho','procesos','piscinas','congelado','almendra','grandesind','retail','registros','trazabilidad','documentos','requisitos','bloqueados','vida','laboratorios']}
};
export const roleInfo=role=>ROLE_MATRIX[String(role||'').toLowerCase()]||ROLE_MATRIX.consulta;

// ---------- Búsqueda por lote / trazabilidad ----------
// Solo campos de identificación. Coincidencia exacta del token (o lote que empieza por el token seguido de separador).
// Antes se buscaba en JSON.stringify(registro): «2710» coincidía con pesos, fechas o ids → asociaciones falsas.
const LOT_FIELDS=['lote','rg001_recepcion','loteInterno','loteExterno','numeroRecepcion','ovNumero','documentoFinal','factura','guia'];
function lotValues(r){const out=[];for(const k of LOT_FIELDS)if(r?.[k])out.push({field:k,value:String(r[k])});for(const it of arr(r?.items))if(it?.lote)out.push({field:'items.lote',value:String(it.lote),producto:it.producto});return out}
export function lotMatches(value,q){const v=norm(value),t=norm(q);if(!v||!t)return false;if(v===t)return true;return v.split(/[\s,;/|]+/).some(part=>part===t||part.startsWith(t+'-')||part.startsWith(t+'.'))}
export function searchByLot(q,{records=[],analyses=[]}={}){
 const term=String(q||'').trim();if(!term)return {term,hits:[],empty:true};
 const hits=[];
 for(const r of records){if(r?.eliminado===true)continue;const m=lotValues(r).filter(x=>lotMatches(x.value,term));if(m.length)hits.push({source:'registro',record:r,matchedBy:m})}
 for(const a of analyses){if(lotMatches(a?.lote,term))hits.push({source:'analisis',analysis:a,matchedBy:[{field:'lote',value:String(a.lote)}]})}
 return {term,hits,empty:!hits.length};
}
// Búsqueda libre (producto, proveedor, cliente, estado, fecha, OV...) para el buscador global.
export function searchText(r){return norm([r.producto,r.productoVariedad,r.proveedor,r.productor,r.cliente,r.variedad,r.estado,r.kind,r.type,r.fecha,dmy(r.fecha),r.ovNumero,r.documentoFinal,r.factura,...lotValues(r).map(x=>x.value),...arr(r.items).map(i=>i?.producto)].filter(Boolean).join(' '))}
// Tokens numéricos (lotes, OV, recepciones) exigen palabra completa: «271» no coincide con «2710». Texto: coincidencia parcial.
export function globalSearch(q,records=[]){const tokens=norm(q).split(/\s+/).filter(Boolean);if(!tokens.length)return [];return records.filter(r=>r?.eliminado!==true).filter(r=>{const t=searchText(r),words=new Set(t.split(/[^a-z0-9]+/));return tokens.every(x=>/^\d+$/.test(x)?words.has(x):t.includes(x))})}

// ---------- Mediciones ----------
export function recordMeasurements(r){
 const rows=[];const add=(parametro,valor,unidad,detalle='')=>rows.push({parametro,valor,unidad,detalle});
 if(r?.kind==='rg-cl-001'){
  const c=calculateRg001(r);const hi=numOrNull(r.rg001_humedadInicial),hf=numOrNull(r.rg001_humedadFinal);
  if(hi!==null)add('Humedad inicial',hi,'%');if(hf!==null)add('Humedad final',hf,'%','Rango 4–5 % definido para el flujo de secado RG-CL-001; no se extiende a otros productos.');
  if(c.sampleWeight>0){add('Peso muestra',c.sampleWeight,'g');if(c.kernelWeight>0){add('Peso pepa (suma de categorías y defectos)',c.kernelWeight,'g');add('Rendimiento pepa',c.kernelYield,'%');add('Pepa color exportación',c.colorPercent,'%');add('Defectos de pepa',c.defectPercent,'%')}}
  if(c.externalDefectWeight>0)add('Defectos externos (sobre 1.000 g)',c.externalDefectWeight/10,'%');
  return {rows,checks:[['Calibres suman 1.000 g',c.isCalibreValid],['Pesos internos cuadran',c.isInternalValid],['Claridad cuadra con defectos',c.isClarityValid]].map(([label,ok])=>({label,ok}))};
 }
 if(r?.kind==='rg-cl-063'){
  for(const [k,l,u] of [['unidadesOnza','Unidades por onza','unid/oz'],['unidades100g','Unidades en 100 g','unid/100 g'],['rayadaLeve','Rayada leve','%'],['rayadaGrave','Rayada grave','%']]){const v=numOrNull(r[k]);if(v!==null)add(l,v,u)}
  const hp=numOrNull(r.humedadPepa);if(hp!==null)add('Humedad pepa',hp,'%','Tolerancia de la planilla RG-CL-063: 5–6 %.');
  for(const [k,label] of RG063_DEFECTS){const v=numOrNull(r[k]);if(v!==null)add(label,v,'%')}
  add('Total defectos',calculateRg063Total(r),'%');return {rows,checks:[]};
 }
 return {rows,checks:[]};
}

// ---------- Motor de cumplimiento ----------
// Solo requisitos APROBADOS y VIGENTES del catálogo. Sin requisito aprobado → «Sin requisito aprobado»; nunca se inventa un límite.
const UNIT_ALIASES={'%':'%','pct':'%','porcentaje':'%','g':'g','gr':'g','kg':'kg'};
const unitOf=u=>UNIT_ALIASES[norm(u)]||norm(u);
export function applicableRequirements(catalog,{producto,parametro,fecha}){
 const day=String(fecha||'').slice(0,10);
 return (catalog||[]).filter(q=>norm(q.parametro)===norm(parametro)&&(!q.producto||norm(producto).includes(norm(q.producto)))).map(q=>{
  const approved=norm(q.estadoAprobacion)==='aprobado';
  const started=!q.vigenciaDesde||!day||day>=String(q.vigenciaDesde).slice(0,10);
  const notExpired=!q.vigenciaHasta||!day||day<=String(q.vigenciaHasta).slice(0,10);
  return {...q,approved,vigente:started&&notExpired,expired:!notExpired};
 });
}
export function evaluateCompliance(measure,{producto,fecha,catalog}){
 const all=applicableRequirements(catalog,{producto,parametro:measure.parametro,fecha});
 const valid=all.filter(q=>q.approved&&q.vigente);
 const base={parametro:measure.parametro,valor:measure.valor,unidad:measure.unidad};
 if(!valid.length){const expired=all.find(q=>q.approved&&q.expired);return {...base,estado:'sin-requisito',texto:expired?`Requisito ${expired.documento||''} v${expired.version||''} vencido: no se aplica.`:'Sin requisito aprobado y vigente para este parámetro.',requisito:expired||null}}
 const compatible=valid.filter(q=>unitOf(q.unidad)===unitOf(measure.unidad));
 if(!compatible.length)return {...base,estado:'unidad-incompatible',texto:`Unidad del requisito (${valid[0].unidad}) incompatible con la medición (${measure.unidad}).`,requisito:valid[0]};
 const results=compatible.map(q=>{const min=numOrNull(q.min),max=numOrNull(q.max);let dev=0;if(max!==null&&measure.valor>max)dev=measure.valor-max;if(min!==null&&measure.valor<min)dev=measure.valor-min;return {q,ok:dev===0,dev}});
 const verdicts=new Set(results.map(x=>x.ok));
 if(verdicts.size>1)return {...base,estado:'conflicto',texto:'Requisitos aprobados contradictorios: requiere revisión humana.',requisitos:results.map(x=>x.q)};
 const strict=results.find(x=>!x.ok)||results[0];
 return {...base,estado:strict.ok?'cumple':'no-cumple',desviacion:strict.dev,requisito:strict.q,texto:strict.ok?'Cumple':`No cumple: desviación ${strict.dev>0?'+':''}${n1(strict.dev)} ${measure.unidad==='%'?'puntos porcentuales':measure.unidad}`};
}

// ---------- Dashboard ----------
const inRange=(iso,f)=>(!f.from||iso>=f.from)&&(!f.to||iso<=f.to);
export function filterRecords(records,f={}){return records.filter(r=>{if(r?.eliminado===true||r?.estado==='Anulado')return false;const iso=recordIso(r);if((f.from||f.to)&&!iso)return false;if(!inRange(iso,f))return false;
 if(f.type&&r.type!==f.type)return false;if(f.estado&&r.estado!==f.estado)return false;
 if(f.producto&&!norm([r.producto,r.productoVariedad,...arr(r.items).map(i=>i?.producto)].join(' ')).includes(norm(f.producto)))return false;
 if(f.proveedor&&!norm([r.proveedor,r.productor].join(' ')).includes(norm(f.proveedor)))return false;
 if(f.cliente&&!norm(r.cliente).includes(norm(f.cliente)))return false;
 if(f.lote&&!lotValues(r).some(x=>lotMatches(x.value,f.lote)))return false;return true})}
export function computeDashboard(records,f={},{evidenceCount=()=>null}={}){
 const list=filterRecords(arr(records).filter(r=>r&&typeof r==='object'),f);const rec=list.filter(r=>r.type==='recepcion');
 const count=pred=>list.filter(pred).length;
 const conformes=rec.filter(r=>['Conforme','Conforme con observación'].includes(r.estado)).length,noConf=rec.filter(r=>['Rechazado','Bloqueado'].includes(r.estado)).length;
 const byKey=(fn)=>{const m=new Map();for(const r of list){const k=fn(r);if(!k)continue;m.set(k,(m.get(k)||0)+1)}return [...m.entries()].sort((a,b)=>b[1]-a[1])};
 const byMonth=byKey(r=>recordIso(r).slice(0,7)).sort((a,b)=>a[0].localeCompare(b[0]));
 const withoutEvidence=list.filter(r=>{let n=null;try{n=evidenceCount(r)}catch{}return n===0});
 const byStateRec=new Map();for(const r of rec){const k=r.estado||'Sin estado';byStateRec.set(k,(byStateRec.get(k)||0)+1)}
 return {total:list.length,hasData:list.length>0,recepciones:rec.length,conformes,noConformes:noConf,
  pctConformes:rec.length?conformes*100/rec.length:null,
  pendientes:count(r=>r.estado==='Pendiente'),bloqueados:count(r=>['Bloqueado','Rechazado'].includes(r.estado)),
  observaciones:count(r=>/observ/i.test(String(r.estado||''))||Boolean(r.rg001_observaciones||r.observacion||r.observaciones)),
  sinEvidencia:withoutEvidence.length,sinEvidenciaIds:withoutEvidence.map(r=>r.id),
  revision:count(r=>r.revisionEvidencia?.pendiente),
  porProducto:byKey(r=>r.producto||r.productoVariedad||arr(r.items)[0]?.producto||''),porProveedor:byKey(r=>r.type==='recepcion'?(r.proveedor||r.productor||''):''),
  porCliente:byKey(r=>r.type==='despacho'?r.cliente||'':''),estadosRecepcion:[...byStateRec.entries()],porEstado:byKey(r=>r.estado||'Sin estado'),porMes:byMonth,list};
}

// ---------- UI genérica ----------
function dialog(cls,html){const d=document.createElement('dialog');d.className='qhv-dialog '+cls;d.innerHTML=html;document.body.appendChild(d);const close=()=>{try{d.close()}catch{}d.remove();d.dispatchEvent(new Event('qhv-closed'))};d.addEventListener('cancel',e=>{e.preventDefault();close()});d.querySelectorAll('[data-qhv-close]').forEach(b=>b.onclick=close);d.showModal();return {d,close}}
const ICON={close:'✕'};

// ---------- Visor Excel integrado ----------
// Renderiza el libro dentro de la aplicación (hojas, celdas combinadas, anchos, negritas y rellenos cuando el archivo los trae).
// La descarga es una acción separada. Nunca modifica el archivo.
export function workbookToHtml(XLSX,bytes,{only=null,styles=null}={}){
 const wb=XLSX.read(bytes,{type:'array',cellStyles:true,cellDates:true,...(only?{sheets:[only]}:{})});
 return wb.SheetNames.filter(n=>!only||n===only).map(name=>{const ws=wb.Sheets[name];if(!ws||!ws['!ref'])return {name,html:'<p class="muted">Hoja vacía.</p>',cells:0};
  const range=XLSX.utils.decode_range(ws['!ref']);const merges=ws['!merges']||[];const skip=new Set(),span=new Map();
  for(const m of merges){span.set(`${m.s.r},${m.s.c}`,{rs:m.e.r-m.s.r+1,cs:m.e.c-m.s.c+1});for(let r=m.s.r;r<=m.e.r;r++)for(let c=m.s.c;c<=m.e.c;c++)if(r!==m.s.r||c!==m.s.c)skip.add(`${r},${c}`)}
  const cols=ws['!cols']||[],rowsMeta=ws['!rows']||[];let cells=0;
  const maxC=Math.min(range.e.c,60),maxR=Math.min(range.e.r,800);
  let html=`<table class="qhv-sheet${styles?' qhv-styled':''}"><colgroup><col class="qhv-rh">${Array.from({length:maxC-range.s.c+1},(_,i)=>{const w=cols[range.s.c+i]?.wpx||(cols[range.s.c+i]?.wch?cols[range.s.c+i].wch*7:64);return `<col style="width:${Math.max(18,Math.round(w))}px">`}).join('')}</colgroup><thead><tr><th></th>${Array.from({length:maxC-range.s.c+1},(_,i)=>`<th>${XLSX.utils.encode_col(range.s.c+i)}</th>`).join('')}</tr></thead><tbody>`;
  for(let r=range.s.r;r<=maxR;r++){const h=rowsMeta[r]?.hpx;html+=`<tr${h?` style="height:${Math.round(h)}px"`:''}><th>${r+1}</th>`;
   for(let c=range.s.c;c<=maxC;c++){const key=`${r},${c}`;if(skip.has(key))continue;const cell=ws[XLSX.utils.encode_cell({r,c})];const sp=span.get(key);
    let text='';if(cell){text=cell.w??(cell.v instanceof Date?dmy(cell.v.toISOString()):cell.v??'');if(String(text).trim())cells++}
    const ref=XLSX.utils.encode_cell({r,c});let st=[];
    if(styles){const a=styles.get(ref);if(a)st=[a.css];if(sp){const end=styles.get(XLSX.utils.encode_cell({r:r+sp.rs-1,c:c+sp.cs-1}));if(end?.right)st.push('border-right:'+end.right);if(end?.bottom)st.push('border-bottom:'+end.bottom)}}
    else{const s=cell?.s||{};const fg=s.fgColor?.rgb||s.fill?.fgColor?.rgb;if(fg&&/^[0-9A-F]{6,8}$/i.test(fg)&&!/^(FF)?FFFFFF$/i.test(fg))st.push(`background:#${fg.slice(-6)}`);if(s.font?.bold||s.bold)st.push('font-weight:700');}
    const numeric=typeof cell?.v==='number';
    html+=`<td${sp?` rowspan="${sp.rs}" colspan="${sp.cs}"`:''}${st.length?` style="${st.join(';')}"`:''}${numeric?' class="num"':''} data-ref="${XLSX.utils.encode_cell({r,c})}">${esc(text)}</td>`}
   html+='</tr>'}
  html+='</tbody></table>';
  const truncated=range.e.c>60||range.e.r>800;
  return {name,html:html+(truncated?'<p class="muted">Vista limitada a 800 filas × 60 columnas; descargue el archivo para ver el resto.</p>':''),cells};
 });
}
export function openWorkbookViewer({title,subtitle='',load,onDownload,note='',startSheet=''}){
 const {d}=dialog('qhv-excel',`<header class="qhv-head"><div><b>${esc(title)}</b><small>${esc(subtitle)}</small></div><div class="qhv-tools">
  <label class="qhv-search"><span class="sr-only">Buscar en la hoja</span><input type="search" placeholder="Buscar en la hoja" data-q></label>
  <button type="button" class="secondary" data-zoom="-1" aria-label="Reducir">−</button><span data-zoomv>100%</span><button type="button" class="secondary" data-zoom="1" aria-label="Ampliar">+</button>
  ${onDownload?'<button type="button" class="secondary" data-dl>Descargar</button>':''}<button type="button" class="secondary" data-qhv-close aria-label="Cerrar">${ICON.close}</button></div></header>
  ${note?`<p class="qhv-note">${esc(note)}</p>`:''}<div class="qhv-body" data-body><p class="qhv-loading">Abriendo archivo…</p></div><nav class="qhv-tabs qhv-tabs-bottom" data-tabs aria-label="Pestañas del libro"></nav><footer class="qhv-foot" data-foot></footer>`);
 let zoom=1;const body=d.querySelector('[data-body]');const apply=()=>{const t=body.querySelector('.qhv-sheet');if(t)t.style.zoom=zoom;d.querySelector('[data-zoomv]').textContent=Math.round(zoom*100)+'%'};
 d.querySelectorAll('[data-zoom]').forEach(b=>b.onclick=()=>{zoom=Math.min(2,Math.max(.4,zoom+Number(b.dataset.zoom)*.1));apply()});
 if(onDownload)d.querySelector('[data-dl]').onclick=()=>onDownload();
 (async()=>{try{if(!window.XLSX)throw new Error('No se pudo cargar la biblioteca para leer Excel. Revise la conexión y vuelva a intentarlo.');
  const bytes=await load();if(!bytes||!bytes.byteLength)throw new Error('El archivo está vacío o no existe.');
  let sheets;try{sheets=workbookToHtml(window.XLSX,bytes)}catch(e){throw new Error('El archivo está dañado o no es un Excel válido ('+e.message+').')}
  const tabs=d.querySelector('[data-tabs]');const show=i=>{body.innerHTML=sheets[i].html;tabs.querySelectorAll('button').forEach((b,j)=>b.classList.toggle('active',i===j));d.querySelector('[data-foot]').textContent=`Hoja «${sheets[i].name}» · ${sheets[i].cells} celda(s) con contenido · vista de solo lectura`;apply();search()};
  tabs.innerHTML=`<span class="qhv-tabcount">${sheets.length} hoja(s)</span>`+sheets.map((s,i)=>`<button type="button" data-i="${i}">${esc(s.name)}</button>`).join('');tabs.querySelectorAll('button').forEach(b=>b.onclick=()=>show(Number(b.dataset.i)));
  const q=d.querySelector('[data-q]');const search=()=>{const t=norm(q.value);let first=null,n=0;body.querySelectorAll('td').forEach(td=>{const hit=t&&norm(td.textContent).includes(t);td.classList.toggle('qhv-hit',Boolean(hit));if(hit){n++;first||=td}});if(first)first.scrollIntoView({block:'center',inline:'center'});if(t)d.querySelector('[data-foot]').textContent=`${n} coincidencia(s) para «${q.value}»`};
  q.oninput=search;const si=sheets.findIndex(x=>norm(x.name)===norm(startSheet));show(si>=0?si:0);tabs.querySelector('button.active')?.scrollIntoView({inline:'center',block:'nearest'});
 }catch(e){body.innerHTML=`<div class="qhv-error" role="alert"><b>No se pudo mostrar el Excel</b><p>${esc(e.message)}</p></div>`}})();
 return d;
}

// ---------- Visor de evidencias ----------
// items: [{name,kind:'Foto'|'PDF'|'Excel'|'Archivo',where,by,at,label,load:async()=>Blob,download:async()=>void}]
export function openEvidenceViewer({title,items,start=0}){
 const urls=[];const {d}=dialog('qhv-evidence',`<header class="qhv-head"><div><b>${esc(title)}</b><small data-meta></small></div><div class="qhv-tools"><button type="button" class="secondary" data-prev aria-label="Anterior">‹</button><span data-pos></span><button type="button" class="secondary" data-next aria-label="Siguiente">›</button><button type="button" class="secondary" data-dl>Descargar</button><button type="button" class="secondary" data-qhv-close aria-label="Cerrar">${ICON.close}</button></div></header><div class="qhv-body qhv-stage" data-stage></div>`);
 d.addEventListener('qhv-closed',()=>urls.forEach(u=>URL.revokeObjectURL(u)));
 let i=start;const stage=d.querySelector('[data-stage]');
 const render=async()=>{const it=items[i];d.querySelector('[data-pos]').textContent=`${i+1} / ${items.length}`;d.querySelector('[data-meta]').textContent=[it.name,it.kind,it.label,it.where,it.by&&`adjuntado por ${it.by}`,it.at&&dmy(it.at)].filter(Boolean).join(' · ');
  d.querySelector('[data-prev]').disabled=i===0;d.querySelector('[data-next]').disabled=i>=items.length-1;stage.innerHTML='<p class="qhv-loading">Cargando evidencia…</p>';
  try{const blob=await it.load();if(!blob)throw new Error(it.unavailable||'La evidencia no está disponible en este equipo ni en el servidor.');
   if(it.kind==='Excel'){stage.innerHTML='';const bytes=new Uint8Array(await blob.arrayBuffer());let sheets;try{sheets=workbookToHtml(window.XLSX,bytes)}catch(e){throw new Error('El Excel está dañado: '+e.message)}stage.innerHTML=sheets.map(s=>`<h4 class="qhv-sheetname">${esc(s.name)}</h4>${s.html}`).join('');return}
   const url=URL.createObjectURL(blob);urls.push(url);
   if(it.kind==='Foto'||/^image\//.test(blob.type))stage.innerHTML=`<img class="qhv-photo" src="${url}" alt="${esc(it.name)}">`;
   else if(it.kind==='PDF'||blob.type==='application/pdf')stage.innerHTML=`<iframe class="qhv-pdf" src="${url}" title="${esc(it.name)}"></iframe>`;
   else stage.innerHTML=`<div class="qhv-error"><b>Vista previa no disponible para este tipo de archivo</b><p>Use «Descargar» para abrirlo con su programa.</p></div>`;
  }catch(e){stage.innerHTML=`<div class="qhv-error" role="alert"><b>No se puede mostrar la evidencia</b><p>${esc(e.message)}</p></div>`}};
 d.querySelector('[data-prev]').onclick=()=>{if(i>0){i--;render()}};d.querySelector('[data-next]').onclick=()=>{if(i<items.length-1){i++;render()}};
 d.querySelector('[data-dl]').onclick=()=>items[i].download?.();
 d.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'&&i>0){i--;render()}if(e.key==='ArrowRight'&&i<items.length-1){i++;render()}});
 render();return d;
}

// ---------- Detalle de registro ----------
// ctx: {kindLabel,title,party,lot,dateIso,sync,evidence:[...items as above with thumb], retired, audit:async()=>[], labelFor(k), canEdit:{ok,reason}, onEdit, onExcel, onDownload, catalog:[]}
const HIDDEN=new Set(['id','type','kind','evidencias','evidenciasRetiradas','items','controlPesos','controls','evidenceManifest','_pending','_atomicAudit','revisionEvidencia','lifeException','fotos','adjuntos','createdAtServer','ownerUid','conformado']);
export async function openRecordDetail(record,ctx){
 const r=record;const m=recordMeasurements(r);
 const evals=m.rows.map(x=>evaluateCompliance(x,{producto:r.producto||ctx.title,fecha:ctx.dateIso,catalog:ctx.catalog||[]}));
 const head=[['Código / tipo',ctx.kindLabel],['Fecha',dmy(ctx.dateIso)],['Producto',ctx.title],['Proveedor / productor / cliente',ctx.party],['Lote',ctx.lot],['Variedad',r.variedad],['N° recepción',r.rg001_recepcion||r.numeroRecepcion],['Estado',r.estado],['Responsable',r.rg001_realizadoPor||r.realizadoPor||r.createdBy||r.usuario],['Última modificación',[r.updatedBy,dmy(String(r.updatedAt||'').slice(0,10))].filter(Boolean).join(' · ')],['Sincronización',ctx.sync?.text]].filter(([,v])=>v!==undefined&&v!==null&&String(v).trim()!=='');
 const shown=new Set(['fecha','producto','proveedor','productor','cliente','lote','variedad','rg001_recepcion','estado','updatedBy','updatedAt','createdBy','createdAt','realizadoPor','rg001_realizadoPor']);
 const other=Object.entries(r).filter(([k,v])=>!HIDDEN.has(k)&&!shown.has(k)&&!k.startsWith('_')&&v!==''&&v!==null&&v!==undefined&&typeof v!=='object').map(([k,v])=>[ctx.labelFor?.(k)||k,v]);
 const stClass=e=>({cumple:'ok','no-cumple':'bad',conflicto:'warn','unidad-incompatible':'warn','sin-requisito':'none'}[e.estado]);
 const {d,close}=dialog('qhv-detail',`<header class="qhv-head"><div><b>${esc(ctx.title)}${ctx.lot?` · Lote ${esc(ctx.lot)}`:''}</b><small>${esc(ctx.kindLabel)} · ${esc(dmy(ctx.dateIso))}</small></div><div class="qhv-tools">
  <button type="button" class="secondary" data-tab="resumen">Resumen</button><button type="button" class="secondary" data-tab="ev">Evidencias (${ctx.evidence.length})</button><button type="button" class="secondary" data-tab="hist">Historial</button>
  ${ctx.onExcel?'<button type="button" class="secondary" data-excel>Ver Excel</button>':''}${ctx.onOriginal?'<button type="button" class="secondary" data-original>Ver Excel original</button>':''}${ctx.onDownload?`<button type="button" class="secondary" data-dl>${esc(ctx.downloadLabel||'Descargar')}</button>`:''}
  <button type="button" class="primary" data-edit ${ctx.canEdit?.ok?'':`disabled title="${esc(ctx.canEdit?.reason||'')}"`}>Editar</button><button type="button" class="secondary" data-qhv-close aria-label="Cerrar">${ICON.close}</button></div></header>
  ${ctx.canEdit?.ok?'':`<p class="qhv-note">Vista de solo lectura. ${esc(ctx.canEdit?.reason||'')}</p>`}
  <div class="qhv-body" data-body>
  <section data-pane="resumen"><span class="rec-status st-${esc(norm(r.estado).replace(/[^a-z]/g,''))}">${esc(r.estado||'Sin estado')}</span>
   <dl class="qhv-grid">${head.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
   ${m.rows.length?`<h4>Mediciones y cumplimiento</h4><div class="qhv-table-wrap"><table class="qhv-table"><thead><tr><th>Parámetro</th><th>Valor</th><th>Límite aprobado</th><th>Resultado</th><th>Fuente · versión</th></tr></thead><tbody>${evals.map((e,i)=>{const q=e.requisito;const lim=q?[q.min!==undefined&&q.min!==null&&q.min!==''?`mín ${q.min}`:'',q.max!==undefined&&q.max!==null&&q.max!==''?`máx ${q.max}`:''].filter(Boolean).join(' · ')+' '+(q.unidad||''):'—';return `<tr><td>${esc(e.parametro)}${m.rows[i].detalle?`<small>${esc(m.rows[i].detalle)}</small>`:''}</td><td class="num">${esc(n1(e.valor))} ${esc(e.unidad)}</td><td>${esc(lim)}</td><td><span class="qhv-badge ${stClass(e)}">${esc(e.texto)}</span></td><td>${q?esc([q.documento,q.clausula&&`cl. ${q.clausula}`,q.version&&`v${q.version}`].filter(Boolean).join(' · ')):'—'}</td></tr>`}).join('')}</tbody></table></div>`:''}
   ${m.checks.length?`<ul class="qhv-checks">${m.checks.map(c=>`<li class="${c.ok?'ok':'bad'}">${c.ok?'✓':'✕'} ${esc(c.label)}</li>`).join('')}</ul>`:''}
   ${(r.items||[]).length?`<h4>Ítems</h4><div class="qhv-table-wrap"><table class="qhv-table"><thead><tr><th>Producto</th><th>Lote</th><th>Cantidad</th><th>Vencimiento</th><th>Resultado</th></tr></thead><tbody>${r.items.map(i=>`<tr><td>${esc(i.producto)}</td><td>${esc(i.lote)}</td><td>${esc(i.cantidad)}</td><td>${esc(dmy(i.vencimiento))}</td><td>${esc(i.resultado)}</td></tr>`).join('')}</tbody></table></div>`:''}
   ${other.length?`<details class="qhv-more"><summary>Todos los campos registrados (${other.length})</summary><dl class="qhv-grid">${other.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></details>`:''}
  </section>
  <section data-pane="ev" hidden>${ctx.evidence.length?`<div class="qhv-gallery">${ctx.evidence.map((e,i)=>`<button type="button" class="qhv-tile" data-ev="${i}">${e.thumb?`<img src="${esc(e.thumb)}" alt="">`:`<span class="qhv-kind">${esc(e.kind)}</span>`}<b>${esc(e.name)}</b><small>${esc([e.where,e.by].filter(Boolean).join(' · '))}</small></button>`).join('')}</div>`:'<p class="muted">Este registro no tiene evidencias activas.</p>'}
   ${ctx.retired?.length?`<details class="qhv-more"><summary>Archivos retirados o reemplazados (${ctx.retired.length})</summary><ul>${ctx.retired.map(x=>`<li><b>${esc(x.name||'archivo')}</b> · ${x.tipo==='reemplazo'?'reemplazado':'retirado'} por ${esc(x.removedBy||'')} el ${esc(String(x.removedAt||'').slice(0,16).replace('T',' '))} · Motivo: ${esc(x.reason||'')}</li>`).join('')}</ul></details>`:''}</section>
  <section data-pane="hist" hidden><p class="qhv-loading">Cargando historial…</p></section></div>`);
 const panes=d.querySelectorAll('[data-pane]');const tab=name=>{panes.forEach(p=>p.hidden=p.dataset.pane!==name);d.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));if(name==='hist')loadHist()};
 d.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tab));tab('resumen');
 let histLoaded=false;const loadHist=async()=>{if(histLoaded)return;histLoaded=true;const host=d.querySelector('[data-pane="hist"]');try{const rows=await ctx.audit();host.innerHTML=rows.length?`<ol class="qhv-history">${rows.map(a=>`<li><b>${esc(a.action||a.accion||'cambio')}</b> · ${esc(a.user||a.usuario||a.by||'')} · ${esc(String(a.at||a.fecha||'').slice(0,16).replace('T',' '))}${a.reason||a.motivo?` · Motivo: ${esc(a.reason||a.motivo)}`:''}${a.changes?.length?`<ul>${a.changes.map(c=>`<li>${esc(c.field)}: «${esc(c.before)}» → «${esc(c.after)}»</li>`).join('')}</ul>`:''}</li>`).join('')}</ol>`:'<p class="muted">Sin eventos de auditoría registrados para este registro.</p>'}catch(e){host.innerHTML=`<div class="qhv-error" role="alert"><b>No se pudo cargar el historial</b><p>${esc(e.message)}</p></div>`}};
 d.querySelectorAll('[data-ev]').forEach(b=>b.onclick=()=>openEvidenceViewer({title:'Evidencias · '+ctx.title,items:ctx.evidence,start:Number(b.dataset.ev)}));
 d.querySelector('[data-excel]')?.addEventListener('click',()=>ctx.onExcel());d.querySelector('[data-original]')?.addEventListener('click',()=>ctx.onOriginal());d.querySelector('[data-dl]')?.addEventListener('click',()=>ctx.onDownload());
 d.querySelector('[data-edit]').onclick=()=>{if(!ctx.canEdit?.ok)return;close();ctx.onEdit()};
 return d;
}

// ---------- Gráficos SVG simples (sin bibliotecas) ----------
const MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
export function monthLabel(ym){const [y,m]=String(ym).split('-');return MES[Number(m)-1]?`${MES[Number(m)-1]} ${String(y).slice(2)}`:ym}
export function columnChart(rows,{height=170}={}){if(!rows.length)return '<p class="muted">Sin datos disponibles.</p>';const data=rows.slice(-12),max=Math.max(...data.map(r=>r[1]),1),w=Math.max(300,data.length*56),bw=Math.min(34,w/data.length-18);
 return `<svg class="qhd-cols" viewBox="0 0 ${w} ${height+34}" role="img" aria-label="Evolución mensual de registros">${data.map(([k,v],i)=>{const x=i*(w/data.length)+(w/data.length-bw)/2,h=Math.max(2,v*height/max),y=height-h+14;return `<g><title>${esc(monthLabel(k))}: ${v}</title><rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="4"></rect><text x="${x+bw/2}" y="${y-4}" text-anchor="middle" class="v">${v}</text><text x="${x+bw/2}" y="${height+30}" text-anchor="middle">${esc(monthLabel(k))}</text></g>`}).join('')}</svg>`}

// RG-CL-001 ingresado en la aplicación → mismo formato que un análisis importado desde Excel,
// para que el Dashboard de Recepciones incluya los registros reales (antes solo veía los Excel importados).
export function analysisFromRecord(r){
 if(r?.kind!=='rg-cl-001'||r.eliminado===true||r.estado==='Anulado')return null;
 const c=calculateRg001(r);const has=c.kernelWeight>0;
 // Recepción sin análisis de pepa: se lista igual, con indicadores vacíos (nunca en cero).
 const pk=w=>has?Math.round(w*1000/c.kernelWeight)/10:null;
 const [ma,cu,cl]=c.categoryWeights,[el,li,la,am,y1,y2]=c.colorTotals;const hf=numOrNull(r.rg001_humedadFinal);
 return {id:'app_'+r.id,recordId:r.id,lote:String(r.rg001_recepcion||r.lote||''),fecha:recordIso(r),productor:String(r.proveedor||r.productor||''),variedad:String(r.variedad||''),
  presentacion:{mariposas:pk(ma),cuartos:pk(cu),cuartillos:pk(cl)},color:{extraLight:pk(el),light:pk(li),lightAmbar:pk(la),ambar:pk(am),yellowI:pk(y1),yellowII:pk(y2)},
  defectos:has?c.defectPercent:null,humedadFinal:hf,rendimiento:has&&c.sampleWeight>0?c.kernelYield:null,muestraPepaGr:has?c.kernelWeight:null,observaciones:String(r.rg001_observaciones||''),source:{format:'app',estado:r.estado||''}};
}
export function mergeAnalyses(imported,records){const out=[...(imported||[])];const seen=new Set(out.map(a=>a.lote+'|'+a.fecha));for(const r of records||[]){const a=analysisFromRecord(r);if(a&&a.lote&&!seen.has(a.lote+'|'+a.fecha)){seen.add(a.lote+'|'+a.fecha);out.push(a)}}return out}

// ---------- Libro de recepciones (una pestaña por recepción, como la planilla RG-CL-001) ----------
// tabs: [{name, info, load:async()=>({bytes, sheet}), download?:()=>void}]. Cada pestaña se carga al abrirla.
export function openBookViewer({title,subtitle='',tabs,start=0,note='',onDownloadBook=null}){
 const {d}=dialog('qhv-excel qhv-book',`<header class="qhv-head"><div><b>${esc(title)}</b><small>${esc(subtitle)}</small></div><div class="qhv-tools">
  <label class="qhv-search"><span class="sr-only">Ir a lote</span><input type="search" placeholder="Ir a lote…" data-lot></label>
  <label class="qhv-search"><span class="sr-only">Buscar en la hoja</span><input type="search" placeholder="Buscar en la hoja" data-q></label>
  <button type="button" class="secondary" data-zoom="-1" aria-label="Reducir">−</button><span data-zoomv>100%</span><button type="button" class="secondary" data-zoom="1" aria-label="Ampliar">+</button>
  <button type="button" class="secondary" data-dl>Descargar esta hoja</button>${onDownloadBook?'<button type="button" data-dlbook>Descargar libro completo</button>':''}<button type="button" class="secondary" data-qhv-close aria-label="Cerrar">${ICON.close}</button></div></header>
  ${note?`<p class="qhv-note">${esc(note)}</p>`:''}<p class="qhv-sheetinfo" data-info></p><div class="qhv-body" data-body></div>
  <nav class="qhv-tabs qhv-tabs-bottom" data-tabs aria-label="Pestañas del libro"></nav><footer class="qhv-foot" data-foot></footer>`);
 const body=d.querySelector('[data-body]'),tabsEl=d.querySelector('[data-tabs]'),info=d.querySelector('[data-info]'),q=d.querySelector('[data-q]');
 let zoom=1,cur=-1;const cache=new Map();
 const apply=()=>{const t=body.querySelector('.qhv-sheet');if(t)t.style.zoom=zoom;d.querySelector('[data-zoomv]').textContent=Math.round(zoom*100)+'%'};
 d.querySelectorAll('[data-zoom]').forEach(b=>b.onclick=()=>{zoom=Math.min(2,Math.max(.4,zoom+Number(b.dataset.zoom)*.1));apply()});
 const search=()=>{const t=norm(q.value);let first=null,n=0;body.querySelectorAll('td').forEach(td=>{const hit=t&&norm(td.textContent).includes(t);td.classList.toggle('qhv-hit',Boolean(hit));if(hit){n++;first||=td}});if(first)first.scrollIntoView({block:'center',inline:'center'});if(t)d.querySelector('[data-foot]').textContent=`${n} coincidencia(s) para «${q.value}» en esta hoja`};
 q.oninput=search;
 tabsEl.innerHTML=`<span class="qhv-tabcount">${tabs.length} recepción(es)</span>`+tabs.map((t,i)=>`<button type="button" data-i="${i}" title="${esc(t.info||'')}">${esc(t.name)}</button>`).join('');
 const show=async i=>{cur=i;const t=tabs[i];tabsEl.querySelectorAll('button').forEach((b,j)=>b.classList.toggle('active',i===j));tabsEl.querySelector('button.active')?.scrollIntoView({inline:'center',block:'nearest'});
  info.textContent=t.info||'';info.classList.toggle('warn',/⚠/.test(t.info||''));body.innerHTML='<p class="qhv-loading">Abriendo pestaña…</p>';d.querySelector('[data-foot]').textContent='';
  try{if(!window.XLSX)throw new Error('No se pudo cargar la biblioteca para leer Excel. Revise la conexión.');
   let html=cache.get(i);if(!html){const {bytes,sheet}=await t.load();if(!bytes?.byteLength)throw new Error('El archivo está vacío o no existe.');let styles=null;try{styles=await readSheetStyles(bytes,sheet||null)}catch(e){console.warn('Formato Excel',e)}const sh=workbookToHtml(window.XLSX,bytes,{only:sheet||null,styles})[0];if(!sh)throw new Error(`La pestaña «${sheet}» no existe en el archivo.`);html=sh.html;cache.set(i,html)}
   if(cur!==i)return;body.innerHTML=html;apply();search();d.querySelector('[data-foot]').textContent=`Pestaña ${i+1} de ${tabs.length} · vista de solo lectura`;
  }catch(e){if(cur===i)body.innerHTML=`<div class="qhv-error" role="alert"><b>No se pudo mostrar esta recepción</b><p>${esc(e.message)}</p></div>`}};
 tabsEl.querySelectorAll('button').forEach(b=>b.onclick=()=>show(Number(b.dataset.i)));
 d.querySelector('[data-lot]').oninput=e=>{const v=norm(e.target.value);if(!v)return;const i=tabs.findIndex(t=>norm(t.name).includes(v)||norm(t.info).includes(v));if(i>=0&&i!==cur)show(i)};
 d.querySelector('[data-dl]').onclick=()=>tabs[cur]?.download?.();
 const bookBtn=d.querySelector('[data-dlbook]');if(bookBtn)bookBtn.onclick=async()=>{const foot=d.querySelector('[data-foot]');bookBtn.disabled=true;const label=bookBtn.textContent;
  try{const res=await onDownloadBook((i,n)=>{bookBtn.textContent=`Armando libro… ${Math.min(100,Math.round(i*100/Math.max(1,n)))} %`});
   foot.textContent=`Libro descargado: ${res.sheets} pestaña(s)`+(res.skipped?.length?` · ${res.skipped.length} no se pudieron incluir: ${res.skipped.map(x=>x.name).join(', ')}`:'');foot.classList.toggle('warn',Boolean(res.skipped?.length))}
  catch(e){foot.textContent='No se pudo armar el libro: '+e.message;foot.classList.add('warn')}finally{bookBtn.disabled=false;bookBtn.textContent=label}};
 d.addEventListener('keydown',e=>{if(e.target.matches('input'))return;if(e.key==='ArrowRight'&&cur<tabs.length-1)show(cur+1);if(e.key==='ArrowLeft'&&cur>0)show(cur-1)});
 if(!tabs.length)body.innerHTML='<div class="qhd-empty"><b>Sin recepciones</b><p>Aún no hay recepciones de este registro.</p></div>';else show(Math.max(0,Math.min(start,tabs.length-1)));
 return d;
}

// ---------- Formato real del Excel (bordes, rellenos, fuentes, alineación) leído del propio archivo ----------
// SheetJS (versión libre) no entrega bordes; se leen styles.xml y la hoja con JSZip para que la vista se parezca al 01 original.
const BORDER={thin:'1px solid',hair:'1px dotted',dotted:'1px dotted',dashed:'1px dashed',dashDot:'1px dashed',mediumDashed:'2px dashed',medium:'2px solid',thick:'3px solid',double:'3px double'};
function tintHex(hex,t){if(!t)return hex;const c=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16));const r=c.map(v=>Math.round(t<0?v*(1+t):v+(255-v)*t));return r.map(v=>Math.max(0,Math.min(255,v)).toString(16).padStart(2,'0')).join('')}
export async function readSheetStyles(bytes,sheetName=null,JSZipClass=globalThis.JSZip){
 if(!JSZipClass)return null;const zip=await JSZipClass.loadAsync(bytes);const txt=async p=>(await zip.file(p)?.async('string'))||'';
 const wbx=await txt('xl/workbook.xml'),rels=await txt('xl/_rels/workbook.xml.rels');
 const sheets=[...wbx.matchAll(/<sheet\b[^>]*>/g)].map(m=>({name:(m[0].match(/name="([^"]*)"/)||[])[1],rid:(m[0].match(/r:id="([^"]*)"/)||[])[1]}));
 const dec=v=>String(v||'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'");
 const target=sheetName?sheets.find(x=>dec(x.name)===sheetName):sheets[0];if(!target)return null;
 const relTag=[...rels.matchAll(/<Relationship\b[^>]*>/g)].map(m=>m[0]).find(t=>t.includes(`Id="${target.rid}"`));if(!relTag)return null;
 let path=(relTag.match(/Target="([^"]*)"/)||[])[1]||'';path=path.startsWith('/')?path.slice(1):'xl/'+path.replace(/^\.\//,'');
 const sheet=await txt(path),stylesX=await txt('xl/styles.xml'),theme=await txt('xl/theme/theme1.xml');
 const themeCols=['lt1','dk1','lt2','dk2','accent1','accent2','accent3','accent4','accent5','accent6'].map(k=>{const m=theme.match(new RegExp(`<a:${k}>[\\s\\S]*?(?:srgbClr val|lastClr)="([0-9A-Fa-f]{6})"`));return m?m[1]:(k==='lt1'?'FFFFFF':'000000')});
 const color=x=>{if(!x)return null;const rgb=(x.match(/rgb="([0-9A-Fa-f]{6,8})"/)||[])[1];const th=(x.match(/theme="(\d+)"/)||[])[1];const tint=Number((x.match(/tint="([-0-9.]+)"/)||[])[1]||0);let h=rgb?rgb.slice(-6):th!==undefined?themeCols[Number(th)]:null;if((x.match(/indexed="(\d+)"/)||[])[1]==='64')h=null;return h?'#'+tintHex(h,tint):null};
 const list=(tag,item)=>{const b=(stylesX.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`))||[])[1]||'';return [...b.matchAll(new RegExp(`<${item}\\b[^>]*?(?:/>|>[\\s\\S]*?</${item}>)`,'g'))].map(m=>m[0])};
 const fonts=list('fonts','font').map(f=>{const st=[];if(/<b\/>|<b val="(1|true)"/.test(f))st.push('font-weight:700');if(/<i\/>/.test(f))st.push('font-style:italic');const sz=(f.match(/<sz val="([\d.]+)"/)||[])[1];if(sz)st.push(`font-size:${Math.round(Number(sz)*1.333)}px`);const c=color((f.match(/<color\b[^>]*\/>/)||[])[0]);if(c&&c!=='#000000')st.push('color:'+c);return st.join(';')});
 const fills=list('fills','fill').map(f=>{if(!/patternType="solid"/.test(f))return '';const c=color((f.match(/<fgColor\b[^>]*\/>/)||[])[0]);return c&&c.toLowerCase()!=='#ffffff'?'background:'+c:''});
 const borders=list('borders','border').map(b=>{const o={};for(const side of ['left','right','top','bottom']){const m=b.match(new RegExp(`<${side}\\b([^>]*?)(?:/>|>([\\s\\S]*?)</${side}>)`));const sty=m&&(m[1].match(/style="(\w+)"/)||[])[1];if(sty&&BORDER[sty])o[side]=`${BORDER[sty]} ${color(m[2]||'')||'#000'}`}return o});
 const xfs=list('cellXfs','xf').map(x=>{const n=k=>Number((x.match(new RegExp(`${k}="(\\d+)"`))||[])[1]||0);const al=x.match(/<alignment\b[^>]*\/>/)?.[0]||'';const h=(al.match(/horizontal="(\w+)"/)||[])[1],v=(al.match(/vertical="(\w+)"/)||[])[1];
  const bd=borders[n('borderId')]||{};const st=[fonts[n('fontId')],fills[n('fillId')],...Object.entries(bd).map(([k,v2])=>`border-${k}:${v2}`)];if(h&&h!=='general')st.push('text-align:'+(h==='centerContinuous'?'center':h));if(v)st.push('vertical-align:'+(v==='center'?'middle':v));if(/wrapText="(1|true)"/.test(al))st.push('white-space:pre-wrap');
  return {css:st.filter(Boolean).join(';'),right:bd.right,bottom:bd.bottom}});
 const map=new Map();for(const m of sheet.matchAll(/<c\b([^>]*?)(?:\/>|>)/g)){const r=(m[1].match(/\br="([A-Z]+\d+)"/)||[])[1],si=(m[1].match(/\bs="(\d+)"/)||[])[1];if(r&&si&&xfs[Number(si)]?.css)map.set(r,xfs[Number(si)])}
 return map;
}
