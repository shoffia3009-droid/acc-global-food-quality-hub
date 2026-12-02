// 02-12-2026 · Proceso NSC en vivo (RG-CL-048 · Registro calidad nueces sin cáscara mecánica).
// Cada análisis (cada 20–30 min) se guarda como evento propio y aparece en todos los equipos sin recargar.
// Carga por foto: Gemini (Firebase AI Logic, plan gratuito) lee la ficha; la persona revisa y confirma.
// Eventos solo se agregan (colección nscEventos); una corrección o anulación referencia al evento anterior.

export const NSC_PRES = [
  ['halves', 'Halves (mitades)', 'Halves'],
  ['trozoGrande', 'Trozo grande', 'T. grande'],
  ['trozoMediano', 'Trozo mediano', 'T. mediano'],
  ['trozo6a9', 'Trozo 6 a 9 mm', '6–9 mm'],
  ['trozo3a6', 'Trozo 3 a 6 mm', '3–6 mm'],
  ['impurezas', 'Impurezas', 'Impurezas'],
  ['cascaraPepa', 'Cáscara + pepa', 'Cásc.+pepa'],
  ['bombones', 'Mitades unidas (bombones)', 'Bombones'],
  ['materiaExtrana', 'Materia extraña', 'M. extraña']
];

// Definiciones impresas en el formato RG-CL-048 (versión 3, 28-05-2024).
export const NSC_NORMA = [
  ['Mitad (halves)', 'Semilla separada en dos partes más o menos iguales e intactas, incluyendo aquellas a las que les falte hasta 12,5 % (1/8) de ésta, siempre y cuando mantenga su forma característica.'],
  ['Trozo grande', 'Fragmento de semilla que es retenido por un harnero de agujeros de 13 mm y que es más pequeño que una mitad de semilla.'],
  ['Trozo mediano', 'Fragmento de semilla que pasa por un harnero de agujeros de 13 mm y que es retenido por un harnero de agujeros de 9 mm de diámetro.'],
  ['Trozos 6 a 9', 'Fragmento de semilla que pasa a través de un harnero de agujeros de 9 mm de diámetro y es retenido por un harnero de agujeros de 6 mm.'],
  ['Trozos 3 a 6', 'Fragmento de semilla que pasa a través de un harnero de agujeros de 6 mm y es retenido por un harnero de agujeros de 3 mm.']
];

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const nscNum = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const t = String(v ?? '').trim().replace(/\s/g, '').replace('%', '');
  if (!t || t === '-' || /^n\/?a$/i.test(t)) return null;
  // «10.080» (miles) y «3,2» (decimal) como se escriben en la ficha.
  const n = /^\d{1,3}(\.\d{3})+$/.test(t) ? Number(t.replace(/\./g, '')) : Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};
