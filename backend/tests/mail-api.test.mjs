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
// 10-11-2026: el original del correo se guarda en Neon por bloques (sin Drive).
import {createHash,randomUUID} from 'node:crypto';
const memFiles=()=>{const s=mem(),files=new Map();return Object.assign(s,{files,
 async fileGet(id){return files.get(id)||null},
 async fileInit({parentId,filename,contentType,size,sha256,chunkCount}){if(!s.m.get('mailInbox/'+parentId))throw Object.assign(new Error('FK'),{status:409});const ex=[...files.values()].find(f=>f.parent_id===parentId&&f.sha256===sha256);if(ex)return ex;const f={id:randomUUID(),parent_collection:'mailInbox',parent_id:parentId,owner_uid:'mail-bridge',filename,content_type:contentType,byte_length:size,sha256,chunk_count:chunkCount,status:'pending',parts:[]};files.set(f.id,f);return f},
 async filePart(f,i,b){f.parts[i]=b;return createHash('sha256').update(b).digest('hex')},
 async fileComplete(f){const all=Buffer.concat(f.parts);if(createHash('sha256').update(all).digest('hex')!==f.sha256)throw Object.assign(new Error('huella'),{status:409});f.status='complete';return f.id}})};
test('original en Neon: init, bloques verificados, completo e idempotente',async()=>{const store=memFiles();const bytes=Buffer.alloc(300000,7),sha=createHash('sha256').update(bytes).digest('hex');
 await mailOperation(store,{op:'create',collection:'mailInbox',id:'sha_'+sha,data:{kind:'factura'}});
 const init=await mailOperation(store,{op:'fileInit',collection:'mailInbox',id:'sha_'+sha,filename:'F.pdf',contentType:'application/pdf',size:bytes.length,sha256:sha});assert.equal(init.chunkSize,262144);
 await assert.rejects(mailOperation(store,{op:'filePart',fileId:init.fileId,index:0,base64:bytes.subarray(0,1000).toString('base64')}),/Tamaño/);
 await mailOperation(store,{op:'filePart',fileId:init.fileId,index:0,base64:bytes.subarray(0,262144).toString('base64')});
 await mailOperation(store,{op:'filePart',fileId:init.fileId,index:1,base64:bytes.subarray(262144).toString('base64')});
 const done=await mailOperation(store,{op:'fileComplete',fileId:init.fileId});assert.equal(done.storageRef,'neon:'+init.fileId);
 const again=await mailOperation(store,{op:'fileInit',collection:'mailInbox',id:'sha_'+sha,filename:'F.pdf',contentType:'application/pdf',size:bytes.length,sha256:sha});assert.equal(again.storageRef,done.storageRef);
 assert.equal(cleanData({storageRef:done.storageRef}).storageRef,done.storageRef);assert.throws(()=>cleanData({storageRef:'https://x'}),/Referencia/)});
test('original en Neon: solo mailInbox, tipos y tamaños acotados, archivos ajenos rechazados',async()=>{const store=memFiles();const base={op:'fileInit',id:'sha_abcdef',filename:'F.pdf',contentType:'application/pdf',size:10,sha256:'a'.repeat(64)};
 await assert.rejects(mailOperation(store,{...base,collection:'mailProcessing'}),/no permitida/);
 await assert.rejects(mailOperation(store,{...base,collection:'mailInbox',contentType:'text/html'}),/inválidos/);
 await assert.rejects(mailOperation(store,{...base,collection:'mailInbox',size:30000000}),/inválidos/);
 await assert.rejects(mailOperation(store,{op:'filePart',fileId:'no-uuid',index:0,base64:''}),/inválido/);
 store.files.set('11111111-1111-1111-1111-111111111111',{id:'11111111-1111-1111-1111-111111111111',owner_uid:'usuario',parent_collection:'qualityRecords',chunk_count:1,byte_length:1});
 await assert.rejects(mailOperation(store,{op:'fileComplete',fileId:'11111111-1111-1111-1111-111111111111'}),/no encontrado/)});
