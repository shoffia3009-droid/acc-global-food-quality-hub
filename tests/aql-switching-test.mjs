import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolveAql,recommendInspectionSwitch as r} from '../aql-engine.js';
const src=fs.readFileSync(new URL('../assets/nch44-data.js',import.meta.url),'utf8').trim();
const data=JSON.parse(src.replace(/^window\.NCH44_DATA=/,'').replace(/;$/,''));
// Muestra de 20 (letra F): lote 91–150 nivel II, contra ISO 2859-1 Tabla 2-A (normal).
const F=(aql)=>{const p=resolveAql(data,120,'II','Normal',aql);return [p.letter,p.sample,p.ac,p.re]};
assert.deepEqual(F('0.65'),['F',20,0,1]);
assert.deepEqual(F('1.0'),['F',13,0,1]);   // flecha ↑ → E
assert.deepEqual(F('1.5'),['F',32,1,2]);   // flecha ↓ → G
assert.deepEqual(F('2.5'),['F',20,1,2]);
assert.deepEqual(F('4.0'),['F',20,2,3]);
assert.deepEqual(F('6.5'),['F',20,3,4]);
assert.deepEqual(F('10'),['F',20,5,6]);
assert.equal(resolveAql(data,91,'II','Normal','2.5').sample,20);
assert.equal(resolveAql(data,150,'II','Normal','2.5').sample,20);
assert.equal(resolveAql(data,151,'II','Normal','2.5').sample,32);
assert.equal(resolveAql(data,90,'II','Normal','2.5').letter,'E');
assert.equal(resolveAql(data,15,'II','Normal','2.5').fullInspection,false);
const tiny=resolveAql(data,10,'II','Normal','0.65');assert.equal(tiny.sample<=10,true);
assert.throws(()=>resolveAql(data,1,'II','Normal','2.5'));
assert.throws(()=>resolveAql(data,120,'II','Normal','3.0'));
// Reglas de cambio
const L=(type,...o)=>o.map(x=>({type,overall:x==='A'?'ACEPTAR':'RECHAZAR'}));
assert.equal(r([]).recommended,'Normal');
assert.equal(r(L('Normal','A','R','A','A','R')).recommended,'Rigurosa');
assert.equal(r(L('Normal','R','A','A','A','A','R')).recommended,'Normal'); // 2 rechazos separados por más de 5 lotes
assert.equal(r([...L('Normal','R','R'),...L('Rigurosa','A','A','A','A','A')]).recommended,'Normal');
assert.equal(r(L('Rigurosa','A','A','A','A')).recommended,'Rigurosa');
assert.equal(r(L('Rigurosa','R','A','R','R','A','R','R')).recommended,'Suspender');
assert.equal(r(L('Reducida','A','A','R')).recommended,'Normal');
assert.equal(r(L('Reducida','A','A')).recommended,'Reducida');
console.log('AQL muestra 20 (letra F) contra ISO 2859-1 Tabla 2-A y reglas de cambio: OK.');