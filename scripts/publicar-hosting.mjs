// Only publish the generated protected entry to a temporary Preview channel.
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const args=process.argv.slice(2);
if(args.length!==1||!['--check','--canal-prueba'].includes(args[0])){
 console.error('BLOQUEADO: producción pendiente de conciliación y verificación integral. Use --check o --canal-prueba.');
 process.exit(2);
}
const root=fileURLToPath(new URL('../',import.meta.url));
const project='recepciones-despachos';
const target='https://acsa-quality-hub-backend-git-feature-ne-75db42-shoffia3009-4600.vercel.app';
const rc=JSON.parse(await readFile(join(root,'.firebaserc'),'utf8'));
if(rc.projects?.default!==project)throw Error('El proyecto de Firebase no coincide con ACSA');
function node(script,parameters=[]){
 const result=spawnSync(process.execPath,[script,...parameters],{cwd:root,stdio:'inherit'});
 if(result.error)throw result.error;
 if(result.status!==0)throw Error('Falló la verificación o publicación: '+script);
}
for(const test of ['reception-forms-test.mjs','modules-test.mjs','reception-analytics-test.mjs','security-hardening-test.mjs'])node(join(root,'tests',test));
node(join(root,'backend/tests/hosting-entry.test.mjs'));
const staging=await mkdtemp(join(tmpdir(),'acsa-hosting-preview-'));
try{
 node(join(root,'backend/scripts/build-hosting-entry.mjs'),[staging,target,'--preview']);
 if(args[0]==='--check'){
  console.log('OK: entrada protegida verificada; no se publicó ni se autorizó producción.');
 }else{
  const firebase=createRequire(import.meta.url).resolve('firebase-tools/lib/bin/firebase.js');
  node(firebase,['hosting:channel:deploy','acsa-neon-pr17','--expires','7d','--project',project,'--config',resolve(staging,'firebase.json'),'--non-interactive']);
  console.log('Canal Preview publicado. Falta verificar acceso, identidad y operaciones de extremo a extremo.');
 }
}finally{await rm(staging,{recursive:true,force:true});}
