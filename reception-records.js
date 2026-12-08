export const RG063_DEFECTS = [
  ['gemelas', 'Gemelas'], ['deshidratadaLeve', 'Deshidratada leve'],
  ['deshidratadaGrave', 'Deshidratada grave'], ['goma', 'Goma'],
  ['puntaGoma', 'Punta goma'], ['fueraDeColor', 'Fuera de color'],
  ['mancha', 'Mancha'], ['mezclaVariedad', 'Mezcla de variedad'],
  ['rayadas', 'Rayadas'], ['partidas', 'Partidas'],
  ['hongoInactivo', 'Hongo inactivo'], ['hongoActivo', 'Hongo activo'],
  ['danoInsecto', 'Daño de insecto'], ['rancidez', 'Rancidez']
];

const COLORS = [
  ['extraLight', 'Extra light'], ['light', 'Light'], ['lightAmbar', 'Light ámbar'],
  ['ambar', 'Ámbar'], ['yellowI', 'Yellow (I)'], ['yellowII', 'Yellow (II)']
];
const GROUPS = [['mariposa', 'Mariposa'], ['cuarto', 'Cuarto'], ['cuartillo', 'Cuartillo']];
const EXTERNAL = [
  ['pelonAdherido', 'Pelón adherido'], ['hongoExterno', 'Hongo externo'],
  ['cascoAbierto', 'Casco abierto'], ['danoInsecto', 'Daño de insecto'],
  ['cascaraImperfecta', 'Cáscara imperfecta'], ['nuezQuebrada', 'Nuez quebrada'],
  ['manchaGrave', 'Mancha grave'], ['mezclaVariedades', 'Mezcla variedades'],
  ['nuezTrizada', 'Nuez trizada'], ['manchaLeve', 'Mancha leve'],
  ['tierraAdherida', 'Tierra adherida']
];
const SIZES = [
  ['menor28', '<28 mm'], ['mm28a30', '28,1 - 30 mm'],
  ['mm30a32', '30,1 - 32 mm'], ['mm32a34', '32,1 - 34 mm'],
  ['mm34a36', '34,1 - 36 mm'], ['mayor36', '> 36,1 mm']
];
const DEFECTS = [
  ['hongoInactivo', 'Hongo inactivo'], ['hongoActivo', 'Hongo activo'],
  ['resecaGrave', 'Reseca grave'], ['resecaLeve', 'Reseca leve'],
  ['danoInsecto', 'Daño por insecto'], ['manchaNaranja', 'Mancha naranja'],
  ['mancha', 'Mancha'], ['ranciaCristalina', 'Rancia o cristalina'],
  ['danoMecanico', 'Daño mecánico'], ['vana', 'Vana']
];
const CLARITY = [
  ['mariposa', 'Mariposa'], ['cuarto', 'Cuarto'], ['cuartillo', 'Cuartillo']
];
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const num = value => {
  const result = Number(String(value ?? '').replace(',', '.'));
  return Number.isFinite(result) ? result : 0;
};
const rounded = value => Math.round((value + Number.EPSILON) * 10) / 10;
const pct = (weight, total) => total ? rounded(weight * 100 / total) : 0;
const result = key => `<span data-rg001-result="${esc(key)}">—</span>`;
const text = (name, label, type = 'text', step = 'any') =>
  `<label>${esc(label)}<input name="${esc(name)}" type="${type}" ${type === 'number' ? `inputmode="decimal" min="0" step="${step}"` : ''}></label>`;
const input = (name, label, step = '0.1') =>
  `<td><input name="${esc(name)}" type="number" inputmode="decimal" min="0" step="${step}" aria-label="${esc(label)}"></td>`;
