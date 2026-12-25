import { compartirWhatsApp } from './compartir.js?v=20261225-s34';
import { turnoHtml, bindTurno } from './turno.js?v=20261225-s34';
// 24-12-2026 · Proceso NCC en vivo (inspección de nuez con cáscara, RG-CL-040).
// Cada inspección (fila de la planilla) se guarda como evento propio y aparece en todos los equipos sin recargar.
// Mismo motor que NSC: eventos solo se agregan; editar o anular crea un evento nuevo que referencia al anterior (BRC 3.3).
// Etapa 1: inspección en vivo + calibre + calidad externa + cumple/no cumple según norma NDS. Foto/Excel/descarte: etapas siguientes.

// Calibres de nuez con cáscara (distribución, gramos → %). «Calibre» = tamaño; buckets del RG-CL-040.
export const NCC_CAL = [
  ['c28', '< 28', '<28'], ['c28_30', '28–30', '28-30'], ['c30_32', '30–32', '30-32'],
  ['c32_34', '32–34', '32-34'], ['c34_36', '34–36', '34-36'], ['c36', '> 36', '>36']
];
// Calidad externa = defectos externos (gramos → %). Orden y nombres según RG-CL-040 / norma NDS.
export const NCC_DEF = [
  ['bajoCalibre', 'Bajo calibre', 'Bajo cal.'], ['cascoAbierto', 'Casco abierto', 'Casco ab.'], ['manchasLeves', 'Manchas leves', 'M. leves'],
  ['nuezTrizada', 'Nuez trizada', 'Trizada'], ['manchasGraves', 'Manchas graves', 'M. graves'], ['pelonAdherido', 'Pelón adherido', 'Pelón adh.']
];
export const NCC_GROUPS = [
  { id: 'cal', title: 'Calibre', tot: 'calTotalG', items: NCC_CAL, kind: 'dist' },
  { id: 'def', title: 'Calidad externa (defectos)', tot: 'defTotalG', items: NCC_DEF, kind: 'def' }
];
const ALL_KEYS = NCC_GROUPS.flatMap((g) => g.items.map(([k]) => k));
const BASE_FIELDS = ['hora', 'linea', 'calidad', 'humedad', 'condicion', ...NCC_GROUPS.map((g) => g.tot)];

// Norma de calidad NCC · Nueces del Sur (tolerancias de defectos externos, en %, por mercado).
// Ficha técnica NDS «NORMA NCC NDS 22.06 2023». Field run = sin restricción (se elimina solo pelón seco, hongo e impurezas).
export const NCC_TOL = {
  india:   { bajoCalibre: 8,  cascoAbierto: 6,  manchasLeves: 5,  nuezTrizada: 6,  manchasGraves: 1, pelonAdherido: 1, total: 10 },
  europa:  { bajoCalibre: 10, cascoAbierto: 10, manchasLeves: 9,  nuezTrizada: 8,  manchasGraves: 7, pelonAdherido: 5, total: 10 },
  turquia: { bajoCalibre: 10, cascoAbierto: 12, manchasLeves: 12, nuezTrizada: 10, manchasGraves: 8, pelonAdherido: 5, total: 15 },
  fieldrun: null
};
export const NCC_MERCADOS = [['', '—'], ['india', 'Cat. I · India'], ['europa', 'Cat. I · Europa'], ['turquia', 'Cat. II · Turquía / M. Oriente'], ['fieldrun', 'Field run (sin restricción)']];
const mercadoLabel = (m) => (NCC_MERCADOS.find(([v]) => v === m) || [, m])[1] || '—';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const nccNum = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const t = String(v ?? '').trim().replace(/\s/g, '').replace('%', '');
  if (!t || t === '-' || /^n\/?a$/i.test(t)) return null;
  const n = /^\d{1,3}(\.\d{3})+$/.test(t) ? Number(t.replace(/\./g, '')) : Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};
