// Conexión directa con Outlook / Microsoft 365 (10-11-2026).
// El servidor lee el buzón de Calidad con permiso DELEGADO de solo lectura (Mail.Read) que la persona otorga una vez
// con «Conectar Outlook». Sin Gmail, sin reenvíos y sin Apps Script.
// Seguridad:
//  · Solo se guardan adjuntos PDF/Excel de remitentes autorizados; el resto del correo no se lee ni se guarda.
//  · El token de actualización se guarda CIFRADO (AES-256-GCM, clave derivada del secreto de la app, solo en el servidor).
//  · El «state» del inicio de sesión va firmado (HMAC) y vence en 10 minutos.
//  · Permiso de solo lectura: el servidor no puede enviar, mover ni borrar correos.
// Variables en Vercel: MS_CLIENT_ID, MS_CLIENT_SECRET, MS_TENANT_ID (opcional: OUTLOOK_SENDERS, OUTLOOK_RETURN_URL, CRON_SECRET).
import {createHmac,createHash,createCipheriv,createDecipheriv,randomBytes,hkdfSync,timingSafeEqual} from 'node:crypto';
import {mailOperation,neonMailStore,FILE_CHUNK} from './mail-api.mjs';

// 23-12-2026: informes de laboratorio (Eurofins, ALS, QLF, SeaSlab, Analab) por dominio del remitente; se guardan como 'laboratorio'.
export const isLabSender=from=>/@([a-z0-9-]+\.)*(eurofins|als(global)?|qlf|seaslab|analab)[a-z0-9-]*\.[a-z.]+$/i.test(String(from||''));
export const DEFAULT_SENDERS=['mfarias@acc-globalfood.com','calvarado@acc-globalfood.com','mdiaz@acc-globalfood.com','flehuede@acc-globalfood.com'];
export const VERSION='2026-11-10-outlook';
const SCOPES='offline_access User.Read Mail.Read';
const GRAPH='https://graph.microsoft.com/v1.0';
const ACCEPTED=/\.(pdf|xlsx|xls)$/i;
const CONNECTION=['mailProcessing','outlook_connection'];
const WRITERS=new Set(['administrador','calidad']);
const MAX_MESSAGES=150,BUDGET_MS=45000,MAX_BYTES=20971520;

