// Signum · Vida útil: familias del DC-PL-048, producto maestro y calendario de estudios.
// Datos copiados del DC-PL-048 (hoja "P.VIDA UTIL." y "P. VIDA UTIL 2024-2025-2026") entregado por Cristina el 22-12-2026.
// No se inventan valores: lo que el archivo no trae queda en null ("pendiente").

export const VU_KG_MUESTRA = 0.2; // 2400 kg / 12 muestras en el DC-PL-048 → 200 g por muestra
export const VU_ANALISIS = ['Salmonella 50/g', 'Hongos y levaduras', 'E. coli', 'Acidez', 'Peróxido'];

// estudio: último período del DC-PL-048; ext: extensión anotada; fin: último mes cubierto (AAAA-MM), para saber si terminó.
export const VU_FAMILIAS = [
  { id: 'nuez-sc', nombre: 'Nuez sin cáscara', estudio: 'may-26 → may-27', ext: 'ene-26 (3 meses)', fin: '2027-05', muestras: 15 },
  { id: 'ncc', nombre: 'Nuez con cáscara (NCC)', estudio: 'may-26 → may-27', ext: '', fin: '2027-05', muestras: null },
  { id: 'almendra-sc', nombre: 'Almendra sin cáscara', estudio: 'mar-26 → mar-27', ext: 'ene-26 (3 meses)', fin: '2027-03', muestras: 15 },
  { id: 'almendra-tostada', nombre: 'Almendra tostada', estudio: 'mar-25 → mar-26', ext: '', fin: '2026-03', muestras: 12 },
  { id: 'almendra-cubo', nombre: 'Almendra cubo', estudio: 'nov-25 → nov-26', ext: 'feb-27 (3 meses)', fin: '2027-02', muestras: 15 },
  { id: 'pasta-almendra', nombre: 'Pasta de almendras', estudio: 'oct-25 → oct-26', ext: '', fin: '2026-10', muestras: 12 },
  { id: 'mani-tostado', nombre: 'Maní tostado', estudio: 'jun-24 → jun-25', ext: 'sept 2025 (3 meses)', fin: '2025-09', muestras: 12 },
  { id: 'mani-blancheado', nombre: 'Maní blancheado', estudio: 'jun-25 → jun-26', ext: '', fin: '2026-06', muestras: 12 },
  { id: 'pasta-mani', nombre: 'Pasta de maní', estudio: 'jun-25 → jun-26', ext: '', fin: '2026-06', muestras: 12 },
  { id: 'harina-mani', nombre: 'Harina de maní', estudio: 'nov-25 → nov-26', ext: '', fin: '2026-11', muestras: 12 },
  { id: 'crocante', nombre: 'Crocante', estudio: 'sep-25 → sep-26', ext: '', fin: '2026-09', muestras: 6 },
  { id: 'praline', nombre: 'Praliné', estudio: 'sep-25 → sep-26', ext: '', fin: '2026-09', muestras: 6 },
  { id: 'caju', nombre: 'Castaña de cajú', estudio: 'ene-26 → ene-27', ext: '', fin: '2027-01', muestras: 12 },
  { id: 'pistacho', nombre: 'Pistacho', estudio: 'ene-26 → ene-27', ext: '', fin: '2027-01', muestras: 12 },
  { id: 'pasta-pistacho', nombre: 'Pasta de pistacho', estudio: 'dic-25 → dic-26', ext: '', fin: '2026-12', muestras: 12, nota: 'Estudio del RG-CL-025' },
  { id: 'avellana', nombre: 'Avellana', estudio: 'may-25 → may-26', ext: '', fin: '2026-05', muestras: 12 },
  { id: 'datiles', nombre: 'Dátiles', estudio: 'jun-24 → jun-25', ext: '', fin: '2025-06', muestras: 12 },
  { id: 'cranberries', nombre: 'Cranberries', estudio: 'sept-24 → sept-25', ext: 'sept 2026 (24 meses)', fin: '2026-09', muestras: 24 },
  { id: 'damasco', nombre: 'Damasco', estudio: 'oct-24 → oct-25', ext: '', fin: '2025-10', muestras: 12, nota: 'Tu nota: "se alarga"' },
  { id: 'banana', nombre: 'Banana', estudio: 'oct-24 → oct-25', ext: 'oct-26 (12 meses)', fin: '2026-10', muestras: 24 },
  { id: 'maravilla', nombre: 'Semilla de maravilla', estudio: 'abr-26 → abr-27', ext: 'ene-26 (3 meses)', fin: '2027-04', muestras: 12, nota: 'DC-PL-048: "falta análisis término"' },
  { id: 'calabaza', nombre: 'Semilla de calabaza', estudio: 'nov-24 → nov-25', ext: '', fin: '2025-11', muestras: 12, nota: 'DC-PL-048: "hacer extensión 3 meses"' },
  { id: 'pasas', nombre: 'Pasas', estudio: 'dic-24 → dic-25', ext: 'dic-26 (1 año)', fin: '2026-12', muestras: 24 },
  { id: 'ciruela', nombre: 'Ciruela', estudio: 'dic-24 → dic-25', ext: 'jul-26 (8 meses)', fin: '2026-07', muestras: 18 },
  { id: 'quinoa', nombre: 'Quinoa', estudio: 'nov-25 → nov-26', ext: '', fin: '2026-11', muestras: 12 },
  { id: 'coco', nombre: 'Coco', estudio: 'ene-26 → ene-27', ext: 'ene-28 (1 año)', fin: '2028-01', muestras: 24 },
];
// Lista aprobada por Cristina el 22-12-2026: 15 terminados + 4 que terminan pronto.
// 26-12-2026 · Grupos por especie (pedido de Cristina): cada grupo abre solo lo suyo.
export const VU_GRUPOS = [
  { id: 'frutos-secos', nombre: 'Frutos secos', familias: ['nuez-sc', 'ncc', 'almendra-sc', 'almendra-tostada', 'almendra-cubo', 'pasta-almendra', 'avellana', 'caju', 'pistacho', 'pasta-pistacho'] },
  { id: 'deshidratados', nombre: 'Deshidratados', familias: ['banana', 'cranberries', 'damasco', 'datiles', 'pasas', 'ciruela', 'coco'] },
  { id: 'mani', nombre: 'Maní', familias: ['mani-tostado', 'mani-blancheado', 'pasta-mani', 'harina-mani'] },
  { id: 'semillas', nombre: 'Semillas', familias: ['maravilla', 'calabaza', 'quinoa'] },
  { id: 'otros', nombre: 'Otros', familias: ['praline', 'crocante'] },
];
export const grupoDeFamilia = (id) => VU_GRUPOS.find((g) => g.familias.includes(id))?.id || 'otros';
export const VU_NUEVOS = ['mani-tostado', 'mani-blancheado', 'pasta-mani', 'harina-mani', 'avellana', 'datiles', 'cranberries', 'damasco', 'banana', 'calabaza', 'ciruela', 'almendra-tostada', 'pasta-almendra', 'crocante', 'praline', 'quinoa', 'pasas', 'pistacho', 'caju', 'almendra-cubo'];
export const vuFamilia = (id) => VU_FAMILIAS.find((f) => f.id === id) || null;