const percentCell = key => `<td class="rg-calculated-cell" data-rg001-result="${esc(key)}">—</td>`;
const section = title => `<div class="rg-form-section-heading"><h3>${esc(title)}</h3></div>`;
const table = (name, headings, rows, cls = '') =>
  `<div class="rg-table-wrap"><table class="rg-table ${cls}" data-rg001-table="${name}"><thead><tr>${headings.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const exportButtons = (hasExcel = true) => `
  <div class="form-actions wide">
    <button type="submit" class="primary">Guardar registro</button>
    <button type="button" class="secondary preview-current" data-type="recepcion">${hasExcel ? 'Vista previa PDF' : 'Abrir planilla Excel'}</button>
    <button type="button" class="secondary download-current" data-type="recepcion">${hasExcel ? 'Descargar PDF' : 'Descargar Excel'}</button>
    ${hasExcel ? '<button type="button" class="secondary rg063-export">Descargar Excel original</button>' :
      '<button type="button" class="secondary rg001-export">Descargar RG-CL-001 original (Excel)</button>'}
  </div>`;

const evidenceBlock = () => `${section('EVIDENCIAS DEL REGISTRO')}
    <div class="rg-input-grid rg-evidence-grid">
      <label class="upload wide">Fotografías del registro físico / producto<input name="fotos" type="file" accept="image/*" capture="environment" multiple><small class="photo-count" data-photo-for="fotos">Sin fotos</small></label>
      <label class="upload wide">Adjuntar Excel o PDF ya completado<input name="adjuntos" type="file" accept=".xlsx,.xls,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel" multiple><small class="photo-count" data-photo-for="adjuntos">Sin archivos</small></label>
    </div>
    <p class="rg-static-line">Los archivos se guardan en este equipo y se respaldan de forma segura al haber conexión. Se consultan en Registros → Evidencias.</p>`;

// Rayadas = rayada leve + rayada grave cuando se informan por separado; si no, el valor de «Rayadas».
export function rg063Rayadas(r = {}) {
  const split = ['rayadaLeve', 'rayadaGrave'].some(k => r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '');
  return split ? num(r.rayadaLeve) + num(r.rayadaGrave) : num(r.rayadas);
}
// Daño de insecto = tela + chícharo + orificio cuando se informan por separado; si no, el valor de «Daño de insecto».
export const RG063_INSECTO = [['danoInsectoTela', 'Tela'], ['danoInsectoChicharo', 'Chícharo'], ['danoInsectoOrificio', 'Orificio']];
export function rg063Insecto(r = {}) {
  const split = RG063_INSECTO.some(([k]) => r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '');
  return split ? rounded(RG063_INSECTO.reduce((t, [k]) => t + num(r[k]), 0)) : num(r.danoInsecto);
}
// Unidades en 100 g y por onza: promedio de las lecturas si se informan; si no, el valor único.
export const RG063_U100_N = 5, RG063_UOZ_N = 3;
const lecturas = (r, base, nLect) => Array.from({ length: nLect }, (_, i) => r[`${base}_${i + 1}`]).filter(v => v !== undefined && v !== null && String(v).trim() !== '').map(num).filter(n => n > 0);
const promedio = (r, base, nLect) => { const l = lecturas(r, base, nLect); return l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length * 10) / 10 : (String(r[base] ?? '').trim() === '' ? null : num(r[base])); };
export const rg063Unidades100 = (r = {}) => promedio(r, 'unidades100g', RG063_U100_N);
export const rg063UnidadesOnza = (r = {}) => promedio(r, 'unidadesOnza', RG063_UOZ_N);
export const rg063Lecturas100 = (r = {}) => lecturas(r, 'unidades100g', RG063_U100_N);
export const rg063LecturasOnza = (r = {}) => lecturas(r, 'unidadesOnza', RG063_UOZ_N);
export function calculateRg063Total(record = {}) {
  return rounded(RG063_DEFECTS.reduce((sum, [key]) => sum + (key === 'rayadas' ? rg063Rayadas(record) : key === 'danoInsecto' ? rg063Insecto(record) : num(record[key])), 0));
}

export function calculateRg001(record = {}) {
  const generalWeight = SIZES.reduce((sum, [key]) => sum + num(record[`rg001_size_${key}`]), 0);
  const externalWeights = EXTERNAL.map(([key]) => num(record[`rg001_ext_${key}`]));
  const externalDefectWeight = externalWeights.reduce((sum, n) => sum + n, 0);
  const colorRows = GROUPS.map(([group]) => COLORS.map(([color]) => num(record[`rg001_color_${group}_${color}`])));
  const colorRowTotals = colorRows.map(row => row.reduce((sum, n) => sum + n, 0));
  const colorTotals = COLORS.map((_, col) => colorRows.reduce((sum, row) => sum + row[col], 0));
  const exportWeight = colorRowTotals.reduce((sum, n) => sum + n, 0);
  const defectWeights = DEFECTS.map(([key]) => num(record[`rg001_defect_${key}`]));
  const kernelDefectWeight = defectWeights.reduce((sum, n) => sum + n, 0);
  const kernelWeight = exportWeight + kernelDefectWeight;
  const sampleWeight = num(record.rg001_pesoMuestra);
  const measuredKernelWeight = num(record.rg001_pesoPepaMedido);
  const measuredShellWeight = num(record.rg001_pesoCascaraMedido);
  const clarityWeights = CLARITY.map(([group]) => ['clara', 'oscuro'].map(tone => num(record[`rg001_clarity_${group}_${tone}`])));
  const categoryWeights = colorRowTotals;
  const externalSampleWeight = 1000;
  return {
    generalWeight, externalSampleWeight, externalWeights, externalDefectWeight,
    healthyWeight: externalSampleWeight - externalDefectWeight,
    externalPercentages: externalWeights.map(n => pct(n, externalSampleWeight)),
    sizePercentages: SIZES.map(([key]) => pct(num(record[`rg001_size_${key}`]), 1000)),
    sampleWeight, measuredKernelWeight, measuredShellWeight, shellWeight: sampleWeight - kernelWeight,
    kernelYield: pct(kernelWeight, sampleWeight), categoryWeights,
    categoryPercentages: categoryWeights.map(n => pct(n, kernelWeight)),
    colorRows, colorRowTotals, colorTotals, exportWeight, kernelWeight,
    defectWeights, kernelDefectWeight, clarityWeights,
    colorPercent: pct(exportWeight, kernelWeight), defectPercent: pct(kernelDefectWeight, kernelWeight),
    isCalibreValid: Math.abs(generalWeight - 1000) < 0.01,
    isExternalValid: externalDefectWeight <= 1000 && externalWeights.every(n => n >= 0),
    isAllWeightsValid: [...externalWeights, ...colorRows.flat(), ...defectWeights, ...clarityWeights.flat(), ...SIZES.map(([key]) => num(record[`rg001_size_${key}`]))].every(n => Number.isFinite(n) && n >= 0),
    isInternalValid: sampleWeight > 0 && kernelWeight > 0 && kernelWeight <= sampleWeight &&
      measuredKernelWeight > 0 && Math.abs(kernelWeight - measuredKernelWeight) < 0.01 &&
      measuredShellWeight >= 0 && Math.abs(sampleWeight - measuredKernelWeight - measuredShellWeight) < 0.01,
    isClarityValid: Math.abs(clarityWeights.reduce((sum, row) => sum + row[0] + row[1], 0) - kernelDefectWeight) < 0.01,
  };
}

// Vista en pantalla con la MISMA distribución de la planilla RG-CL-001 (Código RG-CL-001 · Versión 1 · 01/03/2022).
// Los nombres de campo son los mismos de siempre: guardado, borradores, PDF y Excel original no cambian.
const xr = key => `<span data-rg001-result="${esc(key)}">—</span>`;
const xc = key => `<td class="xs-calc">${xr(key)}</td>`;
const xin = (name, label, step = 'any', extra = '') =>
  `<td class="xs-in"><input name="${esc(name)}" type="number" inputmode="decimal" min="0" step="${step}" aria-label="${esc(label)}"${extra}></td>`;
const xtxt = (name, label, type = 'text', attrs = '') =>
  `<input name="${esc(name)}" type="${type}" aria-label="${esc(label)}"${type === 'number' ? ' inputmode="decimal" min="0" step="any"' : ''}${attrs}>`;
const xhead = (n, title) => `<h3 class="xs-section">${n ? `${n}. ` : ''}${esc(title)}</h3>`;
const xtable = (cls, head, rows) => `<div class="xs-wrap"><table class="xs-table ${cls}">${head ? `<thead>${head}</thead>` : ''}<tbody>${rows.join('')}</tbody></table></div>`;

export function renderRg001Form() {
  const extRows = EXTERNAL.map(([key, label]) => `<tr><th>${esc(label.toUpperCase())}</th>${xin(`rg001_ext_${key}`, label, '0.1')}${xc(`x_ext_${key}`)}</tr>`);
  extRows.push(`<tr class="xs-total"><th>TOTAL NUECES SANAS</th>${xc('x_ext_sanas_w')}${xc('x_ext_sanas')}</tr>`);
  extRows.push(`<tr class="xs-total"><th>TOTAL GENERAL</th><td class="xs-calc">1.000,0</td><td class="xs-calc">100,0 %</td></tr>`);
  extRows.push(`<tr class="xs-total"><th>TOTAL NUECES C/DEFECTOS</th>${xc('x_ext_defectos_w')}${xc('x_ext_defectos')}</tr>`);
  const sizeRows = SIZES.map(([key, label]) => `<tr><th>${esc(label)}</th>${xin(`rg001_size_${key}`, label, '1')}${xc(`x_size_${key}`)}</tr>`);
  sizeRows.push(`<tr class="xs-total"><th>TOTAL</th>${xc('generalWeight')}${xc('x_size_total')}</tr>`);
  const colorHead = `<tr><th rowspan="2">CATEGORÍA</th><th colspan="8">PESO PEPA</th></tr><tr><th></th>${COLORS.map(([, l]) => `<th>${esc(l.toUpperCase())}</th>`).join('')}<th>TOTAL</th></tr>`;
  const colorRows = GROUPS.flatMap(([g, label]) => [
    `<tr><th rowspan="2">${esc(label.toUpperCase())}</th><td class="xs-lab">PESO</td>${COLORS.map(([c, cl]) => xin(`rg001_color_${g}_${c}`, `${label} ${cl}`, '0.1')).join('')}${xc(`x_color_${g}_total`)}</tr>`,
    `<tr class="xs-pct"><td class="xs-lab">%</td>${COLORS.map(([c]) => xc(`x_colorpct_${g}_${c}`)).join('')}${xc(`x_colorpct_${g}_total`)}</tr>`]);
  colorRows.push(`<tr class="xs-total"><th rowspan="2">TOTAL EXPORTACION</th><td class="xs-lab">PESO</td>${COLORS.map(([c]) => xc(`x_colortot_${c}`)).join('')}${xc('x_colortot_total')}</tr>`,
    `<tr class="xs-total xs-pct"><td class="xs-lab">%</td>${COLORS.map(([c]) => xc(`x_colortotpct_${c}`)).join('')}${xc('x_colortotpct_total')}</tr>`);
  const clarHead = `<tr><th rowspan="2">CATEGORÍA</th><th colspan="4">PESO PEPA</th></tr><tr><th></th><th>CLARA</th><th>OSCURO</th><th>TOTAL</th></tr>`;
  const clarRows = CLARITY.flatMap(([g, label]) => [
    `<tr><th rowspan="2">${esc(label.toUpperCase())}</th><td class="xs-lab">PESO</td>${xin(`rg001_clarity_${g}_clara`, `${label} clara`, '0.1')}${xin(`rg001_clarity_${g}_oscuro`, `${label} oscuro`, '0.1')}${xc(`x_clar_${g}_total`)}</tr>`,
    `<tr class="xs-pct"><td class="xs-lab">%</td>${xc(`x_clarpct_${g}_clara`)}${xc(`x_clarpct_${g}_oscuro`)}${xc(`x_clarpct_${g}_total`)}</tr>`]);
  clarRows.push(`<tr class="xs-total"><th rowspan="2">PEPA CON DEFECTOS</th><td class="xs-lab">PESO</td>${xc('x_clar_clara')}${xc('x_clar_oscuro')}${xc('x_clar_total')}</tr>`,
    `<tr class="xs-total xs-pct"><td class="xs-lab">%</td>${xc('x_clarpct_clara')}${xc('x_clarpct_oscuro')}${xc('x_clarpct_total')}</tr>`);
  const summaryRows = [...COLORS.map(([c, l]) => `<tr><th>${esc(l.toUpperCase())}</th>${xc(`x_sum_${c}`)}${xc(`x_sumpct_${c}`)}</tr>`),
    `<tr><th>PEPA/DAÑO</th>${xc('x_sum_dano')}${xc('x_sumpct_dano')}</tr>`,
    `<tr class="xs-total"><th>TOTAL</th>${xc('x_sum_total')}${xc('x_sumpct_total')}</tr>`];
  return `<form id="rg001Form" class="rg-record-form xs-sheet" data-reception-record="rg-cl-001">
    <input type="hidden" name="id"><input type="hidden" name="kind" value="rg-cl-001">
    <div class="xs-title">
      <div class="xs-logo"><img src="assets/acsa-logo.png" alt="ACSA"></div>
      <div class="xs-name">REGISTRO NUEZ CON CÁSCARA SECA</div>
      <table class="xs-code"><tbody><tr><th>Código:</th><td>RG-CL-001</td></tr><tr><th>Fecha:</th><td>31/03/2020</td></tr><tr><th>Versión:</th><td>1</td></tr><tr><th>Última revisión:</th><td>01/03/2022 / V1</td></tr></tbody></table>
    </div>
    <div class="xs-wrap"><table class="xs-table xs-ident"><tbody>
      <tr><th>PRODUCTOR:</th><td colspan="3">${xtxt('proveedor', 'Productor')}</td><th>TAM. MUESTRA:</th><td colspan="3">${xtxt('tamMuestra', 'Tamaño muestra', 'text', ' placeholder="1 KILO"')}</td></tr>
      <tr><th>H° INICIAL (%):</th><td colspan="3">${xtxt('rg001_humedadInicial', 'Humedad inicial', 'number')}</td><th>Hª FINAL PEPA (%):</th><td colspan="3">${xtxt('rg001_humedadFinal', 'Humedad final pepa', 'number')}</td></tr>
      <tr><th>VARIEDAD:</th><td colspan="3">${xtxt('variedad', 'Variedad')}</td><th>TOLERANCIA H° FINAL:</th><td colspan="3"><input name="rg001_tolerancia" type="text" value="4-5%" readonly aria-label="Tolerancia humedad final 4 a 5 por ciento"></td></tr>
      <tr><th>FECHA:</th><td>${xtxt('fecha', 'Fecha', 'date')}</td><th>Nº RECEPCION:</th><td>${xtxt('rg001_recepcion', 'Número de recepción')}</td><th>Nº SECADO:</th><td colspan="3">${xtxt('rg001_secado', 'Número de secado', 'text', ' placeholder="NA"')}</td></tr>
      <tr><th>TAM. LOTE (kg):</th><td colspan="3">${xtxt('tamLote', 'Tamaño lote')}</td><th>SERVICIO</th><td class="xs-check"><input type="radio" name="rg001_tipoRecepcion" value="servicio" aria-label="Servicio"></td><th>INTERNO</th><td class="xs-check"><input type="radio" name="rg001_tipoRecepcion" value="interno" aria-label="Interno"></td></tr>
    </tbody></table></div>

    ${xhead(1, 'ANALISIS EXTERNO')}
    <div class="xs-pair">
      ${xtable('xs-ext', '<tr><th>CALIDAD EXTERNA</th><th>PESO</th><th>%</th></tr>', extRows)}
      <div>${xtable('xs-size', '<tr><th>CALIBRE</th><th>PESO (grs)</th><th>%</th></tr>', sizeRows)}
        <p class="xs-note" data-rg001-calibre-alert role="status"></p><p class="xs-note" data-rg001-externo-alert role="status"></p></div>
    </div>

    ${xhead(2, 'ANALISIS INTERNO (PEPA)')}
    <div class="xs-pair">
      <div class="xs-stack">
        <div class="xs-row2">
          ${xtable('xs-yield', '<tr><th colspan="4">RENDIMIENTO</th></tr><tr><th>PESO MUESTRA (grs)</th><th>KILOS CASCARA</th><th>KILOS PEPA</th><th>%</th></tr>',
            [`<tr>${xin('rg001_pesoMuestra', 'Peso muestra', '0.1')}<td class="xs-calc"><input name="rg001_pesoCascaraMedido" type="number" readonly aria-label="Kilos cáscara (calculado)"></td><td class="xs-calc"><input name="rg001_pesoPepaMedido" type="number" readonly aria-label="Kilos pepa (calculado)"></td>${xc('x_yield')}</tr>`])}
          ${xtable('xs-mk', '', [`<tr><th>MARIPOSAS X KILO</th>${xin('rg001_mariposasKilo', 'Mariposas por kilo', '1')}</tr>`, `<tr><th>MARIPOSAS XS (%)</th>${xin('rg001_mariposasXs', 'Mariposas XS', '0.1')}</tr>`])}
        </div>
        ${xtable('xs-cat', '<tr><th colspan="5">% POR CATEGORÍA</th></tr><tr><th>CATEGORÍA</th><th>MARIPOSA</th><th>CUARTO</th><th>CUARTILLO</th><th>TOTAL</th></tr>',
          [`<tr><th>PESO (grs)</th>${xc('x_cat_mariposa')}${xc('x_cat_cuarto')}${xc('x_cat_cuartillo')}${xc('x_cat_total')}</tr>`,
           `<tr class="xs-pct"><th>%</th>${xc('x_catpct_mariposa')}${xc('x_catpct_cuarto')}${xc('x_catpct_cuartillo')}${xc('x_catpct_total')}</tr>`])}
        <p class="xs-note" data-rg001-interno-alert role="status"></p>
      </div>
      ${xtable('xs-summary', '<tr><th>COLOR</th><th>PESO</th><th>%</th></tr>', summaryRows)}
    </div>

    ${xhead(3, 'ANALISIS DE COLOR')}
    <div class="xs-pair xs-pair-wide">
      ${xtable('xs-color', colorHead, colorRows)}
      ${xtable('xs-clar', clarHead, clarRows)}
    </div>
    <p class="xs-note" data-rg001-color-alert role="status"></p><p class="xs-note" data-rg001-clarity-alert role="status"></p>

    ${xhead(4, 'ANALISIS DE PEPA CON DEFECTOS')}
    ${xtable('xs-defects', `<tr><th>ANALISIS DE PEPA CON DEFECTOS</th>${DEFECTS.map(([, l]) => `<th>${esc(l.toUpperCase())}</th>`).join('')}<th>TOTAL DEFECTOS</th></tr>`,
      [`<tr><th>PESO</th>${DEFECTS.map(([k, l]) => xin(`rg001_defect_${k}`, l, '0.1')).join('')}${xc('x_def_total')}</tr>`,
       `<tr class="xs-pct"><th>%</th>${DEFECTS.map(([k]) => xc(`x_defpct_${k}`)).join('')}${xc('x_defpct_total')}</tr>`])}

    <div class="xs-obs"><label>OBSERVACIONES:<textarea name="rg001_observaciones" rows="4" aria-label="Observaciones"></textarea></label></div>
    <div class="xs-signs">
      <label><input name="rg001_realizadoPor" aria-label="Realizado por: nombre"><span>REALIZADO POR</span></label>
      <label><input name="rg001_jefeSeccion" value="CRISTINA PARRAGUEZ" readonly aria-label="Revisado por"><span>REVISADO POR</span></label>
      <label><input name="rg001_revisadoPor" value="GERALDINE ZAMORANO" readonly aria-label="Verificado por"><span>VERIFICADO POR</span></label>
    </div>

    <details class="xs-extra"><summary>Datos complementarios de la app (no se imprimen en la planilla)</summary>
      <div class="rg-input-grid">
        <label>Resultado<select name="rg001_cumplimiento"><option value="">Seleccionar</option><option value="cumple">Cumple</option><option value="no_cumple">No cumple</option></select></label>
        <label>ACCIÓN CORRECTIVA<input name="rg001_accionCorrectiva"></label>
      </div>
    </details>
    ${evidenceBlock()}
    ${exportButtons(false).replace('Vista previa PDF', 'Vista previa planilla original').replace('Descargar PDF', 'Descargar planilla original')}
  </form>`;
}

// Valores de la planilla en pantalla, con las mismas fórmulas del Excel original:
// % de calidad externa = peso / 1.000 (B32); % calibre = peso / total calibre (J26);
// pepa total F43 = por categoría (color + clara/oscuro); todos los % de pepa = peso / F43.
function updateRg001Sheet(form, data, c) {
  const put = (key, text) => form.querySelectorAll(`[data-rg001-result="${key}"]`).forEach(n => { n.textContent = text; });
  const g1 = v => `${rounded(v).toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
  const p1 = (v, total) => total ? `${(Math.round(v * 1000 / total) / 10).toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %` : '—';
  EXTERNAL.forEach(([k], i) => put(`x_ext_${k}`, p1(c.externalWeights[i], 1000)));
  put('x_ext_sanas', p1(c.healthyWeight, 1000)); put('x_ext_defectos', p1(c.externalDefectWeight, 1000));
  SIZES.forEach(([k]) => put(`x_size_${k}`, p1(num(data[`rg001_size_${k}`]), c.generalWeight)));
  put('x_size_total', p1(c.generalWeight, c.generalWeight));
  put('x_yield', p1(c.kernelWeight, c.sampleWeight));
  put('x_ext_sanas_w', g1(c.healthyWeight)); put('x_ext_defectos_w', g1(c.externalDefectWeight)); put('x_def_total', g1(c.kernelDefectWeight));
  const clar = c.clarityWeights.map(([a, b]) => a + b);
  const cat = c.colorRowTotals.map((v, i) => v + clar[i]);
  const F = cat.reduce((a, b) => a + b, 0);
  GROUPS.forEach(([g], i) => { put(`x_cat_${g}`, g1(cat[i])); put(`x_catpct_${g}`, p1(cat[i], F)); });
  put('x_cat_total', g1(F)); put('x_catpct_total', p1(F, F));
  GROUPS.forEach(([g], i) => {
    COLORS.forEach(([col], j) => put(`x_colorpct_${g}_${col}`, p1(c.colorRows[i][j], F)));
    put(`x_color_${g}_total`, g1(c.colorRowTotals[i])); put(`x_colorpct_${g}_total`, p1(c.colorRowTotals[i], F));
  });
  COLORS.forEach(([col], j) => { put(`x_colortot_${col}`, g1(c.colorTotals[j])); put(`x_colortotpct_${col}`, p1(c.colorTotals[j], F)); });
  put('x_colortot_total', g1(c.exportWeight)); put('x_colortotpct_total', p1(c.exportWeight, F));
  const light = c.clarityWeights.reduce((s, r) => s + r[0], 0), dark = c.clarityWeights.reduce((s, r) => s + r[1], 0);
  CLARITY.forEach(([g], i) => {
    put(`x_clar_${g}_total`, g1(clar[i]));
    put(`x_clarpct_${g}_clara`, p1(c.clarityWeights[i][0], F)); put(`x_clarpct_${g}_oscuro`, p1(c.clarityWeights[i][1], F)); put(`x_clarpct_${g}_total`, p1(clar[i], F));
  });
  put('x_clar_clara', g1(light)); put('x_clar_oscuro', g1(dark)); put('x_clar_total', g1(light + dark));
  put('x_clarpct_clara', p1(light, F)); put('x_clarpct_oscuro', p1(dark, F)); put('x_clarpct_total', p1(light + dark, F));
  const M45 = c.exportWeight + light + dark;
  COLORS.forEach(([col], j) => { put(`x_sum_${col}`, g1(c.colorTotals[j])); put(`x_sumpct_${col}`, p1(c.colorTotals[j], M45)); });
  put('x_sum_dano', g1(light + dark)); put('x_sumpct_dano', p1(light + dark, M45));
  put('x_sum_total', g1(M45)); put('x_sumpct_total', p1(M45, M45));
  DEFECTS.forEach(([k], i) => put(`x_defpct_${k}`, p1(c.defectWeights[i], F)));
  put('x_defpct_total', p1(c.kernelDefectWeight, F));
}

