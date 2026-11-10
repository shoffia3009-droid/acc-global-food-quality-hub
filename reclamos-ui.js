// Pantalla «Reclamos a proveedores» (10-11-2026). Usa la lógica pura de reclamos.js y el guardado normal de la app (qualityRecords, type 'reclamo').
import {MESES,ESTADOS,AREAS,DEFECTOS,TIPOS,RETENCION,SOLICITUD,RG140_COLUMNS,isReclamo,nextNumero,monthStats,trend,rg140Rows,parseRg140,buildMonthlyPptx,buildRg114Pdf,dmy,fmtPct} from './reclamos.js?v=20261110-1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=(s,r=document)=>r.querySelector(s);
const opts=(list,v)=>list.map(x=>`<option${x===v?' selected':''}>${esc(x)}</option>`).join('');
const today=()=>new Date().toISOString().slice(0,10);
const HIST_KEY='qh_reclamos_historico';
const loadHist=()=>{try{return JSON.parse(localStorage.getItem(HIST_KEY)||'{}')}catch{return {}}};
const saveHist=h=>{try{localStorage.setItem(HIST_KEY,JSON.stringify(h))}catch{}};
function loadScript(src){return new Promise((ok,ko)=>{if([...document.scripts].some(s=>s.src===src))return ok();const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>ko(new Error('No se pudo cargar '+src));document.head.appendChild(s)})}
const PPTX_URL='https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js';

