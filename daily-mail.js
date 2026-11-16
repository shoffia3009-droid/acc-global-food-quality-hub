/* Correo diario de recepción (16-11-2026).
 * Arma el correo que Calidad envía cada día («RECEPCION NCC» para la 01 y «RECEPCION DE ALMENDRAS» para la 063)
 * con los lotes del día, un resumen de indicadores sacado de los datos guardados y el libro Excel para adjuntar.
 * No inventa datos: los lotes e indicadores salen de las recepciones registradas; lo que falta se muestra como «—».
 */
const KEY='acsa_daily_mail_v1';
// Destinatarios de los correos de recepción que Calidad envía hoy (editables y recordados en este equipo).
const DEFAULT_TO=['jphechem@acc-globalfood.com','sgonzalez@acc-globalfood.com'];
const DEFAULT_CC=['gzamorano@acc-globalfood.com','iquintanilla@acc-globalfood.com','mfarias@acc-globalfood.com','fgarridoc@acc-globalfood.com','jponce@acc-globalfood.com','gtraverso@acc-globalfood.com','fmardones@acc-globalfood.com'];
const esc=(s='')=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fmt=(v,d=1)=>v===null||v===undefined||!Number.isFinite(Number(v))?'—':Number(v).toLocaleString('es-CL',{minimumFractionDigits:d,maximumFractionDigits:d});
const pct=v=>v===null||v===undefined||!Number.isFinite(Number(v))?'—':fmt(v)+' %';
const dmy=iso=>{const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(String(iso||''));return m?`${m[3]}-${m[2]}-${m[1]}`:''};
const todayIso=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
function saved(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{return {}}}
function remember(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch{}}
const list=s=>String(s||'').split(/[;,\s]+/).map(x=>x.trim().toLowerCase()).filter(x=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x));
const greeting=()=>{const h=new Date().getHours();return h<12?'Buenos días':h<20?'Buenas tardes':'Buenas noches'};

// Indicadores por tipo de registro (solo los que existen en los datos).
const KINDS={
 'rg-cl-001':{code:'RG-CL-001',subject:'RECEPCION NCC',what:'análisis de calidad recepción NCC',
  cols:[['Lote',r=>r.lote],['Productor',r=>r.productor||'—'],['Variedad',r=>r.variedad||'—'],['Rendimiento',r=>pct(r.rendimiento)],['Humedad final',r=>pct(r.humedadFinal)],['Mariposas',r=>pct(r.presentacion?.mariposas)],['Extra Light + Light',r=>{const a=r.color?.extraLight,b=r.color?.light;return a==null&&b==null?'—':pct((Number(a)||0)+(Number(b)||0))}],['Defectos',r=>pct(r.defectos)]]},
 'rg-cl-063':{code:'RG-CL-063',subject:'RECEPCION DE ALMENDRAS',what:'análisis de calidad recepción de almendras',
  cols:[['Lote',r=>r.lote],['Productor',r=>r.productor||'—'],['Variedad',r=>r.variedad||'—'],['Calibre',r=>r.calibre||'—'],['Humedad',r=>pct(r.humedad)],['Rayadas',r=>pct(r.rayadas)],['Total defectos',r=>pct(r.total)],['Condición',r=>r.condicion==='A'?'Aprobado':r.condicion==='R'?'Rechazado':(r.condicion||'—')]]}
};

function bodyText(kind,picked,{summary,note}){
 const k=KINDS[kind];const lots=[...new Set(picked.map(r=>r.lote).filter(Boolean))];
 const lines=[`${greeting()},`,'',`Adjunto ${k.what}.`,''];
 if(kind==='rg-cl-063'){const prods=[...new Set(picked.map(r=>r.productor).filter(Boolean))];if(prods.length)lines.push(prods.join(' · '));lines.push(`${lots.length===1?'Lote':'Lotes'}: ${lots.join(' - ')||'—'}`)}
 else lines.push(`Lotes: ${lots.join('-')||'—'}`);
 if(note.trim())lines.push('',note.trim());
 if(summary&&picked.length){lines.push('','Resumen:');for(const r of picked){const parts=k.cols.slice(1).map(([h,f])=>{const v=f(r);return v&&v!=='—'?`${h}: ${v}`:''}).filter(Boolean);lines.push(`• Lote ${r.lote}${parts.length?' — '+parts.join(' · '):''}`)}}
 lines.push('','','Atte');
 return lines.join('\n');
}

