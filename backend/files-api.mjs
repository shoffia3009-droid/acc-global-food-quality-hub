import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {requireRead,fail} from './data-policy.mjs';
const CHUNK=262144,MAX=20971520;
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const writer=user=>['administrador','calidad'].includes(user.role);
const uuid=s=>/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(s);
const mime=new Set(['image/jpeg','image/png','image/webp','application/pdf','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/msword','text/plain','application/octet-stream']);
async function parent(pool,collection,id,user,edit=false){
 requireRead(collection,user,id);
 const {rows:[row]}=await pool.query('SELECT data FROM acsa_documents WHERE collection_path=$1 AND document_id=$2',[collection,id]);
 if(!row)fail('File parent not found',404);
 if(edit){
  if(!writer(user))fail('Read-only role',403);
  if(!['qualityRecords','qualityRequirements','vidaUtilLevantamientos','aqlInspections','piscinasEventos','documentosGenerados','receptionOriginals'].includes(collection))fail('Files are not supported for this parent',403);
  const data=row.data;
  if(collection==='qualityRecords'&&['Despachado','Anulado'].includes(data.estado))fail('Closed record files are immutable',409);
  const team=['qualityRecords','qualityRequirements','vidaUtilLevantamientos'].includes(collection);
  if(!team&&user.role!=='administrador'&&(data.ownerUid||data.owner)!==user.uid)fail('File parent owner required',403);
 }
 return row.data;
}
async function download(res,bytes,filename,contentType,headers={}){
 res.writeHead(200,{'content-type':mime.has(contentType)?contentType:'application/octet-stream','content-disposition':"attachment; filename=archivo; filename*=UTF-8''"+encodeURIComponent(filename).replace(/'/g,'%27'),'x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; sandbox",'cache-control':'no-store','x-acsa-sha256':sha(bytes),'access-control-expose-headers':'X-ACSA-SHA256, Content-Disposition, X-ACSA-Recovered-From',...headers});
 for(let offset=0;offset<bytes.length;offset+=CHUNK)if(!res.write(bytes.subarray(offset,offset+CHUNK)))await once(res,'drain');
 res.end();
}
async function legacy(pool,id,user){
 if(user.role!=='administrador')fail('Administrator required for unlinked historical files',403);
 const read=async key=>{const {rows:[metadata]}=await pool.query("SELECT data FROM acsa_documents WHERE collection_path='qualityFiles' AND document_id=$1",[key]);if(!metadata)return null;const {rows}=await pool.query("SELECT d.data,b.bytes FROM acsa_documents d LEFT JOIN acsa_binary_chunks b ON b.sha256=d.data->'data'->>'__acsaBlobRef' WHERE d.collection_path=$1 ORDER BY (d.data->>'i')::integer",['qualityFiles/'+key+'/chunks']);return {metadata:metadata.data,parts:rows};};
 let file=await read(id),recoveredFrom;
 if(!file)fail('Historical file not found',404);
 if(file.parts.length!==Number(file.metadata.chunkCount)){
  const {rows:[recovery]}=await pool.query('SELECT candidate_file_id,sha256 FROM acsa_file_recoveries WHERE source_file_id=$1',[id]);
  if(!recovery)fail('Historical source content is incomplete',410);
  const candidate=await read(recovery.candidate_file_id);
  if(!candidate||candidate.parts.length!==Number(candidate.metadata.chunkCount))fail('Historical recovery unavailable',503);
  file={metadata:file.metadata,parts:candidate.parts,expectedHash:recovery.sha256};recoveredFrom=recovery.candidate_file_id;
 }
 const bytes=Buffer.from(file.parts.map(p=>p.bytes?p.bytes.toString('base64'):p.data.data).join(''),'base64');
 if(bytes.length!==Number(file.metadata.size)||(file.expectedHash&&sha(bytes)!==file.expectedHash))fail('Historical file integrity mismatch',503);
 return {bytes,filename:file.metadata.originalName||file.metadata.name||'archivo',contentType:file.metadata.type,recoveredFrom};
}
export async function handleFilesApi({req,res,url,pool,user,body,send,cors={}}){
 if(url.pathname==='/api/files'&&req.method==='POST'){
  if(!writer(user))fail('Read-only role',403);
  const data=await body(req);
  if(typeof data.filename!=='string'||!data.filename.trim()||data.filename.length>250||/[\u0000-\u001f]/.test(data.filename)||!mime.has(data.contentType)||typeof data.storagePath!=='string'||!data.storagePath||data.storagePath.length>1000||!Number.isInteger(data.size)||data.size<1||data.size>MAX||!Number.isInteger(data.chunkCount)||data.chunkCount!==Math.ceil(data.size/CHUNK)||!/^[a-f0-9]{64}$/.test(data.sha256)||typeof data.parentCollection!=='string'||typeof data.parentId!=='string')fail('Invalid file metadata');
  await parent(pool,data.parentCollection,data.parentId,user,true);
  const client=await pool.connect();
  try{
   await client.query('BEGIN');
   const {rows:[file]}=await client.query('INSERT INTO acsa_files(parent_collection,parent_id,owner_uid,filename,content_type,storage_path,byte_length,sha256,chunk_count) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(owner_uid,storage_path,sha256) DO UPDATE SET storage_path=EXCLUDED.storage_path RETURNING *',[data.parentCollection,data.parentId,user.uid,data.filename,data.contentType,data.storagePath,data.size,data.sha256,data.chunkCount]);
   if(file.parent_collection!==data.parentCollection||file.parent_id!==data.parentId||file.byte_length!==data.size||file.chunk_count!==data.chunkCount)fail('File upload identity conflict',409);
   await client.query("INSERT INTO acsa_file_events(file_id,actor_uid,action,sha256) VALUES($1,$2,'initialize',$3) ON CONFLICT DO NOTHING",[file.id,user.uid,file.sha256]);
   await client.query('COMMIT');
   send(res,200,{file:{id:file.id,status:file.status,chunkSize:CHUNK,sha256:file.sha256}});return true;
  }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
 }
 const historical=/^\/api\/files\/legacy\/([A-Za-z0-9_-]{1,240})$/.exec(url.pathname);
 if(historical&&req.method==='GET'){const file=await legacy(pool,historical[1],user);await download(res,file.bytes,file.filename,file.contentType,{...cors,...(file.recoveredFrom?{'x-acsa-recovered-from':file.recoveredFrom}:{})});return true;}
 const match=/^\/api\/files\/([^/]+)(?:\/(complete|parts\/\d+))?$/.exec(url.pathname);
 if(!match)return false;
 if(!uuid(match[1]))fail('File not found',404);
 const {rows:[file]}=await pool.query('SELECT * FROM acsa_files WHERE id=$1',[match[1]]);
 if(!file)fail('File not found',404);
 if(req.method==='GET'&&!match[2]){
  await parent(pool,file.parent_collection,file.parent_id,user);
  if(file.status!=='complete')fail('File upload is not complete',409);
  const {rows}=await pool.query('SELECT b.bytes FROM acsa_file_parts p JOIN acsa_binary_chunks b ON b.sha256=p.sha256 WHERE p.file_id=$1 ORDER BY p.part_index',[file.id]);
  const bytes=Buffer.concat(rows.map(x=>x.bytes));
  if(rows.length!==file.chunk_count||bytes.length!==file.byte_length||sha(bytes)!==file.sha256)fail('File integrity mismatch',503);
  await download(res,bytes,file.filename,file.content_type,cors);return true;
 }
 if(!writer(user)||file.owner_uid!==user.uid)fail('File uploader required',403);
 await parent(pool,file.parent_collection,file.parent_id,user,true);
 const client=await pool.connect();
 try{
  await client.query('BEGIN');
  const {rows:[locked]}=await client.query('SELECT * FROM acsa_files WHERE id=$1 FOR UPDATE',[file.id]);
  if(match[2]?.startsWith('parts/')&&req.method==='PUT'){
   const index=Number(match[2].slice(6)),data=await body(req);
   if(!Number.isInteger(index)||index<0||index>=file.chunk_count||typeof data.base64!=='string'||data.base64.length>CHUNK*4/3+8||!/^[A-Za-z0-9+/]*={0,2}$/.test(data.base64))fail('Invalid file part');
   const bytes=Buffer.from(data.base64,'base64'),expected=index===file.chunk_count-1?file.byte_length-CHUNK*index:CHUNK;
   if(bytes.length!==expected||bytes.toString('base64')!==data.base64)fail('File part size or encoding mismatch');
   const digest=sha(bytes),existing=await client.query('SELECT sha256 FROM acsa_file_parts WHERE file_id=$1 AND part_index=$2',[file.id,index]);
   if(existing.rowCount&&existing.rows[0].sha256!==digest)fail('File parts cannot be overwritten',409);
   if(!existing.rowCount){if(locked.status!=='pending')fail('Complete file is immutable',409);await client.query('INSERT INTO acsa_binary_chunks(sha256,bytes,byte_length) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[digest,bytes,bytes.length]);await client.query('INSERT INTO acsa_file_parts(file_id,part_index,sha256) VALUES($1,$2,$3)',[file.id,index,digest]);}
   await client.query('COMMIT');send(res,200,{index,sha256:digest});return true;
  }
  if(match[2]==='complete'&&req.method==='POST'){
   const {rows}=await client.query('SELECT p.part_index,b.bytes FROM acsa_file_parts p JOIN acsa_binary_chunks b ON b.sha256=p.sha256 WHERE p.file_id=$1 ORDER BY p.part_index',[file.id]);
   if(rows.length!==file.chunk_count||rows.some((p,i)=>p.part_index!==i))fail('File parts missing',409);
   const bytes=Buffer.concat(rows.map(x=>x.bytes));if(bytes.length!==file.byte_length||sha(bytes)!==file.sha256)fail('File digest mismatch',409);
   await client.query("UPDATE acsa_files SET status='complete',completed_at=COALESCE(completed_at,now()) WHERE id=$1",[file.id]);
   await client.query("INSERT INTO acsa_file_events(file_id,actor_uid,action,sha256) VALUES($1,$2,'complete',$3) ON CONFLICT DO NOTHING",[file.id,user.uid,file.sha256]);
   await client.query('COMMIT');send(res,200,{storageRef:'neon:'+file.id,sha256:file.sha256,size:file.byte_length});return true;
  }
  await client.query('ROLLBACK');send(res,405,{error:'Method not allowed'});return true;
 }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
}

