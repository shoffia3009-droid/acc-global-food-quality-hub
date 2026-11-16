// 16-11-2026 · Correo del día: texto con los lotes reales y resumen solo con datos existentes.
import assert from 'node:assert/strict';
import {_test} from '../daily-mail.js';
const rows=[{lote:'2733',fecha:'2026-11-13',productor:'SAN FRANCISCO',variedad:'CHANDLER',rendimiento:48.2,humedadFinal:4.1,presentacion:{mariposas:62.5},color:{extraLight:30,light:25},defectos:3.2},{lote:'2734',fecha:'2026-11-13',productor:'',variedad:''}];
const t=_test.bodyText('rg-cl-001',rows,{summary:true,note:''});
assert.match(t,/Adjunto análisis de calidad recepción NCC\./);assert.match(t,/Lotes: 2733-2734/);
assert.match(t,/Lote 2733 — Productor: SAN FRANCISCO · Variedad: CHANDLER · Rendimiento: 48,2 %/);
assert.match(t,/Extra Light \+ Light: 55,0 %/);assert.match(t,/• Lote 2734\n/,'sin datos inventados');assert.match(t,/Atte$/);
const a=_test.bodyText('rg-cl-063',[{lote:'2732M',productor:'Los Manantiales',humedad:6.1,total:15.9,condicion:'A'}],{summary:false,note:'Retenido por humedad.'});
assert.match(a,/recepción de almendras\.\n\nLos Manantiales\nLote: 2732M\n\nRetenido por humedad\./);assert.doesNotMatch(a,/Resumen/);
assert.deepEqual(_test.list('a@x.cl; b@x.cl, malo'),['a@x.cl','b@x.cl']);
console.log('Correo del día: OK');
