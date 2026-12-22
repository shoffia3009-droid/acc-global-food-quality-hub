// 21-12-2026 · Proceso Almendra sin cáscara (en alcance BRC).
// Registros: RG-CL-026 (proceso / producto terminado) y RG-CL-105 (impurezas del proceso).
// Mismo camino que Cereza congelada: en vivo, offline, dictado, foto, imagen a WhatsApp.
// La versión del formato se estampa en cada registro (control documental BRC v9).
import { vozNumeros } from './voz.js?v=20261222-s10';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => { if (v === null || v === undefined || String(v).trim() === '') return null; const n = Number(String(v).replace('%', '').replace(',', '.').trim()); return Number.isFinite(n) ? n : null; };
const fmt = (v, d = 1) => v === null || v === undefined || !Number.isFinite(+v) ? '—' : (+v).toFixed(d).replace('.', ',');
const hhmm = (s) => { const m = String(s ?? '').match(/(\d{1,2}):(\d{2})/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : String(s ?? ''); };
const dmy = (iso) => /^\d{4}-\d{2}-\d{2}/.test(iso || '') ? `${iso.slice(8, 10)}-${iso.slice(5, 7)}-${iso.slice(0, 4)}` : '—';
const procKey = (s) => String(s ?? '').trim().replace(/\s+/g, ' ');

// Versión vigente de cada formato (lista maestra RG-PL-001, hoja 2-dic-26).
export const ALM_VER = { pt: { cod: 'RG-CL-026', v: '6' }, imp: { cod: 'RG-CL-105', v: '2' } };

// Unidades en 100 g: se cuentan varias submuestras. Se guardan separadas por espacio.
export const uni100List = (s) => String(s ?? '').split(/[\s,;]+/).map(num).filter((x) => x !== null);
export const uni100Avg = (s) => { const l = uni100List(s); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : null; };

// Defectos de la planilla RG-CL-026 (se registran en gramos sobre la muestra).
export const ALM_LEVES = [['gemelas', 'Gemelas'], ['deshidratadaLeve', 'Deshidratada leve'], ['deshidratadaGrave', 'Deshidratada grave'], ['goma', 'Goma'], ['puntaGoma', 'Punta goma'], ['fueraColor', 'Fuera de color'], ['mancha', 'Mancha'], ['mezclaVariedad', 'Mezcla de variedad'], ['rayadasLeves', 'Rayadas leves'], ['rayadasGraves', 'Rayadas graves'], ['partidas', 'Partidas']];
export const ALM_GRAVES = [['hongoInactivo', 'Hongo inactivo'], ['hongoActivo', 'Hongo activo'], ['danoInsecto', 'Daño de insecto'], ['rancidez', 'Rancidez']];
export const ALM_DEF = [...ALM_LEVES, ...ALM_GRAVES];
export const HUM_MIN = 5, HUM_MAX = 6;

// Fichas técnicas / normas (límites por cliente). Nestlé de su ficha; USDA de la norma oficial de grados de almendra sin cáscara (Almond Board / USDA).
export const FT_NESTLE = { l: 'Nestlé', det: 'Almendra entera 100-115 u/100g, cruda', uni100: [100, 115], humedadMax: 6, calibreMm: [11, 12], totalDefMax: 5, splitBroken: 1, doubles: 3, chipScratch: 3, oily: 3, particles: 0.1, otherMinor: 1 };
export const USDA_GRADOS = {
  fancy: { l: 'U.S. Fancy', dissimilar: 5, doubles: 3, chipScratch: 5, foreign: 0.05, particles: 0.1, splitBroken: 1, other: 2, serious: 1 },
  extra1: { l: 'U.S. Extra No. 1', dissimilar: 5, doubles: 5, chipScratch: 5, foreign: 0.05, particles: 0.1, splitBroken: 1, other: 4, serious: 1.5 },
  no1: { l: 'U.S. No. 1 (Supreme)', dissimilar: 5, doubles: 15, chipScratch: 10, foreign: 0.05, particles: 0.1, splitBroken: 1, other: 5, serious: 1.5 },
  select: { l: 'U.S. Select Sheller Run', dissimilar: 5, doubles: 15, chipScratch: 20, foreign: 0.1, particles: 0.1, splitBroken: 5, other: 3, serious: 2 },
  standard: { l: 'U.S. Standard Sheller Run', dissimilar: 5, doubles: 25, chipScratch: 35, foreign: 0.2, particles: 0.1, splitBroken: 15, other: 3, serious: 2 },
};
export const ftNames = (h) => { const n = []; if (h.ftNestle) n.push('Nestlé'); if (h.ftUsda && USDA_GRADOS[h.ftUsda]) n.push(USDA_GRADOS[h.ftUsda].l); return n; };

// La muestra de almendra es de 500 g: % de defecto = gramos / 500 * 100.
export const ALM_MUESTRA_G = 500;
export const almPct = (g) => { const n = num(g); return n === null ? null : n / ALM_MUESTRA_G * 100; };
// Límite más estricto entre las fichas aplicadas, para un parámetro.
export function almLimite(h, key) {
  const vals = [];
  if (h.ftNestle) { const m = { splitBroken: FT_NESTLE.splitBroken, doubles: FT_NESTLE.doubles, chipScratch: FT_NESTLE.chipScratch, total: FT_NESTLE.totalDefMax }[key]; if (m != null) vals.push(m); }
  if (h.ftUsda && USDA_GRADOS[h.ftUsda]) { const g = USDA_GRADOS[h.ftUsda]; const m = { splitBroken: g.splitBroken, doubles: g.doubles, chipScratch: g.chipScratch, total: g.other }[key]; if (m != null) vals.push(m); }
  return vals.length ? Math.min(...vals) : null;
}
// ¿Algún defecto clave fuera de la ficha? (para marcar el registro)
export function almFueraFicha(h, a) {
  if (!ftNames(h).length) return [];
  const ray = (num(a.rayadasLeves) || 0) + (num(a.rayadasGraves) || 0);
  const checks = [['Defectos totales', almPct(almTotalDef(a)), almLimite(h, 'total')], ['Partidas', almPct(a.partidas), almLimite(h, 'splitBroken')], ['Gemelas', almPct(a.gemelas), almLimite(h, 'doubles')], ['Rayadas', ray / ALM_MUESTRA_G * 100, almLimite(h, 'chipScratch')]];
  return checks.filter(([, pct, lim]) => lim != null && pct != null && pct > lim).map(([l]) => l);
}

export const almTotalDef = (a) => ALM_DEF.reduce((s, [k]) => s + (num(a[k]) || 0), 0);
export const almHumOut = (a) => { const h = num(a.humedadPepa); return h !== null && (h < HUM_MIN || h > HUM_MAX); };

// ───────────────────────── Imagen para WhatsApp (RG-CL-026) ─────────────────────────
export function almPtCardSvg(h = {}, a = {}, { foto = null, logo = null, font = null } = {}) {
  const W = 1080, P = 54, O = '#c8202e', RED = '#e8213f', GREEN = '#1f9d55', INK = '#121212';
  const HF = "AntonCard,Impact,'Arial Black',sans-serif", TF = "'Segoe UI',Roboto,Arial,sans-serif";
  const T = (x, y, s, size, { fam = TF, w = 800, fill = INK, anchor = 'start', ls = 0 } = {}) => `<text x="${x}" y="${y}" font-family="${fam}" font-weight="${w}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${s}</text>`;
  const hum = num(a.humedadPepa), humOut = almHumOut(a);
  const u100 = uni100Avg(a.uni100g), u100n = uni100List(a.uni100g).length;
  const u100Lim = h.ftNestle, u100Bad = u100Lim && u100 !== null && (u100 < FT_NESTLE.uni100[0] || u100 > FT_NESTLE.uni100[1]);
  const metrics = [
    { l: 'Humedad pepa', v: hum === null ? '—' : fmt(hum), u: '%', rango: `${HUM_MIN}–${HUM_MAX}%`, bad: humOut },
    { l: 'Calibre', v: a.calibre ? esc(a.calibre) : '—', u: '', rango: 'informado' },
    { l: 'Unidades x onza', v: num(a.unidadesOnza) === null ? '—' : fmt(num(a.unidadesOnza)), u: ' u', rango: 'informado' },
    { l: 'Unidades en 100 g', v: u100 === null ? '—' : fmt(u100), u: ' u', rango: u100Lim ? `${FT_NESTLE.uni100[0]}–${FT_NESTLE.uni100[1]}${u100n ? ` · prom. ${u100n}` : ''}` : (u100n ? `prom. de ${u100n}` : 'informado'), bad: u100Bad },
  ];
  const parts = []; let y = 0; const HH = 470;
  parts.push(foto ? `<image href="${foto}" x="0" y="0" width="${W}" height="${HH}" preserveAspectRatio="xMidYMid slice"/><rect width="${W}" height="${HH}" fill="#1a1206" fill-opacity=".5"/>` : `<rect width="${W}" height="${HH}" fill="url(#abg)"/><circle cx="${W * .82}" cy="${HH * .3}" r="360" fill="url(#aglow)"/>`);
  parts.push(logo ? `<image href="${logo}" x="${P}" y="42" height="60" width="260" preserveAspectRatio="xMinYMid meet"/>` : T(P, 92, 'ACC Global Food', 36, { fill: '#fff' }));
  parts.push(`<rect x="${W - P - 430}" y="50" width="430" height="58" rx="29" fill="#2a1403" fill-opacity=".75" stroke="#ffcfa6" stroke-opacity=".7" stroke-width="2"/>${T(W - P - 215, 89, '🌰  ALMENDRA SIN CÁSCARA', 23, { fill: '#ffe6cf', anchor: 'middle', ls: 2 })}`);
  parts.push(`<rect x="${P}" y="${HH - 250}" width="10" height="44" fill="${O}"/>${T(P + 26, HH - 216, `CONTROL DE PROCESO · ${ALM_VER.pt.cod} v${ALM_VER.pt.v}`, 28, { fill: '#fff', ls: 3 })}
    ${T(P - 4, HH - 118, 'PRODUCTO', 96, { fam: HF, w: 400, fill: '#fff' })}${T(P - 4, HH - 28, 'TERMINADO', 96, { fam: HF, w: 400, fill: O })}`);
  const aprob = /aprob|^a$/i.test(a.condicion || ''), rech = /rech|^r$/i.test(a.condicion || '');
  const sx = W - P - 140, sy = HH - 150, ok = aprob || (!rech && !humOut);
  parts.push(`<circle cx="${sx}" cy="${sy}" r="118" fill="#0d0d0d" fill-opacity=".55"/><circle cx="${sx}" cy="${sy}" r="96" fill="none" stroke="${ok ? GREEN : RED}" stroke-width="12"/>
    ${T(sx, sy + 18, ok ? '✔' : '✕', 80, { fam: HF, w: 400, fill: ok ? '#7be0a5' : '#ff6b81', anchor: 'middle' })}${T(sx, sy + 58, ok ? 'APROBADO' : 'RECHAZADO', 22, { fill: '#fff', anchor: 'middle', ls: 3 })}`);
  y = HH; parts.push(`<rect x="0" y="${y}" width="${W}" height="12" fill="${O}"/>`); y += 12;
  const cab = [['Productor', a.productor], ['Producto', a.producto], ['Lote', a.lote], ['Fecha', dmy(a.fecha || h.fecha)], ['Hora', a.hora ? hhmm(a.hora) : ''], ['Mercado', a.mercado], ['Ficha técnica', ftNames(h).join(' · ')]].filter((r) => r[1]);
  const cols = 3, rows = Math.ceil(cab.length / cols), cellH = 76, cabH = rows * cellH + 16;
  const trunc = (t, n) => { t = String(t); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  parts.push(`<rect x="${P}" y="${y + 16}" width="${W - 2 * P}" height="${cabH}" rx="18" fill="#f4f2ee"/>`);
  const cw0 = (W - 2 * P - 56) / cols;
  cab.forEach((r, i) => { const col = i % cols, row = Math.floor(i / cols), bx = P + 28 + col * cw0, by = y + 16 + 22 + row * cellH; parts.push(`${T(bx, by, esc(r[0]).toUpperCase(), 16, { fill: '#9a9a9a', ls: 1 })}${T(bx, by + 30, esc(trunc(r[1], 22)), 24, { w: 700 })}`); });
  y += cabH + 40;
  parts.push(`<rect x="${P}" y="${y}" width="12" height="40" rx="3" fill="${O}"/>${T(P + 28, y + 36, 'RESULTADOS DE LA MUESTRA', 44, { fam: HF, w: 400 })}`); y += 66;
  const cw = (W - 2 * P - 30) / 2, ch = 150;
  metrics.forEach((m, n) => { const mx = P + (n % 2) * (cw + 30), my = y + Math.floor(n / 2) * (ch + 18), bad = m.bad;
    parts.push(`<rect x="${mx}" y="${my}" width="${cw}" height="${ch}" rx="24" fill="${bad ? 'url(#arg)' : '#fff'}" stroke="#ececec" stroke-width="${bad ? 0 : 2}"/>
      ${T(mx + 30, my + 46, esc(m.l).toUpperCase(), 19, { fill: bad ? '#ffe3e7' : '#8a8a8a', ls: 1 })}
      ${T(mx + 28, my + 112, `${m.v}<tspan font-size="34">${m.u}</tspan>`, 72, { fam: HF, w: 400, fill: bad ? '#fff' : INK })}
      ${T(mx + cw - 30, my + 108, m.rango, 20, { fill: bad ? '#fff' : '#9a9a9a', anchor: 'end', w: 700 })}`); });
  y += Math.ceil(metrics.length / 2) * (ch + 18) + 28;
  parts.push(`<rect x="${P}" y="${y}" width="12" height="40" rx="3" fill="${O}"/>${T(P + 28, y + 36, 'DEFECTOS (GRAMOS)', 44, { fam: HF, w: 400 })}`); y += 62;
  const colW = (W - 2 * P - 30) / 2, rowH = 46;
  const drawCol = (x, titulo, list) => { let yy = y; parts.push(`<rect x="${x}" y="${yy}" width="${colW}" height="${rowH * list.length + 58}" rx="22" fill="#fafafa" stroke="#ececec" stroke-width="2"/>`);
    parts.push(T(x + 26, yy + 40, titulo, 22, { fam: HF, w: 400, fill: '#555', ls: 1 })); yy += 58;
    list.forEach(([k, l]) => { const v = num(a[k]); parts.push(`${T(x + 26, yy + 30, esc(l), 23, { w: 600, fill: '#333' })}${T(x + colW - 26, yy + 30, a[k] == null || a[k] === '' ? '—' : fmt(v, 3), 24, { anchor: 'end', w: 800, fill: v > 0 ? INK : '#bbb' })}`); yy += rowH; });
    return yy; };
  const y1 = drawCol(P, 'LEVES', ALM_LEVES), y2 = drawCol(P + colW + 30, 'GRAVES', ALM_GRAVES);
  y = Math.max(y1, y2) + 24;
  const total = almTotalDef(a);
  parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="96" rx="22" fill="${INK}"/>
    ${T(P + 34, y + 42, 'TOTAL DEFECTOS', 22, { fill: '#bdbdbd', ls: 2 })}${T(P + 34, y + 80, fmt(total, 3) + ' g', 40, { fam: HF, w: 400, fill: O })}
    ${T(W - P - 34, y + 42, 'IMPUREZAS', 18, { fill: '#bdbdbd', anchor: 'end', ls: 2 })}${T(W - P - 34, y + 78, `${a.impurezas == null || a.impurezas === '' ? '—' : esc(a.impurezas) + ' u'}   ·   Materia extraña ${a.materiaExtrana == null || a.materiaExtrana === '' ? '—' : esc(a.materiaExtrana) + ' u'}`, 22, { fill: '#fff', anchor: 'end', w: 700 })}`);
  y += 96 + 26;
  // vs ficha técnica (muestra 500 g): % de los defectos clave contra el límite más estricto aplicado.
  if (ftNames(h).length) {
    const ray = (num(a.rayadasLeves) || 0) + (num(a.rayadasGraves) || 0);
    const rows = [['Defectos totales', almPct(almTotalDef(a)), almLimite(h, 'total')], ['Partidas', almPct(a.partidas), almLimite(h, 'splitBroken')], ['Gemelas (doble)', almPct(a.gemelas), almLimite(h, 'doubles')], ['Rayadas', (num(a.rayadasLeves) === null && num(a.rayadasGraves) === null) ? null : ray / ALM_MUESTRA_G * 100, almLimite(h, 'chipScratch')]].filter((r) => r[2] != null);
    if (rows.length) {
      const bh = 72 + rows.length * 54;
      parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="${bh}" rx="22" fill="#fafafa" stroke="#ececec" stroke-width="2"/>${T(P + 30, y + 46, `VS FICHA TÉCNICA`, 26, { fam: HF, w: 400, fill: '#444' })}${T(W - P - 30, y + 44, `muestra ${ALM_MUESTRA_G} g`, 20, { fill: '#9a9a9a', anchor: 'end' })}`);
      let yy = y + 72;
      for (const [l, pct, lim] of rows) { const bad = pct != null && pct > lim, c = bad ? RED : GREEN;
        parts.push(`${T(P + 30, yy + 34, esc(l), 23, { w: 600, fill: '#333' })}${T(P + 470, yy + 34, pct == null ? '—' : fmt(pct, 2) + '%', 24, { anchor: 'end', w: 800, fill: bad ? RED : INK })}${T(P + 500, yy + 34, `máx ${fmt(lim)}%`, 20, { fill: '#9a9a9a' })}${T(W - P - 30, yy + 34, pct == null ? '—' : bad ? 'FUERA' : 'OK', 22, { anchor: 'end', w: 800, fill: c })}`); yy += 54; }
      y += bh + 24;
    }
  }
  if (a.observaciones) { parts.push(`<rect x="${P}" y="${y}" width="${W - 2 * P}" height="92" rx="18" fill="#fff6ef" stroke="#ffd9bd" stroke-width="2"/>${T(P + 28, y + 38, 'OBSERVACIONES', 18, { fill: '#b5651d', ls: 2 })}${T(P + 28, y + 72, esc(String(a.observaciones).slice(0, 90)), 24, { w: 600, fill: '#5a3a1a' })}`); y += 92 + 24; }
  parts.push(T(P, y + 28, `Muestra ${ALM_MUESTRA_G} g. Semáforo de defectos contra la ficha aplicada. Condición definida por Calidad.`, 18, { fill: '#9a9a9a', w: 600 })); y += 60;
  parts.push(`<rect x="0" y="${y}" width="${W}" height="104" fill="${INK}"/><rect x="0" y="${y}" width="${W}" height="6" fill="${O}"/>${T(P, y + 62, `Registró: ${esc(String(a.by || '—').replace(/\s*✍$/, ''))}`, 24, { fill: '#bdbdbd', w: 600 })}${T(W - P, y + 62, 'ACC GLOBAL FOOD · CALIDAD', 24, { fill: O, anchor: 'end', ls: 2 })}`);
  const H = y + 104;
  return { w: W, h: H, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${font ? `<style>@font-face{font-family:AntonCard;src:url(${font}) format('woff')}</style>` : ''}<defs>
    <linearGradient id="abg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1a1206"/><stop offset="1" stop-color="#3a2a12"/></linearGradient>
    <radialGradient id="aglow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#c8202e" stop-opacity=".55"/><stop offset="1" stop-color="#c8202e" stop-opacity="0"/></radialGradient>
    <linearGradient id="arg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8213f"/><stop offset="1" stop-color="#b3121c"/></linearGradient>
    </defs><rect width="${W}" height="${H}" fill="#fff"/>${parts.join('')}</svg>` };
}

// ───────────────────────── Montaje del módulo ─────────────────────────
export function mountAlmendra(host, api) {
  let events = [], sel = '', busy = false, lastPushed = null, lastSaved = null;
  const q = (s) => host.querySelector(s);
  const who = () => api.user()?.displayName || api.user()?.email || '';
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '_' + Math.random().toString(36).slice(2));
  const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Santiago' });
  const nowHM = () => new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Santiago' });
  const W = () => api.canWrite();

  const LDB = 'acc-almendra-v1';
  const ldb = () => new Promise((ok, no) => { const r = indexedDB.open(LDB, 1); r.onupgradeneeded = () => r.result.createObjectStore('events', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const lput = async (rows) => { if (!rows.length) return; const d = await ldb(); await new Promise((ok, no) => { const tx = d.transaction('events', 'readwrite'); rows.forEach((r) => tx.objectStore('events').put(r)); tx.oncomplete = ok; tx.onerror = () => no(tx.error); }); };
  const lall = async () => { const d = await ldb(); return new Promise((ok, no) => { const r = d.transaction('events').objectStore('events').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
  let syncing = false;
  const pendingOwn = () => events.filter((e) => e._local && e.owner === api.user()?.uid);
  async function syncOut() {
    if (syncing || !navigator.onLine || !api.user()) return; syncing = true;
    try {
      for (const e of pendingOwn().sort((a, b) => String(a.at).localeCompare(String(b.at)))) {
        const { _local, _err, ...wire } = e;
        try { await api.push(e.id, wire); delete e._local; delete e._err; await lput([e]); }
        catch (x) { const msg = String(x.message || x).slice(0, 160); if (e._err !== msg && api.logError) void api.logError({ modulo: 'Almendra · sin subir', mensaje: `No se pudo subir un registro (${e.kind}): ${msg}`, detalle: JSON.stringify(wire).slice(0, 2000), lote: String(e.proceso || '') }); e._err = msg; await lput([e]); if (!navigator.onLine) break; }
      }
    } finally { syncing = false; render(); }
  }
  async function push(kind, proceso, data, extra = {}) {
    if (!W()) throw new Error('Tu perfil es de solo lectura.');
    if (api.ensureFirma) await api.ensureFirma();
    const tk = api.firma?.() || '';
    const ver = kind === 'imp' ? ALM_VER.imp : ALM_VER.pt;
    const ev = { id: newId(), at: new Date().toISOString(), by: api.firmante?.() || who(), owner: api.user()?.uid, kind, proceso: procKey(proceso), data: { ...data, _cod: ver.cod, _ver: ver.v }, ...extra, ...(tk ? { _firma: tk } : {}), _local: true };
    await lput([ev]); events.push(ev); lastPushed = ev; void syncOut(); return ev;
  }
  async function loadLocal() { try { const rows = await lall(); const seen = new Set(events.map((e) => e.id)); for (const r of rows) if (!seen.has(r.id)) events.push(r); } catch {} }
  async function pull() { try { const rows = await api.pull(); const byId = new Map(events.map((e) => [e.id, e])); for (const r of rows) { const cur = byId.get(r.id); if (!cur || !cur._local) byId.set(r.id, r); } events = [...byId.values()]; await lput(rows.filter((r) => !r._local)); render(); } catch (e) { console.warn('almendra pull', e); } }

  host.innerHTML = `<div class="nx cg cg-flow">
    <header class="qhp qhp-alm">
      <div class="qhp-photo" style="--img:url('assets/almendra/portada.jpg?v=20261222-s10')"></div>
      <div class="qhp-side" style="--img2:url('assets/retail/almendras.jpg?v=20261222-s10')"></div>
      <div class="qhp-glow"></div><div class="qhp-grain"></div><div class="qhp-scrim"></div>
      <div class="qhp-top">
        <div class="qhp-brand"><span class="qhp-mark">ACC</span><span class="qhp-brandtxt">Global&nbsp;Food</span></div>
        <span class="nx-live qhp-live" id="almLive"><i></i>En vivo</span>
      </div>
      <div class="qhp-body">
        <p class="qhp-eyebrow">Procesos · Grandes Industrias</p>
        <h1 class="qhp-title">Almendra sin cáscara</h1>
        <div class="qhp-meta"><span>${ALM_VER.pt.cod} · ${ALM_VER.imp.cod}</span><span>Norma USDA + Nestlé</span><span>Muestra 500 g</span></div>
      </div>
      <span class="qhp-sidetag">Área de almendras</span>
    </header>
    <div id="almBody"></div>
    <input type="file" accept="image/*" capture="environment" id="almCam" hidden><input type="file" accept="image/*" id="almGal" hidden>
    <dialog class="nx-dialog" id="almDialog"><form method="dialog" id="almForm"></form></dialog>
  </div>`;
  const dlg = () => q('#almDialog'), form = () => q('#almForm');
  let photoFor = null;
  for (const id of ['#almCam', '#almGal']) q(id).onchange = (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f && photoFor) void adjuntar(f, photoFor.k, photoFor.i); };

  function openDialog(html, onSave, okText = 'Guardar') {
    form().innerHTML = html + `<div class="nx-dfoot"><span class="nx-err" id="almErr"></span><button value="cancel" class="nx-btn" formnovalidate>Cancelar</button><button value="ok" class="nx-btn nx-primary" id="almOk">${okText}</button></div>`;
    form().onsubmit = async (ev) => { if (ev.submitter?.value !== 'ok') return; ev.preventDefault(); const b = q('#almOk'); b.disabled = true;
      try { await onSave(new FormData(form())); dlg().close(); afterSave(); render(); } catch (e) { q('#almErr').textContent = e.message || String(e); } finally { b.disabled = false; } };
    if (!dlg().open) dlg().showModal();
    setTimeout(() => form().querySelector('input:not([type=hidden]),select,textarea')?.focus(), 30);
  }
  const inp = (n, l, v = '', a = '', unit = '') => `<label class="nx-f"><span>${l}${unit ? ` <small>${unit}</small>` : ''}</span><input name="${n}" value="${esc(v)}" ${a}></label>`;
  const numf = (n, l, v, unit = '', extra = '') => inp(n, l, v ?? '', `inputmode="decimal" autocomplete="off" ${extra}`, unit);
  const motivoField = (edit) => edit ? `<div class="nx-dgrid">${inp('motivo', 'Motivo de la corrección (obligatorio, BRC)', '', 'required maxlength="500"')}</div>` : '';
  const needMotivo = (fd, edit) => { const m = String(fd.get('motivo') || '').trim(); if (edit && m.length < 5) throw new Error('Escribe el motivo de la corrección (mínimo 5 letras).'); return edit ? { reemplaza: edit.id, motivo: m } : {}; };
  const pick = (fd, keys) => Object.fromEntries(keys.map((k) => [k, String(fd.get(k) ?? '').trim()]).filter(([, v]) => v !== ''));

  // ── Datos del día (cabecera RG-CL-026) ──
  function openProc(p) {
    const h = p?.head || {};
    openDialog(`<h3>${p ? 'Datos del día' : 'Nuevo día de proceso'}</h3><p class="nx-muted">Encabezado de la planilla ${ALM_VER.pt.cod}.</p>
      <div class="nx-dgrid">${inp('fecha', 'Fecha', h.fecha || today(), 'type="date" required')}${inp('cliente', 'Cliente', h.cliente)}
      ${inp('productor', 'Productor', h.productor)}${inp('producto', 'Producto', h.producto)}${inp('lote', 'Lote', h.lote)}${inp('proceso', 'N° proceso', h.proceso)}</div>
      <div class="alm-mkt"><span>Mercado</span><div class="cg-ox-tg" role="group"><button type="button" class="cg-ox-b ${h.mercado === 'Exportación' ? '' : 'on'}" data-mkt="Mercado nacional">Nacional</button><button type="button" class="cg-ox-b ${h.mercado === 'Exportación' ? 'on' : ''}" data-mkt="Exportación">Exportación</button></div><input type="hidden" name="mercado" value="${esc(h.mercado || 'Mercado nacional')}"></div>
      <p class="nx-sec">Ficha técnica aplicada</p><div class="nx-dgrid"><label class="nx-f alm-chk"><input type="checkbox" name="ftNestle" ${h.ftNestle ? 'checked' : ''}> <span>Nestlé (100–115 u/100 g)</span></label><label class="nx-f"><span>Grado USDA</span><select name="ftUsda"><option value="">— ninguno —</option>${Object.entries(USDA_GRADOS).map(([k, g]) => `<option value="${k}" ${h.ftUsda === k ? 'selected' : ''}>${esc(g.l)}</option>`).join('')}</select></label></div>`, async (fd) => {
      const d = pick(fd, ['fecha', 'cliente', 'productor', 'producto', 'lote', 'proceso', 'mercado', 'ftUsda']);
      d.ftNestle = fd.get('ftNestle') === 'on' ? '1' : '';
      const key = p ? p.proceso : procKey(`${d.fecha}-${d.cliente || d.productor || 'almendra'}`);
      if (!p && grupos().some((x) => x.proceso === key)) throw new Error('Ya existe ese día para ese cliente.');
      await push('proc', key, d); sel = key;
    });
    q('#almForm').querySelectorAll('[data-mkt]').forEach((b) => b.onclick = () => { q('[name="mercado"]').value = b.dataset.mkt; q('#almForm').querySelectorAll('[data-mkt]').forEach((x) => x.classList.toggle('on', x === b)); });
  }

  // ── Registro producto terminado (RG-CL-026) ──
  function openPt(p, edit) {
    const a = edit || {};
    openDialog(`<h3>${edit ? 'Corregir análisis' : 'Análisis producto terminado'}</h3>${vozBox()}<p class="nx-muted">Defectos en gramos sobre la muestra. Unidades en 100 g: anota las submuestras separadas por espacio (ej. 95 97 96).</p>
      <div class="nx-dgrid">${inp('hora', 'Hora', a.hora || nowHM(), 'type="time" required')}${numf('linea', 'Línea', a.linea ?? 1)}${numf('humedadPepa', 'Humedad pepa', a.humedadPepa, `% · tol ${HUM_MIN}–${HUM_MAX}`)}${inp('calibre', 'Calibre', a.calibre)}</div>
      <div class="nx-dgrid">${numf('unidadesOnza', 'Unidades x onza', a.unidadesOnza, 'u')}${inp('uni100g', 'Unidades en 100 g (varias)', a.uni100g, 'inputmode="decimal" autocomplete="off"', 'ej. 95 97 96')}</div>
      <p class="nx-sec">Defectos leves (gramos)</p><div class="nx-dgrid">${ALM_LEVES.map(([k, l]) => numf(k, l, a[k], 'g')).join('')}</div>
      <p class="nx-sec">Defectos graves (gramos)</p><div class="nx-dgrid">${ALM_GRAVES.map(([k, l]) => numf(k, l, a[k], 'g')).join('')}</div>
      <div class="nx-dgrid">${numf('impurezas', 'Impurezas', a.impurezas, 'unid.')}${numf('materiaExtrana', 'Materia extraña', a.materiaExtrana, 'unid.')}</div>
      <div class="cg-ox"><span class="cg-ox-t">Condición</span><div class="cg-ox-tg" role="group" aria-label="Condición"><button type="button" class="cg-ox-b ${/rech|^r$/i.test(a.condicion || '') ? '' : 'on'}" data-cond="Aprobado">Aprobado</button><button type="button" class="cg-ox-b mal ${/rech|^r$/i.test(a.condicion || '') ? 'on' : ''}" data-cond="Rechazado">Rechazado</button></div><input type="hidden" name="condicion" value="${/rech|^r$/i.test(a.condicion || '') ? 'Rechazado' : 'Aprobado'}"></div>
      <label class="nx-f"><span>Observaciones</span><textarea name="observaciones" rows="2" maxlength="500">${esc(a.observaciones || '')}</textarea></label>${motivoField(edit)}`, async (fd) => {
      const d = pick(fd, ['hora', 'linea', 'humedadPepa', 'calibre', 'unidadesOnza', 'uni100g', ...ALM_DEF.map(([k]) => k), 'impurezas', 'materiaExtrana', 'condicion', 'observaciones']);
      for (const [k, v] of Object.entries(d)) if (!['hora', 'calibre', 'uni100g', 'condicion', 'observaciones'].includes(k) && num(v) === null) throw new Error(`Valor no numérico en ${k}.`);
      const head = p?.head || {}; d.productor = head.productor; d.producto = head.producto; d.lote = head.lote; d.mercado = head.mercado; d.fecha = head.fecha;
      await push('pt', (p || await ensureDia())?.proceso, d, needMotivo(fd, edit));
    });
    const dlgEl = q('#almForm');
    dlgEl.querySelectorAll('[data-cond]').forEach((b) => b.onclick = () => { q('[name="condicion"]').value = b.dataset.cond; dlgEl.querySelectorAll('[data-cond]').forEach((x) => x.classList.toggle('on', x === b)); });
    bindVoz();
  }

  // ── Registro impurezas (RG-CL-105) ──
  function openImp(edit) {
    const a = edit || {};
    openDialog(`<h3>${edit ? 'Corregir impurezas' : 'Registro de impurezas'}</h3><p class="nx-muted">${ALM_VER.imp.cod} · impurezas del proceso (en unidades).</p>
      <div class="nx-dgrid">${inp('fecha', 'Fecha', a.fecha || today(), 'type="date" required')}${inp('hora', 'Hora', a.hora || nowHM(), 'type="time" required')}${numf('linea', 'Línea', a.linea)}${inp('proceso', 'N° proceso', a.proceso)}</div>
      <div class="nx-dgrid">${inp('lote', 'Lote', a.lote)}${numf('nImpurezas', 'N° impurezas', a.nImpurezas, 'unid.')}</div>
      <label class="nx-f"><span>Observaciones</span><textarea name="observaciones" rows="2" maxlength="500">${esc(a.observaciones || '')}</textarea></label>${motivoField(edit)}`, async (fd) => {
      const d = pick(fd, ['fecha', 'hora', 'linea', 'proceso', 'lote', 'nImpurezas', 'observaciones']);
      if (num(d.nImpurezas) === null) throw new Error('Escribe el N° de impurezas.');
      await push('imp', `IMP-${d.fecha}`, d, needMotivo(fd, edit));
    });
  }

  // ── Dictado (reutiliza voz.js) ──
  const vozBox = () => `<div class="cg-voz"><div class="cg-voz-h"><button type="button" class="cg-mic" id="almMic"><span>🎤</span><b>Dictar</b></button><p>Toca y habla seguido: <i>«humedad 5,4, partidas 0,24, hongo activo 0,02»</i>. Las casillas se llenan solas.</p></div><div class="cg-voz-t" id="almVozT" hidden></div></div>`;
  function bindVoz() {
    const mic = q('#almMic'); if (!mic || !vozNumeros) return;
    const campos = [['humedadPepa', ['humedad']], ['unidadesOnza', ['unidades por onza', 'onza']], ...ALM_DEF.map(([k, l]) => [k, [l.toLowerCase()]]), ['impurezas', ['impurezas']], ['materiaExtrana', ['materia extraña', 'materia']]];
    try { vozNumeros(mic, form(), campos, q('#almVozT')); } catch (e) { console.warn('voz almendra', e); }
  }

  async function ensureDia() { let g = grupos().filter((x) => !x.imp); let p = g.find((x) => x.proceso === sel) || g[0]; if (!p) { await push('proc', procKey(`${today()}-almendra`), { fecha: today() }); await new Promise((r) => setTimeout(r, 10)); g = grupos().filter((x) => !x.imp); p = g[0]; } sel = p.proceso; return p; }

  // ── Estado: agrupar eventos por día ──
  function live(evs) { // último que reemplaza gana; anulados fuera
    const rep = new Set(), anul = new Set();
    for (const e of evs) { if (e.data?.reemplaza) rep.add(e.data.reemplaza); if (e.kind === 'anul') anul.add(e.data?.ref); }
    return evs.filter((e) => !rep.has(e.id) && !anul.has(e.id) && e.kind !== 'anul');
  }
  function grupos() {
    const evs = live(events.filter((e) => e.modulo === 'almendra' || e.kind));
    const map = new Map();
    for (const e of evs) {
      if (e.kind === 'proc') { const g = map.get(e.proceso) || { proceso: e.proceso, head: {}, pt: [] }; g.head = { ...e.data, fecha: e.data.fecha }; map.set(e.proceso, g); }
    }
    for (const e of evs) {
      if (e.kind === 'pt') { const g = map.get(e.proceso) || { proceso: e.proceso, head: { fecha: e.data.fecha }, pt: [] }; (g.pt ||= []).push({ ...e.data, id: e.id, by: e.by }); map.set(e.proceso, g); }
    }
    const imps = evs.filter((e) => e.kind === 'imp').map((e) => ({ ...e.data, id: e.id, by: e.by })).sort((a, b) => String(b.fecha + b.hora).localeCompare(String(a.fecha + a.hora)));
    const arr = [...map.values()].map((g) => ({ ...g, pt: (g.pt || []).sort((a, b) => String(a.hora).localeCompare(String(b.hora))) }));
    arr.sort((a, b) => String(b.head.fecha || '').localeCompare(String(a.head.fecha || '')));
    if (imps.length) arr.push({ proceso: '__imp', imp: true, impr: imps });
    return arr;
  }
  const rowPt = (id) => { for (const g of grupos()) { const r = (g.pt || []).find((x) => x.id === id); if (r) return [g, r]; } return [null, null]; };
  const rowImp = (id) => (grupos().find((g) => g.imp)?.impr || []).find((x) => x.id === id);

  // ── Render ──
  const diaSel = (procs, cur) => `<select class="cg-daysel" id="almDaySel" aria-label="Día">${procs.map((x) => `<option value="${esc(x.proceso)}" ${x.proceso === cur ? 'selected' : ''}>${x.head.fecha === today() ? 'Hoy' : esc(dmy(x.head.fecha))}${x.head.cliente || x.head.productor ? ' · ' + esc(x.head.cliente || x.head.productor) : ''}</option>`).join('')}${W() ? '<option value="__nuevo">Otro día o cliente…</option>' : ''}</select>`;
  const hecho = (hora, titulo, estado, malo, detalle, acciones) => `<article class="cg-hecho"><time>${esc(hora || '—')}</time><div class="cg-carta"><div class="cg-ch"><b>${titulo}</b>${estado ? `<span class="cg-est ${malo ? 'mal' : ''}">${estado}</span>` : ''}</div>${detalle ? `<p>${detalle}</p>` : ''}<div class="cg-acts">${acciones}</div></div></article>`;
  const waBtn = (k, id) => `<button type="button" class="cg-act wa" data-wa="${k}:${esc(id)}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z"/></svg>WhatsApp + imagen</button>`;
  const editBtns = (k, id) => W() ? `<button type="button" class="cg-act" data-fe="${k}:${esc(id)}">Corregir</button><button type="button" class="cg-act mal" data-fa="${k}:${esc(id)}">Anular</button>` : '';

  function body() {
    const g = grupos(), procs = g.filter((x) => !x.imp);
    if (!procs.length && W()) sel = sel || '';
    let p = procs.find((x) => x.proceso === sel) || procs[0];
    const impG = g.find((x) => x.imp);
    const pend = pendingOwn();
    const aviso = pend.length ? `<section class="cg-pend ${pend.find((e) => e._err) ? 'mal' : ''}" role="status"><div><b>${pend.length} registro(s) de este teléfono sin subir</b><span>${navigator.onLine ? 'Subiendo…' : 'Sin internet: se suben solos al volver la señal.'}</span></div><button type="button" id="almSubir">Subir ahora</button></section>` : '';
    const h = p?.head || {};
    const ptList = p ? (p.pt.length ? `<div class="cg-tiempo">${[...p.pt].reverse().map((a) => { const rech = /rech|^r$/i.test(a.condicion || ''), hout = almHumOut(a), ff = almFueraFicha(p.head, a); const mal = rech || hout || ff.length; return hecho(hhmm(a.hora), `Producto terminado · línea ${esc(a.linea ?? '—')}`, rech ? 'Rechazado' : ff.length ? 'Fuera de ficha' : hout ? 'Humedad fuera' : 'Aprobado', mal, `Humedad ${fmt(num(a.humedadPepa))}% · defectos ${fmt(almPct(almTotalDef(a)), 2)}% (${fmt(almTotalDef(a), 3)} g)${ff.length ? ' · fuera: ' + esc(ff.join(', ')) : ''} · ${uni100List(a.uni100g).length} submuestra(s) 100 g`, `${waBtn('pt', a.id)}${editBtns('pt', a.id)}`); }).join('')}</div>` : '<p class="cg-vacio">Aún no hay análisis este día.</p>') : '<p class="cg-vacio">Crea un día de proceso para empezar.</p>';
    const impList = impG ? `<div class="cg-tiempo">${impG.impr.slice(0, 40).map((r) => hecho(`${dmy(r.fecha)} ${hhmm(r.hora)}`, `Impurezas · línea ${esc(r.linea ?? '—')}`, `${esc(r.nImpurezas)} u`, false, `Lote ${esc(r.lote || '—')}${r.proceso ? ' · proceso ' + esc(r.proceso) : ''}`, editBtns('imp', r.id))).join('')}</div>` : '<p class="cg-vacio">Aún no hay registros de impurezas.</p>';
    return `${aviso}<div class="cg-cols"><div class="cg-col1">
      <section class="cg-dia"><span class="cg-cal" aria-hidden="true"><b>${esc(String(h.fecha || today()).slice(8, 10))}</b><small>${['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][Number(String(h.fecha || today()).slice(5, 7)) - 1] || ''}</small></span>
        <span class="cg-dia-t">${procs.length ? diaSel(procs, p?.proceso) : '<b>Sin día de proceso</b>'}<small>${h.productor ? esc(h.productor) : h.cliente ? esc(h.cliente) : 'cliente sin indicar'} · ${h.lote ? 'lote ' + esc(h.lote) : 'lote sin indicar'}</small></span>
        ${W() ? `<button type="button" class="cg-dia-ed" id="almEditDia">${p ? 'Editar' : 'Nuevo día'}</button>` : ''}</section>
      <section class="cg-foco"><p>Producto terminado · ${ALM_VER.pt.cod} v${ALM_VER.pt.v}</p><h2>${p ? `${p.pt.length} análisis este día` : 'Primero crea el día'}</h2>${W() ? `<div class="cg-foco-a"><button type="button" class="cg-foco-b" id="almAddPt">Registrar análisis</button><div class="cg-foco-o"><button type="button" id="almDictar">🎤 Dictar</button></div></div>` : ''}</section>
    </div><div class="cg-col2">
      <h3 class="cg-listh">Producto terminado de hoy</h3>${ptList}
      <section class="cg-cierre"><h3>Impurezas · ${ALM_VER.imp.cod} v${ALM_VER.imp.v}</h3>${W() ? '<div><button type="button" class="nx-btn" id="almAddImp">Registrar impurezas</button></div>' : ''}</section>
      ${impList}
      ${fichasPanel(p)}
    </div></div>`;
  }
  function fichasPanel(p) {
    const h = p?.head || {}, ft = ftNames(h), usda = Object.entries(USDA_GRADOS);
    const row = (l, v) => `<tr><td>${l}</td><td><b>${v}</b></td></tr>`;
    const aplica = ft.length ? `<div class="alm-ftbox"><b>Aplica a este día:</b> ${esc(ft.join(' · '))}</div>` : '<p class="nx-muted">Este día no tiene ficha técnica marcada. Toca «Editar» para elegir Nestlé y/o un grado USDA.</p>';
    return `<details class="cg-param alm-ft-panel"><summary>Fichas técnicas y norma USDA (referencia)</summary>
      ${aplica}
      <h4 class="nx-sec">Nestlé · almendra 100-115 u/100 g</h4><div class="nx-tablewrap"><table class="nx-table"><tbody>${row('Unidades/100 g', '100–115')}${row('Humedad', 'máx 6%')}${row('Calibre', '11–12 mm')}${row('Defectos totales', 'máx 5%')}${row('Partidas', 'máx 1%')}${row('Gemelas (doble)', 'máx 3%')}${row('Rayadas', 'máx 3%')}${row('Partículas y polvo', 'máx 0,1%')}${row('Materia extraña', 'ausencia')}</tbody></table></div>
      <h4 class="nx-sec">Norma USDA — almendra entera (todos los grados)</h4><div class="nx-tablewrap"><table class="nx-table alm-usda"><thead><tr><th>Grado</th><th>Gemelas</th><th>Rayadas</th><th>Partidas</th><th>Mat.ext.</th><th>Partíc.</th><th>Otros</th><th>Graves</th></tr></thead><tbody>${usda.map(([k, g]) => `<tr class="${h.ftUsda === k ? 'on' : ''}"><td><b>${esc(g.l)}</b></td><td>${fmt(g.doubles)}%</td><td>${fmt(g.chipScratch)}%</td><td>${fmt(g.splitBroken)}%</td><td>${fmt(g.foreign, 2)}%</td><td>${fmt(g.particles, 2)}%</td><td>${fmt(g.other)}%</td><td>${fmt(g.serious, 1)}%</td></tr>`).join('')}</tbody></table></div>
      <p class="nx-muted">«Supreme» no es grado USDA oficial: la industria llama así al U.S. No. 1. Los defectos de la planilla van en gramos; para el semáforo en % falta definir el peso de la muestra.</p></details>`;
  }
  function render() {
    const l = q('#almLive'), pend = pendingOwn().length, offline = !navigator.onLine;
    if (l) { l.classList.toggle('off', offline); l.classList.toggle('wait', !offline && pend > 0); l.innerHTML = offline ? `<i></i>Sin internet${pend ? ` · ${pend} por subir` : ''}` : pend ? `<i></i>Subiendo ${pend}…` : '<i></i>En vivo'; }
    q('#almBody').innerHTML = body(); bind();
  }
  function bind() {
    const b = q('#almBody');
    q('#almDaySel') && (q('#almDaySel').onchange = (e) => { if (e.target.value === '__nuevo') { e.target.value = sel; return openProc(); } sel = e.target.value; render(); });
    q('#almEditDia') && (q('#almEditDia').onclick = () => { const p = grupos().find((x) => x.proceso === sel); p ? openProc(p) : openProc(); });
    q('#almAddPt') && (q('#almAddPt').onclick = async () => { const p = await ensureDia(); openPt(p); });
    q('#almDictar') && (q('#almDictar').onclick = async () => { const p = await ensureDia(); openPt(p); setTimeout(() => q('#almMic')?.click(), 120); });
    q('#almAddImp') && (q('#almAddImp').onclick = () => openImp());
    q('#almSubir') && (q('#almSubir').onclick = async () => { q('#almSubir').disabled = true; await syncOut(); await pull(); });
    b.querySelectorAll('[data-wa]').forEach((x) => x.onclick = () => { const [k, i] = x.dataset.wa.split(':'); compartir(k, i); });
    b.querySelectorAll('[data-fe]').forEach((x) => x.onclick = () => { const [k, id] = x.dataset.fe.split(':'); if (k === 'pt') { const [g, r] = rowPt(id); if (r) openPt(g, r); } else { const r = rowImp(id); if (r) openImp(r); } });
    b.querySelectorAll('[data-fa]').forEach((x) => x.onclick = () => { const [k, id] = x.dataset.fa.split(':'); anular(k, id); });
  }
  function anular(k, id) {
    const row = k === 'pt' ? rowPt(id)[1] : rowImp(id); if (!row) return;
    openDialog(`<h3>Anular registro</h3><p class="nx-muted">El registro se marca como anulado (no se borra; queda el historial, BRC).</p>${inp('motivo', 'Motivo (obligatorio)', '', 'required maxlength="500"')}`, async (fd) => {
      const m = String(fd.get('motivo') || '').trim(); if (m.length < 5) throw new Error('Escribe el motivo (mínimo 5 letras).');
      await push('anul', k === 'pt' ? rowPt(id)[0].proceso : `IMP-${row.fecha}`, { ref: id, motivo: m });
    }, 'Anular');
  }

  // ── Compartir (imagen → WhatsApp) ──
  function compartir(k, id) {
    if (k !== 'pt') return; const [g, row] = rowPt(id); if (!row) return;
    const base = `Almendra PT ${dmy(g.head.fecha)} ${hhmm(row.hora).replace(':', 'h')}`;
    const txt = `Almendra sin cáscara · Producto terminado\n${g.head.productor || g.head.cliente || ''} · lote ${g.head.lote || '—'}\n${dmy(g.head.fecha)} ${hhmm(row.hora)}\nHumedad ${fmt(num(row.humedadPepa))}% · total defectos ${fmt(almTotalDef(row), 3)} g\nCondición: ${/rech/i.test(row.condicion || '') ? 'Rechazado' : 'Aprobado'}\n${ALM_VER.pt.cod} v${ALM_VER.pt.v} · ACC Global Food`;
    let png = null, foto = null;
    openDialog(`<h3>Compartir por WhatsApp</h3><p class="nx-muted">Se abre el menú de compartir del teléfono: eliges WhatsApp, el chat y confirmas. No se envía nada solo.</p>
      <div class="cg-imgprev" id="almPrev"><i>Armando la imagen…</i></div><button type="button" class="nx-btn" id="almDl">Descargar imagen</button> <label class="nx-link cg-ownphoto">📷 Usar foto de portada<input type="file" accept="image/*" id="almFoto" hidden></label>
      <p class="nx-sec">Texto que va con la imagen</p><pre class="cg-wtxt">${esc(txt)}</pre>`, async () => {
      if (!png) throw new Error('Espera a que termine de armarse la imagen.');
      const file = new File([png], `${base}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: txt }); return; } catch (e) { if (e?.name === 'AbortError') throw new Error('Envío cancelado.'); } }
      if (api.download) api.download(png, `${base}.png`); else { const a = document.createElement('a'); a.href = URL.createObjectURL(png); a.download = `${base}.png`; a.click(); }
      window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener');
    }, '🟢 Abrir WhatsApp');
    q('#almDl').onclick = () => { if (!png) return; if (api.download) api.download(png, `${base}.png`); else { const a = document.createElement('a'); a.href = URL.createObjectURL(png); a.download = `${base}.png`; a.click(); } };
    const build = async () => {
      png = null; const prev = q('#almPrev'); if (!prev) return; prev.innerHTML = '<i>Armando la imagen…</i>';
      const { svg, w, h } = almPtCardSvg(g.head, row, { foto, logo: null });
      const img = new Image(); await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('No se pudo dibujar la imagen.')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0);
      png = await new Promise((ok) => c.toBlob(ok, 'image/png'));
      prev.innerHTML = ''; const im = new Image(); im.src = URL.createObjectURL(png); prev.appendChild(im);
    };
    q('#almFoto').onchange = async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { foto = await new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(f); }); await build(); } catch (er) { alert(er.message); } };
    build().catch((e) => { const pv = q('#almPrev'); if (pv) pv.innerHTML = `<b class="bad">${esc(e.message)}</b>`; });
  }
  async function adjuntar(file, k, id) { if (!api.evidence) { alert('Esta versión no guarda fotos.'); return; } try { await api.evidence(id, { id: newId(), name: file.name || `foto_${Date.now()}.jpg`, type: file.type || 'image/jpeg', blob: file }); render(); } catch (e) { alert(e.message || 'No se pudo adjuntar la foto.'); } }

  function afterSave() { const e = lastPushed; lastPushed = null; if (!e) return; lastSaved = e; }
  function summary() { const g = grupos().filter((x) => !x.imp); const hoy = g.find((x) => x.head.fecha === today()); const pt = hoy?.pt || []; const rech = pt.filter((a) => /rech/i.test(a.condicion || '') || almHumOut(a)).length; return { hay: !!pt.length, n: pt.length, rech, pendientes: pendingOwn().length }; }

  void loadLocal().then(render); void pull();
  return { refresh: () => { void loadLocal().then(render); void pull(); render(); }, summary, sync: () => pull() };
}
