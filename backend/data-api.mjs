import {readFirma} from './firma-api.mjs';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {canonicalData} from './data-codec.mjs';
// Igualdad de datos que no distingue la cantidad de decimales de una marca de tiempo.
const same=(a,b)=>isDeepStrictEqual(canonicalData(a),canonicalData(b));
import {resolveServerValues,timestamp} from './data-codec.mjs';
import {requireRead,validateDocument,fail} from './data-policy.mjs';

const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const stable=x=>Array.isArray(x)?x.map(stable):object(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const hash=x=>createHash('sha256').update(JSON.stringify(stable(x))).digest('hex');
const merge=(a,b)=>{const out={...a};for(const [k,v] of Object.entries(b)){out[k]=object(v)&&object(out[k])&&!Object.keys(v).some(k=>k.startsWith('__acsa'))?merge(out[k],v):v;}return out;};
const validPart=s=>typeof s==='string'&&s.length>0&&s.length<=500&&!s.includes('/')&&!/[\u0000-\u001f]/.test(s);
const path=(collection,id)=>collection+'/'+id;
const writeCollections=new Set(['qualityRecords','qualityRequirements','vidaUtilReportes','vidaUtilLevantamientos','documentosGenerados','aqlInspections','qualityEvidence','piscinasEventos','nscEventos','borradoresUsuarios','receptionAnalyses','receptionImports','receptionOriginals','appErrors']);
const owned=new Set(['qualityRecords','qualityRequirements','vidaUtilReportes','vidaUtilLevantamientos','documentosGenerados','aqlInspections','receptionOriginals']);
const tracked=new Set(['qualityRecords','qualityEvidence','aqlInspections']);

function wireRecord(row){return {id:row.document_id,data:row.data,version:Number(row.version),u:row.updated_at?new Date(row.updated_at).toISOString():undefined};}
async function expandParts(client,rows){
 const refs=[...new Set(rows.map(r=>r.data?.data?.__acsaBlobRef).filter(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)))];
 if(!refs.length)return rows;
 const {rows:blobs}=await client.query('SELECT sha256,bytes FROM acsa_binary_chunks WHERE sha256=ANY($1::text[])',[refs]);
 const byHash=new Map(blobs.map(b=>[b.sha256,b.bytes.toString('base64')]));
 return rows.map(r=>{const ref=r.data?.data?.__acsaBlobRef;if(!ref)return r;if(!byHash.has(ref))fail('Archived file part unavailable',503);return {...r,data:{...r.data,data:byHash.get(ref)}};});
}
function metadata(collection,id,before,data,user,now){
 const out=resolveServerValues(data,now);
 if(collection==='borradoresUsuarios')return {...out,usuario:user.email,actualizadoEn:timestamp(now)};
 if(owned.has(collection)){
  if(before){for(const key of ['ownerUid','createdBy','createdAtServer']){if(Object.hasOwn(out,key)&&Object.hasOwn(before,key)&&!same(out[key],before[key])){
    // Older clients explicitly send a server timestamp when metadata was absent;
    // existing author metadata is never replaced by a fresh timestamp.
    if(key!=='createdAtServer')fail('Protected author metadata',403);
   }if(Object.hasOwn(before,key))out[key]=before[key];}
   if(!out.createdAtServer)out.createdAtServer=timestamp(now);
  }else{out.ownerUid=user.uid;out.createdBy=user.email;out.createdAtServer=timestamp(now);}
  out.updatedBy=user.email;out.updatedAtServer=timestamp(now);
 }
 if(collection==='qualityRecords'||collection==='aqlInspections'){
  out.id=id;
  if(collection==='aqlInspections')out.user=user.email;
  out.lastAuditId=id+'__r'+out.revision;
 }
 if(collection==='piscinasEventos'||collection==='nscEventos'){out.owner=user.uid;out.createdAtServer=timestamp(now);}
 if(collection==='qualityEvidence'){
  if(!before){out.id=id;out.ownerUid=user.uid;out.createdBy=user.email;out.createdAtServer=timestamp(now);out.status='respaldada';}
  else{out.removedAt=timestamp(now);out.removedBy=user.email;out.lastAuditId=typeof out.lastAuditId==='string'?out.lastAuditId:id+'__v'+Date.parse(now);}
 }
 return out;
}

