import { vozNumeros, marcarRangos, vozRangos } from './voz.js?v=20261225-s34';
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
export const CG_BRIX_MIN = 18; // Brix mínimo de producto terminado (confirmado por Cristina 14-12-2026)
/* ── Tinas de la línea ──
   Parámetros vigentes desde el 19-12-2026 (cambio registrado por la asesora en planta e informado por Cristina Parraguez el 22-12-2026).
   Los registros anteriores a esa fecha se evalúan con los parámetros que regían entonces (CG_TINAS_ANTES). */
export const CG_TINAS_DESDE = '2026-12-19';
export const CG_GOTA_PPM = 20; // 1 gota de HI3850C-0 ≈ 20 ppm de ácido ascórbico
export const CG_ASC_PPM = [5000, 9000]; // 5.000 a 9.000 ppm = 250 a 450 gotas
export const CG_GOTAS = [CG_ASC_PPM[0] / CG_GOTA_PPM, CG_ASC_PPM[1] / CG_GOTA_PPM];
export const CG_TINAS = {
  1: { quim: 'peracetico', ppm: [50, 100], ph: [3.0, 6.0], dosis: 'Peracético 1 L' },
  2: { quim: 'ninguno', dosis: 'Sin químico' },
  3: { quim: 'ascorbico', gotas: CG_GOTAS, ph: [3.7, 3.8], brix: [1, 1.9], dosis: 'Ascórbico 8 kg (refuerzo 3 kg)' },
  4: { quim: 'ascorbico', gotas: CG_GOTAS, ph: [3.6, 3.8], brix: [1, 2], dosis: 'Ascórbico 6 kg (refuerzo 3 kg)' },
  5: { quim: 'peracetico', ppm: [50, 100], dosis: 'Peracético 500 ml' },
  6: { quim: 'ascorbico', gotas: CG_GOTAS, ph: [3.6, 3.8], brix: [1, 2], dosis: 'Ascórbico 500 g (refuerzo 500 g)' }
};
/* Parámetros que regían hasta el 18-12-2026 (cuaderno de planta + confirmación 11-12-2026). */
export const CG_TINAS_ANTES = {
  1: { quim: 'peracetico', ppm: [50, 100], ph: [3.0, 6.0], dosis: 'Peracético 1,5 L (refuerzo 500 ml)' },
  2: { quim: 'ascorbico', ph: [3.0, 5.5], dosis: 'Ascórbico 100 g' },
  3: { quim: 'ascorbico', ph: [3.0, 5.5], dosis: 'Ascórbico 5 kg (refuerzo 1 kg)' },
  4: { quim: 'ascorbico', ph: [3.0, 5.5], dosis: 'Ascórbico 2 y 2 kg (refuerzo 500 y 500 g)' },
  5: { quim: 'peracetico', ppm: [50, 100], dosis: 'Peracético 300 ml (refuerzo 100 ml)' },
  6: { quim: 'ascorbico', ph: [3.0, 5.5], dosis: 'Ascórbico 500 g (refuerzo 40 g)' }
};
export const CG_GOTAS_OK = 80; // criterio anterior al 19-12-2026: ~80 gotas o más
export const cgTinasDe = (fecha) => (fecha && String(fecha).slice(0, 10) < CG_TINAS_DESDE ? CG_TINAS_ANTES : CG_TINAS);
export const cgQuim = (t = {}) => (t.quim === 'peracetico' ? 'Peracético' : t.quim === 'ascorbico' ? 'Ascórbico' : 'Sin químico');
export const cgRango = (t = {}) => (t.quim === 'peracetico' && t.ppm ? `${t.ppm[0]}–${t.ppm[1]} ppm` : t.quim === 'ascorbico' ? (t.gotas ? `${t.gotas[0]}–${t.gotas[1]} gotas` : `${CG_GOTAS_OK} gotas o más`) : '—');
/* Historial de cambios de parámetros (trazabilidad BRC). */
export const CG_TINAS_CAMBIOS = [
  { vigente: '2026-12-19', registro: 'Asesora, en planta (sábado 19-12-2026)', informa: 'Cristina Parraguez, Jefa de Calidad (22-12-2026)',
    cambios: [
      'Tina 1: peracético 1,5 L (refuerzo 500 ml) → 1 L.',
      'Tina 2: ascórbico 100 g → sin químico.',
      'Tina 3: ascórbico 5 kg (refuerzo 1 kg) → 8 kg (refuerzo 3 kg). pH 3,0–5,5 → 3,7–3,8. Brix 1–1,9 (nuevo).',
      'Tina 4: ascórbico 2 y 2 kg (refuerzo 500 y 500 g) → 6 kg (refuerzo 3 kg). pH 3,0–5,5 → 3,6–3,8. Brix 1–2 (nuevo).',
      'Tina 5: peracético 300 ml (refuerzo 100 ml) → 500 ml.',
      'Tina 6: ascórbico 500 g (refuerzo 40 g) → 500 g (refuerzo 500 g). pH 3,0–5,5 → 3,6–3,8. Brix 1–2 (nuevo).',
      'Ascórbico en tinas 3, 4 y 6: ≈80 gotas o más → 5.000 a 9.000 ppm (250 a 450 gotas).'
    ],
    otros: ['Bins: 100 ml de peracético.', 'Máquina de espalda (desinfección de la mañana): 25 ml de peracético.', 'Tina 5: no lleva pH ni Brix.'] }
];
/* Desinfección fuera de las tinas (vigente desde el 19-12-2026). */
export const CG_DESINF = [
  { donde: 'Bins', dosis: '100 ml', quim: 'Peracético' },
  { donde: 'Máquina de espalda (desinfección de la mañana)', dosis: '25 ml', quim: 'Peracético' }
];
export const CG_ESTACIONES = ['Tina 1', 'Cinta ancha de alimentación', 'Despalilladora', 'Tina 2', 'Cinta elevadora', 'Sortex', 'Cinta al calibrador', 'Calibrador Kerian', 'Descarozadoras', 'Tinas 3 y 4', 'Tina 6 y Tina 5', 'Envasado en cajas'];
const EST_TINA = { 1: 0, 2: 3, 3: 9, 4: 9, 5: 10, 6: 10 };

