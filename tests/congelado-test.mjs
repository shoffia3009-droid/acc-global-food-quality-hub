// Congelado: evaluación de tinas, recepción MP (DC-CL-001a) y exportación a las plantillas RG-CL-078 / RG-CL-079.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {cgState, cgTinaEval, cgMpEval, cgPtEval, buildRg078, buildRg079, cgOcrPtRow} from '../congelado.js';
const R = new URL('../', import.meta.url).pathname;
const ctx = {module: {exports: {}}, setTimeout, clearTimeout, Uint8Array, ArrayBuffer, Promise}; ctx.exports = ctx.module.exports; ctx.self = ctx; ctx.window = ctx;
vm.runInNewContext(readFileSync(R + 'assets/jszip.min.js', 'utf8'), ctx);
const JSZip = ctx.module.exports.loadAsync ? ctx.module.exports : ctx.JSZip;

// Antes del 19-12-2026 rigen los parámetros anteriores.
const F0 = '2026-12-11';
assert.equal(cgTinaEval({fecha: F0, tina: 1, peracetico: '80', ph: '4,2'}).ok, true);
assert.equal(cgTinaEval({fecha: F0, tina: 5, peracetico: '120'}).ok, false);
assert.equal(cgTinaEval({fecha: F0, tina: 3, gotas: '70', ph: '3,5'}).ok, false);
assert.equal(cgTinaEval({fecha: F0, tina: 2, ph: '6'}).ok, false);
assert.equal(cgTinaEval({fecha: F0, tina: 2}).ok, null);
// Desde el 19-12-2026: ascórbico 250–450 gotas, pH y Brix por tina; tina 2 sin químico.
const F1 = '2026-12-22';
assert.equal(cgTinaEval({fecha: F1, tina: 3, gotas: '300', ph: '3,75', brix: '1,5'}).ok, true);
assert.equal(cgTinaEval({fecha: F1, tina: 3, gotas: '200'}).ok, false);
assert.equal(cgTinaEval({fecha: F1, tina: 4, gotas: '500'}).ok, false);
assert.equal(cgTinaEval({fecha: F1, tina: 6, ph: '3,5'}).ok, false);
assert.equal(cgTinaEval({fecha: F1, tina: 4, brix: '2,5'}).ok, false);
assert.equal(cgTinaEval({fecha: F1, tina: 2, ph: '6'}).ok, null);
assert.equal(cgTinaEval({fecha: F1, tina: 1, peracetico: '80', ph: '4,2'}).ok, true);
const mp = cgMpEval({desvColor: '9', blanda: '3', podridos: '2', hongo: '2', brix: '20'});
assert.equal(mp.ok, false); assert.equal(mp.sum[3], 4); assert.ok(mp.alertas.length);
assert.deepEqual(cgPtEval({cal20: '94', pedicelo: '6', mellizas: '1'}), ['cal20', 'pedicelo']);

const P = 'p1';
const ev = [{id: 'h', at: '1', kind: 'proceso', proceso: P, data: {fecha: '2026-12-11', cliente: 'YOKID', loteCliente: '7925-3'}},
  {id: 'a', at: '2', kind: 'pt', proceso: P, data: {hora: '08:10', linea: '1', brix: '27,5', tcaja: '-14,2', cal20: '96', mellizas: '0,5'}},
  {id: 'b', at: '3', kind: 'pt', proceso: P, data: {hora: '08:40', cal20: '90'}},
  {id: 'b2', at: '4', kind: 'pt', proceso: P, data: {hora: '08:40', cal20: '97'}, reemplaza: 'b', motivo: 'error de digitación'},
  {id: 't', at: '5', kind: 'tina', proceso: P, data: {hora: '05:40', tina: 1, peracetico: '80', ph: '4'}},
  {id: 'x', at: '6', kind: 'anulacion', proceso: P, data: {motivo: 'duplicado'}, reemplaza: 't'}];
const [p] = cgState(ev);
assert.equal(p.pt.length, 2); assert.equal(p.pt[1].cal20, '97'); assert.equal(p.tinas.length, 0);

const x78 = await buildRg078(readFileSync(R + 'assets/congelado/TEMPLATE_RG-CL-078.xlsx'), p, JSZip, 0, {realizado: 'Romina Fuenzalida'});
const s78 = await (await JSZip.loadAsync(x78)).file(/worksheets\/sheet\d+\.xml$/)[0].async('string');
assert.match(s78, /<c r="E12"[^>]*t="n"[^>]*><v>0\.96<\/v>/);
assert.match(s78, /CLIENTE: YOKID/);
assert.match(s78, /Romina Fuenzalida/);
const p2 = cgState([...ev.slice(0, 1), {id: 't2', at: '7', kind: 'tina', proceso: P, data: {hora: '06:00', tina: 3, gotas: '70', ph: '3,5'}}])[0];
const x79 = await buildRg079(readFileSync(R + 'assets/congelado/TEMPLATE_RG-CL-079.xlsx'), p2, JSZip);
const s79 = await (await JSZip.loadAsync(x79)).file('xl/worksheets/sheet1.xml').async('string');
assert.match(s79, /RECHAZADO/); assert.match(s79, /70 gotas/);
const o = cgOcrPtRow({linea: 1, hora: '10.02', brix: '27,9', tcaja: '-13,4', cal20: 0.98, cal20menos: 0.02, pedicelo: 2, color: 0.008, mellizas: 0, podrida: 0.01});
assert.equal(o.hora, '10:02'); assert.equal(o.cal20, '98'); assert.equal(o.color, '0,8'); assert.equal(o.pedicelo, '2');
assert.equal(cgOcrPtRow({hora: '9:00', cal20: '96', color: '2'}).cal20, '96');
console.log('congelado ok');
