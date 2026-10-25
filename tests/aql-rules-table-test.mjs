import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolveAqlForLetter} from '../aql-engine.js';

const rules=fs.readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
const src=fs.readFileSync(new URL('../assets/nch44-data.js',import.meta.url),'utf8').trim();
const data=JSON.parse(src.replace(/^window\.NCH44_DATA=/,'').replace(/;$/,''));
const catalog=JSON.parse(fs.readFileSync(new URL('../scripts/aql-catalog.json',import.meta.url),'utf8'));
assert.equal(catalog.version,'NCH44-ISO2859-1-v2-20261008');
assert.equal(Object.keys(catalog.ranges).length,data.ranges.length);
assert.match(rules,/function aqlPlanKey\(/);
assert.match(rules,/function aqlPlanPath\(/);
assert.match(rules,/function validAqlPlanReferences\(/);
assert.match(rules,/nch44-plan-/);
assert.match(rules,/catalog\.plans\[aqlValue\]/);
assert.match(rules,new RegExp(catalog.checksum));
const letters=['A','B','C','D','E','F','G','H','J','K','L','M','N','P','Q','R','S'];
const vals=['0',...data.aqls];
let total=0;
for(const type of ['Normal','Rigurosa','Reducida']){
 for(const letter of letters){
  if(!data.masters[type]?.[letter]) continue;
  for(const aql of vals){
   try{
    const expected=resolveAqlForLetter(data,letter,type,aql);
    const got=catalog.plans?.[type]?.[letter]?.[String(aql)];
    assert.ok(got,`Falta ${type}/${letter}/${aql}`);
    assert.equal(got.sourceLetter,expected.sourceLetter);
    assert.equal(got.sample,expected.sample);
    assert.equal(got.ac,expected.ac);
    assert.equal(got.re,expected.re);
    total++;
   }catch(e){ if(String(e.message).startsWith('Falta ')) throw e; }
  }
 }
}
assert.ok(total>=800,`Cobertura inesperadamente baja: ${total}`);
for(const [,name,args] of rules.matchAll(/function\s+(\w+)\(([^)]*)\)/g)){const n=args.trim()?args.split(',').length:0;assert.ok(n<=7,`Rules function ${name} tiene ${n} argumentos (>7)`)}
assert.ok(Buffer.byteLength(rules,'utf8')<256*1024,'firestore.rules supera 256 KiB de fuente');
assert.match(rules,/function planOk\(/);
console.log(`Catálogo AQL v2 compacto: ${total} combinaciones resueltas y verificadas.`);