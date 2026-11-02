import assert from 'node:assert/strict';
import {registerHooks,createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
assert.equal(process.env.GCLOUD_PROJECT,'demo-acsa-ui');
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,'127.0.0.1:9099');
assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8080');
const db=new URL(process.env.DATABASE_URL);assert.equal(db.hostname,'127.0.0.1');assert.equal(db.pathname,'/ci_acsa');
delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;delete process.env.VERCEL;
const root=resolve(fileURLToPath(new URL('../../../',import.meta.url)));
const runtime=new URL('../../runtime-identity.mjs?isolated-ui',import.meta.url).href;
const pgShim=new URL('../../local-pg.mjs?isolated-ui',import.meta.url).href;
const realPg=pathToFileURL(createRequire(import.meta.url).resolve('pg')).href;
registerHooks({resolve(s,c,next){if(s==='./runtime-identity.mjs')return {url:runtime,shortCircuit:true};if(s==='pg')return {url:pgShim,shortCircuit:true};return next(s,c);},load(u,c,next){
 if(u===pgShim)return {format:'module',shortCircuit:true,source:`import pg from ${JSON.stringify(realPg)};export class Pool extends pg.Pool{constructor(options){super({...options,ssl:false});}}`};
 if(u===runtime)return {format:'module',shortCircuit:true,source:`import {applicationDefault} from 'firebase-admin/app';export const runtimeCredential=()=>applicationDefault(),withRuntimeIdentity=(req,work)=>work();export async function readAuthorizedProfile(credential,email){const r=await fetch('http://127.0.0.1:8080/v1/projects/demo-acsa-ui/databases/(default)/documents/usuariosAutorizados/'+encodeURIComponent(email),{headers:{authorization:'Bearer owner'}});if(r.status===404)return null;if(!r.ok)throw new Error('Local profile unavailable');const {fields}=await r.json();return Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.stringValue??v.booleanValue??null]));}`};
 return next(u,c);
}});
const {handler}=await import('../../server.mjs');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.ico':'image/x-icon','.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://127.0.0.1:4173');
 if(url.pathname.startsWith('/api/')||url.pathname==='/health'){
  // Test transport adapter only: production's HTTPS origin enforcement is tested separately.
  if(req.headers.origin==='http://127.0.0.1:4173')delete req.headers.origin;
  return await handler(req,res);
 }
 const rel=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname).slice(1);
 const file=resolve(root,rel);
 if(!file.startsWith(root+sep)||rel.includes('..')||!(/^[\w.-]+$/.test(rel)||rel.startsWith('assets/'))||!mime[extname(file)]){res.writeHead(404).end();return;}
 let content=await readFile(file);
 if(rel==='config.js')content=Buffer.from(content.toString()+`\nwindow.ACSA_FIREBASE_CONFIG={apiKey:'synthetic',projectId:'demo-acsa-ui',authDomain:'demo-acsa-ui.firebaseapp.com',appId:'synthetic-demo'};window.ACSA_APP_CHECK_SITE_KEY='';window.ACSA_AI={enabled:false};window.ACSA_API_BASE_URL=location.origin;`);
 if(rel==='app.js'){
  let js=content.toString();const target='auth=getAuth(firebaseApp);db=getFirestore(firebaseApp);';assert.ok(js.includes(target));
  js=js.replace('import { getAuth,','import { connectAuthEmulator, getAuth,').replace(target,"auth=getAuth(firebaseApp);connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});db=getFirestore(firebaseApp);");content=Buffer.from(js);
 }
 if(rel==='neon-store.js'){
  let js=content.toString();const target='export const getFirestore=sdk.getFirestore,collection=sdk.collection,doc=sdk.doc,Timestamp=sdk.Timestamp;';assert.ok(js.includes(target));
  js=js.replace(target,"const connected=new WeakSet();export function getFirestore(app){const db=sdk.getFirestore(app);if(!connected.has(db)){sdk.connectFirestoreEmulator(db,'127.0.0.1',8080);connected.add(db);}return db;}export const collection=sdk.collection,doc=sdk.doc,Timestamp=sdk.Timestamp;");content=Buffer.from(js);
 }
 res.writeHead(200,{'content-type':mime[extname(file)],'cache-control':'no-store'}).end(content);
}catch(error){console.error(error);res.writeHead(500).end('Isolated test server failure');}}).listen(4173,'127.0.0.1',()=>console.log('Isolated UI ready on loopback.'));
