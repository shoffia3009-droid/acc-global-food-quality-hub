// Execute the real flushPending function against the Firestore emulator and deployed rules.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as acorn from 'acorn';
import {initializeTestEnvironment} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,getDocs,collection,runTransaction,serverTimestamp} from 'firebase/firestore';
import {assessRecordSync} from '../sync-contract.js';
const env=await initializeTestEnvironment({projectId:'demo-acsa-sync',firestore:{rules:fs.readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}});
const profiles=[{uid:'quality-user-001',email:'one@example.test',rol:'calidad',activo:true},{uid:'quality-user-002',email:'two@example.test',rol:'calidad',activo:true}];
const source=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const node=acorn.parse(source,{ecmaVersion:'latest',sourceType:'module'}).body.find(n=>n.type==='FunctionDeclaration'&&n.id.name==='flushPending');
const code=source.slice(node.start,node.end);
function client(profile,payload){
 const db=env.authenticatedContext(profile.uid,{email:profile.email,email_verified:true}).firestore();
 const row={...payload,_pending:true},queue=[{key:profile.uid+'/qualityRecords/r1',id:'r1',collection:'qualityRecords',owner:profile.uid,payload}],rejectedJobs=new Map();
 const bindings={db,assessRecordSync,doc,runTransaction,serverTimestamp,currentUser:profile,cloudReady:true,navigator:{onLine:true},
  pending:async()=>queue,withQueueLock:fn=>fn(),evidenceMetaOnly:x=>x,rejectedJobs,records:[row],local:{set(){}},
  acknowledge:async()=>queue.splice(0,1),syncRecordMedia(){},scheduleSyncRetry(){},clearSyncRetry(){},pendingStatus(){},
  renderRecords(){},renderLevantamientoHistory(){},renderAqlHistory(){},console:{warn(){},error(){}},
  writeBatch(){throw Error('Unexpected batch');},setDoc(){throw Error('Unexpected direct write');}};
 const names=Object.keys(bindings),flush=new Function(...names,`let flushing=null;${code};return flushPending;`)(...names.map(k=>bindings[k]));
 return {db,queue,row,rejectedJobs,flush};
}
function audit(p,revision,fromState='Pendiente'){
 return {id:`r1__r${revision}`,entityCollection:'qualityRecords',entityId:'r1',entityRevision:revision,byUid:p.uid,by:p.email,role:p.rol,action:revision===1?'creación':'actualización',fromState:revision===1?'':fromState,toState:'Pendiente'};
}
try{
 await env.withSecurityRulesDisabled(async ctx=>{for(const p of profiles)await setDoc(doc(ctx.firestore(),'usuariosAutorizados',p.email),p);});
 const p=profiles[0],a=audit(p,1),original={id:'r1',type:'recepcion',kind:'rg-cl-001',estado:'Pendiente',producto:'Nuez',revision:1,lastAuditId:a.id,ownerUid:p.uid,createdBy:p.email,createdAt:'2026-11-01T10:00:00Z',updatedAt:'2026-11-01T10:00:00Z',_isNew:true,_atomicAudit:a};
 const first=client(p,original);await first.flush();
 assert.equal(first.queue.length,0,'registro y auditoría válidos deben confirmarse');
 const snapshot=(await getDoc(doc(first.db,'qualityRecords','r1'))).data();
 assert.equal(snapshot.revision,1);
 const replay=client(p,original);await replay.flush();assert.equal(replay.queue.length,0,'recupera confirmación perdida sin escribir otra revisión');
 const altered=client(p,{...original,producto:'Otra edición local'});await altered.flush();assert.equal(altered.queue.length,1,'revisión/auditoría iguales no bastan para descartar contenido distinto');
 const clients=profiles.map((profile,i)=>{const a=audit(profile,2);return client(profile,{...snapshot,producto:`Edición equipo ${i+1}`,revision:2,lastAuditId:a.id,updatedAt:`2026-11-01T10:0${i+1}:00Z`,_atomicAudit:a,_isNew:false});});
 await Promise.all(clients.map(c=>c.flush()));
 assert.equal(clients.filter(c=>c.queue.length===0).length,1,'solo una edición concurrente puede usar revisión 2');
 const loser=clients.find(c=>c.queue.length===1);assert.equal(loser.rejectedJobs.size,1);assert.equal(loser.row._pending,true);
 const winner=clients.find(c=>c.queue.length===0),remote=(await getDoc(doc(winner.db,'qualityRecords','r1'))).data();
 assert.equal(remote.producto,winner.row.producto);assert.equal(remote.revision,2);
 assert.equal((await getDocs(collection(winner.db,'qualityAudit'))).size,2,'una auditoría por revisión confirmada');
 console.log('Firestore real en emulador: guardar con auditoría, recuperar confirmación, conservar edición distinta y resolver carrera entre dos equipos sin sobrescribir.');
}finally{await env.cleanup();}