export function updateRg001Results(form) {
  if (!form) return;
  const sample = form.elements.namedItem('rg001_pesoMuestra');
  const pepa = form.elements.namedItem('rg001_pesoPepaMedido');
  const cascara = form.elements.namedItem('rg001_pesoCascaraMedido');
  const entered = Object.fromEntries(new FormData(form).entries());
  const calculated = calculateRg001(entered);
  if (pepa) pepa.value = calculated.kernelWeight ? String(calculated.kernelWeight) : '';
  if (cascara) cascara.value = calculated.sampleWeight > 0 && calculated.kernelWeight <= calculated.sampleWeight ? String(rounded(calculated.sampleWeight - calculated.kernelWeight)) : '';
  const data = Object.fromEntries(new FormData(form).entries());
  const c = calculateRg001(data);
  const set = (key, value, unit = 'g') => {
    form.querySelectorAll(`[data-rg001-result="${key}"]`).forEach(node => { node.textContent = `${value.toFixed(1)} ${unit}`.trim(); });
  };
  const setPct = (key, value) => set(key, value, '%');
  const alert = (key, message, valid) => {
    const node = form.querySelector(`[data-rg001-${key}-alert]`);
    if (node) { node.textContent = message; node.style.color = valid ? '#18794e' : '#b42318'; node.style.fontWeight = '600'; }
  };
  set('generalWeight', c.generalWeight); setPct('sizeTotal', pct(c.generalWeight, 1000));
  const totalCell = form.querySelector('[data-rg001-result="generalWeight"]');
  if (totalCell) {
    totalCell.textContent = `${c.generalWeight.toLocaleString('es-CL', {maximumFractionDigits: 1})} / 1.000 g`;
    totalCell.style.color = c.isCalibreValid ? '#18794e' : '#b42318';
    totalCell.style.fontWeight = '700';
  }
  const totalPercentCell = form.querySelector('[data-rg001-result="sizeTotal"]');
  if (totalPercentCell) {
    totalPercentCell.style.color = c.isCalibreValid ? '#18794e' : '#b42318';
    totalPercentCell.style.fontWeight = '700';
  }
  SIZES.forEach(([key], i) => setPct(`size_${key}`, c.sizePercentages[i]));
  alert('calibre', c.isCalibreValid ? 'Calibre correcto: 1.000 g (100 %).' : `Calibre: ${c.generalWeight.toFixed(1)} g de 1.000 g. ${c.generalWeight < 1000 ? 'Faltan' : 'Sobran'} ${Math.abs(1000-c.generalWeight).toFixed(1)} g.`, c.isCalibreValid);
  set('externalDefectWeight', c.externalDefectWeight); set('healthyWeight', c.healthyWeight);
  setPct('externalTotal', pct(c.externalDefectWeight, 1000)); setPct('healthy', pct(c.healthyWeight, 1000));
  EXTERNAL.forEach(([key], i) => setPct(`ext_${key}`, c.externalPercentages[i]));
  alert('externo', c.isExternalValid ? 'Total externo: 1.000 g (sanas + defectos).' : 'Error: los defectos externos superan los 1.000 g.', c.isExternalValid);
  GROUPS.forEach(([group], i) => { COLORS.forEach(([color], j) => setPct(`colorCell_${group}_${color}`, pct(c.colorRows[i][j], c.kernelWeight))); set(`colorGroup_${group}`, c.colorRowTotals[i]); setPct(`colorGroup_${group}`, c.categoryPercentages[i]); });
  COLORS.forEach(([color], i) => set(`colorTotal_${color}`, c.colorTotals[i]));
  set('exportWeight', c.exportWeight); setPct('exportTotal', c.colorPercent);
  DEFECTS.forEach(([key], i) => setPct(`defect_${key}`, pct(c.defectWeights[i], c.kernelWeight)));
  set('defectTotal', c.kernelDefectWeight); setPct('defectTotalPercent', c.defectPercent);
  set('kernelWeight', c.kernelWeight); setPct('combinedPercent', c.kernelWeight ? 100 : 0);
  alert('color', c.kernelWeight ? `Color ${c.colorPercent.toFixed(1)} % + defectos ${c.defectPercent.toFixed(1)} % = ${(c.colorPercent+c.defectPercent).toFixed(1)} %. Comparar con peso de pepa medido.` : 'Ingrese los pesos de color y defectos.', !!c.kernelWeight);
  CLARITY.forEach(([group], i) => { const total = c.clarityWeights[i][0] + c.clarityWeights[i][1]; set(`clarityTotal_${group}`, total); setPct(`clarityPct_${group}`, pct(total, c.kernelWeight)); });
  const light = c.clarityWeights.reduce((sum, row) => sum + row[0], 0);
  const dark = c.clarityWeights.reduce((sum, row) => sum + row[1], 0);
  const clarityTotal = light + dark;
  set('clarityLight', light); set('clarityDark', dark); set('clarityTotal', clarityTotal); setPct('clarityPctTotal', pct(clarityTotal, c.kernelWeight));
  const clarityEntered = CLARITY.some(([group]) => ['clara','oscuro'].some(tone => data[`rg001_clarity_${group}_${tone}`] !== ''));
  alert('clarity', !clarityEntered || c.isClarityValid ? 'Clasificación clara/oscura correcta: coincide con el análisis de pepa con defectos (sección 4).' : `Atención: peso pepa por categoría ${clarityTotal.toFixed(1)} g, peso de pepa con defectos ${c.kernelDefectWeight.toFixed(1)} g (sección 4).`, !clarityEntered || c.isClarityValid);
  set('shellWeight', c.shellWeight); setPct('kernelYield', c.kernelYield);
  alert('interno', c.isInternalValid ? 'Conciliación correcta: pepa medida = color + defectos; cáscara + pepa = muestra.' : `Revise: muestra ${c.sampleWeight.toFixed(1)} g; cáscara medida ${c.measuredShellWeight.toFixed(1)} g; pepa medida ${c.measuredKernelWeight.toFixed(1)} g; color + defectos ${c.kernelWeight.toFixed(1)} g.`, c.isInternalValid);
  updateRg001Sheet(form, data, c);
}

