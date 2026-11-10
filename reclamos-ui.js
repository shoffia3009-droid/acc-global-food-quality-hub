// Pantalla «Reclamos a proveedores» (10-11-2026). Usa la lógica pura de reclamos.js y el guardado normal de la app (qualityRecords, type 'reclamo').
import {MESES,EMPRESAS,GF,CM,ESTADOS,AREAS,DEFECTOS,TIPOS,RETENCION,DOC_TRANSPORTE,SOLICITUD,HISTORICO_BASE,isReclamo,empresaDe,nextNumero,monthStats,trend,mergeHistorico,rg140Rows,fillRg140Template,parseRg140,dmy,fmtPct} from './reclamos.js?v=20261110-3';
import {buildMonthlyPptxFromTemplate,buildRg114Docx} from './reclamos-plantillas.js?v=20261110-1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=(s,r=document)=>r.querySelector(s);
const opts=(list,v)=>list.map(x=>`<option${x===v?' selected':''}>${esc(x)}</option>`).join('');
const today=()=>new Date().toISOString().slice(0,10);
const HIST_KEY='qh_reclamos_historico_v2';
const loadExtra=()=>{try{return JSON.parse(localStorage.getItem(HIST_KEY)||'{}')}catch{return {}}};
const loadHist=()=>mergeHistorico(HISTORICO_BASE,loadExtra());

const saveHist=h=>{try{localStorage.setItem(HIST_KEY,JSON.stringify(h))}catch{}};
const bytesOf=async url=>{const r=await fetch(url);if(!r.ok)throw new Error('No se encontró la plantilla '+url.split('/').pop());return new Uint8Array(await r.arrayBuffer())};
const download=(bytes,name,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)};
// Las fotos del formulario Word van en marcos 4:3 (800×600): se recortan al centro para que no se deformen.
const foto43=dataUrl=>new Promise((ok,ko)=>{const im=new Image();im.onload=()=>{const W=800,H=600,c=document.createElement('canvas');c.width=W;c.height=H;const r=Math.max(W/im.width,H/im.height),w=im.width*r,h=im.height*r;c.getContext('2d').drawImage(im,(W-w)/2,(H-h)/2,w,h);c.toBlob(b=>b?b.arrayBuffer().then(x=>ok({bytes:new Uint8Array(x)}),ko):ko(new Error('foto')),'image/jpeg',0.88)};im.onerror=()=>ko(new Error('No se pudo leer una foto'));im.src=dataUrl});

