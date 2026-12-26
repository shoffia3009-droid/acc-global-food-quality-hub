import assert from 'node:assert/strict';
import { VU_FAMILIAS, VU_NUEVOS, vuFamilia, familiaDeProducto, familiaTerminada, hitosEstudio, estadoHito, alertasEstudio, insumosEstudio, accionLote, sumarMeses } from '../vida-util-plan.js';
import fs from 'node:fs';

assert.equal(VU_NUEVOS.length, 20);
for (const id of VU_NUEVOS) assert.ok(vuFamilia(id), 'familia ' + id);
// 16 terminados al 22-12-2026 (incluye Praliné) y 4 que terminan pronto (lista aprobada)
const term = VU_FAMILIAS.filter((f) => familiaTerminada(f, '2026-12-22')).map((f) => f.id);
assert.equal(term.length, 16);
for (const id of ['pasas', 'pistacho', 'caju', 'almendra-cubo']) assert.ok(!term.includes(id) && VU_NUEVOS.includes(id));
// Producto maestro: 188 productos, 139 con estudio, 48 pendientes, 1 sin vida útil (igual que la planilla revisada)
const m = JSON.parse(fs.readFileSync(new URL('../assets/vida-util-maestro.json', import.meta.url)));
assert.equal(m.length, 188);
const c = m.reduce((a, p) => { const s = familiaDeProducto(p.nombre).estado; a[s] = (a[s] || 0) + 1; return a; }, {});
assert.deepEqual(c, { 'con-estudio': 139, pendiente: 48, 'sin-vida-util': 1 });
assert.equal(familiaDeProducto('MP MANI TOSTADO SALADO KG').id, 'mani-tostado');
assert.equal(familiaDeProducto('SE ALMENDRA CUBO TOSTADA 2-4MM KG').id, 'almendra-cubo');
assert.equal(familiaDeProducto('SE CEREZA SULFITADA KG').estado, 'pendiente');
// Calendario: inicial en el 1er cuatrimestre, 12 sensoriales, final entre mes 11,5 y 13
const h = hitosEstudio('2027-01-31');
assert.equal(h.length, 14);
assert.equal(h[0].hasta, '2027-05-31');
assert.equal(h[1].desde, '2027-02-28');
assert.equal(h.at(-1).hasta, '2028-02-29');
assert.ok(h.at(-1).desde > '2027-12-31' && h.at(-1).desde < '2028-01-31');
assert.equal(sumarMeses('2026-01-15', 13), '2027-02-15');
assert.deepEqual(hitosEstudio(''), []);
// Estados
const s1 = h[1];
assert.equal(estadoHito(s1, '2027-02-24', new Set()), 'pronto');
assert.equal(estadoHito(s1, '2027-02-28', new Set()), 'toca');
assert.equal(estadoHito(s1, '2027-03-08', new Set()), 'atrasado');
assert.equal(estadoHito(s1, '2027-03-08', new Set(['sensorial-1'])), 'hecho');
assert.equal(estadoHito(h[0], '2027-06-01', new Set()), 'atrasado');
assert.deepEqual(alertasEstudio('2026-09-01', '2026-12-22', new Set(['inicial', 'sensorial-1', 'sensorial-2'])).map((x) => x.id), ['sensorial-3']);
// Muestras del DC-PL-048 (sin inventar)
assert.deepEqual(insumosEstudio(vuFamilia('ciruela')), { muestras: 18, kilos: 3.6, bolsas: 18, etiquetas: 18 });
assert.deepEqual(insumosEstudio(vuFamilia('crocante')), { muestras: 6, kilos: 1.2, bolsas: 6, etiquetas: 6 });
// Lotes: 1 mes o menos → muestra a laboratorio; cerrado no alerta
assert.match(accionLote({ days: 30 }), /muestra a laboratorio/);
assert.equal(accionLote({ days: 31 }), '');
assert.match(accionLote({ days: -1 }), /Vencido/);
assert.equal(accionLote({ days: 5, cerrado: {} }), '');
console.log('vida útil: ok');

// 26-12-2026: estudios de más de 12 meses (RG-CL-025) y «Sin resultado».
{
  const { VU_RESULTADOS, vuPill } = await import('../vida-util-plan.js');
  const h24 = hitosEstudio('2024-10-21', 24);
  assert.equal(h24.filter((h) => h.tipo === 'sensorial').length, 24);
  assert.equal(h24.at(-1).id, 'final');
  assert.equal(h24.at(-1).hasta, sumarMeses('2024-10-21', 25));
  assert.equal(hitosEstudio('2026-01-01').filter((h) => h.tipo === 'sensorial').length, 12);
  assert.equal(hitosEstudio('2026-01-01', 5).filter((h) => h.tipo === 'sensorial').length, 12, 'nunca menos de 12');
  assert.deepEqual(VU_RESULTADOS, ['Conforme', 'No conforme', 'Sin resultado']);
  assert.equal(vuPill('Sin resultado'), 'gray');
  // Alertas de un estudio cargado del registro: no avisa meses anteriores a la carga.
  const al = alertasEstudio('2026-01-01', '2026-12-26', new Set(), 12, '2026-12-26').map((x) => x.id);
  assert.ok(!al.includes('sensorial-3'));
}
console.log('vida útil: estudios largos y sin resultado ok');
// 26-12-2026 · grupos por especie: cada familia en un solo grupo
{
  const { VU_GRUPOS, VU_FAMILIAS, grupoDeFamilia } = await import('../vida-util-plan.js');
  const todas = VU_GRUPOS.flatMap((g) => g.familias);
  if (new Set(todas).size !== todas.length) throw new Error('familia repetida en grupos');
  for (const f of VU_FAMILIAS) if (!todas.includes(f.id)) throw new Error('familia sin grupo: ' + f.id);
  if (grupoDeFamilia('praline') !== 'otros' || grupoDeFamilia('banana') !== 'deshidratados' || grupoDeFamilia('mani-tostado') !== 'mani') throw new Error('grupo mal');
  console.log('vida útil: grupos por especie ok');
}
