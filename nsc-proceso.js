import { compartirWhatsApp } from './compartir.js?v=20261225-s34';
import { turnoHtml, bindTurno } from './turno.js?v=20261225-s34';
// 02-12-2026 · Proceso NSC en vivo (registro de calidad de nueces sin cáscara partidas mecánicamente).
// Cada análisis (cada 20–30 min) se guarda como evento propio y aparece en todos los equipos sin recargar.
// Carga por foto: Gemini (Firebase AI Logic, plan gratuito) lee la ficha; la persona revisa y confirma.
// Eventos solo se agregan (colección nscEventos); editar o anular crea un evento nuevo que referencia al anterior.

export const NSC_PRES = [
  ['halves', 'Halves (mitades)', 'Halves'], ['trozoGrande', 'Large (trozo grande)', 'Large'], ['trozoMediano', 'Trozo mediano', 'T. mediano'],
  ['trozo6a9', 'Trozo 6 a 9 mm', '6–9 mm'], ['trozo3a6', 'Trozo 3 a 6 mm', '3–6 mm'], ['impurezas', 'Impurezas', 'Impurezas'],
  ['cascaraPepa', 'Cáscara + pepa', 'Cásc.+pepa'], ['bombones', 'Mitades unidas (bombones)', 'Bombones'], ['materiaExtrana', 'Materia extraña', 'M. extraña']
];
export const NSC_COLOR = [
  ['extraLight', 'Extra Light', 'E. Light'], ['light', 'Light', 'Light'], ['lightAmbar', 'Light ámbar', 'L. ámbar'], ['ambar', 'Ámbar', 'Ámbar'],
  ['amarillaI', 'Amarilla I', 'Am. I'], ['amarillaII', 'Amarilla II', 'Am. II'], ['amarillaIII', 'Amarilla III', 'Am. III']
];
export const NSC_DEF = [
  ['hongoActivo', 'Hongo activo', 'H. activo'], ['hongoInactivo', 'Hongo inactivo', 'H. inactivo'], ['resecaLeve', 'Reseca leve', 'Res. leve'],
  ['resecaGrave', 'Reseca grave', 'Res. grave'], ['danoInsecto', 'Daño de insecto', 'D. insecto'], ['manchaNaranja', 'Mancha naranja', 'M. naranja'],
  ['mancha', 'Mancha', 'Mancha'], ['rancia', 'Rancia / cristalina', 'Rancia'], ['danoMecanico', 'Daño mecánico', 'D. mecánico'], ['otros', 'Otros', 'Otros']
];
export const NSC_GROUPS = [
  { id: 'pres', title: 'Presentación', tot: 'totalG', items: NSC_PRES },
  { id: 'color', title: 'Color', tot: 'colorTotalG', items: NSC_COLOR },
  { id: 'def', title: 'Defectos internos', tot: 'defTotalG', items: NSC_DEF }
];
const ALL_KEYS = NSC_GROUPS.flatMap((g) => g.items.map(([k]) => k));
const BASE_FIELDS = ['hora', 'linea', 'calidad', 'humedad', 'mariposasKg', 'selladora', 'condicion', ...NSC_GROUPS.map((g) => g.tot)];

