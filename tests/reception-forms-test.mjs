import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
// Si no se ejecutó `npm install`, usar la copia de JSZip que la aplicación ya incluye en assets/.
async function loadJSZip(){try{return (await import('jszip')).default}catch{const ctx={module:{exports:{}},setTimeout,clearTimeout,Uint8Array,ArrayBuffer,Promise};ctx.exports=ctx.module.exports;ctx.self=ctx;ctx.window=ctx;vm.runInNewContext(readFileSync(new URL('../assets/jszip.min.js',import.meta.url),'utf8'),ctx);return ctx.module.exports.loadAsync?ctx.module.exports:ctx.JSZip}}
const JSZip=await loadJSZip();
import {
  buildRg063Workbook,
  calculateRg001,
  calculateRg063Total,
  renderRg001Form,
  renderRg063Form,
  RG063_DEFECTS
} from '../reception-records.js';

const rg001 = {
  rg001_pesoMuestra: '1000',
  rg001_pesoPepa: '529',
  rg001_pesoCascara: '471',
  rg001_category_mariposa: '286',
  rg001_category_cuarto: '152',
  rg001_category_cuartillo: '81',
  rg001_size_menor28: '12',
  rg001_size_mm28a30: '121',
  rg001_size_mm30a32: '266',
  rg001_size_mm32a34: '215',
  rg001_size_mm34a36: '211',
  rg001_size_mayor36: '155',
  rg001_color_mariposa_extraLight: '93',
  rg001_color_mariposa_light: '72',
  rg001_color_mariposa_lightAmbar: '85',
  rg001_color_mariposa_ambar: '36',
  rg001_color_cuarto_extraLight: '60',
  rg001_color_cuarto_light: '54',
  rg001_color_cuarto_lightAmbar: '28',
  rg001_color_cuarto_ambar: '10',
  rg001_color_cuartillo_extraLight: '54',
  rg001_color_cuartillo_light: '10',
  rg001_color_cuartillo_lightAmbar: '7',
  rg001_color_cuartillo_ambar: '10',
  rg001_clarity_mariposa_clara: '0',
  rg001_clarity_mariposa_oscuro: '0',
  rg001_clarity_cuarto_clara: '0',
  rg001_clarity_cuarto_oscuro: '10',
  rg001_clarity_cuartillo_clara: '0',
  rg001_clarity_cuartillo_oscuro: '0',
  rg001_defect_danoInsecto: '10',
  rg001_indicadorSinRotulo: '86.4'
};
const external = [
  ['pelonAdherido', 131], ['hongoExterno', 27], ['cascoAbierto', 9],
  ['danoInsecto', 59], ['cascaraImperfecta', 7], ['nuezQuebrada', 37],
  ['manchaGrave', 101], ['mezclaVariedades', 0], ['nuezTrizada', 17],
  ['manchaLeve', 535], ['tierraAdherida', 0]
];
external.forEach(([key, value]) => { rg001[`rg001_ext_${key}`] = String(value); });

const calculated = calculateRg001(rg001);
assert.equal(calculated.generalWeight, 980);
assert.equal(calculated.externalDefectWeight, 923);
assert.equal(calculated.healthyWeight, 77);
assert.deepEqual(calculated.externalPercentages, [13.1, 2.7, 0.9, 5.9, 0.7, 3.7, 10.1, 0, 1.7, 53.5, 0]);
assert.equal(calculated.kernelYield, 52.9);
assert.deepEqual(calculated.categoryPercentages, [54.1, 28.7, 15.3]);
assert.deepEqual(calculated.colorRowTotals, [286, 152, 81]);
assert.deepEqual(calculated.colorTotals, [207, 136, 120, 56, 0, 0]);
assert.equal(calculated.exportWeight, 519);
assert.equal(Math.round(calculated.exportWeight / calculated.kernelWeight * 1000) / 10, 98.1);
assert.equal(calculated.kernelDefectWeight, 10);
assert.equal(calculated.clarityWeights.length, 3);
assert.equal(calculated.clarityWeights.reduce((sum, row) => sum + row[1], 0), 10);
assert.equal(renderRg001Form().includes('rg001_clarity_defectos_'), false);

