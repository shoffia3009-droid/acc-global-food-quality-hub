import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../../app.js',import.meta.url),'utf8');
const definition=source.match(/function recordDateIso\(r\)\{[^\n]+\}/)?.[0];
assert.ok(definition,'Record history date function must be available');
const recordDateIso=runInNewContext(definition+';recordDateIso');
test('dispatch history uses the entered dispatch date over a stale draft date',()=>{
 assert.equal(recordDateIso({type:'despacho',fecha:'2026-09-02',fechaFinal:'2026-11-03'}),'2026-11-03');
});
test('older dispatch records fall back to their original date',()=>{
 assert.equal(recordDateIso({type:'despacho',fecha:'2026-09-02'}),'2026-09-02');
 assert.equal(recordDateIso({type:'despacho',createdAt:'2026-11-03T12:13:29.063Z'}),'2026-11-03');
});
test('receptions and process records keep their own inspection dates',()=>{
 assert.equal(recordDateIso({type:'recepcion',fecha:'2026-10-30',fechaFinal:'2026-11-03'}),'2026-10-30');
 assert.equal(recordDateIso({type:'retail',fechaProceso:'2026-10-31'}),'2026-10-31');
 assert.equal(recordDateIso({}),'');
});
