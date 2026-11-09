import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateStoredReception } from '../quality-stored-reception.mjs';

const actor = {uid:'quality-user',role:'Calidad'};
const reception = {id:'rec-1',lot:'2710',productCode:'SKU-1',measurements:[{code:'defecto',value:20,unit:'%'}]};
const catalog = [{id:'spec-1',productCode:'SKU-1',approvalStatus:'approved',approvedBy:'qa-manager',approvedAt:'2026-01-01',effectiveFrom:'2026-01-01',expiresAt:'2027-01-01',document:'FT-1',version:'2',requirements:[{code:'defecto',unit:'%',max:15,clause:'4.2'}]}];
test('stored evaluation uses approved storage and preserves lot and evidence',async()=>{
 const result=await evaluateStoredReception({receptionId:'rec-1',actor,loadReception:async()=>({...reception,catalog:[{max:99}]}),loadApprovedCatalog:async()=>catalog,evaluatedAt:'2026-11-08'});
 assert.equal(result.results[0].status,'FUERA_DE_LIMITE');
 assert.equal(result.results[0].source.clause,'4.2');
 assert.equal(result.automaticRelease,false);
 assert.equal(result.receptionId,'rec-1');
});
test('unauthorized caller cannot invoke storage loaders',async()=>{
 let calls=0;
 await assert.rejects(evaluateStoredReception({receptionId:'rec-1',actor:{uid:'x',role:'Consulta'},loadReception:async()=>{calls++;return reception},loadApprovedCatalog:async()=>catalog}),/Unauthorized/);
 assert.equal(calls,0);
});
test('mismatched stored record fails closed before catalog read',async()=>{
 let calls=0;
 await assert.rejects(evaluateStoredReception({receptionId:'rec-1',actor,loadReception:async()=>({...reception,id:'other'}),loadApprovedCatalog:async()=>{calls++;return catalog}}),/mismatch/);
 assert.equal(calls,0);
});
test('missing trusted catalog cannot silently pass',async()=>{
 await assert.rejects(evaluateStoredReception({receptionId:'rec-1',actor,loadReception:async()=>reception,loadApprovedCatalog:async()=>null}),/catalog/);
});

test('incomplete stored receptions fail before reading the approved catalog',async()=>{
 for (const invalid of [
   {...reception,lot:''},
   {...reception,productCode:''},
   {...reception,measurements:null}
 ]) {
   let catalogReads=0;
   await assert.rejects(
     evaluateStoredReception({receptionId:'rec-1',actor,loadReception:async()=>invalid,loadApprovedCatalog:async()=>{catalogReads++;return catalog}}),
     /Stored reception requires/
   );
   assert.equal(catalogReads,0);
 }
});

test('malformed actor identities cannot reach trusted storage',async()=>{
 for (const uid of [null, 42, {}, '   ']) {
   let reads=0;
   await assert.rejects(evaluateStoredReception({receptionId:'rec-1',actor:{role:'Calidad',uid},loadReception:async()=>{reads++;return reception},loadApprovedCatalog:async()=>{reads++;return catalog}}),/Unauthorized/);
   assert.equal(reads,0);
 }
});