const fmt = (n, d = 1) => n === null || n === undefined || !Number.isFinite(n) ? '—' : n.toLocaleString('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d });
const procKey = (v) => String(v ?? '').replace(/[^\dA-Za-z-]/g, '');
const hhmm = (v) => { const m = String(v ?? '').trim().match(/^(\d{1,2})[:.,h ]?(\d{2})$/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : String(v ?? '').trim(); };

/** Calcula los % de presentación desde los gramos (si la ficha no los trae) y el total en gramos. */
export function nscAnalysis(a) {
  const g = {}, p = {};
  for (const [k] of NSC_PRES) { g[k] = nscNum(a.g?.[k]); p[k] = nscNum(a.p?.[k]); }
  const sum = NSC_PRES.reduce((s, [k]) => s + (g[k] || 0), 0);
  const total = nscNum(a.totalG) || sum || null;
  if (total) for (const [k] of NSC_PRES) if (p[k] === null && g[k] !== null) p[k] = Math.round(g[k] / total * 1000) / 10;
  return { ...a, hora: hhmm(a.hora), g, p, totalG: total, humedad: nscNum(a.humedad), mariposasKg: nscNum(a.mariposasKg) };
}

/** Estado vigente: aplica anulaciones y reemplazos sobre la lista de eventos. */
export function nscState(events) {
  const dead = new Set(events.map((e) => e.reemplaza).filter(Boolean));
  const live = events.filter((e) => !dead.has(e.id) && e.kind !== 'anulacion');
  const procs = new Map();
  for (const e of live.filter((x) => x.kind === 'proceso').sort((a, b) => String(a.at).localeCompare(String(b.at)))) {
    const k = procKey(e.proceso);
    procs.set(k, { ...(procs.get(k) || {}), ...e.data, proceso: k, headId: e.id, at: e.at });
  }
  for (const e of live) {
    const k = procKey(e.proceso);
    if (!k) continue;
    if (!procs.has(k)) procs.set(k, { proceso: k, at: e.at });
    const p = procs.get(k);
    p.analisis ||= []; p.pesajes ||= [];
    if (e.kind === 'analisis') p.analisis.push({ ...nscAnalysis(e.data), id: e.id, at: e.at, by: e.by });
    if (e.kind === 'pesaje') p.pesajes.push({ hora: hhmm(e.data.hora), peso: nscNum(e.data.peso), id: e.id, at: e.at, by: e.by });
    if (String(e.at) > String(p.last || '')) p.last = e.at;
  }
  for (const p of procs.values()) {
    p.analisis ||= []; p.pesajes ||= [];
    const order = (a, b) => String(a.fecha || '').localeCompare(String(b.fecha || '')) || String(a.hora).localeCompare(String(b.hora)) || String(a.at).localeCompare(String(b.at));
    p.analisis.sort(order); p.pesajes.sort(order);
  }
  return [...procs.values()].sort((a, b) => String(b.last || b.at).localeCompare(String(a.last || a.at)));
}

const avg = (xs) => { const v = xs.filter((x) => x !== null && x !== undefined && Number.isFinite(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

export const OCR_PROMPT = `Eres un digitador experto del Departamento de Calidad de ACC Global Food (Chile).
La imagen es el formato RG-CL-048 «Registro calidad nueces sin cáscara mecánica», llenado a mano. Puede venir girado.
Extrae SOLO lo que está escrito. No inventes ni completes datos. Si una celda está vacía, tachada o ilegible usa null.
Encabezado: productor, fecha (AAAA-MM-DD), lote, variedad, producto, n° de proceso (ej. «32.540» → "32540"), cliente, mercado (nacional, exportacion o servicio según la X).
Tabla de análisis: cada análisis ocupa DOS filas: la fila «Gr» (gramos) y la fila «%». Devuelve un objeto por análisis con:
calidad (ej. "Halves EL/L 40/60"), humedad (% pepa), hora ("HH:MM"), linea (ej. "4/3"), mariposasKg, g y p con las claves
halves, trozoGrande, trozoMediano, trozo6a9, trozo3a6, impurezas, cascaraPepa, bombones, materiaExtrana, y totalG (total en gramos de la fila Gr).
selladora: texto de la columna «Condición» (ej. "Gocopack 1").
Verificación de pesaje: lista de {hora, peso} (peso en gramos, «10.080» → 10080).
Observaciones: texto libre. realizadoPor: nombre escrito abajo.
Responde SOLO JSON con la forma:
{"encabezado":{"productor":null,"fecha":null,"lote":null,"variedad":null,"producto":null,"proceso":null,"cliente":null,"mercado":null},
 "analisis":[{"calidad":null,"humedad":null,"hora":null,"linea":null,"mariposasKg":null,"selladora":null,"totalG":null,
   "g":{"halves":null,"trozoGrande":null,"trozoMediano":null,"trozo6a9":null,"trozo3a6":null,"impurezas":null,"cascaraPepa":null,"bombones":null,"materiaExtrana":null},
   "p":{"halves":null,"trozoGrande":null,"trozoMediano":null,"trozo6a9":null,"trozo3a6":null,"impurezas":null,"cascaraPepa":null,"bombones":null,"materiaExtrana":null}}],
 "pesajes":[{"hora":null,"peso":null}],"observaciones":null,"realizadoPor":null}`;

const OCR_MODELS = ['gemini-flash-latest', 'gemini-3-flash-preview', 'gemini-flash-lite-latest'];

async function fileToPart(file) {
  // Reduce la foto (máx. 2000 px) para que viaje rápido desde la tablet.
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const data = c.toDataURL('image/jpeg', 0.85).split(',')[1];
  return { inlineData: { mimeType: 'image/jpeg', data } };
}

export async function nscOcr(file, { getApp, onStatus = () => {} } = {}) {
  const [{ getAI, getGenerativeModel, GoogleAIBackend }, part] = await Promise.all([import('https://www.gstatic.com/firebasejs/12.19.0/firebase-ai.js'), fileToPart(file)]);
  const ai = getAI(getApp(), { backend: new GoogleAIBackend() });
  let last;
  for (const model of OCR_MODELS) {
    for (let i = 0; i < 2; i++) {
      try {
        onStatus(`Leyendo la ficha… (${model})`);
        const m = getGenerativeModel(ai, { model, generationConfig: { temperature: 0, responseMimeType: 'application/json', maxOutputTokens: 8192 } });
        const r = await Promise.race([m.generateContent([OCR_PROMPT, part]), new Promise((_, j) => setTimeout(() => j(new Error('La lectura tardó demasiado')), 90000))]);
        const txt = r.response.text().replace(/^```(json)?|```$/g, '').trim();
        const out = JSON.parse(txt);
        if (!Array.isArray(out.analisis)) throw new Error('La respuesta no trae análisis');
        return out;
      } catch (e) {
        last = e;
        if (/40[34]|no longer|not found/i.test(String(e.message))) break;
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
  }
  throw new Error('No se pudo leer la ficha: ' + String(last?.message || last).slice(0, 180));
}

/* ───────────────────────── Interfaz ───────────────────────── */
export function mountNsc(host, api) {
  let events = [], sel = '', lastPull = 0, busy = false, err = '';
  const q = (s) => host.querySelector(s);
  const uid = () => api.user()?.uid;
  const who = () => api.user()?.displayName || api.user()?.email || '';
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '_' + Math.random().toString(36).slice(2));
  async function push(kind, proceso, data, extra = {}) {
    const ev = { id: newId(), at: new Date().toISOString(), by: who(), kind, proceso: procKey(proceso), data, ...extra };
    await api.push(ev.id, ev);
    events.push(ev);
    return ev;
  }

  host.innerHTML = `<div class="nx">
    <div class="nx-hero">
      <div><p class="nx-eye">PROCESOS · RG-CL-048</p><h1>Nuez sin cáscara <em>en vivo</em></h1>
      <p class="nx-sub">Cada análisis aparece apenas se guarda, en todos los equipos. Carga la ficha con una foto o digítala.</p></div>
      <div class="nx-actions"><span class="nx-live" id="nxLive"><i></i>En vivo</span>
        <label class="nx-btn nx-primary">📷 Cargar ficha (foto)<input type="file" accept="image/*" capture="environment" id="nxPhoto" hidden></label>
        <button type="button" class="nx-btn" id="nxNewProc">+ Nuevo proceso</button></div>
    </div>
    <div class="nx-procs" id="nxProcs"></div>
    <div id="nxView"></div>
    <dialog class="nx-dialog" id="nxDialog"><form method="dialog" id="nxDialogForm"></form></dialog>
  </div>`;

  function render() {
    const procs = nscState(events);
    if (!sel && procs[0]) sel = procs[0].proceso;
    const live = q('#nxLive');
    live.classList.toggle('off', !!err);
    live.innerHTML = err ? `<i></i>Sin conexión` : `<i></i>En vivo${lastPull ? ' · ' + new Date(lastPull).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''}`;
    q('#nxProcs').innerHTML = procs.length ? procs.slice(0, 12).map((p) => {
      const h = avg(p.analisis.map((a) => a.p.halves));
      const low = p.minHalves && h !== null && h < nscNum(p.minHalves);
      return `<button type="button" class="nx-proc${p.proceso === sel ? ' on' : ''}" data-proc="${esc(p.proceso)}">
        <small>Proceso</small><b>${esc(fmtProc(p.proceso))}</b><span>${esc(p.producto || p.analisis[0]?.calidad || '—')}</span>
        <em class="${low ? 'bad' : ''}">${h === null ? 'Sin análisis' : fmt(h) + ' % halves'}</em><u>${p.analisis.length} análisis${p.fecha ? ' · ' + esc(dmy(p.fecha)) : ''}</u></button>`;
    }).join('') : `<div class="nx-empty"><b>Aún no hay procesos.</b><span>Carga la foto de una ficha RG-CL-048 o crea un proceso nuevo.</span></div>`;
    host.querySelectorAll('[data-proc]').forEach((b) => b.onclick = () => { sel = b.dataset.proc; render(); });
    const p = procs.find((x) => x.proceso === sel);
    q('#nxView').innerHTML = p ? viewProc(p) : '';
    bindView(p);
  }
  const fmtProc = (k) => /^\d{4,}$/.test(k) ? Number(k).toLocaleString('es-CL') : k;
  const dmy = (d) => { const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : String(d || ''); };

  function viewProc(p) {
    const A = p.analisis, min = nscNum(p.minHalves);
    const hv = A.map((a) => a.p.halves), H = avg(hv), last = A[A.length - 1];
    const tg = avg(A.map((a) => a.p.trozoGrande)), hum = avg(A.map((a) => a.humedad));
    const pesos = p.pesajes.map((x) => x.peso).filter((x) => x), pesoAvg = avg(pesos);
    const under = min !== null ? A.filter((a) => a.p.halves !== null && a.p.halves < min).length : 0;
    const status = min === null ? '' : H === null ? '' : H >= min ? `<span class="nx-ok">Cumple · mínimo ${fmt(min)} %</span>` : `<span class="nx-bad">Bajo el mínimo de ${fmt(min)} %</span>`;
    const chart = A.length ? chartHalves(A, min) : '<p class="nx-muted">Sin análisis todavía.</p>';
    const rows = A.map((a, i) => `<tr class="${min !== null && a.p.halves !== null && a.p.halves < min ? 'low' : ''}">
      <td><b>${esc(a.hora || '—')}</b>${a.fecha && a.fecha !== p.fecha ? `<small>${esc(dmy(a.fecha))}</small>` : ''}</td><td>${esc(a.linea || '—')}</td><td>${esc(a.calidad || '—')}</td>
      <td class="n">${fmt(a.humedad)}</td>
      ${NSC_PRES.map(([k], j) => `<td class="n${j === 0 ? ' hv' : ''}">${a.p[k] === null ? '—' : fmt(a.p[k])}${a.g[k] !== null ? `<small>${fmt(a.g[k], a.g[k] % 1 ? 1 : 0)} g</small>` : ''}</td>`).join('')}
      <td class="n">${a.totalG === null ? '—' : fmt(a.totalG, 0) + ' g'}</td><td>${esc(a.selladora || '—')}</td>
      <td class="nx-by">${esc(a.by || '')}${api.canWrite() ? `<button type="button" class="nx-x" data-anular="${esc(a.id)}" title="Anular análisis">✕</button>` : ''}</td></tr>`).join('');
    return `<section class="nx-head">
      <div class="nx-id"><small>Proceso N°</small><b>${esc(fmtProc(p.proceso))}</b>${api.canWrite() ? '<button type="button" class="nx-link" id="nxEditProc">Editar datos</button>' : ''}</div>
      <dl class="nx-meta">${[['Producto', p.producto], ['Cliente', p.cliente], ['Productor', p.productor], ['Lote', p.lote], ['Variedad', p.variedad], ['Fecha', dmy(p.fecha)], ['Mercado', ({ nacional: 'Nacional', exportacion: 'Exportación', servicio: 'Servicio' })[p.mercado] || p.mercado]].map(([l, v]) => `<div><dt>${l}</dt><dd>${esc(v || '—')}</dd></div>`).join('')}</dl>
    </section>
    <section class="nx-kpis">
      <div class="nx-k main"><small>Halves (mariposa) promedio</small><b>${H === null ? '—' : fmt(H)}<i>%</i></b>${status}</div>
      <div class="nx-k"><small>Último análisis</small><b>${last ? fmt(last.p.halves) + '<i>%</i>' : '—'}</b><span>${last ? 'a las ' + esc(last.hora) + (last.linea ? ' · línea ' + esc(last.linea) : '') : ''}</span></div>
      <div class="nx-k"><small>Trozo grande promedio</small><b>${tg === null ? '—' : fmt(tg) + '<i>%</i>'}</b><span>Incluye mitades con más de 1/8 faltante</span></div>
      <div class="nx-k"><small>Humedad pepa</small><b>${hum === null ? '—' : fmt(hum) + '<i>%</i>'}</b></div>
      <div class="nx-k"><small>Análisis</small><b>${A.length}</b><span>${min !== null ? (under ? `${under} bajo el mínimo` : 'todos sobre el mínimo') : 'Define el mínimo del cliente'}</span></div>
      <div class="nx-k"><small>Peso caja promedio</small><b>${pesoAvg === null ? '—' : fmt(pesoAvg, 0) + '<i>g</i>'}</b><span>${pesos.length} pesajes</span></div>
    </section>
    <div class="nx-grid">
      <section class="nx-card nx-span2"><h3>Halves por análisis <small>% de mitades en la muestra${min !== null ? ' · línea naranja = mínimo del cliente' : ''}</small></h3>${chart}</section>
      <section class="nx-card nx-norma"><h3>Norma de presentación <small>RG-CL-048</small></h3>
        <p class="nx-rule"><b>¿Una 3/4 es mitad?</b> No. Solo es mitad si le falta <b>hasta 1/8 (12,5 %)</b> y conserva su forma. Una 3/4 se clasifica como <b>trozo grande</b>.</p>
        <dl>${NSC_NORMA.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('')}</dl></section>
    </div>
    <section class="nx-card"><div class="nx-cardhead"><h3>Análisis del proceso <small>% sobre la muestra · gramos debajo</small></h3>
      ${api.canWrite() ? '<div class="nx-row"><button type="button" class="nx-btn nx-dark" id="nxAddA">+ Análisis</button><button type="button" class="nx-btn" id="nxAddW">+ Pesaje</button></div>' : ''}</div>
      <div class="nx-tablewrap"><table class="nx-table"><thead><tr><th>Hora</th><th>Línea</th><th>Calidad</th><th class="n">Hum. %</th>${NSC_PRES.map(([, , s], j) => `<th class="n${j === 0 ? ' hv' : ''}">${s}</th>`).join('')}<th class="n">Muestra</th><th>Selladora</th><th></th></tr></thead>
      <tbody>${rows || `<tr><td colspan="${NSC_PRES.length + 7}" class="nx-muted">Sin análisis. Usa «+ Análisis» o carga la foto de la ficha.</td></tr>`}</tbody></table></div></section>
    ${p.pesajes.length ? `<section class="nx-card"><h3>Verificación de pesaje <small>gramos por caja</small></h3><div class="nx-pesos">${p.pesajes.map((w) => `<div><small>${esc(w.hora || '—')}</small><b>${fmt(w.peso, 0)} g</b>${api.canWrite() ? `<button type="button" class="nx-x" data-anular="${esc(w.id)}" title="Anular pesaje">✕</button>` : ''}</div>`).join('')}</div></section>` : ''}
    ${p.observaciones || p.realizadoPor ? `<section class="nx-card nx-obs"><h3>Observaciones</h3><p>${esc(p.observaciones || '—')}</p>${p.realizadoPor ? `<small>Realizado por: ${esc(p.realizadoPor)}</small>` : ''}</section>` : ''}`;
  }

  function chartHalves(A, min) {
    const W = 760, H = 230, L = 40, R = 34, T = 22, B = 34;
    const vals = A.map((a) => a.p.halves).filter((v) => v !== null);
    const lo = Math.max(0, Math.floor(Math.min(...vals, min ?? 100) / 5) * 5 - 5), hi = Math.min(100, Math.ceil(Math.max(...vals, min ?? 0) / 5) * 5 + 5);
    const x = (i) => L + (A.length === 1 ? (W - L - R) / 2 : i * (W - L - R) / (A.length - 1));
    const y = (v) => T + (hi - v) / (hi - lo || 1) * (H - T - B);
    const pts = A.map((a, i) => a.p.halves === null ? null : [x(i), y(a.p.halves), a]).filter(Boolean);
    const grid = [lo, (lo + hi) / 2, hi].map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="g"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${fmt(v, 0)}</text>`).join('');
    const minLine = min !== null ? `<line x1="${L}" x2="${W - R}" y1="${y(min)}" y2="${y(min)}" class="min"/><text x="${W - R}" y="${y(min) - 6}" text-anchor="end" class="minl">mínimo ${fmt(min)} %</text>` : '';
    const area = pts.length > 1 ? `<path class="a" d="M${pts[0][0]},${H - B} ${pts.map((p) => `L${p[0]},${p[1]}`).join(' ')} L${pts[pts.length - 1][0]},${H - B}Z"/>` : '';
    const line = pts.length > 1 ? `<path class="l" d="M${pts.map((p) => `${p[0]},${p[1]}`).join(' L')}"/>` : '';
    const step = Math.ceil(A.length / 14);
    return `<svg class="nx-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Porcentaje de halves por análisis">${grid}${minLine}${area}${line}
      ${pts.map(([px, py, a]) => `<g class="${min !== null && a.p.halves < min ? 'bad' : ''}"><circle cx="${px}" cy="${py}" r="5"/><text x="${px}" y="${py - 10}" text-anchor="middle" class="v">${fmt(a.p.halves)}</text><title>${esc(a.hora)} · ${fmt(a.p.halves)} % halves</title></g>`).join('')}
      ${A.map((a, i) => i % step ? '' : `<text x="${x(i)}" y="${H - 12}" text-anchor="middle" class="t">${esc(a.hora || '')}</text>`).join('')}</svg>`;
  }

  function bindView(p) {
    q('#nxAddA') && (q('#nxAddA').onclick = () => openAnalysis(p));
    q('#nxAddW') && (q('#nxAddW').onclick = () => openWeigh(p));
    q('#nxEditProc') && (q('#nxEditProc').onclick = () => openProc(p));
    host.querySelectorAll('[data-anular]').forEach((b) => b.onclick = async () => {
      const motivo = prompt('Motivo de la anulación (queda registrado):');
      if (!motivo) return;
      try { await push('anulacion', p.proceso, { motivo }, { reemplaza: b.dataset.anular }); render(); } catch (e) { alert(e.message || e); }
    });
  }

  /* ── Diálogos ── */
  const dlg = () => q('#nxDialog'), form = () => q('#nxDialogForm');
  function openDialog(html, onSave) {
    form().innerHTML = html + `<div class="nx-dfoot"><span class="nx-err" id="nxDErr"></span><button value="cancel" class="nx-btn" formnovalidate>Cancelar</button><button value="ok" class="nx-btn nx-primary" id="nxDOk">Guardar</button></div>`;
    form().onsubmit = async (ev) => {
      if (ev.submitter?.value !== 'ok') return;
      ev.preventDefault();
      const okBtn = q('#nxDOk'); okBtn.disabled = true;
      try { await onSave(new FormData(form())); dlg().close(); render(); } catch (e) { q('#nxDErr').textContent = e.message || String(e); } finally { okBtn.disabled = false; }
    };
    dlg().showModal();
  }
  const inp = (n, l, v = '', a = '') => `<label>${l}<input name="${n}" value="${esc(v ?? '')}" ${a}></label>`;
  function procFields(p = {}) {
    return `<div class="nx-dgrid">${inp('proceso', 'N° proceso', p.proceso, 'required inputmode="numeric"')}${inp('fecha', 'Fecha', p.fecha, 'type="date"')}${inp('producto', 'Producto', p.producto)}${inp('cliente', 'Cliente', p.cliente)}
      ${inp('productor', 'Productor', p.productor)}${inp('lote', 'Lote', p.lote)}${inp('variedad', 'Variedad', p.variedad)}
      <label>Mercado<select name="mercado">${[['', '—'], ['nacional', 'Nacional'], ['exportacion', 'Exportación'], ['servicio', 'Servicio']].map(([v, l]) => `<option value="${v}" ${p.mercado === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      ${inp('minHalves', 'Mínimo halves del cliente (%)', p.minHalves, 'type="number" step="0.1" min="0" max="100"')}</div>
      <label class="nx-full">Observaciones<textarea name="observaciones" rows="2">${esc(p.observaciones || '')}</textarea></label>`;
  }
  const procData = (fd) => { const d = {}; for (const k of ['fecha', 'producto', 'cliente', 'productor', 'lote', 'variedad', 'mercado', 'minHalves', 'observaciones']) { const v = String(fd.get(k) ?? '').trim(); if (v) d[k] = v; } return d; };
  function openProc(p) {
    openDialog(`<h2>${p ? 'Datos del proceso' : 'Nuevo proceso NSC'}</h2>${procFields(p || { fecha: new Date().toISOString().slice(0, 10) })}`, async (fd) => {
      const k = procKey(fd.get('proceso')); if (!k) throw new Error('Indica el N° de proceso.');
      await push('proceso', k, procData(fd)); sel = k;
    });
  }
  function analysisFields(a = {}) {
    return `<div class="nx-dgrid">${inp('hora', 'Hora', a.hora || new Date().toTimeString().slice(0, 5), 'required placeholder="HH:MM"')}${inp('linea', 'Línea', a.linea)}${inp('calidad', 'Calidad', a.calidad, 'placeholder="Halves EL/L 40/60"')}
      ${inp('humedad', 'Humedad pepa %', a.humedad, 'inputmode="decimal"')}${inp('mariposasKg', 'N° mariposas/kg', a.mariposasKg, 'inputmode="decimal"')}${inp('selladora', 'Selladora', a.selladora, 'placeholder="Gocopack 1"')}</div>
      <table class="nx-dtable"><thead><tr><th></th>${NSC_PRES.map(([, , s]) => `<th>${s}</th>`).join('')}<th>Total</th></tr></thead><tbody>
      <tr><th>Gramos</th>${NSC_PRES.map(([k]) => `<td><input name="g_${k}" value="${esc(a.g?.[k] ?? '')}" inputmode="decimal"></td>`).join('')}<td><input name="totalG" value="${esc(a.totalG ?? '')}" inputmode="decimal"></td></tr>
      <tr><th>%</th>${NSC_PRES.map(([k]) => `<td><input name="p_${k}" value="${esc(a.p?.[k] ?? '')}" inputmode="decimal"></td>`).join('')}<td></td></tr></tbody></table>
      <p class="nx-muted">Si dejas el % vacío se calcula desde los gramos.</p>`;
  }
  const analysisData = (fd) => {
    const d = { g: {}, p: {} };
    for (const k of ['hora', 'linea', 'calidad', 'humedad', 'mariposasKg', 'selladora', 'totalG']) { const v = String(fd.get(k) ?? '').trim(); if (v) d[k] = v; }
    for (const [k] of NSC_PRES) { const g = String(fd.get('g_' + k) ?? '').trim(), pc = String(fd.get('p_' + k) ?? '').trim(); if (g) d.g[k] = g; if (pc) d.p[k] = pc; }
    if (!d.hora) throw new Error('Indica la hora del análisis.');
    if (!Object.keys(d.g).length && !Object.keys(d.p).length) throw new Error('Ingresa al menos los gramos o el % de halves.');
    return d;
  };
  function openAnalysis(p) {
    openDialog(`<h2>Nuevo análisis · proceso ${esc(fmtProc(p.proceso))}</h2>${analysisFields({ linea: p.analisis.at(-1)?.linea, calidad: p.analisis.at(-1)?.calidad || p.producto, selladora: p.analisis.at(-1)?.selladora, totalG: p.analisis.at(-1)?.totalG })}`,
      async (fd) => { await push('analisis', p.proceso, { ...analysisData(fd), fecha: new Date().toISOString().slice(0, 10) }); });
  }
  function openWeigh(p) {
    openDialog(`<h2>Verificación de pesaje · proceso ${esc(fmtProc(p.proceso))}</h2><div class="nx-dgrid">${inp('hora', 'Hora', new Date().toTimeString().slice(0, 5), 'required')}${inp('peso', 'Peso (g)', '', 'required inputmode="numeric"')}</div>`,
      async (fd) => { const peso = nscNum(fd.get('peso')); if (!peso) throw new Error('Indica el peso en gramos.'); await push('pesaje', p.proceso, { hora: String(fd.get('hora')).trim(), peso, fecha: new Date().toISOString().slice(0, 10) }); });
  }

  /* ── Foto → OCR → revisión ── */
  q('#nxNewProc').onclick = () => { if (!api.canWrite()) return alert('Tu perfil es de consulta.'); openProc(null); };
  q('#nxPhoto').onchange = async (ev) => {
    const file = ev.target.files?.[0]; ev.target.value = '';
    if (!file) return;
    if (!api.canWrite()) return alert('Tu perfil es de consulta.');
    form().innerHTML = `<h2>Leyendo la ficha</h2><div class="nx-reading"><i></i><span id="nxOcrStatus">Preparando la foto…</span></div><p class="nx-muted">Tarda entre 20 y 60 segundos. Después revisas cada número antes de guardar.</p><div class="nx-dfoot"><button value="cancel" class="nx-btn">Cancelar</button></div>`;
    form().onsubmit = null; dlg().showModal();
    let out;
    try { out = await nscOcr(file, { getApp: api.getApp, onStatus: (t) => { const s = q('#nxOcrStatus'); if (s) s.textContent = t; } }); }
    catch (e) { form().innerHTML = `<h2>No se pudo leer la ficha</h2><p>${esc(e.message || e)}</p><p class="nx-muted">Prueba con una foto más nítida, de frente y con buena luz, o digita el análisis.</p><div class="nx-dfoot"><button value="cancel" class="nx-btn">Cerrar</button></div>`; return; }
    reviewOcr(out);
  };
  function reviewOcr(out) {
    const h = out.encabezado || {};
    const known = nscState(events).find((p) => p.proceso === procKey(h.proceso));
    // Fotos repetidas de la misma planilla: un análisis se identifica por su hora dentro del proceso.
    // Igual hora e iguales gramos/% → ya está (se omite). Igual hora con otros valores → «Corregir» reemplaza al guardado.
    const same = (x, a) => { const b = nscAnalysis(a); return NSC_PRES.every(([k]) => (x.g[k] ?? null) === (b.g[k] ?? null) && (b.p[k] === null || x.p[k] === b.p[k])); };
    const match = (a) => known?.analisis.find((x) => x.hora && x.hora === hhmm(a.hora));
    const seen = new Set();
    const A = (out.analisis || []).filter((a) => a && (a.hora || a.g?.halves || a.p?.halves)).filter((a) => { const k = hhmm(a.hora) + '|' + JSON.stringify(a.g || {}); if (seen.has(k)) return false; seen.add(k); return true; });
    const stat = A.map((a) => { const m = match(a); return !m ? { t: 'nuevo' } : same(m, a) ? { t: 'igual', id: m.id } : { t: 'distinto', id: m.id }; });
    const exists = (a) => stat[A.indexOf(a)].t !== 'nuevo';
    const nNew = stat.filter((x) => x.t === 'nuevo').length, nSame = stat.filter((x) => x.t === 'igual').length, nDiff = stat.filter((x) => x.t === 'distinto').length;
    const W = (out.pesajes || []).filter((w) => w && (w.hora || w.peso));
    openDialog(`<h2>Revisa lo que leyó la app</h2><p class="nx-muted">Corrige cualquier número antes de guardar.</p>
      ${known ? `<div class="nx-dupsum"><span class="new">${nNew} nuevo${nNew === 1 ? '' : 's'}</span><span class="same">${nSame} ya registrado${nSame === 1 ? '' : 's'} (se omite${nSame === 1 ? '' : 'n'})</span>${nDiff ? `<span class="diff">${nDiff} con la misma hora pero otros valores: marca «Corregir» si la foto nueva es la correcta</span>` : ''}</div>` : ''}
      <h4>Encabezado</h4>${procFields({ ...known, ...Object.fromEntries(Object.entries(h).filter(([, v]) => v !== null && v !== '')), proceso: procKey(h.proceso) || known?.proceso || '', observaciones: [out.observaciones, out.realizadoPor ? 'Realizado por: ' + out.realizadoPor : ''].filter(Boolean).join(' · ') || known?.observaciones })}
      <h4>Análisis (${A.length})</h4>
      <div class="nx-tablewrap"><table class="nx-dtable nx-review"><thead><tr><th>✓</th><th>Hora</th><th>Línea</th><th>Calidad</th><th>Hum.</th><th>Sellad.</th><th></th>${NSC_PRES.map(([, , s]) => `<th>${s}</th>`).join('')}<th>Total g</th></tr></thead><tbody>
      ${A.map((a, i) => { const st = stat[i], dup = st.t === 'igual'; return `<tr class="${st.t === 'igual' ? 'dup' : st.t === 'distinto' ? 'diff' : ''}"><td rowspan="2">${st.t === 'distinto' ? `<label class="nx-fix"><input type="checkbox" name="ok_${i}"> Corregir</label>` : `<input type="checkbox" name="ok_${i}" ${dup ? '' : 'checked'} title="${dup ? 'Ya registrado' : 'Guardar'}">`}${dup ? '<small>ya está</small>' : ''}</td>
        <td rowspan="2"><input name="a${i}_hora" value="${esc(hhmm(a.hora))}"></td><td rowspan="2"><input name="a${i}_linea" value="${esc(a.linea ?? '')}"></td><td rowspan="2"><input name="a${i}_calidad" value="${esc(a.calidad ?? '')}"></td><td rowspan="2"><input name="a${i}_humedad" value="${esc(a.humedad ?? '')}"></td><td rowspan="2"><input name="a${i}_selladora" value="${esc(a.selladora ?? '')}"></td>
        <th>g</th>${NSC_PRES.map(([k]) => `<td><input name="a${i}_g_${k}" value="${esc(a.g?.[k] ?? '')}"></td>`).join('')}<td rowspan="2"><input name="a${i}_totalG" value="${esc(a.totalG ?? '')}"></td></tr>
        <tr class="${dup ? 'dup' : ''}"><th>%</th>${NSC_PRES.map(([k]) => `<td><input name="a${i}_p_${k}" value="${esc(a.p?.[k] ?? '')}"></td>`).join('')}</tr>`; }).join('')}</tbody></table></div>
      ${W.length ? `<h4>Pesajes</h4><div class="nx-dgrid">${W.map((w, i) => `<label><span><input type="checkbox" name="wok_${i}" ${known?.pesajes.some((x) => x.hora === hhmm(w.hora)) ? '' : 'checked'}> ${esc(hhmm(w.hora) || 'Pesaje')}</span><input name="w${i}_peso" value="${esc(w.peso ?? '')}"><input type="hidden" name="w${i}_hora" value="${esc(hhmm(w.hora))}"></label>`).join('')}</div>` : ''}`,
      async (fd) => {
        const k = procKey(fd.get('proceso')); if (!k) throw new Error('Indica el N° de proceso.');
        const head = procData(fd), fecha = head.fecha || new Date().toISOString().slice(0, 10);
        const prev = known ? Object.fromEntries(['fecha', 'producto', 'cliente', 'productor', 'lote', 'variedad', 'mercado', 'minHalves', 'observaciones'].map((x) => [x, known[x] || ''])) : null;
        if (!prev || Object.entries(head).some(([x, v]) => String(prev[x] || '') !== v)) await push('proceso', k, head, { origen: 'foto' });
        let n = 0;
        for (let i = 0; i < A.length; i++) {
          if (!fd.get('ok_' + i)) continue;
          const d = { g: {}, p: {}, fecha, origen: 'foto' };
          for (const f of ['hora', 'linea', 'calidad', 'humedad', 'selladora', 'totalG']) { const v = String(fd.get(`a${i}_${f}`) ?? '').trim(); if (v) d[f] = v; }
          for (const [x] of NSC_PRES) { const g = String(fd.get(`a${i}_g_${x}`) ?? '').trim(), pc = String(fd.get(`a${i}_p_${x}`) ?? '').trim(); if (g) d.g[x] = g; if (pc) d.p[x] = pc; }
          await push('analisis', k, d, stat[i].t === 'distinto' ? { reemplaza: stat[i].id } : {}); n++;
        }
        for (let i = 0; i < W.length; i++) { if (!fd.get('wok_' + i)) continue; const peso = nscNum(fd.get(`w${i}_peso`)); if (peso) await push('pesaje', k, { hora: String(fd.get(`w${i}_hora`) || ''), peso, fecha, origen: 'foto' }); }
        sel = k;
        if (!n && !W.some((w, i) => fd.get('wok_' + i))) { if (!nNew && nSame) return; throw new Error('No marcaste ningún análisis para guardar.'); }
      });
  }

  /* ── En vivo ── */
  async function pull() {
    if (busy || !api.user()) return;
    busy = true;
    try {
      const rows = await api.pull();
      const local = new Map(events.map((e) => [e.id, e]));
      for (const r of rows) local.set(r.id, r);
      events = [...local.values()];
      lastPull = Date.now(); err = '';
    } catch (e) { err = e.message || String(e); }
    finally { busy = false; if (host.closest('.view')?.classList.contains('active-view') && !dlg().open) render(); }
  }
  setInterval(() => { if (host.closest('.view')?.classList.contains('active-view')) void pull(); }, 10000);
  return { refresh: () => { void pull(); render(); } };
}
