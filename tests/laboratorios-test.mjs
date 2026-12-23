import assert from 'node:assert/strict';
import { informesVigentes, carpetas, noConformesRecientes, labDeCorreo, SIN_CLIENTE } from '../laboratorios.js';
import { isLabSender } from '../backend/outlook-api.mjs';
const ev = [
  { id: 'a', at: '2026-12-01T10:00', kind: 'informe', data: { ref: 'a', lab: 'Eurofins', cliente: 'Cliente A', producto: 'Cereza IQF', resultado: 'Pendiente', salida: '2026-12-01' } },
  { id: 'a2', at: '2026-12-02T10:00', kind: 'informe', data: { ref: 'a', lab: 'Eurofins', cliente: 'Cliente A', producto: 'Cereza IQF', resultado: 'No conforme', salida: '2026-12-20' } },
  { id: 'b', at: '2026-12-03T10:00', kind: 'informe', data: { ref: 'b', lab: 'ALS', cliente: '', producto: 'Maní', resultado: 'Conforme', salida: '2026-11-01' } },
  { id: 'c', at: '2026-12-04T10:00', kind: 'informe', data: { ref: 'c', lab: 'ALS', cliente: 'Cliente A', producto: 'Almendra', resultado: 'Conforme', salida: '2026-12-10' } },
  { id: 'c2', at: '2026-12-05T10:00', kind: 'informe', data: { ref: 'c', anulado: true } },
];
const v = informesVigentes(ev);
assert.equal(v.length, 2, 'una corrección reemplaza y una anulación saca');
assert.equal(v.find((e) => e.data.ref === 'a').data.resultado, 'No conforme');
const t = carpetas(v);
assert.deepEqual(t.map((c) => c.cliente), ['Cliente A', SIN_CLIENTE], 'Sin cliente va al final');
assert.deepEqual(t[0].productos, [{ producto: 'Cereza IQF', n: 1 }]);
assert.equal(noConformesRecientes(v, '2026-12-23').length, 1);
assert.equal(noConformesRecientes(v, '2027-01-20').length, 0);
assert.equal(labDeCorreo('lab@cl.eurofins.com'), 'Eurofins');
assert.equal(labDeCorreo('x@gmail.com'), '');
assert.ok(isLabSender('informes@seaslab.cl') && isLabSender('a@alsglobal.com') && !isLabSender('mfarias@acc-globalfood.com') && !isLabSender('x@salsa.cl'));
console.log('laboratorios: ok');
