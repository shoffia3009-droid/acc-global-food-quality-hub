import assert from 'node:assert/strict';
import path from 'node:path';
import {publishRescue,RESCUE_FILES} from '../scripts/publicar-rescate.mjs';
const root=path.resolve(import.meta.dirname,'..'),old='sites/recepciones-despachos/versions/old',next='sites/recepciones-despachos/versions/new';
const config={headers:[{glob:'**',headers:{'Content-Security-Policy':"default-src 'self'"}}],redirects:[{glob:'/old',location:'/',statusCode:302}]};
async function scenario({race=false,corrupt=false,missingHash=false}={}){
 let reads=0,releases=0,files={},state='CREATED';const calls=[];
 const request=async o=>{
  calls.push(o);
  const p=o.url.replace('https://firebasehosting.googleapis.com/v1beta1/','');
  if(o.method==='GET'&&p.endsWith('/channels/live')){reads++;return {release:{name:race&&reads>1?'changed':'original',version:{name:releases?next:old}}};}
  if(o.method==='GET'&&p===old)return {config};
  if(o.method==='GET'&&p.startsWith(old+'/files'))return {files:[{path:'/index.html',hash:'a'.repeat(64)},{path:'/app.js',hash:'b'.repeat(64)}]};
  if(o.method==='POST'&&p==='sites/recepciones-despachos/versions'){assert.deepEqual(o.data,{config});return {name:next};}
  if(o.method==='POST'&&p.endsWith(':populateFiles')){files=o.data.files;return {uploadRequiredHashes:missingHash?['f'.repeat(64)]:Object.entries(files).filter(([p])=>p.startsWith('/acsa-')).map(([,h])=>h),uploadUrl:'https://upload-firebasehosting.googleapis.com/upload/'+next+'/files'};}
  if(o.url.startsWith('https://upload-firebasehosting.googleapis.com/'))return {};
  if(o.method==='PATCH'){assert.deepEqual(o.data,{status:'FINALIZED'});state='FINALIZED';return {};}
  if(o.method==='GET'&&p===next)return {status:state,config};
  if(o.method==='GET'&&p.startsWith(next+'/files'))return {files:Object.entries(files).filter(([p])=>!corrupt||p!=='/app.js').map(([path,hash])=>({path,hash}))};
  if(o.method==='POST'&&p.includes('/channels/live/releases?')){releases++;return {name:'release-new'};}
  throw Error('Unexpected request '+o.method+' '+p);
 };
 try{const result=await publishRescue({root,request});return {result,releases,calls};}
 catch(error){return {error,releases,calls};}
}
const ok=await scenario();assert.equal(ok.releases,1);assert.equal(ok.result.preservedFiles,2);assert.deepEqual(ok.result.addedFiles,RESCUE_FILES);
assert.ok(ok.calls.every(c=>!['DELETE','PUT'].includes(c.method)));
for(const options of [{race:true},{corrupt:true},{missingHash:true}]){const r=await scenario(options);assert.ok(r.error);assert.equal(r.releases,0,'ningún fallo de conservación publica');}
console.log('Publicación de rescate: conserva manifiesto y configuración, añade tres archivos, detiene cambios concurrentes y archivos faltantes antes de publicar.');
