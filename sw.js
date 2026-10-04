const CACHE='acsa-shell-20261004-home-pools-fix-3';
const LOCAL=['./','./index.html','./styles.css?v=20261004-qh-home-4','./config.js','./app.js?v=20261004-qh-home-4','./sync-store.js','./ai-expert.js','./aql-engine.js','./life-engine.js','./piscinas.js?v=20261004-home-piscinas-5','./piscinas.css?v=20261004-home-piscinas-5','./assets/piscinas-originales.json','./assets/globalfood-logo.svg','./assets/globalfood-logo.png','./assets/acsa-logo.png','./assets/logistica-premium.png','./assets/planta-real.png','./assets/planta-real-hd.png','./assets/piscinas-portada.jpg','./assets/nch44-data.js'];
LOCAL.push(...["./assets/piscinas-originales/RC-CL-02 REGISTRO MEDICION PPM(1).xlsx", "./assets/piscinas-originales/RG-CL-023 Registro recepcion cerezas(1).xlsx", "./assets/piscinas-originales/RG-CL-023a Registro recepcion cerezas(1).xlsx", "./assets/piscinas-originales/RG-CL-072  PPM SOLUCION PISCINAS 2025.xlsx", "./assets/piscinas-originales/RG-CL-073 control pedicelo(1).xlsx", "./assets/piscinas-originales/RG-CL-095 Calidad piscinas(1).xlsx"]);
const REMOTE=['https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js','https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js','https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js','https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js','https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js','https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'];

// Instalación: una librería externa caída ya no impide instalar la versión nueva.
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(LOCAL.map(url=>new Request(url,{cache:'reload'})));
 await Promise.allSettled(REMOTE.map(async url=>{const response=await fetch(url,{mode:'cors',cache:'reload'});if(response.ok)await cache.put(url,response)}));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim();
 for(const key of await caches.keys())if(key.startsWith('acsa-shell-')&&key!==CACHE)await caches.delete(key);
})()));
// Página y código de la app: primero la red (la versión publicada llega al recargar); sin conexión, la copia guardada.
// Imágenes, Excel originales y librerías: primero la copia guardada.
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const url=new URL(event.request.url);
 const local=url.origin===self.location.origin;
 const library=REMOTE.includes(url.href);
 if(!local&&!library)return; // Never cache user API requests or credentials.
 if(local&&url.pathname.startsWith('/__/'))return; // Rutas reservadas de Firebase (autenticación).
 const fresh=local&&(event.request.mode==='navigate'||url.pathname.endsWith('/')||/\.(?:html|js|css|json)$/.test(url.pathname));
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(fresh){
   try{const response=await fetch(event.request,{cache:'no-store'});if(response.ok)await cache.put(event.request,response.clone());return response}
   catch(error){const cached=await cache.match(event.request)||(event.request.mode==='navigate'?await cache.match('./index.html'):null);if(cached)return cached;throw error}
  }
  const cached=await cache.match(event.request);
  if(cached)return cached;
  const response=await fetch(event.request);
  if(response.ok&&local)await cache.put(event.request,response.clone());
  return response;
 })());
});
