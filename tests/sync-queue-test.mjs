import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as acorn from 'acorn';
import {assessRecordSync} from '../sync-contract.js';
const source=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const ast=acorn.parse(source,{ecmaVersion:'latest',sourceType:'module'});
const fn=ast.body.find(n=>n.type==='FunctionDeclaration'&&n.id.name==='flushPending');
const code=source.slice(fn.start,fn.end);
const owner='quality-user-001';
function job(){const audit={id:'r1__r2',entityCollection:'qualityRecords',entityId:'r1',entityRevision:2,byUid:owner,by:'quality@example.test',fromState:'Pendiente',toState:'Pendiente',action:'actualización'};return {key:'job1',id:'r1',collection:'qualityRecords',payload:{id:'r1',revision:2,lastAuditId:audit.id,estado:'Pendiente',producto:'Nuez',updatedAt:'now',_atomicAudit:audit}};}
async function run({remoteRecord={revision:1,estado:'Pendiente'},remoteAudit=null,denied=false,race=false,missingAudit=false}={}){
 const entry=job();if(missingAudit)delete entry.payload._atomicAudit;
 const queue=[entry],writes=[],rejectedJobs=new Map(),row={...entry.payload,_pending:true};let attempts=0,retries=0;
 const env={assessRecordSync,currentUser:{uid:owner,email:'quality@example.test'},cloudReady:true,navigator:{onLine:true},db:{},pending:async()=>queue,
  withQueueLock:fn=>fn(),evidenceMetaOnly:x=>x,serverTimestamp:()=>({serverTimestamp:true}),doc:(_db,collection,id)=>({collection,id}),
  runTransaction:async(_db,fn)=>{attempts++;let staged=[];const tx={get:async ref=>{if(denied)throw Object.assign(new Error('denied'),{code:'permission-denied'});const data=ref.collection==='qualityRecords'?remoteRecord:remoteAudit;return {exists:()=>!!data,data:()=>data};},set:(...args)=>staged.push(args)};await fn(tx);if(race){remoteRecord={revision:2,estado:'Pendiente'};staged=[];attempts++;await fn(tx);}writes.push(...staged);},
  acknowledge:async()=>queue.splice(0,1),rejectedJobs,records:[row],local:{set(){}},syncRecordMedia(){},
  scheduleSyncRetry:()=>retries++,clearSyncRetry(){},pendingStatus(){},renderRecords(){},renderLevantamientoHistory(){},renderAqlHistory(){},
  console:{warn(){},error(){}},writeBatch:()=>{throw new Error('qualityRecords must use a transaction');},setDoc:()=>{throw new Error('unexpected direct write');}};
 const names=Object.keys(env);const flush=new Function(...names,`let flushing=null;${code};return flushPending;`)(...names.map(k=>env[k]));
 await flush();return {queue,writes,rejectedJobs,row,attempts,retries};
}
let r=await run();assert.equal(r.writes.length,2);assert.equal(r.queue.length,0);assert.equal(r.row._pending,false);
for(const options of [{remoteRecord:{revision:2,estado:'Pendiente'}},{denied:true},{race:true},{missingAudit:true}]){
 r=await run(options);assert.equal(r.writes.length,0);assert.equal(r.queue.length,1);assert.equal(r.row._pending,true);assert.equal(r.rejectedJobs.size,1);
}
const j=job(),committed={...j.payload,updatedBy:'quality@example.test'};delete committed._atomicAudit;
r=await run({remoteRecord:committed,remoteAudit:j.payload._atomicAudit});assert.equal(r.writes.length,0);assert.equal(r.queue.length,0);
r=await run({remoteRecord:{...committed,producto:'Almendra'},remoteAudit:j.payload._atomicAudit});assert.equal(r.queue.length,1);assert.equal(r.writes.length,0);
console.log('Cola real: registro y auditoría atómicos; rechazo, carrera entre equipos y contenido distinto conservan el pendiente; reenvío idéntico se confirma sin reescribir.');
