// Pruebas de integración destinadas a Firebase Emulator Suite.
// Ejecución desde la carpeta ACSA con dependencias instaladas:
// firebase emulators:exec --only firestore 'node tests/retail-v8-rules-test.mjs'
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {initializeTestEnvironment, assertSucceeds, assertFails} from '@firebase/rules-unit-testing';
import {doc, setDoc, updateDoc, writeBatch, serverTimestamp} from 'firebase/firestore';

const rules = fs.readFileSync(new URL('../firestore.rules',import.meta.url), 'utf8');
// Nunca informar un resultado de Retail v8 con reglas del esquema antiguo.
if (!rules.includes('match /retailV8/{id}')) {
  throw new Error('PRUEBA INVALIDA: este firestore.rules no contiene Retail v8. Usa el paquete aislado de pruebas v8, no la rama main.');
}
const env = await initializeTestEnvironment({projectId:'demo-acsa-retail-v8',firestore:{rules}});
const owner={uid:'owner',email:'owner@example.com'};
const reviewer={uid:'reviewer',email:'reviewer@example.com'};
const rogue={uid:'rogue',email:'rogue@example.com'};
// Reutilizar una sola instancia por usuario: writeBatch y doc() deben compartirla.
const databases = new Map();
const db = a => {
  if (!databases.has(a.uid)) {
    databases.set(a.uid, env.authenticatedContext(a.uid, {
      email: a.email,
      email_verified: true
    }).firestore());
  }
  return databases.get(a.uid);
};
const ref=(a,path)=>doc(db(a),path);
const base='retailV8/caso-25';
const ctl=(num,who=owner)=>({numero:String(num).padStart(2,'0'),bloque:`b${Math.ceil(num/5)}`,version:1,creadorUid:who.uid,resultado:'No conforme',hora:'09:00',accionCorrectiva:'Corregido y revisado',evidenceId:`evi-${num}`});
const validation=(block)=>({bloque:`b${block}`,estado:'vigente',creadorUid:owner.uid,revisorUid:reviewer.uid,fecha:serverTimestamp()});
async function deny(p,label){await assertFails(p); console.log('RECHAZADO:',label);}
async function allow(p,label){await assertSucceeds(p); console.log('APROBADO:',label);}
try {
  await env.withSecurityRulesDisabled(async ctx=>{
    const adminDb=ctx.firestore();
    await setDoc(doc(adminDb,'usuariosAutorizados',owner.email),{uid:owner.uid,email:owner.email,activo:true,rol:'calidad'});
    await setDoc(doc(adminDb,'usuariosAutorizados',reviewer.email),{uid:reviewer.uid,email:reviewer.email,activo:true,rol:'calidad'});
    await setDoc(doc(adminDb,'usuariosAutorizados',rogue.email),{uid:rogue.uid,email:rogue.email,activo:true,rol:'consulta'});
    for (let n=1;n<=25;n++) await setDoc(doc(adminDb,'qualityEvidence',`evi-${n}`),{entityCollection:'qualityRecords',entityId:'caso-25',status:'respaldada',section:'control',item:n});
  });
  await allow(setDoc(ref(owner,base),{id:'caso-25',estado:'Pendiente',creadorUid:owner.uid,createdAt:serverTimestamp()}),'crear cabecera');
  await deny(setDoc(ref(rogue,`${base}/controles/01`),ctl(1)),'consulta no crea control');
  for(let n=1;n<=25;n++) await allow(setDoc(ref(owner,`${base}/controles/${String(n).padStart(2,'0')}`),ctl(n)),`crear control ${n}`);
  await deny(setDoc(ref(owner,`${base}/validaciones/b1`),{...validation(1),revisorUid:owner.uid}),'autor no revisa');
  await deny(setDoc(ref(reviewer,`${base}/validaciones/b1`),{...validation(1),estado:'invalidado'}),'rechaza validacion no vigente');
  await deny(setDoc(ref(reviewer,`${base}/validaciones/b1`),{...validation(1),creadorUid:'otro'}),'rechaza creador falsificado');
  await deny(setDoc(ref(rogue,`${base}/validaciones/b1`),{...validation(1),revisorUid:rogue.uid}),'consulta no revisa');
  await deny(updateDoc(ref(owner,base),{estado:'Conforme'}),'cierre sin validaciones');
  for(let n=1;n<=4;n++) await allow(setDoc(ref(reviewer,`${base}/validaciones/b${n}`),validation(n)),`validar bloque ${n}`);
  const falta=writeBatch(db(reviewer));
  falta.update(ref(reviewer,base),{estado:'Conforme'});
  falta.set(ref(reviewer,`${base}/auditoria/cierre`),{estado:'Conforme',revisorUid:reviewer.uid,fecha:serverTimestamp()});
  await deny(falta.commit(),'cierre con solo cuatro validaciones');
  await allow(setDoc(ref(reviewer,`${base}/validaciones/b5`),validation(5)),'validar bloque 5');
  await deny(updateDoc(ref(reviewer,`${base}/validaciones/b1`),{estado:'invalidado'}),'aprobacion inmutable');
  await deny(updateDoc(ref(owner,`${base}/controles/01`),{hora:'18:00'}),'control aprobado inmutable');
  await deny(updateDoc(ref(owner,base),{estado:'Conforme'}),'cierre sin auditoria atomica');
  const batch=writeBatch(db(reviewer));
  batch.update(ref(reviewer,base),{estado:'Conforme'});
  batch.set(ref(reviewer,`${base}/auditoria/cierre`),{estado:'Conforme',revisorUid:reviewer.uid,fecha:serverTimestamp()});
  await allow(batch.commit(),'cierre con 25 controles y cinco bloques');
  await deny(updateDoc(ref(reviewer,`${base}/controles/25`),{hora:'19:00'}),'control cerrado inmutable');
  console.log('OK: prueba adversarial v8');
}finally{await env.cleanup();}
