// Respaldo (plan Spark) y restauración solo-de-faltantes. Firestore REST simulado.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import crypto from 'node:crypto';
import {readFileSync} from 'node:fs';
import {restore, verifyBackup, toFirestoreValue} from '../scripts/restaurar-respaldo.mjs';

// Misma conversión que usa la app al exportar (se extrae de app.js para no duplicarla).
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const fnSrc = app.slice(app.indexOf('function backupValue('), app.indexOf('async function exportFullBackup('));
const ctx = {}; vm.createContext(ctx); vm.runInContext(fnSrc, ctx);
class Ts { constructor(d) { this.d = d; } toDate() { return this.d; } }
const out = {formato: 'acsa-quality-hub-respaldo-v1', proyecto: 'recepciones-despachos', generadoEn: '2026-10-23T18:00:00.000Z', generadoPor: 'admin@x', colecciones: {
  qualityRecords: {r1: ctx.backupValue({id: 'r1', estado: 'Pendiente', revision: 2, createdAtServer: new Ts(new Date('2026-10-23T12:00:00Z')), items: [{producto: 'Nuez', cantidad: 10.5}]}),
                   r2: ctx.backupValue({id: 'r2', estado: 'Conforme', revision: 1})},
  qualityAudit: {a1: ctx.backupValue({action: 'creación', atServer: new Ts(new Date('2026-10-23T12:00:00Z'))})}
}};
out.totalDocumentos = 3; out.errores = [];
out.sha256 = crypto.createHash('sha256').update(JSON.stringify(out)).digest('hex');
const backup = JSON.parse(JSON.stringify(out)); // como queda al guardarlo y leerlo de disco

assert.deepEqual(verifyBackup(backup).ok, true);
assert.deepEqual(backup.colecciones.qualityRecords.r1.createdAtServer, {__ts: '2026-10-23T12:00:00.000Z'});
assert.deepEqual(toFirestoreValue({__ts: '2026-10-23T12:00:00.000Z'}), {timestampValue: '2026-10-23T12:00:00.000Z'});
assert.equal(toFirestoreValue({items: [{cantidad: 10.5}]}).mapValue.fields.items.arrayValue.values[0].mapValue.fields.cantidad.doubleValue, 10.5);
const tampered = JSON.parse(JSON.stringify(backup)); tampered.colecciones.qualityRecords.r2.estado = 'Anulado';
assert.throws(() => verifyBackup(tampered), /huella/);

// Firestore simulado: r2 existe (con otro contenido), r1 y a1 faltan.
function fakeFirestore(existing) {
  const db = {...existing}, methods = [];
  const fetchImpl = async (url, opt = {}) => {
    const method = opt.method || 'GET'; methods.push(method);
    const path = decodeURIComponent(url.split('/documents/')[1]);
    if (method === 'GET') return {status: db[path] ? 200 : 404, ok: !!db[path]};
    if (method === 'POST') { const [col, id] = path.split('?documentId='); const k = col + '/' + id; if (db[k]) return {status: 409, ok: false}; db[k] = JSON.parse(opt.body).fields; return {status: 200, ok: true}; }
    throw new Error('método no permitido en restauración: ' + method);
  };
  return {db, methods, fetchImpl};
}
const f1 = fakeFirestore({'qualityRecords/r2': {estado: {stringValue: 'Despachado'}}});
const sim = await restore(backup, {projectId: 'p', token: 't', fetchImpl: f1.fetchImpl, log() {}});
assert.deepEqual(sim, {creados: 0, existentes: 1, simulados: 2, errores: 0});
assert.ok(f1.methods.every(m => m === 'GET'), 'la simulación no debe escribir');
const real = await restore(backup, {projectId: 'p', token: 't', apply: true, fetchImpl: f1.fetchImpl, log() {}});
assert.deepEqual(real, {creados: 2, existentes: 1, simulados: 0, errores: 0});
assert.equal(f1.db['qualityRecords/r2'].estado.stringValue, 'Despachado', 'no debe sobrescribir documentos existentes');
assert.equal(f1.db['qualityRecords/r1'].createdAtServer.timestampValue, '2026-10-23T12:00:00.000Z');
assert.ok(!f1.methods.includes('PATCH') && !f1.methods.includes('DELETE'));
const again = await restore(backup, {projectId: 'p', token: 't', apply: true, fetchImpl: f1.fetchImpl, log() {}});
assert.deepEqual(again, {creados: 0, existentes: 3, simulados: 0, errores: 0});
const onlyOne = await restore(backup, {projectId: 'p', token: 't', only: 'qualityAudit', fetchImpl: fakeFirestore({}).fetchImpl, log() {}});
assert.equal(onlyOne.simulados, 1);
console.log('Respaldo y restauración (simulados): huella, fechas, solo faltantes, sin sobrescritura y simulación sin escrituras OK.');