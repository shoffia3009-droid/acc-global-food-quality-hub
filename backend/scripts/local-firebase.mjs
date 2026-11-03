import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
export const VERSION='12.19.0';
export const BASE=`https://www.gstatic.com/firebasejs/${VERSION}/`;
export const LOCAL=`/vendor/firebase/${VERSION}/`;
const hashes={app:'39a50952b5def557337b2290069c7d7371f3515ad46c44a43b9c520f734d8d14',auth:'59f60ce3adcb4c85a5260e963fd14134eec088de5b18ddfb9e95771c72f65264',firestore:'86cfce95e3b598a2c0188a06b98fa1adc0cdb378bfc0a5ea207dd7627f7e7460','app-check':'8f70ce174e025449bc73185dff619e9c9472b126fb0c242027e4c4b18ddb2ba4'};
export function verifySdk(name,code){
 if(createHash('sha256').update(code).digest('hex')!==hashes[name])throw Error(`Firebase ${name} integrity mismatch`);
 return code.replaceAll(BASE,LOCAL);
}
export async function localFirebase(target,download=fetch){
 const dir=join(target,'vendor','firebase',VERSION);await mkdir(dir,{recursive:true});
 for(const name of Object.keys(hashes)){
  const filename=`firebase-${name}.js`;
  const response=await download(BASE+filename,{signal:AbortSignal.timeout(30000),redirect:'error'});
  if(!response.ok)throw Error(`Firebase ${name} download failed: ${response.status}`);
  await writeFile(join(dir,filename),verifySdk(name,await response.text()));
 }
 for(const file of ['app.js','neon-store.js']){
  const path=join(target,file);await writeFile(path,(await readFile(path,'utf8')).replaceAll(BASE,LOCAL).replaceAll("'./neon-store.js'","'./neon-store.js?v=20261103-login-local-1'"));
 }
 // Existing installations must not reuse a module graph loaded from the CDN.
 for(const file of ['index.html','sw.js']){
  const path=join(target,file);
  const code=(await readFile(path,'utf8')).replaceAll('20261102-neon-1','20261103-login-local-1').replaceAll('20261023-1','20261103-login-diagnostic-1').replace('acsa-shell-20261102-neon-2','acsa-shell-20261103-login-local-1');
  await writeFile(path,code);
 }
}