// Norma de presentación · NCh529/2:2015 (nueces sin cáscara partidas mecánicamente), cláusulas 3.5 a 3.10.
// Criterios verificados en el PDF de la norma; textos resumidos (la norma tiene licencia de uso).
// pasa / retiene: diámetro de agujero del harnero en mm (null = la norma no lo fija).
export const NSC_CATS = [
  { key: 'halves', nombre: 'Mitad', clausula: '3.5', visual: 'Semilla partida en dos partes más o menos iguales e intactas. Se acepta que le falte hasta 1/8 (12,5 %) si conserva su forma característica.', pasa: null, retiene: null },
  { key: 'trozoGrande', nombre: 'Large (trozo grande)', clausula: '3.6', visual: 'Cuartos o pedazos grandes: retenido en 13 mm y más pequeño que una mitad. La pieza ¾ (le falta más de 1/8) pasa a Large.', pasa: null, retiene: 13 },
  { key: 'trozoMediano', nombre: 'Trozo mediano', clausula: '3.7', visual: 'Fragmento mediano.', pasa: 13, retiene: 9 },
  { key: 'trozo6a9', nombre: 'Trozos de 6 a 9', clausula: '3.8', visual: 'Trozo pequeño.', pasa: 9, retiene: 6 },
  { key: 'trozo3a6', nombre: 'Trozos de 3 a 6', clausula: '3.9', visual: 'Trozo muy pequeño.', pasa: 6, retiene: 3 },
  { key: null, nombre: 'Harina', clausula: '3.10', visual: 'Semilla molida.', pasa: 3, retiene: null }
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
const avg = (xs) => { const v = xs.filter((x) => x !== null && x !== undefined && Number.isFinite(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const sumOf = (o, items) => { let s = 0, any = false; for (const [k] of items) if (o[k] !== null && o[k] !== undefined) { s += o[k]; any = true; } return any ? s : null; };

/** Normaliza un análisis: números, % calculados desde gramos por grupo (si la ficha no los trae). */
export function nscAnalysis(a) {
  const g = {}, p = {}, tot = {};
  for (const grp of NSC_GROUPS) {
    for (const [k] of grp.items) { g[k] = nscNum(a.g?.[k]); p[k] = nscNum(a.p?.[k]); }
    const total = nscNum(a[grp.tot]) || sumOf(g, grp.items) || null;
    tot[grp.tot] = total;
    if (total) for (const [k] of grp.items) if (p[k] === null && g[k] !== null) p[k] = Math.round(g[k] / total * 1000) / 10;
  }
  return { ...a, ...tot, hora: hhmm(a.hora), g, p, humedad: nscNum(a.humedad), mariposasKg: nscNum(a.mariposasKg), condicion: String(a.condicion || '').trim().toUpperCase().slice(0, 1) };
}
export const nscDefTotal = (a) => sumOf(a.p, NSC_DEF);

/** 14-12-2026 · Tarjeta (1080 px) de un análisis NSC para compartir por WhatsApp, igual que Cereza congelada. */
export function nscCardSvg(p = {}, a = {}, { foto = null, logo = null, font = null } = {}) {
  const W = 1080, P = 54, O = '#f0a818', RED = '#e8213f', GREEN = '#1f9d55', INK = '#121212';
  const HF = "AntonCard,Impact,'Arial Black',sans-serif", TF = "'Segoe UI',Roboto,Arial,sans-serif";
  const T = (tx, ty, t, size, { fam = TF, w = 800, fill = INK, anchor = 'start', ls = 0 } = {}) => `<text x="${tx}" y="${ty}" font-family="${fam}" font-weight="${w}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${t}</text>`;
  const pct = (v) => v === null || v === undefined ? null : v;
  const dmy = (d) => { const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : String(d || ''); };
  const min = nscNum(p.minHalves), hv = pct(a.p?.halves), low = min !== null && hv !== null && hv < min;
  const rech = a.condicion === 'R' || low, apr = !rech && (a.condicion === 'A' || (min !== null && hv !== null));
  const parts = []; const HH = 760; let y;
  parts.push(foto ? `<image href="${foto}" x="0" y="0" width="${W}" height="${HH}" preserveAspectRatio="xMidYMid slice"/>` : `<rect width="${W}" height="${HH}" fill="#3a2a1c"/>`);
  parts.push(`<rect width="${W}" height="${HH}" fill="url(#shade)"/>`);
  parts.push(logo ? `<image href="${logo}" x="${P}" y="46" height="64" width="260" preserveAspectRatio="xMinYMid meet"/>` : T(P, 92, 'ACC Global Food', 36, { fill: '#fff' }));
  parts.push(`<rect x="${W - P - 380}" y="50" width="380" height="58" rx="29" fill="#1c140d" fill-opacity=".72" stroke="#f3d9bf" stroke-opacity=".7" stroke-width="2"/>${T(W - P - 190, 89, 'NUEZ SIN CÁSCARA', 23, { fill: '#fff1e2', anchor: 'middle', ls: 4 })}`);
  parts.push(`<rect x="${P}" y="${HH - 352}" width="10" height="44" fill="${O}"/>${T(P + 26, HH - 318, 'CONTROL DE PROCESO', 30, { fill: '#fff', ls: 5 })}
    ${T(P - 4, HH - 196, 'ANÁLISIS', 120, { fam: HF, w: 400, fill: '#fff' })}${T(P - 4, HH - 96, 'PROCESO ' + esc(Number(p.proceso) ? Number(p.proceso).toLocaleString('es-CL') : p.proceso || ''), 84, { fam: HF, w: 400, fill: O })}
    ${T(P, HH - 40, [dmy(p.fecha), a.hora ? a.hora + ' h' : '', a.linea ? 'línea ' + a.linea : ''].filter(Boolean).map(esc).join('  ·  '), 34, { fill: '#e8e8e8', ls: 1 })}`);
  const sx = W - P - 150, sy = HH - 230, col = rech ? RED : apr ? GREEN : '#9aa0a6';
  parts.push(`<circle cx="${sx}" cy="${sy}" r="150" fill="#0d0d0d" fill-opacity=".62"/><circle cx="${sx}" cy="${sy}" r="122" fill="none" stroke="${col}" stroke-width="14"/>
    ${T(sx, sy + 20, hv === null ? '—' : fmt(hv) + '%', hv !== null && hv >= 100 ? 66 : 76, { fam: HF, w: 400, fill: '#fff', anchor: 'middle' })}${T(sx, sy + 66, 'HALVES', 22, { fill: '#fff', anchor: 'middle', ls: 3 })}`);
  y = HH; parts.push(`<rect x="0" y="${y}" width="${W}" height="12" fill="${O}"/>`); y += 12;
  const verd = rech ? `RECHAZADO${low ? ` · HALVES BAJO EL MÍNIMO (${fmt(min, 0)}%)` : ''}` : apr ? `APROBADO${min !== null ? ` · MÍNIMO HALVES ${fmt(min, 0)}%` : ''}` : 'SIN CONDICIÓN INDICADA';
  parts.push(`<rect x="0" y="${y}" width="${W}" height="96" fill="${rech ? '#b3121c' : apr ? '#1d7a45' : '#5b6068'}"/>${T(W / 2, y + 62, verd, 34, { fam: HF, w: 400, fill: '#fff', anchor: 'middle' })}`); y += 96 + 40;
  const sec = (t) => { parts.push(`<rect x="${P}" y="${y}" width="12" height="44" rx="3" fill="${O}"/>${T(P + 28, y + 40, t, 46, { fam: HF, w: 400 })}`); y += 76; };
  const grid = (items, cols, bad = () => false) => {
    const cw = (W - 2 * P - 20 * (cols - 1)) / cols, ch = 150;
    items.forEach(([l, v, u], n) => { const cx = P + (n % cols) * (cw + 20), cy = y + Math.floor(n / cols) * (ch + 20), b = bad(l, v);
      parts.push(`<rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="24" fill="${b ? RED : '#fff'}"/>${T(cx + 26, cy + 44, esc(l).toUpperCase(), 18, { fill: b ? '#ffe3e7' : '#8a8a8a', ls: 2 })}${T(cx + 24, cy + 118, `${v === null ? '—' : fmt(v)}<tspan font-size="36">${v === null ? '' : u}</tspan>`, 64, { fam: HF, w: 400, fill: b ? '#fff' : INK })}`); });
    y += Math.ceil(items.length / cols) * (ch + 20) + 26;
  };
  const conV = (list) => list.map(([k, l]) => [l, pct(a.p?.[k]), '%']).filter(([, v]) => v !== null);
  const pres = conV(NSC_PRES), color = conV(NSC_COLOR), def = conV(NSC_DEF).filter(([, v]) => v > 0);
  if (pres.length) { sec('PRESENTACIÓN'); grid(pres, 3, (l, v) => l.startsWith('Halves') && low); }
  if (color.length) { sec('COLOR'); grid(color, 3); }
  sec('DEFECTOS'); if (def.length) grid(def, 3); else { parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="96" rx="24" fill="#fff"/>${T(P + 30, y + 60, 'Sin defectos en la muestra', 32, { fill: GREEN })}`); y += 122; }
  const chips = [['Cliente', p.cliente], ['Lote', p.lote], ['Producto', p.producto], ['Variedad', p.variedad], ['Humedad', a.humedad !== null && a.humedad !== undefined ? fmt(a.humedad) + ' %' : null]].filter(([, v]) => v);
  if (chips.length) { const rows = Math.ceil(chips.length / 2); parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="${70 + rows * 64}" rx="24" fill="#e7e4df"/>${T(P + 30, y + 46, 'DATOS DEL PROCESO', 22, { fill: '#6b6b6b', ls: 4 })}`);
    chips.forEach(([k, v], n) => { const cx = P + 30 + (n % 2) * ((W - 2 * P - 60) / 2), cy = y + 70 + Math.floor(n / 2) * 64; parts.push(`<rect x="${cx}" y="${cy}" width="${(W - 2 * P - 80) / 2}" height="50" rx="25" fill="#fff"/>${T(cx + 22, cy + 34, `${esc(k)} <tspan font-weight="500">${esc(v)}</tspan>`, 24)}`); });
    y += 70 + rows * 64 + 30; }
  parts.push(`<rect x="0" y="${y}" width="${W}" height="10" fill="${O}"/><rect x="0" y="${y + 10}" width="${W}" height="110" fill="#17181a"/>${T(P, y + 78, 'Registró: ' + esc(String(a.by || '—').replace(' ✍', '')), 30, { fill: '#fff', w: 500 })}${T(W - P, y + 78, 'ACC GLOBAL FOOD · CALIDAD', 28, { fill: O, anchor: 'end', ls: 3 })}`);
  const H = y + 120;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${font ? `<style>@font-face{font-family:AntonCard;src:url(${font})}</style>` : ''}<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".45" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></linearGradient></defs><rect width="${W}" height="${H}" fill="#f1efea"/>${parts.join('')}</svg>`;
  return { svg, w: W, h: H };
}
const colorTop = (a) => NSC_COLOR.map(([k, l]) => [l, a.p[k]]).filter(([, v]) => v).sort((x, y) => y[1] - x[1])[0];

/** Estado vigente: aplica anulaciones y reemplazos (ediciones) sobre la lista de eventos. */
export function nscState(events) {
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
    p.analisis ||= []; p.pesajes ||= []; p.impurezas ||= [];
    if (e.kind === 'analisis') p.analisis.push({ ...nscAnalysis(e.data), raw: e.data, id: e.id, at: e.at, by: e.firmadoPor ? e.firmadoPor + ' ✍' : e.by, editado: !!e.reemplaza });
    if (e.kind === 'pesaje') p.pesajes.push({ hora: hhmm(e.data.hora), peso: nscNum(e.data.peso), fecha: e.data.fecha, id: e.id, at: e.at, by: e.firmadoPor ? e.firmadoPor + ' ✍' : e.by });
    if (e.kind === 'impureza') p.impurezas.push({ ...e.data, hora: hhmm(e.data.hora), unidades: nscNum(e.data.unidades), id: e.id, at: e.at, by: e.firmadoPor ? e.firmadoPor + ' ✍' : e.by, editado: !!e.reemplaza });
    if (String(e.at) > String(p.last || '')) p.last = e.at;
  }
  for (const p of procs.values()) {
    p.analisis ||= []; p.pesajes ||= []; p.impurezas ||= [];
    const order = (a, b) => String(a.fecha || '').localeCompare(String(b.fecha || '')) || String(a.hora).localeCompare(String(b.hora)) || String(a.at).localeCompare(String(b.at));
    p.analisis.sort(order); p.pesajes.sort(order); p.impurezas.sort(order);
  }
  return [...procs.values()].sort((a, b) => String(b.last || b.at).localeCompare(String(a.last || a.at)));
}

const keysJson = (items) => '{' + items.map(([k]) => `"${k}":null`).join(',') + '}';
export const OCR_PROMPT = `Eres un digitador experto del Departamento de Calidad de ACC Global Food (Chile).
La imagen es el formato RG-CL-048 «Registro calidad nueces sin cáscara mecánica», llenado a mano. Suele venir girado 90°.
Extrae SOLO lo que está escrito. No inventes ni completes datos. Si una celda está vacía, tachada o ilegible usa null. Escribe los números tal como aparecen (coma decimal permitida).
Encabezado: productor, fecha (AAAA-MM-DD), lote, variedad, producto, n° de proceso (ej. «32.540» → "32540"), cliente, mercado (nacional, exportacion o servicio según la X).
Tabla: cada análisis ocupa DOS filas: la fila «Gr» (gramos) y la fila «%». Columnas de izquierda a derecha:
CALIDAD, HUMEDAD PEPA (%), HORA, LÍNEA, N° MARIPOSAS/KG, UNIDADES,
PRESENTACIÓN: HALVES, LARGE PIECES (trozo grande), MEDIUM PIECES (trozo mediano), TROZO 6 A 9, TROZO 3 A 6, IMPUREZAS, CÁSCARA + PEPA, MITADES UNIDAS (BOMBONES), MATERIA EXTRAÑA, TOTAL;
COLOR: EXTRA LIGHT, LIGHT, LIGHT AMBAR, AMBAR, AMARILLA I, AMARILLA II, AMARILLA III, TOTAL;
DEFECTOS INTERNOS: HONGO ACTIVO, HONGO INACTIVO, RESECA LEVE, RESECA GRAVE, DAÑO DE INSECTO, MANCHA NARANJA, MANCHA, RANCIA/CRISTALINA, DAÑO MECÁNICO, OTROS, TOTAL;
CONDICIÓN (A aprobado / R rechazado, o el nombre de la selladora, ej. «Gocopack 1»).
Por análisis devuelve: calidad, humedad, hora ("HH:MM"), linea (ej. "4/3"), mariposasKg, condicion ("A" o "R" o null), selladora (texto si la columna condición trae una selladora),
totalG (total presentación fila Gr), colorTotalG (total color fila Gr), defTotalG (total defectos fila Gr),
g (gramos) y p (%) con todas las claves de presentación, color y defectos.
Verificación de pesaje (abajo): lista de {hora, peso} (peso en gramos, «10.080» → 10080).
Observaciones: texto libre. realizadoPor: nombre escrito abajo.
Responde SOLO JSON:
{"encabezado":{"productor":null,"fecha":null,"lote":null,"variedad":null,"producto":null,"proceso":null,"cliente":null,"mercado":null},
 "analisis":[{"calidad":null,"humedad":null,"hora":null,"linea":null,"mariposasKg":null,"condicion":null,"selladora":null,"totalG":null,"colorTotalG":null,"defTotalG":null,
   "g":${keysJson([...NSC_PRES, ...NSC_COLOR, ...NSC_DEF])},"p":${keysJson([...NSC_PRES, ...NSC_COLOR, ...NSC_DEF])}}],
 "pesajes":[{"hora":null,"peso":null}],"observaciones":null,"realizadoPor":null}`;

export const OCR_044 = `Eres un digitador de control de calidad. La imagen es la planilla RG-CL-044 «Registro impurezas nuez sin cáscara», llenada a mano. Puede venir girada.
Extrae SOLO lo escrito; celda vacía o ilegible = null. Por cada fila: fecha (AAAA-MM-DD; «11.12.2026» → "2026-12-11"), linea (texto, ej. "2-3-4"), proceso (número sin puntos, «33.147» → "33147"), hora ("HH:MM"), lote, impurezas (número de unidades), observaciones (texto de la fila, completo, ej. «18 bombón 0,03 H. activo 1era pasada»).
Abajo: observacionesGenerales (texto del recuadro OBSERVACIONES), realizadoPor, verificadoPor.
Responde SOLO JSON: {"filas":[{"fecha":null,"linea":null,"proceso":null,"hora":null,"lote":null,"impurezas":null,"observaciones":null}],"observacionesGenerales":null,"realizadoPor":null,"verificadoPor":null}`;

// Orden: mejor lectura primero; si un modelo está saturado («high demand») se pasa al siguiente sin esperar.
// 28-12-2026 · Modelos de visión ESTABLES primero (los alias «preview/latest» fallaban todos juntos).
// gemini-2.5-flash lee bien manuscrito; 2.0-flash de respaldo; los alias quedan al final por si acaso.
const OCR_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-flash-latest', 'gemini-2.5-flash-lite'];

async function fileToPart(file) {
  // Reduce la foto (máx. 2400 px) para que viaje rápido desde la tablet sin perder la letra.
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return { inlineData: { mimeType: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.88).split(',')[1] } };
}

/* ── Excel RG-CL-044 (plantilla original, filas 6 a 24; observaciones A25; firmas fila 29) ── */
const xmlEsc44 = (v) => String(v).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
const colNum44 = (c) => c.split('').reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
function setCell44(xml, ref, value) {
  const [, col, row] = ref.match(/^([A-Z]+)(\d+)$/);
  const present = value !== '' && value != null;
  const numeric = present && typeof value === 'number' && Number.isFinite(value);
  const body = !present ? '' : numeric ? `<v>${value}</v>` : `<is><t xml:space="preserve">${xmlEsc44(value)}</t></is>`;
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
  const cells = [...inner.matchAll(/<c r="([A-Z]+)\d+"/g)]; const next = cells.find((x) => colNum44(x[1]) > colNum44(col));
  const newInner = next ? inner.slice(0, next.index) + cell + inner.slice(next.index) : inner + cell;
  return xml.replace(rowRe, `<row r="${row}"${rm[1]}>${newInner}</row>`);
}
export const RG044_FILAS = 19;
export async function buildRg044(bytes, p, JSZip, parte = 0) {
  const zip = await JSZip.loadAsync(bytes);
  const path = 'xl/worksheets/sheet1.xml';
  let xml = await zip.file(path).async('string');
  const dmy = (d) => { const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}.${m[2]}.${m[1]}` : String(d || ''); };
  const proc = /^\d{4,}$/.test(p.proceso) ? Number(p.proceso).toLocaleString('es-CL') : p.proceso;
  const rows = p.impurezas.slice(parte * RG044_FILAS, (parte + 1) * RG044_FILAS);
  rows.forEach((x, i) => {
    const r = 6 + i;
    for (const [col, v] of [['A', dmy(x.fecha || p.fecha)], ['B', x.linea || ''], ['C', proc], ['D', x.hora || ''], ['E', x.lote || p.lote || ''], ['F', x.unidades ?? ''], ['G', x.observaciones || '']]) xml = setCell44(xml, col + r, v);
  });
  if (p.observaciones) xml = setCell44(xml, 'A25', 'OBSERVACIONES: ' + p.observaciones);
  const quien = [...new Set(rows.map((x) => String(x.by || '').replace(/\s*✍$/, '')).filter(Boolean))].join(' / ');
  if (quien) xml = setCell44(xml, 'A29', quien);
  zip.file(path, xml);
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

export async function nscOcr(file, { getApp, onStatus = () => {}, signal, prompt = OCR_PROMPT, check = (o) => Array.isArray(o.analisis) } = {}) {
  const [{ getAI, getGenerativeModel, GoogleAIBackend }, part] = await Promise.all([import('https://www.gstatic.com/firebasejs/12.19.0/firebase-ai.js'), fileToPart(file)]);
  const ai = getAI(getApp(), { backend: new GoogleAIBackend() });
  // Caídas temporales de Gemini (fetch, 500/503, ocupado, timeout) → reintentar la pasada completa.
  const esTransitorio = (msg) => /error fetching|failed to fetch|load failed|networkerror|network error|fetch|tardó|lento|high demand|overloaded|unavailable|internal|resource.?exhausted|rate.?limit|\b429\b|\b50[0234]\b|timeout|timed out|deadline/i.test(String(msg));
  const PASADAS = 3, ESPERA = [0, 2500, 5000];
  let tried = [];
  for (let pasada = 0; pasada < PASADAS; pasada++) {
    if (signal?.aborted) throw new Error('Lectura cancelada');
    if (pasada > 0) { onStatus(`Gemini no respondió; reintentando (intento ${pasada + 1} de ${PASADAS})…`); await new Promise((r) => setTimeout(r, ESPERA[pasada])); if (signal?.aborted) throw new Error('Lectura cancelada'); }
    tried = [];
    let algunoTransitorio = false;
    for (const [i, model] of OCR_MODELS.entries()) {
      if (signal?.aborted) throw new Error('Lectura cancelada');
      try {
        onStatus(i ? `Gemini está ocupado, probando otro modelo (${i + 1} de ${OCR_MODELS.length})…` : (pasada ? 'Reintentando leer la ficha con Gemini…' : 'Leyendo la ficha con Gemini…'));
        const m = getGenerativeModel(ai, { model, generationConfig: { temperature: 0, responseMimeType: 'application/json', maxOutputTokens: 16384 } });
        const r = await Promise.race([m.generateContent([prompt, part]), new Promise((_, j) => setTimeout(() => j(new Error('tardó más de 60 s')), 60000))]);
        const out = JSON.parse(r.response.text().replace(/^```(json)?|```$/g, '').trim());
        if (!check(out)) throw new Error('la respuesta no trae filas');
        out._model = model;
        return out;
      } catch (e) {
        const msg = String(e.message || e);
        if (esTransitorio(msg)) algunoTransitorio = true;
        tried.push(`${model}: ${/high demand|overloaded|50[03]|error fetching|failed to fetch/i.test(msg) ? 'ocupado o sin conexión al servicio' : msg.slice(0, 80)}`);
      }
    }
    if (!algunoTransitorio) break; // error de configuración/respuesta: no insistir
  }
  throw new Error('Gemini no pudo leer la ficha ahora (' + tried.join(' · ') + '). Intenta de nuevo en unos minutos o digita el análisis.');
}

/* ───────────────────────── Interfaz ───────────────────────── */
export function mountNsc(host, api) {
  let events = [], sel = '', lastPull = 0, busy = false, err = '', knownAnalisis = new Set(), firstRender = true;
  const CLI = api.cliente === true; // cliente externo: solo lectura, sin copia local ni pesajes
  const open = new Set();
  const q = (s) => host.querySelector(s);
  const who = () => api.user()?.displayName || api.user()?.email || '';
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '_' + Math.random().toString(36).slice(2));
  const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Santiago' });
  const nowHM = () => new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Santiago' });
  /* ── Sin internet: cada evento se guarda primero en este equipo (IndexedDB) y se sube cuando hay conexión ── */
  const LDB = 'acc-nsc-v1';
  const ldb = () => new Promise((ok, no) => { const r = indexedDB.open(LDB, 1); r.onupgradeneeded = () => r.result.createObjectStore('events', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const lput = async (rows) => { if (CLI || !rows.length) return; const d = await ldb(); await new Promise((ok, no) => { const tx = d.transaction('events', 'readwrite'); rows.forEach((r) => tx.objectStore('events').put(r)); tx.oncomplete = ok; tx.onerror = () => no(tx.error); }); d.close(); };
  const lall = async () => { const d = await ldb(); const out = await new Promise((ok, no) => { const q = d.transaction('events').objectStore('events').getAll(); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); d.close(); return out; };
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
    if (api.ensureFirma) await api.ensureFirma(); // BRC: firma personal con PIN en cuentas de área
    const tk = api.firma?.() || '';
    const ev = { id: newId(), at: new Date().toISOString(), by: api.firmante?.() || who(), owner: api.user()?.uid, kind, proceso: procKey(proceso), data, ...extra, ...(tk ? { _firma: tk } : {}), _local: true };
    await lput([ev]);
    events.push(ev);
    void syncOut();
    return ev;
  }
  const fmtProc = (k) => /^\d{4,}$/.test(k) ? Number(k).toLocaleString('es-CL') : k;
  const dmy = (d) => { const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : String(d || ''); };

  /* Imagen del análisis para WhatsApp: vista previa, Compartir (elige chat y confirma) y Descargar imagen. */
  async function compartirImagen(p, a, texto) {
    const base = `NSC ${p.proceso} ${String(a.hora || '').replace(':', '')}`.trim();
    const ov = document.createElement('div'); ov.className = 'nx-imgov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Compartir análisis');
    ov.innerHTML = `<div class="nx-imgbox"><h3>Compartir análisis</h3><div class="nx-imgprev"><i>Armando la imagen…</i></div><div class="nx-imgacts"><button type="button" class="nx-btn nx-wa" data-x="wa" disabled>WhatsApp + imagen</button><button type="button" class="nx-btn" data-x="dl" disabled>Descargar imagen</button><button type="button" class="nx-btn" data-x="close">Cerrar</button></div></div>`;
    document.body.append(ov); let png = null;
    const bajar = () => { if (!png) return; if (api.download) api.download(png, `${base}.png`); else { const l = document.createElement('a'); l.href = URL.createObjectURL(png); l.download = `${base}.png`; l.click(); } };
    ov.onclick = async (e) => { const x = e.target.closest('[data-x]')?.dataset.x; if (e.target === ov || x === 'close') return ov.remove(); if (x === 'dl') return bajar();
      if (x === 'wa') { const file = new File([png], `${base}.png`, { type: 'image/png' }); if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: texto }); return; } catch (er) { if (er?.name === 'AbortError') return; } } bajar(); window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank', 'noopener'); } };
    try {
      const toUrl = async (u) => { try { const b = await (await fetch(u)).blob(); return await new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(b); }); } catch { return null; } };
      let logo = null; try { const t = await (await fetch('assets/globalfood-logo.svg')).text(); logo = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t.replace('<rect width="760" height="190" fill="white"/>', '').replace('fill="#4c4d52"', 'fill="#ffffff"')); } catch { logo = null; }
      const [font, foto] = await Promise.all([toUrl('assets/fonts/anton-sub.woff'), toUrl('assets/portada4/nuez-sin-cascara.jpg')]);
      const { svg, w, h } = nscCardSvg(p, a, { logo, font, foto });
      const img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('No se pudo dibujar la imagen.')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0);
      png = await new Promise((ok) => c.toBlob(ok, 'image/png'));
      const prev = ov.querySelector('.nx-imgprev'); prev.innerHTML = ''; const im = new Image(); im.src = URL.createObjectURL(png); im.alt = 'Imagen del análisis'; prev.append(im);
      ov.querySelectorAll('[data-x="wa"],[data-x="dl"]').forEach((b) => b.disabled = false);
    } catch (er) { ov.querySelector('.nx-imgprev').innerHTML = `<b>${esc(er.message || er)}</b>`; }
  }
  host.innerHTML = `<div class="nx">
    <div class="pp-head"><div class="pp-title"><p class="pp-crumb">${CLI ? 'Informe de calidad' : 'Procesos'}</p><h1>Nuez sin cáscara <span class="nx-live" id="nxLive"><i></i>En vivo</span></h1>
      <p class="pp-sub">${CLI ? 'Resultados de sus procesos, al día. Elija un proceso y descargue el informe.' : 'Cada análisis se ve en todos los equipos apenas se guarda. Carga la ficha con foto o digítala.'}</p></div>
      <div class="pp-actions"${CLI ? ' hidden' : ''}><button type="button" class="secondary" id="nxNewProc">+ Nuevo proceso</button>
        <label class="primary nx-photo">📷 Cargar ficha<input type="file" accept="image/*" id="nxPhoto" data-photo-ui-attached="1" hidden></label><label class="secondary nx-photo">📷 Foto impurezas RG-CL-044<input type="file" accept="image/*" id="nxPhoto44" data-photo-ui-attached="1" hidden></label></div>
    </div>
    ${CLI ? '' : '<section id="nxTurno" aria-label="Turno de nuez sin cáscara"></section><input type="file" accept="image/*" id="nxEv" data-photo-ui-attached="1" hidden>'}
    <nav class="nx-tabs" role="tablist" aria-label="Secciones"><button type="button" role="tab" data-mode="procesos" class="on" aria-selected="true">Procesos</button><button type="button" role="tab" data-mode="norma" aria-selected="false">Norma de presentación</button></nav>
    <div class="nx-layout" id="nxLayout"><aside class="nx-procs" id="nxProcs" aria-label="Procesos"></aside><div id="nxView"></div></div>
    <dialog class="nx-dialog" id="nxDialog"><form method="dialog" id="nxDialogForm"></form></dialog>
  </div>`;

  function render() {
    const procs = nscState(events);
    if (!sel && procs[0]) sel = procs[0].proceso;
    const live = q('#nxLive');
    const pend = pendingOwn().length, offline = !navigator.onLine || !!err;
    live.classList.toggle('off', offline);
    live.classList.toggle('wait', !offline && pend > 0);
    live.innerHTML = offline ? `<i></i>Sin internet${pend ? ` · ${pend} por subir` : ' · trabajando en este equipo'}` : pend ? `<i></i>Subiendo ${pend}…` : `<i></i>En vivo${lastPull ? ' · ' + new Date(lastPull).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''}`;
    live.title = offline ? 'Sin conexión: lo que guardes queda en este equipo y se sube solo al volver internet.' : '';
    q('#nxProcs').innerHTML = (procs.length ? `<div class="nx-plh">Procesos <span>${procs.length}</span></div>` : '') + (procs.length ? procs.slice(0, 30).map((p) => {
      const h = avg(p.analisis.map((a) => a.p.halves));
      const low = p.minHalves && h !== null && h < nscNum(p.minHalves);
      return `<button type="button" class="nx-proc${p.proceso === sel ? ' on' : ''}" data-proc="${esc(p.proceso)}">
        <b>${esc(fmtProc(p.proceso))}</b><em class="${h === null ? 'na' : low ? 'bad' : 'ok'}">${h === null ? '—' : fmt(h) + ' %'}</em>
        <span>${esc(p.cliente || p.producto || p.analisis[0]?.calidad || '—')} · ${p.analisis.length} análisis</span><u>${p.producto && p.cliente ? esc(p.producto) + ' · ' : ''}${p.fecha ? esc(dmy(p.fecha)) : ''}</u></button>`;
    }).join('') : `<div class="nx-empty"><b>Aún no hay procesos.</b><span>Carga la foto de una ficha de análisis o crea un proceso nuevo.</span></div>`);
    host.querySelectorAll('[data-proc]').forEach((b) => b.onclick = () => { sel = b.dataset.proc; render(); });
    const p = procs.find((x) => x.proceso === sel);
    host.querySelectorAll('[data-mode]').forEach((b) => { const on = b.dataset.mode === mode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    q('#nxProcs').hidden = mode === 'norma'; q('#nxLayout').classList.toggle('solo', mode === 'norma');
    if (!CLI) turno(p);
    if (mode === 'norma') { q('#nxView').innerHTML = viewNorma(procs, p); bindNorma(); return; }
    q('#nxView').innerHTML = p ? viewProc(p) : CLI ? `<div class="nx-empty">${lastPull ? '<b>Aún no hay procesos para mostrar.</b><span>Aparecen aquí apenas Calidad registra un proceso del cliente.</span>' : '<b>Cargando procesos…</b><span>Trayendo los datos del servidor.</span>'}</div>` : '';
    bindView(p);
    // En vivo: resalta y baja a los análisis recién llegados (no en la primera carga ni al cambiar de proceso a mano)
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

  /* ── Turno: 1 Proceso del día → 2 Análisis → 3 Pesaje e impurezas → 4 Informe ── */
  let tuStep = '';
  function turno(p) {
    const box = q('#nxTurno'); if (!box) return;
    const hoy = p && p.fecha === today(), A = p?.analisis || [], last = A.at(-1), min = p?.minHalves ? nscNum(p.minHalves) : null;
    const lastBad = last && (last.condicion === 'R' || (min !== null && last.p.halves !== null && last.p.halves < min));
    const paso = tuStep || (!p || !hoy ? 'proc' : 'ana');
    const ahora = !p ? { t: 'Crea el proceso del día o carga la foto de la ficha: la app lo arma.' }
      : !hoy ? { t: `El proceso abierto es del ${dmy(p.fecha)}. Si hoy hay otro, créalo con «+ Nuevo proceso».` }
      : lastBad ? { t: `El análisis de las ${last.hora || '—'} quedó ${last.condicion === 'R' ? 'rechazado' : 'bajo el mínimo de halves'}. Revisa y registra el siguiente.`, bad: true }
      : !A.length ? { t: 'Registra el primer análisis: dicta, saca foto a la ficha o escríbelo.' }
      : { t: `Último análisis a las ${last.hora || '—'}. Registra el siguiente cuando tomes la muestra.` };
    const W = api.canWrite();
    box.innerHTML = turnoHtml({ activo: paso, ahora, pasos: [
      { k: 'proc', label: 'Proceso del día', info: p ? `N° ${fmtProc(p.proceso)}${hoy ? ' · hoy' : ''}` : 'sin proceso', acciones: W ? [{ id: 'nuevo', label: '＋ Nuevo proceso', primary: true }, { id: 'ficha', label: '📷 Foto de la ficha' }] : [] },
      { k: 'ana', label: 'Análisis', info: `${A.length} registrado${A.length === 1 ? '' : 's'}`, bad: !!lastBad, acciones: W && p ? [{ id: 'ana', label: '＋ Análisis (dictar o escribir)', primary: true }, { id: 'ficha', label: '📷 Foto de la ficha' }, ...(last ? [{ id: 'ev', label: '📎 Foto al último análisis' }] : [])] : [] },
      { k: 'pes', label: 'Pesaje e impurezas', info: p ? `${p.pesajes.length} pesaje(s) · ${p.impurezas.length} toma(s)` : '—', acciones: W && p ? [{ id: 'pes', label: '＋ Pesaje', primary: true }, { id: 'imp', label: '＋ Impurezas' }, { id: 'f44', label: '📷 Foto RG-CL-044' }] : [] },
      { k: 'inf', label: 'Informe', info: A.length ? 'listo para compartir' : '—', acciones: p ? [{ id: 'pdf', label: '⬇ Informe PDF' }, { id: 'wa', label: '🟢 Compartir por WhatsApp', attrs: 'class="tu-btn tu-wa"' }] : [] }
    ] });
    bindTurno(box, { onStep: (k) => { tuStep = k; render(); }, acciones: {
      nuevo: () => q('#nxNewProc').click(), ficha: () => q('#nxPhoto').click(), f44: () => q('#nxPhoto44').click(),
      ana: () => openAnalysis(p), pes: () => openWeigh(p), imp: () => openImpureza(p), pdf: () => printReport(p),
      wa: () => q('#nxShare')?.click(), ev: () => { evFor = last?.id; q('#nxEv').click(); }
    } });
  }
  // Foto de evidencia adjunta a un análisis ya guardado (no se vuelven a escribir los datos).
  let evFor = null;
  q('#nxEv') && (q('#nxEv').onchange = (e) => {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file || !evFor) return;
    const url = URL.createObjectURL(file), id = evFor;
    openDialog(`<h2>Adjuntar foto al análisis</h2><img src="${url}" alt="Foto a adjuntar" style="max-width:100%;border-radius:10px"><p class="nx-muted">El análisis no cambia: solo queda la foto como evidencia.</p>`, async () => {
      if (!api.evidence) throw new Error('Esta versión no puede guardar fotos de evidencia.');
      if (!navigator.onLine) throw new Error('Sin internet: la foto no se puede subir ahora.');
      const meta = await api.evidence(id, { id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())), name: file.name || `foto_${Date.now()}.jpg`, type: file.type || 'image/jpeg', blob: file });
      if (meta?.uploadPending) throw new Error('La foto no se pudo subir. ' + (meta.uploadError || ''));
      URL.revokeObjectURL(url);
    }, 'Adjuntar foto');
  });

  /* ── Norma de presentación (NCh529/2:2015) ── */
  let mode = 'procesos';
  const cq = { mitad: null, harnero: null }; // consulta rápida
  const SIEVES = [[13, 'Quedó en 13 mm'], [9, 'Pasó 13 · quedó en 9 mm'], [6, 'Pasó 9 · quedó en 6 mm'], [3, 'Pasó 6 · quedó en 3 mm'], [0, 'Pasó por 3 mm']];
  const sieveTxt = (c) => [c.pasa ? `pasa por ${c.pasa} mm` : '', c.retiene ? `queda retenido en ${c.retiene} mm` : ''].filter(Boolean).join(' y ');
  function classify() {
    if (cq.mitad === 'si') return { cat: NSC_CATS[0], cond: 'Le falta como máximo 1/8 (12,5 %) y conserva su forma característica. La norma no fija harnero para la mitad.' };
    if (cq.mitad !== 'no' || cq.harnero === null) return null;
    const cat = NSC_CATS.find((c) => c.nombre !== 'Mitad' && (c.retiene ?? 0) === cq.harnero);
    return cat ? { cat, cond: cq.harnero === 13 ? 'Queda retenido en 13 mm y es más pequeño que una mitad (incluye la pieza ¾).' : sieveTxt(cat).replace(/^./, (x) => x.toUpperCase()) + '.' } : null;
  }

  function massPct(p) {
    // % en masa del proceso = suma de gramos de la categoría ÷ suma de la muestra (solo análisis con gramos).
    const A = (p?.analisis || []).filter((a) => a.totalG && NSC_PRES.some(([k]) => a.g[k] !== null));
    const tot = A.reduce((s, a) => s + a.totalG, 0);
    return { n: A.length, rows: NSC_CATS.map((c) => ({ c, v: c.key && tot ? A.reduce((s, a) => s + (a.g[c.key] || 0), 0) / tot * 100 : null })) };
  }
  function viewNorma(procs, p) {
    const r = classify(), min = nscNum(p?.minHalves), mp = massPct(p), half = mp.rows[0].v;
    return `<section class="nx-card nx-nview">
      <header class="nx-nhead"><div><p class="nx-eye2">Nueces sin cáscara partidas mecánicamente · <span class="nx-code">NCh529/2:2015</span></p><h2>Norma de presentación</h2></div></header>
      <div class="nx-rule" role="note"><b>Ojo · ¾ = Large</b><span>Mitad solo si conserva su forma y le falta <u>hasta 1/8</u>. Si le falta más de 1/8 (pieza ¾), pasa a <b>Large</b> (cuartos o pedazos grandes).</span></div>
      <div class="nx-ngrid">
        <div class="nx-compare">
          <figure><div class="nx-fig"><img src="assets/nsc/mitad-hd.jpg" alt="Mitad (mariposa) intacta de nuez" loading="lazy"></div><figcaption><b>1 · Mitad entera</b><span>Mariposa completa. Es mitad.</span></figcaption></figure>
          <figure class="oct"><div class="nx-fig"><img src="assets/nsc/mitad-falta-octavo.jpg" alt="Mitad a la que le falta un octavo" loading="lazy"></div><figcaption><b>2 · Le falta hasta 1/8 → sigue siendo Mitad</b><span>Le falta un pedazo chico, como en la foto. Si falta eso o menos, se cuenta como mitad.</span></figcaption></figure>
          <figure class="tq"><div class="nx-fig"><img src="assets/nsc/large-hd.jpg" alt="Pieza ¾ de nuez: le falta más de 1/8 de la mitad" loading="lazy"></div><figcaption><b>3 · Le falta más de 1/8 → Large</b><span>Pieza ¾: le falta más de 1/8. Ya no es mitad; retenida en 13 mm pasa a Large (cuartos o pedazos grandes).</span></figcaption></figure>
        </div>
        <div class="nx-quick" aria-live="polite">
          <h3>Consulta rápida</h3>
          <p class="nx-step"><b>1.</b> ¿Es una mitad que conserva su forma y le falta como máximo 1/8?</p>
          <div class="nx-choices">${[['si', 'Sí, es mitad'], ['no', 'No']].map(([v, l]) => `<button type="button" data-cq-mitad="${v}" class="${cq.mitad === v ? 'on' : ''}" aria-pressed="${cq.mitad === v}">${l}</button>`).join('')}</div>
          ${cq.mitad === 'no' ? `<p class="nx-step"><b>2.</b> ¿En qué harnero quedó la pieza?</p>
          <div class="nx-choices nx-sieves">${SIEVES.map(([v, l]) => `<button type="button" data-cq-h="${v}" class="${cq.harnero === v ? 'on' : ''}" aria-pressed="${cq.harnero === v}"><b>${v ? v + ' mm' : '< 3 mm'}</b><small>${l}</small></button>`).join('')}</div>` : ''}
          ${r ? `<div class="nx-result"><small>Categoría según la norma</small><b>${esc(r.cat.nombre)}</b><span>${esc(r.cond)}</span><em>NCh529/2:2015 · cláusula ${r.cat.clausula}</em></div>` : `<p class="nx-muted">${cq.mitad === 'no' ? 'Elige el harnero donde quedó retenida la pieza.' : 'Responde para ver la categoría.'}</p>`}
          ${cq.mitad ? '<button type="button" class="nx-link" data-cq-reset>Nueva consulta</button>' : ''}
          <p class="nx-note">¿Sin harnero a mano? Usa la regla en milímetros de más abajo.</p>
        </div>
      </div>
      ${rulerSection()}
      <section class="nx-afiche" aria-label="Afiche Chilenut de daños y defectos">
        <div class="nx-afhead"><div><p class="nx-eye2">Referencia Chilenut</p><h3>Daños y defectos · Presentación</h3></div>
          <div class="nx-afbtns"><a class="nx-btn" href="assets/nsc/afiche-chilenut.jpg" target="_blank" rel="noopener">Ver afiche completo</a><a class="nx-btn" href="assets/nsc/afiche-chilenut.pdf" download="Chilenut-danos-y-defectos.pdf">Descargar PDF</a></div></div>
        <a class="nx-afstrip" href="assets/nsc/presentacion-chilenut.jpg" target="_blank" rel="noopener"><img src="assets/nsc/presentacion-chilenut.jpg" alt="Presentación según Chilenut: mitades, cuartos o pedazos grandes (Large) y cuartillos o pedazos medianos" loading="lazy" width="2363" height="553"></a>
        <a class="nx-afmini" href="assets/nsc/afiche-chilenut.jpg" target="_blank" rel="noopener"><img src="assets/nsc/afiche-chilenut-mini.jpg" alt="Afiche completo: daños en la cáscara, en la semilla y presentación" loading="lazy" width="480" height="672"><span>Daños en la cáscara · Daños en la semilla · Presentación<br><small>Toca para abrir y hacer zoom</small></span></a>
      </section>
      <h3 class="nx-h3">Categorías</h3>
      <div class="nx-tablewrap"><table class="nx-ntable"><thead><tr><th>Categoría</th><th>Criterio visual</th><th class="c">Pasa por</th><th class="c">Retenido en</th></tr></thead>
        <tbody>${NSC_CATS.map((c) => `<tr class="${r?.cat === c ? 'hit' : ''}"><td><b>${esc(c.nombre)}</b><small>Cl. ${c.clausula}</small></td><td>${esc(c.visual)}</td><td class="c">${c.pasa ? c.pasa + ' mm' : '—'}</td><td class="c">${c.retiene ? c.retiene + ' mm' : '—'}</td></tr>`).join('')}</tbody></table></div>
      <div class="nx-ngrid2">
        <div class="nx-mass"><h3 class="nx-h3">% en masa del proceso ${p ? `<select data-norma-proc aria-label="Proceso">${procs.map((x) => `<option value="${esc(x.proceso)}" ${x.proceso === p.proceso ? 'selected' : ''}>Proceso ${esc(fmtProc(x.proceso))}</option>`).join('')}</select>` : ''}</h3>
          ${p && mp.n ? `<p class="nx-muted">Calculado con los gramos registrados en ${mp.n} análisis (gramos de la categoría ÷ gramos de la muestra).</p>
          <div class="nx-hb">${mp.rows.map(({ c, v }) => `<div class="${c.key === 'halves' ? 'top' : ''}"><span>${esc(c.nombre)}</span><i><b style="width:${v === null ? 0 : Math.min(100, v).toFixed(1)}%"></b></i><em>${v === null ? (c.key ? '—' : 'no se registra') : fmt(v) + ' %'}</em></div>`).join('')}</div>`
          : `<p class="nx-muted">${p ? 'Este proceso aún no tiene análisis con gramos registrados.' : 'Aún no hay procesos con análisis.'}</p>`}</div>
        <div class="nx-client"><h3 class="nx-h3">Requisito del cliente</h3><p class="nx-muted">Dato del cliente, aparte de la clasificación de la norma.</p>
          ${p ? `<div class="nx-cmin"><small>Mínimo de mitades${p.cliente ? ' · ' + esc(p.cliente) : ''}</small><b>${min === null ? 'Sin definir' : fmt(min) + ' %'}</b>
            ${min !== null && half !== null ? `<span class="${half >= min ? 'ok' : 'bad'}">Proceso: ${fmt(half)} % de mitades en masa · ${half >= min ? 'cumple' : 'bajo el mínimo'}</span>` : min === null ? '<span>Defínelo en ✎ Editar datos del proceso.</span>' : ''}</div>` : '<p class="nx-muted">Selecciona un proceso.</p>'}</div>
      </div>
    </section>`;
  }
  /* ── Regla en milímetros reales ──
     El navegador no conoce el tamaño físico de la pantalla. Se calibra UNA vez por equipo con una tarjeta
     de tamaño estándar (cédula de identidad o tarjeta bancaria: 85,60 mm de largo, norma ISO/IEC 7810 ID-1).
     La calibración queda guardada en el equipo; si cambia el zoom o la resolución, la app pide recalibrar. */
  const CAL_KEY = 'acc-nsc-regla-v1', CARD_MM = 85.6;
  const calSig = () => `${Math.round(devicePixelRatio * 1000)}|${screen.width}x${screen.height}`;
  const readCal = () => { try { const c = JSON.parse(localStorage.getItem(CAL_KEY) || 'null'); return c && c.pxPerMm > 0 ? c : null; } catch { return null; } };
  const saveCal = (pxPerMm) => { try { localStorage.setItem(CAL_KEY, JSON.stringify({ pxPerMm, sig: calSig(), at: new Date().toISOString(), by: who() })); } catch {} };
  function rulerState() { const c = readCal(); if (!c) return { ok: false, ppm: 96 / 25.4, why: 'sin calibrar' }; if (c.sig !== calSig()) return { ok: false, ppm: c.pxPerMm, why: 'cambió el zoom o la pantalla' }; return { ok: true, ppm: c.pxPerMm, at: c.at }; }
  function rulerSvg(ppm, mm) {
    const w = Math.round(mm * ppm), h = 64, t = [];
    for (let i = 0; i <= mm; i++) { const x = (i * ppm).toFixed(2), L = i % 10 === 0 ? 30 : i % 5 === 0 ? 20 : 12; t.push(`<line x1="${x}" x2="${x}" y1="0" y2="${L}"/>`); if (i % 10 === 0) t.push(`<text x="${x}" y="46" text-anchor="${i === 0 ? 'start' : i === mm ? 'end' : 'middle'}">${i / 10}</text>`); }
    return `<svg class="nx-ruler" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="width:${w}px;height:${h}px" aria-label="Regla de ${mm} mm">${t.join('')}<text x="${w}" y="60" text-anchor="end" class="u">cm</text></svg>`;
  }
  const holesSvg = (ppm) => `<div class="nx-holes">${[13, 9, 6, 3].map((d) => { const px = d * ppm; return `<div class="nx-hole"><span style="width:${px.toFixed(2)}px;height:${px.toFixed(2)}px"></span><b>${d} mm</b></div>`; }).join('')}</div>`;
  let medida = 0; // mm marcados con el deslizador
  const catPorMedida = (mm) => mm >= 13 ? { n: 'Mitad o Large', d: 'Queda en 13 mm. Es mitad solo si conserva su forma y le falta hasta 1/8. Si le falta más de 1/8 (ej. ¾), pasa a Large.' }
    : mm >= 9 ? { n: 'Trozo mediano', d: 'Pasa 13 mm y queda en 9 mm.' } : mm >= 6 ? { n: 'Trozos de 6 a 9', d: 'Pasa 9 mm y queda en 6 mm.' }
    : mm >= 3 ? { n: 'Trozos de 3 a 6', d: 'Pasa 6 mm y queda en 3 mm.' } : mm > 0 ? { n: 'Harina', d: 'Pasa por 3 mm.' } : null;
  // Medidor: regla a tamaño real (estilo regla física) + resultado en negro con fotos de referencia.
  const RMAX = 40; // la regla dibuja hasta 40 mm; se recorta al ancho de la pantalla
  const ZONAS = [[0, 3, 'Harina'], [3, 6, '3–6'], [6, 9, '6–9'], [9, 13, 'Mediano'], [13, 99, 'Mitad / Large']];
  const fmtMm = (v) => v.toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const fotosMedida = (mm) => !mm ? '' : mm >= 13
    ? '<figure><img src="assets/nsc/mitad-hd.jpg" alt=""><figcaption>Mitad</figcaption></figure><figure><img src="assets/nsc/large-hd.jpg" alt=""><figcaption>¾ = Large</figcaption></figure>'
    : '<figure><img src="assets/nsc/large-hd.jpg" alt=""><figcaption>Trozo</figcaption></figure>';
  const resHtml = (c) => `<div class="nx-mtop"><div class="nx-mnum"><b>${fmtMm(medida)}</b><span>mm</span></div><div class="nx-mfotos">${fotosMedida(medida)}</div></div><div class="nx-mcat"><span class="cat">${c ? esc(c.n) : 'Arrastra la marca'}</span><small>${c ? esc(c.d) : 'Pon la pieza con un borde en el 0 y lleva la marca naranja hasta el otro borde.'}</small></div>`;
  const zonasHtml = () => `<div class="nx-mzones" aria-hidden="true">${ZONAS.map(([a, b, l]) => `<span class="${medida > 0 && medida >= a && medida < b ? 'on' : ''}"><i></i>${l}</span>`).join('')}</div>`;
  function medidorHtml(ppm) {
    const c = catPorMedida(medida), at = (m) => (m * ppm).toFixed(2) + 'px';
    const ticks = Array.from({ length: RMAX + 1 }, (_, i) => `<b class="tk${i % 10 === 0 ? ' xl' : i % 5 === 0 ? ' big' : ''}" style="left:${at(i)}">${i % 5 === 0 ? `<em>${i}</em>` : ''}</b>`).join('');
    const sieves = [3, 6, 9, 13].map((m) => `<u class="sv" style="left:${at(m)}"></u>`).join('');
    return `<div class="nx-medidor"><div class="nx-mruler"><div class="nx-mtrack" id="nxMTrack" style="width:${at(RMAX)}" role="slider" tabindex="0" aria-label="Medida de la pieza en milímetros" aria-valuemin="0" aria-valuemax="${RMAX}" aria-valuenow="${medida}">
        ${ticks}${sieves}<div class="nx-mfill" style="width:${at(medida)}"></div><div class="nx-mhandle" style="left:${at(medida)}"><span></span></div></div>
        <p class="nx-mlegend"><u class="sv"></u> harneros 3 · 6 · 9 · 13 mm<span>tamaño real · mm</span></p></div>
      <div class="nx-mres">${resHtml(c)}${zonasHtml()}</div>
      <div class="nx-row nx-msteps"><button type="button" class="nx-btn" data-mstep="-0.5">− 0,5 mm</button><button type="button" class="nx-btn" data-mstep="0.5">+ 0,5 mm</button></div></div>`;
  }
  function bindMedidor(root, ppm) {
    const tr = root.querySelector('#nxMTrack'); if (!tr) return;
    const box = tr.closest('.nx-medidor');
    const maxMm = () => Math.max(5, Math.min(RMAX, Math.floor((tr.parentElement.clientWidth - 4) / ppm)));
    const clamp = (v) => Math.max(0, Math.min(maxMm(), v));
    // Se actualiza en el lugar (sin redibujar la regla) para que el arrastre con el dedo no se corte.
    let lastCat = null;
    const upd = () => {
      const c = catPorMedida(medida), px = (medida * ppm).toFixed(2) + 'px';
      box.querySelector('.nx-mfill').style.width = px; box.querySelector('.nx-mhandle').style.left = px; tr.setAttribute('aria-valuenow', medida);
      const res = box.querySelector('.nx-mres'), key = c?.n || '';
      if (key !== lastCat) { res.innerHTML = resHtml(c) + zonasHtml(); lastCat = key; } else res.querySelector('.nx-mnum b').textContent = fmtMm(medida);
    };
    const setX = (clientX) => { const r = tr.getBoundingClientRect(); medida = clamp(Math.round(((clientX - r.left) / ppm) * 2) / 2); upd(); };
    let drag = false;
    tr.addEventListener('pointerdown', (e) => { drag = true; try { tr.setPointerCapture(e.pointerId); } catch {} setX(e.clientX); e.preventDefault(); });
    tr.addEventListener('pointermove', (e) => { if (drag) setX(e.clientX); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => tr.addEventListener(t, () => { drag = false; }));
    // Respaldo táctil para navegadores que no entregan eventos de puntero al arrastrar.
    tr.addEventListener('touchstart', (e) => { if (e.touches[0]) setX(e.touches[0].clientX); }, { passive: true });
    tr.addEventListener('touchmove', (e) => { if (e.touches[0]) { setX(e.touches[0].clientX); e.preventDefault(); } }, { passive: false });
    tr.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); medida = clamp(medida + 0.5); upd(); } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); medida = clamp(medida - 0.5); upd(); } });
    box.querySelectorAll('[data-mstep]').forEach((b) => b.onclick = () => { medida = clamp(medida + Number(b.dataset.mstep)); upd(); });
    lastCat = catPorMedida(medida)?.n || '';
  }
  function rulerSection() {
    const r = rulerState();
    return `<div class="nx-rule-sec" id="nxRuler"><h3 class="nx-h3">Regla en milímetros ${r.ok ? '<span class="nx-calok">✓ calibrada en este equipo</span>' : ''}</h3>
      <div class="nx-howto">
        <ol>
          ${r.ok ? '' : '<li class="first"><span><b>Primero calibra este equipo</b> con el botón «Calibrar» de abajo. Se hace una sola vez: pones una cédula o tarjeta sobre la pantalla y ajustas hasta que calce.</span></li>'}
          <li><span><b>Deja el teléfono plano</b> sobre la mesa, con la pantalla hacia arriba.</span></li>
          <li><span><b>Pon la pieza de nuez sobre la regla</b>, con su borde izquierdo justo en el <b>0</b>.</span></li>
          <li><span><b>Arrastra la bolita naranja</b> con el dedo hasta el borde derecho de la pieza, donde es más ancha. Para afinar usa «− 0,5» y «+ 0,5».</span></li>
          <li><span><b>Lee el recuadro negro:</b> te dice cuántos milímetros mide y en qué categoría queda.</span></li>
        </ol>
        <div class="nx-howwhy"><p><b>¿Qué significa la categoría?</b></p>
          <p>En la planta las piezas se separan con harneros (planchas con agujeros). El tamaño dice por qué agujero pasaría la pieza:</p>
          <ul><li><b>13 mm o más:</b> mitad o Large. Ahí mira la forma: si está entera como mariposa, o le falta solo un poquito (hasta 1/8), es <b>mitad</b>. Si le falta un pedazo más grande, como la ¾, es <b>Large</b>.</li><li><b>9 a 13 mm:</b> trozo mediano.</li><li><b>3 a 9 mm:</b> trozos chicos (6 a 9 y 3 a 6).</li><li><b>Menos de 3 mm:</b> harina.</li></ul></div>
      </div>
      <div class="${r.ok ? '' : 'warn'}">${medidorHtml(r.ppm)}</div>
      <details class="nx-more"><summary>Regla de 10 cm y círculos de harnero</summary><p class="nx-muted">Si la pieza no cabe en el círculo de un harnero, quedaría retenida en ese harnero.</p>
      <div class="nx-rulerwrap${r.ok ? '' : ' warn'}">${rulerSvg(r.ppm, 100)}</div>
      ${holesSvg(r.ppm)}</details>
      <div class="nx-row"><button type="button" class="nx-btn" data-ruler-full>⤢ Pantalla completa</button><button type="button" class="nx-btn${r.ok ? '' : ' nx-primary'}" data-ruler-cal>${r.ok ? 'Recalibrar' : 'Calibrar este equipo (una vez)'}</button></div></div>`;
  }
  function openCalibration() {
    const start = rulerState().ppm;
    openDialog(`<h2>Calibrar la regla de este equipo</h2>
      <p>Se hace <b>una sola vez</b> por tablet o teléfono. Pon una <b>cédula de identidad o tarjeta bancaria</b> sobre la pantalla, con el borde izquierdo en la línea naranja, y mueve el control hasta que el rectángulo mida exactamente lo mismo que la tarjeta.</p>
      <div class="nx-calbox"><div class="nx-calcard" id="nxCalCard" style="width:${(CARD_MM * start).toFixed(1)}px;height:${(53.98 * start).toFixed(1)}px"><span>85,6 mm</span></div></div>
      <label class="nx-full">Ajuste<input type="range" id="nxCalRange" min="${(start * 0.5).toFixed(3)}" max="${(start * 2.2).toFixed(3)}" step="0.005" value="${start.toFixed(3)}"></label>
      <div class="nx-row"><button type="button" class="nx-btn" data-cal="-1">− más chico</button><button type="button" class="nx-btn" data-cal="1">+ más grande</button></div>
      <input type="hidden" name="ppm" id="nxCalPpm" value="${start}">
      <p class="nx-muted">No cambies el zoom del navegador después de calibrar. Si cambia, la app avisa y pide calibrar de nuevo.</p>`, async (fd) => {
      const v = Number(fd.get('ppm')); if (!(v > 0)) throw new Error('Ajusta el rectángulo primero.');
      saveCal(v);
    }, 'Guardar calibración');
    const rg = q('#nxCalRange'), card = q('#nxCalCard'), hid = q('#nxCalPpm');
    const set = (v) => { rg.value = v; hid.value = v; card.style.width = (CARD_MM * v).toFixed(1) + 'px'; card.style.height = (53.98 * v).toFixed(1) + 'px'; };
    rg.oninput = () => set(Number(rg.value));
    form().querySelectorAll('[data-cal]').forEach((b) => b.onclick = () => set(Math.max(Number(rg.min), Math.min(Number(rg.max), Number(rg.value) + Number(b.dataset.cal) * 0.01))));
  }
  function openRulerFull() {
    const r = rulerState(), el = document.createElement('div');
    el.className = 'nx-rfull';
    el.innerHTML = `<button type="button" class="nx-btn" data-close>✕ Cerrar</button>${medidorHtml(r.ppm)}<div class="nx-rulerwrap">${rulerSvg(r.ppm, Math.floor((Math.min(innerWidth, 900) - 40) / r.ppm))}</div>${holesSvg(r.ppm)}`;
    document.body.appendChild(el);
    bindMedidor(el, r.ppm);
    el.querySelector('[data-close]').onclick = () => { el.remove(); document.exitFullscreen?.().catch(() => {}); };
    el.requestFullscreen?.().catch(() => {});
  }
  function bindNorma() {
    const cb = q('[data-ruler-cal]'); if (cb) cb.onclick = () => { openCalibration(); };
    bindMedidor(host, rulerState().ppm);
    const fb = q('[data-ruler-full]'); if (fb) fb.onclick = openRulerFull;
    host.querySelectorAll('[data-cq-mitad]').forEach((b) => b.onclick = () => { cq.mitad = b.dataset.cqMitad; if (cq.mitad === 'si') cq.harnero = null; render(); });
    host.querySelectorAll('[data-cq-h]').forEach((b) => b.onclick = () => { cq.harnero = Number(b.dataset.cqH); render(); });
    const rs = q('[data-cq-reset]'); if (rs) rs.onclick = () => { cq.mitad = null; cq.harnero = null; render(); };
    const ps = q('[data-norma-proc]'); if (ps) ps.onchange = () => { sel = ps.value; render(); };
  }

  const detail = (a) => `<div class="nx-detail">${NSC_GROUPS.map((grp) => `<div><h5>${grp.title}</h5><table><thead><tr><th></th>${grp.items.map(([, , s]) => `<th>${s}</th>`).join('')}<th>Total</th></tr></thead>
    <tbody><tr><th>%</th>${grp.items.map(([k]) => `<td>${a.p[k] === null ? '' : fmt(a.p[k])}</td>`).join('')}<td>${sumOf(a.p, grp.items) === null ? '' : fmt(sumOf(a.p, grp.items))}</td></tr></tbody></table></div>`).join('')}
    ${CLI ? '' : `<p class="nx-muted">Registrado por ${esc(a.by || '—')}${a.editado ? ' · editado' : ''}${a.raw?.origen === 'foto' ? ' · cargado desde foto' : ''}</p>`}</div>`;

  function viewProc(p) {
    const A = p.analisis, min = nscNum(p.minHalves), W = api.canWrite();
    const H = avg(A.map((a) => a.p.halves)), last = A[A.length - 1];
    const tg = avg(A.map((a) => a.p.trozoGrande)), hum = avg(A.map((a) => a.humedad));
    const defAvg = avg(A.map(nscDefTotal)), claros = avg(A.map((a) => sumOf(a.p, NSC_COLOR) === null ? null : (a.p.extraLight || 0) + (a.p.light || 0)));
    const pesos = p.pesajes.map((x) => x.peso).filter((x) => x), pesoAvg = avg(pesos);
    const under = min !== null ? A.filter((a) => a.p.halves !== null && a.p.halves < min).length : 0;
    const rech = A.filter((a) => a.condicion === 'R').length;
    const status = min === null || H === null ? '' : H >= min ? `<span class="nx-ok">Cumple · mínimo ${fmt(min)} %</span>` : `<span class="nx-bad">Bajo el mínimo de ${fmt(min)} %</span>`;
    const CC = ['#f6e7b4', '#ecd28a', '#d9b35c', '#b98a3a', '#8f6a2d', '#6b4f22', '#46341a'];
    const colorAvg = NSC_COLOR.map(([k, l], i) => [l, avg(A.map((a) => a.p[k])), CC[i]]).filter(([, v]) => v);
    const defs = NSC_DEF.map(([k, l]) => [l, avg(A.map((a) => a.p[k]))]).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
    const ct = colorAvg.reduce((s, [, v]) => s + v, 0) || 1;
    const showOtros = A.some((a) => sumOf(a.p, NSC_PRES.slice(5))), showColor = A.some((a) => colorTop(a)), showDef = A.some((a) => nscDefTotal(a) !== null), showCal = new Set(A.map((a) => a.calidad || '')).size > 1 || !p.producto;
    const rows = A.map((a) => {
      const low = min !== null && a.p.halves !== null && a.p.halves < min, top = colorTop(a), dt = nscDefTotal(a), isOpen = open.has(a.id);
      const otrosPres = sumOf(a.p, NSC_PRES.slice(5));
      return `<tr data-rowid="${esc(a.id)}" class="${low ? 'low' : ''}${isOpen ? ' open' : ''}">
      <td>${events.find((e) => e.id === a.id)?._local ? '<span class="nx-pend" title="Guardado en este equipo; se sube al volver internet">●</span>' : ''}<button type="button" class="nx-tog" data-toggle="${esc(a.id)}" aria-expanded="${isOpen}" title="Ver color y defectos">${isOpen ? '▾' : '▸'}</button><b>${esc(a.hora || '—')}</b>${a.fecha && a.fecha !== p.fecha ? `<small>${esc(dmy(a.fecha))}</small>` : ''}</td>
      <td>${esc(a.linea || '—')}</td>${showCal ? `<td>${esc(a.calidad || '—')}</td>` : ''}<td class="n">${fmt(a.humedad)}</td>
      ${NSC_PRES.slice(0, 5).map(([k], j) => `<td class="n${j === 0 ? ' hv' : ''}">${a.p[k] === null ? '—' : fmt(a.p[k])}</td>`).join('')}
      ${showOtros ? `<td class="n">${otrosPres === null ? '—' : fmt(otrosPres)}</td>` : ''}
      ${showColor ? `<td>${top ? `${esc(top[0])} <small>${fmt(top[1])} %</small>` : '—'}</td>` : ''}
      ${showDef ? `<td class="n">${dt === null ? '—' : fmt(dt) + ' %'}</td>` : ''}
      <td class="c">${a.condicion ? `<span class="nx-cond ${a.condicion === 'R' ? 'r' : 'a'}">${esc(a.condicion)}</span>` : '—'}</td>
      <td>${esc(a.selladora || '—')}</td>
      <td class="nx-acts">${W ? `<button type="button" class="nx-ic" data-edit="${esc(a.id)}" title="Editar análisis">✎</button><button type="button" class="nx-ic x" data-anular="${esc(a.id)}" title="Anular análisis">✕</button>` : ''}</td></tr>
      ${isOpen ? `<tr class="nx-drow"><td colspan="16">${detail(a)}</td></tr>` : ''}`;
    }).join('');
    const tieneCli = !!(p.cliente && String(p.cliente).trim());
    return `<section class="nx-head${tieneCli ? ' nx-head-cli' : ''}">
      <div class="nx-id"><small>${tieneCli ? 'Cliente' : 'Proceso N°'}</small><b>${esc(tieneCli ? p.cliente : fmtProc(p.proceso))}</b>${tieneCli ? `<span class="nx-procno">Proceso N° ${esc(fmtProc(p.proceso))}</span>` : ''}${W ? '<button type="button" class="nx-link" id="nxEditProc">✎ Editar datos</button>' : ''}<button type="button" class="nx-btn nx-dark nx-dl" id="nxPrint">⬇ Descargar informe (PDF)</button>${CLI ? '' : '<button type="button" class="nx-btn nx-wa" id="nxShare">🟢 Compartir por WhatsApp</button>'}</div>
      <dl class="nx-meta">${[['Producto', p.producto], ['Productor', p.productor], ['Lote', p.lote], ['Variedad', p.variedad], ['Fecha', dmy(p.fecha)], ['Mercado', ({ nacional: 'Nacional', exportacion: 'Exportación', servicio: 'Servicio' })[p.mercado] || p.mercado], ['Mínimo halves', p.minHalves ? p.minHalves + ' %' : '']].map(([l, v]) => `<div><dt>${l}</dt><dd>${esc(v || '—')}</dd></div>`).join('')}</dl>
    </section>
    <section class="nx-kpis pp-kpis">
      <div class="nx-k main"><small>Halves (mariposa) promedio</small><b>${H === null ? '—' : fmt(H)}<i>%</i></b>${status}</div>
      <div class="nx-k"><small>Último análisis</small><b>${last && last.p.halves !== null ? fmt(last.p.halves) + '<i>%</i>' : '—'}</b><span>${last ? 'a las ' + esc(last.hora) + (last.linea ? ' · línea ' + esc(last.linea) : '') : ''}</span></div>
      <div class="nx-k"><small>Large (trozo grande)</small><b>${tg === null ? '—' : fmt(tg) + '<i>%</i>'}</b><span>Incluye las ¾ (les falta más de 1/8)</span></div>
      <div class="nx-k"><small>Defectos internos</small><b>${defAvg === null ? '—' : fmt(defAvg) + '<i>%</i>'}</b><span>${defs[0] ? 'Principal: ' + esc(defs[0][0]) : ''}</span></div>
      <div class="nx-k"><small>Extra Light + Light</small><b>${claros === null ? '—' : fmt(claros) + '<i>%</i>'}</b><span>${hum === null ? '' : 'Humedad ' + fmt(hum) + ' %'}</span></div>
      <div class="nx-k"><small>Análisis</small><b>${A.length}</b><span>${[min !== null ? (under ? `${under} bajo el mínimo` : 'todos sobre el mínimo') : '', rech ? `${rech} rechazado${rech > 1 ? 's' : ''}` : '', pesoAvg ? `caja ${fmt(pesoAvg, 0)} g` : ''].filter(Boolean).join(' · ')}</span></div>
    </section>
    <div class="nx-grid">
      <section class="nx-card nx-span3"><h3>Halves por análisis <small>% de mitades${min !== null ? ' · línea naranja = mínimo del cliente' : ''}</small></h3>${A.some((a) => a.p.halves !== null) ? `<div class="nx-chartwrap">${chartHalves(A, min)}</div>` : '<p class="nx-muted">Sin análisis todavía.</p>'}
        ${colorAvg.length || defs.length ? `<div class="nx-sub2">
          <div><h4>Color promedio</h4>${colorAvg.length ? `<div class="nx-stack">${colorAvg.map(([l, v, c]) => `<i style="width:${(v / ct * 100).toFixed(1)}%;background:${c}" title="${esc(l)} ${fmt(v)} %"></i>`).join('')}</div><ul class="nx-leg">${colorAvg.map(([l, v, c]) => `<li><i style="background:${c}"></i>${esc(l)}<b>${fmt(v)} %</b></li>`).join('')}</ul>` : '<p class="nx-muted">Sin datos de color.</p>'}</div>
          <div><h4>Defectos internos</h4>${defs.length ? `<div class="nx-hb">${defs.slice(0, 6).map(([l, v], i) => `<div class="${i ? '' : 'top'}"><span>${esc(l)}</span><i><b style="width:${(v / defs[0][1] * 100).toFixed(1)}%"></b></i><em>${fmt(v)} %</em></div>`).join('')}</div>` : '<p class="nx-muted">Sin defectos registrados.</p>'}</div>
        </div>` : ''}</section>
    </div>
    <section class="nx-card"><div class="nx-cardhead"><h3>Análisis <small>${A.length} · valores en %</small></h3>
      ${W ? '<div class="nx-row"><button type="button" class="nx-btn nx-dark" id="nxAddA">+ Análisis</button><button type="button" class="nx-btn" id="nxAddW">+ Pesaje</button><button type="button" class="nx-btn" id="nxAddI">+ Impurezas</button></div>' : ''}</div>
      <div class="nx-tablewrap"><table class="nx-table"><thead><tr><th>Hora</th><th>Línea</th>${showCal ? '<th>Calidad</th>' : ''}<th class="n">Hum. %</th>${NSC_PRES.slice(0, 5).map(([, , s], j) => `<th class="n${j === 0 ? ' hv' : ''}">${s}</th>`).join('')}${showOtros ? '<th class="n">Otros pres.</th>' : ''}${showColor ? '<th>Color principal</th>' : ''}${showDef ? '<th class="n">Defectos</th>' : ''}<th class="c">Cond.</th><th>Selladora</th><th></th></tr></thead>
      <tbody>${rows || `<tr><td colspan="16" class="nx-muted">Sin análisis. Usa «+ Análisis» o carga la foto de la ficha.</td></tr>`}</tbody></table></div>
      <div class="nx-mlist">${A.slice().reverse().map((a) => { const low = min !== null && a.p.halves !== null && a.p.halves < min, dt = nscDefTotal(a), top = colorTop(a), pend = events.find((e) => e.id === a.id)?._local, isOpen = open.has(a.id);
        return `<article class="nx-mcard${low ? ' low' : ''}"><header><b>${esc(a.hora || '—')}</b><span>${esc([a.linea && 'Línea ' + a.linea, a.selladora].filter(Boolean).join(' · '))}</span>${pend ? '<span class="nx-pend">● por subir</span>' : ''}${a.condicion ? `<span class="nx-cond ${a.condicion === 'R' ? 'r' : 'a'}">${esc(a.condicion)}</span>` : ''}</header>
          <div class="nx-mgrid"><div class="hv"><small>Halves</small><b>${a.p.halves === null ? '—' : fmt(a.p.halves) + '<i>%</i>'}</b></div><div><small>T. grande</small><b>${a.p.trozoGrande === null ? '—' : fmt(a.p.trozoGrande) + '<i>%</i>'}</b></div><div><small>Defectos</small><b>${dt === null ? '—' : fmt(dt) + '<i>%</i>'}</b></div><div><small>Color</small><b class="t">${top ? esc(top[0]) : '—'}</b></div></div>
          ${isOpen ? detail(a) : ''}
          <footer><button type="button" class="nx-btn" data-toggle="${esc(a.id)}">${isOpen ? 'Ocultar detalle' : 'Ver detalle'}</button>${CLI ? '' : `<button type="button" class="nx-btn nx-wa" data-wa="${esc(a.id)}">WhatsApp + imagen</button>`}${W ? `<button type="button" class="nx-btn" data-evid="${esc(a.id)}">📎 Foto${api.evidenceCount?.(a.id) ? ' · ' + api.evidenceCount(a.id) : ''}</button>` : ''}${W ? `<button type="button" class="nx-ic" data-edit="${esc(a.id)}" title="Editar análisis">✎</button><button type="button" class="nx-ic x" data-anular="${esc(a.id)}" title="Anular análisis">✕</button>` : ''}</footer></article>`; }).join('') || '<p class="nx-muted">Sin análisis todavía.</p>'}</div></section>
    ${!CLI && p.pesajes.length ? `<section class="nx-card"><h3>Verificación de pesaje <small>gramos por caja</small></h3><div class="nx-pesos">${p.pesajes.map((w) => `<div><small>${esc(w.hora || '—')}</small><b>${fmt(w.peso, 0)} g</b>${W ? `<span><button type="button" class="nx-ic" data-wedit="${esc(w.id)}" title="Editar pesaje">✎</button><button type="button" class="nx-ic x" data-anular="${esc(w.id)}" title="Anular pesaje">✕</button></span>` : ''}</div>`).join('')}</div></section>` : ''}
    ${!CLI && p.impurezas.length ? `<section class="nx-card nx-imp"><h3>Impurezas <small>RG-CL-044 · unidades por toma</small><button type="button" class="nx-btn nx-xls44" id="nxXls44">⬇ Excel RG-CL-044</button></h3>
      <div class="nx-impk"><div><span>Tomas</span><b>${p.impurezas.length}</b></div><div><span>Total impurezas</span><b>${fmt(p.impurezas.reduce((t, x) => t + (x.unidades || 0), 0), 0)}</b></div><div><span>Promedio por toma</span><b>${fmt(p.impurezas.reduce((t, x) => t + (x.unidades || 0), 0) / p.impurezas.length, 1)}</b></div><div><span>Máximo</span><b>${fmt(Math.max(...p.impurezas.map((x) => x.unidades || 0)), 0)}</b></div></div>
      <div class="nx-imp-bars">${p.impurezas.map((x) => { const mx = Math.max(1, ...p.impurezas.map((y) => y.unidades || 0)); return `<div title="${esc(x.hora)} · ${fmt(x.unidades, 0)} unidades"><i style="height:${Math.round(((x.unidades || 0) / mx) * 100)}%"></i><b>${fmt(x.unidades, 0)}</b><small>${esc(x.hora)}</small></div>`; }).join('')}</div>
      <div class="nx-tablewrap nx-imp-t"><table class="nx-table"><thead><tr><th>Hora</th><th>Línea</th><th>Lote</th><th>Impurezas</th><th>Observaciones</th><th>Registró</th><th></th></tr></thead><tbody>${p.impurezas.map((x) => `<tr><td>${esc(x.hora)}</td><td>${esc(x.linea || '')}</td><td>${esc(x.lote || '')}</td><td><b>${fmt(x.unidades, 0)}</b> un</td><td class="nx-imp-obs">${esc(x.observaciones || '')}</td><td class="nx-muted">${esc(x.by || '')}${x.editado ? ' · editado' : ''}</td><td class="nx-acts">${W ? `<button type="button" class="nx-ic" data-iedit="${esc(x.id)}" title="Corregir">✎</button><button type="button" class="nx-ic x" data-anular="${esc(x.id)}" title="Anular">✕</button>` : ''}</td></tr>`).join('')}</tbody></table></div></section>` : ''}
    ${CLI ? '' : historyCard(p)}
    ${p.observaciones ? `<section class="nx-card nx-obs"><h3>Observaciones</h3><p>${esc(p.observaciones)}</p></section>` : ''}`;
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

  /** Informe para imprimir o guardar como PDF: copia limpia de la vista con encabezado ACC Global Food. */
  function printReport(p) {
    document.getElementById('nxPrintArea')?.remove();
    const prev = new Set(open); p.analisis.forEach((a) => open.add(a.id)); render(); // con el detalle de cada análisis
    const box = document.createElement('div'); box.id = 'nxPrintArea';
    const hoy = new Date().toLocaleString('es-CL', { timeZone: 'America/Santiago', dateStyle: 'short', timeStyle: 'short' });
    box.innerHTML = `<header class="nxp-head"><img src="assets/globalfood-logo.svg" alt="ACC Global Food"><div><b>Informe de calidad · Nuez sin cáscara</b><span>Proceso N° ${esc(fmtProc(p.proceso))}${p.cliente ? ' · ' + esc(p.cliente) : ''}</span></div><small>Emitido ${esc(hoy)}</small></header>`;
    const view = q('#nxView').cloneNode(true); view.removeAttribute('id');
    view.querySelectorAll('button, .nx-mlist, .nx-acts, .nx-pend').forEach((n) => n.remove());
    box.appendChild(view);
    box.insertAdjacentHTML('beforeend', '<footer class="nxp-foot">ACC Global Food SpA · Control de Calidad · Valores en % sobre la muestra analizada.</footer>');
    document.body.appendChild(box); document.body.classList.add('nx-printing');
    const done = () => { box.remove(); document.body.classList.remove('nx-printing'); open.clear(); prev.forEach((x) => open.add(x)); render(); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    const t = document.title; document.title = `Informe NSC proceso ${p.proceso}`;
    setTimeout(() => { window.print(); document.title = t; }, 60);
  }

  /** BRC 3.3 · Historial de correcciones y anulaciones del proceso: quién, cuándo, qué y por qué. */
  function historyCard(p) {
    const byId = new Map(events.map((e) => [e.id, e]));
    const lbl = { analisis: 'Análisis', pesaje: 'Pesaje', proceso: 'Datos del proceso', impureza: 'Impurezas' };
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
    const cw = q('.nx-chartwrap'); if (cw) cw.scrollLeft = cw.scrollWidth; // en el teléfono muestra primero lo más reciente
    q('#nxAddA') && (q('#nxAddA').onclick = () => openAnalysis(p));
    q('#nxAddW') && (q('#nxAddW').onclick = () => openWeigh(p));
    q('#nxAddI') && (q('#nxAddI').onclick = () => openImpureza(p));
    q('#nxXls44') && (q('#nxXls44').onclick = async (ev) => {
      const b = ev.currentTarget, t = b.textContent; b.disabled = true; b.textContent = 'Armando Excel…';
      try {
        const JSZip = api.JSZip?.() || window.JSZip; if (!JSZip) throw new Error('Falta el componente de Excel; recarga la página.');
        const bytes = await (await fetch('assets/nsc/TEMPLATE_RG-CL-044.xlsx?v=20261225-s34')).arrayBuffer();
        const partes = Math.max(1, Math.ceil(p.impurezas.length / RG044_FILAS));
        for (let i = 0; i < partes; i++) {
          const out = await buildRg044(bytes, p, JSZip, i);
          const name = `RG-CL-044 Impurezas NSC proceso ${p.proceso}${partes > 1 ? ' (' + (i + 1) + ' de ' + partes + ')' : ''}.xlsx`;
          const blob = new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
          if (api.download) api.download(blob, name); else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
        }
      } catch (e) { alert('No se pudo armar el Excel: ' + (e.message || e)); }
      finally { b.disabled = false; b.textContent = t; }
    });
    host.querySelectorAll('[data-iedit]').forEach((b) => b.onclick = () => openImpureza(p, p.impurezas.find((x) => x.id === b.dataset.iedit)));
    q('#nxEditProc') && (q('#nxEditProc').onclick = () => openProc(p));
    q('#nxPrint') && (q('#nxPrint').onclick = () => printReport(p));
    // Compartir lo ya guardado (no se vuelve a escribir nada).
    const cab = () => `*Nuez sin cáscara · proceso ${fmtProc(p.proceso)}*\n${[p.producto, p.cliente, p.lote ? 'lote ' + p.lote : '', dmy(p.fecha)].filter(Boolean).join(' · ')}`;
    const linea = (a) => `${a.hora || '—'}${a.linea ? ' · línea ' + a.linea : ''} · halves ${a.p.halves === null ? '—' : fmt(a.p.halves) + ' %'} · T. grande ${a.p.trozoGrande === null ? '—' : fmt(a.p.trozoGrande) + ' %'}${nscDefTotal(a) === null ? '' : ' · defectos ' + fmt(nscDefTotal(a)) + ' %'}${a.condicion ? ' · ' + (a.condicion === 'R' ? 'Rechazado' : 'Aprobado') : ''}`;
    q('#nxShare') && (q('#nxShare').onclick = () => { const A = p.analisis, H = avg(A.map((a) => a.p.halves)); if (A.length) return void compartirImagen(p, A.at(-1), `${cab()}\nHalves promedio ${H === null ? '—' : fmt(H) + ' %'} · ${A.length} análisis\nÚltimo: ${linea(A.at(-1))}\n— Signum · Calidad`); void compartirWhatsApp(`${cab()}\nHalves promedio ${H === null ? '—' : fmt(H) + ' %'} · ${A.length} análisis${A.length ? '\nÚltimo: ' + linea(A.at(-1)) : ''}\n— Signum · Calidad`); });
    host.querySelectorAll('[data-wa]').forEach((b) => b.onclick = () => { const a = p.analisis.find((x) => x.id === b.dataset.wa); if (a) void compartirImagen(p, a, `${cab()}\nAnálisis ${linea(a)}\n— Signum · Calidad`); });
    host.querySelectorAll('[data-evid]').forEach((b) => b.onclick = () => { evFor = b.dataset.evid; q('#nxEv').click(); });
    host.querySelectorAll('[data-toggle]').forEach((b) => b.onclick = () => { const id = b.dataset.toggle; open.has(id) ? open.delete(id) : open.add(id); render(); });
    host.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => openAnalysis(p, p.analisis.find((a) => a.id === b.dataset.edit)));
    host.querySelectorAll('[data-wedit]').forEach((b) => b.onclick = () => openWeigh(p, p.pesajes.find((w) => w.id === b.dataset.wedit)));
    host.querySelectorAll('[data-anular]').forEach((b) => b.onclick = async () => {
      const motivo = prompt('Motivo de la anulación (queda registrado):');
      if (!motivo) return;
      try { await push('anulacion', p.proceso, { motivo }, { reemplaza: b.dataset.anular }); render(); } catch (e) { alert(e.message || e); }
    });
  }

  host.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => { mode = b.dataset.mode; render(); });
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (mode === 'norma' && !dlg().open) render(); }, 300); });
  host.addEventListener('click', (e) => { if (e.target.closest('[data-open-norma]')) { mode = 'norma'; render(); host.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
  /* ── Diálogos ── */
  const dlg = () => q('#nxDialog'), form = () => q('#nxDialogForm');
  let ocrCtl = null;
  dlg().addEventListener('close', () => { ocrCtl?.abort(); ocrCtl = null; });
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
      const sum = gs.reduce((a, i) => a + (nscNum(i.value) || 0), 0);
      const total = nscNum(tIn?.value) || sum;
      if (tIn) tIn.placeholder = sum ? fmt(sum, sum % 1 ? 1 : 0) : '';
      let ps = 0, any = false;
      for (const gi of gs) {
        const pi = root.querySelector(`[data-p="${gk}"][data-k="${gi.dataset.k}"]`);
        if (!pi) continue;
        const gv = nscNum(gi.value);
        if (pi.dataset.manual !== '1') { pi.value = gv !== null && total ? f1(Math.round(gv / total * 1000) / 10) : ''; pi.classList.toggle('auto', !!pi.value); }
        const pv = nscNum(pi.value); if (pv !== null) { ps += pv; any = true; }
      }
      const o = root.querySelector(`[data-ps="${gk}"]`);
      if (o) { o.textContent = any ? f1(ps) + ' %' : ''; o.classList.toggle('bad', any && Math.abs(ps - 100) > 1.5); }
    };
    for (const gk of groups) {
      root.querySelectorAll(`[data-p="${gk}"]`).forEach((pi) => {
        // Un % guardado que coincide con el cálculo sigue siendo automático (se actualiza si cambian los gramos).
        const gi = root.querySelector(`[data-g="${gk}"][data-k="${pi.dataset.k}"]`), tIn = root.querySelector(`[data-t="${gk}"]`);
        const tot = nscNum(tIn?.value) || [...root.querySelectorAll(`[data-g="${gk}"]`)].reduce((a, i) => a + (nscNum(i.value) || 0), 0);
        const calc = nscNum(gi?.value) !== null && tot ? Math.round(nscNum(gi.value) / tot * 1000) / 10 : null;
        if (pi.value.trim() && (calc === null || Math.abs(nscNum(pi.value) - calc) > 0.15)) pi.dataset.manual = '1';
        pi.addEventListener('input', () => { pi.dataset.manual = pi.value.trim() ? '1' : '0'; pi.classList.remove('auto'); recalc(gk); });
      });
      root.querySelectorAll(`[data-g="${gk}"],[data-t="${gk}"]`).forEach((i) => i.addEventListener('input', () => recalc(gk)));
      recalc(gk);
    }
  }
  const inp = (n, l, v = '', a = '') => `<label>${l}<input name="${n}" value="${esc(v ?? '')}" ${a}></label>`;
  const val = (v) => v === null || v === undefined ? '' : String(v);
  function procFields(p = {}) {
    return `<div class="nx-dgrid">${inp('proceso', 'N° proceso', p.proceso, 'required inputmode="numeric"')}${inp('fecha', 'Fecha', p.fecha, 'type="date"')}${inp('producto', 'Producto', p.producto)}${inp('cliente', 'Cliente', p.cliente)}
      ${inp('productor', 'Productor', p.productor)}${inp('lote', 'Lote', p.lote)}${inp('variedad', 'Variedad', p.variedad)}
      <label>Mercado<select name="mercado">${[['', '—'], ['nacional', 'Nacional'], ['exportacion', 'Exportación'], ['servicio', 'Servicio']].map(([v, l]) => `<option value="${v}" ${p.mercado === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label>Mandante / empresa<select name="mandante">${[['', '—'], ['nds', 'Nueces del Sur']].map(([v, l]) => `<option value="${v}" ${p.mandante === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      ${inp('minHalves', 'Mínimo halves del cliente (%)', p.minHalves, 'type="number" step="0.1" min="0" max="100"')}</div>
      <label class="nx-full">Observaciones<textarea name="observaciones" rows="2">${esc(p.observaciones || '')}</textarea></label>`;
  }
  const HEAD_KEYS = ['fecha', 'producto', 'cliente', 'productor', 'lote', 'variedad', 'mercado', 'mandante', 'minHalves', 'observaciones'];
  const procData = (fd) => { const d = {}; for (const k of HEAD_KEYS) { const v = String(fd.get(k) ?? '').trim(); if (v) d[k] = v; } return d; };
  function openProc(p) {
    openDialog(`<h2>${p ? 'Editar datos del proceso' : 'Nuevo proceso NSC'}</h2>${procFields(p || { fecha: today() })}`, async (fd) => {
      const k = procKey(fd.get('proceso')); if (!k) throw new Error('Indica el N° de proceso.');
      if (p && k !== p.proceso) {
        // Cambiar el N° de proceso: se trasladan sus análisis y pesajes al N° nuevo (cada uno reemplaza al anterior, con historial).
        if (!confirm(`¿Cambiar el proceso ${fmtProc(p.proceso)} a ${fmtProc(k)}? Se trasladan sus ${p.analisis.length} análisis y ${p.pesajes.length} pesajes.`)) return;
        await push('proceso', k, procData(fd), { movidoDe: p.proceso });
        for (const a of p.analisis) await push('analisis', k, a.raw, { reemplaza: a.id });
        for (const w of p.pesajes) await push('pesaje', k, { hora: w.hora, peso: w.peso, fecha: w.fecha }, { reemplaza: w.id });
        for (const h of p.headIds || []) await push('anulacion', p.proceso, { motivo: `N° de proceso cambiado a ${k}` }, { reemplaza: h });
        sel = k; return;
      }
      await push('proceso', k, procData(fd)); sel = k;
    });
  }
  // Bloque editable de un análisis (encabezado + presentación, color y defectos). pre = prefijo de los campos.
  function analysisBlock(a = {}, pre = '') {
    const g = a.g || {}, pc = a.p || {};
    return `<div class="nx-dgrid">${inp(pre + 'hora', 'Hora', hhmm(a.hora), 'placeholder="HH:MM"')}${inp(pre + 'linea', 'Línea', a.linea)}${inp(pre + 'calidad', 'Calidad', a.calidad, 'placeholder="Halves EL/L 40/60"')}
      ${inp(pre + 'humedad', 'Humedad pepa %', val(a.humedad), 'inputmode="decimal"')}${inp(pre + 'mariposasKg', 'N° mariposas/kg', val(a.mariposasKg), 'inputmode="decimal"')}${inp(pre + 'selladora', 'Selladora', a.selladora, 'placeholder="Gocopack 1"')}
      <label>Condición<select name="${pre}condicion">${[['', '—'], ['A', 'A · Aprobado'], ['R', 'R · Rechazado']].map(([v, l]) => `<option value="${v}" ${v && String(a.condicion || '').trim().toUpperCase().startsWith(v) ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      ${NSC_GROUPS.map((grp) => `<div class="nx-gwrap"><h5>${grp.title}</h5><div class="nx-tablewrap"><table class="nx-dtable"><thead><tr><th></th>${grp.items.map(([, , s]) => `<th>${s}</th>`).join('')}<th>Total</th></tr></thead><tbody>
        <tr><th>g</th>${grp.items.map(([k, l]) => `<td><input name="${pre}g_${k}" data-g="${pre}${grp.id}" data-k="${k}" value="${esc(val(g[k]))}" inputmode="decimal" aria-label="${esc(l)}"></td>`).join('')}<td><input name="${pre}${grp.tot}" data-t="${pre}${grp.id}" value="${esc(val(a[grp.tot]))}" inputmode="decimal" aria-label="Total ${esc(grp.title.toLowerCase())}"></td></tr>
        <tr class="nx-prow"><th>%</th>${grp.items.map(([k, l]) => `<td><input name="${pre}p_${k}" data-p="${pre}${grp.id}" data-k="${k}" value="${esc(val(pc[k]))}" inputmode="decimal" aria-label="${esc(l)} porcentaje"></td>`).join('')}<td><output data-ps="${pre}${grp.id}"></output></td></tr></tbody></table></div></div>`).join('')}`;
  }
  function blockData(fd, pre = '') {
    const d = { g: {}, p: {} };
    for (const k of BASE_FIELDS) { const v = String(fd.get(pre + k) ?? '').trim(); if (v) d[k] = v; }
    if (d.hora) d.hora = hhmm(d.hora);
    for (const k of ALL_KEYS) { const g = String(fd.get(pre + 'g_' + k) ?? '').trim(), pc = String(fd.get(pre + 'p_' + k) ?? '').trim(); if (g) d.g[k] = g; if (pc) d.p[k] = pc; }
    return d;
  }
  function openAnalysis(p, edit) {
    const prev = p.analisis.at(-1);
    const base = edit ? edit.raw : { linea: prev?.linea, calidad: prev?.calidad || p.producto, selladora: prev?.selladora, totalG: prev?.raw?.totalG, colorTotalG: prev?.raw?.colorTotalG, defTotalG: prev?.raw?.defTotalG, hora: nowHM() };
    openDialog(`<h2>${edit ? 'Editar análisis de las ' + esc(edit.hora) : 'Nuevo análisis'} · proceso ${esc(fmtProc(p.proceso))}</h2>${analysisBlock(base)}
      <p class="nx-muted">Los % se calculan solos con los gramos (gramos ÷ total). Si escribes un % a mano, se respeta.${edit ? ' La versión anterior queda guardada en el historial.' : ''}</p>${edit ? `<div class="nx-dgrid">${inp('motivo', 'Motivo de la corrección (obligatorio, BRC)', '', 'required maxlength="500"')}</div>` : ''}`,
      async (fd) => {
        const d = blockData(fd);
        if (!d.hora) throw new Error('Indica la hora del análisis.');
        if (!Object.keys(d.g).length && !Object.keys(d.p).length) throw new Error('Ingresa al menos los gramos o el % de halves.');
        d.fecha = edit?.raw?.fecha || today();
        if (edit?.raw?.origen) d.origen = edit.raw.origen;
        const motivo = String(fd.get('motivo') || '').trim();
        if (edit && motivo.length < 5) throw new Error('Escribe el motivo de la corrección (mínimo 5 letras).');
        await push('analisis', p.proceso, d, edit ? { reemplaza: edit.id, motivo } : {});
      }, edit ? 'Guardar cambios' : 'Guardar');
  }
  function openWeigh(p, edit) {
    openDialog(`<h2>${edit ? 'Editar pesaje' : 'Verificación de pesaje'} · proceso ${esc(fmtProc(p.proceso))}</h2><div class="nx-dgrid">${inp('hora', 'Hora', edit?.hora || nowHM(), 'required')}${inp('peso', 'Peso (g)', edit?.peso ?? '', 'required inputmode="numeric"')}${edit ? inp('motivo', 'Motivo de la corrección (obligatorio, BRC)', '', 'required maxlength="500"') : ''}</div>`,
      async (fd) => {
        const peso = nscNum(fd.get('peso')); if (!peso) throw new Error('Indica el peso en gramos.');
        const motivo = String(fd.get('motivo') || '').trim();
        if (edit && motivo.length < 5) throw new Error('Escribe el motivo de la corrección (mínimo 5 letras).');
        await push('pesaje', p.proceso, { hora: hhmm(fd.get('hora')), peso, fecha: edit?.fecha || today() }, edit ? { reemplaza: edit.id, motivo } : {});
      });
  }

  function openImpureza(p, edit) {
    const a = edit || {};
    openDialog(`<h2>${edit ? 'Corregir impurezas' : 'Impurezas'} · proceso ${esc(fmtProc(p.proceso))} <small>RG-CL-044</small></h2>
      <div class="nx-dgrid">${inp('hora', 'Hora', a.hora || nowHM(), 'required')}${inp('linea', 'Línea', a.linea || p.linea || '')}${inp('lote', 'Lote', a.lote || p.lote || '')}${inp('unidades', 'N° impurezas (unidades)', a.unidades ?? '', 'required inputmode="numeric"')}</div>
      <label class="nx-f"><span>Observaciones (qué se encontró, ej. «18 bombones · 0,03% hongo activo · 1era pasada»)</span><textarea name="observaciones" rows="2" maxlength="400">${esc(a.observaciones || '')}</textarea></label>
      ${edit ? `<div class="nx-dgrid">${inp('motivo', 'Motivo de la corrección (obligatorio, BRC)', '', 'required maxlength="500"')}</div>` : ''}`, async (fd) => {
      const unidades = nscNum(fd.get('unidades')); if (unidades === null) throw new Error('Indica el número de impurezas.');
      const motivo = String(fd.get('motivo') || '').trim();
      if (edit && motivo.length < 5) throw new Error('Escribe el motivo de la corrección (mínimo 5 letras).');
      await push('impureza', p.proceso, { hora: hhmm(fd.get('hora')), linea: String(fd.get('linea') || '').trim(), lote: String(fd.get('lote') || '').trim(), unidades, observaciones: String(fd.get('observaciones') || '').trim(), fecha: a.fecha || today() }, edit ? { reemplaza: edit.id, motivo } : {});
    });
  }
  q('#nxPhoto44').onchange = (ev) => {
    const file = ev.target.files?.[0]; ev.target.value = '';
    if (!file) return;
    if (!api.canWrite()) return alert('Tu perfil es de consulta.');
    if (!navigator.onLine) return alert('Sin internet: leer la foto necesita conexión. Puedes anotar con «+ Impurezas» dentro del proceso.');
    run044(file);
  };
  async function run044(file) {
    form().innerHTML = `<h2>Leyendo la planilla de impurezas</h2><div class="nx-reading"><i></i><span id="nxOcrStatus">Preparando la foto…</span></div><p class="nx-muted">Suele tardar entre 20 y 60 segundos.</p><div class="nx-dfoot"><button value="cancel" class="nx-btn">Cancelar</button></div>`;
    form().onsubmit = null; dlg().showModal();
    let out;
    try { out = await nscOcr(file, { getApp: api.getApp, prompt: OCR_044, check: (o) => Array.isArray(o.filas), onStatus: (t) => { const s = q('#nxOcrStatus'); if (s) s.textContent = t; } }); }
    catch (e) { const s = q('#nxOcrStatus'); if (s) { s.textContent = e.message; s.style.color = '#b4232e'; } return; }
    const filas = (out.filas || []).filter((f) => f && (f.impurezas != null || f.hora));
    const procs0 = procKey(filas.find((f) => f.proceso)?.proceso || sel || '');
    const cell = (n, v, w) => `<input name="${n}" value="${esc(v ?? '')}" style="width:${w}px" autocomplete="off">`;
    openDialog(`<h2>Revisa lo leído <small>RG-CL-044 · ${filas.length} tomas</small></h2><p class="nx-muted">Corrige lo que esté mal. Lo que guardes queda firmado y con historial.</p>
      <div class="nx-dgrid">${inp('proceso', 'N° de proceso', procs0, 'required')}</div>
      <div class="nx-tablewrap"><table class="nx-table nx-ocr44"><thead><tr><th>✓</th><th>Hora</th><th>Línea</th><th>Lote</th><th>Impurezas</th><th>Observaciones</th></tr></thead><tbody>${filas.map((f, i) => `<tr><td><input type="checkbox" name="ok_${i}" checked></td><td>${cell(`h${i}`, hhmm(f.hora), 64)}</td><td>${cell(`l${i}`, f.linea, 70)}</td><td>${cell(`t${i}`, f.lote, 70)}</td><td>${cell(`u${i}`, f.impurezas, 56)}</td><td>${cell(`o${i}`, f.observaciones, 280)}</td></tr>`).join('')}</tbody></table></div>
      <label class="nx-f"><span>Observaciones generales</span><textarea name="obsG" rows="2">${esc(out.observacionesGenerales || '')}</textarea></label>`, async (fd) => {
      const k = procKey(fd.get('proceso')); if (!k) throw new Error('Indica el N° de proceso.');
      const fecha = filas.find((f) => /^\d{4}-\d{2}-\d{2}$/.test(f.fecha || ''))?.fecha || today();
      const prev = nscState(events).find((x) => x.proceso === k);
      const obsG = String(fd.get('obsG') || '').trim();
      if (!prev) await push('proceso', k, { fecha, lote: String(fd.get('t0') || ''), origen: 'foto', ...(obsG ? { observaciones: obsG } : {}) });
      else if (obsG && !String(prev.observaciones || '').includes(obsG)) await push('proceso', k, { observaciones: [prev.observaciones, obsG].filter(Boolean).join(' · ') });
      let n = 0;
      for (let i = 0; i < filas.length; i++) {
        if (!fd.get('ok_' + i)) continue;
        const unidades = nscNum(fd.get(`u${i}`)); if (unidades === null) throw new Error(`Fila ${i + 1}: falta el número de impurezas.`);
        await push('impureza', k, { hora: hhmm(fd.get(`h${i}`)), linea: String(fd.get(`l${i}`) || ''), lote: String(fd.get(`t${i}`) || ''), unidades, observaciones: String(fd.get(`o${i}`) || ''), fecha: filas[i].fecha || fecha, origen: 'foto' }); n++;
      }
      if (!n) throw new Error('No marcaste ninguna fila.');
      sel = k;
    }, 'Guardar lo revisado');
  }

  /* ── Foto → OCR → revisión ── */
  q('#nxNewProc').onclick = () => { if (!api.canWrite()) return alert('Tu perfil es de consulta.'); openProc(null); };
  q('#nxPhoto').onchange = async (ev) => {
    const file = ev.target.files?.[0]; ev.target.value = '';
    if (!file) return;
    if (!api.canWrite()) return alert('Tu perfil es de consulta.');
    if (!navigator.onLine) return alert('Sin internet: leer la foto necesita conexión. Puedes digitar el análisis con «+ Análisis» (se guarda en este equipo y se sube solo) o cargar la foto cuando vuelva la señal.');
    form().innerHTML = `<h2>Leyendo la ficha</h2><div class="nx-reading"><i></i><span id="nxOcrStatus">Preparando la foto…</span></div><p class="nx-muted">Suele tardar entre 20 y 60 segundos. Si Gemini está ocupado, la app prueba sola con otro modelo. Después revisas cada número antes de guardar.</p><div class="nx-dfoot"><button value="cancel" class="nx-btn">Cancelar</button></div>`;
    form().onsubmit = null; dlg().showModal();
    const ctl = ocrCtl = new AbortController();
    let out;
    try { out = await nscOcr(file, { getApp: api.getApp, signal: ctl.signal, onStatus: (t) => { const s = q('#nxOcrStatus'); if (s) s.textContent = t; } }); }
    catch (e) { if (ctl.signal.aborted) return; form().innerHTML = `<h2>No se pudo leer la ficha</h2><p>${esc(e.message || e)}</p><p class="nx-muted">Prueba con una foto más nítida, de frente y con buena luz, o digita el análisis.</p><div class="nx-dfoot"><button value="cancel" class="nx-btn">Cerrar</button></div>`; return; }
    if (ctl.signal.aborted || !dlg().open) return;
    // ¿Foto de la planilla de impurezas? Si no trae análisis ni pesajes, se lee sola como RG-CL-044.
    if (!(out.analisis || []).length && !(out.pesajes || []).length) { const s = q('#nxOcrStatus'); if (s) s.textContent = 'No trae análisis: la leo como planilla de impurezas RG-CL-044…'; return run044(file); }
    reviewOcr(out);
  };
  function reviewOcr(out) {
    const h = out.encabezado || {};
    const known = nscState(events).find((p) => p.proceso === procKey(h.proceso));
    // Fotos repetidas de la misma planilla: un análisis se identifica por su hora dentro del proceso.
    // Igual hora e iguales gramos → ya está (se omite). Igual hora con otros valores → «Corregir» reemplaza al guardado.
    const same = (x, a) => { const b = nscAnalysis(a); return ALL_KEYS.every((k) => (x.g[k] ?? null) === (b.g[k] ?? null)); };
    const seen = new Set();
    const A = (out.analisis || []).filter((a) => a && (a.hora || a.g?.halves || a.p?.halves)).filter((a) => { const k = hhmm(a.hora) + '|' + JSON.stringify(a.g || {}); if (seen.has(k)) return false; seen.add(k); return true; });
    const stat = A.map((a) => { const m = known?.analisis.find((x) => x.hora && x.hora === hhmm(a.hora)); return !m ? { t: 'nuevo' } : same(m, a) ? { t: 'igual', id: m.id } : { t: 'distinto', id: m.id }; });
    const nNew = stat.filter((x) => x.t === 'nuevo').length, nSame = stat.filter((x) => x.t === 'igual').length, nDiff = stat.filter((x) => x.t === 'distinto').length;
    const W = (out.pesajes || []).filter((w) => w && (w.hora || w.peso));
    const head = { ...known, ...Object.fromEntries(Object.entries(h).filter(([, v]) => v !== null && v !== '')), proceso: procKey(h.proceso) || known?.proceso || '' };
    head.observaciones = known?.observaciones || [out.observaciones, out.realizadoPor ? 'Realizado por: ' + out.realizadoPor : ''].filter(Boolean).join(' · ');
    openDialog(`<h2>Revisa lo que leyó la app</h2><p class="nx-muted">Corrige cualquier número antes de guardar. Después también puedes editar cada análisis con ✎.${out._model ? ` · Leído con ${esc(out._model)}` : ''}</p>
      ${known ? `<div class="nx-dupsum"><span class="new">${nNew} nuevo${nNew === 1 ? '' : 's'}</span><span class="same">${nSame} ya registrado${nSame === 1 ? '' : 's'} (se omite${nSame === 1 ? '' : 'n'})</span>${nDiff ? `<span class="diff">${nDiff} con la misma hora pero otros valores: marca «Corregir» si la foto nueva es la correcta</span>` : ''}</div>` : ''}
      <h4>Encabezado</h4>${procFields(head)}
      <h4>Análisis (${A.length})</h4>
      ${A.map((a, i) => { const st = stat[i]; return `<fieldset class="nx-rv ${st.t}"><legend>${st.t === 'distinto' ? `<label class="nx-fix"><input type="checkbox" name="ok_${i}"> Corregir el análisis guardado</label>` : `<label><input type="checkbox" name="ok_${i}" ${st.t === 'igual' ? '' : 'checked'}> ${st.t === 'igual' ? 'Ya registrado (no se guarda de nuevo)' : 'Guardar'}</label>`} <b>${esc(hhmm(a.hora) || 'Sin hora')}</b></legend>${analysisBlock(a, `a${i}_`)}</fieldset>`; }).join('')}
      ${W.length ? `<h4>Pesajes</h4><div class="nx-dgrid">${W.map((w, i) => `<label><span><input type="checkbox" name="wok_${i}" ${known?.pesajes.some((x) => x.hora === hhmm(w.hora)) ? '' : 'checked'}> ${esc(hhmm(w.hora) || 'Pesaje')}</span><input name="w${i}_peso" value="${esc(w.peso ?? '')}"><input type="hidden" name="w${i}_hora" value="${esc(hhmm(w.hora))}"></label>`).join('')}</div>` : ''}`,
      async (fd) => {
        const k = procKey(fd.get('proceso')); if (!k) throw new Error('Indica el N° de proceso.');
        const hd = procData(fd), fecha = hd.fecha || today();
        const prev = known ? Object.fromEntries(HEAD_KEYS.map((x) => [x, known[x] || ''])) : null;
        if (!prev || Object.entries(hd).some(([x, v]) => String(prev[x] || '') !== v)) await push('proceso', k, hd, { origen: 'foto' });
        let n = 0;
        for (let i = 0; i < A.length; i++) {
          if (!fd.get('ok_' + i)) continue;
          const d = { ...blockData(fd, `a${i}_`), fecha, origen: 'foto' };
          if (!d.hora) throw new Error(`Falta la hora en el análisis ${i + 1}.`);
          await push('analisis', k, d, stat[i].t === 'distinto' ? { reemplaza: stat[i].id } : {}); n++;
        }
        let w = 0;
        for (let i = 0; i < W.length; i++) { if (!fd.get('wok_' + i)) continue; const peso = nscNum(fd.get(`w${i}_peso`)); if (peso) { await push('pesaje', k, { hora: String(fd.get(`w${i}_hora`) || ''), peso, fecha, origen: 'foto' }); w++; } }
        sel = k;
        if (!n && !w && !(nSame && !nNew) && (A.length || W.length)) throw new Error('No marcaste ningún análisis para guardar.');
      });
  }

  /* ── En vivo ── */
  let loaded = false;
  async function loadLocal() {
    if (loaded) return; loaded = true;
    // 25-12-2026: vista Nueces del Sur de la Administración: muestra al tiro lo que este equipo ya tiene guardado (filtrado a NDS) mientras llega lo del servidor.
    if (CLI) { if (!api.local) return; try { const rows = await api.local(); const m = new Map(events.map((e) => [e.id, e])); for (const r of rows) if (!m.has(r.id)) m.set(r.id, r); events = [...m.values()]; } catch (e) { console.warn('NSC local cliente', e); } return; }
    try { const rows = await lall(); const m = new Map(events.map((e) => [e.id, e])); for (const r of rows) if (!m.has(r.id)) m.set(r.id, r); events = [...m.values()]; } catch (e) { console.warn('NSC local', e); }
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
  /** Resumen de hoy para la portada: análisis del día y los que quedaron bajo el mínimo de halves del cliente. */
  function summary() {
    const hoy = today(), dayOf = (iso) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'America/Santiago' });
    let n = 0, bajo = 0; const procs = new Set();
    for (const p of nscState(events)) for (const a of p.analisis) { if (dayOf(a.at) !== hoy) continue; n++; procs.add(p.proceso); const h = a.p?.halves, min = nscNum(p.minHalves); if (min && h != null && nscNum(h) < min) bajo++; }
    return { n, bajo, procesos: procs.size, pendientes: pendingOwn().length };
  }
  void loadLocal();
  return { refresh: () => { void loadLocal().then(render); void pull(); render(); }, summary, sync: () => pull() };
}