const rg063 = {
  productor: 'TRIPLE CROWN',
  fecha: '2026-08-19',
  tamLote: '19.958,4 KG',
  producto: 'ASC',
  lote: '2549',
  humedadPepa: '4.2',
  variedad: 'NP',
  calibre: '27/30',
  mercado: 'nacional',
  condicion: 'A',
  impurezas: '0',
  materiaExtrana: '0',
  observacionesFila: '',
  observacion: 'OBSERVACIÓN DE PRUEBA',
  realizadoPor: 'MARCELA RUBILAR',
  verificadoPor: 'GERALDINE ZAMORANO',
  gemelas: '1.2',
  rayadas: '17.6',
  danoInsecto: '1.0',
  pesajeIzquierdaHora1: '07:00',
  pesajeIzquierdaPeso1_1: '1.234',
  pesajeIzquierdaPeso2_1: '1.231',
  pesajeDerechaHora8: '08:30',
  pesajeDerechaPeso1_8: '1.250',
  pesajeDerechaPeso2_8: '1.247'
};
assert.equal(RG063_DEFECTS.length, 14);
assert.equal(calculateRg063Total(rg063), 19.8);
const html063 = renderRg063Form();
assert.equal((html063.match(/class="rg063-reading"/g) || []).length, 16);
assert.ok(html063.includes('VERIFICACIÓN PESAJE'));
assert.ok(html063.includes('pesajeDerechaPeso2_8'));

const templatePath = new URL('../assets/reception-templates/TEMPLATE_RG-CL-063.xlsx', import.meta.url);
const template = await readFile(templatePath);
const originalZip = await JSZip.loadAsync(template);
const originalStyles = await originalZip.file('xl/styles.xml').async('uint8array');
const originalFormula = await originalZip.file('xl/worksheets/sheet1.xml').async('string');
const output = await buildRg063Workbook(template, rg063, JSZip);
const filledZip = await JSZip.loadAsync(output);
const filledSheet = await filledZip.file('xl/worksheets/sheet1.xml').async('string');
const filledStyles = await filledZip.file('xl/styles.xml').async('uint8array');
const getCell = ref => {
  const match = filledSheet.match(new RegExp(`<c\\b[^>]*\\br="${ref}"[^>]*>[\\s\\S]*?<\\/c>`));
  assert.ok(match, `Falta celda ${ref}`);
  return match[0];
};
assert.match(getCell('D5'), /TRIPLE CROWN/);
assert.match(getCell('D6'), /<v>46253<\/v>/);
assert.match(getCell('C12'), /<v>0\.042<\/v>/);
assert.match(getCell('F12'), /<v>0\.012<\/v>/);
assert.match(getCell('N12'), /<v>0\.176<\/v>/);
assert.match(getCell('W12'), /<f>\+SUM\(F12:V12\)<\/f><v>0\.198<\/v>/);
assert.match(getCell('W7'), /inlineStr/);
assert.match(getCell('AA7'), /<c r="AA7"[^>]*><\/c>/);
assert.match(getCell('G15'), /07:00/);
// Auditoría 22-10-2026 (AUD-M05): PESO se escribe como texto porque la celda original tiene formato fecha.
assert.match(getCell('G16'), /t="inlineStr"><is><t xml:space="preserve">1,234<\/t>/);
assert.match(getCell('Z15'), /08:30/);
assert.match(getCell('Z17'), /t="inlineStr"><is><t xml:space="preserve">1,247<\/t>/);
assert.equal(originalFormula.includes('<f>+SUM(F12:V12)</f>'), true);
assert.deepEqual(filledStyles, originalStyles);
assert.ok((await filledZip.file('xl/workbook.xml').async('string')).includes('fullCalcOnLoad="1"'));

console.log('Recepciones RG-CL-001/RG-CL-063: lotes de referencia, cálculos y exportación sobre plantilla original OK.');