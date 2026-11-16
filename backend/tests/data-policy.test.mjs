import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateDocument as validate,requireRead} from '../data-policy.mjs';
const quality={uid:'quality-a',email:'quality-a@synthetic.invalid',role:'calidad'},reader={uid:'reader',email:'reader@synthetic.invalid',role:'consulta'},admin={uid:'admin',email:'admin@synthetic.invalid',role:'administrador'};
const record={id:'test',type:'recepcion',kind:'rg-cl-001',estado:'Pendiente',revision:1,ownerUid:quality.uid,createdBy:quality.email,createdAt:'2026-11-02',lastAuditId:'test__r1'};
const check=(data,before=null,user=quality,collection='qualityRecords',id='test',lookup=async()=>null)=>validate({data,before,user,collection,id,lookup,now:'2026-11-02T12:00:00.000Z'});
const denied=(data,before=null,user=quality,collection,id,lookup)=>assert.rejects(check(data,before,user,collection,id,lookup));
test('official reception draft is valid; read-only profile cannot write',async()=>{await check(record);await denied(record,null,reader);});
test('dispatch must start pending and cannot release without controls',async()=>{await check({...record,type:'despacho'});await denied({...record,type:'despacho',estado:'Aprobado'});await denied({...record,type:'despacho',estado:'Aprobado',revision:2},{...record,type:'despacho'});});
test('stale revision, changed author and closed record edits are denied',async()=>{await denied(record,record);await denied({...record,revision:2,ownerUid:'other'},record);await denied({...record,revision:2,estado:'Pendiente'},{...record,estado:'Anulado'});});
test('quality can edit shared open operational records with correct revision',async()=>{await check({...record,revision:2,observaciones:'shared'},record,{...quality,uid:'quality-b',email:'quality-b@synthetic.invalid'});});
test('annulment requires administrator and reason',async()=>{await denied({...record,estado:'Anulado',revision:2,motivoAnulacion:'test'},record);await denied({...record,estado:'Anulado',revision:2},record,admin);await check({...record,estado:'Anulado',revision:2,motivoAnulacion:'test'},record,admin);});
test('conforming flag and retired history cannot be cleared',async()=>{await denied({...record,revision:2,conformado:false},{...record,conformado:true});await denied({...record,revision:2,evidenciasRetiradas:[]},{...record,evidenciasRetiradas:[{id:'file'}]});});
test('Consulta private drafts are scoped to uid',async()=>{await check({},null,reader,'borradoresUsuarios',reader.uid);await denied({},null,reader,'borradoresUsuarios','other');assert.throws(()=>requireRead('borradoresUsuarios',reader,'other'));});
test('server catalog and original source archives are not browser writable',async()=>{await denied({version:'evil'},null,admin,'systemCatalog');assert.throws(()=>requireRead('acsa_source_documents',admin));});
test('evidence requires real parent and verified Neon reference',async()=>{const evidence={entityCollection:'qualityRecords',entityId:'test',storageRef:'drive:legacy'};await denied(evidence,null,quality,'qualityEvidence');await denied(evidence,null,quality,'qualityEvidence','e',async()=>record);await check({...evidence,storageRef:'neon:00000000-0000-4000-8000-000000000001'},null,quality,'qualityEvidence','e',async()=>record);});
test('historical and AQL evidence cannot be silently replaced',async()=>{const evidence={entityCollection:'aqlInspections',entityId:'test',ownerUid:quality.uid,status:'respaldada',storageRef:'neon:00000000-0000-4000-8000-000000000001'};await denied({...evidence,status:'retirada',removeReason:'reason'},evidence,quality,'qualityEvidence','e',async()=>record);});
test('source original manifests are immutable, owner-bound and size limited',async()=>{const data={sha256:'a'.repeat(64),name:'original.xlsx',size:100,ownerUid:quality.uid},id=quality.uid+'_'+data.sha256;await check(data,null,quality,'receptionOriginals',id);await denied(data,data,quality,'receptionOriginals',id);await denied({...data,size:20971521},null,quality,'receptionOriginals',id);});
test('reserved prototype keys and deeply nested documents are rejected',async()=>{await denied(JSON.parse('{"constructor":{}}'),null,quality,'borradoresUsuarios',quality.uid);let nested={};for(let i=0;i<42;i++)nested={nested};await denied(nested,null,quality,'borradoresUsuarios',quality.uid);});
// 16-11-2026: reimportar el libro RG-CL-001 / completar RG-CL-063 reenvía las marcas de tiempo leídas con otra cantidad de decimales.
test('re-import accepts the same timestamp written with different precision',async()=>{
 const sha='b'.repeat(64),base={lote:'2733',fecha:'2026-11-13',source:{format:'RG-CL-001',sha256:sha,hoja:'2733'},schemaVersion:1,ownerEmail:quality.email,updatedBy:quality.email};
 const stored={...base,createdAt:{__acsaTimestamp:'2026-11-10T12:00:00.245Z'}};
 await check({...base,createdAt:{__acsaTimestamp:'2026-11-10T12:00:00.245000000Z'}},stored,quality,'receptionAnalyses','rg001_2026-11-13_2733_2733');
 await denied({...base,createdAt:{__acsaTimestamp:'2026-11-10T12:00:00.246000000Z'}},stored,quality,'receptionAnalyses','rg001_2026-11-13_2733_2733');
 const legacy={...record,createdAt:{__acsaTimestamp:'2026-10-24T13:22:11.456789Z'},auditTrail:[{at:{__acsaTimestamp:'2026-10-24T13:22:11Z'}}]};
 await check({...legacy,revision:2,createdAt:{__acsaTimestamp:'2026-10-24T13:22:11.456789000Z'},auditTrail:[{at:{__acsaTimestamp:'2026-10-24T13:22:11.000000000Z'}}],observaciones:'completa'},legacy);
});
test('error log entries are append-only, bound to the reporter and readable only by Quality',async()=>{
 const entry={modulo:'Importación RG-CL-001',mensaje:'El servidor no aceptó la hoja',usuario:quality.email,archivo:'libro.xlsx',hoja:'2733',lote:'2733',detalle:'Protected analysis authorship'};
 const id='err_1794840452519_abc123';
 await check(entry,null,quality,'appErrors',id);
 await denied(entry,entry,quality,'appErrors',id);
 await denied({...entry,usuario:'otra@synthetic.invalid'},null,quality,'appErrors',id);
 await denied(entry,null,quality,'appErrors','cualquier-id');
 await denied({...entry,usuario:reader.email},null,reader,'appErrors',id);
 assert.throws(()=>requireRead('appErrors',reader));requireRead('appErrors',quality);
});
