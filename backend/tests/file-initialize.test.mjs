import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handleFilesApi} from '../files-api.mjs';

for(const auditFailure of [false,true])test(`file initialization ${auditFailure?'rolls back when audit fails':'commits with its audit'}`,async()=>{
 const calls=[],state={file:null,audit:false,released:false};
 const client={async query(sql,args){
  calls.push(sql);
  if(sql.startsWith('INSERT INTO acsa_files')){state.file={id:'file',parent_collection:args[0],parent_id:args[1],byte_length:args[6],sha256:args[7],chunk_count:args[8],status:'pending'};return {rows:[state.file]};}
  if(sql.startsWith('INSERT INTO acsa_file_events')){if(auditFailure)throw Error('Synthetic audit outage');state.audit=true;}
  if(sql==='ROLLBACK'){state.file=null;state.audit=false;}
  return {rows:[]};
 },release(){state.released=true;}};
 const pool={async query(){return {rows:[{data:{estado:'Pendiente'}}]};},async connect(){return client;}};
 const sent=[];
 const request=()=>handleFilesApi({req:{method:'POST'},res:{},url:new URL('https://example.invalid/api/files'),pool,user:{uid:'synthetic',role:'calidad'},body:async()=>({filename:'synthetic.pdf',contentType:'application/pdf',storagePath:'synthetic/file',size:10,sha256:'a'.repeat(64),chunkCount:1,parentCollection:'qualityRecords',parentId:'synthetic'}),send:(_res,status)=>sent.push(status)});
 if(auditFailure){await assert.rejects(request(),/Synthetic audit outage/);assert.equal(state.file,null);assert.equal(state.audit,false);assert.equal(calls.at(-1),'ROLLBACK');assert.deepEqual(sent,[]);}
 else{assert.equal(await request(),true);assert.ok(state.file);assert.equal(state.audit,true);assert.equal(calls.at(-1),'COMMIT');assert.deepEqual(sent,[200]);}
 assert.equal(state.released,true);
});
