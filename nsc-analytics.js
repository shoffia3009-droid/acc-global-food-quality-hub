// RG-CL-048 · Nuez sin cáscara mecánica (NSC) dentro de Recepciones.
// Formulario digitable y lector del Excel de la planilla: una hoja = una recepción.
// Posiciones de celda fijas de la planilla oficial (fila 17 = resultados; columnas G…AI).
// Los % de la planilla son fracciones (0,034 = 3,4 %) y se guardan en % (3,4).

export const NSC_KIND = 'rg-cl-048';

export const NSC_GROUPS = [
  ['pres', 'Presentación (%)', [
    ['halves', 'Halves', 'G'], ['trozoGrande', 'Trozo grande', 'H'], ['trozoMediano', 'Trozo mediano', 'I'],
    ['trozo6a9', 'Trozo 6 a 9 mm', 'J'], ['trozo3a6', 'Trozo 3 a 6 mm', 'K'], ['impurezas', 'Impurezas', 'L'],
    ['cascaraPepa', 'Cáscara + pepa', 'M'], ['bombones', 'Mitades unidas (bombones)', 'N'],
    ['materiaExtrana', 'Materia extraña', 'O'], ['total', 'Total', 'P']]],
  ['color', 'Color (%)', [
    ['extraLight', 'Extra Light', 'Q'], ['light', 'Light', 'R'], ['lightAmbar', 'Light ámbar', 'S'],
    ['ambar', 'Ámbar', 'T'], ['amarillaI', 'Amarilla I', 'U'], ['amarillaII', 'Amarilla II', 'V'],
    ['amarillaIII', 'Amarilla III', 'W'], ['total', 'Total', 'X']]],
  ['def', 'Defectos internos (%)', [
    ['hongoActivo', 'Hongo activo', 'Y'], ['hongoInactivo', 'Hongo inactivo', 'Z'], ['resecaLeve', 'Reseca leve', 'AA'],
    ['resecaGrave', 'Reseca grave', 'AB'], ['danoInsecto', 'Daño de insecto', 'AC'], ['manchaNaranja', 'Mancha naranja', 'AD'],
    ['mancha', 'Mancha', 'AE'], ['rancia', 'Rancia / cristalina', 'AF'], ['danoMecanico', 'Daño mecánico', 'AG'],
    ['otros', 'Otros', 'AH'], ['total', 'Total', 'AI']]]
];

const NUMERIC_FIELDS = ['humedadPepa', 'mariposasKg'];
for (const [g, , keys] of NSC_GROUPS) for (const [k] of keys) NUMERIC_FIELDS.push(`${g}_${k}`);

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Convierte un valor de celda a número (o null si no hay dato útil, p. ej. «N/A» o «-»). */
export function nscNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const t = v.trim().replace('%', '').replace(',', '.');
    if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  }
  return null;
}
const pct = v => { const n = nscNumber(v); return n === null ? null : Math.round(n * 10000) / 100; };

/** Formulario RG-CL-048 (mismos campos que la planilla, agrupados). */
export function renderNscForm() {
  const input = (name, label, attrs = '') => `<label>${esc(label)}<input name="${name}" ${attrs}></label>`;
  const pctInput = (name, label) => input(name, label, 'type="number" inputmode="decimal" min="0" max="100" step="0.01"');
  const groups = NSC_GROUPS.map(([g, title, keys]) =>
    `<fieldset class="nsc-group"><legend>${esc(title)}</legend><div class="nsc-grid">${keys.map(([k, l]) => pctInput(`${g}_${k}`, l)).join('')}</div></fieldset>`).join('');
  return `<section class="panel nsc-import"><h3>Importar Excel RG-CL-048</h3>
      <p class="muted">Una hoja del libro = una recepción. Las hojas sin N° de lote se identifican por la pestaña o con el lote que indique al importar.</p>
      <label class="secondary">Elegir archivo Excel<input id="nscFile" type="file" accept=".xlsx"></label>
      <p id="nscImportStatus" class="muted" aria-live="polite"></p>
    </section>
  <form id="nscForm" class="rg-record-form" data-reception-record="rg-cl-048">
    <input type="hidden" name="id"><input type="hidden" name="kind" value="${NSC_KIND}">
    <div class="rg-input-grid">
      ${input('productor', 'PRODUCTOR')}${input('fecha', 'FECHA', 'type="date"')}
      ${input('producto', 'PRODUCTO')}${input('variedad', 'VARIEDAD')}
      ${input('lote', 'LOTE')}${pctInput('humedadPepa', 'HUMEDAD PEPA (%)')}
      ${input('mariposasKg', 'N° MARIPOSAS/KG', 'type="number" inputmode="decimal" min="0" step="1"')}
      <label>Mercado<select name="mercado"><option value="">Seleccionar</option><option value="nacional">Mercado nacional</option><option value="exportacion">Exportación</option><option value="servicio">Servicio</option></select></label>
      <label>CONDICIÓN<select name="condicion"><option value="">Sin marcar</option><option value="A">A · Aprobado</option><option value="R">R · Rechazado</option></select></label>
    </div>
    ${groups}
    <div class="rg-input-grid">${input('observacion', 'OBSERVACIÓN')}${input('realizadoPor', 'REALIZADO POR')}${input('jefeSeccion', 'JEFE DE SECCIÓN')}${input('verificadoPor', 'VERIFICADO POR')}</div>
    <div class="row"><button type="submit" class="primary">Guardar recepción RG-CL-048</button></div>
  </form>`;
}