async function commit(pool,user,input,readProfile){
 if(!Array.isArray(input.operations)||!input.operations.length||input.operations.length>50)fail('A commit requires 1–50 operations');
 const operations=input.operations,checks=input.checks||[];
 if(!Array.isArray(checks)||checks.length>100)fail('Invalid transaction read set');
 const seen=new Set();
 for(const op of [...operations,...checks]){
  if(!object(op)||!validPart(op.collection)||!validPart(op.id)||!Number.isSafeInteger(op.version)||op.version<0)fail('Invalid document operation');
 }
 for(const op of operations)if(!['qualityAudit',...writeCollections].includes(op.collection))fail('Collection is not writable',403);
 for(const op of operations){const key=path(op.collection,op.id);if(seen.has(key))fail('Duplicate document mutation');seen.add(key);if(op.op!=='set'||!object(op.data))fail('Only document sets are supported');}
 // Firma personal con PIN (BRC): el servidor valida la firma de turno y deja solo el nombre; nadie puede escribir «firmadoPor» a mano.
 for(const op of operations){const f=readFirma(op.data._firma,user);delete op.data._firma;delete op.data.firmadoPor;delete op.data.firmanteId;if(f&&['qualityAudit','piscinasEventos'].includes(op.collection)){op.data.firmadoPor=f.nombre;op.data.firmanteId=f.id;}}
 const requestHash=hash({operations,checks}),client=await pool.connect();
 try{
  await client.query('BEGIN ISOLATION LEVEL SERIALIZABLE');
  await client.query("SET LOCAL statement_timeout='15s'");
  await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[user.uid+':'+requestHash]);
  const prior=await client.query('SELECT response FROM acsa_data_commits WHERE actor_uid=$1 AND request_sha256=$2',[user.uid,requestHash]);
  if(prior.rowCount){await client.query('COMMIT');return prior.rows[0].response;}
  for(const key of [...new Set([...operations,...checks].map(op=>path(op.collection,op.id)))].sort())await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[key]);
  const loaded=new Map(),pending=new Map(),now=new Date().toISOString();
  const load=async(collection,id)=>{const key=path(collection,id);if(!loaded.has(key)){const r=await client.query('SELECT * FROM acsa_documents WHERE collection_path=$1 AND document_id=$2',[collection,id]);loaded.set(key,r.rows[0]||null);}return loaded.get(key);};
  for(const op of [...operations,...checks]){
   requireRead(op.collection,user,op.id);
   const row=await load(op.collection,op.id);
   if(Number(row?.version||0)!==op.version)fail('Document version conflict',409);
  }
  for(const op of operations){
   if(op.collection==='qualityAudit')continue;
   const before=await load(op.collection,op.id),raw=op.merge&&before?merge(before.data,op.data):op.data;
   pending.set(path(op.collection,op.id),{op,before,data:metadata(op.collection,op.id,before?.data,raw,user,now),version:op.version+1});
  }
  const lookup=async(collection,id)=>{if(collection==='usuariosAutorizados'){if(user.role!=='administrador')fail('Administrator required',403);return readProfile?.(id);}const key=path(collection,id);return pending.get(key)?.data||(await load(collection,id))?.data||null;};
  for(const change of pending.values()){
   await validateDocument({collection:change.op.collection,id:change.op.id,before:change.before?.data||null,data:change.data,user,lookup,now});
   if(Buffer.byteLength(JSON.stringify(change.data),'utf8')>1048576)fail('Document exceeds 1 MiB',413);
   if(change.op.collection==='qualityEvidence'&&!change.before){
    const id=change.data.storageRef.slice(5);
    const {rows:[file]}=await client.query('SELECT owner_uid,parent_collection,parent_id,status FROM acsa_files WHERE id=$1',[id]);
    if(!file||file.status!=='complete'||file.parent_collection!==change.data.entityCollection||file.parent_id!==change.data.entityId||file.owner_uid!==user.uid)fail('Evidence file does not belong to this record',403);
   }
  }
  const auditOps=operations.filter(op=>op.collection==='qualityAudit');
  const generated=[];
  for(const change of pending.values()){
   if(!tracked.has(change.op.collection))continue;
   const {op,data,before}=change;
   const candidate=auditOps.find(a=>a.id===data.lastAuditId&&a.data.entityCollection===op.collection&&a.data.entityId===op.id);
   let action;
   if(op.collection==='qualityRecords')action=!before?'creación':data.estado==='Anulado'?'anulación':before.data.estado!==data.estado?'cambio_estado':'actualización';
   else if(op.collection==='aqlInspections')action='creación de inspección AQL';
   else if(before)action='retiro de evidencia';else continue;
   if(!validPart(data.lastAuditId))fail('Invalid audit reference');
   const audit={id:data.lastAuditId,entityCollection:op.collection,entityId:op.id,entityRevision:data.revision||change.version,action,atClient:now,atServer:timestamp(now),byUid:user.uid,by:user.email,byName:user.email,role:user.role,fromState:before?.data.estado||'',toState:data.estado||'',reason:String(data.motivoAnulacion||data.removeReason||candidate?.data.reason||'').slice(0,1000)};
   if(candidate?.data.firmadoPor){audit.firmadoPor=candidate.data.firmadoPor;audit.firmanteId=candidate.data.firmanteId;}
   if(op.collection==='qualityRecords'&&before)audit.changes=fieldChanges(before.data,data);
   // BRC 3.3: una modificación sin motivo queda marcada como tal en el historial (la app ya lo exige; esto cubre equipos con versión antigua).
   if(op.collection==='qualityRecords'&&before&&['actualización','cambio_estado'].includes(action)&&!audit.reason.trim()&&audit.changes?.length)audit.reason='Motivo no informado (equipo con versión anterior de la app)';
   if(op.collection==='aqlInspections')Object.assign(audit,{product:data.product,batch:data.batch,result:data.overall});
   if(op.collection==='qualityEvidence'&&conformParent(await lookup(data.entityCollection,data.entityId)))audit.scope='excepcion-conforme';
   if(await load('qualityAudit',audit.id))fail('Audit event already exists',409);
   generated.push({op:{collection:'qualityAudit',id:audit.id},data:audit,version:1,before:null});
  }
  for(const op of auditOps){
   if(generated.some(x=>x.op.id===op.id))continue;
   if(!['administrador','calidad'].includes(user.role)||tracked.has(op.data.entityCollection)||op.version!==0||!['qualityRequirements','vidaUtilReportes','vidaUtilLevantamientos','documentosGenerados','piscinasEventos','usuariosAutorizados'].includes(op.data.entityCollection))fail('Audit events must accompany their mutation',403);
   const entity=await lookup(op.data.entityCollection,op.data.entityId);if(!entity)fail('Audit entity does not exist',409);
   generated.push({op,data:{id:op.id,entityCollection:op.data.entityCollection,entityId:op.data.entityId,action:'nota de operador',requestedAction:String(op.data.action||'').slice(0,200),reason:String(op.data.reason||'').slice(0,1000),atClient:now,atServer:timestamp(now),byUid:user.uid,by:user.email,byName:user.email,role:user.role},version:1,before:null});
  }
  const results=[];
  for(const change of [...pending.values(),...generated]){
   const {op,data,version,before}=change;
   await client.query('INSERT INTO acsa_documents(collection_path,document_id,data,owner_uid,version) VALUES($1,$2,$3,$4,$5) ON CONFLICT(collection_path,document_id) DO UPDATE SET data=EXCLUDED.data,owner_uid=EXCLUDED.owner_uid,version=EXCLUDED.version,updated_at=now()',[op.collection,op.id,JSON.stringify(data),data.ownerUid||data.owner||null,version]);
   await client.query('INSERT INTO acsa_document_events(collection_path,document_id,version,actor_uid,actor_email,actor_role,action,before_data,after_data) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',[op.collection,op.id,version,user.uid,user.email,user.role,before?'update':'create',before?JSON.stringify(before.data):null,JSON.stringify(data)]);
   results.push({collection:op.collection,id:op.id,version,data});
  }
  const response={documents:results};
  await client.query('INSERT INTO acsa_data_commits(actor_uid,request_sha256,response) VALUES($1,$2,$3)',[user.uid,requestHash,JSON.stringify(response)]);
  await client.query('COMMIT');return response;
 }catch(error){await client.query('ROLLBACK');if(['40001','40P01','23505'].includes(error.code))fail('Concurrent document conflict',409);throw error;}finally{client.release();}
}
const conformParent=parent=>parent?.conformado===true||['Conforme','Conforme con observación'].includes(parent?.estado);

