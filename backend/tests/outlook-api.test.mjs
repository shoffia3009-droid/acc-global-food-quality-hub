// Conexión directa con Outlook (Microsoft 365): servicios de Microsoft simulados, almacenamiento en memoria
// con las MISMAS reglas del puente (mailOperation real: colecciones, campos y archivos verificados).
import test from 'node:test';import assert from 'node:assert/strict';import {createHash,randomUUID} from 'node:crypto';
import {handleOutlookApi,syncOutlook,outlookConfig,signState,verifyState,seal,unseal,hintKind,hintNumber,authorizeUrl} from '../outlook-api.mjs';
const ENV={MS_CLIENT_ID:'cid',MS_CLIENT_SECRET:'secreto-de-prueba-de-la-app-microsoft',MS_TENANT_ID:'tenant-acc',CRON_SECRET:'c'.repeat(40)};
const cfg=outlookConfig(ENV);
// Reloj fijo: los correos de prueba son de noviembre 2026 y la revisión mira 30 días atrás (sin esto la prueba vence sola).
const RELOJ=()=>Date.parse('2026-11-10T12:00:00Z');
function memStore(){const m=new Map(),files=new Map();return {m,files,
 async get(c,i){return m.get(c+'/'+i)||null},async put(c,i,d,v){m.set(c+'/'+i,{data:d,version:v})},
 async query(c,f,cmp,val,l){return [...m.entries()].filter(([k,r])=>k.startsWith(c+'/')&&(cmp==='eq'?r.data[f]===val:r.data[f]<val)).slice(0,l).map(([k,r])=>({id:k.slice(c.length+1),data:r.data}))},
 async fileGet(id){return files.get(id)||null},
 async fileInit({parentId,filename,contentType,size,sha256,chunkCount}){if(!m.get('mailInbox/'+parentId))throw Object.assign(new Error('FK'),{status:409});const ex=[...files.values()].find(f=>f.parent_id===parentId&&f.sha256===sha256);if(ex)return ex;const f={id:randomUUID(),parent_collection:'mailInbox',parent_id:parentId,owner_uid:'mail-bridge',filename,content_type:contentType,byte_length:size,sha256,chunk_count:chunkCount,status:'pending',parts:[]};files.set(f.id,f);return f},
 async filePart(f,i,b){f.parts[i]=b;return createHash('sha256').update(b).digest('hex')},
 async fileComplete(f){const all=Buffer.concat(f.parts);if(createHash('sha256').update(all).digest('hex')!==f.sha256)throw Object.assign(new Error('huella'),{status:409});f.status='complete';f.bytes=all;return f.id}}}
// Microsoft simulado: buzón con mensajes y adjuntos; registra cada llamada.
function microsoft({messages=[],tokenOk=true,rotate=true}={}){const calls=[];let n=0;
 const json=(status,body)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json'}});
 const fetchImpl=async(url,opt={})=>{url=String(url);calls.push(url);
  if(url.includes('/oauth2/v2.0/token')){const p=new URLSearchParams(opt.body);if(!tokenOk)return json(400,{error:'invalid_grant',error_description:'AADSTS70000: expirado'});
   assert.equal(p.get('client_secret'),ENV.MS_CLIENT_SECRET);return json(200,{access_token:'AT'+(++n),refresh_token:rotate?'RT'+n:undefined})}
  assert.match(opt.headers?.authorization||'',/^Bearer AT\d+$/);
  if(url.includes('/me?'))return json(200,{mail:'CParraguez@acc-globalfood.com',displayName:'Cristina Parraguez'});
  const att=/\/me\/messages\/([^/]+)\/attachments/.exec(url);if(att){const msg=messages.find(x=>x.id===decodeURIComponent(att[1]));return json(200,{value:msg.atts})}
  if(url.includes('/me/messages?')){const since=decodeURIComponent(url).match(/receivedDateTime ge (\S+)/)[1];return json(200,{value:messages.filter(x=>x.receivedDateTime>=since).sort((a,b)=>a.receivedDateTime.localeCompare(b.receivedDateTime)).map(({atts,...x})=>x)})}
  return json(404,{error:{message:'no'}});};
 return {fetchImpl,calls};}
const pdf=t=>({'@odata.type':'#microsoft.graph.fileAttachment',name:t.name,isInline:false,contentBytes:Buffer.from('%PDF-1.4 '+t.text).toString('base64')});
const msg=(id,from,subject,when,atts)=>({id,subject,from:{emailAddress:{address:from}},receivedDateTime:when,atts});
async function connected(store,ms){await store.put('mailProcessing','outlook_connection',{token:seal(cfg,'RT0'),account:'cparraguez@acc-globalfood.com',cursor:''},1);return ms}