export function outlookConfig(env){
 const clientId=String(env.MS_CLIENT_ID||'').trim(),secret=String(env.MS_CLIENT_SECRET||'').trim(),tenant=String(env.MS_TENANT_ID||'organizations').trim();
 const senders=String(env.OUTLOOK_SENDERS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
 return {configured:Boolean(clientId&&secret),clientId,secret,tenant,
  redirect:String(env.OUTLOOK_REDIRECT_URI||'https://acsa-quality-hub-backend.vercel.app/api/outlook/callback'),
  returnUrl:String(env.OUTLOOK_RETURN_URL||'https://recepciones-despachos.web.app/'),
  senders:senders.length?senders:DEFAULT_SENDERS,cronSecret:String(env.CRON_SECRET||'')};
}
const keyFor=(cfg,purpose)=>Buffer.from(hkdfSync('sha256',cfg.secret,'acsa-outlook-v1',purpose,32));
const b64u=b=>Buffer.from(b).toString('base64url');

// ---------- State firmado del inicio de sesión ----------
export function signState(cfg,payload,now=Date.now()){const body=b64u(JSON.stringify({...payload,exp:now+600000,n:b64u(randomBytes(9))}));return body+'.'+b64u(createHmac('sha256',keyFor(cfg,'state')).update(body).digest())}
export function verifyState(cfg,state,now=Date.now()){
 const [body,sig]=String(state||'').split('.');if(!body||!sig)return null;
 const expected=createHmac('sha256',keyFor(cfg,'state')).update(body).digest(),got=Buffer.from(sig,'base64url');
 // Se exige la codificación canónica: el último carácter base64url tiene bits que no cuentan y otra letra decodificaría igual.
 if(got.length!==expected.length||!timingSafeEqual(got,expected)||sig!==expected.toString('base64url'))return null;
 let data;try{data=JSON.parse(Buffer.from(body,'base64url').toString('utf8'))}catch{return null}
 return data.exp>now?data:null;
}
// ---------- Token cifrado ----------
export function seal(cfg,text){const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',keyFor(cfg,'token'),iv);const ct=Buffer.concat([c.update(String(text),'utf8'),c.final()]);return b64u(Buffer.concat([iv,c.getAuthTag(),ct]))}
export function unseal(cfg,blob){const raw=Buffer.from(String(blob||''),'base64url');const d=createDecipheriv('aes-256-gcm',keyFor(cfg,'token'),raw.subarray(0,12));d.setAuthTag(raw.subarray(12,28));return Buffer.concat([d.update(raw.subarray(28)),d.final()]).toString('utf8')}

export function authorizeUrl(cfg,state){
 const u=new URL(`https://login.microsoftonline.com/${encodeURIComponent(cfg.tenant)}/oauth2/v2.0/authorize`);
 for(const [k,v] of Object.entries({client_id:cfg.clientId,response_type:'code',redirect_uri:cfg.redirect,response_mode:'query',scope:SCOPES,state,prompt:'select_account'}))u.searchParams.set(k,v);
 return u.href;
}
async function tokenRequest(cfg,params,fetchImpl){
 const r=await fetchImpl(`https://login.microsoftonline.com/${encodeURIComponent(cfg.tenant)}/oauth2/v2.0/token`,{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},
  body:new URLSearchParams({client_id:cfg.clientId,client_secret:cfg.secret,scope:SCOPES,...params}).toString()});
 const data=await r.json().catch(()=>({}));
 if(!r.ok||!data.access_token)throw Object.assign(new Error('Microsoft rechazó la autorización: '+String(data.error_description||data.error||r.status).split('\r')[0].slice(0,200)),{status:502,code:'outlook_token'});
 return data;
}
async function graph(path,token,fetchImpl){
 const r=await fetchImpl(path.startsWith('http')?path:GRAPH+path,{headers:{authorization:'Bearer '+token,prefer:'outlook.body-content-type="text"'}});
 const data=await r.json().catch(()=>({}));
 if(!r.ok)throw Object.assign(new Error('Microsoft Graph '+r.status+': '+String(data?.error?.message||'').slice(0,200)),{status:502,code:'outlook_graph'});
 return data;
}

// ---------- Clasificación preliminar por asunto y nombre (la app confirma con el contenido del PDF) ----------
export function hintKind(subject,filename){
 const t=(String(subject||'')+' '+String(filename||'')).toLowerCase();
 const inv=/factura|invoice|\bfact\.?\s*\d+|\bdte\b/.test(t),ov=/\bsm-?\s?\d{3,}|orden\s+de\s+venta|pedido\s+de\s+ventas?|\bov\s*[-:#]?\s*\d+|despacho|nota\s+de\s+venta/.test(t);
 return inv&&!ov?'factura':ov&&!inv?'ov':'revisar';
}
export function hintNumber(kind,subject,filename){
 const t=String(filename||'')+' '+String(subject||'');
 const m=kind==='factura'?/(?:factura|invoice|folio|fact\.?)\s*(?:n[°ºo.]*\s*)?[:#-]?\s*(\d{3,10})(?![\d/])/i.exec(t):kind==='ov'?/\b(SM-?\d{3,12})\b/i.exec(t)||/(?:orden\s+de\s+venta|\bov)\s*[:#-]?\s*(\d{4,12})/i.exec(t):null;
 return m?m[1].toUpperCase():'';
}
const procIdOf=(graphId,i)=>'o_'+createHash('sha256').update(String(graphId)).digest('hex').slice(0,32)+'_'+i;

// ---------- Sincronización ----------
export async function syncOutlook({cfg,store,fetchImpl=globalThis.fetch,now=Date.now}){
 const started=now();const conn=(await mailOperation(store,{op:'get',collection:CONNECTION[0],id:CONNECTION[1]})).document;
 if(!conn?.token)throw Object.assign(new Error('Outlook no está conectado. Use «Conectar Outlook».'),{status:409,code:'outlook_not_connected'});
 let refresh;try{refresh=unseal(cfg,conn.token)}catch{throw Object.assign(new Error('La conexión con Outlook ya no es válida. Vuelva a conectar.'),{status:409,code:'outlook_reconnect'})}
 let tok;try{tok=await tokenRequest(cfg,{grant_type:'refresh_token',refresh_token:refresh},fetchImpl)}
 catch(e){await mailOperation(store,{op:'set',collection:'systemStatus',id:'mailBridge',merge:true,data:{lastRun:new Date(started).toISOString(),status:'error',source:'Outlook',version:VERSION,error:'Reconectar Outlook: '+e.message.slice(0,300)}});throw e}
 if(tok.refresh_token&&tok.refresh_token!==refresh)await mailOperation(store,{op:'set',collection:CONNECTION[0],id:CONNECTION[1],merge:true,data:{token:seal(cfg,tok.refresh_token),tokenRotatedAt:new Date(now()).toISOString()}});
 const since=conn.cursor||new Date(started-30*86400000).toISOString();
 const totals={revisados:0,guardados:0,duplicados:0,omitidos:0,errores:0};let cursor=since,next=`/me/messages?$filter=${encodeURIComponent(`receivedDateTime ge ${since} and hasAttachments eq true`)}&$orderby=receivedDateTime%20asc&$top=25&$select=id,subject,from,receivedDateTime`;
 let complete=true;
 outer: while(next){
  const page=await graph(next,tok.access_token,fetchImpl);
  for(const m of page.value||[]){
   if(totals.revisados>=MAX_MESSAGES||now()-started>BUDGET_MS){complete=false;break outer}
   const from=String(m.from?.emailAddress?.address||'').toLowerCase();
   const lab=isLabSender(from);
   if(!cfg.senders.includes(from)&&!lab){cursor=m.receivedDateTime>cursor?m.receivedDateTime:cursor;continue}
   totals.revisados++;
   try{
    const atts=await graph(`/me/messages/${encodeURIComponent(m.id)}/attachments`,tok.access_token,fetchImpl);
    let i=0;
    for(const a of atts.value||[]){const index=i++;
     if(a['@odata.type']!=='#microsoft.graph.fileAttachment'||a.isInline||!ACCEPTED.test(a.name||'')||!a.contentBytes){totals.omitidos++;continue}
     const bytes=Buffer.from(a.contentBytes,'base64');if(!bytes.length||bytes.length>MAX_BYTES){totals.omitidos++;continue}
     const sha=createHash('sha256').update(bytes).digest('hex'),docId='sha_'+sha,kind=lab?'laboratorio':hintKind(m.subject,a.name);
     const created=(await mailOperation(store,{op:'create',collection:'mailInbox',id:docId,data:{kind,classification:'asunto/archivo (Outlook)',number:hintNumber(kind,m.subject,a.name),numberConfidence:'media',numberSource:'asunto/archivo',
      numberStatus:'por_confirmar',messageId:m.id.slice(0,500),attachmentIndex:index,from,sendMode:'outlook',senderVerification:'m365-interno',forwardedBy:'',subject:String(m.subject||'').slice(0,500),
      filename:a.name,receivedAt:m.receivedDateTime,sha256:sha,size:bytes.length,storageRef:'',text:'',textStatus:'en_app',status:kind==='revisar'||kind==='laboratorio'?'por_revisar':'nuevo',source:'Outlook'}})).result;
     const prev=(await mailOperation(store,{op:'get',collection:'mailInbox',id:docId})).document;
     if(!prev?.storageRef){
      const init=await mailOperation(store,{op:'fileInit',collection:'mailInbox',id:docId,filename:a.name,contentType:/\.pdf$/i.test(a.name)?'application/pdf':/\.xlsx$/i.test(a.name)?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'application/vnd.ms-excel',size:bytes.length,sha256:sha});
      let ref=init.storageRef;
      if(!ref){for(let p=0;p*FILE_CHUNK<bytes.length;p++)await mailOperation(store,{op:'filePart',fileId:init.fileId,index:p,base64:bytes.subarray(p*FILE_CHUNK,(p+1)*FILE_CHUNK).toString('base64')});ref=(await mailOperation(store,{op:'fileComplete',fileId:init.fileId})).storageRef}
      await mailOperation(store,{op:'set',collection:'mailInbox',id:docId,merge:true,data:{storageRef:ref}});
     }
     const status=created==='creado'?'guardado':'duplicado';totals[status==='guardado'?'guardados':'duplicados']++;
     await mailOperation(store,{op:'set',collection:'mailProcessing',id:procIdOf(m.id,index),data:{status,kind,mailInboxId:docId,sha256:sha,filename:a.name,sender:from,receivedAt:m.receivedDateTime,processedAt:new Date(now()).toISOString(),source:'Outlook'}});
    }
    cursor=m.receivedDateTime>cursor?m.receivedDateTime:cursor;
   }catch(e){totals.errores++;complete=false;console.error('Outlook mensaje',{code:e.code,status:e.status,message:String(e.message).slice(0,200)});break outer}
  }
  next=page['@odata.nextLink']||null;
 }
 // El cursor solo avanza hasta el último correo procesado completo: lo pendiente se retoma en la próxima revisión.
 if(cursor!==since)await mailOperation(store,{op:'set',collection:CONNECTION[0],id:CONNECTION[1],merge:true,data:{cursor}});
 const summary={lastRun:new Date(started).toISOString(),status:totals.errores?'pendiente':complete?'ok':'pendiente',source:'Outlook',version:VERSION,durationMs:now()-started,...totals,error:''};
 if(summary.status==='ok')summary.lastSuccessfulRun=summary.lastRun;
 await mailOperation(store,{op:'set',collection:'systemStatus',id:'mailBridge',merge:true,data:summary});
 return summary;
}

export async function handleOutlookApi({req,res,url,user,body,send,pool,env=process.env,fetchImpl=globalThis.fetch,store=null}){
 if(!url.pathname.startsWith('/api/outlook/'))return false;
 const cfg=outlookConfig(env),db=store||neonMailStore(pool),path=url.pathname.slice('/api/outlook/'.length);
 const fail=(status,error,code)=>{send(res,status,{error,code});return true};
 // Vuelta desde Microsoft (navegación del navegador, sin token de la app): se valida el state firmado.
 if(path==='callback'&&req.method==='GET'){
  const back=(q)=>{res.writeHead(302,{location:cfg.returnUrl+(cfg.returnUrl.includes('?')?'&':'?')+'outlook='+q,'cache-control':'no-store'});res.end();return true};
  if(!cfg.configured)return back('no_configurado');
  const st=verifyState(cfg,url.searchParams.get('state'));if(!st)return back('vencido');
  if(url.searchParams.get('error'))return back('cancelado');
  try{
   const tok=await tokenRequest(cfg,{grant_type:'authorization_code',code:String(url.searchParams.get('code')||''),redirect_uri:cfg.redirect},fetchImpl);
   if(!tok.refresh_token)return back('sin_permiso');
   const me=await graph('/me?$select=mail,userPrincipalName,displayName',tok.access_token,fetchImpl);
   const account=String(me.mail||me.userPrincipalName||'').toLowerCase();
   await mailOperation(db,{op:'set',collection:CONNECTION[0],id:CONNECTION[1],data:{token:seal(cfg,tok.refresh_token),account,displayName:String(me.displayName||'').slice(0,120),connectedBy:String(st.email||'').slice(0,200),connectedAt:new Date().toISOString(),cursor:''}});
   return back('conectado');
  }catch(e){console.error('Outlook conexión',{code:e.code,status:e.status,message:String(e.message).slice(0,200)});return back('error')}
 }
 // Revisión programada (Vercel Cron) con su propia clave.
 if(path==='cron'&&req.method==='GET'){
  const auth=String(req.headers.authorization||'');
  if(!cfg.cronSecret||auth.length!==cfg.cronSecret.length+7||!timingSafeEqual(Buffer.from(auth),Buffer.from('Bearer '+cfg.cronSecret)))return fail(401,'No autorizado','cron');
  if(!cfg.configured)return fail(503,'Outlook no configurado','outlook_not_configured');
  try{send(res,200,await syncOutlook({cfg,store:db,fetchImpl}))}catch(e){fail(e.status||500,e.status?e.message:'Error de sincronización',e.code)}return true;
 }
 if(!user)return fail(401,'Inicie sesión','auth');
 if(!WRITERS.has(user.role))return fail(403,'Solo Calidad o Administrador','role');
 if(path==='status'&&req.method==='GET'){
  const conn=cfg.configured?(await mailOperation(db,{op:'get',collection:CONNECTION[0],id:CONNECTION[1]})).document:null;
  send(res,200,{configured:cfg.configured,connected:Boolean(conn?.token),account:conn?.account||'',connectedAt:conn?.connectedAt||'',senders:cfg.senders});return true;
 }
 if(!cfg.configured)return fail(503,'La conexión con Outlook aún no está configurada en el servidor (faltan MS_CLIENT_ID y MS_CLIENT_SECRET en Vercel).','outlook_not_configured');
 if(path==='connect'&&req.method==='POST'){send(res,200,{url:authorizeUrl(cfg,signState(cfg,{uid:user.uid,email:user.email||''}))});return true}
 if(path==='sync'&&req.method==='POST'){try{send(res,200,await syncOutlook({cfg,store:db,fetchImpl}))}catch(e){fail(e.status||500,e.status?e.message:'Error de sincronización',e.code)}return true}
 if(path==='disconnect'&&req.method==='POST'){
  if(user.role!=='administrador')return fail(403,'Solo Administrador','role');
  await mailOperation(db,{op:'set',collection:CONNECTION[0],id:CONNECTION[1],data:{token:'',account:'',disconnectedAt:new Date().toISOString(),cursor:''}});send(res,200,{ok:true});return true;
 }
 return fail(404,'Not found','outlook');
}
