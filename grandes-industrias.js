// 21-12-2026 · Grandes Industrias (en alcance BRC).
// Primer registro: RG-CL-093 Selección de cubos (granulometría + defectos + organolépticos).
// Mismo camino que Almendra: en vivo, offline, dictado, imagen a WhatsApp. Muestra 200–300 g.
import { vozNumeros } from './voz.js?v=20261221-2';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => { if (v === null || v === undefined || String(v).trim() === '') return null; const n = Number(String(v).replace('%', '').replace(',', '.').trim()); return Number.isFinite(n) ? n : null; };
const fmt = (v, d = 1) => v === null || v === undefined || !Number.isFinite(+v) ? '—' : (+v).toFixed(d).replace('.', ',');
const hhmm = (s) => { const m = String(s ?? '').match(/(\d{1,2}):(\d{2})/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : String(s ?? ''); };
const dmy = (iso) => /^\d{4}-\d{2}-\d{2}/.test(iso || '') ? `${iso.slice(8, 10)}-${iso.slice(5, 7)}-${iso.slice(0, 4)}` : '—';
const procKey = (s) => String(s ?? '').trim().replace(/\s+/g, ' ');

export const GI_VER = { cubo: { cod: 'RG-CL-093', v: '2' } };
// Granulometría por malla (mm). Se registra en gramos; el % sale del total.
export const GRAN = [['m2', '(-) 2 mm'], ['g23', '2-3'], ['g34', '3-4'], ['g45', '4-5'], ['g56', '5-6'], ['g67', '6-7'], ['g78', '7-8'], ['g89', '8-9'], ['g910', '9-10'], ['g1011', '10-11'], ['g1112', '11-12'], ['gp12', '+12']];
export const CUBO_DEF = [['rancidez', 'Rancidez'], ['hongos', 'Hongos'], ['pudricion', 'Pudrición'], ['danoInsecto', 'Daño de insecto']];
export const ORG = [['olor', 'Olor'], ['color', 'Color'], ['sabor', 'Sabor']];

export const cuboGranTotal = (a) => GRAN.reduce((s, [k]) => s + (num(a['gr_' + k]) || 0), 0);
export const cuboDefTotal = (a) => CUBO_DEF.reduce((s, [k]) => s + (num(a['df_' + k]) || 0), 0);
export const cuboNC = (a) => ORG.filter(([k]) => a['org_' + k] === 'nc').map(([, l]) => l);

// ───────────────────────── Imagen para WhatsApp (RG-CL-093) ─────────────────────────
export function cuboCardSvg(h = {}, a = {}, { foto = null, logo = null, font = null } = {}) {
  const W = 1080, P = 54, O = '#f26522', RED = '#e8213f', GREEN = '#1f9d55', INK = '#121212', GR = '#2b7bbd';
  const HF = "AntonCard,Impact,'Arial Black',sans-serif", TF = "'Segoe UI',Roboto,Arial,sans-serif";
  const T = (x, y, s, size, { fam = TF, w = 800, fill = INK, anchor = 'start', ls = 0 } = {}) => `<text x="${x}" y="${y}" font-family="${fam}" font-weight="${w}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${s}</text>`;
  const total = cuboGranTotal(a), hum = num(a.humedadPepa);
  const parts = []; let y = 0; const HH = 440;
  parts.push(foto ? `<image href="${foto}" x="0" y="0" width="${W}" height="${HH}" preserveAspectRatio="xMidYMid slice"/><rect width="${W}" height="${HH}" fill="#0b1a26" fill-opacity=".5"/>` : `<rect width="${W}" height="${HH}" fill="url(#gbg)"/><circle cx="${W * .82}" cy="${HH * .3}" r="340" fill="url(#gglow)"/>`);
  parts.push(logo ? `<image href="${logo}" x="${P}" y="42" height="60" width="260" preserveAspectRatio="xMinYMid meet"/>` : T(P, 92, 'ACC Global Food', 36, { fill: '#fff' }));
  parts.push(`<rect x="${W - P - 420}" y="50" width="420" height="58" rx="29" fill="#07202e" fill-opacity=".78" stroke="#bfe3ff" stroke-opacity=".7" stroke-width="2"/>${T(W - P - 210, 89, '🏭  GRANDES INDUSTRIAS', 23, { fill: '#dff1ff', anchor: 'middle', ls: 2 })}`);
  parts.push(`<rect x="${P}" y="${HH - 232}" width="10" height="44" fill="${O}"/>${T(P + 26, HH - 198, `CONTROL DE PROCESO · ${GI_VER.cubo.cod} v${GI_VER.cubo.v}`, 28, { fill: '#fff', ls: 3 })}
    ${T(P - 4, HH - 108, 'SELECCIÓN', 92, { fam: HF, w: 400, fill: '#fff' })}${T(P - 4, HH - 22, 'DE CUBOS', 92, { fam: HF, w: 400, fill: O })}`);
  const aprob = /aprob|^a$/i.test(a.condicion || ''), rech = /rech|^r$/i.test(a.condicion || '');
  const sx = W - P - 135, sy = HH - 140, ok = aprob || (!rech && !cuboNC(a).length);
  parts.push(`<circle cx="${sx}" cy="${sy}" r="112" fill="#0d0d0d" fill-opacity=".55"/><circle cx="${sx}" cy="${sy}" r="92" fill="none" stroke="${ok ? GREEN : RED}" stroke-width="12"/>
    ${T(sx, sy + 16, ok ? '✔' : '✕', 76, { fam: HF, w: 400, fill: ok ? '#7be0a5' : '#ff6b81', anchor: 'middle' })}${T(sx, sy + 54, ok ? 'APROBADO' : 'RECHAZADO', 21, { fill: '#fff', anchor: 'middle', ls: 3 })}`);
  y = HH; parts.push(`<rect x="0" y="${y}" width="${W}" height="12" fill="${O}"/>`); y += 12;
  // cabecera
  const cab = [['Productor', a.productor], ['Producto', a.producto], ['Lote', a.lote], ['Cliente', a.cliente], ['Fecha', dmy(a.fecha || h.fecha)], ['Hora', a.hora ? hhmm(a.hora) : '']].filter((r) => r[1]);
  const cols = 3, rows = Math.ceil(cab.length / cols), cellH = 76, cabH = rows * cellH + 16, trunc = (t, n) => { t = String(t); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  parts.push(`<rect x="${P}" y="${y + 16}" width="${W - 2 * P}" height="${cabH}" rx="18" fill="#f4f2ee"/>`);
  const cw0 = (W - 2 * P - 56) / cols;
  cab.forEach((r, i) => { const col = i % cols, row = Math.floor(i / cols), bx = P + 28 + col * cw0, by = y + 16 + 22 + row * cellH; parts.push(`${T(bx, by, esc(r[0]).toUpperCase(), 16, { fill: '#9a9a9a', ls: 1 })}${T(bx, by + 30, esc(trunc(r[1], 22)), 24, { w: 700 })}`); });
  y += cabH + 40;
  // granulometría: barras por malla (% del total)
  parts.push(`<rect x="${P}" y="${y}" width="12" height="40" rx="3" fill="${O}"/>${T(P + 28, y + 36, 'GRANULOMETRÍA', 44, { fam: HF, w: 400 })}${T(W - P, y + 34, total ? `total ${fmt(total)} g` : 'sin datos', 22, { fill: '#9a9a9a', anchor: 'end' })}`); y += 60;
  const chH = 300, baseY = y + chH, bw = (W - 2 * P) / GRAN.length, maxPct = Math.max(1, ...GRAN.map(([k]) => total ? (num(a['gr_' + k]) || 0) / total * 100 : 0));
  parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="${chH + 70}" rx="20" fill="#fafafa" stroke="#ececec" stroke-width="2"/>`);
  GRAN.forEach(([k, l], i) => {
    const g = num(a['gr_' + k]) || 0, pct = total ? g / total * 100 : 0, bh = Math.max(2, pct / maxPct * (chH - 40)), bx = P + 20 + i * ((W - 2 * P - 40) / GRAN.length), bwi = (W - 2 * P - 40) / GRAN.length - 10;
    parts.push(`<rect x="${bx}" y="${baseY - bh}" width="${bwi}" height="${bh}" rx="6" fill="${GR}"/>${pct >= 3 ? T(bx + bwi / 2, baseY - bh - 10, fmt(pct, 0) + '%', 20, { anchor: 'middle', w: 800, fill: '#333' }) : ''}${T(bx + bwi / 2, baseY + 28, esc(l), 17, { anchor: 'middle', fill: '#777' })}`);
  });
  y += chH + 70 + 28;
  // defectos + organolépticos + materia/impurezas
  const colW = (W - 2 * P - 30) / 2;
  const defR = (x, titulo, rowsL) => { let yy = y; parts.push(`<rect x="${x}" y="${yy}" width="${colW}" height="${44 * rowsL.length + 58}" rx="22" fill="#fff" stroke="#ececec" stroke-width="2"/>`); parts.push(T(x + 26, yy + 40, titulo, 22, { fam: HF, w: 400, fill: '#555', ls: 1 })); yy += 58; rowsL.forEach(([l, v, bad]) => { parts.push(`${T(x + 26, yy + 30, esc(l), 23, { w: 600, fill: '#333' })}${T(x + colW - 26, yy + 30, v, 23, { anchor: 'end', w: 800, fill: bad ? RED : INK })}`); yy += 44; }); return yy; };
  const defRows = CUBO_DEF.map(([k, l]) => [l, a['df_' + k] == null || a['df_' + k] === '' ? '—' : fmt(num(a['df_' + k]), 2) + ' g', false]).concat([['Total defectos', fmt(cuboDefTotal(a), 2) + ' g', false], ['Materia extraña', a.materiaExtrana == null || a.materiaExtrana === '' ? '—' : esc(a.materiaExtrana) + ' u', false], ['Impurezas', a.impurezas == null || a.impurezas === '' ? '—' : esc(a.impurezas) + ' u', false]]);
  const tost = a.tostado ? ({ leve: 'Leve', medio: 'Medio', fuerte: 'Fuerte' }[a.tostado] || a.tostado) : '—';
  const orgRows = [['Tostado', tost, false], ['Humedad pepa', hum === null ? '—' : fmt(hum) + ' %', false], ...ORG.map(([k, l]) => [l, a['org_' + k] === 'nc' ? 'No cumple' : a['org_' + k] === 'c' ? 'Cumple' : '—', a['org_' + k] === 'nc'])];
  const y1 = defR(P, 'DEFECTOS', defRows), y2 = defR(P + colW + 30, 'ORGANOLÉPTICOS', orgRows);
  y = Math.max(y1, y2) + 24;
  if (a.observaciones) { parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="88" rx="18" fill="#eef6fb" stroke="#bfe0f3" stroke-width="2"/>${T(P + 28, y + 36, 'OBSERVACIONES', 18, { fill: '#2b6c91', ls: 2 })}${T(P + 28, y + 70, esc(String(a.observaciones).slice(0, 92)), 23, { w: 600, fill: '#214a63' })}`); y += 88 + 24; }
  parts.push(T(P, y + 28, `Muestra 200–300 g. Granulometría contra la especificación del cliente. Condición definida por Calidad.`, 18, { fill: '#9a9a9a', w: 600 })); y += 56;
  parts.push(`<rect x="0" y="${y}" width="${W}" height="104" fill="${INK}"/><rect x="0" y="${y}" width="${W}" height="6" fill="${O}"/>${T(P, y + 62, `Registró: ${esc(String(a.by || '—').replace(/\s*✍$/, ''))}`, 24, { fill: '#bdbdbd', w: 600 })}${T(W - P, y + 62, 'ACC GLOBAL FOOD · CALIDAD', 24, { fill: O, anchor: 'end', ls: 2 })}`);
  const H = y + 104;
  return { w: W, h: H, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${font ? `<style>@font-face{font-family:AntonCard;src:url(${font}) format('woff')}</style>` : ''}<defs>
    <linearGradient id="gbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1a26"/><stop offset="1" stop-color="#143449"/></linearGradient>
    <radialGradient id="gglow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#f26522" stop-opacity=".5"/><stop offset="1" stop-color="#f26522" stop-opacity="0"/></radialGradient>
    </defs><rect width="${W}" height="${H}" fill="#fff"/>${parts.join('')}</svg>` };
}

// ───────────────────────── Montaje ─────────────────────────
export function mountGrandesIndustrias(host, api) {
  let events = [], sel = '', lastPushed = null;
  const q = (s) => host.querySelector(s);
  const who = () => api.user()?.displayName || api.user()?.email || '';
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '_' + Math.random().toString(36).slice(2));
  const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Santiago' });
  const nowHM = () => new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Santiago' });
  const W = () => api.canWrite();
  const LDB = 'acc-grandesind-v1';
  const ldb = () => new Promise((ok, no) => { const r = indexedDB.open(LDB, 1); r.onupgradeneeded = () => r.result.createObjectStore('events', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const lput = async (rows) => { if (!rows.length) return; const d = await ldb(); await new Promise((ok, no) => { const tx = d.transaction('events', 'readwrite'); rows.forEach((r) => tx.objectStore('events').put(r)); tx.oncomplete = ok; tx.onerror = () => no(tx.error); }); };
  const lall = async () => { const d = await ldb(); return new Promise((ok, no) => { const r = d.transaction('events').objectStore('events').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
  let syncing = false;
  const pendingOwn = () => events.filter((e) => e._local && e.owner === api.user()?.uid);
  async function syncOut() {
    if (syncing || !navigator.onLine || !api.user()) return; syncing = true;
    try { for (const e of pendingOwn().sort((a, b) => String(a.at).localeCompare(String(b.at)))) { const { _local, _err, ...wire } = e; try { await api.push(e.id, wire); delete e._local; delete e._err; await lput([e]); } catch (x) { const msg = String(x.message || x).slice(0, 160); if (e._err !== msg && api.logError) void api.logError({ modulo: 'Grandes Industrias · sin subir', mensaje: msg, detalle: JSON.stringify(wire).slice(0, 2000), lote: String(e.proceso || '') }); e._err = msg; await lput([e]); if (!navigator.onLine) break; } } } finally { syncing = false; render(); }
  }
  async function push(kind, proceso, data, extra = {}) {
    if (!W()) throw new Error('Tu perfil es de solo lectura.');
    if (api.ensureFirma) await api.ensureFirma();
    const tk = api.firma?.() || '';
    const ev = { id: newId(), at: new Date().toISOString(), by: api.firmante?.() || who(), owner: api.user()?.uid, kind, proceso: procKey(proceso), data: { ...data, _cod: GI_VER.cubo.cod, _ver: GI_VER.cubo.v }, ...extra, ...(tk ? { _firma: tk } : {}), _local: true };
    await lput([ev]); events.push(ev); lastPushed = ev; void syncOut(); return ev;
  }
  async function loadLocal() { try { const rows = await lall(); const seen = new Set(events.map((e) => e.id)); for (const r of rows) if (!seen.has(r.id)) events.push(r); } catch {} }
  async function pull() { try { const rows = await api.pull(); const byId = new Map(events.map((e) => [e.id, e])); for (const r of rows) { const cur = byId.get(r.id); if (!cur || !cur._local) byId.set(r.id, r); } events = [...byId.values()]; await lput(rows.filter((r) => !r._local)); render(); } catch (e) { console.warn('GI pull', e); } }

  host.innerHTML = `<div class="nx cg cg-flow">
    <div class="pp-head"><div class="pp-title"><p class="pp-crumb">Procesos</p><h1>Grandes Industrias <span class="nx-live" id="giLive"><i></i>En vivo</span></h1>
      <p class="pp-sub">Selección de cubos (${GI_VER.cubo.cod}): granulometría, defectos y organolépticos. Muestra 200–300 g.</p></div></div>
    <div id="giBody"></div>
    <dialog class="nx-dialog" id="giDialog"><form method="dialog" id="giForm"></form></dialog>
  </div>`;
  const dlg = () => q('#giDialog'), form = () => q('#giForm');

  function openDialog(html, onSave, okText = 'Guardar') {
    form().innerHTML = html + `<div class="nx-dfoot"><span class="nx-err" id="giErr"></span><button value="cancel" class="nx-btn" formnovalidate>Cancelar</button><button value="ok" class="nx-btn nx-primary" id="giOk">${okText}</button></div>`;
    form().onsubmit = async (ev) => { if (ev.submitter?.value !== 'ok') return; ev.preventDefault(); const b = q('#giOk'); b.disabled = true; try { await onSave(new FormData(form())); dlg().close(); render(); } catch (e) { q('#giErr').textContent = e.message || String(e); } finally { b.disabled = false; } };
    if (!dlg().open) dlg().showModal();
    setTimeout(() => form().querySelector('input:not([type=hidden]),select,textarea')?.focus(), 30);
  }
  const inp = (n, l, v = '', a = '', unit = '') => `<label class="nx-f"><span>${l}${unit ? ` <small>${unit}</small>` : ''}</span><input name="${n}" value="${esc(v)}" ${a}></label>`;
  const numf = (n, l, v, unit = '', extra = '') => inp(n, l, v ?? '', `inputmode="decimal" autocomplete="off" ${extra}`, unit);
  const pick = (fd, keys) => Object.fromEntries(keys.map((k) => [k, String(fd.get(k) ?? '').trim()]).filter(([, v]) => v !== ''));
  const motivoField = (edit) => edit ? `<div class="nx-dgrid">${inp('motivo', 'Motivo de la corrección (obligatorio, BRC)', '', 'required maxlength="500"')}</div>` : '';
  const needMotivo = (fd, edit) => { const m = String(fd.get('motivo') || '').trim(); if (edit && m.length < 5) throw new Error('Escribe el motivo de la corrección (mínimo 5 letras).'); return edit ? { reemplaza: edit.id, motivo: m } : {}; };

  function openProc(p) {
    const h = p?.head || {};
    openDialog(`<h3>${p ? 'Datos del día' : 'Nuevo día de proceso'}</h3><p class="nx-muted">Encabezado de la planilla ${GI_VER.cubo.cod}.</p>
      <div class="nx-dgrid">${inp('fecha', 'Fecha', h.fecha || today(), 'type="date" required')}${inp('cliente', 'Cliente', h.cliente)}${inp('productor', 'Productor', h.productor)}${inp('producto', 'Producto', h.producto)}
      ${inp('variedad', 'Variedad', h.variedad)}${inp('lote', 'Lote', h.lote)}${inp('proceso', 'N° proceso', h.proceso)}${inp('codigoFT', 'Código ficha técnica', h.codigoFT)}</div>
      <label class="nx-f"><span>Especificación granulometría del cliente</span><textarea name="granCliente" rows="2" maxlength="400">${esc(h.granCliente || '')}</textarea></label>`, async (fd) => {
      const d = pick(fd, ['fecha', 'cliente', 'productor', 'producto', 'variedad', 'lote', 'proceso', 'codigoFT', 'granCliente']);
      const key = p ? p.proceso : procKey(`${d.fecha}-${d.cliente || d.productor || 'cubos'}`);
      if (!p && grupos().some((x) => x.proceso === key)) throw new Error('Ya existe ese día para ese cliente.');
      await push('proc', key, d); sel = key;
    });
  }

  function openCubo(p, edit) {
    const a = edit || {};
    const tgl = (name, opts, cur) => `<div class="cg-ox-tg" role="group">${opts.map(([v, l]) => `<button type="button" class="cg-ox-b ${cur === v ? 'on' : ''}" data-tg="${name}:${v}">${l}</button>`).join('')}</div><input type="hidden" name="${name}" value="${esc(cur || '')}">`;
    openDialog(`<h3>${edit ? 'Corregir cubo' : 'Selección de cubos'}</h3>${vozBox()}<p class="nx-muted">Muestra 200–300 g. Granulometría en gramos (el % sale solo). Pie de metro: diámetro mayor.</p>
      <div class="nx-dgrid">${inp('hora', 'Hora', a.hora || nowHM(), 'type="time" required')}${numf('linea', 'Línea', a.linea)}${numf('humedadPepa', 'Humedad pepa', a.humedadPepa, '%')}${inp('presentacion', 'Presentación', a.presentacion)}</div>
      <p class="nx-sec">Granulometría (gramos)</p><div class="nx-dgrid gi-gran">${GRAN.map(([k, l]) => numf('gr_' + k, l + ' mm', a['gr_' + k], 'g')).join('')}</div>
      <p class="nx-sec">Defectos (gramos)</p><div class="nx-dgrid">${CUBO_DEF.map(([k, l]) => numf('df_' + k, l, a['df_' + k], 'g')).join('')}</div>
      <div class="nx-dgrid">${numf('materiaExtrana', 'Materia extraña', a.materiaExtrana, 'unid.')}${numf('impurezas', 'Impurezas', a.impurezas, 'unid.')}</div>
      <p class="nx-sec">Organolépticos</p>
      <div class="cg-ox"><span class="cg-ox-t">Tostado</span>${tgl('tostado', [['leve', 'Leve'], ['medio', 'Medio'], ['fuerte', 'Fuerte']], a.tostado)}</div>
      ${ORG.map(([k, l]) => `<div class="cg-ox"><span class="cg-ox-t">${l}</span>${tgl('org_' + k, [['c', 'Cumple'], ['nc', 'No cumple']], a['org_' + k])}</div>`).join('')}
      <div class="cg-ox"><span class="cg-ox-t">Condición</span><div class="cg-ox-tg" role="group"><button type="button" class="cg-ox-b ${/rech|^r$/i.test(a.condicion || '') ? '' : 'on'}" data-tg="condicion:Aprobado">Aprobado</button><button type="button" class="cg-ox-b mal ${/rech|^r$/i.test(a.condicion || '') ? 'on' : ''}" data-tg="condicion:Rechazado">Rechazado</button></div><input type="hidden" name="condicion" value="${/rech|^r$/i.test(a.condicion || '') ? 'Rechazado' : 'Aprobado'}"></div>
      <label class="nx-f"><span>Observaciones</span><textarea name="observaciones" rows="2" maxlength="500">${esc(a.observaciones || '')}</textarea></label>${motivoField(edit)}`, async (fd) => {
      const keys = ['hora', 'linea', 'humedadPepa', 'presentacion', ...GRAN.map(([k]) => 'gr_' + k), ...CUBO_DEF.map(([k]) => 'df_' + k), 'materiaExtrana', 'impurezas', 'tostado', ...ORG.map(([k]) => 'org_' + k), 'condicion', 'observaciones'];
      const d = pick(fd, keys);
      for (const [k, v] of Object.entries(d)) if ((k.startsWith('gr_') || k.startsWith('df_')) && num(v) === null) throw new Error(`Valor no numérico en ${k}.`);
      const head = p?.head || {}; d.productor = head.productor; d.producto = head.producto; d.lote = head.lote; d.cliente = head.cliente; d.fecha = head.fecha;
      await push('cubo', (p || await ensureDia())?.proceso, d, needMotivo(fd, edit));
    });
    const f = q('#giForm');
    f.querySelectorAll('[data-tg]').forEach((b) => b.onclick = () => { const [name, val] = b.dataset.tg.split(':'); const inp2 = f.querySelector(`[name="${name}"]`); if (inp2) inp2.value = val; b.parentElement.querySelectorAll('[data-tg]').forEach((x) => x.classList.toggle('on', x === b)); });
    bindVoz();
  }

  const vozBox = () => `<div class="cg-voz"><div class="cg-voz-h"><button type="button" class="cg-mic" id="giMic"><span>🎤</span><b>Dictar</b></button><p>Toca y habla: <i>«4 a 5, 120 gramos; 5 a 6, 80; rancidez 2»</i>. Las casillas se llenan solas.</p></div><div class="cg-voz-t" id="giVozT" hidden></div></div>`;
  function bindVoz() {
    const mic = q('#giMic'); if (!mic || !vozNumeros) return;
    const campos = [...GRAN.map(([k, l]) => ['gr_' + k, [l.replace('(-)', 'menos de ').replace('+', 'más de ')]]), ...CUBO_DEF.map(([k, l]) => ['df_' + k, [l.toLowerCase()]]), ['materiaExtrana', ['materia extraña']], ['impurezas', ['impurezas']], ['humedadPepa', ['humedad']]];
    try { vozNumeros(mic, form(), campos, q('#giVozT')); } catch (e) { console.warn('voz GI', e); }
  }
  async function ensureDia() { let g = grupos(); let p = g.find((x) => x.proceso === sel) || g[0]; if (!p) { await push('proc', procKey(`${today()}-cubos`), { fecha: today() }); await new Promise((r) => setTimeout(r, 10)); g = grupos(); p = g[0]; } sel = p.proceso; return p; }

  function live(evs) { const rep = new Set(), anul = new Set(); for (const e of evs) { if (e.data?.reemplaza) rep.add(e.data.reemplaza); if (e.kind === 'anul') anul.add(e.data?.ref); } return evs.filter((e) => !rep.has(e.id) && !anul.has(e.id) && e.kind !== 'anul'); }
  function grupos() {
    const evs = live(events); const map = new Map();
    for (const e of evs) if (e.kind === 'proc') { const g = map.get(e.proceso) || { proceso: e.proceso, head: {}, cubos: [] }; g.head = { ...e.data }; map.set(e.proceso, g); }
    for (const e of evs) if (e.kind === 'cubo') { const g = map.get(e.proceso) || { proceso: e.proceso, head: { fecha: e.data.fecha }, cubos: [] }; (g.cubos ||= []).push({ ...e.data, id: e.id, by: e.by }); map.set(e.proceso, g); }
    const arr = [...map.values()].map((g) => ({ ...g, cubos: (g.cubos || []).sort((a, b) => String(a.hora).localeCompare(String(b.hora))) }));
    arr.sort((a, b) => String(b.head.fecha || '').localeCompare(String(a.head.fecha || '')));
    return arr;
  }
  const rowCubo = (id) => { for (const g of grupos()) { const r = (g.cubos || []).find((x) => x.id === id); if (r) return [g, r]; } return [null, null]; };

  const hecho = (hora, titulo, estado, malo, detalle, acciones) => `<article class="cg-hecho"><time>${esc(hora || '—')}</time><div class="cg-carta"><div class="cg-ch"><b>${titulo}</b>${estado ? `<span class="cg-est ${malo ? 'mal' : ''}">${estado}</span>` : ''}</div>${detalle ? `<p>${detalle}</p>` : ''}<div class="cg-acts">${acciones}</div></div></article>`;
  const waBtn = (id) => `<button type="button" class="cg-act wa" data-wa="${esc(id)}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z"/></svg>WhatsApp + imagen</button>`;
  const editBtns = (id) => W() ? `<button type="button" class="cg-act" data-fe="${esc(id)}">Corregir</button><button type="button" class="cg-act mal" data-fa="${esc(id)}">Anular</button>` : '';

  function body() {
    const g = grupos(); let p = g.find((x) => x.proceso === sel) || g[0];
    const h = p?.head || {}, pend = pendingOwn();
    const aviso = pend.length ? `<section class="cg-pend ${pend.find((e) => e._err) ? 'mal' : ''}" role="status"><div><b>${pend.length} registro(s) de este teléfono sin subir</b><span>${navigator.onLine ? 'Subiendo…' : 'Sin internet: se suben solos al volver la señal.'}</span></div><button type="button" id="giSubir">Subir ahora</button></section>` : '';
    const daySel = g.length ? `<select class="cg-daysel" id="giDaySel" aria-label="Día">${g.map((x) => `<option value="${esc(x.proceso)}" ${x.proceso === p?.proceso ? 'selected' : ''}>${x.head.fecha === today() ? 'Hoy' : esc(dmy(x.head.fecha))}${x.head.cliente ? ' · ' + esc(x.head.cliente) : ''}</option>`).join('')}${W() ? '<option value="__nuevo">Otro día o cliente…</option>' : ''}</select>` : '<b>Sin día de proceso</b>';
    const list = p ? (p.cubos.length ? `<div class="cg-tiempo">${[...p.cubos].reverse().map((a) => { const rech = /rech|^r$/i.test(a.condicion || ''), nc = cuboNC(a); const mal = rech || nc.length; return hecho(hhmm(a.hora), `Cubos · línea ${esc(a.linea ?? '—')}`, rech ? 'Rechazado' : nc.length ? 'Organoléptico NC' : 'Aprobado', mal, `Total ${fmt(cuboGranTotal(a))} g · defectos ${fmt(cuboDefTotal(a), 2)} g${nc.length ? ' · NC: ' + esc(nc.join(', ')) : ''}`, `${waBtn(a.id)}${editBtns(a.id)}`); }).join('')}</div>` : '<p class="cg-vacio">Aún no hay registros este día.</p>') : '<p class="cg-vacio">Crea un día de proceso para empezar.</p>';
    return `${aviso}<div class="cg-cols"><div class="cg-col1">
      <section class="cg-dia"><span class="cg-cal" aria-hidden="true"><b>${esc(String(h.fecha || today()).slice(8, 10))}</b><small>${['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][Number(String(h.fecha || today()).slice(5, 7)) - 1] || ''}</small></span>
        <span class="cg-dia-t">${daySel}<small>${h.productor ? esc(h.productor) : h.cliente ? esc(h.cliente) : 'cliente sin indicar'} · ${h.lote ? 'lote ' + esc(h.lote) : 'lote sin indicar'}</small></span>
        ${W() ? `<button type="button" class="cg-dia-ed" id="giEditDia">${p ? 'Editar' : 'Nuevo día'}</button>` : ''}</section>
      <section class="cg-foco"><p>Selección de cubos · ${GI_VER.cubo.cod} v${GI_VER.cubo.v}</p><h2>${p ? `${p.cubos.length} registros este día` : 'Primero crea el día'}</h2>${W() ? `<div class="cg-foco-a"><button type="button" class="cg-foco-b" id="giAdd">Registrar cubo</button><div class="cg-foco-o"><button type="button" id="giDictar">🎤 Dictar</button></div></div>` : ''}</section>
      ${h.granCliente ? `<details class="cg-param" open><summary>Especificación del cliente</summary><p class="nx-muted">${esc(h.granCliente)}</p></details>` : ''}
    </div><div class="cg-col2"><h3 class="cg-listh">Cubos de hoy</h3>${list}</div></div>`;
  }
  function render() {
    const l = q('#giLive'), pend = pendingOwn().length, offline = !navigator.onLine;
    if (l) { l.classList.toggle('off', offline); l.classList.toggle('wait', !offline && pend > 0); l.innerHTML = offline ? `<i></i>Sin internet${pend ? ` · ${pend} por subir` : ''}` : pend ? `<i></i>Subiendo ${pend}…` : '<i></i>En vivo'; }
    q('#giBody').innerHTML = body(); bind();
  }
  function bind() {
    const b = q('#giBody');
    q('#giDaySel') && (q('#giDaySel').onchange = (e) => { if (e.target.value === '__nuevo') { e.target.value = sel; return openProc(); } sel = e.target.value; render(); });
    q('#giEditDia') && (q('#giEditDia').onclick = () => { const p = grupos().find((x) => x.proceso === sel); p ? openProc(p) : openProc(); });
    q('#giAdd') && (q('#giAdd').onclick = async () => { const p = await ensureDia(); openCubo(p); });
    q('#giDictar') && (q('#giDictar').onclick = async () => { const p = await ensureDia(); openCubo(p); setTimeout(() => q('#giMic')?.click(), 120); });
    q('#giSubir') && (q('#giSubir').onclick = async () => { q('#giSubir').disabled = true; await syncOut(); await pull(); });
    b.querySelectorAll('[data-wa]').forEach((x) => x.onclick = () => compartir(x.dataset.wa));
    b.querySelectorAll('[data-fe]').forEach((x) => x.onclick = () => { const [gg, r] = rowCubo(x.dataset.fe); if (r) openCubo(gg, r); });
    b.querySelectorAll('[data-fa]').forEach((x) => x.onclick = () => anular(x.dataset.fa));
  }
  function anular(id) {
    const [g, row] = rowCubo(id); if (!row) return;
    openDialog(`<h3>Anular registro</h3><p class="nx-muted">Se marca como anulado (no se borra; queda el historial, BRC).</p>${inp('motivo', 'Motivo (obligatorio)', '', 'required maxlength="500"')}`, async (fd) => { const m = String(fd.get('motivo') || '').trim(); if (m.length < 5) throw new Error('Escribe el motivo (mínimo 5 letras).'); await push('anul', g.proceso, { ref: id, motivo: m }); }, 'Anular');
  }
  function compartir(id) {
    const [g, row] = rowCubo(id); if (!row) return;
    const base = `Cubos ${dmy(g.head.fecha)} ${hhmm(row.hora).replace(':', 'h')}`;
    const txt = `Grandes Industrias · Selección de cubos\n${g.head.productor || g.head.cliente || ''} · lote ${g.head.lote || '—'}\n${dmy(g.head.fecha)} ${hhmm(row.hora)}\nTotal ${fmt(cuboGranTotal(row))} g · defectos ${fmt(cuboDefTotal(row), 2)} g\nCondición: ${/rech/i.test(row.condicion || '') ? 'Rechazado' : 'Aprobado'}\n${GI_VER.cubo.cod} v${GI_VER.cubo.v} · ACC Global Food`;
    let png = null, foto = null;
    openDialog(`<h3>Compartir por WhatsApp</h3><p class="nx-muted">Se abre el menú de compartir del teléfono: eliges WhatsApp, el chat y confirmas. No se envía nada solo.</p>
      <div class="cg-imgprev" id="giPrev"><i>Armando la imagen…</i></div><button type="button" class="nx-btn" id="giDl">Descargar imagen</button> <label class="nx-link cg-ownphoto">📷 Usar foto de portada<input type="file" accept="image/*" id="giFoto" hidden></label>
      <p class="nx-sec">Texto que va con la imagen</p><pre class="cg-wtxt">${esc(txt)}</pre>`, async () => {
      if (!png) throw new Error('Espera a que termine de armarse la imagen.');
      const file = new File([png], `${base}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: txt }); return; } catch (e) { if (e?.name === 'AbortError') throw new Error('Envío cancelado.'); } }
      if (api.download) api.download(png, `${base}.png`); else { const el = document.createElement('a'); el.href = URL.createObjectURL(png); el.download = `${base}.png`; el.click(); }
      window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener');
    }, '🟢 Abrir WhatsApp');
    q('#giDl').onclick = () => { if (!png) return; if (api.download) api.download(png, `${base}.png`); else { const el = document.createElement('a'); el.href = URL.createObjectURL(png); el.download = `${base}.png`; el.click(); } };
    const build = async () => {
      png = null; const prev = q('#giPrev'); if (!prev) return; prev.innerHTML = '<i>Armando la imagen…</i>';
      const { svg, w, h } = cuboCardSvg(g.head, row, { foto, logo: null });
      const img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('No se pudo dibujar la imagen.')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0);
      png = await new Promise((ok) => c.toBlob(ok, 'image/png'));
      prev.innerHTML = ''; const im = new Image(); im.src = URL.createObjectURL(png); prev.appendChild(im);
    };
    q('#giFoto').onchange = async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { foto = await new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(f); }); await build(); } catch (er) { alert(er.message); } };
    build().catch((e) => { const pv = q('#giPrev'); if (pv) pv.innerHTML = `<b class="bad">${esc(e.message)}</b>`; });
  }
  function summary() { const g = grupos(); const hoy = g.find((x) => x.head.fecha === today()); const cubos = hoy?.cubos || []; const rech = cubos.filter((a) => /rech/i.test(a.condicion || '') || cuboNC(a).length).length; return { hay: !!cubos.length, n: cubos.length, rech, pendientes: pendingOwn().length }; }

  void loadLocal().then(render); void pull();
  return { refresh: () => { void loadLocal().then(render); void pull(); render(); }, summary, sync: () => pull() };
}