test('state firmado: válido, adulterado o vencido',()=>{const s=signState(cfg,{uid:'u1',email:'a@b.c'},1000);assert.equal(verifyState(cfg,s,2000).uid,'u1');
 for(const k of [s.length-1,s.length-5,s.indexOf('.')-2]){const t=s.slice(0,k)+(s[k]==='A'?'Q':'A')+s.slice(k+1);assert.equal(verifyState(cfg,t,2000),null,'adulterado en la posición '+k)}assert.equal(verifyState(cfg,s,1000+601000),null);assert.equal(verifyState(outlookConfig({...ENV,MS_CLIENT_SECRET:'otro-secreto-xxxxxxxxxxxxxxxxxxxxx'}),s,2000),null)});
test('token cifrado: no se guarda en claro y solo el servidor lo abre',()=>{const blob=seal(cfg,'refresh-token-real');assert.doesNotMatch(blob,/refresh-token-real/);assert.equal(unseal(cfg,blob),'refresh-token-real');
 assert.throws(()=>unseal(outlookConfig({...ENV,MS_CLIENT_SECRET:'otra-clave-distinta-yyyyyyyyyyyyy'}),blob))});
test('enlace de autorización: solo lectura, cuenta del tenant, vuelta al servidor',()=>{const u=new URL(authorizeUrl(cfg,'st'));assert.equal(u.hostname,'login.microsoftonline.com');assert.match(u.pathname,/tenant-acc/);
 assert.equal(u.searchParams.get('scope'),'offline_access User.Read Mail.Read');assert.doesNotMatch(u.searchParams.get('scope'),/Send|ReadWrite/);assert.equal(u.searchParams.get('redirect_uri'),'https://acsa-quality-hub-backend.vercel.app/api/outlook/callback')});
test('clasificación preliminar por asunto/archivo',()=>{assert.equal(hintKind('DESPACHOS 10/11','SM-3657.pdf'),'ov');assert.equal(hintKind('Envío','Factura 445566.pdf'),'factura');assert.equal(hintKind('Hola','doc.pdf'),'revisar');
 assert.equal(hintNumber('ov','DESPACHOS','SM-3657.pdf'),'SM-3657');assert.equal(hintNumber('factura','','Factura N° 445566.pdf'),'445566')});

test('sincroniza: solo remitentes autorizados, solo PDF/Excel, original en Neon con huella, sin duplicar',async()=>{const store=memStore();
 const ms=await connected(store,microsoft({messages:[
  msg('A1','mfarias@acc-globalfood.com','DESPACHOS 10/11','2026-11-09T15:42:01Z',[pdf({name:'SM-3657.pdf',text:'Nota de venta SM-3657'}),pdf({name:'SM-3658.pdf',text:'Nota de venta SM-3658'}),{'@odata.type':'#microsoft.graph.fileAttachment',name:'logo.png',isInline:true,contentBytes:'AA=='}]),
  msg('B1','ventas@chilefood.com','Factura 99','2026-11-09T16:00:00Z',[pdf({name:'Factura 99.pdf',text:'FACTURA 99'})]),
  msg('C1','calvarado@acc-globalfood.com','RE: oc - F1864 GIBBS','2026-11-09T17:00:00Z',[pdf({name:'Factura 445566.pdf',text:'FACTURA ELECTRONICA 445566'})])]}));
 const r=await syncOutlook({cfg,store,fetchImpl:ms.fetchImpl,now:RELOJ});
 assert.equal(r.status,'ok');assert.equal(r.guardados,3);assert.equal(r.revisados,2,'el remitente externo no se revisa');
 const inbox=[...store.m.entries()].filter(([k])=>k.startsWith('mailInbox/')).map(([,v])=>v.data);
 assert.equal(inbox.length,3);assert.ok(inbox.every(d=>/^neon:/.test(d.storageRef)&&d.source==='Outlook'&&d.senderVerification==='m365-interno'));
 assert.ok(!ms.calls.some(c=>c.includes('/B1/attachments')),'no abre adjuntos de remitentes no autorizados');
 const ov=inbox.find(d=>d.filename==='SM-3657.pdf');assert.equal(ov.kind,'ov');assert.equal(ov.number,'SM-3657');assert.equal(ov.numberStatus,'por_confirmar');
 const f=[...store.files.values()].find(x=>x.filename==='SM-3657.pdf');assert.equal(f.bytes.toString(),'%PDF-1.4 Nota de venta SM-3657');
 assert.equal((await store.get('systemStatus','mailBridge')).data.source,'Outlook');
 // Token rotado y guardado cifrado; cursor avanzado: la segunda revisión no duplica.
 const conn=(await store.get('mailProcessing','outlook_connection')).data;assert.equal(unseal(cfg,conn.token),'RT1');assert.equal(conn.cursor,'2026-11-09T17:00:00Z');
 const r2=await syncOutlook({cfg,store,fetchImpl:ms.fetchImpl,now:RELOJ});assert.equal(r2.guardados,0);assert.equal(inbox.length,[...store.m.keys()].filter(k=>k.startsWith('mailInbox/')).length);assert.equal(store.files.size,3)});
