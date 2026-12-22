// Bandeja de revisión: alertas con su regla, decisiones permitidas por el servidor y firma.
import assert from 'node:assert/strict';
import {buildInbox,allowedDecisions,signDecision,recordAlerts,lifeInfo} from '../review-inbox.js';
const T='2026-11-09';
const recs=[
 {id:'a',type:'recepcion',kind:'rg-cl-001',estado:'Pendiente',fecha:'2026-11-08',lote:'2710',rg001_humedadFinal:'6.2',createdBy:'cc@acc.cl'},
 {id:'b',type:'recepcion',kind:'fruta',estado:'Pendiente',fecha:'2026-11-09',producto:'Cranberry',lote:'CB1',proveedor:'PROV B',fechaElaboracion:'2026-01-01',fechaVencimiento:'2026-12-31'},
 {id:'c',type:'despacho',estado:'Aprobado',fecha:'2026-11-05',items:[{producto:'Nuez',lote:'N1',vencimiento:'2026-11-30'}]},
 {id:'d',type:'recepcion',estado:'Conforme',fecha:'2026-11-01',firma:{fecha:'2026-11-08T10:00:00Z',decision:'liberar'}},
 {id:'e',type:'recepcion',estado:'Anulado'}];
// Alertas
assert.match(recordAlerts(recs[0],T)[0].texto,/6,2 %.*4–5 %/);
const b=recordAlerts(recs[1],T);assert.equal(b.length,1);assert.match(b[0].texto,/bajo el mínimo de 60 %/);assert.match(b[0].regla,/Regla interna de Calidad/);
assert.equal(lifeInfo('2026-01-01','2026-12-31','2026-11-09').dias,52);
const c=recordAlerts(recs[2],T);assert.match(c[0].texto,/vence en 21 día\(s\).*laboratorio/);
assert.equal(recordAlerts({...recs[2],muestraLaboratorio:{fecha:'x'}},T).length,0,'muestra enviada: deja de insistir');
// Bandeja
const inbox=buildInbox(recs,{today:T,me:'cc@acc.cl'});
assert.deepEqual(inbox.porFirmar.map(x=>x.record.id),['a','b']);assert.equal(inbox.porFirmar[0].propio,true);
assert.deepEqual(inbox.alertas.map(x=>x.record.id),['c']);assert.deepEqual(inbox.firmados.map(r=>r.id),['d']);assert.equal(inbox.rojos,2);
// Decisiones según el servidor
assert.deepEqual(allowedDecisions(recs[0]).map(d=>d.key),['liberar','liberarObs','retener','rechazar']);
assert.deepEqual(allowedDecisions({type:'despacho',estado:'Aprobado'}).map(d=>d.key),['observar','retener']);
assert.deepEqual(allowedDecisions({type:'recepcion',estado:'Rechazado'}),[]);
// Firma
assert.throws(()=>signDecision(recs[0],{key:'retener',user:'jefa@acc.cl'}),/motivo/);
assert.throws(()=>signDecision({type:'recepcion',estado:'Rechazado'},{key:'liberar',user:'x'}),/no está permitida/);
const s=signDecision(recs[0],{key:'retener',motivo:'Humedad alta',user:'jefa@acc.cl',name:'Jefa',now:'2026-11-09T12:00:00Z'});
assert.equal(s.estado,'Pendiente','planilla oficial: sigue como borrador');assert.equal(s.decisionLote,'Bloqueado');assert.equal(s.firma.estadoAnterior,'Pendiente');assert.equal(s.historialFirmas.length,1);assert.equal(s.firma.motivo,'Humedad alta');
const s2=signDecision(s,{key:'rechazar',motivo:'No se recupera',user:'jefa@acc.cl'});assert.equal(s2.historialFirmas.length,2,'historial acumulado');assert.equal(s2.decisionLote,'Rechazado');
assert.equal(buildInbox([s2],{today:T}).porFirmar.length,0,'firmado sale de la bandeja');
const m=signDecision(recs[1],{key:'liberar',user:'jefa@acc.cl'});assert.equal(m.estado,'Conforme');assert.equal(m.conformado,true);
// Validación con las reglas REALES del servidor (backend/data-policy.mjs): la firma es un cambio de estado permitido.
const {validateDocument}=await import('../backend/data-policy.mjs');
const ts={__acsaTimestamp:'2026-11-08T12:00:00.000000000Z'};
const before={...recs[0],revision:1,createdAt:ts,createdBy:'cc@acc.cl',ownerUid:'uc'};delete before.id;
const jefa={uid:'uj',email:'jefa@acc.cl',role:'administrador'},calidad={uid:'uq',email:'q@acc.cl',role:'calidad'};
for(const [key,motivo] of [['liberar',''],['liberarObs','Leve'],['retener','Humedad'],['rechazar','Fuera de norma']]){
 const signed={...signDecision(before,{key,motivo,user:jefa.email}),revision:2};
 await validateDocument({collection:'qualityRecords',id:'a',before,data:signed,user:jefa,lookup:async()=>null,now:new Date()});
 await validateDocument({collection:'qualityRecords',id:'a',before,data:signed,user:calidad,lookup:async()=>null,now:new Date()});
}
const beforeM={...recs[1],revision:1,createdAt:ts,createdBy:'cc@acc.cl',ownerUid:'uc'};delete beforeM.id;
for(const [key,motivo] of [['liberar',''],['liberarObs','Leve'],['retener','Revisar'],['rechazar','Vida útil 52 %']]){const signed={...signDecision(beforeM,{key,motivo,user:jefa.email}),revision:2};await validateDocument({collection:'qualityRecords',id:'b',before:beforeM,data:signed,user:jefa,lookup:async()=>null,now:new Date()});}
const bad={...before,estado:'Despachado',revision:2};await assert.rejects(validateDocument({collection:'qualityRecords',id:'a',before,data:bad,user:jefa,lookup:async()=>null,now:new Date()}),/state/i,'un estado no permitido lo rechaza el servidor');
console.log('Bandeja de revisión: OK (incluye validación con reglas reales del servidor)');