let api=null,month='',empresa=GF;
export function initReclamos(adapter){api=adapter;month=today().slice(0,7);const root=$('#reclamos');if(!root)return;
 root.innerHTML=`<div class="pagehead"><div><p class="eyebrow red">PROVEEDORES</p><h1>Reclamos a proveedores</h1><p class="muted">RG-CL-114 por reclamo · informe mensual (PPT) · registro RG-PL-140</p></div>
  <div class="row rc-actions"><button type="button" class="primary" id="rcNew" data-write>+ Nuevo reclamo</button><button type="button" class="secondary" id="rcPpt">PPT del mes</button><button type="button" class="secondary" id="rc140">Descargar RG-PL-140</button><label class="secondary rc-import" data-write>Importar RG-PL-140<input type="file" id="rcImport" accept=".xlsx,.xls" hidden></label></div></div>
 <div class="panel rc-bar"><label>Mes del informe<input type="month" id="rcMonth" value="${month}"></label><nav class="rc-emp" aria-label="Empresa">${EMPRESAS.map(e=>`<button type="button" data-rc-emp="${esc(e)}" class="${e===empresa?'active':''}">${esc(e)}</button>`).join('')}</nav><div id="rcKpis" class="rc-kpis"></div></div>
 <div class="panel"><div class="rc-grid">
  <div><h3>Por proveedor</h3><div id="rcProv"></div></div><div><h3>Por defecto principal</h3><div id="rcDef"></div></div><div><h3>Tendencia</h3><div id="rcTrend"></div></div></div></div>
 <div class="panel"><h3>Reclamos del mes</h3><div class="rc-tablewrap"><table class="rc-table"><thead><tr><th>N°</th><th>Fecha</th><th>Proveedor</th><th>Producto</th><th>Defecto</th><th>Retención</th><th>Estado</th><th></th></tr></thead><tbody id="rcRows"></tbody></table></div></div>
 <dialog id="rcDialog" class="rc-dialog"><form method="dialog" id="rcForm"></form></dialog>`;
 $('#rcMonth').onchange=e=>{month=e.target.value||today().slice(0,7);render()};
 root.querySelectorAll('[data-rc-emp]').forEach(b=>b.onclick=()=>{empresa=b.dataset.rcEmp;root.querySelectorAll('[data-rc-emp]').forEach(x=>x.classList.toggle('active',x===b));render()});
 $('#rcNew').onclick=()=>openForm(null);
 $('#rcPpt').onclick=()=>void exportPpt();
 $('#rc140').onclick=()=>exportRg140();
 $('#rcImport').onchange=e=>void importRg140(e.target.files?.[0]).finally(()=>{e.target.value=''});
 render();
}
const all=()=>(api?.records()||[]).filter(isReclamo);
const ymOf=()=>{const [y,m]=month.split('-').map(Number);return {y,m}};
const bars=rows=>{if(!rows.length)return '<p class="muted">Sin reclamos en el mes.</p>';const max=Math.max(...rows.map(r=>r[1]));return rows.slice(0,8).map(([k,v])=>`<div class="rc-barrow"><span title="${esc(k)}">${esc(k)}</span><i style="--w:${Math.round(v*100/max)}%"></i><b>${v}</b></div>`).join('')};
export function render(){if(!api||!$('#rcRows'))return;const {y,m}=ymOf(),st=monthStats(all(),y,m,empresa),tr=trend(all(),y,m,loadHist(),empresa);const w=api.canWrite();
 document.querySelectorAll('#reclamos [data-write]').forEach(el=>el.hidden=!w);
 const cerr=st.porEstado.find(e=>e[0]==='Cerrado')[1],open=st.total-cerr;
 $('#rcKpis').innerHTML=[['Reclamos',st.total],['Abiertos / en seguimiento',open],['Cerrados',cerr],['Proveedor con más reclamos',st.topProveedor?(st.topProveedor.n>1?`${st.topProveedor.nombre} (${st.topProveedor.n})`:'Sin tendencia definida'):'—'],['Defecto principal',st.topDefecto?`${st.topDefecto.nombre} · ${fmtPct(st.topDefecto.pct)}`:'—']].map(([k,v],i)=>`<div class="rc-kpi${i>2?' rc-kpi-text':''}"><small>${esc(k)}</small><b title="${esc(v)}">${esc(v)}</b></div>`).join('');$('#reclamos').dataset.emp=empresa;
 $('#rcProv').innerHTML=bars(st.porProveedor);$('#rcDef').innerHTML=bars(st.porDefecto);
 $('#rcTrend').innerHTML=`<div class="rc-trend"><div><small>${esc(st.mes)}</small><b>${tr.prev}: ${tr.mes.prev} · ${tr.cur}: ${tr.mes.cur}</b><p>${esc(tr.mes.frase)}</p></div><div><small>Acumulado enero–${esc(tr.mesHasta.toLowerCase())}</small><b>${tr.prev}: ${tr.acumulado.prev} · ${tr.cur}: ${tr.acumulado.cur}</b><p>${esc(tr.acumulado.frase)}</p></div><button type="button" class="link" id="rcHist">Cifras ${tr.prev} de ${esc(empresa)} sin registro</button><button type="button" class="link" id="rcHist2">Cifras ${tr.cur} sin registro</button></div>`;
 $('#rcHist').onclick=()=>editHist(tr.prev);$('#rcHist2').onclick=()=>editHist(tr.cur);
 $('#rcRows').innerHTML=st.list.sort((a,b)=>String(b.fecha).localeCompare(String(a.fecha))).map(r=>`<tr><td><b>${esc(r.numero)}</b></td><td>${esc(dmy(r.fecha))}</td><td>${esc(r.proveedor)}</td><td>${esc(r.producto)}</td><td>${esc(r.defectoPrincipal||'')}</td><td>${esc(r.retencion||'')}</td><td><span class="rc-state" data-state="${esc(r.estado||'Abierto')}">${esc(r.estado||'Abierto')}</span></td>
  <td class="rc-act"><button type="button" class="secondary" data-rc-pdf="${esc(r.id)}">RG-CL-114 (Word)</button>${w?`<button type="button" class="secondary" data-rc-edit="${esc(r.id)}">Editar</button>`:''}</td></tr>`).join('')||`<tr><td colspan="8" class="muted">Sin reclamos de ${esc(empresa)} en ${esc(st.mes.toLowerCase())} ${st.year}.${w?' Use «+ Nuevo reclamo».':''}</td></tr>`;
 document.querySelectorAll('[data-rc-pdf]').forEach(b=>b.onclick=()=>void exportPdf(all().find(r=>r.id===b.dataset.rcPdf),b));
 document.querySelectorAll('[data-rc-edit]').forEach(b=>b.onclick=()=>openForm(all().find(r=>r.id===b.dataset.rcEdit)));
}
function field(name,label,value,{type='text',list=null,required=false,wide=false,area=false}={}){
 const inner=list?`<select name="${name}"${required?' required':''}><option value=""></option>${opts(list,value)}</select>`:area?`<textarea name="${name}" rows="6"${required?' required':''}>${esc(value)}</textarea>`:`<input name="${name}" type="${type}" value="${esc(value)}"${required?' required':''}>`;
 return `<label class="${wide?'rc-wide':''}">${esc(label)}${required?' *':''}${inner}</label>`}
