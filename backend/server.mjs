import {handleFirmaApi} from './firma-api.mjs';
import {handleBackupApi} from './backup-api.mjs';
import {handleClienteApi} from './cliente-api.mjs';
import {handleAiApi} from './ai-api.mjs';
import {handleMailApi} from './mail-api.mjs';
import {handleOutlookApi} from './outlook-api.mjs';
import {uiEnabled,uiOrigins} from './ui-mode.mjs';
import previewFiles from './preview-ui.generated.mjs';
import {handleDataApi} from './data-api.mjs';
import {handleFilesApi} from './files-api.mjs';
import { Pool } from 'pg';
import { initializeApp, getApps } from 'firebase-admin/app';
import {runtimeCredential,withRuntimeIdentity,readAuthorizedProfile} from './runtime-identity.mjs';
import { getAuth } from 'firebase-admin/auth';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
if (!process.env.FIREBASE_PROJECT_ID) throw new Error('FIREBASE_PROJECT_ID is required');
const firebaseCredential = runtimeCredential();
if (!getApps().length) initializeApp({ credential: firebaseCredential, projectId: process.env.FIREBASE_PROJECT_ID });
const databaseUrl = new URL(process.env.DATABASE_URL);
// Keep certificate and hostname verification explicit across pg connection-string upgrades.
if (['prefer', 'require', 'verify-ca'].includes(databaseUrl.searchParams.get('sslmode'))) {
  databaseUrl.searchParams.set('sslmode', 'verify-full');
}
const neonPool = new Pool({ connectionString: databaseUrl.toString(), ssl: { rejectUnauthorized: true }, max: 5 });
// Doble base: Supabase (DATABASE_URL_PRIMARY) es la principal y Neon (DATABASE_URL) la reserva.
// Si una no responde (sin cupo, caída, sin conexión) se usa la otra sola y se reintenta la principal cada minuto.
const pool = makeFailoverPool(process.env.DATABASE_URL_PRIMARY ? [
  {name:'supabase',pool:new Pool({connectionString:process.env.DATABASE_URL_PRIMARY,ssl:{rejectUnauthorized:false},max:5})},
  {name:'neon',pool:neonPool}
] : [{name:'neon',pool:neonPool}]);
function makeFailoverPool(dbs){
  const down=new Map();
  const infra=e=>['53000','53300','57P01','57P03','08000','08001','08003','08004','08006','XX000','ECONNREFUSED','ECONNRESET','ETIMEDOUT','ENOTFOUND','EAI_AGAIN'].includes(String(e?.code||''))||/terminated|timeout|Tenant or user not found|quota|ENOTFOUND|connect/i.test(String(e?.message||''));
  const order=()=>{const now=Date.now();const up=dbs.filter(d=>!(down.get(d.name)>now));return up.length?up:dbs};
  const run=async fn=>{let last;for(const d of order()){try{const r=await fn(d.pool);down.delete(d.name);return r}catch(e){last=e;if(!infra(e)||dbs.length<2)throw e;down.set(d.name,Date.now()+60_000);console.error('Base no disponible, uso la otra',{base:d.name,code:e.code})}}throw last};
  return {query:(...a)=>run(p=>p.query(...a)),connect:()=>run(p=>p.connect()),activa:()=>order()[0].name,end:()=>Promise.all(dbs.map(d=>d.pool.end()))};
}
const allowed = new Set(['recepciones','despachos','retail','piscinas','registros','aql','vida_util']);
const roles = new Set(['administrador','calidad','gerencia','consulta']);
const isAdmin = user => user.role === 'administrador';
const canEdit = (user, row) => isAdmin(user) || (user.role === 'calidad' && row.created_by_uid === user.uid);
// Exact origins only. CORS does not replace Firebase token verification or record authorization.
const origins = new Set(['https://recepciones-despachos.web.app','https://recepciones-despachos.firebaseapp.com']);
for (const configured of (process.env.ACSA_ALLOWED_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean)) {
  const parsed = new URL(configured);
  if (parsed.protocol !== 'https:' || parsed.origin !== configured || parsed.username || parsed.password) throw new Error('ACSA_ALLOWED_ORIGINS requires exact HTTPS origins');
  origins.add(configured);
}
for(const origin of uiOrigins())origins.add(origin);
const sendJson = (res, status, data, headers = {}) => { res.writeHead(status, {'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers}); res.end(status === 204 ? undefined : JSON.stringify(data)); };
async function identity(req) {
  const match = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  if (!match) throw Object.assign(new Error('Missing bearer token'),{status:401});
  const token = await getAuth().verifyIdToken(match[1], true);
  const email=String(token.email||'').trim().toLowerCase();
  if(!email)throw Object.assign(new Error('Authorized email required'),{status:403});
  const profile=await readAuthorizedProfile(firebaseCredential,email);
  const role=String(profile?.rol||'').trim().toLowerCase();
  if(!profile||profile.activo!==true||String(profile.email||'').trim().toLowerCase()!==email||!roles.has(role)||(!token.email_verified&&profile.uid!==token.uid)||(profile.uid&&profile.uid!==token.uid))throw Object.assign(new Error('Profile not authorized'),{status:403});
  // Cliente externo (p. ej. NDS): perfil «consulta» + ficha activa en mailProcessing/accesoCliente_<correo> (colección con permiso de escritura en la base). Solo ve su informe NSC.
  if(role==='consulta'){const {rows}=await pool.query("SELECT data FROM acsa_documents WHERE collection_path='mailProcessing' AND document_id=$1",['accesoCliente_'+email]);const c=rows[0]?.data;if(c?.activo===true&&String(c.cliente||'').trim())return {uid:token.uid,email,role:'cliente',cliente:String(c.cliente).trim()};}
  return {uid:token.uid,email,role};
}
const badRequest = message => Object.assign(new Error(message), { status: 400 });
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const optionalText = value => value === undefined || value === null || typeof value === 'string';
const validDate = value => value === undefined || value === null || (
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
);
async function body(req) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    bytes += buffer.length;
    if (bytes > 1048576) throw Object.assign(new Error('Payload too large'), { status: 413 });
    chunks.push(buffer);
  }
  let data;
  try { data = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); }
  catch { throw badRequest('Invalid JSON'); }
  if (!isObject(data)) throw badRequest('JSON object required');
  return data;
}
const handleRequest=async(req,res)=>{
  const origin = req.headers.origin;
  const cors = {vary:'Origin',...(origins.has(origin) ? {'access-control-allow-origin':origin} : {})};
  const send = (res,status,data) => sendJson(res,status,data,cors);
  try {
    if (origin && !origins.has(origin)) return send(res,403,{error:'Origin not allowed'});
    if (req.method === 'OPTIONS') {
      if (!origin) return send(res,403,{error:'Origin required'});
      const path = new URL(req.url,'http://localhost').pathname;
      const methods = path==='/api/outlook/status'?['GET']:['/api/outlook/connect','/api/outlook/sync','/api/outlook/disconnect'].includes(path)?['POST']:path==='/api/ai/ask'?['POST']:path==='/api/data/commit'?['POST']:path.startsWith('/api/data/')?['GET']:/^\/api\/cliente\/(nsc|ncc|despachos|laboratorio)$/.test(path)?['GET']:path==='/api/firma/firmantes'?['GET']:path.startsWith('/api/firma/')?['POST']:path==='/api/files'?['POST']:/^\/api\/files\/[^/]+\/parts\/\d+$/.test(path)?['PUT']:/^\/api\/files\/[^/]+\/complete$/.test(path)?['POST']:path.startsWith('/api/files/')?['GET']:path === '/api/records' ? ['GET','POST'] : /^\/api\/records\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(path) ? ['PATCH'] : ['/health','/api/health/db','/api/session'].includes(path) ? ['GET'] : [];
      if (!methods.length) return send(res,404,{error:'Not found'});
      const requestedHeaders = String(req.headers['access-control-request-headers'] || '').split(',').map(value => value.trim().toLowerCase()).filter(Boolean);
      if (!methods.includes(req.headers['access-control-request-method']) || requestedHeaders.some(value => !['authorization','content-type','x-vercel-trusted-oidc-idp-token'].includes(value))) return send(res,403,{error:'Preflight not allowed'});
      return sendJson(res,204,null,{...cors,'access-control-allow-methods':methods.join(', '),'access-control-allow-headers':'Authorization, Content-Type, X-Vercel-Trusted-OIDC-IDP-Token'});
    }
    if(uiEnabled()&&req.method==='GET'){
      const pathname=new URL(req.url,'http://localhost').pathname;let name;try{name=decodeURIComponent(pathname==='/'?'index.html':pathname.slice(1));}catch{return send(res,400,{error:'Invalid path'});}
      if(Object.hasOwn(previewFiles,name)){const extension=name.split('.').at(-1),types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',woff2:'font/woff2',json:'application/json',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};res.writeHead(200,{'content-type':types[extension]||'application/octet-stream','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(Buffer.from(previewFiles[name],'base64'));return;}
    }
    if(req.url==='/health' && req.method==='GET') return send(res,200,{ok:true,version:String(process.env.VERCEL_GIT_COMMIT_SHA||'').slice(0,40)});
    // Puente de correo (script de Google → servidor): autenticado con su propia clave, sin sesión de usuario.
    if(await handleMailApi({req,res,url:new URL(req.url,'http://localhost'),pool,body,send}))return;
    // Outlook: la vuelta desde Microsoft y la revisión programada no traen token de la app (state firmado / clave de cron).
    {const u=new URL(req.url,'http://localhost');if(['/api/outlook/callback','/api/outlook/cron'].includes(u.pathname)&&await handleOutlookApi({req,res,url:u,user:null,body,send,pool}))return;}
    // Respaldo diario (acción de GitHub con token OIDC; no usa sesión de usuario).
    if(await handleBackupApi({req,res,url:new URL(req.url,'http://localhost'),pool,body,send}))return;
    const user=await identity(req);
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/api/session' && req.method==='GET')return send(res,200,{user});
    if(await handleClienteApi({req,res,url,pool,user,send}))return;
    if(await handleFirmaApi({req,res,url,pool,user,body,send}))return;
    if(await handleDataApi({req,res,url,pool,user,body,send,readProfile:email=>readAuthorizedProfile(firebaseCredential,email)}))return;
    if(await handleFilesApi({req,res,url,pool,user,body,send,cors}))return;
    if(await handleAiApi({req,res,url,user,body,send}))return;
    if(await handleOutlookApi({req,res,url,user,body,send,pool}))return;
    if(url.pathname==='/api/health/db' && req.method==='GET'){
      if(!isAdmin(user)) return send(res,403,{error:'Administrator required'});
      const result=await pool.query('SELECT 1 AS connected');
      return send(res,200,{ok:result.rows[0]?.connected===1,base:pool.activa()});
    }
    if(url.pathname==='/api/records' && req.method==='GET'){
      const module=url.searchParams.get('module');
      if(!allowed.has(module)) return send(res,400,{error:'Invalid module'});
      const result=await pool.query(`SELECT id,module,form_code,lot,record_date,payload,status,version,created_at,updated_at FROM acsa_records WHERE module=$1 AND deleted_at IS NULL AND ($2 = 'administrador' OR created_by_uid = $3) ORDER BY created_at DESC LIMIT 200`,[module,user.role,user.uid]);
      return send(res,200,{records:result.rows});
    }
    if(url.pathname==='/api/records' && req.method==='POST'){
      if(!['administrador','calidad'].includes(user.role)) return send(res,403,{error:'Read-only role'});
      const data=await body(req);
      if(!allowed.has(data.module) || !isObject(data.payload) || !optionalText(data.form_code) || !optionalText(data.lot) || !validDate(data.record_date)) return send(res,400,{error:'Invalid record'});
      const client=await pool.connect();
      try {
        await client.query('BEGIN');
        const result=await client.query('INSERT INTO acsa_records(module,form_code,lot,record_date,payload,status,created_by_uid,updated_by_uid) VALUES ($1,$2,$3,$4,$5,$6,$7,$7) RETURNING *',[data.module,data.form_code||null,data.lot||null,data.record_date||null,JSON.stringify(data.payload),'borrador',user.uid]);
        await client.query('INSERT INTO acsa_audit_events(record_id,actor_uid,action,after_data) VALUES ($1,$2,$3,$4)',[result.rows[0].id,user.uid,'create',JSON.stringify(result.rows[0])]);
        await client.query('COMMIT');
        return send(res,201,{record:{id:result.rows[0].id,version:result.rows[0].version}});
      } catch(e){await client.query('ROLLBACK');throw e;} finally{client.release();}
    }
    const recordMatch=/^\/api\/records\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.exec(url.pathname);
    if(recordMatch && req.method==='PATCH'){
      if(!['administrador','calidad'].includes(user.role)) return send(res,403,{error:'Read-only role'});
      const data=await body(req);
      if(!Number.isSafeInteger(data.version)||data.version<1||!data.payload||typeof data.payload!=='object'||Array.isArray(data.payload)) return send(res,400,{error:'Invalid version or payload'});
      const client=await pool.connect();
      try {
        await client.query('BEGIN');
        const before=await client.query('SELECT * FROM acsa_records WHERE id=$1 AND deleted_at IS NULL FOR UPDATE',[recordMatch[1]]);
        if(!before.rowCount){await client.query('ROLLBACK');return send(res,404,{error:'Record not found'});}
        if(!canEdit(user,before.rows[0])){await client.query('ROLLBACK');return send(res,403,{error:'Not authorized for this record'});}
        if(before.rows[0].version!==data.version){await client.query('ROLLBACK');return send(res,409,{error:'Version conflict'});}
        if(before.rows[0].status!=='borrador'){await client.query('ROLLBACK');return send(res,409,{error:'Only drafts may be edited'});}
        const result=await client.query('UPDATE acsa_records SET payload=$2,updated_by_uid=$3,updated_at=now(),version=version+1 WHERE id=$1 RETURNING *',[recordMatch[1],JSON.stringify(data.payload),user.uid]);
        await client.query('INSERT INTO acsa_audit_events(record_id,actor_uid,action,before_data,after_data) VALUES ($1,$2,$3,$4,$5)',[recordMatch[1],user.uid,'update',JSON.stringify(before.rows[0]),JSON.stringify(result.rows[0])]);
        await client.query('COMMIT');
        return send(res,200,{record:result.rows[0]});
      } catch(e){await client.query('ROLLBACK');throw e;} finally{client.release();}
    }
    return send(res,404,{error:'Not found'});
  } catch(e){ const status=e.status || (String(e.code||'').startsWith('auth/')?401:500); if(status===500) console.error('API failure',{name:e.name,code:e.code,status:e.status}); send(res,status,{error:status===500?'Internal server error':e.message}); }
};
export const handler=(req,res)=>withRuntimeIdentity(req,()=>handleRequest(req,res));
export default handler;
