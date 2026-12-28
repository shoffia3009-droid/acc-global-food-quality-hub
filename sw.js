// Corrección RG y sincronización 2026-10-22 · Auditoría 22-10-2026: se agrega plantilla RG-CL-001 al caché sin conexión (AUD-M04)
const CACHE='acsa-shell-20261228-63-signum';
const LOCAL=['./neon-store.js','./neon-client-core.js','./','./index.html','./boot-guard.js?v=20261225-s34','./styles.css?v=20261226-s44','./config.js?v=20261102-neon-1','./app.js?v=20261228-s61','./voz.js?v=20261225-s34','./compartir.js?v=20261225-s34','./turno.js?v=20261225-s34','./nsc-proceso.js?v=20261228-s63','./ncc-proceso.js?v=20261225-s34','./sala-mecanica.js?v=20261228-s61','./nds-hub.js?v=20261225-s35','./vista-cliente.js?v=20261225-s34','./portal-cliente.js?v=20261225-s34','./congelado.js?v=20261228-s60','./almendra.js?v=20261225-s34','./grandes-industrias.js?v=20261225-s34','./grandes-industrias.js?v=20261225-s34','./assets/congelado/TEMPLATE_RG-CL-078.xlsx','./assets/congelado/TEMPLATE_RG-CL-079.xlsx','./assets/congelado/linea3d.js?v=20261225-s34','./assets/congelado/linea3d.css?v=20261225-s34','./assets/congelado/linea3d.html.part?v=20261225-s34','./assets/congelado/giro/f00.jpg','./assets/congelado/giro/f01.jpg','./assets/congelado/giro/f02.jpg','./assets/congelado/giro/f03.jpg','./assets/congelado/giro/f04.jpg','./assets/congelado/giro/f05.jpg','./assets/congelado/giro/f06.jpg','./assets/congelado/giro/f07.jpg','./assets/congelado/giro/f08.jpg','./assets/congelado/giro/f09.jpg','./assets/congelado/giro/f10.jpg','./assets/congelado/giro/f11.jpg','./assets/congelado/giro/f12.jpg','./assets/congelado/giro/f13.jpg','./assets/congelado/giro/f14.jpg','./assets/congelado/giro/f15.jpg','./assets/congelado/giro/f16.jpg','./assets/congelado/giro/f17.jpg','./assets/congelado/giro/f18.jpg','./assets/congelado/giro/f19.jpg','./assets/congelado/giro/f20.jpg','./assets/congelado/giro/f21.jpg','./assets/congelado/giro/f22.jpg','./assets/congelado/giro/f23.jpg','./assets/congelado/giro/f24.jpg','./assets/congelado/cereza-congelada.jpg','./assets/piscinas/cereza-sulfitada.jpg','./assets/grandes/mani-fondo-negro.jpg','./assets/fonts/anton-sub.woff','./assets/nsc/TEMPLATE_RG-CL-044.xlsx','./assets/congelado/estacion/e00.jpg','./assets/congelado/estacion/e01.jpg','./assets/congelado/estacion/e02.jpg','./assets/congelado/estacion/e03.jpg','./assets/congelado/estacion/e04.jpg','./assets/congelado/estacion/e05.jpg','./assets/congelado/estacion/e06.jpg','./assets/congelado/estacion/e07.jpg','./assets/congelado/estacion/e08.jpg','./assets/congelado/estacion/e09.jpg','./assets/congelado/estacion/e10.jpg','./assets/congelado/estacion/e11.jpg','./assets/congelado/fotos/calibrador.jpg','./assets/congelado/fotos/cinta-calibrador.jpg','./assets/congelado/fotos/descarozadoras.jpg','./assets/congelado/fotos/despalilladora-video.jpg','./assets/congelado/fotos/despalilladora.jpg','./assets/congelado/fotos/elevador2.jpg','./assets/congelado/fotos/envasado.jpg','./assets/congelado/fotos/sortex.jpg','./assets/congelado/fotos/tina1.jpg','./assets/congelado/fotos/tina2.jpg','./assets/congelado/fotos/tinas34.jpg','./assets/nsc/pieza-tres-cuartos.jpg','./assets/nsc/mitad-intacta.jpg','./assets/nsc/trozo-medidor.jpg','./assets/nsc/presentacion-chilenut.jpg','./assets/nsc/mitad-hd.jpg','./assets/nsc/mitad-falta-octavo.jpg','./assets/nsc/large-hd.jpg','./assets/nsc/afiche-chilenut-mini.jpg','./reception-records.js','./rg063-imagen.js','./nsc-analytics.js?v=20261125-1','./quality-hub-views.js?v=20261225-s34','./almond-analytics.js?v=20261116-1','./daily-mail.js?v=20261116-1','./server-errors.js','./review-inbox.js?v=20261225-s34','./workbook-merge.js?v=20261110-1','./reclamos.js?v=20261110-3','./reclamos-ui.js?v=20261110-3','./reclamos-plantillas.js?v=20261110-1','./reception-analytics.js','./reception-analytics-ui.js','./xlsx-lite.js','./review-identity.js','./assets/jszip.min.js','./auth-access.js','./sync-store.js','./ai-expert.js','./ai-llm.js','./aql-engine.js','./life-engine.js','./vida-util.js?v=20261226-s44','./laboratorios.js?v=20261225-s34','./vida-util-plan.js?v=20261226-s44','./assets/vida-util-maestro.json?v=20261225-s34','./piscinas.js?v=20261225-s34','./piscinas.css?v=20261225-s34','./assets/piscinas-originales.json','./assets/globalfood-logo.svg','./assets/salamecanica/nuez-volando.jpg','./assets/signum-logo.svg','./assets/signum-ingreso.jpg','./manifest.webmanifest','./assets/app/icon-192.png','./assets/app/icon-512.png','./assets/app/icon-maskable-512.png','./assets/app/apple-touch-icon.png','./assets/app/signum-favicon-32.png','./favicon.ico','./assets/nsc/afiche-chilenut.jpg','./assets/globalfood-logo.png','./assets/acsa-logo.png','./assets/almendra/portada.jpg','./assets/nch44-data.js','./portada.css?v=20261225-s34','./tablero.css?v=20261225-s34','./retail.css?v=20261225-s34','./procesos.css?v=20261228-s61','./diseno.css?v=20261225-s35','./assets/retail/almendras.jpg','./assets/retail/nueces.jpg','./assets/retail/pasas.jpg','./portada.js?v=20261226-s44','./assets/navidad/arbol-verano.jpg?v=20261225-s34','./assets/anonuevo/fuegos-2027.jpg?v=20261226-s44','./assets/fonts/archivo-var.woff2','./assets/fonts/playfair-sub.woff2','./assets/reception-templates/TEMPLATE_RG-CL-063.xlsx','./assets/reception-templates/TEMPLATE_RG-CL-001.xlsx','./assets/portada4/avellana-pelada.jpg','./assets/portada4/avellanas-h.jpg','./assets/portada4/avellanas-p.jpg','./assets/portada4/avellanas-v.jpg','./assets/portada4/mani-p.jpg','./assets/portada4/nueces-h.jpg','./assets/portada4/nueces-p.jpg','./assets/portada4/nueces-v.jpg','./assets/portada4/nuez-sin-cascara.jpg'];
LOCAL.push(...["./assets/reclamos/PLANTILLA_RECLAMOS_PROVEEDORES.pptx", "./assets/reclamos/PLANTILLA_RG-CL-114.docx", "./assets/reclamos/RG-PL-140-plantilla.xlsx"]);
LOCAL.push(...["./assets/piscinas-originales/RC-CL-02 REGISTRO MEDICION PPM(1).xlsx", "./assets/piscinas-originales/RG-CL-023 Registro recepcion cerezas(1).xlsx", "./assets/piscinas-originales/RG-CL-023a Registro recepcion cerezas(1).xlsx", "./assets/piscinas-originales/RG-CL-072  PPM SOLUCION PISCINAS 2025.xlsx", "./assets/piscinas-originales/RG-CL-073 control pedicelo(1).xlsx", "./assets/piscinas-originales/RG-CL-095 Calidad piscinas(1).xlsx"]);
const REMOTE=['https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js','https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js','https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/environments/RoomEnvironment.js','https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js','https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js','https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js','https://www.gstatic.com/firebasejs/12.19.0/firebase-ai.js','https://www.gstatic.com/firebasejs/12.19.0/firebase-app-check.js','https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js','https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js','https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'];