function openForm(r){const d=$('#rcDialog'),f=$('#rcForm'),isNew=!r;const y=new Date().getFullYear();
 r=r||{empresa,numero:nextNumero(api.records(),y,empresa),fecha:today(),estado:'Abierto',realizadoPor:api.userName(),area:'RECEPCIÓN',solicitud:SOLICITUD,retencion:'En retención/bloqueado',tipoDocumento:'Guía de Despacho'};
 f.innerHTML=`<header class="rc-dhead"><div><b>${isNew?'Nuevo reclamo':'Reclamo '+esc(r.numero)}</b><small>RG-CL-114 · Reclamo a proveedores</small></div><button type="button" class="secondary" value="cancel" data-close aria-label="Cerrar">✕</button></header>
 <div class="rc-form">${field('empresa','Empresa',empresaDe(r),{list:EMPRESAS,required:true})}${field('numero','N° Reclamo',r.numero,{required:true})}${field('fecha','Fecha',r.fecha,{type:'date',required:true})}
  ${field('proveedor','Proveedor',r.proveedor,{required:true,wide:true})}${field('producto','Producto',r.producto,{required:true,wide:true})}
  ${field('tipoProducto','Tipo producto (para el informe)',r.tipoProducto)}${field('area','Área de no conformidad',r.area,{list:AREAS})}
  ${field('tipoDocumento','Documento de transporte',r.tipoDocumento||'Guía de Despacho',{list:DOC_TRANSPORTE})}${field('guia','N° guía / B/L / contenedor',r.guia)}${field('facturaOC','Factura / OC',r.facturaOC)}${field('kilos','Kilos / unidades reclamadas',r.kilos)}${field('lote','Lote',r.lote)}
  ${field('descripcion','Descripción del reclamo',r.descripcion,{required:true,wide:true,area:true})}${field('solicitud','Solicitamos',r.solicitud||SOLICITUD,{wide:true})}
  ${field('defectoPrincipal','Defecto principal',r.defectoPrincipal,{list:DEFECTOS.includes(r.defectoPrincipal)||!r.defectoPrincipal?DEFECTOS:[...DEFECTOS,r.defectoPrincipal]})}${field('tipoReclamo','Tipo reclamo',r.tipoReclamo,{list:TIPOS})}
  ${field('retencion','En retención / bloqueado',r.retencion,{list:RETENCION})}${field('realizadoPor','Realizado por',r.realizadoPor)}
  ${field('estado','Estado',r.estado||'Abierto',{list:ESTADOS,required:true})}${field('fechaCierre','Fecha de cierre',r.fechaCierre,{type:'date'})}
  ${field('respuestaProveedor','Respuesta del proveedor (acción correctiva / preventiva)',r.respuestaProveedor,{wide:true,area:true})}
  <label class="rc-wide">Fotos del reclamo (van de a dos, después de la descripción, como en el RG-CL-114)<input type="file" name="fotos" accept="image/*" multiple capture="environment"><small class="muted">${(r.evidencias||[]).length} foto(s) guardada(s)</small></label></div>
 <p class="rc-error" role="alert" hidden></p><footer class="rc-dfoot"><button type="button" class="secondary" data-close>Cancelar</button><button type="submit" value="save">Guardar reclamo</button></footer>`;
 f.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>d.close());
 f.estado.onchange=()=>{if(f.estado.value==='Cerrado'&&!f.fechaCierre.value)f.fechaCierre.value=today()};
 if(isNew)f.empresa.onchange=()=>{f.numero.value=nextNumero(api.records(),(f.fecha.value||today()).slice(0,4),f.empresa.value)};
 f.onsubmit=async e=>{e.preventDefault();const err=f.querySelector('.rc-error');err.hidden=true;
  const data={...r};for(const el of f.elements){if(!el.name||el.name==='fotos')continue;data[el.name]=String(el.value||'').trim()}
  if(!/^\d{1,4}-\d{4}$/.test(data.numero)){err.textContent='El N° de reclamo debe tener la forma 22-2026.';err.hidden=false;return}
  if(api.records().some(x=>x.type==='reclamo'&&x.id!==r.id&&x.numero===data.numero&&empresaDe(x)===data.empresa&&x.estado!=='Anulado')){err.textContent=`Ya existe el reclamo ${data.numero} de ${data.empresa}.`;err.hidden=false;return}
  if(data.estado==='Cerrado'&&!data.fechaCierre){err.textContent='Indique la fecha de cierre.';err.hidden=false;return}
  const btn=f.querySelector('[type=submit]');btn.disabled=true;btn.textContent='Guardando…';
  try{const id=data.id||api.newId();data.id=id;const nuevas=await api.attachPhotos([...(f.fotos.files||[])],id);data.evidencias=[...(r.evidencias||[]),...nuevas];
   await api.save(data);d.close();month=data.fecha.slice(0,7);$('#rcMonth').value=month;empresa=data.empresa;document.querySelectorAll('[data-rc-emp]').forEach(x=>x.classList.toggle('active',x.dataset.rcEmp===empresa));render()}
  catch(ex){err.textContent='No se pudo guardar: '+ex.message;err.hidden=false}finally{btn.disabled=false;btn.textContent='Guardar reclamo'}};
 d.showModal();
}
function editHist(year){const ex=loadExtra(),cur=loadHist()?.[empresa]?.[year]||{};
 const txt=prompt(`${empresa} · reclamos por mes de ${year} (12 números separados por coma, enero a diciembre).\nSe usan solo en los meses que no tienen reclamos registrados en la app. Deje vacío el mes que no conoce:`,MESES.map((_,i)=>cur[i+1]??'').join(','));
 if(txt===null)return;const vals=txt.split(',').map(v=>v.trim());ex[empresa]=ex[empresa]||{};ex[empresa][year]={};vals.forEach((v,i)=>{if(v!==''&&!isNaN(+v))ex[empresa][year][i+1]=+v});saveHist(ex);render()}