let dlg=null;
/**
 * @param {object} o
 * @param {'rg-cl-001'|'rg-cl-063'} o.kind
 * @param {()=>Array} o.rows        filas del dashboard (lote, fecha, productor, indicadores)
 * @param {(opts:{onlyDate?:string,lots?:string[]})=>Promise<void>} o.downloadBook  descarga el Excel para adjuntar
 * @param {string} [o.signature]    nombre para la firma
 */
export function openDailyMail(o){
 const k=KINDS[o.kind];if(!k)return;
 const st=saved();const conf={to:st.to||DEFAULT_TO.join('; '),cc:st.cc||DEFAULT_CC.join('; '),summary:st.summary!==false};
 dlg?.remove();dlg=document.createElement('dialog');dlg.className='daily-mail';
 const all=o.rows().filter(r=>r&&r.lote&&r.fecha);
 const dates=[...new Set(all.map(r=>r.fecha))].sort().reverse();
 const startDate=dates.includes(todayIso())?todayIso():(dates[0]||todayIso());
 dlg.innerHTML=`<form method="dialog" class="dm-wrap">
  <header class="dm-head"><div><p class="eyebrow red">${esc(k.code)} · CORREO DEL DÍA</p><h2>${esc(k.subject)}</h2><p class="muted">Arma el correo diario con los lotes registrados en la app. Revise, adjunte el Excel y envíe desde Outlook.</p></div><button type="button" class="ghost" data-dm-close aria-label="Cerrar">Cerrar</button></header>
  <div class="dm-grid">
   <section class="dm-col">
    <label>Fecha de recepción<select name="fecha">${(dates.length?dates:[startDate]).map(d=>`<option value="${d}"${d===startDate?' selected':''}>${esc(dmy(d))}</option>`).join('')}</select></label>
    <fieldset class="dm-lots"><legend>Lotes a informar</legend><div data-dm-lots></div></fieldset>
    <label>Para<input name="to" type="text" value="${esc(conf.to)}" autocomplete="off"></label>
    <label>CC<textarea name="cc" rows="3">${esc(conf.cc)}</textarea></label>
    <label>Asunto<input name="subject" type="text" value="${esc(k.subject)}"></label>
    <label>Nota adicional (opcional)<textarea name="note" rows="2" placeholder="Ej. Lote 2738 queda retenido por humedad."></textarea></label>
    <label class="dm-check"><input type="checkbox" name="summary"${conf.summary?' checked':''}> Incluir resumen de indicadores por lote</label>
   </section>
   <section class="dm-col dm-preview-col">
    <p class="dm-label">Vista previa del correo</p>
    <div class="dm-preview"><div class="dm-meta" data-dm-meta></div><pre data-dm-body></pre></div>
    <p class="dm-label">Adjunto</p>
    <div class="dm-attach">
     <button type="button" class="secondary" data-dm-book="dia">Descargar Excel de los lotes elegidos</button>
     <button type="button" class="secondary" data-dm-book="todo">Descargar libro completo ${esc(k.code)}</button>
     <p class="muted" data-dm-attach-status>El navegador no puede adjuntar archivos a Outlook por sí solo: descargue el Excel y arrástrelo al correo.</p>
    </div>
   </section>
  </div>
  <footer class="dm-foot"><span class="muted" data-dm-status></span><div class="row"><button type="button" class="secondary" data-dm-copy>Copiar texto</button><button type="button" class="secondary" data-dm-web>Abrir en Outlook web</button><button type="button" class="primary" data-dm-mailto>Abrir en Outlook</button></div></footer>
 </form>`;
 document.body.append(dlg);
 const f=dlg.querySelector('form'),$=s=>dlg.querySelector(s);
 const picked=()=>{const ids=new Set([...dlg.querySelectorAll('[data-dm-lot]:checked')].map(c=>c.value));return all.filter((r,i)=>ids.has(String(i)))};
 const renderLots=()=>{const day=f.fecha.value;const rows=all.map((r,i)=>({r,i})).filter(x=>x.r.fecha===day).sort((a,b)=>String(a.r.lote).localeCompare(String(b.r.lote),'es',{numeric:true}));
  $('[data-dm-lots]').innerHTML=rows.length?rows.map(({r,i})=>`<label class="dm-lot"><input type="checkbox" data-dm-lot value="${i}" checked><b>Lote ${esc(r.lote)}</b><span>${esc([r.productor,r.variedad,r.calibre].filter(Boolean).join(' · '))}</span></label>`).join(''):'<p class="muted">No hay recepciones registradas en esta fecha.</p>';
  dlg.querySelectorAll('[data-dm-lot]').forEach(c=>c.addEventListener('change',render));render()};
 const state=()=>({to:list(f.to.value),cc:list(f.cc.value),subject:f.subject.value.trim()||k.subject,body:bodyText(o.kind,picked(),{summary:f.summary.checked,note:f.note.value})});
 function render(){const s=state(),p=picked();
  $('[data-dm-meta]').innerHTML=`<div><span>Para</span>${esc(s.to.join('; ')||'—')}</div><div><span>CC</span>${esc(s.cc.join('; ')||'—')}</div><div><span>Asunto</span><b>${esc(s.subject)}</b></div>`;
  $('[data-dm-body]').textContent=s.body;
  $('[data-dm-status]').textContent=p.length?`${p.length} lote(s) seleccionados`:'Seleccione al menos un lote';
  remember({to:f.to.value,cc:f.cc.value,summary:f.summary.checked})}
 f.fecha.addEventListener('change',renderLots);['to','cc','subject','note','summary'].forEach(n=>f[n].addEventListener('input',render));f.summary.addEventListener('change',render);
 $('[data-dm-close]').onclick=()=>dlg.close();
 $('[data-dm-copy]').onclick=async()=>{const s=state();try{await navigator.clipboard.writeText(`Para: ${s.to.join('; ')}\nCC: ${s.cc.join('; ')}\nAsunto: ${s.subject}\n\n${s.body}`);$('[data-dm-status]').textContent='Texto copiado. Péguelo en un correo nuevo.'}catch{$('[data-dm-status]').textContent='No se pudo copiar automáticamente: seleccione el texto de la vista previa.'}};
 const enc=encodeURIComponent;
 $('[data-dm-mailto]').onclick=()=>{const s=state();if(!s.to.length)return void($('[data-dm-status]').textContent='Falta el destinatario.');location.href=`mailto:${s.to.map(enc).join(';')}?cc=${enc(s.cc.join(';'))}&subject=${enc(s.subject)}&body=${enc(s.body)}`};
 $('[data-dm-web]').onclick=()=>{const s=state();if(!s.to.length)return void($('[data-dm-status]').textContent='Falta el destinatario.');window.open(`https://outlook.office.com/mail/deeplink/compose?to=${enc(s.to.join(';'))}&cc=${enc(s.cc.join(';'))}&subject=${enc(s.subject)}&body=${enc(s.body)}`,'_blank','noopener')};
 dlg.querySelectorAll('[data-dm-book]').forEach(b=>b.onclick=async()=>{const st=$('[data-dm-attach-status]');const p=picked();if(b.dataset.dmBook==='dia'&&!p.length){st.textContent='Seleccione al menos un lote.';return}
  b.disabled=true;st.textContent='Preparando el Excel…';try{await o.downloadBook(b.dataset.dmBook==='dia'?{onlyDate:f.fecha.value,lots:p.map(r=>String(r.lote))}:{});st.textContent='Excel descargado. Arrástrelo al correo como adjunto.'}catch(e){st.textContent='No se pudo preparar el Excel: '+(e.message||e)}finally{b.disabled=false}});
 renderLots();dlg.showModal();
}
export const _test={bodyText,list,KINDS};
