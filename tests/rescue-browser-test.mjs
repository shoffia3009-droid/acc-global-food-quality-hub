import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {chromium} from 'playwright';
const root=path.resolve(import.meta.dirname,'..');
const server=http.createServer(async(req,res)=>{
 try{const file=path.resolve(root,'.'+new URL(req.url,'http://local').pathname);if(!file.startsWith(root+path.sep))throw Error('path');const bytes=await fs.readFile(file);res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.html')?'text/html':'application/octet-stream');res.end(bytes);}
 catch{res.statusCode=404;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`,browser=await chromium.launch({headless:true});
try{
 const context=await browser.newContext({acceptDownloads:true}),page=await context.newPage(),external=[];
 page.on('request',request=>{if(!request.url().startsWith(origin+'/'))external.push(request.url());});
 await page.goto(origin+'/acsa-rescate-20261101.html');
 await page.getByRole('status').filter({hasText:'No se encontraron pendientes'}).waitFor();
 assert.deepEqual(await page.evaluate(async()=>await indexedDB.databases()),[],'consultar sin cola no crea bases');
 await page.evaluate(async()=>{
  const open=(name,store)=>new Promise((ok,fail)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>r.result.createObjectStore(store,{keyPath:store==='pending'?'key':'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error);});
  const db=await open('acsa_pending_v1','pending');await new Promise((ok,fail)=>{const tx=db.transaction('pending','readwrite');for(let i=0;i<6;i++)tx.objectStore('pending').put({key:`job${i}`,owner:i<5?'owner-one':'owner-two',id:`r${i}`,payload:{producto:'Nuez',evidencias:[{localPhotoId:'photo1'},{localPhotoId:'missing'}]}});tx.oncomplete=ok;tx.onerror=()=>fail(tx.error);});db.close();
  const photos=await open('acsa_rgcl004_photos','photos');await new Promise((ok,fail)=>{const tx=photos.transaction('photos','readwrite');tx.objectStore('photos').put({id:'photo1',name:'prueba.pdf',blob:new Blob([new Uint8Array([0,1,255,128])],{type:'application/pdf'})});tx.oncomplete=ok;tx.onerror=()=>fail(tx.error);});photos.close();
 });
 await page.reload();await page.getByRole('status').filter({hasText:'Se encontraron 6'}).waitFor();
 const before=await page.evaluate(async()=>new Promise(ok=>{const r=indexedDB.open('acsa_pending_v1');r.onsuccess=()=>{const db=r.result,q=db.transaction('pending','readonly').objectStore('pending').getAll();q.onsuccess=()=>{db.close();ok(JSON.stringify(q.result));};};}));
 const event=page.waitForEvent('download');await page.getByRole('button',{name:'Descargar copia de pendientes'}).click();const download=await event;
 const result=JSON.parse(await fs.readFile(await download.path(),'utf8'));
 assert.equal(result.pending.length,5);assert.equal(result.attachments.length,1);assert.deepEqual(result.missingAttachments,['missing']);
 assert.deepEqual([...Buffer.from(result.attachments[0].base64,'base64')],[0,1,255,128]);
 const {sha256,...body}=result;const crypto=await import('node:crypto');assert.equal(sha256,crypto.createHash('sha256').update(JSON.stringify(body)).digest('hex'));
 const after=await page.evaluate(async()=>new Promise(ok=>{const r=indexedDB.open('acsa_pending_v1');r.onsuccess=()=>{const db=r.result,q=db.transaction('pending','readonly').objectStore('pending').getAll();q.onsuccess=()=>{db.close();ok(JSON.stringify(q.result));};};}));
 assert.equal(after,before,'ningún envío cambia ni se borra');assert.deepEqual(external,[],'sin conexión a servicios externos');
 console.log('Navegador real: detecta cola, copia cinco envíos y PDF íntegro, informa faltantes, separa usuarios, verifica huella y conserva IndexedDB.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
