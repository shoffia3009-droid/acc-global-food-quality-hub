import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolveAqlForLetter} from '../aql-engine.js';
const src=fs.readFileSync(new URL('../assets/nch44-data.js',import.meta.url),'utf8').trim();
const data=JSON.parse(src.replace(/^window\.NCH44_DATA=/,'').replace(/;$/,''));
const letters=['A','B','C','D','E','F','G','H','J','K','L','M','N','P','Q','R','S'];
const vals=['0',...data.aqls.filter(a=>Number(a)<=10)];
let total=0;
for(const type of ['Normal','Rigurosa','Reducida'])for(const letter of letters){if(!data.masters[type]?.[letter])continue;for(const aql of vals){try{const p=resolveAqlForLetter(data,letter,type,aql);assert.ok(Number.isInteger(p.sample)&&p.sample>0);assert.ok(Number.isInteger(p.ac)&&Number.isInteger(p.re)&&p.re===p.ac+1);assert.ok(letters.includes(p.sourceLetter));total++;}catch{}}}
assert.ok(total>500,`Catálogo demasiado pequeño: ${total}`);
console.log(`Catálogo AQL reproducible: ${total} referencias válidas.`);