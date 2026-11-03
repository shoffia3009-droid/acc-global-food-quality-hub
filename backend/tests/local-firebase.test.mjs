import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {localFirebase,verifySdk} from '../scripts/local-firebase.mjs';
test('Modified Firebase SDK is rejected before publication',()=>{
 assert.throws(()=>verifySdk('auth','tampered SDK'),/integrity mismatch/);
});
test('Unavailable SDK fails the build instead of publishing a broken login',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'acsa-sdk-'));
 try{await assert.rejects(localFirebase(dir,async()=>({ok:false,status:503})),/download failed: 503/);}
 finally{await rm(dir,{recursive:true,force:true});}
});