export function renderRg063Form() {
  const defectInputs = RG063_DEFECTS.filter(([key]) => key !== 'danoInsecto').map(([key, label]) =>
    `<label>${esc(label)} (%)<input name="${key}" type="number" inputmode="decimal" min="0" max="100" step="0.1"></label>`).join('');
  const insectInputs = RG063_INSECTO.map(([key, label]) =>
    `<label>${esc(label)} (%)<input name="${key}" type="number" inputmode="decimal" min="0" max="100" step="0.1"></label>`).join('');
  const weighingBlocks = ['Izquierda', 'Derecha'].map(side =>
    `<fieldset class="rg063-weighing-block"><legend>${side} · 8 verificaciones</legend><div class="rg063-reading-grid">${Array.from({ length: 8 }, (_, index) =>
      `<div class="rg063-reading"><b>${index + 1}</b><label>Hora<input name="pesaje${side}Hora${index + 1}" type="time"></label><label>Peso<input name="pesaje${side}Peso1_${index + 1}" type="number" inputmode="decimal" min="0" step="0.001"></label><label>Peso<input name="pesaje${side}Peso2_${index + 1}" type="number" inputmode="decimal" min="0" step="0.001"></label></div>`).join('')}</div></fieldset>`).join('');
  return `<form id="rg063Form" class="rg-record-form" data-reception-record="rg-cl-063">
    <input type="hidden" name="id"><input type="hidden" name="kind" value="rg-cl-063">
    ${section('REGISTRO · ALMENDRA SIN CÁSCARA')}
    <p class="rg-intro">RG-CL-063 · Exportación basada en la plantilla Excel original.</p>
    <div class="rg-input-grid">
      ${text('productor', 'PRODUCTOR')}${text('fecha', 'FECHA', 'date')}
      ${text('tamLote', 'TAM. LOTE')}${text('producto', 'PRODUCTO')}
      ${text('lote', 'LOTE')}${text('humedadPepa', 'HUMEDAD PEPA (%)', 'number')}
      ${text('variedad', 'VARIEDAD')}${text('calibre', 'CALIBRE')}
      <label>Mercado<select name="mercado"><option value="">Seleccionar</option><option value="nacional">Mercado nacional</option><option value="exportacion">Exportación</option></select></label>
    </div>
    <p class="rg-static-line">TAM. MUESTRA: 500 GRS · TOLERANCIA: 5 - 6% (fijos de la plantilla)</p>
    ${section('CALIBRE · UNIDADES')}
    <p class="rg-static-line">Cuenta las unidades en 100 g (hasta 5 veces) y por onza (hasta 3 veces). La app saca el promedio de cada una.</p>
    <div class="rg-input-grid rg063-units">
      ${Array.from({ length: RG063_U100_N }, (_, i) => text(`unidades100g_${i + 1}`, `100 G · LECTURA ${i + 1}`, 'number', '1')).join('')}
      <label>PROMEDIO UNID/100 G<input name="unidades100g" type="number" inputmode="decimal" step="any"></label>
      ${Array.from({ length: RG063_UOZ_N }, (_, i) => text(`unidadesOnza_${i + 1}`, `ONZA · LECTURA ${i + 1}`, 'number', '1')).join('')}
      <label>PROMEDIO UNID/OZ<input name="unidadesOnza" type="number" inputmode="decimal" step="any"></label>
    </div>
    ${section('RAYADO (%)')}<div class="rg-input-grid rg-small-grid">${text('rayadaLeve', 'RAYADA LEVE (%)', 'number')}${text('rayadaGrave', 'RAYADA GRAVE (%)', 'number')}</div>
    <p class="rg-static-line">Si informa rayada leve y grave, «Rayadas» se calcula como su suma (no se cuenta dos veces en el total).</p>
    ${section('DEFECTOS (%)')}<div class="rg063-defects">${defectInputs}</div>
    ${section('DAÑO DE INSECTO (%)')}<div class="rg-input-grid rg-small-grid rg063-insect">${insectInputs}<label>TOTAL DAÑO DE INSECTO<input name="danoInsecto" type="number" inputmode="decimal" min="0" max="100" step="0.1" data-rg063-insect></label></div>
    <p class="rg-static-line">Tela, chícharo y orificio se suman solos en «Total daño de insecto» (columna DAÑO DE INSECTO de la planilla).</p>
    <div class="rg063-summary"><b>TOTAL DEFECTOS</b><output data-rg063-total>0,0%</output><small>Fórmula de la planilla: =+SUM(F12:V12)</small></div>
    <div class="rg-input-grid rg-small-grid">
      ${text('impurezas', 'IMPUREZAS')}${text('materiaExtrana', 'MATERIA EXTRAÑA')}
      <label>CONDICIÓN<select name="condicion"><option value="">Seleccionar</option><option value="A">A · Aprobado</option><option value="R">R · Rechazado</option></select></label>
      ${text('observacionesFila', 'OBSERVACIONES DE FILA')}
    </div>
    ${section('VERIFICACIÓN PESAJE')}
    <p class="rg-static-line">16 verificaciones; cada una contiene HORA, PESO y PESO como en la planilla original.</p>
    <div class="rg063-weighing">${weighingBlocks}</div>
    ${section('OBSERVACIÓN Y RESPONSABLES')}
    <div class="rg-input-grid">${text('observacion', 'OBSERVACIÓN')}${text('realizadoPor', 'REALIZADO POR')}${text('verificadoPor', 'VERIFICADO POR')}</div>
    ${evidenceBlock()}
    ${exportButtons(true)}
  </form>`;
}

