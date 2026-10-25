// Pruebas mínimas de regresión de reglas con Firebase Emulator Suite.
// No se conecta al proyecto productivo.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { initializeTestEnvironment, assertFails } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';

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
  assert.ok(true);
  console.log('APROBADO: acceso anónimo y escritura sin perfil bloqueados en tres colecciones.');
} finally {
  await env.cleanup();
}
