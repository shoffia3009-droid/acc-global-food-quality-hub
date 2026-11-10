// Puente de correo → Neon (09-11-2026).
// El script de Google (CORREO_AUTOMATICO_APPS_SCRIPT.gs) lee el buzón de Calidad, guarda el original en Drive
// y envía aquí SOLO el índice y el texto extraído. Antes escribía directo en Firestore; tras la migración a Neon
// esa vía quedó cerrada y por eso no llegaban OV ni facturas.
// Seguridad: clave compartida MAIL_BRIDGE_SECRET (solo en Vercel y en Propiedades del script), comparación en
// tiempo constante, colecciones y campos acotados, tamaños máximos, sin acceso a ninguna otra colección.
import {timingSafeEqual,createHash} from 'node:crypto';

const COLLECTIONS={mailInbox:/^[A-Za-z0-9_.:-]{6,160}$/,mailProcessing:/^[A-Za-z0-9_.:-]{6,160}$/,systemStatus:/^(mailBridge|mailBridgeRecovery)$/};
const MAX_STRING=20000,MAX_FIELDS=60,MAX_QUERY=500;
// Archivos originales (10-11-2026): mismo almacenamiento por bloques que /api/files (acsa_files + acsa_binary_chunks).
export const FILE_CHUNK=262144,FILE_MAX=20971520,BRIDGE_OWNER='mail-bridge';
const FILE_TYPES=new Set(['application/pdf','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.ms-excel','application/octet-stream']);
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const bad=(m,status=400)=>Object.assign(new Error(m),{status});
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
 if(typeof out.storageRef==='string'&&out.storageRef&&!/^neon:[a-f0-9-]{36}$/i.test(out.storageRef))throw Object.assign(new Error('Referencia de archivo inválida'),{status:400});
 if(typeof out.driveUrl==='string'&&out.driveUrl&&!/^https:\/\/(drive|docs)\.google\.com\//.test(out.driveUrl))throw Object.assign(new Error('Enlace de Drive inválido'),{status:400});
 if(typeof out.kind==='string'&&out.kind&&!['ov','factura','revisar','otro'].includes(out.kind))throw Object.assign(new Error('Tipo de documento inválido'),{status:400});
 return out;
}
function target(collection,id){const re=COLLECTIONS[collection];if(!re)throw Object.assign(new Error('Colección no permitida'),{status:403});if(id!==undefined&&!re.test(String(id)))throw Object.assign(new Error('Identificador inválido'),{status:400});}

