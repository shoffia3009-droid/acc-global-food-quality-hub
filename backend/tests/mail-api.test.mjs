// Puerta del servidor para el puente de correo: clave, colecciones y campos acotados.
import test from 'node:test';import assert from 'node:assert/strict';
import {handleMailApi,mailOperation,cleanData,secretOk} from '../mail-api.mjs';
const SECRET='x'.repeat(40);
const mem=()=>{const m=new Map();return {m,async get(c,i){return m.get(c+'/'+i)||null},async put(c,i,d,v){m.set(c+'/'+i,{data:d,version:v})},async query(c,f,cmp,val,l){return [...m.entries()].filter(([k,r])=>k.startsWith(c+'/')&&(cmp==='eq'?r.data[f]===val:r.data[f]<val)).slice(0,l).map(([k,r])=>({id:k.slice(c.length+1),data:r.data}))}}};
const call=async({secret=SECRET,input,env={MAIL_BRIDGE_SECRET:SECRET},store=mem(),path='/api/mail/bridge'})=>{let out;await handleMailApi({req:{method:'POST',headers:{'x-acsa-mail-secret':secret}},res:{},url:new URL('http://x'+path),body:async()=>input,send:(r,s,b)=>{out={status:s,body:b}},env,store});return {...out,store}};
test('sin clave configurada o clave errónea → 401',async()=>{assert.equal((await call({env:{},input:{}})).status,401);assert.equal((await call({secret:'otra',input:{}})).status,401);assert.equal(secretOk('a','short'),false)});
test('crea una OV, no duplica y la lee',async()=>{const store=mem();const doc={kind:'ov',filename:'OV 123.pdf',text:'OV 123',receivedAt:'2026-11-09T10:00:00Z',driveUrl:'https://drive.google.com/file/d/1'};
 assert.equal((await mailOperation(store,{op:'create',collection:'mailInbox',id:'sha_abc123',data:doc})).result,'creado');
 assert.equal((await mailOperation(store,{op:'create',collection:'mailInbox',id:'sha_abc123',data:doc})).result,'existe');
 assert.equal((await mailOperation(store,{op:'get',collection:'mailInbox',id:'sha_abc123'})).document.filename,'OV 123.pdf')});
test('solo colecciones del puente',async()=>{for(const c of ['qualityRecords','usuariosAutorizados','qualityAudit'])await assert.rejects(mailOperation(mem(),{op:'set',collection:c,id:'abcdef',data:{}}),/no permitida/);
 await assert.rejects(mailOperation(mem(),{op:'set',collection:'systemStatus',id:'otro',data:{}}),/inválido/)});
test('campos acotados: sin objetos, enlaces solo de Google Drive, tipo válido',()=>{assert.throws(()=>cleanData({a:{b:1}}),/no permitido/);assert.throws(()=>cleanData({driveUrl:'https://malo.com/x'}),/Drive/);assert.throws(()=>cleanData({kind:'otra'}),/inválido/);assert.equal(cleanData({text:'x'.repeat(30000)}).text.length,20000)});
test('consulta para depuración y reparación',async()=>{const store=mem();await mailOperation(store,{op:'set',collection:'mailProcessing',id:'msg_0001',data:{sha256:'s1',messageId:'m1'}});const r=await mailOperation(store,{op:'query',collection:'mailProcessing',where:{field:'sha256',cmp:'eq',value:'s1'},limit:20});assert.equal(r.documents[0].data.messageId,'m1')});
test('no maneja otras rutas',async()=>{let handled=await handleMailApi({req:{method:'POST',headers:{}},res:{},url:new URL('http://x/api/data/x'),body:async()=>({}),send:()=>{}});assert.equal(handled,false)});