// Producto maestro → familia (mismas reglas que la planilla "vida-util-por-producto.xlsx" revisada con Cristina).
const REGLAS = [
  [/BOLDO/, 'sin-vida-util'], [/CEREZA/, 'p:cereza'], [/AZUCAR|SAL GRANEL|ACEITE|GLICEROL|GLUCOSA/, 'p:insumo'],
  [/PRALINE|PRALINÉ/, 'praline'], [/CROCANTE/, 'crocante'], [/PASTA DE MANI/, 'pasta-mani'], [/HARINA (DE )?MANI/, 'harina-mani'],
  [/MANI BLANCHADO|MANI BLANQUEADO/, 'mani-blancheado'], [/MANI (EN )?CUBO|MANI TOSTADO/, 'mani-tostado'],
  [/PASTA DE ALMENDRA/, 'pasta-almendra'], [/ALMENDRA (EN )?CUBO/, 'almendra-cubo'], [/HARINA (DE )?ALMENDRA/, 'p:harina de almendra'],
  [/ALMENDRA.*TOSTADA/, 'almendra-tostada'], [/ALMENDRA/, 'almendra-sc'], [/NUEZ C\/C|NUEZ C\/CASCARA/, 'ncc'],
  [/NUEZ|HALVES|PIECES|PARTIDO MECANICO/, 'nuez-sc'], [/CASTANA/, 'caju'], [/PASTA DE PISTACHO/, 'pasta-pistacho'], [/PISTACHO/, 'pistacho'], [/AVELLANA/, 'avellana'],
  [/DATIL/, 'datiles'], [/CRANBERR/, 'cranberries'], [/DAMASCO/, 'damasco'], [/BANANA/, 'banana'], [/MARAVILLA/, 'maravilla'],
  [/ZAPALLO|CALABAZA/, 'calabaza'], [/PASAS/, 'pasas'], [/CIRUELA/, 'ciruela'], [/QUINOA/, 'quinoa'], [/COCO/, 'coco'],
  [/PINA|PIÑA|MANGO/, 'p:sin estudio (piña y mango: "no hay")'],
];
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
export function familiaDeProducto(nombre) {
  const n = norm(nombre); if (!n.trim()) return { id: '', estado: 'pendiente', motivo: 'sin nombre' };
  const hit = REGLAS.find(([re]) => re.test(n.replace(/Ñ/g, 'N')));
  if (!hit) return { id: '', estado: 'pendiente', motivo: 'sin familia' };
  if (hit[1] === 'sin-vida-util') return { id: '', estado: 'sin-vida-util', motivo: 'sin vida útil' };
  if (hit[1].startsWith('p:')) return { id: '', estado: 'pendiente', motivo: hit[1].slice(2) };
  return { id: hit[1], estado: 'con-estudio', familia: vuFamilia(hit[1]) };
}
export function familiaTerminada(f, hoy) { return !!f && String(hoy).slice(0, 7) > f.fin; }

