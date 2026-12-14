// Banco E2E aislado: sirve la app real, sustituye Firebase por stubs y la API Neon por un backend en memoria.
// No toca producción ni datos reales. Uso: import {startHarness} from './harness.mjs'
import http from 'node:http';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';import path from 'node:path';import {createRequire} from 'node:module';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const STUBS=path.join(ROOT,'tests/e2e/stubs');
const DEPS=process.env.QH_E2E_DEPS||'';
const types={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','.webp':'image/webp','.woff2':'font/woff2'};
const WRITERS=new Set(['administrador','calidad']);
// Colecciones validadas con las reglas REALES del servidor (backend/data-policy.mjs).
const STRICT=new Set(['receptionOriginals','receptionAnalyses','receptionImports',...(process.env.QH_STRICT_RECORDS?['qualityRecords']:[])]);
const {validateDocument}=await import('../../backend/data-policy.mjs');
export async function startHarness({users={},seed={},aiEnv={},aiFetch=null,routes=null}={}){
 const {handleAiApi}=await import('../../backend/ai-api.mjs');
 const data=new Map();const files=new Map();let ver=0;const writes=[];
 const put=(c,id,d)=>{data.set(c+'\u0000'+id,{collection:c,id,data:d,version:++ver});};
 for(const [c,docs] of Object.entries(seed))for(const d of docs)put(c,d.id,d);
 const roleOf=req=>{const t=String(req.headers.authorization||'').replace('Bearer test-token:','');return users[t]?.role;};
 const now=()=>({__acsaTimestamp:new Date().toISOString()});
 const fix=v=>Array.isArray(v)?v.map(fix):v&&typeof v==='object'?(v.__acsaServerTimestamp?now():Object.fromEntries(Object.entries(v).map(([k,x])=>[k,fix(x)]))):v;
 const body=req=>new Promise(r=>{const b=[];req.on('data',c=>b.push(c));req.on('end',()=>r(Buffer.concat(b)))});
 const json=(res,s,o)=>{res.writeHead(s,{'content-type':'application/json'});res.end(JSON.stringify(o));};
 const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://x');
  if(u.pathname.startsWith('/api/')){
   const p=u.pathname,role=roleOf(req);if(!role)return json(res,401,{error:'unauthenticated'});
   let m;
   if(p==='/api/ai/ask'){const uid=String(req.headers.authorization).replace('Bearer test-token:','');await handleAiApi({req,res,url:u,user:{uid,role},body:async r=>JSON.parse(await body(r)),send:(rs,st,o)=>json(rs,st,o),env:aiEnv,fetchImpl:aiFetch});return}
   if(p==='/api/data/commit'&&req.method==='POST'){if(!WRITERS.has(role))return json(res,403,{error:'Read-only role'});const {operations}=JSON.parse(await body(req));const out=[];for(const op of operations){if(STRICT.has(op.collection)){const u=Object.entries(users).find(([,x])=>x.role===role);try{await validateDocument({collection:op.collection,id:op.id,data:op.data,before:data.get(op.collection+'\u0000'+op.id)?.data||null,user:{uid:String(req.headers.authorization).replace('Bearer test-token:',''),email:u?.[1]?.email,role},lookup:async(c,i)=>data.get(c+'\u0000'+i)?.data||null})}catch(e){if(process.env.QH_DEBUG)console.log('POLICY',op.collection,op.id,e.message,JSON.stringify(op.data?.createdAt),JSON.stringify(data.get(op.collection+'\u0000'+op.id)?.data?.createdAt));return json(res,e.status||400,{error:e.message})}}const k=op.collection+'\u0000'+op.id,cur=data.get(k);if((cur?.version||0)!==(op.version||0))return json(res,409,{error:'conflict'});const d=op.merge&&cur?{...cur.data,...fix(op.data)}:fix(op.data);put(op.collection,op.id,d);out.push(data.get(k));writes.push({role,...op});}return json(res,200,{documents:out});}
   if((m=p.match(/^\/api\/data\/([^/]+)\/([^/]+)$/)))return json(res,200,{document:data.get(decodeURIComponent(m[1])+'\u0000'+decodeURIComponent(m[2]))||null});
   if((m=p.match(/^\/api\/data\/([^/]+)$/))){const c=decodeURIComponent(m[1]);return json(res,200,{documents:[...data.values()].filter(d=>d.collection===c),next:null});}
   if(p==='/api/files'&&req.method==='POST'){if(!WRITERS.has(role))return json(res,403,{error:'Read-only role'});const meta=JSON.parse(await body(req));const id=String(files.size+1).padStart(8,'0')+'-0000-0000-0000-000000000000';files.set(id,{meta,parts:[],status:'pending'});return json(res,200,{file:{id,status:'pending'}});}
   if((m=p.match(/^\/api\/files\/([^/]+)\/parts\/(\d+)$/))){const f=files.get(m[1]);f.parts[Number(m[2])]=Buffer.from(JSON.parse(await body(req)).base64,'base64');return json(res,200,{ok:true});}
   if((m=p.match(/^\/api\/files\/([^/]+)\/complete$/))){const f=files.get(m[1]);f.bytes=Buffer.concat(f.parts);f.status='complete';return json(res,200,{sha256:createHash('sha256').update(f.bytes).digest('hex'),size:f.bytes.length,storageRef:'neon:'+m[1]});}
   if((m=p.match(/^\/api\/files\/([^/]+)$/))){const f=files.get(decodeURIComponent(m[1]));if(!f?.bytes)return json(res,404,{error:'not found'});res.writeHead(200,{'content-type':f.meta.contentType,'x-acsa-sha256':createHash('sha256').update(f.bytes).digest('hex')});return res.end(f.bytes);}
   if(routes){const r=await routes({p,method:req.method,role,put,files});if(r)return json(res,r.status||200,r.body);}
   // Igual que el servidor real sin la app registrada en Microsoft: Outlook «no configurado».
   if(p==='/api/outlook/status')return json(res,200,{configured:false,connected:false,account:'',senders:[]});
   return json(res,404,{error:'no route '+p});
  }
  let file=path.join(ROOT,decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
  if(u.pathname.startsWith('/__stubs/'))file=path.join(STUBS,u.pathname.slice(9));
  if(u.pathname.startsWith('/__deps/'))file=path.join(DEPS,u.pathname.slice(8));
  try{const b=await readFile(file);res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});res.end(b);}catch{res.writeHead(404);res.end('nf');}
 });
 await new Promise(r=>server.listen(0,r));const base='http://127.0.0.1:'+server.address().port;
 const require=createRequire(import.meta.url);const {chromium}=require('playwright');
 const browser=await chromium.launch(process.env.NOWEBGL?{args:['--disable-webgl','--disable-3d-apis']}:undefined);
 async function open(uid,{viewport={width:1366,height:900}}={}){
  const user=users[uid];const ctx=await browser.newContext({viewport,acceptDownloads:true});
  const control={};for(const [id,x] of Object.entries(users))control['usuariosAutorizados/'+x.email]={uid:id,email:x.email,rol:x.role,activo:x.activo!==false,nombre:x.nombre||x.email};
  await ctx.addInitScript(({user,control,base})=>{window.__QH_MOCK={user,control};window.ACSA_API_BASE_URL=base+'/';},{user:user?{uid,email:user.email,displayName:user.nombre||''}:null,control,base});
  // Bloquea toda red externa (se registra primero: las rutas posteriores tienen prioridad).
  await ctx.route(/^https:\/\/(?!127\.0\.0\.1)/,r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await ctx.route(/gstatic\.com\/firebasejs\/[^/]+\/(firebase-[a-z-]+)\.js/,r=>{const n=r.request().url().match(/(firebase-[a-z-]+)\.js/)[1];return r.fulfill({path:path.join(STUBS,n+'.js'),contentType:'text/javascript'});});
  await ctx.route(/xlsx\.full\.min\.js/,r=>r.fulfill({path:path.join(DEPS,'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'text/javascript'}));
  await ctx.route(/jspdf\.umd\.min\.js/,r=>r.fulfill({path:path.join(DEPS,'node_modules/jspdf/dist/jspdf.umd.min.js'),contentType:'text/javascript'}));
  await ctx.route(/tesseract/,r=>r.fulfill({body:'window.Tesseract={};',contentType:'text/javascript'}));
  const page=await ctx.newPage();const errors=[];page.on('requestfailed',q=>errors.push('FAIL '+q.url().slice(0,120)));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().slice(0,120))});page.on('console',m=>{if(m.type()==='error')errors.push('CONSOLE '+m.text().slice(0,200))});page.on('pageerror',e=>errors.push(String(e)));page.on('dialog',d=>{errors.push('DIALOG: '+d.message());d.accept();});
  await page.goto(base+'/index.html');return {page,ctx,errors};
 }
 return {base,open,data,writes,files,close:async()=>{await browser.close();server.close();}};
}
