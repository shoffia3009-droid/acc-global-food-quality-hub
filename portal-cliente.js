// Portal del cliente (p. ej. Nueces del Sur): nuez sin cáscara, nuez con cáscara, despachos y laboratorio, solo lectura.
// Lo usan el usuario de cliente (datos desde el servidor, ya filtrados) y Administración en «Vista Nueces del Sur».
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dmy = (iso) => (/^\d{4}-\d{2}-\d{2}/.test(iso || '') ? String(iso).slice(0, 10).split('-').reverse().join('-') : iso || '—');
const num = (v) => (v === '' || v === null || v === undefined || isNaN(Number(v)) ? (v || '—') : Number(v).toLocaleString('es-CL'));
const TABS = [['nsc', 'Nuez sin cáscara'], ['ncc', 'Nuez con cáscara'], ['despachos', 'Despachos'], ['laboratorio', 'Laboratorio']];

export function mountPortalCliente(host, api) {
  let tab = 'nsc', nsc = null, ncc = null, despachos = [], informes = [], cargado = { despachos: false, laboratorio: false }, err = {};
  host.innerHTML = `<nav class="pc-tabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" role="tab" data-pc="${k}">${l}<span data-pcn="${k}"></span></button>`).join('')}</nav>
    <section class="pc-panel" data-pcp="nsc"></section><section class="pc-panel" data-pcp="ncc"></section>
    <section class="pc-panel" data-pcp="despachos"></section><section class="pc-panel" data-pcp="laboratorio"></section>`;
  const $ = (s) => host.querySelector(s);
  host.querySelectorAll('[data-pc]').forEach((b) => (b.onclick = () => show(b.dataset.pc)));
  const base = (kind) => ({ cliente: true, user: api.user, canWrite: () => false, getApp: api.getApp, push: () => Promise.reject(new Error('Vista de cliente: solo lectura.')), pull: () => api.pull(kind) });

  function excel(nombre, filas) {
    if (!window.XLSX) { alert('No se pudo cargar la biblioteca Excel.'); return; }
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(filas), nombre.slice(0, 30)); XLSX.writeFile(wb, `${nombre} ${new Date().toISOString().slice(0, 10)}.xlsx`);
  }
  function filasDespacho() { return despachos.flatMap((d) => (d.items.length ? d.items : [{}]).map((i) => ({ Fecha: dmy(d.fecha), Documento: d.documento, Tipo: d.tipo, Producto: i.producto || '', Variedad: i.variedad || '', Lote: i.lote || '', Envase: i.envase || '', Bultos: i.bultos ?? '', 'Cantidad (kg)': i.cantidad ?? '' }))); }
  function renderDespachos() {
    const p = $('[data-pcp="despachos"]'), filas = filasDespacho();
    const kg = despachos.reduce((s, d) => s + d.items.reduce((t, i) => t + (Number(i.cantidad) || 0), 0), 0);
    p.innerHTML = `<div class="pc-head"><div><h2>Despachos</h2><p>${despachos.length} despacho${despachos.length === 1 ? '' : 's'} · ${num(kg)} kg en total</p></div>${filas.length ? '<button type="button" class="secondary" data-x="desp">⬇ Descargar Excel</button>' : ''}</div>
      ${err.despachos ? `<p class="pc-err">${esc(err.despachos)}</p>` : !cargado.despachos ? '<p class="pc-muted">Cargando…</p>' : !despachos.length ? '<div class="pc-empty"><b>Aún no hay despachos.</b></div>' : `<div class="pc-scroll"><table class="pc-table"><thead><tr><th>Fecha</th><th>Documento</th><th>Producto</th><th>Lote</th><th class="n">Bultos</th><th class="n">Kg</th></tr></thead><tbody>${despachos.map((d) => (d.items.length ? d.items : [{}]).map((i, k) => `<tr${k ? ' class="pc-cont"' : ''}><td data-l="Fecha" class="pc-c1">${k ? '' : `<b>${dmy(d.fecha)}</b><small>${esc(d.tipo)}</small>`}</td><td data-l="Documento" class="pc-c2">${k ? '' : esc(d.documento || '—')}</td><td data-l="Producto" class="pc-wide">${esc(i.producto || '—')}${i.variedad ? `<small>${esc(i.variedad)}${i.envase ? ' · ' + esc(i.envase) : ''}</small>` : ''}</td><td data-l="Lote" class="pc-lote pc-wide">${esc(i.lote || '—')}</td><td data-l="Bultos" class="n">${num(i.bultos)}</td><td data-l="Kg" class="n">${num(i.cantidad)}</td></tr>`).join('')).join('')}</tbody></table></div>`}`;
    p.querySelector('[data-x="desp"]')?.addEventListener('click', () => excel('Despachos', filas));
  }
  function renderLab() {
    const p = $('[data-pcp="laboratorio"]');
    const nc = informes.filter((i) => i.resultado === 'No conforme').length;
    const filas = informes.map((i) => ({ 'Fecha informe': dmy(i.salida), Laboratorio: i.lab, Producto: i.producto, Lote: i.lote, Análisis: i.analisis, Resultado: i.resultado, 'Entrega al laboratorio': dmy(i.entrega) }));
    p.innerHTML = `<div class="pc-head"><div><h2>Resultados de laboratorio</h2><p>${informes.length} informe${informes.length === 1 ? '' : 's'}${nc ? ` · ${nc} no conforme${nc > 1 ? 's' : ''}` : ''}</p></div>${filas.length ? '<button type="button" class="secondary" data-x="lab">⬇ Descargar Excel</button>' : ''}</div>
      ${err.laboratorio ? `<p class="pc-err">${esc(err.laboratorio)}</p>` : !cargado.laboratorio ? '<p class="pc-muted">Cargando…</p>' : !informes.length ? '<div class="pc-empty"><b>Aún no hay informes de laboratorio.</b></div>' : `<div class="pc-scroll"><table class="pc-table"><thead><tr><th>Informe</th><th>Laboratorio</th><th>Producto · lote</th><th>Análisis</th><th>Resultado</th>${api.abrirInforme ? '<th></th>' : ''}</tr></thead><tbody>${informes.map((i) => `<tr><td data-l="Informe"><b>${dmy(i.salida)}</b><small>Entrega ${dmy(i.entrega)}</small></td><td data-l="Laboratorio">${esc(i.lab)}</td><td data-l="Producto" class="pc-wide"><b>${esc(i.producto || '—')}</b><small>Lote ${esc(i.lote || '—')}</small></td><td data-l="Análisis">${esc(i.analisis || '—')}</td><td data-l="Resultado"><span class="pc-pill ${i.resultado === 'Conforme' ? 'ok' : i.resultado === 'No conforme' ? 'bad' : ''}">${esc(i.resultado)}</span></td>${api.abrirInforme ? `<td>${i.pdf ? `<button type="button" class="secondary pc-pdf" data-pdf="${esc(i.pdfDe || i.id)}">Ver PDF</button>` : ''}</td>` : ''}</tr>`).join('')}</tbody></table></div>`}`;
    p.querySelector('[data-x="lab"]')?.addEventListener('click', () => excel('Laboratorio', filas));
    p.querySelectorAll('[data-pdf]').forEach((b) => (b.onclick = () => api.abrirInforme(b.dataset.pdf)));
  }
  async function cargar(kind) {
    try { const r = await api.pull(kind); if (kind === 'despachos') despachos = r; else informes = r; err[kind] = ''; }
    catch (e) { err[kind] = e.message || String(e); }
    cargado[kind] = true; count(); kind === 'despachos' ? renderDespachos() : renderLab();
  }
  function count() {
    const n = { despachos: cargado.despachos ? despachos.length : '', laboratorio: cargado.laboratorio ? informes.length : '' };
    for (const k of ['despachos', 'laboratorio']) { const el = $(`[data-pcn="${k}"]`); if (el) el.textContent = n[k] === '' ? '' : n[k]; }
  }
  function show(k) {
    tab = k;
    host.querySelectorAll('[data-pc]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.pc === k)));
    host.querySelectorAll('[data-pcp]').forEach((p) => { p.hidden = p.dataset.pcp !== k; });
    if (k === 'nsc') { if (!nsc) nsc = api.mountNsc($('[data-pcp="nsc"]'), base('nsc')); nsc.refresh(); }
    if (k === 'ncc') { if (!ncc) ncc = api.mountNcc($('[data-pcp="ncc"]'), base('ncc')); ncc.refresh?.(); }
    if (k === 'despachos') { renderDespachos(); void cargar('despachos'); }
    if (k === 'laboratorio') { renderLab(); void cargar('laboratorio'); }
  }
  show('nsc'); void cargar('despachos'); void cargar('laboratorio');
  return { refresh: () => show(tab) };
}
