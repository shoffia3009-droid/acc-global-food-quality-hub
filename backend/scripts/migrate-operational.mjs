import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual as same} from 'node:util';
import {Pool} from 'pg';
import {decodeFirestoreDocument} from '../data-codec.mjs';
const hash=value=>createHash('sha256').update(value).digest('hex');
const [directory,connectionFile,schemaFile,reportFile]=process.argv.slice(2);
assert.ok(directory&&connectionFile&&schemaFile&&reportFile,'snapshot connection schema report required');
const manifest=JSON.parse(await readFile(directory+'/manifest.json','utf8'));
assert.equal(manifest.project,'recepciones-despachos');assert.equal(manifest.database,'(default)');
const raw=await readFile(directory+'/documents.ndjson','utf8');assert.equal(hash(raw),manifest.sha256);
const lines=raw.trimEnd().split('\n');assert.equal(lines.length,manifest.documents);
const docs=lines.map(line=>({source:JSON.parse(line),sourceHash:hash(line)}));
const url=new URL((await readFile(connectionFile,'utf8')).trim());
assert.ok(['ep-wispy-hall-b5wjak1x.c-7.us-east-2.aws.neon.tech','ep-wispy-hall-b5wjak1x-pooler.c-7.us-east-2.aws.neon.tech'].includes(url.hostname));assert.equal(url.pathname,'/neondb');url.searchParams.delete('sslmode');
const pool=new Pool({connectionString:url.toString(),ssl:{rejectUnauthorized:true},max:1,connectionTimeoutMillis:15000});const client=await pool.connect();
const originalPrefix='projects/recepciones-despachos/databases/(default)/documents/';
const prepared=[],binary=new Map(),skippedFixtures=[];
for(const {source,sourceHash} of docs){
 assert.ok(source.name.startsWith(originalPrefix));const pieces=source.name.slice(originalPrefix.length).split('/'),id=pieces.pop(),collection=pieces.join('/');
 const data=decodeFirestoreDocument(source);
 if(collection==='usuariosAutorizados'&&String(data.uid||'').startsWith('synthetic-acsa-')&&data.testFixture){skippedFixtures.push(id);continue;}
 if(/^qualityFiles\/[^/]+\/chunks$/.test(collection)){
  assert.equal(typeof data.data,'string');const bytes=Buffer.from(data.data,'base64');assert.equal(bytes.toString('base64'),data.data,'Noncanonical base64 source');
  const digest=hash(bytes);binary.set(digest,bytes);data.data={__acsaBlobRef:digest};
 }
 prepared.push({collection,id,data,sourceHash,sourceUpdated:source.updateTime,owner:data.ownerUid||data.owner||null});
}
let created=0,verified=0;
try{
 await client.query('BEGIN');await client.query(await readFile(schemaFile,'utf8'));
 for(const [digest,bytes] of binary){
  await client.query('INSERT INTO acsa_binary_chunks(sha256,bytes,byte_length) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[digest,bytes,bytes.length]);
  const {rows:[stored]}=await client.query('SELECT bytes,byte_length FROM acsa_binary_chunks WHERE sha256=$1',[digest]);assert.equal(stored.byte_length,bytes.length);assert.equal(hash(stored.bytes),digest);assert.ok(stored.bytes.equals(bytes));
 }
 for(const record of prepared){
  const inserted=await client.query('INSERT INTO acsa_documents(collection_path,document_id,data,owner_uid,source_snapshot,source_document_sha256,source_updated_at) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING',[record.collection,record.id,JSON.stringify(record.data),record.owner,manifest.sha256,record.sourceHash,record.sourceUpdated]);created+=inserted.rowCount;
  const {rows:[stored]}=await client.query('SELECT data,version FROM acsa_documents WHERE collection_path=$1 AND document_id=$2',[record.collection,record.id]);assert.ok(same(stored.data,record.data),'Operational content differs: '+record.collection+'/'+record.id);assert.equal(Number(stored.version),1,'Refusing to replace an application edit');verified++;
  if(verified%200===0)console.log(JSON.stringify({verified,total:prepared.length}));
 }
 // An explicit, reversible recovery overlay retains the incomplete source unchanged.
 const files=prepared.filter(d=>d.collection==='qualityFiles'),parts=prepared.filter(d=>/^qualityFiles\/[^/]+\/chunks$/.test(d.collection)),complete=[],gaps=[];
 for(const file of files){const rows=parts.filter(p=>p.collection==='qualityFiles/'+file.id+'/chunks').sort((a,b)=>a.data.i-b.data.i);if(rows.length!==Number(file.data.chunkCount)){gaps.push(file);continue;}const bytes=Buffer.from(rows.map(p=>binary.get(p.data.data.__acsaBlobRef).toString('base64')).join(''),'base64');assert.equal(bytes.length,Number(file.data.size));complete.push({id:file.id,name:file.data.originalName||file.data.name,size:bytes.length,sha256:hash(bytes)});}
 const recoveries=[],unavailable=[];
 for(const file of gaps){const candidates=complete.filter(c=>c.name===(file.data.originalName||file.data.name)&&c.size===Number(file.data.size));const digests=new Set(candidates.map(x=>x.sha256));if(candidates.length&&digests.size===1){const candidate=candidates.sort((a,b)=>a.id.localeCompare(b.id))[0];await client.query('INSERT INTO acsa_file_recoveries(source_file_id,candidate_file_id,sha256,method,source_snapshot) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',[file.id,candidate.id,candidate.sha256,'same filename and byte length; all complete candidates share one SHA-256',manifest.sha256]);recoveries.push({sourceFileId:file.id,candidateFileId:candidate.id,sha256:candidate.sha256,candidates:candidates.length,method:'documented recovery overlay; original incomplete source retained'});}else unavailable.push({fileId:file.id,name:file.data.originalName||file.data.name,declaredBytes:file.data.size});}
 await client.query('COMMIT');const report={status:'verified-operational-import',snapshot:manifest.sha256,readTime:manifest.readTime,sourceDocuments:manifest.documents,skippedSyntheticProfiles:skippedFixtures.length,operationalDocuments:prepared.length,newRows:created,verifiedDocuments:verified,contentMismatches:0,uniqueBinaryParts:binary.size,completeHistoricalFiles:complete.length,recoveries,unavailable,sourceUnmodified:true,branch:'br-green-glitter-b5qv2nyq',completedAt:new Date().toISOString()};await writeFile(reportFile,JSON.stringify(report,null,2));console.log(JSON.stringify({...report,recoveries:recoveries.length}));
}catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();await pool.end();}
