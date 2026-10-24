import assert from 'node:assert/strict';
import {formatPoolShare,shareToWhatsApp} from '../piscinas.js';
const t=formatPoolShare({pool:'12',day:'2026-10-14',loads:[{productor:'Agrícola Sur',lote:'L-45',kilos:'8000'}],control:{data:{fecha:'2026-10-14',hora:'09:10',estadoFruta:'Mantención sulfitado',so2:'3400',ph:'3.4',observaciones:'Sin novedad'}},review:{data:{condicion:'Normal'}},attention:[{text:'Revisar SO₂ de mantención'}],photos:2});
for(const s of ['*Piscina 12*','Lote L-45','SO₂ (ppm): 3400','pH: 3.4','Revisión diaria: Normal','⚠ Revisar SO₂','📷 2 foto(s)'])assert.ok(t.includes(s),s);
assert.ok(formatPoolShare({pool:'3',day:'2026-10-14'}).includes('Sin carga activa'));
// computador: abre wa.me con texto
let opened='';assert.equal(await shareToWhatsApp('hola',[],{userAgent:'Windows'},u=>opened=u),'link');assert.equal(opened,'https://wa.me/?text=hola');
// computador con fotos: avisa que van solo textos
const blob=new Blob(['x'],{type:'image/jpeg'});
assert.equal(await shareToWhatsApp('hola',[blob],{userAgent:'Windows'},()=>{}),'link-sin-fotos');
// celular con soporte de archivos: comparte texto + fotos
let shared=null;const nav={userAgent:'Android',canShare:()=>true,share:async d=>{shared=d}};
assert.equal(await shareToWhatsApp('hola',[blob,blob],nav,()=>{throw Error('no debe abrir')}),'files');assert.equal(shared.files.length,2);
// usuario cancela: no abre nada
assert.equal(await shareToWhatsApp('hola',[blob],{userAgent:'Android',canShare:()=>true,share:async()=>{const e=new Error();e.name='AbortError';throw e}},()=>{throw Error('no')}),'cancel');
console.log('Piscinas WhatsApp: texto, fotos en celular, enlace en computador y cancelación verificados.');