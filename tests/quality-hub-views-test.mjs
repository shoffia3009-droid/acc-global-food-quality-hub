// Pruebas unitarias de las funciones puras de consulta (búsqueda, dashboard, cumplimiento).
import assert from 'node:assert/strict';
import {searchByLot,lotMatches,globalSearch,computeDashboard,evaluateCompliance,recordMeasurements,roleInfo} from '../quality-hub-views.js';
const recs=[
 {id:'a',type:'recepcion',kind:'rg-cl-001',fecha:'2026-11-02',lote:'2710',rg001_recepcion:'2710',proveedor:'Agrícola Uno',estado:'Conforme',rg001_humedadFinal:'5.4',rg001_pesoMuestra:'2710'},
 {id:'b',type:'recepcion',kind:'rg-cl-063',fecha:'2026-10-02',lote:'1500',productor:'Huerto Dos',estado:'Pendiente',humedadPepa:'2710'},
 {id:'c',type:'despacho',fecha:'2026-11-03',cliente:'Cliente X',estado:'Despachado',items:[{producto:'Nuez',lote:'2710-B'}]},
 {id:'d',type:'recepcion',fecha:'2026-11-04',lote:'27100',estado:'Bloqueado'},
 {id:'e',type:'recepcion',fecha:'2026-11-04',lote:'999',estado:'Anulado'}];
// Lote: exacto o con sufijo separado; nunca por pesos ni prefijos numéricos.
const r=searchByLot('2710',{records:recs});assert.deepEqual(r.hits.map(h=>h.record.id).sort(),['a','c']);
assert.equal(lotMatches('27100','2710'),false);assert.equal(searchByLot('9999',{records:recs}).empty,true);
assert.deepEqual(globalSearch('271',recs).map(x=>x.id),[]);assert.deepEqual(globalSearch('agricola',recs).map(x=>x.id),['a']);
// Dashboard: anulados excluidos, porcentajes sobre recepciones, filtros aplicados, sin datos → hasData=false.
const d=computeDashboard(recs,{});assert.equal(d.total,4);assert.equal(d.recepciones,3);assert.equal(d.conformes,1);assert.equal(d.noConformes,1);assert.equal(d.pendientes,1);
assert.equal(computeDashboard(recs,{from:'2026-11-01',type:'recepcion'}).total,2);assert.equal(computeDashboard(recs,{proveedor:'zzz'}).hasData,false);
assert.equal(computeDashboard([],{}).pctConformes,null);
// Cumplimiento (Caso D).
const m={parametro:'Humedad final',valor:20,unidad:'%'};
const req={id:'R1',producto:'Nuez',parametro:'Humedad final',unidad:'%',max:15,documento:'ET-INT-01',clausula:'4.2',version:'3',estadoAprobacion:'Aprobado',vigenciaDesde:'2026-01-01',vigenciaHasta:'2026-12-31'};
let e=evaluateCompliance(m,{producto:'Nuez con cáscara',fecha:'2026-11-02',catalog:[req]});assert.equal(e.estado,'no-cumple');assert.equal(e.desviacion,5);assert.match(e.texto,/\+5,0 puntos porcentuales/);assert.equal(e.requisito.version,'3');
assert.equal(evaluateCompliance({...m,valor:12},{producto:'Nuez',fecha:'2026-11-02',catalog:[req]}).estado,'cumple');
assert.equal(evaluateCompliance(m,{producto:'Nuez',fecha:'2026-11-02',catalog:[]}).estado,'sin-requisito');
assert.equal(evaluateCompliance(m,{producto:'Nuez',fecha:'2027-02-01',catalog:[req]}).estado,'sin-requisito');
assert.match(evaluateCompliance(m,{producto:'Nuez',fecha:'2027-02-01',catalog:[req]}).texto,/vencido/);
assert.equal(evaluateCompliance(m,{producto:'Nuez',fecha:'2026-11-02',catalog:[{...req,estadoAprobacion:'Borrador'}]}).estado,'sin-requisito');
assert.equal(evaluateCompliance(m,{producto:'Nuez',fecha:'2026-11-02',catalog:[req,{...req,id:'R2',max:25}]}).estado,'conflicto');
assert.equal(evaluateCompliance(m,{producto:'Nuez',fecha:'2026-11-02',catalog:[{...req,unidad:'g'}]}).estado,'unidad-incompatible');
assert.equal(evaluateCompliance(m,{producto:'Almendra',fecha:'2026-11-02',catalog:[req]}).estado,'sin-requisito','no se copian criterios de nuez a almendra');
// Mediciones.
assert.ok(recordMeasurements(recs[0]).rows.some(x=>x.parametro==='Humedad final'&&x.valor===5.4));
assert.ok(recordMeasurements(recs[1]).rows.some(x=>x.parametro==='Total defectos'));
// Perfiles.
assert.equal(roleInfo('gerencia').write,false);assert.equal(roleInfo('consulta').write,false);assert.equal(roleInfo('calidad').write,true);assert.equal(roleInfo('desconocido').write,false);
console.log('quality-hub-views: OK');