export const cgNum = (v) => { if (v === '' || v == null) return null; const n = Number(String(v).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n, d = 1) => n === null || n === undefined || !Number.isFinite(n) ? '—' : n.toLocaleString('es-CL', { minimumFractionDigits: 0, maximumFractionDigits: d });
const procKey = (v) => String(v ?? '').trim().replace(/\s+/g, '-').replace(/[^\w.-]/g, '').slice(0, 60);
const hhmm = (v) => { const m = String(v || '').match(/(\d{1,2})[:.h](\d{2})/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : String(v || ''); };
const dmy = (d) => { const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : String(d || ''); };

/** Evalúa una medición de tina: devuelve { ok, motivos[] }. */
/** RG-CL-075 · descarozadora: qué quedó fuera (carozo, trozo, impurezas, materia extraña o estado no conforme). */
export function descEval(r = {}) {
  const f = [];
  if ((cgNum(r.conCarozo) ?? 0) > 0) f.push('con carozo'); if ((cgNum(r.trozo) ?? 0) > 0) f.push('trozo de carozo');
  if ((cgNum(r.impurezas) ?? 0) > 0) f.push('impurezas'); if ((cgNum(r.materia) ?? 0) > 0) f.push('materia extraña');
  if (r.estado === 'no') f.push('estado no conforme');
  return f;
}
export const descMal = (p) => (p.desc || []).filter((r) => descEval(r).length);
export function cgTinaEval(m) {
  const t = cgTinasDe(m.fecha)[m.tina]; const motivos = [];
  if (!t) return { ok: null, motivos };
  const ppm = cgNum(m.peracetico), ph = cgNum(m.ph), gotas = cgNum(m.gotas), brix = cgNum(m.brix);
  if (t.ppm && ppm !== null && (ppm < t.ppm[0] || ppm > t.ppm[1])) motivos.push(`Peracético ${fmt(ppm)} ppm (rango ${t.ppm[0]}–${t.ppm[1]})`);
  if (t.ph && ph !== null && (ph < t.ph[0] || ph > t.ph[1])) motivos.push(`pH ${fmt(ph, 2)} (rango ${fmt(t.ph[0])}–${fmt(t.ph[1])})`);
  if (t.quim === 'ascorbico' && gotas !== null) {
    if (t.gotas && gotas < t.gotas[0]) motivos.push(`Ascórbico bajo: ${fmt(gotas)} gotas (rango ${t.gotas[0]}–${t.gotas[1]}); agregar ascórbico`);
    else if (t.gotas && gotas > t.gotas[1]) motivos.push(`Ascórbico alto: ${fmt(gotas)} gotas (rango ${t.gotas[0]}–${t.gotas[1]})`);
    else if (!t.gotas && gotas < CG_GOTAS_OK) motivos.push(`Ascórbico bajo: ${gotas} gotas (≈${CG_GOTAS_OK}); agregar ascórbico`);
  }
  if (t.brix && brix !== null && (brix < t.brix[0] || brix > t.brix[1])) motivos.push(`Brix ${fmt(brix, 2)} (rango ${fmt(t.brix[0])}–${fmt(t.brix[1])})`);
  const medido = (t.ppm ? ppm !== null : false) || (t.ph ? ph !== null : false) || (t.quim === 'ascorbico' && gotas !== null) || (t.brix ? brix !== null : false);
  return { ok: medido ? motivos.length === 0 : null, motivos };
}
/** Qué hacer cuando una medición sale fuera (texto simple para el control). */
export function cgAccion(m) {
  const t = cgTinasDe(m.fecha)[m.tina]; if (!t) return '';
  const out = [], ppm = cgNum(m.peracetico), ph = cgNum(m.ph), gotas = cgNum(m.gotas), brix = cgNum(m.brix);
  if (t.ppm && ppm !== null && ppm < t.ppm[0]) out.push('Agrega el refuerzo de peracético y vuelve a medir en 15 minutos.');
  if (t.ppm && ppm !== null && ppm > t.ppm[1]) out.push('Peracético alto: agrega agua limpia o espera, y vuelve a medir antes de pasar fruta.');
  if (t.quim === 'ascorbico' && gotas !== null && gotas < (t.gotas ? t.gotas[0] : CG_GOTAS_OK)) out.push('Agrega ácido ascórbico a la tina y vuelve a medir en 15 minutos.');
  if (t.quim === 'ascorbico' && t.gotas && gotas !== null && gotas > t.gotas[1]) out.push('Ascórbico alto: agrega agua limpia y vuelve a medir.');
  if (t.brix && brix !== null && (brix < t.brix[0] || brix > t.brix[1])) out.push('Brix fuera de rango: revisa la tina y avisa a la Jefa de Calidad.');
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
  if (gerencia) alertas.push(`Brix ${fmt(brix)}° sobre la especificación (< 16°): lo aprueba o rechaza Calidad`);
  const hum = cgNum(d.humedad); if (hum !== null && (hum < 80 || hum > 85)) alertas.push(`Humedad ${fmt(hum)}% (especificación 80–85%)`);
  return { ok: motivos.length === 0, motivos, alertas, sum, gerencia };
}
/** Producto terminado: fuera de límite por parámetro. */
export function cgPtEval(a) {
  const fuera = [];
  for (const [k, l, , lim, tipo] of CG_PT) { const v = cgNum(a[k]); if (v === null || !tipo) continue; if (tipo === 'max' ? v > lim : v < lim) fuera.push(k); }
  for (const [k, lim] of [['carozoRem', 3], ['pediceloRem', 5]]) { const v = cgNum(a[k]); if (v !== null && v > lim) fuera.push(k); }
  { const b = cgNum(a.brix); if (b !== null && b < CG_BRIX_MIN) fuera.push('brix'); }
  return fuera;
}

/** Tarjeta (1080 px) de una muestra de producto terminado, comparada con la ficha (CG_PT). */
export function cgPtCardSvg(head = {}, a = {}, { foto = null, logo = null, font = null } = {}) {
  const W = 1080, P = 54, O = '#c8202e', RED = '#e8213f', GREEN = '#1f9d55', INK = '#121212';
  const x = (s) => esc(s), f1 = (n) => fmt(n, 1);
  const HF = "AntonCard,Impact,'Arial Black',sans-serif", TF = "'Segoe UI',Roboto,Arial,sans-serif";
  const T = (tx, ty, s, size, { fam = TF, w = 800, fill = INK, anchor = 'start', ls = 0 } = {}) => `<text x="${tx}" y="${ty}" font-family="${fam}" font-weight="${w}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${s}</text>`;
  const fuera = new Set(cgPtEval(a));
  const items = CG_PT.filter(([, , , lim]) => lim !== null).map(([k, l, , lim, tipo, u]) => ({ k, l: k === 'podridaUn' ? 'Fruta podrida' : k === 'cal20' ? 'Calibre sobre 20 mm' : l, lim, tipo, u, v: cgNum(a[k]) }));
  if (cgNum(a.brix) !== null) items.unshift({ k: 'brix', l: 'Brix', lim: CG_BRIX_MIN, tipo: 'min', u: '°', v: cgNum(a.brix) });
  for (const [k, l, lim, after] of [['pediceloRem', 'Pedicelo · remuestreo', 5, 'pedicelo'], ['carozoRem', 'Carozo · remuestreo', 3, 'carozo']]) if (cgNum(a[k]) !== null) items.splice(items.findIndex((i) => i.k === after) + 1, 0, { k, l, lim, tipo: 'max', u: 'un', v: cgNum(a[k]) });
  const med = items.filter((i) => i.v !== null), sin = items.filter((i) => i.v === null), malos = med.filter((i) => fuera.has(i.k));
  const parts = []; let y = 0;
  const HH = 860;
  parts.push(foto ? `<image href="${foto}" x="0" y="0" width="${W}" height="${HH}" preserveAspectRatio="xMidYMid slice"/>` : `<rect width="${W}" height="${HH}" fill="url(#ice)"/><circle cx="${W * .78}" cy="${HH * .38}" r="420" fill="url(#glow)"/>`);
  parts.push(`<rect width="${W}" height="${HH}" fill="url(#shade)"/><rect width="${W}" height="330" fill="url(#topfrost)"/>`);
  parts.push(logo ? `<image href="${logo}" x="${P}" y="46" height="64" width="260" preserveAspectRatio="xMinYMid meet"/>` : T(P, 92, 'ACC Global Food', 36, { fill: '#fff' }));
  parts.push(`<rect x="${W - P - 380}" y="50" width="380" height="58" rx="29" fill="#0b1d2a" fill-opacity=".72" stroke="#bfe8ff" stroke-opacity=".7" stroke-width="2"/>${T(W - P - 190, 89, '❄  CEREZA CONGELADA', 23, { fill: '#dff4ff', anchor: 'middle', ls: 3 })}`);
  parts.push(`<rect x="${P}" y="${HH - 372}" width="10" height="44" fill="${O}"/>${T(P + 26, HH - 338, 'CONTROL DE PROCESO', 34, { fill: '#fff', ls: 6 })}
    ${T(P - 4, HH - 210, 'PRODUCTO', 120, { fam: HF, w: 400, fill: '#fff' })}${T(P - 4, HH - 100, 'TERMINADO', 120, { fam: HF, w: 400, fill: O })}
    ${T(P, HH - 40, [dmy(head.fecha || a.fecha), a.hora ? hhmm(a.hora) + ' h' : '', head.cliente].filter(Boolean).map(x).join('  ·  '), 34, { fill: '#e8e8e8', ls: 1 })}`);
  // sello de resultado
  const sx = W - P - 150, sy = HH - 230, ok = !malos.length;
  parts.push(`<circle cx="${sx}" cy="${sy}" r="150" fill="#0d0d0d" fill-opacity=".62"/><circle cx="${sx}" cy="${sy}" r="122" fill="none" stroke="${ok ? GREEN : RED}" stroke-width="14"/>
    ${T(sx, sy + 26, ok ? '✔' : String(malos.length), 96, { fam: HF, w: 400, fill: ok ? '#7be0a5' : '#ff6b81', anchor: 'middle' })}${T(sx, sy + 72, ok ? 'EN NORMA' : malos.length === 1 ? 'FUERA DE NORMA' : 'FUERA DE NORMA', 20, { fill: '#fff', anchor: 'middle', ls: 3 })}`);
  y = HH; parts.push(`<rect x="0" y="${y}" width="${W}" height="12" fill="${O}"/>`); y += 12;
  if (malos.length) {
    parts.push(`<rect x="0" y="${y}" width="${W}" height="104" fill="#b3121c"/>${T(W / 2, y + 66, `${malos.map((i) => i.l.toUpperCase()).join(' · ')} FUERA DE NORMA`, malos.length > 2 ? 28 : 36, { fam: HF, w: 400, fill: '#fff', anchor: 'middle', ls: 1 })}`);
    y += 104;
  }
  y += 44;
  parts.push(`<rect x="${P}" y="${y}" width="12" height="44" rx="3" fill="${O}"/>${T(P + 28, y + 40, 'RESULTADOS DE LA MUESTRA', 50, { fam: HF, w: 400 })}`); y += 80;
  // tarjetas de parámetros, 2 por fila
  const cw = (W - 2 * P - 20) / 2, ch = 210;
  med.forEach((i, n) => {
    const cx = P + (n % 2) * (cw + 20), cy = y + Math.floor(n / 2) * (ch + 20), bad = fuera.has(i.k), c = bad ? RED : GREEN;
    const unit = i.u === 'un' ? ' un' : i.u === '°' ? '°' : '%', lim = `${i.tipo === 'min' ? 'mín.' : 'máx.'} ${f1(i.lim)}${unit}`;
    const scale = i.k === 'brix' ? 30 : i.tipo === 'min' ? 100 : Math.max(i.lim * 2, i.v * 1.1, 1), bw = cw - 64, fill = Math.min(1, i.v / scale), mark = Math.min(1, i.lim / scale);
    parts.push(`<rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="28" fill="${bad ? 'url(#rg)' : '#fff'}"/>
      ${T(cx + 32, cy + 52, x(i.l).toUpperCase(), 20, { fill: bad ? '#ffe3e7' : '#8a8a8a', ls: 2 })}
      ${T(cx + 30, cy + 132, `${f1(i.v)}<tspan font-size="44">${unit}</tspan>`, 84, { fam: HF, w: 400, fill: bad ? '#fff' : INK })}
      ${T(cx + cw - 32, cy + 128, lim, 24, { fill: bad ? '#fff' : '#8a8a8a', anchor: 'end', w: 700 })}
      <rect x="${cx + 32}" y="${cy + 160}" width="${bw}" height="14" rx="7" fill="${bad ? '#ffffff' : '#eeeeee'}" fill-opacity="${bad ? .3 : 1}"/><rect x="${cx + 32}" y="${cy + 160}" width="${(bw * fill).toFixed(0)}" height="14" rx="7" fill="${bad ? '#fff' : c}"/>
      <rect x="${(cx + 32 + bw * mark - 2).toFixed(0)}" y="${cy + 152}" width="4" height="30" rx="2" fill="${bad ? '#fff' : O}"/>`);
  });
  y += Math.ceil(med.length / 2) * (ch + 20) + 10;
  if (a.oxidacion) {
    const si = a.oxidacion === 'si', hasImg = !!a.oxFoto;
    const iw = W - 2 * P - 56, ih = 560, hdr = 118, bh = hasImg ? hdr + ih + 28 : 96;
    parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="${bh}" rx="26" fill="${si ? '#fbe6e1' : '#e3f3ea'}"/><rect x="${P}" y="${y}" width="14" height="${bh}" rx="7" fill="${si ? RED : GREEN}"/>`);
    parts.push(`${T(P + 44, y + 48, 'OXIDACIÓN DE LA FRUTA', 20, { fill: '#8a8a8a', ls: 2 })}${T(P + 44, y + 92, si ? 'TIENE OXIDACIÓN' : 'SIN OXIDACIÓN', 36, { fam: HF, w: 400, fill: si ? '#8f1d0c' : '#14633a' })}`);
    if (hasImg) { const ix = P + 28, iy = y + hdr;
      parts.push(`<clipPath id="oxclip"><rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" rx="18"/></clipPath><image href="${a.oxFoto}" x="${ix}" y="${iy}" width="${iw}" height="${ih}" preserveAspectRatio="xMidYMid slice" clip-path="url(#oxclip)"/><rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" rx="18" fill="none" stroke="#fff" stroke-width="6"/>`); }
    y += bh + 18;
  }
  if (malos.length && a.reproceso) {
    const rp = a.reproceso === 'si', kg = cgNum(a.reprocesoKg), bh = 96;
    parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="${bh}" rx="26" fill="${rp ? '#e3f3ea' : '#fdeede'}"/><rect x="${P}" y="${y}" width="14" height="${bh}" rx="7" fill="${rp ? GREEN : '#d98324'}"/>`);
    parts.push(`${T(P + 44, y + 48, 'REPROCESO', 20, { fill: '#8a8a8a', ls: 2 })}${T(P + 44, y + 92, rp ? `SE REPROCESÓ${kg !== null ? ' · ' + f1(kg) + ' kg' : ''}` : 'NO SE REPROCESÓ', 36, { fam: HF, w: 400, fill: rp ? '#14633a' : '#8a5a12' })}`);
    y += bh + 18;
  }
  if (sin.length) {
    const rows = []; let line = [], lw = 0;
    for (const i of sin) { const w = i.l.length * 13 + 46; if (lw + w > W - 2 * P - 64) { rows.push(line); line = []; lw = 0; } line.push([i.l, w]); lw += w + 10; }
    if (line.length) rows.push(line);
    const h = 80 + rows.length * 56;
    parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="${h}" rx="28" fill="#ececec"/>${T(P + 32, y + 50, 'SIN DATO EN ESTA MUESTRA', 22, { fill: '#777', ls: 3 })}`);
    rows.forEach((ln, ri) => { let xx = P + 32; ln.forEach(([c, w]) => { parts.push(`<rect x="${xx}" y="${y + 72 + ri * 56}" width="${w}" height="42" rx="21" fill="#fff"/>${T(xx + w / 2, y + 101 + ri * 56, x(c), 21, { fill: '#666', anchor: 'middle' })}`); xx += w + 10; }); });
    y += h + 24;
  }
  parts.push(T(P, y + 30, 'Límites de la ficha técnica de producto terminado · pedicelo, carozo y fruta podrida en muestra de 13,2 kg', 20, { fill: '#8a8a8a', w: 600 }));
  y += 70;
  if (a.obs) {
    const words = String(a.obs).split(/\s+/), lines = []; let ln = '';
    for (const w of words) { if ((ln + ' ' + w).length > 58) { lines.push(ln); ln = w; } else ln = ln ? ln + ' ' + w : w; } if (ln) lines.push(ln);
    const oh = 96 + lines.length * 40;
    parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="${oh}" rx="26" fill="#fff7f1" stroke="#f9d2bb" stroke-width="2"/>${T(P + 32, y + 56, 'OBSERVACIÓN', 22, { fill: '#c05a1c', ls: 3 })}${lines.map((l, i) => T(P + 32, y + 100 + i * 40, x(l), 28, { w: 600, fill: '#333' })).join('')}`);
    y += oh + 24;
  }
  parts.push(`<rect x="0" y="${y}" width="${W}" height="110" fill="${INK}"/><rect x="0" y="${y}" width="${W}" height="6" fill="${O}"/>${T(P, y + 66, `Registró: ${x(String(a.by || '—').replace(/\s*✍$/, ''))}`, 24, { fill: '#bdbdbd', w: 600 })}${T(W - P, y + 66, 'ACC GLOBAL FOOD · CALIDAD', 24, { fill: O, anchor: 'end', ls: 2 })}`);
  const H = y + 110;
  return { w: W, h: H, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${font ? `<style>@font-face{font-family:AntonCard;src:url(${font}) format('woff')}</style>` : ''}<defs>
    <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".35" stop-color="#000" stop-opacity=".05"/><stop offset=".6" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity=".93"/></linearGradient>
    <linearGradient id="topfrost" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfefff" stop-opacity=".28"/><stop offset="1" stop-color="#cfefff" stop-opacity="0"/></linearGradient>
    <linearGradient id="ice" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0e2433"/><stop offset=".6" stop-color="#141618"/><stop offset="1" stop-color="#2a1208"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="${O}" stop-opacity=".8"/><stop offset="1" stop-color="${O}" stop-opacity="0"/></radialGradient>
    <linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff3b55"/><stop offset="1" stop-color="#a50f23"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="#f2efea"/>${parts.join('')}</svg>` };
}



/* 15-12-2026 · Tarjetas de Tinas y Resumen del día (mismo estilo que Producto terminado). */
function cgCardKit({ foto, logo, font, kicker, t1, t2, sub, pill = '❄  CEREZA CONGELADA', sello }) {
  const W = 1080, P = 54, O = '#c8202e', RED = '#e8213f', GREEN = '#1f9d55', INK = '#121212';
  const HF = "AntonCard,Impact,'Arial Black',sans-serif", TF = "'Segoe UI',Roboto,Arial,sans-serif";
  const T = (tx, ty, s, size, { fam = TF, w = 800, fill = INK, anchor = 'start', ls = 0 } = {}) => `<text x="${tx}" y="${ty}" font-family="${fam}" font-weight="${w}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${s}</text>`;
  const parts = [], HH = 820;
  parts.push(foto ? `<image href="${foto}" x="0" y="0" width="${W}" height="${HH}" preserveAspectRatio="xMidYMid slice"/>` : `<rect width="${W}" height="${HH}" fill="url(#ice)"/>`);
  parts.push(`<rect width="${W}" height="${HH}" fill="url(#shade)"/>`);
  parts.push(logo ? `<image href="${logo}" x="${P}" y="46" height="64" width="260" preserveAspectRatio="xMinYMid meet"/>` : T(P, 92, 'ACC Global Food', 36, { fill: '#fff' }));
  parts.push(`<rect x="${W - P - 380}" y="50" width="380" height="58" rx="29" fill="#0b1d2a" fill-opacity=".72" stroke="#bfe8ff" stroke-opacity=".7" stroke-width="2"/>${T(W - P - 190, 89, pill, 23, { fill: '#dff4ff', anchor: 'middle', ls: 3 })}`);
  const ky = t1 ? HH - 372 : HH - 262;
  parts.push(`<rect x="${P}" y="${ky}" width="10" height="44" fill="${O}"/>${T(P + 26, ky + 34, kicker, 34, { fill: '#fff', ls: 6 })}
    ${T(P - 4, HH - 210, t1, Math.max(t1.length, t2.length) > 10 ? 94 : 120, { fam: HF, w: 400, fill: '#fff' })}${T(P - 4, HH - 100, t2, Math.max(t1.length, t2.length) > 10 ? 94 : 120, { fam: HF, w: 400, fill: O })}${T(P, HH - 40, sub, 34, { fill: '#e8e8e8', ls: 1 })}`);
  if (sello) { const sx = W - P - 150, sy = HH - 230, ok = sello.ok;
    parts.push(`<circle cx="${sx}" cy="${sy}" r="150" fill="#0d0d0d" fill-opacity=".62"/><circle cx="${sx}" cy="${sy}" r="122" fill="none" stroke="${ok === null ? '#9aa0a6' : ok ? GREEN : RED}" stroke-width="14"/>
      ${T(sx, sy + 26, ok === null ? '—' : ok ? '✔' : String(sello.n), 96, { fam: HF, w: 400, fill: ok === null ? '#ddd' : ok ? '#7be0a5' : '#ff6b81', anchor: 'middle' })}${T(sx, sy + 72, ok === null ? 'SIN DATOS' : ok ? 'EN NORMA' : 'FUERA DE NORMA', 20, { fill: '#fff', anchor: 'middle', ls: 3 })}`); }
  let y = HH; parts.push(`<rect x="0" y="${y}" width="${W}" height="12" fill="${O}"/>`); y += 12;
  const k = {
    W, P, O, RED, GREEN, INK, HF, T, parts,
    get y() { return y; }, set y(v) { y = v; },
    banda(txt, malo) { parts.push(`<rect x="0" y="${y}" width="${W}" height="96" fill="${malo ? '#b3121c' : '#1d7a45'}"/>${T(W / 2, y + 62, txt, txt.length > 46 ? 26 : 34, { fam: HF, w: 400, fill: '#fff', anchor: 'middle', ls: 1 })}`); y += 96; },
    sec(t, nota = '') { y += 40; const largo = nota && (t.length * 25 + nota.length * 13) > W - 2 * P - 40; parts.push(`<rect x="${P}" y="${y}" width="12" height="44" rx="3" fill="${O}"/>${T(P + 28, y + 40, t, 46, { fam: HF, w: 400 })}${nota ? (largo ? T(P + 28, y + 78, nota, 24, { fill: '#8a8a8a', w: 600 }) : T(W - P, y + 38, nota, 24, { fill: '#8a8a8a', anchor: 'end', w: 600 })) : ''}`); y += largo ? 108 : 72; },
    tabla(cols, filas, { anchos, malo = () => false } = {}) {
      const tw = W - 2 * P, ws = anchos || cols.map(() => tw / cols.length), rh = 66;
      parts.push(`<rect x="${P}" y="${y}" width="${tw}" height="58" rx="16" fill="${INK}"/>`);
      let xx = P; cols.forEach((c, i) => { parts.push(T(xx + (i ? ws[i] / 2 : 22), y + 38, c, 19, { fill: '#fff', anchor: i ? 'middle' : 'start', ls: 1 })); xx += ws[i]; }); y += 58;
      // Textos largos saltan de línea dentro de su columna (nunca pisan la columna vecina).
      const partir = (txt, ancho, tam) => { const max = Math.max(4, Math.floor((ancho - 30) / (tam * 0.56))); const pal = String(txt).split(' '); const ls = []; let l = '';
        pal.forEach((w) => { if (!l) l = w; else if ((l + ' ' + w).replace(/&[a-z#0-9]+;/gi, 'x').length <= max) l += ' ' + w; else { ls.push(l); l = w; } }); if (l) ls.push(l); return ls; };
      filas.forEach((f, r) => { const bad = malo(r);
        const celdas = f.map((cel, i) => { const [txt, rojo] = Array.isArray(cel) ? cel : [cel, false]; let tam = 25, ls = [String(txt)]; if (i === 0) { ls = partir(txt, ws[i], tam); if (ls.length > 1) { tam = 22; ls = partir(txt, ws[i], tam); } } return { ls, rojo, tam }; });
        const nl = Math.max(...celdas.map((c) => c.ls.length)), alto = nl > 1 ? Math.max(rh, 22 + nl * 28) : rh;
        parts.push(`<rect x="${P}" y="${y}" width="${tw}" height="${alto}" fill="${bad ? '#fde6e9' : r % 2 ? '#f6f4f0' : '#fff'}"/>`);
        let xx = P; celdas.forEach((c, i) => { const y0 = y + alto / 2 - ((c.ls.length - 1) * 28) / 2 + 9; c.ls.forEach((t, j) => parts.push(T(xx + (i ? ws[i] / 2 : 22), y0 + j * 28, t, c.tam, { fill: c.rojo ? RED : INK, anchor: i ? 'middle' : 'start', w: i ? 700 : 800 }))); xx += ws[i]; }); y += alto; });
      parts.push(`<rect x="${P}" y="${y - 2}" width="${tw}" height="2" fill="#e2ded8"/>`); y += 10;
    },
    vacio(txt) { parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="84" rx="22" fill="#ececec"/>${T(P + 30, y + 53, txt, 26, { fill: '#777', w: 600 })}`); y += 94; },
    fin(registro, nota) {
      if (nota) { parts.push(T(P, y + 40, nota, 20, { fill: '#8a8a8a', w: 600 })); y += 60; } else y += 30;
      parts.push(`<rect x="0" y="${y}" width="${W}" height="110" fill="${INK}"/><rect x="0" y="${y}" width="${W}" height="6" fill="${O}"/>${T(P, y + 50, registro.length > 62 ? registro.slice(0, 60) + '…' : registro, 22, { fill: '#bdbdbd', w: 600 })}${T(P, y + 88, 'ACC GLOBAL FOOD · CALIDAD', 22, { fill: O, ls: 3 })}`);
      const H = y + 110;
      return { w: W, h: H, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${font ? `<style>@font-face{font-family:AntonCard;src:url(${font}) format('woff')}</style>` : ''}<defs>
        <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".3"/><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset=".62" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity=".93"/></linearGradient>
        <linearGradient id="ice" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0e2433"/><stop offset=".6" stop-color="#141618"/><stop offset="1" stop-color="#2a1208"/></linearGradient></defs>
        <rect width="${W}" height="${H}" fill="#f2efea"/>${parts.join('')}</svg>` };
    },
  };
  return k;
}
const quien = (rows) => [...new Set(rows.map((r) => String(r.by || '').replace(/\s*✍$/, '').replace(/\s*\(transcrito.*\)$/, '')).filter(Boolean))].join(', ') || '—';
const ultimaPorTina = (tinas) => { const u = {}; for (const m of [...tinas].sort((a, b) => String(a.hora || a.at || '').localeCompare(String(b.hora || b.at || '')))) u[m.tina] = m; return u; };
const tinaFila = (n, m) => {
  const t = (m ? cgTinasDe(m.fecha) : CG_TINAS)[n] || {}, ev = m ? cgTinaEval(m) : { ok: null, motivos: [] }, ppm = m ? cgNum(m.peracetico) : null, ph = m ? cgNum(m.ph) : null, go = m ? cgNum(m.gotas) : null;
  const malPpm = t.ppm && ppm !== null && (ppm < t.ppm[0] || ppm > t.ppm[1]), malPh = t.ph && ph !== null && (ph < t.ph[0] || ph > t.ph[1]), malGo = t.quim === 'ascorbico' && go !== null && (t.gotas ? (go < t.gotas[0] || go > t.gotas[1]) : go < CG_GOTAS_OK);
  return { ev, fila: [`Tina ${n}`, cgQuim(t), [t.quim === 'peracetico' ? (ppm === null ? '—' : fmt(ppm) + ' ppm') : t.quim === 'ascorbico' ? (go === null ? '—' : fmt(go) + ' gotas') : '—', malPpm || malGo], [ph === null ? '—' : fmt(ph, 2), malPh], m ? hhmm(m.hora) : '—', [ev.ok === null ? 'Sin medir' : ev.ok ? 'En rango' : 'Fuera', ev.ok === false]] };
};
/** Tarjeta de las tinas del día: última medición de cada tina contra sus parámetros. */
export function cgTinasCardSvg(head = {}, tinas = [], { foto = null, logo = null, font = null } = {}) {
  const u = ultimaPorTina(tinas), filas = Object.keys(CG_TINAS).map((n) => tinaFila(n, u[n])), malas = filas.filter((f) => f.ev.ok === false), medidas = filas.filter((f) => f.ev.ok !== null);
  const k = cgCardKit({ foto, logo, font, kicker: 'CONTROL DE PROCESO', t1: '', t2: 'TINAS', sub: [dmy(head.fecha), head.cliente].filter(Boolean).map(esc).join('  ·  '), sello: { ok: medidas.length ? !malas.length : null, n: malas.length } });
  if (medidas.length) k.banda(malas.length ? `${malas.map((f) => f.fila[0].toUpperCase()).join(' · ')} FUERA DE RANGO` : 'TODAS LAS TINAS MEDIDAS EN RANGO', malas.length > 0);
  k.sec('ÚLTIMA MEDICIÓN POR TINA', `${tinas.length} mediciones hoy`);
  k.tabla(['TINA', 'QUÍMICO', 'CONCENTRACIÓN', 'PH', 'HORA', 'ESTADO'], filas.map((f) => f.fila), { anchos: [170, 190, 220, 120, 120, 152], malo: (r) => filas[r].ev.ok === false });
  k.sec('PARÁMETROS');
  k.tabla(['TINA', 'QUÍMICO', 'RANGO', 'PH'], Object.entries(cgTinasDe(head?.fecha)).map(([n, t]) => [`Tina ${n}`, cgQuim(t), cgRango(t), t.ph ? `${fmt(t.ph[0], 1)}–${fmt(t.ph[1], 1)}` : '—']), { anchos: [200, 240, 300, 232] });
  return k.fin(`Registró: ${esc(quien(tinas))}`, 'Rangos cargados por Calidad en la app · RG-CL-079');
}
/** Resumen del día de proceso: recepciones, tinas, descarozadoras y producto terminado. */
export function cgDiaCardSvg(p, { foto = null, logo = null, font = null, recs = [] } = {}) {
  const h = p.head || {}, u = ultimaPorTina(p.tinas), tf = Object.keys(CG_TINAS).map((n) => tinaFila(n, u[n]));
  const ptMal = p.pt.filter((a) => cgPtEval(a).length), tinMal = tf.filter((f) => f.ev.ok === false);
  const caroMal = [...p.carozos.filter((r) => DESC_CARD.some((n) => (cgNum(r['d' + n]) ?? 0) > 0)), ...descMal(p)];
  const nMal = ptMal.length + tinMal.length + caroMal.length, hay = p.pt.length + p.tinas.length + p.carozos.length + (p.desc || []).length + (p.despal || []).length + recs.length;
  const k = cgCardKit({ foto, logo, font, kicker: 'CONTROL DE PROCESO', t1: 'RESUMEN', t2: 'DEL DÍA', sub: [dmy(h.fecha), h.cliente, h.loteCliente ? 'lote ' + h.loteCliente : ''].filter(Boolean).map(esc).join('  ·  '), sello: { ok: hay ? !nMal : null, n: nMal } });
  if (hay) k.banda(nMal ? [ptMal.length ? `${ptMal.length} PT` : '', tinMal.length ? `${tinMal.length} TINA(S)` : '', caroMal.length ? `${caroMal.length} DESCAROZADORA(S)` : ''].filter(Boolean).join(' · ') + ' FUERA DE NORMA' : 'TODO EL DÍA DENTRO DE NORMA', nMal > 0);
  if (recs.length) { k.sec('RECEPCIONES', `${recs.length} camión(es)`); k.tabla(['HORA', 'PRODUCTOR', '°BRIX', 'CALIDAD'], recs.map((r) => { const R = recResumen(r); return [hhmm(r.hora), esc(r.productor || '—'), [R.brix === null ? '—' : fmt(R.brix), R.gerencia], r.decision ? (r.decision.decision === 'aprobado' ? 'Aprobada' : 'Rechazada') : R.gerencia ? ['Pendiente', true] : '—']; }), { anchos: [150, 420, 170, 232] }); }
  k.sec('TINAS', `${p.tinas.length} mediciones`);
  if (p.tinas.length) k.tabla(['TINA', 'QUÍMICO', 'CONCENTRACIÓN', 'PH', 'HORA', 'ESTADO'], tf.map((f) => f.fila), { anchos: [170, 190, 220, 120, 120, 152] }); else k.vacio('Sin mediciones de tinas este día.');
  // 15-12-2026: el resumen del día va en promedios (pedido de Cristina); el detalle hora a hora queda en cada imagen del proceso.
  const prom = (rows, key) => { const v = rows.map((r) => cgNum(r[key])).filter((x) => x !== null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
  const suma = (rows, key) => rows.reduce((s, r) => s + (cgNum(r[key]) ?? 0), 0);
  if ((p.desc || []).length || (p.despal || []).length) {
    const des = p.desc || [];
    k.sec('DESCAROZADORAS · PROMEDIO', `${des.length} control(es)`);
    if (des.length) { const filas = DESC_CARD.map((n) => des.filter((r) => String(r.linea) === String(n))).map((rs, i) => [rs, i + 1]).filter(([rs]) => rs.length);
      k.tabla(['LÍNEA', 'CONTROLES', 'CON CAROZO', 'TROZO', 'IMPUREZAS', 'M. EXTRAÑA', 'ESTADO'], filas.map(([rs, n]) => { const cc = prom(rs, 'conCarozo') ?? 0, tz = prom(rs, 'trozo') ?? 0, im = suma(rs, 'impurezas'), me = suma(rs, 'materia'), mal = rs.some((r) => descEval(r).length);
        return ['D' + n, String(rs.length), [fmt(cc) + '%', cc > 0], [fmt(tz) + '%', tz > 0], [fmt(im), im > 0], [fmt(me), me > 0], [mal ? 'Fuera de norma' : 'En norma', mal]]; }), { anchos: [110, 140, 150, 110, 140, 150, 172] }); }
    if ((p.despal || []).length) { const lineas = [...new Set(p.despal.map((r) => String(r.linea ?? '—')))].sort();
      k.sec('DESPALILLADORA · PROMEDIO', `${p.despal.length} control(es)`);
      k.tabla(['LÍNEA', 'CONTROLES', 'CON PEDICELO', 'SIN PEDICELO'], lineas.map((l) => { const rs = p.despal.filter((r) => String(r.linea ?? '—') === l); return [esc(l), String(rs.length), fmt(prom(rs, 'conPedicelo') ?? 0) + '%', fmt(prom(rs, 'sinPedicelo') ?? 0) + '%']; }), { anchos: [200, 200, 286, 286] }); }
  } else if (p.carozos.length) { k.sec('DESCAROZADORAS · TOTAL', `${p.carozos.length} revisión(es)`); k.tabla(DESC_CARD.map((n) => 'D' + n), [DESC_CARD.map((n) => { const t = suma(p.carozos, 'd' + n); return [fmt(t), t > 0]; })]); }
  k.sec('PRODUCTO TERMINADO · PROMEDIO', `${p.pt.length} análisis · ${ptMal.length} fuera de norma`);
  if (p.pt.length) {
    const params = [['brix', 'Brix', CG_BRIX_MIN, 'min', '°'], ...CG_PT.filter(([, , , lim, tipo]) => tipo && lim !== null && lim !== undefined).map(([key, l, , lim, tipo, u]) => [key, l, lim, tipo, u])];
    const un = (u) => (u === 'un' ? ' un' : u === '°' ? '°' : '%');
    const filas = params.map(([key, l, lim, tipo, u]) => { const v = prom(p.pt, key); if (v === null) return null; const mal = tipo === 'max' ? v > lim : v < lim, nF = p.pt.filter((a) => cgPtEval(a).includes(key)).length;
      return [esc(l), [fmt(v) + un(u), mal], `${tipo === 'max' ? 'máx.' : 'mín.'} ${fmt(lim)}${un(u)}`, nF ? `${nF} de ${p.pt.length}` : '—', [mal ? 'Fuera de norma' : 'En norma', mal]]; }).filter(Boolean);
    k.tabla(['PARÁMETRO', 'PROMEDIO', 'LÍMITE', 'ANÁLISIS FUERA', 'ESTADO'], filas, { anchos: [330, 130, 150, 140, 222] });
  }
  else k.vacio('Sin análisis de producto terminado este día.');
  return k.fin(`Registraron: ${esc(quien([...recs, ...p.tinas, ...p.carozos, ...(p.desc || []), ...(p.despal || []), ...p.pt]))}`, `Brix mín. ${CG_BRIX_MIN}° · límites RG-CL-078 · pedicelo, carozo y fruta podrida en muestra de 13,2 kg`);
}
const DESC_CARD = [1, 2, 3, 4, 5];
/** RG-CL-075 · Despalilladora y descarozadoras del día. */
export function cg075CardSvg(p, { foto = null, logo = null, font = null } = {}) {
  const des = [...(p.desc || [])].sort((a, b) => String(a.hora || '').localeCompare(String(b.hora || ''))), dp = [...(p.despal || [])].sort((a, b) => String(a.hora || '').localeCompare(String(b.hora || '')));
  const malos = des.filter((r) => descEval(r).length), last = [...des, ...dp].sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))[0] || {};
  const k = cgCardKit({ foto, logo, font, kicker: 'CONTROL · RG-CL-075', t1: 'DESPALILLADORA', t2: 'DESCAROZADORA', sub: [dmy(p.head?.fecha), last.lote ? 'lote ' + last.lote : ''].filter(Boolean).map(esc).join('  ·  '), sello: { ok: des.length ? !malos.length : null, n: malos.length } });
  if (des.length) k.banda(malos.length ? `${[...new Set(malos.map((r) => 'D' + r.linea))].join(' · ')} FUERA DE NORMA` : 'TODOS LOS CONTROLES DENTRO DE NORMA', malos.length > 0);
  k.sec('DATOS DEL PROCESO');
  k.tabla(['N° LOTE', 'CALIDAD', 'PISCINA'], [[esc(last.lote || '—'), esc(last.calidad || '—'), esc(last.piscina || '—')]], { anchos: [240, 492, 240] });
  k.sec('DESPALILLADORA', `${dp.length} control(es)`);
  if (dp.length) k.tabla(['HORA', 'LÍNEA', 'CON PEDICELO', 'SIN PEDICELO', 'TOTAL'], dp.map((r) => [hhmm(r.hora), esc(r.linea ?? '—'), fmt(cgNum(r.conPedicelo) ?? 0) + '%', fmt(cgNum(r.sinPedicelo) ?? 0) + '%', '100%']), { anchos: [170, 150, 230, 230, 192] }); else k.vacio('Sin controles de despalilladora.');
  k.sec('DESCAROZADORAS', `${des.length} control(es)`);
  if (des.length) k.tabla(['HORA', 'LÍNEA', 'ESTADO', 'CON CAR.', 'SIN CAR.', 'TROZO', 'IMPUR.', 'M. EXTR.'], des.map((r) => { const n = (key) => cgNum(r[key]) ?? 0; return [hhmm(r.hora), 'D' + esc(r.linea ?? '—'), [r.estado === 'no' ? '✘' : '✔', r.estado === 'no'], [fmt(n('conCarozo')) + '%', n('conCarozo') > 0], fmt(n('sinCarozo')) + '%', [fmt(n('trozo')) + '%', n('trozo') > 0], [fmt(n('impurezas')), n('impurezas') > 0], [fmt(n('materia')), n('materia') > 0]]; }), { anchos: [120, 100, 110, 130, 130, 120, 120, 142], malo: (r) => descEval(des[r]).length > 0 });
  else k.vacio('Sin controles de descarozadoras.');
  return k.fin(`Realizado por: ${esc(quien([...des, ...dp]))}`, 'Registro RG-CL-075 · Calidad proceso despalilladora y descarozadora');
}


/** Tarjeta (1080 px) de una revisión de carozo por descarozadora. */
export function cgCaroCardSvg(head = {}, r = {}, { foto = null, logo = null, font = null, ejemplo = false } = {}) {
  const W = 1080, P = 54, O = '#c8202e', RED = '#e8213f', INK = '#121212';
  const x = (s) => esc(s), f0 = (n) => fmt(n, 1);
  const HF = "AntonCard,Impact,'Arial Black',sans-serif", TF = "'Segoe UI',Roboto,Arial,sans-serif";
  const T = (tx, ty, s, size, { fam = TF, w = 800, fill = INK, anchor = 'start', ls = 0 } = {}) => `<text x="${tx}" y="${ty}" font-family="${fam}" font-weight="${w}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${s}</text>`;
  const ds = [1, 2, 3, 4, 5].map((n) => ({ n, v: cgNum(r['d' + n]) }));
  const med = ds.filter((d) => d.v !== null), tot = med.reduce((s, d) => s + d.v, 0), mx = Math.max(...med.map((d) => d.v), 0);
  const parts = []; let y = 0; const HH = 760;
  parts.push(foto ? `<image href="${foto}" x="0" y="0" width="${W}" height="${HH}" preserveAspectRatio="xMidYMid slice"/>` : `<rect width="${W}" height="${HH}" fill="url(#ice)"/><circle cx="${W * .8}" cy="${HH * .35}" r="400" fill="url(#glow)"/>`);
  parts.push(`<rect width="${W}" height="${HH}" fill="url(#shade)"/>`);
  parts.push(logo ? `<image href="${logo}" x="${P}" y="46" height="64" width="260" preserveAspectRatio="xMinYMid meet"/>` : T(P, 92, 'ACC Global Food', 36, { fill: '#fff' }));
  parts.push(`<rect x="${W - P - 380}" y="50" width="380" height="58" rx="29" fill="#0b1d2a" fill-opacity=".72" stroke="#bfe8ff" stroke-opacity=".7" stroke-width="2"/>${T(W - P - 190, 89, '❄  CEREZA CONGELADA', 23, { fill: '#dff4ff', anchor: 'middle', ls: 3 })}`);
  if (ejemplo) parts.push(`<rect x="${P}" y="140" width="190" height="50" rx="25" fill="${O}"/>${T(P + 95, 174, 'EJEMPLO', 24, { fill: '#fff', anchor: 'middle', ls: 4 })}`);
  parts.push(`<rect x="${P}" y="${HH - 352}" width="10" height="44" fill="${O}"/>${T(P + 26, HH - 318, 'CONTROL DE PROCESO', 30, { fill: '#fff', ls: 5 })}
    ${T(P - 4, HH - 196, 'REVISIÓN', 116, { fam: HF, w: 400, fill: '#fff' })}${T(P - 4, HH - 90, 'DE CAROZO', 116, { fam: HF, w: 400, fill: O })}
    ${T(P, HH - 34, [dmy(head.fecha || r.fecha), r.hora ? hhmm(r.hora) + ' h' : '', head.cliente].filter(Boolean).map(x).join('  ·  '), 32, { fill: '#e8e8e8', ls: 1 })}`);
  const gx = W - P - 140, gy = HH - 220;
  parts.push(`<circle cx="${gx}" cy="${gy}" r="140" fill="#0d0d0d" fill-opacity=".62"/><circle cx="${gx}" cy="${gy}" r="114" fill="none" stroke="${O}" stroke-width="12"/>${T(gx, gy + 28, f0(tot), 104, { fam: HF, w: 400, fill: '#fff', anchor: 'middle' })}${T(gx, gy + 70, 'CAROZOS EN TOTAL', 17, { fill: '#ffd7c2', anchor: 'middle', ls: 2 })}`);
  y = HH; parts.push(`<rect x="0" y="${y}" width="${W}" height="12" fill="${O}"/>`); y += 12 + 44;
  parts.push(`<rect x="${P}" y="${y}" width="12" height="44" rx="3" fill="${O}"/>${T(P + 28, y + 40, 'CAROZO POR DESCAROZADORA', 48, { fam: HF, w: 400 })}${T(W - P, y + 38, 'unidades', 24, { fill: '#8a8a8a', anchor: 'end', w: 700 })}`); y += 80;
  // 5 columnas grandes
  const cw = (W - 2 * P - 4 * 16) / 5, ch = 470;
  ds.forEach((d, i) => {
    const cx = P + i * (cw + 16), hot = d.v !== null && d.v === mx && mx > 0, none = d.v === null;
    const bh = none ? 0 : Math.max(10, (d.v / Math.max(mx, 1)) * 230);
    parts.push(`<rect x="${cx}" y="${y}" width="${cw}" height="${ch}" rx="26" fill="${hot ? 'url(#rg)' : '#fff'}"/>
      ${T(cx + cw / 2, y + 60, `D${d.n}`, 44, { fam: HF, w: 400, fill: hot ? '#fff' : INK, anchor: 'middle' })}${T(cx + cw / 2, y + 92, 'DESCAROZADORA', 13, { fill: hot ? '#ffe3e7' : '#9a9a9a', anchor: 'middle', ls: 1 })}
      <rect x="${cx + cw * .22}" y="${y + 120}" width="${cw * .56}" height="230" rx="14" fill="${hot ? '#ffffff' : '#f1f1f1'}" fill-opacity="${hot ? .22 : 1}"/>
      ${none ? '' : `<rect x="${cx + cw * .22}" y="${y + 350 - bh}" width="${cw * .56}" height="${bh}" rx="14" fill="${hot ? '#fff' : d.v ? '#262626' : '#cfcfcf'}"/>`}
      ${T(cx + cw / 2, y + 430, none ? '—' : f0(d.v), 64, { fam: HF, w: 400, fill: hot ? '#fff' : none ? '#bdbdbd' : INK, anchor: 'middle' })}`);
  });
  y += ch + 24;
  if (mx > 0) {
    const peores = med.filter((d) => d.v === mx).map((d) => 'D' + d.n).join(', ');
    parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="96" rx="26" fill="${INK}"/>${T(P + 32, y + 60, `Mayor carozo: <tspan fill="${O}">${peores} · ${f0(mx)} un</tspan>`, 32, { fill: '#fff' })}${T(W - P - 32, y + 60, `${med.length} de 5 revisadas`, 24, { fill: '#bdbdbd', anchor: 'end', w: 600 })}`);
    y += 96 + 24;
  }
  if (r.obs) {
    const words = String(r.obs).split(/\s+/), lines = []; let ln = '';
    for (const w of words) { if ((ln + ' ' + w).length > 58) { lines.push(ln); ln = w; } else ln = ln ? ln + ' ' + w : w; } if (ln) lines.push(ln);
    const h = 96 + lines.length * 40;
    parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="${h}" rx="26" fill="#fff7f1" stroke="#f9d2bb" stroke-width="2"/>${T(P + 32, y + 56, 'OBSERVACIÓN', 22, { fill: '#c05a1c', ls: 3 })}${lines.map((l, i) => T(P + 32, y + 100 + i * 40, x(l), 28, { w: 600, fill: '#333' })).join('')}`);
    y += h + 24;
  }
  y += 16;
  parts.push(`<rect x="0" y="${y}" width="${W}" height="110" fill="${INK}"/><rect x="0" y="${y}" width="${W}" height="6" fill="${O}"/>${T(P, y + 66, `Registró: ${x(String(r.by || '—').replace(/\s*✍$/, ''))}`, 24, { fill: '#bdbdbd', w: 600 })}${T(W - P, y + 66, 'ACC GLOBAL FOOD · CALIDAD', 24, { fill: O, anchor: 'end', ls: 2 })}`);
  const H = y + 110;
  return { w: W, h: H, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${font ? `<style>@font-face{font-family:AntonCard;src:url(${font}) format('woff')}</style>` : ''}<defs>
    <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".35" stop-color="#000" stop-opacity=".05"/><stop offset=".6" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity=".93"/></linearGradient>
    <linearGradient id="ice" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0e2433"/><stop offset=".6" stop-color="#141618"/><stop offset="1" stop-color="#2a1208"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="${O}" stop-opacity=".8"/><stop offset="1" stop-color="${O}" stop-opacity="0"/></radialGradient>
    <linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff3b55"/><stop offset="1" stop-color="#a50f23"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="#f2efea"/>${parts.join('')}</svg>` };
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
  const ai = getAI(getApp(), { backend: new GoogleAIBackend() });
  const esTransitorio = (msg) => /error fetching|failed to fetch|load failed|networkerror|network error|fetch|tardó|lento|high demand|overloaded|unavailable|internal|resource.?exhausted|rate.?limit|\b429\b|\b50[0234]\b|timeout|timed out|deadline/i.test(String(msg));
  const PASADAS = 3, ESPERA = [0, 2500, 5000];
  let tried = [];
  for (let pasada = 0; pasada < PASADAS; pasada++) {
    if (pasada > 0) { onStatus(`Gemini no respondió; reintentando (intento ${pasada + 1} de ${PASADAS})…`); await new Promise((r) => setTimeout(r, ESPERA[pasada])); }
    tried = [];
    let algunoTransitorio = false;
    for (const [i, model] of OCR_MODELS.entries()) {
      try {
        onStatus(i ? `Gemini ocupado, probando otro modelo (${i + 1} de ${OCR_MODELS.length})…` : (pasada ? 'Reintentando leer la planilla…' : 'Leyendo la planilla con Gemini…'));
        const m = getGenerativeModel(ai, { model, generationConfig: { temperature: 0, responseMimeType: 'application/json', maxOutputTokens: 16384 } });
        const r = await Promise.race([m.generateContent([prompt, part]), new Promise((_, j) => setTimeout(() => j(new Error('tardó más de 60 s')), 60000))]);
        return JSON.parse(r.response.text().replace(/^```(json)?|```$/g, '').trim());
      } catch (e) { const msg = String(e.message || e); if (esTransitorio(msg)) algunoTransitorio = true; tried.push(`${model}: ${/high demand|overloaded|50[03]|error fetching|failed to fetch/i.test(msg) ? 'ocupado o sin conexión al servicio' : msg.slice(0, 80)}`); }
    }
    if (!algunoTransitorio) break;
  }
  throw new Error('Gemini no pudo leer la planilla ahora (' + tried.join(' · ') + '). Intenta de nuevo en unos minutos o digita los datos.');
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


/* ── Dictado por voz: el texto dictado se ordena en las casillas del formulario ── */
const VOZ_SIN = { 'fuera de color': 'desviación de color', 'color': 'desviación de color', 'partida': 'aplastado y partido', 'aplastada': 'aplastado y partido', 'podrida': 'fruta podrida', 'pudrición': 'fruta podrida', 'c/p': 'con pedicelo', 's/p': 'sin pedicelo', 'p/c': 'pedicelo corto', 'p/d': 'pedicelo deshidratado' };
const vozNorm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
/** Lectura local (sin internet): busca «etiqueta número» en el texto. */
export function cgVozLocal(texto, campos) {
  const NUM = { cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20 };
  let t = vozNumeros(texto);
  const out = {}, esc2 = (v) => v.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  const labels = campos.map(([k, l]) => [k, vozNorm(l).replace(/\(.*?\)/g, '').replace(/[·:°º]/g, ' ').replace(/\s+/g, ' ').trim()]);
  // Calibre sobre 20 mm (producto terminado): se dice de varias formas.
  if (labels.some(([k]) => k === 'cal20')) for (const al of ['calibre sobre 20', 'calibre mayor a 20', 'calibre mas de 20', 'sobre 20', 'mayor a 20', 'mas de 20', 'calibre 20 arriba', 'mayores de 20', 'calibre > 20']) labels.push(['cal20', al]);
  // «remuestreo de carozo» = «carozo remuestreo»
  for (const [k, l] of [...labels]) { const d = l.match(/^descarozadora (\d)$/); if (d) labels.push([k, `desc ${d[1]}`], [k, `d${d[1]}`], [k, `la ${d[1]}`], [k, `maquina ${d[1]}`], [k, `descarozador ${d[1]}`]); }
  for (const [k, l] of [...labels]) { const m = l.match(/^(.+?) remuestreo$/); if (m) labels.push([k, `remuestreo de ${m[1]}`], [k, `remuestreo ${m[1]}`]); }
  for (const [syn, real] of Object.entries(VOZ_SIN)) { const hit = labels.find(([, l]) => l.startsWith(vozNorm(real))); if (hit && !labels.some(([, l]) => l === vozNorm(syn))) labels.push([hit[0], vozNorm(syn)]); }
  // En producto terminado la podrida se dicta en unidades: va a la casilla de unidades
  if (labels.some(([k]) => k === 'podridaUn')) { for (let i = labels.length - 1; i >= 0; i--) if (labels[i][0] === 'podrida') labels[i] = ['podrida', 'porcentaje de fruta podrida']; labels.push(['podridaUn', 'podrida'], ['podridaUn', 'pudricion'], ['podridaUn', 'fruta podrida']); }
  t = marcarRangos(t, labels);
  const tipos = Object.fromEntries(campos.map(([k, , ty]) => [k, ty || 'number']));
  const stopL = labels.map(([, l]) => esc2(l)).filter(Boolean).join('|');
  for (const [k, l] of [...labels].sort((x, y) => y[1].length - x[1].length)) {
    if (out[k] !== undefined || !l || !['text', 'textarea'].includes(tipos[k])) continue;
    const mt = t.match(new RegExp(`([^a-z])${esc2(l)}\\s*(?:es|:)?\\s+(.+?)(?=\\s*(?:[,;]|$)|\\s(?:${stopL})\\b)`));
    if (mt && mt[2].trim() && !/^\d+([.,]\d+)?$/.test(mt[2].trim())) { out[k] = mt[2].trim().replace(/(^|\s)\S/g, (c) => c.toUpperCase()); t = t.slice(0, mt.index + 1) + ' '.repeat(mt[0].length - 1) + t.slice(mt.index + mt[0].length); }
  }
  labels.sort((a, b) => b[1].length - a[1].length);
  for (const [k, l] of labels) {
    if (out[k] !== undefined || !l) continue;
    const re = new RegExp(`([^a-z])${esc2(l)}[^0-9a-z]{0,6}(?:(?:de|en|un|una|es|son)\\s+)?(-?\\d+(?:\\.\\d+)?)\\s*(?:%|unidades?\\b|un\\b)?`);
    const m = t.match(re); if (!m) continue;
    out[k] = m[2].replace('.', ',');
    t = t.slice(0, m.index + 1) + ' '.repeat(m[0].length - 1) + t.slice(m.index + m[0].length);
  }
  return out;
}
export async function cgVoz(texto, campos, { getApp } = {}) {
  const prompt = `Eres digitador de control de calidad de cereza. Te dictaron por voz este texto (en español de Chile, puede tener errores de reconocimiento):
"""${texto}"""
Asigna cada valor dicho a UNA de estas casillas (clave: etiqueta):
${campos.map(([k, l]) => `${k}: ${l}`).join('\n')}
Reglas: solo valores que se dijeron; no inventes ni calcules. Calibres: se dictan como rango («18-20», «18 a 20», «dieciocho veinte») y van a la casilla de ese rango; el número que sigue es su porcentaje. Calibres, color y defectos van en %, salvo casillas en unidades. Si existe la casilla podridaUn, la fruta podrida dicha en unidades va ahí. Números con coma decimal ("cuatro coma tres" → "4,3"). "fuera de color" = desviación de color; "partida" = aplastado y partido o partida; "podrida/pudrición" = fruta podrida o pudrición; C/P, S/P, P/C, P/D = con pedicelo, sin pedicelo, pedicelo corto, pedicelo deshidratado. Horas como "HH:MM". Texto (productor, guía, variedad) tal cual.
Responde SOLO un JSON plano {clave: "valor"} con las claves de la lista.`;
  try {
    const { getAI, getGenerativeModel, GoogleAIBackend } = await import('https://www.gstatic.com/firebasejs/12.19.0/firebase-ai.js');
    const ai = getAI(getApp(), { backend: new GoogleAIBackend() });
    for (const model of OCR_MODELS) {
      try {
        const m = getGenerativeModel(ai, { model, generationConfig: { temperature: 0, responseMimeType: 'application/json' } });
        const r = await Promise.race([m.generateContent(prompt), new Promise((_, j) => setTimeout(() => j(new Error('lento')), 25000))]);
        const o = JSON.parse(r.response.text().replace(/^```(json)?|```$/g, '').trim());
        const ok = new Set(campos.map(([k]) => k));
        return Object.fromEntries(Object.entries(o).filter(([k, v]) => ok.has(k) && v !== null && v !== '').map(([k, v]) => [k, String(v)]));
      } catch { /* siguiente modelo */ }
    }
  } catch { /* sin IA: lectura local */ }
  return cgVozLocal(texto, campos);
}

/* ── Recepción de cereza (formato de planta 12-12-2026) ── */
export const REC_PROC = 'REC';
export const REC_CAL = [['c1416', '14–16'], ['c1618', '16–18'], ['c1820', '18–20'], ['c2022', '20–22'], ['c2224', '22–24'], ['c2426', '24–26'], ['c2628', '26–28'], ['c2830', '28–30'], ['c3032', '30–32'], ['c3234', '32–34']];
export const REC_PED = [['cp', 'Con pedicelo'], ['sp', 'Sin pedicelo'], ['pc', 'Pedicelo corto'], ['pd', 'Pedicelo deshidratado']];
export const REC_COLOR = [['rojo', 'Rojo'], ['oscuro', 'Oscuro']];
export const REC_DEF = [['pitting', 'Pitting'], ['partida', 'Partida'], ['insecto', 'Daño insecto'], ['doble', 'Doble'], ['medialuna', 'Medialuna'], ['cicatriz', 'Cicatriz'], ['golpeSol', 'Golpe de sol'], ['russet', 'Russet'], ['herida', 'Herida abierta'], ['hijuelo', 'Hijuelo'], ['hongo', 'Hongo'], ['pudricion', 'Pudrición'], ['deshidratada', 'Deshidratada'], ['blanda', 'Blanda'], ['machucon', 'Machucón'], ['pajaro', 'Daño pájaro'], ['deforme', 'Deforme']];
export const REC_INFO = ['fecha', 'hora', 'productor', 'camion', 'guia', 'kilos', 'variedad', 'tipo', 'brix', 'obs'];
export const REC_KEYS = [...REC_INFO, ...REC_CAL.map(([k]) => k), ...REC_PED.map(([k]) => k), ...REC_COLOR.map(([k]) => k), ...REC_DEF.map(([k]) => k)];

/** Recepciones vivas (sin reemplazadas ni anuladas), la más nueva primero, con su decisión de Calidad. */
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
  const R = recResumen(r), W = 1080, P = 54;
  const x = (s) => esc(s), f1 = (n) => fmt(n, 1);
  const HF = "AntonCard,Impact,'Arial Black',sans-serif", TF = "'Segoe UI',Roboto,Arial,sans-serif";
  const O = '#c8202e', RED = '#e8213f', INK = '#121212';
  const parts = []; let y = 0;
  const T = (tx, ty, s, size, { fam = TF, w = 800, fill = INK, anchor = 'start', ls = 0, op = 1 } = {}) => `<text x="${tx}" y="${ty}" font-family="${fam}" font-weight="${w}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}" opacity="${op}">${s}</text>`;
  const seedR = (n) => { let s = n; return () => (s = (s * 9301 + 49297) % 233280) / 233280; };

  /* 1 · PORTADA a página completa */
  const HH = 980, rnd = seedR(11);
  let frost = '';
  for (let i = 0; i < 46; i++) {
    const cx = rnd() * W, cy = rnd() * 330, s = 5 + rnd() * 14, o = .12 + rnd() * .3;
    frost += `<g transform="translate(${cx.toFixed(0)} ${cy.toFixed(0)}) rotate(${(rnd() * 60).toFixed(0)})" stroke="#e6f6ff" stroke-opacity="${o.toFixed(2)}" stroke-width="${(s / 6).toFixed(1)}" stroke-linecap="round">${[0, 60, 120].map((a) => `<line x1="${-s}" y1="0" x2="${s}" y2="0" transform="rotate(${a})"/>`).join('')}</g>`;
  }
  parts.push(foto
    ? `<image href="${foto}" x="0" y="0" width="${W}" height="${HH}" preserveAspectRatio="xMidYMid slice"/>`
    : `<rect width="${W}" height="${HH}" fill="url(#ice)"/><circle cx="${W * .78}" cy="${HH * .38}" r="420" fill="url(#glow)"/>`);
  parts.push(`<rect width="${W}" height="${HH}" fill="url(#shade)"/><rect width="${W}" height="360" fill="url(#topfrost)"/>${frost}`);
  parts.push(logo ? `<image href="${logo}" x="${P}" y="46" height="64" width="260" preserveAspectRatio="xMinYMid meet"/>` : T(P, 92, 'ACC Global Food', 36, { fill: '#fff' }));
  parts.push(`<rect x="${W - P - 420}" y="50" width="420" height="58" rx="29" fill="#0b1d2a" fill-opacity=".72" stroke="#bfe8ff" stroke-opacity=".7" stroke-width="2"/>${T(W - P - 210, 89, '❄  CEREZA PARA CONGELADO', 23, { fill: '#dff4ff', anchor: 'middle', ls: 3 })}`);
  const prod = String(r.productor || '—').toUpperCase(), ps = prod.length > 14 ? 104 : prod.length > 10 ? 128 : 150;
  parts.push(`<rect x="${P}" y="${HH - 392}" width="10" height="44" fill="${O}"/>${T(P + 26, HH - 358, 'RECEPCIÓN DE CEREZA', 34, { fill: '#fff', ls: 6 })}
    ${T(P - 4, HH - 210, x(prod), ps, { fam: HF, w: 400, fill: '#fff', ls: 1 })}
    ${T(P, HH - 140, `${x(dmy(r.fecha))}${r.hora ? '  ·  ' + x(hhmm(r.hora)) + ' h' : ''}`, 40, { fill: O, ls: 2 })}`);
  const ex = [['Camión', r.camion], ['Guía', r.guia], ['Kilos', r.kilos ? fmt(cgNum(r.kilos), 0) + ' kg' : ''], ['Variedad', r.variedad], ['Tipo', r.tipo]].filter(([, v]) => v);
  if (ex.length) parts.push(T(P, HH - 82, ex.map(([l, v]) => `${l} ${x(v)}`).join('   ·   '), 28, { fill: '#e8e8e8', w: 600 }));
  // Brix: medidor circular
  const gx = W - P - 150, gy = HH - 250, gr = 120, brx = R.brix, frac = brx === null ? 0 : Math.min(1, brx / 25), arc = 2 * Math.PI * gr * .75;
  parts.push(`<circle cx="${gx}" cy="${gy}" r="${gr + 34}" fill="#0d0d0d" fill-opacity=".62"/>
    <circle cx="${gx}" cy="${gy}" r="${gr}" fill="none" stroke="#ffffff" stroke-opacity=".18" stroke-width="22" stroke-linecap="round" stroke-dasharray="${arc.toFixed(1)} 999" transform="rotate(135 ${gx} ${gy})"/>
    <circle cx="${gx}" cy="${gy}" r="${gr}" fill="none" stroke="${R.gerencia ? RED : O}" stroke-width="22" stroke-linecap="round" stroke-dasharray="${(arc * frac).toFixed(1)} 999" transform="rotate(135 ${gx} ${gy})"/>
    ${T(gx, gy + 6, brx === null ? '—' : f1(brx), 92, { fam: HF, w: 400, fill: '#fff', anchor: 'middle' })}${T(gx, gy + 54, '°BRIX', 24, { fill: '#ffd7c2', anchor: 'middle', ls: 4 })}`);
  y = HH;
  parts.push(`<rect x="0" y="${y}" width="${W}" height="12" fill="${O}"/>`); y += 12;

  /* 2 · Aviso de Calidad (Brix 16 o más) */
  if (R.gerencia) {
    const d = r.decision, ok = d?.decision === 'aprobado';
    parts.push(`<rect x="0" y="${y}" width="${W}" height="110" fill="${d ? (ok ? '#1f9d55' : '#b3121c') : '#b3121c'}"/>${T(W / 2, y + 70, d ? `${ok ? '✔ APROBADO' : '✘ RECHAZADO'} POR CALIDAD${d.autoriza ? ' · ' + x(d.autoriza).toUpperCase() : ''}` : `BRIX ${f1(brx)}° · DECIDE CALIDAD`, 40, { fam: HF, w: 400, fill: '#fff', anchor: 'middle', ls: 2 })}`);
    y += 110;
  }

  /* 3 · Lo esencial en 3 números grandes */
  y += 44;
  const oscuro = cgNum(r.oscuro), kpi = [
    ['CALIBRE PRINCIPAL', R.top ? `${R.top[1]}` : '—', R.top ? `mm · ${f1(R.top[2])}% de la fruta` : '', O],
    ['COLOR OSCURO', oscuro === null ? '—' : `${f1(oscuro)}%`, cgNum(r.rojo) !== null ? `rojo ${f1(cgNum(r.rojo))}%` : '', '#3a0610'],
    ['DEFECTOS', R.defs.length ? `${f1(R.totalDef)}%` : '—', R.conDef[0] ? `mayor: ${R.conDef[0][1].toLowerCase()}` : '', RED]];
  const kw = (W - 2 * P - 2 * 20) / 3;
  kpi.forEach(([l, v, s, c], i) => {
    const kx = P + i * (kw + 20);
    parts.push(`<rect x="${kx}" y="${y}" width="${kw}" height="230" rx="28" fill="${INK}"/><rect x="${kx}" y="${y}" width="${kw}" height="10" rx="5" fill="${c === '#3a0610' ? '#7a1426' : c}"/>
      ${T(kx + 28, y + 62, l, 20, { fill: '#9a9a9a', ls: 3 })}${T(kx + 26, y + 158, v, String(v).length > 6 ? 66 : 84, { fam: HF, w: 400, fill: c === '#3a0610' ? '#ff6b81' : c })}${T(kx + 28, y + 202, x(s), 22, { fill: '#d0d0d0', w: 600 })}`);
  });
  y += 230 + 44;

  const head = (title, sub = '') => `<rect x="${P}" y="${y}" width="12" height="44" rx="3" fill="${O}"/>${T(P + 28, y + 40, title, 50, { fam: HF, w: 400 })}${sub ? T(W - P, y + 38, sub, 24, { fill: '#8a8a8a', w: 700, anchor: 'end' }) : ''}`;

  /* 4 · Calibres */
  if (R.cal.length) {
    parts.push(head('CALIBRES', 'porcentaje por rango, en mm')); y += 80;
    const n = R.cal.length, cw = (W - 2 * P) / n, base = y + 330, max = Math.max(...R.cal.map((c) => c[2]), 1);
    parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="400" rx="30" fill="#fff"/>`);
    R.cal.forEach(([k, l, v], i) => {
      const cx = P + cw * i + cw / 2, hot = R.top && k === R.top[0], bh = Math.max(6, v / max * 230), bw = cw * .62;
      parts.push(`${hot ? `<rect x="${cx - bw / 2 - 10}" y="${base - bh - 10}" width="${bw + 20}" height="${bh + 10}" rx="18" fill="${O}" opacity=".18"/>` : ''}
        <rect x="${cx - bw / 2}" y="${base - bh}" width="${bw}" height="${bh}" rx="14" fill="${hot ? 'url(#og)' : v ? '#262626' : '#e3e3e3'}"/>
        ${T(cx, base - bh - 18, `${f1(v)}%`, hot ? 46 : 32, { fam: HF, w: 400, fill: hot ? O : v ? INK : '#bdbdbd', anchor: 'middle' })}
        ${T(cx, base + 44, l, 22, { fill: hot ? O : '#666', anchor: 'middle' })}`);
    });
    y += 400 + 44;
  }

  /* 5 · Defectos: los 3 mayores en grande + resto */
  if (R.defs.length) {
    parts.push(head('DEFECTOS', `total ${f1(R.totalDef)}%`)); y += 80;
    const top = R.conDef.slice(0, 3), rest = R.conDef.slice(3);
    if (top.length) {
      const tw = (W - 2 * P - 20 * (top.length - 1)) / top.length;
      top.forEach(([, l, v], i) => {
        const tx = P + i * (tw + 20);
        parts.push(`<rect x="${tx}" y="${y}" width="${tw}" height="200" rx="28" fill="${i === 0 ? 'url(#rg)' : '#fff'}"/>${i ? `<rect x="${tx}" y="${y}" width="${tw}" height="200" rx="28" fill="none" stroke="#f3c2c9" stroke-width="3"/>` : ''}
          ${T(tx + 28, y + 128, `${f1(v)}%`, 92, { fam: HF, w: 400, fill: i === 0 ? '#fff' : RED })}${T(tx + 30, y + 172, x(l).toUpperCase(), 22, { fill: i === 0 ? '#ffe3e7' : '#9b1b2b', ls: 2 })}`);
      });
      y += 200 + 20;
    }
    if (rest.length) {
      const h = 40 + rest.length * 64, max = Math.max(...R.conDef.map((d) => d[2]), 1);
      parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="${h}" rx="28" fill="#fff"/>`);
      rest.forEach(([, l, v], i) => {
        const yy = y + 58 + i * 64;
        parts.push(`${T(P + 32, yy + 9, x(l), 28, { w: 700, fill: '#222' })}<rect x="${P + 330}" y="${yy - 7}" width="${W - 2 * P - 330 - 170}" height="14" rx="7" fill="#f0f0f0"/><rect x="${P + 330}" y="${yy - 7}" width="${((W - 2 * P - 500) * v / max).toFixed(0)}" height="14" rx="7" fill="#262626"/>${T(W - P - 32, yy + 14, `${f1(v)}%`, 40, { fam: HF, w: 400, anchor: 'end' })}`);
      });
      y += h + 20;
    }
    const zeros = R.sinDef.map(([, l]) => l);
    if (zeros.length) {
      const rows = []; let line = [], lw = 0;
      for (const c of zeros) { const w = c.length * 13 + 46; if (lw + w > W - 2 * P - 64) { rows.push(line); line = []; lw = 0; } line.push([c, w]); lw += w + 10; }
      if (line.length) rows.push(line);
      const h = 80 + rows.length * 56;
      parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="${h}" rx="28" fill="#eaf6ee"/>${T(P + 32, y + 50, '✔  SIN HALLAZGOS', 22, { fill: '#1f7a44', ls: 3 })}`);
      rows.forEach((ln, ri) => { let xx = P + 32; ln.forEach(([c, w]) => { parts.push(`<rect x="${xx}" y="${y + 72 + ri * 56}" width="${w}" height="42" rx="21" fill="#fff"/>${T(xx + w / 2, y + 101 + ri * 56, x(c), 21, { fill: '#1f6b3d', anchor: 'middle' })}`); xx += w + 10; }); });
      y += h;
    }
    y += 44;
  }

  /* 6 · Pedicelo y color en barras de 100 % */
  const stack = (title, items, colors) => {
    const tot = items.reduce((s, [, v]) => s + v, 0) || 1; let sx = P + 32; const bw = W - 2 * P - 64;
    let svg = `<rect x="${P}" y="${y}" width="${W - 2 * P}" height="250" rx="28" fill="#fff"/>${T(P + 32, y + 58, title, 40, { fam: HF, w: 400 })}`;
    svg += `<clipPath id="cl${title}"><rect x="${P + 32}" y="${y + 86}" width="${bw}" height="54" rx="27"/></clipPath><g clip-path="url(#cl${title})">`;
    items.forEach(([, v], i) => { const w = bw * v / tot; svg += `<rect x="${sx}" y="${y + 86}" width="${w}" height="54" fill="${colors[i]}"/>`; sx += w; });
    svg += '</g>';
    const lw = bw / items.length;
    items.forEach(([l, v], i) => { const lx = P + 32 + i * lw; svg += `<circle cx="${lx + 12}" cy="${y + 186}" r="11" fill="${colors[i]}"/>${T(lx + 32, y + 194, x(l), 22, { w: 700, fill: '#444' })}${T(lx + 32, y + 230, `${f1(v)}%`, 34, { fam: HF, w: 400 })}`; });
    return svg;
  };
  const ped = REC_PED.map(([k, l]) => [l.replace('Pedicelo ', 'P. '), cgNum(r[k])]).filter(([, v]) => v !== null);
  if (ped.length) { parts.push(stack('PEDICELO', ped, ['#262626', '#8d8d8d', O, '#c9c9c9'])); y += 250 + 24; }
  const col = REC_COLOR.map(([k, l]) => [l, cgNum(r[k])]).filter(([, v]) => v !== null);
  if (col.length) { parts.push(stack('COLOR', col, [RED, '#3a0610'])); y += 250 + 24; }

  if (r.obs) {
    const words = String(r.obs).split(/\s+/), lines = []; let ln = '';
    for (const w of words) { if ((ln + ' ' + w).length > 58) { lines.push(ln); ln = w; } else ln = ln ? ln + ' ' + w : w; } if (ln) lines.push(ln);
    const h = 96 + lines.length * 40;
    parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="${h}" rx="28" fill="#fff7f1" stroke="#f9d2bb" stroke-width="2"/>${T(P + 32, y + 56, 'OBSERVACIÓN', 22, { fill: '#c05a1c', ls: 3 })}${lines.map((l, i) => T(P + 32, y + 100 + i * 40, x(l), 28, { w: 600, fill: '#333' })).join('')}`);
    y += h + 24;
  }
  y += 20;
  parts.push(`<rect x="0" y="${y}" width="${W}" height="110" fill="${INK}"/><rect x="0" y="${y}" width="${W}" height="6" fill="${O}"/>${T(P, y + 66, `Registró: ${x(String(r.by || '—').replace(/\s*✍$/, ''))}`, 24, { fill: '#bdbdbd', w: 600 })}${T(W - P, y + 66, 'ACC GLOBAL FOOD · CALIDAD', 24, { fill: O, anchor: 'end', ls: 2 })}`);
  const H = y + 110;
  return { w: W, h: H, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${font ? `<style>@font-face{font-family:AntonCard;src:url(${font}) format('woff')}</style>` : ''}<defs>
    <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".35" stop-color="#000" stop-opacity=".05"/><stop offset=".62" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity=".92"/></linearGradient>
    <linearGradient id="topfrost" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfefff" stop-opacity=".28"/><stop offset="1" stop-color="#cfefff" stop-opacity="0"/></linearGradient>
    <linearGradient id="ice" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0e2433"/><stop offset=".6" stop-color="#141618"/><stop offset="1" stop-color="#2a1208"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="${O}" stop-opacity=".8"/><stop offset="1" stop-color="${O}" stop-opacity="0"/></radialGradient>
    <linearGradient id="og" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f06a76"/><stop offset="1" stop-color="${O}"/></linearGradient>
    <linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff3b55"/><stop offset="1" stop-color="#a50f23"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="#f2efea"/>${parts.join('')}</svg>` };
}

/** Estado del día: procesos con encabezado vigente y eventos vivos (sin reemplazados ni anulados). */
export function cgState(events) {
  const dead = new Set(events.map((e) => e.reemplaza).filter(Boolean));
  const live = events.filter((e) => !dead.has(e.id) && e.kind !== 'anulacion' && e.proceso !== REC_PROC).sort((a, b) => String(a.at).localeCompare(String(b.at)));
  const procs = new Map();
  const get = (k) => { if (!procs.has(k)) procs.set(k, { proceso: k, head: {}, mp: [], tinas: [], refuerzos: [], pt: [], pesos: [], carozos: [], despal: [], desc: [], ultimo: '' }); return procs.get(k); };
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
    else if (e.kind === 'carozo') p.carozos.push(row);
    else if (e.kind === 'despal') p.despal.push(row);
    else if (e.kind === 'desc') p.desc.push(row);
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
  let events = [], sel = '', tab = 'tinas', mode = 'flujo', recSel = '', lastPull = 0, busy = false, err = '';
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
        try { await api.push(e.id, wire); delete e._local; delete e._err; await lput([e]); }
        catch (x) {
          const msg = String(x.message || x).slice(0, 160);
          // Un registro con problema ya no frena a los demás: se sigue con el resto y Calidad queda avisada.
          if (e._err !== msg && api.logError) void api.logError({ modulo: 'Cereza congelada · sin subir', mensaje: `No se pudo subir un registro (${e.kind}) de ${e.by || 'usuario'}: ${msg}`, detalle: JSON.stringify(wire).slice(0, 2000), lote: String(e.proceso || '') });
          e._err = msg; await lput([e]);
          if (!navigator.onLine) break;
        }
      }
    } finally { syncing = false; render(); }
  }
  async function push(kind, proceso, data, extra = {}) {
    if (!W()) throw new Error('Tu perfil es de solo lectura.');
    if (api.ensureFirma) await api.ensureFirma();
    const tk = api.firma?.() || '';
    const ev = { id: newId(), at: new Date().toISOString(), by: api.firmante?.() || who(), owner: api.user()?.uid, kind, proceso: procKey(proceso), data, ...extra, ...(tk ? { _firma: tk } : {}), _local: true };
    await lput([ev]); events.push(ev); lastPushed = ev; void syncOut(); return ev;
  }

  host.innerHTML = `<div class="nx cg cg-flow">
    <div class="pp-head"><div class="pp-title"><p class="pp-crumb">Procesos</p><h1>Cereza congelada <span class="nx-live" id="cgLive"><i></i>En vivo</span></h1>
      <p class="pp-sub">Un registro por día: <b>1 Recepción</b> → <b>2 Tinas</b> → <b>3 Producto terminado</b>. Lo que guardas se ve al instante en todos los equipos.</p></div></div>
    <section class="cg3dw" id="cg3d" aria-label="Mapa de la línea de cereza congelada" hidden></section>
    <div id="cgBody"></div>
    <div class="cg-toast" id="cgToast" role="status" aria-live="polite" hidden></div>
    <input type="file" accept="image/*" capture="environment" id="cgCam" data-photo-ui-attached="1" hidden><input type="file" accept="image/*" id="cgGal" data-photo-ui-attached="1" hidden><input type="file" accept="image/*,application/pdf" id="cgRead" data-photo-ui-attached="1" hidden>
    <input type="file" accept="image/*" id="cgEv" hidden>
    <dialog class="nx-dialog" id="cgDialog"><form method="dialog" id="cgForm"></form></dialog>
  </div>`;
  const dlg = () => q('#cgDialog'), form = () => q('#cgForm');
  for (const id of ['#cgCam', '#cgGal', '#cgRead']) q(id).onchange = (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void fotoElegida(f); };
  // Foto de evidencia de un registro ya guardado: campo dedicado y guardado directo (igual que Nuez sin cáscara).
  let evFor = null;
  q('#cgEv').onchange = (e) => {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file || !evFor) return;
    const id = evFor, url = URL.createObjectURL(file);
    openDialog(`<h3>Adjuntar foto al registro</h3><div class="cg-imgprev"><img src="${url}" alt="Foto a adjuntar"></div><p class="nx-muted">El registro no cambia: solo queda la foto como evidencia.</p>`, async () => {
      if (!api.evidence) throw new Error('Esta versión no puede guardar fotos de evidencia.');
      if (!navigator.onLine) throw new Error('Sin internet: la foto no se puede subir ahora. Inténtalo cuando vuelva la señal.');
      const meta = await api.evidence(id, { id: newId(), name: file.name || `foto_${Date.now()}.jpg`, type: file.type || 'image/jpeg', blob: file });
      if (meta?.uploadPending) throw new Error('La foto no se pudo subir. ' + (meta.uploadError || 'Inténtalo de nuevo.'));
      URL.revokeObjectURL(url); lastSaved = { kind: 'foto', label: 'Foto adjunta al registro' };
    }, 'Adjuntar foto');
  };

  function openDialog(html, onSave, okText = 'Guardar') {
    form().innerHTML = html + `<div class="nx-dfoot"><span class="nx-err" id="cgErr"></span><button value="cancel" class="nx-btn" formnovalidate>Cancelar</button><button value="ok" class="nx-btn nx-primary" id="cgOk">${okText}</button></div>`;
    form().onsubmit = async (ev) => {
      if (ev.submitter?.value !== 'ok') return;
      ev.preventDefault(); const b = q('#cgOk'); b.disabled = true;
      try { await onSave(new FormData(form())); dlg().close(); afterSave(); render(); } catch (e) { q('#cgErr').textContent = e.message || String(e); } finally { b.disabled = false; }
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
    const a = edit || {}; let oxFile = null, oxThumb = a.oxFoto || null;
    openDialog(`<h3>${edit ? 'Corregir análisis' : 'Análisis producto terminado'}</h3>${vozBox()}<p class="nx-muted">Muestra de 13,2 kg. Los % se escriben como número (ej. 2 = 2%).</p>
      <div class="nx-dgrid">${inp('hora', 'Hora', a.hora || nowHM(), 'type="time" required')}${num('linea', 'Línea', a.linea ?? 1)}${num('brix', 'Brix', a.brix, '°')}${num('tcaja', 'T° caja', a.tcaja, '°C')}</div>
      <div class="nx-dgrid">${CG_PT.map(([k, l, , lim, tipo, u]) => num(k, l, a[k], (u === 'un' ? 'unid.' : '%') + (tipo ? ` · ${tipo === 'max' ? 'máx' : 'mín'} ${lim}` : ''))).join('')}</div>
      <div class="cg-ox"><span class="cg-ox-t">Oxidación de la fruta</span>
        <div class="cg-ox-tg" role="group" aria-label="Oxidación de la fruta">
          <button type="button" class="cg-ox-b ${a.oxidacion === 'si' ? '' : 'on'}" data-ox="no">No tiene</button>
          <button type="button" class="cg-ox-b mal ${a.oxidacion === 'si' ? 'on' : ''}" data-ox="si">Tiene oxidación</button>
        </div>
        <input type="hidden" name="oxidacion" value="${a.oxidacion === 'si' ? 'si' : 'no'}">
        <div class="cg-ox-foto"><button type="button" class="nx-btn" id="cgOxBtn">📷 Foto de respaldo (con o sin oxidación)</button><small class="nx-muted" id="cgOxName">${a.oxFoto ? 'Foto adjunta ✓' : ''}</small></div>
      </div>
      <input type="file" accept="image/*" capture="environment" id="cgOxFile" hidden>
      <details class="cg-more" ${a.carozoRem || a.pediceloRem ? 'open' : ''}><summary>Remuestreo <small>(si se volvió a muestrear)</small></summary><div class="nx-dgrid">${num('carozoRem', 'Carozo · remuestreo', a.carozoRem, 'unid. · máx 3')}${num('pediceloRem', 'Pedicelo · remuestreo', a.pediceloRem, 'unid. · máx 5')}</div></details>
      <div class="cg-ox"><span class="cg-ox-t">Reproceso (si quedó fuera de norma)</span>
        <div class="cg-ox-tg" role="group" aria-label="Reproceso">
          <button type="button" class="cg-ox-b ${a.reproceso === 'si' ? '' : 'on'}" data-rep="no">No se reprocesó</button>
          <button type="button" class="cg-ox-b mal ${a.reproceso === 'si' ? 'on' : ''}" data-rep="si">Se reprocesó</button>
        </div>
        <input type="hidden" name="reproceso" value="${a.reproceso === 'si' ? 'si' : 'no'}">
        <div class="cg-rep-cant" ${a.reproceso === 'si' ? '' : 'hidden'} style="margin-top:8px">${num('reprocesoKg', 'Cantidad reprocesada', a.reprocesoKg, 'kg')}</div>
      </div>
      <p class="nx-muted">Calibre &lt; 20 mm se calcula solo (100 − calibre &gt; 20).</p>
      <label class="nx-f"><span>Observación (va al final del informe)</span><textarea name="obs" rows="2" maxlength="600">${esc(a.obs || '')}</textarea></label>${motivoField(edit)}`, async (fd) => {
      const d = pick(fd, ['hora', 'linea', 'brix', 'tcaja', ...CG_PT.map(([k]) => k), 'carozoRem', 'pediceloRem', 'oxidacion', 'oxFoto', 'reproceso', 'reprocesoKg', 'obs']);
      for (const [k, v] of Object.entries(d)) if (k !== 'hora' && k !== 'oxidacion' && k !== 'reproceso' && k !== 'obs' && cgNum(v) === null) throw new Error(`Valor no numérico en ${k}.`);
      if (oxThumb) d.oxFoto = oxThumb;
      const ev = await push('pt', p.proceso, { ...d, fecha: p.head.fecha }, needMotivo(fd, edit));
      if (oxFile && api.evidence && navigator.onLine) { try { await api.evidence(ev.id, { id: newId(), name: `oxidacion_${hhmm(d.hora || '')}.jpg`, type: oxFile.type || 'image/jpeg', blob: oxFile }); } catch { /* la foto va igual en la imagen; la evidencia completa se puede adjuntar después con 📎 Foto */ } }
    });
    const setOx = (v) => { const h = q('[name="oxidacion"]'); if (h) h.value = v; const dlg = q('dialog[open]'); dlg && dlg.querySelectorAll('.cg-ox-b[data-ox]').forEach((b) => b.classList.toggle('on', b.dataset.ox === v)); };
    (q('dialog[open]') || document).querySelectorAll('.cg-ox-b[data-ox]').forEach((b) => b.onclick = () => setOx(b.dataset.ox));
    const setRep = (v) => { const h = q('[name="reproceso"]'); if (h) h.value = v; const dlg = q('dialog[open]'); dlg && dlg.querySelectorAll('.cg-ox-b[data-rep]').forEach((b) => b.classList.toggle('on', b.dataset.rep === v)); const c = q('.cg-rep-cant'); if (c) c.hidden = v !== 'si'; };
    (q('dialog[open]') || document).querySelectorAll('.cg-ox-b[data-rep]').forEach((b) => b.onclick = () => setRep(b.dataset.rep));
    q('#cgOxBtn') && (q('#cgOxBtn').onclick = () => q('#cgOxFile').click());
    q('#cgOxFile') && (q('#cgOxFile').onchange = async (e) => { oxFile = e.target.files?.[0] || null; const nm = q('#cgOxName'); if (nm) nm.textContent = oxFile ? 'Preparando la foto…' : ''; if (oxFile) { try { oxThumb = await fileToDataUrl(oxFile, 560); if (nm) nm.textContent = 'Foto lista ✓'; } catch { oxThumb = null; if (nm) nm.textContent = 'No se pudo leer la foto.'; } } });
    bindVoz();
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
    openDialog(`<h3>${edit ? 'Corregir medición' : 'Medición de tina'}</h3>${vozBox()}
      <div class="nx-dgrid">${inp('hora', 'Hora', a.hora || nowHM(), 'type="time" required')}<label class="nx-f"><span>N° de tina</span><select name="tina" id="cgTinaSel">${Object.keys(CG_TINAS).map((n) => `<option value="${n}" ${String(n) === String(t0) ? 'selected' : ''}>Tina ${n} · ${CG_TINAS[n].quim === 'peracetico' ? 'Peracético' : 'Ascórbico'}</option>`).join('')}</select></label></div>
      <div class="nx-dgrid" id="cgTinaFields"></div><p class="nx-muted" id="cgTinaHint"></p>${motivoField(edit)}`, async (fd) => {
      const n = Number(fd.get('tina')); const d = { ...pick(fd, ['hora', 'peracetico', 'ph', 'gotas', 'brix']), tina: n, fecha: p.head.fecha };
      if (!['peracetico', 'ph', 'gotas', 'brix'].some((k) => d[k] !== undefined)) throw new Error('Anota al menos una medición.');
      await push('tina', p.proceso, d, needMotivo(fd, edit));
    });
    const fields = () => {
      const n = Number(q('#cgTinaSel').value), t = cgTinasDe(p.head?.fecha)[n];
      q('#cgTinaFields').innerHTML = (t.quim === 'peracetico' ? num('peracetico', 'Ácido peracético', a.peracetico, `ppm · ${t.ppm[0]}–${t.ppm[1]}`) : t.quim === 'ascorbico' ? num('gotas', 'Ácido ascórbico', a.gotas, t.gotas ? `gotas HI3850C-0 · ${t.gotas[0]}–${t.gotas[1]}` : `gotas HI3850C-0 · ≈${CG_GOTAS_OK}`) : '<p class="nx-muted">Esta tina no lleva químico.</p>') + (t.ph ? num('ph', 'pH', a.ph, `${fmt(t.ph[0])}–${fmt(t.ph[1])}`) : t.quim === 'ninguno' ? num('ph', 'pH (opcional)', a.ph, '') : '') + (t.brix ? num('brix', 'Brix', a.brix, `${fmt(t.brix[0])}–${fmt(t.brix[1])}`) : '');
      q('#cgTinaHint').textContent = 'Rango cargado por Calidad en la app. Si queda fuera, se marca en rojo al guardar.';
    };
    q('#cgTinaSel').onchange = fields; fields(); bindVoz();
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
    openDialog(`<h3>Decisión de Calidad</h3><p class="nx-muted">Brix sobre la especificación (&lt; 16°). Registra lo que decidió Calidad.</p>
      <div class="cg-dec"><label><input type="radio" name="decision" value="aprobado" required> <b>Aprobado</b> · se procesa</label><label><input type="radio" name="decision" value="rechazado"> <b>Rechazado</b> · se devuelve o separa</label></div>
      <div class="nx-dgrid"><label class="nx-f"><span>Quién autorizó (Calidad)</span><input name="autoriza" list="cgAprobadores" required autocomplete="off"><datalist id="cgAprobadores"><option value="Geraldine Zamorano"></option><option value="Cristina Parraguez"></option></datalist></label>${inp('hora', 'Hora', nowHM(), 'type="time" required')}</div>${inp('motivo', 'Comentario', '', 'maxlength="300"')}`, async (fd) => {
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


  /* Panel de dictado dentro de los formularios */
  const vozBox = () => `<div class="cg-voz"><div class="cg-voz-h"><button type="button" class="cg-mic" id="cgMic"><span>🎤</span><b>Dictar</b></button><p>Toca y habla seguido, rápido, como le dictas a alguien: <i>«pedicelo 4, carozo 3, podrida 2, fuera de color 5»</i>. Las casillas se llenan mientras hablas.</p></div>
    <textarea id="cgVozTxt" rows="2" placeholder="Aquí aparece lo dictado. También puedes escribir o usar el micrófono del teclado."></textarea><div class="cg-voz-f"><span id="cgVozSt" class="nx-muted"></span><button type="button" class="nx-btn" id="cgVozGo">Ordenar de nuevo</button></div></div>`;
  function bindVoz() {
    const f = form(), mic = q('#cgMic'), txt = q('#cgVozTxt'), st = q('#cgVozSt');
    if (!mic) return;
    const campos = [...f.querySelectorAll('input[name]:not([type=hidden]):not([type=radio]):not([type=checkbox]),select[name],textarea[name]')].filter((el) => el.name !== 'motivo' && el.id !== 'cgVozTxt').map((el) => [el.name, (el.closest('label')?.querySelector('span')?.childNodes[0]?.textContent || el.name).replace(/\s+/g, ' ').trim(), el.tagName === 'TEXTAREA' ? 'textarea' : (el.inputMode === 'decimal' || el.type === 'number') ? 'number' : el.type]);
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    let rec = null, base = '', escuchar = false, filled = new Set();
    const put = (vals) => {
      for (const [k, v] of Object.entries(vals)) {
        const el = f.elements[k]; if (!el || el.type === 'file') continue;
        const nv = el.type === 'time' ? hhmm(v) : v; if (el.value === nv) continue;
        el.value = nv; el.classList.add('cg-vozok'); const det = el.closest('details'); if (det) det.open = true; filled.add(k);
        el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
      }
      st.textContent = filled.size ? `✔ ${filled.size} casilla(s) llenadas` : '';
    };
    // Lectura instantánea (sin esperar): se llena a medida que hablas
    const rapido = () => put(cgVozLocal(txt.value, campos));
    // Después, la IA completa solo lo que faltó (en segundo plano)
    let iaTimer = null;
    const completar = () => {
      clearTimeout(iaTimer);
      iaTimer = setTimeout(async () => {
        const t = txt.value.trim(); if (!t) return;
        const nums = (t.match(/\d+(?:[.,]\d+)?/g) || []).length; if (nums <= filled.size) return;
        st.textContent = `✔ ${filled.size} casilla(s) · completando con IA…`;
        try { const vals = await cgVoz(t, campos, { getApp: api.getApp }); put(Object.fromEntries(Object.entries(vals).filter(([k]) => !filled.has(k) && !f.elements[k]?.value))); } catch { /* queda lo rápido */ }
        st.textContent = `✔ ${filled.size} casilla(s) llenadas. Revisa las verdes y guarda.`;
      }, 600);
    };
    txt.addEventListener('input', () => { rapido(); completar(); });
    if (!SR) { mic.disabled = true; mic.title = 'Este navegador no permite dictar; usa el micrófono del teclado'; st.textContent = 'Dictado directo no disponible aquí: usa el micrófono del teclado en el cuadro.'; }
    const start = () => {
      rec = new SR(); rec.lang = 'es-CL'; rec.continuous = true; rec.interimResults = true; base = txt.value ? txt.value + ' ' : '';
      rec.onresult = (e) => { let fin = '', tmp = ''; for (let i = 0; i < e.results.length; i++) (e.results[i].isFinal ? (fin += e.results[i][0].transcript + ' ') : (tmp += e.results[i][0].transcript)); txt.value = vozRangos((base + fin + tmp).trim(), campos); rapido(); };
      rec.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { escuchar = false; st.textContent = 'El micrófono está bloqueado en este equipo.'; } };
      rec.onend = () => { rec = null; if (escuchar) { try { start(); } catch { escuchar = false; } return; } mic.classList.remove('on'); mic.querySelector('b').textContent = 'Dictar'; completar(); };
      rec.start();
    };
    mic.onclick = () => {
      if (escuchar) { escuchar = false; rec?.stop(); return; }
      escuchar = true; mic.classList.add('on'); mic.querySelector('b').textContent = 'Escuchando… toca para parar'; st.textContent = 'Habla seguido; se va llenando solo.';
      try { start(); } catch { escuchar = false; }
    };
    dlg().addEventListener('close', () => { escuchar = false; rec?.stop(); }, { once: true });
    const go = () => { rapido(); completar(); };
    q('#cgVozGo').onclick = go;
  }
  /* ── Recepciones de cereza ── */
  const recs = () => recState(events);
  function openRec(edit, pre = null, pday = null) {
    const a = { ...(pre || {}), ...(edit || {}) };
    const grid = (list) => `<div class="nx-dgrid cg-rgrid">${list.map(([k, l]) => num(k, l, a[k], '%')).join('')}</div>`;
    openDialog(`<h3>${edit ? 'Corregir recepción' : 'Nueva recepción de cereza'}</h3>${vozBox()}
      <div class="nx-dgrid">${inp('productor', 'Productor', a.productor, 'required placeholder="ej. El Porvenir"')}${inp('fecha', 'Fecha', a.fecha || pday?.head.fecha || today(), 'type="date" required')}${inp('hora', 'Hora', a.hora || nowHM(), 'type="time"')}${num('brix', '°Brix', a.brix, '°')}</div>
      <details class="cg-more" ${a.camion || a.guia || a.kilos || a.variedad || a.tipo ? 'open' : ''}><summary>Camión, guía, kilos y variedad <small>(opcional)</small></summary><div class="nx-dgrid">${inp('camion', 'N° camión', a.camion)}${inp('guia', 'N° guía', a.guia)}${num('kilos', 'Kilos', a.kilos, 'kg')}${inp('variedad', 'Variedad', a.variedad)}${inp('tipo', 'Tipo', a.tipo, 'placeholder="ej. Precalibre"')}</div></details>
      <p class="nx-sec">Calibres (%) <em class="cg-sum" data-sum="cal"></em></p>${grid(REC_CAL.map(([k, l]) => [k, l + ' mm']))}
      <p class="nx-sec">Pedicelo (%) <em class="cg-sum" data-sum="ped"></em></p>${grid(REC_PED)}
      <p class="nx-sec">Color (%) <em class="cg-sum" data-sum="col"></em></p>${grid(REC_COLOR)}
      <p class="nx-sec">Defectos (%) <small class="nx-muted">deja en blanco lo que no se midió</small></p>${grid(REC_DEF)}
      <label class="nx-f"><span>Observación</span><textarea name="obs" rows="2" maxlength="600">${esc(a.obs || '')}</textarea></label>${motivoField(edit)}`, async (fd) => {
      const d = pick(fd, REC_KEYS);
      if (!d.productor) throw new Error('Falta el productor.');
      await push('recepcion', REC_PROC, d, needMotivo(fd, edit));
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
    f.addEventListener('input', sums); sums(); bindVoz();
  }
  function recHtml() {
    const list = recs(), w = W();
    if (!list.length) return `<section class="nx-card cg-rempty"><span>🍒</span><h3>Aún no hay recepciones</h3><p>Toca <b>＋ Nueva recepción</b> y anota calibres, pedicelo, color y defectos. Después la descargas como imagen para WhatsApp.</p>${w ? '<button type="button" class="nx-btn nx-primary" id="cgRecAdd">＋ Nueva recepción</button>' : ''}</section>`;
    const r = list.find((x) => x.id === recSel) || list[0]; recSel = r.id;
    const R = recResumen(r);
    const byDay = list.reduce((m, x) => ((m[x.fecha || '—'] ||= []).push(x), m), {});
    const side = Object.entries(byDay).slice(0, 30).map(([d, xs]) => `<div class="nx-plh">${esc(dmy(d))} <span>${xs.length}</span></div>${xs.map((x) => { const S = recResumen(x); return `<button type="button" class="nx-proc ${x.id === r.id ? 'on' : ''}" data-rec="${esc(x.id)}"><b>${esc(x.productor || '—')}</b><span>${esc(hhmm(x.hora) || '')}${x.camion ? ' · Camión ' + esc(x.camion) : ''}${S.brix !== null ? ' · ' + fmt(S.brix) + '°Bx' : ''}</span><em class="${S.gerencia && !x.decision ? 'bad' : ''}">${S.top ? 'Cal. ' + esc(S.top[1]) : ''}${S.conDef[0] ? ' · ' + esc(S.conDef[0][1]) + ' ' + fmt(S.conDef[0][2]) + '%' : ''}</em></button>`; }).join('')}`).join('');
    const max = Math.max(...R.cal.map((c) => c[2]), 1), dmax = Math.max(...R.conDef.map((d) => d[2]), 1);
    const ger = R.gerencia ? `<div class="cg-ger">${r.decision ? `<b>${r.decision.decision === 'aprobado' ? '✔ Aprobado' : '✘ Rechazado'} por Calidad</b><span>${esc(r.decision.autoriza || '')}${r.decision.motivo ? ' · ' + esc(r.decision.motivo) : ''}</span>` : `<b>Brix ${fmt(R.brix)}° (16° o más): decide Calidad</b>${w ? `<button type="button" class="nx-btn" data-recger="${esc(r.id)}">Registrar decisión</button>` : ''}`}</div>` : '';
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
  function recImagen(r) { if (r) imagenDialog(`Recepcion cereza ${String(r.productor || '').replace(/[^\wáéíóúñÁÉÍÓÚÑ .-]/g, '')} ${dmy(r.fecha)}`, (o) => recCardSvg(r, o)); }
  function imagenDialog(base, buildSvg) {
    openDialog(`<h3>Imagen para WhatsApp</h3><p class="nx-muted">Lleva de portada la foto de cereza congelada de la planta. Si quieres, cámbiala por una foto de este lote.</p>
      <div class="cg-imgopts"><label class="nx-btn">📷 Usar foto de este lote<input type="file" accept="image/*" id="cgRecFoto" data-photo-ui-attached="1" hidden></label><span id="cgRecFotoN" class="nx-muted"></span></div>
      <div class="cg-imgprev" id="cgRecPrev"><i>Armando la tarjeta…</i></div>`, async () => {
      if (!png) throw new Error('Espera a que termine de armarse.');
      const name = `${base}.png`;
      const file = new File([png], name, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
      if (api.download) api.download(png, name); else { const a = document.createElement('a'); a.href = URL.createObjectURL(png); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    }, navigator.canShare ? 'Compartir / descargar' : 'Descargar imagen');
    let png = null, foto = null, logo = null, fotoBase = null;
    const build = async () => {
      png = null; const prev = q('#cgRecPrev'); prev.innerHTML = '<i>Armando la tarjeta…</i>';
      logo ??= await logoDataUrl();
      const font = await fontDataUrl();
      if (!foto && !fotoBase) { try { const bl = await (await fetch('assets/congelado/cereza-congelada.jpg')).blob(); fotoBase = await new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(bl); }); } catch { fotoBase = null; } }
      const { svg, w, h } = buildSvg({ foto: foto || fotoBase, logo, font });
      const img = new Image();
      await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('No se pudo dibujar la tarjeta.')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0);
      png = await new Promise((ok) => c.toBlob(ok, 'image/png'));
      prev.innerHTML = ''; const im = new Image(); im.src = URL.createObjectURL(png); im.alt = 'Vista previa de la tarjeta'; prev.appendChild(im);
    };
    q('#cgRecFoto').onchange = async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { foto = await fileToDataUrl(f); q('#cgRecFotoN').textContent = '✔ Foto agregada'; await build(); } catch (er) { alert(er.message); } };
    build().catch((e) => { q('#cgRecPrev').innerHTML = `<b class="bad">${esc(e.message)}</b>`; });
  }

  /** Resumen de hoy para la portada. */
  function summary() {
    const hoy = today(), p = cgState(events).find((x) => x.head.fecha === hoy);
    if (!p) return { hay: false, pendientes: pendingOwn().length };
    const est = Object.entries(estadosTinas(p)), rech = est.filter(([, e]) => e.estado === 'bad').map(([n]) => n);
    return { hay: true, cliente: p.head.cliente, pt: p.pt.length, ptFuera: p.pt.filter((a) => cgPtEval(a).length).length, tinasMedidas: est.length, tinasRech: rech, pendientes: pendingOwn().length };
  }

  /* ── Foto de la planilla → revisar → guardar ── */
  async function fromPhoto(file, kind, pday = null) {
    openDialog(`<h3>Leyendo la foto…</h3><p class="nx-muted" id="cgOcrStatus">Preparando la imagen…</p><div class="cg-spin"></div>`, async () => { throw new Error('Espera a que termine la lectura.'); }, 'Esperar');
    let out;
    try { out = await cgOcr(file, kind === '078' ? CG_OCR_078 : CG_OCR_079, { getApp: api.getApp, onStatus: (t) => { const s = q('#cgOcrStatus'); if (s) s.textContent = t; } }); }
    catch (e) { const s = q('#cgOcrStatus'); if (s) { s.textContent = e.message; s.classList.add('bad'); } return; }
    return kind === '078' ? review078(out, pday) : review079(out, pday);
  }
  const cellIn = (name, v, w = 64) => `<input name="${name}" value="${esc(v ?? '')}" style="width:${w}px" inputmode="decimal" autocomplete="off">`;
  function review078(out, pday = null) {
    const e = out.encabezado || {}, rows = (out.analisis || []).map(cgOcrPtRow).filter((r) => Object.keys(r).length > 1), procs = cgState(events);
    const fecha = /^\d{4}-\d{2}-\d{2}$/.test(e.diaProceso || '') ? e.diaProceso : today();
    const match = pday ? (procs.find((p) => p.proceso === pday.proceso) || pday) : procs.find((p) => p.head.fecha === fecha && (!e.cliente || String(p.head.cliente || '').toLowerCase().slice(0, 6) === String(e.cliente).toLowerCase().slice(0, 6)));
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
  function review079(out, pday = null) {
    const rows = (out.mediciones || []).filter((m) => m && (m.tina || m.ph || m.peracetico || m.ascorbico)), refs = (out.refuerzos || []).filter((r) => r && r.cantidad), procs = cgState(events);
    const f0 = rows.find((m) => /^\d{4}-/.test(m.fecha || ''))?.fecha;
    const def = (pday && procs.find((p) => p.proceso === pday.proceso)) || procs.find((p) => p.head.fecha === f0) || procs.find((p) => p.proceso === sel) || procs[0];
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
      const ev = cgTinaEval(m), t = cgTinasDe(m.fecha)[n];
      const val = [t.quim === 'peracetico' ? (cgNum(m.peracetico) !== null ? `${fmt(cgNum(m.peracetico))} ppm` : '') : t.quim === 'ascorbico' ? (cgNum(m.gotas) !== null ? `${m.gotas} gotas` : '') : '', t.brix && cgNum(m.brix) !== null ? `Brix ${fmt(cgNum(m.brix), 2)}` : ''].filter(Boolean).join(' · ');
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
    if (!document.querySelector('link[href^="assets/congelado/linea3d.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'assets/congelado/linea3d.css?v=20261225-s34'; document.head.appendChild(l); }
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
      box.innerHTML = await (await fetch('assets/congelado/linea3d.html.part?v=20261225-s34')).text();
      for (const src of ['https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js', 'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/environments/RoomEnvironment.js', 'assets/congelado/linea3d.js?v=20261225-s34']) await loadScript(src);
      window.CG3D_MOUNT();
      v3 = true; window.CG3D_LIVE?.(estadosTinas(current()));
    })().catch((e) => {
      console.warn('3D', e); v3loading = false;
      box.innerHTML = `<div class="cg3d-fail"><b>La maqueta 3D no cargó</b><span>${navigator.onLine ? 'Hubo un problema al traerla.' : 'Este equipo está sin internet.'} El resto del proceso funciona igual.</span><button type="button" class="nx-btn">Reintentar</button></div>`;
      box.querySelector('button').onclick = () => update3d(current());
    });
  }
  const current = () => { const procs = cgState(events); return procs.find((x) => x.proceso === sel) || procs[0]; };

  /* ══ Turno de cereza congelada · un solo registro por día: 1 Recepción → 2 Tinas → 3 Producto terminado ══ */
  const STEPS = [['rec', 'Recepción'], ['tinas', 'Tinas'], ['desc', 'Descarozadoras'], ['pt', 'Producto terminado']];
  let step = 'rec', mapOpen = false, limOpen = false, lastSaved = null, lastPushed = null, photoFor = null, photoMode = 'ev';
  const vacio = (fecha) => ({ proceso: procKey(fecha), head: { fecha }, virtual: true, mp: [], tinas: [], refuerzos: [], pt: [], pesos: [], carozos: [], despal: [], desc: [], decisiones: {} });
  /** Días: los de proceso, más hoy y los días que solo tienen recepciones (el registro se crea al primer dato). */
  function dias() {
    const procs = cgState(events), out = [...procs];
    const fechas = new Set([today(), ...recs().map((r) => r.fecha).filter(Boolean)]);
    for (const f of fechas) if (!procs.some((p) => p.head.fecha === f)) out.push(vacio(f));
    return out.sort((a, b) => String(b.head.fecha || '').localeCompare(String(a.head.fecha || '')));
  }
  function dia() { const d = dias(); return d.find((x) => x.proceso === sel) || d.find((x) => x.head.fecha === today()) || d[0]; }
  async function ensureDia(p) { if (p.virtual) { await push('proceso', p.proceso, { fecha: p.head.fecha }); p.virtual = false; } sel = p.proceso; return p; }
  /** Recepciones del día: mismo registro, enlazadas por la fecha. */
  const recsDia = (p) => recs().filter((r) => (r.fecha || '') === p.head.fecha).sort((a, b) => `${a.hora || ''}${a.at}`.localeCompare(`${b.hora || ''}${b.at}`));
  const ptLabel = (k) => ({ brix: 'Brix', carozoRem: 'Carozo (remuestreo)', pediceloRem: 'Pedicelo (remuestreo)' })[k] || CG_PT.find((x) => x[0] === k)?.[1] || k;
  function stepInfo(p) {
    const r = recsDia(p), est = estadosTinas(p), med = Object.keys(est).length, rech = Object.values(est).filter((e) => e.estado === 'bad').length;
    const fuera = p.pt.filter((a) => cgPtEval(a).length).length;
    return {
      rec: `${r.length} registrada${r.length === 1 ? '' : 's'}`,
      tinas: med ? `${med} de ${Object.values(CG_TINAS).filter((t) => t.quim !== 'ninguno').length} medidas${rech ? ` · ${rech} fuera` : ''}` : 'sin medir',
      desc: (p.desc.length + p.despal.length) ? `${p.desc.length} control(es)${descMal(p).length ? ` · ${descMal(p).length} fuera` : ''}` : 'sin controles',
      pt: p.pt.length ? `${p.pt.length} análisis${fuera ? ` · ${fuera} fuera` : ''}` : (p.carozos.length ? `${p.carozos.length} rev. carozo` : 'sin análisis'),
      bad: { tinas: rech > 0, desc: descMal(p).length > 0, pt: fuera > 0 }
    };
  }
  /** Qué toca ahora: una sola frase, sacada de lo ya registrado (no de reglas nuevas). */
  /** Qué toca ahora: una sola tarea con su botón, sacada de lo ya registrado (no de reglas nuevas). */
  function ahora(p) {
    const r = recsDia(p), est = estadosTinas(p);
    const rech = Object.entries(est).filter(([, e]) => e.estado === 'bad').map(([n]) => n);
    const falta = Object.keys(CG_TINAS).filter((n) => !est[n] && CG_TINAS[n].quim !== 'ninguno');
    const ger = r.find((x) => recResumen(x).gerencia && !x.decision);
    if (step === 'rec') {
      if (ger) return { t: `Falta la decisión de Calidad para ${ger.productor || 'una recepción'} (°Brix ${fmt(recResumen(ger).brix)}).`, bad: true, btn: 'Registrar decisión', act: 'ger', id: ger.id };
      return r.length ? { t: r.length === 1 ? 'Hay 1 camión registrado hoy. Si llega otro, regístralo.' : `Hay ${r.length} camiones registrados hoy. Si llega otro, regístralo.`, btn: 'Registrar recepción', act: 'add' } : { t: 'Registra el primer camión del día. Puedes dictarlo.', btn: 'Registrar recepción', act: 'add' };
    }
    if (step === 'desc') {
      const u = ultDesc(p), malo = DESC.find((n) => u[n] && descEval(u[n]).length), falta = DESC.filter((n) => !u[n]);
      if (malo) return { t: `Descarozadora ${malo} quedó fuera: ${descEval(u[malo]).join(', ')}. Vuelve a controlarla.`, bad: true, btn: `Controlar descarozadora ${malo}`, act: 'desc', id: malo };
      if (falta.length) return { t: `Faltan por controlar hoy: descarozadora ${falta.join(', ')}.`, btn: `Controlar descarozadora ${falta[0]}`, act: 'desc', id: falta[0] };
      return { t: 'Las 5 descarozadoras controladas hoy y en norma.', btn: 'Nuevo control', act: 'add' };
    }
    if (step === 'tinas') {
      if (rech.length) { const e = est[rech[0]]; return { t: `Tina ${rech[0]} quedó fuera de rango (${e.texto}). Vuelve a medirla.`, bad: true, btn: `Medir tina ${rech[0]}`, act: 'tina', id: rech[0] }; }
      return falta.length ? { t: `Faltan por medir: tina ${falta.join(', ')}.`, btn: `Medir tina ${falta[0]}`, act: 'tina', id: falta[0] } : { t: 'Las 6 tinas están medidas y en rango.', btn: 'Nueva medición', act: 'add' };
    }
    const last = p.pt.at(-1);
    if (last && cgPtEval(last).length) return { t: `El análisis de las ${hhmm(last.hora)} quedó fuera: ${cgPtEval(last).map(ptLabel).join(', ')}.`, bad: true, btn: 'Registrar análisis', act: 'add' };
    if (!p.carozos.length) return { t: 'Antes del producto terminado, revisa el carozo en las 5 descarozadoras.', btn: 'Revisar carozo', act: 'caro' };
    return { t: p.pt.length ? `Último análisis a las ${hhmm(last.hora)}. Registra el siguiente al sacar la muestra.` : 'Registra el primer análisis de producto terminado.', btn: 'Registrar análisis', act: 'add' };
  }
  const shareBtn = (k, id) => `<button type="button" class="cg-act wa" data-wa="${k}:${esc(id)}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.1.1.6-.1 1.2z"/></svg>WhatsApp + imagen</button>`;
  const editBtns = (k, id) => W() ? `<button type="button" class="cg-act" data-fe="${k}:${esc(id)}">Corregir</button><button type="button" class="cg-act mal" data-fa="${k}:${esc(id)}">Anular</button>` : '';
  const evBtn = (k, id) => W() ? `<button type="button" class="cg-act" data-fev="${k}:${esc(id)}">Foto${evCount(id)}</button>` : '';
  const leerBtn = (k, code) => W() ? `<button type="button" class="cg-leer" data-read="${k}">Leer la planilla ${code} con una foto</button>` : '';
  const evCount = (id) => { const n = api.evidenceCount ? api.evidenceCount(id) : 0; return n ? ` · ${n}` : ''; };
  const IC = {
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    sub: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7"/></svg>',
    mas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  };
  const pct = (n, d) => Math.max(0, Math.min(100, d ? Math.round(100 * n / d) : 0));
  function flowHtml(p) {
    const h = p.head, info = stepInfo(p), d = dias(), now = ahora(p), w = W();
    const est = estadosTinas(p), med = Object.keys(est).length;
    const prog = { rec: recsDia(p).length ? 100 : 0, tinas: pct(med, 6), desc: pct(Object.keys(ultDesc(p)).length, 5), pt: p.pt.length ? Math.min(100, 20 * p.pt.length) : (p.carozos.length ? 10 : 0) };
    const daySel = `<select class="cg-daysel" id="cgDaySel" aria-label="Día de proceso">${d.slice(0, 30).map((x) => `<option value="${esc(x.proceso)}" ${x.proceso === p.proceso ? 'selected' : ''}>${x.head.fecha === today() ? 'Hoy' : esc(dmy(x.head.fecha))}${x.head.cliente ? ' · ' + esc(x.head.cliente) : ''}</option>`).join('')}${w ? '<option value="__nuevo">Otro cliente u otro día…</option>' : ''}</select>`;
    const [dd, mm] = [String(h.fecha || today()).slice(8, 10), ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][Number(String(h.fecha || today()).slice(5, 7)) - 1] || ''];
    const accion = { rec: 'Otra recepción', tinas: 'Otra medición', desc: 'Otro control', pt: 'Otro análisis' }[step];
    const pend = pendingOwn(), perr = pend.find((e) => e._err);
    const aviso = pend.length ? `<section class="cg-pend ${perr ? 'mal' : ''}" role="status"><div><b>${pend.length === 1 ? '1 registro de este teléfono sin subir' : `${pend.length} registros de este teléfono sin subir`}</b><span>${perr ? 'No se pudo subir: ' + esc(perr._err) : navigator.onLine ? 'Subiendo…' : 'Sin internet: se suben solos al volver la señal. No cierres sesión.'}</span></div><button type="button" id="cgSubir">Subir ahora</button></section>` : '';
    return `${aviso}<div class="cg-cols"><div class="cg-col1">
      <section class="cg-dia"><span class="cg-cal" aria-hidden="true"><b>${esc(dd)}</b><small>${esc(mm)}</small></span>
        <span class="cg-dia-t"><label class="sr-only" for="cgDaySel">Día de proceso</label>${daySel}<small>${h.cliente ? esc(h.cliente) : 'Cliente sin indicar'} · ${h.loteCliente ? 'lote ' + esc(h.loteCliente) : 'lote sin indicar'}</small></span>
        <button type="button" class="cg-dia-res" data-wa="dia:${esc(p.proceso)}">Resumen del día</button>${w ? `<button type="button" class="cg-dia-ed" id="cgEditDia">${!h.cliente || !h.loteCliente ? 'Completar' : 'Editar'}</button>` : ''}</section>
      <nav class="cg-etapas" aria-label="Pasos del turno">${STEPS.map(([k, l]) => `<button type="button" data-step="${k}" class="${k === step ? 'on' : ''} ${info.bad[k] ? 'bad' : ''}" ${k === step ? 'aria-current="step"' : ''}><span class="cg-bar"><i style="width:${prog[k]}%"></i></span><b>${l}</b><small>${info[k]}</small></button>`).join('')}</nav>
      ${step === 'tinas' ? lineaTinas(p) : step === 'desc' ? lineaDesc075(p) : step === 'pt' ? analisisPt(p) : ''}
      <section class="cg-foco ${now.bad ? 'bad' : ''}" aria-live="polite"><p>Ahora</p><h2>${esc(now.t)}</h2>${w ? `<div class="cg-foco-a">${now.act === 'add' ? `<button type="button" class="cg-foco-b" id="cgFlowAdd" data-fab>${esc(now.btn)}</button>` : `<button type="button" class="cg-foco-b" id="cgFoco">${esc(now.btn)}</button>`}<div class="cg-foco-o"><button type="button" id="cgDictar">${IC.mic}Dictar</button><button type="button" data-cam="${step}">${IC.cam}Tomar foto</button><button type="button" data-gal="${step}">${IC.sub}Subir foto</button>${step === 'rec' || step === 'desc' ? '' : `<button type="button" data-read="${step}">${IC.doc}Subir planilla</button>`}<button type="button" ${now.act === 'add' ? 'data-man' : 'id="cgFlowAdd" data-fab'}>${IC.mas}A mano</button></div></div>` : ''}</section>
      ${step === 'rec' ? recExtra(p) : step === 'tinas' ? tinasExtra(p) : step === 'desc' ? descExtra(p) : ptExtra(p)}
      ${step === 'rec' ? `<details class="cg-param" open><summary>Parámetros de recepción</summary>${specHtml()}</details>` : step === 'tinas' ? paramTinas() : ''}
    </div><div class="cg-col2">
      <h3 class="cg-listh">${step === 'rec' ? 'Camiones de hoy' : step === 'tinas' ? 'Mediciones de hoy' : step === 'desc' ? 'Controles de hoy' : 'Producto terminado de hoy'}</h3>
      ${step === 'rec' ? recLista(p) : step === 'tinas' ? tinasLista(p) : step === 'desc' ? descLista(p) : ptLista(p)}
      ${STEPS[STEPS.findIndex(([k]) => k === step) + 1] ? `<button type="button" class="cg-sig" data-step="${STEPS[STEPS.findIndex(([k]) => k === step) + 1][0]}">Siguiente paso: ${STEPS[STEPS.findIndex(([k]) => k === step) + 1][1]}</button>` : `<section class="cg-cierre"><h3>Cierre del turno</h3><div><button type="button" class="nx-btn cg-an-wa" data-wa="dia:${esc(p.proceso)}">Resumen del día · WhatsApp + imagen</button><button type="button" class="nx-btn" data-x="078">Excel RG-CL-078</button><button type="button" class="nx-btn" data-x="079">Excel RG-CL-079</button><button type="button" class="nx-btn nx-dark" data-x="pdf">Informe PDF</button><button type="button" class="nx-btn" data-x="semana">⬇ Descargar semana (Excel)</button></div></section>`}
    </div></div>`;
  }
  /** La línea de tinas: un tanque por tina con su última medición. */
  function lineaTinas(p) {
    const est = estadosTinas(p), now = ahora(p), w = W();
    return `<section class="cg-planta" aria-label="Línea de tinas"><div class="cg-planta-h"><b>Línea de tinas</b><span>toca una tina para medirla</span></div>
      <div class="cg-cinta">${Object.keys(CG_TINAS).map((n) => { const e = est[n], t = CG_TINAS[n]; const cls = e ? (e.estado === 'bad' ? 'mal' : e.estado === 'ok' ? 'ok' : '') : ''; return `<button type="button" class="cg-tq ${cls} ${now.act === 'tina' && String(now.id) === n ? 'ahora' : ''}" data-tn="${n}" ${w ? '' : 'disabled'} aria-label="Tina ${n}, ${cgQuim(t).toLowerCase()}: ${e ? esc(e.texto) : 'sin medir'}"><span class="cg-tanque"><i></i><b>${n}</b></span><strong>${cgQuim(t)}</strong><small>${e ? esc(e.texto) : 'sin medir'}</small></button>`; }).join('')}</div>
      <div class="cg-ley"><span><i class="ok"></i>En rango</span><span><i class="mal"></i>Fuera de rango</span><span><i></i>Sin medir</span></div></section>`;
  }
  /** Las 5 descarozadoras en línea, con el carozo de la última revisión. */
  function lineaDesc(p) {
    const u = p.carozos.at(-1), w = W();
    return `<section class="cg-planta" aria-label="Descarozadoras"><div class="cg-planta-h"><b>Descarozadoras</b><span>${u ? 'última revisión ' + esc(hhmm(u.hora)) : 'toca una para revisar el carozo'}</span></div>
      <div class="cg-cinta">${DESC.map((n) => { const v = u ? cgNum(u['d' + n]) : null; const cls = v === null ? '' : v > 0 ? 'mal' : 'ok'; return `<button type="button" class="cg-tq ${cls}" data-desc="${n}" ${w ? '' : 'disabled'} aria-label="Descarozadora ${n}: ${v === null ? 'sin revisar' : fmt(v) + ' carozo(s)'}"><span class="cg-tanque"><i></i><b>D${n}</b></span><small>${v === null ? 'sin revisar' : fmt(v) + ' carozo' + (v === 1 ? '' : 's')}</small></button>`; }).join('')}</div>
      <div class="cg-ley"><span><i class="ok"></i>Sin carozo</span><span><i class="mal"></i>Con carozo</span><span><i></i>Sin revisar</span></div></section>`;
  }
  /** Análisis de producto terminado: último resultado contra los límites de la RG-CL-078. */
  function analisisPt(p) {
    const a = p.pt.at(-1), w = W();
    const filas = [['brix', 'Brix', '', CG_BRIX_MIN, 'min', '°'], ...CG_PT].filter(([, , , lim, tipo]) => tipo && lim !== null && lim !== undefined).map(([k, l, , lim, tipo, u]) => {
      const v = a ? cgNum(a[k]) : null, mal = v !== null && (tipo === 'max' ? v > lim : v < lim);
      return `<div class="cg-an-f ${v === null ? '' : mal ? 'mal' : 'ok'}"><span>${esc(l)}</span><b>${v === null ? '—' : fmt(v) + (u === 'un' ? ' un' : u === '°' ? '°' : '%')}</b><small>${tipo === 'max' ? 'máx.' : 'mín.'} ${fmt(lim)}${u === 'un' ? ' un' : u === '°' ? '°' : '%'}</small></div>`;
    }).join('');
    return `<section class="cg-an"><div class="cg-an-h"><div><b>Análisis de producto terminado</b><span>${a ? `último a las ${esc(hhmm(a.hora))} · línea ${esc(a.linea ?? '—')} · ${p.pt.length} hoy${a.oxidacion === 'si' ? ' · con oxidación' : a.oxidacion === 'no' ? ' · sin oxidación' : ''}` : 'aún no hay análisis hoy'}</span></div><div class="cg-an-bs">${a ? `<button type="button" class="cg-an-wa" data-wa="pt:${esc(a.id)}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.1.1.6-.1 1.2z"/></svg>WhatsApp + imagen</button>` : ''}${w ? '<button type="button" class="cg-an-b" data-ptadd>Registrar análisis</button>' : ''}</div></div><div class="cg-an-g">${filas}</div></section>`;
  }
  /** Parámetros de las tinas cargados en la app (rangos de control). */
  const paramTinas = () => `<details class="cg-param" open><summary>Parámetros de las tinas</summary><p class="cg-pnota">Vigentes desde el ${dmy(CG_TINAS_DESDE)}.</p><div class="nx-tablewrap"><table class="nx-table"><thead><tr><th>Tina</th><th>Dosis</th><th>Concentración</th><th>pH</th><th>Brix</th></tr></thead><tbody>${Object.entries(CG_TINAS).map(([n, t]) => `<tr><td><b>${n}</b></td><td>${esc(t.dosis)}</td><td>${cgRango(t)}</td><td>${t.ph ? `${fmt(t.ph[0], 1)}–${fmt(t.ph[1], 1)}` : '—'}</td><td>${t.brix ? `${fmt(t.brix[0], 1)}–${fmt(t.brix[1], 1)}` : '—'}</td></tr>`).join('')}</tbody></table></div><p class="cg-pnota">Ascórbico: ${CG_GOTAS[0]}–${CG_GOTAS[1]} gotas = ${CG_ASC_PPM[0].toLocaleString('es-CL')} a ${CG_ASC_PPM[1].toLocaleString('es-CL')} ppm (1 gota ≈ ${CG_GOTA_PPM} ppm).</p><div class="nx-tablewrap"><table class="nx-table"><thead><tr><th>Desinfección</th><th>Dosis</th><th>Químico</th></tr></thead><tbody>${CG_DESINF.map((d) => `<tr><td>${esc(d.donde)}</td><td>${esc(d.dosis)}</td><td>${esc(d.quim)}</td></tr>`).join('')}</tbody></table></div><details class="cg-cambios"><summary>Historial de cambios de parámetros</summary>${CG_TINAS_CAMBIOS.map((c) => `<div class="cg-cambio"><p><b>Vigente desde ${dmy(c.vigente)}</b> · Registró: ${esc(c.registro)} · Informó: ${esc(c.informa)}</p><ul>${c.cambios.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${c.otros?.length ? `<p class="nx-muted">Además: ${c.otros.map(esc).join(' ')}</p>` : ''}</div>`).join('')}</details></details>`;
  /* RG-CL-075 · Despalilladora y descarozadoras (planilla de Calidad). */
  const ultDesc = (p) => { const u = {}; for (const r of [...p.desc].sort((a, b) => String(a.hora || '').localeCompare(String(b.hora || '')))) u[String(r.linea)] = r; return u; };
  function lineaDesc075(p) {
    const u = ultDesc(p), now = ahora(p), w = W();
    return `<section class="cg-planta" aria-label="Descarozadoras"><div class="cg-planta-h"><b>Descarozadoras</b><span>toca una para controlarla</span></div>
      <div class="cg-cinta">${DESC.map((n) => { const r = u[n], mal = r && descEval(r).length, v = r ? cgNum(r.conCarozo) : null; return `<button type="button" class="cg-tq ${r ? (mal ? 'mal' : 'ok') : ''} ${now.act === 'desc' && String(now.id) === String(n) ? 'ahora' : ''}" data-dl="${n}" ${w ? '' : 'disabled'} aria-label="Descarozadora ${n}: ${r ? fmt(v ?? 0) + '% con carozo' : 'sin controlar'}"><span class="cg-tanque"><i></i><b>D${n}</b></span><small>${r ? `${esc(hhmm(r.hora))} · ${v === null ? '—' : fmt(v) + '%'} carozo` : 'sin controlar'}</small></button>`; }).join('')}</div>
      <div class="cg-ley"><span><i class="ok"></i>En norma</span><span><i class="mal"></i>Con carozo, trozo o impurezas</span><span><i></i>Sin controlar</span></div></section>`;
  }
  const descExtra = (p) => { const r = [...p.desc, ...p.despal].sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))[0] || {};
    return `<section class="cg-param"><div class="cg-075"><span><b>N° lote</b> ${esc(r.lote || '—')}</span><span><b>Calidad</b> ${esc(r.calidad || '—')}</span><span><b>Piscina</b> ${esc(r.piscina || '—')}</span></div></section>
      <div class="cg-otros">${W() ? '<button type="button" class="nx-btn" id="cgAddDespal">Control despalilladora</button>' : ''}${p.desc.length + p.despal.length ? `<button type="button" class="nx-btn cg-an-wa" data-wa="r075:${esc(p.proceso)}">RG-CL-075 · WhatsApp + imagen</button>` : ''}</div>`; };
  function descLista(p) {
    const items = [...p.desc.map((r) => ['desc', r]), ...p.despal.map((r) => ['despal', r])].sort((a, b) => String(b[1].hora || '').localeCompare(String(a[1].hora || '')));
    if (!items.length) return '<p class="cg-vacio">Aún no hay controles de despalilladora ni descarozadoras este día. Toca una descarozadora para empezar.</p>';
    return `<div class="cg-tiempo">${items.map(([k, r]) => { if (k === 'despal') return hecho(hhmm(r.hora), `Despalilladora · línea ${esc(r.linea ?? '—')}`, '', false, `Con pedicelo ${fmt(cgNum(r.conPedicelo) ?? 0)}% · sin pedicelo ${fmt(cgNum(r.sinPedicelo) ?? 0)}%`, `${evBtn('despal', r.id)}${editBtns('despal', r.id)}`);
      const f = descEval(r); return hecho(hhmm(r.hora), `Descarozadora ${esc(r.linea ?? '—')}`, f.length ? 'Fuera' : 'En norma', f.length > 0, `Con carozo ${fmt(cgNum(r.conCarozo) ?? 0)}% · sin carozo ${fmt(cgNum(r.sinCarozo) ?? 0)}% · trozo ${fmt(cgNum(r.trozo) ?? 0)}%${cgNum(r.impurezas) ? ' · impurezas ' + fmt(cgNum(r.impurezas)) : ''}${cgNum(r.materia) ? ' · materia extraña ' + fmt(cgNum(r.materia)) : ''}`, `${evBtn('desc', r.id)}${editBtns('desc', r.id)}`); }).join('')}</div>`;
  }
  const hecho = (hora, titulo, estado, malo, detalle, acciones, local) => `<article class="cg-hecho${local ? ' local' : ''}"><time>${esc(hora || '—')}</time><div class="cg-carta"><div class="cg-ch"><b>${titulo}</b>${estado ? `<span class="cg-est ${malo ? 'mal' : ''}">${estado}</span>` : ''}</div>${detalle ? `<p>${detalle}</p>` : ''}<div class="cg-acts">${acciones}</div></div></article>`;
  function recLista(p) {
    const rows = [...recsDia(p)].reverse();
    if (!rows.length) return '<p class="cg-vacio">Aún no hay camiones registrados este día.</p>';
    return `<div class="cg-tiempo">${rows.map((r) => { const R = recResumen(r); const ger = R.gerencia && !r.decision; return hecho(hhmm(r.hora), esc(r.productor || 'Recepción'), r.decision ? (r.decision.decision === 'aprobado' ? 'Aprobada por Calidad' : 'Rechazada por Calidad') : ger ? 'Falta Calidad' : '', ger || r.decision?.decision === 'rechazado', `°Brix ${R.brix === null ? '—' : fmt(R.brix)} · calibre ${R.top ? esc(R.top[1]) + ' mm' : '—'}${R.conDef[0] ? ' · ' + esc(R.conDef[0][1]) + ' ' + fmt(R.conDef[0][2]) + '%' : ''}`, `${shareBtn('rec', r.id)}${evBtn('rec', r.id)}${ger && W() ? `<button type="button" class="cg-act" data-ger2="${esc(r.id)}">Decisión</button>` : ''}${editBtns('rec', r.id)}`); }).join('')}</div>`;
  }
  function tinasLista(p) {
    const rows = [...p.tinas].reverse();
    const refs = p.refuerzos.length ? `<h3 class="cg-listh">Refuerzos y cambios de agua</h3><div class="cg-tiempo">${[...p.refuerzos].reverse().map((r) => hecho(hhmm(r.hora), `${r.tina === 'bins' ? 'Bins' : 'Tina ' + esc(r.tina)} · refuerzo`, '', false, `${esc(r.cantidad)} · ${esc(r.quimico)}`, W() ? `<button type="button" class="cg-act mal" data-fa="ref:${esc(r.id)}">Anular</button>` : '')).join('')}</div>` : '';
    if (!rows.length) return '<p class="cg-vacio">Aún no hay mediciones este día. Toca una tina para empezar.</p>' + refs;
    return `<div class="cg-tiempo">${rows.map((m) => { const ev = cgTinaEval(m); const q = cgQuim(cgTinasDe(m.fecha)[m.tina]).toLowerCase(); return hecho(hhmm(m.hora), `Tina ${esc(m.tina)} · ${q}`, ev.ok === false ? 'Fuera de rango' : ev.ok ? 'En rango' : '', ev.ok === false, [cgNum(m.peracetico) !== null ? fmt(cgNum(m.peracetico)) + ' ppm' : '', cgNum(m.gotas) !== null ? fmt(cgNum(m.gotas)) + ' gotas' : '', cgNum(m.ph) !== null ? 'pH ' + fmt(cgNum(m.ph), 2) : '', cgNum(m.brix) !== null ? 'Brix ' + fmt(cgNum(m.brix), 2) : '', m.by ? esc(m.by) : ''].filter(Boolean).join(' · '), `${evBtn('tina', m.id)}${editBtns('tina', m.id)}`); }).join('')}</div>` + refs;
  }
  function ptLista(p) {
    const items = [...p.pt.map((a) => ['pt', a]), ...p.carozos.map((r) => ['caro', r])].sort((a, b) => String(b[1].hora || '').localeCompare(String(a[1].hora || '')));
    if (!items.length) return '<p class="cg-vacio">Aún no hay revisiones de carozo ni análisis este día.</p>';
    return `<div class="cg-tiempo">${items.map(([k, a]) => { if (k === 'caro') { const t = DESC.reduce((s, n) => s + (cgNum(a['d' + n]) ?? 0), 0); return hecho(hhmm(a.hora), 'Revisión de carozo', `${fmt(t)} carozo(s)`, false, DESC.map((n) => `D${n}: ${cgNum(a['d' + n]) === null ? '—' : fmt(cgNum(a['d' + n]))}`).join(' · '), `${shareBtn('caro', a.id)}${evBtn('caro', a.id)}${editBtns('caro', a.id)}`); }
      const f = cgPtEval(a); return hecho(hhmm(a.hora), `Producto terminado · línea ${esc(a.linea ?? '—')}`, f.length ? `${f.length} fuera de límite` : 'En norma', f.length > 0, (f.length ? f.map((x) => esc(ptLabel(x))).join(' · ') : `&gt;20 mm ${fmt(cgNum(a.cal20))}% · pedicelo ${fmt(cgNum(a.pedicelo))} · carozo ${fmt(cgNum(a.carozo))}`) + (a.oxidacion === 'si' ? ' · <b style="color:#C8371D">Tiene oxidación</b>' : a.oxidacion === 'no' ? ' · sin oxidación' : ''), `${shareBtn('pt', a.id)}${evBtn('pt', a.id)}${editBtns('pt', a.id)}`); }).join('')}</div>`;
  }
  const recExtra = (p) => (p.mp.length ? `<details class="cg-more"><summary>${p.mp.length} recepción(es) en formato antiguo (solo lectura)</summary>${mpHtml(p).replace(/<div class="cg-add">.*?<\/div>/s, '').replace(/<span class="cg-acts">.*?<\/span>/gs, '')}</details>` : '');
  const tinasExtra = (p) => `<p class="cg-src">Rangos: los que Calidad cargó en la app. La ficha técnica y el procedimiento aprobado del peracético aún no están cargados; por eso no se muestran dosis ni acciones correctivas.</p>
      <div class="cg-otros">${W() ? '<button type="button" class="nx-btn" id="cgAddRef">Refuerzo o cambio de agua</button>' : ''}<button type="button" class="nx-btn" id="cgGuia">Cómo medir ascórbico</button>${p.tinas.length ? `<button type="button" class="nx-btn cg-an-wa" data-wa="tinas:${esc(p.proceso)}">Tinas · WhatsApp + imagen</button>` : ''}</div>`;
  const ptExtra = (p) => `<div class="cg-otros">${W() ? '<button type="button" class="nx-btn" id="cgAddCaro">Revisión de carozo</button><button type="button" class="nx-btn" id="cgAddPeso">Peso de cajas</button>' : ''}<button type="button" class="nx-btn" id="cgLim" aria-expanded="${limOpen}">${limOpen ? 'Ocultar' : 'Ver'} límites RG-CL-078</button></div>
      ${limOpen ? `<div class="cg-lim">${CG_PT.filter(([, , , l]) => l !== null && l !== undefined).map(([, l, , v, t, u]) => `<span>${esc(l)} <b>${t === 'max' ? 'máx.' : 'mín.'} ${fmt(v)}${u === 'un' ? ' un' : '%'}</b></span>`).join('')}<small>Fuente: planilla RG-CL-078 cargada en la app.</small></div>` : ''}`;
  /* Resumen en texto para WhatsApp (sale de lo guardado; no se vuelve a escribir) */
  function resumenTxt(kind, row, p) {
    const h = p.head, cab = [dmy(h.fecha), h.cliente, h.loteCliente ? 'lote ' + h.loteCliente : ''].filter(Boolean).join(' · ');
    if (kind === 'rec') { const R = recResumen(row); return `*Recepción de cereza* · ${row.productor || ''}\n${dmy(row.fecha || h.fecha)}${row.hora ? ' ' + hhmm(row.hora) : ''}\n°Brix ${R.brix === null ? '—' : fmt(R.brix)} · calibre principal ${R.top ? R.top[1] + ' mm (' + fmt(R.top[2]) + '%)' : '—'}\nDefectos: ${R.conDef.slice(0, 4).map(([, l, v]) => `${l} ${fmt(v)}%`).join(', ') || 'sin defectos'}`; }
    if (kind === 'pt') { const f = cgPtEval(row); return `*Producto terminado* · ${cab}\n${hhmm(row.hora)} · línea ${row.linea ?? ''}\n${f.length ? '✘ Fuera de límite: ' + f.map(ptLabel).join(', ') : '✔ En norma'}`; }
    if (kind === 'r075') { const m = descMal(p); return `*Despalilladora y descarozadoras (RG-CL-075)* · ${cab}\n${p.desc.length} control(es) de descarozadora · ${p.despal.length} de despalilladora\n${m.length ? '✘ ' + m.map((r) => `D${r.linea} ${hhmm(r.hora)}: ${descEval(r).join(', ')}`).join(' · ') : '✔ Todo en norma'}`; }
    if (kind === 'dia') { const pm = p.pt.filter((a) => cgPtEval(a).length).length; return `*Resumen del día · cereza congelada* · ${cab}\nRecepciones: ${recsDia(p).length} · Tinas: ${p.tinas.length} mediciones · Carozo: ${p.carozos.length} revisiones\nProducto terminado: ${p.pt.length} análisis${pm ? ` · ✘ ${pm} fuera de norma` : ' · ✔ en norma'}`; }
    if (kind === 'caro') return `*Revisión de carozo* · ${cab}\n${hhmm(row.hora)} · ${DESC.map((n) => `D${n}: ${row['d' + n] ?? '—'}`).join(' · ')}`;
    const est = estadosTinas(p); return `*Tinas* · ${cab}\n${Object.keys(CG_TINAS).map((n) => `Tina ${n}: ${est[n] ? (est[n].estado === 'bad' ? '✘ ' : '✔ ') + est[n].texto : 'sin medir'}`).join('\n')}`;
  }
  const rowOf = (kind, id, p) => kind === 'rec' ? recs().find((r) => r.id === id) : kind === 'pt' ? p.pt.find((r) => r.id === id) : kind === 'caro' ? p.carozos.find((r) => r.id === id) : kind === 'tina' ? p.tinas.find((r) => r.id === id) : kind === 'ref' ? p.refuerzos.find((r) => r.id === id) : kind === 'desc' ? p.desc.find((r) => r.id === id) : kind === 'despal' ? p.despal.find((r) => r.id === id) : kind === 'tinas' || kind === 'dia' || kind === 'r075' ? {} : null;
  /** Compartir un registro guardado: la persona elige el chat y confirma en WhatsApp. Nada se envía solo. */
  function compartir(kind, id, p) {
    const row = rowOf(kind, id, p); if (!row) return;
    const txt = resumenTxt(kind, row, p);
    const svgOf = kind === 'rec' ? (o) => recCardSvg(row, o) : kind === 'pt' ? (o) => cgPtCardSvg(p.head, row, o) : kind === 'caro' ? (o) => cgCaroCardSvg(p.head, row, o) : kind === 'tinas' ? (o) => cgTinasCardSvg(p.head, p.tinas, o) : kind === 'r075' ? (o) => cg075CardSvg(p, o) : kind === 'dia' ? (o) => cgDiaCardSvg(p, { ...o, recs: recsDia(p) }) : null;
    const base = { rec: `Recepcion ${row.productor || ''} ${dmy(row.fecha || p.head.fecha)}`, pt: `Producto terminado ${dmy(p.head.fecha)} ${hhmm(row.hora).replace(':', 'h')}`, caro: `Revision carozo ${dmy(p.head.fecha)} ${hhmm(row.hora || '').replace(':', 'h')}`, tinas: `Tinas ${dmy(p.head.fecha)}`, dia: `Resumen del dia ${dmy(p.head.fecha)}`, r075: `RG-CL-075 ${dmy(p.head.fecha)}` }[kind];
    let png = null, foto = null;
    openDialog(`<h3>Compartir por WhatsApp</h3><p class="nx-muted">Se abre el menú de compartir del teléfono: eliges WhatsApp, el chat y confirmas el envío. No se envía nada solo.</p>
      ${svgOf ? '<div class="cg-imgprev" id="cgRecPrev"><i>Armando la imagen…</i></div><button type="button" class="nx-btn" id="cgDl">Descargar imagen</button> <label class="nx-link cg-ownphoto">📷 Usar otra foto de portada<input type="file" accept="image/*" id="cgRecFoto" data-photo-ui-attached="1" hidden></label>' : ''}
      <p class="nx-sec">Texto que va con la imagen</p><pre class="cg-wtxt">${esc(txt)}</pre>`, async () => {
      if (svgOf && !png) throw new Error('Espera a que termine de armarse la imagen.');
      const file = png ? new File([png], `${base}.png`, { type: 'image/png' }) : null;
      if (file && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: txt }); return; } catch (e) { if (e?.name === 'AbortError') throw new Error('Envío cancelado. Puedes volver a intentarlo.'); } }
      if (!file && navigator.share) { try { await navigator.share({ text: txt }); return; } catch (e) { if (e?.name === 'AbortError') throw new Error('Envío cancelado. Puedes volver a intentarlo.'); } }
      // Computador o navegador sin «compartir»: baja la imagen y abre WhatsApp con el texto; allí se elige el chat.
      if (file) { if (api.download) api.download(png, `${base}.png`); else { const a = document.createElement('a'); a.href = URL.createObjectURL(png); a.download = `${base}.png`; a.click(); } }
      window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener');
    }, '🟢 Abrir WhatsApp');
    if (!svgOf) return;
    q('#cgDl') && (q('#cgDl').onclick = () => { if (!png) return; if (api.download) api.download(png, `${base}.png`); else { const a = document.createElement('a'); a.href = URL.createObjectURL(png); a.download = `${base}.png`; a.click(); } });
    const build = async () => {
      png = null; const prev = q('#cgRecPrev'); if (!prev) return; prev.innerHTML = '<i>Armando la imagen…</i>';
      const logo = await logoDataUrl(), font = await fontDataUrl();
      let fb = foto; if (!fb) { try { const bl = await (await fetch(kind === 'tinas' ? 'assets/congelado/tinas-gota.jpg' : 'assets/congelado/cereza-congelada.jpg')).blob(); fb = await new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(bl); }); } catch { fb = null; } }
      const { svg, w, h } = svgOf({ foto: fb, logo, font });
      const img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('No se pudo dibujar la imagen.')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0);
      png = await new Promise((ok) => c.toBlob(ok, 'image/png'));
      prev.innerHTML = ''; const im = new Image(); im.src = URL.createObjectURL(png); im.alt = 'Imagen que se compartirá'; prev.appendChild(im);
    };
    q('#cgRecFoto').onchange = async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { foto = await fileToDataUrl(f); await build(); } catch (er) { alert(er.message); } };
    build().catch((e) => { const pv = q('#cgRecPrev'); if (pv) pv.innerHTML = `<b class="bad">${esc(e.message)}</b>`; });
  }
  /* Evidencia: la foto se adjunta a un registro ya guardado; no se vuelven a escribir lote, hora ni resultado. */
  function adjuntar(file, kind, id) {
    const p = dia();
    const opciones = kind && id ? [[kind, id]] : (photoFor === 'rec' ? recsDia(p).map((r) => ['rec', r.id]) : photoFor === 'tinas' ? [...p.tinas].reverse().map((m) => ['tina', m.id]) : [...[...p.pt].reverse().map((a) => ['pt', a.id]), ...p.carozos.map((r) => ['caro', r.id])]);
    const etiqueta = (k, rid) => { const r = rowOf(k, rid, p) || {}; return k === 'rec' ? `Recepción · ${r.productor || '—'} ${hhmm(r.hora || '')}` : k === 'tina' ? `Tina ${r.tina} · ${hhmm(r.hora)}` : k === 'pt' ? `Producto terminado · ${hhmm(r.hora)}` : `Revisión de carozo · ${hhmm(r.hora)}`; };
    if (!opciones.length) { openDialog('<h3>Primero guarda el registro</h3><p class="nx-muted">La foto se adjunta a un registro guardado. Registra el dato y después agrega la foto desde «📎 Foto».</p>', async () => {}, 'Entendido'); return; }
    const url = URL.createObjectURL(file);
    openDialog(`<h3>Adjuntar foto</h3><div class="cg-imgprev"><img src="${url}" alt="Foto a adjuntar"></div>
      <label class="nx-f"><span>Se adjunta a</span><select name="dest">${opciones.map(([k, rid], i) => `<option value="${k}:${esc(rid)}" ${i ? '' : 'selected'}>${esc(etiqueta(k, rid))}</option>`).join('')}</select></label>
      <p class="nx-muted">El registro no cambia: solo queda la foto como evidencia.</p>`, async (fd) => {
      if (!api.evidence) throw new Error('Esta versión no puede guardar fotos de evidencia.');
      if (!navigator.onLine) throw new Error('Sin internet: la foto no se puede subir ahora. Inténtalo cuando vuelva la señal.');
      const [, rid] = String(fd.get('dest')).split(':');
      const meta = await api.evidence(rid, { id: newId(), name: file.name || `foto_${Date.now()}.jpg`, type: file.type || 'image/jpeg', blob: file });
      if (meta?.uploadPending) throw new Error('La foto no se pudo subir. ' + (meta.uploadError || 'Inténtalo de nuevo.'));
      URL.revokeObjectURL(url); lastSaved = { kind: 'foto', label: 'Foto adjunta' };
    }, 'Adjuntar foto');
  }
  /* Después de guardar: aviso con compartir y siguiente paso. No envía nada solo. */
  function toast() {
    const t = q('#cgToast'); if (!t) return; if (!lastSaved) { t.hidden = true; return; }
    const { kind, id, label, fuera } = lastSaved, idx = STEPS.findIndex(([k]) => k === step), next = STEPS[idx + 1];
    t.hidden = false; t.className = 'cg-toast' + (fuera ? ' bad' : '');
    t.innerHTML = `<b>${fuera ? '⚠' : '✔'} ${esc(label)}</b>${fuera ? `<span>${esc(fuera)}</span>` : ''}<div>${['rec', 'pt', 'caro', 'tinas', 'r075'].includes(kind) ? `<button type="button" class="cg-wa" data-wa="${kind}:${esc(id)}"><span aria-hidden="true">🟢</span>Compartir por WhatsApp</button>` : ''}${['rec', 'pt', 'caro', 'tina'].includes(kind) && W() ? `<button type="button" class="nx-btn" data-fev="${kind}:${esc(id)}">📎 Agregar foto</button>` : ''}${next && kind !== 'foto' ? `<button type="button" class="nx-btn" data-step="${next[0]}">Siguiente: ${next[1]} →</button>` : ''}<button type="button" class="nx-link" id="cgToastX" aria-label="Cerrar aviso">✕</button></div>`;
  }
  function afterSave() {
    const e = lastPushed; lastPushed = null; if (!e) return;
    const p = dia();
    if (e.kind === 'recepcion') { const R = recResumen(e.data); lastSaved = { kind: 'rec', id: e.id, label: `Recepción de ${e.data.productor || ''} guardada`, fuera: R.gerencia ? `Brix ${fmt(R.brix)}°: falta registrar la decisión de Calidad.` : '' }; }
    else if (e.kind === 'tina') { const ev = cgTinaEval(e.data); lastSaved = { kind: 'tinas', id: p.proceso, label: `Tina ${e.data.tina} guardada`, fuera: ev.ok === false ? `Fuera de rango: ${ev.motivos.join(' · ')}` : '' }; }
    else if (e.kind === 'pt') { const f = cgPtEval(e.data); lastSaved = { kind: 'pt', id: e.id, label: `Análisis de las ${hhmm(e.data.hora)} guardado`, fuera: f.length ? `Fuera de límite: ${f.map(ptLabel).join(', ')}` : '' }; }
    else if (e.kind === 'carozo') lastSaved = { kind: 'caro', id: e.id, label: 'Revisión de carozo guardada' };
    else if (e.kind === 'desc') lastSaved = { kind: 'r075', id: p.proceso, label: `Descarozadora ${e.data?.linea ?? ''} guardada` };
    else if (e.kind === 'despal') lastSaved = { kind: 'r075', id: p.proceso, label: 'Despalilladora guardada' };
    else if (['refuerzo', 'peso', 'decision', 'anulacion', 'proceso'].includes(e.kind)) lastSaved = { kind: e.kind, label: { refuerzo: 'Refuerzo guardado', peso: 'Peso guardado', decision: 'Decisión guardada', anulacion: 'Registro anulado', proceso: 'Datos del día guardados' }[e.kind] };
  }
  function bindFlow(p) {
    const b = q('#cgBody'), go = (s) => { step = s; lastSaved = null; render(); const st = q('.cg-etapas'); if (st) window.scrollTo({ top: st.getBoundingClientRect().top + scrollY - 80, behavior: 'smooth' }); };
    q('#cgDaySel').onchange = (e) => { if (e.target.value === '__nuevo') { e.target.value = p.proceso; return openProc(); } sel = e.target.value; lastSaved = null; render(); };
    q('#cgEditDia') && (q('#cgEditDia').onclick = () => openProc(p.virtual ? { ...p, head: { ...p.head } } : p));
    host.querySelectorAll('[data-step]').forEach((x) => x.onclick = () => go(x.dataset.step));
    q('#cgFlowAdd') && (q('#cgFlowAdd').onclick = async () => { if (step === 'rec') return openRec(null, null, p); await ensureDia(p); return step === 'tinas' ? openTina(p) : openPt(p); });
    b.querySelectorAll('[data-tn]').forEach((x) => x.onclick = async () => { await ensureDia(p); openTina(p, null, x.dataset.tn); });
    const abrir = async () => { if (step === 'rec') return openRec(null, null, p); await ensureDia(p); return step === 'tinas' ? openTina(p) : step === 'desc' ? openDesc(p) : openPt(p); };
    b.querySelectorAll('[data-dl]').forEach((x) => x.onclick = async () => { await ensureDia(p); openDesc(p, null, x.dataset.dl); });
    q('#cgAddDespal') && (q('#cgAddDespal').onclick = async () => { await ensureDia(p); openDespal(p); });
    // La tarea de «Ahora» se resuelve con un toque.
    q('#cgFoco') && (q('#cgFoco').onclick = async () => { const a = ahora(p); if (a.act === 'ger') return openDecision({ proceso: REC_PROC }, a.id); if (a.act === 'desc') { await ensureDia(p); return openDesc(p, null, a.id); } if (a.act === 'tina') { await ensureDia(p); return openTina(p, null, a.id); } if (a.act === 'caro') { await ensureDia(p); return openCarozo(p); } return abrir(); });
    // Dictar: abre el registro del paso con el micrófono ya escuchando.
    q('#cgDictar') && (q('#cgDictar').onclick = async () => { await abrir(); setTimeout(() => q('#cgMic')?.click(), 120); });
    q('#cgSubir') && (q('#cgSubir').onclick = async () => { q('#cgSubir').disabled = true; await syncOut(); await pull(); });
    b.querySelectorAll('[data-man]').forEach((x) => x.onclick = () => abrir());
    b.querySelectorAll('[data-ptadd]').forEach((x) => x.onclick = async () => { await ensureDia(p); openPt(p); });
    b.querySelectorAll('[data-desc]').forEach((x) => x.onclick = async () => { await ensureDia(p); openCarozo(p); });
    q('#cgAddRef') && (q('#cgAddRef').onclick = async () => { await ensureDia(p); openRefuerzo(p); });
    q('#cgAddCaro') && (q('#cgAddCaro').onclick = async () => { await ensureDia(p); openCarozo(p); });
    q('#cgAddPeso') && (q('#cgAddPeso').onclick = async () => { await ensureDia(p); openPeso(p); });
    q('#cgMap') && (q('#cgMap').onclick = () => { mapOpen = !mapOpen; render(); if (mapOpen) q('#cg3d').scrollIntoView({ behavior: 'smooth' }); });
    q('#cgGuia') && (q('#cgGuia').onclick = () => { mode = 'guia'; render(); });
    q('#cgLim') && (q('#cgLim').onclick = () => { limOpen = !limOpen; render(); });
    host.querySelectorAll('[data-wa]').forEach((x) => x.onclick = () => { const [k, i] = x.dataset.wa.split(':'); compartir(k, i, p); });
    host.querySelectorAll('[data-fev]').forEach((x) => x.onclick = () => { const [, i] = x.dataset.fev.split(':'); evFor = i; q('#cgEv').click(); });
    b.querySelectorAll('[data-cam],[data-gal]').forEach((x) => x.onclick = () => { photoFor = x.dataset.cam || x.dataset.gal; photoMode = 'ev'; q(x.dataset.cam ? '#cgCam' : '#cgGal').click(); });
    b.querySelectorAll('[data-read]').forEach((x) => x.onclick = () => { photoFor = x.dataset.read; photoMode = 'read'; q('#cgRead').click(); });
    b.querySelectorAll('[data-ger2]').forEach((x) => x.onclick = () => openDecision({ proceso: REC_PROC }, x.dataset.ger2));
    b.querySelectorAll('[data-fe]').forEach((x) => x.onclick = () => { const [k, id] = x.dataset.fe.split(':'), r = rowOf(k, id, p); if (!r) return; ({ rec: () => openRec(r, null, p), pt: () => openPt(p, r), caro: () => openCarozo(p, r), tina: () => openTina(p, r), desc: () => openDesc(p, r), despal: () => openDespal(p, r) })[k](); });
    b.querySelectorAll('[data-fa]').forEach((x) => x.onclick = () => { const [k, id] = x.dataset.fa.split(':'), r = rowOf(k, id, p); if (!r) return; anular({ proceso: k === 'rec' ? REC_PROC : p.proceso }, r, { rec: 'recepción', pt: 'análisis', caro: 'revisión de carozo', tina: 'medición', ref: 'refuerzo', desc: 'control de descarozadora', despal: 'control de despalilladora' }[k]); });
    host.querySelectorAll('[data-x]').forEach((x) => x.onclick = () => void exportar(p, x.dataset.x, x));
    const tx = q('#cgToastX'); if (tx) tx.onclick = () => { lastSaved = null; toast(); };
  }
  async function fotoElegida(file) {
    if (photoMode === 'one') return adjuntar(file, photoFor.k, photoFor.i);
    if (photoMode === 'ev') return adjuntar(file);
    const p = await ensureDia(dia());
    return fromPhoto(file, photoFor === 'tinas' ? '079' : '078', p);
  }

  /* ── Render ── */
  const badge = (ok) => ok === null ? '<span class="cg-b na">—</span>' : ok ? '<span class="cg-b ok">Aprobado</span>' : '<span class="cg-b bad">Rechazado</span>';
  function render() {
    const live = q('#cgLive'), pend = pendingOwn().length, offline = !navigator.onLine || !!err;
    live.classList.toggle('off', offline); live.classList.toggle('wait', !offline && pend > 0);
    live.innerHTML = offline ? `<i></i>Sin internet${pend ? ` · ${pend} por subir` : ''}` : pend ? `<i></i>Subiendo ${pend}…` : '<i></i>En vivo';
    const body = q('#cgBody'), p = dia(); sel = p.proceso;
    q('#cg3d').hidden = mode === 'guia';
    if (!q('#cg3d').hidden && host.closest('.view')?.classList.contains('active-view')) update3d(p);
    if (mode === 'guia') { body.innerHTML = `<button type="button" class="nx-link" id="cgBack">← Volver a Tinas</button>${guiaHtml()}`; bindGuia(); q('#cgBack').onclick = () => { mode = 'flujo'; render(); }; toast(); return; }
    body.innerHTML = flowHtml(p); toast(); bindFlow(p);
  }
  function procHtml(p) {
    const h = p.head, w = W();
    const sub = [['tinas', `Tinas · ${p.tinas.length}`], ['caro', `Descarozadoras · ${p.carozos.length}`], ['pt', `Producto terminado · ${p.pt.length}`], ...(p.mp.length ? [['mp', `Recepción (formato antiguo) · ${p.mp.length}`]] : [])];
    if (tab === 'mp' && !p.mp.length) tab = 'tinas';
    return `<div class="nx-card nx-head cg-head"><div class="nx-id"><span>Día de proceso</span><b>${esc(dmy(h.fecha))}</b>${w ? '<button type="button" class="nx-link" id="cgEditProc">✎ Editar datos</button>' : ''}</div>
      <dl class="cg-dl"><div><dt>Cliente</dt><dd>${esc(h.cliente || '—')}</dd></div><div><dt>Producto</dt><dd>${esc(h.producto || '—')}</dd></div><div><dt>Lote cliente</dt><dd>${esc(h.loteCliente || '—')}</dd></div><div><dt>Lote interno</dt><dd>${esc(h.loteInterno || '—')}</dd></div><div><dt>Envasado</dt><dd>${esc(dmy(h.fechaEnvasado) || '—')}</dd></div><div><dt>Vencimiento</dt><dd>${esc(dmy(h.fechaVencimiento) || '—')}</dd></div></dl>
      <div class="cg-dl-actions"><button type="button" class="nx-btn" data-x="078">⬇ Excel RG-CL-078</button><button type="button" class="nx-btn" data-x="079">⬇ Excel RG-CL-079</button><button type="button" class="nx-btn nx-dark" data-x="pdf">⬇ Informe PDF</button><button type="button" class="nx-btn" data-x="semana">⬇ Descargar semana (Excel)</button></div></div>
      <nav class="cg-sub">${sub.map(([k, l]) => `<button type="button" data-tab="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</nav>
      ${tab === 'pt' ? ptHtml(p) : tab === 'tinas' ? tinasHtml(p) : tab === 'caro' ? caroHtml(p) : mpHtml(p)}`;
  }
  const acts = (kind, row) => W() ? `<span class="cg-acts"><button type="button" class="nx-link" data-ed="${kind}:${esc(row.id)}">Corregir</button><button type="button" class="nx-link bad" data-an="${kind}:${esc(row.id)}">Anular</button></span>` : '';
  function ptHtml(p) {
    const w = W();
    const rows = p.pt.map((a) => {
      const fuera = new Set(cgPtEval(a)); const cal = cgNum(a.cal20);
      return `<tr><td>${esc(hhmm(a.hora))}</td><td>${esc(a.linea ?? '')}</td><td>${fmt(cgNum(a.brix))}</td><td>${fmt(cgNum(a.tcaja))}</td><td class="${fuera.has('cal20') ? 'bad' : ''}">${fmt(cal)}</td><td>${cal === null ? '—' : fmt(100 - cal)}</td>${CG_PT.slice(1).map(([k]) => `<td class="${fuera.has(k) ? 'bad' : ''}">${fmt(cgNum(a[k]), 2)}</td>`).join('')}<td class="cg-by">${esc(a.by || '')}${a.editado ? ' · editado' : ''}</td><td>${`<button type="button" class="nx-link" data-ptimg="${esc(a.id)}">🖼 Imagen</button>` + acts('pt', a)}</td></tr>`;
    }).join('');
    const avg = (k) => { const v = p.pt.map((a) => cgNum(a[k])).filter((x) => x !== null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
    const pesos = p.pesos.map((x) => cgNum(x.peso)).filter((x) => x !== null), bajos = pesos.filter((x) => x < CG_CAJA_KG).length;
    const fueraTot = p.pt.filter((a) => cgPtEval(a).length).length;
    return `<div class="cg-kpis"><div><span>Análisis</span><b>${p.pt.length}</b></div><div><span>Fuera de límite</span><b class="${fueraTot ? 'bad' : ''}">${fueraTot}</b></div><div><span>Brix prom.</span><b>${fmt(avg('brix'))}</b></div><div><span>Calibre &gt;20 prom.</span><b>${fmt(avg('cal20'))}%</b></div><div><span>Cajas pesadas</span><b>${pesos.length}${bajos ? ` <small class="bad">${bajos} &lt; ${fmt(CG_CAJA_KG)}</small>` : ''}</b></div></div>
      ${w ? `<div class="cg-add"><button type="button" class="nx-btn nx-primary" id="cgAddPt">+ Análisis</button><button type="button" class="nx-btn" id="cgAddPeso">+ Peso de cajas</button></div>` : ''}
      <section class="nx-card"><h3>Análisis por hora <small>Rojo = fuera del límite de la planilla</small></h3>${p.pt.length ? `<div class="nx-tablewrap"><table class="nx-table cg-table"><thead><tr><th>Hora</th><th>Línea</th><th>Brix</th><th>T° caja</th><th>&gt;20</th><th>&lt;20</th>${CG_PT.slice(1).map(([, , c, lim, tipo]) => `<th>${c}${tipo ? `<small>${tipo === 'max' ? '≤' : '≥'}${lim}</small>` : ''}</th>`).join('')}<th>Registró</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="nx-muted">Sin análisis todavía.</p>'}</section>
      ${pesos.length ? `<section class="nx-card"><h3>Peso caja producto terminado <small>objetivo ${fmt(CG_CAJA_KG)} kg</small></h3><div class="cg-pesos">${p.pesos.map((x) => `<span class="${cgNum(x.peso) < CG_CAJA_KG ? 'bad' : ''}" title="${esc(hhmm(x.hora))}">${fmt(cgNum(x.peso), 2)}</span>`).join('')}</div></section>` : ''}`;
  }
  /* ── Revisión de carozo por descarozadora (antes del PT) ── */
  const DESC = [1, 2, 3, 4, 5];
  const lastOf = (p) => [...p.desc, ...p.despal].sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))[0] || {};
  const cab075 = (a, p) => { const u = lastOf(p); return `<div class="nx-dgrid">${inp('lote', 'N° lote', a.lote ?? u.lote ?? '', 'inputmode="numeric"')}${inp('calidad', 'Calidad', a.calidad ?? u.calidad ?? 'Cereza fresca / congelado')}${inp('piscina', 'Piscina', a.piscina ?? u.piscina ?? 'N/A')}</div>`; };
  function openDesc(p, edit, linea) {
    const a = edit || {};
    openDialog(`<h3>${edit ? 'Corregir control' : 'Control de descarozadora'} <small>RG-CL-075</small></h3>${vozBox()}
      ${cab075(a, p)}<div class="nx-dgrid">${inp('hora', 'Hora', a.hora || nowHM(), 'type="time" required')}
      <label class="nx-f"><span>Línea (descarozadora)</span><select name="linea" required>${DESC.map((n) => `<option value="${n}" ${String(a.linea ?? linea ?? '') === String(n) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="nx-f"><span>Estado</span><select name="estado"><option value="ok" ${a.estado !== 'no' ? 'selected' : ''}>✔ Conforme</option><option value="no" ${a.estado === 'no' ? 'selected' : ''}>✘ No conforme</option></select></label></div>
      <div class="nx-dgrid">${num('conCarozo', 'Con carozo', a.conCarozo, '%')}${num('sinCarozo', 'Sin carozo', a.sinCarozo, '%')}${num('trozo', 'Trozo de carozo', a.trozo, '%')}${num('impurezas', 'Impurezas', a.impurezas, 'unid.')}${num('materia', 'Materia extraña', a.materia, 'unid.')}</div>
      <p class="nx-muted">Si dejas «Sin carozo» en blanco se calcula: 100 − con carozo − trozo.</p>
      <label class="nx-f"><span>Observación</span><textarea name="obs" rows="2" maxlength="400">${esc(a.obs || '')}</textarea></label>${motivoField(edit)}`, async (fd) => {
      const d = pick(fd, ['lote', 'calidad', 'piscina', 'hora', 'linea', 'estado', 'conCarozo', 'sinCarozo', 'trozo', 'impurezas', 'materia', 'obs']);
      for (const k of ['conCarozo', 'sinCarozo', 'trozo', 'impurezas', 'materia']) if (d[k] !== undefined && cgNum(d[k]) === null) throw new Error(`${k}: valor no numérico.`);
      if (d.conCarozo === undefined) d.conCarozo = '0'; if (d.trozo === undefined) d.trozo = '0';
      if (d.sinCarozo === undefined) d.sinCarozo = String(Math.max(0, 100 - cgNum(d.conCarozo) - cgNum(d.trozo))).replace('.', ',');
      d.total = '100';
      await push('desc', p.proceso, { ...d, fecha: p.head.fecha }, needMotivo(fd, edit));
    }, edit ? 'Guardar corrección' : 'Guardar control');
    bindVoz();
  }
  function openDespal(p, edit) {
    const a = edit || {};
    openDialog(`<h3>${edit ? 'Corregir control' : 'Control de despalilladora'} <small>RG-CL-075</small></h3>${vozBox()}
      ${cab075(a, p)}<div class="nx-dgrid">${inp('hora', 'Hora', a.hora || nowHM(), 'type="time" required')}${inp('linea', 'Línea', a.linea ?? '', 'inputmode="numeric" required')}</div>
      <div class="nx-dgrid">${num('conPedicelo', 'Con pedicelo', a.conPedicelo, '%')}${num('sinPedicelo', 'Sin pedicelo', a.sinPedicelo, '%')}</div>
      <p class="nx-muted">Si dejas «Sin pedicelo» en blanco se calcula: 100 − con pedicelo.</p>
      <label class="nx-f"><span>Observación</span><textarea name="obs" rows="2" maxlength="400">${esc(a.obs || '')}</textarea></label>${motivoField(edit)}`, async (fd) => {
      const d = pick(fd, ['lote', 'calidad', 'piscina', 'hora', 'linea', 'conPedicelo', 'sinPedicelo', 'obs']);
      if (d.conPedicelo === undefined || cgNum(d.conPedicelo) === null) throw new Error('Anota el % con pedicelo.');
      if (d.sinPedicelo === undefined) d.sinPedicelo = String(Math.max(0, 100 - cgNum(d.conPedicelo))).replace('.', ',');
      d.total = '100';
      await push('despal', p.proceso, { ...d, fecha: p.head.fecha }, needMotivo(fd, edit));
    }, edit ? 'Guardar corrección' : 'Guardar control');
    bindVoz();
  }
  function openCarozo(p, edit) {
    const a = edit || {};
    openDialog(`<h3>${edit ? 'Corregir revisión de carozo' : 'Revisión de carozo'} <small>por descarozadora</small></h3>${vozBox()}
      <p class="nx-muted">Unidades de carozo encontradas en cada descarozadora, antes de producto terminado. Deja en blanco la que no se revisó.</p>
      <div class="nx-dgrid">${inp('hora', 'Hora', a.hora || nowHM(), 'type="time" required')}</div>
      <div class="nx-dgrid cg-desc">${DESC.map((n) => num('d' + n, 'Descarozadora ' + n, a['d' + n], 'unid.')).join('')}</div>
      <label class="nx-f"><span>Observación</span><textarea name="obs" rows="2" maxlength="400">${esc(a.obs || '')}</textarea></label>${motivoField(edit)}`, async (fd) => {
      const d = pick(fd, ['hora', 'obs', ...DESC.map((n) => 'd' + n)]);
      if (!DESC.some((n) => d['d' + n] !== undefined)) throw new Error('Anota al menos una descarozadora.');
      for (const n of DESC) if (d['d' + n] !== undefined && cgNum(d['d' + n]) === null) throw new Error(`Descarozadora ${n}: valor no numérico.`);
      await push('carozo', p.proceso, { ...d, fecha: p.head.fecha }, needMotivo(fd, edit));
      tab = 'caro';
    }, edit ? 'Guardar corrección' : 'Guardar revisión');
    bindVoz();
  }
  function caroHtml(p) {
    const w = W(), rows = p.carozos;
    const tot = DESC.map((n) => rows.reduce((s, r) => s + (cgNum(r['d' + n]) ?? 0), 0));
    const revis = DESC.map((n) => rows.filter((r) => cgNum(r['d' + n]) !== null).length);
    const max = Math.max(...tot, 1), peor = tot.indexOf(Math.max(...tot));
    return `${w ? `<div class="cg-add"><button type="button" class="nx-btn nx-primary" id="cgAddCaro">+ Revisión de carozo</button></div>` : ''}
      ${rows.length ? `<section class="nx-card"><h3>Carozo por descarozadora <small>total del día · ${rows.length} revisión(es)</small></h3><div class="cg-dz">${DESC.map((n, i) => `<div class="${i === peor && tot[i] > 0 ? 'hot' : ''}"><b>${fmt(tot[i])}</b><i style="height:${Math.max(4, tot[i] / max * 100)}%"></i><span>D${n}</span><small>${revis[i]} rev.</small></div>`).join('')}</div></section>
      <section class="nx-card"><h3>Revisiones</h3><div class="nx-tablewrap"><table class="nx-table"><thead><tr><th>Hora</th>${DESC.map((n) => `<th>D${n}</th>`).join('')}<th>Total</th><th>Observación</th><th>Registró</th><th></th></tr></thead><tbody>${rows.map((r) => { const t = DESC.reduce((s, n) => s + (cgNum(r['d' + n]) ?? 0), 0); return `<tr><td>${esc(hhmm(r.hora))}</td>${DESC.map((n) => `<td>${cgNum(r['d' + n]) === null ? '—' : fmt(cgNum(r['d' + n]))}</td>`).join('')}<td><b>${fmt(t)}</b></td><td>${esc(r.obs || '')}</td><td class="nx-muted">${esc(r.by || '')}${r.editado ? ' · editado' : ''}</td><td><button type="button" class="nx-link" data-caroimg="${esc(r.id)}">🖼 Imagen</button> ${w ? `<button type="button" class="nx-link" data-caroed="${esc(r.id)}">Corregir</button> <button type="button" class="nx-link bad" data-caroan="${esc(r.id)}">Anular</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div></section>`
      : '<section class="nx-card"><p class="nx-muted">Sin revisiones de carozo en este día. Toca «+ Revisión de carozo» y anota cuántos carozos tiene cada descarozadora.</p></section>'}`;
  }
  function tinasHtml(p) {
    const w = W();
    const last = Object.keys(CG_TINAS).map((n) => [n, [...p.tinas].reverse().find((m) => String(m.tina) === n)]);
    return `<div class="cg-tinas">${last.map(([n, m]) => { const ev = m ? cgTinaEval(m) : null; return `<button type="button" class="cg-tina ${!ev || ev.ok === null ? '' : ev.ok ? 'ok' : 'bad'}" data-tn="${n}" ${w ? '' : 'disabled'}><b>Tina ${n}</b><span>${CG_TINAS[n].quim === 'peracetico' ? 'Peracético' : 'Ascórbico'}</span><em>${m ? `${esc(hhmm(m.hora))} · ${ev.ok === null ? 'sin dato' : ev.ok ? 'OK' : 'Rechazada'}` : 'Sin medir'}</em></button>`; }).join('')}</div>
      ${w ? `<div class="cg-add"><button type="button" class="nx-btn nx-primary" id="cgAddTina">+ Medición</button><button type="button" class="nx-btn" id="cgAddRef">+ Refuerzo / adición</button></div>` : ''}
      <section class="nx-card"><h3>Mediciones PPM <small>RG-CL-079</small></h3>${p.tinas.length ? `<div class="nx-tablewrap"><table class="nx-table"><thead><tr><th>Hora</th><th>Tina</th><th>Ascórbico</th><th>Peracético</th><th>pH</th><th>Resultado</th><th>Registró</th><th></th></tr></thead><tbody>${p.tinas.map((m) => { const ev = cgTinaEval(m); return `<tr><td>${esc(hhmm(m.hora))}</td><td>Tina ${esc(m.tina)}</td><td>${cgNum(m.gotas) === null ? '—' : esc(m.gotas) + ' gotas'}</td><td>${cgNum(m.peracetico) === null ? '—' : fmt(cgNum(m.peracetico)) + ' ppm'}</td><td>${fmt(cgNum(m.ph), 2)}</td><td>${badge(ev.ok)}${ev.motivos.length ? `<small class="cg-why">${esc(ev.motivos.join(' · '))}</small><small class="cg-do">👉 ${esc(cgAccion(m))}</small>` : ''}</td><td class="cg-by">${esc(m.by || '')}${m.editado ? ' · editado' : ''}</td><td>${acts('tina', m)}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="nx-muted">Sin mediciones todavía. Toca una tina para medirla.</p>'}</section>
      ${p.refuerzos.length ? `<section class="nx-card"><h3>Refuerzos y adiciones</h3><ul class="cg-ref">${p.refuerzos.map((r) => `<li><time>${esc(hhmm(r.hora))}</time><b>${r.tina === 'bins' ? 'Bins de bandejas' : 'Tina ' + esc(r.tina)}</b><span>${esc(r.cantidad)} · ${esc(r.quimico)}</span><em>${esc(r.by || '')}</em>${W() ? `<button type="button" class="nx-link bad" data-an="refuerzo:${esc(r.id)}">Anular</button>` : ''}</li>`).join('')}</ul></section>` : ''}`;
  }
  function mpHtml(p) {
    return `${W() ? `<div class="cg-add"><button type="button" class="nx-btn nx-primary" id="cgAddMp">+ Recepción</button></div>` : ''}
      ${p.mp.length ? p.mp.map((a) => { const ev = cgMpEval(a), dec = p.decisiones?.[a.id]; const final = !ev.ok ? false : ev.gerencia ? (dec ? dec.decision === 'aprobado' : null) : true; return `<section class="nx-card cg-mp"><div class="cg-mp-h"><div><b>${esc(a.productor || '—')}</b><span>${esc(hhmm(a.hora))}${a.guia ? ' · ' + esc(a.guia) : ''}${a.variedad ? ' · ' + esc(a.variedad) : ''}</span></div>${final === null ? '<span class="cg-b warn">Espera Calidad</span>' : badge(final)}</div>
        ${ev.gerencia && ev.ok ? `<div class="cg-ger">${dec ? `<b>${dec.decision === 'aprobado' ? '✔ Aprobado' : '✘ Rechazado'} por Calidad</b><span>${esc(dec.autoriza || '')}${dec.motivo ? ' · ' + esc(dec.motivo) : ''} · ${esc(hhmm(dec.hora || ''))}</span>` : `<b>Brix ${fmt(cgNum(a.brix))}° sobre 16°: decide Calidad</b><span>Mientras tanto, la fruta queda retenida.</span>${W() ? `<button type="button" class="nx-btn nx-primary" data-ger="${esc(a.id)}">Registrar decisión de Calidad</button>` : ''}`}</div>` : ''}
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
    q('#cgAddCaro') && (q('#cgAddCaro').onclick = () => openCarozo(p));
    b.querySelectorAll('[data-caroimg]').forEach((x) => x.onclick = () => { const r = p.carozos.find((c) => c.id === x.dataset.caroimg); if (r) imagenDialog(`Revision carozo ${dmy(p.head.fecha)}${r.hora ? ' ' + hhmm(r.hora).replace(':', 'h') : ''}`, (o) => cgCaroCardSvg(p.head, r, o)); });
    b.querySelectorAll('[data-caroed]').forEach((x) => x.onclick = () => openCarozo(p, p.carozos.find((r) => r.id === x.dataset.caroed)));
    b.querySelectorAll('[data-caroan]').forEach((x) => x.onclick = () => anular(p, p.carozos.find((r) => r.id === x.dataset.caroan), 'revisión de carozo'));
    q('#cgAddMp') && (q('#cgAddMp').onclick = () => openMp(p));
    b.querySelectorAll('[data-tn]').forEach((x) => x.onclick = () => openTina(p, null, x.dataset.tn));
    const find = (list, id) => list.find((r) => r.id === id);
    b.querySelectorAll('[data-ed]').forEach((x) => x.onclick = () => { const [k, id] = x.dataset.ed.split(':'); if (k === 'pt') openPt(p, find(p.pt, id)); if (k === 'tina') openTina(p, find(p.tinas, id)); if (k === 'mp') openMp(p, find(p.mp, id)); });
    b.querySelectorAll('[data-an]').forEach((x) => x.onclick = () => { const [k, id] = x.dataset.an.split(':'); const l = { pt: p.pt, tina: p.tinas, mp: p.mp, refuerzo: p.refuerzos }[k]; anular(p, find(l, id), { pt: 'análisis', tina: 'medición', mp: 'recepción', refuerzo: 'refuerzo' }[k]); });
    b.querySelectorAll('[data-x]').forEach((x) => x.onclick = () => void exportar(p, x.dataset.x, x));
    b.querySelectorAll('[data-ger]').forEach((x) => x.onclick = () => openDecision(p, x.dataset.ger));
    b.querySelectorAll('[data-ptimg]').forEach((x) => x.onclick = () => { const a = find(p.pt, x.dataset.ptimg); if (a) imagenDialog(`Producto terminado ${dmy(p.head.fecha)}${a.hora ? ' ' + hhmm(a.hora).replace(':', 'h') : ''}`, (o) => cgPtCardSvg(p.head, a, o)); });
  }

  /* 17-12-2026 · Histórico de la semana en Excel: un libro .xlsx hecho a mano (sin dependencias nuevas, usa el JSZip ya cargado). */
  function xlsxBook(sheets) {
    const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
    const colRef = (n) => { let r = '', k = n + 1; while (k > 0) { const m = (k - 1) % 26; r = String.fromCharCode(65 + m) + r; k = (k - m - 1) / 26 | 0; } return r; };
    const sheetXml = (rows) => {
      const body = rows.map((row, r) => `<row r="${r + 1}">${row.map((v, c) => {
        const ref = colRef(c) + (r + 1), st = r === 0 ? ' s="1"' : '';
        if (v === null || v === undefined || v === '') return `<c r="${ref}"${st}/>`;
        if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${st}><v>${v}</v></c>`;
        return `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
      }).join('')}</row>`).join('');
      return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body}</sheetData></worksheet>`;
    };
    const zip = new (api.JSZip())();
    zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`);
    zip.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
    zip.file('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((sh, i) => `<sheet name="${esc(String(sh.name).slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`);
    zip.file('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
    zip.file('xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="1"><fill><patternFill patternType="none"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0"/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>`);
    sheets.forEach((sh, i) => zip.file(`xl/worksheets/sheet${i + 1}.xml`, sheetXml(sh.rows)));
    return zip;
  }
  /** Reúne los últimos 7 días de cereza congelada en hojas de Excel. */
  function semanaSheets() {
    const hoy = today(), base = new Date(hoy + 'T12:00:00'); base.setDate(base.getDate() - 6);
    const desde = base.toISOString().slice(0, 10);
    const dd = dias().filter((p) => !p.virtual && (p.head.fecha || '') >= desde && (p.head.fecha || '') <= hoy).sort((a, b) => String(a.head.fecha).localeCompare(String(b.head.fecha)));
    const quien = (x) => String(x || '').replace(/\s*✍$/, '').replace(/\s*\(transcrito[^)]*\)/i, '').trim();
    const n = (v) => { const x = cgNum(v); return x === null ? '' : x; };
    const F = (p) => dmy(p.head.fecha), donde = (t) => t === 'bins' ? 'Bins de bandejas' : /^\d+$/.test(String(t)) ? `Tina ${t}` : (t || '');
    const S = { resumen: [['Fecha', 'Cliente', 'Lote', 'Recepciones', 'Tinas', 'Refuerzos', 'Descaroz.', 'Despalill.', 'Prod. terminado', 'Fuera de norma']],
      rec: [['Fecha', 'Hora', 'Cliente', 'Productor', '°Brix', 'Calibre mayor (mm)', 'Defecto principal', 'Defecto %', 'Calidad', 'Decisión', 'Registró']],
      tinas: [['Fecha', 'Hora', 'Tina', 'Químico', 'Concentración', 'Unidad', 'pH', 'Estado', 'Registró']],
      ref: [['Fecha', 'Hora', 'Dónde', 'Cantidad', 'Químico', 'Registró']],
      desc: [['Fecha', 'Hora', 'Descarozadora', 'Con carozo %', 'Sin carozo %', 'Trozo %', 'Impurezas', 'Materia extraña', 'Estado', 'Registró']],
      despal: [['Fecha', 'Hora', 'Línea', 'Con pedicelo %', 'Sin pedicelo %', 'Registró']],
      pt: [['Fecha', 'Hora', 'Línea', '°Brix', '>20 mm %', 'Pedicelo', 'Carozo', 'Desv. color %', 'Sobremaduro %', 'Inmaduro %', 'Aplastado %', 'Oxidación', 'Estado', 'Registró']] };
    for (const p of dd) {
      const rc = recsDia(p), ptFuera = p.pt.filter((a) => cgPtEval(a).length).length, descFuera = (p.desc || []).filter((r) => descEval(r).length).length;
      S.resumen.push([F(p), p.head.cliente || '', p.head.loteCliente || '', rc.length, p.tinas.length, (p.refuerzos || []).length, (p.desc || []).length, (p.despal || []).length, p.pt.length, ptFuera + descFuera]);
      for (const r of rc) { const R = recResumen(r); S.rec.push([F(p), hhmm(r.hora), p.head.cliente || '', r.productor || '', n(R.brix), R.top ? n(R.top[2]) : '', R.conDef[0] ? R.conDef[0][1] : '', R.conDef[0] ? n(R.conDef[0][2]) : '', R.gerencia ? 'Sí' : 'No', r.decision ? (r.decision.decision === 'aprobado' ? 'Aprobada' : 'Rechazada') : '', quien(r.by)]); }
      for (const m of p.tinas) { const t = cgTinasDe(m.fecha)[m.tina] || {}, perac = t.quim === 'peracetico'; const ev = cgTinaEval(m); S.tinas.push([F(p), hhmm(m.hora), m.tina, cgQuim(t), perac ? n(m.peracetico) : n(m.gotas), perac ? 'ppm' : t.quim === 'ascorbico' ? 'gotas' : '', n(m.ph), ev.ok === false ? 'Fuera' : ev.ok ? 'En rango' : '', quien(m.by)]); }
      for (const r of (p.refuerzos || [])) S.ref.push([F(p), hhmm(r.hora), donde(r.tina), r.cantidad || '', r.quimico || '', quien(r.by)]);
      for (const r of (p.desc || [])) { const f = descEval(r); S.desc.push([F(p), hhmm(r.hora), 'D' + (r.linea ?? ''), n(r.conCarozo), n(r.sinCarozo), n(r.trozo), n(r.impurezas), n(r.materia), f.length ? 'Fuera de norma' : 'En norma', quien(r.by)]); }
      for (const r of (p.despal || [])) S.despal.push([F(p), hhmm(r.hora), r.linea ?? '', n(r.conPedicelo), n(r.sinPedicelo), quien(r.by)]);
      for (const a of p.pt) { const f = cgPtEval(a); S.pt.push([F(p), hhmm(a.hora), a.linea ?? '', n(a.brix), n(a.cal20), n(a.pedicelo), n(a.carozo), n(a.color), n(a.sobremaduro), n(a.inmaduro), n(a.aplastado), a.oxidacion === 'si' ? 'Tiene' : a.oxidacion === 'no' ? 'No' : '', f.length ? 'Fuera de norma' : 'En norma', quien(a.by)]); }
    }
    return { desde, hoy, dias: dd.length, sheets: [
      { name: 'Resumen', rows: S.resumen }, { name: 'Recepciones', rows: S.rec }, { name: 'Tinas', rows: S.tinas },
      { name: 'Refuerzos', rows: S.ref }, { name: 'Descarozadoras', rows: S.desc }, { name: 'Despalilladora', rows: S.despal }, { name: 'Producto terminado', rows: S.pt } ] };
  }
  async function exportSemana(btn) {
    const old = btn.textContent; btn.disabled = true; btn.textContent = 'Preparando…';
    try {
      if (!api.JSZip()) throw new Error('No se cargó la herramienta de Excel. Abre la app con conexión.');
      const { desde, hoy, dias, sheets } = semanaSheets();
      if (!dias) throw new Error('No hay procesos de cereza congelada en los últimos 7 días.');
      const zip = xlsxBook(sheets), out = await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      api.download(out, `Cereza-congelada_semana_${desde}_a_${hoy}.xlsx`);
    } catch (e) { alert(e.message || String(e)); } finally { btn.disabled = false; btn.textContent = old; }
  }
  async function exportar(p, kind, btn) {
    if (kind === 'semana') return exportSemana(btn);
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
      ${Object.entries(CG_TINAS).map(([n, t]) => { const e = est[n]; return `<tr><td><b>Tina ${n}</b></td><td>${EST_TINA[n] + 1}. ${esc(CG_ESTACIONES[EST_TINA[n]])}</td><td>${esc(t.dosis)}</td><td>${cgRango(t)}${t.ph ? ` · pH ${fmt(t.ph[0])}–${fmt(t.ph[1])}` : ''}${t.brix ? ` · Brix ${fmt(t.brix[0])}–${fmt(t.brix[1])}` : ''}</td><td>${e ? esc(e.texto) : '—'}</td><td>${e ? badge(e.estado === 'idle' ? null : e.estado === 'ok') : '<span class="cg-b na">Sin medir</span>'}</td></tr>`; }).join('')}</tbody></table></div>
      <p class="nx-muted">La maqueta 3D de arriba muestra la línea completa; cada tina se pinta con su última medición (verde aprobada, roja rechazada).</p></section>`;
  }
  function bindLinea() {}
  function guiaHtml() {
    return `<section class="nx-card cg-guia"><h3>Medir ácido ascórbico <small>Kit Hanna HI3850</small></h3>
      <div class="cg-frascos"><div><i>1</i><b>HI3850A-0</b><span>1 ml</span></div><div><i>2</i><b>Almidón</b><span>Starch indicator · 4 gotas</span></div><div><i>3</i><b>HI3850C-0</b><span>se cuenta gota a gota</span></div></div>
      <ol class="cg-etapas"><li><b>Toma 50 ml de muestra</b> del agua de la tina.</li><li><b>Agrega 1 ml de HI3850A-0</b> (frasco 1) y <b>4 gotas de almidón</b> (frasco 2). Mezcla.</li><li><b>Agrega gotas de HI3850C-0</b> (frasco 3) una por una, contando, hasta que cambie el color.</li><li><b>Anota el número de gotas.</b> Lo correcto es entre ${CG_GOTAS[0]} y ${CG_GOTAS[1]} gotas (${CG_ASC_PPM[0].toLocaleString('es-CL')} a ${CG_ASC_PPM[1].toLocaleString('es-CL')} ppm). <b>Si da menos, está bajo</b>: hay que agregar un poco más de ácido ascórbico a la tina.</li></ol>
      <div class="cg-counter"><p>Contador de gotas</p><b id="cgDrops">0</b><div><button type="button" class="nx-btn" id="cgDropMinus">− 1</button><button type="button" class="nx-btn nx-primary cg-big" id="cgDropPlus">+ 1 gota</button><button type="button" class="nx-btn" id="cgDropReset">Reiniciar</button></div><p id="cgDropMsg" class="nx-muted">Toca «+ 1 gota» cada vez que cae una.</p></div></section>`;
  }
  function bindGuia() {
    let n = 0; const show = () => { q('#cgDrops').textContent = n; q('#cgDropMsg').textContent = n === 0 ? 'Toca «+ 1 gota» cada vez que cae una.' : n < CG_GOTAS[0] ? `Si cambió de color ahora: ${n} gotas → BAJO, agregar ascórbico.` : n > CG_GOTAS[1] ? `${n} gotas → ALTO (máx. ${CG_GOTAS[1]}).` : `${n} gotas → OK (${CG_GOTAS[0]}–${CG_GOTAS[1]}).`; };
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
  { const vw = host.closest('.view'); if (vw) new MutationObserver(() => { if (vw.classList.contains('active-view') && !q('#cg3d').hidden && !v3 && !v3loading) update3d(dia()); }).observe(vw, { attributes: true, attributeFilter: ['class'] }); }
  window.addEventListener('online', () => { err = ''; void pull(); if (!v3 && !v3loading && !q('#cg3d').hidden) update3d(dia()); });
  setInterval(() => { if (pendingOwn().length) void syncOut(); if (host.closest('.view')?.classList.contains('active-view')) void pull(); }, 10000);
  void loadLocal();
  return { refresh: () => { void loadLocal().then(render); void pull(); render(); }, summary, sync: () => pull() };
}
