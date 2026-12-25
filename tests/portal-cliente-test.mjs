import assert from 'node:assert/strict';
import * as F from '../vista-cliente.js';
import * as B from '../backend/cliente-api.mjs';
const fs = await import('node:fs');
// El filtro del navegador y el del servidor son el mismo código.
const body = (s) => s.slice(s.indexOf('const procKey'), s.indexOf('export async function handleClienteApi') > 0 ? s.indexOf('export async function handleClienteApi') : undefined).trim();
assert.equal(body(fs.readFileSync(new URL('../vista-cliente.js', import.meta.url), 'utf8')), body(fs.readFileSync(new URL('../backend/cliente-api.mjs', import.meta.url), 'utf8')), 'vista-cliente.js y backend/cliente-api.mjs deben filtrar igual');
const N = 'NDS, Nueces del Sur';
assert.ok(F.clienteCalza('COMERCIALIZADORA NUECES DEL SUR SPA.', N));
assert.ok(F.clienteCalza('Nueces del Sur', N) && F.clienteCalza('nds', N));
assert.ok(!F.clienteCalza('COMERCIAL MASNUEZ SPA', N) && !F.clienteCalza('Nueces del Surco', N) && !F.clienteCalza('', N));
const ev = [
  { id: 'p1', at: '1', kind: 'proceso', proceso: '101', modulo: 'ncc', data: { cliente: 'Nueces del Sur' } },
  { id: 'a1', at: '2', kind: 'analisis', proceso: '101', modulo: 'ncc', data: { x: 1 } },
  { id: 'w1', at: '2', kind: 'pesaje', proceso: '101', modulo: 'ncc', data: {} },
  { id: 'p2', at: '1', kind: 'proceso', proceso: '102', modulo: 'ncc', data: { cliente: 'Otro' } },
  { id: 'a2', at: '2', kind: 'analisis', proceso: '102', modulo: 'ncc', data: {} },
  { id: 'p3', at: '1', kind: 'proceso', proceso: '103', modulo: 'ncc', data: { cliente: 'Exportadora X', mandante: 'nds' } },
  { id: 'a3', at: '2', kind: 'analisis', proceso: '103', modulo: 'ncc', data: {} },
];
assert.deepEqual(F.clienteProcesoEvents(ev, N, 'ncc').map((e) => e.id), ['p1', 'a1', 'p3', 'a3'], 'sus procesos por cliente o mandante, sin pesajes');
const recs = [
  { id: 'd1', type: 'despacho', cliente: 'COMERCIALIZADORA NUECES DEL SUR SPA.', fecha: '2026-11-11', documento: 'GUIA 1', kind: 'exportacion', observaciones: 'interna', estado: 'Pendiente', items: [{ producto: 'PT NUEZ', lote: '1', proveedor: 'AGRICOLA X', cantidad: 100, bultos: 10 }] },
  { id: 'd2', type: 'despacho', cliente: 'OTRO', fecha: '2026-11-12', items: [] },
  { id: 'r1', type: 'recepcion', cliente: 'Nueces del Sur', items: [] },
];
const d = F.clienteDespachos(recs, N);
assert.deepEqual(d.map((x) => x.id), ['d1']);
assert.ok(!JSON.stringify(d).includes('AGRICOLA') && !JSON.stringify(d).includes('interna') && !JSON.stringify(d).includes('Pendiente'), 'sin proveedor, observaciones ni estado');
const labs = [
  { id: 'l1', at: '1', modulo: 'labs', kind: 'informe', data: { ref: 'l1', cliente: 'Nueces del Sur', producto: 'NSC', resultado: 'Pendiente', obs: 'interna' } },
  { id: 'l1b', at: '2', modulo: 'labs', kind: 'informe', data: { ref: 'l1', cliente: 'Nueces del Sur', producto: 'NSC', resultado: 'Conforme', obs: 'interna', archivo: { de: 'l1' } } },
  { id: 'l2', at: '1', modulo: 'labs', kind: 'informe', data: { ref: 'l2', cliente: 'Otro' } },
  { id: 'l3', at: '1', modulo: 'labs', kind: 'informe', data: { ref: 'l3', cliente: 'NDS', anulado: true } },
];
const L = F.clienteLaboratorio(labs, N);
assert.equal(L.length, 1); assert.equal(L[0].resultado, 'Conforme'); assert.equal(L[0].pdfDe, 'l1'); assert.ok(!JSON.stringify(L).includes('interna'));
// Rutas del servidor: solo cliente, y cada ruta lee lo suyo.
let q = [], out;
const pool = { query: async (sql, args) => { q.push([sql, args]); return { rows: sql.includes('qualityRecords') ? recs.map((r) => ({ document_id: r.id, data: r })) : sql.includes("'labs'") ? labs.map((r) => ({ document_id: r.id, data: r })) : ev.map((r) => ({ document_id: r.id, data: r })) }; } };
const send = (_r, s, b) => (out = [s, b]);
const call = (path, user = { role: 'cliente', cliente: N }) => B.handleClienteApi({ req: { method: 'GET' }, res: {}, url: new URL('http://x' + path), pool, user, send });
await call('/api/cliente/ncc'); assert.equal(out[0], 200); assert.deepEqual(out[1].events.map((e) => e.id), ['p1', 'a1', 'p3', 'a3']);
await call('/api/cliente/despachos'); assert.deepEqual(out[1].despachos.map((e) => e.id), ['d1']);
await call('/api/cliente/laboratorio'); assert.equal(out[1].informes.length, 1);
await call('/api/cliente/otra'); assert.equal(out[0], 403);
assert.equal(await call('/api/cliente/ncc', { role: 'calidad' }), false);
console.log('portal-cliente: ok');
