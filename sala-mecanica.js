import { compartirWhatsApp } from './compartir.js?v=20261225-s34';
// 28-12-2026 · Sala Mecánica — Salida de Cracker (SALIDA DE CRACKER). Partido mecánico de nuez.
// Cada medición (una hora, un cracker) se guarda como evento propio y aparece en todos los equipos sin recargar.
// Mismo motor que NSC/NCC: los eventos solo se agregan; editar o anular crea un evento nuevo que referencia al anterior (BRC 3.3).
// Se agrupa por DÍA. Por hora se mide cada cracker: la muestra se pesa y se clasifica; el % y el total se calculan solos.

// Categorías de salida del cracker (gramos → %). Orden según planilla SALIDA DE CRACKER.
export const SM_CATS = [
  ['halves', 'Halves', 'Halves'], ['pieces', 'Pieces', 'Pieces'], ['cascaraPepa', 'Cáscara+Pepa', 'C+P'],
  ['bombones', 'Bombones', 'Bomb.'], ['cascara', 'Cáscara', 'Cásc.']
];
const CAT_KEYS = SM_CATS.map(([k]) => k);
export const SM_CRACKERS = ['1', '2', '3'];
const BASE_FIELDS = ['hora', 'cracker', 'totalG'];

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const smNum = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const t = String(v ?? '').trim().replace(/\s/g, '').replace('%', '');
  if (!t || t === '-' || /^n\/?a$/i.test(t)) return null;
  const n = /^\d{1,3}(\.\d{3})+$/.test(t) ? Number(t.replace(/\./g, '')) : Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};