// Resumen de datos adicionales (unid/oz, unid/100 g, rayado e insecto) para textos e importación de planillas antiguas.
export function rg063Extras(r) {
  const l100 = rg063Lecturas100(r), loz = rg063LecturasOnza(r), u100 = rg063Unidades100(r), uoz = rg063UnidadesOnza(r);
  const parts = [['Unid/oz', uoz === null ? '' : (loz.length > 1 ? `${uoz} (${loz.join('-')})` : uoz), ''], ['Unid/100 g', u100 === null ? '' : (l100.length > 1 ? `${u100} (${l100.join('-')})` : u100), ''], ['Rayada leve', r.rayadaLeve, '%'], ['Rayada grave', r.rayadaGrave, '%'],
    ['Insecto tela', r.danoInsectoTela, '%'], ['Insecto chícharo', r.danoInsectoChicharo, '%'], ['Insecto orificio', r.danoInsectoOrificio, '%']]
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '').map(([l, v, u]) => `${l}: ${String(v).replace('.', ',')}${u}`);
  return parts.length ? `Datos adicionales: ${parts.join(' · ')}` : '';
}

export async function buildRg063Workbook(templateBytes, record, JSZipClass = globalThis.JSZip) {
  if (!JSZipClass) throw new Error('No se pudo cargar la herramienta para completar Excel.');
  const zip = await JSZipClass.loadAsync(templateBytes);
  const path = 'xl/worksheets/sheet1.xml';
  const sheet = zip.file(path);
  if (!sheet) throw new Error('La plantilla no tiene la hoja original RG-CL-063.');
  let xml = await sheet.async('string');
  // Plantilla con desglose (dic 2026): rayada leve/grave y daño de insecto tela/chícharo/orificio en columnas propias; unidades en la fila 13.
  const l100 = rg063Lecturas100(record), loz = rg063LecturasOnza(record), u100 = rg063Unidades100(record), uoz = rg063UnidadesOnza(record);
  const has = k => String(record[k] ?? '').trim() !== '';
  const notas = [];
  // Registros antiguos sin desglose: el total va en la primera columna del grupo (así la suma no cambia) y se aclara en la observación.
  const rayaSinDesglose = !has('rayadaLeve') && !has('rayadaGrave') && has('rayadas');
  const insectoSinDesglose = !RG063_INSECTO.some(([k]) => has(k)) && has('danoInsecto');
  if (rayaSinDesglose) notas.push(`Rayadas ${String(record.rayadas).replace('.', ',')}% sin desglose leve/grave (anotado en RAYADA LEVE)`);
  if (insectoSinDesglose) notas.push(`Daño de insecto ${String(record.danoInsecto).replace('.', ',')}% sin desglose (anotado en TELA)`);
  const cells = {
    D5: record.productor, D6: record.fecha ? dateSerial(record.fecha) : '',
    D7: record.tamLote, A12: record.producto, B12: record.lote,
    C12: excelPercent(record.humedadPepa), D12: record.variedad, E12: record.calibre,
    X12: record.impurezas, Y12: record.materiaExtrana, Z12: record.condicion,
    AA12: record.observacionesFila, A19: [record.observacion, ...notas].filter(Boolean).join(' · '),
    A22: record.realizadoPor, Q22: record.verificadoPor,
    W7: record.mercado === 'nacional' ? 'X' : '',
    AA7: record.mercado === 'exportacion' ? 'X' : '',
    D13: l100.length ? l100.join(' - ') : '', K13: u100 === null ? '' : u100,
    N13: uoz === null ? '' : (loz.length > 1 ? `${String(uoz).replace('.', ',')} (${loz.join(' - ')})` : uoz)
  };
  const DEFECT_COLS = { gemelas: 'F', deshidratadaLeve: 'G', deshidratadaGrave: 'H', goma: 'I', puntaGoma: 'J', fueraDeColor: 'K', mancha: 'L', mezclaVariedad: 'M',
    rayadaLeve: 'N', rayadaGrave: 'O', partidas: 'P', hongoInactivo: 'Q', hongoActivo: 'R', danoInsectoTela: 'S', danoInsectoChicharo: 'T', danoInsectoOrificio: 'U', rancidez: 'V' };
  for (const [key, col] of Object.entries(DEFECT_COLS)) cells[`${col}12`] = excelPercent(record[key]);
  if (rayaSinDesglose) cells.N12 = excelPercent(record.rayadas);
  if (insectoSinDesglose) cells.S12 = excelPercent(record.danoInsecto);
  const numericRefs = new Set(['D6', 'C12', 'K13', ...Object.values(DEFECT_COLS).map(col => `${col}12`)]);
  for (const [ref, value] of Object.entries(cells)) xml = replaceCell(xml, ref, value ?? '', numericRefs.has(ref) && value !== '' && value != null && Number.isFinite(Number(value)));
  const columns = ['G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'Q', 'R', 'S', 'V', 'W', 'X', 'Y', 'Z'];
  columns.forEach((column, index) => {
    const side = index < 8 ? 'Izquierda' : 'Derecha';
    const position = index % 8 + 1;
    for (const [row, suffix] of [[15, 'Hora'], [16, 'Peso1_'], [17, 'Peso2_']]) {
      const name = `pesaje${side}${suffix}${position}`;
      const value = record[name] ?? '';
      // AUD-M05 (22-10-2026): las celdas de PESO de la plantilla original tienen formato de fecha
      // (mm-dd-yy); un número se mostraba como fecha o "###". Se escribe como texto sin alterar el estilo original.
      const shown = row !== 15 && value !== '' && Number.isFinite(Number(String(value).replace(',', '.')))
        ? String(value).replace('.', ',') : value;
      xml = replaceCell(xml, `${column}${row}`, shown, false);
    }
  });
  xml = updateFormulaResult(xml, 'W12', (calculateRg063Total(record) / 100).toFixed(4).replace(/0+$/, '').replace(/\.$/, ''));
  const workbook = zip.file('xl/workbook.xml');
  if (workbook) {
    let workbookXml = await workbook.async('string');
    if (/<calcPr\b[^>]*\/>/.test(workbookXml)) {
      workbookXml = workbookXml.replace(/<calcPr\b([^>]*)\/>/, (_m, attrs) =>
        `<calcPr${attrs.replace(/\s+(?:fullCalcOnLoad|forceFullCalc)="[^"]*"/g, '')} fullCalcOnLoad="1" forceFullCalc="1"/>`);
    } else workbookXml = workbookXml.replace('</workbook>', '<calcPr fullCalcOnLoad="1" forceFullCalc="1"/></workbook>');
    zip.file('xl/workbook.xml', workbookXml);
  }
  zip.file(path, xml);
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

function dateSerial(value) {
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.valueOf())) throw new Error('Ingrese una fecha válida para RG-CL-063.');
  return String(Math.round((date.valueOf() - Date.UTC(1899, 11, 30)) / 86400000));
}
function excelPercent(value) {
  if (value === '' || value == null) return '';
  const number = Number(String(value).replace(',', '.'));
  if (!Number.isFinite(number)) throw new Error(`Porcentaje inválido: ${value}`);
  return (number / 100).toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
}
function escapeXml(value) {
  return String(value).replace(/[<>&'"]/g, char => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'
  }[char]));
}
function replaceCell(xml, ref, value, numeric = false) {
  const matcher = new RegExp(`<c\\b([^>]*\\br="${ref}"[^>]*)>([\\s\\S]*?)<\\/c>`);
  const match = xml.match(matcher);
  if (!match) throw new Error(`La plantilla original no contiene la celda ${ref}.`);
  const attrs = match[1].replace(/\s+t="[^"]*"/, '').replace(/\s+r="[^"]*"/, '');
  const present = value !== '' && value != null;
  const type = present ? (numeric ? ' t="n"' : ' t="inlineStr"') : '';
  const body = !present ? '' : numeric
    ? `<v>${escapeXml(value)}</v>`
    : `<is><t xml:space="preserve">${escapeXml(value)}</t></is>`;
  return xml.replace(matcher, `<c r="${ref}"${attrs}${type}>${body}</c>`);
}
function updateFormulaResult(xml, ref, value) {
  const matcher = new RegExp(`<c\\b([^>]*\\br="${ref}"[^>]*)>([\\s\\S]*?)<\\/c>`);
  const match = xml.match(matcher);
  if (!match || !/<f(?:\s[^>]*)?>[\s\S]*?<\/f>/.test(match[2])) {
    throw new Error(`No se encontró la fórmula original en ${ref}.`);
  }
  const body = /<v(?:\s[^>]*)?>[\s\S]*?<\/v>/.test(match[2])
    ? match[2].replace(/<v(?:\s[^>]*)?>[\s\S]*?<\/v>/, `<v>${value}</v>`)
    : `${match[2]}<v>${value}</v>`;
  return xml.replace(matcher, `<c${match[1]}>${body}</c>`);
}

