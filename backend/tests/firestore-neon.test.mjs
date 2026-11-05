import {test,after,before} from 'node:test';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,getDocs,collection,updateDoc,serverTimestamp,deleteDoc} from 'firebase/firestore';
let env;
const email=label=>label+'@synthetic.invalid';
const profile=(label,rol='consulta',activo=true)=>({uid:label,email:email(label),rol,activo,nombre:'Synthetic',createdBy:'test',createdAt:new Date('2026-11-01T00:00:00Z')});
const user=label=>env.authenticatedContext(label,{email:email(label),email_verified:true}).firestore();
before(async()=>{
 env=await initializeTestEnvironment({projectId:'demo-acsa-control',firestore:{host:'127.0.0.1',port:8180,rules:await readFile(new URL('../../firestore.neon.rules',import.meta.url),'utf8')}});
 await env.withSecurityRulesDisabled(async c=>{for(const [label,rol] of [['admin','administrador'],['capital-admin','Administrador'],['quality','calidad'],['reader','consulta']])await setDoc(doc(c.firestore(),'usuariosAutorizados',email(label)),profile(label,rol));await setDoc(doc(c.firestore(),'usuariosAutorizados',email('pending')),{...profile('pending','consulta',false),createdBy:'autoregistro'});await setDoc(doc(c.firestore(),'qualityRecords','archived'),{original:true});});
});
after(async()=>env?.cleanup());
test('anonymous clients cannot read, list or write profiles',async()=>{
 const db=env.unauthenticatedContext().firestore();await assertFails(getDoc(doc(db,'usuariosAutorizados',email('admin'))));await assertFails(getDocs(collection(db,'usuariosAutorizados')));await assertFails(setDoc(doc(db,'usuariosAutorizados',email('intruder')),profile('intruder')));
});
test('self-registration remains pending and cannot claim active access or a privileged role',async()=>{
 const db=user('new'),ref=doc(db,'usuariosAutorizados',email('new'));
 const data={...profile('new','consulta',false),createdBy:'autoregistro',createdAt:serverTimestamp()};
 await assertFails(setDoc(ref,{...data,activo:true}));await assertFails(setDoc(ref,{...data,rol:'administrador'}));await assertFails(setDoc(ref,{...data,uid:'admin'}));await assertFails(setDoc(ref,{...data,isAdmin:true}));
 await assertSucceeds(setDoc(ref,data));await assertSucceeds(getDoc(ref));await assertFails(updateDoc(ref,{activo:true}));await assertFails(updateDoc(ref,{rol:'calidad'}));
});
test('legacy pending profiles cannot reactivate themselves',async()=>{
 await assertFails(updateDoc(doc(user('pending'),'usuariosAutorizados',email('pending')),{activo:true}));
});
test('Consulta and Calidad can read only their own access profiles',async()=>{
 for(const label of ['reader','quality']){const db=user(label);await assertSucceeds(getDoc(doc(db,'usuariosAutorizados',email(label))));await assertFails(getDoc(doc(db,'usuariosAutorizados',email('admin'))));await assertFails(getDocs(collection(db,'usuariosAutorizados')));await assertFails(updateDoc(doc(db,'usuariosAutorizados',email(label)),{rol:'administrador'}));}
});
test('both supported admin role spellings can list and approve access',async()=>{
 for(const label of ['admin','capital-admin']){const db=user(label);await assertSucceeds(getDocs(collection(db,'usuariosAutorizados')));await assertSucceeds(updateDoc(doc(db,'usuariosAutorizados',email('pending')),{activo:true,rol:'calidad',updatedBy:email(label),updatedAt:serverTimestamp()}));}
});
test('admin updates validate schema, identity binding and original provenance',async()=>{
 const ref=doc(user('admin'),'usuariosAutorizados',email('reader'));
 for(const data of [{rol:'root'},{activo:'yes'},{email:email('other')},{uid:'admin'},{nombre:'x'.repeat(251)},{nombre:42},{createdBy:'forged'},{createdAt:serverTimestamp()},{isAdmin:true}])await assertFails(updateDoc(ref,data));
 await assertFails(deleteDoc(ref));await assertSucceeds(updateDoc(ref,{nombre:'Approved name',updatedAt:serverTimestamp(),updatedBy:email('admin')}));
});
test('legacy fixture tags and date strings remain immutable during admin updates',async()=>{
 const ref=doc(user('admin'),'usuariosAutorizados',email('fixture'));
 await env.withSecurityRulesDisabled(async c=>setDoc(doc(c.firestore(),'usuariosAutorizados',email('fixture')),{...profile('fixture'),createdAt:'2026-11-01T00:00:00.000Z',testRun:'synthetic-regression',testFixture:'legacy-fixture'}));
 await assertSucceeds(updateDoc(ref,{activo:false}));
 await assertFails(updateDoc(ref,{testRun:'changed'}));
 await assertFails(updateDoc(ref,{testFixture:true}));
 await assertFails(updateDoc(ref,{createdAt:'2026-11-02T00:00:00.000Z'}));
 await assertFails(setDoc(doc(user('admin'),'usuariosAutorizados',email('new-fixture')),{...profile('new-fixture'),testFixture:true}));
});
test('a verified email cannot use an admin profile bound to a different uid',async()=>{
 const db=env.authenticatedContext('wrong-uid',{email:email('admin'),email_verified:true}).firestore();await assertFails(getDocs(collection(db,'usuariosAutorizados')));await assertFails(setDoc(doc(db,'usuariosAutorizados',email('new-admin')),profile('new-admin','administrador')));
});
test('Firestore operational writes and orphan subcollections are closed after cutover',async()=>{
 for(const label of ['admin','quality','reader','pending']){const db=user(label);for(const path of ['qualityRecords/archived','qualityFiles/file/chunks/0','records/absent/assets/orphan']){await assertFails(getDoc(doc(db,path)));await assertFails(setDoc(doc(db,path),{forged:true}));}}
});