// Instalación: una librería externa caída ya no impide instalar la versión nueva.
// 24-12-2026: plan gratis de Firebase (10 GB/mes). Cada versión nueva bajaba de nuevo ~13 MB por equipo.
// Ahora: el código (html/js/css) va en la caché de la versión; fotos, plantillas y librerías van en una caché
// que se conserva entre versiones y solo baja lo que falta.
const STATIC='signum-static-v1';
const isCode=u=>/(\/|\.html|\.js|\.css|\.json)(\?|$)/.test(u)||u==='./';
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE),stat=await caches.open(STATIC);
 await cache.addAll(LOCAL.filter(isCode).map(url=>new Request(url,{cache:'no-cache'})));
 await Promise.allSettled(LOCAL.filter(u=>!isCode(u)).map(async url=>{if(await stat.match(url))return;const r=await fetch(url);if(r.ok)await stat.put(url,r)}));
 await Promise.allSettled(REMOTE.map(async url=>{if(await stat.match(url))return;const response=await fetch(url,{mode:'cors'});if(response.ok)await stat.put(url,response)}));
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
 // Same-origin Preview APIs must never enter the shared shell cache.
 if(url.pathname.startsWith('/api/')||event.request.headers.has('authorization')||url.searchParams.has('_vercel_share'))return;
 const local=url.origin===self.location.origin;
 const library=REMOTE.includes(url.href);
 if(!local&&!library)return; // Never cache user API requests or credentials.
 if(local&&(/\.(?:mp4|webm)$/.test(url.pathname)||event.request.headers.has('range')))return; // Video: lo maneja el navegador directo.
 if(local&&url.pathname.startsWith('/__/'))return; // Rutas reservadas de Firebase (autenticación).
 const fresh=local&&(event.request.mode==='navigate'||url.pathname.endsWith('/')||/\.(?:html|js|css|json)$/.test(url.pathname));
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  if(fresh){
   try{const response=await fetch(event.request,{cache:'no-cache'});if(response.ok)await cache.put(event.request,response.clone());return response}
   catch(error){const cached=await cache.match(event.request)||(event.request.mode==='navigate'?await cache.match('./index.html'):null);if(cached)return cached;throw error}
  }
  const stat=await caches.open(STATIC);
  const cached=await stat.match(event.request)||await cache.match(event.request);
  if(cached)return cached;
  const response=await fetch(event.request);
  if(response.ok&&(local||library))await stat.put(event.request,response.clone());
  return response;
 })());
});