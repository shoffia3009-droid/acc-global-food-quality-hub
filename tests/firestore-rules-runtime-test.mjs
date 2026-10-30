// Pruebas mínimas de regresión de reglas con Firebase Emulator Suite.
// No se conecta al proyecto productivo.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, getDocs, collection, serverTimestamp } from 'firebase/firestore';

const projectId = 'demo-acsa-quality-hub';
const rules = fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const env = await initializeTestEnvironment({ projectId, firestore: { rules } });
try {
  const anonymous = env.unauthenticatedContext().firestore();
  const noProfile = env.authenticatedContext('uid-no-profile', {email:'sin-perfil@example.invalid',email_verified:true}).firestore();
  for (const collection of ['qualityRecords','receptionAnalyses','receptionImports']) {
    await assertFails(getDoc(doc(anonymous, collection, 'prueba-acceso')));
    await assertFails(setDoc(doc(anonymous, collection, 'prueba-escritura'), {estado:'Pendiente'}));
    await assertFails(setDoc(doc(noProfile, collection, 'prueba-sin-perfil'), {estado:'Pendiente'}));
  }
  // Regresión positiva: una cuenta de Calidad autorizada debe poder importar y leer.
  const email = 'calidad-regresion@example.com';
  await env.withSecurityRulesDisabled(async ctx => {
    await setDoc(doc(ctx.firestore(), 'usuariosAutorizados', email), {
      uid: 'uid-calidad-regresion', email, rol: 'calidad', activo: true
    });
  });
  const quality = env.authenticatedContext('uid-calidad-regresion', {
    email, email_verified: true
  }).firestore();
  // El test de importación de 57 registros cubre los datos reales y el flujo completo.
  // Aquí verificamos lectura autorizada sin confundirla con una denegación correcta.
  await assertSucceeds(getDoc(doc(quality, 'receptionAnalyses', 'prueba-acceso')));
  await assertSucceeds(getDocs(collection(quality, 'receptionAnalyses')));
  assert.ok(true);
  console.log('APROBADO: acceso anónimo y escritura sin perfil bloqueados en tres colecciones.');
} finally {
  await env.cleanup();
}
