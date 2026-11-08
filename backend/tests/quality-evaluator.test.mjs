import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateReception} from '../quality-evaluator.mjs';
const requirement={code:'defecto',unit:'%',max:15,approved:true,source:{document:'FT aprobada',version:'3',clause:'4.2'}};
const base={lot:'2710',evaluatedAt:'2026-11-07T12:00:00.000Z'};
test('detecta exceso, cita fuente y nunca bloquea automáticamente',()=>{
 const r=evaluateReception({...base,measurements:[{code:'defecto',value:20,unit:'%'}],requirements:[requirement]});
 assert.equal(r.results[0].status,'FUERA_DE_LIMITE');
 assert.equal(r.results[0].deviation,5);
 assert.equal(r.results[0].source.clause,'4.2');
 assert.equal(r.automaticBlock,false);
 assert.equal(r.automaticRelease,false);
});
test('cumple cuando el resultado es igual al límite',()=>{
 const r=evaluateReception({...base,measurements:[{code:'defecto',value:15,unit:'%'}],requirements:[requirement]});
 assert.equal(r.results[0].status,'CUMPLE');
});
test('no aprueba especificaciones sin vigencia o fuente',()=>{
 const r=evaluateReception({...base,measurements:[{code:'defecto',value:10,unit:'%'}],requirements:[{...requirement,approved:false}]});
 assert.equal(r.results[0].status,'SIN_ESPECIFICACION_APROBADA');
});
test('no compara unidades incompatibles ni inventa conversiones',()=>{
 const r=evaluateReception({...base,measurements:[{code:'defecto',value:10,unit:'ppm'}],requirements:[requirement]});
 assert.equal(r.results[0].status,'NO_COMPARABLE');
});
test('detecta mediciones sin requisitos y requisitos sin mediciones',()=>{
 const r=evaluateReception({...base,measurements:[{code:'otro',value:4,unit:'%'}],requirements:[requirement]});
 assert.equal(r.summary.pendiente,2);
});
test('rechaza mediciones duplicadas',()=>{
 assert.throws(()=>evaluateReception({...base,measurements:[{code:'x',value:1,unit:'%'},{code:'x',value:2,unit:'%'}],requirements:[]}),/Duplicate/);
});
test('rechaza límites invertidos sin aprobar resultado',()=>{
 const r=evaluateReception({...base,measurements:[{code:'defecto',value:10,unit:'%'}],requirements:[{...requirement,min:20,max:10}]});
 assert.equal(r.results[0].status,'NO_COMPARABLE');
});
test('requiere lote válido',()=>assert.throws(()=>evaluateReception({measurements:[],requirements:[]}),/lot/));

test('sin requisitos ni mediciones no emite conformidad falsa',()=>{
 const r=evaluateReception({...base,measurements:[],requirements:[]});
 assert.equal(r.summary.cumple,0);
 assert.equal(r.summary.pendiente,1);
});
test('vigencia con fecha inválida nunca se considera aprobada',()=>{
 const r=evaluateReception({...base,measurements:[{code:'defecto',value:10,unit:'%'}],requirements:[{...requirement,expiresAt:'fecha-incorrecta'}]});
 assert.equal(r.results[0].status,'SIN_ESPECIFICACION_APROBADA');
});
test('límite no numérico nunca se considera válido',()=>{
 const r=evaluateReception({...base,measurements:[{code:'defecto',value:10,unit:'%'}],requirements:[{...requirement,max:'15'}]});
 assert.equal(r.results[0].status,'NO_COMPARABLE');
});
test('sin unidad en el requisito no se puede comparar',()=>{
 const r=evaluateReception({...base,measurements:[{code:'defecto',value:10,unit:'%'}],requirements:[{...requirement,unit:''}]});
 assert.equal(r.results[0].status,'NO_COMPARABLE');
});

test('identificadores con espacios y mayúsculas comparan contra el mismo parámetro',()=>{
 const r=evaluateReception({...base,measurements:[{code:' DEFECTO ',value:16,unit:'%'}],requirements:[requirement]});
 assert.equal(r.summary.fueraDeLimite,1);
 assert.equal(r.summary.pendiente,0);
});
test('rechaza códigos duplicados aunque varíen mayúsculas o espacios',()=>{
 assert.throws(()=>evaluateReception({...base,measurements:[{code:'Defecto',value:1,unit:'%'},{code:' defecto ',value:2,unit:'%'}],requirements:[]}),/Duplicate/);
});
test('vigencia contradictoria no se considera aprobada',()=>{
 const r=evaluateReception({...base,measurements:[{code:'defecto',value:10,unit:'%'}],requirements:[{...requirement,effectiveFrom:'2026-11-01',expiresAt:'2026-10-01'}]});
 assert.equal(r.results[0].status,'SIN_ESPECIFICACION_APROBADA');
});
