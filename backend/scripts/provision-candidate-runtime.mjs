import assert from 'node:assert/strict';import {randomBytes} from 'node:crypto';import {readFile,writeFile} from 'node:fs/promises';import {Pool} from 'pg';import {migrationTarget} from './migration-target.mjs';
const [ownerConnectionFile,runtimeConnectionFile,reportFile]=process.argv.slice(2);assert.ok(ownerConnectionFile&&runtimeConnectionFile&&reportFile);
const owner=new URL((await readFile(ownerConnectionFile,'utf8')).trim());const target=migrationTarget(owner);assert.equal(target.branch,'br-hidden-math-b5i7ij0w');owner.searchParams.delete('sslmode');
const pool=new Pool({connectionString:owner.href,ssl:{rejectUnauthorized:true},max:1});
const role='acsa_candidate_runtime',password=randomBytes(32).toString('hex');
try{assert.equal((await pool.query('SELECT 1 FROM pg_roles WHERE rolname=$1',[role])).rowCount,0,'Existing role: do not rotate its credential automatically');
await pool.query('BEGIN');
await pool.query(`CREATE ROLE ${role} LOGIN PASSWORD '${password}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOINHERIT NOBYPASSRLS`);
const grants=(await readFile(new URL('../migrations/004_runtime_privileges.sql',import.meta.url),'utf8')).replaceAll('acsa_preview_runtime',role);await pool.query(grants);
const {rows:[permissions]}=await pool.query("SELECT rolcreatedb,rolcreaterole,rolbypassrls,rolsuper,has_schema_privilege(rolname,'public','CREATE') AS schema_create,has_table_privilege(rolname,'acsa_source_documents','SELECT') AS source_archive_read,has_table_privilege(rolname,'acsa_document_events','UPDATE') AS audit_update FROM pg_roles WHERE rolname=$1",[role]);
for(const value of Object.values(permissions))assert.equal(value,false,'Excess application privilege');
const runtime=new URL(owner.href);runtime.username=role;runtime.password=password;runtime.searchParams.set('sslmode','require');await writeFile(runtimeConnectionFile,runtime.href,{flag:'wx'});await pool.query('COMMIT');
await writeFile(reportFile,JSON.stringify({project:target.project,branch:target.branch,role,permissions,scope:'clean isolated release candidate only',productionActivated:false,at:new Date().toISOString()},null,2));console.log(JSON.stringify({branch:target.branch,role,permissions}));
}catch(error){await pool.query('ROLLBACK').catch(()=>{});throw error;}finally{await pool.end();}