export async function mailOperation(db,input){
 const {op,collection,id}=input||{};
 if(op==='filePart'||op==='fileComplete'){
  if(!UUID.test(String(input.fileId||'')))throw bad('Archivo inválido');
  const file=await db.fileGet(input.fileId);if(!file||file.owner_uid!==BRIDGE_OWNER||file.parent_collection!=='mailInbox')throw bad('Archivo no encontrado',404);
  if(op==='filePart'){
   const index=input.index,b64=input.base64;
   if(!Number.isInteger(index)||index<0||index>=file.chunk_count||typeof b64!=='string'||b64.length>FILE_CHUNK*4/3+8||!/^[A-Za-z0-9+/]*={0,2}$/.test(b64))throw bad('Bloque de archivo inválido');
   const bytes=Buffer.from(b64,'base64'),expected=index===file.chunk_count-1?file.byte_length-FILE_CHUNK*index:FILE_CHUNK;
   if(bytes.length!==expected||bytes.toString('base64')!==b64)throw bad('Tamaño o codificación del bloque no coincide');
   return {index,sha256:await db.filePart(file,index,bytes)};
  }
  return {storageRef:'neon:'+(await db.fileComplete(file)),sha256:file.sha256,size:file.byte_length};
 }
 target(collection,op==='query'?undefined:id);
 if(op==='fileInit'){
  if(collection!=='mailInbox')throw bad('Colección no permitida',403);
  const {filename,contentType,size,sha256}=input;
  if(typeof filename!=='string'||!filename.trim()||filename.length>250||/[\u0000-\u001f]/.test(filename)||!FILE_TYPES.has(contentType)||!Number.isInteger(size)||size<1||size>FILE_MAX||!/^[a-f0-9]{64}$/.test(String(sha256)))throw bad('Datos del archivo inválidos');
  const file=await db.fileInit({parentId:String(id),filename,contentType,size,sha256,chunkCount:Math.ceil(size/FILE_CHUNK)});
  return file.status==='complete'?{fileId:file.id,storageRef:'neon:'+file.id}:{fileId:file.id,chunkSize:FILE_CHUNK};
 }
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
 async fileGet(id){const r=await pool.query('SELECT * FROM acsa_files WHERE id=$1',[id]);return r.rows[0]||null},
 async fileInit({parentId,filename,contentType,size,sha256,chunkCount}){
  const client=await pool.connect();
  try{await client.query('BEGIN');
   const {rows:[file]}=await client.query('INSERT INTO acsa_files(parent_collection,parent_id,owner_uid,filename,content_type,storage_path,byte_length,sha256,chunk_count) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(owner_uid,storage_path,sha256) DO UPDATE SET storage_path=EXCLUDED.storage_path RETURNING *',['mailInbox',parentId,BRIDGE_OWNER,filename,contentType,'mail/'+parentId,size,sha256,chunkCount]);
   if(file.parent_id!==parentId||Number(file.byte_length)!==size)throw bad('Conflicto de identidad del archivo',409);
   await client.query("INSERT INTO acsa_file_events(file_id,actor_uid,action,sha256) VALUES($1,$2,'initialize',$3) ON CONFLICT DO NOTHING",[file.id,BRIDGE_OWNER,sha256]);
   await client.query('COMMIT');return file}catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}
 },
 async filePart(file,index,bytes){
  const digest=createHash('sha256').update(bytes).digest('hex');const client=await pool.connect();
  try{await client.query('BEGIN');
   const {rows:[locked]}=await client.query('SELECT status FROM acsa_files WHERE id=$1 FOR UPDATE',[file.id]);
   const existing=await client.query('SELECT sha256 FROM acsa_file_parts WHERE file_id=$1 AND part_index=$2',[file.id,index]);
   if(existing.rowCount&&existing.rows[0].sha256!==digest)throw bad('El bloque ya existe con otro contenido',409);
   if(!existing.rowCount){if(locked.status!=='pending')throw bad('El archivo ya está completo',409);
    await client.query('INSERT INTO acsa_binary_chunks(sha256,bytes,byte_length) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[digest,bytes,bytes.length]);
    await client.query('INSERT INTO acsa_file_parts(file_id,part_index,sha256) VALUES($1,$2,$3)',[file.id,index,digest]);}
   await client.query('COMMIT');return digest}catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}
 },
 async fileComplete(file){
  const client=await pool.connect();
  try{await client.query('BEGIN');
   const {rows}=await client.query('SELECT p.part_index,b.bytes FROM acsa_file_parts p JOIN acsa_binary_chunks b ON b.sha256=p.sha256 WHERE p.file_id=$1 ORDER BY p.part_index',[file.id]);
   if(rows.length!==file.chunk_count||rows.some((p,i)=>p.part_index!==i))throw bad('Faltan bloques del archivo',409);
   const bytes=Buffer.concat(rows.map(x=>x.bytes));if(bytes.length!==Number(file.byte_length)||createHash('sha256').update(bytes).digest('hex')!==file.sha256)throw bad('La huella del archivo no coincide',409);
   await client.query("UPDATE acsa_files SET status='complete',completed_at=COALESCE(completed_at,now()) WHERE id=$1",[file.id]);
   await client.query("INSERT INTO acsa_file_events(file_id,actor_uid,action,sha256) VALUES($1,$2,'complete',$3) ON CONFLICT DO NOTHING",[file.id,BRIDGE_OWNER,file.sha256]);
   await client.query('COMMIT');return file.id}catch(e){await client.query('ROLLBACK');throw e}finally{client.release()}
 },
 async query(collection,field,cmp,value,limit){const op=cmp==='eq'?'=':'<';const r=await pool.query(`SELECT document_id,data FROM acsa_documents WHERE collection_path=$1 AND data->>$2 ${op} $3 ORDER BY document_id LIMIT $4`,[collection,field,value,limit]);return r.rows.map(x=>({id:x.document_id,data:x.data}))}
}}

export async function handleMailApi({req,res,url,pool,body,send,env=process.env,store=null}){
 if(url.pathname!=='/api/mail/bridge')return false;
 if(req.method!=='POST'){send(res,405,{error:'Method not allowed'});return true}
 if(!secretOk(req.headers['x-acsa-mail-secret'],env.MAIL_BRIDGE_SECRET)){send(res,401,{error:'Clave del puente de correo inválida o no configurada'});return true}
 let input;try{input=await body(req)}catch{send(res,400,{error:'Solicitud inválida'});return true}
 try{send(res,200,await mailOperation(store||neonMailStore(pool),input))}
 catch(e){if(!e.status)console.error('Puente de correo',{op:input?.op,collection:input?.collection,code:e.code,message:String(e.message||'').slice(0,200)});send(res,e.status||500,{error:e.status?e.message:'Error interno del puente de correo'})}
 return true;
}
