// Signum · Resultados de laboratorio: carpetas por cliente y producto, informes con su PDF,
// bandeja "por revisar" con los informes que llegan por Outlook y aviso de No conforme en el inicio.
// Registros en piscinasEventos (modulo 'labs'), solo se agregan: una corrección es un registro nuevo con la misma ref.

export const LABS = ['Eurofins', 'ALS', 'QLF', 'SeaSlab', 'Analab', 'Otro'];
export const SIN_CLIENTE = 'Sin cliente';
export function labDeCorreo(from) {
  const d = String(from || '').toLowerCase().split('@')[1] || '';
  if (/eurofins/.test(d)) return 'Eurofins';
  if (/(^|\.)als/.test(d)) return 'ALS';
  if (/qlf/.test(d)) return 'QLF';
  if (/seaslab/.test(d)) return 'SeaSlab';
  if (/analab/.test(d)) return 'Analab';
  return '';
}
// Estado vigente de cada informe (el último registro con la misma ref manda; "anulado" lo saca).
export function informesVigentes(events) {
  const m = new Map();
  for (const e of [...events].filter((x) => x.kind === 'informe').sort((a, b) => String(a.at).localeCompare(String(b.at)))) m.set(e.data.ref || e.id, e);
  return [...m.values()].filter((e) => !e.data.anulado);
}
export function carpetas(informes) {
  const t = new Map();
  for (const e of informes) {
    const c = e.data.cliente || SIN_CLIENTE, p = e.data.producto || 'Sin producto';
    if (!t.has(c)) t.set(c, new Map());
    const pm = t.get(c); pm.set(p, (pm.get(p) || 0) + 1);
  }
  return [...t.entries()].sort((a, b) => (a[0] === SIN_CLIENTE) - (b[0] === SIN_CLIENTE) || a[0].localeCompare(b[0], 'es'))
    .map(([cliente, pm]) => ({ cliente, total: [...pm.values()].reduce((x, y) => x + y, 0), productos: [...pm.entries()].sort((a, b) => a[0].localeCompare(b[0], 'es')).map(([producto, n]) => ({ producto, n })) }));
}
export function noConformesRecientes(informes, hoy, dias = 14) {
  const lim = new Date(Date.parse(hoy + 'T00:00:00Z') - dias * 86400000).toISOString().slice(0, 10);
  return informes.filter((e) => e.data.resultado === 'No conforme' && String(e.data.salida || e.at).slice(0, 10) >= lim);
}

