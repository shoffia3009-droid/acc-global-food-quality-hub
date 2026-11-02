import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,relative,isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';
import {Pool} from 'pg';
const [manifestPath,sourceRoot,connectionFile,reportPath]=process.argv.slice(2);
const manifest=JSON.parse(await readFile(manifestPath,'utf8'));
const url=new URL((await readFile(connectionFile,'utf8')).trim());
assert.ok(url.hostname.startsWith('ep-wispy-hall-b5wjak1x'));assert.equal(url.pathname,'/neondb');url.searchParams.delete('sslmode');
const pool=new Pool({connectionString:url.toString(),ssl:{rejectUnauthorized:true},max:1});const c=await pool.connect();const report=[];
const hash=b=>createHash('sha256').update(b).digest('hex');
try { await c.query('BEGIN');
for(const entry of manifest){
 const local=resolve(sourceRoot,entry.localPath);const localRelative=relative(resolve(sourceRoot),local);assert.ok(localRelative&&!localRelative.startsWith('..')&&!isAbsolute(localRelative));
 const bytes=await readFile(local);assert.equal(bytes.length,entry.bytes);assert.equal(hash(bytes),entry.sha256);assert.equal(bytes.subarray(0,2).toString(),'PK');
 const {rows:[doc]}=await c.query("SELECT * FROM acsa_documents WHERE collection_path='qualityEvidence' AND document_id=$1 FOR UPDATE",[entry.evidenceId]);assert.ok(doc);
 const parentCollection=doc.data.entityCollection,parentId=doc.data.entityId;assert.ok(parentCollection&&parentId);
 const storagePath='migrated-evidence/'+entry.evidenceId+'/'+entry.name;
 const {rows:[file]}=await c.query("INSERT INTO acsa_files(parent_collection,parent_id,owner_uid,filename,content_type,storage_path,byte_length,sha256,chunk_count,status,completed_at) VALUES($1,$2,'migration:external-evidence',$3,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',$4,$5,$6,$7,'complete',now()) ON CONFLICT(owner_uid,storage_path,sha256) DO UPDATE SET storage_path=EXCLUDED.storage_path RETURNING *",[parentCollection,parentId,entry.name,storagePath,bytes.length,entry.sha256,Math.ceil(bytes.length/262144)]);
 for(let offset=0,index=0;offset<bytes.length;offset+=262144,index++){const chunk=bytes.subarray(offset,offset+262144),digest=hash(chunk);await c.query('INSERT INTO acsa_binary_chunks(sha256,bytes,byte_length) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[digest,chunk,chunk.length]);await c.query('INSERT INTO acsa_file_parts(file_id,part_index,sha256) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[file.id,index,digest]);}
 const {rows:parts}=await c.query('SELECT b.bytes FROM acsa_file_parts p JOIN acsa_binary_chunks b ON b.sha256=p.sha256 WHERE p.file_id=$1 ORDER BY p.part_index',[file.id]);const reconstructed=Buffer.concat(parts.map(x=>x.bytes));assert.ok(bytes.equals(reconstructed));
 if(doc.data.storageRef!=='neon:'+file.id){const after={...doc.data,storageRef:'neon:'+file.id,storageProvider:'neon',driveFileId:'',driveUrl:'',legacySource:{storageRef:doc.data.storageRef||null,driveFileId:doc.data.driveFileId||null,driveUrl:doc.data.driveUrl||null},migrationSha256:entry.sha256};await c.query("UPDATE acsa_documents SET data=$2,version=version+1,updated_at=now() WHERE collection_path='qualityEvidence' AND document_id=$1",[entry.evidenceId,JSON.stringify(after)]);await c.query("INSERT INTO acsa_document_events(collection_path,document_id,version,actor_uid,actor_email,actor_role,action,before_data,after_data) VALUES('qualityEvidence',$1,$2,'migration:external-evidence','migration@internal.invalid','migration','external-file-preserved',$3,$4)",[entry.evidenceId,Number(doc.version)+1,JSON.stringify(doc.data),JSON.stringify(after)]);}
 await c.query("INSERT INTO acsa_file_events(file_id,actor_uid,action,sha256) VALUES($1,'migration:external-evidence','complete',$2) ON CONFLICT DO NOTHING",[file.id,entry.sha256]);report.push({evidenceId:entry.evidenceId,fileId:file.id,bytes:bytes.length,sha256:entry.sha256,verified:true});
}
await c.query('COMMIT');await writeFile(reportPath,JSON.stringify({status:'verified',files:report,sourceUnmodified:true,completedAt:new Date().toISOString()},null,2));console.log(JSON.stringify({verifiedFiles:report.length,byteMismatches:0}));
}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();await pool.end();}