async function exportPdf(r,btn){if(!r)return;const t=btn.textContent;btn.disabled=true;btn.textContent='Generando…';
 try{const Z=window.JSZip;if(!Z)throw new Error('No se cargó la herramienta de documentos.');const fotos=[];for(const f of await api.photosFor(r))try{fotos.push(await foto43(f.data))}catch{}
  const res=await buildRg114Docx(Z,await bytesOf('./assets/reclamos/PLANTILLA_RG-CL-114.docx'),r,{fotos});
  download(res.bytes,`RG-CL-114_RECLAMO_${r.numero}_${String(r.proveedor||'').toUpperCase().replace(/[^A-Z0-9Ñ]+/g,' ').trim().split(' ')[0]||'PROVEEDOR'}.docx`,'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  if(fotos.length>res.capacidad)alert(`El formulario tiene espacio para ${res.capacidad} fotos; se incluyeron las primeras ${res.capacidad}.`)}
 catch(e){alert('No se pudo generar el RG-CL-114: '+e.message)}finally{btn.disabled=false;btn.textContent=t}}
async function exportPpt(){const b=$('#rcPpt'),t=b.textContent;b.disabled=true;b.textContent='Generando PPT…';
 try{const Z=window.JSZip;if(!Z||!window.XLSX)throw new Error('No se cargaron las herramientas de documentos.');const {y,m}=ymOf(),h=loadHist();
  const lado=e=>({st:monthStats(all(),y,m,e),tr:trend(all(),y,m,h,e)});
  const bytes=await buildMonthlyPptxFromTemplate(Z,window.XLSX,await bytesOf('./assets/reclamos/PLANTILLA_RECLAMOS_PROVEEDORES.pptx'),{year:y,month:m,gf:lado(GF),cm:lado(CM)});
  download(bytes,`RECLAMOS_PROVEEDORES_${MESES[m-1].toUpperCase()}_${y}.pptx`,'application/vnd.openxmlformats-officedocument.presentationml.presentation')}
 catch(e){alert('No se pudo generar la PPT: '+e.message)}finally{b.disabled=false;b.textContent=t}}
async function exportRg140(){const b=$('#rc140'),t=b.textContent;b.disabled=true;b.textContent='Generando…';
 try{const Z=window.JSZip;if(!Z)throw new Error('No se cargó la herramienta Excel.');const {y}=ymOf();
  const bytes=await fillRg140Template(Z,await bytesOf('./assets/reclamos/RG-PL-140-plantilla.xlsx'),rg140Rows(all(),y,empresa));
  download(bytes,`RG-PL-140_NC_PROVEEDORES_E_INSUMOS_${y}${empresa===GF?'':'_COMMERCE'}.xlsx`,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}
 catch(e){alert('No se pudo generar el RG-PL-140: '+e.message)}finally{b.disabled=false;b.textContent=t}}
async function importRg140(file){if(!file)return;const X=window.XLSX;if(!X)return alert('No se cargó la herramienta Excel.');
 try{const wb=X.read(await file.arrayBuffer(),{type:'array',cellDates:true});let found=[],info=null,avisos=[];
  for(const n of wb.SheetNames){const res=parseRg140(X.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:''}),{empresa});if(res.reclamos.length){found=found.concat(res.reclamos);info=info||res;avisos=avisos.concat(res.avisos||[])}}
  if(!found.length)return alert('No se encontraron reclamos en el archivo. Revise que tenga una fila de títulos con Fecha, Proveedor y Producto.');
  const existing=new Set(api.records().filter(r=>r.type==='reclamo'&&empresaDe(r)===empresa).map(r=>r.numero));
  const byYear=new Map();const nuevos=found.map(r=>{const y=+String(r.fecha).slice(0,4);if(!/^\d{1,4}-\d{4}$/.test(r.numero||'')){const n=(byYear.get(y)||0)+1;byYear.set(y,n);r.numero=`${String(n).padStart(2,'0')}-${y}`}return r}).filter(r=>!existing.has(r.numero));
  if(!confirm(`${empresa}: se encontraron ${found.length} reclamo(s); ${nuevos.length} son nuevos para la app (los N° que ya existen no se duplican).\nColumnas reconocidas: ${info.columnas.join(', ')}.${avisos.length?'\n\nRevisar:\n· '+avisos.join('\n· '):''}\n\n¿Importarlos?`))return;
  let ok=0;for(const r of nuevos){try{await api.save({...r,descripcion:r.descripcion||'(importado del RG-PL-140)',producto:r.producto||'(sin dato)',importado:true,id:api.newId()});ok++}catch(e){console.warn('Importar reclamo',r.numero,e)}}
  alert(`Importados ${ok} de ${nuevos.length} reclamo(s).`);render()}
 catch(e){alert('No se pudo leer el archivo: '+e.message)}}
