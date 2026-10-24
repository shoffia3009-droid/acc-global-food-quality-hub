// Prueba con el EMULADOR OFICIAL de Firestore: los 57 documentos reales del Excel
// «RG-CL-001 RECEPCION NCC SECA (1).xlsx» contra las reglas de firestore.rules.
//   npm run test:importacion        (requiere Java 21; ejecuta: firebase emulators:exec --only firestore)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initializeTestEnvironment, assertFails, assertSucceeds} from '@firebase/rules-unit-testing';
import {doc, setDoc, getDoc, getDocs, collection, updateDoc, deleteDoc, serverTimestamp} from 'firebase/firestore';

const rules = fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const {documentos} = JSON.parse(fs.readFileSync(new URL('./fixtures/rg001_57_documentos.json', import.meta.url), 'utf8'));
assert.equal(documentos.length, 57, 'La muestra debe tener los 57 documentos del Excel');
const env = await initializeTestEnvironment({projectId: 'demo-acsa-importacion', firestore: {rules}});
const U = {
  admin: {uid: 'u-admin', email: 'admin@example.com', rol: 'administrador', activo: true},
  calidad: {uid: 'u-calidad', email: 'calidad@example.com', rol: 'calidad', activo: true},
  consulta: {uid: 'u-consulta', email: 'consulta@example.com', rol: 'consulta', activo: true},
  inactiva: {uid: 'u-inactiva', email: 'inactiva@example.com', rol: 'calidad', activo: false},
  sinVerificar: {uid: 'u-otra', email: 'sinverificar@example.com', rol: 'calidad', activo: true, perfilUid: 'u-duena-real'}
};
await env.withSecurityRulesDisabled(async ctx => {
  for (const u of Object.values(U)) await setDoc(doc(ctx.firestore(), 'usuariosAutorizados', u.email), {uid: u.perfilUid || u.uid, email: u.email, rol: u.rol, activo: u.activo});
});
const dbOf = (u, verified = true) => env.authenticatedContext(u.uid, {email: u.email, email_verified: verified}).firestore();
const A = dbOf(U.admin), Q = dbOf(U.calidad), C = dbOf(U.consulta), I = dbOf(U.inactiva), NV = dbOf(U.sinVerificar, false), anon = env.unauthenticatedContext().firestore();
const write = (db, d, who, extra = {}) => setDoc(doc(db, 'receptionAnalyses', d.id), {...d.data, ownerEmail: who, createdAt: serverTimestamp(), updatedBy: who, updatedAt: serverTimestamp(), ...extra});
const first = documentos[0];

// 1) Negativos antes de importar: nadie sin permiso puede crear
await assertFails(write(C, first, U.consulta.email));                       // Consulta
await assertFails(write(I, first, U.inactiva.email));                       // inactiva
await assertFails(write(NV, first, U.sinVerificar.email));                  // correo sin verificar y uid ajeno
await assertFails(write(anon, first, 'x@example.com'));                     // sin sesión
await assertFails(write(Q, first, U.calidad.email, {updatedBy: U.admin.email}));   // suplantar updatedBy
await assertFails(write(Q, first, U.admin.email, {updatedBy: U.calidad.email}));   // suplantar ownerEmail
await assertFails(setDoc(doc(Q, 'receptionAnalyses', first.id.replace(/_\d{3,8}_/, '_99999_')), {...first.data, ownerEmail: U.calidad.email, createdAt: serverTimestamp(), updatedBy: U.calidad.email, updatedAt: serverTimestamp()})); // id no corresponde al lote
await assertFails(write(Q, first, U.calidad.email, {campoExtra: 1}));       // campo no permitido
console.log('Negativos: Consulta, inactiva, sin verificar, sin sesión, suplantación de correo, id inconsistente y campo extra → rechazados.');

// 2) Control de Calidad importa los 57 documentos reales
for (const d of documentos) await assertSucceeds(write(Q, d, U.calidad.email));
assert.equal((await getDocs(collection(A, 'receptionAnalyses'))).size, 57);
console.log('Control de Calidad: 57/57 documentos reales aceptados por las reglas.');