let api=null,month='';
export function initReclamos(adapter){api=adapter;month=today().slice(0,7);const root=$('#reclamos');if(!root)return;
 root.innerHTML=`<div class="pagehead"><div><p class="eyebrow red">PROVEEDORES</p><h1>Reclamos a proveedores</h1><p class="muted">RG-CL-114 por reclamo · informe mensual (PPT) · registro RG-PL-140</p></div>
  <div class="row rc-actions"><button type="button" id="rcNew" data-write>+ Nuevo reclamo</button><button type="button" class="secondary" id="rcPpt">Informe mensual (PPT)</button><button type="button" class="secondary" id="rc140">RG-PL-140 (Excel)</button><label class="secondary rc-import" data-write>Importar RG-PL-140<input type="file" id="rcImport" accept=".xlsx,.xls" hidden></label></div></div>
 <div class="panel rc-bar"><label>Mes del informe<input type="month" id="rcMonth" value="${month}"></label><div id="rcKpis" class="rc-kpis"></div></div>
 <div class="panel"><div class="rc-grid">
  <div><h3>Por proveedor</h3><div id="rcProv"></div></div><div><h3>Por defecto principal</h3><div id="rcDef"></div></div><div><h3>Tendencia</h3><div id="rcTrend"></div></div></div></div>
 <div class="panel"><h3>Reclamos del mes</h3><div class="rc-tablewrap"><table class="rc-table"><thead><tr><th>N°</th><th>Fecha</th><th>Proveedor</th><th>Producto</th><th>Defecto</th><th>Retención</th><th>Estado</th><th></th></tr></thead><tbody id="rcRows"></tbody></table></div></div>
 <dialog id="rcDialog" class="rc-dialog"><form method="dialog" id="rcForm"></form></dialog>`;
 $('#rcMonth').onchange=e=>{month=e.target.value||today().slice(0,7);render()};
 $('#rcNew').onclick=()=>openForm(null);
 $('#rcPpt').onclick=()=>void exportPpt();
 $('#rc140').onclick=()=>exportRg140();
 $('#rcImport').onchange=e=>void importRg140(e.target.files?.[0]).finally(()=>{e.target.value=''});
 render();
}
const all=()=>(api?.records()||[]).filter(isReclamo);
const ymOf=()=>{const [y,m]=month.split('-').map(Number);return {y,m}};
const bars=rows=>{if(!rows.length)return '<p class="muted">Sin reclamos en el mes.</p>';const max=Math.max(...rows.map(r=>r[1]));return rows.slice(0,8).map(([k,v])=>`<div class="rc-barrow"><span title="${esc(k)}">${esc(k)}</span><i style="--w:${Math.round(v*100/max)}%"></i><b>${v}</b></div>`).join('')};
export function render(){if(!api||!$('#rcRows'))return;const {y,m}=ymOf(),st=monthStats(all(),y,m),tr=trend(all(),y,m,loadHist());const w=api.canWrite();
 document.querySelectorAll('#reclamos [data-write]').forEach(el=>el.hidden=!w);
 const cerr=st.porEstado.find(e=>e[0]==='Cerrado')[1],open=st.total-cerr;
 $('#rcKpis').innerHTML=[['Reclamos',st.total],['Abiertos / en seguimiento',open],['Cerrados',cerr],['Proveedor con más reclamos',st.topProveedor?`${st.topProveedor.nombre} (${st.topProveedor.n})`:'—'],['Defecto principal',st.topDefecto?`${st.topDefecto.nombre} · ${fmtPct(st.topDefecto.pct)}`:'—']].map(([k,v])=>`<div class="rc-kpi"><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('');
 $('#rcProv').innerHTML=bars(st.porProveedor);$('#rcDef').innerHTML=bars(st.porDefecto);
 $('#rcTrend').innerHTML=`<div class="rc-trend"><div><small>${esc(st.mes)}</small><b>${tr.prev}: ${tr.mes.prev} · ${tr.cur}: ${tr.mes.cur}</b><p>${esc(tr.mes.frase)}</p></div><div><small>Acumulado a ${esc(st.mes.toLowerCase())}</small><b>${tr.prev}: ${tr.acumulado.prev} · ${tr.cur}: ${tr.acumulado.cur}</b><p>${esc(tr.acumulado.frase)}</p></div><button type="button" class="link" id="rcHist">Cargar cifras ${tr.prev} sin registro</button></div>`;
 $('#rcHist').onclick=()=>editHist(tr.prev);
 $('#rcRows').innerHTML=st.list.sort((a,b)=>String(b.fecha).localeCompare(String(a.fecha))).map(r=>`<tr><td><b>${esc(r.numero)}</b></td><td>${esc(dmy(r.fecha))}</td><td>${esc(r.proveedor)}</td><td>${esc(r.producto)}</td><td>${esc(r.defectoPrincipal||'')}</td><td>${esc(r.retencion||'')}</td><td><span class="rc-state" data-state="${esc(r.estado||'Abierto')}">${esc(r.estado||'Abierto')}</span></td>
  <td class="rc-act"><button type="button" class="secondary" data-rc-pdf="${esc(r.id)}">PDF RG-CL-114</button>${w?`<button type="button" class="secondary" data-rc-edit="${esc(r.id)}">Editar</button>`:''}</td></tr>`).join('')||`<tr><td colspan="8" class="muted">Sin reclamos en ${esc(st.mes.toLowerCase())} ${st.year}.${w?' Use «+ Nuevo reclamo».':''}</td></tr>`;
 document.querySelectorAll('[data-rc-pdf]').forEach(b=>b.onclick=()=>void exportPdf(all().find(r=>r.id===b.dataset.rcPdf),b));
 document.querySelectorAll('[data-rc-edit]').forEach(b=>b.onclick=()=>openForm(all().find(r=>r.id===b.dataset.rcEdit)));
}
function field(name,label,value,{type='text',list=null,required=false,wide=false,area=false}={}){
 const inner=list?`<select name="${name}"${required?' required':''}><option value=""></option>${opts(list,value)}</select>`:area?`<textarea name="${name}" rows="6"${required?' required':''}>${esc(value)}</textarea>`:`<input name="${name}" type="${type}" value="${esc(value)}"${required?' required':''}>`;
 return `<label class="${wide?'rc-wide':''}">${esc(label)}${required?' *':''}${inner}</label>`}
function openForm(r){const d=$('#rcDialog'),f=$('#rcForm'),isNew=!r;const y=new Date().getFullYear();
 r=r||{numero:nextNumero(api.records(),y),fecha:today(),estado:'Abierto',realizadoPor:api.userName(),area:'RECEPCIÓN',solicitud:SOLICITUD,retencion:'En retención/bloqueado'};
 f.innerHTML=`<header class="rc-dhead"><div><b>${isNew?'Nuevo reclamo':'Reclamo '+esc(r.numero)}</b><small>RG-CL-114 · Reclamo a proveedores</small></div><button type="button" class="secondary" value="cancel" data-close aria-label="Cerrar">✕</button></header>
 <div class="rc-form">${field('numero','N° Reclamo',r.numero,{required:true})}${field('fecha','Fecha',r.fecha,{type:'date',required:true})}
  ${field('proveedor','Proveedor',r.proveedor,{required:true,wide:true})}${field('producto','Producto',r.producto,{required:true,wide:true})}
  ${field('tipoProducto','Tipo producto (para el informe)',r.tipoProducto)}${field('area','Área de no conformidad',r.area,{list:AREAS})}
  ${field('guia','Guía de despacho',r.guia)}${field('facturaOC','Factura / OC',r.facturaOC)}${field('kilos','Kilos / unidades reclamadas',r.kilos)}${field('lote','Lote',r.lote)}
  ${field('descripcion','Descripción del reclamo',r.descripcion,{required:true,wide:true,area:true})}${field('solicitud','Solicitamos',r.solicitud||SOLICITUD,{wide:true})}
  ${field('defectoPrincipal','Defecto principal',r.defectoPrincipal,{list:DEFECTOS})}${field('tipoReclamo','Tipo reclamo',r.tipoReclamo,{list:TIPOS})}
  ${field('retencion','En retención / bloqueado',r.retencion,{list:RETENCION})}${field('realizadoPor','Realizado por',r.realizadoPor)}
  ${field('estado','Estado',r.estado||'Abierto',{list:ESTADOS,required:true})}${field('fechaCierre','Fecha de cierre',r.fechaCierre,{type:'date'})}
  ${field('respuestaProveedor','Respuesta del proveedor (acción correctiva / preventiva)',r.respuestaProveedor,{wide:true,area:true})}
  <label class="rc-wide">Fotos del reclamo (van en la hoja 2 del RG-CL-114)<input type="file" name="fotos" accept="image/*" multiple capture="environment"><small class="muted">${(r.evidencias||[]).length} foto(s) guardada(s)</small></label></div>
 <p class="rc-error" role="alert" hidden></p><footer class="rc-dfoot"><button type="button" class="secondary" data-close>Cancelar</button><button type="submit" value="save">Guardar reclamo</button></footer>`;
 f.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>d.close());
 f.estado.onchange=()=>{if(f.estado.value==='Cerrado'&&!f.fechaCierre.value)f.fechaCierre.value=today()};
 f.onsubmit=async e=>{e.preventDefault();const err=f.querySelector('.rc-error');err.hidden=true;
  const data={...r};for(const el of f.elements){if(!el.name||el.name==='fotos')continue;data[el.name]=String(el.value||'').trim()}
  if(!/^\d{1,4}-\d{4}$/.test(data.numero)){err.textContent='El N° de reclamo debe tener la forma 22-2026.';err.hidden=false;return}
  if(api.records().some(x=>x.type==='reclamo'&&x.id!==r.id&&x.numero===data.numero&&x.estado!=='Anulado')){err.textContent=`Ya existe el reclamo ${data.numero}.`;err.hidden=false;return}
  if(data.estado==='Cerrado'&&!data.fechaCierre){err.textContent='Indique la fecha de cierre.';err.hidden=false;return}
  const btn=f.querySelector('[type=submit]');btn.disabled=true;btn.textContent='Guardando…';
  try{const id=data.id||api.newId();data.id=id;const nuevas=await api.attachPhotos([...(f.fotos.files||[])],id);data.evidencias=[...(r.evidencias||[]),...nuevas];
   await api.save(data);d.close();month=data.fecha.slice(0,7);$('#rcMonth').value=month;render()}
  catch(ex){err.textContent='No se pudo guardar: '+ex.message;err.hidden=false}finally{btn.disabled=false;btn.textContent='Guardar reclamo'}};
 d.showModal();
}
function editHist(year){const h=loadHist();const cur=h[year]||{};const txt=prompt(`Reclamos por mes de ${year} (12 números separados por coma, enero a diciembre).\nSolo para meses sin registros en la app (por ejemplo, si el ${year} está en el Excel antiguo):`,MESES.map((_,i)=>cur[i+1]??'').join(','));
 if(txt===null)return;const vals=txt.split(',').map(s=>s.trim());h[year]={};vals.forEach((v,i)=>{if(v!==''&&!isNaN(+v))h[year][i+1]=+v});saveHist(h);render()}
async function exportPdf(r,btn){if(!r)return;const t=btn.textContent;btn.disabled=true;btn.textContent='Generando…';
 try{const jsPDF=window.jspdf?.jsPDF;if(!jsPDF)throw new Error('No se cargó la herramienta PDF.');const fotos=await api.photosFor(r);const logo=await api.logo();
  buildRg114Pdf(jsPDF,r,{fotos,logo}).save(`RG-CL-114 RECLAMO ${r.numero} ${String(r.proveedor||'').toUpperCase().slice(0,40)}.pdf`)}
 catch(e){alert('No se pudo generar el PDF: '+e.message)}finally{btn.disabled=false;btn.textContent=t}}
async function exportPpt(){const b=$('#rcPpt'),t=b.textContent;b.disabled=true;b.textContent='Generando PPT…';
 try{await loadScript(PPTX_URL);if(!window.PptxGenJS)throw new Error('No se cargó la herramienta de PowerPoint.');const {y,m}=ymOf(),st=monthStats(all(),y,m),tr=trend(all(),y,m,loadHist());
  await buildMonthlyPptx(window.PptxGenJS,st,tr).writeFile({fileName:`RECLAMOS PROVEEDORES ${st.mes.toUpperCase()} ${y}.pptx`})}
 catch(e){alert('No se pudo generar la PPT: '+e.message)}finally{b.disabled=false;b.textContent=t}}
function exportRg140(){const X=window.XLSX;if(!X)return alert('No se cargó la herramienta Excel.');const {y}=ymOf();
 const rows=[['REGISTRO CONSOLIDADO DE RECLAMOS A PROVEEDORES'],['Código: RG-PL-140','','Año: '+y,'','Departamento de Calidad · ACC Global Food'],[],RG140_COLUMNS.map(c=>c[1]),...rg140Rows(all(),y)];
 const ws=X.utils.aoa_to_sheet(rows);ws['!cols']=RG140_COLUMNS.map(([k])=>({wch:k==='descripcion'||k==='respuestaProveedor'?60:k==='proveedor'||k==='producto'?32:16}));ws['!merges']=[{s:{r:0,c:0},e:{r:0,c:RG140_COLUMNS.length-1}}];ws['!autofilter']={ref:X.utils.encode_range({s:{r:3,c:0},e:{r:Math.max(3,rows.length-1),c:RG140_COLUMNS.length-1}})};
 const wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws,'RG-PL-140 '+y);X.writeFile(wb,`RG-PL-140 Reclamos a Proveedores ${y}.xlsx`)}
async function importRg140(file){if(!file)return;const X=window.XLSX;if(!X)return alert('No se cargó la herramienta Excel.');
 try{const wb=X.read(await file.arrayBuffer(),{type:'array',cellDates:true});let found=[],info=null;
  for(const n of wb.SheetNames){const res=parseRg140(X.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:''}));if(res.reclamos.length){found=found.concat(res.reclamos);info=info||res}}
  if(!found.length)return alert('No se encontraron reclamos en el archivo. Revise que tenga una fila de títulos con Fecha, Proveedor y Producto.');
  const existing=new Set(api.records().filter(r=>r.type==='reclamo').map(r=>r.numero+'|'+r.proveedor));
  const byYear=new Map();const nuevos=found.map(r=>{const y=+String(r.fecha).slice(0,4);if(!/^\d{1,4}-\d{4}$/.test(r.numero||'')){const n=(byYear.get(y)||0)+1;byYear.set(y,n);r.numero=`${String(n).padStart(2,'0')}-${y}`}return r}).filter(r=>!existing.has(r.numero+'|'+r.proveedor));
  if(!confirm(`Se encontraron ${found.length} reclamo(s); ${nuevos.length} son nuevos para la app.\nColumnas reconocidas: ${info.columnas.join(', ')}.\n¿Importarlos?`))return;
  let ok=0;for(const r of nuevos){try{await api.save({...r,descripcion:r.descripcion||'(importado del RG-PL-140)',producto:r.producto||'(sin dato)',importado:true,id:api.newId()});ok++}catch(e){console.warn('Importar reclamo',r.numero,e)}}
  alert(`Importados ${ok} de ${nuevos.length} reclamo(s).`);render()}
 catch(e){alert('No se pudo leer el archivo: '+e.message)}}
