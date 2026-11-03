import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../../app.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('function qhDate(value)'),source.indexOf('function monthsFromToday'));
function dashboard(records,period='week',date='2026-11-03'){
 const nodes=new Map();
 const context={records,qhPeriod:period,today:()=>date,requirements:[],lifeReports:[],lifeLevantamientos:[],generatedDocs:[],aqlInspections:[],ovCache:[],qualityEvidence:[],allLifeRows:()=>[],esc:String,go:()=>{},$:key=>{if(!nodes.has(key))nodes.set(key,{innerHTML:'',textContent:'',setAttribute(){},querySelectorAll:()=>[]});return nodes.get(key);}};
 const api=runInNewContext(code+';({renderKpis,qhDate,qhPeriodRange,qhInPeriod,qhDispatchSeries})',context);
 api.renderKpis();return {nodes,api};
}
test('known records with no completed dispatch show zero, not missing data',()=>{
 const {nodes}=dashboard([{type:'recepcion',fecha:'2026-11-03',estado:'Pendiente'}]);
 assert.match(nodes.get('#kpis').innerHTML,/<b>0<\/b><span>Despachos confirmados/);
 assert.match(nodes.get('#kpis').innerHTML,/<b>1<\/b><span>Recepciones/);
});
test('pending and blocked summaries respect the selected period',()=>{
 const {nodes}=dashboard([{type:'recepcion',fecha:'2026-11-03',estado:'Pendiente'},{type:'recepcion',fecha:'2026-09-01',estado:'Pendiente'},{type:'recepcion',fecha:'2026-09-01',estado:'Bloqueado'}]);
 assert.match(nodes.get('#qhSummary').innerHTML,/Pendientes de cierre<\/span><b>1<\/b>/);
 assert.match(nodes.get('#qhSummary').innerHTML,/Lotes bloqueados<\/span><b>0<\/b>/);
});
test('dispatch KPIs and graph use the actual dispatch date and exclude annulled records',()=>{
 const {nodes}=dashboard([{type:'despacho',fecha:'2026-09-01',fechaFinal:'2026-11-03',estado:'Despachado',cliente:'ACSA'},{type:'recepcion',fecha:'2026-11-03',estado:'Anulado'}]);
 assert.match(nodes.get('#kpis').innerHTML,/<b>1<\/b><span>Despachos confirmados/);
 assert.match(nodes.get('#qhDispatchChart').innerHTML,/1 despacho/);
 assert.match(nodes.get('#kpis').innerHTML,/<b>0<\/b><span>Recepciones/);
});
test('invalid calendar dates never enter dashboard periods',()=>{
 const {api}=dashboard([]);assert.equal(api.qhDate('2026-02-30'),null);
 assert.equal(api.qhDate('2026-13-01'),null);assert.ok(api.qhDate('2024-02-29'));
});
test('period controls change the date range',()=>{
 assert.equal(dashboard([],'week').api.qhPeriodRange().startKey,'2026-11-02');
 assert.equal(dashboard([],'month').api.qhPeriodRange().startKey,'2026-11-01');
 assert.equal(dashboard([],'quarter').api.qhPeriodRange().startKey,'2026-10-01');
 assert.equal(dashboard([],'year').api.qhPeriodRange().startKey,'2026-01-01');
});