// 3) Administradora reimporta (actualiza) los 57: conserva primera importadora y fecha; no duplica
for (const d of documentos) {
  const prev = (await getDoc(doc(A, 'receptionAnalyses', d.id))).data();
  await assertSucceeds(setDoc(doc(A, 'receptionAnalyses', d.id), {...d.data, ownerEmail: prev.ownerEmail, createdAt: prev.createdAt, updatedBy: U.admin.email, updatedAt: serverTimestamp()}));
}
assert.equal((await getDocs(collection(A, 'receptionAnalyses'))).size, 57);
const p0 = (await getDoc(doc(A, 'receptionAnalyses', first.id))).data();
assert.equal(p0.ownerEmail, U.calidad.email); assert.equal(p0.updatedBy, U.admin.email);
console.log('Administradora: 57/57 reimportados sin duplicar; se conserva la primera importadora.');

// 4) Campos protegidos y borrado
await assertFails(setDoc(doc(A, 'receptionAnalyses', first.id), {...first.data, ownerEmail: U.admin.email, createdAt: p0.createdAt, updatedBy: U.admin.email, updatedAt: serverTimestamp()}));  // cambiar ownerEmail
await assertFails(setDoc(doc(A, 'receptionAnalyses', first.id), {...first.data, ownerEmail: p0.ownerEmail, createdAt: serverTimestamp(), updatedBy: U.admin.email, updatedAt: serverTimestamp()})); // cambiar createdAt
await assertFails(updateDoc(doc(C, 'receptionAnalyses', first.id), {rendimiento: 99, updatedBy: U.consulta.email, updatedAt: serverTimestamp()}));   // Consulta no modifica (falla solo por el rol)
await assertFails(deleteDoc(doc(A, 'receptionAnalyses', first.id)));                       // nadie borra
await assertFails(deleteDoc(doc(Q, 'receptionAnalyses', first.id)));
console.log('Protegidos: ownerEmail y createdAt no cambian; Consulta no modifica; nadie borra.');

// 5) Lectura según permisos originales
await assertSucceeds(getDoc(doc(C, 'receptionAnalyses', first.id)));   // Consulta lee
await assertFails(getDoc(doc(anon, 'receptionAnalyses', first.id)));   // sin sesión no lee
await assertFails(getDoc(doc(I, 'receptionAnalyses', first.id)));      // inactiva no lee

// 6) Registro de la importación (auditoría): se crea, no se modifica ni se borra
const sha = 'a'.repeat(64), impId = `imp_${Date.now()}_${sha.slice(0, 12)}`;
const log = (who, extra = {}) => ({formato: 'RG-CL-001', archivo: 'RG-CL-001 RECEPCION NCC SECA (1).xlsx', sha256: sha, tamano: 1, hojas: 73, unicas: 57, verificados: 57, fallidos: 0, sinConfirmar: 0, omitidas: 4, requierenCorreccion: 12, repetidas: 0, reintento: false, driveFileId: '', detalle: documentos.map(d => ({hoja: d.hoja, lote: d.data.lote, fecha: d.data.fecha, estado: 'verificado', motivo: ''})), importedBy: who, at: serverTimestamp(), ...extra});
await assertFails(setDoc(doc(C, 'receptionImports', impId), log(U.consulta.email)));
await assertFails(setDoc(doc(Q, 'receptionImports', impId), log(U.admin.email)));          // suplantar importedBy
await assertSucceeds(setDoc(doc(Q, 'receptionImports', impId), log(U.calidad.email)));
await assertFails(updateDoc(doc(A, 'receptionImports', impId), {fallidos: 1}));
await assertFails(deleteDoc(doc(A, 'receptionImports', impId)));
console.log('Auditoría de importación: creada por Calidad; inmodificable e imborrable; sin suplantación.');

await env.cleanup();
console.log('IMPORTACIÓN RG-CL-001 (emulador oficial): todos los casos aprobados.');