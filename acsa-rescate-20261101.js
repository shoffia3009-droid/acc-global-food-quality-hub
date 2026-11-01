import {buildPendingRescue} from './acsa-rescate-export-20261101.js';
const status=document.querySelector('#status'),ownerSelect=document.querySelector('#owner'),button=document.querySelector('#download');
async function readExisting(name,store,key){
 const bases=await indexedDB.databases();
 if(!bases.some(b=>b.name===name))return key===undefined?[]:null;
 const db=await new Promise((resolve,reject)=>{
  const r=indexedDB.open(name);
  r.onupgradeneeded=()=>{r.transaction.abort();reject(new Error('La base local cambió. No se modificó ningún registro.'));};
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
 });
 if(!db.objectStoreNames.contains(store)){db.close();throw new Error('No se encontró la tabla local de pendientes.');}
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(store,'readonly'),r=key===undefined?tx.objectStore(store).getAll():tx.objectStore(store).get(key);
  let result;r.onsuccess=()=>result=r.result;
  tx.oncomplete=()=>{db.close();resolve(result);};
  tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||new Error('No se pudo leer la copia local.'));};
 });
}
async function list(){
 try{
  const jobs=await readExisting('acsa_pending_v1','pending');
  const groups=new Map();
  for(const job of jobs){if(typeof job.owner!=='string'||!job.owner)throw new Error('Hay un envío sin identificación. No se modificó.');groups.set(job.owner,(groups.get(job.owner)||0)+1);}
  ownerSelect.replaceChildren();
  for(const [owner,count] of groups){const option=document.createElement('option');option.value=owner;option.textContent=`Grupo ${ownerSelect.options.length+1} · ${count} envío(s)`;ownerSelect.append(option);}
  status.textContent=jobs.length?`Se encontraron ${jobs.length} envío(s). Selecciona el grupo y descarga la copia.`:'No se encontraron pendientes en este perfil de Chrome. Los datos de otros perfiles o computadores no aparecen aquí.';
  ownerSelect.disabled=button.disabled=!jobs.length;
 }catch(error){status.textContent='No se pudo leer la cola local. '+error.message;}
}
button.addEventListener('click',async()=>{
 button.disabled=true;
 try{
  const owner=ownerSelect.value;
  const rescue=await buildPendingRescue({owner,readPending:async uid=>(await readExisting('acsa_pending_v1','pending')).filter(j=>j.owner===uid),readPhoto:id=>readExisting('acsa_rgcl004_photos','photos',id)});
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(rescue)));
  rescue.sha256=[...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('');
  const url=URL.createObjectURL(new Blob([JSON.stringify(rescue)],{type:'application/json'})),link=document.createElement('a');
  link.href=url;link.download='ACSA_pendientes_rescate.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
  status.textContent=`Copia descargada: ${rescue.pending.length} envío(s) y ${rescue.attachments.length} archivo(s). Los originales siguen intactos.`+(rescue.missingAttachments.length?` No se encontraron ${rescue.missingAttachments.length} archivo(s) referenciados; el informe los identifica.`:'');
 }catch(error){status.textContent='No se pudo descargar la copia. Los originales se conservan. '+error.message;}
 finally{button.disabled=false;}
});
await list();
