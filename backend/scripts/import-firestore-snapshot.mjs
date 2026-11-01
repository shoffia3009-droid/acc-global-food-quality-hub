// Import a previously exported, consistent typed Firestore snapshot into the isolated Neon branch.
// Never modifies Firestore. One transaction; existing snapshot rows are compared, not overwritten.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Pool} from 'pg';
const hash=value=>createHash('sha256').update(value).digest('hex');
const [snapshotDir,connectionFile,schemaFile,reportFile]=process.argv.slice(2);
assert.ok(snapshotDir&&connectionFile&&schemaFile&&reportFile,'snapshotDir connectionFile schemaFile reportFile required');
const manifest=JSON.parse(await readFile(snapshotDir+'/manifest.json','utf8'));
assert.equal(manifest.project,'recepciones-despachos');
assert.equal(manifest.database,'(default)');
const raw=await readFile(snapshotDir+'/documents.ndjson','utf8');
assert.equal(hash(raw),manifest.sha256,'Snapshot file hash mismatch');
assert.equal(Buffer.byteLength(raw),manifest.bytes);
const lines=raw.trimEnd().split('\n');
assert.equal(lines.length,manifest.documents);
const paths=new Set();
for(const line of lines){const doc=JSON.parse(line);assert.ok(doc.name.startsWith('projects/recepciones-despachos/databases/(default)/documents/'));assert.ok(doc.updateTime);assert.ok(!paths.has(doc.name),'Duplicate source path');paths.add(doc.name);}
const url=new URL((await readFile(connectionFile,'utf8')).trim());
assert.ok(['ep-wispy-hall-b5wjak1x.c-7.us-east-2.aws.neon.tech','ep-wispy-hall-b5wjak1x-pooler.c-7.us-east-2.aws.neon.tech'].includes(url.hostname),'Refusing other Neon endpoint');
assert.equal(url.pathname,'/neondb');
url.searchParams.delete('sslmode');
const pool=new Pool({connectionString:url.toString(),ssl:{rejectUnauthorized:true},max:1,connectionTimeoutMillis:15000});
const client=await pool.connect();
let imported=0,verified=0;
try{
 await client.query('BEGIN');
 await client.query(await readFile(schemaFile,'utf8'));
 await client.query('INSERT INTO acsa_migration_snapshots(snapshot_sha256,source_project,source_database,read_time,document_count,source_bytes) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING',[manifest.sha256,manifest.project,manifest.database,manifest.readTime,manifest.documents,manifest.bytes]);
 const {rows:[snapshot]}=await client.query('SELECT source_project,source_database,read_time,document_count,source_bytes FROM acsa_migration_snapshots WHERE snapshot_sha256=$1',[manifest.sha256]);
 assert.equal(snapshot.source_project,manifest.project);assert.equal(snapshot.source_database,manifest.database);assert.equal(snapshot.read_time.toISOString(),manifest.readTime);assert.equal(snapshot.document_count,manifest.documents);assert.equal(Number(snapshot.source_bytes),manifest.bytes);
 for(let i=0;i<lines.length;i+=10){
  const batch=lines.slice(i,i+10).map(line=>({name:JSON.parse(line).name,raw:line,sha:hash(line)}));
  const result=await client.query('INSERT INTO acsa_source_documents(snapshot_sha256,document_path,raw_document,document_sha256) SELECT $1,x.path,x.raw,x.sha FROM unnest($2::text[],$3::text[],$4::text[]) AS x(path,raw,sha) ON CONFLICT DO NOTHING',[manifest.sha256,batch.map(x=>x.name),batch.map(x=>x.raw),batch.map(x=>x.sha)]);
  imported+=result.rowCount;
  const {rows}=await client.query('SELECT document_path,raw_document,document_sha256 FROM acsa_source_documents WHERE snapshot_sha256=$1 AND document_path=ANY($2::text[])',[manifest.sha256,batch.map(x=>x.name)]);
  assert.equal(rows.length,batch.length);const byPath=new Map(rows.map(x=>[x.document_path,x]));
  for(const original of batch){const stored=byPath.get(original.name);assert.equal(stored.raw_document,original.raw,'Content mismatch');assert.equal(stored.document_sha256,original.sha);assert.equal(hash(stored.raw_document),original.sha);verified++;}
  if(verified%200===0)console.log(JSON.stringify({verified,total:manifest.documents}));
 }
 const {rows:[count]}=await client.query('SELECT count(*)::integer AS count FROM acsa_source_documents WHERE snapshot_sha256=$1',[manifest.sha256]);assert.equal(count.count,manifest.documents);
 await client.query('COMMIT');
 const report={status:'verified-isolated-archive',snapshotSha256:manifest.sha256,sourceProject:manifest.project,sourceDatabase:manifest.database,sourceReadTime:manifest.readTime,neonProject:'little-butterfly-93755451',neonBranch:'br-green-glitter-b5qv2nyq',documents:manifest.documents,sourceBytes:manifest.bytes,newRows:imported,verifiedDocuments:verified,contentMismatches:0,missingDocuments:0,completedAt:new Date().toISOString(),scope:'Lossless typed source archive only; application cutover and operational migration pending'};
 await writeFile(reportFile,JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();await pool.end();}
