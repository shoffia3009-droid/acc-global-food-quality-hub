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
  ['podrida', 'Fruta podrida', 'Podrida %', null, null, '%'], ['podridaUn', 'Fruta podrida (unidades en 13,2 kg)', 'Podrida un', 8, 'max', 'un'], ['mellizas', 'Mellizas', 'Mellizas', 1, 'max', '%'], ['oxidado', 'Oxidado', 'Oxidado', null, null, '%'],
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
/** Qué hacer cuando una medición sale fuera (texto simple para el control). */
export function cgAccion(m) {
  const t = CG_TINAS[m.tina]; if (!t) return '';
  const out = [], ppm = cgNum(m.peracetico), ph = cgNum(m.ph), gotas = cgNum(m.gotas);
  if (t.ppm && ppm !== null && ppm < t.ppm[0]) out.push('Agrega el refuerzo de peracético y vuelve a medir en 15 minutos.');
  if (t.ppm && ppm !== null && ppm > t.ppm[1]) out.push('Peracético alto: agrega agua limpia o espera, y vuelve a medir antes de pasar fruta.');
  if (t.quim === 'ascorbico' && gotas !== null && gotas < CG_GOTAS_OK) out.push('Agrega ácido ascórbico a la tina y vuelve a medir en 15 minutos.');
  if (t.ph && ph !== null && (ph < t.ph[0] || ph > t.ph[1])) out.push('pH fuera de rango: revisa la dosificación y avisa a la Jefa de Calidad.');
  return out.join(' ');
}
export const CG_PT_ACCION = 'Avisa al jefe de línea, separa las cajas de esa hora y repite el análisis en la próxima toma.';

/** Recepción MP: sumas por grupo y resultado según DC-CL-001a. Brix fuera de < 16° queda como alerta, no rechaza (por confirmar). */
export function cgMpEval(d) {
  const motivos = [], alertas = [];
  const sum = { 1: 0, 2: 0, 3: 0 };
  for (const [k, l, lim, g] of CG_DEF_MP) { const v = cgNum(d[k]); if (v === null) continue; sum[g] += v; if (v > lim) motivos.push(`${l} ${fmt(v)}% (máx ${lim}%)`); }
  for (const [g, l, lim] of CG_SUMAS) if (sum[g] > lim) motivos.push(`${l}: ${fmt(sum[g])}% (máx ${lim}%)`);
  for (const [k, l, lim] of CG_MP_OTROS) { const v = cgNum(d[k]); if (v !== null && v > lim) motivos.push(`${l} ${fmt(v)}% (máx ${lim}%)`); }
  const brix = cgNum(d.brix), gerencia = brix !== null && brix >= 16;
  if (gerencia) alertas.push(`Brix ${fmt(brix)}° sobre la especificación (< 16°): lo aprueba o rechaza Gerencia`);
  const hum = cgNum(d.humedad); if (hum !== null && (hum < 80 || hum > 85)) alertas.push(`Humedad ${fmt(hum)}% (especificación 80–85%)`);
  return { ok: motivos.length === 0, motivos, alertas, sum, gerencia };
}
/** Producto terminado: fuera de límite por parámetro. */
export function cgPtEval(a) {
  const fuera = [];
  for (const [k, l, , lim, tipo] of CG_PT) { const v = cgNum(a[k]); if (v === null || !tipo) continue; if (tipo === 'max' ? v > lim : v < lim) fuera.push(k); }
  return fuera;
}
/* ── Carga por foto de las planillas en papel (Gemini, igual que NSC): se revisa antes de guardar ── */
const PT_KEYS = ['linea', 'hora', 'brix', 'tcaja', ...CG_PT.map(([k]) => k)];
export const CG_OCR_078 = `Eres un digitador de control de calidad. La imagen es la planilla RG-CL-078 «Registro calidad producto terminado cereza congelada», llenada a mano. Puede venir girada.
Extrae SOLO lo que está escrito. No inventes ni completes. Celda vacía, tachada o ilegible = null. Números tal como aparecen (coma decimal permitida).
Encabezado: producto, diaProceso (AAAA-MM-DD), fechaEnvasado (AAAA-MM-DD), fechaVencimiento (AAAA-MM-DD), loteCliente, loteInterno, especificacion, cliente.
Tabla (una fila por análisis), columnas de izquierda a derecha: LINEA, HORA, Brix, t°caja, CALIBRE >20, CALIBRE <20, PEDICELO, CAROZO, Desviación color, Sobremaduro, Inmaduro, Fruta podrida, Mellizas, Oxidado, Aplastado y partido, Otros daños.
Los porcentajes devuélvelos como número en % (si dice 0,02 o 2% como fracción del total, escribe el valor como está escrito; si está escrito "100%" devuelve 100).
Peso caja producto terminado: lista de pesos en kg (ej. "13,6 KG" → "13,6").
Observaciones: texto. realizadoPor y verificadoPor: nombres escritos.
Responde SOLO JSON: {"encabezado":{"producto":null,"diaProceso":null,"fechaEnvasado":null,"fechaVencimiento":null,"loteCliente":null,"loteInterno":null,"especificacion":null,"cliente":null},
"analisis":[{"linea":null,"hora":null,"brix":null,"tcaja":null,"cal20":null,"cal20menos":null,"pedicelo":null,"carozo":null,"color":null,"sobremaduro":null,"inmaduro":null,"podrida":null,"mellizas":null,"oxidado":null,"aplastado":null,"otros":null}],
"pesos":[null],"observaciones":null,"realizadoPor":null,"verificadoPor":null}`;
export const CG_OCR_079 = `Eres un digitador de control de calidad. La imagen es la planilla RG-CL-079 «Registros calidad medición PPM tinas» o una hoja de cuaderno con mediciones de tinas, llenada a mano. Puede venir girada.
Extrae SOLO lo escrito; vacío o ilegible = null. Por cada fila: fecha (AAAA-MM-DD), hora ("HH:MM"), tina (número 1 a 6), ascorbico (número de gotas o valor escrito), peracetico (ppm), ph.
Si la hoja trae adiciones/refuerzos de químicos por tina (ej. «1.500 ml Peracético 05:40»), devuélvelos en refuerzos: {hora, tina, cantidad (con unidad), quimico}.
Responde SOLO JSON: {"mediciones":[{"fecha":null,"hora":null,"tina":null,"ascorbico":null,"peracetico":null,"ph":null}],"refuerzos":[{"hora":null,"tina":null,"cantidad":null,"quimico":null}],"observaciones":null}`;
const OCR_MODELS = ['gemini-flash-latest', 'gemini-3-flash-preview', 'gemini-3.1-flash-lite-preview', 'gemini-flash-lite-latest'];
async function fileToPart(file) {
  const bmp = await createImageBitmap(file); const sc = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return { inlineData: { mimeType: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.88).split(',')[1] } };
}
export async function cgOcr(file, prompt, { getApp, onStatus = () => {} } = {}) {
  const [{ getAI, getGenerativeModel, GoogleAIBackend }, part] = await Promise.all([import('https://www.gstatic.com/firebasejs/12.19.0/firebase-ai.js'), fileToPart(file)]);
  const ai = getAI(getApp(), { backend: new GoogleAIBackend() }); const tried = [];
  for (const [i, model] of OCR_MODELS.entries()) {
    try {
      onStatus(i ? `Gemini ocupado, probando otro modelo (${i + 1} de ${OCR_MODELS.length})…` : 'Leyendo la planilla con Gemini…');
      const m = getGenerativeModel(ai, { model, generationConfig: { temperature: 0, responseMimeType: 'application/json', maxOutputTokens: 16384 } });
      const r = await Promise.race([m.generateContent([prompt, part]), new Promise((_, j) => setTimeout(() => j(new Error('tardó más de 60 s')), 60000))]);
      return JSON.parse(r.response.text().replace(/^```(json)?|```$/g, '').trim());
    } catch (e) { tried.push(`${model}: ${/high demand|overloaded|50[03]/i.test(String(e.message)) ? 'ocupado' : String(e.message).slice(0, 80)}`); }
  }
  throw new Error('Gemini no pudo leer la planilla ahora (' + tried.join(' · ') + '). Intenta de nuevo en unos minutos.');
}
/** Una fila leída de la foto → datos de análisis PT (porcentajes escritos como fracción 0,02 → 2). */
export function cgOcrPtRow(a) {
  const out = {};
  for (const k of PT_KEYS) { if (a[k] == null || a[k] === '') continue; out[k] = String(a[k]).trim(); }
  if (out.hora) out.hora = hhmm(out.hora);
  const pct = ['cal20', 'color', 'sobremaduro', 'inmaduro', 'podrida', 'mellizas', 'oxidado', 'aplastado', 'otros'];
  const fracs = pct.map((k) => cgNum(out[k])).filter((v) => v !== null);
  if (fracs.length && fracs.every((v) => v <= 1) && (cgNum(out.cal20) ?? 0) <= 1) for (const k of pct) { const v = cgNum(out[k]); if (v !== null) out[k] = String(Math.round(v * 10000) / 100).replace('.', ','); }
  if (out.cal20 === undefined && cgNum(a.cal20menos) !== null) { const m = cgNum(a.cal20menos); out.cal20 = String(Math.round((m <= 1 ? 100 - m * 100 : 100 - m) * 100) / 100).replace('.', ','); }
  return out;
}


/* ── Recepción de cereza (formato de planta 12-12-2026) ── */
export const REC_PROC = 'REC';
export const REC_CAL = [['c1416', '14–16'], ['c1618', '16–18'], ['c1820', '18–20'], ['c2022', '20–22'], ['c2224', '22–24'], ['c2426', '24–26'], ['c2628', '26–28'], ['c2830', '28–30'], ['c3032', '30–32'], ['c3234', '32–34']];
export const REC_PED = [['cp', 'Con pedicelo'], ['sp', 'Sin pedicelo'], ['pc', 'Pedicelo corto'], ['pd', 'Pedicelo deshidratado']];
export const REC_COLOR = [['rojo', 'Rojo'], ['oscuro', 'Oscuro']];
export const REC_DEF = [['pitting', 'Pitting'], ['partida', 'Partida'], ['insecto', 'Daño insecto'], ['doble', 'Doble'], ['medialuna', 'Medialuna'], ['cicatriz', 'Cicatriz'], ['golpeSol', 'Golpe de sol'], ['russet', 'Russet'], ['herida', 'Herida abierta'], ['hijuelo', 'Hijuelo'], ['hongo', 'Hongo'], ['pudricion', 'Pudrición'], ['deshidratada', 'Deshidratada'], ['blanda', 'Blanda'], ['machucon', 'Machucón'], ['pajaro', 'Daño pájaro'], ['deforme', 'Deforme']];
export const REC_INFO = ['fecha', 'hora', 'productor', 'camion', 'guia', 'kilos', 'variedad', 'tipo', 'brix', 'obs'];
export const REC_KEYS = [...REC_INFO, ...REC_CAL.map(([k]) => k), ...REC_PED.map(([k]) => k), ...REC_COLOR.map(([k]) => k), ...REC_DEF.map(([k]) => k)];

