import {readXlsx,XLSX_LITE} from './xlsx-lite.js';
import {parseRg001Sheet,summarizeRg001,sameAnalysis,importRg001,importReportCsv,analysisId} from './reception-analytics.js';
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COLOR_KEYS=[['extraLight','Extra Light','#f1e2bd'],['light','Light','#dcbc80'],['lightAmbar','Light Ámbar','#c39550'],['ambar','Ámbar','#9c6c2e'],['yellowI','Yellow I','#76501f'],['yellowII','Yellow II','#4f3414']];
const PRES_KEYS=[['mariposas','Mariposas'],['cuartos','Cuartos'],['cuartillos','Cuartillos']];
const TREND={rendimiento:'Rendimiento',mariposas:'Mariposas',claros:'Extra Light + Light',humedadFinal:'Humedad final',defectos:'Defectos de pepa'};
const fmt=v=>v===null||v===undefined||!Number.isFinite(v)?'—':`${v.toFixed(1).replace('.',',')} %`;
const fmtDate=s=>s?`${s.slice(8,10)}-${s.slice(5,7)}-${s.slice(0,4)}`:'';
const num=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
// Valor de un indicador para una fila. «claros» = Extra Light + Light (solo si ambos tienen dato).
function metric(r,key){if(key==='claros'){const a=num(r.color?.extraLight),b=num(r.color?.light);return a===null||b===null?null:a+b}
 if(r.presentacion&&key in r.presentacion)return num(r.presentacion[key]);if(r.color&&key in r.color)return num(r.color[key]);return num(r[key])}
const avg=list=>{const v=list.filter(x=>x!==null);return v.length?{value:v.reduce((a,b)=>a+b,0)/v.length,n:v.length}:{value:null,n:0}};
const LABEL={verificado:'✅ Guardado y verificado en el servidor',guardado:'Guardado (sin verificar)','sin confirmar':'⚠ Sin confirmar','fallido':'❌ No guardado','omitida':'Omitida','repetida':'Repetida (no se guarda dos veces)','requiere corrección':'✋ Con datos: corregir el Excel'};
const ORDER=['fallido','sin confirmar','requiere corrección','repetida','pendiente','guardado','verificado','omitida'];
let rows=[];let api=null;let lastImport=null;let sortKey='fecha',sortDir=-1,showAll=false;
// Datos reales: lote numérico, fecha Timestamp/Date o vacía no deben congelar los filtros.
function normRow(r){const f=r.fecha;let fecha='';if(typeof f==='string')fecha=f.slice(0,10);else if(f instanceof Date)fecha=f.toISOString().slice(0,10);else if(f&&typeof f.toDate==='function'){try{fecha=f.toDate().toISOString().slice(0,10)}catch{}}else if(f&&typeof f.seconds==='number')fecha=new Date(f.seconds*1000).toISOString().slice(0,10);return {...r,lote:String(r.lote??''),fecha,productor:String(r.productor??''),variedad:String(r.variedad??'')}}
function filtered(){const q=$('rgAnalyticsLote').value.trim().toLowerCase(),from=$('rgAnalyticsFrom').value,to=$('rgAnalyticsTo').value,vari=$('rgAnalyticsVariedad')?.value||'';
 return rows.filter(r=>(!q||String(r.lote).toLowerCase().includes(q)||String(r.productor||'').toLowerCase().includes(q))&&(!from||r.fecha>=from)&&(!to||r.fecha<=to)&&(!vari||r.variedad===vari))}
function fillVariedades(){const sel=$('rgAnalyticsVariedad');if(!sel)return;const cur=sel.value;const vs=[...new Set(rows.map(r=>r.variedad).filter(Boolean))].sort();
 sel.innerHTML='<option value="">Todas</option>'+vs.map(v=>`<option${v===cur?' selected':''}>${esc(v)}</option>`).join('')}