// RG-CL-001: edición estricta de celdas de entrada de la plantilla oficial.
// No se alteran las combinaciones, imágenes, fórmulas, estilos ni anchos de columna.
export async function buildRg001OriginalWorkbook(templateBytes, record, JSZipClass = globalThis.JSZip) {
  if (!JSZipClass) throw new Error('No se pudo cargar JSZip para exportar RG-CL-001.');
  const zip = await JSZipClass.loadAsync(templateBytes);
  const workbook = await zip.file('xl/workbook.xml')?.async('string');
  const relations = await zip.file('xl/_rels/workbook.xml.rels')?.async('string');
  if (!workbook || !relations) throw new Error('La plantilla no contiene referencias de hojas.');
  // La plantilla oficial contiene 60 lotes: exportar EXCLUSIVAMENTE PLANTILLA.
  const sheetTags = [...workbook.matchAll(/<sheet\s[^>]*\/>/g)];
  const templateTag = sheetTags.find(x => /\bname="PLANTILLA"/.test(x[0]));
  if (!templateTag) throw new Error('No existe la hoja PLANTILLA en RG-CL-001.');
  const relId = /\br:id="([^"]+)"/.exec(templateTag[0])?.[1];
  const relTags = [...relations.matchAll(/<Relationship\s[^>]*\/>/g)];
  const relTag = relTags.find(x => /\bId="([^"]+)"/.exec(x[0])?.[1] === relId)?.[0];
  const target = /Target="([^"]+)"/.exec(relTag ?? '')?.[1];
  if (!target) throw new Error('No se encontró la hoja PLANTILLA original.');
  const path = target.startsWith('/') ? target.slice(1) : 'xl/' + target.replace(/^\.\//, '');
  // Quitar todas las otras hojas del paquete, no solo ocultarlas.
  for (const match of sheetTags) {
    const tag = match[0];
    if (tag === templateTag[0]) continue;
    const otherId = /\br:id="([^"]+)"/.exec(tag)?.[1];
    const otherRel = relTags.find(x => /\bId="([^"]+)"/.exec(x[0])?.[1] === otherId)?.[0];
    const otherTarget = /Target="([^"]+)"/.exec(otherRel ?? '')?.[1];
    if (otherTarget) {
      const otherPath = otherTarget.startsWith('/') ? otherTarget.slice(1) : 'xl/' + otherTarget.replace(/^\.\//, '');
      zip.remove(otherPath);
      const fileName = otherPath.split('/').pop();
      zip.remove('xl/worksheets/_rels/' + fileName + '.rels');
    }
  }
  // Workbook con una sola hoja visible, nombre de registro y pestaña activa.
  let singleWorkbook = workbook.replace(/<sheet\s[^>]*\/>/g, tag => tag === templateTag[0]
    ? tag.replace(/name="PLANTILLA"/, 'name="RG-CL-001"').replace(/\sstate="[^"]*"/, '') : '');
  singleWorkbook = singleWorkbook.replace(/\bactiveTab="\d+"/, 'activeTab="0"').replace(/\bfirstSheet="\d+"/, 'firstSheet="0"');
  zip.file('xl/workbook.xml', singleWorkbook);
  let singleRelations = relations;
  for (const rel of relTags) {
    if (/Type="[^"]*\/worksheet"/.test(rel[0]) && rel[0] !== relTag) singleRelations = singleRelations.replace(rel[0], '');
  }
  zip.file('xl/_rels/workbook.xml.rels', singleRelations);
  // Eliminar referencias de tipos de contenido a hojas retiradas.
  const typesFile = zip.file('[Content_Types].xml');
  if (typesFile) {
    let types = await typesFile.async('string');
    for (const match of sheetTags) {
      if (match[0] === templateTag[0]) continue;
      const otherId = /\br:id="([^"]+)"/.exec(match[0])?.[1];
      const otherRel = relTags.find(x => /\bId="([^"]+)"/.exec(x[0])?.[1] === otherId)?.[0];
      const otherTarget = /Target="([^"]+)"/.exec(otherRel ?? '')?.[1];
      if (!otherTarget) continue;
      const otherPath = '/' + (otherTarget.startsWith('/') ? otherTarget.slice(1) : 'xl/' + otherTarget.replace(/^\.\//, ''));
      types = types.replace(/<Override\s[^>]*\/>/g, tag => tag.includes('PartName="' + otherPath + '"') ? '' : tag);
    }
    zip.file('[Content_Types].xml', types);
  }
  // La cadena de cálculos incluye referencias a las 59 hojas retiradas.
  // Excel la reconstruye usando fullCalcOnLoad; no conservar el XML obsoleto.
  zip.remove('xl/calcChain.xml');
  singleRelations = singleRelations.replace(/<Relationship\s[^>]*Type="[^"]*\/calcChain"[^>]*\/>/g, '');
  zip.file('xl/_rels/workbook.xml.rels', singleRelations);
  // La hoja PLANTILLA debe mantener sus imágenes y configuración de impresión;
  // retirar solo dibujos y configuraciones exclusivos de otras hojas.
  const retained = new Set([path]);
  const sheetRelsPath = 'xl/worksheets/_rels/' + path.split('/').pop() + '.rels';
  retained.add(sheetRelsPath);
  const sheetRelsFile = zip.file(sheetRelsPath);
  if (sheetRelsFile) {
    const sheetRelsXml = await sheetRelsFile.async('string');
    for (const m of sheetRelsXml.matchAll(/<Relationship\s[^>]*\/>/g)) {
      const target = /Target="([^"]+)"/.exec(m[0])?.[1];
      if (!target || /TargetMode="External"/.test(m[0])) continue;
      const base = ['xl','worksheets'];
      for (const segment of target.split('/')) {
        if (segment === '..') base.pop();
        else if (segment !== '.') base.push(segment);
      }
      const item = base.join('/');
      retained.add(item);
      const dirname = item.split('/').slice(0,-1).join('/');
      retained.add(dirname + '/_rels/' + item.split('/').pop() + '.rels');
    }
  }
  for (const name of Object.keys(zip.files)) {
    if (/^xl\/(worksheets\/(?:sheet\d+\.xml|_rels\/sheet\d+\.xml\.rels)|drawings\/(?:drawing\d+\.xml|_rels\/drawing\d+\.xml\.rels)|printerSettings\/printerSettings\d+\.bin)$/.test(name) && !retained.has(name)) zip.remove(name);
  }
  const typesFileFinal = zip.file('[Content_Types].xml');
  if (typesFileFinal) {
    let types = await typesFileFinal.async('string');
    types = types.replace(/<Override\s[^>]*\/>/g, tag => {
      const part = /PartName="([^"]+)"/.exec(tag)?.[1]?.slice(1);
      return part && !zip.file(part) ? '' : tag;
    });
    zip.file('[Content_Types].xml', types);
  }
  const file = zip.file(path);
  if (!file) throw new Error('La plantilla RG-CL-001 no contiene la hoja original.');
  const xml = new DOMParser().parseFromString(await file.async('string'), 'application/xml');
  if (xml.getElementsByTagName('parsererror').length) throw new Error('XML de plantilla inválido.');
  const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const cells = new Map(Array.from(xml.getElementsByTagNameNS(ns, 'c'), cell => [cell.getAttribute('r'), cell]));
  const merged = Array.from(xml.getElementsByTagNameNS(ns, 'mergeCell'), cell => cell.getAttribute('ref'));
  const column = name => name.replace(/[0-9]/g, '').split('').reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);
  const insideMerge = ref => {
    const m = /^([A-Z]+)([0-9]+)$/.exec(ref), col = column(m[1]), row = +m[2];
    return merged.some(range => {
      const [a,b] = range.split(':'); if (!b) return false;
      const x = /^([A-Z]+)([0-9]+)$/.exec(a), y = /^([A-Z]+)([0-9]+)$/.exec(b);
      return row >= +x[2] && row <= +y[2] && col >= column(x[1]) && col <= column(y[1]) && ref !== a;
    });
  };
  const set = (ref, value, options = {}) => {
    if (insideMerge(ref)) throw new Error(`La celda ${ref} está cubierta por una combinación original.`);
    let cell = cells.get(ref);
    if (!cell) {
      const rowNum = +ref.match(/[0-9]+$/)[0];
      const row = Array.from(xml.getElementsByTagNameNS(ns, 'row')).find(x => +x.getAttribute('r') === rowNum);
      if (!row) throw new Error('Fila original inexistente: ' + rowNum);
      cell = xml.createElementNS(ns, 'c'); cell.setAttribute('r', ref);
      const next = Array.from(row.children).find(x => x.localName === 'c' && column(x.getAttribute('r')) > column(ref));
      row.insertBefore(cell, next || null); cells.set(ref, cell);
    }
    for (const node of Array.from(cell.children)) if (['v','is','f'].includes(node.localName)) cell.removeChild(node);
    if (options.styleFrom) {
      const style = cells.get(options.styleFrom)?.getAttribute('s');
      if (style !== null && style !== undefined) cell.setAttribute('s', style);
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      cell.removeAttribute('t');
      const v = xml.createElementNS(ns, 'v'); v.textContent = String(value); cell.appendChild(v);
    } else {
      cell.setAttribute('t', 'inlineStr');
      const inline = xml.createElementNS(ns, 'is');
      if (options.underline) {
        const run = xml.createElementNS(ns, 'r'), props = xml.createElementNS(ns, 'rPr');
        props.appendChild(xml.createElementNS(ns, 'u'));
        const t = xml.createElementNS(ns, 't'); t.textContent = String(value ?? '');
        run.appendChild(props); run.appendChild(t); inline.appendChild(run);
      } else {
        const t = xml.createElementNS(ns, 't'); t.textContent = String(value ?? ''); inline.appendChild(t);
      }
      cell.appendChild(inline);
    }
  };
  const ensureCell = ref => {
    let cell = cells.get(ref);
    if (cell) return cell;
    const rowNum = +ref.match(/[0-9]+$/)[0];
    const row = Array.from(xml.getElementsByTagNameNS(ns, 'row')).find(x => +x.getAttribute('r') === rowNum);
    if (!row) throw new Error('Fila original inexistente: ' + rowNum);
    cell = xml.createElementNS(ns, 'c'); cell.setAttribute('r', ref);
    const next = Array.from(row.children).find(x => x.localName === 'c' && column(x.getAttribute('r')) > column(ref));
    row.insertBefore(cell, next || null); cells.set(ref, cell); return cell;
  };
  const setStyle = (ref, from) => { const st = cells.get(from)?.getAttribute('s'); if (st !== null && st !== undefined) ensureCell(ref).setAttribute('s', st); };
  const addMerge = range => {
    if (merged.includes(range)) return;
    const [a, b] = range.split(':');
    const pa = /^([A-Z]+)([0-9]+)$/.exec(a), pb = /^([A-Z]+)([0-9]+)$/.exec(b);
    const overlaps = merged.some(r => { const [x, y] = r.split(':'); if (!y) return false; const px = /^([A-Z]+)([0-9]+)$/.exec(x), py = /^([A-Z]+)([0-9]+)$/.exec(y);
      return !(column(pb[1]) < column(px[1]) || column(pa[1]) > column(py[1]) || +pb[2] < +px[2] || +pa[2] > +py[2]); });
    if (overlaps) throw new Error('La combinación ' + range + ' se superpone con la plantilla original.');
    let container = xml.getElementsByTagNameNS(ns, 'mergeCells')[0];
    const node = xml.createElementNS(ns, 'mergeCell'); node.setAttribute('ref', range); container.appendChild(node);
    container.setAttribute('count', String(container.getElementsByTagNameNS(ns, 'mergeCell').length)); merged.push(range);
  };
  const n = v => { if(v===null||v===undefined||String(v).trim()==='')return '';const x=Number(String(v).replace(',','.'));return Number.isFinite(x)?x:''; };
  const clean = v => String(v ?? '').trim();
  const c = calculateRg001(record);
  // La descarga admite registros incompletos; la validación operativa se mantiene al guardar.

  const date = clean(record.fecha);
  const dateText = /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date.slice(8,10)}-${date.slice(5,7)}-${date.slice(0,4)}` : date;
  // Etiquetas impresas en la plantilla: NO sobrescribir A11, A13, A14, A15, E12, I12, etc.
  set('B11', clean(record.proveedor).toUpperCase());
  set('B13', clean(record.variedad).toUpperCase());
  set('B14', dateText);
  const lot = clean(record.tamLote);
  set('B15', lot ? (/\bkg\b/i.test(lot) ? lot : lot + ' KG') : '');
  set('E11', 'TAM. MUESTRA: ' + (clean(record.tamMuestra) || '1 KILO'));
  set('F12', n(record.rg001_humedadInicial)===''?'':n(record.rg001_humedadInicial)/100);
  set('L12', n(record.rg001_humedadFinal)===''?'':n(record.rg001_humedadFinal)/100);
  set('E13', 'TOLERANCIA H° FINAL: 4-5%');
  set('G14', clean(record.rg001_recepcion));
  set('K14', clean(record.rg001_secado) || 'NA');
  set('H15', record.rg001_tipoRecepcion === 'servicio' ? 'X' : '');
  set('M15', record.rg001_tipoRecepcion === 'interno' ? 'X' : '');
  const external = ['pelonAdherido','hongoExterno','cascoAbierto','danoInsecto','cascaraImperfecta','nuezQuebrada','manchaGrave','mezclaVariedades','nuezTrizada','manchaLeve','tierraAdherida'];
  const sizes = ['menor28','mm28a30','mm30a32','mm32a34','mm34a36','mayor36'];
  external.forEach((key,i) => set('B'+(20+i),n(record['rg001_ext_'+key])));
  sizes.forEach((key,i) => set('J'+(20+i),n(record['rg001_size_'+key])));
  set('A39',clean(record.rg001_pesoMuestra) ? c.sampleWeight : '');
  set('C39',c.kernelWeight > 0 ? c.kernelWeight : '');
  // B39 y D39 ya contienen fórmulas oficiales; se conservan.
  set('G38',n(record.rg001_mariposasKilo)); set('G39',n(record.rg001_mariposasXs));
  const colors = ['extraLight','light','lightAmbar','ambar','yellowI','yellowII'];
  const groups = ['mariposa','cuarto','cuartillo'];
  groups.forEach((group,i) => {
    colors.forEach((color,j) => set('CDEFGH'[j]+(49+i*2),n(record['rg001_color_'+group+'_'+color])));
    set('M'+(49+i*2),n(record['rg001_clarity_'+group+'_clara']));
    set('O'+(49+i*2),n(record['rg001_clarity_'+group+'_oscuro']));
  });
  const defects = ['hongoInactivo','hongoActivo','resecaGrave','resecaLeve','danoInsecto','manchaNaranja','mancha','ranciaCristalina','danoMecanico','vana'];
  defects.forEach((key,i) => set('BCDEFGHIJK'[i]+'62',n(record['rg001_defect_'+key])));
  set('A66', 'OBSERVACIONES: ' + clean(record.rg001_observaciones));
  // Firmas definidas por Calidad (23-10-2026): REALIZADO POR (A:B), REVISADO POR Cristina Parraguez (E:I)
  // y VERIFICADO POR Geraldine Zamorano (bloque original L71:O71 / K72:P72, intacto).
  set('A71',clean(record.rg001_realizadoPor).toUpperCase());
  set('L71','GERALDINE ZAMORANO');
  set('A72','REALIZADO POR');
  set('K72','VERIFICADO POR');
  addMerge('E71:I71'); addMerge('E72:I72');
  set('E71','CRISTINA PARRAGUEZ',{styleFrom:'L71'});
  set('E72','REVISADO POR',{styleFrom:'K72'});
  for (const col of 'FGHI') { setStyle(col+'71','L71'); setStyle(col+'72','K72'); }
  // Excel debe recalcular fórmulas originales al abrir el archivo.
  const wbFile = zip.file('xl/workbook.xml');
  if (wbFile) {
    let wbXml = await wbFile.async('string');
    if (/<calcPr\b/.test(wbXml)) wbXml = wbXml.replace(/<calcPr\b[^>]*\/?>(?:<\/calcPr>)?/, '<calcPr calcId="0" fullCalcOnLoad="1" forceFullCalc="1"/>');
    else wbXml = wbXml.replace('</workbook>', '<calcPr calcId="0" fullCalcOnLoad="1" forceFullCalc="1"/></workbook>');
    zip.file('xl/workbook.xml', wbXml);
  }
  zip.file(path, new XMLSerializer().serializeToString(xml));
  return zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
}