export function mountLaboratorios(host, api) {
  let events = [], bandeja = [], sel = { cliente: '', producto: '' }, q = '', fLab = '', fRes = '';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Santiago' });
  const fmt = (iso) => (/^\d{4}-\d{2}-\d{2}/.test(iso || '') ? String(iso).slice(0, 10).split('-').reverse().join('-') : iso || '—');
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '_' + Math.random().toString(36).slice(2));
  const LDB = 'acc-labs-v1';
  const ldb = () => new Promise((ok, no) => { const r = indexedDB.open(LDB, 1); r.onupgradeneeded = () => r.result.createObjectStore('events', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const lput = async (rows) => { if (!rows.length) return; const d = await ldb(); await new Promise((ok, no) => { const tx = d.transaction('events', 'readwrite'); rows.forEach((r) => tx.objectStore('events').put(r)); tx.oncomplete = ok; tx.onerror = () => no(tx.error); }); };
  const lall = async () => { const d = await ldb(); return new Promise((ok, no) => { const r = d.transaction('events').objectStore('events').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
  let syncing = false;
  async function syncOut() {
    if (syncing || !navigator.onLine || !api.user()) return; syncing = true;
    try { for (const e of events.filter((x) => x._local && x.owner === api.user()?.uid).sort((a, b) => String(a.at).localeCompare(String(b.at)))) { const { _local, _err, _file, ...wire } = e; try { await api.push(e.id, wire); delete e._local; delete e._err; await lput([e]); } catch (x) { e._err = String(x.message || x).slice(0, 160); } } }
    finally { syncing = false; render(); api.changed?.(); }
  }
  async function push(data, file) {
    if (!api.canWrite()) throw new Error('Tu perfil es de solo lectura.');
    if (api.ensureFirma) await api.ensureFirma();
    const ev = { id: newId(), at: new Date().toISOString(), by: api.firmante?.() || api.user()?.displayName || api.user()?.email || '', owner: api.user()?.uid, kind: 'informe', data: { ...data, ref: data.ref || '' }, _local: true };
    if (!ev.data.ref) ev.data.ref = ev.id;
    if (file) ev.data.archivo = { name: file.name, type: file.type, size: file.blob?.size || 0, de: ev.id };
    await lput([ev]); events.push(ev); render(); api.changed?.();
    await syncOut();
    if (file) { try { await api.evidence(ev.id, file); } catch (x) { alert('El informe quedó guardado, pero el PDF no se pudo subir: ' + (x.message || x)); } }
    render(); return ev;
  }
  async function loadLocal() { try { const rows = await lall(); const seen = new Set(events.map((e) => e.id)); for (const r of rows) if (!seen.has(r.id)) events.push(r); } catch {} }
  async function pull() {
    try { const rows = await api.pull(); const byId = new Map(events.map((e) => [e.id, e])); for (const r of rows) { const cur = byId.get(r.id); if (!cur || !cur._local) byId.set(r.id, r); } events = [...byId.values()]; await lput(rows.filter((r) => !r._local)); } catch (e) { console.warn('labs pull', e); }
    try { bandeja = (await api.bandeja?.()) || []; } catch (e) { console.warn('labs bandeja', e); bandeja = []; }
    render(); api.changed?.();
  }
  const vigentes = () => informesVigentes(events);
  const usadas = () => new Set(vigentes().map((e) => e.data.mailInboxId).filter(Boolean));
  const pendientes = () => bandeja.filter((b) => !usadas().has(b.id));

  host.innerHTML = `<div class="pagehead"><div><p class="eyebrow red">CALIDAD</p><h1>Resultados de laboratorio</h1><p>Informes de Eurofins, ALS, QLF, SeaSlab y Analab, ordenados por cliente y producto.</p></div>
    <div class="lb-actions"><button type="button" class="primary" data-lb="subir">Subir informe</button></div></div>
    <div class="lb-bandeja" data-lb="bandeja"></div>
    <div class="lb-grid"><aside class="panel lb-tree" data-lb="tree"></aside>
      <section class="panel lb-main"><div class="filters"><input data-lb="q" placeholder="Buscar producto, lote o análisis"><select data-lb="lab"><option value="">Todos los laboratorios</option>${LABS.map((l) => `<option>${l}</option>`).join('')}</select><select data-lb="res"><option value="">Todos los resultados</option><option>Conforme</option><option>No conforme</option><option>Pendiente</option></select></div><div data-lb="lista"></div></section></div>
    <dialog class="vu-dlg lb-dlg" data-lb="dlg"><form method="dialog" data-lb="form"></form></dialog>`;
  const $ = (s) => host.querySelector(s);
  $('[data-lb="q"]').oninput = (e) => { q = e.target.value.trim().toLowerCase(); renderLista(); };
  $('[data-lb="lab"]').onchange = (e) => { fLab = e.target.value; renderLista(); };
  $('[data-lb="res"]').onchange = (e) => { fRes = e.target.value; renderLista(); };
  $('[data-lb="subir"]').onclick = () => dlgInforme({});

  function renderBandeja() {
    const p = pendientes(), box = $('[data-lb="bandeja"]');
    if (!p.length) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="panel"><div class="vu-head"><div><p class="eyebrow red">POR REVISAR</p><h2>${p.length} informe${p.length > 1 ? 's' : ''} llegado${p.length > 1 ? 's' : ''} por correo</h2><p class="muted">Confirma el cliente y el producto para guardarlos en su carpeta.</p></div></div>
      <ul class="vu-list">${p.slice(0, 40).map((b) => `<li class="vu-li"><span class="life-pill life-orange">${esc(b.lab || 'Laboratorio')}</span><div><b>${esc(b.filename || 'Informe')}</b><small>${esc(b.subject || '')} · ${fmt(b.receivedAt)}</small></div><span class="lb-li-btns"><button type="button" class="secondary" data-lb-ver-mail="${esc(b.id)}">Ver PDF</button><button type="button" class="primary" data-lb-clasif="${esc(b.id)}">Clasificar</button></span></li>`).join('')}</ul></div>`;
    box.querySelectorAll('[data-lb-clasif]').forEach((x) => x.onclick = () => { const b = bandeja.find((y) => y.id === x.dataset.lbClasif); if (b) dlgInforme({ lab: b.lab, salida: String(b.receivedAt || '').slice(0, 10), mailInboxId: b.id, archivoMail: b }); });
    box.querySelectorAll('[data-lb-ver-mail]').forEach((x) => x.onclick = () => { const b = bandeja.find((y) => y.id === x.dataset.lbVerMail); if (b) api.abrirOriginal?.(b); });
  }
  function renderTree() {
    const t = carpetas(vigentes()), total = vigentes().length;
    $('[data-lb="tree"]').innerHTML = `<button type="button" class="lb-node ${!sel.cliente ? 'on' : ''}" data-c="" data-p=""><b>Todos los informes</b><span>${total}</span></button>${t.map((c) => `<div class="lb-cli"><button type="button" class="lb-node ${sel.cliente === c.cliente && !sel.producto ? 'on' : ''}" data-c="${esc(c.cliente)}" data-p=""><b>📁 ${esc(c.cliente)}</b><span>${c.total}</span></button>${c.productos.map((p) => `<button type="button" class="lb-node lb-prod ${sel.cliente === c.cliente && sel.producto === p.producto ? 'on' : ''}" data-c="${esc(c.cliente)}" data-p="${esc(p.producto)}">${esc(p.producto)}<span>${p.n}</span></button>`).join('')}</div>`).join('') || '<p class="muted">Aún no hay informes. Usa «Subir informe» o clasifica los que llegan por correo.</p>'}`;
    $('[data-lb="tree"]').querySelectorAll('[data-c]').forEach((b) => b.onclick = () => { sel = { cliente: b.dataset.c, producto: b.dataset.p }; render(); });
  }
  function renderLista() {
    const rows = vigentes().filter((e) => (!sel.cliente || (e.data.cliente || SIN_CLIENTE) === sel.cliente) && (!sel.producto || (e.data.producto || 'Sin producto') === sel.producto) && (!fLab || e.data.lab === fLab) && (!fRes || e.data.resultado === fRes) && (!q || [e.data.producto, e.data.lote, e.data.analisis, e.data.cliente, e.data.obs].join(' ').toLowerCase().includes(q)))
      .sort((a, b) => String(b.data.salida || '').localeCompare(String(a.data.salida || '')));
    const titulo = sel.producto ? `${sel.cliente} · ${sel.producto}` : sel.cliente || 'Todos los informes';
    $('[data-lb="lista"]').innerHTML = `<h2 class="lb-tit">${esc(titulo)} <small>${rows.length} informe${rows.length === 1 ? '' : 's'}</small></h2><div style="overflow:auto"><table class="life-table lb-table"><thead><tr><th>Informe</th><th>Laboratorio</th><th>Producto · lote</th><th>Análisis</th><th>Resultado</th><th></th></tr></thead><tbody>${rows.map((e) => `<tr><td>${fmt(e.data.salida)}<small>Entrega ${fmt(e.data.entrega)}</small></td><td>${esc(e.data.lab)}</td><td><b>${esc(e.data.producto || '—')}</b><small>Lote ${esc(e.data.lote || '—')}${sel.cliente ? '' : ' · ' + esc(e.data.cliente || SIN_CLIENTE)}</small></td><td>${esc(e.data.analisis || '—')}${e.data.obs ? `<small>${esc(e.data.obs)}</small>` : ''}</td><td><span class="life-pill life-${e.data.resultado === 'Conforme' ? 'green' : e.data.resultado === 'No conforme' ? 'red' : 'gray'}">${esc(e.data.resultado || 'Pendiente')}</span></td><td class="lb-td-btns">${(e.data.archivo || e.data.archivoMail) ? `<button type="button" class="secondary" data-lb-ver="${esc(e.id)}">Ver PDF</button>` : ''}${api.canWrite() ? `<button type="button" class="link" data-lb-edit="${esc(e.id)}">Corregir</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6">Sin informes en esta carpeta.</td></tr>'}</tbody></table></div>`;
    $('[data-lb="lista"]').querySelectorAll('[data-lb-ver]').forEach((b) => b.onclick = () => { const e = events.find((x) => x.id === b.dataset.lbVer); if (!e) return; if (e.data.archivoMail) api.abrirOriginal?.(e.data.archivoMail); else api.abrirArchivo?.(e.data.archivo?.de || e.id); });
    $('[data-lb="lista"]').querySelectorAll('[data-lb-edit]').forEach((b) => b.onclick = () => { const e = events.find((x) => x.id === b.dataset.lbEdit); if (e) dlgInforme({ ...e.data }, true); });
  }
  function dlgInforme(pre, corrigiendo = false) {
    const clientes = [...new Set(vigentes().map((e) => e.data.cliente).filter(Boolean))].sort();
    const productos = [...new Set([...vigentes().map((e) => e.data.producto).filter(Boolean), ...(api.productos?.() || [])])].sort();
    const f = $('[data-lb="form"]');
    f.innerHTML = `<h3>${corrigiendo ? 'Corregir informe' : pre.mailInboxId ? 'Clasificar informe del correo' : 'Subir informe de laboratorio'}</h3>
      ${pre.archivoMail ? `<p class="muted">${esc(pre.archivoMail.filename || '')}</p>` : ''}
      <div class="lb-form-grid">
      <label>Laboratorio<select name="lab" required>${LABS.map((l) => `<option ${l === pre.lab ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label>Cliente<input name="cliente" list="lbClientes" value="${esc(pre.cliente || '')}" placeholder="${SIN_CLIENTE}"></label>
      <label>Producto<input name="producto" list="lbProductos" required value="${esc(pre.producto || '')}"></label>
      <label>Lote<input name="lote" value="${esc(pre.lote || '')}"></label>
      <label>Fecha de entrega al laboratorio<input type="date" name="entrega" value="${esc(pre.entrega || '')}"></label>
      <label>Fecha del informe<input type="date" name="salida" required value="${esc(pre.salida || today())}"></label>
      <label>Análisis<input name="analisis" value="${esc(pre.analisis || '')}" placeholder="Ej.: microbiológico, aflatoxinas, SO2"></label>
      <label>Resultado<select name="resultado">${['Conforme', 'No conforme', 'Pendiente'].map((r) => `<option ${r === (pre.resultado || 'Conforme') ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
      <label class="lb-wide">Observación o N° de informe<input name="obs" value="${esc(pre.obs || '')}"></label>
      ${pre.mailInboxId || corrigiendo ? '' : '<label class="lb-wide">PDF del informe<input type="file" name="pdf" accept=".pdf,image/*"></label>'}
      ${corrigiendo ? '<label class="lb-wide lb-check"><input type="checkbox" name="anulado"> Anular este informe (queda en el historial)</label>' : ''}
      </div>
      <datalist id="lbClientes">${clientes.map((c) => `<option value="${esc(c)}">`).join('')}</datalist><datalist id="lbProductos">${productos.map((p) => `<option value="${esc(p)}">`).join('')}</datalist>
      <div class="vu-dlg-actions"><button type="button" class="secondary" data-x>Cancelar</button><button type="submit" class="primary">Guardar</button></div><p class="vu-err" data-err></p>`;
    f.querySelector('[data-x]').onclick = () => $('[data-lb="dlg"]').close();
    f.onsubmit = async (ev) => {
      ev.preventDefault(); const fd = new FormData(f), g = (k) => String(fd.get(k) || '').trim();
      try {
        const file = fd.get('pdf'); let fileObj = null;
        if (file && file.size) { if (file.size > 20 * 1024 * 1024) throw new Error('El PDF pesa más de 20 MB.'); fileObj = { id: newId(), name: file.name, type: file.type || 'application/pdf', blob: file }; }
        await push({ ref: corrigiendo ? pre.ref : '', lab: g('lab'), cliente: g('cliente'), producto: g('producto'), lote: g('lote'), entrega: g('entrega'), salida: g('salida'), analisis: g('analisis'), resultado: g('resultado'), obs: g('obs'), mailInboxId: pre.mailInboxId || '', archivoMail: pre.archivoMail ? { id: pre.archivoMail.id, filename: pre.archivoMail.filename, storageRef: pre.archivoMail.storageRef || '' } : (pre.archivoMail || null), archivo: pre.archivo || null, anulado: fd.get('anulado') === 'on' }, fileObj);
        $('[data-lb="dlg"]').close();
      } catch (x) { f.querySelector('[data-err]').textContent = x.message || String(x); }
    };
    $('[data-lb="dlg"]').showModal();
  }
  function render() { try { renderBandeja(); renderTree(); renderLista(); } catch (e) { console.error('laboratorios', e); } }
  void loadLocal().then(render); void pull();
  addEventListener('online', () => void syncOut());
  return {
    refresh: () => void pull(),
    resumen: () => ({ noConformes: noConformesRecientes(vigentes(), today()).length, porRevisar: pendientes().length }),
  };
}
