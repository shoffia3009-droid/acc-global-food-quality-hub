import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../../app.js',import.meta.url),'utf8');
const start=source.indexOf('async function openEvidenceItem('),end=source.indexOf('\nfunction editOperationalRecord',start);
assert.ok(start>0&&end>start);
function harness({online=true,remote={type:'application/pdf',bytes:'server'},local={type:'application/pdf',bytes:'local'}}={}){
 const calls={remote:0,local:0,downloads:[],alerts:[],opened:[]};
 const context={navigator:{onLine:online},isRemoteMeta:e=>Boolean(e.storageRef),rgPhotoGet:async()=>{calls.local++;return {blob:local};},remoteBlobFromMeta:async()=>{calls.remote++;return remote;},downloadBlob:(blob,name)=>calls.downloads.push({blob,name}),alert:m=>calls.alerts.push(m),window:{open:url=>calls.opened.push(url)},openEvidenceViewer:v=>calls.opened.push(v),evidenceKind:()=>'PDF',evidenceWhere:()=>'',recordEvidenceDoc:()=>null,URL:{createObjectURL:()=> 'blob:preview',revokeObjectURL:()=>{}},setTimeout:()=>{}};
 const open=runInNewContext(source.slice(start,end)+';openEvidenceItem',context);
 return {open,calls};
}
test('PDF download fetches confirmed remote bytes even when a local copy exists',async()=>{
 const {open,calls}=harness();
 await open({name:'evidence.pdf',storageRef:'neon:test',localPhotoId:'local'},{download:true});
 assert.equal(calls.remote,1);assert.equal(calls.local,0);
 assert.equal(calls.downloads[0].blob.bytes,'server');assert.equal(calls.downloads[0].name,'evidence.pdf');
 assert.equal(calls.opened.length,0);
});
test('offline PDF download uses the retained local copy',async()=>{
 const {open,calls}=harness({online:false});
 await open({name:'offline.pdf',storageRef:'neon:test',localPhotoId:'local'},{download:true});
 assert.equal(calls.local,1);assert.equal(calls.remote,0);assert.equal(calls.downloads[0].blob.bytes,'local');
});
test('missing remote copy is not silently replaced by local data',async()=>{
 const {open,calls}=harness({remote:null});
 await open({name:'missing.pdf',storageRef:'neon:test',localPhotoId:'local'},{download:true});
 assert.equal(calls.local,0);assert.equal(calls.downloads.length,0);assert.equal(calls.alerts.length,1);
});
// 09-11-2026: «Ver» abre el visor integrado (no una pestaña ni una descarga).
test('view action opens the in-app viewer with the local copy',async()=>{
 const {open,calls}=harness();
 await open({name:'preview.pdf',localPhotoId:'local'});
 assert.equal(calls.local,1);assert.equal(calls.opened.length,1);assert.equal(calls.downloads.length,0);
});