/** Lee una hoja de la planilla RG-CL-048. Devuelve { record } o { skipped }. */
export function parseNscSheet(ws, XLSX, sheetName = '') {
  if (!ws?.['!ref']) return { skipped: 'hoja vacía' };
  const cell = a => ws[a]?.v ?? null;
  const text = a => { const v = cell(a); return v === null ? '' : String(v).trim() };
  const alertas = [];
  const dateOf = v => {
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    if (typeof v === 'number' && v > 35000 && v < 90000) { const d = XLSX.SSF.parse_date_code(v); return d ? `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}` : '' }
    const m = String(v ?? '').match(/\b(\d{1,2})[-\/](\d{1,2})[-\/](20\d\d)\b/);
    return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : '';
  };
  const rec = { kind: NSC_KIND, hoja: String(sheetName).trim() };
  rec.productor = text('B5');
  rec.fecha = dateOf(cell('B6'));
  let lote = text('B7');
  if (/^(-+|S\/?I|S\/?L|SIN LOTE|N\/?A)?$/i.test(lote)) lote = '';
  if (!lote) {
    const fromTab = (String(sheetName).match(/\d{3,8}/) || [])[0];
    if (fromTab) { lote = fromTab; alertas.push(`Lote tomado del nombre de la pestaña («${sheetName}»): la celda LOTE está vacía`) }
  }
  rec.lote = lote;
  rec.variedad = text('B8');
  rec.producto = text('AF5');
  rec.mercado = ['V6', 'V7', 'V8'].some(a => text(a).toUpperCase() === 'X') ? { V6: 'nacional', V7: 'exportacion', V8: 'servicio' }[['V6', 'V7', 'V8'].find(a => text(a).toUpperCase() === 'X')] : '';
  const condicion = text('AJ17').toUpperCase();
  rec.condicion = condicion === 'A' || condicion === 'R' ? condicion : '';
  if (!rec.condicion) alertas.push('Condición no marcada en la hoja (AJ17)');
  rec.humedadPepa = pct(cell('B17'));
  rec.mariposasKg = nscNumber(cell('E17'));
  for (const [g, , keys] of NSC_GROUPS) for (const [k, , col] of keys) rec[`${g}_${k}`] = pct(cell(`${col}17`));
  if (!rec.lote) alertas.push('Sin N° de lote: asígnelo antes de guardar');
  if (!rec.fecha) alertas.push('Fecha no legible en B6');
  if (rec.humedadPepa === null && rec.def_total === null && rec.color_total === null) return { skipped: 'sin resultados en la fila 17' };
  rec.alertas = alertas;
  return { record: rec };
}

/** Normaliza un registro antes de guardar: números y campos vacíos fuera. */
export function nscNormalize(data = {}) {
  const out = { ...data, kind: NSC_KIND };
  for (const k of NUMERIC_FIELDS) {
    if (out[k] === '' || out[k] === undefined || out[k] === null) { delete out[k]; continue }
    const n = Number(String(out[k]).replace(',', '.'));
    if (!Number.isFinite(n) || n < 0) throw new Error(`Valor numérico inválido en ${k}`);
    if (k !== 'mariposasKg' && n > 100) throw new Error(`El porcentaje no puede superar 100 en ${k}`);
    out[k] = n;
  }
  for (const k of Object.keys(out)) if (out[k] === '') delete out[k];
  return out;
}

/** Clave para no importar dos veces la misma hoja. */
export function nscKey(r) { return [r.lote, r.fecha, String(r.hoja || '').toLowerCase()].join('|') }