// Tolerancia de humedad final impresa en la propia planilla RG-CL-001 (celda E13: «TOLERANCIA H° FINAL: 4-5%»). Solo aplica a este registro.
const HUM_MIN=4,HUM_MAX=5;const humOut=r=>{const v=metric(r,'humedadFinal');return v!==null&&Number.isFinite(v)&&(v<HUM_MIN||v>HUM_MAX)};
const range=vals=>{const v=vals.filter(x=>x!==null&&Number.isFinite(x));return v.length?`${fmt(Math.min(...v))} – ${fmt(Math.max(...v))}`:'sin datos'};
function renderHeadline(list){const box=$('rgAnalyticsHeadline');if(!box)return;if(!list.length){box.innerHTML='';return}const recep=new Set(list.map(r=>r.lote+'|'+r.fecha)).size;const fechas=list.map(r=>r.fecha).filter(Boolean).sort();const ren=avg(list.map(r=>metric(r,'rendimiento')));const out=list.filter(humOut).length;const al=list.filter(r=>r.alertas?.length).length;
 box.innerHTML=`<p><b>${recep} recepciones</b>${fechas.length?` entre el ${fmtDate(fechas[0])} y el ${fmtDate(fechas.at(-1))}`:''} · rendimiento promedio <b>${fmt(ren.value)}</b> · ${out?`<span class="bad"><b>${out}</b> fuera de la tolerancia de humedad 4–5 %</span>`:'<span class="good">humedad dentro de 4–5 % en todos los lotes con dato</span>'}${al?` · <span class="warn">${al} con alertas de digitación</span>`:''}</p>`}
function renderKpis(list){const recep=new Set(list.map(r=>r.lote+'|'+r.fecha)).size;
 const k=[['Recepciones',String(recep),`${list.length} análisis (hojas)`,''],...['rendimiento','mariposas','claros','humedadFinal','defectos'].map(key=>{const vals=list.map(r=>metric(r,key));const a=avg(vals);const out=key==='humedadFinal'?list.filter(humOut).length:0;return [TREND[key],fmt(a.value),`rango ${range(vals)} · ${a.n} análisis`,key==='humedadFinal'?(out?`<em class="bad">${out} fuera de 4–5 %</em>`:(a.n?'<em class="good">todos en 4–5 %</em>':'')):'']})];
 $('rgAnalyticsKpis').innerHTML=k.map(([l,v,s,x],i)=>`<div class="rgd-kpi${i===1?' main':''}"><span>${l}</span><b>${v}</b><small>${s}</small>${x}</div>`).join('')}
function renderColor(list){const parts=COLOR_KEYS.map(([k,l,c])=>({k,l,c,...avg(list.map(r=>metric(r,k)))}));const total=parts.reduce((a,p)=>a+(p.value||0),0);
 if(!total){$('rgAnalyticsColor').innerHTML='<p class="muted">Sin datos de color para los filtros seleccionados.</p>';return}
 const scale=total>100?100/total:1;const rest=Math.max(0,100-total*scale);
 $('rgAnalyticsColor').innerHTML=`<div class="rgd-stack" role="img" aria-label="Distribución promedio por color">${parts.filter(p=>p.value).map(p=>`<i style="width:${(p.value*scale).toFixed(2)}%;background:${p.c}" title="${p.l}: ${fmt(p.value)} (${p.n} análisis)"></i>`).join('')}${rest>0.05?`<i class="rest" style="width:${rest.toFixed(2)}%" title="Sin clasificar en color: ${fmt(rest)}"></i>`:''}</div>
 <table class="rgd-legend"><tbody>${parts.map(p=>`<tr><td><span class="sw" style="background:${p.c}"></span>${p.l}</td><td class="num"><b>${fmt(p.value)}</b></td><td class="num muted">${p.n} análisis</td></tr>`).join('')}${rest>0.05?`<tr><td><span class="sw rest"></span>Sin clasificar en color</td><td class="num">${fmt(rest)}</td><td></td></tr>`:''}</tbody></table>`}
