// 11-12-2026 · Proceso Congelado (cereza congelada), en vivo como NSC.
// Recepción de materia prima (DC-CL-001a), tinas de la línea (RG-CL-079) y producto terminado (RG-CL-078).
// Eventos solo se agregan en piscinasEventos (modulo:'congelado'); corregir o anular crea un evento nuevo con motivo.

/* ── Especificación DC-CL-001a · Cereza fresca para congelado (v0, 12-01-2026) ── */
export const CG_DEF_MP = [
  ['desvColor', 'Desviación de color', 8, 1], ['sobremadurez', 'Sobre madurez', 2, 2], ['inmaduro', 'Inmaduro', 2, 2], ['mellizas', 'Mellizas', 1, 2],
  ['medialuna', 'Medialuna', 1, 2], ['blanda', 'Blanda', 2, 2], ['machucon', 'Machucón', 2, 2], ['pitting', 'Pitting', 2, 2], ['russet', 'Russet', 1, 2],
  ['deshidratada', 'Deshidratada', 1, 2], ['cicatriz', 'Cicatriz', 1, 2], ['frutoDoble', 'Fruto doble', 1, 2], ['hijuelo', 'Hijuelo', 1, 2],
  ['podridos', 'Frutos podridos', 1, 3], ['heridaAbierta', 'Herida abierta', 2, 3], ['insectoPajaro', 'Daño de insecto y/o pájaro', 1, 3], ['hongo', 'Hongo', 1, 3]
];
export const CG_SUMAS = [[1, 'Desviación de color (punto 1)', 8], [2, 'Puntos 2 al 13', 5], [3, 'Puntos 14 al 17', 3]];
export const CG_MP_OTROS = [
  ['descalibre', 'Descalibre', 20], ['pedCorto', 'Pedicelo corto', 2], ['pedDeshid', 'Pedicelo deshidratado', 2], ['materiaVegetal', 'Materia vegetal', 2]
];
/* ── RG-CL-078 · Producto terminado (límites de la planilla) ── */
export const CG_PT = [
  // [clave, etiqueta, corta, límite, tipo: 'max' | 'min' | null, unidad]
  ['cal20', 'Calibre > 20 mm', '>20', 95, 'min', '%'], ['pedicelo', 'Pedicelo', 'Pedic.', 5, 'max', 'un'], ['carozo', 'Carozo', 'Carozo', 3, 'max', 'un'],
  ['color', 'Desviación de color', 'Color', 10, 'max', '%'], ['sobremaduro', 'Sobremaduro', 'Sobrem.', 4, 'max', '%'], ['inmaduro', 'Inmaduro', 'Inmad.', 4, 'max', '%'],
  ['podrida', 'Fruta podrida (máx 8 por 13,2 kg)', 'Podrida', null, null, '%'], ['mellizas', 'Mellizas', 'Mellizas', 1, 'max', '%'], ['oxidado', 'Oxidado', 'Oxidado', null, null, '%'],
  ['aplastado', 'Aplastado y partido', 'Aplast.', 2, 'max', '%'], ['otros', 'Otros daños', 'Otros', 1, 'max', '%']
];
export const CG_CAJA_KG = 13.6;
/* ── Tinas de la línea (cuaderno de planta + confirmación 11-12-2026) ── */
export const CG_TINAS = {
  1: { quim: 'peracetico', ppm: [50, 100], ph: [3.0, 6.0], dosis: 'Peracético 1,5 L (refuerzo 500 ml)' },
  2: { quim: 'ascorbico', ph: [3.0, 5.5], dosis: 'Ascórbico 100 g' },
  3: { quim: 'ascorbico', ph: [3.0, 5.5], dosis: 'Ascórbico 5 kg (refuerzo 1 kg)' },
  4: { quim: 'ascorbico', ph: [3.0, 5.5], dosis: 'Ascórbico 2 y 2 kg (refuerzo 500 y 500 g)' },
  5: { quim: 'peracetico', ppm: [50, 100], dosis: 'Peracético 300 ml (refuerzo 100 ml)' },
  6: { quim: 'ascorbico', ph: [3.0, 5.5], dosis: 'Ascórbico 500 g (refuerzo 40 g)' }
};
export const CG_GOTAS_OK = 80; // ~80 gotas de HI3850C-0; menos = ascórbico bajo
export const CG_ESTACIONES = ['Tina 1', 'Cinta ancha de alimentación', 'Despalilladora', 'Tina 2', 'Cinta elevadora', 'Sortex', 'Cinta al calibrador', 'Calibrador Kerian', 'Descarozadoras', 'Tinas 3 y 4', 'Tina 6 y Tina 5', 'Envasado en cajas'];
const EST_TINA = { 1: 0, 2: 3, 3: 9, 4: 9, 5: 10, 6: 10 };