const fmt = (n, d = 1) => n === null || n === undefined || !Number.isFinite(n) ? '—' : n.toLocaleString('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d });
const procKey = (v) => String(v ?? '').replace(/[^\dA-Za-z-]/g, '');
const hhmm = (v) => { const m = String(v ?? '').trim().match(/^(\d{1,2})[:.,h ]?(\d{2})$/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : String(v ?? '').trim(); };
const avg = (xs) => { const v = xs.filter((x) => x !== null && x !== undefined && Number.isFinite(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const sumOf = (o, items) => { let s = 0, any = false; for (const [k] of items) if (o[k] !== null && o[k] !== undefined) { s += o[k]; any = true; } return any ? s : null; };

/** Normaliza una inspección: números, % por grupo calculados desde gramos (si la ficha no los trae). */
export function nccAnalysis(a) {
  const g = {}, p = {}, tot = {};
  for (const grp of NCC_GROUPS) {
    for (const [k] of grp.items) { g[k] = nccNum(a.g?.[k]); p[k] = nccNum(a.p?.[k]); }
    const total = nccNum(a[grp.tot]) || sumOf(g, grp.items) || null;
    tot[grp.tot] = total;
    if (total) for (const [k] of grp.items) if (p[k] === null && g[k] !== null) p[k] = Math.round(g[k] / total * 1000) / 10;
  }
  return { ...a, ...tot, hora: hhmm(a.hora), g, p, humedad: nccNum(a.humedad), condicion: String(a.condicion || '').trim().toUpperCase().slice(0, 1) };
}
export const nccDefTotal = (a) => sumOf(a.p, NCC_DEF);
// Calibre principal (bucket con mayor %).
export const nccCalTop = (a) => NCC_CAL.map(([k, l]) => [l, a.p[k]]).filter(([, v]) => v).sort((x, y) => y[1] - x[1])[0];

/** Evalúa una inspección contra la norma NDS del mercado. Devuelve {estado:'cumple'|'no'|'fieldrun'|'sin', fallas:[]}. */
export function nccCumple(a, mercado) {
  if (mercado === 'fieldrun') return { estado: 'fieldrun', fallas: [] };
  const tol = NCC_TOL[mercado];
  if (!tol) return { estado: 'sin', fallas: [] };
  const fallas = [];
  for (const [k, l] of NCC_DEF) { const v = a.p[k]; if (v !== null && v > tol[k] + 1e-9) fallas.push(`${l} ${fmt(v)} % (máx ${fmt(tol[k], 0)} %)`); }
  const dt = nccDefTotal(a);
  if (dt !== null && dt > tol.total + 1e-9) fallas.push(`Total defectos ${fmt(dt)} % (máx ${fmt(tol.total, 0)} %)`);
  return { estado: fallas.length ? 'no' : 'cumple', fallas };
}

/** Estado vigente: aplica anulaciones y reemplazos (ediciones) sobre la lista de eventos. */
export function nccState(events) {
  const dead = new Set(events.map((e) => e.reemplaza).filter(Boolean));
  const live = events.filter((e) => !dead.has(e.id) && e.kind !== 'anulacion');
  const procs = new Map();
  for (const e of live.filter((x) => x.kind === 'proceso').sort((a, b) => String(a.at).localeCompare(String(b.at)))) {
    const k = procKey(e.proceso);
    const prev = procs.get(k) || {};
    procs.set(k, { ...prev, ...e.data, proceso: k, headId: e.id, headIds: [...(prev.headIds || []), e.id], at: e.at });
  }
  for (const e of live) {
    const k = procKey(e.proceso);
    if (!k) continue;
    if (!procs.has(k)) procs.set(k, { proceso: k, at: e.at });
    const p = procs.get(k);
    p.analisis ||= [];
    if (e.kind === 'analisis') p.analisis.push({ ...nccAnalysis(e.data), raw: e.data, id: e.id, at: e.at, by: e.firmadoPor ? e.firmadoPor + ' ✍' : e.by, editado: !!e.reemplaza });
    if (String(e.at) > String(p.last || '')) p.last = e.at;
  }
  for (const p of procs.values()) {
    p.analisis ||= [];
    const order = (a, b) => String(a.fecha || '').localeCompare(String(b.fecha || '')) || String(a.hora).localeCompare(String(b.hora)) || String(a.at).localeCompare(String(b.at));
    p.analisis.sort(order);
  }
  return [...procs.values()].sort((a, b) => String(b.last || b.at).localeCompare(String(a.last || a.at)));
}

/* ───────────────────────── Interfaz ───────────────────────── */
export function mountNcc(host, api) {
  let events = [], sel = '', lastPull = 0, busy = false, err = '', knownAnalisis = new Set(), firstRender = true;
  const CLI = api.cliente === true;
  const open = new Set();
  const q = (s) => host.querySelector(s);
  const who = () => api.user()?.displayName || api.user()?.email || '';
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '_' + Math.random().toString(36).slice(2));
  const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Santiago' });
  const nowHM = () => new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Santiago' });
  /* ── Sin internet: cada evento se guarda primero en este equipo (IndexedDB) y se sube cuando hay conexión ── */
  const LDB = 'acc-ncc-v1';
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
  async function push(kind, proceso, data, extra = {}) {
    if (api.ensureFirma) await api.ensureFirma();
    const tk = api.firma?.() || '';
    const ev = { id: newId(), at: new Date().toISOString(), by: api.firmante?.() || who(), owner: api.user()?.uid, kind, proceso: procKey(proceso), data, ...extra, ...(tk ? { _firma: tk } : {}), _local: true };
    await lput([ev]);
    events.push(ev);
    void syncOut();
    return ev;
  }
  const fmtProc = (k) => /^\d{4,}$/.test(k) ? Number(k).toLocaleString('es-CL') : k;
  const dmy = (d) => { const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : String(d || ''); };
  const estadoBadge = (st) => st.estado === 'cumple' ? '<span class="nx-ok">Cumple norma NDS</span>' : st.estado === 'no' ? '<span class="nx-bad">No cumple</span>' : st.estado === 'fieldrun' ? '<span class="nx-ok">Field run · sin restricción</span>' : '';

  host.innerHTML = `<div class="nx" id="nccRoot">
    <div class="pp-head"><div class="pp-title"><p class="pp-crumb">${CLI ? 'Informe de calidad' : 'Procesos'}</p><h1>Nuez con cáscara <span class="nx-live" id="nxLive"><i></i>En vivo</span></h1>
      <p class="pp-sub">${CLI ? 'Resultados de sus procesos, al día. Elija un proceso y descargue el informe.' : 'Inspección RG-CL-040 en vivo: cada fila se ve en todos los equipos apenas se guarda. Cumple/no cumple según la norma NDS.'}</p></div>
      <div class="pp-actions"${CLI ? ' hidden' : ''}><button type="button" class="secondary" id="nxNewProc">+ Nuevo proceso</button><button type="button" class="primary" id="nxNewAna">+ Inspección</button></div>
    </div>
    ${CLI ? '' : '<section id="nxTurno" aria-label="Turno de nuez con cáscara"></section>'}
    <nav class="nx-tabs" role="tablist" aria-label="Secciones"><button type="button" role="tab" data-mode="procesos" class="on" aria-selected="true">Procesos</button><button type="button" role="tab" data-mode="norma" aria-selected="false">Tolerancias NDS</button></nav>
    <div class="nx-layout" id="nxLayout"><aside class="nx-procs" id="nxProcs" aria-label="Procesos"></aside><div id="nxView"></div></div>
    <dialog class="nx-dialog" id="nxDialog"><form method="dialog" id="nxDialogForm"></form></dialog>
  </div>`;

  let mode = 'procesos';

  function render() {
    const procs = nccState(events);
    if (!sel && procs[0]) sel = procs[0].proceso;
    const live = q('#nxLive');
    const pend = pendingOwn().length, offline = !navigator.onLine || !!err;
    live.classList.toggle('off', offline);
    live.classList.toggle('wait', !offline && pend > 0);
    live.innerHTML = offline ? `<i></i>Sin internet${pend ? ` · ${pend} por subir` : ' · trabajando en este equipo'}` : pend ? `<i></i>Subiendo ${pend}…` : `<i></i>En vivo${lastPull ? ' · ' + new Date(lastPull).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''}`;
    q('#nxProcs').innerHTML = (procs.length ? `<div class="nx-plh">Procesos <span>${procs.length}</span></div>` : '') + (procs.length ? procs.slice(0, 30).map((p) => {
      const dt = avg(p.analisis.map(nccDefTotal)), tol = NCC_TOL[p.mercado];
      const bad = tol && dt !== null && dt > tol.total;
      return `<button type="button" class="nx-proc${p.proceso === sel ? ' on' : ''}" data-proc="${esc(p.proceso)}">
        <b>${esc(p.cliente || fmtProc(p.proceso))}</b><em class="${dt === null ? 'na' : bad ? 'bad' : 'ok'}">${dt === null ? '—' : fmt(dt) + ' %'}</em>
        <span>${esc(p.variedad || p.producto || '—')} · ${p.analisis.length} inspección${p.analisis.length === 1 ? '' : 'es'}</span><u>Proceso N° ${esc(fmtProc(p.proceso))}${p.fecha ? ' · ' + esc(dmy(p.fecha)) : ''}</u></button>`;
    }).join('') : `<div class="nx-empty"><b>Aún no hay procesos.</b><span>Crea un proceso nuevo y registra la primera inspección.</span></div>`);
    host.querySelectorAll('[data-proc]').forEach((b) => b.onclick = () => { sel = b.dataset.proc; render(); });
    const p = procs.find((x) => x.proceso === sel);
    host.querySelectorAll('[data-mode]').forEach((b) => { const on = b.dataset.mode === mode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    q('#nxProcs').hidden = mode === 'norma'; q('#nxLayout').classList.toggle('solo', mode === 'norma');
    if (!CLI) turno(p);
    if (mode === 'norma') { q('#nxView').innerHTML = viewNorma(p); bindNorma(); return; }
    q('#nxView').innerHTML = p ? viewProc(p) : CLI ? `<div class="nx-empty">${lastPull ? '<b>Aún no hay procesos para mostrar.</b><span>Aparecen aquí apenas Calidad registra un proceso del cliente.</span>' : '<b>Cargando procesos…</b><span>Trayendo los datos del servidor.</span>'}</div>` : '';
    bindView(p);
    // En vivo: resalta y baja a las inspecciones recién llegadas (no en la primera carga ni al cambiar de proceso a mano)
    if (p && mode !== 'norma') {
      const nuevos = p.analisis.filter((a) => !knownAnalisis.has(a.id));
      events.forEach((e) => { if (e.kind === 'analisis') knownAnalisis.add(e.id); });
      if (!firstRender && nuevos.length) {
        let ultimo = null;
        nuevos.forEach((a) => { const tr = host.querySelector(`[data-rowid="${a.id}"]`); if (tr) { tr.classList.add('nx-justin'); ultimo = tr; setTimeout(() => tr.classList.remove('nx-justin'), 2600); } });
        ultimo?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
    firstRender = false;
  }

  /* ── Turno: 1 Proceso del día → 2 Inspección → 3 Informe ── */
  let tuStep = '';
  function turno(p) {
    const box = q('#nxTurno'); if (!box) return;
    const hoy = p && p.fecha === today(), A = p?.analisis || [], last = A.at(-1);
    const lastSt = last ? nccCumple(last, p?.mercado) : null, lastBad = lastSt && (last.condicion === 'R' || lastSt.estado === 'no');
    const paso = tuStep || (!p || !hoy ? 'proc' : 'ana');
    const ahora = !p ? { t: 'Crea el proceso del día: productor, lote, variedad, cliente y mercado.' }
      : !hoy ? { t: `El proceso abierto es del ${dmy(p.fecha)}. Si hoy hay otro, créalo con «+ Nuevo proceso».` }
      : lastBad ? { t: `La inspección de las ${last.hora || '—'} quedó ${last.condicion === 'R' ? 'rechazada' : 'sobre la tolerancia NDS'}. Revisa y registra la siguiente.`, bad: true }
      : !A.length ? { t: 'Registra la primera inspección: calibre y calidad externa.' }
      : { t: `Última inspección a las ${last.hora || '—'}. Registra la siguiente cuando tomes la muestra.` };
    const W = api.canWrite();
    box.innerHTML = turnoHtml({ activo: paso, ahora, pasos: [
      { k: 'proc', label: 'Proceso del día', info: p ? `N° ${fmtProc(p.proceso)}${hoy ? ' · hoy' : ''}` : 'sin proceso', acciones: W ? [{ id: 'nuevo', label: '＋ Nuevo proceso', primary: true }] : [] },
      { k: 'ana', label: 'Inspección', info: `${A.length} registrada${A.length === 1 ? '' : 's'}`, bad: !!lastBad, acciones: W && p ? [{ id: 'ana', label: '＋ Inspección', primary: true }] : [] },
      { k: 'inf', label: 'Informe', info: A.length ? 'listo para compartir' : '—', acciones: p ? [{ id: 'pdf', label: '⬇ Informe PDF' }, { id: 'wa', label: '🟢 Compartir por WhatsApp', attrs: 'class="tu-btn tu-wa"' }] : [] }
    ] });
    bindTurno(box, { onStep: (k) => { tuStep = k; render(); }, acciones: {
      nuevo: () => q('#nxNewProc').click(), ana: () => p && openAnalysis(p), pdf: () => p && printReport(p), wa: () => q('#nxShare')?.click()
    } });
  }

  /* ── Tolerancias NDS (ficha técnica) ── */
  function viewNorma(p) {
    const cols = [['india', 'Cat. I · India'], ['europa', 'Cat. I · Europa'], ['turquia', 'Cat. II · Turquía']];
    const dt = p ? avg(p.analisis.map(nccDefTotal)) : null;
    return `<section class="nx-card nx-nview">
      <header class="nx-nhead"><div><p class="nx-eye2">Nuez con cáscara · <span class="nx-code">Norma NDS 22.06.2023</span></p><h2>Tolerancias de calidad externa</h2></div></header>
      <p class="nx-muted">Máximo permitido de cada defecto externo (en % sobre la muestra), por categoría/mercado. <b>Field run</b>: sin restricción; se elimina solo fruta con pelón seco, hongo activo e impurezas.</p>
      <div class="nx-tablewrap"><table class="nx-ntable"><thead><tr><th>Defecto externo</th>${cols.map(([, l]) => `<th class="c">${l}</th>`).join('')}</tr></thead>
        <tbody>${NCC_DEF.map(([k, l]) => `<tr><td><b>${esc(l)}</b></td>${cols.map(([m]) => `<td class="c">${fmt(NCC_TOL[m][k], 0)} %</td>`).join('')}</tr>`).join('')}
        <tr class="hit"><td><b>Total defectos externos</b></td>${cols.map(([m]) => `<td class="c"><b>${fmt(NCC_TOL[m].total, 0)} %</b></td>`).join('')}</tr></tbody></table></div>
      ${p ? `<div class="nx-client"><h3 class="nx-h3">Este proceso</h3>${p.mercado ? `<div class="nx-cmin"><small>Mercado · ${esc(mercadoLabel(p.mercado))}</small>${p.mercado === 'fieldrun' ? '<b>Field run · sin restricción</b>' : dt === null ? '<b>Sin inspecciones aún</b>' : `<b class="${dt > NCC_TOL[p.mercado].total ? 'bad' : 'ok'}">Total defectos ${fmt(dt)} %</b><span class="${dt > NCC_TOL[p.mercado].total ? 'bad' : 'ok'}">${dt > NCC_TOL[p.mercado].total ? 'Sobre la tolerancia' : 'Dentro de la tolerancia'} (máx ${fmt(NCC_TOL[p.mercado].total, 0)} %)</span>`}</div>` : '<p class="nx-muted">Define el mercado en ✎ Editar datos del proceso para evaluar cumplimiento.</p>'}</div>` : '<p class="nx-muted">Selecciona un proceso para comparar sus defectos con la norma.</p>'}
    </section>`;
  }
  function bindNorma() {}

  const detail = (a) => `<div class="nx-detail">${NCC_GROUPS.map((grp) => `<div><h5>${grp.title}</h5><table><thead><tr><th></th>${grp.items.map(([, , s]) => `<th>${s}</th>`).join('')}<th>Total</th></tr></thead>
    <tbody><tr><th>%</th>${grp.items.map(([k]) => `<td>${a.p[k] === null ? '' : fmt(a.p[k])}</td>`).join('')}<td>${sumOf(a.p, grp.items) === null ? '' : fmt(sumOf(a.p, grp.items))}</td></tr></tbody></table></div>`).join('')}
    ${CLI ? '' : `<p class="nx-muted">Registrado por ${esc(a.by || '—')}${a.editado ? ' · editado' : ''}</p>`}</div>`;

  function viewProc(p) {
    const A = p.analisis, W = api.canWrite();
    const dt = avg(A.map(nccDefTotal)), hum = avg(A.map((a) => a.humedad)), last = A[A.length - 1];
    const tol = NCC_TOL[p.mercado];
    const defs = NCC_DEF.map(([k, l]) => [l, avg(A.map((a) => a.p[k]))]).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
    const calAvg = NCC_CAL.map(([k, l]) => [l, avg(A.map((a) => a.p[k]))]).filter(([, v]) => v);
    const calTotalP = calAvg.reduce((s, [, v]) => s + v, 0) || 1;
    const calTop = calAvg.slice().sort((x, y) => y[1] - x[1])[0];
    const noCumple = tol ? A.filter((a) => nccCumple(a, p.mercado).estado === 'no').length : 0;
    const rech = A.filter((a) => a.condicion === 'R').length;
    const status = !tol ? '' : dt === null ? '' : dt <= tol.total ? `<span class="nx-ok">Dentro · máx ${fmt(tol.total, 0)} %</span>` : `<span class="nx-bad">Sobre la tolerancia (${fmt(tol.total, 0)} %)</span>`;
    const CC = ['#efe0b8', '#e4cd8c', '#d3ab57', '#b4883a', '#8d682d', '#5f4722'];
    const rows = A.map((a) => {
      const st = nccCumple(a, p.mercado), bad = st.estado === 'no', top = nccCalTop(a), dtA = nccDefTotal(a), isOpen = open.has(a.id);
      return `<tr data-rowid="${esc(a.id)}" class="${bad ? 'low' : ''}${isOpen ? ' open' : ''}">
      <td>${events.find((e) => e.id === a.id)?._local ? '<span class="nx-pend" title="Guardado en este equipo; se sube al volver internet">●</span>' : ''}<button type="button" class="nx-tog" data-toggle="${esc(a.id)}" aria-expanded="${isOpen}" title="Ver calibre y defectos">${isOpen ? '▾' : '▸'}</button><b>${esc(a.hora || '—')}</b>${a.fecha && a.fecha !== p.fecha ? `<small>${esc(dmy(a.fecha))}</small>` : ''}</td>
      <td>${esc(a.linea || '—')}</td><td class="n">${fmt(a.humedad)}</td>
      <td>${top ? `${esc(top[0])} <small>${fmt(top[1])} %</small>` : '—'}</td>
      <td class="n hv">${dtA === null ? '—' : fmt(dtA) + ' %'}</td>
      <td class="c">${a.condicion ? `<span class="nx-cond ${a.condicion === 'R' ? 'r' : 'a'}">${esc(a.condicion)}</span>` : st.estado === 'no' ? '<span class="nx-cond r" title="' + esc(st.fallas.join(' · ')) + '">!</span>' : st.estado === 'cumple' ? '<span class="nx-cond a">✓</span>' : '—'}</td>
      <td class="nx-acts">${W ? `<button type="button" class="nx-ic" data-edit="${esc(a.id)}" title="Editar inspección">✎</button><button type="button" class="nx-ic x" data-anular="${esc(a.id)}" title="Anular inspección">✕</button>` : ''}</td></tr>
      ${isOpen ? `<tr class="nx-drow"><td colspan="12">${detail(a)}</td></tr>` : ''}`;
    }).join('');
    const tieneCli = !!(p.cliente && String(p.cliente).trim());
    return `<section class="nx-head${tieneCli ? ' nx-head-cli' : ''}">
      <div class="nx-id"><small>${tieneCli ? 'Cliente' : 'Proceso N°'}</small><b>${esc(tieneCli ? p.cliente : fmtProc(p.proceso))}</b>${tieneCli ? `<span class="nx-procno">Proceso N° ${esc(fmtProc(p.proceso))}</span>` : ''}${W ? '<button type="button" class="nx-link" id="nxEditProc">✎ Editar datos</button>' : ''}<button type="button" class="nx-btn nx-dark nx-dl" id="nxPrint">⬇ Descargar informe (PDF)</button>${CLI ? '' : '<button type="button" class="nx-btn nx-wa" id="nxShare">🟢 Compartir por WhatsApp</button>'}</div>
      <dl class="nx-meta">${[['Producto', p.producto], ['Productor', p.productor], ['Lote', p.lote], ['Variedad', p.variedad], ['Fecha', dmy(p.fecha)], ['Mercado', mercadoLabel(p.mercado)], ['Humedad', p.humedad ? p.humedad + ' %' : '']].map(([l, v]) => `<div><dt>${l}</dt><dd>${esc(v || '—')}</dd></div>`).join('')}</dl>
    </section>
    <section class="nx-kpis pp-kpis">
      <div class="nx-k main"><small>Total defectos externos (prom.)</small><b>${dt === null ? '—' : fmt(dt)}<i>%</i></b>${status}</div>
      <div class="nx-k"><small>Última inspección</small><b>${last ? (nccDefTotal(last) === null ? '—' : fmt(nccDefTotal(last)) + '<i>%</i>') : '—'}</b><span>${last ? 'a las ' + esc(last.hora) + (last.linea ? ' · línea ' + esc(last.linea) : '') : ''}</span></div>
      <div class="nx-k"><small>Calibre principal</small><b>${calTop ? esc(calTop[0]) : '—'}</b><span>${calTop ? fmt(calTop[1]) + ' % de la muestra' : ''}</span></div>
      <div class="nx-k"><small>Defecto principal</small><b>${defs[0] ? fmt(defs[0][1]) + '<i>%</i>' : '—'}</b><span>${defs[0] ? esc(defs[0][0]) : 'Sin defectos'}</span></div>
      <div class="nx-k"><small>Humedad promedio</small><b>${hum === null ? '—' : fmt(hum) + '<i>%</i>'}</b><span>${p.mercado ? esc(mercadoLabel(p.mercado)) : ''}</span></div>
      <div class="nx-k"><small>Inspecciones</small><b>${A.length}</b><span>${[tol ? (noCumple ? `${noCumple} no cumple${noCumple > 1 ? 'n' : ''}` : 'todas dentro de norma') : '', rech ? `${rech} rechazada${rech > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ')}</span></div>
    </section>
    <div class="nx-grid">
      <section class="nx-card nx-span3"><h3>Calidad externa por inspección <small>% de defectos${tol ? ' · línea naranja = tolerancia NDS' : ''}</small></h3>${A.some((a) => nccDefTotal(a) !== null) ? `<div class="nx-chartwrap">${chartDef(A, tol ? tol.total : null)}</div>` : '<p class="nx-muted">Sin inspecciones todavía.</p>'}
        ${calAvg.length || defs.length ? `<div class="nx-sub2">
          <div><h4>Distribución de calibre</h4>${calAvg.length ? `<div class="nx-stack">${calAvg.map(([l, v], i) => `<i style="width:${(v / calTotalP * 100).toFixed(1)}%;background:${CC[i % CC.length]}" title="${esc(l)} ${fmt(v)} %"></i>`).join('')}</div><ul class="nx-leg">${calAvg.map(([l, v], i) => `<li><i style="background:${CC[i % CC.length]}"></i>${esc(l)}<b>${fmt(v)} %</b></li>`).join('')}</ul>` : '<p class="nx-muted">Sin datos de calibre.</p>'}</div>
          <div><h4>Defectos externos (promedio)</h4>${defs.length ? `<div class="nx-hb">${defs.slice(0, 6).map(([l, v], i) => `<div class="${i ? '' : 'top'}"><span>${esc(l)}</span><i><b style="width:${(v / defs[0][1] * 100).toFixed(1)}%"></b></i><em>${fmt(v)} %</em></div>`).join('')}</div>` : '<p class="nx-muted">Sin defectos registrados.</p>'}</div>
        </div>` : ''}</section>
    </div>
    <section class="nx-card"><div class="nx-cardhead"><h3>Inspecciones <small>${A.length} · valores en %</small></h3>
      ${W ? '<div class="nx-row"><button type="button" class="nx-btn nx-dark" id="nxAddA">+ Inspección</button></div>' : ''}</div>
      <div class="nx-tablewrap"><table class="nx-table"><thead><tr><th>Hora</th><th>Línea</th><th class="n">Hum. %</th><th>Calibre ppal.</th><th class="n hv">Defectos</th><th class="c">Cond.</th><th></th></tr></thead>
      <tbody>${rows || `<tr><td colspan="12" class="nx-muted">Sin inspecciones. Usa «+ Inspección».</td></tr>`}</tbody></table></div>
      <div class="nx-mlist">${A.slice().reverse().map((a) => { const st = nccCumple(a, p.mercado), bad = st.estado === 'no', top = nccCalTop(a), dtA = nccDefTotal(a), pend = events.find((e) => e.id === a.id)?._local, isOpen = open.has(a.id);
        return `<article class="nx-mcard${bad ? ' low' : ''}"><header><b>${esc(a.hora || '—')}</b><span>${esc([a.linea && 'Línea ' + a.linea].filter(Boolean).join(' · '))}</span>${pend ? '<span class="nx-pend">● por subir</span>' : ''}${a.condicion ? `<span class="nx-cond ${a.condicion === 'R' ? 'r' : 'a'}">${esc(a.condicion)}</span>` : bad ? '<span class="nx-cond r">No cumple</span>' : st.estado === 'cumple' ? '<span class="nx-cond a">Cumple</span>' : ''}</header>
          <div class="nx-mgrid"><div class="hv"><small>Defectos</small><b>${dtA === null ? '—' : fmt(dtA) + '<i>%</i>'}</b></div><div><small>Calibre</small><b class="t">${top ? esc(top[0]) : '—'}</b></div><div><small>Humedad</small><b>${a.humedad === null ? '—' : fmt(a.humedad) + '<i>%</i>'}</b></div><div><small>Línea</small><b class="t">${esc(a.linea || '—')}</b></div></div>
          ${isOpen ? detail(a) : ''}
          <footer><button type="button" class="nx-btn" data-toggle="${esc(a.id)}">${isOpen ? 'Ocultar detalle' : 'Ver detalle'}</button>${W ? `<button type="button" class="nx-ic" data-edit="${esc(a.id)}" title="Editar inspección">✎</button><button type="button" class="nx-ic x" data-anular="${esc(a.id)}" title="Anular inspección">✕</button>` : ''}</footer></article>`; }).join('') || '<p class="nx-muted">Sin inspecciones todavía.</p>'}</div></section>
    ${CLI ? '' : historyCard(p)}
    ${p.observaciones ? `<section class="nx-card nx-obs"><h3>Observaciones</h3><p>${esc(p.observaciones)}</p></section>` : ''}`;
  }

  function chartDef(A, max) {
    const W = 760, H = 230, L = 40, R = 34, T = 22, B = 34;
    const vals = A.map(nccDefTotal).filter((v) => v !== null);
    const lo = 0, hi = Math.max(Math.ceil(Math.max(...vals, max ?? 0) / 5) * 5 + 2, 10);
    const x = (i) => L + (A.length === 1 ? (W - L - R) / 2 : i * (W - L - R) / (A.length - 1));
    const y = (v) => T + (hi - v) / (hi - lo || 1) * (H - T - B);
    const pts = A.map((a, i) => { const v = nccDefTotal(a); return v === null ? null : [x(i), y(v), a, v]; }).filter(Boolean);
    const grid = [lo, (lo + hi) / 2, hi].map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="g"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${fmt(v, 0)}</text>`).join('');
    const maxLine = max !== null ? `<line x1="${L}" x2="${W - R}" y1="${y(max)}" y2="${y(max)}" class="min"/><text x="${W - R}" y="${y(max) - 6}" text-anchor="end" class="minl">tol. ${fmt(max, 0)} %</text>` : '';
    const area = pts.length > 1 ? `<path class="a" d="M${pts[0][0]},${H - B} ${pts.map((p) => `L${p[0]},${p[1]}`).join(' ')} L${pts[pts.length - 1][0]},${H - B}Z"/>` : '';
    const line = pts.length > 1 ? `<path class="l" d="M${pts.map((p) => `${p[0]},${p[1]}`).join(' L')}"/>` : '';
    const step = Math.ceil(A.length / 14);
    return `<svg class="nx-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Defectos externos por inspección">${grid}${maxLine}${area}${line}
      ${pts.map(([px, py, a, v]) => `<g class="${max !== null && v > max ? 'bad' : ''}"><circle cx="${px}" cy="${py}" r="5"/><text x="${px}" y="${py - 10}" text-anchor="middle" class="v">${fmt(v)}</text><title>${esc(a.hora)} · ${fmt(v)} % defectos</title></g>`).join('')}
      ${A.map((a, i) => i % step ? '' : `<text x="${x(i)}" y="${H - 12}" text-anchor="middle" class="t">${esc(a.hora || '')}</text>`).join('')}</svg>`;
  }

  /** Informe para imprimir o guardar como PDF. */
  function printReport(p) {
    document.getElementById('nxPrintArea')?.remove();
    const prev = new Set(open); p.analisis.forEach((a) => open.add(a.id)); render();
    const box = document.createElement('div'); box.id = 'nxPrintArea';
    const hoy = new Date().toLocaleString('es-CL', { timeZone: 'America/Santiago', dateStyle: 'short', timeStyle: 'short' });
    box.innerHTML = `<header class="nxp-head"><img src="assets/globalfood-logo.svg" alt="ACC Global Food"><div><b>Informe de calidad · Nuez con cáscara</b><span>Proceso N° ${esc(fmtProc(p.proceso))}${p.cliente ? ' · ' + esc(p.cliente) : ''}</span></div><small>Emitido ${esc(hoy)}</small></header>`;
    const view = q('#nxView').cloneNode(true); view.removeAttribute('id');
    view.querySelectorAll('button, .nx-mlist, .nx-acts, .nx-pend').forEach((n) => n.remove());
    box.appendChild(view);
    box.insertAdjacentHTML('beforeend', '<footer class="nxp-foot">ACC Global Food SpA · Control de Calidad · RG-CL-040 · Valores en % sobre la muestra. Tolerancias: norma NDS.</footer>');
    document.body.appendChild(box); document.body.classList.add('nx-printing');
    const done = () => { box.remove(); document.body.classList.remove('nx-printing'); open.clear(); prev.forEach((x) => open.add(x)); render(); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    const t = document.title; document.title = `Informe NCC proceso ${p.proceso}`;
    setTimeout(() => { window.print(); document.title = t; }, 60);
  }

  /** BRC 3.3 · Historial de correcciones y anulaciones del proceso. */
  function historyCard(p) {
    const byId = new Map(events.map((e) => [e.id, e]));
    const lbl = { analisis: 'Inspección', proceso: 'Datos del proceso' };
    const rows = events.filter((e) => procKey(e.proceso) === p.proceso && e.reemplaza).sort((a, b) => String(b.at).localeCompare(String(a.at))).map((e) => {
      const old = byId.get(e.reemplaza), when = new Date(e.at).toLocaleString('es-CL', { timeZone: 'America/Santiago', dateStyle: 'short', timeStyle: 'short' });
      const what = e.kind === 'anulacion' ? `Anuló ${(lbl[old?.kind] || 'registro').toLowerCase()}${old?.data?.hora ? ' de las ' + esc(hhmm(old.data.hora)) : ''}` : `Corrigió ${(lbl[e.kind] || 'registro').toLowerCase()}${e.data?.hora ? ' de las ' + esc(hhmm(e.data.hora)) : ''}`;
      const motivo = e.kind === 'anulacion' ? e.data?.motivo : e.motivo;
      return `<li><time>${esc(when)}</time><b>${what}</b><span>${esc(e.firmadoPor ? e.firmadoPor + ' ✍' : e.by || '—')}</span><em>${motivo ? 'Motivo: ' + esc(motivo) : 'Sin motivo registrado'}</em></li>`;
    });
    if (!rows.length) return '';
    return `<section class="nx-card nx-hist"><h3>Historial de cambios <small>${rows.length} · BRC 3.3: la versión anterior se conserva</small></h3><ol>${rows.join('')}</ol></section>`;
  }

  function bindView(p) {
    if (!p) return;
    const cw = q('.nx-chartwrap'); if (cw) cw.scrollLeft = cw.scrollWidth;
    q('#nxAddA') && (q('#nxAddA').onclick = () => openAnalysis(p));
    q('#nxEditProc') && (q('#nxEditProc').onclick = () => openProc(p));
    q('#nxPrint') && (q('#nxPrint').onclick = () => printReport(p));
    const cab = () => `*Nuez con cáscara · proceso ${fmtProc(p.proceso)}*\n${[p.cliente, p.variedad, p.lote ? 'lote ' + p.lote : '', dmy(p.fecha)].filter(Boolean).join(' · ')}`;
    const linea = (a) => { const st = nccCumple(a, p.mercado); const top = nccCalTop(a); return `${a.hora || '—'}${a.linea ? ' · línea ' + a.linea : ''} · calibre ${top ? top[0] : '—'} · defectos ${nccDefTotal(a) === null ? '—' : fmt(nccDefTotal(a)) + ' %'}${st.estado === 'no' ? ' · NO CUMPLE' : st.estado === 'cumple' ? ' · cumple' : ''}`; };
    q('#nxShare') && (q('#nxShare').onclick = () => { const A = p.analisis, dt = avg(A.map(nccDefTotal)); void compartirWhatsApp(`${cab()}\nDefectos promedio ${dt === null ? '—' : fmt(dt) + ' %'}${p.mercado ? ' · ' + mercadoLabel(p.mercado) : ''} · ${A.length} inspección(es)${A.length ? '\nÚltima: ' + linea(A.at(-1)) : ''}\n— Signum · Calidad`); });
    host.querySelectorAll('[data-toggle]').forEach((b) => b.onclick = () => { const id = b.dataset.toggle; open.has(id) ? open.delete(id) : open.add(id); render(); });
    host.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => openAnalysis(p, p.analisis.find((a) => a.id === b.dataset.edit)));
    host.querySelectorAll('[data-anular]').forEach((b) => b.onclick = async () => {
      const motivo = prompt('Motivo de la anulación (queda registrado):');
      if (!motivo) return;
      try { await push('anulacion', p.proceso, { motivo }, { reemplaza: b.dataset.anular }); render(); } catch (e) { alert(e.message || e); }
    });
  }

  host.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => { mode = b.dataset.mode; render(); });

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
  // Los % se calculan solos al escribir los gramos (gramos ÷ total del grupo). Un % escrito a mano no se pisa.
  function autoPct(root) {
    const groups = new Set([...root.querySelectorAll('[data-g]')].map((i) => i.dataset.g));
    const f1 = (n) => n.toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const recalc = (gk) => {
      const gs = [...root.querySelectorAll(`[data-g="${gk}"]`)], tIn = root.querySelector(`[data-t="${gk}"]`);
      const sum = gs.reduce((a, i) => a + (nccNum(i.value) || 0), 0);
      const total = nccNum(tIn?.value) || sum;
      if (tIn) tIn.placeholder = sum ? fmt(sum, sum % 1 ? 1 : 0) : '';
      let ps = 0, any = false;
      for (const gi of gs) {
        const pi = root.querySelector(`[data-p="${gk}"][data-k="${gi.dataset.k}"]`);
        if (!pi) continue;
        const gv = nccNum(gi.value);
        if (pi.dataset.manual !== '1') { pi.value = gv !== null && total ? f1(Math.round(gv / total * 1000) / 10) : ''; pi.classList.toggle('auto', !!pi.value); }
        const pv = nccNum(pi.value); if (pv !== null) { ps += pv; any = true; }
      }
      const o = root.querySelector(`[data-ps="${gk}"]`);
      if (o) { o.textContent = any ? f1(ps) + ' %' : ''; }
    };
    for (const gk of groups) {
      root.querySelectorAll(`[data-p="${gk}"]`).forEach((pi) => {
        const gi = root.querySelector(`[data-g="${gk}"][data-k="${pi.dataset.k}"]`), tIn = root.querySelector(`[data-t="${gk}"]`);
        const tot = nccNum(tIn?.value) || [...root.querySelectorAll(`[data-g="${gk}"]`)].reduce((a, i) => a + (nccNum(i.value) || 0), 0);
        const calc = nccNum(gi?.value) !== null && tot ? Math.round(nccNum(gi.value) / tot * 1000) / 10 : null;
        if (pi.value.trim() && (calc === null || Math.abs(nccNum(pi.value) - calc) > 0.15)) pi.dataset.manual = '1';
        pi.addEventListener('input', () => { pi.dataset.manual = pi.value.trim() ? '1' : '0'; pi.classList.remove('auto'); recalc(gk); });
      });
      root.querySelectorAll(`[data-g="${gk}"],[data-t="${gk}"]`).forEach((i) => i.addEventListener('input', () => recalc(gk)));
      recalc(gk);
    }
  }
  const inp = (n, l, v = '', a = '') => `<label>${l}<input name="${n}" value="${esc(v ?? '')}" ${a}></label>`;
  const val = (v) => v === null || v === undefined ? '' : String(v);
  function procFields(p = {}) {
    return `<div class="nx-dgrid">${inp('proceso', 'N° proceso', p.proceso, 'required inputmode="numeric"')}${inp('fecha', 'Fecha', p.fecha, 'type="date"')}${inp('cliente', 'Cliente', p.cliente)}${inp('productor', 'Productor', p.productor)}
      ${inp('lote', 'Lote', p.lote)}${inp('variedad', 'Variedad', p.variedad)}${inp('producto', 'Producto', p.producto)}${inp('humedad', 'Humedad %', p.humedad, 'inputmode="decimal"')}
      <label>Mercado / categoría<select name="mercado">${NCC_MERCADOS.map(([v, l]) => `<option value="${v}" ${p.mercado === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label>Mandante / empresa<select name="mandante">${[['', '—'], ['nds', 'Nueces del Sur']].map(([v, l]) => `<option value="${v}" ${p.mandante === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <label class="nx-full">Observaciones<textarea name="observaciones" rows="2">${esc(p.observaciones || '')}</textarea></label>`;
  }
  const HEAD_KEYS = ['fecha', 'cliente', 'productor', 'lote', 'variedad', 'producto', 'humedad', 'mercado', 'mandante', 'observaciones'];
  const procData = (fd) => { const d = {}; for (const k of HEAD_KEYS) { const v = String(fd.get(k) ?? '').trim(); if (v) d[k] = v; } return d; };
  function openProc(p) {
    openDialog(`<h2>${p ? 'Editar datos del proceso' : 'Nuevo proceso NCC'}</h2>${procFields(p || { fecha: today() })}`, async (fd) => {
      const k = procKey(fd.get('proceso')); if (!k) throw new Error('Indica el N° de proceso.');
      if (p && k !== p.proceso) {
        if (!confirm(`¿Cambiar el proceso ${fmtProc(p.proceso)} a ${fmtProc(k)}? Se trasladan sus ${p.analisis.length} inspecciones.`)) return;
        await push('proceso', k, procData(fd), { movidoDe: p.proceso });
        for (const a of p.analisis) await push('analisis', k, a.raw, { reemplaza: a.id });
        for (const h of p.headIds || []) await push('anulacion', p.proceso, { motivo: `N° de proceso cambiado a ${k}` }, { reemplaza: h });
        sel = k; return;
      }
      await push('proceso', k, procData(fd)); sel = k;
    });
  }
  function analysisBlock(a = {}) {
    const g = a.g || {}, pc = a.p || {};
    return `<div class="nx-dgrid">${inp('hora', 'Hora', hhmm(a.hora), 'placeholder="HH:MM"')}${inp('linea', 'Línea', a.linea)}${inp('humedad', 'Humedad %', val(a.humedad), 'inputmode="decimal"')}
      <label>Condición<select name="condicion">${[['', '— (según norma)'], ['A', 'A · Aprobado'], ['R', 'R · Rechazado']].map(([v, l]) => `<option value="${v}" ${v && String(a.condicion || '').trim().toUpperCase().startsWith(v) ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      ${NCC_GROUPS.map((grp) => `<div class="nx-gwrap"><h5>${grp.title}</h5><div class="nx-tablewrap"><table class="nx-dtable"><thead><tr><th></th>${grp.items.map(([, , s]) => `<th>${s}</th>`).join('')}<th>Total</th></tr></thead><tbody>
        <tr><th>g</th>${grp.items.map(([k, l]) => `<td><input name="g_${k}" data-g="${grp.id}" data-k="${k}" value="${esc(val(g[k]))}" inputmode="decimal" aria-label="${esc(l)}"></td>`).join('')}<td><input name="${grp.tot}" data-t="${grp.id}" value="${esc(val(a[grp.tot]))}" inputmode="decimal" aria-label="Total ${esc(grp.title.toLowerCase())}"></td></tr>
        <tr class="nx-prow"><th>%</th>${grp.items.map(([k, l]) => `<td><input name="p_${k}" data-p="${grp.id}" data-k="${k}" value="${esc(val(pc[k]))}" inputmode="decimal" aria-label="${esc(l)} porcentaje"></td>`).join('')}<td><output data-ps="${grp.id}"></output></td></tr></tbody></table></div></div>`).join('')}`;
  }
  function blockData(fd) {
    const d = { g: {}, p: {} };
    for (const k of BASE_FIELDS) { const v = String(fd.get(k) ?? '').trim(); if (v) d[k] = v; }
    if (d.hora) d.hora = hhmm(d.hora);
    for (const k of ALL_KEYS) { const g = String(fd.get('g_' + k) ?? '').trim(), pc = String(fd.get('p_' + k) ?? '').trim(); if (g) d.g[k] = g; if (pc) d.p[k] = pc; }
    return d;
  }
  function openAnalysis(p, edit) {
    const prev = p.analisis.at(-1);
    const base = edit ? edit.raw : { linea: prev?.linea, hora: nowHM() };
    openDialog(`<h2>${edit ? 'Editar inspección de las ' + esc(edit.hora) : 'Nueva inspección'} · proceso ${esc(fmtProc(p.proceso))}</h2>${analysisBlock(base)}
      <p class="nx-muted">Los % se calculan solos con los gramos (gramos ÷ total). Si dejas la condición en «según norma», la app marca cumple/no cumple con la norma NDS del mercado.${edit ? ' La versión anterior queda en el historial.' : ''}</p>${edit ? `<div class="nx-dgrid">${inp('motivo', 'Motivo de la corrección (obligatorio, BRC)', '', 'required maxlength="500"')}</div>` : ''}`,
      async (fd) => {
        const d = blockData(fd);
        if (!d.hora) throw new Error('Indica la hora de la inspección.');
        if (!Object.keys(d.g).length && !Object.keys(d.p).length) throw new Error('Ingresa al menos los gramos o el % de algún calibre o defecto.');
        d.fecha = edit?.raw?.fecha || today();
        const motivo = String(fd.get('motivo') || '').trim();
        if (edit && motivo.length < 5) throw new Error('Escribe el motivo de la corrección (mínimo 5 letras).');
        await push('analisis', p.proceso, d, edit ? { reemplaza: edit.id, motivo } : {});
      }, edit ? 'Guardar cambios' : 'Guardar');
  }
  q('#nxNewProc').onclick = () => { if (!api.canWrite()) return alert('Tu perfil es de consulta.'); openProc(null); };
  q('#nxNewAna') && (q('#nxNewAna').onclick = () => { if (!api.canWrite()) return alert('Tu perfil es de consulta.'); const p = nccState(events).find((x) => x.proceso === sel) || nccState(events)[0]; if (!p) return openProc(null); openAnalysis(p); });

  /* ── En vivo ── */
  let loaded = false;
  async function loadLocal() {
    if (loaded) return; loaded = true;
    // 25-12-2026: vista Nueces del Sur de la Administración: muestra al tiro lo que este equipo ya tiene guardado (filtrado a NDS) mientras llega lo del servidor.
    if (CLI) { if (!api.local) return; try { const rows = await api.local(); const m = new Map(events.map((e) => [e.id, e])); for (const r of rows) if (!m.has(r.id)) m.set(r.id, r); events = [...m.values()]; } catch (e) { console.warn('NCC local cliente', e); } return; }
    try { const rows = await lall(); const m = new Map(events.map((e) => [e.id, e])); for (const r of rows) if (!m.has(r.id)) m.set(r.id, r); events = [...m.values()]; } catch (e) { console.warn('NCC local', e); }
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
  /** Resumen de hoy para la portada: inspecciones del día y las que no cumplen la norma. */
  function summary() {
    const hoy = today(), dayOf = (iso) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'America/Santiago' });
    let n = 0, bajo = 0; const procs = new Set();
    for (const p of nccState(events)) for (const a of p.analisis) { if (dayOf(a.at) !== hoy) continue; n++; procs.add(p.proceso); if (nccCumple(a, p.mercado).estado === 'no') bajo++; }
    return { n, bajo, procesos: procs.size, pendientes: pendingOwn().length };
  }
  void loadLocal();
  return { refresh: () => { void loadLocal().then(render); void pull(); render(); }, summary, sync: () => pull() };
}