const fmt = (n, d = 1) => n === null || n === undefined || !Number.isFinite(n) ? '—' : n.toLocaleString('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d });
const hhmm = (v) => { const m = String(v ?? '').trim().match(/^(\d{1,2})[:.,h ]?(\d{2})$/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : String(v ?? '').trim(); };
const avg = (xs) => { const v = xs.filter((x) => x !== null && x !== undefined && Number.isFinite(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const sumOf = (o, keys) => { let s = 0, any = false; for (const k of keys) if (o[k] !== null && o[k] !== undefined) { s += o[k]; any = true; } return any ? s : null; };
const dmy = (d) => { const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : String(d || ''); };

/** Normaliza una medición: números, % calculado desde gramos (si no vienen). */
export function smAnalysis(a) {
  const g = {}, p = {};
  for (const k of CAT_KEYS) { g[k] = smNum(a.g?.[k]); p[k] = smNum(a.p?.[k]); }
  const total = smNum(a.totalG) || sumOf(g, CAT_KEYS) || null;
  if (total) for (const k of CAT_KEYS) if (p[k] === null && g[k] !== null) p[k] = Math.round(g[k] / total * 1000) / 10;
  return { ...a, hora: hhmm(a.hora), cracker: String(a.cracker || '').trim(), g, p, totalG: total };
}

/** Estado vigente: aplica anulaciones y reemplazos (ediciones) sobre la lista de eventos. */
export function smState(events) {
  const dead = new Set(events.map((e) => e.reemplaza).filter(Boolean));
  const live = events.filter((e) => !dead.has(e.id) && e.kind !== 'anulacion');
  const dias = new Map();
  const headOf = (k) => { if (!dias.has(k)) dias.set(k, { dia: k, fecha: k, mediciones: [], headIds: [] }); return dias.get(k); };
  for (const e of live.filter((x) => x.kind === 'dia').sort((a, b) => String(a.at).localeCompare(String(b.at)))) {
    const k = String(e.dia || e.data?.fecha || '');
    if (!k) continue;
    const d = headOf(k);
    Object.assign(d, e.data, { dia: k, fecha: k, headId: e.id });
    d.headIds.push(e.id);
  }
  for (const e of live) {
    const k = String(e.dia || '');
    if (!k) continue;
    const d = headOf(k);
    if (e.kind === 'medicion') d.mediciones.push({ ...smAnalysis(e.data), raw: e.data, id: e.id, at: e.at, by: e.firmadoPor ? e.firmadoPor + ' ✍' : e.by, editado: !!e.reemplaza });
    if (String(e.at) > String(d.last || '')) d.last = e.at;
  }
  for (const d of dias.values()) {
    d.mediciones.sort((a, b) => String(a.hora).localeCompare(String(b.hora)) || String(a.cracker).localeCompare(String(b.cracker)) || String(a.at).localeCompare(String(b.at)));
  }
  return [...dias.values()].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
}

/* ───────────────────────── Interfaz ───────────────────────── */
export function mountSalaMecanica(host, api) {
  let events = [], sel = '', lastPull = 0, busy = false, err = '', firstRender = true, knownM = new Set();
  const CLI = api.cliente === true;
  const open = new Set();
  const q = (s) => host.querySelector(s);
  const who = () => api.user()?.displayName || api.user()?.email || '';
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '_' + Math.random().toString(36).slice(2));
  const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Santiago' });
  const nowHM = () => new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Santiago' });
  const LDB = 'acc-salamecanica-v1';
  const ldb = () => new Promise((ok, no) => { const r = indexedDB.open(LDB, 1); r.onupgradeneeded = () => r.result.createObjectStore('events', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const lput = async (rows) => { if (CLI || !rows.length) return; const d = await ldb(); await new Promise((ok, no) => { const tx = d.transaction('events', 'readwrite'); rows.forEach((r) => tx.objectStore('events').put(r)); tx.oncomplete = ok; tx.onerror = () => no(tx.error); }); d.close(); };
  const lall = async () => { const d = await ldb(); const out = await new Promise((ok, no) => { const qq = d.transaction('events').objectStore('events').getAll(); qq.onsuccess = () => ok(qq.result); qq.onerror = () => no(qq.error); }); d.close(); return out; };
  let syncing = false;
  const pendingOwn = () => events.filter((e) => e._local && e.owner === api.user()?.uid);
  async function syncOut() {
    if (syncing || !navigator.onLine || !api.user()) return;
    syncing = true;
    try {
      for (const e of pendingOwn().sort((a, b) => String(a.at).localeCompare(String(b.at)))) {
        const { _local, _err, ...wire } = e;
        try { await api.push(e.id, wire); delete e._local; delete e._err; await lput([e]); }
        catch (x) { e._err = String(x.message || x).slice(0, 160); await lput([e]); break; }
      }
    } finally { syncing = false; render(); }
  }
  async function push(kind, dia, data, extra = {}) {
    if (api.ensureFirma) await api.ensureFirma();
    const tk = api.firma?.() || '';
    const ev = { id: newId(), at: new Date().toISOString(), by: api.firmante?.() || who(), owner: api.user()?.uid, kind, dia: String(dia), data, ...extra, ...(tk ? { _firma: tk } : {}), _local: true };
    await lput([ev]);
    events.push(ev);
    void syncOut();
    return ev;
  }

  host.innerHTML = `<div class="nx" id="smRoot">
    <div class="pp-head"><div class="pp-title"><p class="pp-crumb">Procesos</p><h1>Sala Mecánica <span class="nx-live" id="nxLive"><i></i>En vivo</span></h1>
      <p class="pp-sub">Salida de cracker en vivo: por hora se mide cada cracker (gramos de cada categoría) y el % se calcula solo. Cada medición se ve en todos los equipos apenas se guarda.</p></div>
      <div class="pp-actions"><button type="button" class="secondary" id="smNewDia">+ Nuevo día</button><button type="button" class="secondary" id="smFoto">📷 Leer planilla</button><button type="button" class="primary" id="smNewMed">+ Medición</button><input type="file" accept="image/*" id="smPhoto" hidden></div>
    </div>
    <div class="nx-layout" id="nxLayout"><aside class="nx-procs" id="nxProcs" aria-label="Días"></aside><div id="nxView"></div></div>
    <dialog class="nx-dialog" id="nxDialog"><form method="dialog" id="nxDialogForm"></form></dialog>
  </div>`;

  function render() {
    const dias = smState(events);
    if (!sel && dias[0]) sel = dias[0].dia;
    const live = q('#nxLive');
    const pend = pendingOwn().length, offline = !navigator.onLine || !!err;
    live.classList.toggle('off', offline);
    live.classList.toggle('wait', !offline && pend > 0);
    live.innerHTML = offline ? `<i></i>Sin internet${pend ? ` · ${pend} por subir` : ' · trabajando en este equipo'}` : pend ? `<i></i>Subiendo ${pend}…` : `<i></i>En vivo${lastPull ? ' · ' + new Date(lastPull).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''}`;
    q('#nxProcs').innerHTML = (dias.length ? `<div class="nx-plh">Días <span>${dias.length}</span></div>` : '') + (dias.length ? dias.slice(0, 40).map((d) => {
      const hv = avg(d.mediciones.map((m) => m.p.halves));
      return `<button type="button" class="nx-proc${d.dia === sel ? ' on' : ''}" data-dia="${esc(d.dia)}">
        <b>${esc(dmy(d.fecha))}</b><em class="${hv === null ? 'na' : 'ok'}">${hv === null ? '—' : fmt(hv) + ' %'}</em>
        <span>${d.mediciones.length} medición${d.mediciones.length === 1 ? '' : 'es'}</span><u>Halves prom.</u></button>`;
    }).join('') : `<div class="nx-empty"><b>Aún no hay días.</b><span>Crea el día de hoy y registra la primera medición.</span></div>`);
    host.querySelectorAll('[data-dia]').forEach((b) => b.onclick = () => { sel = b.dataset.dia; render(); });
    const d = dias.find((x) => x.dia === sel);
    q('#nxView').innerHTML = d ? viewDia(d) : '';
    bindView(d);
    if (d) {
      const nuevos = d.mediciones.filter((m) => !knownM.has(m.id));
      events.forEach((e) => { if (e.kind === 'medicion') knownM.add(e.id); });
      if (!firstRender && nuevos.length) {
        let ultimo = null;
        nuevos.forEach((m) => { const tr = host.querySelector(`[data-rowid="${m.id}"]`); if (tr) { tr.classList.add('nx-justin'); ultimo = tr; setTimeout(() => tr.classList.remove('nx-justin'), 2600); } });
        ultimo?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
    firstRender = false;
  }

  const detail = (m) => `<div class="nx-detail"><div><h5>Gramos y % de la muestra</h5><table><thead><tr><th></th>${SM_CATS.map(([, , s]) => `<th>${s}</th>`).join('')}<th>Total</th></tr></thead>
    <tbody><tr><th>g</th>${CAT_KEYS.map((k) => `<td>${m.g[k] === null ? '' : fmt(m.g[k], m.g[k] % 1 ? 1 : 0)}</td>`).join('')}<td>${m.totalG === null ? '' : fmt(m.totalG, m.totalG % 1 ? 1 : 0)}</td></tr>
    <tr><th>%</th>${CAT_KEYS.map((k) => `<td>${m.p[k] === null ? '' : fmt(m.p[k])}</td>`).join('')}<td>${sumOf(m.p, CAT_KEYS) === null ? '' : fmt(sumOf(m.p, CAT_KEYS))}</td></tr></tbody></table></div>
    <p class="nx-muted">Registró ${esc(m.by || '—')}${m.editado ? ' · editado' : ''}</p></div>`;

  function viewDia(d) {
    const A = d.mediciones, W = api.canWrite();
    const proms = SM_CATS.map(([k, l]) => [l, avg(A.map((m) => m.p[k]))]);
    const hv = proms[0][1], last = A[A.length - 1];
    const porCracker = SM_CRACKERS.map((c) => [c, A.filter((m) => m.cracker === c).length]).filter(([, n]) => n);
    const CC = ['#2e7d32', '#8bc34a', '#f0a818', '#b4883a', '#8d682d'];
    const rows = A.map((m) => {
      const isOpen = open.has(m.id), tot = sumOf(m.p, CAT_KEYS);
      return `<tr data-rowid="${esc(m.id)}" class="${isOpen ? 'open' : ''}">
        <td>${events.find((e) => e.id === m.id)?._local ? '<span class="nx-pend" title="Guardado en este equipo; se sube al volver internet">●</span>' : ''}<button type="button" class="nx-tog" data-toggle="${esc(m.id)}" aria-expanded="${isOpen}" title="Ver gramos y %">${isOpen ? '▾' : '▸'}</button><b>${esc(m.hora || '—')}</b></td>
        <td class="c"><span class="sm-cr">C${esc(m.cracker || '—')}</span></td>
        ${CAT_KEYS.map((k) => `<td class="n">${m.p[k] === null ? '—' : fmt(m.p[k])}</td>`).join('')}
        <td class="n hv">${m.totalG === null ? '—' : fmt(m.totalG, m.totalG % 1 ? 1 : 0)} g</td>
        <td class="nx-acts">${W ? `<button type="button" class="nx-ic" data-edit="${esc(m.id)}" title="Editar medición">✎</button><button type="button" class="nx-ic x" data-anular="${esc(m.id)}" title="Anular medición">✕</button>` : ''}</td></tr>
        ${isOpen ? `<tr class="nx-drow"><td colspan="12">${detail(m)}</td></tr>` : ''}`;
    }).join('');
    const sumP = proms.reduce((s, [, v]) => s + (v || 0), 0) || 1;
    return `<section class="nx-head">
      <div class="nx-id"><small>Día</small><b>${esc(dmy(d.fecha))}</b><button type="button" class="nx-btn nx-wa" id="nxShare">🟢 Compartir por WhatsApp</button></div>
      <dl class="nx-meta">${[['Mediciones', A.length], ['Crackers', porCracker.map(([c, n]) => `C${c}: ${n}`).join('  ·  ') || '—'], ['Operador', d.operador || ''], ['Turno', d.turno || '']].map(([l, v]) => `<div><dt>${l}</dt><dd>${esc(v || '—')}</dd></div>`).join('')}</dl>
    </section>
    <section class="nx-kpis pp-kpis">
      ${SM_CATS.map(([k, l], i) => `<div class="nx-k${i === 0 ? ' main' : ''}"><small>${esc(l)} (prom.)</small><b>${proms[i][1] === null ? '—' : fmt(proms[i][1])}<i>%</i></b></div>`).join('')}
      <div class="nx-k"><small>Mediciones</small><b>${A.length}</b><span>${porCracker.map(([c, n]) => `C${c}: ${n}`).join(' · ')}</span></div>
    </section>
    <div class="nx-grid"><section class="nx-card nx-span3"><h3>Distribución promedio del día <small>% de cada categoría</small></h3>
      ${proms.some(([, v]) => v !== null) ? `<div class="nx-stack">${proms.filter(([, v]) => v).map(([l, v], i) => `<i style="width:${(v / sumP * 100).toFixed(1)}%;background:${CC[i % CC.length]}" title="${esc(l)} ${fmt(v)} %"></i>`).join('')}</div>
        <ul class="nx-leg">${proms.filter(([, v]) => v).map(([l, v], i) => `<li><i style="background:${CC[i % CC.length]}"></i>${esc(l)}<b>${fmt(v)} %</b></li>`).join('')}</ul>` : '<p class="nx-muted">Sin mediciones todavía.</p>'}</section></div>
    <section class="nx-card"><div class="nx-cardhead"><h3>Mediciones <small>${A.length} · valores en %</small></h3>
      ${W ? '<div class="nx-row"><button type="button" class="nx-btn nx-dark" id="nxAddM">+ Medición</button></div>' : ''}</div>
      <div class="nx-tablewrap"><table class="nx-table"><thead><tr><th>Hora</th><th class="c">Cracker</th>${SM_CATS.map(([, , s]) => `<th class="n">${s} %</th>`).join('')}<th class="n hv">Total</th><th></th></tr></thead>
      <tbody>${rows || `<tr><td colspan="12" class="nx-muted">Sin mediciones. Usa «+ Medición».</td></tr>`}</tbody></table></div>
      <div class="nx-mlist">${A.slice().reverse().map((m) => { const pend = events.find((e) => e.id === m.id)?._local, isOpen = open.has(m.id);
        return `<article class="nx-mcard"><header><b>${esc(m.hora || '—')}</b><span class="sm-cr">Cracker ${esc(m.cracker || '—')}</span>${pend ? '<span class="nx-pend">● por subir</span>' : ''}</header>
          <div class="nx-mgrid">${SM_CATS.slice(0, 4).map(([k, l]) => `<div><small>${esc(l)}</small><b>${m.p[k] === null ? '—' : fmt(m.p[k]) + '<i>%</i>'}</b></div>`).join('')}</div>
          ${isOpen ? detail(m) : ''}
          <footer><button type="button" class="nx-btn" data-toggle="${esc(m.id)}">${isOpen ? 'Ocultar detalle' : 'Ver detalle'}</button>${W ? `<button type="button" class="nx-ic" data-edit="${esc(m.id)}" title="Editar">✎</button><button type="button" class="nx-ic x" data-anular="${esc(m.id)}" title="Anular">✕</button>` : ''}</footer></article>`; }).join('') || '<p class="nx-muted">Sin mediciones todavía.</p>'}</div></section>
    ${historyCard(d)}
    ${d.observaciones ? `<section class="nx-card nx-obs"><h3>Observaciones</h3><p>${esc(d.observaciones)}</p></section>` : ''}`;
  }

  /** BRC 3.3 · Historial de correcciones y anulaciones del día. */
  function historyCard(d) {
    const byId = new Map(events.map((e) => [e.id, e]));
    const rows = events.filter((e) => String(e.dia) === d.dia && e.reemplaza).sort((a, b) => String(b.at).localeCompare(String(a.at))).map((e) => {
      const old = byId.get(e.reemplaza), when = new Date(e.at).toLocaleString('es-CL', { timeZone: 'America/Santiago', dateStyle: 'short', timeStyle: 'short' });
      const what = e.kind === 'anulacion' ? `Anuló medición${old?.data?.hora ? ' de las ' + esc(hhmm(old.data.hora)) : ''}` : `Corrigió medición${e.data?.hora ? ' de las ' + esc(hhmm(e.data.hora)) : ''}`;
      const motivo = e.kind === 'anulacion' ? e.data?.motivo : e.motivo;
      return `<li><time>${esc(when)}</time><b>${what}</b><span>${esc(e.firmadoPor ? e.firmadoPor + ' ✍' : e.by || '—')}</span><em>${motivo ? 'Motivo: ' + esc(motivo) : 'Sin motivo registrado'}</em></li>`;
    });
    if (!rows.length) return '';
    return `<section class="nx-card nx-hist"><h3>Historial de cambios <small>${rows.length} · BRC 3.3: la versión anterior se conserva</small></h3><ol>${rows.join('')}</ol></section>`;
  }

  function bindView(d) {
    if (!d) return;
    q('#nxAddM') && (q('#nxAddM').onclick = () => openMedicion(d));
    q('#nxShare') && (q('#nxShare').onclick = () => compartirImg(d));
    host.querySelectorAll('[data-toggle]').forEach((b) => b.onclick = () => { const id = b.dataset.toggle; open.has(id) ? open.delete(id) : open.add(id); render(); });
    host.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => openMedicion(d, d.mediciones.find((m) => m.id === b.dataset.edit)));
    host.querySelectorAll('[data-anular]').forEach((b) => b.onclick = async () => {
      const motivo = prompt('Motivo de la anulación (queda registrado):');
      if (!motivo) return;
      try { await push('anulacion', d.dia, { motivo }, { reemplaza: b.dataset.anular }); render(); } catch (e) { alert(e.message || e); }
    });
  }

  /** Compartir por WhatsApp una imagen con los datos del día y la foto de portada. Nada se envía solo. */
  async function compartirImg(d) {
    const base = 'Sala Mecanica ' + dmy(d.fecha).replace(/[^0-9-]/g, '');
    const A = d.mediciones;
    const txt = `*Sala Mecánica · salida de cracker*\n${dmy(d.fecha)} · ${A.length} medición(es)\n` + SM_CATS.map(([k, l]) => `${l} ${fmt(avg(A.map((m) => m.p[k])))} %`).join(' · ') + `\n— Signum · Calidad`;
    const toUrl = async (u) => { try { const b = await (await fetch(u)).blob(); return await new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(b); }); } catch { return null; } };
    let png = null, foto = null;
    form().innerHTML = `<h3>Compartir por WhatsApp</h3><p class="nx-muted">Se abre el menú de compartir del teléfono: eliges WhatsApp, el chat y confirmas. No se envía nada solo.</p>
      <div class="sm-imgprev" id="smPrev"><i>Armando la imagen…</i></div>
      <div class="nx-dfoot"><label class="nx-btn" style="cursor:pointer">📷 Usar otra foto<input type="file" accept="image/*" id="smOwnFoto" hidden></label><button type="button" class="nx-btn" id="smDl">Descargar</button><button type="button" class="nx-btn" id="smCancel">Cerrar</button><button type="button" class="nx-btn nx-primary" id="smWa" disabled>WhatsApp + imagen</button></div>`;
    form().onsubmit = (e) => e.preventDefault();
    if (!dlg().open) dlg().showModal();
    const prev = q('#smPrev');
    const build = async () => {
      q('#smWa').disabled = true; prev.innerHTML = '<i>Armando la imagen…</i>';
      const [logo, fotoDef] = await Promise.all([toUrl('assets/globalfood-logo.svg'), foto ? Promise.resolve(foto) : toUrl('assets/salamecanica/nuez-volando.jpg')]);
      const { svg, w, h } = smCardSvg(d, { foto: foto || fotoDef, logo });
      const img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('No se pudo dibujar la imagen.')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0);
      png = await new Promise((ok) => c.toBlob(ok, 'image/png'));
      prev.innerHTML = ''; const im = new Image(); im.src = URL.createObjectURL(png); im.alt = 'Vista previa'; prev.appendChild(im); q('#smWa').disabled = false;
    };
    build().catch((e) => { prev.innerHTML = `<b class="bad">${esc(e.message || e)}</b>`; });
    q('#smCancel').onclick = () => dlg().close();
    q('#smDl').onclick = () => { if (!png) return; const a = document.createElement('a'); a.href = URL.createObjectURL(png); a.download = base + '.png'; a.click(); };
    q('#smOwnFoto').onchange = (e) => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => { foto = r.result; build(); }; r.readAsDataURL(f); };
    q('#smWa').onclick = async () => {
      if (!png) return;
      const file = new File([png], base + '.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: txt }); return; } catch (er) { if (er?.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(png); a.download = base + '.png'; a.click();
      window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener');
    };
  }

  /* ── Diálogos ── */
  const dlg = () => q('#nxDialog'), form = () => q('#nxDialogForm');
  function openDialog(html, onSave, okText = 'Guardar') {
    form().innerHTML = html + `<div class="nx-dfoot"><span class="nx-err" id="nxDErr"></span><button value="cancel" class="nx-btn" formnovalidate>Cancelar</button><button value="ok" class="nx-btn nx-primary" id="nxDOk">${okText}</button></div>`;
    form().onsubmit = async (ev) => {
      if (ev.submitter?.value !== 'ok') return;
      ev.preventDefault();
      const okBtn = q('#nxDOk'); okBtn.disabled = true;
      try { await onSave(new FormData(form())); dlg().close(); render(); } catch (e) { q('#nxDErr').textContent = e.message || String(e); } finally { okBtn.disabled = false; }
    };
    if (!dlg().open) dlg().showModal();
    autoPct(form());
  }
  // El % se calcula solo con los gramos (gramos ÷ total). Un % escrito a mano no se pisa.
  function autoPct(root) {
    const gs = [...root.querySelectorAll('[data-g]')], tIn = root.querySelector('[data-t]'), out = root.querySelector('[data-ps]');
    if (!gs.length) return;
    const f1 = (n) => n.toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const recalc = () => {
      const sum = gs.reduce((a, i) => a + (smNum(i.value) || 0), 0);
      const total = smNum(tIn?.value) || sum;
      if (tIn) tIn.placeholder = sum ? fmt(sum, sum % 1 ? 1 : 0) : '';
      let ps = 0, any = false;
      for (const gi of gs) {
        const pi = root.querySelector(`[data-p][data-k="${gi.dataset.k}"]`); if (!pi) continue;
        const gv = smNum(gi.value);
        if (pi.dataset.manual !== '1') { pi.value = gv !== null && total ? f1(Math.round(gv / total * 1000) / 10) : ''; pi.classList.toggle('auto', !!pi.value); }
        const pv = smNum(pi.value); if (pv !== null) { ps += pv; any = true; }
      }
      if (out) out.textContent = any ? f1(ps) + ' %' : '';
    };
    root.querySelectorAll('[data-p]').forEach((pi) => pi.addEventListener('input', () => { pi.dataset.manual = pi.value.trim() ? '1' : '0'; pi.classList.remove('auto'); recalc(); }));
    gs.forEach((i) => i.addEventListener('input', recalc));
    tIn && tIn.addEventListener('input', recalc);
    recalc();
  }
  const inp = (n, l, v = '', a = '') => `<label>${l}<input name="${n}" value="${esc(v ?? '')}" ${a}></label>`;
  const val = (v) => v === null || v === undefined ? '' : String(v);

  function diaFields(d = {}) {
    return `<div class="nx-dgrid">${inp('fecha', 'Fecha', d.fecha || today(), 'type="date" required')}${inp('turno', 'Turno', d.turno)}${inp('operador', 'Operador', d.operador)}</div>
      <label class="nx-full">Observaciones<textarea name="observaciones" rows="2">${esc(d.observaciones || '')}</textarea></label>`;
  }
  const DIA_KEYS = ['fecha', 'turno', 'operador', 'observaciones'];
  const diaData = (fd) => { const o = {}; for (const k of DIA_KEYS) { const v = String(fd.get(k) ?? '').trim(); if (v) o[k] = v; } return o; };
  function openDia(d) {
    openDialog(`<h2>${d ? 'Editar datos del día' : 'Nuevo día · Sala Mecánica'}</h2>${diaFields(d || { fecha: today() })}`, async (fd) => {
      const k = String(fd.get('fecha') || '').trim(); if (!k) throw new Error('Indica la fecha.');
      await push('dia', k, diaData(fd)); sel = k;
    });
  }
  function medicionBlock(m = {}) {
    const g = m.g || {}, pc = m.p || {};
    return `<div class="nx-dgrid">${inp('hora', 'Hora', hhmm(m.hora), 'placeholder="HH:MM"')}
      <label>Cracker<select name="cracker" required>${['', ...SM_CRACKERS].map((c) => `<option value="${c}" ${String(m.cracker || '') === c ? 'selected' : ''}>${c ? 'Cracker ' + c : '— elige'}</option>`).join('')}</select></label></div>
      <div class="nx-gwrap"><h5>Gramos por categoría</h5><div class="nx-tablewrap"><table class="nx-dtable"><thead><tr><th></th>${SM_CATS.map(([, , s]) => `<th>${s}</th>`).join('')}<th>Total</th></tr></thead><tbody>
        <tr><th>g</th>${SM_CATS.map(([k, l]) => `<td><input name="g_${k}" data-g data-k="${k}" value="${esc(val(g[k]))}" inputmode="decimal" aria-label="${esc(l)}"></td>`).join('')}<td><input name="totalG" data-t value="${esc(val(m.totalG))}" inputmode="decimal" aria-label="Total gramos"></td></tr>
        <tr class="nx-prow"><th>%</th>${SM_CATS.map(([k, l]) => `<td><input name="p_${k}" data-p data-k="${k}" value="${esc(val(pc[k]))}" inputmode="decimal" aria-label="${esc(l)} porcentaje"></td>`).join('')}<td><output data-ps></output></td></tr></tbody></table></div></div>`;
  }
  function blockData(fd) {
    const d = { g: {}, p: {} };
    for (const k of BASE_FIELDS) { const v = String(fd.get(k) ?? '').trim(); if (v) d[k] = v; }
    if (d.hora) d.hora = hhmm(d.hora);
    for (const k of CAT_KEYS) { const g = String(fd.get('g_' + k) ?? '').trim(), pc = String(fd.get('p_' + k) ?? '').trim(); if (g) d.g[k] = g; if (pc) d.p[k] = pc; }
    return d;
  }
  function openMedicion(d, edit) {
    const prev = d.mediciones.at(-1);
    const base = edit ? edit.raw : { hora: nowHM(), cracker: prev?.cracker };
    openDialog(`<h2>${edit ? 'Editar medición de las ' + esc(edit.hora) : 'Nueva medición'} · ${esc(dmy(d.fecha))}</h2>${medicionBlock(base)}
      <p class="nx-muted">El % se calcula solo con los gramos (gramos ÷ total). ${edit ? 'La versión anterior queda en el historial.' : ''}</p>${edit ? `<div class="nx-dgrid">${inp('motivo', 'Motivo de la corrección (obligatorio, BRC)', '', 'required maxlength="500"')}</div>` : ''}`,
      async (fd) => {
        const data = blockData(fd);
        if (!data.hora) throw new Error('Indica la hora.');
        if (!data.cracker) throw new Error('Indica el cracker.');
        if (!Object.keys(data.g).length && !Object.keys(data.p).length) throw new Error('Ingresa al menos los gramos o el % de alguna categoría.');
        const motivo = String(fd.get('motivo') || '').trim();
        if (edit && motivo.length < 5) throw new Error('Escribe el motivo de la corrección (mínimo 5 letras).');
        await push('medicion', d.dia, data, edit ? { reemplaza: edit.id, motivo } : {});
      }, edit ? 'Guardar cambios' : 'Guardar');
  }

  /* ── Foto / OCR: lee la planilla SALIDA DE CRACKER y propone las mediciones ── */
  async function leerFoto(file) {
    const d = smState(events).find((x) => x.dia === sel) || null;
    const fecha = d?.fecha || today();
    openDialog('<h2>Leyendo la planilla con Gemini…</h2><p class="nx-muted" id="smOcrSt">Un momento, estoy leyendo la foto.</p>', async () => {}, 'Guardar');
    q('#nxDOk').disabled = true;
    try {
      const rows = await smOcr(file, { getApp: api.getApp, onStatus: (t) => { const s = q('#smOcrSt'); if (s) s.textContent = t; } });
      if (!rows.length) throw new Error('No se detectaron filas en la planilla.');
      const diaKey = d?.dia || fecha;
      form().innerHTML = `<h2>Mediciones leídas · ${esc(dmy(fecha))}</h2><p class="nx-muted">Revisa y corrige antes de guardar. Se agregan al día ${esc(dmy(fecha))}.</p>
        <div class="nx-tablewrap"><table class="nx-dtable sm-ocr"><thead><tr><th>Hora</th><th>Cracker</th>${SM_CATS.map(([, , s]) => `<th>${s} g</th>`).join('')}</tr></thead>
        <tbody>${rows.map((r, i) => `<tr><td><input name="h_${i}" value="${esc(hhmm(r.hora))}" placeholder="HH:MM" style="width:5rem"></td>
          <td><select name="c_${i}">${['', ...SM_CRACKERS].map((c) => `<option value="${c}" ${String(r.cracker || '') === c ? 'selected' : ''}>${c || '—'}</option>`).join('')}</select></td>
          ${CAT_KEYS.map((k) => `<td><input name="g_${i}_${k}" value="${esc(val(r[k]))}" inputmode="decimal" style="width:4.5rem"></td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <div class="nx-dfoot"><span class="nx-err" id="nxDErr"></span><button value="cancel" class="nx-btn" formnovalidate>Cancelar</button><button value="ok" class="nx-btn nx-primary" id="nxDOk">Guardar ${rows.length} medición(es)</button></div>`;
      form().onsubmit = async (ev) => {
        if (ev.submitter?.value !== 'ok') return; ev.preventDefault();
        const okBtn = q('#nxDOk'); okBtn.disabled = true;
        try {
          if (!smState(events).some((x) => x.dia === diaKey)) await push('dia', diaKey, { fecha });
          let n = 0;
          for (let i = 0; i < rows.length; i++) {
            const hora = hhmm(String(new FormData(form()).get('h_' + i) || '').trim());
            const cracker = String(new FormData(form()).get('c_' + i) || '').trim();
            const g = {};
            for (const k of CAT_KEYS) { const v = String(new FormData(form()).get(`g_${i}_${k}`) || '').trim(); if (v) g[k] = v; }
            if (!hora || !cracker || !Object.keys(g).length) continue;
            await push('medicion', diaKey, { hora, cracker, g }); n++;
          }
          sel = diaKey; dlg().close(); render();
          if (!n) alert('No se guardó ninguna fila: faltó hora, cracker o gramos.');
        } catch (e) { q('#nxDErr').textContent = e.message || String(e); okBtn.disabled = false; }
      };
    } catch (e) {
      form().innerHTML = `<h2>No se pudo leer la planilla</h2><p>${esc(e.message || e)}</p><p class="nx-muted">Prueba con una foto más nítida y de frente, o ingresa las mediciones a mano.</p><div class="nx-dfoot"><button value="cancel" class="nx-btn">Cerrar</button></div>`;
    }
  }

  const btn = (id, fn) => q('#' + id) && (q('#' + id).onclick = fn);
  btn('smNewDia', () => { if (!api.canWrite()) return alert('Tu perfil es de consulta.'); openDia(null); });
  btn('smNewMed', () => { if (!api.canWrite()) return alert('Tu perfil es de consulta.'); const d = smState(events).find((x) => x.dia === sel) || smState(events)[0]; if (!d) return openDia(null); openMedicion(d); });
  btn('smFoto', () => { if (!api.canWrite()) return alert('Tu perfil es de consulta.'); if (!api.getApp) return alert('La lectura por foto no está disponible en esta versión.'); q('#smPhoto').click(); });
  q('#smPhoto') && (q('#smPhoto').onchange = (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) leerFoto(f); });

  /* ── En vivo ── */
  let loaded = false;
  async function loadLocal() {
    if (loaded) return; loaded = true;
    try { const rows = await lall(); const m = new Map(events.map((e) => [e.id, e])); for (const r of rows) if (!m.has(r.id)) m.set(r.id, r); events = [...m.values()]; } catch (e) { console.warn('SM local', e); }
  }
  async function pull() {
    if (busy || !api.user()) return;
    busy = true;
    try {
      await loadLocal();
      if (!navigator.onLine) { err = 'offline'; return; }
      await syncOut();
      const rows = await api.pull();
      const local = new Map(events.map((e) => [e.id, e]));
      const fresh = [];
      for (const r of rows) { const cur = local.get(r.id); if (!cur || cur._local) { local.set(r.id, r); fresh.push(r); } }
      events = [...local.values()];
      void lput(fresh);
      lastPull = Date.now(); err = '';
    } catch (e) { err = e.message || String(e); }
    finally { busy = false; if (host.closest('.view')?.classList.contains('active-view') && !dlg().open) render(); }
  }
  window.addEventListener('online', () => { err = ''; void pull(); });
  window.addEventListener('offline', () => { err = 'offline'; if (!dlg().open) render(); });
  setInterval(() => { if (pendingOwn().length) void syncOut(); if (host.closest('.view')?.classList.contains('active-view')) void pull(); }, 4000);
  function summary() {
    const hoy = today(), dayOf = (iso) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'America/Santiago' });
    let n = 0; for (const d of smState(events)) for (const m of d.mediciones) if (dayOf(m.at) === hoy) n++;
    return { n, pendientes: pendingOwn().length };
  }
  void loadLocal().then(render);
  return { refresh: () => { void loadLocal().then(render); void pull(); render(); }, summary, sync: () => pull() };
}

/* ── OCR de la planilla SALIDA DE CRACKER (reintenta si Gemini da error temporal) ── */
const OCR_MODELS = ['gemini-flash-latest', 'gemini-3-flash-preview', 'gemini-2.5-flash', 'gemini-flash-lite-latest'];
const SM_OCR_PROMPT = `Eres digitador de control de calidad. La imagen es la planilla «SALIDA DE CRACKER» de una planta de nuez, llenada a mano. Puede venir girada.
Cada bloque es una HORA; dentro hay 3 filas, una por CRACKER (1, 2 y 3). Para cada cracker se anotan GRAMOS de cada categoría: Halves, Pieces, Cáscara+Pepa, Bombones, Cáscara (y a veces el Total). También hay una fila de % que puedes IGNORAR (se recalcula).
Devuelve SOLO un JSON: {"filas":[{"hora":"HH:MM","cracker":"1","halves":"","pieces":"","cascaraPepa":"","bombones":"","cascara":""}, ...]} con los GRAMOS (no el %). Solo lo que esté escrito; no inventes ni calcules. Números con coma decimal. Omite filas totalmente vacías.`;

export async function smOcr(file, { getApp, onStatus = () => {} } = {}) {
  const toPart = async (f) => { const b = await f.arrayBuffer(); let s = ''; const u = new Uint8Array(b); for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return { inlineData: { mimeType: f.type || 'image/jpeg', data: btoa(s) } }; };
  const [{ getAI, getGenerativeModel, GoogleAIBackend }, part] = await Promise.all([import('https://www.gstatic.com/firebasejs/12.19.0/firebase-ai.js'), toPart(file)]);
  const ai = getAI(getApp(), { backend: new GoogleAIBackend() });
  const esTransitorio = (m) => /error fetching|failed to fetch|load failed|network|fetch|tardó|lento|high demand|overloaded|unavailable|internal|resource.?exhausted|rate.?limit|\b429\b|\b50[0234]\b|timeout|deadline/i.test(String(m));
  const norm = (o) => (Array.isArray(o?.filas) ? o.filas : Array.isArray(o) ? o : []).map((r) => ({ hora: r.hora || '', cracker: String(r.cracker ?? '').replace(/[^\d]/g, '').slice(-1), halves: r.halves ?? '', pieces: r.pieces ?? '', cascaraPepa: r.cascaraPepa ?? r['cascara+pepa'] ?? '', bombones: r.bombones ?? '', cascara: r.cascara ?? '' })).filter((r) => r.hora || r.cracker || CAT_KEYS.some((k) => String(r[k] ?? '').trim()));
  let tried = [];
  for (let pasada = 0; pasada < 3; pasada++) {
    if (pasada > 0) { onStatus(`Gemini no respondió; reintentando (intento ${pasada + 1} de 3)…`); await new Promise((r) => setTimeout(r, [0, 2500, 5000][pasada])); }
    tried = []; let algunoTransitorio = false;
    for (const [i, model] of OCR_MODELS.entries()) {
      try {
        onStatus(i ? `Gemini ocupado, probando otro modelo (${i + 1} de ${OCR_MODELS.length})…` : (pasada ? 'Reintentando leer la planilla…' : 'Leyendo la planilla con Gemini…'));
        const m = getGenerativeModel(ai, { model, generationConfig: { temperature: 0, responseMimeType: 'application/json', maxOutputTokens: 16384 } });
        const r = await Promise.race([m.generateContent([SM_OCR_PROMPT, part]), new Promise((_, j) => setTimeout(() => j(new Error('tardó más de 60 s')), 60000))]);
        return norm(JSON.parse(r.response.text().replace(/^```(json)?|```$/g, '').trim()));
      } catch (e) { const msg = String(e.message || e); if (esTransitorio(msg)) algunoTransitorio = true; tried.push(`${model}: ${/error fetching|failed to fetch|50[03]|overloaded/i.test(msg) ? 'ocupado o sin conexión' : msg.slice(0, 60)}`); }
    }
    if (!algunoTransitorio) break;
  }
  throw new Error('Gemini no pudo leer la planilla ahora (' + tried.join(' · ') + '). Intenta de nuevo en unos minutos o ingresa a mano.');
}

/** Tarjeta (imagen) premium para compartir por WhatsApp: foto de fondo + datos del día. */
export function smCardSvg(d, { foto = null, logo = null } = {}) {
  const W = 1080, HB = 648, H = 1500, M = 60;
  const A = d.mediciones || [];
  const avgp = (k) => { const v = A.map((m) => m.p[k]).filter((x) => x != null && Number.isFinite(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const cats = SM_CATS.map(([k, l]) => [l, avgp(k) || 0]);
  const porC = SM_CRACKERS.map((c) => [c, A.filter((m) => m.cracker === c).length]).filter(([, n]) => n);
  const COL = ['#43a047', '#c0ca33', '#f0a818', '#dd7a1b', '#8d5a2b'];
  const f1 = (n) => n == null || !Number.isFinite(n) ? '—' : n.toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const sumc = cats.reduce((a, [, v]) => a + v, 0) || 1;
  const T = (x, y, t, s, o = {}) => `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${s}" font-weight="${o.w || 400}" fill="${o.fill || '#17191b'}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.ls ? ` letter-spacing="${o.ls}"` : ''}>${esc(t)}</text>`;
  const rr = (x, y, w, h, r, fill) => `<rect x="${x}" y="${y}" width="${Math.max(w, 0)}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const p = [];
  p.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
  p.push(`<defs>
    <linearGradient id="smov" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0a08" stop-opacity="${foto ? 0.1 : 0.35}"/><stop offset=".55" stop-color="#0b0a08" stop-opacity="${foto ? 0.3 : 0.55}"/><stop offset="1" stop-color="#0b0a08" stop-opacity="1"/></linearGradient>
    <radialGradient id="smfb" cx="36%" cy="34%" r="85%"><stop offset="0" stop-color="#4a3a22"/><stop offset=".5" stop-color="#241b12"/><stop offset="1" stop-color="#0d0b08"/></radialGradient></defs>`);
  p.push(`<rect width="${W}" height="${H}" fill="#121010"/>`);
  // Hero
  if (foto) p.push(`<image href="${foto}" x="0" y="0" width="${W}" height="${HB}" preserveAspectRatio="xMidYMid slice"/>`);
  else { p.push(`<rect width="${W}" height="${HB}" fill="url(#smfb)"/>`); for (const [cx, cy, r, op] of [[760, 150, 90, .5], [880, 300, 55, .35], [660, 360, 40, .3], [820, 470, 70, .4], [930, 180, 34, .25]]) p.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="#caa15a" opacity="${op}"/>`); }
  p.push(`<rect width="${W}" height="${HB}" fill="url(#smov)"/>`);
  p.push(`<rect x="0" y="0" width="${W}" height="7" fill="#f0a818"/>`);
  if (logo) p.push(`<image href="${logo}" x="${M}" y="44" height="48" width="300" preserveAspectRatio="xMinYMid meet"/>`);
  p.push(T(M, HB - 150, 'SALA MECÁNICA · SALIDA DE CRACKER', 27, { w: 800, fill: '#f0a818', ls: '4' }));
  p.push(T(M, HB - 78, 'Rendimiento del día', 72, { w: 800, fill: '#ffffff' }));
  p.push(T(M, HB - 30, dmy(d.fecha) + (d.turno ? '  ·  ' + d.turno : '') + (d.operador ? '  ·  ' + d.operador : ''), 30, { fill: '#e8ddc9' }));
  // Halves headline
  let y = HB + 108;
  p.push(T(M, y - 44, 'HALVES · MITADES ENTERAS (PROMEDIO)', 22, { w: 800, fill: '#9a9183', ls: '2' }));
  p.push(`<text x="${M}" y="${y + 56}" font-family="Arial, Helvetica, sans-serif" font-size="128" font-weight="800" fill="#ffffff">${f1(cats[0][1])}<tspan font-size="64" fill="#f0a818"> %</tspan></text>`);
  // Distribution bar
  y += 128;
  const barX = M, barW = W - 2 * M, barH = 54;
  p.push(rr(barX, y, barW, barH, 14, '#241f1a'));
  let cx = barX;
  cats.forEach(([, v], i) => { const w = v / sumc * barW; p.push(`<rect x="${cx.toFixed(1)}" y="${y}" width="${Math.max(w, 0).toFixed(1)}" height="${barH}" fill="${COL[i]}"${i === 0 ? ' rx="14"' : ''}/>`); cx += w; });
  p.push(rr(barX, y, barW, barH, 14, 'none'));
  // Legend 2 columns
  y += barH + 64;
  const colX = [M, W / 2 + 10];
  cats.forEach(([l, v], i) => { const x = colX[i % 2], ry = y + Math.floor(i / 2) * 76; p.push(`<circle cx="${x + 12}" cy="${ry - 10}" r="12" fill="${COL[i]}"/>`); p.push(T(x + 36, ry, l, 30, { w: 600, fill: '#efe9df' })); p.push(T(colX[i % 2] + (W / 2 - M - 20), ry, f1(v) + ' %', 32, { w: 800, fill: '#ffffff', anchor: 'end' })); });
  y += Math.ceil(cats.length / 2) * 76 + 26;
  p.push(`<line x1="${M}" x2="${W - M}" y1="${y}" y2="${y}" stroke="#2c2620" stroke-width="2"/>`);
  y += 56;
  p.push(T(M, y, `${A.length} medición(es) hoy`, 30, { w: 700, fill: '#efe9df' }));
  p.push(T(W - M, y, porC.map(([c, n]) => `Cracker ${c}: ${n}`).join('     '), 26, { anchor: 'end', fill: '#9a9183' }));
  // Footer
  p.push(`<rect x="0" y="${H - 76}" width="${W}" height="76" fill="#f0a818"/>`);
  p.push(T(M, H - 28, 'ACC GLOBAL FOOD · CONTROL DE CALIDAD', 24, { w: 800, fill: '#17191b', ls: '2' }));
  p.push(T(W - M, H - 28, 'Signum', 30, { w: 800, fill: '#17191b', anchor: 'end' }));
  p.push('</svg>');
  return { svg: p.join(''), w: W, h: H };
}