// ---- Calendario de un estudio (DC-PL-048): inicial dentro del 1er cuatrimestre, sensorial mensual, final entre mes 11,5 y 13.
const D = (iso) => { const [y, m, d] = String(iso).split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const iso = (dt) => dt.toISOString().slice(0, 10);
export function sumarMeses(fecha, meses) {
  const base = D(fecha), entero = Math.floor(meses), y = base.getUTCFullYear(), m = base.getUTCMonth() + entero, d = base.getUTCDate();
  const ult = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  let out = new Date(Date.UTC(y, m, Math.min(d, ult)));
  if (meses !== entero) out = new Date(out.getTime() + Math.round((meses - entero) * 30) * 86400000);
  return iso(out);
}
// 26-12-2026: un estudio puede durar más de 12 meses (extensiones del RG-CL-025: hasta 24); por defecto 12.
export function hitosEstudio(inicio, meses = 12) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(inicio || ''))) return [];
  const n = Math.max(12, Math.min(36, Math.round(Number(meses) || 12)));
  const h = [{ id: 'inicial', nombre: 'Análisis inicial de laboratorio', tipo: 'lab', desde: inicio, hasta: sumarMeses(inicio, 4) }];
  for (let k = 1; k <= n; k++) { const f = sumarMeses(inicio, k); h.push({ id: 'sensorial-' + k, nombre: `Sensorial mes ${k}`, tipo: 'sensorial', desde: f, hasta: f }); }
  h.push({ id: 'final', nombre: 'Análisis final de laboratorio', tipo: 'lab', desde: sumarMeses(inicio, n - 0.5), hasta: sumarMeses(inicio, n + 1) });
  return h;
}
// Resultados posibles de un análisis. «Sin resultado»: el registro antiguo solo trae la foto; Calidad lo marca después.
export const VU_RESULTADOS = ['Conforme', 'No conforme', 'Sin resultado'];
export const vuPill = (r) => (r === 'Conforme' ? 'green' : r === 'No conforme' ? 'red' : 'gray');
const dias = (a, b) => Math.round((D(b) - D(a)) / 86400000);
// estado: hecho · atrasado · toca · pronto (≤7 días) · futuro. Un sensorial se marca atrasado si pasan 7 días sin registrarlo.
export function estadoHito(h, hoy, hechos) {
  if (hechos && hechos.has(h.id)) return 'hecho';
  const limite = h.tipo === 'sensorial' ? sumarMeses(h.hasta, 0) : h.hasta;
  const gracia = h.tipo === 'sensorial' ? 7 : 0;
  if (dias(limite, hoy) > gracia) return 'atrasado';
  if (hoy >= h.desde) return 'toca';
  if (dias(hoy, h.desde) <= 7) return 'pronto';
  return 'futuro';
}
export function alertasEstudio(inicio, hoy, hechos, meses = 12, desde = '') {
  return hitosEstudio(inicio, meses).filter((h) => !desde || h.hasta >= desde).map((h) => ({ ...h, estado: estadoHito(h, hoy, hechos) })).filter((h) => ['atrasado', 'toca', 'pronto'].includes(h.estado));
}
export function insumosEstudio(f) {
  if (!f || !f.muestras) return null;
  return { muestras: f.muestras, kilos: +(f.muestras * VU_KG_MUESTRA * 1000 / 1000).toFixed(1), bolsas: f.muestras, etiquetas: f.muestras };
}

// ---- Lotes: con 1 mes o menos se manda muestra a laboratorio; un lote cerrado sale de las alertas.
export const VU_CIERRES = { consumido: 'Consumido en proceso', despachado: 'Despachado', baja: 'Dado de baja', extendido: 'Vida útil extendida' };
export function accionLote(row) {
  if (!row || row.cerrado) return '';
  if (row.days == null) return '';
  if (row.days < 0) return 'Vencido: dar de baja o extender con resultado de laboratorio';
  if (row.days <= 30) return 'Enviar muestra a laboratorio para evaluar extensión';
  return '';
}