test('PDF grande (varios bloques) se reconstruye idéntico',async()=>{const store=memStore();const big='x'.repeat(700000);
 const ms=await connected(store,microsoft({messages:[msg('G1','mdiaz@acc-globalfood.com','Factura 1','2026-11-09T10:00:00Z',[pdf({name:'Factura 1.pdf',text:big})])]}));
 await syncOutlook({cfg,store,fetchImpl:ms.fetchImpl,now:RELOJ});const f=[...store.files.values()][0];assert.equal(f.parts.length,3);assert.equal(f.bytes.length,Buffer.from('%PDF-1.4 '+big).length)});
test('permiso vencido en Microsoft: estado de error claro y pide reconectar',async()=>{const store=memStore();const ms=await connected(store,microsoft({tokenOk:false}));
 await assert.rejects(syncOutlook({cfg,store,fetchImpl:ms.fetchImpl,now:RELOJ}),/Microsoft rechazó/);const st=(await store.get('systemStatus','mailBridge')).data;assert.equal(st.status,'error');assert.match(st.error,/Reconectar Outlook/)});
test('sin conexión: 409 con instrucción',async()=>{await assert.rejects(syncOutlook({cfg,store:memStore(),fetchImpl:microsoft().fetchImpl}),/Conectar Outlook/)});

// ---- Rutas ----
const call=async({path,method='GET',user=null,env=ENV,store=memStore(),fetchImpl=microsoft().fetchImpl,headers={}})=>{let out={};const res={writeHead(s,h){out={status:s,headers:h}},end(){}};
 const handled=await handleOutlookApi({req:{method,headers},res,url:new URL('http://x'+path),user,body:async()=>({}),send:(_r,status,body)=>{out={status,body}},store,env,fetchImpl});return {handled,...out,store}};
test('rutas: permisos por rol, configuración pendiente y conexión completa',async()=>{
 assert.equal((await call({path:'/api/data/x'})).handled,false);
 assert.equal((await call({path:'/api/outlook/status'})).status,401);
 assert.equal((await call({path:'/api/outlook/status',user:{uid:'g',role:'gerencia'}})).status,403);
 const sinConfig=await call({path:'/api/outlook/connect',method:'POST',user:{uid:'u',role:'calidad'},env:{}});assert.equal(sinConfig.status,503);assert.match(sinConfig.body.error,/MS_CLIENT_ID/);
 const st0=await call({path:'/api/outlook/status',user:{uid:'u',role:'calidad'},env:{}});assert.equal(st0.body.configured,false);
 const c=await call({path:'/api/outlook/connect',method:'POST',user:{uid:'u1',email:'cparraguez@acc-globalfood.com',role:'calidad'}});const state=new URL(c.body.url).searchParams.get('state');assert.equal(verifyState(cfg,state).uid,'u1');
 // Vuelta desde Microsoft: guarda la conexión cifrada y vuelve a la app.
 const store=memStore();const back=await call({path:'/api/outlook/callback?code=abc&state='+encodeURIComponent(state),store});
 assert.equal(back.status,302);assert.match(back.headers.location,/outlook=conectado$/);
 const conn=(await store.get('mailProcessing','outlook_connection')).data;assert.equal(conn.account,'cparraguez@acc-globalfood.com');assert.doesNotMatch(conn.token,/RT/);
 const st=await call({path:'/api/outlook/status',user:{uid:'u',role:'calidad'},store});assert.equal(st.body.connected,true);assert.equal(st.body.account,'cparraguez@acc-globalfood.com');assert.equal(JSON.stringify(st.body).includes(conn.token),false,'el token nunca sale del servidor');
 assert.match((await call({path:'/api/outlook/callback?code=abc&state=falso'})).headers.location,/outlook=vencido$/);
 assert.equal((await call({path:'/api/outlook/disconnect',method:'POST',user:{uid:'u',role:'calidad'},store})).status,403);
 assert.equal((await call({path:'/api/outlook/cron'})).status,401);
 assert.equal((await call({path:'/api/outlook/cron',headers:{authorization:'Bearer '+'c'.repeat(40)},store})).status,200)});