// Campos modificados (valor anterior → nuevo) calculados en el servidor: el cliente no puede omitirlos ni falsearlos.
const AUDIT_SKIP=new Set(['revision','lastAuditId','updatedAt','updatedAtServer','updatedBy','updatedByName','createdAtServer','_isNew','_needsServerCreated']);
const auditValue=v=>v===undefined||v===null?'':typeof v==='object'?JSON.stringify(v).slice(0,200):String(v).slice(0,200);
export function fieldChanges(before={},after={}){const keys=[...new Set([...Object.keys(before||{}),...Object.keys(after||{})])].filter(k=>!AUDIT_SKIP.has(k)).sort();const out=[];for(const k of keys){const a=auditValue(before?.[k]),b=auditValue(after?.[k]);if(a!==b)out.push({field:k,before:a,after:b});if(out.length>=60)break}return out}
export async function handleDataApi({req,res,url,pool,user,body,send,readProfile}){
 if(url.pathname==='/api/data/commit'&&req.method==='POST'){send(res,200,await commit(pool,user,await body(req),readProfile));return true;}
 const match=/^\/api\/data\/([^/]+)(?:\/([^/]+))?$/.exec(url.pathname);
 if(!match)return false;
 if(req.method!=='GET'){send(res,405,{error:'Method not allowed'});return true;}
 let collection,id;try{collection=decodeURIComponent(match[1]);id=match[2]?decodeURIComponent(match[2]):undefined;}catch{fail('Invalid document route');}
 if((!validPart(collection)&&!/^qualityFiles\/[^/]+\/chunks$/.test(collection)&&!/^records\/[^/]+\/assets$/.test(collection))||(id!==undefined&&!validPart(id)))fail('Invalid document path');
 requireRead(collection,user,id);
 if(id!==undefined){const {rows}=await pool.query('SELECT * FROM acsa_documents WHERE collection_path=$1 AND document_id=$2',[collection,id]);const expanded=await expandParts(pool,rows);send(res,200,{document:expanded[0]?wireRecord(expanded[0]):null});return true;}
 const after=url.searchParams.get('after')||'',limit=Math.min(Number(url.searchParams.get('limit')||100),100);
 // Lectura incremental: con «since» solo vuelve lo creado o cambiado después de esa hora (ahorra cupo de la base).
 const sinceRaw=url.searchParams.get('since');const since=sinceRaw&&!Number.isNaN(Date.parse(sinceRaw))?new Date(sinceRaw).toISOString():null;
 if(!Number.isInteger(limit)||limit<1||after.length>500)fail('Invalid pagination');
 // Filtro opcional por módulo y familia (solo piscinasEventos): vida útil abre solo lo suyo, por especie, sin traer congelado ni lo demás.
 const modulo=url.searchParams.get('modulo');const familiasRaw=url.searchParams.get('familias');
 if(modulo!==null&&(collection!=='piscinasEventos'||!/^[a-z0-9-]{1,40}$/.test(modulo)))fail('Invalid filter');
 const familias=familiasRaw===null?null:familiasRaw.split(',');
 if(familias&&(modulo===null||familias.length<1||familias.length>60||familias.some(f=>!/^[a-z0-9-]{1,60}$/.test(f))))fail('Invalid filter');
 const {rows}=await pool.query('SELECT * FROM acsa_documents WHERE collection_path=$1 AND document_id>$2 AND ($3::text IS NULL OR document_id=$3) AND ($5::timestamptz IS NULL OR updated_at>$5) AND ($6::text IS NULL OR data->>\'modulo\'=$6) AND ($7::text[] IS NULL OR data->\'data\'->>\'familia\'=ANY($7)) ORDER BY document_id LIMIT $4',[collection,after,collection==='borradoresUsuarios'?user.uid:null,limit+1,since,modulo,familias]);
 const candidates=await expandParts(pool,rows.slice(0,limit)),expanded=[];let bytes=0;
 for(const row of candidates){const size=Buffer.byteLength(JSON.stringify(row.data),'utf8');if(expanded.length&&bytes+size>2097152)break;expanded.push(row);bytes+=size;}
 const hasMore=rows.length>expanded.length;send(res,200,{documents:expanded.map(wireRecord),next:hasMore?expanded.at(-1).document_id:null});return true;
}