/** Recepciones vivas (sin reemplazadas ni anuladas), la más nueva primero, con su decisión de Gerencia. */
export function recState(events) {
  const ev = events.filter((e) => e.proceso === REC_PROC);
  const dead = new Set(ev.map((e) => e.reemplaza).filter(Boolean));
  const live = ev.filter((e) => !dead.has(e.id) && e.kind !== 'anulacion');
  const dec = {};
  for (const e of live) if (e.kind === 'decision') dec[e.data.mpId] = { ...e.data, by: e.by };
  return live.filter((e) => e.kind === 'recepcion').map((e) => ({ ...e.data, id: e.id, at: e.at, by: e.firmadoPor ? e.firmadoPor + ' ✍' : e.by, editado: !!e.reemplaza, decision: dec[e.id] || null }))
    .sort((a, b) => `${b.fecha || ''}${b.hora || ''}${b.at}`.localeCompare(`${a.fecha || ''}${a.hora || ''}${a.at}`));
}
export function recResumen(r) {
  const v = (k) => cgNum(r[k]);
  const cal = REC_CAL.map(([k, l]) => [k, l, v(k)]).filter(([, , x]) => x !== null);
  const top = cal.reduce((m, x) => (x[2] > (m?.[2] ?? -1) ? x : m), null);
  const defs = REC_DEF.map(([k, l]) => [k, l, v(k)]).filter(([, , x]) => x !== null);
  const conDef = defs.filter(([, , x]) => x > 0).sort((a, b) => b[2] - a[2]);
  const sum = (list) => list.reduce((s, [k]) => s + (v(k) ?? 0), 0);
  const brix = v('brix');
  return { cal, top, defs, conDef, sinDef: defs.filter(([, , x]) => x === 0), totalDef: conDef.reduce((s, x) => s + x[2], 0), sumCal: sum(REC_CAL), sumPed: sum(REC_PED), sumColor: sum(REC_COLOR), brix, gerencia: brix !== null && brix >= 16 };
}

