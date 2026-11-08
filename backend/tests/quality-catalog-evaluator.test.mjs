import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateReceptionFromCatalog} from '../quality-catalog-evaluator.mjs';
const evaluatedAt='2026-11-08T12:00:00.000Z';
const reception={lot:'2710',productCode:'NCC-001',measurements:[{code:'defecto',value:20,unit:'%'}]};
const entry={id:'ft-1',productCode:'NCC-001',approvalStatus:'approved',approvedBy:'calidad@example.test',approvedAt:'2026-10-01',effectiveFrom:'2026-10-01',document:'FT NCC',version:'3',requirements:[{code:'defecto',unit:'%',max:15,clause:'4.2'}]};
const evaluate=(r=reception,c=[entry])=>evaluateReceptionFromCatalog({reception:r,catalog:c,evaluatedAt});
test('selecciona la ficha aprobada para SKU y detecta desviación con cláusula',()=>{
 const result=evaluate();
 assert.equal(result.catalogStatus,'FICHA_SELECCIONADA');
 assert.equal(result.results[0].status,'FUERA_DE_LIMITE');
 assert.equal(result.results[0].source.clause,'4.2');
 assert.equal(result.automaticBlock,false);
});
test('ignora límites o aprobaciones inyectados en la medición',()=>{
 const result=evaluate({...reception,measurements:[{...reception.measurements[0],max:1000,approved:true,source:{document:'falso'}}]});
 assert.equal(result.results[0].status,'FUERA_DE_LIMITE');
});
test('SKU distinto nunca hereda requisitos de otro producto',()=>{
 const result=evaluate({...reception,productCode:'OTRO'});
 assert.equal(result.catalogStatus,'SIN_FICHA_APROBADA_VIGENTE');
 assert.equal(result.summary.cumple,0);
});
test('dos fichas activas son conflicto que exige revisión humana',()=>{
 const result=evaluate(reception,[entry,{...entry,id:'ft-2',version:'4'}]);
 assert.equal(result.catalogStatus,'ESPECIFICACIONES_ACTIVAS_AMBIGUAS');
 assert.equal(result.results.length,0);
});
test('ficha no aprobada o sin responsable no permite evaluación',()=>{
 assert.equal(evaluate(reception,[{...entry,approvalStatus:'draft'}]).catalogStatus,'SIN_FICHA_APROBADA_VIGENTE');
 assert.equal(evaluate(reception,[{...entry,approvedBy:''}]).catalogStatus,'SIN_FICHA_APROBADA_VIGENTE');
});
test('ficha futura o vencida no se selecciona',()=>{
 assert.equal(evaluate(reception,[{...entry,effectiveFrom:'2027-01-01'}]).catalogStatus,'SIN_FICHA_APROBADA_VIGENTE');
 assert.equal(evaluate(reception,[{...entry,expiresAt:'2026-11-01'}]).catalogStatus,'SIN_FICHA_APROBADA_VIGENTE');
});
test('rechaza recepción sin identificación de producto',()=>{
 assert.throws(()=>evaluate({...reception,productCode:''}),/productCode/);
});

test('ficha aprobada después de vencer no puede evaluar retroactivamente',()=>{
 const result=evaluate(reception,[{...entry,approvedAt:'2026-11-07',expiresAt:'2026-11-01'}]);
 assert.equal(result.catalogStatus,'SIN_FICHA_APROBADA_VIGENTE');
 assert.equal(result.automaticRelease,false);
});
test('aprobación posterior al inicio de vigencia es válida si aún no vence',()=>{
 const result=evaluate(reception,[{...entry,effectiveFrom:'2026-10-01',approvedAt:'2026-10-15'}]);
 assert.equal(result.catalogStatus,'FICHA_SELECCIONADA');
 assert.equal(result.results[0].status,'FUERA_DE_LIMITE');
});

test('rechaza fechas imposibles o ambiguas en aprobaciones y vigencia',()=>{
 for (const invalid of ['2026-02-30','2026-11-08 12:00:00','2026-13-01','2026-11-08T25:00:00Z']) {
  assert.equal(evaluate(reception,[{...entry,approvedAt:invalid}]).catalogStatus,'SIN_FICHA_APROBADA_VIGENTE');
  assert.equal(evaluate(reception,[{...entry,effectiveFrom:invalid}]).catalogStatus,'SIN_FICHA_APROBADA_VIGENTE');
 }
});
test('rechaza fecha de evaluación imposible y acepta instante ISO válido',()=>{
 assert.throws(()=>evaluateReceptionFromCatalog({reception,catalog:[entry],evaluatedAt:'2026-02-30'}),/Invalid evaluation date/);
 const result=evaluateReceptionFromCatalog({reception,catalog:[entry],evaluatedAt:'2026-11-08T12:00:00-03:00'});
 assert.equal(result.catalogStatus,'FICHA_SELECCIONADA');
});

test('ficha con requisito nulo o primitivo exige revisión y no interrumpe la evaluación',()=>{
 for (const malformed of [null, undefined, 'defecto', 42]) {
  const result=evaluate(reception,[{...entry,requirements:[malformed]}]);
  assert.equal(result.catalogStatus,'SIN_FICHA_APROBADA_VIGENTE');
  assert.equal(result.decision,'EVALUACION_HUMANA_REQUERIDA');
  assert.equal(result.automaticRelease,false);
  assert.equal(result.results.length,0);
 }
});
