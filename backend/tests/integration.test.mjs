// Opt-in integration runner. Never invoked by npm test or deployment workflows.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';

assert.equal(process.env.ACSA_TEST_NEON_BRANCH, 'br-green-glitter-b5qv2nyq');
const db = new URL(process.env.DATABASE_URL);
assert.ok(['ep-wispy-hall-b5wjak1x.c-7.us-east-2.aws.neon.tech', 'ep-wispy-hall-b5wjak1x-pooler.c-7.us-east-2.aws.neon.tech'].includes(db.hostname), 'Refusing a database outside the verified test branch');
assert.equal(db.pathname, '/neondb');
const base = new URL(process.env.ACSA_TEST_BASE_URL);
assert.ok(base.protocol === 'https:' && base.hostname.endsWith('.vercel.app') && !base.username && !base.password, 'Use a verified Vercel Preview URL');
assert.equal(process.env.ACSA_TEST_PREVIEW_VERIFIED, 'true', 'Verify deployment target=null and Git SHA first');
const tokens = Object.fromEntries(['ADMIN', 'QUALITY_A', 'QUALITY_B', 'READER'].map(role => {
  const value = process.env[`ACSA_TEST_${role}_TOKEN`];
  assert.ok(value, `Missing synthetic ${role} ID token`);
  return [role, value];
}));
const fixtureUids = new Set();
for (const [role, token] of Object.entries(tokens)) {
  const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
  assert.ok(claims.sub?.startsWith('synthetic-'), `Require explicitly synthetic ${role} fixture UID`);
  assert.equal(claims.role, role === 'ADMIN' ? 'Administrador' : role === 'READER' ? 'Consulta' : 'Calidad');
  fixtureUids.add(claims.sub);
}
assert.equal(fixtureUids.size, 4, 'Use four distinct synthetic users');
const run = `synthetic-audit-${randomUUID()}`;
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: true }, connectionTimeoutMillis: 5000 });
const ids=[];
async function call(method,path,token,body,expected) {
  const r=await fetch(new URL(path,base),{method,headers:{...(token?{authorization:`Bearer ${token}`} :{}),...(body?{'content-type':'application/json'}:{}),...(process.env.ACSA_TEST_VERCEL_OIDC_TOKEN?{'x-vercel-trusted-oidc-idp-token':process.env.ACSA_TEST_VERCEL_OIDC_TOKEN}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error'});
  assert.equal(r.status,expected,`${method} ${path}: expected ${expected}, received ${r.status}`);
  return r.json();
}
try {
  await call('GET','/health',undefined,undefined,200);
  await call('GET','/api/health/db',undefined,undefined,401);
  await call('GET','/api/records?module=recepciones',undefined,undefined,401);
  await call('GET','/api/health/db',tokens.ADMIN,undefined,200);
  for(const role of ['QUALITY_A','QUALITY_B','READER']) await call('GET','/api/health/db',tokens[role],undefined,403);
  const create=await call('POST','/api/records',tokens.QUALITY_A,{module:'recepciones',lot:run,payload:{fixture:run}},201);
  ids.push(create.record.id);
  await call('POST','/api/records',tokens.READER,{module:'recepciones',payload:{fixture:run}},403);
  const patch={version:1,payload:{fixture:run,edited:true}};
  await call('PATCH',`/api/records/${ids[0]}`,tokens.QUALITY_B,patch,403);
  await call('PATCH',`/api/records/${ids[0]}`,tokens.READER,patch,403);
  for(const role of ['QUALITY_B','READER']) {
    const list=await call('GET','/api/records?module=recepciones',tokens[role],undefined,200);
    assert.ok(!list.records.some(r=>r.id===ids[0]), 'Cross-user list leakage');
  }
  const outcomes=await Promise.all([200,409].map(()=>fetch(new URL(`/api/records/${ids[0]}`,base),{method:'PATCH',headers:{authorization:`Bearer ${tokens.QUALITY_A}`,'content-type':'application/json',...(process.env.ACSA_TEST_VERCEL_OIDC_TOKEN?{'x-vercel-trusted-oidc-idp-token':process.env.ACSA_TEST_VERCEL_OIDC_TOKEN}:{})},body:JSON.stringify(patch),redirect:'error'}).then(r=>r.status)));
  assert.deepEqual(outcomes.sort(),[200,409]);
  const {rows:events}=await pool.query('SELECT action,before_data,after_data,actor_uid FROM acsa_audit_events WHERE record_id=$1 ORDER BY id',[ids[0]]);
  assert.equal(events.length,2);
  assert.equal(events[0].action,'create');assert.equal(events[0].after_data.version,1);
  assert.equal(events[1].action,'update');assert.equal(events[1].before_data.version,1);assert.equal(events[1].after_data.version,2);
  assert.equal(events[0].actor_uid,events[1].actor_uid);
  await call('PATCH',`/api/records/${ids[0]}`,tokens.ADMIN,{version:2,payload:{fixture:run,adminEdit:true}},200);
  const {rows:[stored]}=await pool.query('SELECT version,payload FROM acsa_records WHERE id=$1 AND lot=$2',[ids[0],run]);
  assert.equal(stored.version,3);assert.equal(stored.payload.adminEdit,true);
  console.log('PASS real Firebase → Preview → Neon synthetic integration, ownership, concurrent version conflict and audit');
} finally {
  // Keep synthetic evidence for review. No real records are read or modified.
  console.log(`Synthetic fixture label: ${run}; created records: ${ids.length}. Retain for review and explicitly scoped cleanup.`);
  await pool.end();
}
