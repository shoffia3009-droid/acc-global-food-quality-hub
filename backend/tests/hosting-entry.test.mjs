import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,rm,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const script=fileURLToPath(new URL('../scripts/build-hosting-entry.mjs',import.meta.url));
const target='https://acsa-quality-hub-backend-git-feature-ne-75db42-shoffia3009-4600.vercel.app';
const build=(dir,url=target,flags=['--preview'])=>spawnSync(process.execPath,[script,dir,url,...flags],{encoding:'utf8'});
test('Hosting Preview contains only the protected entry and never backend or app files',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'acsa-hosting-test-'));
 try{
  const result=build(dir);assert.equal(result.status,0,result.stderr);
  assert.deepEqual((await readdir(join(dir,'public'))).sort(),['entry.css','index.html','logo.svg']);
  const html=await readFile(join(dir,'public/index.html'),'utf8');
  assert.ok(html.includes('href="'+target+'"'));assert.ok(html.includes('ENTORNO DE PRUEBA'));
  assert.ok(!/<script|<iframe|ACSA_API_BASE_URL|protection-bypass|trusted-oidc/i.test(html));
  const {hosting}=JSON.parse(await readFile(join(dir,'firebase.json'),'utf8'));
  assert.equal(hosting.site,'recepciones-despachos');assert.equal(hosting.public,'public');
  assert.equal(hosting.rewrites,undefined);
  const headers=Object.fromEntries(hosting.headers[0].headers.map(x=>[x.key,x.value]));
  assert.equal(headers['Cache-Control'],'no-store');
  assert.ok(headers['Content-Security-Policy'].includes("default-src 'none'"));
  assert.ok(headers['Content-Security-Policy'].includes("frame-ancestors 'none'"));
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('Preview rejects production, foreign origins, paths, credentials and unknown flags',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'acsa-hosting-invalid-'));
 try{
  for(const url of ['https://acsa-quality-hub-backend.vercel.app','https://evil.vercel.app',target+'/',target+'/api',target+'?x=1',target+'#x',target.replace('https:','http:'),target.replace('https://','https://user:password@'),target.replace('.vercel.app','.vercel.app.evil.test')]){
   assert.notEqual(build(dir,url).status,0,url);
  }
  assert.notEqual(build(dir,target,['--unknown']).status,0);
  assert.deepEqual(await readdir(dir),[]);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('Production entry refuses temporary preview deployments and accepts stable production origin',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'acsa-hosting-production-'));
 try{
  assert.notEqual(build(dir,target,[]).status,0);
  assert.deepEqual(await readdir(dir),[]);
  const production='https://acsa-quality-hub-backend-shoffia3009-4600.vercel.app';
  assert.notEqual(build(dir,production,['--preview']).status,0);
  assert.deepEqual(await readdir(dir),[]);
  const result=build(dir,production,[]);
  assert.equal(result.status,0,result.stderr);
  const html=await readFile(join(dir,'public/index.html'),'utf8');
  assert.ok(html.includes('href="'+production+'"'));
  assert.ok(!html.includes('ENTORNO DE PRUEBA'));
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('entry builder refuses to publish leftover files without deleting them',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'acsa-hosting-stale-'));
 try{
  await mkdir(join(dir,'public'));await writeFile(join(dir,'public/server.mjs'),'synthetic leftover');
  assert.notEqual(build(dir).status,0);
  assert.equal(await readFile(join(dir,'public/server.mjs'),'utf8'),'synthetic leftover');
  assert.deepEqual(await readdir(join(dir,'public')),['server.mjs']);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('legacy publication commands reject production before login, tests or network calls',()=>{
 for(const name of ['publicar-hosting.mjs','publicar.mjs']){
  const script=fileURLToPath(new URL('../../scripts/'+name,import.meta.url));
  for(const args of [[],['--confirmar-produccion'],['--canal-prueba','--confirmar-produccion'],['--check','--canal-prueba']]){
   const result=spawnSync(process.execPath,[script,...args],{encoding:'utf8'});
   assert.equal(result.status,2,result.stderr);
   assert.ok(result.stderr.includes('BLOQUEADO'));
  }
 }
});
