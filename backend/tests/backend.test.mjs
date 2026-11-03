import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { Readable } from 'node:stream';
import { readFileSync } from 'node:fs';

// Only this test process substitutes external SDKs. Production imports stay intact.
const id = '00000000-0000-4000-8000-000000000001';
const state = { rows: [], audit: [], calls: [], verified: [], failAudit: false, dbDown: false, released: 0 };
globalThis.__acsaTest = state;
const copy = value => structuredClone(value);
state.query = async (sql, args = []) => {
  state.calls.push({ sql, args });
  if (state.dbDown) throw new Error('Synthetic database outage');
  if (sql === 'BEGIN') { state.snapshot = copy({ rows: state.rows, audit: state.audit }); return {}; }
  if (sql === 'ROLLBACK') { if (state.snapshot) Object.assign(state, copy(state.snapshot)); return {}; }
  if (sql === 'COMMIT') { state.snapshot = null; return {}; }
  if (sql.startsWith('SELECT 1')) return { rows: [{ connected: 1 }] };
  if (sql.startsWith('SELECT id,module')) {
    assert.match(sql, /created_by_uid = \$3/);
    assert.match(sql, /deleted_at IS NULL/);
    assert.match(sql, /LIMIT 200/);
    return { rows: copy(state.rows.filter(r => r.module === args[0] && !r.deleted_at && (args[1] === 'administrador' || r.created_by_uid === args[2]))) };
  }
  if (sql.startsWith('SELECT *')) {
    assert.match(sql, /FOR UPDATE/);
    const rows = state.rows.filter(r => r.id === args[0] && !r.deleted_at);
    return { rowCount: rows.length, rows: copy(rows) };
  }
  if (sql.startsWith('INSERT INTO acsa_records')) {
    const row = { id, module: args[0], form_code: args[1], lot: args[2], record_date: args[3], payload: JSON.parse(args[4]), status: args[5], created_by_uid: args[6], updated_by_uid: args[6], version: 1 };
    state.rows.push(row);
    return { rows: [copy(row)] };
  }
  if (sql.startsWith('UPDATE acsa_records')) {
    const row = state.rows.find(r => r.id === args[0]);
    Object.assign(row, { payload: JSON.parse(args[1]), updated_by_uid: args[2], version: row.version + 1 });
    return { rows: [copy(row)] };
  }
  if (sql.startsWith('INSERT INTO acsa_audit_events')) {
    if (state.failAudit) throw new Error('Synthetic audit failure');
    state.audit.push({ record_id: args[0], actor_uid: args[1], action: args[2], ...(args.length === 4 ? { after: JSON.parse(args[3]) } : { before: JSON.parse(args[3]), after: JSON.parse(args[4]) }) });
    return { rows: [] };
  }
  throw new Error(`Unexpected SQL: ${sql}`);
};
registerHooks({
  resolve(specifier, context, next) {
    if (['pg', 'firebase-admin/app', 'firebase-admin/auth', './runtime-identity.mjs'].includes(specifier)) return { url: `acsa-test:${specifier}`, shortCircuit: true };
    return next(specifier, context);
  },
  load(url, context, next) {
    if (!url.startsWith('acsa-test:')) return next(url, context);
    let source;
    if (url === 'acsa-test:pg') source = `export class Pool { query(...args) { return globalThis.__acsaTest.query(...args); } async connect() { return {query: (...args) => globalThis.__acsaTest.query(...args), release() {globalThis.__acsaTest.released++;}}; } }`;
    if (url === 'acsa-test:firebase-admin/app') source = `export const getApps=()=>[{}], initializeApp=()=>{}, applicationDefault=()=>({}), cert=()=>({});`;
    if (url === 'acsa-test:firebase-admin/auth') source = `export const getAuth=()=>({async verifyIdToken(token, revoked) { globalThis.__acsaTest.verified.push({token,revoked}); const fixtures={admin:{uid:'synthetic-admin',role:'Administrador'},quality:{uid:'synthetic-a',role:'Calidad'},other:{uid:'synthetic-b',role:'Calidad'},reader:{uid:'synthetic-a',role:'Consulta'},unknown:{uid:'synthetic-a',role:'Owner'},missing:{uid:'synthetic-a'},forged:{uid:'synthetic-a',role:'Administrador',email:'quality@synthetic.invalid'},inactive:{uid:'synthetic-inactive',role:'Calidad'},unverified:{uid:'synthetic-unverified',email_verified:false}}; if(fixtures[token]) return {email:token+'@synthetic.invalid',email_verified:true,...fixtures[token]}; throw Object.assign(new Error('Synthetic invalid token'),{code:'auth/id-token-expired'}); }});`;
    if(url==='acsa-test:./runtime-identity.mjs')source=`export const readMigrationSource=async()=>{throw Object.assign(new Error('Not found'),{status:404})};export const runtimeCredential=()=>({}),withRuntimeIdentity=(req,work)=>work();export async function readAuthorizedProfile(credential,email){const state=globalThis.__acsaTest;if(Object.hasOwn(state.profileOverrides||{},email))return state.profileOverrides[email];const name=email.split('@')[0];const roles={admin:'Administrador',quality:'Calidad',other:'Calidad',reader:'Consulta',unknown:'Owner',inactive:'Calidad',unverified:'Calidad'};const ids={admin:'synthetic-admin',quality:'synthetic-a',other:'synthetic-b',reader:'synthetic-a',unknown:'synthetic-a',missing:'synthetic-a',inactive:'synthetic-inactive'};return {email,uid:ids[name]||'',rol:roles[name],activo:name!=='inactive'};}`;
    return { format: 'module', source, shortCircuit: true };
  }
});
process.env.DATABASE_URL = 'postgresql://synthetic:synthetic@localhost/synthetic';
process.env.FIREBASE_PROJECT_ID = 'demo-acsa-audit';
delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
const { handler } = await import('../server.mjs');
async function request(method, url, token, value, chunks, extraHeaders = {}) {
  const req = Readable.from(chunks || (value === undefined ? [] : [Buffer.from(typeof value === 'string' ? value : JSON.stringify(value))]));
  Object.assign(req, { method, url, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...extraHeaders } });
  let status, headers, data;
  await handler(req, { writeHead(s,h) { status=s; headers=h; }, end(s) { data=s ? JSON.parse(s) : null; } });
  assert.equal(headers['cache-control'], 'no-store');
  return { status, data, headers };
}
const record = (overrides={}) => ({id, module:'recepciones',payload:{sample:'synthetic'},status:'borrador',version:1,created_by_uid:'synthetic-a',...overrides});
const create = {module:'recepciones',payload:{sample:'synthetic'}};
beforeEach(() => Object.assign(state, {rows:[],audit:[],calls:[],verified:[],snapshot:null,failAudit:false,dbDown:false,released:0,profileOverrides:{}}));
test('public health does not authenticate or query database', async()=>{assert.equal((await request('GET','/health')).status,200);assert.equal(state.calls.length,0);assert.equal(state.verified.length,0);});
test('protected routes reject missing bearer before database access',async()=>{for(const url of ['/api/health/db','/api/records?module=recepciones']) assert.equal((await request('GET',url)).status,401);assert.equal(state.calls.length,0);});
test('invalid Firebase token rejected with revocation check',async()=>{assert.equal((await request('GET','/api/records?module=recepciones','expired')).status,401);assert.equal(state.verified[0].revoked,true);assert.equal(state.calls.length,0);});
test('unknown and missing roles rejected',async()=>{for(const token of ['unknown','missing']) assert.equal((await request('GET','/api/records?module=recepciones',token)).status,403);assert.equal(state.calls.length,0);});
test('database health requires Administrator',async()=>{for(const token of ['quality','reader']) assert.equal((await request('GET','/api/health/db',token)).status,403);assert.equal(state.calls.length,0);assert.equal((await request('GET','/api/health/db','admin')).status,200);});
test('Calidad and Consulta list only owned undeleted records; Administrator sees all',async()=>{state.rows=[record(),record({id:'other',created_by_uid:'synthetic-b'}),record({id:'deleted',deleted_at:'synthetic'})];for(const token of ['quality','reader']) assert.equal((await request('GET','/api/records?module=recepciones',token)).data.records.length,1);assert.equal((await request('GET','/api/records?module=recepciones','admin')).data.records.length,2);});
test('invalid module rejected without querying database',async()=>{assert.equal((await request('GET','/api/records?module=invalid','quality')).status,400);assert.equal(state.calls.length,0);});
test('Consulta cannot create or modify',async()=>{assert.equal((await request('POST','/api/records','reader',create)).status,403);assert.equal((await request('PATCH',`/api/records/${id}`,'reader',{version:1,payload:{}})).status,403);assert.equal(state.calls.length,0);});
for(const token of ['quality','admin']) test(`${token} creates draft with server-owned actor and audit`,async()=>{const r=await request('POST','/api/records',token,{...create,status:'approved',created_by_uid:'forged'});assert.equal(r.status,201);assert.equal(state.rows[0].status,'borrador');assert.equal(state.rows[0].created_by_uid,token==='admin'?'synthetic-admin':'synthetic-a');assert.equal(state.audit.length,1);assert.equal(state.audit[0].actor_uid,state.rows[0].created_by_uid);assert.equal(state.audit[0].after.status,'borrador');assert.equal(state.audit[0].after.created_by_uid,state.rows[0].created_by_uid);assert.equal(state.released,1);});
test('create audit failure rolls back record',async()=>{state.failAudit=true;assert.equal((await request('POST','/api/records','quality',create)).status,500);assert.equal(state.rows.length,0);assert.equal(state.audit.length,0);assert.equal(state.released,1);});
for(const value of [null, [], 1, 'null', '{broken']) test(`invalid request body ${JSON.stringify(value)} returns 400`,async()=>{assert.equal((await request('POST','/api/records','quality',value)).status,400);assert.equal(state.calls.length,0);});
test('invalid date and field types return 400',async()=>{for(const extra of [{record_date:'2026-02-30'},{record_date:'invalid'},{lot:{}},{form_code:42}]) assert.equal((await request('POST','/api/records','quality',{...create,...extra})).status,400);assert.equal(state.calls.length,0);});
test('invalid payloads rejected',async()=>{for(const payload of [null,[],42,'text']) assert.equal((await request('POST','/api/records','quality',{module:'recepciones',payload})).status,400);});
test('Calidad updates own draft, increments version, audits snapshots',async()=>{state.rows=[record()];const r=await request('PATCH',`/api/records/${id}`,'quality',{version:1,payload:{sample:'changed'}});assert.equal(r.status,200);assert.equal(r.data.record.version,2);assert.equal(state.audit[0].before.payload.sample,'synthetic');assert.equal(state.audit[0].after.payload.sample,'changed');assert.equal(state.audit[0].actor_uid,'synthetic-a');assert.equal(state.released,1);});
test('Calidad cannot update another user record',async()=>{state.rows=[record({created_by_uid:'synthetic-b'})];assert.equal((await request('PATCH',`/api/records/${id}`,'quality',{version:1,payload:{}})).status,403);assert.equal(state.rows[0].version,1);assert.equal(state.audit.length,0);});
test('Administrator updates another user draft',async()=>{state.rows=[record()];assert.equal((await request('PATCH',`/api/records/${id}`,'admin',{version:1,payload:{}})).status,200);assert.equal(state.rows[0].updated_by_uid,'synthetic-admin');});
test('stale version produces 409 without update or audit',async()=>{state.rows=[record({version:2})];assert.equal((await request('PATCH',`/api/records/${id}`,'quality',{version:1,payload:{}})).status,409);assert.equal(state.rows[0].version,2);assert.equal(state.audit.length,0);});
test('second edit using same version conflicts',async()=>{state.rows=[record()];const data={version:1,payload:{edited:true}};assert.equal((await request('PATCH',`/api/records/${id}`,'quality',data)).status,200);assert.equal((await request('PATCH',`/api/records/${id}`,'quality',data)).status,409);assert.equal(state.audit.length,1);});
test('non-draft and absent/deleted records blocked',async()=>{state.rows=[record({status:'approved'})];assert.equal((await request('PATCH',`/api/records/${id}`,'admin',{version:1,payload:{}})).status,409);state.rows[0].deleted_at='synthetic';assert.equal((await request('PATCH',`/api/records/${id}`,'admin',{version:1,payload:{}})).status,404);state.rows=[];assert.equal((await request('PATCH',`/api/records/${id}`,'admin',{version:1,payload:{}})).status,404);});
test('invalid UUID route is not accepted',async()=>{assert.equal((await request('PATCH',`/api/records/${id}----`,'quality',{version:1,payload:{}})).status,404);assert.equal(state.calls.length,0);});
test('invalid PATCH version or null body returns 400',async()=>{for(const value of [null,{version:0,payload:{}},{version:'1',payload:{}},{version:1,payload:[]}]) assert.equal((await request('PATCH',`/api/records/${id}`,'quality',value)).status,400);});
test('update audit failure rolls back changes',async()=>{state.rows=[record()];state.failAudit=true;assert.equal((await request('PATCH',`/api/records/${id}`,'quality',{version:1,payload:{changed:true}})).status,500);assert.equal(state.rows[0].version,1);assert.equal(state.audit.length,0);assert.equal(state.released,1);});
test('oversized ASCII body rejected',async()=>{assert.equal((await request('POST','/api/records','quality',JSON.stringify({...create,payload:{x:'a'.repeat(1048576)}}))).status,413);});
test('body limit counts UTF-8 bytes',async()=>{assert.equal((await request('POST','/api/records','quality',JSON.stringify({...create,payload:{x:'á'.repeat(530000)}}))).status,413);});
test('UTF-8 split across transport chunks preserved',async()=>{const bytes=Buffer.from(JSON.stringify({...create,payload:{x:'á'}}));const at=bytes.indexOf(Buffer.from('á'))+1;assert.equal((await request('POST','/api/records','quality',undefined,[bytes.subarray(0,at),bytes.subarray(at)])).status,201);assert.equal(state.rows[0].payload.x,'á');});
test('database errors do not expose internals',async()=>{state.dbDown=true;const r=await request('GET','/api/health/db','admin');assert.equal(r.status,500);assert.equal(r.data.error,'Internal server error');});
test('unsupported delete cannot mutate records',async()=>{state.rows=[record()];assert.equal((await request('DELETE',`/api/records/${id}`,'admin')).status,404);assert.equal(state.calls.length,0);});

