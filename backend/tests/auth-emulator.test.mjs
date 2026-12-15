import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import http from 'node:http';
import { once } from 'node:events';

const host = process.env.FIREBASE_AUTH_EMULATOR_HOST;
assert.equal(host, '127.0.0.1:9099', 'Use only the loopback Auth emulator');
assert.equal(process.env.GCLOUD_PROJECT, 'demo-acsa-backend-audit');
process.env.DATABASE_URL = 'postgresql://synthetic:synthetic@localhost/synthetic';
process.env.FIREBASE_PROJECT_ID = 'demo-acsa-backend-audit';
delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
let queries=0,writes=0;globalThis.__authTestProfiles={};
const mockRuntimeURL=new URL('../runtime-identity.mjs?synthetic-auth-runtime',import.meta.url).href;
registerHooks({
  resolve(s,c,next) { if(s==='./runtime-identity.mjs')return {url:mockRuntimeURL,shortCircuit:true};return s==='pg'?{url:'acsa-auth-test:pg',shortCircuit:true}:next(s,c); },
  load(u,c,next) { if(u===mockRuntimeURL)return {format:'module',shortCircuit:true,source:"import {applicationDefault} from 'firebase-admin/app';export const readMigrationSource=async()=>{throw Object.assign(new Error('Not found'),{status:404})};export const runtimeCredential=()=>applicationDefault(),withRuntimeIdentity=(req,work)=>work();export const readAuthorizedProfile=async(credential,email)=>globalThis.__authTestProfiles[email]||null;"};return u==='acsa-auth-test:pg'?{format:'module',source:`export class Pool {async query(sql,args){globalThis.__authTestQuery(sql,args);return {rows:sql.startsWith('SELECT 1')?[{connected:1}]:[]};}}`,shortCircuit:true}:next(u,c); }
});
// Una consulta de solo lectura (p. ej. revisar si la cuenta es de cliente) no es escritura; lo que se exige es que un rechazo no escriba nada.
globalThis.__authTestQuery = (sql='') => { queries++; if(/^\s*(INSERT|UPDATE|DELETE|BEGIN|COMMIT)\b/i.test(String(sql))) writes++; };
const { handler } = await import('../server.mjs');
const { getAuth } = await import('firebase-admin/auth');
const auth = getAuth();
const server=http.createServer(handler).listen(0,'127.0.0.1');
await once(server,'listening');
const base=`http://127.0.0.1:${server.address().port}`;
let passed=0;
async function check(label,method,path,token,expected,body) {
  const response=await fetch(base+path,{method,headers:{...(token?{authorization:`Bearer ${token}`} :{}),...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  assert.equal(response.status,expected,label);
  assert.equal(response.headers.get('cache-control'),'no-store');
  await response.json();
  console.log(`PASS ${label}: ${expected}`);passed++;
}
async function tokenFor(uid,role) {
  await auth.createUser({uid,email:`${uid}@example.invalid`,password:'Synthetic-emulator-only-2026!'});
  if(role)globalThis.__authTestProfiles[uid+'@example.invalid']={email:uid+'@example.invalid',uid,activo:true,rol:role};
  const r=await fetch(`http://${host}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=synthetic-emulator-only`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:`${uid}@example.invalid`,password:'Synthetic-emulator-only-2026!',returnSecureToken:true})});
  assert.equal(r.status,200);
  return (await r.json()).idToken;
}
try {
  const admin=await tokenFor('synthetic-admin','Administrador');
  const quality=await tokenFor('synthetic-quality','Calidad');
  const reader=await tokenFor('synthetic-reader','Consulta');
  const missing=await tokenFor('synthetic-missing');
  await check('public HTTP health','GET','/health',undefined,200);
  await check('missing token','GET','/api/records?module=recepciones',undefined,401);
  await check('malformed token','GET','/api/records?module=recepciones','invalid.synthetic.token',401);
  await check('Administrator DB health','GET','/api/health/db',admin,200);
  await check('Calidad DB health denied','GET','/api/health/db',quality,403);
  await check('Consulta DB health denied','GET','/api/health/db',reader,403);
  for(const [name,token] of [['Administrator',admin],['Calidad',quality],['Consulta',reader]]) await check(`${name} records GET`,'GET','/api/records?module=recepciones',token,200);
  await check('missing role','GET','/api/records?module=recepciones',missing,403);
  const writesBefore=writes;
  await check('Consulta POST denied','POST','/api/records',reader,403,{module:'recepciones',payload:{}});
  assert.equal(writes,writesBefore,'un rechazo no escribe en la base');
  await check('null JSON body returns 400','POST','/api/records',quality,400,{module:'recepciones',payload:null});
  await check('HTTP byte limit returns 413','POST','/api/records',quality,413,{module:'recepciones',payload:{x:'á'.repeat(530000)}});
  await auth.updateUser('synthetic-quality',{disabled:true});
  await check('disabled user token denied','GET','/api/records?module=recepciones',quality,401);
  // Emulator tokens are deliberately unsigned; this verifies claim/expiry handling,
  // not Google's signature verification or production credential configuration.
  const expired=reader.split('.');
  const claims=JSON.parse(Buffer.from(expired[1],'base64url'));claims.exp=1;
  expired[1]=Buffer.from(JSON.stringify(claims)).toString('base64url');
  await check('expired emulator token denied','GET','/api/records?module=recepciones',expired.join('.'),401);
  const wrongAudience=reader.split('.');
  const otherClaims=JSON.parse(Buffer.from(wrongAudience[1],'base64url'));otherClaims.aud='demo-other-project';
  wrongAudience[1]=Buffer.from(JSON.stringify(otherClaims)).toString('base64url');
  await check('wrong project token denied','GET','/api/records?module=recepciones',wrongAudience.join('.'),401);
  await auth.revokeRefreshTokens('synthetic-reader');
  const revoked=reader.split('.');
  const revokedClaims=JSON.parse(Buffer.from(revoked[1],'base64url'));revokedClaims.auth_time=1;
  revoked[1]=Buffer.from(JSON.stringify(revokedClaims)).toString('base64url');
  await check('revoked emulator session denied','GET','/api/records?module=recepciones',revoked.join('.'),401);
  console.log(`Auth emulator HTTP checks: ${passed} passed; PostgreSQL mocked`);
} finally { server.closeAllConnections();await new Promise(resolve=>server.close(resolve)); }
