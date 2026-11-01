// Add three read-only rescue files while preserving every current live file and ServingConfig.
// Firebase Hosting REST reference: https://firebase.google.com/docs/hosting/api-deploy
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const SITE='recepciones-despachos',BASE='https://firebasehosting.googleapis.com/v1beta1/';
export const RESCUE_FILES=['acsa-rescate-20261101.html','acsa-rescate-20261101.js','acsa-rescate-export-20261101.js'];
const stable=value=>value&&typeof value==='object'?(Array.isArray(value)?value.map(stable):Object.fromEntries(Object.keys(value).sort().map(k=>[k,stable(value[k])]))):value;
export async function publishRescue({request,root,onPrepared=async()=>{}}){
 const api=async(method,route,data)=>request({method,url:BASE+route,...(data!==undefined?{data}:{} )});
 const channel=()=>api('GET',`sites/${SITE}/channels/live`);
 const current=await channel(),previous=current.release?.version?.name;
 if(!previous?.startsWith(`sites/${SITE}/versions/`))throw Error('No se pudo identificar la versión activa.');
 const version=await api('GET',previous);
 async function manifest(name){
  const files={};let token='';
  do{const r=await api('GET',`${name}/files?status=ACTIVE&pageSize=1000${token?'&pageToken='+encodeURIComponent(token):''}`);
   for(const f of r.files||[]){if(!f.path.startsWith('/')||!/^[0-9a-f]{64}$/.test(f.hash))throw Error('Manifiesto inválido.');if(f.path in files)throw Error('Ruta repetida en manifiesto.');files[f.path]=f.hash;}
   token=r.nextPageToken||'';
  }while(token);return files;
 }
 const original=await manifest(previous);
 if(!original['/index.html']||!original['/app.js'])throw Error('El manifiesto no contiene la aplicación actual.');
 const files={...original},uploads=new Map(),rawFiles=new Map();let added=0;
 for(const name of RESCUE_FILES){
  const raw=await fs.readFile(path.join(root,name)),compressed=gzipSync(raw),hash=createHash('sha256').update(compressed).digest('hex'),p='/'+name;
  if(original[p]&&original[p]!==hash)throw Error('Ya existe una página de rescate distinta. No se reemplazó.');
  if(!original[p])added++;files[p]=hash;uploads.set(hash,compressed);rawFiles.set(name,raw);
 }
 if(!added)return {unchanged:true,previous,preservedFiles:Object.keys(original).length};
 const created=await api('POST',`sites/${SITE}/versions`,{config:version.config||{}}),name=created.name;
 if(!name?.startsWith(`sites/${SITE}/versions/`))throw Error('Versión nueva no válida.');
 const pairs=Object.entries(files);
 for(let start=0;start<pairs.length;start+=1000){
  const populated=await api('POST',`${name}:populateFiles`,{files:Object.fromEntries(pairs.slice(start,start+1000))});
  for(const hash of populated.uploadRequiredHashes||[]){
   if(!uploads.has(hash))throw Error('Hosting solicitó resubir un archivo original; se detuvo sin publicar.');
   const url=new URL(populated.uploadUrl);
   if(url.origin!=='https://upload-firebasehosting.googleapis.com'||!url.pathname.startsWith(`/upload/${name}/files`))throw Error('Destino de carga inesperado.');
   await request({method:'POST',url:url.href+'/'+hash,data:uploads.get(hash),headers:{'Content-Type':'application/octet-stream'}});
  }
 }
 await api('PATCH',`${name}?update_mask=status`,{status:'FINALIZED'});
 const prepared=await api('GET',name),after=await manifest(name);
 if(prepared.status!=='FINALIZED'||JSON.stringify(stable(prepared.config||{}))!==JSON.stringify(stable(version.config||{})))throw Error('La configuración preparada no coincide con la activa.');
 if(Object.keys(after).length!==Object.keys(files).length||Object.entries(files).some(([p,h])=>after[p]!==h))throw Error('El manifiesto preparado no conserva todos los archivos.');
 const summary={previous,prepared:name,preservedFiles:Object.keys(original).length,addedFiles:RESCUE_FILES};
 await onPrepared(summary);
 const latest=await channel();if(latest.release?.name!==current.release.name||latest.release?.version?.name!==previous)throw Error('El sitio cambió durante la preparación. Se detuvo sin publicar.');
 const release=await api('POST',`sites/${SITE}/channels/live/releases?versionName=${encodeURIComponent(name)}`,{message:'Añadir rescate local de pendientes; conservar aplicación y configuración activas'});
 if((await channel()).release?.version?.name!==name)throw Error('La confirmación de publicación no coincide. Revisar estado antes de reintentar.');
 return {...summary,release:release.name,url:`https://${SITE}.web.app/acsa-rescate-20261101.html`};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===path.resolve(process.argv[1])){
 try{
  if(!process.argv.includes('--publish-readonly-rescue'))throw Error('Falta la opción explícita de publicación del rescate.');
  const credentials=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON||'null');
  if(!credentials||credentials.project_id!==SITE)throw Error('Falta una cuenta de despliegue del proyecto correcto.');
  const {GoogleAuth}=await import('google-auth-library');
  const client=await new GoogleAuth({credentials,scopes:['https://www.googleapis.com/auth/firebase.hosting']}).getClient();
  const result=await publishRescue({root:path.resolve(import.meta.dirname,'..'),request:async options=>{
   try{return (await client.request(options)).data;}
   catch(error){throw Error(`Hosting ${options.method}: HTTP ${error.response?.status||'sin respuesta'}. No se imprimieron credenciales.`);}
  },onPrepared:async summary=>fs.writeFile('rescate-preparado.json',JSON.stringify(summary,null,2))});
  await fs.writeFile('rescate-publicacion.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 }catch(error){console.error(error.message);process.exitCode=1;}
}
