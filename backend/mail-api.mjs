// Puente de correo → Neon (09-11-2026).
// El script de Google (CORREO_AUTOMATICO_APPS_SCRIPT.gs) lee el buzón de Calidad, guarda el original en Drive
// y envía aquí SOLO el índice y el texto extraído. Antes escribía directo en Firestore; tras la migración a Neon
// esa vía quedó cerrada y por eso no llegaban OV ni facturas.
// Seguridad: clave compartida MAIL_BRIDGE_SECRET (solo en Vercel y en Propiedades del script), comparación en
// tiempo constante, colecciones y campos acotados, tamaños máximos, sin acceso a ninguna otra colección.
import {timingSafeEqual,createHash} from 'node:crypto';

const COLLECTIONS={mailInbox:/^[A-Za-z0-9_.:-]{6,160}$/,mailProcessing:/^[A-Za-z0-9_.:-]{6,160}$/,systemStatus:/^(mailBridge|mailBridgeRecovery)$/};
const MAX_STRING=20000,MAX_FIELDS=60,MAX_QUERY=500;
const sha=v=>createHash('sha256').update(String(v)).digest();
export function secretOk(header,secret){if(!secret||String(secret).length<32||!header)return false;return timingSafeEqual(sha(header),sha(secret))}

export function cleanData(data){
 if(!data||typeof data!=='object'||Array.isArray(data))throw Object.assign(new Error('Datos inválidos'),{status:400});
 const keys=Object.keys(data);if(keys.length>MAX_FIELDS)throw Object.assign(new Error('Demasiados campos'),{status:400});
 const out={};
 for(const k of keys){
  if(!/^[A-Za-z][A-Za-z0-9_]{0,60}$/.test(k))throw Object.assign(new Error('Campo inválido: '+k),{status:400});
  const v=data[k];
  if(v===null||typeof v==='boolean')out[k]=v;
  else if(typeof v==='number'){if(!Number.isFinite(v))throw Object.assign(new Error('Número inválido en '+k),{status:400});out[k]=v}
  else if(typeof v==='string'){out[k]=v.slice(0,MAX_STRING)}
  else throw Object.assign(new Error('Tipo no permitido en '+k),{status:400});
 }
 if(typeof out.driveUrl==='string'&&out.driveUrl&&!/^https:\/\/(drive|docs)\.google\.com\//.test(out.driveUrl))throw Object.assign(new Error('Enlace de Drive inválido'),{status:400});
 if(typeof out.kind==='string'&&out.kind&&!['ov','factura','revisar','otro'].includes(out.kind))throw Object.assign(new Error('Tipo de documento inválido'),{status:400});
 return out;
}
function target(collection,id){const re=COLLECTIONS[collection];if(!re)throw Object.assign(new Error('Colección no permitida'),{status:403});if(id!==undefined&&!re.test(String(id)))throw Object.assign(new Error('Identificador inválido'),{status:400});}

export async function mailOperation(db,input){
 const {op,collection,id}=input||{};target(collection,op==='query'?undefined:id);
 if(op==='get'){const row=await db.get(collection,id);return {document:row?row.data:null}}
 if(op==='create'){const prev=await db.get(collection,id);if(prev)return {result:'existe'};await db.put(collection,id,{...cleanData(input.data),bridgeWrittenAt:new Date().toISOString()},1);return {result:'creado'}}
 if(op==='set'){const prev=await db.get(collection,id);const merge=input.merge===true&&prev?prev.data:{};await db.put(collection,id,{...merge,...cleanData(input.data),bridgeWrittenAt:new Date().toISOString()},(prev?.version||0)+1);return {result:'guardado'}}
 if(op==='query'){
  if(collection==='systemStatus')throw Object.assign(new Error('Consulta no permitida'),{status:403});
  const {field,cmp,value}=input.where||{};if(!/^[A-Za-z][A-Za-z0-9_]{0,60}$/.test(String(field))||!['eq','lt'].includes(cmp)||typeof value!=='string')throw Object.assign(new Error('Filtro inválido'),{status:400});
  const limit=Math.min(MAX_QUERY,Math.max(1,Number(input.limit)||50));
  return {documents:(await db.query(collection,field,cmp,value,limit)).map(r=>({id:r.id,data:r.data}))};
 }
 throw Object.assign(new Error('Operación no permitida'),{status:400});
}

// Acceso a Neon con el mismo esquema que /api/data (acsa_documents).
export function neonMailStore(pool){return {
 async get(collection,id){const r=await pool.query('SELECT data,version FROM acsa_documents WHERE collection_path=$1 AND document_id=$2',[collection,String(id)]);return r.rows[0]?{data:r.rows[0].data,version:Number(r.rows[0].version)}:null},
 async put(collection,id,data,version){await pool.query('INSERT INTO acsa_documents(collection_path,document_id,data,owner_uid,version) VALUES($1,$2,$3,$4,$5) ON CONFLICT(collection_path,document_id) DO UPDATE SET data=EXCLUDED.data,version=EXCLUDED.version,updated_at=now()',[collection,String(id),JSON.stringify(data),'mail-bridge',version])},
 async query(collection,field,cmp,value,limit){const op=cmp==='eq'?'=':'<';const r=await pool.query(`SELECT document_id,data FROM acsa_documents WHERE collection_path=$1 AND data->>$2 ${op} $3 ORDER BY document_id LIMIT $4`,[collection,field,value,limit]);return r.rows.map(x=>({id:x.document_id,data:x.data}))}
}}

export async function handleMailApi({req,res,url,pool,body,send,env=process.env,store=null}){
 if(url.pathname!=='/api/mail/bridge')return false;
 if(req.method!=='POST'){send(res,405,{error:'Method not allowed'});return true}
 if(!secretOk(req.headers['x-acsa-mail-secret'],env.MAIL_BRIDGE_SECRET)){send(res,401,{error:'Clave del puente de correo inválida o no configurada'});return true}
 let input;try{input=await body(req)}catch{send(res,400,{error:'Solicitud inválida'});return true}
 try{send(res,200,await mailOperation(store||neonMailStore(pool),input))}
 catch(e){send(res,e.status||500,{error:e.status?e.message:'Error interno del puente de correo'})}
 return true;
}