/** Tarjeta vertical (1080 px) para WhatsApp, en SVG. Fuentes del sistema: se ve igual en Windows y Android. */
export function recCardSvg(r, { foto = null, logo = null, font = null } = {}) {
  const R = recResumen(r), W = 1080, P = 48;
  const x = (s) => esc(s);
  const f1 = (n) => fmt(n, 1);
  const HF = "AntonCard,Impact,'Arial Black','Roboto Condensed',sans-serif", TF = "'Segoe UI',Roboto,Arial,sans-serif";
  const parts = []; let y = 0;
  // Portada: hielo + naranjo
  const hdH = 470;
  let flakes = '';
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 70; i++) {
    const cx = 780 + rnd() * (W - 780), cy = rnd() * hdH, s = 4 + rnd() * 16, o = .06 + rnd() * .22, rot = rnd() * 60;
    if (cy < 200 && cx < 930) continue;
    flakes += `<g transform="translate(${cx.toFixed(0)} ${cy.toFixed(0)}) rotate(${rot.toFixed(0)})" stroke="#dff3ff" stroke-opacity="${o.toFixed(2)}" stroke-width="${(s / 7).toFixed(1)}" stroke-linecap="round">${[0, 60, 120].map((a) => `<line x1="${-s}" y1="0" x2="${s}" y2="0" transform="rotate(${a})"/>`).join('')}</g>`;
  }
  parts.push(`<rect width="${W}" height="${hdH}" fill="url(#hdg)"/><circle cx="${W - 120}" cy="150" r="330" fill="url(#glow)"/>${flakes}
    <rect x="0" y="${hdH - 10}" width="${W}" height="10" fill="#f26522"/>
    ${logo ? `<image href="${logo}" x="${P}" y="40" height="62" width="250" preserveAspectRatio="xMinYMid meet"/>` : `<text x="${P}" y="86" font-family="${TF}" font-weight="800" font-size="36" fill="#fff">ACC Global Food</text>`}
    <text x="${P}" y="150" font-family="${TF}" font-weight="800" font-size="24" letter-spacing="5" fill="#9fdcff">CONTROL DE CALIDAD · CEREZA PARA CONGELADO</text>
    <text x="${P}" y="300" font-family="${HF}" font-size="128" fill="#fff" letter-spacing="1">RECEPCIÓN DE</text>
    <text x="${P}" y="415" font-family="${HF}" font-size="128" fill="#f26522" letter-spacing="1">CEREZA <tspan fill="#9fdcff" font-size="64" dx="10">❄</tspan></text>`);
  y = hdH + 30;
  // Datos principales
  const tiles = [['Productor', r.productor || '—'], [`Fecha${r.hora ? ' · ' + hhmm(r.hora) : ''}`, dmy(r.fecha)]];
  const tw = [400, W - 2 * P - 400 - 250 - 40], bx = [P, P + 420];
  tiles.forEach(([l, v], i) => parts.push(`<rect x="${bx[i]}" y="${y}" width="${tw[i]}" height="150" rx="26" fill="#fff" filter="url(#sh)"/><text x="${bx[i] + 30}" y="${y + 46}" font-family="${TF}" font-weight="800" font-size="20" letter-spacing="3" fill="#8a8a8a">${l.toUpperCase()}</text><text x="${bx[i] + 30}" y="${y + 115}" font-family="${HF}" font-size="${i === 1 ? 52 : String(v).length > 14 ? 44 : 58}" fill="#141414">${x(v)}</text>`));
  const brx = R.brix, gx = W - P - 250;
  parts.push(`<rect x="${gx}" y="${y}" width="250" height="150" rx="26" fill="#111" filter="url(#sh)"/><text x="${gx + 28}" y="${y + 46}" font-family="${TF}" font-weight="800" font-size="20" letter-spacing="3" fill="#f26522">°BRIX</text>
    <text x="${gx + 28}" y="${y + 116}" font-family="${HF}" font-size="64" fill="#fff">${brx === null ? '—' : f1(brx)}</text>
    <rect x="${gx + 28}" y="${y + 128}" width="194" height="8" rx="4" fill="#3a3a3a"/>${brx === null ? '' : `<rect x="${gx + 28}" y="${y + 128}" width="${Math.min(194, brx / 25 * 194).toFixed(0)}" height="8" rx="4" fill="${R.gerencia ? '#e8213f' : '#f26522'}"/>`}<rect x="${gx + 28 + 194 * 16 / 25}" y="${y + 122}" width="3" height="20" fill="#fff"/>`);
  y += 174;
  const extra = [['Camión', r.camion], ['Guía', r.guia], ['Kilos', r.kilos ? `${fmt(cgNum(r.kilos), 0)} kg` : ''], ['Variedad', r.variedad], ['Tipo', r.tipo]].filter(([, v]) => v);
  if (extra.length) {
    const cw = (W - 2 * P) / extra.length;
    parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="96" rx="22" fill="#fff7f1" stroke="#f9d2bb" stroke-width="2"/>${extra.map(([l, v], i) => `<text x="${P + cw * i + cw / 2}" y="${y + 38}" text-anchor="middle" font-family="${TF}" font-weight="800" font-size="18" letter-spacing="2" fill="#c05a1c">${l.toUpperCase()}</text><text x="${P + cw * i + cw / 2}" y="${y + 76}" text-anchor="middle" font-family="${TF}" font-weight="800" font-size="30" fill="#141414">${x(v)}</text>`).join('')}`);
    y += 120;
  }
  if (R.gerencia) {
    const d = r.decision;
    parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="86" rx="22" fill="${d ? (d.decision === 'aprobado' ? '#1f9d55' : '#c0161f') : '#c0161f'}"/><text x="${P + 32}" y="${y + 55}" font-family="${TF}" font-weight="800" font-size="30" fill="#fff">${d ? (d.decision === 'aprobado' ? '✔ Aprobado por Gerencia' : '✘ Rechazado por Gerencia') + (d.autoriza ? ' · ' + x(d.autoriza) : '') : `Brix ${f1(brx)}° (16° o más): decide Gerencia`}</text>`);
    y += 110;
  }
  if (foto) {
    parts.push(`<clipPath id="fc"><rect x="${P}" y="${y}" width="${W - 2 * P}" height="520" rx="30"/></clipPath><image href="${foto}" x="${P}" y="${y}" width="${W - 2 * P}" height="520" preserveAspectRatio="xMidYMid slice" clip-path="url(#fc)"/>
      <rect x="${P + 24}" y="${y + 446}" width="340" height="52" rx="26" fill="#111" fill-opacity=".82"/><text x="${P + 50}" y="${y + 481}" font-family="${TF}" font-weight="800" font-size="24" fill="#fff">Fruta recibida</text>`);
    y += 550;
  }
  const card = (h, title, sub = '') => { const s = `<rect x="${P}" y="${y}" width="${W - 2 * P}" height="${h}" rx="30" fill="#fff" filter="url(#sh)"/><rect x="${P + 34}" y="${y + 38}" width="12" height="36" rx="4" fill="#f26522"/><text x="${P + 60}" y="${y + 70}" font-family="${HF}" font-size="40" fill="#141414">${title}</text>${sub ? `<text x="${W - P - 34}" y="${y + 68}" text-anchor="end" font-family="${TF}" font-weight="700" font-size="22" fill="#8a8a8a">${sub}</text>` : ''}`; return s; };
  // Calibres: aro a escala del calibre + barra
  if (R.cal.length) {
    const h = 470; parts.push(card(h, 'CALIBRES'));
    const n = R.cal.length, cw = (W - 2 * P - 60) / n, base = y + h - 70, max = Math.max(...R.cal.map((c) => c[2]), 1);
    R.cal.forEach(([k, l, v], i) => {
      const cx = P + 30 + cw * i + cw / 2, hot = R.top && k === R.top[0], mm = Number(l.split('–')[1] || 20), rr = Math.max(8, mm * .9 * Math.min(1, cw / 80));
      const bh = v / max * 150, col = hot ? '#f26522' : v ? '#2b2b2b' : '#d9d9d9';
      parts.push(`<circle cx="${cx}" cy="${y + 130}" r="${rr.toFixed(1)}" fill="${hot ? '#fff1e8' : '#f6f6f6'}" stroke="${col}" stroke-width="${hot ? 5 : 3}"/>
        ${hot ? `<rect x="${cx - 62}" y="${y + 88 - rr - 30}" width="124" height="30" rx="15" fill="#f26522"/><text x="${cx}" y="${y + 88 - rr - 9}" text-anchor="middle" font-family="${TF}" font-weight="800" font-size="16" letter-spacing="2" fill="#fff">PRINCIPAL</text>` : ''}
        <rect x="${cx - cw * .3}" y="${base - bh}" width="${cw * .6}" height="${Math.max(4, bh)}" rx="10" fill="${col}"/>
        <text x="${cx}" y="${base - bh - 14}" text-anchor="middle" font-family="${HF}" font-size="${hot ? 40 : 30}" fill="${hot ? '#f26522' : v ? '#141414' : '#b5b5b5'}">${f1(v)}%</text>
        <text x="${cx}" y="${base + 36}" text-anchor="middle" font-family="${TF}" font-weight="800" font-size="21" fill="#666">${l} mm</text>`);
    });
    y += h + 24;
  }
  // Pedicelo y color
  const ped = REC_PED.map(([k, l]) => [l, cgNum(r[k])]).filter(([, v]) => v !== null), col = REC_COLOR.map(([k, l]) => [l, cgNum(r[k])]).filter(([, v]) => v !== null);
  if (ped.length || col.length) {
    const h = 380, half = (W - 2 * P - 24) / 2;
    const box = (bx0, title) => `<rect x="${bx0}" y="${y}" width="${half}" height="${h}" rx="30" fill="#fff" filter="url(#sh)"/><rect x="${bx0 + 34}" y="${y + 38}" width="12" height="36" rx="4" fill="#f26522"/><text x="${bx0 + 60}" y="${y + 70}" font-family="${HF}" font-size="40" fill="#141414">${title}</text>`;
    parts.push(box(P, 'PEDICELO') + ped.map(([l, v], i) => { const yy = y + 130 + i * 62; return `<text x="${P + 34}" y="${yy}" font-family="${TF}" font-weight="700" font-size="24" fill="#333">${l}</text><text x="${P + half - 34}" y="${yy}" text-anchor="end" font-family="${HF}" font-size="32" fill="#141414">${f1(v)}%</text><rect x="${P + 34}" y="${yy + 14}" width="${half - 68}" height="12" rx="6" fill="#eee"/><rect x="${P + 34}" y="${yy + 14}" width="${((half - 68) * Math.min(100, v) / 100).toFixed(0)}" height="12" rx="6" fill="#2b2b2b"/>`; }).join(''));
    const cx0 = P + half + 24, ccx = cx0 + half / 2, ccy = y + 215, rr = 92, C = 2 * Math.PI * rr;
    const rojo = col.find(([l]) => l === 'Rojo')?.[1] ?? 0, osc = col.find(([l]) => l === 'Oscuro')?.[1] ?? 0, tot = rojo + osc || 1;
    parts.push(box(cx0, 'COLOR') + `<circle cx="${ccx}" cy="${ccy}" r="${rr}" fill="none" stroke="#3a0610" stroke-width="40"/><circle cx="${ccx}" cy="${ccy}" r="${rr}" fill="none" stroke="#e8213f" stroke-width="40" stroke-dasharray="${(C * rojo / tot).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${ccx} ${ccy})"/>
      <text x="${ccx}" y="${ccy + 10}" text-anchor="middle" font-family="${HF}" font-size="40" fill="#141414">${f1(osc)}%</text><text x="${ccx}" y="${ccy + 40}" text-anchor="middle" font-family="${TF}" font-weight="800" font-size="17" letter-spacing="2" fill="#8a8a8a">OSCURO</text>
      <circle cx="${cx0 + 52}" cy="${y + h - 36}" r="11" fill="#e8213f"/><text x="${cx0 + 70}" y="${y + h - 28}" font-family="${TF}" font-weight="800" font-size="22" fill="#333">Rojo ${f1(rojo)}%</text>
      <circle cx="${cx0 + half / 2 + 30}" cy="${y + h - 36}" r="11" fill="#3a0610"/><text x="${cx0 + half / 2 + 48}" y="${y + h - 28}" font-family="${TF}" font-weight="800" font-size="22" fill="#333">Oscuro ${f1(osc)}%</text>`);
    y += h + 24;
  }
  // Defectos
  if (R.defs.length) {
    const rows = R.conDef, chips = R.sinDef.map(([, l]) => l);
    const chipRows = []; { let line = [], lw = 0; for (const c of chips) { const w = c.length * 13 + 44; if (lw + w > W - 2 * P - 68) { chipRows.push(line); line = []; lw = 0; } line.push([c, w]); lw += w + 10; } if (line.length) chipRows.push(line); }
    const h = 110 + rows.length * 66 + (chips.length ? 70 + chipRows.length * 54 : 0) + 20;
    parts.push(card(h, 'DEFECTOS', `total ${f1(R.totalDef)}%`));
    const max = Math.max(...rows.map((d) => d[2]), 1);
    rows.forEach(([, l, v], i) => {
      const yy = y + 130 + i * 66, top3 = i < 3, c = top3 ? '#e8213f' : '#2b2b2b';
      parts.push(`<text x="${P + 34}" y="${yy + 10}" font-family="${TF}" font-weight="800" font-size="27" fill="${top3 ? '#c0161f' : '#222'}">${l}</text>
        <rect x="${P + 330}" y="${yy - 8}" width="${W - 2 * P - 330 - 170}" height="16" rx="8" fill="#f1f1f1"/><rect x="${P + 330}" y="${yy - 8}" width="${((W - 2 * P - 500) * v / max).toFixed(0)}" height="16" rx="8" fill="${c}"/>
        <text x="${W - P - 34}" y="${yy + 14}" text-anchor="end" font-family="${HF}" font-size="40" fill="${top3 ? '#c0161f' : '#141414'}">${f1(v)}%</text>`);
    });
    if (chips.length) {
      let yy = y + 130 + rows.length * 66 + 10;
      parts.push(`<line x1="${P + 34}" y1="${yy}" x2="${W - P - 34}" y2="${yy}" stroke="#e6e6e6" stroke-width="2" stroke-dasharray="8 8"/><text x="${P + 34}" y="${yy + 44}" font-family="${TF}" font-weight="800" font-size="20" letter-spacing="3" fill="#1f9d55">SIN HALLAZGOS (0%)</text>`);
      yy += 66;
      chipRows.forEach((line) => { let xx = P + 34; line.forEach(([c, w]) => { parts.push(`<rect x="${xx}" y="${yy}" width="${w}" height="42" rx="21" fill="#eef7f1"/><text x="${xx + w / 2}" y="${yy + 29}" text-anchor="middle" font-family="${TF}" font-weight="800" font-size="21" fill="#1f6b3d">${c}</text>`); xx += w + 10; }); yy += 54; });
    }
    y += h + 24;
  }
  if (r.obs) {
    const words = String(r.obs).split(/\s+/), lines = []; let ln = '';
    for (const w of words) { if ((ln + ' ' + w).length > 62) { lines.push(ln); ln = w; } else ln = ln ? ln + ' ' + w : w; } if (ln) lines.push(ln);
    const h = 100 + lines.length * 38;
    parts.push(card(h, 'OBSERVACIÓN') + lines.map((l, i) => `<text x="${P + 34}" y="${y + 120 + i * 38}" font-family="${TF}" font-weight="600" font-size="26" fill="#333">${x(l)}</text>`).join(''));
    y += h + 24;
  }
  y += 10;
  parts.push(`<rect x="0" y="${y}" width="${W}" height="90" fill="#111"/><text x="${P}" y="${y + 55}" font-family="${TF}" font-weight="600" font-size="22" fill="#bdbdbd">Registró: ${x(String(r.by || '—').replace(/\s*✍$/, ''))}</text><text x="${W - P}" y="${y + 55}" text-anchor="end" font-family="${TF}" font-weight="800" font-size="22" fill="#f26522">ACC Global Food · Calidad</text>`);
  const H = y + 90;
  return { w: W, h: H, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${font ? `<style>@font-face{font-family:AntonCard;src:url(${font}) format('woff')}</style>` : ''}<defs>
    <linearGradient id="hdg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0d1b26"/><stop offset=".55" stop-color="#121417"/><stop offset="1" stop-color="#1b0e08"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#f26522" stop-opacity=".75"/><stop offset=".5" stop-color="#f26522" stop-opacity=".25"/><stop offset="1" stop-color="#f26522" stop-opacity="0"/></radialGradient>
    <filter id="sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#000" flood-opacity=".09"/></filter></defs>
    <rect width="${W}" height="${H}" fill="#f4f1ec"/>${parts.join('')}</svg>` };
}

/** Estado del día: procesos con encabezado vigente y eventos vivos (sin reemplazados ni anulados). */
export function cgState(events) {
  const dead = new Set(events.map((e) => e.reemplaza).filter(Boolean));
  const live = events.filter((e) => !dead.has(e.id) && e.kind !== 'anulacion' && e.proceso !== REC_PROC).sort((a, b) => String(a.at).localeCompare(String(b.at)));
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
    else if (e.kind === 'decision') { p.decisiones = p.decisiones || {}; p.decisiones[e.data.mpId] = row; }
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
      [`R${r}`]: cgNum(a.podridaUn) !== null ? `${cgNum(a.podrida) !== null ? fmt(cgNum(a.podrida), 2) + '% · ' : ''}${fmt(cgNum(a.podridaUn), 0)} un` : frac(a.podrida), [`T${r}`]: frac(a.mellizas), [`V${r}`]: frac(a.oxidado), [`X${r}`]: frac(a.aplastado), [`Z${r}`]: frac(a.otros)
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
  let events = [], sel = '', tab = 'tinas', mode = 'recep', recSel = '', lastPull = 0, busy = false, err = '';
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
      <p class="pp-sub">1 · <b>Recepción</b> de la fruta → 2 · <b>Tinas</b> → 3 · <b>Producto terminado</b>. Lo que guardas se ve al instante en todos los equipos.</p></div>
      <div class="pp-actions" id="cgActs"><button type="button" class="primary cg-main" id="cgRec">＋ Nueva recepción</button><button type="button" class="secondary" id="cgReg">＋ Registrar en el proceso</button><button type="button" class="secondary" id="cgNew">+ Nuevo día</button><input type="file" accept="image/*" id="cgPh78" data-photo-ui-attached="1" hidden><input type="file" accept="image/*" id="cgPh79" data-photo-ui-attached="1" hidden></div>
    </div>
    <section class="cg3dw" id="cg3d" aria-label="Línea de cereza congelada en 3D"></section>
    <nav class="nx-tabs cg-steps" role="tablist"><button type="button" data-mode="recep" class="on"><i>1</i>Recepciones</button><button type="button" data-mode="procesos"><i>2</i>Día de proceso <small>tinas y producto terminado</small></button><button type="button" data-mode="linea">Estado de tinas</button><button type="button" data-mode="guia">Medir ascórbico</button></nav>
    <div id="cgBody"></div>
    <dialog class="nx-dialog" id="cgDialog"><form method="dialog" id="cgForm"></form></dialog>
  </div>`;
  const dlg = () => q('#cgDialog'), form = () => q('#cgForm');
  host.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => { mode = b.dataset.mode; host.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('on', x === b)); render(); });
  q('#cgNew').onclick = () => openProc();
  q('#cgRec').onclick = () => openRec();
  q('#cgReg').onclick = () => openRegistrar();
  q('#cgPh78').onchange = (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void fromPhoto(f, '078'); };
  q('#cgPh79').onchange = (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void fromPhoto(f, '079'); };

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
      const fuera = cgPtEval(d);
      if (fuera.length) setTimeout(() => alertaAccion('Análisis fuera de límite', fuera.map((k) => CG_PT.find((x) => x[0] === k)[1]).join(', '), CG_PT_ACCION), 50);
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
      const ev = cgTinaEval(d);
      if (ev.ok === false) setTimeout(() => alertaAccion(`Tina ${n} rechazada`, ev.motivos.join(' · '), cgAccion(d)), 50);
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
  function openDecision(p, mpId) {
    openDialog(`<h3>Decisión de Gerencia</h3><p class="nx-muted">Brix sobre la especificación (&lt; 16°). Registra lo que decidió Gerencia.</p>
      <div class="cg-dec"><label><input type="radio" name="decision" value="aprobado" required> <b>Aprobado</b> · se procesa</label><label><input type="radio" name="decision" value="rechazado"> <b>Rechazado</b> · se devuelve o separa</label></div>
      <div class="nx-dgrid">${inp('autoriza', 'Quién autorizó (Gerencia)', '', 'required')}${inp('hora', 'Hora', nowHM(), 'type="time" required')}</div>${inp('motivo', 'Comentario', '', 'maxlength="300"')}`, async (fd) => {
      const d = pick(fd, ['decision', 'autoriza', 'hora', 'motivo']);
      if (!d.decision) throw new Error('Marca Aprobado o Rechazado.');
      await push('decision', p.proceso, { ...d, mpId });
    }, 'Guardar decisión');
  }
  function alertaAccion(titulo, que, accion) {
    openDialog(`<div class="cg-alert"><span>⚠️</span><h3>${esc(titulo)}</h3><p class="cg-alert-q">${esc(que)}</p><div class="cg-alert-a"><small>Qué hacer ahora</small><b>${esc(accion)}</b></div><p class="nx-muted">Quedó guardado y marcado en rojo para la Jefa de Calidad.</p></div>`, async () => {}, 'Entendido');
    form().querySelector('[value="cancel"]').style.display = 'none';
  }
  function anular(p, row, kind) {
    openDialog(`<h3>Anular ${kind}</h3><p class="nx-muted">El registro queda en el historial como anulado.</p><div class="nx-dgrid">${inp('motivo', 'Motivo (obligatorio)', '', 'required maxlength="500"')}</div>`, async (fd) => {
      const m = String(fd.get('motivo') || '').trim(); if (m.length < 5) throw new Error('Escribe el motivo (mínimo 5 letras).');
      await push('anulacion', p.proceso, { motivo: m }, { reemplaza: row.id });
    }, 'Anular');
  }

  /* ── Recepciones de cereza ── */
  const recs = () => recState(events);
  function openRec(edit) {
    const a = edit || {};
    const grid = (list) => `<div class="nx-dgrid cg-rgrid">${list.map(([k, l]) => num(k, l, a[k], '%')).join('')}</div>`;
    openDialog(`<h3>${edit ? 'Corregir recepción' : 'Nueva recepción de cereza'}</h3>
      <div class="nx-dgrid">${inp('productor', 'Productor', a.productor, 'required placeholder="ej. El Porvenir"')}${inp('fecha', 'Fecha', a.fecha || today(), 'type="date" required')}${inp('hora', 'Hora', a.hora || nowHM(), 'type="time"')}${num('brix', '°Brix', a.brix, '°')}</div>
      <details class="cg-more" ${a.camion || a.guia || a.kilos || a.variedad || a.tipo ? 'open' : ''}><summary>Camión, guía, kilos y variedad <small>(opcional)</small></summary><div class="nx-dgrid">${inp('camion', 'N° camión', a.camion)}${inp('guia', 'N° guía', a.guia)}${num('kilos', 'Kilos', a.kilos, 'kg')}${inp('variedad', 'Variedad', a.variedad)}${inp('tipo', 'Tipo', a.tipo, 'placeholder="ej. Precalibre"')}</div></details>
      <p class="nx-sec">Calibres (%) <em class="cg-sum" data-sum="cal"></em></p>${grid(REC_CAL.map(([k, l]) => [k, l + ' mm']))}
      <p class="nx-sec">Pedicelo (%) <em class="cg-sum" data-sum="ped"></em></p>${grid(REC_PED)}
      <p class="nx-sec">Color (%) <em class="cg-sum" data-sum="col"></em></p>${grid(REC_COLOR)}
      <p class="nx-sec">Defectos (%) <small class="nx-muted">deja en blanco lo que no se midió</small></p>${grid(REC_DEF)}
      <label class="nx-f"><span>Observación</span><textarea name="obs" rows="2" maxlength="600">${esc(a.obs || '')}</textarea></label>${motivoField(edit)}`, async (fd) => {
      const d = pick(fd, REC_KEYS);
      if (!d.productor) throw new Error('Falta el productor.');
      const ev = await push('recepcion', REC_PROC, d, needMotivo(fd, edit));
      recSel = ev?.id || ''; mode = 'recep'; host.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('on', x.dataset.mode === 'recep'));
      const R = recResumen(d);
      if (R.gerencia) setTimeout(() => alertaAccion(`Brix ${fmt(R.brix)}°`, 'Brix de 16° o más.', 'Avisa a Gerencia y registra su decisión en la recepción.'), 50);
    }, edit ? 'Guardar corrección' : 'Guardar recepción');
    const f = form();
    const sums = () => {
      for (const [k, list] of [['cal', REC_CAL], ['ped', REC_PED], ['col', REC_COLOR]]) {
        const vals = list.map(([n]) => cgNum(f.elements[n]?.value)).filter((v) => v !== null);
        const el = f.querySelector(`[data-sum="${k}"]`); if (!el) continue;
        const t = vals.reduce((s, v) => s + v, 0);
        el.textContent = vals.length ? `suma ${fmt(t)}%` : ''; el.className = 'cg-sum ' + (!vals.length ? '' : Math.abs(t - 100) <= 0.6 ? 'ok' : 'warn');
      }
    };
    f.addEventListener('input', sums); sums();
  }
  function recHtml() {
    const list = recs(), w = W();
    if (!list.length) return `<section class="nx-card cg-rempty"><span>🍒</span><h3>Aún no hay recepciones</h3><p>Toca <b>＋ Nueva recepción</b> y anota calibres, pedicelo, color y defectos. Después la descargas como imagen para WhatsApp.</p>${w ? '<button type="button" class="nx-btn nx-primary" id="cgRecAdd">＋ Nueva recepción</button>' : ''}</section>`;
    const r = list.find((x) => x.id === recSel) || list[0]; recSel = r.id;
    const R = recResumen(r);
    const byDay = list.reduce((m, x) => ((m[x.fecha || '—'] ||= []).push(x), m), {});
    const side = Object.entries(byDay).slice(0, 30).map(([d, xs]) => `<div class="nx-plh">${esc(dmy(d))} <span>${xs.length}</span></div>${xs.map((x) => { const S = recResumen(x); return `<button type="button" class="nx-proc ${x.id === r.id ? 'on' : ''}" data-rec="${esc(x.id)}"><b>${esc(x.productor || '—')}</b><span>${esc(hhmm(x.hora) || '')}${x.camion ? ' · Camión ' + esc(x.camion) : ''}${S.brix !== null ? ' · ' + fmt(S.brix) + '°Bx' : ''}</span><em class="${S.gerencia && !x.decision ? 'bad' : ''}">${S.top ? 'Cal. ' + esc(S.top[1]) : ''}${S.conDef[0] ? ' · ' + esc(S.conDef[0][1]) + ' ' + fmt(S.conDef[0][2]) + '%' : ''}</em></button>`; }).join('')}`).join('');
    const max = Math.max(...R.cal.map((c) => c[2]), 1), dmax = Math.max(...R.conDef.map((d) => d[2]), 1);
    const ger = R.gerencia ? `<div class="cg-ger">${r.decision ? `<b>${r.decision.decision === 'aprobado' ? '✔ Aprobado' : '✘ Rechazado'} por Gerencia</b><span>${esc(r.decision.autoriza || '')}${r.decision.motivo ? ' · ' + esc(r.decision.motivo) : ''}</span>` : `<b>Brix ${fmt(R.brix)}° (16° o más): decide Gerencia</b>${w ? `<button type="button" class="nx-btn" data-recger="${esc(r.id)}">Registrar decisión</button>` : ''}`}</div>` : '';
    return `<div class="nx-layout"><aside class="nx-procs">${side}</aside><div>
      <section class="nx-card cg-rhead"><div class="cg-rh1"><div><span class="cg-kick">Recepción de cereza</span><h2>${esc(r.productor || '—')}</h2><p>${esc(dmy(r.fecha))}${r.hora ? ' · ' + esc(hhmm(r.hora)) : ''}${[['Camión', r.camion], ['Guía', r.guia], ['Variedad', r.variedad], ['Tipo', r.tipo]].filter(([, v]) => v).map(([l, v]) => ` · ${l} ${esc(v)}`).join('')}${r.kilos ? ` · ${fmt(cgNum(r.kilos), 0)} kg` : ''}</p></div>
        <div class="cg-brix"><small>°Brix</small><b>${R.brix === null ? '—' : fmt(R.brix)}</b></div></div>${ger}
        <div class="cg-racts"><button type="button" class="nx-btn nx-primary" data-recimg="${esc(r.id)}">🖼 Imagen para WhatsApp</button>${w ? `<button type="button" class="nx-btn" data-reced="${esc(r.id)}">✎ Corregir</button><button type="button" class="nx-btn" data-recan="${esc(r.id)}">Anular</button>` : ''}</div></section>
      ${R.cal.length ? `<section class="nx-card"><h3>Calibres <small>%${R.sumCal ? ' · suma ' + fmt(R.sumCal) + '%' : ''}</small></h3><div class="cg-rcal">${R.cal.map(([k, l, v]) => `<div class="${R.top && k === R.top[0] ? 'hot' : ''}${v ? '' : ' z'}"><b>${fmt(v)}%</b><i style="height:${Math.max(3, v / max * 100)}%"></i><span>${esc(l)}</span></div>`).join('')}</div></section>` : ''}
      <div class="cg-r2">${R.sumPed ? `<section class="nx-card"><h3>Pedicelo</h3>${REC_PED.filter(([k]) => cgNum(r[k]) !== null).map(([k, l]) => `<div class="cg-rbar"><span>${l}</span><div><i style="width:${Math.min(100, cgNum(r[k]))}%"></i></div><b>${fmt(cgNum(r[k]))}%</b></div>`).join('')}</section>` : ''}
        ${R.sumColor ? `<section class="nx-card"><h3>Color</h3>${REC_COLOR.filter(([k]) => cgNum(r[k]) !== null).map(([k, l]) => `<div class="cg-rbar ${k}"><span>${l}</span><div><i style="width:${Math.min(100, cgNum(r[k]))}%"></i></div><b>${fmt(cgNum(r[k]))}%</b></div>`).join('')}</section>` : ''}</div>
      ${R.defs.length ? `<section class="nx-card"><h3>Defectos <small>total ${fmt(R.totalDef)}%</small></h3>${R.conDef.map(([, l, v], i) => `<div class="cg-rbar def ${i < 3 ? 'hi' : ''}"><span>${l}</span><div><i style="width:${v / dmax * 100}%"></i></div><b>${fmt(v)}%</b></div>`).join('') || '<p class="nx-muted">Sin defectos.</p>'}${R.sinDef.length ? `<p class="cg-rzero"><b>Sin hallazgos:</b> ${R.sinDef.map(([, l]) => esc(l)).join(' · ')}</p>` : ''}</section>` : ''}
      ${r.obs ? `<section class="nx-card"><h3>Observación</h3><p>${esc(r.obs)}</p></section>` : ''}
      <p class="nx-muted">Registró ${esc(r.by || '—')}${r.editado ? ' · editado' : ''}</p></div></div>`;
  }
  function bindRec() {
    const b = q('#cgBody');
    q('#cgRecAdd') && (q('#cgRecAdd').onclick = () => openRec());
    b.querySelectorAll('[data-rec]').forEach((x) => x.onclick = () => { recSel = x.dataset.rec; render(); });
    const find = (id) => recs().find((r) => r.id === id);
    b.querySelectorAll('[data-reced]').forEach((x) => x.onclick = () => openRec(find(x.dataset.reced)));
    b.querySelectorAll('[data-recan]').forEach((x) => x.onclick = () => anular({ proceso: REC_PROC }, find(x.dataset.recan), 'recepción'));
    b.querySelectorAll('[data-recger]').forEach((x) => x.onclick = () => openDecision({ proceso: REC_PROC }, x.dataset.recger));
    b.querySelectorAll('[data-recimg]').forEach((x) => x.onclick = () => recImagen(find(x.dataset.recimg)));
  }
  const fileToDataUrl = (file, maxW = 1400) => new Promise((ok, no) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const s = Math.min(1, maxW / img.width), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', .86)); };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error('No se pudo leer la foto.')); };
    img.src = url;
  });
  async function logoDataUrl() {
    try { const t = await (await fetch('assets/globalfood-logo.svg')).text(); return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t.replace('<rect width="760" height="190" fill="white"/>', '').replace('fill="#4c4d52"', 'fill="#ffffff"')); } catch { return null; }
  }
  let fontUrl = null;
  async function fontDataUrl() {
    if (fontUrl) return fontUrl;
    try { const b = await (await fetch('assets/fonts/anton-sub.woff')).blob(); fontUrl = await new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(b); }); } catch { fontUrl = null; }
    return fontUrl;
  }
  function recImagen(r) {
    if (!r) return;
    openDialog(`<h3>Imagen para WhatsApp</h3><p class="nx-muted">Si quieres, agrega una foto de la fruta recibida; va grande en la tarjeta. Si no, se arma sin foto.</p>
      <div class="cg-imgopts"><label class="nx-btn">📷 Agregar foto de la fruta<input type="file" accept="image/*" id="cgRecFoto" data-photo-ui-attached="1" hidden></label><span id="cgRecFotoN" class="nx-muted"></span></div>
      <div class="cg-imgprev" id="cgRecPrev"><i>Armando la tarjeta…</i></div>`, async () => {
      if (!png) throw new Error('Espera a que termine de armarse.');
      const name = `Recepcion cereza ${String(r.productor || '').replace(/[^\wáéíóúñÁÉÍÓÚÑ .-]/g, '')} ${dmy(r.fecha)}.png`;
      const file = new File([png], name, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
      if (api.download) api.download(png, name); else { const a = document.createElement('a'); a.href = URL.createObjectURL(png); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    }, navigator.canShare ? 'Compartir / descargar' : 'Descargar imagen');
    let png = null, foto = null, logo = null;
    const build = async () => {
      png = null; const prev = q('#cgRecPrev'); prev.innerHTML = '<i>Armando la tarjeta…</i>';
      logo ??= await logoDataUrl();
      const font = await fontDataUrl();
      const { svg, w, h } = recCardSvg(r, { foto, logo, font });
      const img = new Image();
      await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('No se pudo dibujar la tarjeta.')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0);
      png = await new Promise((ok) => c.toBlob(ok, 'image/png'));
      prev.innerHTML = ''; const im = new Image(); im.src = URL.createObjectURL(png); im.alt = 'Vista previa de la tarjeta'; prev.appendChild(im);
    };
    q('#cgRecFoto').onchange = async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { foto = await fileToDataUrl(f); q('#cgRecFotoN').textContent = '✔ Foto agregada'; await build(); } catch (er) { alert(er.message); } };
    build().catch((e) => { q('#cgRecPrev').innerHTML = `<b class="bad">${esc(e.message)}</b>`; });
  }

  /* ── Un solo botón: ¿qué vas a registrar? ── */
  function openRegistrar() {
    const p = current();
    if (!p) {
      openDialog(`<h3>¿Qué vas a registrar?</h3><p class="nx-muted">Aún no hay un día de proceso. Créalo a mano o sácale una foto a la planilla y la app lo arma.</p>
        <div class="cg-opts"><button type="button" class="cg-opt" data-o="new"><span>📅</span><b>Nuevo día de proceso</b><small>Cliente, lotes y fechas</small></button><button type="button" class="cg-opt" data-o="f78"><span>📷</span><b>Foto planilla producto terminado</b><small>La app lee la RG-CL-078, crea el día y tú revisas</small></button></div>`, async () => {}, 'Cerrar');
      q('#cgOk').style.display = 'none'; form().querySelector('[value="cancel"]').textContent = 'Cerrar';
      form().querySelector('[data-o="new"]').onclick = () => openProc();
      form().querySelector('[data-o="f78"]').onclick = () => { dlg().close(); q('#cgPh78').click(); };
      return;
    }
    const opt = (k, ic, t, s) => `<button type="button" class="cg-opt" data-o="${k}"><span>${ic}</span><b>${t}</b><small>${s}</small></button>`;
    openDialog(`<h3>¿Qué vas a registrar?</h3><p class="nx-muted">Día de proceso <b>${esc(dmy(p.head.fecha))} · ${esc(p.head.cliente || '')}</b></p>
      <div class="cg-opts">${opt('tina', '💧', 'Medición de tina', 'PPM, pH o gotas de ascórbico')}${opt('pt', '🍒', 'Análisis producto terminado', 'Muestra de 13,2 kg, cada hora')}${opt('peso', '⚖️', 'Peso de cajas', 'Objetivo 13,6 kg')}${opt('ref', '🧪', 'Refuerzo o cambio de agua', 'Químico agregado a una tina')}${opt('mp', '📥', 'Recepción de materia prima', 'Según especificación DC-CL-001a')}${opt('f78', '📷', 'Foto planilla producto terminado', 'La app lee la RG-CL-078 y tú revisas')}${opt('f79', '📷', 'Foto planilla de tinas', 'La app lee la RG-CL-079 y tú revisas')}</div>`, async () => {}, 'Cerrar');
    q('#cgOk').style.display = 'none'; form().querySelector('[value="cancel"]').textContent = 'Cerrar';
    form().querySelectorAll('[data-o]').forEach((b) => b.onclick = () => {
      const o = b.dataset.o;
      if (o === 'f78') { dlg().close(); return q('#cgPh78').click(); }
      if (o === 'f79') { dlg().close(); return q('#cgPh79').click(); }
      ({ tina: () => openTina(p), pt: () => openPt(p), peso: () => openPeso(p), ref: () => openRefuerzo(p), mp: () => openRec() })[o]();
    });
  }
  /** Resumen de hoy para la portada. */
  function summary() {
    const hoy = today(), p = cgState(events).find((x) => x.head.fecha === hoy);
    if (!p) return { hay: false, pendientes: pendingOwn().length };
    const est = Object.entries(estadosTinas(p)), rech = est.filter(([, e]) => e.estado === 'bad').map(([n]) => n);
    return { hay: true, cliente: p.head.cliente, pt: p.pt.length, ptFuera: p.pt.filter((a) => cgPtEval(a).length).length, tinasMedidas: est.length, tinasRech: rech, pendientes: pendingOwn().length };
  }

  /* ── Foto de la planilla → revisar → guardar ── */
  async function fromPhoto(file, kind) {
    openDialog(`<h3>Leyendo la foto…</h3><p class="nx-muted" id="cgOcrStatus">Preparando la imagen…</p><div class="cg-spin"></div>`, async () => { throw new Error('Espera a que termine la lectura.'); }, 'Esperar');
    let out;
    try { out = await cgOcr(file, kind === '078' ? CG_OCR_078 : CG_OCR_079, { getApp: api.getApp, onStatus: (t) => { const s = q('#cgOcrStatus'); if (s) s.textContent = t; } }); }
    catch (e) { const s = q('#cgOcrStatus'); if (s) { s.textContent = e.message; s.classList.add('bad'); } return; }
    return kind === '078' ? review078(out) : review079(out);
  }
  const cellIn = (name, v, w = 64) => `<input name="${name}" value="${esc(v ?? '')}" style="width:${w}px" inputmode="decimal" autocomplete="off">`;
  function review078(out) {
    const e = out.encabezado || {}, rows = (out.analisis || []).map(cgOcrPtRow).filter((r) => Object.keys(r).length > 1), procs = cgState(events);
    const fecha = /^\d{4}-\d{2}-\d{2}$/.test(e.diaProceso || '') ? e.diaProceso : today();
    const match = procs.find((p) => p.head.fecha === fecha && (!e.cliente || String(p.head.cliente || '').toLowerCase().slice(0, 6) === String(e.cliente).toLowerCase().slice(0, 6)));
    const cols = [['hora', 'Hora', 58], ['linea', 'Lín.', 36], ['brix', 'Brix', 48], ['tcaja', 'T° caja', 52], ...CG_PT.map(([k, , c]) => [k, c, 50])];
    openDialog(`<h3>Revisa lo leído <small>RG-CL-078 · ${rows.length} análisis</small></h3><p class="nx-muted">Corrige lo que esté mal antes de guardar. La foto complementa; lo que guardes queda firmado y con historial.</p>
      <div class="nx-dgrid">${inp('fecha', 'Día de proceso', fecha, 'type="date" required')}${inp('cliente', 'Cliente', match?.head.cliente || e.cliente || '', 'required')}${inp('producto', 'Producto', e.producto || 'FROZEN CHERRY')}${inp('loteCliente', 'Lote cliente', e.loteCliente)}${inp('loteInterno', 'Lote interno', e.loteInterno)}${inp('fechaEnvasado', 'Envasado', /^\d{4}-/.test(e.fechaEnvasado || '') ? e.fechaEnvasado : '', 'type="date"')}${inp('fechaVencimiento', 'Vencimiento', /^\d{4}-/.test(e.fechaVencimiento || '') ? e.fechaVencimiento : '', 'type="date"')}${inp('especificacion', 'N° especificación', e.especificacion)}</div>
      ${match ? `<p class="cg-why">Se agregará al día de proceso existente ${esc(dmy(match.head.fecha))} · ${esc(match.head.cliente)}.</p>` : ''}
      <div class="nx-tablewrap cg-ocr"><table class="nx-table"><thead><tr><th>✓</th>${cols.map(([, l]) => `<th>${l}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr><td><input type="checkbox" name="ok_${i}" checked></td>${cols.map(([k, , w]) => `<td>${cellIn(`r${i}_${k}`, r[k], w)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      ${(out.pesos || []).filter(Boolean).length ? inp('pesos', 'Pesos de caja (kg)', (out.pesos || []).filter(Boolean).join(' ')) : ''}
      <label class="nx-f"><span>Observaciones</span><textarea name="observaciones" rows="2">${esc(out.observaciones || '')}</textarea></label>`, async (fd) => {
      const head = pick(fd, ['fecha', 'cliente', 'producto', 'loteCliente', 'loteInterno', 'fechaEnvasado', 'fechaVencimiento', 'especificacion', 'observaciones']);
      const key = match ? match.proceso : procKey(`${head.fecha}-${head.cliente}`);
      const prev = match?.head || {};
      const changed = Object.fromEntries(Object.entries(head).filter(([k, v]) => String(prev[k] || '') !== v));
      if (!match || Object.keys(changed).length) await push('proceso', key, match ? changed : head, { origen: 'foto' });
      let n = 0;
      for (let i = 0; i < rows.length; i++) {
        if (!fd.get('ok_' + i)) continue;
        const d = Object.fromEntries(cols.map(([k]) => [k, String(fd.get(`r${i}_${k}`) ?? '').trim()]).filter(([, v]) => v !== ''));
        if (!d.hora) throw new Error(`Falta la hora en la fila ${i + 1}.`);
        d.hora = hhmm(d.hora); await push('pt', key, { ...d, fecha: head.fecha, origen: 'foto' }); n++;
      }
      for (const peso of String(fd.get('pesos') || '').split(/[\s;]+/).map(cgNum).filter((x) => x !== null)) await push('peso', key, { hora: '', peso, origen: 'foto' });
      sel = key; tab = 'pt'; mode = 'procesos';
      if (!n) throw new Error('No marcaste ningún análisis.');
    }, 'Guardar lo revisado');
  }
  function review079(out) {
    const rows = (out.mediciones || []).filter((m) => m && (m.tina || m.ph || m.peracetico || m.ascorbico)), refs = (out.refuerzos || []).filter((r) => r && r.cantidad), procs = cgState(events);
    const f0 = rows.find((m) => /^\d{4}-/.test(m.fecha || ''))?.fecha;
    const def = procs.find((p) => p.head.fecha === f0) || procs.find((p) => p.proceso === sel) || procs[0];
    if (!procs.length) { openDialog('<h3>Primero crea el día de proceso</h3><p class="nx-muted">Las mediciones de tinas van dentro de un día de proceso. Créalo y vuelve a cargar la foto.</p>', async () => {}, 'Entendido'); return; }
    openDialog(`<h3>Revisa lo leído <small>Tinas · ${rows.length} mediciones${refs.length ? ` · ${refs.length} refuerzos` : ''}</small></h3>
      <label class="nx-f"><span>Día de proceso</span><select name="proc">${procs.slice(0, 30).map((p) => `<option value="${esc(p.proceso)}" ${p === def ? 'selected' : ''}>${esc(dmy(p.head.fecha))} · ${esc(p.head.cliente || '')}</option>`).join('')}</select></label>
      <div class="nx-tablewrap cg-ocr"><table class="nx-table"><thead><tr><th>✓</th><th>Hora</th><th>Tina</th><th>Ascórbico (gotas)</th><th>Peracético (ppm)</th><th>pH</th></tr></thead><tbody>${rows.map((m, i) => `<tr><td><input type="checkbox" name="ok_${i}" checked></td><td>${cellIn(`m${i}_hora`, hhmm(m.hora), 64)}</td><td>${cellIn(`m${i}_tina`, m.tina, 40)}</td><td>${cellIn(`m${i}_gotas`, m.ascorbico, 70)}</td><td>${cellIn(`m${i}_peracetico`, m.peracetico, 70)}</td><td>${cellIn(`m${i}_ph`, m.ph, 54)}</td></tr>`).join('')}</tbody></table></div>
      ${refs.length ? `<p class="nx-sec">Refuerzos</p><div class="nx-tablewrap cg-ocr"><table class="nx-table"><thead><tr><th>✓</th><th>Hora</th><th>Tina</th><th>Cantidad</th><th>Químico</th></tr></thead><tbody>${refs.map((r, i) => `<tr><td><input type="checkbox" name="rok_${i}" checked></td><td>${cellIn(`f${i}_hora`, hhmm(r.hora), 64)}</td><td>${cellIn(`f${i}_tina`, r.tina, 50)}</td><td>${cellIn(`f${i}_cantidad`, r.cantidad, 110)}</td><td>${cellIn(`f${i}_quimico`, r.quimico, 110)}</td></tr>`).join('')}</tbody></table></div>` : ''}`, async (fd) => {
      const key = String(fd.get('proc')), p = procs.find((x) => x.proceso === key); let n = 0;
      for (let i = 0; i < rows.length; i++) {
        if (!fd.get('ok_' + i)) continue;
        const t = Number(fd.get(`m${i}_tina`)); if (!CG_TINAS[t]) throw new Error(`Fila ${i + 1}: la tina debe ser 1 a 6.`);
        const d = { hora: hhmm(fd.get(`m${i}_hora`)), tina: t, fecha: p?.head.fecha, origen: 'foto' };
        for (const k of ['gotas', 'peracetico', 'ph']) { const v = cgNum(fd.get(`m${i}_${k}`)); if (v !== null) d[k] = String(v).replace('.', ','); }
        await push('tina', key, d); n++;
      }
      for (let i = 0; i < refs.length; i++) { if (!fd.get('rok_' + i)) continue; await push('refuerzo', key, { hora: hhmm(fd.get(`f${i}_hora`)), tina: String(fd.get(`f${i}_tina`) || '').replace(/\D/g, '') || 'bins', cantidad: String(fd.get(`f${i}_cantidad`) || ''), quimico: String(fd.get(`f${i}_quimico`) || ''), origen: 'foto' }); n++; }
      sel = key; tab = 'tinas'; mode = 'procesos';
      if (!n) throw new Error('No marcaste ninguna fila.');
    }, 'Guardar lo revisado');
  }

  /* ── Portada 3D en vivo ── */
  let v3 = null, v3loading = false;
  function estadosTinas(p) {
    const out = {};
    for (const n of Object.keys(CG_TINAS)) {
      const m = p ? [...p.tinas].reverse().find((x) => String(x.tina) === n) : null;
      if (!m) continue;
      const ev = cgTinaEval(m), t = CG_TINAS[n];
      const val = t.quim === 'peracetico' ? (cgNum(m.peracetico) !== null ? `${fmt(cgNum(m.peracetico))} ppm` : '') : (cgNum(m.gotas) !== null ? `${m.gotas} gotas` : '');
      out[n] = { estado: ev.ok === null ? 'idle' : ev.ok ? 'ok' : 'bad', texto: `${[val, cgNum(m.ph) !== null ? 'pH ' + fmt(cgNum(m.ph), 2) : ''].filter(Boolean).join(' · ')} · ${hhmm(m.hora)}`, m, ev };
    }
    return out;
  }
  // Maqueta 3D de Cristina (assets/congelado/linea3d.*), sin cambios de diseño; aquí solo se le pasa el estado de las tinas.
  const loadScript = (src) => new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = () => { el.remove(); no(new Error('No se pudo cargar ' + src)); }; document.head.appendChild(el); });
  const hasWebGL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
  // Equipos sin aceleración gráfica (WebGL apagado): maqueta en imágenes con giro, zoom y recorrido por estación.
  const FB_ST = [{"n": "Tina 1", "f": "tina1", "e": "Tina de recepción y lavado, con elevador", "d": "Se vacía la cereza y se lava en agua con peracético antes de subir por la cinta ancha.", "k": [["Peracético", "1,5 L (repuesto 500 ml)"], ["Anotación", "sobre 100 · 3,0 a 6,0"]]}, {"n": "Cinta ancha de alimentación", "f": "tina1", "e": "Cinta de tablillas ancha + canal vibratorio con duchas", "d": "Saca la cereza de la Tina 1, la sube y después la baja por un canal con duchas de agua hasta la entrada de la despalilladora, que está detrás.", "k": []}, {"n": "Despalilladora", "f": "despalilladora-video", "e": "Tambor perforado con hélice interior", "d": "El tambor está detrás de la cinta ancha, atravesado a la línea. La cereza entra por el extremo delantero, la hélice la hace avanzar mientras gira y los palitos se separan por las perforaciones.", "k": []}, {"n": "Tina 2", "f": "tina2", "e": "Tina con ácido ascórbico", "d": "Está justo debajo de la salida del tambor. La cereza cae directo a la tina con ascórbico, que evita que se oxide, y de ahí la saca la cinta elevadora.", "k": [["Ascórbico", "100 g"], ["Anotación", "sobre 5000"]]}, {"n": "Cinta elevadora", "f": "elevador2", "e": "Cinta modular blanca con paletas", "d": "Sube la cereza desde la Tina 2 hasta la entrada del Sortex, sobre la plataforma.", "k": []}, {"n": "Sortex", "f": "sortex", "e": "Selector óptico sobre plataforma", "d": "Las cámaras revisan cada cereza y expulsan con aire las que tienen defectos o cuerpos extraños.", "k": []}, {"n": "Cinta al calibrador", "f": "cinta-calibrador", "e": "Cinta blanca con borde azul", "d": "Lleva la cereza del Sortex al calibrador. En la foto se ve la aplicación con la bomba de desinfección.", "k": [["Bomba de desinfección", "50 mL"]]}, {"n": "Calibrador Kerian", "f": "calibrador", "e": "Rodillos blancos que se abren", "d": "Los rodillos se separan a lo largo de la máquina y la cereza cae entre ellos según su tamaño, a cinco salidas.", "k": []}, {"n": "Descarozadoras", "f": "descarozadoras", "e": "5 descarozadoras, una por calibre", "d": "Cada salida del calibrador baja por su canal curvo a una descarozadora, que saca el carozo. La fruta sale por delante a la cinta colectora.", "k": []}, {"n": "Tinas 3 y 4", "f": "tinas34", "e": "Tinas bajo las descarozadoras", "d": "Están debajo de la plataforma de las descarozadoras y reciben el agua por las mangueras amarillas. La 4 está dividida en dos.", "k": []}, {"n": "Tina 6 y Tina 5", "f": "", "e": "Tinas de salida unidas por cinta", "d": "La cinta colectora descarga en la Tina 6. Desde ahí otra cinta lleva la cereza a la Tina 5.", "k": [["Anotación Tina 5", "de 50 a 100"]]}, {"n": "Envasado en cajas", "f": "envasado", "e": "Mesas, balanzas y pallets", "d": "La cereza llega por la cinta a las mesas, se envasa en cajas negras forradas con bolsa roja, se pesa y se arma el pallet.", "k": []}];
  const FB_LIVE = { 1: 0, 2: 3, 3: 9, 4: 9, 6: 10, 5: 10 };
  const SPIN_N = 25, frame = (i) => `assets/congelado/giro/f${String(i).padStart(2, '0')}.jpg`, closeup = (i) => `assets/congelado/estacion/e${String(i).padStart(2, '0')}.jpg`;
  const fb = { sel: -1, f: 12, z: 1, x: 0, y: 0, timer: null, pre: null };
  function fbShell() {
    return `<div class="c3s"><div class="c3s-head"><div><h2>Línea de cereza congelada</h2><p id="c3sSub"></p></div><span class="c3s-tag">Maqueta 3D · en vivo</span></div>
      <div class="c3s-body"><div class="c3s-main">
        <div class="c3s-bar"><button type="button" class="c3s-b" id="c3sHome">⌂ Vista general</button><span class="c3s-sep"></span><button type="button" class="c3s-b" id="c3sPrev" aria-label="Estación anterior">‹</button><span class="c3s-pos" id="c3sPos">Recorrido</span><button type="button" class="c3s-b" id="c3sNext" aria-label="Estación siguiente">›</button><span class="c3s-grow"></span><button type="button" class="c3s-b" id="c3sOut" aria-label="Alejar">−</button><span class="c3s-zoom" id="c3sZ">100%</span><button type="button" class="c3s-b" id="c3sIn" aria-label="Acercar">＋</button><button type="button" class="c3s-b" id="c3sFit" title="Volver al tamaño normal">⤢</button></div>
        <div class="c3s-view" id="c3sView" role="img" aria-label="Maqueta de la línea de cereza congelada"><img id="c3sImg" src="${frame(fb.f)}" alt="" draggable="false"><span class="c3s-hint" id="c3sHint"></span></div>
        <div class="c3s-live" id="c3sLive"></div>
      </div>
      <aside class="c3s-side"><h3>Estaciones <small>Toca una para verla de cerca</small></h3><ol class="c3s-list" id="c3sList">${FB_ST.map((t, i) => `<li><button type="button" data-c3i="${i}"><b>${i + 1}</b><span>${esc(t.n)}</span><i></i></button></li>`).join('')}</ol></aside></div>
      <div class="c3s-det" id="c3sDet" hidden></div></div>`;
  }
  function fbApply(box) {
    const img = box.querySelector('#c3sImg'), view = box.querySelector('#c3sView');
    const W0 = view.clientWidth, H0 = view.clientHeight;
    fb.z = Math.max(1, Math.min(5, fb.z));
    fb.x = Math.min(0, Math.max(W0 - W0 * fb.z, fb.x)); fb.y = Math.min(0, Math.max(H0 - H0 * fb.z, fb.y));
    if (fb.z === 1) fb.x = fb.y = 0;
    img.style.transform = `translate(${fb.x}px,${fb.y}px) scale(${fb.z})`;
    box.querySelector('#c3sZ').textContent = Math.round(fb.z * 100) + '%';
    view.classList.toggle('zoomed', fb.z > 1);
    box.querySelector('#c3sHint').textContent = fb.z > 1 ? '✋ Arrastra para moverte · rueda o pellizco para zoom' : fb.sel < 0 ? '↔ Arrastra para girar · rueda o pellizco para acercar' : '🔍 Rueda, pellizco o doble clic para acercar';
  }
  function fbZoomAt(box, nz, cx, cy) {
    const view = box.querySelector('#c3sView'), r = view.getBoundingClientRect();
    const px = (cx ?? r.left + r.width / 2) - r.left, py = (cy ?? r.top + r.height / 2) - r.top;
    nz = Math.max(1, Math.min(5, nz));
    fb.x = px - (px - fb.x) * (nz / fb.z); fb.y = py - (py - fb.y) * (nz / fb.z); fb.z = nz; fbApply(box);
  }
  function fbSelect(box, i, p) {
    fb.sel = i; fb.z = 1; fb.x = fb.y = 0;
    const img = box.querySelector('#c3sImg');
    img.classList.add('fade'); setTimeout(() => { img.src = i < 0 ? frame(fb.f) : closeup(i); img.onload = () => img.classList.remove('fade'); }, 120);
    box.querySelectorAll('[data-c3i]').forEach((b) => b.classList.toggle('on', Number(b.dataset.c3i) === i));
    box.querySelector(`[data-c3i="${i}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    box.querySelector('#c3sPos').textContent = i < 0 ? 'Recorrido' : `${i + 1} de ${FB_ST.length}`;
    box.querySelector('#c3sHome').classList.toggle('on', i < 0);
    fbDet(box, p); fbApply(box);
  }
  function fbDet(box, p) {
    const d = box.querySelector('#c3sDet'), i = fb.sel;
    if (i < 0) { d.hidden = true; d.innerHTML = ''; return; }
    const t = FB_ST[i], est = estadosTinas(p), ts = Object.keys(FB_LIVE).filter((n) => FB_LIVE[n] === i);
    d.hidden = false;
    d.innerHTML = `<div class="c3s-dtx"><span class="c3s-n">${i + 1}</span><div><h3>${esc(t.n)}</h3><p class="c3s-e">${esc(t.e)}</p></div></div>
      <p class="c3s-d">${esc(t.d)}</p>
      ${t.k.length ? `<div class="c3s-k">${t.k.map(([a, b]) => `<span><small>${esc(a)}</small><b>${esc(b)}</b></span>`).join('')}</div>` : ''}
      ${ts.length ? `<div class="c3s-dl"><span>En vivo</span>${ts.map((n) => { const e = est[n]; return `<button type="button" class="c3s-t ${e ? e.estado : 'idle'}" data-c3t="${n}"><b>Tina ${n}</b><small>${e ? (e.estado === 'ok' ? '✔ ' : e.estado === 'bad' ? '✘ ' : '') + esc(e.texto) : 'Sin medir hoy'}</small></button>`; }).join('')}</div>` : ''}
      ${t.f ? `<figure class="c3s-ph"><img src="assets/congelado/fotos/${esc(t.f)}.jpg" alt="Foto real: ${esc(t.n)}" loading="lazy"><figcaption>Foto real de la planta</figcaption></figure>` : ''}`;
    d.querySelectorAll('[data-c3t]').forEach((b) => b.onclick = () => { if (p && W()) openTina(p, null, b.dataset.c3t); });
    d.querySelector('.c3s-ph img')?.addEventListener('click', (e) => { const big = document.createElement('dialog'); big.className = 'c3s-big'; big.innerHTML = `<img src="${e.target.src}" alt=""><button type="button" class="c3s-b">Cerrar</button>`; document.body.appendChild(big); big.querySelector('button').onclick = () => big.close(); big.onclick = (ev) => { if (ev.target === big) big.close(); }; big.onclose = () => big.remove(); big.showModal(); });
  }
  function fbLive(box, p) {
    const est = estadosTinas(p);
    box.querySelector('#c3sSub').textContent = 'De la Tina 1 al envasado' + (p ? ` · ${dmy(p.head.fecha)}${p.head.cliente ? ' · ' + p.head.cliente : ''}` : '');
    box.querySelector('#c3sLive').innerHTML = `<span>En vivo</span>${Object.keys(CG_TINAS).map((n) => { const e = est[n]; return `<button type="button" class="c3s-t ${e ? e.estado : 'idle'}" data-c3t="${n}"><b>Tina ${n}</b><small>${e ? (e.estado === 'ok' ? '✔ ' : e.estado === 'bad' ? '✘ ' : '') + esc(e.texto) : 'Sin medir'}</small></button>`; }).join('')}`;
    box.querySelectorAll('#c3sLive [data-c3t]').forEach((b) => b.onclick = () => { if (p && W()) openTina(p, null, b.dataset.c3t); });
    box.querySelectorAll('[data-c3i]').forEach((b) => { const i = Number(b.dataset.c3i), ts = Object.keys(FB_LIVE).filter((n) => FB_LIVE[n] === i).map((n) => est[n]).filter(Boolean); b.querySelector('i').className = !ts.length ? '' : ts.some((e) => e.estado === 'bad') ? 'bad' : 'ok'; });
    fbDet(box, p);
  }
  function fbMount(box, p) {
    box.innerHTML = fbShell();
    if (!fb.pre) fb.pre = [...Array.from({ length: SPIN_N }, (_, i) => frame(i)), ...FB_ST.map((_, i) => closeup(i))].map((u) => { const im = new Image(); im.src = u; return im; });
    const view = box.querySelector('#c3sView'), img = box.querySelector('#c3sImg');
    box.querySelectorAll('[data-c3i]').forEach((b) => b.onclick = () => fbSelect(box, Number(b.dataset.c3i), box._p));
    box.querySelector('#c3sHome').onclick = () => fbSelect(box, -1, box._p);
    box.querySelector('#c3sPrev').onclick = () => fbSelect(box, fb.sel <= 0 ? FB_ST.length - 1 : fb.sel - 1, box._p);
    box.querySelector('#c3sNext').onclick = () => fbSelect(box, fb.sel >= FB_ST.length - 1 ? 0 : fb.sel + 1, box._p);
    box.querySelector('#c3sIn').onclick = () => fbZoomAt(box, fb.z * 1.5);
    box.querySelector('#c3sOut').onclick = () => fbZoomAt(box, fb.z / 1.5);
    box.querySelector('#c3sFit').onclick = () => { fb.z = 1; fbApply(box); };
    view.addEventListener('wheel', (e) => { e.preventDefault(); fbZoomAt(box, fb.z * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e.clientX, e.clientY); }, { passive: false });
    view.ondblclick = (e) => fbZoomAt(box, fb.z >= 4 ? 1 : fb.z * 2, e.clientX, e.clientY);
    const pts = new Map(); let drag = null, pinch = null, idle = 0;
    const showF = (i) => { fb.f = Math.max(0, Math.min(SPIN_N - 1, Math.round(i))); if (fb.sel < 0) img.src = frame(fb.f); };
    view.onpointerdown = (e) => { view.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); idle = Date.now();
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: fb.z }; drag = null; }
      else drag = { x: e.clientX, y: e.clientY, f: fb.f, tx: fb.x, ty: fb.y };
      view.classList.add('on'); };
    view.onpointermove = (e) => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; fbZoomAt(box, pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2); return; }
      if (!drag) return;
      if (fb.z > 1) { fb.x = drag.tx + e.clientX - drag.x; fb.y = drag.ty + e.clientY - drag.y; fbApply(box); }
      else if (fb.sel < 0) showF(drag.f - (e.clientX - drag.x) / (view.clientWidth / (SPIN_N * 1.2))); };
    view.onpointerup = view.onpointercancel = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) { drag = null; view.classList.remove('on'); } idle = Date.now(); };
    clearInterval(fb.timer);
    let dir = 1;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) fb.timer = setInterval(() => { if (!view.isConnected) return clearInterval(fb.timer); if (fb.sel >= 0 || fb.z > 1 || drag || pinch || Date.now() - idle < 5000 || document.hidden) return; if (fb.f >= SPIN_N - 1) dir = -1; if (fb.f <= 0) dir = 1; showF(fb.f + dir); }, 140);
    addEventListener('resize', () => view.isConnected && fbApply(box));
    fbSelect(box, fb.sel, p);
  }
  function update3d(p) {
    if (!document.querySelector('link[href^="assets/congelado/linea3d.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'assets/congelado/linea3d.css?v=20261212-2'; document.head.appendChild(l); }
    if (!hasWebGL) {
      const box = q('#cg3d'); box._p = p;
      if (!box.querySelector('#c3sView')) fbMount(box, p);
      fbLive(box, p);
      return;
    }
    if (v3) { window.CG3D_LIVE?.(estadosTinas(p)); return; }
    if (v3loading) return;
    v3loading = true;
    const box = q('#cg3d');
    (async () => {
      box.innerHTML = await (await fetch('assets/congelado/linea3d.html.part?v=20261212-2')).text();
      for (const src of ['https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js', 'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/environments/RoomEnvironment.js', 'assets/congelado/linea3d.js?v=20261212-2']) await loadScript(src);
      window.CG3D_MOUNT();
      v3 = true; window.CG3D_LIVE?.(estadosTinas(current()));
    })().catch((e) => {
      console.warn('3D', e); v3loading = false;
      box.innerHTML = `<div class="cg3d-fail"><b>La maqueta 3D no cargó</b><span>${navigator.onLine ? 'Hubo un problema al traerla.' : 'Este equipo está sin internet.'} El resto del proceso funciona igual.</span><button type="button" class="nx-btn">Reintentar</button></div>`;
      box.querySelector('button').onclick = () => update3d(current());
    });
  }
  const current = () => { const procs = cgState(events); return procs.find((x) => x.proceso === sel) || procs[0]; };

  /* ── Render ── */
  const badge = (ok) => ok === null ? '<span class="cg-b na">—</span>' : ok ? '<span class="cg-b ok">Aprobado</span>' : '<span class="cg-b bad">Rechazado</span>';
  function render() {
    const procs = cgState(events);
    if (!sel && procs[0]) sel = procs[0].proceso;
    const live = q('#cgLive'), pend = pendingOwn().length, offline = !navigator.onLine || !!err;
    live.classList.toggle('off', offline); live.classList.toggle('wait', !offline && pend > 0);
    live.innerHTML = offline ? `<i></i>Sin internet${pend ? ` · ${pend} por subir` : ''}` : pend ? `<i></i>Subiendo ${pend}…` : '<i></i>En vivo';
    q('#cgActs').hidden = !W();
    update3d(procs.find((x) => x.proceso === sel) || procs[0]);
    const body = q('#cgBody');
    if (mode === 'recep') { body.innerHTML = recHtml(); bindRec(); return; }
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
    const sub = [['tinas', `Tinas · ${p.tinas.length}`], ['pt', `Producto terminado · ${p.pt.length}`], ...(p.mp.length ? [['mp', `Recepción (formato antiguo) · ${p.mp.length}`]] : [])];
    if (tab === 'mp' && !p.mp.length) tab = 'tinas';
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
      <section class="nx-card"><h3>Mediciones PPM <small>RG-CL-079</small></h3>${p.tinas.length ? `<div class="nx-tablewrap"><table class="nx-table"><thead><tr><th>Hora</th><th>Tina</th><th>Ascórbico</th><th>Peracético</th><th>pH</th><th>Resultado</th><th>Registró</th><th></th></tr></thead><tbody>${p.tinas.map((m) => { const ev = cgTinaEval(m); return `<tr><td>${esc(hhmm(m.hora))}</td><td>Tina ${esc(m.tina)}</td><td>${cgNum(m.gotas) === null ? '—' : esc(m.gotas) + ' gotas'}</td><td>${cgNum(m.peracetico) === null ? '—' : fmt(cgNum(m.peracetico)) + ' ppm'}</td><td>${fmt(cgNum(m.ph), 2)}</td><td>${badge(ev.ok)}${ev.motivos.length ? `<small class="cg-why">${esc(ev.motivos.join(' · '))}</small><small class="cg-do">👉 ${esc(cgAccion(m))}</small>` : ''}</td><td class="cg-by">${esc(m.by || '')}${m.editado ? ' · editado' : ''}</td><td>${acts('tina', m)}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="nx-muted">Sin mediciones todavía. Toca una tina para medirla.</p>'}</section>
      ${p.refuerzos.length ? `<section class="nx-card"><h3>Refuerzos y adiciones</h3><ul class="cg-ref">${p.refuerzos.map((r) => `<li><time>${esc(hhmm(r.hora))}</time><b>${r.tina === 'bins' ? 'Bins de bandejas' : 'Tina ' + esc(r.tina)}</b><span>${esc(r.cantidad)} · ${esc(r.quimico)}</span><em>${esc(r.by || '')}</em>${W() ? `<button type="button" class="nx-link bad" data-an="refuerzo:${esc(r.id)}">Anular</button>` : ''}</li>`).join('')}</ul></section>` : ''}`;
  }
  function mpHtml(p) {
    return `${W() ? `<div class="cg-add"><button type="button" class="nx-btn nx-primary" id="cgAddMp">+ Recepción</button></div>` : ''}
      ${p.mp.length ? p.mp.map((a) => { const ev = cgMpEval(a), dec = p.decisiones?.[a.id]; const final = !ev.ok ? false : ev.gerencia ? (dec ? dec.decision === 'aprobado' : null) : true; return `<section class="nx-card cg-mp"><div class="cg-mp-h"><div><b>${esc(a.productor || '—')}</b><span>${esc(hhmm(a.hora))}${a.guia ? ' · ' + esc(a.guia) : ''}${a.variedad ? ' · ' + esc(a.variedad) : ''}</span></div>${final === null ? '<span class="cg-b warn">Espera Gerencia</span>' : badge(final)}</div>
        ${ev.gerencia && ev.ok ? `<div class="cg-ger">${dec ? `<b>${dec.decision === 'aprobado' ? '✔ Aprobado' : '✘ Rechazado'} por Gerencia</b><span>${esc(dec.autoriza || '')}${dec.motivo ? ' · ' + esc(dec.motivo) : ''} · ${esc(hhmm(dec.hora || ''))}</span>` : `<b>Brix ${fmt(cgNum(a.brix))}° sobre 16°: decide Gerencia</b><span>Mientras tanto, la fruta queda retenida.</span>${W() ? `<button type="button" class="nx-btn nx-primary" data-ger="${esc(a.id)}">Registrar decisión de Gerencia</button>` : ''}`}</div>` : ''}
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
    b.querySelectorAll('[data-ger]').forEach((x) => x.onclick = () => openDecision(p, x.dataset.ger));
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
    const est = estadosTinas(p);
    return `<section class="nx-card"><h3>Estado de las tinas <small>${p ? esc(dmy(p.head.fecha)) + ' · ' + esc(p.head.cliente || '') : 'Crea un día de proceso para ver las tinas'}</small></h3>
      <div class="nx-tablewrap"><table class="nx-table cg-est"><thead><tr><th>Tina</th><th>Estación</th><th>Químico y dosis</th><th>Rango</th><th>Última medición</th><th>Estado</th></tr></thead><tbody>
      ${Object.entries(CG_TINAS).map(([n, t]) => { const e = est[n]; return `<tr><td><b>Tina ${n}</b></td><td>${EST_TINA[n] + 1}. ${esc(CG_ESTACIONES[EST_TINA[n]])}</td><td>${esc(t.dosis)}</td><td>${t.ppm ? `${t.ppm[0]}–${t.ppm[1]} ppm` : `≈${CG_GOTAS_OK} gotas`}${t.ph ? ` · pH ${fmt(t.ph[0])}–${fmt(t.ph[1])}` : ''}</td><td>${e ? esc(e.texto) : '—'}</td><td>${e ? badge(e.estado === 'idle' ? null : e.estado === 'ok') : '<span class="cg-b na">Sin medir</span>'}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="nx-muted">La maqueta 3D de arriba muestra la línea completa; cada tina se pinta con su última medición (verde aprobada, roja rechazada).</p></section>`;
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
  window.addEventListener('online', () => { err = ''; void pull(); if (!v3 && !v3loading && host.closest('.view')?.classList.contains('active-view')) update3d(current()); });
  setInterval(() => { if (pendingOwn().length) void syncOut(); if (host.closest('.view')?.classList.contains('active-view')) void pull(); }, 10000);
  void loadLocal();
  return { refresh: () => { void loadLocal().then(render); void pull(); render(); }, summary, sync: () => pull() };
}