export const cgNum = (v) => { if (v === '' || v == null) return null; const n = Number(String(v).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n, d = 1) => n === null || n === undefined || !Number.isFinite(n) ? '—' : n.toLocaleString('es-CL', { minimumFractionDigits: 0, maximumFractionDigits: d });
const procKey = (v) => String(v ?? '').trim().replace(/\s+/g, '-').replace(/[^\w.-]/g, '').slice(0, 60);
const hhmm = (v) => { const m = String(v || '').match(/(\d{1,2})[:.h](\d{2})/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : String(v || ''); };
const dmy = (d) => { const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : String(d || ''); };

/** Evalúa una medición de tina: devuelve { ok, motivos[] }. */
export function cgTinaEval(m) {
  const t = CG_TINAS[m.tina]; const motivos = [];
  if (!t) return { ok: null, motivos };
  const ppm = cgNum(m.peracetico), ph = cgNum(m.ph), gotas = cgNum(m.gotas);
  if (t.ppm && ppm !== null && (ppm < t.ppm[0] || ppm > t.ppm[1])) motivos.push(`Peracético ${fmt(ppm)} ppm (rango ${t.ppm[0]}–${t.ppm[1]})`);
  if (t.ph && ph !== null && (ph < t.ph[0] || ph > t.ph[1])) motivos.push(`pH ${fmt(ph, 2)} (rango ${fmt(t.ph[0])}–${fmt(t.ph[1])})`);
  if (t.quim === 'ascorbico' && gotas !== null && gotas < CG_GOTAS_OK) motivos.push(`Ascórbico bajo: ${gotas} gotas (≈${CG_GOTAS_OK}); agregar ascórbico`);
  const medido = (t.ppm ? ppm !== null : false) || (t.ph ? ph !== null : false) || gotas !== null;
  return { ok: medido ? motivos.length === 0 : null, motivos };
}
/** Recepción MP: sumas por grupo y resultado según DC-CL-001a. Brix fuera de < 16° queda como alerta, no rechaza (por confirmar). */
export function cgMpEval(d) {
  const motivos = [], alertas = [];
  const sum = { 1: 0, 2: 0, 3: 0 };
  for (const [k, l, lim, g] of CG_DEF_MP) { const v = cgNum(d[k]); if (v === null) continue; sum[g] += v; if (v > lim) motivos.push(`${l} ${fmt(v)}% (máx ${lim}%)`); }
  for (const [g, l, lim] of CG_SUMAS) if (sum[g] > lim) motivos.push(`${l}: ${fmt(sum[g])}% (máx ${lim}%)`);
  for (const [k, l, lim] of CG_MP_OTROS) { const v = cgNum(d[k]); if (v !== null && v > lim) motivos.push(`${l} ${fmt(v)}% (máx ${lim}%)`); }
  const brix = cgNum(d.brix); if (brix !== null && brix >= 16) alertas.push(`Brix ${fmt(brix)}° (especificación < 16°)`);
  const hum = cgNum(d.humedad); if (hum !== null && (hum < 80 || hum > 85)) alertas.push(`Humedad ${fmt(hum)}% (especificación 80–85%)`);
  return { ok: motivos.length === 0, motivos, alertas, sum };
}
/** Producto terminado: fuera de límite por parámetro. */
export function cgPtEval(a) {
  const fuera = [];
  for (const [k, l, , lim, tipo] of CG_PT) { const v = cgNum(a[k]); if (v === null || !tipo) continue; if (tipo === 'max' ? v > lim : v < lim) fuera.push(k); }
  return fuera;
}
/** Estado del día: procesos con encabezado vigente y eventos vivos (sin reemplazados ni anulados). */
export function cgState(events) {
  const dead = new Set(events.map((e) => e.reemplaza).filter(Boolean));
  const live = events.filter((e) => !dead.has(e.id) && e.kind !== 'anulacion').sort((a, b) => String(a.at).localeCompare(String(b.at)));
  const procs = new Map();
  const get = (k) => { if (!procs.has(k)) procs.set(k, { proceso: k, head: {}, mp: [], tinas: [], refuerzos: [], pt: [], pesos: [], ultimo: '' }); return procs.get(k); };
  for (const e of live) {
    const p = get(procKey(e.proceso));
    p.ultimo = e.at > p.ultimo ? e.at : p.ultimo;
    const row = { ...e.data, id: e.id, at: e.at, by: e.firmadoPor ? e.firmadoPor + ' ✍' : e.by, editado: !!e.reemplaza, motivo: e.motivo };
    if (e.kind === 'proceso') Object.assign(p.head, e.data);
    else if (e.kind === 'mp') p.mp.push(row);
    else if (e.kind === 'tina') p.tinas.push(row);
    else if (e.kind === 'refuerzo') p.refuerzos.push(row);
    else if (e.kind === 'pt') p.pt.push(row);
    else if (e.kind === 'peso') p.pesos.push(row);
  }
  const byHora = (a, b) => String(a.hora || '').localeCompare(String(b.hora || '')) || String(a.at).localeCompare(String(b.at));
  for (const p of procs.values()) [p.mp, p.tinas, p.refuerzos, p.pt, p.pesos].forEach((l) => l.sort(byHora));
  return [...procs.values()].sort((a, b) => String(b.head.fecha || '').localeCompare(String(a.head.fecha || '')) || String(b.ultimo).localeCompare(String(a.ultimo)));
}

/* ── Excel: celdas en la plantilla original (estilos, logo y combinaciones intactos) ── */
const colNum = (c) => c.split('').reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
const xmlEsc = (v) => String(v).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
export function setCell(xml, ref, value) {
  const [, col, row] = ref.match(/^([A-Z]+)(\d+)$/);
  const present = value !== '' && value != null;
  const numeric = present && typeof value === 'number' && Number.isFinite(value);
  const body = !present ? '' : numeric ? `<v>${value}</v>` : `<is><t xml:space="preserve">${xmlEsc(value)}</t></is>`;
  const type = !present ? '' : numeric ? ' t="n"' : ' t="inlineStr"';
  const cellRe = new RegExp(`<c r="${ref}"((?:\\s+(?!r=)[\\w:]+="[^"]*")*)\\s*(?:/>|>[\\s\\S]*?</c>)`);
  const m = xml.match(cellRe);
  if (m) { const attrs = m[1].replace(/\s+t="[^"]*"/, ''); return xml.replace(cellRe, `<c r="${ref}"${attrs}${type}>${body}</c>`); }
  if (!present) return xml;
  const cell = `<c r="${ref}"${type}>${body}</c>`;
  const rowRe = new RegExp(`<row r="${row}"([^>]*?)(/>|>([\\s\\S]*?)</row>)`);
  const rm = xml.match(rowRe);
  if (!rm) { // fila nueva en su lugar
    const rows = [...xml.matchAll(/<row r="(\d+)"/g)]; const after = rows.find((x) => Number(x[1]) > Number(row));
    const tag = `<row r="${row}">${cell}</row>`;
    return after ? xml.slice(0, after.index) + tag + xml.slice(after.index) : xml.replace('</sheetData>', tag + '</sheetData>');
  }
  const inner = rm[3] || '';
  const cells = [...inner.matchAll(/<c r="([A-Z]+)\d+"/g)]; const next = cells.find((x) => colNum(x[1]) > colNum(col));
  const newInner = next ? inner.slice(0, next.index) + cell + inner.slice(next.index) : inner + cell;
  return xml.replace(rowRe, `<row r="${row}"${rm[1]}>${newInner}</row>`);
}
async function fillTemplate(bytes, JSZip, cells, sheetName) {
  const zip = await JSZip.loadAsync(bytes);
  const path = 'xl/worksheets/sheet' + (zip.file('xl/worksheets/sheet3.xml') ? '3' : '1') + '.xml';
  let xml = await zip.file(path).async('string');
  for (const [ref, v] of Object.entries(cells)) xml = setCell(xml, ref, v);
  zip.file(path, xml);
  if (sheetName) { const wb = await zip.file('xl/workbook.xml').async('string'); zip.file('xl/workbook.xml', wb.replace(/(<sheet [^>]*name=")[^"]*(")/, `$1${xmlEsc(sheetName.slice(0, 31))}$2`).replace(/'[^']*'!\$A\$1/, `'${xmlEsc(sheetName.slice(0, 31))}'!$A$1`)); }
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}
const frac = (v) => { const n = cgNum(v); return n === null ? '' : Math.round(n * 100) / 10000; };
const n0 = (v) => { const n = cgNum(v); return n === null ? '' : n; };
/** RG-CL-078: 24 análisis por planilla; si hay más se arma otra hoja (archivo) con el resto. */
export async function buildRg078(bytes, p, JSZip, parte = 0, firmas = {}) {
  const h = p.head, rows = p.pt.slice(parte * 24, parte * 24 + 24);
  const cells = {
    A5: `PRODUCTO: ${h.producto || 'FROZEN CHERRY'}`, M5: `DIA DE PROCESO: ${dmy(h.fecha)}`,
    A6: `FECHA ENVASADO: ${dmy(h.fechaEnvasado)}`, M6: `LOTE CLIENTE: ${h.loteCliente || ''}`,
    A7: `FECHA VENCIMIENTO: ${dmy(h.fechaVencimiento)}`, M7: `LOTE INTERNO: ${h.loteInterno || ''}`,
    A8: `N° ESPECIFICACIÓN: ${h.especificacion || ''}`, M8: `CLIENTE: ${h.cliente || ''}`
  };
  for (let i = 0; i < 24; i++) {
    const r = 12 + i, a = rows[i] || {};
    const cal = cgNum(a.cal20);
    Object.assign(cells, {
      [`A${r}`]: n0(a.linea), [`B${r}`]: a.hora ? hhmm(a.hora) : '', [`C${r}`]: n0(a.brix), [`D${r}`]: n0(a.tcaja),
      [`E${r}`]: frac(a.cal20), [`G${r}`]: cal === null ? '' : Math.round((100 - cal) * 100) / 10000,
      [`I${r}`]: n0(a.pedicelo), [`K${r}`]: n0(a.carozo), [`M${r}`]: frac(a.color), [`N${r}`]: frac(a.sobremaduro), [`P${r}`]: frac(a.inmaduro),
      [`R${r}`]: frac(a.podrida), [`T${r}`]: frac(a.mellizas), [`V${r}`]: frac(a.oxidado), [`X${r}`]: frac(a.aplastado), [`Z${r}`]: frac(a.otros)
    });
  }
  const pcols = ['C', 'D', 'E', 'G', 'I', 'K', 'M', 'O', 'Q', 'S', 'U', 'W', 'Y'];
  const pesos = parte === 0 ? p.pesos : [];
  pcols.forEach((c, i) => { cells[`${c}37`] = pesos[i] ? `${fmt(cgNum(pesos[i].peso), 2)} KG` : ''; cells[`${c}38`] = pesos[i + 13] ? `${fmt(cgNum(pesos[i + 13].peso), 2)} KG` : ''; });
  const extra = p.pt.length > 24 ? ` · Planilla ${parte + 1} de ${Math.ceil(p.pt.length / 24)}` : '';
  cells.A41 = [h.observaciones, extra.slice(3)].filter(Boolean).join(' · ');
  cells.A50 = firmas.realizado || ''; cells.W50 = firmas.verificado || '';
  return fillTemplate(bytes, JSZip, cells, `RG-CL-078 ${dmy(h.fecha)}`);
}
/** RG-CL-079: 20 mediciones por planilla; refuerzos y bins van a observaciones. */
export async function buildRg079(bytes, p, JSZip, parte = 0, firmas = {}) {
  const rows = p.tinas.slice(parte * 20, parte * 20 + 20), cells = {};
  for (let i = 0; i < 20; i++) {
    const r = 7 + i, m = rows[i];
    const ev = m ? cgTinaEval(m) : null;
    Object.assign(cells, {
      [`B${r}`]: m ? dmy(m.fecha || p.head.fecha) : '', [`C${r}`]: m ? hhmm(m.hora) : '', [`D${r}`]: m ? `Tina ${m.tina}` : '',
      [`E${r}`]: m && cgNum(m.gotas) !== null ? `${m.gotas} gotas` : '', [`F${r}`]: m && cgNum(m.peracetico) !== null ? `${fmt(cgNum(m.peracetico))} ppm` : '',
      [`G${r}`]: m && cgNum(m.ph) !== null ? fmt(cgNum(m.ph), 2) : '', [`H${r}`]: !ev || ev.ok === null ? '' : ev.ok ? 'APROBADO' : 'RECHAZADO'
    });
  }
  const ref = parte === 0 ? p.refuerzos.map((r) => `${hhmm(r.hora)} ${r.tina === 'bins' ? 'Bins de bandejas' : 'Tina ' + r.tina} ${r.cantidad} ${r.quimico}`).join('; ') : '';
  cells.B29 = ref ? `Refuerzos: ${ref}` : '';
  cells.B30 = parte === 0 ? (p.head.obsTinas || '') : '';
  cells.B33 = firmas.realizado || ''; cells.F33 = firmas.verificado || '';
  return fillTemplate(bytes, JSZip, cells, `RG-CL-079 ${dmy(p.head.fecha)}`);
}

/* ═════════════ Vista ═════════════ */
export function mountCongelado(host, api) {
  let events = [], sel = '', tab = 'pt', mode = 'procesos', lastPull = 0, busy = false, err = '';
  const q = (s) => host.querySelector(s);
  const who = () => api.user()?.displayName || api.user()?.email || '';
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '_' + Math.random().toString(36).slice(2));
  const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Santiago' });
  const nowHM = () => new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Santiago' });
  const W = () => api.canWrite();
  /* Sin internet: primero en este equipo (IndexedDB) y se sube al volver la señal. */
  const LDB = 'acc-congelado-v1';
  const ldb = () => new Promise((ok, no) => { const r = indexedDB.open(LDB, 1); r.onupgradeneeded = () => r.result.createObjectStore('events', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const lput = async (rows) => { if (!rows.length) return; const d = await ldb(); await new Promise((ok, no) => { const tx = d.transaction('events', 'readwrite'); rows.forEach((r) => tx.objectStore('events').put(r)); tx.oncomplete = ok; tx.onerror = () => no(tx.error); }); };
  const lall = async () => { const d = await ldb(); return new Promise((ok, no) => { const r = d.transaction('events').objectStore('events').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
  let syncing = false;
  const pendingOwn = () => events.filter((e) => e._local && e.owner === api.user()?.uid);
  async function syncOut() {
    if (syncing || !navigator.onLine || !api.user()) return;
    syncing = true;
    try {
      for (const e of pendingOwn().sort((a, b) => String(a.at).localeCompare(String(b.at)))) {
        const { _local, _err, ...wire } = e;
        try { await api.push(e.id, wire); delete e._local; delete e._err; await lput([e]); } catch (x) { e._err = String(x.message || x).slice(0, 160); await lput([e]); break; }
      }
    } finally { syncing = false; render(); }
  }
  async function push(kind, proceso, data, extra = {}) {
    if (!W()) throw new Error('Tu perfil es de solo lectura.');
    if (api.ensureFirma) await api.ensureFirma();
    const tk = api.firma?.() || '';
    const ev = { id: newId(), at: new Date().toISOString(), by: api.firmante?.() || who(), owner: api.user()?.uid, kind, proceso: procKey(proceso), data, ...extra, ...(tk ? { _firma: tk } : {}), _local: true };
    await lput([ev]); events.push(ev); void syncOut(); return ev;
  }

  host.innerHTML = `<div class="nx cg">
    <div class="pp-head"><div class="pp-title"><p class="pp-crumb">Procesos</p><h1>Cereza congelada <span class="nx-live" id="cgLive"><i></i>En vivo</span></h1>
      <p class="pp-sub">Recepción (DC-CL-001a), tinas de la línea (RG-CL-079) y producto terminado (RG-CL-078). Se ve en todos los equipos apenas se guarda.</p></div>
      <div class="pp-actions"><button type="button" class="primary" id="cgNew">+ Nuevo día de proceso</button></div>
    </div>
    <nav class="nx-tabs" role="tablist"><button type="button" data-mode="procesos" class="on">Procesos</button><button type="button" data-mode="linea">Línea y tinas</button><button type="button" data-mode="guia">Medir ascórbico</button><button type="button" data-mode="spec">Especificación</button></nav>
    <div id="cgBody"></div>
    <dialog class="nx-dialog" id="cgDialog"><form method="dialog" id="cgForm"></form></dialog>
  </div>`;
  const dlg = () => q('#cgDialog'), form = () => q('#cgForm');
  host.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => { mode = b.dataset.mode; host.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('on', x === b)); render(); });
  q('#cgNew').onclick = () => openProc();

  function openDialog(html, onSave, okText = 'Guardar') {
    form().innerHTML = html + `<div class="nx-dfoot"><span class="nx-err" id="cgErr"></span><button value="cancel" class="nx-btn" formnovalidate>Cancelar</button><button value="ok" class="nx-btn nx-primary" id="cgOk">${okText}</button></div>`;
    form().onsubmit = async (ev) => {
      if (ev.submitter?.value !== 'ok') return;
      ev.preventDefault(); const b = q('#cgOk'); b.disabled = true;
      try { await onSave(new FormData(form())); dlg().close(); render(); } catch (e) { q('#cgErr').textContent = e.message || String(e); } finally { b.disabled = false; }
    };
    if (!dlg().open) dlg().showModal();
    setTimeout(() => form().querySelector('input:not([type=hidden]),select')?.focus(), 30);
  }
  const inp = (n, l, v = '', a = '', unit = '') => `<label class="nx-f"><span>${l}${unit ? ` <small>${unit}</small>` : ''}</span><input name="${n}" value="${esc(v)}" ${a}></label>`;
  const num = (n, l, v, unit = '', extra = '') => inp(n, l, v ?? '', `inputmode="decimal" autocomplete="off" ${extra}`, unit);
  const motivoField = (edit) => edit ? `<div class="nx-dgrid">${inp('motivo', 'Motivo de la corrección (obligatorio, BRC)', '', 'required maxlength="500"')}</div>` : '';
  const needMotivo = (fd, edit) => { const m = String(fd.get('motivo') || '').trim(); if (edit && m.length < 5) throw new Error('Escribe el motivo de la corrección (mínimo 5 letras).'); return edit ? { reemplaza: edit.id, motivo: m } : {}; };
  const pick = (fd, keys) => Object.fromEntries(keys.map((k) => [k, String(fd.get(k) ?? '').trim()]).filter(([, v]) => v !== ''));

  function openProc(p) {
    const h = p?.head || {};
    openDialog(`<h3>${p ? 'Datos del día de proceso' : 'Nuevo día de proceso'}</h3><p class="nx-muted">Encabezado de la planilla RG-CL-078.</p>
      <div class="nx-dgrid">${inp('fecha', 'Día de proceso', h.fecha || today(), 'type="date" required')}${inp('cliente', 'Cliente', h.cliente, 'required')}
      ${inp('producto', 'Producto', h.producto || 'FROZEN CHERRY')}${inp('loteCliente', 'Lote cliente', h.loteCliente)}${inp('loteInterno', 'Lote interno', h.loteInterno)}
      ${inp('fechaEnvasado', 'Fecha envasado', h.fechaEnvasado || h.fecha || today(), 'type="date"')}${inp('fechaVencimiento', 'Fecha vencimiento', h.fechaVencimiento, 'type="date"')}
      ${inp('especificacion', 'N° especificación', h.especificacion)}${inp('variedad', 'Variedad', h.variedad)}</div>
      <label class="nx-f"><span>Observaciones (van al final de la planilla)</span><textarea name="observaciones" rows="2" maxlength="1000">${esc(h.observaciones || '')}</textarea></label>`, async (fd) => {
      const d = pick(fd, ['fecha', 'cliente', 'producto', 'loteCliente', 'loteInterno', 'fechaEnvasado', 'fechaVencimiento', 'especificacion', 'variedad', 'observaciones']);
      const key = p ? p.proceso : procKey(`${d.fecha}-${d.cliente}`);
      if (!p && cgState(events).some((x) => x.proceso === key)) throw new Error('Ya existe ese día de proceso para ese cliente.');
      await push('proceso', key, d); sel = key; mode = 'procesos';
    });
  }
  function openPt(p, edit) {
    const a = edit || {};
    openDialog(`<h3>${edit ? 'Corregir análisis' : 'Análisis producto terminado'}</h3><p class="nx-muted">Muestra de 13,2 kg. Los % se escriben como número (ej. 2 = 2%).</p>
      <div class="nx-dgrid">${inp('hora', 'Hora', a.hora || nowHM(), 'type="time" required')}${num('linea', 'Línea', a.linea ?? 1)}${num('brix', 'Brix', a.brix, '°')}${num('tcaja', 'T° caja', a.tcaja, '°C')}</div>
      <div class="nx-dgrid">${CG_PT.map(([k, l, , lim, tipo, u]) => num(k, l, a[k], (u === 'un' ? 'unid.' : '%') + (tipo ? ` · ${tipo === 'max' ? 'máx' : 'mín'} ${lim}` : ''))).join('')}</div>
      <p class="nx-muted">Calibre &lt; 20 mm se calcula solo (100 − calibre &gt; 20).</p>${motivoField(edit)}`, async (fd) => {
      const d = pick(fd, ['hora', 'linea', 'brix', 'tcaja', ...CG_PT.map(([k]) => k)]);
      for (const [k, v] of Object.entries(d)) if (k !== 'hora' && cgNum(v) === null) throw new Error(`Valor no numérico en ${k}.`);
      await push('pt', p.proceso, { ...d, fecha: p.head.fecha }, needMotivo(fd, edit));
    });
  }
  function openPeso(p) {
    openDialog(`<h3>Peso de cajas</h3><p class="nx-muted">Objetivo ${fmt(CG_CAJA_KG)} kg. Puedes anotar varias separadas por espacio (ej. 13,6 13,7 13,6).</p>
      <div class="nx-dgrid">${inp('hora', 'Hora', nowHM(), 'type="time" required')}${inp('pesos', 'Pesos (kg)', '', 'required inputmode="decimal" autocomplete="off"')}</div>`, async (fd) => {
      const list = String(fd.get('pesos')).trim().split(/[\s;]+/).map(cgNum).filter((x) => x !== null);
      if (!list.length) throw new Error('Escribe al menos un peso.');
      for (const peso of list) await push('peso', p.proceso, { hora: hhmm(fd.get('hora')), peso });
    });
  }
  function openTina(p, edit, tinaN) {
    const a = edit || {}; const t0 = a.tina || tinaN || 1;
    openDialog(`<h3>${edit ? 'Corregir medición' : 'Medición de tina'}</h3>
      <div class="nx-dgrid">${inp('hora', 'Hora', a.hora || nowHM(), 'type="time" required')}<label class="nx-f"><span>N° de tina</span><select name="tina" id="cgTinaSel">${Object.keys(CG_TINAS).map((n) => `<option value="${n}" ${String(n) === String(t0) ? 'selected' : ''}>Tina ${n} · ${CG_TINAS[n].quim === 'peracetico' ? 'Peracético' : 'Ascórbico'}</option>`).join('')}</select></label></div>
      <div class="nx-dgrid" id="cgTinaFields"></div><p class="nx-muted" id="cgTinaHint"></p>${motivoField(edit)}`, async (fd) => {
      const n = Number(fd.get('tina')); const d = { ...pick(fd, ['hora', 'peracetico', 'ph', 'gotas']), tina: n, fecha: p.head.fecha };
      if (!['peracetico', 'ph', 'gotas'].some((k) => d[k] !== undefined)) throw new Error('Anota al menos una medición.');
      await push('tina', p.proceso, d, needMotivo(fd, edit));
    });
    const fields = () => {
      const n = Number(q('#cgTinaSel').value), t = CG_TINAS[n];
      q('#cgTinaFields').innerHTML = (t.quim === 'peracetico' ? num('peracetico', 'Ácido peracético', a.peracetico, `ppm · ${t.ppm[0]}–${t.ppm[1]}`) : num('gotas', 'Ácido ascórbico', a.gotas, `gotas HI3850C-0 · ≈${CG_GOTAS_OK}`)) + num('ph', 'pH', a.ph, t.ph ? `${fmt(t.ph[0])}–${fmt(t.ph[1])}` : '');
      q('#cgTinaHint').textContent = `${t.dosis}.`;
    };
    q('#cgTinaSel').onchange = fields; fields();
  }
  function openRefuerzo(p) {
    openDialog(`<h3>Refuerzo / adición</h3><div class="nx-dgrid">${inp('hora', 'Hora', nowHM(), 'type="time" required')}
      <label class="nx-f"><span>Dónde</span><select name="tina">${Object.keys(CG_TINAS).map((n) => `<option value="${n}">Tina ${n}</option>`).join('')}<option value="bins">Bins de bandejas</option></select></label>
      ${inp('cantidad', 'Cantidad', '', 'required placeholder="ej. 500 ml · 1 kg"')}<label class="nx-f"><span>Químico</span><select name="quimico"><option>Peracético</option><option>Ascórbico</option><option>Cambio de agua</option></select></label></div>`, async (fd) => {
      await push('refuerzo', p.proceso, pick(fd, ['hora', 'tina', 'cantidad', 'quimico']));
    }, 'Guardar refuerzo');
  }
  function openMp(p, edit) {
    const a = edit || {};
    openDialog(`<h3>${edit ? 'Corregir recepción' : 'Recepción materia prima'} <small>DC-CL-001a</small></h3>
      <div class="nx-dgrid">${inp('hora', 'Hora', a.hora || nowHM(), 'type="time" required')}${inp('productor', 'Productor / campo', a.productor, 'required')}${inp('guia', 'Guía / lote', a.guia)}${inp('variedad', 'Variedad', a.variedad)}${num('brix', 'Brix', a.brix, '° · < 16')}${num('humedad', 'Humedad', a.humedad, '% · 80–85')}</div>
      <p class="nx-sec">Calibre (%)</p><div class="nx-dgrid">${num('c20_24', '20–24 mm', a.c20_24, '%')}${num('c24_28', '24–28 mm', a.c24_28, '%')}${num('c28', '28 + mm', a.c28, '%')}${CG_MP_OTROS.map(([k, l, lim]) => num(k, l, a[k], `% · máx ${lim}`)).join('')}</div>
      <p class="nx-sec">Defectos (%)</p><div class="nx-dgrid">${CG_DEF_MP.map(([k, l, lim], i) => num(k, `${i + 1}. ${l}`, a[k], `máx ${lim}`)).join('')}</div>${motivoField(edit)}`, async (fd) => {
      const keys = ['hora', 'productor', 'guia', 'variedad', 'brix', 'humedad', 'c20_24', 'c24_28', 'c28', ...CG_MP_OTROS.map(([k]) => k), ...CG_DEF_MP.map(([k]) => k)];
      await push('mp', p.proceso, pick(fd, keys), needMotivo(fd, edit));
    });
  }
  function anular(p, row, kind) {
    openDialog(`<h3>Anular ${kind}</h3><p class="nx-muted">El registro queda en el historial como anulado.</p><div class="nx-dgrid">${inp('motivo', 'Motivo (obligatorio)', '', 'required maxlength="500"')}</div>`, async (fd) => {
      const m = String(fd.get('motivo') || '').trim(); if (m.length < 5) throw new Error('Escribe el motivo (mínimo 5 letras).');
      await push('anulacion', p.proceso, { motivo: m }, { reemplaza: row.id });
    }, 'Anular');
  }

  /* ── Render ── */
  const badge = (ok) => ok === null ? '<span class="cg-b na">—</span>' : ok ? '<span class="cg-b ok">Aprobado</span>' : '<span class="cg-b bad">Rechazado</span>';
  function render() {
    const procs = cgState(events);
    if (!sel && procs[0]) sel = procs[0].proceso;
    const live = q('#cgLive'), pend = pendingOwn().length, offline = !navigator.onLine || !!err;
    live.classList.toggle('off', offline); live.classList.toggle('wait', !offline && pend > 0);
    live.innerHTML = offline ? `<i></i>Sin internet${pend ? ` · ${pend} por subir` : ''}` : pend ? `<i></i>Subiendo ${pend}…` : '<i></i>En vivo';
    q('#cgNew').hidden = !W();
    const body = q('#cgBody');
    if (mode === 'guia') { body.innerHTML = guiaHtml(); bindGuia(); return; }
    if (mode === 'spec') { body.innerHTML = specHtml(); return; }
    const p = procs.find((x) => x.proceso === sel) || procs[0];
    if (mode === 'linea') { body.innerHTML = lineaHtml(p); bindLinea(p); return; }
    body.innerHTML = `<div class="nx-layout"><aside class="nx-procs">${procs.length ? `<div class="nx-plh">Días de proceso <span>${procs.length}</span></div>` + procs.slice(0, 40).map((x) => {
      const fuera = x.pt.filter((a) => cgPtEval(a).length).length, rech = x.tinas.filter((m) => cgTinaEval(m).ok === false).length;
      return `<button type="button" class="nx-proc ${x.proceso === p?.proceso ? 'on' : ''}" data-p="${esc(x.proceso)}"><b>${esc(dmy(x.head.fecha) || x.proceso)}</b><span>${esc(x.head.cliente || '—')}${x.head.loteCliente ? ' · ' + esc(x.head.loteCliente) : ''}</span><em class="${fuera || rech ? 'bad' : 'ok'}">${x.pt.length} análisis${fuera ? ` · ${fuera} fuera` : ''}${rech ? ` · ${rech} tina rech.` : ''}</em></button>`;
    }).join('') : `<div class="nx-empty"><b>Aún no hay días de proceso.</b><p>Toca «+ Nuevo día de proceso» para empezar.</p></div>`}</aside>
      <div>${p ? procHtml(p) : ''}</div></div>`;
    body.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { sel = b.dataset.p; render(); });
    if (p) bindProc(p);
  }
  function procHtml(p) {
    const h = p.head, w = W();
    const sub = [['pt', `Producto terminado · ${p.pt.length}`], ['tinas', `Tinas · ${p.tinas.length}`], ['mp', `Recepción MP · ${p.mp.length}`]];
    return `<div class="nx-card nx-head cg-head"><div class="nx-id"><span>Día de proceso</span><b>${esc(dmy(h.fecha))}</b>${w ? '<button type="button" class="nx-link" id="cgEditProc">✎ Editar datos</button>' : ''}</div>
      <dl class="cg-dl"><div><dt>Cliente</dt><dd>${esc(h.cliente || '—')}</dd></div><div><dt>Producto</dt><dd>${esc(h.producto || '—')}</dd></div><div><dt>Lote cliente</dt><dd>${esc(h.loteCliente || '—')}</dd></div><div><dt>Lote interno</dt><dd>${esc(h.loteInterno || '—')}</dd></div><div><dt>Envasado</dt><dd>${esc(dmy(h.fechaEnvasado) || '—')}</dd></div><div><dt>Vencimiento</dt><dd>${esc(dmy(h.fechaVencimiento) || '—')}</dd></div></dl>
      <div class="cg-dl-actions"><button type="button" class="nx-btn" data-x="078">⬇ Excel RG-CL-078</button><button type="button" class="nx-btn" data-x="079">⬇ Excel RG-CL-079</button><button type="button" class="nx-btn nx-dark" data-x="pdf">⬇ Informe PDF</button></div></div>
      <nav class="cg-sub">${sub.map(([k, l]) => `<button type="button" data-tab="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</nav>
      ${tab === 'pt' ? ptHtml(p) : tab === 'tinas' ? tinasHtml(p) : mpHtml(p)}`;
  }
  const acts = (kind, row) => W() ? `<span class="cg-acts"><button type="button" class="nx-link" data-ed="${kind}:${esc(row.id)}">Corregir</button><button type="button" class="nx-link bad" data-an="${kind}:${esc(row.id)}">Anular</button></span>` : '';
  function ptHtml(p) {
    const w = W();
    const rows = p.pt.map((a) => {
      const fuera = new Set(cgPtEval(a)); const cal = cgNum(a.cal20);
      return `<tr><td>${esc(hhmm(a.hora))}</td><td>${esc(a.linea ?? '')}</td><td>${fmt(cgNum(a.brix))}</td><td>${fmt(cgNum(a.tcaja))}</td><td class="${fuera.has('cal20') ? 'bad' : ''}">${fmt(cal)}</td><td>${cal === null ? '—' : fmt(100 - cal)}</td>${CG_PT.slice(1).map(([k]) => `<td class="${fuera.has(k) ? 'bad' : ''}">${fmt(cgNum(a[k]), 2)}</td>`).join('')}<td class="cg-by">${esc(a.by || '')}${a.editado ? ' · editado' : ''}</td><td>${acts('pt', a)}</td></tr>`;
    }).join('');
    const avg = (k) => { const v = p.pt.map((a) => cgNum(a[k])).filter((x) => x !== null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
    const pesos = p.pesos.map((x) => cgNum(x.peso)).filter((x) => x !== null), bajos = pesos.filter((x) => x < CG_CAJA_KG).length;
    const fueraTot = p.pt.filter((a) => cgPtEval(a).length).length;
    return `<div class="cg-kpis"><div><span>Análisis</span><b>${p.pt.length}</b></div><div><span>Fuera de límite</span><b class="${fueraTot ? 'bad' : ''}">${fueraTot}</b></div><div><span>Brix prom.</span><b>${fmt(avg('brix'))}</b></div><div><span>Calibre &gt;20 prom.</span><b>${fmt(avg('cal20'))}%</b></div><div><span>Cajas pesadas</span><b>${pesos.length}${bajos ? ` <small class="bad">${bajos} &lt; ${fmt(CG_CAJA_KG)}</small>` : ''}</b></div></div>
      ${w ? `<div class="cg-add"><button type="button" class="nx-btn nx-primary" id="cgAddPt">+ Análisis</button><button type="button" class="nx-btn" id="cgAddPeso">+ Peso de cajas</button></div>` : ''}
      <section class="nx-card"><h3>Análisis por hora <small>Rojo = fuera del límite de la planilla</small></h3>${p.pt.length ? `<div class="nx-tablewrap"><table class="nx-table cg-table"><thead><tr><th>Hora</th><th>Línea</th><th>Brix</th><th>T° caja</th><th>&gt;20</th><th>&lt;20</th>${CG_PT.slice(1).map(([, , c, lim, tipo]) => `<th>${c}${tipo ? `<small>${tipo === 'max' ? '≤' : '≥'}${lim}</small>` : ''}</th>`).join('')}<th>Registró</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="nx-muted">Sin análisis todavía.</p>'}</section>
      ${pesos.length ? `<section class="nx-card"><h3>Peso caja producto terminado <small>objetivo ${fmt(CG_CAJA_KG)} kg</small></h3><div class="cg-pesos">${p.pesos.map((x) => `<span class="${cgNum(x.peso) < CG_CAJA_KG ? 'bad' : ''}" title="${esc(hhmm(x.hora))}">${fmt(cgNum(x.peso), 2)}</span>`).join('')}</div></section>` : ''}`;
  }
  function tinasHtml(p) {
    const w = W();
    const last = Object.keys(CG_TINAS).map((n) => [n, [...p.tinas].reverse().find((m) => String(m.tina) === n)]);
    return `<div class="cg-tinas">${last.map(([n, m]) => { const ev = m ? cgTinaEval(m) : null; return `<button type="button" class="cg-tina ${!ev || ev.ok === null ? '' : ev.ok ? 'ok' : 'bad'}" data-tn="${n}" ${w ? '' : 'disabled'}><b>Tina ${n}</b><span>${CG_TINAS[n].quim === 'peracetico' ? 'Peracético' : 'Ascórbico'}</span><em>${m ? `${esc(hhmm(m.hora))} · ${ev.ok === null ? 'sin dato' : ev.ok ? 'OK' : 'Rechazada'}` : 'Sin medir'}</em></button>`; }).join('')}</div>
      <div class="cg-aviso">🔁 <b>Cambio de agua</b> tinas 2, 5 y 6 en la colación · <b>Bins de bandejas</b>: peracético 100 ml, 2 veces al día.</div>
      ${w ? `<div class="cg-add"><button type="button" class="nx-btn nx-primary" id="cgAddTina">+ Medición</button><button type="button" class="nx-btn" id="cgAddRef">+ Refuerzo / adición</button></div>` : ''}
      <section class="nx-card"><h3>Mediciones PPM <small>RG-CL-079</small></h3>${p.tinas.length ? `<div class="nx-tablewrap"><table class="nx-table"><thead><tr><th>Hora</th><th>Tina</th><th>Ascórbico</th><th>Peracético</th><th>pH</th><th>Resultado</th><th>Registró</th><th></th></tr></thead><tbody>${p.tinas.map((m) => { const ev = cgTinaEval(m); return `<tr><td>${esc(hhmm(m.hora))}</td><td>Tina ${esc(m.tina)}</td><td>${cgNum(m.gotas) === null ? '—' : esc(m.gotas) + ' gotas'}</td><td>${cgNum(m.peracetico) === null ? '—' : fmt(cgNum(m.peracetico)) + ' ppm'}</td><td>${fmt(cgNum(m.ph), 2)}</td><td>${badge(ev.ok)}${ev.motivos.length ? `<small class="cg-why">${esc(ev.motivos.join(' · '))}</small>` : ''}</td><td class="cg-by">${esc(m.by || '')}${m.editado ? ' · editado' : ''}</td><td>${acts('tina', m)}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="nx-muted">Sin mediciones todavía. Toca una tina para medirla.</p>'}</section>
      ${p.refuerzos.length ? `<section class="nx-card"><h3>Refuerzos y adiciones</h3><ul class="cg-ref">${p.refuerzos.map((r) => `<li><time>${esc(hhmm(r.hora))}</time><b>${r.tina === 'bins' ? 'Bins de bandejas' : 'Tina ' + esc(r.tina)}</b><span>${esc(r.cantidad)} · ${esc(r.quimico)}</span><em>${esc(r.by || '')}</em>${W() ? `<button type="button" class="nx-link bad" data-an="refuerzo:${esc(r.id)}">Anular</button>` : ''}</li>`).join('')}</ul></section>` : ''}`;
  }
  function mpHtml(p) {
    return `${W() ? `<div class="cg-add"><button type="button" class="nx-btn nx-primary" id="cgAddMp">+ Recepción</button></div>` : ''}
      ${p.mp.length ? p.mp.map((a) => { const ev = cgMpEval(a); return `<section class="nx-card cg-mp"><div class="cg-mp-h"><div><b>${esc(a.productor || '—')}</b><span>${esc(hhmm(a.hora))}${a.guia ? ' · ' + esc(a.guia) : ''}${a.variedad ? ' · ' + esc(a.variedad) : ''}</span></div>${badge(ev.ok)}</div>
        <div class="cg-sums">${CG_SUMAS.map(([g, l, lim]) => `<div class="${ev.sum[g] > lim ? 'bad' : ''}"><span>${l}</span><b>${fmt(ev.sum[g])}%</b><small>máx ${lim}%</small></div>`).join('')}<div><span>Brix</span><b>${fmt(cgNum(a.brix))}°</b><small>&lt; 16°</small></div><div><span>Descalibre</span><b>${fmt(cgNum(a.descalibre))}%</b><small>máx 20%</small></div></div>
        ${ev.motivos.length ? `<p class="cg-why bad">✘ ${esc(ev.motivos.join(' · '))}</p>` : ''}${ev.alertas.length ? `<p class="cg-why warn">⚠ ${esc(ev.alertas.join(' · '))}</p>` : ''}
        <p class="nx-muted">Registró ${esc(a.by || '—')}${a.editado ? ' · editado' : ''} ${acts('mp', a)}</p></section>`; }).join('') : '<section class="nx-card"><p class="nx-muted">Sin recepciones en este día. Se evalúan con la especificación DC-CL-001a.</p></section>'}`;
  }
  function bindProc(p) {
    const b = q('#cgBody');
    b.querySelectorAll('[data-tab]').forEach((x) => x.onclick = () => { tab = x.dataset.tab; render(); });
    q('#cgEditProc') && (q('#cgEditProc').onclick = () => openProc(p));
    q('#cgAddPt') && (q('#cgAddPt').onclick = () => openPt(p));
    q('#cgAddPeso') && (q('#cgAddPeso').onclick = () => openPeso(p));
    q('#cgAddTina') && (q('#cgAddTina').onclick = () => openTina(p));
    q('#cgAddRef') && (q('#cgAddRef').onclick = () => openRefuerzo(p));
    q('#cgAddMp') && (q('#cgAddMp').onclick = () => openMp(p));
    b.querySelectorAll('[data-tn]').forEach((x) => x.onclick = () => openTina(p, null, x.dataset.tn));
    const find = (list, id) => list.find((r) => r.id === id);
    b.querySelectorAll('[data-ed]').forEach((x) => x.onclick = () => { const [k, id] = x.dataset.ed.split(':'); if (k === 'pt') openPt(p, find(p.pt, id)); if (k === 'tina') openTina(p, find(p.tinas, id)); if (k === 'mp') openMp(p, find(p.mp, id)); });
    b.querySelectorAll('[data-an]').forEach((x) => x.onclick = () => { const [k, id] = x.dataset.an.split(':'); const l = { pt: p.pt, tina: p.tinas, mp: p.mp, refuerzo: p.refuerzos }[k]; anular(p, find(l, id), { pt: 'análisis', tina: 'medición', mp: 'recepción', refuerzo: 'refuerzo' }[k]); });
    b.querySelectorAll('[data-x]').forEach((x) => x.onclick = () => void exportar(p, x.dataset.x, x));
  }
  async function exportar(p, kind, btn) {
    if (kind === 'pdf') return printReport(p);
    const old = btn.textContent; btn.disabled = true; btn.textContent = 'Preparando…';
    try {
      if (!api.JSZip()) throw new Error('No se cargó la herramienta de Excel. Abre la app con conexión.');
      const bytes = await (await fetch(`assets/congelado/TEMPLATE_RG-CL-${kind}.xlsx`)).arrayBuffer();
      const total = kind === '078' ? Math.max(1, Math.ceil(p.pt.length / 24)) : Math.max(1, Math.ceil(p.tinas.length / 20));
      for (let i = 0; i < total; i++) {
        const out = kind === '078' ? await buildRg078(bytes, p, api.JSZip(), i, api.firmas?.(p)) : await buildRg079(bytes, p, api.JSZip(), i, api.firmas?.(p));
        const name = `RG-CL-${kind}_${dmy(p.head.fecha)}_${procKey(p.head.cliente || '')}${total > 1 ? `_${i + 1}de${total}` : ''}.xlsx`;
        api.download(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name);
      }
    } catch (e) { alert(e.message || String(e)); } finally { btn.disabled = false; btn.textContent = old; }
  }
  function printReport(p) {
    document.getElementById('nxPrintArea')?.remove();
    const box = document.createElement('div'); box.id = 'nxPrintArea';
    const hoy = new Date().toLocaleString('es-CL', { timeZone: 'America/Santiago', dateStyle: 'short', timeStyle: 'short' });
    const keep = tab; let html = '';
    for (const t of ['pt', 'tinas', 'mp']) { tab = t; html += `<h2 class="nxp-sec">${{ pt: 'Producto terminado · RG-CL-078', tinas: 'Tinas · RG-CL-079', mp: 'Recepción materia prima · DC-CL-001a' }[t]}</h2>` + ({ pt: ptHtml, tinas: tinasHtml, mp: mpHtml }[t])(p); }
    tab = keep;
    box.innerHTML = `<header class="nxp-head"><img src="assets/globalfood-logo.svg" alt="ACC Global Food"><div><b>Informe de calidad · Cereza congelada</b><span>${esc(dmy(p.head.fecha))} · ${esc(p.head.cliente || '')}${p.head.loteCliente ? ' · Lote ' + esc(p.head.loteCliente) : ''}</span></div><small>Emitido ${esc(hoy)}</small></header><div class="cg">${html}</div>${p.head.observaciones ? `<p><b>Observaciones:</b> ${esc(p.head.observaciones)}</p>` : ''}<footer class="nxp-foot">ACC Global Food SpA · Control de Calidad</footer>`;
    box.querySelectorAll('button, .cg-add, .cg-acts').forEach((n) => n.remove());
    document.body.appendChild(box); document.body.classList.add('nx-printing');
    const done = () => { box.remove(); document.body.classList.remove('nx-printing'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(() => window.print(), 60);
  }
  function lineaHtml(p) {
    const last = (n) => p ? [...p.tinas].reverse().find((m) => String(m.tina) === String(n)) : null;
    const st = CG_ESTACIONES.map((name, i) => {
      const tinas = Object.entries(EST_TINA).filter(([, e]) => e === i).map(([n]) => n);
      const marks = tinas.map((n) => { const m = last(n), ev = m ? cgTinaEval(m) : null; return `<span class="cg-tmark ${!ev || ev.ok === null ? '' : ev.ok ? 'ok' : 'bad'}">T${n}${m ? ' · ' + esc(hhmm(m.hora)) : ''}</span>`; }).join('');
      return `<li class="${tinas.length ? 'has' : ''}"><i>${i + 1}</i><div><b>${esc(name)}</b>${tinas.map((n) => `<small>${esc(CG_TINAS[n].dosis)}</small>`).join('')}${marks ? `<div class="cg-tm">${marks}</div>` : ''}</div></li>`;
    }).join('');
    return `<section class="nx-card"><h3>Línea de cereza congelada <small>${p ? 'Última medición de cada tina · ' + esc(dmy(p.head.fecha)) : 'Crea un día de proceso para ver las tinas'}</small></h3><ol class="cg-linea">${st}</ol></section>
      <section class="nx-card"><h3>Rangos de las tinas</h3><div class="nx-tablewrap"><table class="nx-table"><thead><tr><th>Tina</th><th>Químico</th><th>Dosis</th><th>Peracético</th><th>pH</th><th>Ascórbico</th></tr></thead><tbody>${Object.entries(CG_TINAS).map(([n, t]) => `<tr><td>Tina ${n}</td><td>${t.quim === 'peracetico' ? 'Peracético' : 'Ascórbico'}</td><td>${esc(t.dosis)}</td><td>${t.ppm ? `${t.ppm[0]}–${t.ppm[1]} ppm` : '—'}</td><td>${t.ph ? `${fmt(t.ph[0])}–${fmt(t.ph[1])}` : '—'}</td><td>${t.quim === 'ascorbico' ? `≈${CG_GOTAS_OK} gotas` : '—'}</td></tr>`).join('')}</tbody></table></div></section>`;
  }
  function bindLinea() {}
  function guiaHtml() {
    return `<section class="nx-card cg-guia"><h3>Medir ácido ascórbico <small>Kit Hanna HI3850</small></h3>
      <div class="cg-frascos"><div><i>1</i><b>HI3850A-0</b><span>1 ml</span></div><div><i>2</i><b>Almidón</b><span>Starch indicator · 4 gotas</span></div><div><i>3</i><b>HI3850C-0</b><span>se cuenta gota a gota</span></div></div>
      <ol class="cg-pasos"><li><b>Toma 50 ml de muestra</b> del agua de la tina.</li><li><b>Agrega 1 ml de HI3850A-0</b> (frasco 1) y <b>4 gotas de almidón</b> (frasco 2). Mezcla.</li><li><b>Agrega gotas de HI3850C-0</b> (frasco 3) una por una, contando, hasta que cambie el color.</li><li><b>Anota el número de gotas.</b> Lo normal es ≈ ${CG_GOTAS_OK} gotas. <b>Si da menos, está bajo</b>: hay que agregar un poco más de ácido ascórbico a la tina.</li></ol>
      <div class="cg-counter"><p>Contador de gotas</p><b id="cgDrops">0</b><div><button type="button" class="nx-btn" id="cgDropMinus">− 1</button><button type="button" class="nx-btn nx-primary cg-big" id="cgDropPlus">+ 1 gota</button><button type="button" class="nx-btn" id="cgDropReset">Reiniciar</button></div><p id="cgDropMsg" class="nx-muted">Toca «+ 1 gota» cada vez que cae una.</p></div></section>`;
  }
  function bindGuia() {
    let n = 0; const show = () => { q('#cgDrops').textContent = n; q('#cgDropMsg').textContent = n === 0 ? 'Toca «+ 1 gota» cada vez que cae una.' : n < CG_GOTAS_OK ? `Si cambió de color ahora: ${n} gotas → BAJO, agregar ascórbico.` : `${n} gotas → OK.`; };
    q('#cgDropPlus').onclick = () => { n++; show(); navigator.vibrate?.(15); }; q('#cgDropMinus').onclick = () => { n = Math.max(0, n - 1); show(); }; q('#cgDropReset').onclick = () => { n = 0; show(); };
  }
  function specHtml() {
    return `<section class="nx-card"><h3>Especificación técnica · Cereza fresca para congelado <small>DC-CL-001a · v0 · 12-01-2026</small></h3>
      <div class="nx-tablewrap"><table class="nx-table"><thead><tr><th>Parámetro</th><th>Tolerancia</th></tr></thead><tbody>
      <tr><td>Humedad</td><td>80–85%</td></tr><tr><td>Grados Brix</td><td>&lt; 16° Brix</td></tr><tr><td>Calibre fruta comercial</td><td>20–24 mm / 24–28 mm / 28 +</td></tr>
      ${CG_MP_OTROS.map(([, l, lim]) => `<tr><td>${l}</td><td>${lim}% máx.</td></tr>`).join('')}
      ${CG_DEF_MP.map(([, l, lim], i) => `<tr><td>${i + 1}. ${l}</td><td>${lim}% máx.</td></tr>`).join('')}
      <tr><td><b>Sumatoria de defectos</b></td><td>Punto 1 máx. 8% · puntos 2 al 13 máx. 5% · puntos 14 al 17 máx. 3%</td></tr></tbody></table></div>
      <p class="nx-muted">Microbiología: Salmonella en 25 g y E. coli según especificación. Pesticidas, metales pesados y micotoxinas: Reglamento Sanitario de los Alimentos. Embalaje: bins o bandejas limpias, rotulados con fecha de cosecha, variedad y calibre.</p></section>
      <section class="nx-card"><h3>Producto terminado · límites RG-CL-078</h3><div class="nx-tablewrap"><table class="nx-table"><tbody>${CG_PT.map(([, l, , lim, tipo, u]) => `<tr><td>${l}</td><td>${tipo ? `${tipo === 'max' ? 'máx.' : 'mín.'} ${lim} ${u === 'un' ? 'unid. en 13,2 kg' : '%'}` : 'registrar'}</td></tr>`).join('')}<tr><td>Peso caja</td><td>${fmt(CG_CAJA_KG)} kg</td></tr></tbody></table></div></section>`;
  }

  /* ── En vivo ── */
  let loaded = false;
  async function loadLocal() { if (loaded) return; loaded = true; try { const rows = await lall(); const m = new Map(events.map((e) => [e.id, e])); for (const r of rows) if (!m.has(r.id)) m.set(r.id, r); events = [...m.values()]; } catch (e) { console.warn('Congelado local', e); } }
  async function pull() {
    if (busy || !api.user()) return; busy = true;
    try {
      await loadLocal();
      if (!navigator.onLine) { err = 'offline'; return; }
      await syncOut();
      const rows = await api.pull(); const local = new Map(events.map((e) => [e.id, e])); const fresh = [];
      for (const r of rows) { const cur = local.get(r.id); if (!cur || cur._local) { local.set(r.id, r); fresh.push(r); } }
      events = [...local.values()]; void lput(fresh); lastPull = Date.now(); err = '';
    } catch (e) { err = e.message || String(e); } finally { busy = false; if (host.closest('.view')?.classList.contains('active-view') && !dlg().open) render(); }
  }
  window.addEventListener('online', () => { err = ''; void pull(); });
  setInterval(() => { if (pendingOwn().length) void syncOut(); if (host.closest('.view')?.classList.contains('active-view')) void pull(); }, 10000);
  return { refresh: () => { void loadLocal().then(render); void pull(); render(); } };
}