test('container starts the listening entrypoint and copies it',()=>{const docker=readFileSync(new URL('../Dockerfile',import.meta.url),'utf8');assert.match(docker,/COPY server\.mjs local\.mjs runtime-identity\.mjs \.\//);assert.match(docker,/CMD \["node", "local\.mjs"\]/);});

test('Firebase packaging excludes backend and migration sources',()=>{const config=JSON.parse(readFileSync(new URL('../../firebase.json',import.meta.url)));assert.ok(config.hosting.ignore.includes('backend/**'));assert.ok(config.hosting.ignore.includes('migrations/**'));});

const origin = 'https://recepciones-despachos.web.app';
test('Hosting preflight succeeds before authentication without DB calls',async()=>{const r=await request('OPTIONS','/api/records',undefined,undefined,undefined,{origin,'access-control-request-method':'POST','access-control-request-headers':'authorization,content-type'});assert.equal(r.status,204);assert.equal(r.headers['access-control-allow-origin'],origin);assert.match(r.headers['access-control-allow-headers'],/Authorization/i);assert.equal(r.headers['access-control-allow-methods'],'GET, POST');assert.equal(state.calls.length,0);assert.equal(state.verified.length,0);});
test('Hosting authentication errors include CORS headers',async()=>{const r=await request('GET','/api/records?module=recepciones',undefined,undefined,undefined,{origin});assert.equal(r.status,401);assert.equal(r.headers['access-control-allow-origin'],origin);assert.equal(r.headers.vary,'Origin');});
test('Untrusted origins are denied before authentication and SQL',async()=>{for(const origin of ['https://evil.example','null','https://recepciones-despachos.web.app.evil.example']){const r=await request('GET','/api/records?module=recepciones','admin',undefined,undefined,{origin});assert.equal(r.status,403);assert.equal(r.headers['access-control-allow-origin'],undefined);}assert.equal(state.calls.length,0);assert.equal(state.verified.length,0);});
test('Unsupported preflight method and headers are rejected',async()=>{for(const headers of [{'access-control-request-method':'DELETE'},{'access-control-request-method':'POST','access-control-request-headers':'x-impersonate-user'}]){assert.equal((await request('OPTIONS','/api/records',undefined,undefined,undefined,{origin,...headers})).status,403);}assert.equal(state.calls.length,0);});
test('Preflight requires an origin and a supported API route',async()=>{assert.equal((await request('OPTIONS','/api/records')).status,403);assert.equal((await request('OPTIONS','/unknown',undefined,undefined,undefined,{origin,'access-control-request-method':'GET'})).status,404);});
test('Despachos creation preserves module and audited payload',async()=>{const r=await request('POST','/api/records','quality',{module:'despachos',payload:{lot:'synthetic-dispatch'}});assert.equal(r.status,201);assert.equal(state.rows[0].module,'despachos');assert.equal(state.audit[0].after.payload.lot,'synthetic-dispatch');});

test('Record edit preflight allows PATCH only',async()=>{const r=await request('OPTIONS',`/api/records/${id}`,undefined,undefined,undefined,{origin,'access-control-request-method':'PATCH'});assert.equal(r.status,204);assert.equal(r.headers['access-control-allow-methods'],'PATCH');assert.equal(state.verified.length,0);});

test('Custom role claims cannot elevate an authorized profile',async()=>{const r=await request('GET','/api/health/db','forged');assert.equal(r.status,403);assert.equal(state.calls.length,0);});
test('Inactive and unverified unbound profiles are denied',async()=>{for(const token of ['inactive','unverified'])assert.equal((await request('GET','/api/session',token)).status,403);assert.equal(state.calls.length,0);});
test('Missing or differently bound authorized profiles are denied',async()=>{state.profileOverrides={'quality@synthetic.invalid':null};assert.equal((await request('GET','/api/session','quality')).status,403);state.profileOverrides={'quality@synthetic.invalid':{email:'quality@synthetic.invalid',uid:'different',rol:'Calidad',activo:true}};assert.equal((await request('GET','/api/session','quality')).status,403);});
test('Session role comes from the server authorization profile',async()=>{const r=await request('GET','/api/session','quality');assert.equal(r.status,200);assert.deepEqual(r.data.user,{uid:'synthetic-a',email:'quality@synthetic.invalid',role:'calidad'});});

test('Temporary migration reader is removed for every role',async()=>{for(const role of ['admin','quality','reader'])assert.equal((await request('GET','/api/migration/source?kind=collections',role)).status,404);assert.equal(state.calls.length,0);});

test('mail endpoints fail closed before database access when the reader is unconfigured',async()=>{
 const previous=process.env.ACSA_MAIL_BRIDGE_SECRET;delete process.env.ACSA_MAIL_BRIDGE_SECRET;
 try{for(const path of ['/api/mail/ingest','/api/mail/status'])assert.equal((await request('POST',path,'admin',{})).status,503);assert.equal(state.calls.length,0);}
 finally{if(previous!==undefined)process.env.ACSA_MAIL_BRIDGE_SECRET=previous;}
});
test('a Firebase administrator token cannot impersonate the signed background reader',async()=>{
 const previous=process.env.ACSA_MAIL_BRIDGE_SECRET;process.env.ACSA_MAIL_BRIDGE_SECRET='synthetic-mail-secret-'.repeat(3);
 try{for(const path of ['/api/mail/ingest','/api/mail/status'])assert.equal((await request('POST',path,'admin',{})).status,401);assert.equal(state.calls.length,0);assert.equal(state.verified.length,0);}
 finally{if(previous===undefined)delete process.env.ACSA_MAIL_BRIDGE_SECRET;else process.env.ACSA_MAIL_BRIDGE_SECRET=previous;}
});

