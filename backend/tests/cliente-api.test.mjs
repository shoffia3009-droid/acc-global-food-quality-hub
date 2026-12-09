import test from 'node:test';
import assert from 'node:assert/strict';
import {clienteNscEvents,handleClienteApi} from '../cliente-api.mjs';
const ev=[
 {id:'p1',at:'1',kind:'proceso',proceso:'32.540',data:{cliente:'NDS',producto:'Light'}},
 {id:'a1',at:'2',kind:'analisis',proceso:'32540',data:{halves:80}},
 {id:'w1',at:'3',kind:'pesaje',proceso:'32540',data:{peso:10}},
 {id:'a2',at:'4',kind:'analisis',proceso:'32540',data:{halves:70}},
 {id:'x1',at:'5',kind:'anulacion',proceso:'32540',data:{motivo:'m'},reemplaza:'a2'},
 {id:'p2',at:'1',kind:'proceso',proceso:'99',data:{cliente:'Otro'}},
 {id:'a3',at:'2',kind:'analisis',proceso:'99',data:{halves:90}},
 {id:'p3',at:'1',kind:'proceso',proceso:'77',data:{cliente:'nds'}},
 {id:'p4',at:'9',kind:'proceso',proceso:'77',data:{cliente:'Otro'}},
 {id:'p5',at:'1',kind:'proceso',proceso:'55',data:{cliente:'Nueces del Sur SpA'}},
 {id:'p6',at:'1',kind:'proceso',proceso:'66',data:{cliente:'nueces del sur'}},
 {id:'p7',at:'1',kind:'proceso',proceso:'88',data:{cliente:'NDSX'}},
];
test('alias: NDS o Nueces del Sur',()=>{assert.deepEqual(clienteNscEvents(ev,'NDS, Nueces del Sur').map(e=>e.id).sort(),['a1','p1','p5','p6']);});
test('solo procesos del cliente, sin pesajes ni anulados',()=>{
 assert.deepEqual(clienteNscEvents(ev,' nds ').map(e=>e.id).sort(),['a1','p1']);
 assert.deepEqual(clienteNscEvents(ev,''),[]);
});
test('cliente no entra a otras rutas',async()=>{
 let out;const send=(r,s,d)=>{out=[s,d]};
 const pool={query:async()=>({rows:ev.map(e=>({document_id:e.id,data:e}))})};
 assert.equal(await handleClienteApi({req:{method:'GET'},res:{},url:new URL('http://x/api/data/qualityRecords'),pool,user:{role:'cliente',cliente:'NDS'},send}),true);assert.equal(out[0],403);
 await handleClienteApi({req:{method:'GET'},res:{},url:new URL('http://x/api/cliente/nsc'),pool,user:{role:'cliente',cliente:'NDS'},send});assert.equal(out[0],200);assert.equal(out[1].events.length,2);// solo NDS
 assert.equal(await handleClienteApi({req:{method:'GET'},res:{},url:new URL('http://x/api/cliente/nsc'),pool,user:{role:'calidad'},send}),false);
});
