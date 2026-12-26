// Signum · Vida útil: estudios (DC-PL-048), producto maestro, alertas del día y cierre de lotes.
// Registros en piscinasEventos (modulo 'vidautil'), solo se agregan: cada cambio queda en el historial para BRC.
import { VU_FAMILIAS, VU_NUEVOS, VU_ANALISIS, VU_CIERRES, vuFamilia, familiaDeProducto, familiaTerminada, hitosEstudio, estadoHito, alertasEstudio, insumosEstudio, accionLote, VU_RESULTADOS, vuPill, VU_GRUPOS, grupoDeFamilia } from './vida-util-plan.js?v=20261226-s44';

export function mountVidaUtil(host, api) {
  let events = [], filtro = 'nuevos', buscar = '', maestro = [];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Santiago' });
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '_' + Math.random().toString(36).slice(2));
  const fmt = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? iso.split('-').reverse().join('-') : iso || '');
  const LDB = 'acc-vidautil-v1';
  const ldb = () => new Promise((ok, no) => { const r = indexedDB.open(LDB, 1); r.onupgradeneeded = () => r.result.createObjectStore('events', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const lput = async (rows) => { if (!rows.length) return; const d = await ldb(); await new Promise((ok, no) => { const tx = d.transaction('events', 'readwrite'); rows.forEach((r) => tx.objectStore('events').put(r)); tx.oncomplete = ok; tx.onerror = () => no(tx.error); }); };
  const lall = async () => { const d = await ldb(); return new Promise((ok, no) => { const r = d.transaction('events').objectStore('events').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
  let syncing = false;
  const pendingOwn = () => events.filter((e) => e._local && e.owner === api.user()?.uid);
  async function syncOut() {
    if (syncing || !navigator.onLine || !api.user()) return; syncing = true;
    try { for (const e of pendingOwn().sort((a, b) => String(a.at).localeCompare(String(b.at)))) { const { _local, _err, ...wire } = e; try { await api.push(e.id, wire); delete e._local; delete e._err; await lput([e]); } catch (x) { e._err = String(x.message || x).slice(0, 160); } } }
    finally { syncing = false; render(); api.changed?.(); }
  }
  async function push(kind, data) {
    if (!api.canWrite()) throw new Error('Tu perfil es de solo lectura.');
    if (api.ensureFirma) await api.ensureFirma();
    const ev = { id: newId(), at: new Date().toISOString(), by: api.firmante?.() || api.user()?.displayName || api.user()?.email || '', owner: api.user()?.uid, kind, data, _local: true };
    await lput([ev]); events.push(ev); render(); api.changed?.(); void syncOut(); return ev;
  }
  async function loadLocal() { try { const rows = await lall(); const seen = new Set(events.map((e) => e.id)); for (const r of rows) if (!seen.has(r.id)) events.push(r); } catch {} }
  async function pull(familias) { try { const rows = await api.pull(familias); const byId = new Map(events.map((e) => [e.id, e])); for (const r of rows) { const cur = byId.get(r.id); if (!cur || !cur._local) byId.set(r.id, r); } events = [...byId.values()]; await lput(rows.filter((r) => !r._local)); render(); api.changed?.(); } catch (e) { console.warn('vida útil pull', e); } }
  const orden = (a, b) => String(a.at).localeCompare(String(b.at));

  // Estado derivado de los registros (el último manda).
  // 26-12-2026: una familia puede tener varios estudios (los antiguos del RG-CL-025 quedan como historial); manda el de inicio más reciente.
  const porInicio = (a, b) => String(a.data.inicio || '').localeCompare(String(b.data.inicio || '')) || orden(a, b);
  function estudiosDe(fam) {
    const m = new Map();
    for (const e of events.filter((x) => x.kind === 'estudio' && x.data.familia === fam).sort(orden)) m.set(e.data.inicio + '|' + (e.data.hoja || ''), e);
    return [...m.values()].sort(porInicio);
  }
  function estudios() {
    const m = new Map();
    for (const e of events.filter((x) => x.kind === 'estudio').sort(porInicio)) m.set(e.data.familia, e);
    return m;
  }
  const estudioPorId = (id) => events.find((e) => e.kind === 'estudio' && e.id === id) || null;
  const hitosDe = (ev) => hitosEstudio(ev.data.inicio, ev.data.meses);
  // Fotos de un análisis: las de todos sus registros (al corregir un resultado no se pierden las fotos).
  const idsHito = (estudioId, hito) => events.filter((e) => e.kind === 'analisis' && e.data.estudio === estudioId && e.data.hito === hito).map((e) => e.id);
  const fotosHito = (estudioId, hito) => idsHito(estudioId, hito).flatMap((id) => api.fotos?.(id) || []);
  function hechos(estudioId) { return new Map(events.filter((e) => e.kind === 'analisis' && e.data.estudio === estudioId).sort(orden).map((e) => [e.data.hito, e])); }
  function cierres() { const m = new Map(); for (const e of events.filter((x) => x.kind === 'cierre').sort(orden)) m.set(e.data.key, e); return m; }

  function alertasHoy() {
    const hoy = today(), out = [];
    for (const [fam, ev] of estudios()) {
      const f = vuFamilia(fam); if (!f) continue;
      for (const h of alertasEstudio(ev.data.inicio, hoy, new Set(hechos(ev.id).keys()), ev.data.meses, ev.data.importadoEl || '')) out.push({ tipo: 'estudio', fam: f, ev, h });
    }
    const pend = VU_NUEVOS.filter((id) => !estudios().has(id)).length;
    return { hitos: out.sort((a, b) => ({ atrasado: 0, toca: 1, pronto: 2 }[a.h.estado] - { atrasado: 0, toca: 1, pronto: 2 }[b.h.estado]) || a.h.hasta.localeCompare(b.h.hasta)), sinInicio: pend };
  }

  host.innerHTML = `<div class="vu">
    <div class="panel vu-hoy"><div class="vu-head"><div><p class="eyebrow red">HOY</p><h2>Lo que toca en vida útil</h2></div></div><div data-vu="hoy"></div></div>
    <div class="panel vu-est"><div class="vu-head"><div><p class="eyebrow red">DC-PL-048</p><h2>Estudios de vida útil</h2><p class="muted">Tú pones la fecha de inicio. Signum avisa el análisis inicial (primer cuatrimestre), el sensorial de cada mes y el análisis final (entre el mes 11,5 y 13).</p></div>
      <div class="vu-tabs" role="tablist"><button type="button" data-vu-f="nuevos" role="tab">Estudios nuevos (${VU_NUEVOS.length})</button>${VU_GRUPOS.map((g) => `<button type="button" data-vu-f="g:${g.id}" role="tab">${g.nombre} (${VU_FAMILIAS.filter((f) => grupoDeFamilia(f.id) === g.id).length})</button>`).join('')}<button type="button" data-vu-f="todos" role="tab">Todas las familias (${VU_FAMILIAS.length})</button></div></div>
      <div data-vu="estudios"></div></div>
    <div class="panel vu-maestro"><div class="vu-head"><div><p class="eyebrow red">BRC · UNA VIDA ÚTIL POR PRODUCTO</p><h2>Producto maestro</h2><p class="muted">Cada producto con su familia y su estudio. Los pendientes son los que aún no tienen estudio.</p></div></div>
      <div class="filters"><input data-vu="buscar" placeholder="Buscar producto o código"><select data-vu="mfiltro"><option value="all">Todos</option><option value="con-estudio">Con estudio</option><option value="pendiente">Pendientes</option></select></div><div data-vu="maestro"></div></div>
    <dialog class="vu-dlg" data-vu="dlg"><form method="dialog" data-vu="form"></form></dialog>
  </div>`;
  const q = (s) => host.querySelector(s);
  host.querySelectorAll('[data-vu-f]').forEach((b) => b.onclick = () => { filtro = b.dataset.vuF; render(); const g = VU_GRUPOS.find((x) => 'g:' + x.id === filtro); if (g && api.pull) void pull(g.familias); });
  q('[data-vu="buscar"]').oninput = (e) => { buscar = e.target.value.trim().toUpperCase(); renderMaestro(); };
  q('[data-vu="mfiltro"]').onchange = () => renderMaestro();
  fetch(new URL('./assets/vida-util-maestro.json?v=20261225-s34', import.meta.url)).then((r) => r.json()).then((rows) => { maestro = rows; renderMaestro(); }).catch(() => {});

  const PILL = { atrasado: ['red', 'Atrasado'], toca: ['orange', 'Toca ahora'], pronto: ['yellow', 'Esta semana'], hecho: ['green', 'Hecho'], futuro: ['gray', 'Programado'] };
  function renderHoy() {
    const { hitos, sinInicio } = alertasHoy(), lotes = (api.lotes?.() || []).filter((r) => accionLote(r));
    const rows = [
      ...hitos.map(({ fam, ev, h }) => `<li class="vu-li vu-${h.estado}"><span class="life-pill life-${PILL[h.estado][0]}">${PILL[h.estado][1]}</span><div><b>${esc(fam.nombre)} · ${esc(h.nombre)}</b><small>${h.desde === h.hasta ? 'Fecha ' + fmt(h.hasta) : 'Entre ' + fmt(h.desde) + ' y ' + fmt(h.hasta)}</small></div><button type="button" class="secondary" data-vu-an="${esc(ev.data.familia)}" data-vu-h="${esc(h.id)}">Registrar</button></li>`),
      ...lotes.slice(0, 30).map((r) => `<li class="vu-li vu-lote"><span class="life-pill life-${r.days < 0 ? 'red' : 'orange'}">${r.days < 0 ? 'Vencido' : r.days + ' días'}</span><div><b>${esc(r.product || '')} · lote ${esc(r.loteInterno || r.loteExterno || '—')}</b><small>${esc(accionLote(r))}</small></div><button type="button" class="secondary" data-vu-cierre="${esc(r._key)}">Cerrar lote</button></li>`),
    ];
    q('[data-vu="hoy"]').innerHTML = (rows.length ? `<ul class="vu-list">${rows.join('')}</ul>` : '<p class="muted">Nada pendiente hoy.</p>')
      + (lotes.length > 30 ? `<p class="muted">Y ${lotes.length - 30} lotes más con menos de un mes. Revísalos en las tablas de abajo.</p>` : '')
      + (sinInicio ? `<p class="vu-nota">${sinInicio} estudio${sinInicio > 1 ? 's' : ''} nuevo${sinInicio > 1 ? 's' : ''} sin fecha de inicio.</p>` : '');
    bind(q('[data-vu="hoy"]'));
  }
  function renderEstudios() {
    const hoy = today(), est = estudios();
    host.querySelectorAll('[data-vu-f]').forEach((b) => b.classList.toggle('on', b.dataset.vuF === filtro));
    { const on = host.querySelector('.vu-tabs .on'), t = on?.parentElement; if (on && t && t.scrollWidth > t.clientWidth) t.scrollLeft = on.offsetLeft - (t.clientWidth - on.offsetWidth) / 2; }
    const fams = filtro === 'nuevos' ? VU_NUEVOS.map(vuFamilia) : filtro.startsWith('g:') ? VU_FAMILIAS.filter((f) => grupoDeFamilia(f.id) === filtro.slice(2)) : VU_FAMILIAS;
    q('[data-vu="estudios"]').innerHTML = `<div style="overflow:auto"><table class="life-table vu-table"><thead><tr><th>Familia</th><th>Estudio anterior (DC-PL-048)</th><th>Muestras</th><th>Estudio nuevo</th><th>Próximo análisis</th><th></th></tr></thead><tbody>${fams.map((f) => {
      const ev = est.get(f.id), ins = insumosEstudio(f), hech = ev ? hechos(ev.id) : new Map();
      const prox = ev ? hitosDe(ev).map((h) => ({ ...h, estado: estadoHito(h, hoy, new Set(hech.keys())) })).find((h) => h.estado !== 'hecho') : null;
      const term = familiaTerminada(f, hoy);
      return `<tr><td data-l="Familia"><b>${esc(f.nombre)}</b>${f.nota ? `<small>${esc(f.nota)}</small>` : ''}</td>
        <td data-l="Estudio anterior">${esc(f.estudio)}${f.ext ? `<small>Extensión: ${esc(f.ext)}</small>` : ''}<span class="life-pill life-${term ? 'red' : 'green'}">${term ? 'Terminado' : 'Vigente'}</span></td>
        <td data-l="Muestras">${ins ? `${ins.muestras} muestras<small>${ins.kilos.toLocaleString('es-CL')} kg · ${ins.bolsas} bolsas · ${ins.etiquetas} etiquetas</small>` : '<span class="life-pill life-gray">Pendiente</span><small>El DC-PL-048 no trae cantidad.</small>'}</td>
        <td data-l="Estudio nuevo">${ev ? `Inicio ${fmt(ev.data.inicio)}<small>${hech.size} de ${hitosDe(ev).length} análisis registrados${estudiosDe(f.id).length > 1 ? ' · ' + (estudiosDe(f.id).length - 1) + ' estudio' + (estudiosDe(f.id).length > 2 ? 's' : '') + ' anterior' + (estudiosDe(f.id).length > 2 ? 'es' : '') : ''}</small>` : `<input type="date" data-vu-ini="${esc(f.id)}" aria-label="Fecha de inicio ${esc(f.nombre)}">`}</td>
        <td data-l="Próximo análisis">${prox ? `<span class="life-pill life-${PILL[prox.estado][0]}">${PILL[prox.estado][1]}</span> ${esc(prox.nombre)}<small>${prox.desde === prox.hasta ? fmt(prox.hasta) : fmt(prox.desde) + ' a ' + fmt(prox.hasta)}</small>` : ev ? '<span class="life-pill life-green">Estudio completo</span>' : '<small>Sin fecha de inicio</small>'}</td>
        <td class="vu-td-acc">${ev ? `<button type="button" class="secondary" data-vu-an="${esc(f.id)}">Registrar análisis</button><button type="button" class="secondary" data-vu-ver="${esc(f.id)}">Ver estudio</button>${api.canWrite() ? `<button type="button" class="secondary" data-vu-nuevo="${esc(f.id)}">+ Nuevo estudio</button>` : ''}` : `<button type="button" class="primary" data-vu-start="${esc(f.id)}">Iniciar estudio</button>`}</td></tr>`;
    }).join('')}</tbody></table></div><p class="muted">Análisis de laboratorio del DC-PL-048: ${VU_ANALISIS.join(', ')}.</p>`;
    bind(q('[data-vu="estudios"]'));
  }
  function renderMaestro() {
    const box = q('[data-vu="maestro"]'); if (!box) return;
    const f = q('[data-vu="mfiltro"]')?.value || 'all';
    const rows = maestro.map((p) => ({ ...p, m: familiaDeProducto(p.nombre) })).filter((p) => (f === 'all' || p.m.estado === f) && (!buscar || (p.nombre + ' ' + p.codigo).toUpperCase().includes(buscar)));
    const est = maestro.map((p) => familiaDeProducto(p.nombre).estado), pend = est.filter((x) => x === 'pendiente').length, con = est.filter((x) => x === 'con-estudio').length, sin = est.filter((x) => x === 'sin-vida-util').length;
    box.innerHTML = `<p>${maestro.length} productos · ${con} con estudio · ${pend} pendientes${sin ? ` · ${sin} sin vida útil` : ''}</p><div style="overflow:auto;max-height:520px"><table class="life-table"><thead><tr><th>Código</th><th>Producto</th><th>Familia</th><th>Estudio</th></tr></thead><tbody>${rows.map((p) => `<tr><td>${esc(p.codigo)}</td><td>${esc(p.nombre)}</td><td>${p.m.familia ? esc(p.m.familia.nombre) : `<span class="life-pill life-gray">${p.m.estado === 'sin-vida-util' ? 'Sin vida útil' : 'Pendiente'}</span>${p.m.estado === 'sin-vida-util' ? '' : `<small>${esc(p.m.motivo)}</small>`}`}</td><td>${p.m.familia ? esc(p.m.familia.estudio) + (p.m.familia.ext ? `<small>Extensión: ${esc(p.m.familia.ext)}</small>` : '') : ''}</td></tr>`).join('') || '<tr><td colspan="4">Sin productos para este filtro.</td></tr>'}</tbody></table></div>`;
  }

  // Diálogos
  const dlg = () => q('[data-vu="dlg"]'), form = () => q('[data-vu="form"]');
  function abrir(html, onOk) {
    form().innerHTML = html + `<div class="vu-dlg-actions"><button type="button" class="secondary" data-vu-x>Cancelar</button><button type="submit" class="primary">Guardar</button></div><p class="vu-err" data-vu-err></p>`;
    form().querySelector('[data-vu-x]').onclick = () => dlg().close();
    dlg().onclose = () => { if (ficha) pintarFicha(); };
    form().onsubmit = async (e) => { e.preventDefault(); try { await onOk(new FormData(form())); dlg().close(); } catch (x) { form().querySelector('[data-vu-err]').textContent = x.message || String(x); } };
    dlg().showModal();
  }
  function dlgAnalisis(famId, hitoId, estudioId, pre = {}) {
    const f = vuFamilia(famId), ev = (estudioId && estudioPorId(estudioId)) || estudios().get(famId); if (!f || !ev) return;
    const hech = hechos(ev.id), hs = hitosDe(ev), prev0 = hitoId ? hech.get(hitoId) : null;
    const prev = pre.fecha || pre.resultado || pre.obs ? { data: { ...(prev0?.data || {}), ...Object.fromEntries(Object.entries({ fecha: pre.fecha, resultado: pre.resultado, obs: pre.obs }).filter(([, v]) => v)) } } : prev0;
    abrir(`<h3>Registrar análisis · ${esc(f.nombre)}</h3><p class="muted">Estudio iniciado el ${fmt(ev.data.inicio)}.</p>
      <label>Análisis<select name="hito" required>${hs.map((h) => `<option value="${h.id}" ${h.id === hitoId ? 'selected' : ''}>${esc(h.nombre)}${hech.has(h.id) ? ' (ya registrado)' : ''}</option>`).join('')}</select></label>
      <label>Fecha<input type="date" name="fecha" required value="${esc(prev?.data.fecha || today())}"></label>
      <label>Resultado<select name="resultado" required>${VU_RESULTADOS.map((r) => `<option ${prev?.data.resultado === r ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
      <label>Observación o N° de informe<input name="obs" value="${esc(prev?.data.obs || '')}"></label>${pre.leido ? '<p class="muted">Leído de la foto. Revisa y corrige antes de guardar.</p>' : ''}${prev0 ? '<p class="muted">Al guardar, este registro reemplaza al anterior; las fotos se mantienen.</p>' : ''}
      ${pre.file ? `<p class="vu-foto-lista">📷 Foto lista para este análisis</p>` : api.evidence ? `<label>Foto del análisis (opcional)<input type="file" name="foto" accept="image/*" capture="environment"></label>` : ''}`, async (fd) => {
      const nuevo = await push('analisis', { familia: famId, estudio: ev.id, hito: fd.get('hito'), fecha: fd.get('fecha'), resultado: fd.get('resultado'), obs: String(fd.get('obs') || '').trim() });
      const file = pre.file || fd.get('foto');
      if (api.evidence && file && file.size && nuevo?.id) {
        try { await api.evidence(nuevo.id, { id: (crypto.randomUUID ? crypto.randomUUID() : 'f' + Date.now()), name: file.name || `foto_${Date.now()}.jpg`, type: file.type || 'image/jpeg', blob: file }); }
        catch (x) { alert('El análisis quedó guardado, pero la foto no se pudo subir: ' + (x.message || x)); }
      }
    });
  }
  // 26-12-2026 · Nuevo estudio para un producto que ya tiene uno (el anterior queda como historial).
  function dlgNuevoEstudio(famId) {
    const f = vuFamilia(famId); if (!f) return;
    const prev = estudios().get(famId), mesesDef = Math.min(36, Math.max(12, Number(prev?.data.meses) || 12));
    abrir(`<h3>Nuevo estudio · ${esc(f.nombre)}</h3><p class="muted">${prev ? `El estudio que partió el ${fmt(prev.data.inicio)} queda guardado como historial.` : 'Primer estudio de este producto.'}</p>
      <label>Fecha de inicio<input type="date" name="inicio" required value="${esc(today())}"></label>
      <label>Duración (meses)<input type="number" name="meses" min="12" max="36" step="1" required value="${mesesDef}"></label>
      <label>Producto (como va en el registro)<input name="producto" value="${esc(prev?.data.producto || '')}" placeholder="${esc(f.nombre.toUpperCase())}"></label>
      <label>Lote<input name="lote"></label>
      <label>Fecha de elaboración<input type="date" name="elaboracion"></label>
      <label>Fecha de vencimiento<input type="date" name="vencimiento"></label>`, async (fd) => {
      const inicio = String(fd.get('inicio') || ''), meses = Math.min(36, Math.max(12, Math.round(Number(fd.get('meses')) || 12)));
      if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio)) throw new Error('Falta la fecha de inicio.');
      if (estudiosDe(famId).some((e) => e.data.inicio === inicio)) throw new Error('Ya hay un estudio de este producto con esa fecha de inicio.');
      const data = { familia: famId, inicio, meses, muestras: f.muestras };
      for (const k of ['producto', 'lote', 'elaboracion', 'vencimiento']) { const v = String(fd.get(k) || '').trim(); if (v) data[k] = v; }
      const ev = await push('estudio', data);
      if (ficha) { ficha.fam = famId; ficha.est = ev.id; pintarFicha(true); }
    });
  }
  function dlgHistorial(famId, estudioId) {
    const f = vuFamilia(famId), lista = estudiosDe(famId), ev = (estudioId && estudioPorId(estudioId)) || estudios().get(famId); if (!f || !ev) return;
    const hs = hitosDe(ev), hech = hechos(ev.id), W = api.canWrite();
    const tabs = lista.length > 1 ? `<div class="vu-tabs vu-est-tabs">${lista.map((e) => `<button type="button" data-vu-est="${esc(e.id)}" class="${e.id === ev.id ? 'on' : ''}">Desde ${fmt(e.data.inicio)}</button>`).join('')}</div>` : '';
    const meta = [ev.data.lote ? 'Lote ' + esc(ev.data.lote) : '', ev.data.elaboracion ? 'Elaboración ' + fmt(ev.data.elaboracion) : '', ev.data.vencimiento ? 'Vence ' + fmt(ev.data.vencimiento) : '', ev.data.origen ? 'Cargado del ' + esc(ev.data.origen) + (ev.data.hoja ? ' (hoja ' + esc(ev.data.hoja) + ')' : '') : 'Iniciado por ' + esc(ev.by)].filter(Boolean).join(' · ');
    form().innerHTML = `<h3>${esc(f.nombre)} · estudio desde ${fmt(ev.data.inicio)}</h3>${tabs}<p class="muted">${meta}</p><div class="vu-hist"><table class="life-table vu-htable"><thead><tr><th>Análisis</th><th>Cuándo toca</th><th>Registro</th></tr></thead><tbody>${hs.map((h) => { const r = hech.get(h.id), nf = fotosHito(ev.id, h.id).length; return `<tr><td data-l="Análisis">${esc(h.nombre)}</td><td data-l="Cuándo toca">${h.desde === h.hasta ? fmt(h.hasta) : fmt(h.desde) + ' a ' + fmt(h.hasta)}</td><td data-l="Registro">${r ? `<span class="life-pill life-${vuPill(r.data.resultado)}">${esc(r.data.resultado)}</span> ${fmt(r.data.fecha)}<small>${esc(r.by)}${r.data.obs ? ' · ' + esc(r.data.obs) : ''}</small>` : '—'}<span class="vu-acts">${nf ? `<button type="button" class="secondary vu-foto" data-vu-foto="${esc(h.id)}">📷 Ver ${nf === 1 ? 'foto' : nf + ' fotos'}</button>` : ''}${W ? `<button type="button" class="secondary" data-vu-edit="${esc(h.id)}">${r ? '✎ Editar' : 'Registrar'}</button>` : ''}</span></td></tr>`; }).join('')}</tbody></table></div><div class="vu-dlg-actions"><button type="button" class="primary" data-vu-x>Cerrar</button></div>`;
    form().querySelector('[data-vu-x]').onclick = () => dlg().close(); form().onsubmit = (e) => e.preventDefault();
    form().querySelectorAll('[data-vu-est]').forEach((b) => b.onclick = () => dlgHistorial(famId, b.dataset.vuEst));
    form().querySelectorAll('[data-vu-edit]').forEach((b) => b.onclick = () => { dlg().close(); dlgAnalisis(famId, b.dataset.vuEdit, ev.id); });
    form().querySelectorAll('[data-vu-foto]').forEach((b) => b.onclick = () => { const fs = fotosHito(ev.id, b.dataset.vuFoto); if (fs.length && api.abrirFoto) { if (api.abrirFotos) api.abrirFotos(fs); else fs.forEach((ev2) => api.abrirFoto(ev2)); } else alert('La foto todavía se está subiendo o no está en este equipo.'); });
    if (!dlg().open) dlg().showModal();
  }

  // 26-12-2026 · Ficha del estudio (pedido de Cristina: «que se vea como el Excel, pero bonito, que digan wow»).
  // Misma información y orden del RG-CL-025: datos del estudio arriba, laboratorio, y cada mes con sus fotos grandes.
  let ficha = null; const urls = new Map();
  // Fotos: una sola descarga por foto (se guarda la promesa), máximo 4 a la vez, en el orden de la ficha.
  const keyFoto = (ev) => ev.id || ev.storageRef || ev.localPhotoId || ev.name;
  let activas = 0; const cola = [];
  const turno = () => new Promise((ok) => { if (activas < 4) { activas++; ok(); } else cola.push(ok); });
  const libre = () => { const n = cola.shift(); if (n) n(); else activas--; };
  const fotoBlob = (ev) => { const k = keyFoto(ev); if (!urls.has(k)) urls.set(k, (async () => { await turno(); try { return await api.cargarFoto?.(ev) || null; } finally { libre(); } })().then((b) => b ? { b, u: URL.createObjectURL(b) } : null).catch(() => { urls.delete(k); return null; })); return urls.get(k); };
  const fotoUrl = async (ev) => (await fotoBlob(ev))?.u || '';
  function cerrarFicha() { if (ficha?.esc) removeEventListener('keydown', ficha.esc); ficha?.el.remove(); ficha = null; document.body.classList.remove('vu-ficha-on'); }
  function abrirFicha(famId, estudioId) {
    const f = vuFamilia(famId), lista = estudiosDe(famId), ev = (estudioId && estudioPorId(estudioId)) || estudios().get(famId); if (!f || !ev) return;
    if (!ficha) { const el = document.createElement('div'); el.className = 'vu-ficha'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Estudio de vida útil'); host.appendChild(el); ficha = { el }; document.body.classList.add('vu-ficha-on'); }
    ficha.fam = famId; ficha.est = ev.id; pintarFicha(true);
  }
  function pintarFicha(forzar = false) {
    if (!ficha) return;
    const f = vuFamilia(ficha.fam), lista = estudiosDe(ficha.fam), ev = estudioPorId(ficha.est); if (!f || !ev) return cerrarFicha();
    // No se vuelve a dibujar si nada cambió (si no, las fotos se cortaban a medio cargar).
    const firma = [ev.id, lista.length, api.canWrite(), ...events.filter((e) => e.kind === 'analisis' && e.data.estudio === ev.id).map((e) => e.id + (e._local ? 'L' : '') + ':' + (api.fotos?.(e.id) || []).length)].join('|');
    if (!forzar && ficha.firma === firma && ficha.el.firstChild) return;
    ficha.firma = firma;
    const hs = hitosDe(ev), hech = hechos(ev.id), W = api.canWrite(), hoy = today();
    const sens = hs.filter((h) => h.tipo === 'sensorial'), labs = hs.filter((h) => h.tipo === 'lab');
    const hechosN = hs.filter((h) => hech.has(h.id)).length, conFoto = sens.filter((h) => fotosHito(ev.id, h.id).length).length;
    const fin = hs.at(-1)?.hasta || '';
    const dato = (k, v) => v ? `<div class="vf-dato"><small>${k}</small><b>${v}</b></div>` : '';
    const pill = (r) => r ? `<span class="vf-pill vf-${vuPill(r.data.resultado)}">${esc(r.data.resultado)}</span>` : '<span class="vf-pill vf-none">Pendiente</span>';
    const tarjeta = (h) => {
      const r = hech.get(h.id), fs = fotosHito(ev.id, h.id), est = estadoHito(h, hoy, new Set(hech.keys()));
      const mes = h.tipo === 'sensorial' ? h.id.split('-')[1] : '';
      const titulo = h.tipo === 'sensorial' ? `<span class="vf-num">${mes}</span><div><b>Mes ${mes}</b><small>${fmt(h.hasta)}</small></div>` : `<span class="vf-num vf-lab">LAB</span><div><b>${esc(h.nombre)}</b><small>${h.desde === h.hasta ? fmt(h.hasta) : fmt(h.desde) + ' a ' + fmt(h.hasta)}</small></div>`;
      const fotos = fs.length ? `<div class="vf-fotos vf-n${Math.min(fs.length, 3)}">${fs.slice(0, 3).map((x, i) => `<button type="button" class="vf-foto" data-vf-foto="${esc(h.id)}" data-vf-i="${i}" aria-label="Ver foto ${i + 1} de ${esc(h.nombre)}"><img alt="" data-vf-src="${esc(h.id)}|${i}">${fs.length > 1 ? `<em class="vf-tag">${i + 1}</em>` : ''}</button>`).join('')}</div>` : `<div class="vf-sinfoto">${r ? 'Sin foto' : est === 'futuro' ? 'Programado' : 'Sin registro'}</div>`;
      const obs = r?.data.obs ? String(r.data.obs).replace(/\s*·?\s*Cargado del RG-CL-025, fecha según programa/, '').trim() : '';
      return `<article class="vf-card${r ? '' : ' vf-vacia'}${h.tipo === 'lab' ? ' vf-cardlab' : ''}"><header>${titulo}${pill(r)}</header>${fotos}${obs ? `<p class="vf-obs">${esc(obs)}</p>` : ''}<footer>${fs.length > 3 ? `<button type="button" class="vf-btn" data-vf-foto="${esc(h.id)}" data-vf-i="0">Ver ${fs.length} fotos</button>` : ''}${W ? `<button type="button" class="vf-btn" data-vf-edit="${esc(h.id)}">${r ? '✎ Editar' : 'Registrar'}</button>${api.evidence && est !== 'futuro' ? `<button type="button" class="vf-btn vf-ico" data-vf-cam="${esc(h.id)}" aria-label="Sacar foto ${esc(h.nombre)}">📷</button><button type="button" class="vf-btn vf-ico" data-vf-sub="${esc(h.id)}" aria-label="Subir foto ${esc(h.nombre)}">📎</button>` : ''}` : ''}</footer></article>`;
    };
    const sig = sens.find((h) => !fotosHito(ev.id, h.id).length && estadoHito(h, hoy, new Set(hech.keys())) !== 'futuro') || null;
    ficha.sig = sig?.id || '';
    const barra = W && api.evidence ? `<section class="vf-acciones"><div><b>${sig ? 'Mes ' + sig.id.split('-')[1] : 'Todos los meses al día tienen foto'}</b><small>${sig ? 'La foto queda sola en su mes, con su número.' : 'Usa 📷 en el mes que quieras.'}</small></div>${sig ? `<button type="button" class="vf-act vf-act-p" data-vf-cam="${esc(sig.id)}">📷 Sacar foto</button><button type="button" class="vf-act" data-vf-sub="${esc(sig.id)}">📎 Subir</button>` : ''}${api.leer ? `<button type="button" class="vf-act" data-vf-leer="${esc(sig?.id || '')}">✨ Extraer de la foto</button>` : ''}</section>` : '';
    ficha.el.innerHTML = `<div class="vf-wrap">
      <div class="vf-top"><button type="button" class="vf-cerrar" data-vf-x>← Volver</button>${lista.length > 1 ? `<div class="vf-estudios">${lista.map((e) => `<button type="button" data-vf-est="${esc(e.id)}" class="${e.id === ev.id ? 'on' : ''}">${fmt(e.data.inicio).slice(3)}</button>`).join('')}</div>` : ''}${W ? '<button type="button" data-vf-nuevo>+ Nuevo estudio</button>' : ''}<button type="button" class="vf-tabla" data-vf-tabla>Vista tabla</button></div>
      <section class="vf-hero"><div class="vf-hero-t"><p>REGISTRO DE VIDA ÚTIL · RG-CL-025</p><h2>${esc(ev.data.producto ? String(ev.data.producto).toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()) : f.nombre)}</h2><span>${esc(f.nombre)}${ev.data.hoja ? '' : ''}</span></div>
        <div class="vf-avance"><b>${hechosN}<small>/${hs.length}</small></b><span>análisis registrados</span><i style="--p:${Math.round(100 * hechosN / Math.max(1, hs.length))}%"></i></div></section>
      <section class="vf-datos">${dato('Fecha de inicio', fmt(ev.data.inicio))}${dato('Fecha de término', fmt(fin))}${dato('Lote', esc(ev.data.lote || ''))}${dato('Elaboración', fmt(ev.data.elaboracion || ''))}${dato('Vencimiento', fmt(ev.data.vencimiento || ''))}${dato('Duración', sens.length + ' meses')}${dato('Meses con foto', conFoto + ' de ' + sens.length)}</section>
      ${barra}<input type="file" accept="image/*" capture="environment" data-vf-in="cam" hidden><input type="file" accept="image/*" data-vf-in="sub" hidden><input type="file" accept="image/*,application/pdf" data-vf-in="leer" hidden>
      <h3 class="vf-h">Laboratorio</h3><div class="vf-grid vf-gridlab">${labs.map(tarjeta).join('')}</div>
      <h3 class="vf-h">Evaluación sensorial mensual <small>color · sabor · olor</small></h3><div class="vf-grid">${sens.map(tarjeta).join('')}</div>
      <p class="vf-pie">${ev.data.origen ? 'Cargado del ' + esc(ev.data.origen) + (ev.data.hoja ? ' · hoja ' + esc(ev.data.hoja) : '') + '. ' : 'Iniciado por ' + esc(ev.by) + '. '}Los meses «Sin resultado» se marcan con ✎ Editar.</p></div>`;
    const q2 = (x) => ficha.el.querySelector(x);
    if (!ficha.esc) { ficha.esc = (e) => { if (e.key === 'Escape' && ficha && !document.querySelector('dialog[open]')) cerrarFicha(); }; addEventListener('keydown', ficha.esc); }
    q2('[data-vf-x]').onclick = cerrarFicha;
    { const nb = q2('[data-vf-nuevo]'); if (nb) nb.onclick = () => dlgNuevoEstudio(ficha.fam); }
    q2('[data-vf-tabla]').onclick = () => { const a = ficha.fam, b = ficha.est; cerrarFicha(); dlgHistorial(a, b); };
    ficha.el.querySelectorAll('[data-vf-est]').forEach((b) => b.onclick = () => { ficha.est = b.dataset.vfEst; pintarFicha(true); ficha.el.scrollTop = 0; });
    ficha.el.querySelectorAll('[data-vf-edit]').forEach((b) => b.onclick = () => dlgAnalisis(ficha.fam, b.dataset.vfEdit, ficha.est));
    const elegir = (modo, hito) => { const inp = q2(`[data-vf-in="${modo}"]`); inp.onchange = () => { const file = inp.files?.[0]; inp.value = ''; if (file) void fotoAlHito(modo, hito, file); }; inp.click(); };
    ficha.el.querySelectorAll('[data-vf-cam]').forEach((b) => b.onclick = () => elegir('cam', b.dataset.vfCam));
    ficha.el.querySelectorAll('[data-vf-sub]').forEach((b) => b.onclick = () => elegir('sub', b.dataset.vfSub));
    ficha.el.querySelectorAll('[data-vf-leer]').forEach((b) => b.onclick = () => elegir('leer', b.dataset.vfLeer));
    ficha.el.querySelectorAll('[data-vf-foto]').forEach((b) => b.onclick = () => { const fs = fotosHito(ficha.est, b.dataset.vfFoto); if (!fs.length) return; const i = Number(b.dataset.vfI || 0); if (api.abrirFotos) api.abrirFotos([...fs.slice(i), ...fs.slice(0, i)], async (e) => (await fotoBlob(e))?.b || null); else api.abrirFoto?.(fs[i]); });
    const imgs = [...ficha.el.querySelectorAll('img[data-vf-src]')];
    const cargar = async (img) => { const [h, i] = img.dataset.vfSrc.split('|'); const ev2 = fotosHito(ficha.est, h)[Number(i)]; if (!ev2) return; try { const u = await fotoUrl(ev2); if (u) { img.src = u; img.closest('.vf-foto')?.classList.add('ok'); } } catch {} };
    if ('IntersectionObserver' in window) { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); void cargar(e.target); } }), { root: ficha.el, rootMargin: '1600px 0px' }); imgs.forEach((im) => io.observe(im)); } else imgs.forEach((im) => void cargar(im));
  }
  // Foto, subir o extraer (igual que las otras plantillas): la foto cae sola en su mes.
  const VU_LEER = `Eres un digitador de control de calidad. La imagen es un registro de vida útil (evaluación sensorial de color, sabor y olor de un mes) o un informe de laboratorio (hongos, levaduras, coliformes, humedad u otros). Puede venir girada.
Extrae SOLO lo que está escrito. No inventes ni completes. Vacío o ilegible = null.
mes: número del mes de evaluación si aparece (ej. "Mes 3" → 3). tipo: "sensorial" o "laboratorio". fecha: AAAA-MM-DD.
resultado: "Conforme" si dice conforme, aprobado, OK o C; "No conforme" si dice no conforme, rechazado o NC; null si no dice.
detalle: texto corto con lo medido tal como está escrito (ej. "Color: C · Sabor: C · Olor: C" o "Hongos <10 · Levaduras <10"). informe: N° de informe si aparece.
Responde SOLO JSON: {"tipo":null,"mes":null,"fecha":null,"resultado":null,"detalle":null,"informe":null}`;
  async function fotoAlHito(modo, hito, file) {
    if (!ficha) return; const famId = ficha.fam, estId = ficha.est, ev = estudioPorId(estId); if (!ev) return;
    const hs = hitosDe(ev), hech = hechos(estId);
    if (modo === 'leer') {
      const box = document.createElement('div'); box.className = 'vf-leyendo'; box.innerHTML = '<div><b>Leyendo la foto…</b><small data-vf-st>Preparando la imagen…</small></div>'; ficha.el.appendChild(box);
      let out; try { out = await api.leer(file, VU_LEER, (t) => { const x = box.querySelector('[data-vf-st]'); if (x) x.textContent = t; }); } catch (x) { box.querySelector('small').textContent = x.message || String(x); box.onclick = () => box.remove(); setTimeout(() => box.remove(), 6000); return; }
      box.remove();
      const mes = Number(out?.mes), porMes = Number.isInteger(mes) && mes > 0 ? hs.find((h) => h.id === 'sensorial-' + mes) : null;
      const lab = /lab/i.test(String(out?.tipo || '')) ? (hech.has('inicial') ? 'final' : 'inicial') : '';
      const h = porMes?.id || lab || hito || ficha.sig || hs[0]?.id;
      const obs = [out?.detalle, out?.informe ? 'Informe ' + out.informe : ''].filter(Boolean).join(' · ');
      return dlgAnalisis(famId, h, estId, { fecha: /^\d{4}-\d{2}-\d{2}$/.test(out?.fecha || '') ? out.fecha : '', resultado: VU_RESULTADOS.includes(out?.resultado) ? out.resultado : '', obs, file: file.type.startsWith('image/') ? file : null, leido: true });
    }
    const r = hech.get(hito);
    if (!r) return dlgAnalisis(famId, hito, estId, { file });
    try { await api.evidence(r.id, { id: (crypto.randomUUID ? crypto.randomUUID() : 'f' + Date.now()), name: file.name || `foto_${Date.now()}.jpg`, type: file.type || 'image/jpeg', blob: file }); render(); api.changed?.(); }
    catch (x) { alert('La foto no se pudo subir: ' + (x.message || x)); }
  }
  function dlgCierre(key) {
    const row = (api.lotes?.() || []).find((r) => r._key === key); if (!row) return;
    abrir(`<h3>Cerrar lote</h3><p><b>${esc(row.product || '')}</b> · lote ${esc(row.loteInterno || row.loteExterno || '—')} · vence ${fmt(row.venc)}</p>
      <label>¿Qué pasó con el lote?<select name="estado" required>${Object.entries(VU_CIERRES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
      <label data-vu-nv hidden>Nuevo vencimiento (según resultado de laboratorio)<input type="date" name="nuevaVenc"></label>
      <label>Nota (N° de informe, OV o motivo)<input name="nota"></label>`, async (fd) => {
      const estado = fd.get('estado'), nuevaVenc = String(fd.get('nuevaVenc') || '');
      if (estado === 'extendido' && !(nuevaVenc > String(row.venc || ''))) throw new Error('Pon un vencimiento nuevo posterior al actual.');
      if (estado === 'extendido' && !String(fd.get('nota') || '').trim()) throw new Error('Anota el N° de informe del laboratorio que respalda la extensión.');
      await push('cierre', { key, estado, nuevaVenc: estado === 'extendido' ? nuevaVenc : '', nota: String(fd.get('nota') || '').trim(), producto: row.product || '', lote: row.loteInterno || row.loteExterno || '', vencAnterior: row.venc || '' });
    });
    const sel = form().querySelector('[name="estado"]'), nv = form().querySelector('[data-vu-nv]');
    sel.onchange = () => { nv.hidden = sel.value !== 'extendido'; };
  }
  function bind(box) {
    box.querySelectorAll('[data-vu-start]').forEach((b) => b.onclick = async () => {
      const id = b.dataset.vuStart, inp = box.querySelector(`[data-vu-ini="${id}"]`), f = vuFamilia(id);
      if (!inp?.value) { inp?.focus(); inp?.classList.add('vu-need'); return; }
      if (!confirm(`¿Iniciar el estudio de ${f.nombre} el ${fmt(inp.value)}?`)) return;
      try { await push('estudio', { familia: id, inicio: inp.value, muestras: f.muestras }); } catch (x) { alert(x.message); }
    });
    box.querySelectorAll('[data-vu-an]').forEach((b) => b.onclick = () => dlgAnalisis(b.dataset.vuAn, b.dataset.vuH));
    box.querySelectorAll('[data-vu-ver]').forEach((b) => b.onclick = () => abrirFicha(b.dataset.vuVer));
    box.querySelectorAll('[data-vu-nuevo]').forEach((b) => b.onclick = () => dlgNuevoEstudio(b.dataset.vuNuevo));
    box.querySelectorAll('[data-vu-cierre]').forEach((b) => b.onclick = () => dlgCierre(b.dataset.vuCierre));
  }
  function render() { try { renderHoy(); renderEstudios(); if (ficha && !dlg().open) pintarFicha(); } catch (e) { console.error('vida útil', e); } }

  void loadLocal().then(() => { render(); api.changed?.(); }); void pull();
  addEventListener('online', () => void syncOut());
  return {
    refresh: () => { void pull(); render(); },
    render,
    cierres,
    cerrarLote: (key) => dlgCierre(key),
    resumen: () => { const { hitos, sinInicio } = alertasHoy(); return { hitos: hitos.filter((x) => x.h.estado !== 'pronto').length, sinInicio }; },
  };
}