function renderPres(list){const parts=PRES_KEYS.map(([k,l])=>({l,...avg(list.map(r=>metric(r,k)))}));
 $('rgAnalyticsPres').innerHTML=parts.map(p=>`<div class="rgd-bar"><div class="rgd-bar-label"><span>${p.l}</span><b>${fmt(p.value)}</b></div><div class="rgd-bar-track" title="${p.l}: ${fmt(p.value)} · ${p.n} análisis"><i style="width:${Math.min(100,p.value||0).toFixed(2)}%"></i></div><small class="muted">${p.n} análisis con dato</small></div>`).join('')}
function renderTrend(list){const box=$('rgAnalyticsTrend');const key=$('rgAnalyticsTrendMetric')?.value||'rendimiento';
 const pts=list.map(r=>({r,v:metric(r,key),t:Date.parse(r.fecha+'T12:00:00Z')})).filter(p=>p.v!==null&&Number.isFinite(p.t)).sort((a,b)=>a.t-b.t);
 if(pts.length<1){box.innerHTML='<p class="muted">Sin datos para este indicador con los filtros seleccionados.</p>';return}
 const W=Math.max(320,box.clientWidth||900),H=260,m={l:46,r:16,t:14,b:34};const iw=W-m.l-m.r,ih=H-m.t-m.b;
 let t0=pts[0].t,t1=pts[pts.length-1].t;if(t1===t0){t0-=864e5*3;t1+=864e5*3}
 let lo=Math.min(...pts.map(p=>p.v)),hi=Math.max(...pts.map(p=>p.v));const span=Math.max(4,hi-lo);const unit=span>40?20:span>16?10:span>6?5:2;lo=Math.max(0,Math.floor((lo-span*0.08)/unit)*unit);hi=Math.min(100,Math.ceil((hi+span*0.08)/unit)*unit);if(hi<=lo)hi=lo+unit;
 const x=t=>m.l+(t-t0)/(t1-t0)*iw,y=v=>m.t+(1-(v-lo)/(hi-lo))*ih;const mean=pts.reduce((a,p)=>a+p.v,0)/pts.length;
 const yt=[];for(let v=lo;v<=hi+1e-9;v+=unit)yt.push(v);
 const nx=Math.max(2,Math.min(6,Math.floor(iw/110)));const xt=[...Array(nx)].map((_,i)=>t0+(t1-t0)*i/(nx-1));
 const d=new Date(0);const lab=t=>{d.setTime(t);return `${String(d.getUTCDate()).padStart(2,'0')}-${String(d.getUTCMonth()+1).padStart(2,'0')}`};
 box.innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${TREND[key]} por análisis a lo largo del tiempo">
 ${yt.map(v=>`<line x1="${m.l}" x2="${W-m.r}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${m.l-8}" y="${y(v)+4}" text-anchor="end" class="ax">${Math.round(v)}%</text>`).join('')}
 ${xt.map(t=>`<text x="${x(t)}" y="${H-10}" text-anchor="middle" class="ax">${lab(t)}</text>`).join('')}
 <line x1="${m.l}" x2="${W-m.r}" y1="${y(mean)}" y2="${y(mean)}" class="mean"/><text x="${W-m.r}" y="${y(mean)-6}" text-anchor="end" class="meanlab">Promedio ${fmt(mean)}</text>
 ${pts.map((p,i)=>`<circle cx="${x(p.t).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="5" class="dot" data-i="${i}"/>`).join('')}
 ${pts.map((p,i)=>`<circle cx="${x(p.t).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="12" class="hit" data-i="${i}"/>`).join('')}
 </svg><div class="rgd-tip hidden"></div>`;
 const tip=box.querySelector('.rgd-tip');
 box.querySelectorAll('.hit').forEach(c=>{const show=()=>{const p=pts[+c.dataset.i];box.querySelectorAll('.dot').forEach(o=>o.classList.toggle('on',o.dataset.i===c.dataset.i));
  tip.innerHTML=`<b>Lote ${esc(p.r.lote)}</b> · ${fmtDate(p.r.fecha)}<br>${esc(TREND[key])}: <b>${fmt(p.v)}</b><br><span>${esc(p.r.productor||'')}${p.r.source?.hoja?` · hoja ${esc(p.r.source.hoja)}`:''}</span>`;
  tip.classList.remove('hidden');const cx=+c.getAttribute('cx'),cy=+c.getAttribute('cy');tip.style.left=Math.min(Math.max(cx-90,0),W-200)+'px';tip.style.top=(cy>110?cy-86:cy+16)+'px'};
  c.addEventListener('mouseenter',show);c.addEventListener('click',show);c.addEventListener('mouseleave',()=>{tip.classList.add('hidden');box.querySelectorAll('.dot.on').forEach(o=>o.classList.remove('on'))})})}
function renderTable(list){const val=(r,k)=>['lote','fecha','productor','variedad'].includes(k)?String(r[k]||''):metric(r,k);
 const sorted=[...list].sort((a,b)=>{const A=val(a,sortKey),B=val(b,sortKey);if(A===null&&B===null)return 0;if(A===null)return 1;if(B===null)return -1;return (typeof A==='string'?A.localeCompare(B,'es',{numeric:true}):A-B)*sortDir||String(b.fecha||'').localeCompare(String(a.fecha||''))});
 const LIMIT=15;const shown=showAll?sorted:sorted.slice(0,LIMIT);
 document.querySelectorAll('#rgAnalyticsPanel th[data-sort]').forEach(th=>{th.classList.toggle('sorted',th.dataset.sort===sortKey);th.dataset.dir=th.dataset.sort===sortKey?(sortDir>0?'▲':'▼'):''});
 $('rgAnalyticsRows').innerHTML=shown.length?shown.map((r,i)=>`<tr><td><b>${esc(r.lote)}</b>${r.source?.hoja&&r.source.hoja!==r.lote?`<small>${esc(r.source.hoja)}</small>`:''}${r.source?.format==='app'?'<small>Ingresado en la app</small>':''}</td><td>${fmtDate(r.fecha)}</td><td>${esc(r.productor)}</td><td>${esc(r.variedad)}</td><td class="num">${fmt(metric(r,'mariposas'))}</td><td class="num">${fmt(metric(r,'claros'))}</td><td class="num${humOut(r)?' rgd-out':''}" ${humOut(r)?'title="Fuera de la tolerancia 4–5 % de la planilla"':''}>${fmt(metric(r,'humedadFinal'))}</td><td class="num">${fmt(metric(r,'defectos'))}</td><td class="num"><b>${fmt(metric(r,'rendimiento'))}</b></td><td title="${esc((r.alertas||[]).join('\n'))}">${r.alertas?.length?`<span class="rgd-alert">⚠ ${r.alertas.length}</span>`:'—'}</td><td>${r.source?.format==='app'?`<button type="button" class="secondary rgd-open" data-open-row="${i}">Ver registro</button>`:r.source?.sourceFileRef?`<button type="button" class="secondary rgd-open" data-open-row="${i}">Ver Excel</button>`:'<small class="muted" title="Importado antes del respaldo automático del archivo">Sin archivo</small>'}</td></tr>`).join(''):'<tr><td colspan="11" class="muted">Sin lotes para los filtros seleccionados</td></tr>';
 document.querySelectorAll('#rgAnalyticsRows [data-open-row]').forEach(btn=>btn.onclick=()=>api?.openRow?.(shown[Number(btn.dataset.openRow)]));
 $('rgAnalyticsMore').innerHTML=sorted.length>LIMIT?`<button type="button" class="secondary" id="rgAnalyticsToggleAll">${showAll?'Mostrar menos':`Ver los ${sorted.length} análisis`}</button>`:'';
 const tg=$('rgAnalyticsToggleAll');if(tg)tg.onclick=()=>{showAll=!showAll;renderTable(list)};
 // Vista ejecutiva de solo lectura: no interpreta límites normativos no validados.
 const tbody=$('rgAnalyticsRows');
 tbody.querySelectorAll('tr').forEach((tr,i)=>{
  const r=shown[i];if(!r)return;
  tr.style.cursor='pointer';tr.tabIndex=0;tr.setAttribute('role','button');
  tr.setAttribute('aria-label','Ver detalle de recepción '+r.lote);
  const open=()=>{
   const existing=tr.nextElementSibling;
   if(existing?.classList.contains('rgd-detail')){existing.remove();tr.setAttribute('aria-expanded','false');return}
   tbody.querySelectorAll('.rgd-detail').forEach(el=>el.remove());
   tbody.querySelectorAll('tr[role="button"]').forEach(el=>el.setAttribute('aria-expanded','false'));
   const fields=[['Mariposas',metric(r,'mariposas')],['Cuartos',metric(r,'cuartos')],['Cuartillos',metric(r,'cuartillos')],['Extra Light',metric(r,'extraLight')],['Light',metric(r,'light')],['Extra Light + Light',metric(r,'claros')],['Defectos',metric(r,'defectos')],['Humedad final',metric(r,'humedadFinal')],['Rendimiento',metric(r,'rendimiento')]];
   const detail=document.createElement('tr');detail.className='rgd-detail';
   detail.innerHTML=`<td colspan="11"><div class="rgd-detail-card"><div class="rgd-detail-head"><div><h3>Recepción ${esc(r.lote)}</h3><p>${esc(fmtDate(r.fecha))} · ${esc(r.productor||'Productor no informado')} · ${esc(r.variedad||'Variedad no informada')}${r.source?.hoja?` · hoja «${esc(r.source.hoja)}»`:''}</p></div><button type="button" class="primary" data-book>Ver en el libro 01</button></div>
 <div class="rgd-detail-grid">${fields.map(([name,v])=>`<div class="${name==='Humedad final'&&humOut(r)?'bad':''}"><small>${esc(name)}</small><b>${fmt(v)}</b></div>`).join('')}</div>
 ${(r.alertas||[]).length?`<ul class="rgd-detail-alerts">${r.alertas.map(a=>`<li>${esc(a)}</li>`).join('')}</ul>`:''}<p class="muted">Resultados medidos. La humedad se compara con la tolerancia 4–5 % que trae la planilla RG-CL-001; otros límites requieren especificación aprobada.</p></div></td>`;
   detail.querySelector('[data-book]').onclick=e=>{e.stopPropagation();api?.openBook?.(r)};
   tr.after(detail);tr.setAttribute('aria-expanded','true');
  };
  tr.addEventListener('click',open);
  tr.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}});
 })}
function render(){const list=filtered();const fails=[];const safe=(n,f)=>{try{f()}catch(e){console.error('Dashboard RG-CL-001 · '+n,e);fails.push(n)}};
 $('rgAnalyticsCount').textContent=rows.length?`${new Set(list.map(r=>r.lote+'|'+r.fecha)).size} recepciones · ${list.length} análisis seleccionados de ${rows.length} importados`:'Aún no hay recepciones importadas. Use «Importar Excel RG-CL-001» al final de esta página.';
 safe('resumen',()=>renderHeadline(list));safe('indicadores',()=>renderKpis(list));safe('color',()=>renderColor(list));safe('presentación',()=>renderPres(list));safe('evolución',()=>renderTrend(list));safe('tabla',()=>renderTable(list));
 if(fails.length)$('rgAnalyticsCount').textContent+=` · ⚠ No se pudo dibujar: ${fails.join(', ')} (revise los datos del lote importado)`}
function renderReport(){const box=$('rgAnalyticsReport');if(!box||!lastImport)return;const {meta,results}=lastImport;
 const count=k=>results.filter(r=>r.estado===k).length;const pend=results.filter(r=>r.estado==='fallido'||r.estado==='sin confirmar');
 box.innerHTML=`<h3>Informe de la importación</h3><p><b>${esc(meta.archivo)}</b> · SHA-256 <code>${esc(meta.sha256.slice(0,16))}…</code> · original respaldado: ${meta.storageRef?'sí':'<b>NO</b>'}</p>
 <p>Verificados en el servidor: <b>${count('verificado')}</b> · No guardados: <b>${count('fallido')}</b> · Sin confirmar: <b>${count('sin confirmar')}</b> · Repetidas: ${count('repetida')} · Hojas sin análisis: ${count('omitida')} · <b>Con datos sin importar (corregir Excel): ${count('requiere corrección')}</b>${meta.logError?` · <b>El registro de la importación no se guardó:</b> ${esc(meta.logError)}`:''}</p>
 ${pend.length?`<p class="warn"><b>Importación incompleta.</b> Reintentar es seguro: cada lote tiene un identificador fijo (fecha + recepción) y no se duplica.</p>`:''}
 <div class="filters"><button type="button" class="secondary" id="rgAnalyticsCsv">Descargar informe (CSV)</button>${pend.length?`<button type="button" id="rgAnalyticsRetry">Reintentar ${pend.length} pendiente(s)</button>`:''}</div>
 <div class="rg-analytics-scroll"><table class="rg-analytics-table"><thead><tr><th>Hoja</th><th>Lote</th><th>Fecha</th><th>Resultado</th><th>Detalle</th></tr></thead><tbody>${[...results].sort((a,b)=>ORDER.indexOf(a.estado)-ORDER.indexOf(b.estado)).map(r=>`<tr><td>${esc(r.hoja)}</td><td>${esc(r.lote||'')}</td><td>${esc(r.fecha||'')}</td><td>${esc(LABEL[r.estado]||r.estado)}</td><td>${esc([r.motivo,r.detalleAlertas].filter(Boolean).join(' · '))}</td></tr>`).join('')}</tbody></table></div>`;
 $('rgAnalyticsCsv').onclick=()=>{const blob=new Blob([importReportCsv(meta,results)],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`Informe_importacion_RG-CL-001_${meta.fecha.slice(0,16).replace(/[:T]/g,'-')}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
 const retry=$('rgAnalyticsRetry');if(retry)retry.onclick=()=>runImport(pend.map(r=>r.item),{retry:true});
}
async function sha256Hex(buf){const h=await crypto.subtle.digest('SHA-256',buf);return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('')}
async function runImport(items,{retry=false}={}){const status=$('rgAnalyticsStatus');const {meta}=lastImport;
 if(!navigator.onLine){status.textContent='Sin conexión: la importación necesita confirmación del servidor. Conéctese y use «Reintentar».';return}
 // Comprobación previa (solo lectura): si falla, no se envía ningún documento y se informa la causa.
 if(api.preflight){try{status.textContent='Comprobando permisos en el servidor…';await api.preflight()}catch(e){status.textContent=e.message||String(e);console.warn('[IMPORTACIÓN] comprobación previa',e);try{void api.logError?.({mensaje:`Importación detenida antes de empezar: ${e.message||e}`,archivo:meta.archivo,codigo:'comprobación previa'})}catch{}return}}
 const res=await importRg001(items,{save:(d,s,id)=>api.save(id,d,{...s,archivo:meta.archivo,sha256:meta.sha256,...(meta.storageRef?{sourceFileRef:meta.storageRef}:{})}),verify:(id)=>api.verify(id,meta.sha256),onProgress:(i,n)=>{status.textContent=`Guardando ${i}/${n}… no cierre la página.`}});
 const byId=new Map(res.map((r,i)=>[r.id,{...r,item:items[i]}]));
 lastImport.results=lastImport.results.map(r=>{const n=byId.get(r.id);return n?{...r,...n,detalleAlertas:r.detalleAlertas}:r});
 const c=k=>lastImport.results.filter(r=>r.estado===k).length;
 meta.verificados=c('verificado');meta.fallidos=c('fallido');meta.sinConfirmar=c('sin confirmar');
 // 16-11-2026: cada hoja no guardada queda en el registro de errores (hoja, lote, motivo en español).
 for(const r of lastImport.results)if(['fallido','sin confirmar'].includes(r.estado))try{void api.logError?.({mensaje:`Hoja no guardada (${r.estado}): ${r.motivo||'sin detalle'}`,archivo:meta.archivo,hoja:r.hoja,lote:r.lote||'',codigo:r.estado})}catch{}
 try{await api.logImport({...meta,reintento:retry,detalle:lastImport.results.map(({item,...r})=>r)});meta.logError=''}catch(e){meta.logError=e.message||String(e)}
 const denied=lastImport.results.some(r=>/permission-denied|insufficient permissions/i.test(String(r.motivo||'')));
 status.textContent=(meta.fallidos||meta.sinConfirmar?`Importación INCOMPLETA: ${meta.verificados} verificadas, ${meta.fallidos} no guardadas, ${meta.sinConfirmar} sin confirmar. Revise el informe.`:`Importación completa: ${meta.verificados} análisis guardados y verificados en el servidor.`)+(denied?' El servicio rechazó escrituras aunque el perfil es válido: las reglas publicadas pueden ser una versión anterior. Ejecute «npm run diagnosticar:permisos» antes de reintentar.':'')+(meta.requierenCorreccion?` ${meta.requierenCorreccion} hoja(s) con datos quedaron fuera: corrija el Excel y reimporte (ver informe).`:'');
 renderReport();await refresh(false);
}
export function initReceptionAnalytics(adapter){api=adapter;const input=$('rgAnalyticsFile');if(!input)return;
 const F=['rgAnalyticsLote','rgAnalyticsFrom','rgAnalyticsTo','rgAnalyticsVariedad'];
 F.forEach(id=>{const el=$(id);if(el){el.addEventListener('input',()=>{showAll=false;render()});el.addEventListener('change',()=>{showAll=false;render()})}});
 $('rgAnalyticsClear').onclick=()=>{F.forEach(id=>{const el=$(id);if(el)el.value=''});showAll=false;render()};
 $('rgAnalyticsTrendMetric')?.addEventListener('change',()=>renderTrend(filtered()));
 document.querySelectorAll('#rgAnalyticsPanel th[data-sort]').forEach(th=>th.addEventListener('click',()=>{const k=th.dataset.sort;if(sortKey===k)sortDir=-sortDir;else{sortKey=k;sortDir=['lote','productor','variedad'].includes(k)?1:-1}renderTable(filtered())}));
 let rz;window.addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(!$('rgAnalyticsPanel')?.classList.contains('hidden'))renderTrend(filtered())},150)});
 $('rgAnalyticsRefresh').onclick=()=>refresh();
 input.onchange=async()=>{const file=input.files?.[0];if(!file)return;const det=$('rgAnalyticsImport');if(det)det.open=true;const status=$('rgAnalyticsStatus');status.textContent='Leyendo todas las hojas…';try{
 if(!window.JSZip)throw Error('No se cargó el lector de Excel (JSZip)');if(!api.canWrite())throw Error('Tu perfil no permite importar registros');
 const buf=await file.arrayBuffer();const sha256=await sha256Hex(buf);
 // Lector propio (xlsx-lite.js) en lugar de SheetJS 0.18.5, que tiene vulnerabilidades al LEER archivos.
 const book=await readXlsx(buf,window.JSZip);const parsed=book.SheetNames.map(name=>({hoja:name,...parseRg001Sheet(book.Sheets[name],XLSX_LITE,name)}));
 const results=[];const unique=new Map();
 for(const p of parsed){if(!p.valid){results.push({hoja:p.hoja,lote:p.data.lote,fecha:p.data.fecha,estado:p.needsFix?'requiere corrección':'omitida',motivo:p.reason});continue}
  const key=analysisId(p.data,p.hoja);
  // Repetida = misma recepción con valores idénticos en otra hoja (copia). Hojas con valores distintos del mismo lote son submuestras y se guardan todas.
  const twin=[...unique.values()].find(u=>u.data.lote===p.data.lote&&u.data.fecha===p.data.fecha&&sameAnalysis(u.data,p.data));
  const clash=unique.get(key);
  if(twin||clash){const f=twin||clash;results.push({hoja:p.hoja,lote:p.data.lote,fecha:p.data.fecha,id:key+'#'+p.hoja,estado:'repetida',motivo:twin?`copia idéntica de la hoja «${f.hoja}»`:`el nombre de hoja coincide con «${f.hoja}» y los VALORES SON DISTINTOS: renombre una de las hojas y reimporte`});continue}
  unique.set(key,p);results.push({hoja:p.hoja,lote:p.data.lote,fecha:p.data.fecha,id:key,estado:'pendiente',item:{hoja:p.hoja,data:p.data},detalleAlertas:p.data.alertas.join(' | ')})}
 const amb=[...unique.values()].filter(p=>p.data.alertas.length).length;
 const nFix=results.filter(r=>r.estado==='requiere corrección').length;
 const text=`${book.SheetNames.length} hojas revisadas; ${unique.size} análisis para importar; ${results.filter(r=>r.estado==='repetida').length} copias repetidas; ${results.filter(r=>r.estado==='omitida').length} hojas sin análisis (fotos, plantillas, vacías); ${nFix} hoja(s) CON análisis que NO se importarán hasta corregir el N° de recepción o la fecha; ${amb} lote(s) con valores no usados (formato ambiguo o error de fórmula).`;
 status.textContent=text;lastImport={meta:{archivo:file.name.slice(0,200),sha256,tamano:file.size,por:api.who(),fecha:new Date().toISOString(),hojas:book.SheetNames.length,unicas:unique.size,omitidas:results.filter(r=>r.estado==='omitida').length,requierenCorreccion:nFix,repetidas:results.filter(r=>r.estado==='repetida').length,storageRef:''},results};renderReport();
 if(!unique.size)return;
 if(!confirm(`${text}\n\n¿Importar ${unique.size} recepciones al servidor? Si el lote con igual fecha y N° de recepción ya existe, se actualizan sus indicadores (se conserva quién lo importó primero).`))return;
 // Preserve and verify the original before any business rows are imported.
 const original=await api.backupOriginal(file,sha256);
 if(!original?.storageRef?.startsWith('neon:'))throw new Error('No se confirmó el respaldo del Excel original.');
 lastImport.meta.storageRef=original.storageRef;
 await runImport([...unique.values()].map(p=>({hoja:p.hoja,data:p.data})));
 }catch(err){status.textContent=`No se importó: ${err.message} Revise el informe antes de repetir.`;console.error(err);try{void api.logError?.({mensaje:`No se importó el libro: ${err.message}`,detalle:err.serverMessage||'',archivo:file?.name||'',codigo:String(err.status||err.code||'')})}catch{}}finally{input.value=''}};
 void refresh();
}
export function refreshReceptionAnalytics(){return api?refresh():Promise.resolve()}
async function refresh(updateStatus=true){if(!api)return;try{rows=(await api.list()).filter(r=>r&&typeof r==='object').map(normRow);fillVariedades();render();{const imp=$('rgAnalyticsImport');if(imp)imp.open=!rows.length}if(updateStatus)$('rgAnalyticsStatus').textContent=`${rows.length} recepciones disponibles en el servidor.`}catch(err){$('rgAnalyticsStatus').textContent=`No se pudieron cargar las recepciones: ${err.message}`}}
/** Filas del dashboard RG-CL-001 (para el «Correo del día»). */
export function rg001Rows(){return rows}
