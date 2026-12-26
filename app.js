import {initReceptionAnalytics,refreshReceptionAnalytics,rg001Rows} from './reception-analytics-ui.js';
import {initAlmondDashboard,refreshAlmondDashboard} from './almond-analytics.js?v=20261116-1';
import {initReclamos,render as renderReclamos} from './reclamos-ui.js?v=20261110-3';
import {buildInbox,allowedDecisions,needsReason,signDecision,POLICY as REVIEW_POLICY} from './review-inbox.js?v=20261225-s34';
let reviewTab='porFirmar';
import {openRecordDetail,openWorkbookViewer,openEvidenceViewer,searchByLot,globalSearch,computeDashboard,roleInfo,ROLE_MATRIX,columnChart,mergeAnalyses,openBookViewer} from './quality-hub-views.js?v=20261225-s34';
let receptionAnalysesCache=[];
import {analysisId,parseRg001Sheet} from './reception-analytics.js';
import {readXlsx,XLSX_LITE} from './xlsx-lite.js';
import {parseRg063Sheet,rg063Rows} from './almond-analytics.js?v=20261116-1';
import {openDailyMail} from './daily-mail.js?v=20261116-1';
import {personKey,reviewAuthors} from './review-identity.js';
import {chileToday, lifeStatus} from './life-engine.js';
import {mountPools} from './piscinas.js?v=20261225-s34';
import {mountNsc} from './nsc-proceso.js?v=20261225-s34';
import {mountNcc} from './ncc-proceso.js?v=20261225-s34';
import {mountNdsHub} from './nds-hub.js?v=20261225-s35';
import {clienteProcesoEvents,clienteDespachos,clienteLaboratorio} from './vista-cliente.js?v=20261225-s34';
import {mountCongelado} from './congelado.js?v=20261225-s34';
import {mountAlmendra} from './almendra.js?v=20261225-s34';
import {mountVidaUtil} from './vida-util.js?v=20261226-s40';
import {mountLaboratorios,labDeCorreo} from './laboratorios.js?v=20261225-s34';
import {VU_CIERRES,accionLote} from './vida-util-plan.js?v=20261226-s40';
import {mountGrandesIndustrias} from './grandes-industrias.js?v=20261225-s34';
import {initVozGlobal} from './voz.js?v=20261225-s34';
import {compartirWhatsApp} from './compartir.js?v=20261225-s34';
import {turnoHtml,bindTurno} from './turno.js?v=20261225-s34';
import {resolveAqlInspection, decideAqlInspection, resolveAqlForLetter, recommendInspectionSwitch} from './aql-engine.js';
import {enqueue, pending, acknowledge, removeJobs} from './sync-store.js';
import {buildExpertAnswer} from './ai-expert.js';
import {askQualityAi,aiErrorMessage,aiErrorDetail,renderMarkdownSafe} from './ai-llm.js';
import {evaluateAuthAccess,isAuthCacheFresh} from './auth-access.js';
import {buildRg063Workbook,buildRg001OriginalWorkbook,calculateRg063Total,calculateRg001,renderRg001Form,renderRg063Form,updateRg001Results,RG063_DEFECTS,RG063_INSECTO,rg063Insecto,rg063Unidades100,rg063UnidadesOnza,rg063Lecturas100,rg063LecturasOnza,rg063Rayadas} from './reception-records.js';
import {rg063ImageReport} from './rg063-imagen.js';
import {renderNscForm,parseNscSheet,nscNormalize,nscKey,NSC_KIND} from './nsc-analytics.js?v=20261125-1';
import { initializeApp, deleteApp } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js';
import { getAuth, initializeAuth, inMemoryPersistence, browserPopupRedirectResolver, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, sendEmailVerification, sendPasswordResetEmail, signOut, GoogleAuthProvider, signInWithPopup, signInWithRedirect, linkWithCredential, getRedirectResult, reauthenticateWithPopup, OAuthProvider, EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js';
import { getFirestore, collection, doc, setDoc, getDoc, getDocs, getDocFromServer, runTransaction, serverTimestamp, onSnapshot, writeBatch, Timestamp, uploadNeonFile, downloadNeonFile } from './neon-store.js';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-app-check.js';

const cfg = {...(window.ACSA_FIREBASE_CONFIG || {})};
const NCH = window.NCH44_DATA || null;
const AQL_CATALOG_VERSION='NCH44-ISO2859-1-v2-20261008';
const AQL_LETTERS=['A','B','C','D','E','F','G','H','J','K','L','M','N','P','Q','R','S'];
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
// Datos locales separados por usuario: el siguiente usuario del mismo equipo no ve los datos del anterior.
const USER_KEYS=new Set(['acsa_records','acsa_requirements','acsa_ov_cache','acsa_life_reports','acsa_life_levantamientos','acsa_generated_docs','acsa_aql_inspections','draft_recepcion','draft_recepcion_rg001','draft_recepcion_rg063','draft_despacho']);
let storageOwner=null;
let registrationProfileReady=null;
const storageKey=k=>USER_KEYS.has(k)?(storageOwner?`${k}::${storageOwner}`:null):k;
const local={get(k,d=[]){const key=storageKey(k);if(!key)return d;try{return JSON.parse(localStorage.getItem(key))??d}catch{return d}},set(k,v){const key=storageKey(k);if(!key)return;localStorage.setItem(key,JSON.stringify(v))},remove(k){const key=storageKey(k);if(key)localStorage.removeItem(key)}};
const esc=(s='')=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const today=chileToday;
const clean=(s='archivo')=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9._-]+/g,'_').slice(0,100);
const xlsxSafe=v=>typeof v==='string'&&/^[=+@-]/.test(v)?`'${v}`:v;
const xlsxSafeRows=rows=>rows.map(row=>row.map(xlsxSafe));
const xlsxSafeObjects=rows=>rows.map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,xlsxSafe(v)])));
const uid=()=>`${Date.now()}_${Math.random().toString(36).slice(2,8)}`;

let invoiceCandidates=[];
let dispatchKind=null;
let mailBridgeReady=Promise.resolve();
let corporateMailTimer=null;
let auth,db,currentUser=null,currentRole='',cloudReady=false;
let qualityEvidence=[], qualityAudit=[];
let records=local.get('acsa_records',[]), requirements=local.get('acsa_requirements',[]), ovCache=[], lifeReports=local.get('acsa_life_reports',[]), lifeLevantamientos=local.get('acsa_life_levantamientos',[]), generatedDocs=local.get('acsa_generated_docs',[]), aqlInspections=local.get('acsa_aql_inspections',[]);
let lastAql=null, pendingLifeAlert=null, lifeException=null;
let firebaseApp=null;
try{
 firebaseApp=initializeApp(cfg);
 // App Check: registrar la clave publica de reCAPTCHA Enterprise antes de usar AI Logic.
 // No activar enforcement en Firebase hasta verificar solicitudes reales con tokens validos.
 const appCheckSiteKey=String(window.ACSA_APP_CHECK_SITE_KEY||'').trim();
 if(appCheckSiteKey){
  try{initializeAppCheck(firebaseApp,{provider:new ReCaptchaEnterpriseProvider(appCheckSiteKey),isTokenAutoRefreshEnabled:true})}
  catch(error){console.error('App Check init',error)}
 }else{console.warn('App Check sin clave de sitio: configurar ACSA_APP_CHECK_SITE_KEY en config.js')}
 auth=getAuth(firebaseApp);db=getFirestore(firebaseApp);cloudReady=true;
}catch(e){console.error('Firebase init',e)}

// Archivos locales pendientes en IndexedDB; respaldo autenticado y verificado en el servicio de datos.
const MIME_BY_EXT={xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',xls:'application/vnd.ms-excel',pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',doc:'application/msword',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'};
function blobWithType(blob,name=''){const ext=String(name||blob?.name||'').split('.').pop().toLowerCase();const type=blob?.type||MIME_BY_EXT[ext]||'';return type&&type!==blob.type?new Blob([blob],{type}):blob}
const isRemoteMeta=m=>Boolean(m?.storageRef?.startsWith('neon:')||m?.dataUrl||m?.remoteEvidenceId);
const cloud={
 async upload(path,blob){requireWriteAccess();const match=/^piscinas\/([^/]+)\//.exec(path);if(!match)throw new Error('Falta vincular el archivo a su registro.');return uploadNeonFile(path,blob,{parentCollection:'piscinasEventos',parentId:match[1]});},
 blob:path=>downloadNeonFile(path),
 async exists(path){try{await downloadNeonFile(path);return true;}catch{return false;}}
};

const nscLive=mountNsc($('#nsc'),{
 user:()=>currentUser,
 canWrite:()=>canCurrentUserWrite(),
 getApp:()=>firebaseApp,
 // Se guardan en piscinasEventos (colección ya habilitada en la base, solo agrega) marcados modulo:'nsc'.
 push:(id,data)=>{requireWriteAccess();return setDoc(doc(db,'piscinasEventos',id),{...data,modulo:'nsc',createdAtServer:serverTimestamp()})},
 firma:()=>firmaToken(),firmante:()=>firmaActual()?.nombre||'',ensureFirma:()=>ensureFirma(),
 JSZip:()=>window.JSZip,download:(blob,name)=>downloadBlob(blob,name),
 pull:async()=>{const result=await getDocs(collection(db,'piscinasEventos'));return result.docs.map(d=>({...d.data(),id:d.id})).filter(e=>e.modulo==='nsc')},
 // 12-12-2026: foto de evidencia adjunta a un análisis guardado.
 evidence:async(eventId,file)=>{const meta={name:file.name,type:file.type,size:file.blob?.size||0,storagePath:`nsc/${eventId}/${file.id}_${clean(file.name)}`,localPhotoId:file.id};const next=await uploadLocalMedia({...meta,_blob:file.blob},{parentCollection:'piscinasEventos',parentId:eventId});if(next.storageRef||next.driveFileId)await saveEvidenceLink('piscinasEventos',eventId,next,{label:'Evidencia Nuez sin cáscara'});return next},
 evidenceCount:(eventId)=>evidenceFor('piscinasEventos',eventId).length
});
// 24-12-2026: Nuez con cáscara (NCC) en vivo, inspección RG-CL-040; cumple/no cumple según norma NDS (pedido de Cristina).
const nccLive=mountNcc($('#ncc'),{
 user:()=>currentUser,
 canWrite:()=>canCurrentUserWrite(),
 push:(id,data)=>{requireWriteAccess();return setDoc(doc(db,'piscinasEventos',id),{...data,modulo:'ncc',createdAtServer:serverTimestamp()})},
 pull:async()=>{const result=await getDocs(collection(db,'piscinasEventos'));return result.docs.map(d=>({...d.data(),id:d.id})).filter(e=>e.modulo==='ncc')},
 firma:()=>firmaToken(),firmante:()=>firmaActual()?.nombre||'',ensureFirma:()=>ensureFirma(),
 download:(blob,name)=>downloadBlob(blob,name),getApp:()=>firebaseApp
});
// 24-12-2026: Módulo APARTE para Nueces del Sur (pedido de Cristina). Solo lectura; muestra solo procesos marcados con Mandante = NDS.
// El filtro a NDS se hace por el evento de proceso (data.mandante==='nds'); se devuelven solo los eventos de esos procesos.
// 25-12-2026: el módulo usa el mismo filtro que el servidor aplica al usuario del cliente (Cliente o Mandante = NDS),
// así lo que ve Administración es exactamente lo que ve Nueces del Sur. Despachos y Laboratorio incluidos.
let ndsNomCache=null;async function ndsNombres(){if(ndsNomCache&&Date.now()-ndsNomCache.at<60000)return ndsNomCache.v;const v=await ndsNombres0();ndsNomCache={at:Date.now(),v};return v}
async function ndsNombres0(){if(!navigator.onLine)return 'NDS, Nueces del Sur';try{const s=await getDocs(collection(db,'mailProcessing'));const n=s.docs.filter(d=>d.id.startsWith('accesoCliente_')&&d.data().activo===true).map(d=>String(d.data().cliente||'')).find(c=>/nds|nueces del sur/i.test(c));return n||'NDS, Nueces del Sur'}catch{return 'NDS, Nueces del Sur'}}
// 25-12-2026: una sola descarga compartida por las pestañas (antes cada pestaña bajaba toda la colección cada 4 s; en el celular no alcanzaba a llegar).
let ndsCache=null;const ndsEventos=()=>{const now=Date.now();if(ndsCache&&(ndsCache.p||now-ndsCache.at<15000))return ndsCache.p||Promise.resolve(ndsCache.rows);const p=getDocs(collection(db,'piscinasEventos')).then(r=>{const rows=r.docs.map(d=>({...d.data(),id:d.id}));ndsCache={at:Date.now(),rows,p:null};return rows},e=>{ndsCache=null;throw e});ndsCache={at:now,rows:ndsCache?.rows||[],p};return p};
// Lo que este equipo ya tiene guardado de Nuez sin/con cáscara (IndexedDB), filtrado igual que el servidor: se ve al tiro.
const ndsLocalDb=(name)=>new Promise((ok)=>{try{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>r.result.createObjectStore('events',{keyPath:'id'});r.onerror=()=>ok([]);r.onsuccess=()=>{try{const d=r.result,q=d.transaction('events').objectStore('events').getAll();q.onsuccess=()=>{d.close();ok(q.result||[])};q.onerror=()=>{d.close();ok([])}}catch{ok([])}}}catch{ok([])}});
const ndsLocal=(modulo,name)=>async()=>{const [ev,n]=await Promise.all([ndsLocalDb(name),ndsNombres()]);return clienteProcesoEvents(ev.filter(e=>!e._local).map(e=>({...e,modulo:e.modulo||modulo})).filter(e=>e.modulo===modulo),n,modulo)};
const ndsFiltered=(modulo)=>async()=>{const [ev,n]=await Promise.all([ndsEventos(),ndsNombres()]);return clienteProcesoEvents(ev.filter(e=>e.modulo===modulo),n,modulo)};
const ndsLive=mountNdsHub($('#nds'),{
 user:()=>currentUser,
 pullNsc:ndsFiltered('nsc'),
 pullNcc:ndsFiltered('ncc'),
  localNsc:ndsLocal('nsc','acc-nsc-v1'),localNcc:ndsLocal('ncc','acc-ncc-v1'),
 pullDesp:async()=>{const [r,n]=await Promise.all([getDocs(collection(db,'qualityRecords')),ndsNombres()]);return clienteDespachos(r.docs.map(d=>({...d.data(),id:d.id})),n)},
 pullLab:async()=>{const [ev,n]=await Promise.all([ndsEventos(),ndsNombres()]);return clienteLaboratorio(ev,n)},
 abrirInforme:(id)=>{const ev=evidenceFor('piscinasEventos',id)[0];if(ev)openEvidenceItem(ev).catch(e=>alert(e.message));else alert('Este informe no tiene PDF en Signum.')},
 download:(blob,name)=>downloadBlob(blob,name),getApp:()=>firebaseApp
});
const congeladoLive=mountCongelado($('#congelado'),{
 user:()=>currentUser,
 canWrite:()=>canCurrentUserWrite(),
 push:(id,data)=>{requireWriteAccess();return setDoc(doc(db,'piscinasEventos',id),{...data,modulo:'congelado',createdAtServer:serverTimestamp()})},
 pull:async()=>{const result=await getDocs(collection(db,'piscinasEventos'));return result.docs.map(d=>({...d.data(),id:d.id})).filter(e=>e.modulo==='congelado')},
 logError:(e)=>logAppError(e),
 firma:()=>firmaToken(),firmante:()=>firmaActual()?.nombre||'',ensureFirma:()=>ensureFirma(),
 JSZip:()=>window.JSZip,download:(blob,name)=>downloadBlob(blob,name),getApp:()=>firebaseApp,
 // 12-12-2026: foto de evidencia adjunta a un registro guardado (mismo camino que Piscinas).
 evidence:async(eventId,file)=>{const meta={name:file.name,type:file.type,size:file.blob?.size||0,storagePath:`congelado/${eventId}/${file.id}_${clean(file.name)}`,localPhotoId:file.id};const next=await uploadLocalMedia({...meta,_blob:file.blob},{parentCollection:'piscinasEventos',parentId:eventId});if(next.storageRef||next.driveFileId)await saveEvidenceLink('piscinasEventos',eventId,next,{label:'Evidencia Cereza congelada'});return next},
 evidenceCount:(eventId)=>evidenceFor('piscinasEventos',eventId).length
});
const almendraLive=mountAlmendra($('#almendra'),{
 user:()=>currentUser,
 canWrite:()=>canCurrentUserWrite(),
 push:(id,data)=>{requireWriteAccess();return setDoc(doc(db,'piscinasEventos',id),{...data,modulo:'almendra',createdAtServer:serverTimestamp()})},
 pull:async()=>{const result=await getDocs(collection(db,'piscinasEventos'));return result.docs.map(d=>({...d.data(),id:d.id})).filter(e=>e.modulo==='almendra')},
 logError:(e)=>logAppError(e),
 firma:()=>firmaToken(),firmante:()=>firmaActual()?.nombre||'',ensureFirma:()=>ensureFirma(),
 download:(blob,name)=>downloadBlob(blob,name),
 evidence:async(eventId,file)=>{const meta={name:file.name,type:file.type,size:file.blob?.size||0,storagePath:`almendra/${eventId}/${file.id}_${clean(file.name)}`,localPhotoId:file.id};const next=await uploadLocalMedia({...meta,_blob:file.blob},{parentCollection:'piscinasEventos',parentId:eventId});if(next.storageRef||next.driveFileId)await saveEvidenceLink('piscinasEventos',eventId,next,{label:'Evidencia Almendra'});return next},
 evidenceCount:(eventId)=>evidenceFor('piscinasEventos',eventId).length
});
// 22-12-2026: Vida útil con estudios del DC-PL-048, producto maestro, alertas del día y cierre de lotes (pedido de Cristina).
let vidaLive=null;
const lifeOpen=r=>!r.cerrado&&['expired','today','soon'].includes(r.status);
vidaLive=mountVidaUtil($('#vuPlan'),{
 user:()=>currentUser,
 canWrite:()=>canCurrentUserWrite(),
 push:(id,data)=>{requireWriteAccess();return setDoc(doc(db,'piscinasEventos',id),{...data,modulo:'vidautil',createdAtServer:serverTimestamp()})},
 pull:async()=>{const result=await getDocs(collection(db,'piscinasEventos'));return result.docs.map(d=>({...d.data(),id:d.id})).filter(e=>e.modulo==='vidautil')},
 firmante:()=>firmaActual()?.nombre||'',ensureFirma:()=>ensureFirma(),
 lotes:()=>[...allLifeRows('materia'),...allLifeRows('terminado')],
 evidence:async(eventId,file)=>{const meta={name:file.name,type:file.type,size:file.blob?.size||0,storagePath:`vidautil/${eventId}/${file.id}_${clean(file.name)}`,localPhotoId:file.id};const next=await uploadLocalMedia({...meta,_blob:file.blob},{parentCollection:'piscinasEventos',parentId:eventId});if(next.storageRef||next.driveFileId)await saveEvidenceLink('piscinasEventos',eventId,next,{label:'Evidencia Vida Útil'});return next},
 evidenceCount:(eventId)=>evidenceFor('piscinasEventos',eventId).length,
 fotos:(eventId)=>evidenceFor('piscinasEventos',eventId),
 abrirFoto:(ev)=>openEvidenceItem(ev).catch(e=>alert(e.message)),
 abrirFotos:(list)=>openEvidenceViewer({title:'Fotos del análisis',items:list.map(e=>evidenceViewItem(e))}),
 changed:()=>{try{renderLifeSection('materia','rawLifeSearch','rawLifeFilter','rawLifeTable');renderLifeSection('terminado','finishedLifeSearch','finishedLifeFilter','finishedLifeTable');renderAttention();renderQualityReminders()}catch(e){console.warn(e)}}
});
// 26-12-2026: carga única del RG-CL-025 (pedido de Cristina: «sube la vida útil completa con fotos»).
// Solo se activa abriendo Signum con ?importar-vu, solo con perfil Administración y solo acepta mensajes de su OneDrive.
// Cada estudio, análisis y foto entra como un registro nuevo (append-only); si ya existe, se omite.
if(/[?&]importar-vu(=|&|$)/.test(location.search)){
 const VU_IMP_ORIGIN='https://agrocommercesa-my.sharepoint.com';
 addEventListener('message',async e=>{
  if(e.origin!==VU_IMP_ORIGIN||!e.data||e.data.vuImp!==1)return;
  const m=e.data,reply=r=>{try{e.source?.postMessage({vuImp:1,id:m.id,...r},e.origin)}catch{}};
  try{
   if(!currentUser||currentRole!=='administrador')throw new Error('Entra a Signum con tu cuenta de Administración.');
   if(m.t==='ping'){reply({ok:true,user:currentUser.email});return}
   if(m.t==='evento'){
    if(!/^vuimp-[a-z0-9-]{6,80}$/.test(m.id)||!['estudio','analisis'].includes(m.kind))throw new Error('Registro inválido');
    const ex=await getDoc(doc(db,'piscinasEventos',m.id));if(ex.exists()){reply({ok:true,existed:true});return}
    await setDoc(doc(db,'piscinasEventos',m.id),{id:m.id,at:String(m.at),by:String(m.by||''),owner:currentUser.uid,kind:m.kind,data:m.data,modulo:'vidautil',createdAtServer:serverTimestamp()});
    reply({ok:true});return}
   if(m.t==='foto'){
    if(!/^vuimp-/.test(m.eventId)||!(m.blob instanceof Blob)||m.blob.size>3e6)throw new Error('Foto inválida');
    if(evidenceFor('piscinasEventos',m.eventId).some(x=>x.localPhotoId===m.fotoId)){reply({ok:true,existed:true});return}
    const meta={name:String(m.name||'foto.jpg'),type:'image/jpeg',size:m.blob.size,storagePath:`vidautil/${m.eventId}/${m.fotoId}_${clean(m.name||'foto.jpg')}`,localPhotoId:String(m.fotoId)};
    const next=await uploadLocalMedia({...meta,_blob:m.blob},{parentCollection:'piscinasEventos',parentId:m.eventId});
    if(!next.storageRef)throw new Error(next.uploadError||'La foto no se subió');
    const row=await saveEvidenceLink('piscinasEventos',m.eventId,next,{label:'Vida útil · RG-CL-025'});if(!row)throw new Error('La foto quedó pendiente');
    reply({ok:true});return}
   if(m.t==='fin'){try{vidaLive?.refresh()}catch{}reply({ok:true});return}
   throw new Error('Mensaje desconocido');
  }catch(x){reply({ok:false,error:String(x.message||x)})}
 });
}
// 23-12-2026: Resultados de laboratorio por cliente y producto (pedido de Cristina); los que llegan por Outlook quedan por revisar.
let labsLive=null;
labsLive=mountLaboratorios($('#laboratorios'),{
 user:()=>currentUser,
 canWrite:()=>canCurrentUserWrite(),
 push:(id,data)=>{requireWriteAccess();return setDoc(doc(db,'piscinasEventos',id),{...data,modulo:'labs',createdAtServer:serverTimestamp()})},
 pull:async()=>{const result=await getDocs(collection(db,'piscinasEventos'));return result.docs.map(d=>({...d.data(),id:d.id})).filter(e=>e.modulo==='labs')},
 firmante:()=>firmaActual()?.nombre||'',ensureFirma:()=>ensureFirma(),
 evidence:async(eventId,file)=>{const meta={name:file.name,type:file.type,size:file.blob?.size||0,storagePath:`laboratorios/${eventId}/${file.id}_${clean(file.name)}`,localPhotoId:file.id};const next=await uploadLocalMedia({...meta,_blob:file.blob},{parentCollection:'piscinasEventos',parentId:eventId});if(next.storageRef||next.driveFileId)await saveEvidenceLink('piscinasEventos',eventId,next,{label:'Informe de laboratorio'});return next},
 abrirArchivo:(eventId)=>{const ev=evidenceFor('piscinasEventos',eventId)[0];if(ev)openEvidenceItem(ev).catch(e=>alert(e.message));else alert('El PDF todavía se está subiendo o no está en este equipo.')},
 abrirOriginal:(b)=>{if(!b?.storageRef){alert('El PDF de este correo aún no está disponible.');return}openEvidenceItem({name:b.filename||'informe.pdf',type:'application/pdf',storageRef:b.storageRef}).catch(e=>alert(e.message))},
 bandeja:async()=>{if(!db||!currentUser||!canCurrentUserWrite())return[];const snap=await getDocs(collection(db,'mailInbox'));return snap.docs.map(d=>({...d.data(),id:d.id})).filter(x=>x.kind==='laboratorio'||labDeCorreo(x.from)).map(x=>({id:x.id,filename:x.filename||'',from:x.from||'',subject:x.subject||'',receivedAt:String(x.receivedAt||''),storageRef:x.storageRef||'',lab:labDeCorreo(x.from)}))},
 changed:()=>{try{renderAttention()}catch{}}
});
const giLive=mountGrandesIndustrias($('#grandesind'),{
 user:()=>currentUser,
 canWrite:()=>canCurrentUserWrite(),
 push:(id,data)=>{requireWriteAccess();return setDoc(doc(db,'piscinasEventos',id),{...data,modulo:'grandesind',createdAtServer:serverTimestamp()})},
 pull:async()=>{const result=await getDocs(collection(db,'piscinasEventos'));return result.docs.map(d=>({...d.data(),id:d.id})).filter(e=>e.modulo==='grandesind')},
 logError:(e)=>logAppError(e),
 firma:()=>firmaToken(),firmante:()=>firmaActual()?.nombre||'',ensureFirma:()=>ensureFirma(),
 download:(blob,name)=>downloadBlob(blob,name),
 evidence:async(eventId,file)=>{const meta={name:file.name,type:file.type,size:file.blob?.size||0,storagePath:`grandesind/${eventId}/${file.id}_${clean(file.name)}`,localPhotoId:file.id};const next=await uploadLocalMedia({...meta,_blob:file.blob},{parentCollection:'piscinasEventos',parentId:eventId});if(next.storageRef||next.driveFileId)await saveEvidenceLink('piscinasEventos',eventId,next,{label:'Evidencia Grandes Industrias'});return next},
 evidenceCount:(eventId)=>evidenceFor('piscinasEventos',eventId).length
});
try{initVozGlobal({getApp:()=>firebaseApp})}catch(e){console.warn('dictado',e)}
const pools=mountPools($('#piscinas'),{
 user:()=>currentUser,
 receptions:()=>records,
 push:(id,data)=>{requireWriteAccess();const t=data._firma||firmaToken();return setDoc(doc(db,'piscinasEventos',id),{...data,...(t?{_firma:t}:{}),createdAtServer:serverTimestamp()})},
 pull:async()=>{const result=await getDocs(collection(db,'piscinasEventos'));return result.docs.map(d=>({...d.data(),id:d.id})).filter(e=>e.modulo!=='nsc'&&e.modulo!=='congelado'&&e.modulo!=='ncc')},
 changed:()=>{if(currentUser)pendingStatus()},
 upload:(path,blob)=>cloud.upload(path,blob),
 download:(path)=>cloud.blob(path),
 evidence:async(eventId,file)=>{const meta={name:file.name,type:file.type,size:file.blob?.size||0,storagePath:`piscinas/${eventId}/${file.id}_${clean(file.name)}`,localPhotoId:file.id};const next=await uploadLocalMedia({...meta,_blob:file.blob},{parentCollection:'piscinasEventos',parentId:eventId});if(next.storageRef||next.driveFileId)await saveEvidenceLink('piscinasEventos',eventId,next,{label:'Evidencia Piscinas'});return next},
 evidencePull:async(eventId)=>evidenceFor('piscinasEventos',eventId),
 retireEvidence:async(eventId,file,reason)=>{
  requireWriteAccess();
  const ev=qualityEvidence.find(x=>x.entityCollection==='piscinasEventos'&&String(x.entityId)===String(eventId)&&((file.driveFileId&&x.driveFileId===file.driveFileId)||(file.localPhotoId&&x.localPhotoId===file.localPhotoId)));
  if(ev)await queueEvidenceRetirement(ev,reason)
  await enqueueAudit('piscinasEventos',eventId,'retiro de evidencia',{evidenceName:file.name||'',evidenceLabel:'Evidencia Piscinas',reason});
 }
});

function setFirebaseState(text,state='ok',detail=''){
 const b=$('#firebaseStatus'); if(!b)return; b.textContent=text; b.className=`status-pill ${state==='ok'?'':state}`.trim(); b.title=detail||text;
}
function formPlain(form){const o={};for(const [k,v] of new FormData(form).entries()){if(!(v instanceof File))o[k]=v}return o}
function mergeById(a,b){const m=new Map();[...a,...b].forEach(x=>x?.id&&m.set(String(x.id),{...m.get(String(x.id)),...x}));return [...m.values()].sort((x,y)=>String(y.createdAt||'').localeCompare(String(x.createdAt||'')))}
let realtimeUnsubs=[];
function stopRealtimeSync(){realtimeUnsubs.forEach(fn=>{try{fn()}catch{}});realtimeUnsubs=[]}
function startRealtimeSync(){if(!db||!currentUser)return;stopRealtimeSync();const bind=(name,apply)=>{realtimeUnsubs.push(onSnapshot(collection(db,name),snap=>{apply(snap.docs.map(d=>({...d.data(),id:d.id})),snap);renderAll()},err=>console.warn('Tiempo real '+name,err)))};bind('qualityRecords',(rows,snap)=>{records=mergeById(records,rows);if(snap&&!snap.metadata.fromCache){const ids=new Set(rows.map(x=>String(x.id)));records=records.filter(x=>ids.has(String(x.id))||!x.createdAtServer)}local.set('acsa_records',records)});bind('qualityRequirements',rows=>{requirements=mergeById(requirements,rows);local.set('acsa_requirements',requirements)});bind('vidaUtilLevantamientos',rows=>{lifeLevantamientos=mergeById(lifeLevantamientos,rows);local.set('acsa_life_levantamientos',lifeLevantamientos)});bind('aqlInspections',rows=>{aqlInspections=mergeById(aqlInspections,rows);local.set('acsa_aql_inspections',aqlInspections)});bind('qualityEvidence',rows=>{qualityEvidence=mergeById(qualityEvidence,rows);mergeEvidenceIntoLocal()})}

function loadUserData(owner){
 if(storageOwner===owner)return;
 const changed=storageOwner!==null;storageOwner=owner;
 const legacy={};
 // Datos de la versión anterior (sin separación): los adopta el primer usuario que ingresa.
 for(const k of USER_KEYS){const raw=localStorage.getItem(k);if(raw===null)continue;try{if(localStorage.getItem(`${k}::${owner}`)===null)localStorage.setItem(`${k}::${owner}`,raw);localStorage.removeItem(k)}catch(error){console.warn('Migración local pendiente',k,error);try{legacy[k]=JSON.parse(raw)}catch{}}}
 const get=(k,d)=>legacy[k]??local.get(k,d);
 records=get('acsa_records',[]);requirements=get('acsa_requirements',[]);ovCache=[];lifeReports=get('acsa_life_reports',[]);lifeLevantamientos=get('acsa_life_levantamientos',[]);generatedDocs=get('acsa_generated_docs',[]);aqlInspections=get('acsa_aql_inspections',[]);
 if(changed)resetWorkspace();
}
function resetWorkspace(){
 draftTimers.forEach(t=>clearTimeout(t));draftTimers.clear();
 lifeException=null;pendingLifeAlert=null;lastAql=null;
 $('#recepcionForm')?.reset();$('#rg001Form')?.reset();$('#rg063Form')?.reset();$('#despachoForm')?.reset();$('#retailForm')?.reset();
 if($('#items')){$('#items').innerHTML='';addItem()}
 if($('#weightRows')){$('#weightRows').innerHTML='';updateWeightControl()}
 if($('#aqlResult'))$('#aqlResult').textContent='';if($('#retailControls')){$('#retailControls').innerHTML='';addRetailControl()}
 $$('dialog[open]').forEach(d=>d.close());
 openReceptionSelector();dispatchKind=null;openDispatchSelector();setDefaultDates();
}

// Cabecera: fecha, semana y usuario reales (la maqueta traía datos fijos de ejemplo).
const ROLE_LABELS={administrador:'Administrador',calidad:'Control de Calidad',consulta:'Consulta'};
function isoWeek(d){const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const day=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-day);const y=new Date(Date.UTC(t.getUTCFullYear(),0,1));return Math.ceil(((t-y)/86400000+1)/7)}
function updateHeaderInfo(){
 const now=new Date(),fmt=(d,o)=>d.toLocaleDateString('es-CL',{timeZone:'America/Santiago',...o});
 const day=(now.getDay()+6)%7,mon=new Date(now);mon.setDate(now.getDate()-day);const sun=new Date(mon);sun.setDate(mon.getDate()+6);
 const db=$('.qh-userbar .qh-dateblock');if(db)db.innerHTML=`<b>SEMANA ${isoWeek(now)}</b><span>${esc(fmt(mon,{day:'numeric'}))}–${esc(fmt(sun,{day:'numeric',month:'short',year:'numeric'}))}</span>`;
 const td=$('.qh-userbar .qh-today');if(td)td.innerHTML=`${esc(fmt(now,{weekday:'short',day:'numeric',month:'short',year:'numeric'}))} <b>${esc(now.toLocaleTimeString('es-CL',{timeZone:'America/Santiago',hour:'2-digit',minute:'2-digit'}))}</b>`;
 const name=String(currentUser?.displayName||currentUser?.email?.split('@')[0]||'').trim();
 const initials=name.split(/[\s._-]+/).filter(Boolean).slice(0,2).map(x=>x[0].toUpperCase()).join('')||'?';
 const av=$('.qh-userbar .qh-avatar');if(av)av.textContent=initials;
 const uc=$('.qh-userbar .qh-usercopy');if(uc)uc.innerHTML=`<b>${esc(name)}</b><span>${esc(ROLE_LABELS[currentRole]||'')}</span>`;
}
setInterval(()=>{if(currentUser)updateHeaderInfo()},60000);
// ── BRC · Firma personal con PIN («firma de turno») ──
// Cuentas de área (usuario@usuarios…): cada control elige su nombre y su PIN; lo que registra queda firmado por esa persona.
const firmaKey=()=>currentUser?.uid?`acsa_firma_${currentUser.uid}`:'';
function firmaActual(){try{const f=JSON.parse(localStorage.getItem(firmaKey())||'null');if(f&&f.expira>Date.now())return f;if(f)localStorage.removeItem(firmaKey())}catch{}return null}
const firmaToken=()=>firmaActual()?.firma||'';
const isAreaAccount=()=>String(currentUser?.email||'').toLowerCase().endsWith('@'+AREA_USER_DOMAIN);
function clearFirma(){try{const k=firmaKey();if(k)localStorage.removeItem(k)}catch{}renderFirmaChip()}
async function apiCall(path,opts={}){
 const r=await fetch(new URL(path,new URL(window.ACSA_API_BASE_URL,location.href)),{...opts,headers:{authorization:'Bearer '+await currentUser.getIdToken(),...(opts.body?{'content-type':'application/json'}:{}),...(opts.headers||{})}});
 let d={};try{d=await r.json()}catch{}
 if(!r.ok)throw new Error(d.error||`Error ${r.status}`);return d;
}
function renderFirmaChip(){
 let chip=$('#firmaChip');const show=currentUser&&!clientMode&&['administrador','calidad'].includes(currentRole);
 if(!show){chip?.remove();return}
 if(!chip){chip=document.createElement('button');chip.id='firmaChip';chip.type='button';chip.className='firma-chip';chip.onclick=()=>void openFirmaDialog();$('#accountBtn')?.before(chip)}
 const f=firmaActual();chip.classList.toggle('off',!f);chip.innerHTML=f?`✍ <b>${esc(f.nombre)}</b>`:'✍ <b>Firmar turno</b>';chip.title=f?'Registros firmados por esta persona · toca para cambiar':'Elige tu nombre e ingresa tu PIN';
}
let firmaDialogOpen=null;
function openFirmaDialog(){
 if(firmaDialogOpen)return firmaDialogOpen;
 firmaDialogOpen=new Promise(resolve=>{
  const d=document.createElement('dialog');d.className='confirm-dialog firma-dialog';
  d.innerHTML=`<form novalidate><div class="firma-top"><h3>¿Quién está registrando?</h3><button type="button" class="ghost" data-x aria-label="Cerrar">✕</button></div><p class="muted">Tu nombre y tu PIN personal firman lo que registres en este turno (BRC). Nadie más debe conocer tu PIN.</p><div class="firma-list" data-list><p class="muted">Cargando…</p></div><div data-pin hidden><p class="firma-who"></p><label data-l1>PIN<input name="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off"></label><label data-l2 hidden>Repetir PIN<input name="pin2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off"></label><p class="firma-err" role="alert"></p><label data-l3 hidden>PIN nuevo<input name="pin3" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off"></label><p class="firma-err" role="alert"></p><div class="firma-actions"><button type="button" class="ghost" data-chg hidden>Cambiar mi PIN</button><button type="button" class="secondary" data-back>Volver</button><button type="submit" class="primary" data-ok>Firmar</button></div></div></form>`;
  document.body.appendChild(d);
  const done=v=>{try{d.close()}catch{}d.remove();firmaDialogOpen=null;renderFirmaChip();resolve(v)};
  d.querySelector('[data-x]').onclick=()=>done(null);d.addEventListener('cancel',e=>{e.preventDefault();done(null)});
  const list=d.querySelector('[data-list]'),pinBox=d.querySelector('[data-pin]'),err=d.querySelector('.firma-err'),f=d.querySelector('form');let sel=null,chg=false;
  d.querySelector('[data-chg]').onclick=()=>{chg=true;err.textContent='';d.querySelector('[data-l1]').firstChild.textContent='PIN actual';d.querySelector('[data-l3]').hidden=false;d.querySelector('[data-l2]').before(d.querySelector('[data-l3]'));d.querySelector('[data-l2]').hidden=false;d.querySelector('[data-l2]').firstChild.textContent='Repetir PIN nuevo';d.querySelector('[data-chg]').hidden=true;d.querySelector('[data-ok]').textContent='Cambiar PIN y firmar'};
  d.querySelector('[data-back]').onclick=()=>{sel=null;pinBox.hidden=true;list.hidden=false};
  apiCall('/api/firma/firmantes').then(({firmantes})=>{
   const act=firmantes.filter(x=>x.activo);
   list.innerHTML=act.length?act.map((x,i)=>`<button type="button" class="firma-name" data-i="${i}"><b>${esc(x.nombre)}</b><small>${x.bloqueado?'Bloqueado 15 min':x.tienePin?'Con PIN':'Crear PIN'}</small></button>`).join(''):`<p class="muted">Aún no hay personas en la lista. ${currentRole==='administrador'?'Agrégalas en Usuarios › Firmas personales.':'Pide a la Administración que te agregue.'}</p>`;
   list.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{sel=act[Number(b.dataset.i)];list.hidden=true;pinBox.hidden=false;err.textContent='';f.pin.value='';f.pin2.value='';
    d.querySelector('.firma-who').innerHTML=sel.tienePin?`<b>${esc(sel.nombre)}</b> · ingresa tu PIN`:`<b>${esc(sel.nombre)}</b> · crea tu PIN personal (4 a 6 números)`;
    chg=false;d.querySelector('[data-l3]').hidden=true;f.pin3.value='';d.querySelector('[data-chg]').hidden=!sel.tienePin;d.querySelector('[data-l1]').firstChild.textContent='PIN';d.querySelector('[data-l2]').firstChild.textContent='Repetir PIN';d.querySelector('[data-l2]').hidden=sel.tienePin;d.querySelector('[data-ok]').textContent=sel.tienePin?'Firmar':'Crear PIN y firmar';setTimeout(()=>f.pin.focus(),30)});
  }).catch(e=>{list.innerHTML=`<p class="firma-err">${esc(navigator.onLine?e.message:'Sin internet: la firma se activa con conexión.')}</p>`});
  f.onsubmit=async e=>{e.preventDefault();if(!sel)return;err.textContent='';const pin=f.pin.value.trim();
   if(!/^\d{4,6}$/.test(pin))return err.textContent='El PIN son 4 a 6 números.';
   if(!sel.tienePin&&pin!==f.pin2.value.trim())return err.textContent='Los PIN no coinciden.';
   if(chg&&(!/^\d{4,6}$/.test(f.pin3.value.trim())||f.pin3.value.trim()!==f.pin2.value.trim()))return err.textContent='El PIN nuevo son 4 a 6 números y debe coincidir.';
   const btn=d.querySelector('[data-ok]');btn.disabled=true;
   try{const r=chg?await apiCall('/api/firma/pin',{method:'POST',body:JSON.stringify({id:sel.id,pin,nuevo:f.pin3.value.trim()})}):sel.tienePin?await apiCall('/api/firma/sesion',{method:'POST',body:JSON.stringify({id:sel.id,pin})}):await apiCall('/api/firma/pin',{method:'POST',body:JSON.stringify({id:sel.id,nuevo:pin})});
    localStorage.setItem(firmaKey(),JSON.stringify({firma:r.firma,nombre:r.nombre,expira:r.expira}));loginDiagnostic('FIRMA DE TURNO',{firmante:r.nombre});done(r.firma)}
   catch(x){err.textContent=x.message}finally{btn.disabled=false}};
  d.showModal();
 });
 return firmaDialogOpen;
}
/** Para guardar: en cuentas de área exige firma de turno (sin internet se guarda y queda «sin firma»). */
async function ensureFirma(){
 const t=firmaToken();if(t||!isAreaAccount()||!['administrador','calidad'].includes(currentRole))return t;
 if(!navigator.onLine)return '';
 const r=await openFirmaDialog();if(!r)throw new Error('Registro no guardado: falta tu firma (nombre y PIN).');return r;
}

// Cliente externo (p. ej. NDS): el servidor decide (perfil «consulta» + acceso de cliente). Solo ve su informe NSC.
const clientKey=u=>u?.uid?`acsa_cliente_${u.uid}`:'';
const cachedClient=u=>{try{return JSON.parse(localStorage.getItem(clientKey(u))||'null')?.cliente||null}catch{return null}};
async function clientAccess(u){
 if(currentRole!=='consulta'){localStorage.removeItem(clientKey(u));return null}
 if(!navigator.onLine)return cachedClient(u);
 try{
  const r=await fetch(new URL('/api/session',new URL(window.ACSA_API_BASE_URL,location.href)),{headers:{authorization:'Bearer '+await u.getIdToken()}});
  if(!r.ok)throw new Error('Sesión '+r.status);
  const {user}=await r.json();
  if(user?.role==='cliente'){localStorage.setItem(clientKey(u),JSON.stringify({cliente:user.cliente}));return user.cliente}
  localStorage.removeItem(clientKey(u));return null;
 }catch(e){console.warn('Acceso de cliente',e);return cachedClient(u)}
}
let clientNsc=null,clientMode=false;
function showClientApp(u,cliente){
 currentUser=u;clientMode=true;['#pendingView','#loginView','#appView'].forEach(s=>$(s)?.classList.add('hidden'));$('#clienteView').classList.remove('hidden');
 $('#clienteName').textContent=cliente;
 const host=$('#clienteNsc');host.classList.add('active-view');
 // 25-12-2026: el cliente ve el mismo módulo Nueces del Sur (NCC, NSC, Despachos y Laboratorio); el servidor filtra lo suyo.
 const desde=async(ruta,campo)=>{const r=await fetch(new URL('/api/cliente/'+ruta,new URL(window.ACSA_API_BASE_URL,location.href)),{headers:{authorization:'Bearer '+await currentUser.getIdToken()}});if(!r.ok)throw new Error(r.status===403?'Acceso de cliente no habilitado.':'No se pudo cargar ('+r.status+').');return (await r.json())[campo]||[]};
 if(!clientNsc)clientNsc=mountNdsHub(host,{
  user:()=>currentUser,getApp:()=>firebaseApp,download:(blob,name)=>downloadBlob(blob,name),
  pullNsc:()=>desde('nsc','events'),pullNcc:()=>desde('ncc','events'),pullDesp:()=>desde('despachos','despachos'),pullLab:()=>desde('laboratorio','informes')
 });
 clientNsc.refresh();
}
$('#clienteLogoutBtn')?.addEventListener('click',()=>{clientMode=false;return signOutWithReason('client selected Log out')});
$('#clienteAccountBtn')?.addEventListener('click',()=>void openAccountDialog());
// 23-12-2026 · Saludo de bienvenida con recordatorio de buenas prácticas (voz del navegador, sin costo de IA).
const SALUDO_TIPS=[
 'rellena tus registros apenas terminas cada control, no al final del día.',
 'lávate y sanitiza las manos antes de manipular producto.',
 'usa cofia, mascarilla y pechera limpia en la línea.',
 'sin joyas ni celular en la zona de proceso.',
 'revisa que los equipos estén calibrados antes de empezar.',
 'rotula cada muestra con lote, hora y producto.',
 'si algo sale fuera de norma, regístralo y avisa de inmediato.',
 'mantén tu puesto limpio y ordenado durante el turno.',
 'verifica temperatura y fechas antes de despachar.',
 'reporta cualquier cuerpo extraño o riesgo al toque.'
];
let saludoHecho=false;
function saludoBienvenida(u){
 if(saludoHecho)return;saludoHecho=true;
 try{
  if(!document.getElementById('saludoCss')){const s=document.createElement('style');s.id='saludoCss';s.textContent='.saludo-toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,20px);z-index:9999;max-width:min(92vw,520px);background:#1A1A1A;color:#fff;border-radius:16px;padding:16px 44px 16px 18px;box-shadow:0 12px 40px rgba(0,0,0,.35);border-left:6px solid #F26522;opacity:0;transition:opacity .35s,transform .35s}.saludo-toast.show{opacity:1;transform:translate(-50%,0)}.saludo-h{font-weight:700;font-size:16px;margin-bottom:6px}.saludo-tip{font-size:14px;color:#e8e8e8;line-height:1.35}.saludo-tip b{color:#F26522}.saludo-x{position:absolute;top:8px;right:10px;background:none;border:none;color:#bbb;font-size:16px;cursor:pointer;line-height:1}.saludo-voz{margin-top:10px;background:#2a2a2a;border:1px solid #444;color:#fff;border-radius:999px;padding:4px 12px;font-size:13px;cursor:pointer}';document.head.appendChild(s);}
  const h=new Date().getHours();
  const saludo=h<12?'Buenos días':h<20?'Buenas tardes':'Buenas noches';
  let nombre=String(u?.displayName||'').trim().split(/\s+/)[0]||'';
  if(!nombre&&isAreaUser(u?.email))nombre=String(u.email).split('@')[0];
  nombre=nombre?nombre.charAt(0).toUpperCase()+nombre.slice(1):'';
  const tip=SALUDO_TIPS[Math.floor(Math.random()*SALUDO_TIPS.length)];
  const texto=`${saludo}${nombre?', '+nombre:''}. Que tengas un buen día y un buen proceso.`;
  const el=document.createElement('div');el.className='saludo-toast';el.setAttribute('role','status');
  el.innerHTML=`<button class="saludo-x" type="button" aria-label="Cerrar">✕</button><div class="saludo-h">${esc(texto)}</div><div class="saludo-tip"><b>Recuerda:</b> ${esc(tip.charAt(0).toUpperCase()+tip.slice(1))}</div>`;
  document.body.appendChild(el);
  requestAnimationFrame(()=>el.classList.add('show'));
  const quitar=()=>{el.classList.remove('show');setTimeout(()=>el.remove(),400)};
  const auto=setTimeout(quitar,12000);
  el.querySelector('.saludo-x').onclick=()=>{clearTimeout(auto);quitar()};
 }catch(e){console.warn('Saludo',e)}
}

async function showApp(u){
 {const cliente=await clientAccess(u);if(cliente)return showClientApp(u,cliente);$('#clienteView')?.classList.add('hidden')}
 currentUser=u;$('#pendingView').classList.add('hidden');$('#loginView').classList.add('hidden');$('#appView').classList.remove('hidden');loginDiagnostic('ACCESS GRANTED',{email:u?.email||'unknown',role:currentRole||'none',enteredApplication:true});
 try{loadUserData(u.uid)}catch(error){console.error('Carga de datos locales al ingresar',error)}
 syncDailyMailAccess(u);
 $('#userEmail').textContent=u?.email||'';
 try{updateHeaderInfo()}catch(error){console.error('Cabecera',error)}
 try{saludoBienvenida(u)}catch(error){console.error('Saludo de bienvenida',error)}
 try{setFirebaseState('● Aplicación abierta','ok')}catch(error){console.error('Preparación visual de la aplicación',error)}
 // 14-12-2026: la portada se llena al entrar, sin esperar el correo ni la sincronización (antes quedaba «Hola» vacío).
 try{void renderHoy(false);clearInterval(hoyTimer);hoyTimer=setInterval(()=>{if($('#home')?.classList.contains('active-view'))void renderHoy(true)},60000)}catch(error){console.error('Portada',error)}
 loginDiagnostic('APP ENTRY STARTED',{email:u?.email||'unknown',role:currentRole||'none'});
 try{await pools.refresh()}catch(error){console.error('Carga local de piscinas al ingresar',error);setFirebaseState('● Aplicación abierta · Piscinas pendientes','warn',error.message||String(error))}
 try{void pools.sync().catch(error=>console.error('Sincronización de piscinas al ingresar',error))}catch(error){console.error('Inicio de sincronización de piscinas',error)}
 try{await recoverPending()}catch(error){console.error('Recuperación de registros al ingresar',error);setFirebaseState('● Aplicación abierta · sincronización pendiente','warn',error.message||String(error))}
 try{setFirebaseState('● Sincronizando','warn')}catch(error){console.error('Estado de sincronización',error)}
 try{await syncCloud()}catch(error){console.error('Sincronización al ingresar',error);setFirebaseState('● Aplicación abierta · error de conexión','warn',error.message||String(error))}
 try{startRealtimeSync()}catch(error){console.error('Inicio de sincronización en tiempo real',error)}
 try{await refreshCorporateMail(false)}catch(error){console.error('Correo corporativo al ingresar',error)}
 try{void refreshReceptionAnalytics()}catch(error){console.error('Dashboard RG-CL-001',error)}
 if(corporateMailTimer)clearInterval(corporateMailTimer);
 try{corporateMailTimer=setInterval(()=>{if(currentUser&&integrationMailboxConfigured())void refreshCorporateMail(false)},5*60*1000)}catch(error){console.error('Programación de sincronización de correo',error)}
 try{void syncPendingMedia().catch(error=>console.error('Evidencias pendientes al ingresar',error))}catch(error){console.error('Inicio de sincronización de evidencias',error)}
 try{await restoreDrafts()}catch(error){console.error('Recuperación de borradores al ingresar',error)}
 try{renderAll()}catch(error){console.error('Renderizado inicial de la aplicación',error)}
 try{void renderHoy(true);clearInterval(hoyTimer);hoyTimer=setInterval(()=>{if($('#home')?.classList.contains('active-view'))void renderHoy(true)},60000)}catch{}
 try{renderFirmaChip();if(isAreaAccount()&&['administrador','calidad'].includes(currentRole)&&!firmaToken()&&navigator.onLine)void openFirmaDialog()}catch(error){console.error('Firma de turno',error)}
}
function showLogin(message=''){$('#clienteView')?.classList.add('hidden');stopRealtimeSync();if(corporateMailTimer){clearInterval(corporateMailTimer);corporateMailTimer=null}invoiceCandidates=[];if($('#invoiceInbox'))$('#invoiceInbox').textContent='';if($('#invoiceStatus'))$('#invoiceStatus').textContent='';$('#pendingView').classList.add('hidden');currentUser=null;currentRole='';storageOwner=null;records=[];requirements=[];ovCache=[];lifeReports=[];lifeLevantamientos=[];generatedDocs=[];aqlInspections=[];resetWorkspace();renderAll();void pools.refresh();$('#appView').classList.add('hidden');$('#loginView').classList.remove('hidden');if(message&&$('#loginMsg'))$('#loginMsg').textContent=message}
function showPending(u,message=''){$('#clienteView')?.classList.add('hidden');currentUser=u;$('#loginView').classList.add('hidden');$('#appView').classList.add('hidden');$('#pendingView').classList.remove('hidden');$('#pendingEmail').textContent=u?.email||'';$('#pendingMsg').textContent=message;$('#resendVerificationBtn')?.classList.toggle('hidden',Boolean(u?.emailVerified));const status=$('#pendingStatus');if(status)status.textContent=u?.emailVerified?'Estado: autorización pendiente o en revisión':'Estado: correo sin verificar'}
function authCacheKey(u){return u?.uid?`acsa_authorized_${u.uid}`:''}
const ONLINE_AUTH_CACHE_TTL_MS=60*60*1000;
const OFFLINE_AUTH_CACHE_TTL_MS=3*24*60*60*1000; // sin señal se puede seguir trabajando hasta 3 días desde la última validación en línea
function readAuthCache(u,offline=false){
 const key=authCacheKey(u);if(!key)return null;
 try{const data=JSON.parse(localStorage.getItem(key)||'null');if(!isAuthCacheFresh(data,Date.now(),offline)){localStorage.removeItem(key);return null}return data}catch{localStorage.removeItem(key);return null}
}
function writeAuthCache(u,data){const key=authCacheKey(u);if(!key)return;const now=Date.now(),role=String(data?.rol||'consulta').toLowerCase();localStorage.setItem(key,JSON.stringify({allowed:true,role,validatedAt:now,expiresAt:now+ONLINE_AUTH_CACHE_TTL_MS,offlineExpiresAt:now+OFFLINE_AUTH_CACHE_TTL_MS}))}
const WRITE_ROLES=new Set(['administrador','calidad']);
const APPROVE_ROLES=new Set(['administrador']);
function canCurrentUserWrite(){return WRITE_ROLES.has(String(currentRole||'').toLowerCase())}
function canCurrentUserAuthorize(){return APPROVE_ROLES.has(String(currentRole||'').toLowerCase())}
function requireWriteAccess(){if(!canCurrentUserWrite())throw new Error('Su perfil es de consulta y no permite modificar registros de Calidad.')}
function requireAuthorizationRole(){if(!canCurrentUserAuthorize())throw new Error('Esta acción requiere perfil Administrador.')}
async function isAuthorizedUser(u){
 if(!u?.email)return false;
 if(!db)throw new Error('Firebase no está disponible. Recarga la página e inténtalo de nuevo.');
 const offline=!navigator.onLine;
 const cached=readAuthCache(u,offline);
 // La caché solo se escribe tras validar el acceso en línea (incluida la identidad), por eso se asocia al uid de la sesión.
 const cachedAccess=evaluateAuthAccess(u,cached?{email:u.email,activo:true,rol:cached.role,uid:u.uid}:null);
 if(offline){currentRole=cachedAccess.allowed?cachedAccess.role:'';loginDiagnostic('AUTHORIZED DOC FOUND / ACTIVE / ROLE (offline cache)',{email:u.email,authorizedDocFound:Boolean(cached),active:cachedAccess.allowed,role:currentRole||'none'});loginDiagnostic(cachedAccess.allowed?'ACCESS GRANTED (offline cache)':'ACCESS DENIED (offline; no valid authorization cache)',{email:u.email,reason:cachedAccess.reason});return cachedAccess.allowed}
 try{
  const snap=await getDocFromServer(doc(db,'usuariosAutorizados',u.email.toLowerCase()));
  const data=snap.exists()?snap.data():null;
  const access=evaluateAuthAccess(u,data);
  loginDiagnostic('AUTHORIZED DOC FOUND',{email:u.email,found:Boolean(data)});
  loginDiagnostic('ACTIVE',{email:u.email,active:data?.activo===true});
  loginDiagnostic('ROLE',{email:u.email,role:data?.rol||'none'});
  if(access.allowed){currentRole=access.role;writeAuthCache(u,{...data,rol:currentRole})}else{currentRole='';localStorage.removeItem(authCacheKey(u))}
  loginDiagnostic(access.allowed?'ACCESS GRANTED':'ACCESS DENIED',{email:u.email,reason:access.reason});
  return access.allowed;
 }catch(error){
  console.error('Validación de acceso',error);
  if(cachedAccess.allowed && ['unavailable','auth/network-request-failed'].includes(error.code)){currentRole=cachedAccess.role;return true}
  throw error;
 }
}

function authErrorMessage(error){
 const messages={
  'auth/invalid-credential':'El correo o la contraseña no son correctos.',
  'auth/invalid-login-credentials':'El correo o la contraseña no son correctos.',
  'auth/wrong-password':'El correo o la contraseña no son correctos.',
  'auth/user-not-found':'No existe una cuenta en Firebase Authentication con ese correo. Revisa la dirección o crea una cuenta autorizada.',
  'auth/invalid-email':'El correo electrónico no tiene un formato válido.',
  'auth/user-disabled':'Esta cuenta está deshabilitada. Contacta a Calidad.',
  'auth/too-many-requests':'Hubo demasiados intentos. Espera unos minutos antes de volver a intentarlo.',
  'auth/network-request-failed':'No se pudo conectar con Firebase. Revisa tu conexión e inténtalo de nuevo.',
  'auth/operation-not-allowed':'Este método de acceso no está habilitado. Contacta al administrador del sistema.',
  'auth/account-exists-with-different-credential':'Esta cuenta ya existe con otro método de acceso. Usa el proveedor vinculado a tu cuenta o contacta al administrador.',
  'auth/unauthorized-domain':'Este dominio no está autorizado en Firebase Authentication. Contacta al administrador.',
  'auth/popup-blocked':'El navegador bloqueó la ventana de Google. Permite las ventanas emergentes para este sitio.',
  'auth/popup-closed-by-user':'Se cerró la ventana de acceso antes de completar el ingreso.','auth/cancelled-popup-request':'Se abrió otra ventana de acceso; intente una sola vez.',
  'permission-denied':'No se pudo consultar tu autorización. Contacta a Calidad o al administrador.',
  'unavailable':'Firebase no está disponible en este momento. Revisa tu conexión e inténtalo de nuevo.'
 };
 return messages[error?.code]||error?.message||error?.code||'Ocurrió un error inesperado.';
}

// 03-12-2026 · Usuarios de área sin correo: «nsc» se guarda como nsc@usuarios.acc-globalfood.com
// (subdominio sin buzón: nadie externo puede recibir enlaces de recuperación). La clave la pone quien crea la cuenta.
const AREA_USER_DOMAIN='usuarios.acc-globalfood.com';
const toLoginEmail=v=>{const t=String(v||'').trim().toLowerCase();return !t||t.includes('@')?t:`${t.replace(/[^a-z0-9._-]/g,'')}@${AREA_USER_DOMAIN}`};
const isAreaUser=e=>String(e||'').toLowerCase().endsWith('@'+AREA_USER_DOMAIN);
async function ensureDefaultAccess(u){
 if(!db||!u?.uid||!u?.email)throw new Error('No se pudo identificar la cuenta.');
 const ref=doc(db,'usuariosAutorizados',u.email.toLowerCase());
 return runTransaction(db,async transaction=>{
  const snap=await transaction.get(ref);
  if(snap.exists()){
   const existing=snap.data()||{};
   // La activación de acceso requiere aprobación expresa de una Administradora.
   return existing;
  }
  const data={uid:u.uid,email:u.email.toLowerCase(),nombre:u.displayName||'',activo:false,rol:'consulta',createdAt:serverTimestamp(),createdBy:'autoregistro'};
  // 24-10-2026: quien solicita Calidad permanece pendiente hasta que una Administradora autorice su perfil.
  let asked='';try{asked=sessionStorage.getItem('acsa_role_request')||''}catch{}
  if(globalThis.ACSA_FUNCIONES?.solicitudPerfil===true&&asked&&asked===u.email.toLowerCase()){data.solicitudRol='calidad';data.solicitudAt=serverTimestamp()}
  transaction.set(ref,data);
  return data;
 });
}
function loginDiagnostic(event,details={}){console.info(`[LOGIN DIAGNOSTIC] ${event}`,details)}
async function resolveUserAccess(u){
 loginDiagnostic('EMAIL VERIFIED',{email:u?.email||'unknown',emailVerified:Boolean(u?.emailVerified)});
 if(await isAuthorizedUser(u))return showApp(u);
 currentRole='';
 if(!navigator.onLine)return showPending(u,'Conéctate a Internet para completar el primer ingreso.');
 const profile=await ensureDefaultAccess(u);
 loginDiagnostic('AUTHORIZED DOC FOUND (after onboarding check)',{email:u.email,found:Boolean(profile)});
 loginDiagnostic('ACTIVE',{email:u.email,active:profile.activo===true});
 loginDiagnostic('ROLE',{email:u.email,role:profile.rol||'none'});
 if(profile.activo!==true){loginDiagnostic('ACCESS DENIED',{email:u.email,reason:'account inactive'});return showPending(u,profile.createdBy==='autoregistro'&&!profile.updatedBy?'Tu solicitud está pendiente de autorización. Una Administradora debe habilitar tu acceso en Usuarios y accesos.':'Esta cuenta fue desactivada por un administrador. Pídele que la habilite en Usuarios y accesos.');}
 if(!u.emailVerified&&String(profile.uid||'')!==String(u.uid||'')){loginDiagnostic('ACCESS DENIED',{email:u.email,reason:'profile created by admin, email not verified'});return showPending(u,'Este correo tiene un perfil asignado por un administrador. Para confirmar que es tuyo, verifica el correo con el enlace que te enviamos (o ingresa con Google si es una cuenta Google) y pulsa Reintentar acceso.');}
 if(await isAuthorizedUser(u))return showApp(u);
 loginDiagnostic('ACCESS DENIED',{email:u.email,reason:'authorization recheck failed'});
 showPending(u,'No se pudo completar el acceso. Pulsa Reintentar acceso.');
}
if(auth)onAuthStateChanged(auth,async u=>{
 if(!u){loginDiagnostic('AUTH STATE',{authenticated:false});return showLogin()}
 loginDiagnostic('AUTH OK',{email:u.email||'unknown',provider:u.providerData?.map(provider=>provider.providerId)||[]});
 loginDiagnostic('AUTH USER EMAIL',{email:u.email||'unknown'});
 try{
  if(registrationProfileReady)await registrationProfileReady;
  if(auth.currentUser?.uid!==u.uid)return;
  await resolveUserAccess(u);
 }catch(error){
  console.error('Verificación de acceso',error);loginDiagnostic('ACCESS DENIED',{email:u.email||'unknown',reason:error.code||error.message});
  showPending(u,`No se pudo verificar tu autorización: ${authErrorMessage(error)} Revisa la conexión y vuelve a intentarlo.`);
 }
},error=>{
 console.error('Estado de autenticación',error);loginDiagnostic('AUTH FAIL',{code:error?.code||'unknown'});
 showLogin(`No se pudo comprobar la sesión: ${authErrorMessage(error)}`);
});else showLogin('Firebase no está disponible. Recarga la página e inténtalo de nuevo.');

$('#loginForm')?.addEventListener('submit',async e=>{
 e.preventDefault();
 const msg=$('#loginMsg'),email=toLoginEmail($('#email').value),password=$('#password').value;
 msg.textContent='';
 if(!email){msg.textContent='Ingresa tu correo o usuario.';return}
 if(!password){msg.textContent='Ingresa tu contraseña.';return}
 if(!auth){msg.textContent='Firebase no está disponible. Recarga la página e inténtalo de nuevo.';return}
 loginDiagnostic('AUTH METHOD',{method:'email/password',email});
 try{const credential=await signInWithEmailAndPassword(auth,email,password);loginDiagnostic('AUTH OK',{email:credential.user.email||email,method:'email/password'})}
 catch(error){console.error('Inicio de sesión',error);loginDiagnostic('AUTH FAIL',{email,code:error.code||'unknown'});loginDiagnostic('ACCESS DENIED',{email,reason:error.code||'authentication failed'});const offlineHint=!navigator.onLine||error.code==='auth/network-request-failed'?' El primer ingreso requiere Internet; sin conexión solo puede reabrirse una sesión iniciada previamente en este navegador.':'';msg.textContent=`No fue posible ingresar: ${authErrorMessage(error)}${['auth/invalid-credential','auth/invalid-login-credentials','auth/wrong-password'].includes(error.code)?' Esta cuenta está vinculada a Google. Ingresa con Continuar con Google o crea/restablece una contraseña.':''}${offlineHint}`}
});

$('#resetPasswordBtn')?.addEventListener('click',async()=>{
 const email=toLoginEmail($('#email').value),msg=$('#loginMsg');msg.textContent='';
 if(!email){msg.textContent='Ingresa tu correo para enviarte el enlace de recuperación.';$('#email').focus();return}
 if(isAreaUser(email)){msg.textContent='Los usuarios de área no tienen correo: pide a la Administradora de Calidad que restablezca la clave.';return}
 if(!auth){msg.textContent='Firebase no está disponible. Recarga la página e inténtalo de nuevo.';return}
 try{await sendPasswordResetEmail(auth,email);msg.textContent='Si la cuenta puede usar contraseña, recibirás un correo para crearla o restablecerla. Revisa también spam.';loginDiagnostic('PASSWORD RESET REQUESTED',{email})}
 catch(error){console.error('Recuperación de contraseña',error);loginDiagnostic('PASSWORD RESET FAIL',{email,code:error.code||'unknown'});msg.textContent=`No se pudo enviar el correo de recuperación: ${authErrorMessage(error)}`}
});

function toggleRegister(show){$('#registerBox')?.classList.toggle('hidden',!show);if(show){$('#registerEmail').value=$('#email')?.value.trim()||'';$('#registerMsg').textContent='';}}
$('#showRegisterBtn')?.addEventListener('click',()=>toggleRegister(true));
$('#cancelRegisterBtn')?.addEventListener('click',()=>toggleRegister(false));
$('#registerBtn')?.addEventListener('click',async()=>{
 const name=$('#registerName').value.trim(),email=toLoginEmail($('#registerEmail').value),password=$('#registerPassword').value,password2=$('#registerPassword2').value,msg=$('#registerMsg');
 msg.textContent='';
 if(!name)return msg.textContent='Ingrese nombre y apellido.';
 if(!email)return msg.textContent='Ingrese un correo electrónico.';
 if(password.length<6)return msg.textContent='La contraseña debe tener al menos 6 caracteres.';
 if(password!==password2)return msg.textContent='Las contraseñas no coinciden.';
 const wantsQuality=featureOn('solicitudPerfil')&&document.querySelector('input[name="registerRole"]:checked')?.value==='calidad';
 try{if(wantsQuality)sessionStorage.setItem('acsa_role_request',email);else sessionStorage.removeItem('acsa_role_request')}catch{}
 try{
   if(!auth)throw new Error('Firebase no está disponible. Recarga la página.');
   $('#registerBtn').disabled=true;
   let releaseProfile;
   registrationProfileReady=new Promise(resolve=>{releaseProfile=resolve});
   try{
    const cred=await createUserWithEmailAndPassword(auth,email,password);
    try{await updateProfile(cred.user,{displayName:name});if(!isAreaUser(email))await sendEmailVerification(cred.user)}
    finally{releaseProfile();registrationProfileReady=null}
    toggleRegister(false);showPending(cred.user,isAreaUser(email)?'Usuario de área creado. La Administradora de Calidad debe habilitarlo en Usuarios.':'Cuenta creada. Te enviamos un correo de verificación. Después de verificarlo, un administrador de Calidad debe habilitar tu acceso.');
   }finally{releaseProfile();registrationProfileReady=null}
 }catch(e){
   const map={'auth/email-already-in-use':'Ese correo ya tiene una cuenta. Ingresa con tu contraseña para revisar el acceso.','auth/invalid-email':'El correo no es válido.','auth/weak-password':'La contraseña es demasiado débil.','auth/operation-not-allowed':'El registro por correo y contraseña no está habilitado en Firebase Authentication.'};
   msg.textContent=map[e.code]||`No fue posible completar el registro: ${authErrorMessage(e)}`;
 }finally{$('#registerBtn').disabled=false}
});
const featureOn=k=>window.ACSA_FUNCIONES?.[k]===true;
// 24-10-2026 · Mi cuenta: cambiar contraseña y solicitar perfil Control de Calidad.
async function openAccountDialog(){
 const u=auth?.currentUser;if(!u)return;
 const providers=(u.providerData||[]).map(p=>p.providerId);const hasPassword=providers.includes('password');
 const other=providers.includes('google.com')?'Google':providers.includes('microsoft.com')?'Microsoft':'';
 const roleLabel=clientMode?'Cliente (informe de nuez sin cáscara)':({administrador:'Administrador',calidad:'Control de Calidad',consulta:'Consulta (solo mirar)'}[currentRole]||currentRole||'—');
 let profile=null;try{const snap=await getDoc(doc(db,'usuariosAutorizados',u.email.toLowerCase()));profile=snap.exists()?snap.data():null}catch(e){console.warn('Perfil',e)}
 const requested=profile?.solicitudRol==='calidad';
 const dlg=document.createElement('dialog');dlg.className='confirm-dialog account-dialog';
 dlg.innerHTML=`<div class="account-box"><div class="dialog-title-row"><h3>Mi cuenta</h3><button type="button" class="ghost" data-close aria-label="Cerrar">✕</button></div>
  <dl class="account-data"><dt>Nombre</dt><dd>${esc(u.displayName||profile?.nombre||'—')}</dd><dt>Correo</dt><dd>${esc(u.email)}</dd><dt>Perfil</dt><dd>${esc(roleLabel)}</dd><dt>Ingreso</dt><dd>${hasPassword?'Correo y contraseña':''}${hasPassword&&other?' · ':''}${other?esc(other):''}</dd></dl>
  ${!clientMode&&currentRole==='consulta'&&featureOn('solicitudPerfil')?`<section class="account-sec"><h4>Perfil Control de Calidad</h4>${requested?'<p class="muted">Solicitud enviada. La Administradora debe aprobarla en Usuarios.</p>':'<p class="muted">Para registrar y modificar formularios necesitas el perfil Control de Calidad. La Administradora lo aprueba.</p><button type="button" class="secondary" data-request-role>Solicitar perfil Control de Calidad</button>'}<p class="msg" data-role-msg role="status"></p></section>`:''}
  <section class="account-sec"><h4>Cambiar contraseña</h4>
  ${hasPassword&&other?`<p class="muted">Tu cuenta ya tiene contraseña. Si no la recuerdas, escribe una nueva: se confirma con ${esc(other)}, sin pedir la anterior.</p><form data-pw-create data-replace novalidate><label>Nueva contraseña<input name="next" type="password" autocomplete="new-password" minlength="6" required></label><label>Repetir contraseña<input name="next2" type="password" autocomplete="new-password" minlength="6" required></label><button type="submit" class="primary">Guardar nueva contraseña</button></form><p class="msg" data-pw-msg role="status"></p>`:hasPassword?`<form data-pw-form novalidate><label>Contraseña actual<input name="current" type="password" autocomplete="current-password" required></label><label>Nueva contraseña<input name="next" type="password" autocomplete="new-password" minlength="6" required></label><label>Repetir nueva contraseña<input name="next2" type="password" autocomplete="new-password" minlength="6" required></label><button type="submit" class="primary">Cambiar contraseña</button><p class="msg" data-pw-msg role="status"></p></form>`
   :`<p class="muted">Ingresas con ${esc(other||'otro proveedor')}. Crea aquí una contraseña para entrar también con <b>${esc(u.email)}</b> + contraseña (sirve en el teléfono).</p><form data-pw-create novalidate><label>Nueva contraseña<input name="next" type="password" autocomplete="new-password" minlength="6" required></label><label>Repetir contraseña<input name="next2" type="password" autocomplete="new-password" minlength="6" required></label><button type="submit" class="primary">Crear contraseña</button></form><p class="msg" data-pw-msg role="status"></p>`}
  </section></div>`;
 document.body.appendChild(dlg);const close=()=>{try{dlg.close()}catch{}dlg.remove()};
 dlg.querySelector('[data-close]').onclick=close;dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
 const pwMsg=dlg.querySelector('[data-pw-msg]');
 const ok=t=>{pwMsg.textContent=t;pwMsg.style.color='var(--ok)'},bad=t=>{pwMsg.textContent=t;pwMsg.style.color='var(--bad)'};
 dlg.querySelector('[data-pw-form]')?.addEventListener('submit',async e=>{e.preventDefault();const f=e.target;const cur=f.elements.current.value,nx=f.elements.next.value,nx2=f.elements.next2.value;
  if(!cur)return bad('Escribe tu contraseña actual.');if(nx.length<6)return bad('La nueva contraseña debe tener al menos 6 caracteres.');if(nx!==nx2)return bad('Las contraseñas nuevas no coinciden.');if(nx===cur)return bad('La nueva contraseña debe ser distinta de la actual.');
  const btn=f.querySelector('button[type=submit]');btn.disabled=true;pwMsg.textContent='Cambiando…';pwMsg.style.color='';
  try{await reauthenticateWithCredential(u,EmailAuthProvider.credential(u.email,cur));await updatePassword(u,nx);f.reset();ok('Contraseña cambiada. Úsala la próxima vez que ingreses.');loginDiagnostic('PASSWORD CHANGED',{email:u.email})}
  catch(err){const m={'auth/wrong-password':'La contraseña actual no es correcta.','auth/invalid-credential':'La contraseña actual no es correcta.','auth/invalid-login-credentials':'La contraseña actual no es correcta.','auth/weak-password':'La nueva contraseña es demasiado débil.','auth/too-many-requests':'Demasiados intentos. Espera unos minutos.','auth/network-request-failed':'Sin conexión. Inténtalo con Internet.','auth/requires-recent-login':'Por seguridad, cierra sesión, vuelve a entrar y repite el cambio.'};bad(m[err?.code]||`No se pudo cambiar: ${authErrorMessage(err)}`)}
  finally{btn.disabled=false}});
 dlg.querySelector('[data-pw-create]')?.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,nx=f.elements.next.value,nx2=f.elements.next2.value;if(nx.length<6)return bad('La contraseña debe tener al menos 6 caracteres.');if(nx!==nx2)return bad('Las contraseñas no coinciden.');const btn=f.querySelector('button');btn.disabled=true;pwMsg.textContent='Creando…';pwMsg.style.color='';const cred=EmailAuthProvider.credential(u.email,nx);const prov=()=>providers.includes('google.com')?new GoogleAuthProvider():new OAuthProvider('microsoft.com');try{if(f.hasAttribute('data-replace')){try{await updatePassword(u,nx)}catch(err){if(err.code!=='auth/requires-recent-login')throw err;await reauthenticateWithPopup(u,prov());await updatePassword(u,nx)}}else{try{await linkWithCredential(u,cred)}catch(err){if(err.code!=='auth/requires-recent-login')throw err;await reauthenticateWithPopup(u,prov());await linkWithCredential(u,cred)}}f.reset();ok('Contraseña creada. Ya puedes entrar en el teléfono con tu correo y esta contraseña.');loginDiagnostic('PASSWORD LINKED',{email:u.email})}catch(err){bad(err.code==='auth/provider-already-linked'?'Esta cuenta ya tiene contraseña.':`No se pudo crear: ${authErrorMessage(err)}`)}finally{btn.disabled=false}});
 dlg.querySelector('[data-pw-link]')?.addEventListener('click',async()=>{try{await sendPasswordResetEmail(auth,u.email);ok('Enlace enviado a tu correo. Revisa también spam.')}catch(err){bad(`No se pudo enviar: ${authErrorMessage(err)}`)}});
 dlg.querySelector('[data-request-role]')?.addEventListener('click',async e=>{const m=dlg.querySelector('[data-role-msg]');e.target.disabled=true;
  try{await setDoc(doc(db,'usuariosAutorizados',u.email.toLowerCase()),{solicitudRol:'calidad',solicitudAt:serverTimestamp()},{merge:true});m.style.color='var(--ok)';m.textContent='Solicitud enviada. La Administradora la verá en Usuarios.'}
  catch(err){e.target.disabled=false;m.style.color='var(--bad)';m.textContent=`No se pudo enviar la solicitud: ${authErrorMessage(err)}`}});
 dlg.showModal();
}
// BRC 3.3 · Cierre automático por inactividad (30 min). Sin internet no se cierra (el reingreso necesita conexión): se cierra al volver la señal.
const IDLE_LIMIT_MS=30*60*1000,IDLE_WARN_MS=60*1000;let idleLast=Date.now(),idleBar=null;
function idleTouch(){idleLast=Date.now();if(idleBar){idleBar.remove();idleBar=null}}
['pointerdown','keydown','wheel','touchstart'].forEach(ev=>window.addEventListener(ev,idleTouch,{passive:true,capture:true}));
function idleCheck(){
 if(!auth?.currentUser){idleLast=Date.now();return}
 const left=IDLE_LIMIT_MS-(Date.now()-idleLast);
 if(left<=0){if(!navigator.onLine)return;idleBar?.remove();idleBar=null;clientMode=false;loginDiagnostic('IDLE TIMEOUT',{minutes:30});void signOutWithReason('inactividad 30 min').then(()=>{const m=$('#loginMsg');if(m)m.textContent='Sesión cerrada por 30 minutos sin uso (seguridad BRC). Vuelve a ingresar.'});return}
 if(left<=IDLE_WARN_MS&&!idleBar){idleBar=document.createElement('div');idleBar.className='idle-bar';idleBar.innerHTML='<span>La sesión se cerrará en 1 minuto por inactividad.</span><button type="button" class="primary">Seguir conectado</button>';idleBar.querySelector('button').onclick=idleTouch;document.body.appendChild(idleBar)}
}
setInterval(idleCheck,15000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')idleCheck()});window.addEventListener('online',idleCheck);
async function signOutWithReason(reason){clearFirma();loginDiagnostic('SIGNOUT TRIGGERED',{reason});return signOut(auth)}
$('#pendingLogoutBtn')?.addEventListener('click',()=>signOutWithReason('user selected Use another account'));
$('#resendVerificationBtn')?.addEventListener('click',async()=>{
 const user=auth?.currentUser,msg=$('#pendingMsg');
 if(!user?.email){msg.textContent='No hay una sesión activa para reenviar la verificación.';return}
 if(user.emailVerified){msg.textContent='Este correo ya está verificado. Pulsa Reintentar acceso.';return}
 try{await sendEmailVerification(user);msg.textContent='Correo de verificación reenviado. Revisa tu bandeja y spam.';loginDiagnostic('VERIFICATION EMAIL RESENT',{email:user.email})}
 catch(error){console.error('Reenvío de verificación',error);msg.textContent=`No se pudo reenviar el correo: ${authErrorMessage(error)}`}
});
$('#pendingRefreshBtn')?.addEventListener('click',async()=>{
 const u=auth?.currentUser;if(!u)return showLogin();
 const msg=$('#pendingMsg');msg.textContent='Revisando…';
 try{
  await resolveUserAccess(u);
 }catch(error){
  console.error('Revisión de autorización',error);
  msg.textContent=`No se pudo verificar tu autorización: ${authErrorMessage(error)} Revisa la conexión y vuelve a intentarlo.`;
 }
});

// Teléfonos/tabletas: el navegador cierra las ventanas emergentes de Google/Microsoft; se usa redirección en la misma pestaña.
function isTouchLogin(){return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&matchMedia('(pointer:coarse)').matches)}
if(auth)getRedirectResult(auth).then(c=>{if(c?.user)loginDiagnostic('AUTH OK',{email:c.user.email||'unknown',method:'redirect'})}).catch(error=>{console.error('Ingreso por redirección',error);const m=$('#loginMsg');if(m)m.textContent=`No fue posible completar el ingreso: ${authErrorMessage(error)} (${error.code||'sin código'})`});
$('#googleLoginBtn')?.addEventListener('click',async e=>{
 e.preventDefault();e.stopPropagation();const msg=$('#loginMsg');msg.textContent='';
 if(!auth){msg.textContent='Firebase no está disponible. Recarga la página e inténtalo de nuevo.';return}
 loginDiagnostic('AUTH METHOD',{method:'google'});
 try{if(isTouchLogin()){msg.textContent='Abriendo Google…';setTimeout(()=>{if(msg.textContent==='Abriendo Google…')msg.textContent='El teléfono no abrió la página de Google. Ingresa con tu correo y contraseña (puedes crearla desde el computador en «Mi cuenta» → «Crear contraseña»).'},9000);await signInWithRedirect(auth,new GoogleAuthProvider());return}const credential=await signInWithPopup(auth,new GoogleAuthProvider());loginDiagnostic('AUTH OK',{email:credential.user.email||'unknown',method:'google'});loginDiagnostic('AUTH USER EMAIL',{email:credential.user.email||'unknown'});loginDiagnostic('EMAIL VERIFIED',{email:credential.user.email||'unknown',emailVerified:Boolean(credential.user.emailVerified)})}
 catch(error){console.error('Inicio con Google',error);loginDiagnostic('AUTH FAIL',{method:'google',code:error.code||'unknown'});const offlineHint=!navigator.onLine||error.code==='auth/network-request-failed'?' Google requiere Internet para autenticar una cuenta nueva; sin conexión debe restaurarse una sesión iniciada previamente en este navegador.':'';msg.textContent=`No fue posible ingresar con Google: ${authErrorMessage(error)}${offlineHint}`}
});
// 23-10-2026: acceso con cuentas Microsoft 365 / Outlook (requiere habilitar el proveedor Microsoft en Firebase Authentication).
$('#microsoftLoginBtn')?.addEventListener('click',async e=>{
 e.preventDefault();e.stopPropagation();const msg=$('#loginMsg');msg.textContent='';
 if(!auth){msg.textContent='Firebase no está disponible. Recarga la página e inténtalo de nuevo.';return}
 loginDiagnostic('AUTH METHOD',{method:'microsoft'});
 try{const provider=new OAuthProvider('microsoft.com');provider.setCustomParameters({prompt:'select_account'});if(isTouchLogin()){msg.textContent='Abriendo Microsoft…';setTimeout(()=>{if(msg.textContent==='Abriendo Microsoft…')msg.textContent='El teléfono no abrió la página de Microsoft. Ingresa con tu correo y contraseña (puedes crearla desde el computador en «Mi cuenta» → «Crear contraseña»).'},9000);await signInWithRedirect(auth,provider);return}const credential=await signInWithPopup(auth,provider);loginDiagnostic('AUTH OK',{email:credential.user.email||'unknown',method:'microsoft'})}
 catch(error){console.error('Inicio con Microsoft',error);loginDiagnostic('AUTH FAIL',{method:'microsoft',code:error.code||'unknown'});msg.textContent=`No fue posible ingresar con Microsoft: ${error.code==='auth/operation-not-allowed'?'el proveedor Microsoft no está habilitado en Firebase Authentication. Contacta al administrador.':authErrorMessage(error)}`}
});
if(!featureOn('solicitudPerfil')){document.querySelector('#registerBox .register-role')?.remove();const h=document.getElementById('registerHelp');if(h)h.textContent='Ingresarás de inmediato con perfil Consulta (solo lectura). Para registrar o modificar, un Administrador asigna el perfil Control de Calidad.'}
if(!featureOn('borrarFormularios'))document.querySelector('#filterSync option[value="borrados"]')?.remove();
$('#accountBtn')?.addEventListener('click',()=>void openAccountDialog());
$('#sideAccountBtn')?.addEventListener('click',()=>{document.body.classList.remove('menu-open');void openAccountDialog()});
$('#logoutBtn')?.addEventListener('click',()=>{if(!confirm('¿Cerrar sesión?'))return;qualityAiHistory.length=0;return signOutWithReason('user selected Log out')});
$('#sideLogoutBtn')?.addEventListener('click',()=>{qualityAiHistory.length=0;return signOutWithReason('user selected Log out (sidebar)')});
{const _showApp=showApp;}
window.__ACSA_APP_READY=true;

function withTimeout(promise,ms,message){let t;return Promise.race([promise,new Promise((_,rej)=>{t=setTimeout(()=>rej(Object.assign(new Error(message),{code:'acsa/timeout'})),ms)})]).finally(()=>clearTimeout(t))}

let flushing=null, syncRetryTimer=null, syncRetryAttempt=0;
// FINAL: candado de la cola local. saveRecord (leer cola → calcular revisión → encolar) y el envío de cada
// trabajo en flushPending no se intercalan: evita enviar una edición con una revisión ya usada.
let queueLock=Promise.resolve();
function withQueueLock(fn){const run=queueLock.then(fn,fn);queueLock=run.then(()=>{},()=>{});return run}
const saveLocks=new Map();
function withRecordLock(id,fn){const prev=saveLocks.get(id)||Promise.resolve();const run=prev.then(fn,fn);const tail=run.then(()=>{},()=>{});saveLocks.set(id,tail);tail.then(()=>{if(saveLocks.get(id)===tail)saveLocks.delete(id)});return run}
// Las evidencias en base64 viven en qualityEvidence; nunca se copian al documento del registro (límite 1 MiB).
const EMBEDDED_KEYS=['dataUrl','dataURL','base64','content','data','_blob'];
function evidenceMetaOnly(e){if(!e||typeof e!=='object')return e;const o={...e};for(const k of EMBEDDED_KEYS)delete o[k];if(typeof o.url==='string'&&o.url.startsWith('data:'))o.url='';return o}
// 23-10-2026: envíos que Firebase rechazó (permiso, conflicto de versión). Se conservan en la cola local y se informan al usuario.
const rejectedJobs=new Map();
const COLLECTION_LABELS={qualityRecords:'Registro',qualityAudit:'Auditoría',qualityEvidence:'Evidencia',qualityRequirements:'FT / requisito',vidaUtilLevantamientos:'Levantamiento vida útil',documentosGenerados:'Documento generado',aqlInspections:'Inspección AQL'};
function rejectedSummary(){return [...rejectedJobs.values()].map(r=>`${COLLECTION_LABELS[r.collection]||r.collection} ${r.label||r.id}: ${r.message||r.code}`).join(' · ')}
function scheduleSyncRetry(){
 if(syncRetryTimer||!currentUser)return;
 const delay=Math.min(60000,2000*(2**Math.min(syncRetryAttempt++,5)));
 syncRetryTimer=setTimeout(()=>{syncRetryTimer=null;if(navigator.onLine){void flushPending();void syncPendingMedia()}},delay);
}
function clearSyncRetry(){if(syncRetryTimer){clearTimeout(syncRetryTimer);syncRetryTimer=null}syncRetryAttempt=0}
async function recoverPending(){
 if(!currentUser)return;
 const jobs=await pending(currentUser.uid);
 for(const job of jobs.filter(j=>j.collection==='qualityRecords')){
  const ix=records.findIndex(r=>r.id===job.id);
  const row={...job.payload,_pending:true};delete row._atomicAudit;if(ix<0)records.unshift(row);else records[ix]=row;
 }
 for(const job of jobs.filter(j=>j.collection==='aqlInspections')){const ix=aqlInspections.findIndex(r=>r.id===job.id),row={...job.payload,_pending:true};delete row._atomicAudit;if(ix<0)aqlInspections.unshift(row);else aqlInspections[ix]={...aqlInspections[ix],...row};}
 for(const job of jobs.filter(j=>j.collection==='vidaUtilLevantamientos')){
  const ix=lifeLevantamientos.findIndex(r=>r.id===job.id);
  if(job.payload?.deleted===true){if(ix>=0)lifeLevantamientos.splice(ix,1);continue}
  if(ix<0)lifeLevantamientos.unshift({...job.payload,_pending:true});else lifeLevantamientos[ix]={...lifeLevantamientos[ix],...job.payload,_pending:true};
 }
 local.set('acsa_records',records);local.set('acsa_aql_inspections',aqlInspections);
 try{local.set('acsa_life_levantamientos',lifeLevantamientos)}catch(error){console.warn('Levantamientos recuperables desde la cola local.',error)}
}
function pendingStatus(detail=''){
 let poolCount=0;try{poolCount=pools?.pending?.()||0}catch{}
 const dataCount=records.filter(r=>r._pending).length+lifeLevantamientos.filter(r=>r._pending).length+aqlInspections.filter(r=>r._pending).length+poolCount;
 const mediaCount=records.filter(r=>r.ownerUid===currentUser?.uid).reduce((n,r)=>n+(r.evidencias||[]).filter(e=>e?.localPhotoId&&!(isRemoteMeta(e)||evidenceFor('qualityRecords',r.id).some(x=>x.id===evidenceId('qualityRecords',r.id,e.localPhotoId)))).length,0)
  +requirements.filter(r=>r.createdBy===currentUser?.email).reduce((n,r)=>n+(r.archivo?.localPhotoId&&!isRemoteMeta(r.archivo)?1:0),0)
  +lifeLevantamientos.filter(r=>r.createdBy===currentUser?.email).reduce((n,r)=>n+(r.fotos||[]).filter(e=>e?.localPhotoId&&!isRemoteMeta(e)).length,0)
  +aqlInspections.filter(r=>r.ownerUid===currentUser?.uid).reduce((n,r)=>n+(r.evidence||[]).filter(e=>e?.localPhotoId&&!isRemoteMeta(e)).length,0);
 const count=dataCount+mediaCount;
 if(rejectedJobs.size){setFirebaseState(`● ${rejectedJobs.size} envío(s) rechazado(s) por Firebase`,'warn',`Rechazados (siguen guardados en este equipo): ${rejectedSummary()}. Recargue la página; si persiste, contacte al administrador con este detalle.`);return}
 const autoDetail=dataCount&&mediaCount?`${dataCount} registro(s) y ${mediaCount} evidencia(s) pendientes de nube.`:dataCount?`${dataCount} registro(s) pendiente(s) de confirmación del servidor.`:mediaCount?`${mediaCount} evidencia(s) guardada(s) localmente pendiente(s) de respaldo remoto.`:'Registros y evidencias confirmados.';
 setFirebaseState(count?`● ${count} pendiente(s)`:'● Datos sincronizados',count?'warn':'ok',detail||autoDetail);
}
async function flushPending(){
 if(flushing)return flushing;
 if(!currentUser||!cloudReady||!navigator.onLine){pendingStatus('Sin conexión. Los registros pendientes se conservan en este equipo.');return}
 const owner=currentUser.uid;
 flushing=(async()=>{let failure=null;const order=c=>c==='qualityAudit'?2:c==='qualityEvidence'?1:0; /* entidades → evidencias → auditoría */const jobs=(await pending(owner)).sort((a,b)=>order(a.collection)-order(b.collection));for(const listed of jobs){
  if(currentUser?.uid!==owner)break;
  await withQueueLock(async()=>{
  // Releer: el trabajo pudo ser reemplazado por una edición más nueva mientras se enviaban otros.
  const job=(await pending(owner)).find(j=>j.key===listed.key);if(!job)return;
  try{
   const wirePayload={...job.payload};delete wirePayload._pending;
   if(job.collection==='qualityRecords'){for(const k of ['evidencias','evidenciasRetiradas'])if(Array.isArray(wirePayload[k]))wirePayload[k]=wirePayload[k].map(evidenceMetaOnly)}
   const atomicAudit=wirePayload._atomicAudit||null;
   const isNew=wirePayload._isNew===true, needsServerCreated=wirePayload._needsServerCreated===true;
   delete wirePayload._isNew;delete wirePayload._needsServerCreated;delete wirePayload._atomicAudit;
   if(['qualityRecords','aqlInspections','qualityRequirements','vidaUtilLevantamientos','documentosGenerados'].includes(job.collection)){
    wirePayload.updatedAtServer=serverTimestamp();wirePayload.updatedBy=currentUser.email||'';
    if(isNew||needsServerCreated)wirePayload.createdAtServer=serverTimestamp();
   }
   // h4: un alta de evidencia en cola que ya existe en el servidor (subida por otra vía) se daría por update y sería
   // rechazada para siempre. Se confirma como hecha sin reenviarla.
   if(job.collection==='qualityEvidence'&&!['retirada','reemplazada'].includes(wirePayload.status)){let exists=false;try{exists=(await getDocFromServer(doc(db,'qualityEvidence',job.id))).exists()}catch{}if(exists){await acknowledge(job);rejectedJobs.delete(job.key);return}wirePayload.createdAtServer=serverTimestamp()}
   if(job.collection==='qualityEvidence'&&['retirada','reemplazada'].includes(wirePayload.status)){wirePayload.removedAt=serverTimestamp();wirePayload.removedBy=currentUser.email||'';}
   if(job.collection==='qualityAudit'){delete wirePayload.updatedAtServer;wirePayload.atServer=serverTimestamp();}
   if(atomicAudit){const batch=writeBatch(db);batch.set(doc(db,job.collection,job.id),wirePayload,{merge:true});batch.set(doc(db,'qualityAudit',atomicAudit.id),{...atomicAudit,atServer:serverTimestamp()});await batch.commit();}else await setDoc(doc(db,job.collection,job.id),wirePayload,{merge:true});
   await acknowledge(job);rejectedJobs.delete(job.key);
   if(job.collection==='qualityRecords'){
    const row=records.find(r=>r.id===job.id);
    if(row&&row.updatedAt===job.payload.updatedAt){row._pending=false;row._isNew=false;row._needsServerCreated=false;}
    local.set('acsa_records',records);
    if(row)void syncRecordMedia(row); // el registro ya existe en Firebase: respaldar sus evidencias ahora
   }
   if(job.collection==='aqlInspections'){const row=aqlInspections.find(r=>r.id===job.id);if(row){row._pending=false;row._isNew=false;}local.set('acsa_aql_inspections',aqlInspections);}
   if(job.collection==='qualityRequirements'){const row=requirements.find(r=>r.id===job.id);if(row){row._isNew=false;void syncRequirementMedia(row)}local.set('acsa_requirements',requirements);}
   if(job.collection==='documentosGenerados'){const row=generatedDocs.find(r=>r.id===job.id);if(row)row._isNew=false;local.set('acsa_generated_docs',generatedDocs);}
   if(job.collection==='vidaUtilLevantamientos'){
    const row=lifeLevantamientos.find(r=>r.id===job.id);
    if(row&&row.updatedAt===job.payload.updatedAt){row._pending=false;row._isNew=false;}
    if(row)void syncLifeMedia(row);
    try{local.set('acsa_life_levantamientos',lifeLevantamientos)}catch(error){console.warn(error)}
   }
  }catch(error){failure=failure||error;if(['permission-denied','failed-precondition','invalid-argument'].includes(error?.code))rejectedJobs.set(job.key,{collection:job.collection,id:job.id,label:job.payload?.lote||job.payload?.ovNumero||job.payload?.producto||job.payload?.cliente||'',code:error.code,message:String(error.message||''),detalle:String(error.serverMessage||''),at:new Date().toISOString()});void logAppError({modulo:'Sincronización · '+(COLLECTION_LABELS[job.collection]||job.collection),mensaje:error.message,detalle:error.serverMessage,lote:String(job.payload?.lote||job.payload?.ovNumero||''),codigo:String(error.status||error.code||'')})}
  });
 }
 if(failure){const conflict=String(failure.message||failure.code||'No se pudo sincronizar.');pendingStatus(`Guardado en este equipo. ${conflict} Reintento automático programado.`);scheduleSyncRetry()}else{clearSyncRetry();pendingStatus()}})().finally(()=>{flushing=null;renderRecords();renderLevantamientoHistory();renderAqlHistory()});
 return flushing;
}
async function syncCloud(){
 if(!cloudReady||!currentUser){setFirebaseState('○ Sin sesión','warn');return}
 if(!navigator.onLine){pendingStatus('Sin conexión. Puede guardar recepciones y despachos en este equipo.');return}
 await flushPending();
 const waitingJobs=await pending(currentUser.uid);
 const targets=[['qualityRecords','acsa_records'],['qualityRequirements','acsa_requirements'],['vidaUtilReportes','acsa_life_reports'],['vidaUtilLevantamientos','acsa_life_levantamientos'],['documentosGenerados','acsa_generated_docs'],['aqlInspections','acsa_aql_inspections'],['qualityEvidence',null]];
 const results=await Promise.allSettled(targets.map(([name])=>getDocs(collection(db,name))));
 const errors=[];
 results.forEach((result,i)=>{
  if(result.status==='rejected'){errors.push(`${targets[i][0]}: ${result.reason.code||result.reason.message}`);return}
  const rows=result.value.docs.map(d=>({...d.data(),id:d.id}));
  if(i===0){const waiting=records.filter(r=>r._pending);records=mergeById(records,rows);records=mergeById(records,waiting)}
  if(i===1){requirements=mergeById(requirements,rows);for(const job of waitingJobs.filter(j=>j.collection==='qualityRequirements')){const ix=requirements.findIndex(x=>x.id===job.id);if(ix<0)requirements.unshift(job.payload);else requirements[ix]={...requirements[ix],...job.payload}}}
  if(i===2)lifeReports=mergeById(lifeReports,rows);
  if(i===3){const deletedIds=new Set(rows.filter(r=>r.deleted===true).map(r=>String(r.id)));const activeRows=rows.filter(r=>r.deleted!==true);const waitingLife=lifeLevantamientos.filter(r=>r._pending&&!deletedIds.has(String(r.id)));lifeLevantamientos=mergeById(mergeById(lifeLevantamientos.filter(r=>!deletedIds.has(String(r.id))),activeRows),waitingLife)}
  if(i===4)generatedDocs=mergeById(generatedDocs,rows);if(i===5){const waitingAql=aqlInspections.filter(r=>r._pending);aqlInspections=mergeById(mergeById(aqlInspections,rows),waitingAql)}if(i===6){qualityEvidence=rows;for(const job of waitingJobs.filter(j=>j.collection==='qualityEvidence')){const ix=qualityEvidence.findIndex(x=>x.id===job.id);if(ix<0)qualityEvidence.push({id:job.id,...job.payload});else qualityEvidence[ix]={...qualityEvidence[ix],...job.payload}}}
 });
 [records,requirements,lifeReports,lifeLevantamientos,generatedDocs,aqlInspections].forEach((data,i)=>local.set(targets[i][1],data));mergeEvidenceIntoLocal();local.set('acsa_aql_inspections',aqlInspections);
 renderAll();
 if(errors.length)setFirebaseState('● Sincronización incompleta','warn',errors.join(' · '));else pendingStatus();
}
window.addEventListener('online',()=>{void syncCloud();void syncPendingMedia()});
window.addEventListener('offline',()=>pendingStatus('Sin conexión. Los registros pendientes se conservan en este equipo.'));
setInterval(()=>{if(currentUser&&navigator.onLine){void flushPending();void syncPendingMedia()}},30000);

function normalizeQuinoaBoancaName(){
  const old='Quinoa boanca';const next='Quinoa blanca';let changed=false;
  records=records.map(r=>{
    if(r.producto===old){r.producto=next;changed=true;}
    if(Array.isArray(r.items)){r.items=r.items.map(it=>{if(it.producto===old){it.producto=next;changed=true;}return it;})}
    return r;
  });
  lifeLevantamientos=lifeLevantamientos.map(item=>{
    if(item.producto===old){item.producto=next;changed=true;}
    return item;
  });
  if(!changed)return;
  local.set('acsa_records',records);
  local.set('acsa_life_levantamientos',lifeLevantamientos);
  if(cloudReady&&currentUser&&db&&canCurrentUserWrite()){
    records.forEach(async r=>{if(r.producto===next&&r.id&&r.ownerUid===currentUser.uid){try{r.revision=Number(r.revision||0)+1;r.updatedAt=new Date().toISOString();r.updatedBy=currentUser.email||'';await enqueue(currentUser.uid,'qualityRecords',r.id,r)}catch(e){console.error(e)}}});
    lifeLevantamientos.forEach(async item=>{if(item.producto===next&&item.id&&item.ownerUid===currentUser.uid){try{item.updatedAt=new Date().toISOString();item.updatedBy=currentUser.email||'';await enqueue(currentUser.uid,'vidaUtilLevantamientos',item.id,item)}catch(e){console.error(e)}}});
    void flushPending();
  }
}
$('#firebaseStatus').onclick=async()=>{await syncCloud();alert($('#firebaseStatus').title)};

// «← Atrás» y el botón atrás del teléfono vuelven a la pantalla anterior de la app (no cierran sesión).
const navStack=[];let navFromPop=false;
function syncBackBtn(){const b=$('#backBtn');if(b)b.hidden=navStack.length<2;const m=document.querySelector('#mBar [data-m="atras"]');if(m)m.disabled=navStack.length<2;document.querySelectorAll('#mBar [data-m]').forEach(x=>x.classList.toggle('on',x.dataset.m==='home'&&navStack.at(-1)==='home'))}
// Teléfono: barra fija abajo (Inicio · Registrar · Menú · Atrás).
document.querySelectorAll('#mBar [data-m]').forEach(b=>b.addEventListener('click',()=>{const m=b.dataset.m;
 if(m==='registrar'){const f=document.querySelector('.active-view [data-fab]');if(f){f.click();return}}if(m==='home'||m==='registrar'){go('home');if(m==='registrar')requestAnimationFrame(()=>{const l=$('#q5Go');l?.scrollIntoView({behavior:'smooth',block:'start'});l?.classList.remove('m-flash');void l?.offsetWidth;l?.classList.add('m-flash')});return}
 if(m==='menu'){document.body.classList.toggle('menu-open');return}
 if(m==='procesos'){go('procesos');return}
 // Buscar: abre el buscador general arriba (lote, producto, proveedor, OV) y deja el teclado listo.
 if(m==='buscar'){document.body.classList.add('ds-buscar');const i=$('#qhGlobalSearch');i?.focus();i?.select?.();return}
 if(m==='atras'&&navStack.length>1)history.back();
}));
window.addEventListener('popstate',()=>{if(navStack.length<2)return;navStack.pop();navFromPop=true;try{go(navStack.at(-1))}finally{navFromPop=false}});
$('#backBtn')?.addEventListener('click',()=>{if(navStack.length>1)history.back()});
$('#qhGlobalSearch')?.addEventListener('blur',()=>setTimeout(()=>{if(!$('#qhGlobalResults:not([hidden])'))document.body.classList.remove('ds-buscar')},250));
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('ds-buscar')});
// Título de la pantalla en la barra superior (celular y tablet): el mismo nombre del menú.
const DS_TITULOS={congelado:'Cereza congelada',almendra:'Almendra sin cáscara',grandesind:'Grandes Industrias',piscinas:'Piscinas',nsc:'Nuez sin cáscara',ncc:'Nuez con cáscara',nds:'Nueces del Sur',retail:'Retail',home:'Inicio'};
function dsTitulo(id){const t=$('#dsTitle');if(!t)return;const b=document.querySelector(`.side button[data-view="${id}"]`);t.textContent=DS_TITULOS[id]||(b?b.textContent.replace(/\s+/g,' ').trim():'Calidad');document.body.dataset.vista=id||''}
// Portada: saludo, fecha y la línea del turno (una estación por proceso, con su estado de hoy).
function renderTurnoLinea(){
 const host=$('#dsTurno');if(!host)return;
 const hoy=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Santiago'});
 const h=Number(new Date().toLocaleTimeString('en-GB',{hour:'2-digit',hour12:false,timeZone:'America/Santiago'}));
 const nombre=String(currentUser?.displayName||currentUser?.email?.split('@')[0]||'').trim().split(/[\s._-]+/)[0]||'';
 const sal=$('#dsSaludo');if(sal)sal.textContent=`${h<12?'Buenos días':h<20?'Buenas tardes':'Buenas noches'}${nombre?', '+nombre.charAt(0).toUpperCase()+nombre.slice(1):''}`;
 {const s2=$('#q4Saludo'),s1=$('#dsSaludo');if(s2&&s1)s2.textContent=s1.textContent}
 const fe=$('#dsFecha');if(fe){const t=new Date().toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long',timeZone:'America/Santiago'});fe.textContent=t.charAt(0).toUpperCase()+t.slice(1)}
 const recs=Array.isArray(records)?records:[],delDia=r=>String(r.fecha||r.fechaRecepcion||r.fechaDespacho||r.createdAt||'').slice(0,10)===hoy;
 const nRec=recs.filter(r=>r.type==='recepcion'&&delDia(r)).length,nDes=recs.filter(r=>r.type==='despacho'&&delDia(r)).length;
 let c=null,n=null,nc=null,pz=null;try{c=congeladoLive.summary?.()}catch{}try{n=nscLive.summary?.()}catch{}try{nc=nccLive.summary?.()}catch{}try{pz=pools.summary?.()}catch{}
 const est=[
  {go:'recepcion',l:'Recepción',v:nRec,e:nRec?'ok':'',s:nRec?'registradas hoy':'sin registros'},
  {go:'congelado',l:'Cereza',v:c?.hay?(c.tinasRech.length+(c.ptFuera||0)||c.pt+c.tinasMedidas):0,e:c?.hay?(c.tinasRech.length||c.ptFuera?'mal':'ok'):'',s:c?.hay?(c.tinasRech.length?`tina ${c.tinasRech.join(', ')} fuera`:c.ptFuera?'PT fuera':'en norma'):'sin proceso'},
  {go:'piscinas',l:'Piscinas',v:pz?(pz.late||pz.pend||pz.rxHoy):0,e:pz?(pz.late?'mal':pz.pend?'ahora':'ok'):'',s:pz?(pz.late?'1er análisis':pz.pend?'por revisar':'al día'):'—'},
  {go:'nsc',l:'Nuez',v:n?.n?(n.bajo||n.n):0,e:n?.n?(n.bajo?'mal':'ok'):'',s:n?.n?(n.bajo?'bajo mínimo':'en norma'):'sin análisis'},
  {go:'ncc',l:'NCC',v:nc?.n?(nc.bajo||nc.n):0,e:nc?.n?(nc.bajo?'mal':'ok'):'',s:nc?.n?(nc.bajo?'no cumple':'en norma'):'sin inspección'},
  {go:'despacho',l:'Despacho',v:nDes,e:nDes?'ok':'',s:nDes?'registrados hoy':'sin cargas'}];
 host.innerHTML=`<div class="ds-th"><b>Tu turno hoy</b><span>toca una estación</span></div><div class="ds-est">${est.map(x=>`<button type="button" class="ds-e ${x.e}" data-go="${x.go}" aria-label="${esc(x.l)}: ${esc(x.s)}"><i>${x.e==='mal'?'!':esc(String(x.v))}</i><b>${esc(x.l)}</b><small>${esc(x.s)}</small></button>`).join('')}</div>`;
 host.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
}
// Portada · «Hoy»: una frase que dice si el día va bien y qué revisar, con acceso directo a cada cosa.
let hoyTimer=null;
async function renderHoy(sync=false){
 const host=$('#hoyResumen');if(!host||!currentUser||clientMode)return;
 renderTurnoLinea();
 if(sync){await Promise.allSettled([nscLive.sync?.(),nccLive.sync?.(),congeladoLive.sync?.()]);renderTurnoLinea()}
 const items=[];
 try{const c=congeladoLive.summary?.();if(c?.hay){
  if(c.tinasRech.length)items.push({t:'bad',go:'congelado',txt:`Cereza congelada: ${c.tinasRech.length===1?'la Tina '+c.tinasRech[0]+' está fuera de rango':'las tinas '+c.tinasRech.join(', ')+' están fuera de rango'}. Hay que corregir y volver a medir.`});
  if(c.ptFuera)items.push({t:'bad',go:'congelado',txt:`Cereza congelada: ${c.ptFuera} análisis de producto terminado fuera de límite.`});
  if(!c.tinasRech.length&&!c.ptFuera)items.push({t:'ok',go:'congelado',txt:`Cereza congelada (${c.cliente||'proceso de hoy'}): ${c.pt} análisis y ${c.tinasMedidas} tinas medidas, todo dentro de norma.`});
 }}catch(e){console.warn('Hoy congelado',e)}
 try{const n=nscLive.summary?.();if(n?.n){items.push(n.bajo?{t:'bad',go:'nsc',txt:`Nuez sin cáscara: ${n.bajo} de ${n.n} análisis de hoy bajo el mínimo de halves del cliente.`}:{t:'ok',go:'nsc',txt:`Nuez sin cáscara: ${n.n} análisis hoy en ${n.procesos} proceso${n.procesos>1?'s':''}, todos sobre el mínimo del cliente.`})}}catch(e){console.warn('Hoy NSC',e)}
 try{const nc=nccLive.summary?.();if(nc?.n){items.push(nc.bajo?{t:'bad',go:'ncc',txt:`Nuez con cáscara: ${nc.bajo} de ${nc.n} inspección(es) de hoy no cumplen la norma NDS.`}:{t:'ok',go:'ncc',txt:`Nuez con cáscara: ${nc.n} inspección(es) hoy en ${nc.procesos} proceso${nc.procesos>1?'s':''}, todas dentro de norma.`})}}catch(e){console.warn('Hoy NCC',e)}
 try{const pz=pools.summary?.();if(pz?.late)items.push({t:'bad',go:'piscinas',txt:`Piscinas: primer análisis de cereza sulfitada pendiente en ${pz.late} piscina${pz.late>1?'s':''}.`});else if(pz?.pend)items.push({t:'warn',go:'piscinas',txt:`Piscinas: faltan ${pz.pend} por revisar hoy.`})}catch{}
 try{const life=[...allLifeRows('materia'),...allLifeRows('terminado')].filter(lifeOpen).length;if(life)items.push({t:'warn',go:'vida',txt:`Vida útil: ${life} lote${life>1?'s':''} con un mes o menos o vencido${life>1?'s':''}. Manda muestra a laboratorio o cierra el lote.`});const lb=labsLive?.resumen?.();if(lb?.noConformes)items.push({t:'bad',go:'laboratorios',txt:`Laboratorio: ${lb.noConformes} informe${lb.noConformes>1?'s':''} No conforme en los últimos 14 días.`});if(lb?.porRevisar)items.push({t:'warn',go:'laboratorios',txt:`Laboratorio: ${lb.porRevisar} informe${lb.porRevisar>1?'s':''} del correo por clasificar.`});const vu=vidaLive?.resumen?.();if(vu?.hitos)items.push({t:'warn',go:'vida',txt:`Estudios de vida útil: ${vu.hitos} análisis por hacer.`});if(vu?.sinInicio)items.push({t:'info',go:'vida',txt:`Estudios de vida útil: ${vu.sinInicio} sin fecha de inicio.`})}catch{}
 const pend=Number(($('#firebaseStatus')?.textContent||'').match(/(\d+)\s*pendiente/)?.[1]||0);
 if(pend)items.push({t:'warn',go:'',txt:`Este equipo tiene ${pend} registro${pend>1?'s':''} sin subir. Se suben solos cuando hay internet; no cierres sesión hasta que diga «Datos sincronizados».`});
 const bad=items.filter(i=>i.t==='bad').length,warn=items.filter(i=>i.t==='warn').length;
 const hora=new Date().toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',timeZone:'America/Santiago'});
 const head=!items.length?'Aún no hay registros hoy. Toca una opción de abajo para empezar.':bad?`Hay ${bad} cosa${bad>1?'s':''} que corregir ahora`:warn?'Todo en norma, con avisos por revisar':'Todo dentro de norma ✔';
 host.className='hoy '+(bad?'bad':warn?'warn':items.length?'ok':'');
 host.innerHTML=`<div class="hoy-top"><span class="hoy-k">Hoy · ${esc(hora)}</span><h2>${esc(head)}</h2></div>${items.length?`<ul>${items.map(i=>`<li class="${i.t}"><i aria-hidden="true">${i.t==='bad'?'!':i.t==='warn'?'i':'✔'}</i>${(()=>{const k=i.txt.indexOf(': ');return k>0&&k<40?`<b class="hoy-n">${esc(i.txt.slice(0,k))}</b><span class="hoy-x">${esc(i.txt.slice(k+2).replace(/^./,c=>c.toUpperCase()))}</span>`:`<b class="hoy-n">Calidad</b><span class="hoy-x">${esc(i.txt)}</span>`})()}${i.go?`<button type="button" data-hoy="${i.go}" aria-label="Ver">Ver <span aria-hidden="true">→</span></button>`:''}</li>`).join('')}</ul>`:''}`;
 host.hidden=false;
 host.querySelectorAll('[data-hoy]').forEach(b=>b.onclick=()=>go(b.dataset.hoy));
}
function go(id){if(id==='home')void renderHoy(true);dsTitulo(id);document.body.classList.remove('ds-buscar');if(!navFromPop&&id&&navStack.at(-1)!==id){navStack.push(id);if(navStack.length>30)navStack.splice(0,navStack.length-30);try{history.pushState({qhView:id},'')}catch{}}queueMicrotask(syncBackBtn);if(id==='usuarios'){void renderPendingUsers();void renderFirmaAdmin();void renderBrcStatus()}if(id==='nsc')nscLive.refresh();if(id==='ncc')nccLive.refresh();if(id==='nds')ndsLive.refresh();if(id==='congelado')congeladoLive.refresh();if(id==='almendra')almendraLive.refresh();if(id==='grandesind')giLive.refresh();if(id==='vida')vidaLive?.refresh();if(id==='laboratorios')labsLive?.refresh();if(id==='auditoria')void loadAudit();$$('.view').forEach(v=>v.classList.remove('active-view'));$('#'+id)?.classList.add('active-view');const activeKind=id==='despacho'?($('#despachoForm [name=\"kind\"]')?.value||'nacional'):(id==='recepcion'?($('#recepcionForm [name=\"kind\"]')?.value||'materiales'):'');$$('.side button').forEach(b=>{const processGroup=['procesos','piscinas','retail','nsc','ncc','congelado','almendra','grandesind'].includes(id)&&b.dataset.view==='procesos';const sameView=b.dataset.view===id||processGroup;const sameKind=!b.dataset.kind||!activeKind||b.dataset.kind===activeKind;b.classList.toggle('active',sameView&&sameKind)});document.body.classList.remove('menu-open');scrollTo(0,0);renderAll()}

// Asistente de Calidad e Inocuidad basado en datos sincronizados
function qualityAiSnapshot(){
 const recs=Array.isArray(records)?records:[], lifeRows=[...allLifeRows('materia'),...allLifeRows('terminado')], reqs=Array.isArray(requirements)?requirements:[];
 const receipts=recs.filter(r=>r.type==='recepcion'), dispatches=recs.filter(r=>r.type==='despacho');
 const blocked=recs.filter(r=>/bloque|rechaz/i.test(String(r.estado||r.status||'')));
 const pending=recs.filter(r=>/borrador|pendiente|revision|revisión/i.test(String(r.estado||r.status||'')));
 const lifeAlerts=lifeRows.filter(r=>!r.cerrado&&(r.alert||['expired','soon','today','orange'].includes(r.status))).slice(0,12).map(r=>({product:r.product||r.producto||'',lot:r.loteInterno||r.loteExterno||r.lote||'',days:r.days,status:r.status,client:r.client||r.cliente||'',provider:r.provider||r.proveedor||''}));
 const aqlRejected=(Array.isArray(aqlInspections)?aqlInspections:[]).filter(x=>x.overall==='RECHAZAR').slice(-10).reverse().map(x=>({product:x.product||'',batch:x.batch||'',lot:x.lot||'',date:x.dateLabel||'',level:x.level||'',type:x.type||''}));
 const ovs=[];
 return {
   records:recs.length,receipts:receipts.length,dispatches:dispatches.length,life:lifeRows.length,requirements:reqs.length,aql:(aqlInspections||[]).length,ov:ovCache.length,
   blocked:blocked.length,pending:pending.length,lifeAlertCount:lifeAlerts.length,aqlRejectedCount:aqlRejected.length,
   blockedItems:blocked.slice(-10).reverse().map(r=>({type:r.type||'',product:r.producto||r.product||'',lot:r.lote||'',status:r.estado||r.status||''})),
   pendingItems:pending.slice(-10).reverse().map(r=>({type:r.type||'',product:r.producto||r.product||'',lot:r.lote||'',status:r.estado||r.status||''})),
   lifeAlerts,aqlRejected,ovs,online:navigator.onLine,
   pendingSync:(qualityEvidence||[]).filter(e=>!isRemoteMeta(e)&&!e.dataUrl).length
 };
}
function renderQualityAi(result){
 const out=$('#qualityAiResponse'); if(!out)return;
 const body=result.html!=null?`<div class="ai-answer">${result.html}</div>`:'<pre>'+esc(result.body||'')+'</pre>';
 out.innerHTML=(result.notice?`<p class="ai-notice">${esc(result.notice)}</p>`:'')+'<strong>'+esc(result.title)+'</strong>'+body+
   (result.sources?.length?'<div class="ai-source-list">'+result.sources.map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener"><b>'+esc(s.name)+'</b><small>'+esc(s.authority)+' · '+esc(s.jurisdiction)+'</small></a>').join('')+'</div>':'')+
   '<small class="ai-caveat">'+esc(result.caveat||'')+'</small>';
 out.classList.add('visible');
}
const qualityAiHistory=[];
function initQualityAi(){
 const ask=$('#qualityAiAsk'), input=$('#qualityAiQuestion'); if(!ask||!input)return;
 let out=$('#qualityAiResponse'); if(!out){out=document.createElement('div');out.id='qualityAiResponse';out.className='ai-response';input.insertAdjacentElement('afterend',out);}
 let busy=false;
 const run=async()=>{
  const question=String(input.value||'').trim();
  if(!question){renderQualityAi({title:'Escribe una consulta',body:'Ejemplo: ¿Cuántos gramos tiene una libra? o ¿Qué exige BRCGS sobre cuerpos extraños?',caveat:''});input.focus();return}
  if(busy)return;busy=true;ask.disabled=true;
  const snapshot=qualityAiSnapshot(),local=buildExpertAnswer(question,snapshot),cfgAi=window.ACSA_AI||{};
  const fallback=notice=>renderQualityAi({...local,notice});
  try{
   if(cfgAi.enabled===false)return fallback('IA desactivada en config.js: respuesta del motor de reglas local.');
   if(!navigator.onLine)return fallback('Sin conexión: respuesta del motor de reglas local (la IA requiere Internet).');
   if(!firebaseApp||!currentUser||!currentRole)return fallback('Inicia sesión con una cuenta autorizada para usar la IA.');
   renderQualityAi({title:'Consultando al asistente…',body:'Analizando los datos sincronizados y tu consulta.',caveat:''});
   const {text,model}=await askDeepSeek(question,qualityAiHistory);
   qualityAiHistory.push({role:'user',text:question},{role:'model',text});
   if(qualityAiHistory.length>12)qualityAiHistory.splice(0,qualityAiHistory.length-12);
   renderQualityAi({title:'Respuesta del asistente',html:renderMarkdownSafe(text,esc),sources:local.type==='regulatory'?local.sources:[],caveat:`Respuesta generada con IA (${model}). Orientativa: verifique la norma en su texto oficial vigente. La IA no aprueba lotes ni modifica registros.`});
  }catch(error){console.error('Asistente IA',error);if(error?.friendly){renderQualityAi({title:'El asistente no pudo responder',body:error.friendly,caveat:''});return}const detail=aiErrorDetail(error);fallback(`${aiErrorMessage(error)} Se muestra la respuesta del motor de reglas local.${detail?` Detalle técnico: ${detail}`:''}`)}
  finally{busy=false;ask.disabled=false}
 };
 ask.onclick=run;
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();run()}});
 $$('.ai-prompt').forEach(b=>b.onclick=()=>{input.value=b.textContent.trim();run();});
 $$('[data-ai-question]').forEach(b=>b.onclick=()=>{input.value=b.dataset.aiQuestion||b.textContent.trim();run();});
  $('#qualityAiClear')?.addEventListener('click',()=>{qualityAiHistory.length=0;input.value='';out.classList.remove('visible');out.innerHTML='';input.focus()});
}
initQualityAi();

$$('[data-view]').forEach(b=>b.onclick=()=>{if(b.dataset.kind){if(b.dataset.view==='recepcion')setReceptionKind(b.dataset.kind);else setDispatchKind(b.dataset.kind)}else if(b.dataset.view==='despacho')openDispatchSelector();else if(b.dataset.view==='recepcion')openReceptionSelector();go(b.dataset.view)});
$$('[data-go]').forEach(b=>b.onclick=()=>{if(b.dataset.go==='despacho')openDispatchSelector();go(b.dataset.go)});
$('#menuBtn').onclick=()=>document.body.classList.toggle('menu-open');$('#menuOverlay').onclick=()=>document.body.classList.remove('menu-open');
function setReceptionKind(k){
 if(k==='materiales'){setReceptionSection('materiales');return}
 if(k==='fruta'||k==='materia'){setReceptionSection('materia');return}
 setReceptionRecordKind(k);
}
let receptionRecordKind='';
function openReceptionSelector(){
 receptionRecordKind='';
 // AUD-C01: volver al selector inicia un registro nuevo; no arrastrar el id del anterior.
 for(const sel of ['#recepcionForm','#rg001Form','#rg063Form'])clearRecordId($(sel));
 $('#receptionSelector')?.classList.remove('hidden');
 $('#receptionFlow')?.classList.add('hidden');
 $('#receptionMaterialForm')?.classList.add('hidden');
 $('#receptionRecordSelector')?.classList.add('hidden');
 $('#rg001Panel')?.classList.add('hidden');$('#rg063Panel')?.classList.add('hidden');$('#nscPanel')?.classList.add('hidden');
 $('#rgAnalyticsPanel')?.classList.add('hidden');$('#rg063AnalyticsPanel')?.classList.add('hidden');
}
// Dashboard RG-CL-001: pantalla propia dentro de Recepciones; no reemplaza ni tapa los formularios.
function openReceptionDashboard(kind='rg-cl-001'){
 $('#receptionSelector')?.classList.add('hidden');
 $('#receptionFlow')?.classList.add('hidden');
 const almond=kind==='rg-cl-063';
 $('#rgAnalyticsPanel')?.classList.toggle('hidden',almond);$('#rg063AnalyticsPanel')?.classList.toggle('hidden',!almond);
 if(almond){try{refreshAlmondDashboard()}catch(error){console.error('Dashboard RG-CL-063',error)}return}
 try{void refreshReceptionAnalytics()}catch(error){console.error('Dashboard RG-CL-001',error)}
}
function setReceptionSection(section){
 if(section==='dashboard'){openReceptionDashboard();return}
 if(section==='dashboard-almendra'){openReceptionDashboard('rg-cl-063');return}
 $('#rgAnalyticsPanel')?.classList.add('hidden');$('#rg063AnalyticsPanel')?.classList.add('hidden');
 $('#receptionSelector')?.classList.add('hidden');
 $('#receptionFlow')?.classList.remove('hidden');
 $('#receptionMaterialForm')?.classList.toggle('hidden',section!=='materiales');
 $('#receptionRecordSelector')?.classList.toggle('hidden',section!=='materia');
 $('#rg001Panel')?.classList.add('hidden');$('#rg063Panel')?.classList.add('hidden');$('#nscPanel')?.classList.add('hidden');
 $('#recepTitle').textContent=section==='materia'?'Recepción de Materia Prima':'Recepción de Materiales e Insumos';
 if(section==='materiales'){$('#recepcionForm').elements.kind.value='materiales';}
 receptionRecordKind='';
}
function setReceptionRecordKind(kind){
 const normalized=['rg-cl-001',NSC_KIND].includes(kind)?kind:'rg-cl-063';
 receptionRecordKind=normalized;
 $('#rgAnalyticsPanel')?.classList.add('hidden');$('#rg063AnalyticsPanel')?.classList.add('hidden');
 $('#receptionSelector')?.classList.add('hidden');
 $('#receptionFlow')?.classList.remove('hidden');
 $('#receptionMaterialForm')?.classList.add('hidden');
 $('#receptionRecordSelector')?.classList.add('hidden');
 $('#rg001Panel')?.classList.toggle('hidden',normalized!=='rg-cl-001');
 $('#rg063Panel')?.classList.toggle('hidden',normalized!=='rg-cl-063');
 $('#nscPanel')?.classList.toggle('hidden',normalized!==NSC_KIND);
 $('#recepTitle').textContent=normalized==='rg-cl-001'?'RG-CL-001 · Nuez con Cáscara Seca':normalized===NSC_KIND?'RG-CL-048 · Nuez sin Cáscara Mecánica':'RG-CL-063 · Almendra sin Cáscara';
}
$('#changeReceptionSection')?.addEventListener('click',openReceptionSelector);
$('#rgAnalyticsBack')?.addEventListener('click',openReceptionSelector);
$$('[data-reception-section]').forEach(button=>button.addEventListener('click',()=>setReceptionSection(button.dataset.receptionSection)));
$$('[data-reception-record-kind]').forEach(button=>button.addEventListener('click',()=>setReceptionRecordKind(button.dataset.receptionRecordKind)));
$('#rg001Panel').innerHTML=renderRg001Form();
$('#rg063Panel').innerHTML=renderRg063Form();
$('#nscPanel').innerHTML=renderNscForm();
$('#nscFile').addEventListener('change',e=>{const f=e.target.files?.[0];e.target.value='';if(f)void importNscFile(f)});
$('#rg001Form').addEventListener('input',()=>updateRg001Results($('#rg001Form')));
$('#rg001Form').addEventListener('change',()=>updateRg001Results($('#rg001Form')));
$('#rg063Form').addEventListener('input',()=>{
 $('#rg063Form [data-rg063-total]').textContent=`${calculateRg063Total(formPlain($('#rg063Form'))).toFixed(1).replace('.',',')}%`;
});
$('#rg063Form').addEventListener('change',()=>{
 $('#rg063Form [data-rg063-total]').textContent=`${calculateRg063Total(formPlain($('#rg063Form'))).toFixed(1).replace('.',',')}%`;
});
function activeReceptionForm(){
 return receptionRecordKind==='rg-cl-001'?$('#rg001Form'):receptionRecordKind==='rg-cl-063'?$('#rg063Form'):receptionRecordKind===NSC_KIND?$('#nscForm'):$('#recepcionForm');
}
function stripExportOvFields(data={}){if(data?.kind==='exportacion'){delete data.ovNumero;delete data.ovFecha;}return data}
function openDispatchSelector(){dispatchKind=null;clearRecordId($('#despachoForm'));$('#dispatchSelector')?.classList.remove('hidden');$('#dispatchFlow')?.classList.add('hidden')}
// 16-11-2026 · Despachos: lista ordenada por tipo (nacional / exportación), vista «Ver» y carga desde Pakit (archivo .json).
let dispatchListMonth='',dispatchListQuery='',dispatchListLimit=50;
function showDispatchTab(tab){const flow=$('#dispatchFlow');if(!flow)return;flow.dataset.tab=tab;flow.querySelectorAll('[data-dispatch-tab]').forEach(b=>{const on=b.dataset.dispatchTab===tab;b.classList.toggle('active',on);b.setAttribute('aria-selected',on?'true':'false')})}
function dispatchKg(r){return (r.items||[]).reduce((s,i)=>s+(Number(i.cantidad)||0),0)}
function fmtDateCl(d){const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${m[3]}-${m[2]}-${m[1]}`:(d||'—')}
// Tablero visual de despachos: KPIs con progreso, kilos por día, clientes principales y estado.
function dispatchDashboard(rows,kind){
 const kgOf=r=>dispatchKg(r),kg=rows.reduce((s,r)=>s+kgOf(r),0),n=rows.length;
 const withPh=rows.filter(r=>(r.evidencias||[]).length).length,pend=rows.filter(r=>(r.estado||'Pendiente')==='Pendiente').length;
 const clients=new Map();rows.forEach(r=>{const c=String(r.cliente||'Sin cliente').trim();const o=clients.get(c)||{kg:0,n:0};o.kg+=kgOf(r);o.n++;clients.set(c,o)});
 const top=[...clients.entries()].sort((a,b)=>b[1].kg-a[1].kg).slice(0,6),topMax=Math.max(1,...top.map(t=>t[1].kg));
 const byDay=new Map();rows.forEach(r=>{const d=String(r.fecha||'').slice(0,10);if(d){const o=byDay.get(d)||{kg:0,n:0};o.kg+=kgOf(r);o.n++;byDay.set(d,o)}});
 const days=[...byDay.entries()].sort((a,b)=>a[0].localeCompare(b[0])).slice(-31),dMax=Math.max(1,...days.map(d=>d[1].kg));
 const fmtKg=v=>v>=1000?(v/1000).toLocaleString('es-CL',{maximumFractionDigits:1})+' t':Math.round(v).toLocaleString('es-CL')+' kg';
 const pct=n?Math.round(withPh/n*100):0,ring=(p,c)=>{const r=17,L=2*Math.PI*r;return `<svg viewBox="0 0 40 40" class="dd-ring"><circle cx="20" cy="20" r="${r}" fill="none" stroke="#eceef1" stroke-width="5"/><circle cx="20" cy="20" r="${r}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(p/100*L).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 20 20)"/></svg>`};
 const st={Pendiente:0,Aprobado:0,Observado:0,Despachado:0,Otro:0};rows.forEach(r=>{const e=r.estado||'Pendiente';st[e in st?e:'Otro']++});
 const stCol={Pendiente:'#c9a227',Aprobado:'#2f7d4f',Observado:'#b51d2a',Despachado:'#1b1d21',Otro:'#9aa0a8'};
 let acc=0;const R=42,C=2*Math.PI*R;const donut=Object.entries(st).filter(([,v])=>v).map(([k,v])=>{const len=v/Math.max(1,n)*C,seg=`<circle cx="60" cy="60" r="${R}" fill="none" stroke="${stCol[k]}" stroke-width="16" stroke-dasharray="${len.toFixed(2)} ${(C-len).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 60 60)"/>`;acc+=len;return seg}).join('');
 const W=Math.max(days.length*22,220),cols=days.map(([d,o],i)=>{const h=Math.max(2,o.kg/dMax*110);return `<g><rect x="${i*22+4}" y="${120-h}" width="14" height="${h}" rx="3" fill="${o.kg===dMax?'#b51d2a':'#1b1d21'}"><title>${fmtDateCl(d)} · ${fmtKg(o.kg)} · ${o.n} despacho(s)</title></rect></g>`}).join('');
 return `<div class="dd-kpis">
  <div class="dd-k dd-hl"><small>Despachos</small><b>${n.toLocaleString('es-CL')}</b><span>${kind==='exportacion'?'Exportación':'Nacionales'}</span></div>
  <div class="dd-k"><small>Kilos despachados</small><b>${fmtKg(kg)}</b><span>${n?fmtKg(kg/n)+' promedio':'—'}</span></div>
  <div class="dd-k"><small>Clientes</small><b>${clients.size}</b><span>${top[0]?esc(top[0][0]).slice(0,26)+' lidera':'—'}</span></div>
  <div class="dd-k dd-r">${ring(pct,pct>=80?'#2f7d4f':pct>=40?'#c9a227':'#b51d2a')}<div><small>Con fotografías</small><b>${pct}%</b><span>${withPh} de ${n}</span></div></div>
  <div class="dd-k dd-r">${ring(n?Math.round((n-pend)/n*100):0,'#1b1d21')}<div><small>Control realizado</small><b>${n-pend}</b><span>${pend} pendiente(s)</span></div></div>
 </div>
 ${n?`<div class="dd-grid">
  <section class="dd-c dd-days"><h3>Kilos por día <em>${days.length<byDay.size?'últimos 31 días con despacho':''}</em></h3><div class="dd-scroll"><svg viewBox="0 0 ${W} 122" preserveAspectRatio="none" style="width:100%;height:150px;display:block" class="dd-cols">${cols}</svg><div class="dd-xl" style="grid-template-columns:repeat(${days.length},1fr)">${days.map(([d],i)=>`<span>${days.length<=16||i%3===0?d.slice(8,10)+'/'+d.slice(5,7):''}</span>`).join('')}</div></div></section>
  <section class="dd-c"><h3>Clientes principales</h3><div class="dd-bars">${top.map(([c,o])=>`<div class="dd-bar" title="${esc(c)}"><span>${esc(c)}</span><i><b style="width:${(o.kg/topMax*100).toFixed(1)}%"></b></i><em>${fmtKg(o.kg)}</em></div>`).join('')}</div></section>
  <section class="dd-c dd-st"><h3>Estado del control</h3><div class="dd-donut"><svg viewBox="0 0 120 120">${donut}<text x="60" y="58" text-anchor="middle" class="dd-dn">${n}</text><text x="60" y="74" text-anchor="middle" class="dd-dl">despachos</text></svg><ul>${Object.entries(st).filter(([,v])=>v).map(([k,v])=>`<li><i style="background:${stCol[k]}"></i>${k}<b>${v}</b></li>`).join('')}</ul></div></section>
 </div>`:''}`;
}
let quickPhotoTarget='';
async function addDispatchPhotos(id,files){
 const r=records.find(x=>x.id===id);if(!r||!files.length)return;
 if(!canCurrentUserWrite())return alert('Tu perfil es de consulta: no puedes agregar fotos.');
 if(r.estado==='Despachado'||r.estado==='Anulado')return alert('Este despacho ya está cerrado ('+r.estado+'). Las fotos deben agregarse antes de cerrarlo.');
 const box=$('#dispatchImportStatus');const say=t=>{if(box){box.hidden=false;box.className='qs-note';box.textContent=t}};
 const metas=[];let i=0;for(const f of files){i++;say(`Subiendo foto ${i} de ${files.length} · ${r.cliente||'despacho'}…`);const lab='Fotos del despacho · '+fmtDateCl(new Date().toISOString().slice(0,10));metas.push({...await uploadFile(f,`registros/${id}/evidencias/rapida_${Date.now()}_${clean(f.name||'foto.jpg')}`,{rgLocal:true,recordId:id,label:lab,section:'fotosRapidas'}),label:lab,section:'fotosRapidas'})}
 await saveRecord('despacho',{...r,_pending:undefined},null,{evidencias:[...(r.evidencias||[]),...metas],auditReason:'Fotos agregadas al despacho'});
 say(`Listo: ${metas.length} foto(s) agregadas a ${r.cliente||'el despacho'}.`);renderDispatchList();
}
function renderDispatchList(){
 const host=$('#dispatchList');if(!host)return;const kind=dispatchKind||'nacional';
 const seenPk=new Map();for(const r of records){if(r.type==='despacho'&&r.pakitId&&r.eliminado!==true){const p=seenPk.get(String(r.pakitId));const score=x=>((x.evidencias||[]).length?2:0)+(x.estado&&x.estado!=='Pendiente'?4:0);if(!p||score(r)>score(p)||(score(r)===score(p)&&String(r.createdAt||'')<String(p.createdAt||'')))seenPk.set(String(r.pakitId),r)}}
 const all=records.filter(r=>r.type==='despacho'&&(r.kind||'nacional')===kind&&r.eliminado!==true&&(!r.pakitId||seenPk.get(String(r.pakitId))===r));
 const months=[...new Set(all.map(r=>String(r.fecha||'').slice(0,7)).filter(Boolean))].sort().reverse();
 const q=dispatchListQuery.trim().toLowerCase();
 const rows=all.filter(r=>(!dispatchListMonth||String(r.fecha||'').startsWith(dispatchListMonth))&&(!q||`${r.cliente||''} ${r.documento||''} ${r.ovNumero||''} ${(r.items||[]).map(i=>`${i.producto} ${i.lote}`).join(' ')} ${r.pakitNumero||''} ${r.facturaComercial||''}`.toLowerCase().includes(q))).sort((x,y)=>String(y.fecha||'').localeCompare(String(x.fecha||''))||Number(y.pakitNumero||0)-Number(x.pakitNumero||0));
 const kg=rows.reduce((s,r)=>s+dispatchKg(r),0),clients=new Set(rows.map(r=>r.cliente)).size,pend=rows.filter(r=>r.estado==='Pendiente').length;
 const sel=$('#dispatchMonth');if(sel){const cur=dispatchListMonth;sel.innerHTML='<option value="">Todos los meses</option>'+months.map(m=>{const [y,mm]=m.split('-');return `<option value="${m}" ${m===cur?'selected':''}>${['','Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'][Number(mm)]} ${y}</option>`}).join('')}
 const t=$('#dispatchTabCount');if(t)t.textContent=all.length?String(all.length):'';
 $('#dispatchKpis').innerHTML=dispatchDashboard(rows,kind);
 if(!rows.length){host.innerHTML=`<div class="qs-empty"><b>Sin despachos ${kind==='exportacion'?'de exportación':'nacionales'} para este filtro.</b><span>${kind==='nacional'?'Use «Cargar desde Pakit» o «+ Nuevo despacho».':'Use «+ Nuevo despacho».'}</span></div>`;return}
 const shown=rows.slice(0,dispatchListLimit);
 host.innerHTML=`<div class="rh-wrap"><table class="rh-table dl-table"><thead><tr><th>Fecha</th><th>Cliente</th><th>Documento</th><th>Productos</th><th class="num">Kilos</th><th>Origen</th><th class="num">Fotos</th><th>Estado</th><th class="rh-act"></th></tr></thead><tbody>${shown.map(r=>{const items=r.items||[],cls=['Aprobado','Despachado'].includes(r.estado)?'ok':['Observado','Bloqueado','Anulado'].includes(r.estado)?'bad':'';const prods=[...new Set(items.map(i=>i.producto).filter(Boolean))];return `<tr><td class="rh-date">${esc(fmtDateCl(r.fecha))}</td><td class="dl-cli"><b>${esc(r.cliente||'—')}</b>${r.clienteInterno?'<small>Cliente interno</small>':''}</td><td class="dl-doc" data-l="Documento">${esc(r.documento||r.ovNumero||'—')}${r.facturaComercial?`<small>Factura comercial ${esc(r.facturaComercial)}</small>`:r.ovNumero&&r.documento?`<small>OV ${esc(r.ovNumero)}</small>`:''}</td><td class="dl-prod" data-l="Productos">${esc(prods.slice(0,2).join(' · ')||'—')}${prods.length>2?`<small>+${prods.length-2} producto(s)</small>`:`<small>${items.length} ítem(s)</small>`}</td><td class="num dl-kg" data-l="Kilos">${Math.round(dispatchKg(r)).toLocaleString('es-CL')}</td><td class="dl-org" data-l="Origen">${r.origen==='Pakit'?`Pakit <small>#${esc(r.pakitNumero)}</small>`:'App'}</td><td class="num dl-ph" data-l="Fotos">${(r.evidencias||[]).length||'—'}</td><td class="dl-st"><span class="retail-badge ${cls}">${esc(r.estado||'Pendiente')}</span></td><td class="rh-act"><button type="button" class="primary" data-dview="${esc(r.id)}">Ver</button>${canCurrentUserWrite()&&!['Despachado','Anulado'].includes(r.estado)?`<button type="button" class="ghost dd-cam" data-dphoto="${esc(r.id)}" title="Agregar fotos (cámara del teléfono)" aria-label="Agregar fotos">📷</button>`:''}<button type="button" class="ghost dl-pdf" data-dpdf="${esc(r.id)}" title="Descargar informe RG-CL-004">PDF</button><button type="button" class="ghost" data-dedit="${esc(r.id)}">Editar</button></td></tr>`}).join('')}</tbody></table></div>${rows.length>shown.length?`<div class="dl-more"><button type="button" class="secondary" id="dispatchMore">Mostrar más (${rows.length-shown.length} restantes)</button></div>`:''}`;
 host.querySelectorAll('[data-dview]').forEach(b=>b.onclick=()=>openDispatchView(b.dataset.dview));
 host.querySelectorAll('[data-dpdf]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await exportDispatchInforme(records.find(x=>x.id===b.dataset.dpdf))}catch(err){alert('No se pudo generar el informe: '+err.message)}finally{b.disabled=false}});
 host.querySelectorAll('[data-dphoto]').forEach(b=>b.onclick=()=>{quickPhotoTarget=b.dataset.dphoto;$('#dispatchQuickPhoto')?.click()});
 host.querySelectorAll('[data-dedit]').forEach(b=>b.onclick=()=>{showDispatchTab('form');editOperationalRecord(b.dataset.dedit)});
 $('#dispatchMore')?.addEventListener('click',()=>{dispatchListLimit+=100;renderDispatchList()});
}
// Informe RG-CL-004 «Recepción y despacho» (formato oficial): datos, textos y evidencia numerada de transporte y carga.
async function exportDispatchInforme(r){
 if(!r)return;const jsPDF=window.jspdf?.jsPDF;if(!jsPDF)return alert('No se pudo cargar la herramienta PDF. Abra la app con conexión e intente de nuevo.');
 const doc=new jsPDF({unit:'mm',format:'a4'}),M=12,W=186;let y=0;
 const items=r.items||[],uniq=a=>[...new Set(a.filter(Boolean).map(x=>String(x).trim()).filter(Boolean))];
 const kg=dispatchKg(r),withRes=items.filter(i=>i.resultado==='Conforme'||i.resultado==='No conforme');
 const okKg=withRes.length?items.filter(i=>i.resultado==='Conforme').reduce((s,i)=>s+(Number(i.cantidad)||0),0):kg;
 const nf=v=>Math.round(Number(v)||0).toLocaleString('es-CL'),fd=v=>v?fmtDateCl(String(v).slice(0,10)):'';
 const logo=await imageData('assets/acsa-logo.png').catch(()=>null);
 const header=()=>{doc.setDrawColor(60);doc.setLineWidth(.3);doc.rect(M,8,W,20);doc.line(M+48,8,M+48,28);doc.line(M+142,8,M+142,28);
  if(logo){try{doc.addImage(logo,'PNG',M+6,11,36,14)}catch{}}
  doc.setFont('helvetica','bold');doc.setFontSize(13);doc.setTextColor(20);doc.text('RECEPCIÓN Y DESPACHO',M+95,19.5,{align:'center'});
  doc.setFontSize(7.5);[['CÓDIGO: RG-CL-004',13.5],['VERSIÓN: 02',19.5],['FECHA: 27-07-2026',25.5]].forEach(([t,yy],i)=>{doc.text(t,M+145,yy);if(i<2)doc.line(M+142,8+(i+1)*6.67,M+W,8+(i+1)*6.67)});y=33};
 const need=h=>{if(y+h>287){doc.addPage();header()}};
 const fieldsRows=[['CLIENTE',r.cliente],['PRODUCTO',uniq(items.map(i=>i.producto)).join(' · ')||r.productoVariedad],['LOTE',uniq(items.map(i=>i.lote)).join(', ')||r.lote],['FECHA DESPACHO',fd(r.fechaFinal||r.fecha)],['MARCA',r.marca],['CANTIDAD TOTAL',kg?nf(kg)+' kg':''],['CANTIDAD APROBADA',kg?nf(okKg)+' kg':''],['CANTIDAD DEFECTUOSA',kg?(kg-okKg?nf(kg-okKg)+' kg':'0'):''],['FECHA DE ELABORACIÓN',fd(r.fechaProceso||items.find(i=>i.elaboracion)?.elaboracion)],['FECHA VENCIMIENTO',fd(r.fechaVencimiento||items.find(i=>i.vencimiento)?.vencimiento)],['DUN',r.dun||r.dunEan||'No Aplica'],['EAN',r.ean||r.dunEan||'No Aplica'],['SELLO DE CAMIÓN',r.selloFinal||r.sello],['N° FACTURA',r.facturaComercial||r.documentoFinal||r.documento]];
 header();doc.setFontSize(8);
 for(const [k,v] of fieldsRows){const lines=doc.splitTextToSize(String(v||'—'),W-62),h=Math.max(6,lines.length*3.6+2.4);need(h);doc.rect(M,y,60,h);doc.rect(M+60,y,W-60,h);doc.setFont('helvetica','bold');doc.text(k+':',M+2,y+4.2);doc.setFont('helvetica','normal');doc.text(lines,M+62,y+4.2);y+=h}
 const block=(title,text)=>{y+=4;const lines=doc.splitTextToSize(String(text||'—'),W-4),h=lines.length*3.6+4;need(7+h);doc.setFillColor(235);doc.rect(M,y,W,6,'FD');doc.setFont('helvetica','bold');doc.text(title,M+2,y+4.2);y+=6;doc.rect(M,y,W,h);doc.setFont('helvetica','normal');doc.text(lines,M+2,y+4);y+=h+2};
 const evs=(r.evidencias||[]).filter(e=>String(e.status||'').toLowerCase()!=='retirada'&&/^image\//.test(e.type||'image/'));
 const isCarga=e=>/carga|peso|estiba|etiqueta|producto|pallet/i.test(`${e.section||''} ${e.label||''}`)&&!/condicion|transporte/i.test(`${e.section||''} ${e.label||''}`);
 const transp=evs.filter(e=>!isCarga(e)),carga=evs.filter(isCarga);
 let n=0;const photos=async(list,label)=>{const bw=(W-6)/2,bh=58;for(let i=0;i<list.length;i+=2){need(bh+8);for(let c=0;c<2&&i+c<list.length;c++){n++;const x=M+c*(bw+6);doc.setFont('helvetica','bold');doc.setFontSize(7.5);doc.text(`${label} ${String(n).padStart(2,'0')}`,x,y+3.5);doc.setDrawColor(200);doc.rect(x,y+5,bw,bh);
   try{const data=await evidenceImageData(list[i+c]);const img=await new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src=data});const s=Math.min((bw-2)/im_w(img),(bh-2)/im_h(img));const iw=im_w(img)*s,ih=im_h(img)*s;doc.addImage(data,/^data:image\/png/.test(data)?'PNG':'JPEG',x+(bw-iw)/2,y+5+(bh-ih)/2,iw,ih)}catch{doc.setFont('helvetica','normal');doc.text('Imagen no disponible',x+bw/2,y+5+bh/2,{align:'center'})}}
  y+=bh+9}doc.setDrawColor(60);doc.setFontSize(8)};
 const im_w=i=>i.naturalWidth||i.width||1,im_h=i=>i.naturalHeight||i.height||1;
 block('OTROS (Factura, guía, condiciones de higiene, otros)',r.otros||r.observaciones);
 block('CONDICIONES DE TRANSPORTE (Fotografías del camión, carro, patentes, cargas, seteo de t° si aplica)',r.condiciones);
 await photos(transp,'EVIDENCIA TRANSPORTE');
 block('CARGA APROBADA (Pallet, cajas, etiquetas envase 1º y 2º)',[r.cargaAprobada,r.cargaObservada].filter(Boolean).join('\n'));
 await photos(carga,'EVIDENCIA CARGA');
 if(!evs.length){need(8);doc.setFont('helvetica','italic');doc.text('Este despacho aún no tiene fotografías registradas.',M,y+5);y+=8}
 const pages=doc.getNumberOfPages();for(let p=1;p<=pages;p++){doc.setPage(p);doc.setFontSize(7);doc.setTextColor(120);doc.text(`Página ${p} de ${pages}`,M+W,292,{align:'right'})}
 doc.save(`RG-CL-004_INFORME_RECEPCION_Y_DESPACHOS_${clean(r.cliente||'despacho').toUpperCase()}_${String(r.fecha||'').slice(0,10)}.pdf`);
}
function openDispatchView(id){
 const r=records.find(x=>x.id===id);if(!r)return;let dlg=$('#dispatchViewDialog');
 if(!dlg){dlg=document.createElement('dialog');dlg.id='dispatchViewDialog';dlg.className='retail-view-dialog';document.body.appendChild(dlg);dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()})}
 const items=r.items||[],field=(l,v)=>`<div><small>${esc(l)}</small><b>${esc(v||'—')}</b></div>`,cls=['Aprobado','Despachado'].includes(r.estado)?'ok':['Observado','Bloqueado','Anulado'].includes(r.estado)?'bad':'';
 const ev=(r.evidencias||[]).length;const evs=(r.evidencias||[]).filter(e=>String(e.status||'').toLowerCase()!=='retirada'&&/^image\//.test(e.type||'image/'));const evGroups=[...new Set(evs.map(e=>e.label||e.section||'Fotografías'))];
 dlg.innerHTML=`<div class="rv-head"><div><p class="eyebrow">${r.kind==='exportacion'?'DESPACHO DE EXPORTACIÓN':'DESPACHO NACIONAL'}${r.origen==='Pakit'?' · PAKIT #'+esc(r.pakitNumero):''}</p><h2>${esc(r.cliente||'Despacho')}</h2><p>${esc(r.documento||r.ovNumero||'—')} · ${esc(fmtDateCl(r.fecha))}</p></div><div class="rv-actions"><span class="retail-badge ${cls}">${esc(r.estado||'Pendiente')}</span>${canCurrentUserWrite()&&!['Despachado','Anulado'].includes(r.estado)?'<button type="button" class="secondary" data-dv="photo">📷 Agregar fotos</button>':''}<button type="button" class="primary" data-dv="pdf">⬇ Informe PDF</button><button type="button" class="secondary" data-dv="edit">Editar / controlar</button><button type="button" class="ghost" data-dv="close">Cerrar</button></div></div>
 <div class="rv-body"><div class="rv-fields">${field('Fecha despacho',fmtDateCl(r.fecha))}${field('Cliente',r.cliente)}${field('RUT cliente',r.rutCliente)}${field('Documento',r.documento)}${field(r.kind==='exportacion'?'Contenedor / sello':'N° OV',r.kind==='exportacion'?(r.contenedor||r.sello):r.ovNumero)}${r.kind==='exportacion'?field('Factura comercial',r.facturaComercial):''}${field('Patente',r.patente)}${field('Revisado por',r.revisadoPor)}${field('Origen',r.origen==='Pakit'?`Pakit despacho #${r.pakitNumero} · proceso ${r.pakitProceso}`:'Registrado en la app')}</div>
 <div class="rv-kpis"><div><b>${items.length}</b><small>Ítems</small></div><div><b>${Math.round(dispatchKg(r)).toLocaleString('es-CL')}</b><small>Kilos</small></div><div><b>${items.reduce((s,i)=>s+(Number(i.bultos)||0),0).toLocaleString('es-CL')||'—'}</b><small>Bultos</small></div><div><b>${items.filter(i=>i.resultado==='Conforme').length}/${items.length}</b><small>Ítems conformes</small></div><div><b>${ev}</b><small>Fotografías</small></div><div><b>${esc(r.estado||'Pendiente')}</b><small>Estado</small></div></div>
 <h3>Productos despachados</h3><div class="rv-table-wrap"><table class="rv-table"><thead><tr><th>Producto</th><th>Variedad</th><th>Lote(s)</th><th class="num">Kilos</th><th class="num">Bultos</th><th>Envase</th><th>Proveedor</th><th>Resultado</th></tr></thead><tbody>${items.map(i=>`<tr><td><b>${esc(i.producto||'—')}</b></td><td>${esc(i.variedad||'—')}</td><td style="white-space:normal;max-width:240px">${esc(i.lote||'—')}</td><td class="num">${Math.round(Number(i.cantidad)||0).toLocaleString('es-CL')}</td><td class="num">${esc(i.bultos||'—')}</td><td>${esc(i.envase||'—')}</td><td style="white-space:normal;max-width:200px">${esc(i.proveedor||'—')}</td><td><span class="retail-badge ${i.resultado==='Conforme'?'ok':i.resultado==='No conforme'?'bad':''}">${esc(i.resultado||'Pendiente')}</span></td></tr>`).join('')||'<tr><td colspan="8">Sin ítems</td></tr>'}</tbody></table></div>
 ${r.condiciones||r.otros||r.observaciones?`<h3>Observaciones</h3><p class="rv-obs">${esc([r.condiciones,r.otros,r.observaciones].filter(Boolean).join('\n'))}</p>`:''}${evs.length?`<h3>Evidencia fotográfica</h3>${evGroups.map(g=>{const list=evs.filter(e=>(e.label||e.section||'Fotografías')===g);return `<section class="rv-photos"><h4>${esc(g)} <span>${list.length}</span></h4><div class="rv-grid">${list.map(e=>`<button type="button" class="rv-thumb" data-dev="${esc(e.localPhotoId||e.storagePath||e.name)}" title="${esc(e.name||g)}"><span class="rv-loading">Cargando…</span></button>`).join('')}</div></section>`}).join('')}`:'<p class="rv-empty">Este despacho no tiene fotografías.</p>'}</div>`;
 dlg.querySelector('[data-dv="close"]').onclick=()=>dlg.close();
 dlg.querySelector('[data-dv="pdf"]').onclick=async e=>{const bt=e.currentTarget;bt.disabled=true;bt.textContent='Generando…';try{await exportDispatchInforme(r)}catch(err){alert('No se pudo generar el informe: '+err.message)}finally{bt.disabled=false;bt.textContent='⬇ Informe PDF'}};
 dlg.querySelector('[data-dv="photo"]')?.addEventListener('click',()=>{quickPhotoTarget=r.id;dlg.close();$('#dispatchQuickPhoto')?.click()});
 dlg.querySelector('[data-dv="edit"]').onclick=()=>{dlg.close();showDispatchTab('form');editOperationalRecord(r.id)};
 dlg.showModal();
 const thumbs=[...dlg.querySelectorAll('.rv-thumb[data-dev]')];let k=0;const work=async()=>{while(k<thumbs.length&&dlg.open){const btn=thumbs[k++],meta=evs.find(e=>(e.localPhotoId||e.storagePath||e.name)===btn.dataset.dev);let blob=null;try{const local=await rgPhotoGet(meta?.localPhotoId);blob=local?.blob||await remoteBlobFromMeta(meta)}catch(e){console.warn('Foto despacho',e)}if(!blob){btn.innerHTML='<span class="rv-loading">No disponible</span>';continue}const url=URL.createObjectURL(blob);btn.innerHTML=`<img src="${url}" alt="">`;btn.onclick=()=>{const z=document.createElement('div');z.className='rv-zoom';z.innerHTML=`<img src="${url}" alt="">`;z.onclick=()=>z.remove();dlg.appendChild(z)}}};work();work();work();
}
function pakitDispatchToRecord(d){
 const groups=new Map();
 for(const it of d.items||[]){const key=[it.prod,it.var,it.env].join('|');const g=groups.get(key)||{producto:it.prod||'',variedad:it.var||'',envase:it.env||'',cantidad:0,bultos:0,lotes:new Set(),prov:new Set()};g.cantidad+=Number(it.kg)||0;g.bultos+=Number(it.bultos)||0;(it.lotes||[]).forEach(l=>g.lotes.add(String(l)));if((it.nLotes||0)>(it.lotes||[]).length)g.extra=(g.extra||0)+(it.nLotes-(it.lotes||[]).length);(it.prov||[]).forEach(p=>g.prov.add(p));groups.set(key,g)}
 const items=[...groups.values()].map(g=>{const l=[...g.lotes].sort((a,b)=>Number(a)-Number(b));let lote=l.join(' · ');if(lote.length>150||g.extra){const keep=[];for(const x of l){if((keep.join(' · ')+' · '+x).length>120)break;keep.push(x)}lote=keep.join(' · ')+` (+${l.length-keep.length+(g.extra||0)} lotes)`}return {producto:g.producto,variedad:g.variedad,envase:g.envase,cantidad:Math.round(g.cantidad*100)/100,bultos:g.bultos,lote:lote||'—',proveedor:[...g.prov].join(', ').slice(0,250),resultado:'Pendiente',control:d.fecha,elaboracion:'',vencimiento:'',dun:'',peso:'',aql:''}});
 return {kind:/^\s*gu[ií]a/i.test(String(d.doc||''))?'exportacion':'nacional',revisarDocumento:/gu[ií]a\s*(1111|x{3,})/i.test(String(d.doc||''))||undefined,fecha:d.fecha,cliente:String(d.cliente||'').trim(),rutCliente:d.rut||'',clienteInterno:!!d.interno,documento:String(d.doc||'').trim(),estado:'Pendiente',origen:'Pakit',pakitId:String(d.id),pakitNumero:String(d.num),pakitProceso:String(d.procId||''),items,observaciones:`Cargado desde Pakit (despacho #${d.num}, proceso ${d.procId}). Pendiente de control de calidad.`};
}
// Fotos de despachos desde el chat de WhatsApp exportado (.zip «Incluir archivos»): agrupa por ráfaga, propone el despacho y adjunta tras confirmar.
const WA_IMG=/\.(jpe?g|png|webp|heic)$/i;
function waParseChat(text){
 const lines=text.split(/\r?\n/),rx=/^‎?\[?(\d{1,2})[\/.](\d{1,2})[\/.](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp]\.?\s?[Mm]\.?)?\]?\s*(?:-\s*)?([^:]+):\s?(.*)$/;
 const raw=[];for(const l of lines){const m=l.match(rx);if(m)raw.push(m);else if(raw.length)raw[raw.length-1][9]+=' '+l}
 const ca=raw.filter(m=>+m[1]>12).length,cb=raw.filter(m=>+m[2]>12).length,mdDef=cb>ca;
 return raw.map(m=>{let [a,b,y]=[+m[1],+m[2],+m[3]];if(y<100)y+=2000;const md=a>12?false:b>12?true:mdDef,day=md?b:a,mon=md?a:b;let h=+m[4];const ap=(m[7]||'').toLowerCase();if(ap.startsWith('p')&&h<12)h+=12;if(ap.startsWith('a')&&h===12)h=0;
  const body=m[9]||'',files=(body.match(/[\w\-. ]+\.(?:jpe?g|png|webp|heic)/gi)||[]).map(s=>s.trim().replace(/^.*?(?=(IMG|PHOTO|\d{8}|[\w-]+\.))/,''));
  return {t:new Date(y,mon-1,day,h,+m[5],+(m[6]||0)),fecha:`${y}-${String(mon).padStart(2,'0')}-${String(day).padStart(2,'0')}`,files,text:body.replace(/<[^>]*>|\(archivo adjunto\)|[\w\-. ]+\.(?:jpe?g|png|webp|heic)/gi,' ').replace(/\s+/g,' ').trim()}});
}
function waScore(r,txt){let s=0;const t=' '+txt.toLowerCase()+' ';for(const w of String(r.cliente||'').toLowerCase().split(/[^a-záéíóúñ0-9]+/))if(w.length>=4&&!/^(spa|ltda|limitada|sociedad|comercial|alimentos|chile)$/.test(w)&&t.includes(w))s+=3;{const ws=String(r.cliente||'').toUpperCase().split(/[^A-ZÁÉÍÓÚÑ0-9]+/).filter(w=>w&&!/^(SPA|S|A|SA|SAE|LTDA|LIMITADA|SL|SAS|COMERCIALIZADORA|SOCIEDAD|EIRL|Y)$/.test(w));const ac=ws.map(w=>w[0]).join('');if(ac.length>=2&&new RegExp('\\b'+ac+'\\b','i').test(t))s+=3}for(const n of String(r.documento||'').match(/\d{3,}/g)||[])if(t.includes(n))s+=6;if(r.pakitNumero&&new RegExp('(despacho|pakit|n[°º]|#)\\s*'+r.pakitNumero+'\\b','i').test(t))s+=8;for(const i of r.items||[])for(const n of String(i.lote||'').match(/\d{3,}/g)||[])if(new RegExp('\\b'+n+'\\b').test(t))s+=2;return s}
async function importWhatsappDispatchPhotos(file){
 requireWriteAccess();if(!window.JSZip)throw new Error('No se pudo abrir el .zip.');
 const zip=await window.JSZip.loadAsync(file),names=Object.keys(zip.files),chatName=names.find(n=>/\.txt$/i.test(n));
 const imgs=names.filter(n=>WA_IMG.test(n)&&!zip.files[n].dir);
 if(!imgs.length){alert('Este .zip no trae fotos. En el teléfono exporte el chat eligiendo «Incluir archivos».');return}
 const msgs=chatName?waParseChat(await zip.file(chatName).async('string')):[];const base=n=>n.split('/').pop();
 const byFile=new Map();msgs.forEach((m,i)=>m.files.forEach(f=>byFile.set(base(f).toLowerCase(),i)));
 const photos=imgs.map(n=>{const i=byFile.get(base(n).toLowerCase());let t=i!=null?msgs[i].t:null;if(!t){const d=base(n).match(/(20\d{2})-?(\d{2})-?(\d{2})(?:-(\d{2})-(\d{2})-(\d{2}))?/);if(d)t=new Date(+d[1],+d[2]-1,+d[3],+(d[4]||12),+(d[5]||0),+(d[6]||0))}return {n,i,t}}).filter(p=>p.t).sort((a,b)=>a.t-b.t);
 const bursts=[];for(const p of photos){const b=bursts[bursts.length-1];if(b&&p.t-b.end<=20*60000&&p.t.toDateString()===b.start.toDateString()){b.photos.push(p);b.end=p.t}else bursts.push({start:p.t,end:p.t,photos:[p]})}
 const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 const disp=records.filter(r=>r.type==='despacho'&&r.estado!=='Anulado');
 for(const b of bursts){const lo=b.start-20*60000,hi=+b.end+20*60000;b.text=msgs.filter(m=>m.t>=lo&&m.t<=hi&&m.text).map(m=>m.text).join(' · ').slice(0,400);b.fecha=iso(b.start);
  const near=disp.filter(r=>{const d=(new Date(r.fecha+'T12:00')-new Date(b.fecha+'T12:00'))/864e5;return d>=-1&&d<=1});b.cands=near.map(r=>({r,s:waScore(r,b.text)+(r.fecha===b.fecha?1:0)})).sort((x,y)=>y.s-x.s);b.pick=b.cands[0]&&b.cands[0].s>=3?b.cands[0].r.id:''}
 const skipped=bursts.filter(b=>!b.cands.length).reduce((n,b)=>n+b.photos.length,0);bursts.splice(0,bursts.length,...bursts.filter(b=>b.cands.length));if(!bursts.length){alert(`Ninguna foto del .zip coincide en fecha con los despachos cargados (${skipped} fotos de otras fechas).`);return}
 let dlg=$('#waDispatchDialog');if(!dlg){dlg=document.createElement('dialog');dlg.id='waDispatchDialog';dlg.className='retail-view-dialog';document.body.appendChild(dlg)}
 const label=r=>`${fmtDateCl(r.fecha)} · ${r.cliente||'—'} · ${r.documento||r.ovNumero||''}`.slice(0,90);
 dlg.innerHTML=`<div class="rv-head"><div><p class="eyebrow">FOTOS DESDE WHATSAPP</p><h2>Asignar fotos a despachos</h2><p>${photos.length-skipped} fotos en ${bursts.length} grupos con despacho en la app${skipped?` (se omiten ${skipped} fotos de fechas sin despachos, p. ej. años anteriores)`:''}. Revise el despacho propuesto en cada grupo; los grupos sin despacho no se adjuntan.</p></div><div class="rv-actions"><button type="button" class="primary" data-wa="go">Adjuntar fotos</button><button type="button" class="ghost" data-wa="close">Cerrar</button></div></div><div class="rv-body"><p class="qs-note" data-wa="msg" hidden></p><div class="rv-table-wrap"><table class="rv-table"><thead><tr><th>Fecha y hora</th><th>Fotos</th><th>Texto del chat</th><th>Despacho</th></tr></thead><tbody>${bursts.map((b,k)=>`<tr><td>${esc(fmtDateCl(b.fecha))}<br><small>${b.start.toTimeString().slice(0,5)}–${b.end.toTimeString().slice(0,5)}</small></td><td><div class="wa-th" data-k="${k}"></div><small>${b.photos.length} foto(s)</small></td><td style="white-space:normal;max-width:260px"><small>${esc(b.text||'—')}</small></td><td><select data-k="${k}" style="max-width:340px"><option value="">— No adjuntar —</option>${b.cands.map(c=>`<option value="${esc(c.r.id)}"${c.r.id===b.pick?' selected':''}>${esc(label(c.r))}${c.s>=3?' ✓':''}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div></div>`;
 dlg.querySelector('[data-wa="close"]').onclick=()=>dlg.close();dlg.showModal();
 for(const el of dlg.querySelectorAll('.wa-th')){const b=bursts[+el.dataset.k];for(const p of b.photos.slice(0,3)){const blob=await zip.file(p.n).async('blob');el.insertAdjacentHTML('beforeend',`<img src="${URL.createObjectURL(blob)}" alt="" style="width:46px;height:46px;object-fit:cover;border-radius:6px;margin:1px">`)}}
 dlg.querySelector('[data-wa="go"]').onclick=async e=>{const btn=e.currentTarget,msg=dlg.querySelector('[data-wa="msg"]'),say=t=>{msg.hidden=false;msg.textContent=t};
  const plan=new Map();dlg.querySelectorAll('select[data-k]').forEach(s=>{if(s.value){const l=plan.get(s.value)||[];l.push(...bursts[+s.dataset.k].photos);plan.set(s.value,l)}});
  if(!plan.size){say('No hay grupos asignados a un despacho.');return}btn.disabled=true;let ok=0,nf=0;const skipped=[];
  for(const [id,list] of plan){const r=records.find(x=>x.id===id);if(!r)continue;if(r.estado==='Despachado'){skipped.push(label(r));continue}
   const have=new Set((r.evidencias||[]).map(x=>x.name));const metas=[];
   for(const p of list){const nm=base(p.n);if(have.has(nm))continue;say(`Subiendo ${nf+1}… (${r.cliente||'despacho'})`);const blob=await zip.file(p.n).async('blob');const f=new File([blob],nm,{type:/png$/i.test(nm)?'image/png':'image/jpeg'});const lab='WhatsApp · '+fmtDateCl(iso(p.t));metas.push({...await uploadFile(f,`registros/${id}/evidencias/whatsapp_${Date.now()}_${clean(nm)}`,{rgLocal:true,recordId:id,label:lab,section:'whatsapp'}),label:lab,section:'whatsapp'});nf++}
   if(!metas.length)continue;await saveRecord('despacho',{...r,_pending:undefined},null,{evidencias:[...(r.evidencias||[]),...metas],auditReason:'Fotos adjuntadas desde WhatsApp DESPACHOS CALIDAD'});ok++}
  say(`Listo: ${nf} foto(s) adjuntadas a ${ok} despacho(s).${skipped.length?' No se modificaron por estar Despachados: '+skipped.join('; '):''}`);btn.disabled=false;renderDispatchList()};
}
let pakitImportRunning=false;
async function importPakitDispatches(file){if(pakitImportRunning)return alert('Ya hay una carga desde Pakit en curso. Espere a que termine.');pakitImportRunning=true;try{return await importPakitDispatchesRun(file)}finally{pakitImportRunning=false}}
async function importPakitDispatchesRun(file){
 const box=$('#dispatchImportStatus');const say=(t,c='')=>{if(box){box.hidden=false;box.className='qs-note '+c;box.textContent=t}};
 let data;try{data=JSON.parse(await file.text())}catch{return say('El archivo no es un JSON válido de Pakit.','bad')}
 const list=Array.isArray(data?.despachos)?data.despachos:[];if(!list.length)return say('El archivo no trae despachos.','bad');
 const have=new Set(records.filter(r=>r.type==='despacho'&&r.pakitId).map(r=>String(r.pakitId)));
 const todo=list.filter(d=>!have.has(String(d.id)));
 const fixKind=records.filter(r=>r.type==='despacho'&&r.origen==='Pakit'&&r.kind!=='exportacion'&&/^\s*gu[ií]a/i.test(r.documento||'')&&!['Despachado','Anulado'].includes(r.estado));let fixed=0;for(const r of fixKind){try{await saveRecord('despacho',{...r,kind:'exportacion',_pending:undefined},null,{auditReason:'Pakit: documento GUIA corresponde a exportación'});fixed++}catch(e){console.warn('Reclasificar',e)}}
 if(!todo.length)return say(`Los ${list.length} despachos del archivo ya estaban cargados${fixed?` · ${fixed} con GUIA pasados a exportación`:''}.`,'ok');
 let ok=0,fail=[];say(`Cargando ${todo.length} despachos desde Pakit… 0/${todo.length}`);
 for(const d of todo){try{await saveRecord('despacho',pakitDispatchToRecord(d),null);ok++}catch(e){fail.push(`#${d.num}: ${e.message}`)}if((ok+fail.length)%10===0){say(`Cargando ${todo.length} despachos desde Pakit… ${ok+fail.length}/${todo.length}`);renderDispatchList()}}
 renderDispatchList();
 say(`Listo: ${ok} despacho(s) cargados desde Pakit${fixed?` · ${fixed} con GUIA pasados a exportación`:''}${list.length-todo.length?` · ${list.length-todo.length} ya existían`:''}${fail.length?` · ${fail.length} con error (${fail.slice(0,3).join(' | ')})`:''}.`,fail.length?'bad':'ok');
}
function setDispatchKind(k,tab='registros'){dispatchKind=k;setTimeout(()=>{showDispatchTab(tab);renderDispatchList()},0);$('#dispatchSelector')?.classList.add('hidden');$('#dispatchFlow')?.classList.remove('hidden');const f=$('#despachoForm');f.kind.value=k;const exp=k==='exportacion';$('#despTitle').textContent=exp?'Despacho de Exportación':'Despachos Nacionales';$('#despEyebrow').textContent=exp?'RG-CL-004 · VERSIÓN 01 · 12.11.2024':'DESPACHOS NACIONALES';$('#despSubtitle').textContent=exp?'Registro completo RG-CL-004 para exportación.':'OV desde correo → control por ítems → liberación.';$('#nationalOnly').classList.toggle('hidden',exp);$('#exportIdent').classList.toggle('hidden',!exp);$('#exportWeightControl')?.classList.toggle('hidden',!exp);if(exp&&!$('#weightRows')?.children.length)addWeightRow();const ovNumeroLabel=$('#despachoForm [name="ovNumero"]')?.closest('label');const ovFechaLabel=$('#despachoForm [name="ovFecha"]')?.closest('label');if(ovNumeroLabel)ovNumeroLabel.classList.toggle('hidden',exp);if(ovFechaLabel)ovFechaLabel.classList.toggle('hidden',exp);syncAqlVisibilityInItems(exp)}

$$('[data-dispatch-kind="nacional"]').forEach(button=>button.addEventListener('click',()=>{setDispatchKind('nacional');$('#despachoForm').dispatchEvent(new Event('change',{bubbles:true}));}));
$$('[data-dispatch-kind="exportacion"]').forEach(button=>button.addEventListener('click',()=>{setDispatchKind('exportacion');$('#despachoForm').dispatchEvent(new Event('change',{bubbles:true}));}));
$('#changeDispatchKind')?.addEventListener('click',openDispatchSelector);

function initWizard(name){const box=$(`[data-wizard="${name}"]`), form=name==='recepcion'?$('#recepcionForm'):$('#despachoForm');if(!box||!form)return;const activate=n=>{$$('button',box).forEach(b=>b.classList.toggle('active',b.dataset.step===String(n)));$$('.wizard-step',form).forEach(s=>s.classList.toggle('active',s.dataset.step===String(n)))};$$('button',box).forEach(b=>b.onclick=()=>activate(b.dataset.step));activate(1)}
initWizard('recepcion');initWizard('despacho');
// Campos obligatorios en pasos ocultos: sin esto, Guardar no hacía nada y no mostraba mensaje.
for(const [name,form] of [['recepcion',$('#recepcionForm')],['despacho',$('#despachoForm')]]){if(!form)continue;let reported=false;form.addEventListener('invalid',e=>{if(reported)return;reported=true;setTimeout(()=>{reported=false},0);const field=e.target,step=field.closest('.wizard-step');if(step&&!step.classList.contains('active'))$(`[data-wizard="${name}"] button[data-step="${step.dataset.step}"]`)?.click();const labels=$$(':invalid',form).filter(x=>x.name).map(x=>(x.closest('label')?.childNodes[0]?.textContent||x.name).trim());alert('Complete los campos obligatorios: '+[...new Set(labels)].join(', ')+'.');setTimeout(()=>field.focus(),0)},true)}

async function saveCloudDraft(key,data){if(!cloudReady||!currentUser||!db)return;try{await setDoc(doc(db,'borradoresUsuarios',currentUser.uid),{[key]:data,usuario:currentUser.email||'',actualizadoEn:serverTimestamp()},{merge:true});setFirebaseState('● Borrador sincronizado','ok',`Borrador ${key==='draft_recepcion'?'de recepción':'de despacho'} guardado en el servidor`)}catch(e){console.error('Cloud draft',e);setFirebaseState('● Guardado local','warn',`El borrador está en este equipo. Nube: ${e.code||e.message}`)}}
const draftTimers=new Map();
function autoSave(form,key,extra=()=>({})){let t;const save=()=>{const d=stripExportOvFields({...formPlain(form),...extra(),savedAt:new Date().toISOString()});local.set(key,d);clearTimeout(t);t=setTimeout(()=>saveCloudDraft(key,d),900);draftTimers.set(key,t)};form.addEventListener('input',save);form.addEventListener('change',save)}
autoSave($('#recepcionForm'),'draft_recepcion');autoSave($('#despachoForm'),'draft_despacho',()=>({items:itemData(),controlPesos:weightData()}));
autoSave($('#rg001Form'),'draft_recepcion_rg001');
autoSave($('#rg063Form'),'draft_recepcion_rg063');
autoSave($('#nscForm'),'draft_recepcion_nsc');
function newestDraft(localDraft,cloudDraft){if(!localDraft)return cloudDraft;if(!cloudDraft)return localDraft;return String(cloudDraft.savedAt||'')>String(localDraft.savedAt||'')?cloudDraft:localDraft}
async function restoreDrafts(){
 let cloud={};if(cloudReady&&currentUser&&db){try{const snap=await getDoc(doc(db,'borradoresUsuarios',currentUser.uid));if(snap.exists())cloud=snap.data()||{}}catch(e){console.error('Restore cloud draft',e)}}
 const receptionDrafts=[['draft_recepcion',null,$('#recepcionForm')],['draft_recepcion_rg001','rg-cl-001',$('#rg001Form')],['draft_recepcion_rg063','rg-cl-063',$('#rg063Form')],['draft_recepcion_nsc',NSC_KIND,$('#nscForm')]]
  .map(([key,kind,form])=>({key,kind,form,draft:newestDraft(local.get(key,null),cloud[key])})).filter(item=>item.draft)
  .sort((a,b)=>String(a.draft.savedAt||'').localeCompare(String(b.draft.savedAt||'')));
 for(const item of receptionDrafts){local.set(item.key,item.draft);fillForm(item.form,item.draft);if(item.kind==='rg-cl-001')updateRg001Results(item.form);if(item.kind==='rg-cl-063')$('#rg063Form [data-rg063-total]').textContent=`${calculateRg063Total(item.draft).toFixed(1).replace('.',',')}%`}
 if(receptionDrafts.length)setReceptionKind(receptionDrafts.at(-1).kind||'materiales');
 const d=newestDraft(local.get('draft_despacho',null),cloud.draft_despacho);if(d){local.set('draft_despacho',d);fillForm($('#despachoForm'),d);$('#items').innerHTML='';(d.items||[]).forEach(addItem);$('#weightRows').innerHTML='';(d.controlPesos||[]).forEach(addWeightRow);updateWeightControl()}
 if(!$('#items').children.length)addItem();setDefaultDates();ensurePhotoControls();dispatchKind=null;openDispatchSelector()
}
async function clearDraft(key){clearTimeout(draftTimers.get(key));local.remove(key);if(cloudReady&&currentUser&&db){try{await setDoc(doc(db,'borradoresUsuarios',currentUser.uid),{[key]:null,usuario:currentUser.email||'',actualizadoEn:serverTimestamp()},{merge:true})}catch(e){console.error('Clear cloud draft',e)}}}
function fillForm(form,data){Object.entries(data||{}).forEach(([k,v])=>{if(k==='items'||typeof v==='object')return;const el=form.elements[k];if(el&&typeof v!=='undefined')el.value=v})}
function setDefaultDates(){for(const n of ['fecha','fechaFinal']){const e=$(`#despachoForm [name="${n}"]`);if(e&&!e.value)e.value=today()}for(const f of ['#recepcionForm','#rg001Form','#rg063Form']){const el=$(`${f} [name="fecha"]`);if(el&&!el.value)el.value=today()}}

function findRequirement(client,product){const c=String(client||'').toLowerCase().trim(),p=String(product||'').toLowerCase().trim();return requirements.find(r=>String(r.cliente||'').toLowerCase().trim()===c&&(String(r.producto||'').trim()===''||p.includes(String(r.producto||'').toLowerCase().trim())))||requirements.find(r=>String(r.cliente||'').toLowerCase().trim()===c)}
function lifePct(elab,venc,control=today()){return lifeStatus(elab,venc,control).pct}
function itemLifeThreshold(it,client){const req=findRequirement(client,it.producto);return Math.max(60,Number(req?.vidaMin||it.vidaMin||60))}

function syncAqlVisibilityInItems(exp=false){const formKind=exp?'exportacion':'nacional';$$('#items .item').forEach(el=>{const aql=$('[data-f="aql"]',el);const weight=$('[data-f="peso"]',el);if(aql){aql.closest('label')?.classList.toggle('hidden',formKind==='exportacion');aql.disabled=formKind==='exportacion';}if(weight){weight.closest('label')?.classList.toggle('hidden',false)}})}
function addItem(data={}){const el=document.createElement('div');el.className='item';el.innerHTML=`<div class="item-title"><b>Ítem</b><button type="button" class="ghost remove">Eliminar</button></div><div class="item-grid">
<label>Producto<input data-f="producto" value="${esc(data.producto||'')}"></label><label>Lote<input data-f="lote" value="${esc(data.lote||'')}"></label><label>Cantidad<input data-f="cantidad" value="${esc(data.cantidad||'')}"></label>
<label>Elaboración<input data-f="elaboracion" type="date" value="${esc(data.elaboracion||'')}"></label><label>Vencimiento<input data-f="vencimiento" type="date" value="${esc(data.vencimiento||'')}"></label><label>Fecha control<input data-f="control" type="date" value="${esc(data.control||today())}"></label><label>DUN/EAN<input data-f="dun" value="${esc(data.dun||'')}"></label>
<label>Control peso<input data-f="peso" value="${esc(data.peso||'')}"></label><label>AQL<input data-f="aql" value="${esc(data.aql||'')}" readonly placeholder="Desde inspección AQL guardada"></label><input data-f="aqlInspectionId" type="hidden" value="${esc(data.aqlInspectionId||'')}">${['variedad','bultos','envase','proveedor','pakitLotId'].map(k=>`<input data-f="${k}" type="hidden" value="${esc(data[k]??'')}">`).join('')}<input data-f="aqlResultado" type="hidden" value="${esc(data.aqlResultado||'')}"><label>Resultado<select data-f="resultado"><option>Pendiente</option><option>Conforme</option><option>No conforme</option></select></label><div class="life-box" data-life>Vida útil: —</div>
<label class="upload"><span class="photo-tools"><button type="button" class="secondary photo-take">📷 Tomar fotografía</button><button type="button" class="secondary photo-choose">⬆ Subir fotografías</button></span><span>Etiqueta<input data-f="etiqueta" type="file" accept="image/*" capture="environment"></span><small data-label-status>Suba foto de etiqueta.</small></label><div class="label-tools"><button type="button" class="secondary read-label">✨ Analizar etiqueta</button></div></div>`;$('#items').append(el);$('[data-f="resultado"]',el).value=data.resultado||'Pendiente';$('.remove',el).onclick=()=>{el.remove();renumber();updateRelease();renderLife()};$$('input,select',el).forEach(x=>{x.addEventListener('input',()=>{calcLifeEl(el);updateRelease()});x.addEventListener('change',()=>{calcLifeEl(el);updateRelease()})});$('.read-label',el).onclick=()=>assistLabel(el);renumber();calcLifeEl(el);syncAqlVisibilityInItems($('#despachoForm [name="kind"]')?.value==='exportacion');const eta=$('[data-f="etiqueta"]',el);attachPhotoControls(eta)}
function renumber(){$$('.item').forEach((e,i)=>$('.item-title b',e).textContent=`Ítem ${i+1}`)}
$('#addItem').onclick=()=>addItem();
function aqlStructuredResult(text){
 const value=String(text||'').trim();
 if(!value)return '';
 const match=value.match(/(?:^| · )(ACEPTAR|RECHAZAR|PENDIENTE)$/);
 return match?match[1]:'';
}
function itemData(){const kind=$('#despachoForm [name="kind"]')?.value||'nacional',client=$('#despachoForm [name="cliente"]').value;return $$('#items .item').map(el=>{const o={};$$('[data-f]',el).forEach(x=>{if(x.type!=='file')o[x.dataset.f]=x.value});const qty=Number(String(o.cantidad??'').replace(',','.'));if(Number.isFinite(qty))o.cantidad=qty;if(kind==='exportacion'){delete o.aql;delete o.aqlResultado;delete o.aqlInspectionId}else{o.aqlResultado=String(o.aqlResultado||aqlStructuredResult(o.aql)||'').trim()}const pct=lifePct(o.elaboracion,o.vencimiento,today());o.vidaUtil=pct==null?'':Number(pct.toFixed(1));const req=findRequirement(client,o.producto);o.requirementId=req?.id||'';o.vidaMin=Math.max(60,Number(req?.vidaMin||60));if(/^\d{4}-\d{2}-\d{2}$/.test(String(o.elaboracion||'')))o.elaboracionAt=new Date(`${o.elaboracion}T00:00:00Z`);if(/^\d{4}-\d{2}-\d{2}$/.test(String(o.vencimiento||'')))o.vencimientoAt=new Date(`${o.vencimiento}T23:59:59Z`);o.etiquetaNombre=$('[data-f="etiqueta"]',el).files[0]?.name||'';return o})}
function calcLifeEl(el){const g=f=>$(`[data-f="${f}"]`,el)?.value,p=lifePct(g('elaboracion'),g('vencimiento'),g('control'));const it={producto:g('producto'),vidaMin:''},min=itemLifeThreshold(it,$('#despachoForm [name="cliente"]').value);const box=$('[data-life]',el);if(p==null){box.textContent='Vida útil: —';box.className='life-box';return}box.textContent=`Vida útil: ${p.toFixed(1)}% · mínimo ${min}%`;box.className=`life-box ${p<min?'alert':''}`}
async function assistLabel(el){const f=$('[data-f="etiqueta"]',el).files[0],st=$('[data-label-status]',el);if(!f){st.textContent='Primero tome o suba la foto de la etiqueta.';return}st.textContent='Leyendo etiqueta…';
 try{const parsed=await analyzeLifeLabelFromImage(f);const put=(k,v,label)=>{const x=$(`[data-f="${k}"]`,el);if(x&&v&&!x.value){x.value=v;return label}return ''};
  const filled=[put('producto',parsed.producto,'producto'),put('lote',parsed.loteExterno||parsed.loteInterno,'lote'),put('elaboracion',parseDateValue(parsed.fechaElaboracion),'elaboración'),put('vencimiento',parseDateValue(parsed.fechaVencimiento),'vencimiento')].filter(Boolean);
  calcLifeEl(el);st.textContent=filled.length?`Leído de la etiqueta: ${filled.join(', ')}. Confirme los datos: la lectura automática puede tener errores.`:'No se detectaron datos nuevos en la etiqueta. Complete los campos manualmente.'}
 catch(e){st.textContent='No se pudo leer la etiqueta: '+(e.message||e)+'. Complete los campos manualmente.'}
 updateRelease()}
$('#applyDatesAll').onclick=()=>{const items=$$('#items .item');if(!items.length)return;for(const f of ['elaboracion','vencimiento','control']){const v=$(`[data-f="${f}"]`,items[0]).value;items.slice(1).forEach(el=>$(`[data-f="${f}"]`,el).value=v)}items.forEach(calcLifeEl);updateRelease()};

function addWeightRow(data={}){const tb=$('#weightRows');if(!tb)return;const tr=document.createElement('tr');tr.className='weight-row';tr.innerHTML=`<td class="weight-n"></td><td><input data-w="envase" value="${esc(data.envase||'')}" placeholder="Caja / saco"></td><td><input data-w="peso" type="number" min="0" step="0.001" value="${esc(data.peso||'')}"></td><td data-w-result>Pendiente</td><td><button type="button" class="weight-remove" title="Eliminar">×</button></td>`;tb.appendChild(tr);$('[data-w="peso"]',tr).addEventListener('input',updateWeightControl);$('[data-w="envase"]',tr).addEventListener('input',updateWeightControl);$('.weight-remove',tr).onclick=()=>{tr.remove();updateWeightControl()};updateWeightControl()}
function weightData(){return $$('#weightRows .weight-row').map((tr,i)=>{const raw=$('[data-w="peso"]',tr)?.value||'',peso=raw===''?'':Number(raw);return {n:i+1,envase:$('[data-w="envase"]',tr)?.value||'',peso:Number.isFinite(peso)?peso:raw,resultado:$('[data-w-result]',tr)?.textContent||'Pendiente'}}).filter(x=>x.envase||x.peso!=='' )}
function updateWeightControl(){const f=$('#despachoForm'),nom=Number(f?.pesoNominal?.value),tol=Number(f?.pesoTolerancia?.value),unit=f?.pesoUnidad?.value||'kg',rows=$$('#weightRows .weight-row');const vals=[];rows.forEach((tr,i)=>{const n=$('.weight-n',tr);if(n)n.textContent=i+1;const raw=$('[data-w="peso"]',tr)?.value,v=Number(raw),res=$('[data-w-result]',tr);if(raw!==''&&Number.isFinite(v)){vals.push(v);const ok=nom>0&&Number.isFinite(tol)?Math.abs(v-nom)<=tol:null;res.textContent=ok===null?'Registrado':ok?'Cumple':'No cumple';res.className=ok===false?'weight-bad':ok===true?'weight-ok':''}else{res.textContent='Pendiente';res.className=''}});const fmt=v=>Number.isFinite(v)?`${v.toFixed(3)} ${unit}`:'—';$('#weightAvg').textContent=vals.length?fmt(vals.reduce((a,b)=>a+b,0)/vals.length):'—';$('#weightMin').textContent=vals.length?fmt(Math.min(...vals)):'—';$('#weightMax').textContent=vals.length?fmt(Math.max(...vals)):'—';const bad=rows.some(tr=>$('[data-w-result]',tr)?.textContent==='No cumple'),all=vals.length&&rows.filter(tr=>$('[data-w="peso"]',tr)?.value!=='').every(tr=>$('[data-w-result]',tr)?.textContent==='Cumple');const out=$('#weightOverall');out.textContent=bad?'NO CUMPLE':all?'CUMPLE':'Pendiente';out.className=bad?'weight-bad':all?'weight-ok':''}
function releaseChecks(){const f=formPlain($('#despachoForm')),items=itemData(),national=f.kind==='nacional',exp=f.kind==='exportacion';const exceptionCovers=i=>['administrador'].includes(String(lifeException?.authorizedRole||'').toLowerCase())&&lifeException?.items?.some(x=>x.producto===i.producto&&x.lote===i.lote&&String(x.vidaUtil)===String(i.vidaUtil)&&String(x.vidaMin)===String(i.vidaMin));const checks=[['Identificación',national?!!String(f.ovNumero||'').trim():!!String(f.documento||f.documentoFinal||'').trim()],['Factura / guía',!!String(f.documentoFinal||f.documento||'').trim()],['Cliente',!!String(f.cliente||'').trim()],['Ítems',items.length>0&&items.every(i=>String(i.producto||'').trim()&&String(i.lote||'').trim()&&Number(i.cantidad)>0)],['Conformidad',items.every(i=>i.resultado==='Conforme')],['AQL',exp||items.every(i=>String(i.aqlInspectionId||'').trim()&&i.aqlResultado==='ACEPTAR')],['Etiquetas',items.every(i=>String(i.elaboracion||'').trim()&&String(i.vencimiento||'').trim())],['Vida útil',items.every(i=>i.vidaUtil!==''&&(Number(i.vidaUtil)>=Number(i.vidaMin)||exceptionCovers(i)))],['Transporte',!!String(f.condiciones||'').trim()],['Revisión',!!String(f.revisadoPor||'').trim()],['Control de peso',!exp||(weightData().length>0&&$('#weightOverall')?.textContent==='CUMPLE')]];return checks}
function updateRelease(){const c=releaseChecks();$('#releaseChecklist').innerHTML=c.map(([n,ok])=>`<div class="check ${ok?'ok':'bad'}">${ok?'✓':'●'} ${esc(n)}</div>`).join('');$('#releaseChecklist').dataset.complete=String(c.every(x=>x[1]));renderLife()}
$('#addWeightRow')?.addEventListener('click',()=>addWeightRow());
$('#despachoForm [name="pesoNominal"]')?.addEventListener('input',updateWeightControl);$('#despachoForm [name="pesoTolerancia"]')?.addEventListener('input',updateWeightControl);$('#despachoForm [name="pesoUnidad"]')?.addEventListener('change',updateWeightControl);
$('#despachoForm').addEventListener('input',updateRelease);$('#despachoForm').addEventListener('change',updateRelease);

function smartReview(){const f=formPlain($('#despachoForm')),items=itemData(),lines=[],alerts=[];if(f.kind==='nacional'&&!f.ovNumero)alerts.push('Falta N° de OV.');items.forEach((it,i)=>{if(!it.lote)alerts.push(`Ítem ${i+1}: falta lote.`);if(!it.elaboracion||!it.vencimiento)alerts.push(`Ítem ${i+1}: faltan fechas de etiqueta.`);if(it.vidaUtil!==''&&Number(it.vidaUtil)<Number(it.vidaMin))alerts.push(`Ítem ${i+1}: vida útil ${it.vidaUtil}% bajo mínimo ${it.vidaMin}%.`);if(it.resultado==='No conforme')alerts.push(`Ítem ${i+1}: resultado No conforme.`)});const checks=releaseChecks();lines.push(`${checks.filter(x=>x[1]).length} controles OK`);lines.push(`${alerts.length} alerta(s)`);lines.push(`${checks.filter(x=>!x[1]).length} control(es) pendiente(s)`);$('#smartReview').innerHTML=`<div class="review-line"><b>${lines.join(' · ')}</b></div>${alerts.map(a=>`<div class="review-line bad">⚠ ${esc(a)}</div>`).join('')||'<div class="review-line ok">✓ Sin alertas críticas detectadas.</div>'}`;return alerts}
$('#runSmartReview').onclick=smartReview;

function lifeAlertsForDispatch(){return itemData().map((it,i)=>({...it,index:i+1})).filter(it=>it.vidaUtil!==''&&Number(it.vidaUtil)<Number(it.vidaMin))}
function showLifeAlert(alerts){pendingLifeAlert=alerts;$('#lifeAlertBody').innerHTML=alerts.map(a=>`<div class="record"><div><b>Ítem ${a.index}: ${esc(a.producto||'Producto')}</b><small>Lote ${esc(a.lote||'—')} · ${esc(a.elaboracion||'—')} → ${esc(a.vencimiento||'—')}</small></div><div><span class="life-pill alert">${a.vidaUtil}%</span><small>Mínimo ${a.vidaMin}%</small></div></div>`).join('')+'<p class="bad"><b>El despacho requiere revisión antes de su liberación.</b></p>';$('#lifeExceptionReason').value='';$('#lifeAlert').showModal()}
$('#cancelLifeAlert').onclick=()=>{$('#lifeAlert').close();pendingLifeAlert=null};
$('#authorizeLifeException').onclick=()=>{try{requireAuthorizationRole()}catch(err){return alert(err.message)}const reason=$('#lifeExceptionReason').value.trim();if(!reason)return alert('Indique el motivo de la excepción.');lifeException={authorizedBy:currentUser?.email||'',authorizedRole:currentRole||'',date:new Date().toISOString(),reason,items:pendingLifeAlert};$('#lifeAlert').close();pendingLifeAlert=null;updateRelease();alert('Excepción registrada. Quedará trazada en el registro y PDF.')};

async function fileToDataUrl(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)})}

// RG-CL-004: las fotografías se guardan como Blob en IndexedDB. Firestore recibe
// solamente metadatos livianos, evitando superar el tamaño máximo del registro.
const RG_PHOTO_DB='acsa_rgcl004_photos', RG_PHOTO_STORE='photos';
function openRgPhotoDb(){return new Promise((resolve,reject)=>{const req=indexedDB.open(RG_PHOTO_DB,1);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(RG_PHOTO_STORE))db.createObjectStore(RG_PHOTO_STORE,{keyPath:'id'})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function rgPhotoPut(file,recordId,label,section='',item=''){const db=await openRgPhotoDb(),id=`${recordId}_${Date.now()}_${Math.random().toString(36).slice(2,9)}`;return new Promise((resolve,reject)=>{const tx=db.transaction(RG_PHOTO_STORE,'readwrite');tx.objectStore(RG_PHOTO_STORE).put({id,recordId,label,section,item,name:file.name||'foto.jpg',type:file.type||'image/jpeg',size:file.size||0,createdAt:new Date().toISOString(),blob:file});tx.oncomplete=()=>{db.close();resolve(id)};tx.onerror=()=>{db.close();reject(tx.error)}})}
async function rgPhotoGet(id){if(!id)return null;const db=await openRgPhotoDb();return new Promise((resolve,reject)=>{const tx=db.transaction(RG_PHOTO_STORE,'readonly'),req=tx.objectStore(RG_PHOTO_STORE).get(id);req.onsuccess=()=>{db.close();resolve(req.result||null)};req.onerror=()=>{db.close();reject(req.error)}})}
async function rgPhotoDelete(id){if(!id)return;const db=await openRgPhotoDb();return new Promise((resolve,reject)=>{const tx=db.transaction(RG_PHOTO_STORE,'readwrite');tx.objectStore(RG_PHOTO_STORE).delete(id);tx.oncomplete=()=>{db.close();resolve(true)};tx.onerror=()=>{db.close();reject(tx.error)}})}

async function prepareRgPhoto(file){if(!file)return file;try{return await compressImage(file)}catch{return file}}
async function uploadFile(file,path,opts={}){
 if(!file)return null;
 // Offline-first: primero se conserva la evidencia en IndexedDB. La subida remota se
 // ejecuta después de que el registro ya quedó guardado y encolado.
 if(opts.rgLocal){
  const prepared=await prepareRgPhoto(file),localPhotoId=await rgPhotoPut(prepared,opts.recordId,opts.label||'Evidencia',opts.section||'',opts.item||'');
  return {name:prepared.name,type:prepared.type,size:prepared.size,storagePath:path,url:'',localPhotoId,localOnly:true,driveFileId:'',driveUrl:'',uploadPending:true};
 }
 const localPhotoId=await rgPhotoPut(file,opts.recordId||uid(),opts.label||'Archivo',opts.section||'',opts.item||'');
 return {name:file.name,type:file.type,size:file.size,storagePath:path,url:'',localPhotoId,localOnly:true,driveFileId:'',driveUrl:'',uploadPending:true};
}
// 23-10-2026: las evidencias se toman SOLO del formulario que se está guardando (antes Recepciones leía
// siempre #recepcionForm y una anulación podía adjuntar fotos ajenas). Tras copiarlas a IndexedDB se vacían los
// selectores para que "Descargar Excel" + "Guardar" no dupliquen archivos.
async function collectEvidence(type,id,form=null){const out=[];if(!form)return out;const main=form.querySelector('[name="fotos"]');
 const attachments=form.querySelector('[name="adjuntos"]');for(const f of [...(attachments?.files||[])]){const label='Archivo completado';out.push({...await uploadFile(f,`registros/${id}/adjuntos/${Date.now()}_${clean(f.name)}`,{rgLocal:true,recordId:id,label,section:'adjuntos'}),label,section:'adjuntos'})}for(const f of [...(main?.files||[])]){const label='Evidencia general';out.push({...await uploadFile(f,`registros/${id}/evidencias/${Date.now()}_${clean(f.name)}`,{rgLocal:true,recordId:id,label}),label})}if(type==='despacho'){const sections=[['fotosCondiciones','Condiciones de transporte'],['fotosCargaAprobada','Carga aprobada'],['fotosCargaObservada','Carga observada / acción tomada'],['fotosControlPeso','Control de peso / estiba'],['fotosOtros','Otros / observaciones']];for(const [name,label] of sections){const input=$(`#despachoForm [name="${name}"]`);for(const f of [...(input?.files||[])])out.push({...await uploadFile(f,`registros/${id}/evidencias/${name}_${Date.now()}_${clean(f.name)}`,{rgLocal:true,recordId:id,label,section:name}),label,section:name})}for(const [i,el] of $$('#items .item').entries()){const f=$('[data-f="etiqueta"]',el)?.files[0];if(f){const label='Etiqueta';out.push({...await uploadFile(f,`registros/${id}/etiquetas/item_${i+1}_${Date.now()}_${clean(f.name)}`,{rgLocal:true,recordId:id,label,item:i+1}),label,item:i+1})}}}if(type==='retail'){const sections=[['fotoProducto','Producto'],['fotoEnvase','Envase'],['fotoFruta','Fruta'],['fotoPesos','Pesos'],['fotoFormato','Clamshell / Doypack'],['fotoCajasPT','Cajas PT'],['fotoEtiquetas','Etiquetas']];for(const [name,label] of sections){const input=$(`#retailForm [name="${name}"]`);for(const f of [...(input?.files||[])])out.push({...await uploadFile(f,`registros/${id}/retail/${name}_${Date.now()}_${clean(f.name)}`,{rgLocal:true,recordId:id,label,section:name}),label,section:name})}for(const [i,row] of $$('#retailControls .retail-control').entries()){const input=$('[data-r="fotoControl"]',row);for(const f of [...(input?.files||[])]){const label=`Control ${i+1} / No conformidad`;out.push({...await uploadFile(f,`registros/${id}/retail/control_${i+1}_${Date.now()}_${clean(f.name)}`,{rgLocal:true,recordId:id,label,section:'control',item:i+1}),label,section:'control',item:i+1})}}}return out}

function evidenceId(entityCollection,entityId,fileId){return `${entityCollection}__${entityId}__${fileId||uid()}`.replace(/[^a-zA-Z0-9_-]/g,'_')}
function evidenceFor(entityCollection,entityId){const inactive=new Set(['reemplazada','retirada','eliminada','deleted','removed']);return qualityEvidence.filter(e=>e.entityCollection===entityCollection&&String(e.entityId)===String(entityId)&&!inactive.has(String(e.status||'').toLowerCase()))}
async function saveEvidenceLink(entityCollection,entityId,meta,extra={}){
 if(!currentUser||!(meta?.storageRef||meta?.driveFileId||meta?.dataUrl))return null;
 const id=evidenceId(entityCollection,entityId,meta.localPhotoId||meta.id||meta.driveFileId);
 const row={id,entityCollection,entityId:String(entityId),storageRef:meta.storageRef||'',driveFileId:meta.driveFileId||'',driveUrl:meta.driveUrl||'',dataUrl:meta.dataUrl||'',localPhotoId:meta.localPhotoId||'',name:meta.name||'archivo',type:meta.type||'application/octet-stream',size:Number(meta.size||0),storagePath:meta.storagePath||'',label:meta.label||extra.label||'',section:meta.section||extra.section||'',item:meta.item||extra.item||'',createdBy:currentUser.email||'',ownerUid:currentUser.uid,createdAt:extra.createdAt||new Date().toISOString(),status:'respaldada'};
 try{await setDoc(doc(db,'qualityEvidence',id),{...row,createdAtServer:serverTimestamp()})}
 catch(error){await enqueue(currentUser.uid,'qualityEvidence',id,row);console.warn('Metadatos de evidencia pendientes de Firebase',error);return null}
 const ix=qualityEvidence.findIndex(x=>x.id===id);if(ix<0)qualityEvidence.push(row);else qualityEvidence[ix]={...qualityEvidence[ix],...row};
 return row;
}
async function syncEvidenceMeta(entityCollection,entityId,meta,extra={}){
 const existing=evidenceFor(entityCollection,entityId).find(e=>(meta.localPhotoId&&e.id===evidenceId(entityCollection,entityId,meta.localPhotoId))||(meta.driveFileId&&e.driveFileId===meta.driveFileId));
 // FINAL: en registros (qualityRecords) el metadato guarda solo la referencia a qualityEvidence, no el base64.
 const slim=(m,docId)=>entityCollection==='qualityRecords'?{...evidenceMetaOnly(m),remoteEvidenceId:docId}:m;
 if(existing)return slim({...meta,storageRef:existing.storageRef||'',driveFileId:existing.driveFileId||'',driveUrl:existing.driveUrl||'',dataUrl:existing.dataUrl||'',localOnly:false,uploadPending:false},existing.id);
 const next=await uploadLocalMedia(meta,{parentCollection:entityCollection,parentId:entityId});
 if(next.storageRef||next.driveFileId||next.dataUrl){
  const confirmed=await saveEvidenceLink(entityCollection,entityId,next,extra);
  if(!confirmed)return {...next,localOnly:true,uploadPending:true,uploadError:'Pendiente de confirmación en el servidor'};
  return slim(next,confirmed.id);
 }
 return next;
}
// 23-10-2026: en otro equipo los metadatos del registro traen localPhotoId pero no el respaldo remoto;
// se completan con storageRef/driveFileId/dataUrl desde qualityEvidence para poder abrirlos.
function enrichWithRemote(items,remote){const local=items||[];const extra=remote.filter(e=>!local.some(x=>(x.localPhotoId&&e.localPhotoId&&x.localPhotoId===e.localPhotoId)||(x.driveFileId&&e.driveFileId&&x.driveFileId===e.driveFileId)));return [...local.map(x=>{const r=remote.find(e=>(x.localPhotoId&&e.localPhotoId===x.localPhotoId)||(x.driveFileId&&e.driveFileId===x.driveFileId));return r?{...x,storageRef:r.storageRef?.startsWith('neon:')?r.storageRef:(x.storageRef||r.storageRef||''),driveFileId:x.driveFileId||r.driveFileId||'',driveUrl:x.driveUrl||r.driveUrl||'',dataUrl:x.dataUrl||r.dataUrl||'',localOnly:false,uploadPending:false}:x}),...extra]}
function slimRecordEvidence(recordId,e){const d=qualityEvidence.find(x=>x.entityCollection==='qualityRecords'&&String(x.entityId)===String(recordId)&&((e.remoteEvidenceId&&x.id===e.remoteEvidenceId)||x.id===e.id||(e.localPhotoId&&x.localPhotoId===e.localPhotoId)||(e.driveFileId&&x.driveFileId===e.driveFileId)));if(!d)return e;const o=evidenceMetaOnly(e);delete o.entityCollection;delete o.entityId;delete o.createdAtServer;delete o.status;delete o.ownerUid;if(o.id===d.id)delete o.id;return {...o,remoteEvidenceId:d.id,localOnly:false,uploadPending:false}}
function mergeEvidenceIntoLocal(){
 for(const r of records){const remote=evidenceFor('qualityRecords',r.id);if(remote.length)r.evidencias=enrichWithRemote(r.evidencias,remote).map(e=>slimRecordEvidence(r.id,e))}
 for(const r of lifeLevantamientos){const remote=evidenceFor('vidaUtilLevantamientos',r.id);if(remote.length)r.fotos=enrichWithRemote(r.fotos,remote)}
 for(const r of aqlInspections){const remote=evidenceFor('aqlInspections',r.id);if(remote.length)r.evidence=enrichWithRemote(r.evidence,remote)}
 for(const r of records){const remote=evidenceFor('qualityRecords',r.id);if(remote.length){const localItems=r.evidencias||[];r.evidencias=[...localItems,...remote.filter(e=>!localItems.some(x=>(x.remoteEvidenceId&&x.remoteEvidenceId===e.id)||(x.driveFileId&&e.driveFileId&&x.driveFileId===e.driveFileId)||(x.localPhotoId&&e.localPhotoId&&x.localPhotoId===e.localPhotoId))).map(e=>slimRecordEvidence(r.id,e))]}}
 for(const r of requirements){const remote=evidenceFor('qualityRequirements',r.id)[0];if(remote&&!isRemoteMeta(r.archivo))r.archivo={...(r.archivo||{}),...remote,localOnly:false,uploadPending:false}}
 for(const r of lifeLevantamientos){const remote=evidenceFor('vidaUtilLevantamientos',r.id);if(remote.length){const localItems=r.fotos||[];r.fotos=[...localItems,...remote.filter(e=>!localItems.some(x=>(x.driveFileId&&e.driveFileId&&x.driveFileId===e.driveFileId)||(x.localPhotoId&&e.localPhotoId&&x.localPhotoId===e.localPhotoId)))]}}
 for(const r of aqlInspections){const remote=evidenceFor('aqlInspections',r.id);if(remote.length){const localItems=r.evidence||[];r.evidence=[...localItems,...remote.filter(e=>!localItems.some(x=>(x.driveFileId&&e.driveFileId&&x.driveFileId===e.driveFileId)||(x.localPhotoId&&e.localPhotoId&&x.localPhotoId===e.localPhotoId)))]}}
}
const mediaSyncing=new Set();
async function uploadLocalMedia(meta,parent={}){
 if(!meta?.localPhotoId||!meta?.storagePath)return meta;
 if(isRemoteMeta(meta))return {...meta,url:'',localOnly:false,uploadPending:false};
 if(!navigator.onLine)return {...meta,url:'',localOnly:true,uploadPending:true};
 const saved=meta._blob?{blob:meta._blob}:await rgPhotoGet(meta.localPhotoId);
 if(!saved?.blob)return {...meta,url:'',localOnly:true,uploadPending:true,uploadError:'Copia local no disponible'};
 try{const storageRef=await uploadNeonFile(meta.storagePath,blobWithType(saved.blob,meta.name||saved.name),{...parent,name:meta.name||saved.name});return {...meta,_blob:undefined,url:'',storageRef,driveFileId:'',driveUrl:'',dataUrl:'',localOnly:false,uploadPending:false,uploadError:''};}
 catch(error){return {...meta,_blob:undefined,url:'',localOnly:true,uploadPending:true,uploadError:error.message||String(error)};}
}
async function remoteBlobFromMeta(meta){
 if(!meta)return null;
 // FINAL: el registro guarda solo la referencia; el contenido está en qualityEvidence.
 if(!meta.dataUrl&&(meta.remoteEvidenceId||meta.localPhotoId)){const d=qualityEvidence.find(x=>x!==meta&&((meta.remoteEvidenceId&&x.id===meta.remoteEvidenceId)||(meta.localPhotoId&&x.localPhotoId===meta.localPhotoId)));if(d&&(d.dataUrl||d.storageRef||d.driveFileId))return remoteBlobFromMeta({...d,remoteEvidenceId:'',localPhotoId:''})}
 const embedded=meta.dataUrl||meta.dataURL||meta.base64||meta.content||meta.data||(typeof meta.url==='string'&&meta.url.startsWith('data:')?meta.url:'')||'';if(typeof embedded==='string'&&embedded){try{if(embedded.startsWith('data:')){const r=await fetch(embedded);return await r.blob()}const raw=embedded.replace(/^data:[^;]+;base64,/,''),bin=atob(raw),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new Blob([u],{type:meta.type||meta.mimeType||'application/octet-stream'})}catch(error){console.warn('Evidencia embebida histórica',error)}}
 if(meta.storageRef?.startsWith('neon:')&&navigator.onLine)return downloadNeonFile(meta.storageRef);
 return null;
}
async function syncRecordMedia(record){
 if(!record?.id||mediaSyncing.has(`record:${record.id}`))return;
 // h4: no subir evidencias de un registro aún no confirmado (Firestore exige que exista); flushPending lo hace al confirmarlo.
 if(record._pending)return;
 const pendingMedia=(record.evidencias||[]).some(e=>e?.localPhotoId&&!isRemoteMeta(e));if(!pendingMedia)return;
 mediaSyncing.add(`record:${record.id}`);
 try{
  const evidencias=[];let changed=false;
  for(const item of record.evidencias||[]){const next=await syncEvidenceMeta('qualityRecords',record.id,item,{label:item.label,section:item.section,item:item.item});evidencias.push(next);if(JSON.stringify(next)!==JSON.stringify(item))changed=true}
  if(!changed)return;
  // No reescribir el registro operativo para completar medios: evita cambiar autor/fecha
  // y respeta registros ajenos/anulados. La asociación remota se resolverá en colección de evidencias.
  record.evidencias=evidencias; local.set('acsa_records',records);
  renderRecords();pendingStatus();
 }finally{mediaSyncing.delete(`record:${record.id}`)}
}
async function syncRequirementMedia(req){
 if(!req?.id||!req.archivo||mediaSyncing.has(`req:${req.id}`))return;
 if(evidenceFor('qualityRequirements',req.id).length)return;
 mediaSyncing.add(`req:${req.id}`);
 try{const archivo=await syncEvidenceMeta('qualityRequirements',req.id,req.archivo,{label:'FT / requisito'});req.archivo=archivo;local.set('acsa_requirements',requirements);renderRequirements();pendingStatus()}finally{mediaSyncing.delete(`req:${req.id}`)}
}
async function syncLifeMedia(item){
 if(!item?.id||mediaSyncing.has(`life:${item.id}`))return;
 const pendingMedia=(item.fotos||[]).some(f=>f?.localPhotoId&&!evidenceFor('vidaUtilLevantamientos',item.id).some(e=>e.id===evidenceId('vidaUtilLevantamientos',item.id,f.localPhotoId)));if(!pendingMedia)return;
 mediaSyncing.add(`life:${item.id}`);
 try{const fotos=[];for(const photo of item.fotos||[])fotos.push(await syncEvidenceMeta('vidaUtilLevantamientos',item.id,photo,{label:'Levantamiento vida útil'}));item.fotos=fotos;local.set('acsa_life_levantamientos',lifeLevantamientos);renderLevantamientoHistory();pendingStatus()}finally{mediaSyncing.delete(`life:${item.id}`)}
}
async function syncPendingMedia(){
 if(!currentUser||!navigator.onLine)return;
 const tasks=[...records.map(x=>()=>syncRecordMedia(x)),...requirements.map(x=>()=>syncRequirementMedia(x)),...lifeLevantamientos.map(x=>()=>syncLifeMedia(x)),...aqlInspections.map(x=>()=>syncAqlMedia(x))];
 let failure=null;
 for(const run of tasks){try{await run()}catch(error){failure=failure||error;console.warn('Respaldo de evidencia pendiente',error)}}
 if(failure){pendingStatus('Algunas evidencias siguen pendientes de respaldo remoto. Se reintentará automáticamente.');scheduleSyncRetry()}
}

async function queueEvidenceRetirement(ev,reason,{status='retirada',scope=''}={}){
 if(!ev||!currentUser)return;
 const auditId=`${ev.id}__retire__${Date.now()}`;const retirement={status,removedBy:currentUser.email||'',removeReason:String(reason||'').trim(),lastAuditId:auditId};
 const audit={id:auditId,entityCollection:'qualityEvidence',entityId:String(ev.id),action:'retiro de evidencia',atClient:new Date().toISOString(),byUid:currentUser.uid,by:currentUser.email||'',byName:currentUser.displayName||currentUser.email||'',role:String(currentRole||'calidad').toLowerCase(),fromState:String(ev.status||'respaldada'),toState:status,...(scope?{scope}:{}),evidenceName:String(ev.name||'').slice(0,1000),evidenceLabel:String(ev.label||'').slice(0,1000),reason:String(reason||'').trim().slice(0,1000)};
 Object.assign(ev,retirement);
 const queued=(await pending(currentUser.uid)).find(j=>j.collection==='qualityEvidence'&&j.id===ev.id);
 const payload=queued?{...queued.payload,...retirement,_atomicAudit:audit}:{...retirement,_atomicAudit:audit};
 await enqueue(currentUser.uid,'qualityEvidence',ev.id,payload);
}
async function enqueueAudit(entityCollection,entityId,action,extra={}){
 if(!currentUser)return;
 const id=`${Date.now()}_${Math.random().toString(36).slice(2,10)}`;
 const safeExtra={};
 for(const key of ['fromState','toState','evidenceName','evidenceLabel','reason','product','batch','result','authorizedBy','authorizedRole','scope'])if(extra[key]!=null)safeExtra[key]=String(extra[key]).slice(0,1000);
 const event={id,entityCollection:String(entityCollection),entityId:String(entityId),action,atClient:new Date().toISOString(),byUid:currentUser.uid,by:currentUser.email||'',byName:firmaActual()?.nombre||currentUser.displayName||currentUser.email||'',role:String(currentRole||'calidad').toLowerCase(),...safeExtra,...(firmaToken()?{_firma:firmaToken()}:{})};
 await enqueue(currentUser.uid,'qualityAudit',id,event);
}
function clearEvidenceInputs(form){if(!form)return;form.querySelectorAll('input[type="file"]').forEach(input=>{input.value='';try{renderPhotoSelection(input)}catch{}const count=form.querySelector(`[data-photo-for="${input.name}"]`);if(count)count.textContent=input.name==='adjuntos'?'Sin archivos':'Sin fotos'})}
async function saveRecord(type,data,form=null,opts={}){
 if(form||opts.askReason)await ensureFirma();
 // Edición manual de un registro existente: el motivo se pide antes de tomar la cola.
 if((form||opts.askReason)&&!opts.auditReason&&data?.id&&data.estado!=='Anulado'){const prev=records.find(x=>x.id===data.id);if(prev&&!prev._isNew){const f=dataFieldsChanged(prev,data);if(f.length){const m=await askChangeReason(f);if(m===null)throw new Error('Cambio no guardado: el motivo es obligatorio.');opts={...opts,auditReason:m}}}}
 const lockId=String(data?.id||'');
 return lockId?withRecordLock(lockId,()=>saveRecordUnlocked(type,data,form,opts)):saveRecordUnlocked(type,data,form,opts);
}
const RECORD_CONTINUITY_FIELDS=['evidenciasRetiradas','revisionEvidencia','historialRevisionEvidencia','conformado'];
// BRC 3.3 · Toda modificación de datos de un registro ya guardado exige motivo. Mismos campos de flujo que el servidor (data-policy).
const REASON_FREE_FIELDS=new Set(['revision','updatedAtServer','updatedBy','updatedByName','updatedAt','lastAuditId','revisionEvidencia','historialRevisionEvidencia','evidenciasRetiradas','conformado','anuladoPor','anuladoAt','motivoAnulacion','fechaAnulacion','observaciones','evidencias','_pending','_isNew','_needsServerCreated','createdAtServer']);
function dataFieldsChanged(prev,next){const same=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);return [...new Set([...Object.keys(prev||{}),...Object.keys(next||{})])].filter(k=>!REASON_FREE_FIELDS.has(k)&&!k.startsWith('_')&&!same(prev?.[k],next?.[k]))}
function askChangeReason(fields){return new Promise(resolve=>{
 const d=document.createElement('dialog');d.className='confirm-dialog reason-dialog';
 d.innerHTML=`<form method="dialog"><h3>Motivo del cambio</h3><p class="muted">El registro ya estaba guardado. Por BRC, toda corrección queda en el historial con su motivo.</p>${fields.length?`<p class="reason-fields">Campos modificados: <b>${fields.slice(0,8).map(esc).join(', ')}${fields.length>8?'…':''}</b></p>`:''}<label>Motivo<textarea name="m" rows="3" maxlength="1000" required placeholder="Ej.: error de digitación en la humedad; se corrige según ficha"></textarea></label><p class="reason-err" role="alert"></p><div class="reason-actions"><button type="button" class="secondary" data-c>Cancelar</button><button type="submit" class="primary">Guardar con motivo</button></div></form>`;
 document.body.appendChild(d);const done=v=>{try{d.close()}catch{}d.remove();resolve(v)};
 d.querySelector('[data-c]').onclick=()=>done(null);d.addEventListener('cancel',e=>{e.preventDefault();done(null)});
 d.querySelector('form').onsubmit=e=>{e.preventDefault();const v=e.target.m.value.trim();if(v.length<5){d.querySelector('.reason-err').textContent='Escribe el motivo (mínimo 5 letras).';return}done(v)};
 d.showModal();setTimeout(()=>d.querySelector('textarea').focus(),50);
})}
async function saveRecordUnlocked(type,data,form=null,opts={}){
 if(!currentUser)throw new Error('Inicie sesión antes de guardar.');
 requireWriteAccess();
 if(data?.estado==='Anulado'&&!(opts.softDelete&&data.eliminado===true))requireAuthorizationRole();
 if(data?.lifeException)requireAuthorizationRole();
 const id=data.id||uid(),cleanData=stripExportOvFields({...data});
 const previous=records.find(x=>x.id===id);if(previous?.type==='despacho'&&previous?.estado==='Despachado')throw new Error('Un despacho ya Despachado es inmutable. Para corregirlo debe crear un nuevo registro de corrección, sin sobrescribir el original.');if(previous?.estado==='Anulado'&&!(opts.restore&&previous.eliminado===true&&canCurrentUserAuthorize()))throw new Error('Un registro anulado es inmutable.');
 // AUD-C02 (22-10-2026): si existe un envío aún no confirmado para este registro, la nueva edición
 // lo reemplaza en la cola. Debe conservar la revisión y la transición que el servidor aún no conoce;
 // de lo contrario se envía create con revision 2 (o update con salto de revisión) y Firestore lo rechaza siempre.
 // FINAL: las fotos nuevas se procesan ANTES de leer la cola (antes había una espera en medio).
 const newEvidence=(await collectEvidence(type,id,form)).map(x=>opts.newEvidenceExtra?{...x,...Object.fromEntries(Object.entries(opts.newEvidenceExtra).filter(([,v])=>v!==''))}:x);clearEvidenceInputs(form);
 return withQueueLock(async()=>{
 const queuedJob=(await pending(currentUser.uid)).find(j=>j.collection==='qualityRecords'&&j.id===id);
 const queuedAudit=queuedJob?.payload?._atomicAudit||null;
 if(cleanData.estado==='Anulado'&&(!previous||queuedAudit?.action==='creación'))throw new Error('El registro aún no está confirmado en Firebase. Sincronice antes de anularlo.');
 const nowIso=new Date().toISOString();const byName=currentUser.displayName||cleanData.realizadoPor||currentUser.email||'';
 const revision=queuedAudit?Number(queuedAudit.entityRevision):(previous?Number(previous.revision||0)+1:1);
 const fromState=queuedAudit?String(queuedAudit.fromState||''):(previous?.estado||'');
 const auditId=`${id}__r${revision}`;const action=(!previous||queuedAudit?.action==='creación')?'creación':cleanData.estado==='Anulado'?'anulación':fromState!==cleanData.estado?'cambio_estado':'actualización';
 const audit={id:auditId,entityCollection:'qualityRecords',entityId:id,entityRevision:revision,action,atClient:nowIso,byUid:currentUser.uid,by:currentUser.email||'',byName,role:String(currentRole||'calidad').toLowerCase(),fromState,toState:cleanData.estado||'',reason:String(cleanData.motivoAnulacion||cleanData.lifeException?.reason||'').slice(0,1000)};
 const rec={...cleanData,id,type,revision,lastAuditId:auditId,updatedAt:nowIso,updatedBy:currentUser.email||'',updatedByName:byName,_isNew:previous?previous._isNew===true:true,_needsServerCreated:previous?(!previous.createdAtServer&&previous._needsServerCreated!==false):false};
 if(previous){if(Object.prototype.hasOwnProperty.call(previous,'createdAt'))rec.createdAt=previous.createdAt;if(Object.prototype.hasOwnProperty.call(previous,'createdBy'))rec.createdBy=previous.createdBy;if(Object.prototype.hasOwnProperty.call(previous,'ownerUid'))rec.ownerUid=previous.ownerUid;if(Object.prototype.hasOwnProperty.call(previous,'auditTrail'))rec.auditTrail=previous.auditTrail;}else{rec.createdAt=cleanData.createdAt||nowIso;rec.createdBy=cleanData.createdBy||currentUser.email||'';rec.ownerUid=currentUser.uid;}
 rec.evidencias=(Array.isArray(opts.evidencias)?[...opts.evidencias,...newEvidence]:previous?[...(previous.evidencias||[]),...newEvidence]:newEvidence).map(evidenceMetaOnly);
 // Un guardado desde el formulario no trae el historial de archivos ni la revisión: se conservan del registro.
 if(previous)for(const k of RECORD_CONTINUITY_FIELDS)if(!Object.prototype.hasOwnProperty.call(data,k)&&Object.prototype.hasOwnProperty.call(previous,k))rec[k]=previous[k];
 delete rec._pending;
 if(RECORD_CONFORME_STATES.includes(rec.estado)||previous?.conformado===true)rec.conformado=true;
 if(opts.auditReason&&!audit.reason)audit.reason=String(opts.auditReason).slice(0,1000);
 {const t=firmaToken();if(t){audit._firma=t;audit.byName=firmaActual()?.nombre||audit.byName}}
 if(!audit.reason&&previous&&['actualización','cambio_estado'].includes(action)&&dataFieldsChanged(previous,rec).length)audit.reason=`Actualización automática del sistema (${type})`;
 await enqueue(currentUser.uid,'qualityRecords',id,{...rec,_atomicAudit:audit});
 rec._pending=true;const ix=records.findIndex(x=>x.id===id);if(ix>=0)records[ix]=rec;else records.unshift(rec);
 try{local.set('acsa_records',records)}catch(error){console.warn('Registro recuperable desde la cola local.',error)}
 return rec;
 }).then(async rec=>{
 pendingStatus();renderAll();
 // Intentar confirmar inmediatamente la escritura, sin requerir aprobación manual.
 // Si no hay red, mantener la cola local intacta y mostrar estado real.
 // 23-10-2026: las evidencias se respaldan DESPUÉS de que el registro existe en Firebase (las reglas lo exigen);
 // flushPending dispara syncRecordMedia al confirmar el registro.
 if(cloudReady&&navigator.onLine){
  await Promise.race([flushPending(),new Promise(resolve=>setTimeout(resolve,3500))]);
 }else{void flushPending()}
 return rec;
 });
}
function saveNotice(rec,label){return `${label}: ${rec._pending?'guardado en este equipo; aún no sincronizado en la nube. El sistema reintentará automáticamente.':'guardado y sincronizado correctamente.'}${(rec.evidencias||[]).some(e=>e.localOnly)?' Las fotografías sin respaldo permanecen solo en este equipo.':''}`}
function validateReceptionDraft(data){
 for(const [field,value] of Object.entries(data)){
  if(value===''||value==null)continue;
  const rg001=data.kind==='rg-cl-001'&&/^rg001_(?:size_|ext_|color_|defect_|clarity_|pesoMuestra$|pesoPepaMedido$|pesoCascaraMedido$|humedadInicial$|humedadFinal$|mariposasKilo$|mariposasXs$|indicadorSinRotulo$)/.test(field);
  const rg063=data.kind==='rg-cl-063'&&(RG063_DEFECTS.some(([name])=>name===field)||RG063_INSECTO.some(([name])=>name===field)||/^unidades(?:100g|Onza)(?:_[1-5])?$/.test(field)||(field.startsWith('pesaje')&&field.includes('Peso')));
  if(!rg001&&!rg063)continue;
  const n=Number(String(value).replace(',','.'));
  if(!Number.isFinite(n)||n<0)throw new Error('Valor numérico inválido en '+field);
  const percentage=rg001?/humedad|mariposasXs|indicadorSinRotulo/i.test(field):(RG063_DEFECTS.some(([name])=>name===field)||RG063_INSECTO.some(([name])=>name===field));
  if(percentage&&n>100)throw new Error('El porcentaje no puede superar 100 en '+field);
  data[field]=n;
 }
 if(data.kind===NSC_KIND){Object.assign(data,nscNormalize(data));return}
 if(!['rg-cl-001','rg-cl-063'].includes(data.kind))validateReception(data);
}
function validateReception(data){
 if(data.kind==='rg-cl-001'){
  if(!String(data.proveedor||'').trim()||!String(data.fecha||'').trim()||!String(data.rg001_recepcion||'').trim())throw new Error('Complete PRODUCTOR, FECHA y N° RECEPCIÓN de RG-CL-001.');
  const numericFields=/^rg001_(?:size_|ext_|color_|defect_|clarity_|pesoMuestra$|pesoPepaMedido$|pesoCascaraMedido$|humedadInicial$|humedadFinal$|mariposasKilo$|mariposasXs$|indicadorSinRotulo$)/;
  for(const [key,value] of Object.entries(data))if(numericFields.test(key)&&value!==''&&value!=null){
   const n=Number(String(value).replace(',','.'));
   if(!Number.isFinite(n)||n<0)throw new Error(`${key}: ingrese un número válido no negativo.`);
   if(/humedad|mariposasXs|indicadorSinRotulo/i.test(key)&&n>100)throw new Error(`${key}: el porcentaje no puede superar 100.`);
   data[key]=n;
  }
  return;
 }
 if(data.kind==='rg-cl-063'){
  for(const key of ['productor','fecha','producto','lote','condicion'])if(!String(data[key]||'').trim())throw new Error('Complete PRODUCTOR, FECHA, PRODUCTO, LOTE y CONDICIÓN en RG-CL-063.');
  for(const [key,value] of Object.entries(data))if(RG063_DEFECTS.some(([field])=>field===key)&&value!==''&&value!=null){const n=Number(String(value).replace(',','.'));if(!Number.isFinite(n)||n<0||n>100)throw new Error(`${key}: ingrese un porcentaje entre 0 y 100.`);data[key]=n}
  for(const [key,value] of Object.entries(data))if(key.startsWith('pesaje')&&key.includes('Peso')&&value!==''&&value!=null){const n=Number(String(value).replace(',','.'));if(!Number.isFinite(n)||n<0)throw new Error(`${key}: el peso debe ser igual o mayor que cero.`);data[key]=n}
  return;
 }
 for(const key of ['fecha','proveedor','producto','lote','fechaElaboracion','fechaVencimiento'])if(!String(data[key]||'').trim())throw new Error('Complete los campos obligatorios de recepción.');
 if(data.fechaElaboracion&&data.fechaVencimiento&&data.fechaVencimiento<=data.fechaElaboracion)throw new Error('La fecha de vencimiento debe ser posterior a la fecha de elaboración.');
 for(const key of ['cantidadEsperada','cantidadRecibida']){if(data[key]!==''&&data[key]!=null){const n=Number(String(data[key]).replace(',','.'));if(!Number.isFinite(n)||n<0)throw new Error('Las cantidades de recepción deben ser números iguales o mayores que cero.');data[key]=n;}}
}
function validateDispatch(data){
 if(!data.id&&data.estado!=='Pendiente')throw new Error('Un despacho nuevo debe guardarse primero como Pendiente. Luego puede pasar por Revisión/Aprobado/Despachado con trazabilidad.');
 if(!data.items?.length)throw new Error('Agregue al menos un ítem.');
 for(const [i,it] of data.items.entries()){
  if(!it.producto.trim()||!it.lote.trim())throw new Error(`Ítem ${i+1}: complete producto y lote.`);
  const qty=Number(String(it.cantidad).replace(',','.'));
  if(!Number.isFinite(qty)||qty<=0)throw new Error(`Ítem ${i+1}: la cantidad debe ser mayor que cero.`);
  if(it.elaboracion&&it.vencimiento&&it.vencimiento<=it.elaboracion)throw new Error(`Ítem ${i+1}: vencimiento debe ser posterior a elaboración.`);
 }
 if(['Aprobado','Despachado'].includes(data.estado)){
  if(data.items.length>3)throw new Error('No se puede liberar un despacho con más de 3 ítems en un solo registro. Divídalo para mantener la validación de seguridad de Firestore.');
  const nc=data.items.find((it)=>it.resultado!=='Conforme');if(nc)throw new Error('No se puede liberar: todos los ítems deben estar Conforme.');
  if(!String(data.cliente||'').trim())throw new Error('No se puede liberar: falta cliente.');
  if(!String(data.documentoFinal||data.documento||'').trim())throw new Error('No se puede liberar: falta factura o guía.');
  if(!String(data.condiciones||'').trim())throw new Error('No se puede liberar: faltan condiciones de transporte.');
  if(!String(data.revisadoPor||'').trim())throw new Error('No se puede liberar: indique quién revisó el despacho.');
  if(data.kind==='nacional'){
   if(!String(data.ovNumero||'').trim())throw new Error('No se puede liberar: falta N° de OV.');
   const invalidAql=data.items.find((it)=>!String(it.aqlInspectionId||'').trim()||it.aqlResultado!=='ACEPTAR');if(invalidAql)throw new Error('No se puede liberar: cada ítem nacional debe estar vinculado a una inspección AQL guardada y ACEPTADA.');
  }
  if(data.kind==='exportacion'){
   const weights=data.controlPesos||[];if(!weights.length||weights.some(w=>!(Number(w.peso)>0)||w.resultado!=='Cumple'))throw new Error('No se puede liberar exportación: el control de peso debe estar completo y conforme.');
  }
  if(data.items.some(it=>!String(it.elaboracion||'').trim()||!String(it.vencimiento||'').trim()))throw new Error('No se puede liberar: faltan fechas de elaboración/vencimiento de etiqueta.');
 }
 if(data.estado==='Anulado'&&!data.motivoAnulacion?.trim())throw new Error('Indique el motivo de anulación.');
}
// AUD-C01 (22-10-2026): un formulario puede conservar el id de un registro anterior (tras "Descargar Excel"
// o "Editar"). Se limpia al guardar o al volver al selector, y se pide confirmación si el lote cambia,
// para que un registro oficial no sea reemplazado en silencio por los datos de otro lote.
function clearRecordId(form){const el=form?.elements?.id;if(el){el.value='';el.removeAttribute('value')}}
function confirmRecordIdentity(data){
 if(!data?.id)return;
 const prev=records.find(r=>String(r.id)===String(data.id));if(!prev)return;
 const before=String(prev.lote||prev.ovNumero||'').trim(),after=String(data.lote||data.ovNumero||'').trim();
 if(before&&after&&before!==after&&!confirm(`Este formulario está abierto sobre el registro existente del lote/OV "${before}". Guardar ahora lo cambiaría a "${after}" y reemplazaría su contenido.\n\nAceptar: modificar ese registro (queda en auditoría).\nCancelar: no guardar; use “Cambiar sección” para iniciar un registro nuevo.`))throw new Error('Guardado cancelado para no reemplazar el registro del lote '+before+'.');
}
// 11-11-2026: el formulario invita a «Adjuntar Excel ya completado». Si lo adjuntado es el LIBRO RG-CL-001 / RG-CL-063
// (una pestaña por recepción) y el formulario está vacío, no se guarda un registro vacío con el Excel: se leen sus hojas
// con el mismo importador del dashboard (lotes, fechas, análisis), con su informe y su confirmación.
// 25-11-2026 · RG-CL-048 (NSC): importa el libro Excel; una hoja = una recepción. Las hojas sin lote se identifican
// con el lote que indique Calidad o, si se deja vacío, con «S/L <pestaña>». La condición R se conserva como Rechazado.
async function importNscFile(file){
 const status=$('#nscImportStatus');const say=t=>{if(status)status.textContent=t};
 try{
  if(!window.JSZip)throw new Error('No se cargó el lector de Excel. Abra la app con conexión.');
  say('Leyendo '+file.name+'…');
  const book=await readXlsx(await file.arrayBuffer(),window.JSZip);
  const found=[],skipped=[];
  for(const name of book.SheetNames){const p=parseNscSheet(book.Sheets[name],XLSX_LITE,name);if(p.record)found.push(p.record);else skipped.push(`${name}: ${p.skipped}`)}
  if(!found.length)throw new Error('El archivo no tiene hojas RG-CL-048 con resultados.'+(skipped.length?'\n'+skipped.join('\n'):''));
  for(const r of found){if(r.lote)continue;
   const v=prompt(`Hoja «${r.hoja}» (${r.producto||'NSC'}, ${r.fecha||'sin fecha'}) no tiene N° de lote.\n\nEscriba el lote, o deje vacío para identificarla como «S/L ${r.hoja}».`,'');
   if(v===null)return say('Importación cancelada.');
   r.lote=String(v).trim()||`S/L ${r.hoja}`;r.alertas=(r.alertas||[]).filter(a=>!/Sin N° de lote/.test(a));if(!String(v).trim())r.alertas.push('Sin N° de lote en la planilla: identificada por la pestaña')}
  const existing=new Set(records.filter(x=>x.kind===NSC_KIND&&x.estado!=='Anulado').map(nscKey));
  const nuevos=found.filter(r=>!existing.has(nscKey(r))),repetidos=found.length-nuevos.length;
  const resumen=nuevos.map(r=>`• ${r.hoja} · lote ${r.lote} · ${r.producto||''}${r.condicion==='R'?' · RECHAZADO':''}`).join('\n');
  if(!nuevos.length)return say(`Las ${found.length} hojas ya estaban importadas. No se duplicó nada.`);
  if(!confirm(`Se crearán ${nuevos.length} recepción(es) RG-CL-048${repetidos?` (${repetidos} ya existían y se omiten)`:''}:\n\n${resumen}\n\n¿Continuar?`))return say('Importación cancelada.');
  let ok=0;const fails=[];
  for(const r of nuevos){say(`Guardando ${ok+1} de ${nuevos.length}…`);
   try{const data=nscNormalize({...r,proveedor:r.productor||'',estado:'Pendiente',origenImportacion:file.name.slice(0,200),alertas:(r.alertas||[]).slice(0,20)});await saveRecord('recepcion',{...data,type:'recepcion'});ok++}
   catch(e){fails.push(`${r.hoja}: ${e.message}`)}}
  say(`${ok} recepción(es) RG-CL-048 guardadas${repetidos?` · ${repetidos} ya existían`:''}${fails.length?` · ${fails.length} con error`:''}.`);
  if(fails.length)alert('No se guardaron:\n'+fails.join('\n'));
  renderAll();
 }catch(e){say('');alert('No se pudo importar el Excel RG-CL-048: '+e.message)}
}
async function excelBookIn(form,kind){
 const files=[...(form.elements.adjuntos?.files||[])].filter(f=>/\.xlsx$/i.test(f.name));if(!files.length||!window.JSZip)return null;
 for(const file of files){try{const buf=await file.arrayBuffer();
  // 16-11-2026: los dos libros con el lector propio (xlsx-lite), igual que sus importadores.
  const book=await readXlsx(buf,window.JSZip);let n=0;const lotes=[];
  for(const name of book.SheetNames){const p=kind==='rg-cl-001'?parseRg001Sheet(book.Sheets[name],XLSX_LITE,name):parseRg063Sheet(book.Sheets[name],XLSX_LITE,name);
   const ok=kind==='rg-cl-001'?p.valid:p.rows?.some(r=>!r.needsFix);if(ok){n++;const l=kind==='rg-cl-001'?p.data.lote:p.rows[0].lote;if(l&&!lotes.includes(l))lotes.push(l)}}
  if(n)return {file,n,lotes}}catch(e){console.warn('Excel adjunto no legible como libro',e)}}
 return null}
const formEmptyLot=(data,kind)=>kind==='rg-cl-001'?!String(data.rg001_recepcion||data.lote||'').trim():!String(data.lote||'').trim();
function sendToImporter(kind,file){openReceptionDashboard(kind);const input=kind==='rg-cl-001'?$('#rgAnalyticsFile'):$('#rg063File');if(!input)throw new Error('No está el importador en esta versión');
 if(kind==='rg-cl-063')$('#rg063AnalyticsPanel .rgd-import')?.setAttribute('open','');const dt=new DataTransfer();dt.items.add(file);input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}))}
async function submitRecord(event,type){
 event.preventDefault();const form=event.target;if(form.dataset.saving)return;
 if(type==='recepcion'&&['rg-cl-001','rg-cl-063'].includes(form.elements.kind?.value)){const kind=form.elements.kind.value;
  if(formEmptyLot(formPlain(form),kind)){const book=await excelBookIn(form,kind);
   if(book){const code=kind==='rg-cl-001'?'RG-CL-001':'RG-CL-063';
    if(confirm(`El Excel «${book.file.name}» es el libro ${code}: trae ${book.n} recepción(es) con análisis${book.lotes.length?` (lotes ${book.lotes.slice(-6).join(', ')}${book.lotes.length>6?'…':''})`:''}.\n\nSe leerán todas sus hojas en el dashboard y el libro, en vez de guardar un registro vacío con el archivo adjunto. ¿Continuar?`)){
     try{form.reset();clearRecordId(form);sendToImporter(kind,book.file)}catch(e){alert('No se pudo abrir el importador: '+e.message)}return}}}}
 const buttons=$$('button[type="submit"]',form);form.dataset.saving='true';buttons.forEach(b=>b.disabled=true);
 try{
  const data=stripExportOvFields(formPlain(form));
  if(type==='recepcion'){
   // El registro incompleto se conserva como borrador; nunca se libera automáticamente.
   // Controles completos se exigirán en la etapa de aprobación, no al guardar borrador.
   if(data.kind==='rg-cl-001'){
    data.rg001_jefeSeccion='CRISTINA PARRAGUEZ';data.rg001_revisadoPor='GERALDINE ZAMORANO';
    const control=calculateRg001(data);
    if(control.sampleWeight>0&&control.kernelWeight>0&&control.kernelWeight<=control.sampleWeight){
     data.rg001_pesoPepaMedido=control.kernelWeight;data.rg001_pesoCascaraMedido=control.shellWeight;
    }
    data.producto='Nuez con Cáscara Seca';data.lote=data.rg001_recepcion||'';
   }
   if(data.kind==='rg-cl-063'||data.kind===NSC_KIND)data.proveedor=data.productor||data.proveedor||'';
   // AUD-A01 (22-10-2026): solo los formularios oficiales RG-CL-001/063 quedan como borrador Pendiente
   // (así lo exigen las reglas). Las recepciones generales respetan el estado elegido por Calidad,
   // que Firestore valida con receptionTransitionAllowed().
   if(['rg-cl-001','rg-cl-063',NSC_KIND].includes(data.kind)||!data.estado)data.estado='Pendiente';
   validateReceptionDraft(data);
  }
  if(type==='despacho'){
   data.items=itemData();if(data.kind==='exportacion')data.controlPesos=weightData();validateDispatch(data);
   const alerts=lifeAlertsForDispatch();
   // La excepción solo cubre los ítems que se autorizaron; un ítem nuevo o modificado vuelve a pedirla.
   const covered=a=>['administrador'].includes(String(lifeException?.authorizedRole||'').toLowerCase())&&lifeException?.items?.some(x=>x.producto===a.producto&&x.lote===a.lote&&String(x.vidaUtil)===String(a.vidaUtil)&&String(x.vidaMin)===String(a.vidaMin));
   if(['Aprobado','Despachado'].includes(data.estado)&&alerts.length&&!alerts.every(covered)){lifeException=null;showLifeAlert(alerts);return}
   if(!alerts.length)lifeException=null;
   if(['Aprobado','Despachado'].includes(data.estado)&&$('#releaseChecklist').dataset.complete!=='true')throw new Error('No se puede liberar el despacho: existen controles pendientes. Complete el checklist antes de aprobar o despachar.');
   data.lifeException=lifeException;
  }
  confirmRecordIdentity(data);
  const rec=await saveRecord(type,data,form);
  // A committed local record survives a failed or delayed cloud draft cleanup.
  void clearDraft(type==='recepcion'?(data.kind==='rg-cl-001'?'draft_recepcion_rg001':data.kind==='rg-cl-063'?'draft_recepcion_rg063':data.kind===NSC_KIND?'draft_recepcion_nsc':'draft_recepcion'):`draft_${type}`);
  alert(saveNotice(rec,type==='despacho'?'Despacho':'Recepción'));
  // AUD-C01: form.reset() no limpia inputs ocultos; sin esto el siguiente registro nuevo sobrescribía al anterior.
  const kind=data.kind;form.reset();clearRecordId(form);
  if(type==='despacho'){lifeException=null;$('#items').innerHTML='';addItem();$('#weightRows').innerHTML='';setDispatchKind(kind);updateWeightControl()}
  else{if(kind==='rg-cl-001')updateRg001Results(form);if(kind==='rg-cl-063')$('#rg063Form [data-rg063-total]').textContent='0,0%';setReceptionKind(kind)}
  setDefaultDates();go('registros');
 }catch(error){alert('No fue posible guardar: '+error.message)}
 finally{delete form.dataset.saving;buttons.forEach(b=>b.disabled=false)}
}
$('#recepcionForm').onsubmit=e=>submitRecord(e,'recepcion');
$('#rg001Form').noValidate=true;$('#rg001Form').onsubmit=e=>submitRecord(e,'recepcion');
$('#rg063Form').noValidate=true;$('#rg063Form').onsubmit=e=>submitRecord(e,'recepcion');
$('#nscForm').noValidate=true;$('#nscForm').onsubmit=e=>submitRecord(e,'recepcion');
$('#despachoForm').onsubmit=e=>submitRecord(e,'despacho');
$$('#despachoForm input[type="file"][name^="fotos"]').forEach(inp=>inp.addEventListener('change',()=>{const el=$(`[data-photo-for="${inp.name}"]`);if(el)el.textContent=inp.files.length?`${inp.files.length} foto(s) seleccionada(s)`:'Sin fotos'}));

$('#recepUseAql').onclick=()=>go('aql');
function initAql(){
 const values=['0',...(NCH?.aqls||[]).filter(a=>Number(a)<=10)];
 for(const id of ['aqlCritical','aqlMajor','aqlMinor'])$('#'+id).innerHTML=values.map(a=>`<option value="${a}">${a==='0'?'0 · tolerancia cero (criterio interno)':a}</option>`).join('');
 $('#aqlCritical').value='0';$('#aqlMajor').value='2.5';$('#aqlMinor').value='4.0';
 renderAqlHistory();
}
function aqlCounts(){return {critical:$('#aqlCriticalFound').value,major:$('#aqlMajorFound').value,minor:$('#aqlMinorFound').value}}
function planCard(id,plan,decision){
 const el=$(id); if(!el)return;
 el.innerHTML=`<span>Muestra <b>${plan.sample}</b></span><span>Ac <b>${plan.ac}</b></span><span>Re <b>${plan.re}</b></span><span class="${decision==='ACEPTAR'?'ok':decision==='RECHAZAR'?'bad':''}">${decision}</span>`+
 (plan.adjusted?`<small>Tabla → código ${esc(plan.sourceLetter)}</small>`:'')+(plan.fullInspection?'<small>Inspección del 100% del lote</small>':'');
}
function applySavedAqlToDispatch(row){
 if(!row?.id||row.overall!=='ACEPTAR')return alert('Solo se puede vincular una inspección AQL guardada y ACEPTADA.');
 if($('#despachoForm [name="kind"]')?.value==='exportacion')return alert('AQL se mantiene separado del despacho de exportación.');
 const txt=`AQL guardado · ${row.product||''} · Lote ${row.batch||''} · ${row.overall}`;
 let applied=0;
 $$('#items .item').forEach(el=>{const product=$('[data-f="producto"]',el)?.value?.trim()||'',batch=$('[data-f="lote"]',el)?.value?.trim()||'';if(product===String(row.product||'').trim()&&batch===String(row.batch||'').trim()){$('[data-f="aql"]',el).value=txt;$('[data-f="aqlInspectionId"]',el).value=row.id;$('[data-f="aqlResultado"]',el).value='ACEPTAR';applied++;}});
 if(!applied)return alert('No hay ítems en el despacho con el mismo Producto y Lote de esta inspección AQL.');
 updateRelease();go('despacho');alert(`AQL vinculado a ${applied} ítem(s) coincidente(s).`);
}
function calculateAql(){
 const box=$('#aqlResult');lastAql=null;box.textContent='';
 const raw=String($('#aqlLot').value).trim(),lot=/^\d+$/.test(raw)?Number(raw):NaN;
 if(!Number.isSafeInteger(lot)||lot<2){box.textContent='Ingrese el tamaño del lote para calcular la muestra.';return}
 try{
  const input={lot,level:$('#aqlLevel').value,type:$('#aqlType').value,critical:$('#aqlCritical').value,major:$('#aqlMajor').value,minor:$('#aqlMinor').value};
  const plans=resolveAqlInspection(NCH,input), result=decideAqlInspection(plans,aqlCounts());
  planCard('#aqlCriticalPlan',plans.critical,result.decisions.critical);planCard('#aqlMajorPlan',plans.major,result.decisions.major);planCard('#aqlMinorPlan',plans.minor,result.decisions.minor);
  const samples=[plans.critical.sample,plans.major.sample,plans.minor.sample],maxSample=Math.max(...samples);
  lastAql={...input,plans,counts:aqlCounts(),...result,maxSample,calculatedAt:new Date().toISOString()};
  box.innerHTML=`<div class="aql-summary"><div><small>Código</small><strong>${esc(plans.major.letter)}</strong></div><div><small>Muestra a revisar</small><strong>${maxSample}</strong></div><div><small>Resultado</small><strong class="${result.overall==='ACEPTAR'?'ok':result.overall==='RECHAZAR'?'bad':''}">${result.overall}</strong></div></div><p>El lote se acepta solo cuando las tres categorías quedan dentro de sus respectivos puntos de aceptación.</p>${aqlSwitchNote(input.type)}<div class="row"><button id="useAqlDispatch" class="secondary" type="button">Usar en despacho</button><button id="useAqlRecep" class="secondary" type="button">Usar en recepción</button></div>`;
  const txt=`AQL · Lote ${lot} · Nivel ${input.level} · ${input.type} · Crítico ${input.critical} Ac${plans.critical.ac}/Re${plans.critical.re} · Mayor ${input.major} Ac${plans.major.ac}/Re${plans.major.re} · Menor ${input.minor} Ac${plans.minor.ac}/Re${plans.minor.re} · ${result.overall}`;
  $('#useAqlDispatch').onclick=()=>alert('Guarde primero la inspección AQL. Luego use “Usar en despacho” desde el historial para vincular una inspección inmutable al ítem correcto.');
  $('#useAqlRecep').onclick=()=>{$('#recepcionForm [name="aqlResumen"]').value=txt;go('recepcion')};
 }catch(error){box.textContent=error.message}
}
function aqlSwitchNote(selectedType){
 const id=aqlIdentity(),norm=v=>String(v||'').trim().toLowerCase();
 if(!id.product||!id.party)return '<p class="aql-switch"><b>Reglas de cambio:</b> indique producto y proveedor/cliente para evaluar el historial (NCh 44 / ISO 2859-1, cláusula 9).</p>';
 const history=aqlInspections.filter(x=>norm(x.product)===norm(id.product)&&norm(x.party)===norm(id.party)).sort((a,b)=>String(a.calculatedAt||a.savedAt||'').localeCompare(String(b.calculatedAt||b.savedAt||'')));
 const rec=recommendInspectionSwitch(history),warn=rec.recommended!==selectedType;
 return `<p class="aql-switch${warn?' bad':''}"><b>Reglas de cambio (${history.length} lote(s) previos):</b> ${esc(rec.reason)}${warn?` Tipo seleccionado: ${esc(selectedType)}.`:''}</p>`;
}
function aqlIdentity(){return {product:$('#aqlProduct')?.value.trim()||'',batch:$('#aqlBatch')?.value.trim()||'',party:$('#aqlParty')?.value.trim()||'',document:$('#aqlDocument')?.value.trim()||'',observations:$('#aqlObservations')?.value.trim()||''}}
async function collectAqlEvidence(id){
 const out=[];for(const file of [...($('#aqlEvidence')?.files||[])]){const prepared=await prepareRgPhoto(file),localPhotoId=await rgPhotoPut(prepared,id,'Evidencia AQL','aql');out.push({name:prepared.name,type:prepared.type,size:prepared.size,localPhotoId,storagePath:`aql/${id}/${clean(prepared.name)}`,localOnly:true,uploadPending:true,driveFileId:'',driveUrl:'',label:'Evidencia AQL'})}return out;
}
async function syncAqlMedia(item){
 if(!item?.id)return;let changed=false;const evidence=[];for(const ev of item.evidence||[]){const next=await syncEvidenceMeta('aqlInspections',item.id,ev,{label:'Evidencia AQL'});evidence.push(next);if(JSON.stringify(next)!==JSON.stringify(ev))changed=true}if(changed){item.evidence=evidence;const i=aqlInspections.findIndex(x=>x.id===item.id);if(i>=0)aqlInspections[i]=item;local.set('acsa_aql_inspections',aqlInspections);renderAqlHistory();pendingStatus()}
}
async function retireAqlEvidence(id,index){
 const item=aqlInspections.find(x=>x.id===id),ev=item?.evidence?.[index];if(!item||!ev)return;
 alert('Las evidencias de una inspección AQL final son inmutables. Si existe una corrección, cree una nueva inspección AQL y conserve la original para trazabilidad.');
}
async function manageAqlEvidence(id){
 const item=aqlInspections.find(x=>x.id===id),evidence=item?.evidence||[];if(!evidence.length)return alert('Esta inspección no tiene evidencias activas.');
 const dlg=document.createElement('dialog');dlg.className='evidence-manager-dialog';dlg.innerHTML=`<div class="dialog-head"><div><b>Evidencias AQL</b><small>${esc(item.product||'')} · ${esc(item.batch||'')}</small></div><button type="button" class="secondary" data-close>Cerrar</button></div><div class="evidence-manager-list">${evidence.map((e,i)=>`<article><div><b>${esc(e.name||'Evidencia')}</b><small>Evidencia AQL</small></div><div class="row"><button type="button" class="secondary" data-open="${i}">Ver</button><button type="button" class="danger-outline" data-remove="${i}" disabled title="Evidencia AQL final inmutable">Inmutable</button></div></article>`).join('')}</div>`;document.body.appendChild(dlg);dlg.querySelector('[data-close]').onclick=()=>dlg.close();dlg.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openEvidenceItem(evidence[Number(b.dataset.open)]));dlg.querySelectorAll('[data-remove]').forEach(b=>b.onclick=async()=>{await retireAqlEvidence(id,Number(b.dataset.remove));dlg.close()});dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.showModal();
}
function renderAqlHistory(){
 const list=$('#aqlHistory');if(!list)return;const q=($('#aqlHistorySearch')?.value||'').trim().toLowerCase(),result=$('#aqlHistoryResult')?.value||'all';
 const rows=aqlInspections.filter(x=>(result==='all'||x.overall===result)&&[x.product,x.batch,x.party,x.document,x.lot].join(' ').toLowerCase().includes(q));
 list.innerHTML=rows.length?rows.slice().reverse().map(x=>`<article class="record-card"><div><b>${esc(x.product||'Inspección AQL')} · ${esc(x.batch||'Sin lote identificado')}</b><span>${esc(x.party||'')} ${x.document?'· '+esc(x.document):''}</span><span>${esc(x.dateLabel||'')} · lote de ${esc(x.lot)} unidades · Nivel ${esc(x.level)} · ${esc(x.type)}</span></div><div><b class="${x.overall==='ACEPTAR'?'ok':'bad'}">${esc(x.overall)}</b><span>Muestra ${esc(x.maxSample)} · Críticos ${esc(x.counts?.critical||0)} · Mayores ${esc(x.counts?.major||0)} · Menores ${esc(x.counts?.minor||0)}</span><span>${(x.evidence||[]).length} evidencia(s) · ${esc(x.user||'')}</span>${x.overall==='ACEPTAR'&&x.final===true?`<button type="button" class="secondary" data-aql-use="${esc(x.id)}">Usar en despacho</button>`:''}${(x.evidence||[]).length?`<button type="button" class="secondary" data-aql-evidence="${esc(x.id)}">Gestionar evidencias</button>`:''}</div></article>`).join(''):'<p class="muted">Aún no hay inspecciones AQL que coincidan con los filtros.</p>';$$('[data-aql-use]',list).forEach(b=>b.onclick=()=>applySavedAqlToDispatch(aqlInspections.find(x=>x.id===b.dataset.aqlUse)));$$('[data-aql-evidence]',list).forEach(b=>b.onclick=()=>manageAqlEvidence(b.dataset.aqlEvidence));
}
$('#aqlHistorySearch')?.addEventListener('input',renderAqlHistory);$('#aqlHistoryResult')?.addEventListener('change',renderAqlHistory);
$('#calcAql').onclick=calculateAql;
for(const id of ['aqlLot','aqlCriticalFound','aqlMajorFound','aqlMinorFound'])$('#'+id)?.addEventListener('input',calculateAql);
for(const id of ['aqlLevel','aqlType','aqlCritical','aqlMajor','aqlMinor'])$('#'+id)?.addEventListener('change',calculateAql);
function renderAqlEvidenceSelection(){
 const input=$('#aqlEvidence'),box=$('#aqlEvidencePreview'),count=$('[data-photo-for="aqlEvidence"]');if(!input||!box)return;const files=[...(input.files||[])];if(count)count.textContent=files.length?`${files.length} archivo(s) seleccionado(s)`:'Sin archivos';
 box.innerHTML=files.map((f,i)=>{const preview=f.type?.startsWith('image/')?URL.createObjectURL(f):'';return `<span class="aql-evidence-chip">${preview?`<img src="${esc(preview)}" alt="${esc(f.name)}" data-aql-temp-preview>`:''}<b>${esc(f.name)}</b><small>${Math.max(1,Math.round(f.size/1024))} KB</small><button type="button" data-aql-file-remove="${i}" aria-label="Quitar ${esc(f.name)}">×</button></span>`}).join('');
 $$('[data-aql-temp-preview]',box).forEach(img=>img.onload=()=>URL.revokeObjectURL(img.src));
 $$('[data-aql-file-remove]',box).forEach(btn=>btn.onclick=()=>{const dt=new DataTransfer();files.forEach((f,i)=>{if(i!==Number(btn.dataset.aqlFileRemove))dt.items.add(f)});input.files=dt.files;renderAqlEvidenceSelection()});
}
$('#aqlEvidence')?.addEventListener('change',renderAqlEvidenceSelection);
async function saveAqlInspectionFinal(row,audit){
 if(!db||!cloudReady||!navigator.onLine)throw new Error('Para guardar una inspección AQL final se requiere conexión a Firebase. Puede calcularla sin conexión, pero no liberarla hasta guardarla en línea.');
 const email=currentUser.email||'';
 const rangeKey=String((window.NCH44_DATA?.ranges||[]).findIndex(r=>Number(row.lot)>=r.min&&Number(row.lot)<=r.max));
 if(rangeKey==='-1')throw new Error('Lote fuera de los rangos NCh 44.');
 const finalRow={...row,rangeKey,final:true,revision:1,user:email,ownerUid:currentUser.uid,createdAtServer:serverTimestamp(),updatedAtServer:serverTimestamp(),updatedBy:email};
 const finalAudit={...audit,entityRevision:1};
 const batch=writeBatch(db);
 batch.set(doc(db,'aqlInspections',row.id),finalRow);
 batch.set(doc(db,'qualityAudit',finalAudit.id),{...finalAudit,atServer:serverTimestamp()});
 await batch.commit();
 return {...row,rangeKey,revision:1,final:true,lastAuditId:finalAudit.id,_isNew:false,_pending:false};
}
$('#saveAqlInspection').onclick=async()=>{
 calculateAql();if(!lastAql)return;
 if(lastAql.overall==='PENDIENTE')return alert('Ingrese los defectos encontrados en las tres categorías antes de guardar la inspección.');
 if(!currentUser)return alert('Inicie sesión antes de guardar la inspección.');
 try{requireWriteAccess()}catch(e){return alert(e.message)}
 if(!navigator.onLine||!cloudReady)return alert('Para guardar una inspección AQL final y utilizable en despachos se requiere conexión a Firebase. El cálculo puede hacerse sin conexión.');
 const identity=aqlIdentity();if(!identity.product||!identity.batch)return alert('Complete Producto y Lote / código antes de guardar.');
 try{
  const id=uid(),evidence=await collectAqlEvidence(id),normalizedCounts={critical:Number(lastAql.counts.critical),major:Number(lastAql.counts.major),minor:Number(lastAql.counts.minor)},auditId=`${id}__r1`,audit={id:auditId,entityCollection:'aqlInspections',entityId:id,entityRevision:1,action:'creación de inspección AQL',atClient:new Date().toISOString(),byUid:currentUser.uid,by:currentUser.email||'',byName:currentUser.displayName||currentUser.email||'',role:String(currentRole||'calidad').toLowerCase(),product:identity.product,batch:identity.batch,result:lastAql.overall},row={...lastAql,counts:normalizedCounts,...identity,id,evidence,catalogVersion:AQL_CATALOG_VERSION,final:true,revision:1,lastAuditId:auditId,dateLabel:new Date().toLocaleString('es-CL'),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),updatedBy:currentUser.email||'',user:currentUser.email||'',ownerUid:currentUser.uid};
  const saved=await saveAqlInspectionFinal(row,audit);aqlInspections.push(saved);local.set('acsa_aql_inspections',aqlInspections);renderAqlHistory();pendingStatus();void syncAqlMedia(saved);$('#aqlEvidence').value='';renderAqlEvidenceSelection();alert('Inspección AQL validada por Firestore y guardada con trazabilidad.');
 }catch(error){console.error('Guardar AQL',error);alert(`No se pudo guardar la inspección AQL: ${error.code||error.message}`)}
};
initAql();

// Acceso de usuarios e integración de correo están separados.
// Cualquier usuario puede ingresar con correo/contraseña de Firebase, sea Gmail, Outlook u otro proveedor.
// La cuenta corporativa y su proveedor de correo son independientes del usuario conectado.
// 23-10-2026: los cuatro remitentes autorizados envían OV y facturas; el tipo lo decide el contenido, no la persona.
const MAIL_SENDERS=(window.ACSA_MAIL_SOURCES?.autorizados||['mfarias@acc-globalfood.com','calvarado@acc-globalfood.com','mdiaz@acc-globalfood.com','flehuede@acc-globalfood.com']).map(x=>String(x).toLowerCase());
const OV_SENDERS=MAIL_SENDERS,INVOICE_SENDERS=MAIL_SENDERS;
const CORPORATE_MAIL_CFG=window.ACSA_CORPORATE_MAIL||{};
const INTEGRATION_MAILBOX=String(CORPORATE_MAIL_CFG.account||'').trim().toLowerCase();
const INTEGRATION_CLIENT_ID=String(CORPORATE_MAIL_CFG.gmail?.clientId||'').trim();
const GMAIL_SCOPE='https://www.googleapis.com/auth/gmail.readonly';
let integrationToken='';
let integrationTokenExpiresAt=0;
let integrationTokenClient=null;
let integrationInitPromise=null;
let integrationLoginPromise=null;
let integrationTokenProvider=null;
let integrationTokenMailbox=null;
const GMAIL_UNAVAILABLE_KEY='acsa_gmail_unavailable_account';
localStorage.removeItem('acsa_corporate_mail_provider');
function renderMailProvider(){
 const connect=$('#connectIntegrationMailbox');
 if(connect)connect.textContent=integrationMailboxConnected()?'Gmail conectado':'Conectar Gmail';
 renderMailBridgeStatus();
}
function normalizeMailDate(value){try{if(!value)return '';const d=new Date(value);return Number.isNaN(d.getTime())?'':d.toISOString()}catch{return ''}}
function fmtMailBridgeTime(value){try{if(!value)return 'sin sincronizaciones';const d=new Date(value);return Number.isNaN(d.getTime())?'sin sincronizaciones':d.toLocaleString('es-CL')}catch{return 'sin sincronizaciones'}}
function integrationMailboxConfigured(){return Boolean(INTEGRATION_MAILBOX&&INTEGRATION_CLIENT_ID)}
function integrationMailboxConnected(){return Boolean(integrationToken&&integrationTokenProvider==='gmail'&&Date.now()<integrationTokenExpiresAt-60000)}
function clearIntegrationToken(){integrationToken='';integrationTokenExpiresAt=0;integrationTokenProvider=null;integrationTokenMailbox=null}
function saveIntegrationToken(payload){if(!payload?.access_token)return;integrationToken=payload.access_token;integrationTokenProvider='gmail';integrationTokenMailbox=null;integrationTokenExpiresAt=Date.now()+Number(payload.expires_in||3600)*1000}
function waitForGoogleIdentity(timeout=12000){return new Promise((resolve,reject)=>{const started=Date.now();const tick=()=>{if(window.google?.accounts?.oauth2)return resolve();if(Date.now()-started>timeout)return reject(new Error('No se pudo cargar Google Identity Services. Revise la conexión a Internet.'));setTimeout(tick,120)};tick()})}
async function initIntegrationMailbox(){
 if(String(CORPORATE_MAIL_CFG.provider||'').toLowerCase()==='bridge')return false;
 if(integrationTokenClient)return true;
 if(!integrationMailboxConfigured())return false;
 if(integrationInitPromise)return integrationInitPromise;
 integrationInitPromise=(async()=>{await waitForGoogleIdentity();integrationTokenClient=google.accounts.oauth2.initTokenClient({client_id:INTEGRATION_CLIENT_ID,scope:GMAIL_SCOPE,include_granted_scopes:true,login_hint:INTEGRATION_MAILBOX,callback:()=>{},error_callback:(error)=>{console.warn('OAuth Gmail',error)}});return true})().finally(()=>integrationInitPromise=null);
 return integrationInitPromise;
}
async function requestIntegrationToken(interactive=false){
 if(integrationMailboxConnected())return true;
 if(localStorage.getItem(GMAIL_UNAVAILABLE_KEY)===INTEGRATION_MAILBOX.toLowerCase())throw new Error('La cuenta configurada no tiene un buzón Gmail activo o disponible. Revise la cuenta Gmail / Google Workspace de integración.');
 if(!interactive)return false;
 await initIntegrationMailbox();
 if(!integrationTokenClient)return false;
 if(integrationLoginPromise)return integrationLoginPromise;
 integrationLoginPromise=new Promise((resolve,reject)=>{
  const old=integrationTokenClient.callback;
  integrationTokenClient.callback=(payload)=>{integrationTokenClient.callback=old;if(payload?.error){clearIntegrationToken();reject(new Error(payload.error_description||payload.error));return}if(!String(payload?.scope||'').split(/\s+/).includes(GMAIL_SCOPE)){clearIntegrationToken();reject(new Error('Gmail no concedió el permiso de solo lectura solicitado. Vuelva a conectar Gmail.'));return}saveIntegrationToken(payload);resolve(true)};
  try{integrationTokenClient.requestAccessToken({prompt:interactive?'consent':''})}catch(e){integrationTokenClient.callback=old;reject(e)}
 }).catch(error=>{if(!interactive){clearIntegrationToken();return false}throw error}).finally(()=>integrationLoginPromise=null);
 return integrationLoginPromise;
}
async function gmailIntegrationFetch(path){
 if(!integrationMailboxConnected()&&!await requestIntegrationToken(false))throw new Error('Gmail no esta conectado.');
 const request=()=>fetch(`https://gmail.googleapis.com/gmail/v1/users/me/${path}`,{headers:{Authorization:`Bearer ${integrationToken}`}});
 let response=await request();
 if(response.status===401){clearIntegrationToken();if(await requestIntegrationToken(false))response=await request()}
 if(!response.ok){
  const technical=await response.text();
  console.error('Gmail API error',{status:response.status,path,body:technical});
  if(response.status===400&&technical.includes('FAILED_PRECONDITION')){
   localStorage.setItem(GMAIL_UNAVAILABLE_KEY,INTEGRATION_MAILBOX.toLowerCase());
   clearIntegrationToken();
   throw new Error('La cuenta configurada no tiene un buzon Gmail activo o disponible. Revise la cuenta Gmail / Google Workspace de integracion.');
  }
  throw new Error(`Gmail API respondio con HTTP ${response.status}. Revise la consola para el detalle tecnico.`);
 }
 return response.json();
}
async function verifyGmailMailbox(){
 if(integrationTokenMailbox===INTEGRATION_MAILBOX.toLowerCase())return;
 const profile=await gmailIntegrationFetch('profile');
 const actual=String(profile.emailAddress||'').trim().toLowerCase();
 if(!actual||actual!==INTEGRATION_MAILBOX.toLowerCase()){
  clearIntegrationToken();
  console.error('La cuenta Gmail autenticada no coincide con la cuenta corporativa configurada.',{configured:INTEGRATION_MAILBOX,authenticated:profile.emailAddress||''});
  throw new Error(`Gmail autentico ${profile.emailAddress||'una cuenta no identificada'}, pero la cuenta configurada es ${INTEGRATION_MAILBOX}. Conecte la cuenta Gmail de integracion.`);
 }
 localStorage.removeItem(GMAIL_UNAVAILABLE_KEY);
 integrationTokenMailbox=actual;
}
function headersObj(payload){return Object.fromEntries((payload?.headers||[]).map(h=>[String(h.name||'').toLowerCase(),h.value||'']))}
function allParts(payload,arr=[]){for(const p of payload?.parts||[]){arr.push(p);allParts(p,arr)}return arr}
function b64bytes(s=''){const normalized=String(s).replace(/-/g,'+').replace(/_/g,'/');const padded=normalized+'='.repeat((4-normalized.length%4)%4);const bin=atob(padded);const out=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);return out}
async function extractPdfText(bytes){const pdfjs=await import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs';const pdf=await pdfjs.getDocument({data:bytes}).promise;let t='';for(let i=1;i<=pdf.numPages;i++){const c=await (await pdf.getPage(i)).getTextContent();t+=' '+c.items.map(x=>x.str).join(' ')}return t.replace(/\s+/g,' ').trim()}
function parseOvText(text,filename=''){
 const get=(re)=>text.match(re)?.[1]?.trim()||'';
 const num=get(/(?:Pedido de ventas|Pedido venta)\s*([A-Z0-9-]+)/i)||get(/\b(SM-?\d{6,})\b/i)||filename.replace(/\.pdf$/i,'');
 const fecha=get(/Fecha\s+(\d{1,2}\/\d{1,2}\/\d{4})/i)||get(/\b(\d{2}\/\d{2}\/\d{4})\b/);let ovDate='';if(fecha){const [d,m,y]=fecha.split('/');ovDate=`${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`}
 const cliente=get(/Dirección de envío\s+(.+?)(?:\s+[A-Z0-9-]{4,}|\s+SAN\s|\s+REGION)/i);
 /* 23-10-2026: el código no puede ser parte de otro (SM-0012345) y la descripción no puede contener fechas. */const items=[];const row=/(?<![\w-])(\d{5,})\s+((?:(?!\d{1,2}\/\d{1,2}\/\d{4}).)+?)\s+(\d{1,2}\/\d{1,2}\/\d{4})\s+([\d.,]+)\s+(KG|UN|CAJ|SAC)\b/gi;let m;
 while((m=row.exec(text))!==null){items.push({codigo:m[1],producto:m[2].trim(),fechaEnvio:m[3],cantidad:m[4],unidad:m[5]})}
 if(!items.length){const fallback=text.match(/Descripción\s+Fecha de envío\s+Cantidad\s+Unidad[\s\S]*?\d{6,}\s+(.+?)\s+\d{1,2}\/\d{1,2}\/\d{4}\s+([\d.,]+)\s+(KG|UN|CAJ|SAC)/i);if(fallback)items.push({producto:fallback[1].trim(),cantidad:fallback[2],unidad:fallback[3]})}
 return {ovNumero:num,ovFecha:ovDate,cliente,raw:text,items,product:items[0]?.producto||'',cantidad:items[0]?.cantidad||''}
}
function parseInvoiceNumber(text='',filename='',subject=''){const src=`${subject} ${filename} ${text}`;return src.match(/(?:Factura|Invoice)\s*(?:N[°ºo.]*)?\s*[:#-]?\s*([A-Z0-9-]{3,})/i)?.[1]||filename.match(/\b(\d{4,})\b/)?.[1]||''}
function renderMailBridgeStatus(){
 const el=$('#mailBridgeConfigStatus'),connectGmail=$('#connectIntegrationMailbox');
 if(String(CORPORATE_MAIL_CFG.provider||'').toLowerCase()==='bridge'){const text=`Correo automático: Outlook reenvía al buzón Google de Calidad y un Apps Script registra OV y facturas cada 5 minutos. Remitentes autorizados: ${MAIL_SENDERS.join(', ')}.`;if(el)el.textContent=text;if(connectGmail)connectGmail.hidden=true;$('#disconnectIntegrationMailbox')?.setAttribute('hidden','');return text}
 const name='Gmail / Google Workspace';
 let text=!integrationMailboxConfigured()?`${name} no está configurado. Revise el Client ID de Gmail en config.js.`:integrationMailboxConnected()?`✓ ${name} conectado para ${INTEGRATION_MAILBOX}.`:`Correo corporativo configurado: ${INTEGRATION_MAILBOX} · Proveedor: ${name}. Conecte la cuenta Gmail para sincronizar desde este navegador.`;
 if(el)el.textContent=text;
 if(connectGmail)connectGmail.textContent=integrationMailboxConnected()?'Gmail conectado':'Conectar Gmail';
 return text;
}
function renderInvoiceInbox(){
 const box=$('#invoiceInbox');if(!box)return;box.innerHTML=invoiceCandidates.slice(0,50).map((x,i)=>`<div class="record"><div><b>${esc(x.number?'Factura '+x.number:x.filename||'Factura')}</b><small>${esc(x.from||'')}${x.reenviadoPor?` · reenviado por ${esc(x.reenviadoPor)}`:''}${String(x.verificacion||'').startsWith('reenvio-declarado')?' · remitente declarado en el reenvío':''}</small><small>${esc(x.filename||x.subject||'')}${x.original?` · <span class="mail-original" role="button" tabindex="0" data-mail-original="${esc(x.original)}" data-name="${esc(x.filename||'')}">ver original</span>`:x.correoLink?` · <a href="${esc(x.correoLink)}" target="_blank" rel="noopener">ver original</a>`:''}</small></div><button type="button" class="secondary" data-invoice-index="${i}">Usar número</button></div>`).join('')||'<div class="muted">Sin facturas nuevas en el correo corporativo configurado.</div>';
 $$('[data-invoice-index]',box).forEach(button=>button.onclick=()=>{const x=invoiceCandidates[Number(button.dataset.invoiceIndex)];const number=prompt('Confirma el número de factura antes de cargarlo:',x.number||'');if(!number?.trim())return;const target=$('#invoiceTarget').value;if(target==='recepcion'){$('#recepcionForm').elements.documento.value=number.trim();$('#recepcionForm').dataset.invoiceMail=x.correoLink||'';go('recepcion')}else{/* AUD-A05: el formulario de despacho no tiene campo "factura"; el N° va en Factura / Guía (documentoFinal). */const f=$('#despachoForm'),field=f.elements.documentoFinal||f.elements.documento;if(!field){alert('No se encontró el campo Factura / Guía del despacho.');return}field.value=number.trim();f.dataset.invoiceMail=x.correoLink||'';f.dispatchEvent(new Event('input',{bubbles:true}));go('despacho')}})
}
async function listGmailMessageIds(query){const ids=[];let token='';do{const data=await gmailIntegrationFetch(`messages?maxResults=100&q=${encodeURIComponent(query)}${token?`&pageToken=${encodeURIComponent(token)}`:''}`);for(const m of data.messages||[])ids.push(m.id);token=data.nextPageToken||''}while(token&&ids.length<500);return ids}
async function readGmailPdfAttachments(messageId,payload){const out=[];for(const p of allParts(payload)){const name=String(p.filename||'');if(!name)continue;if(!/\.pdf$/i.test(name)&&!/application\/pdf/i.test(String(p.mimeType||'')))continue;let data=p.body?.data||'';if(!data&&p.body?.attachmentId){const att=await gmailIntegrationFetch(`messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(p.body.attachmentId)}`);data=att.data||''}if(data)out.push({name,bytes:b64bytes(data)})}return out}
async function collectMailboxDocuments(query,type){const ids=await listGmailMessageIds(query),rows=[];for(const id of ids){const msg=await gmailIntegrationFetch(`messages/${encodeURIComponent(id)}?format=full`),h=headersObj(msg.payload),attachments=await readGmailPdfAttachments(id,msg.payload);for(const a of attachments){let pdfText='';try{pdfText=await extractPdfText(a.bytes)}catch(e){console.warn('PDF correo',a.name,e)}const from=String(h.from||'').toLowerCase();const subject=h.subject||'';const common={id:`${id}_${a.name}`,messageId:id,filename:a.name,from,subject,receivedAt:normalizeMailDate(h.date),correoLink:`https://mail.google.com/mail/u/0/#all/${id}`};if(type==='ov')rows.push({...common,...parseOvText(pdfText,a.name)});else rows.push({...common,number:parseInvoiceNumber(pdfText,a.name,subject)})}}return rows}
// Puente automático (Apps Script): un buzón Google recibe por redirección los correos de Outlook,
// el script guarda los PDF en el servidor /mailInbox cada 5 minutos y la app los lee aquí.
const mailInboxParsed=new Map();
function stdB64ToBytes(b64){const bin=atob(String(b64||''));const out=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);return out}
async function loadMailInboxFromFirestore(){
 if(!db||!currentUser||!currentRole)return null;
 // Facturas y OV: solo Calidad y Administrador (reglas 23-10-2026).
 if(!canCurrentUserWrite())return {ovs:[],invoices:[],lastRun:'',status:'sin_permiso'};
 let status=null;try{const st=await getDoc(doc(db,'systemStatus','mailBridge'));status=st.exists()?st.data():null}catch(e){console.warn('Estado puente correo',e)}
 const snap=await getDocs(collection(db,'mailInbox'));
 if(!status&&snap.empty)return null;
 const cutoff=Date.now()-30*86400000,ovs=[],invoices=[];
 for(const d of snap.docs){
  const x=d.data()||{},received=Date.parse(x.receivedAt||'');
  if(received&&received<cutoff)continue;
  let parsed=mailInboxParsed.get(d.id);
  if(!parsed){
   // Puente 2026-10-23-b: el texto llega ya extraído y el original se conserva en el sistema de correo; pdfBase64 solo en registros antiguos.
   let text=String(x.text||'');if(!text&&x.pdfBase64){try{text=await extractPdfText(stdB64ToBytes(x.pdfBase64))}catch(e){console.warn('PDF puente correo',x.filename,e)}}
   // 10-11-2026 · Outlook directo: el texto se lee aquí desde el original guardado en Neon y el contenido confirma si es OV o factura.
   if(!text&&x.storageRef&&x.source==='Outlook'){try{text=await textFromStoredOriginal(x.storageRef,x.filename)}catch(e){console.warn('Original Outlook',x.filename,e)}}
   if(x.source==='Outlook'&&x.kind!=='laboratorio'){const k=classifyMailText(text);if(k)x.kind=k}
   const common={id:d.id,messageId:x.messageId||'',filename:x.filename||'',from:String(x.from||'').toLowerCase(),subject:x.subject||'',receivedAt:normalizeMailDate(x.receivedAt),correoLink:x.driveUrl||'',original:x.storageRef||'',source:'puente',pdfGrande:x.status==='pdf_grande',verificacion:x.senderVerification||'',reenviadoPor:x.forwardedBy||'',numberConfidence:x.numberConfidence||''};
   parsed=x.kind==='ov'?{kind:'ov',row:{...common,...parseOvText(text,common.filename),...(x.number?{ovNumero:x.number}:{})}}:x.kind==='factura'?{kind:'factura',row:{...common,number:x.number||parseInvoiceNumber(text,common.filename,common.subject)}}:{kind:''};
   mailInboxParsed.set(d.id,parsed);
  }
  if(parsed.kind==='ov')ovs.push(parsed.row);else if(parsed.kind==='factura')invoices.push(parsed.row);
 }
 const byDate=(a,b)=>String(b.receivedAt||'').localeCompare(String(a.receivedAt||''));
 return {ovs:ovs.sort(byDate),invoices:invoices.sort(byDate),lastRun:status?.lastRun||'',status:status?.status||'',counters:status||{}};
}
// Diagnóstico del puente automático (Outlook → buzón Google → Apps Script → Firestore).
function mailBridgeDiagnosis(bridge,now=Date.now()){
 if(bridge?.status==='sin_permiso')return {level:'warn',text:'Las facturas del correo solo son visibles para perfiles Control de Calidad y Administrador.'};
 if(bridge?.status==='pendiente')return {level:'warn',text:`Última revisión ${fmtMailBridgeTime(bridge.lastRun)}: hay ${bridge.counters?.errores||0} error(es) pendiente(s). Puede ingresar la OV y la factura manualmente.`};
 if(!bridge)return {level:'bad',text:'La sincronización automática de correo no está conectada. Ingrese la OV y la factura manualmente para continuar.'};
 const last=Date.parse(bridge.lastRun||''),mins=last?Math.round((now-last)/60000):null;
 if(bridge.status==='error')return {level:'bad',text:`No se pudo completar la sincronización del correo en la revisión ${fmtMailBridgeTime(bridge.lastRun)}. Puede ingresar la OV y la factura manualmente.`};
 if(mins===null)return {level:'warn',text:'Hay documentos del correo automático, pero sin registro de la última revisión del buzón.'};
 if(mins>30)return {level:'bad',text:`La última sincronización del correo fue ${fmtMailBridgeTime(bridge.lastRun)}. Confirme los antecedentes antes de usarlos o ingrese la OV y la factura manualmente.`};
 if(!bridge.ovs.length&&!bridge.invoices.length)return {level:'warn',text:`No hay OV ni facturas disponibles de los últimos 30 días. Última revisión: ${fmtMailBridgeTime(bridge.lastRun)}.`};
 return {level:'ok',text:''};
}
function setMailStatus(text,level='info'){for(const el of [$('#outlookStatus'),$('#invoiceStatus')]){if(!el)continue;el.textContent=text;el.dataset.level=level}}
async function refreshCorporateMail(interactive=false){
 renderMailBridgeStatus();
 await outlookAutoSync(interactive);
 const bridgeMode=String(CORPORATE_MAIL_CFG.provider||'').toLowerCase()==='bridge';
 const buttons=[$('#syncInvoices')].filter(Boolean);
 if(interactive){buttons.forEach(b=>{b.disabled=true;b.dataset.label=b.dataset.label||b.textContent;b.textContent='Sincronizando…'});setMailStatus('Consultando el correo automático…')}
 try{
  if(!navigator.onLine){setMailStatus(`Sin conexión: se muestran las ${ovCache.length} OV guardadas en este equipo.`,'warn');return false}
  let bridge=null;
  try{bridge=await loadMailInboxFromFirestore()}
  catch(error){console.error('Puente de correo',error);const denied=/permission|insufficient/i.test(String(error?.code||error?.message||''));setMailStatus(denied?'Firebase no permite leer el correo automático con este usuario (permiso). Revise que la cuenta esté autorizada y publicadas las reglas de Firestore.':`No se pudo leer el correo automático: ${error?.message||error}`,'bad');return false}
  if(bridge){
   invoiceCandidates=bridge.invoices;renderInvoiceInbox();ovCache=bridge.ovs||[];renderOvInbox();
   const d=mailBridgeDiagnosis(bridge);
   if(d.level==='ok'){const last=`última revisión del buzón ${fmtMailBridgeTime(bridge.lastRun)}`;const o=$('#outlookStatus'),i=$('#invoiceStatus');if(o){o.textContent=`OK ${ovCache.length} OV del correo automático · ${last}`;o.dataset.level='ok'}if(i){i.textContent=`OK ${invoiceCandidates.length} factura(s) del correo automático · ${last}`;i.dataset.level='ok'}}
   else setMailStatus(d.text,d.level);
   return d.level!=='bad';
  }
  if(bridgeMode||!interactive){setMailStatus(mailBridgeDiagnosis(null).text,'bad');return false}
 }finally{if(interactive)buttons.forEach(b=>{b.disabled=false;if(b.dataset.label)b.textContent=b.dataset.label})}
 const ovStatus=$('#outlookStatus'),invStatus=$('#invoiceStatus');
 if(!integrationMailboxConfigured()){const msg='El proveedor del correo corporativo configurado aun no esta configurado.';if(ovStatus)ovStatus.textContent=msg;if(invStatus)invStatus.textContent=msg;return false}
 try{
  const ok=await requestIntegrationToken(true);
  if(!ok)return false;
  await verifyGmailMailbox();
  if(ovStatus)ovStatus.textContent='Buscando OV en el correo corporativo configurado...';
  if(invStatus)invStatus.textContent='Buscando facturas en el correo corporativo configurado...';
  
  const invoiceQuery=`(${INVOICE_SENDERS.map(x=>`from:${x}`).join(' OR ')}) has:attachment newer_than:30d -in:spam -in:trash`;
  const invoices=await collectMailboxDocuments(invoiceQuery,'factura');
  invoiceCandidates=invoices;renderInvoiceInbox();
  const now=fmtMailBridgeTime(new Date());
  if(ovStatus)ovStatus.textContent=`OK ${ovCache.length} OV encontrada(s) - actualizado ${now}`;
  if(invStatus)invStatus.textContent=`OK ${invoiceCandidates.length} factura(s) encontrada(s) - actualizado ${now}`;
  renderMailBridgeStatus();return true;
 }catch(error){console.error('Correo corporativo',error);const msg='No fue posible sincronizar el correo corporativo.';if(ovStatus)ovStatus.textContent=msg;if(invStatus)invStatus.textContent=msg;return false}
}
$('#syncInvoices')?.addEventListener('click',()=>refreshCorporateMail(true));
$('#connectIntegrationMailbox')?.addEventListener('click',async()=>{try{if(integrationMailboxConnected()){clearIntegrationToken();renderMailBridgeStatus();return}localStorage.removeItem(GMAIL_UNAVAILABLE_KEY);await requestIntegrationToken(true);await verifyGmailMailbox();renderMailBridgeStatus()}catch(e){console.error('Conexión Gmail',e);alert('No fue posible conectar Gmail. Revise la cuenta de integración configurada.') }});
$('#disconnectIntegrationMailbox')?.addEventListener('click',()=>{clearIntegrationToken();renderMailBridgeStatus()});
renderMailProvider();
mailBridgeReady=initIntegrationMailbox().then(()=>{renderMailBridgeStatus()}).catch(e=>{console.warn('Integración Gmail',e);renderMailBridgeStatus()});
function renderOvInbox(){const box=$('#ovInbox');if(!box)return;const visible=Array.isArray(ovCache)?ovCache:[];box.innerHTML=visible.slice(0,50).map((o,i)=>`<button type="button" class="ov-card" data-ovi="${i}"><b>${esc(o.ovNumero||'N° no detectado')}</b><small>${esc(o.cliente||o.subject||'')}</small><small>${esc(o.from||'')}${String(o.verificacion||'').startsWith('reenvio-declarado')?' · remitente declarado':''}</small><span class="badge">${esc(o.filename||'PDF')}${o.numberConfidence&&o.numberConfidence!=='alta'?' · revisar N°':''}</span>${o.original?`<span class="mail-original" role="button" tabindex="0" data-mail-original="${esc(o.original)}" data-name="${esc(o.filename||'')}">Ver PDF original</span>`:''}</button>`).join('')||'<div class="muted">Sin OV del correo automático en los últimos 30 días.</div>';$$('[data-ovi]',box).forEach(b=>b.onclick=()=>loadOv(visible[Number(b.dataset.ovi)]))}

function loadOv(o){/* 23-10-2026: el N° extraído debe confirmarse; nunca se usa sin revisión. */const confirmed=prompt(`Confirme el N° de OV leído del correo${o.numberConfidence&&o.numberConfidence!=='alta'?' (confianza '+o.numberConfidence+')':''}. Se cargarán cliente e ítems para revisar:`,o.ovNumero||'');if(confirmed===null)return;const f=$('#despachoForm');if(f.id&&f.id.value&&!confirm('El formulario tiene un despacho abierto. ¿Reemplazar sus datos por los de esta OV?'))return;f.ovNumero.value=confirmed.trim();f.ovFecha.value=o.ovFecha||'';f.cliente.value=o.cliente||'';if(f.correoOrigen)f.correoOrigen.value=o.from||'';if(f.asuntoCorreo)f.asuntoCorreo.value=o.subject||'';if(f.correoLink)f.correoLink.value=o.correoLink||'';$('#items').innerHTML='';const sourceItems=Array.isArray(o.items)&&o.items.length?o.items:[{producto:o.product||'',cantidad:o.cantidad||''}];/* Cantidades chilenas: 1.200 = mil doscientos; 1.200,5 = 1200,5. */const clQty=v=>{const t=String(v||'').trim();return /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)?t.replace(/\./g,''):t};sourceItems.forEach(it=>addItem({producto:it.producto||'',cantidad:clQty(it.cantidad)}));initWizard('despacho');go('despacho');updateRelease()}

function ensurePhotoControls(){const imageInputs=$$('input[type="file"][accept*="image/"]');imageInputs.forEach(inp=>attachPhotoControls(inp));}
function renderPhotoSelection(input){
 const host=input.closest('label.upload')||input.closest('span.upload')||input.parentElement;if(!host)return;let box=host.querySelector('.photo-staged');if(!box){box=document.createElement('span');box.className='photo-staged';host.appendChild(box)}
 const files=[...(input.files||[])],count=input.closest('form')?.querySelector(`[data-photo-for="${input.name}"]`);if(count)count.textContent=files.length?`${files.length} foto(s)`:'Sin fotos';
 box.innerHTML=files.map((f,i)=>{const preview=f.type?.startsWith('image/')?URL.createObjectURL(f):'';return `<span class="photo-staged-item">${preview?`<img src="${esc(preview)}" alt="${esc(f.name)}" data-temp-preview>`:''}<b>${esc(f.name)}</b><button type="button" data-photo-remove="${i}" title="Quitar antes de guardar">×</button></span>`}).join('');$$('[data-temp-preview]',box).forEach(img=>img.onload=()=>URL.revokeObjectURL(img.src));
 $$('[data-photo-remove]',box).forEach(btn=>btn.onclick=()=>{const dt=new DataTransfer();files.forEach((f,i)=>{if(i!==Number(btn.dataset.photoRemove))dt.items.add(f)});input.files=dt.files;renderPhotoSelection(input)});
}
function attachPhotoControls(input){if(!input||input.dataset.photoUiAttached)return;const host=input.closest('label.upload')||input.closest('span.upload')||input.parentElement;if(!host)return;input.dataset.photoUiAttached='1';let tools=host.querySelector('.photo-tools');if(!tools){tools=document.createElement('span');tools.className='photo-tools';tools.innerHTML=`<button type="button" class="secondary photo-take">📷 Tomar fotografía</button><button type="button" class="secondary photo-choose">⬆ Subir fotografías</button>`;host.insertBefore(tools,input)}const take=tools.querySelector('.photo-take'),choose=tools.querySelector('.photo-choose');if(take)take.onclick=()=>openCamera(input);if(choose)choose.onclick=()=>{const cap=input.getAttribute('capture');input.removeAttribute('capture');input.click();if(cap!==null)setTimeout(()=>input.setAttribute('capture',cap),1000)};input.addEventListener('change',()=>renderPhotoSelection(input));renderPhotoSelection(input);}
// Agrega archivos a un input de fotos sin perder los que ya tenía.
function addFilesToInput(input,files){const dt=new DataTransfer();for(const f of Array.from(input.files||[]))dt.items.add(f);for(const f of files)dt.items.add(f);input.files=dt.files;renderPhotoSelection(input);input.dispatchEvent(new Event('change',{bubbles:true}))}
const isTouchDevice=()=>matchMedia('(pointer: coarse)').matches||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
// En teléfono/tablet se usa la cámara nativa (la más confiable y con mejor foto); en computador, la cámara dentro de la app.
function openCamera(input){
 if(isTouchDevice()){const tmp=document.createElement('input');tmp.type='file';tmp.accept='image/*';tmp.setAttribute('capture','environment');tmp.style.display='none';document.body.appendChild(tmp);tmp.onchange=()=>{if(tmp.files?.length)addFilesToInput(input,Array.from(tmp.files));tmp.remove()};tmp.click();return}
 const dialog=$('#cameraDialog');if(!dialog)return;const preview=$('#cameraPreview'),canvas=$('#cameraCanvas'),msg=$('#cameraMessage'),still=$('#cameraStill');
 const capture=$('#captureCameraPhoto'),repeat=$('#repeatCameraPhoto'),use=$('#useCameraPhoto');let stream=null,blob=null;
 const stopStream=()=>{if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}preview.srcObject=null};
 const reset=()=>{blob=null;capture.disabled=false;use.disabled=true;repeat.disabled=true;preview.hidden=false;if(still){still.hidden=true;still.removeAttribute('src')}};
 const close=()=>{stopStream();try{dialog.close()}catch{}};
 reset();msg.textContent='Abriendo cámara…';if(!dialog.open)dialog.showModal();
 (async()=>{try{
  if(!navigator.mediaDevices?.getUserMedia)throw new Error('este navegador no permite usar la cámara. Usa «Subir fotografías».');
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});
  preview.srcObject=stream;await preview.play();
  if(!preview.videoWidth)await new Promise(r=>preview.addEventListener('loadedmetadata',r,{once:true}));
  msg.textContent='Cámara lista. Toca «Capturar».';
 }catch(err){msg.textContent='No fue posible abrir la cámara: '+(err?.name==='NotAllowedError'?'falta el permiso de cámara en el navegador.':(err.message||err));capture.disabled=true}})();
 capture.onclick=()=>{try{
  if(!preview.videoWidth){msg.textContent='La cámara aún no está lista; espera un segundo.';return}
  canvas.width=preview.videoWidth;canvas.height=preview.videoHeight;canvas.getContext('2d').drawImage(preview,0,0,canvas.width,canvas.height);
  canvas.toBlob(b=>{if(!b){msg.textContent='No se pudo crear la imagen.';return}blob=b;if(still){still.src=URL.createObjectURL(b);still.hidden=false;preview.hidden=true}capture.disabled=true;use.disabled=false;repeat.disabled=false;msg.textContent='Foto capturada. Toca «Usar fotografía» o «Repetir».'},'image/jpeg',0.85);
 }catch(e){msg.textContent='No fue posible capturar: '+(e.message||e)}};
 repeat.onclick=()=>{if(still?.src)URL.revokeObjectURL(still.src);reset();msg.textContent='Cámara lista. Toca «Capturar».'};
 use.onclick=()=>{if(!blob){msg.textContent='Primero captura la fotografía.';return}addFilesToInput(input,[new File([blob],`captura_${Date.now()}.jpg`,{type:'image/jpeg',lastModified:Date.now()})]);close()};
 $('#closeCameraDialog').onclick=close;dialog.oncancel=()=>stopStream();dialog.onclose=()=>stopStream();
}

function renderRequirementFileSelection(){
 const input=$('#reqFile');if(!input)return;let box=$('#reqFilePreview');if(!box){box=document.createElement('div');box.id='reqFilePreview';box.className='aql-evidence-preview';input.closest('label')?.appendChild(box)}
 const file=input.files?.[0];box.innerHTML=file?`<span class="aql-evidence-chip"><b>${esc(file.name)}</b><small>${Math.max(1,Math.round(file.size/1024))} KB</small><button type="button" data-req-file-remove aria-label="Quitar ${esc(file.name)}">×</button></span>`:'';
 box.querySelector('[data-req-file-remove]')?.addEventListener('click',()=>{input.value='';renderRequirementFileSelection()});
}
$('#reqFile')?.addEventListener('change',renderRequirementFileSelection);
$('#reqForm').onsubmit=async e=>{e.preventDefault();const form=e.target;if(form.dataset.saving)return;form.dataset.saving='true';const d=formPlain(form),id=uid(),file=$('#reqFile').files[0];
 try{if(!currentUser)throw new Error('Inicie sesión antes de guardar.');
  requireWriteAccess(); /* 23-10-2026: Control de Calidad también registra FT / requisitos. */
  const vidaMin=Number(d.vidaMin||60);if(!Number.isFinite(vidaMin)||vidaMin<60||vidaMin>100)throw new Error('La vida útil mínima debe estar entre 60% y 100%.');d.vidaMin=vidaMin;
  // El archivo queda en IndexedDB (original, sin modificar); a Firestore van solo los datos.
  let archivo=null;if(file){const path=`registros/requisitos/${id}_${clean(file.name)}`;archivo=await uploadFile(file,path,{recordId:id,label:'FT / requisito'})}
  const rec={id,...d,archivo,ownerUid:currentUser.uid,revision:1,createdAt:new Date().toISOString(),createdBy:currentUser.email||'',updatedAt:new Date().toISOString(),updatedBy:currentUser.email||'',_isNew:true};
  await enqueue(currentUser.uid,'qualityRequirements',id,rec);
  await enqueueAudit('qualityRequirements',id,'creación',{cliente:rec.cliente||'',producto:rec.producto||''});
  requirements.unshift(rec);try{local.set('acsa_requirements',requirements)}catch(error){console.warn(error)}
  form.reset();renderRequirementFileSelection();renderRequirements();void Promise.resolve(flushPending()).then(()=>syncRequirementMedia(rec)).catch(e=>console.warn(e));
  alert('FT / requisito guardado en este equipo. Pendiente de confirmación del servidor.'+(archivo?' El archivo quedó guardado localmente y su respaldo remoto se intentará sin bloquear este guardado.':''))}
 catch(err){alert('No se pudo guardar la FT: '+err.message)}
 finally{delete form.dataset.saving}};
async function openRequirementFile(id){const r=requirements.find(x=>x.id===id);const saved=r?.archivo?.localPhotoId?await rgPhotoGet(r.archivo.localPhotoId):null;let blob=saved?.blob||null;if(!blob)blob=await remoteBlobFromMeta(r?.archivo);if(blob){const url=URL.createObjectURL(blob);window.open(url,'_blank','noopener');setTimeout(()=>URL.revokeObjectURL(url),60000);return}const legacy=r?.archivo?.url||r?.archivo?.downloadURL||r?.archivo?.downloadUrl||r?.archivo?.storageUrl;if(legacy){window.open(legacy,'_blank','noopener');return}alert('El archivo de esta FT está en otro equipo y no tiene respaldo remoto disponible.')}

$$('[data-ai]').forEach(b=>b.onclick=()=>{const f=$('#docFile').files[0];if(!f)return alert('Seleccione un documento.');$('#aiOutput').value=`${b.dataset.ai.toUpperCase()} · ${f.name}\n\nEste módulo gestiona documentos y controles automáticos. El análisis externo por IA no está habilitado en esta versión; AQL, vida útil, coincidencia de campos y alertas funcionan de forma determinística.`});

async function loadAudit(){
 if(!currentUser||!db)return;
 try{const snap=await getDocs(collection(db,'qualityAudit'));qualityAudit=snap.docs.map(d=>({...d.data(),id:d.id}));renderAudit()}catch(error){console.warn('Auditoría',error);const box=$('#auditList');if(box)box.innerHTML='<div class="muted">No fue posible actualizar la auditoría: '+esc(error.code||error.message)+'</div>'}
}
function auditTime(row){const v=row.atServer;try{if(v?.toDate)return v.toDate();if(v?.seconds)return new Date(v.seconds*1000);return new Date(row.atClient||0)}catch{return new Date(0)}}
function renderAudit(){
 const box=$('#auditList');if(!box)return;const q=($('#auditSearch')?.value||'').trim().toLowerCase(),action=$('#auditAction')?.value||'all';
 const rows=qualityAudit.filter(x=>(action==='all'||x.action===action)&&(!q||JSON.stringify(x).toLowerCase().includes(q))).sort((a,b)=>auditTime(b)-auditTime(a));
 box.innerHTML=rows.length?rows.map(x=>`<article class="record audit-record"><div><b>${esc(x.action||'Evento')}</b><small>${esc(x.entityCollection||'')} · ${esc(x.entityId||'')}</small><small>${esc(x.reason||x.evidenceName||x.product||'')}</small></div><div><b>${esc(x.byName||x.by||'')}</b><small>${esc(x.role||'')} · ${esc(auditTime(x).toLocaleString('es-CL'))}</small></div></article>`).join(''):'<div class="muted">Sin eventos que coincidan con los filtros.</div>';
}
$('#auditSearch')?.addEventListener('input',renderAudit);$('#auditAction')?.addEventListener('change',renderAudit);$('#auditRefresh')?.addEventListener('click',loadAudit);


const RETAIL_PHOTO_SECTIONS=[['fotoProducto','Producto'],['fotoEnvase','Envase'],['fotoFruta','Fruta'],['fotoPesos','Pesos'],['fotoFormato','Clamshell / Doypack'],['fotoCajasPT','Cajas PT'],['fotoEtiquetas','Etiquetas']];
function retailControlsData(){return $$('#retailControls .retail-control').map(row=>{const o={};$$('[data-r]',row).forEach(el=>{if(el.type!=='file')o[el.dataset.r]=el.value});return o})}
function retailControlNumber(){return $$('#retailControls .retail-control').length+1}
function updateRetailControlNumbers(){$$('#retailControls .retail-control').forEach((row,i)=>{const n=$('[data-retail-control-number]',row);if(n)n.textContent=`Control ${i+1}`})}
function addRetailControl(data={}){const host=$('#retailControls');if(!host)return;const row=document.createElement('div');row.className='retail-control';row.innerHTML=`<div class="retail-control-head"><b data-retail-control-number>Control ${retailControlNumber()}</b><button type="button" class="ghost" data-retail-remove>Eliminar</button></div><div class="retail-control-grid">
<label>Hora<input data-r="hora" type="time" value="${esc(data.hora||'')}"></label>
<label>Materia prima<select data-r="materiaPrima"><option value="">—</option><option ${data.materiaPrima==='C'?'selected':''}>C</option><option ${data.materiaPrima==='N/C'?'selected':''}>N/C</option></select></label>
<label>Peso envase (g)<input data-r="pesoEnvase" type="number" step="0.01" min="0" value="${esc(data.pesoEnvase||'')}"></label>
<label>Peso bruto envase (g)<input data-r="pesoBrutoEnvase" type="number" step="0.01" min="0" value="${esc(data.pesoBrutoEnvase||'')}"></label>
<label>Sellado<select data-r="sellado"><option value="">—</option><option ${data.sellado==='C'?'selected':''}>C</option><option ${data.sellado==='N/C'?'selected':''}>N/C</option></select></label>
<label>Rotulado<select data-r="rotulado"><option value="">—</option><option ${data.rotulado==='C'?'selected':''}>C</option><option ${data.rotulado==='N/C'?'selected':''}>N/C</option></select></label>
<label>Fecha envasado<select data-r="fechaEnvasado"><option value="">—</option><option ${data.fechaEnvasado==='C'?'selected':''}>C</option><option ${data.fechaEnvasado==='N/C'?'selected':''}>N/C</option></select></label>
<label>Fecha vencimiento<select data-r="fechaVencimiento"><option value="">—</option><option ${data.fechaVencimiento==='C'?'selected':''}>C</option><option ${data.fechaVencimiento==='N/C'?'selected':''}>N/C</option></select></label>
<label>Peso caja (g)<input data-r="pesoCaja" type="number" step="0.01" min="0" value="${esc(data.pesoCaja||'')}"></label>
<label>Unidades por caja<input data-r="unidadesCaja" type="number" min="0" step="1" value="${esc(data.unidadesCaja||'')}"></label>
<label class="two">Pesos cajas (g)<input data-r="pesosCajas" placeholder="Ej. 5010, 5005, 5012" value="${esc(data.pesosCajas||'')}"></label>
<label>Estado<select data-r="estado"><option ${data.estado==='Conforme'?'selected':''}>Conforme</option><option ${data.estado==='Observado'?'selected':''}>Observado</option><option ${data.estado==='No conforme'?'selected':''}>No conforme</option></select></label>
<label class="wide nc-visible">Acción correctiva<textarea data-r="accionCorrectiva" rows="2" placeholder="Obligatoria cuando exista N/C">${esc(data.accionCorrectiva||'')}</textarea></label>
<label class="wide retail-row-photo">Foto adicional / N.C.<input data-r="fotoControl" type="file" accept="image/*" capture="environment" multiple></label>
</div>`;host.appendChild(row);$('[data-retail-remove]',row).onclick=()=>{if($$('#retailControls .retail-control').length===1)return alert('Debe existir al menos un control.');row.remove();updateRetailControlNumbers()};updateRetailControlNumbers()}
function retailHasNC(row){return ['materiaPrima','sellado','rotulado','fechaEnvasado','fechaVencimiento'].some(k=>row[k]==='N/C')||row.estado==='No conforme'}
function retailExistingEvidence(record,name){return (record?.evidencias||[]).some(e=>e.section===name&&String(e.status||'').toLowerCase()!=='retirada')}
function retailRemoteEvidenceManifest(recordId){const remote=evidenceFor('qualityRecords',recordId),manifest={};for(const [name] of RETAIL_PHOTO_SECTIONS){const ev=remote.find(e=>e.section===name);if(ev)manifest[name]=ev.id}return {manifest,remote}}
function validateRetail(record={}){const form=$('#retailForm');if(!form)throw new Error('No se encontró el formulario Retail.');const data=formPlain(form),controls=retailControlsData();if(!data.productor||!data.fechaProceso||!data.productoVariedad||!data.lote||!data.cliente||!data.tipoEnvase)throw new Error('Complete Productor, Fecha de proceso, Producto/Variedad, Lote, Cliente y Tipo de envase.');if(!controls.length)throw new Error('Agregue al menos un control del proceso.');controls.forEach((row,i)=>{if(!row.hora)throw new Error(`Control ${i+1}: falta la hora.`);if(retailHasNC(row)){if(!String(row.accionCorrectiva||'').trim())throw new Error(`Control ${i+1}: registre la acción correctiva para la no conformidad.`);const input=$('[data-r="fotoControl"]',$$('#retailControls .retail-control')[i]);const existing=(record?.evidencias||[]).some(e=>e.section==='control'&&Number(e.item)===i+1&&String(e.status||'').toLowerCase()!=='retirada');if(!(input?.files?.length)&&!existing)throw new Error(`Control ${i+1}: adjunte fotografía de evidencia de la N/C.`)}});// 16-11-2026: un Retail «Pendiente» es un borrador: se puede guardar con las fotos que existan (p. ej. traspasado desde WhatsApp).
 // Las 7 fotos siguen siendo obligatorias para cerrarlo (Conforme / Observado / Bloqueado), aquí y en el servidor.
 const missingPhotos=RETAIL_PHOTO_SECTIONS.filter(([name])=>!(form.elements[name]?.files?.length)&&!retailExistingEvidence(record,name)).map(([,label])=>label);
 if(missingPhotos.length&&data.estado!=='Pendiente')throw new Error(`Falta la fotografía obligatoria: ${missingPhotos[0]}.`);
 if(data.estado!=='Pendiente'){if(!record?.id)throw new Error('Por seguridad, el primer guardado Retail debe quedar Pendiente. Espere el respaldo de las fotos y luego cambie el estado.');const {manifest,remote}=retailRemoteEvidenceManifest(record.id);for(const [name,label] of RETAIL_PHOTO_SECTIONS)if(!manifest[name])throw new Error(`No se puede cerrar Retail: la evidencia ${label} aún no está confirmada en la nube.`);controls.forEach((row,i)=>{if(retailHasNC(row)){const ev=remote.find(e=>e.section==='control'&&Number(e.item)===i+1);if(!ev)throw new Error(`Control ${i+1}: la fotografía de N/C aún no está confirmada en la nube.`);row.evidenceId=ev.id}});data.evidenceManifest=manifest}return {...data,controls}}
function resetRetailForm(){const form=$('#retailForm');if(!form)return;form.reset();form.elements.id.value='';$('#retailControls').innerHTML='';addRetailControl();form.fechaProceso.value=today();form.realizadoPor.value=currentUser?.displayName||currentUser?.email||'';$('#retailFormStatus').textContent='Nuevo';$$('[data-retail-photo]').forEach(x=>{x.textContent='Sin fotos';x.closest('.retail-photo-card')?.classList.remove('has-photo')})}
function retailEvidenceCount(record,label){return (record?.evidencias||[]).filter(e=>e.label===label&&String(e.status||'').toLowerCase()!=='retirada').length}
function renderRetailHistory(){const host=$('#retailHistory');if(!host)return;const q=($('#retailSearch')?.value||'').trim().toLowerCase();const rows=records.filter(r=>r.type==='retail').filter(r=>`${r.productoVariedad||''} ${r.lote||''} ${r.cliente||''} ${r.productor||''} ${r.fechaProceso||''}`.toLowerCase().includes(q)).sort((a,b)=>String(b.fechaProceso||'').localeCompare(String(a.fechaProceso||''))||String(a.productoVariedad||'').localeCompare(String(b.productoVariedad||''),'es'));
 const fmt=d=>{const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${m[3]}-${m[2]}-${m[1]}`:(d||'—')};
 {const t=$('#retailTabCount');if(t)t.textContent=rows.length?String(rows.length):''}if(!rows.length){host.innerHTML='<p class="muted">No hay registros Retail guardados.</p>';return}
 host.innerHTML=`<div class="rh-wrap"><table class="rh-table"><thead><tr><th>Fecha</th><th>Producto / variedad</th><th>Lote</th><th>Cliente · envase</th><th class="num">Controles</th><th class="num">Obs.</th><th class="num">Fotos</th><th>Estado</th><th class="rh-act"></th></tr></thead><tbody>${rows.map(r=>{const c=r.controls||[],obs=c.filter(x=>x.estado!=='Conforme'||retailHasNC(x)).length,ev=(r.evidencias||[]).filter(e=>String(e.status||'').toLowerCase()!=='retirada'),secs=RETAIL_PHOTO_SECTIONS.filter(([n])=>ev.some(e=>e.section===n)).length,cls=r.estado==='Conforme'?'ok':r.estado==='Pendiente'?'':'bad';return `<tr><td class="rh-date">${esc(fmt(r.fechaProceso))}</td><td><b>${esc(r.productoVariedad||'Retail')}</b><small>${esc(r.productor||'')}</small></td><td>${esc(r.lote||'—')}</td><td>${esc(r.cliente||'—')}<small>${esc(r.tipoEnvase||'')}</small></td><td class="num">${c.length}</td><td class="num">${obs?`<span class="rh-obs">${obs}</span>`:'0'}</td><td class="num">${ev.length}<small>${secs}/7 secciones</small></td><td><span class="retail-badge ${cls}">${esc(r.estado||'Pendiente')}</span></td><td class="rh-act"><button class="primary" data-retail-view="${esc(r.id)}">Ver</button><button class="ghost" data-retail-pdf="${esc(r.id)}">PDF</button><button class="ghost" data-retail-xlsx="${esc(r.id)}">Excel</button><button class="ghost" data-retail-edit="${esc(r.id)}">Editar</button><button class="ghost rh-wa" data-retail-wa="${esc(r.id)}" title="Compartir por WhatsApp">🟢 WhatsApp</button></td></tr>`}).join('')}</tbody></table></div>`;
 host.querySelectorAll('[data-retail-view]').forEach(b=>b.onclick=()=>openRetailView(b.dataset.retailView));host.querySelectorAll('[data-retail-edit]').forEach(b=>b.onclick=()=>loadRetailRecord(b.dataset.retailEdit));host.querySelectorAll('[data-retail-pdf]').forEach(b=>b.onclick=()=>exportRetailPdf(records.find(r=>r.id===b.dataset.retailPdf)));host.querySelectorAll('[data-retail-xlsx]').forEach(b=>b.onclick=()=>exportRetailExcel(records.find(r=>r.id===b.dataset.retailXlsx)));
 // 12-12-2026: compartir el registro guardado por WhatsApp (la persona elige el chat y confirma).
 host.querySelectorAll('[data-retail-wa]').forEach(b=>b.onclick=()=>{const r=records.find(x=>x.id===b.dataset.retailWa);if(!r)return;const c=r.controls||[],obs=c.filter(x=>x.estado!=='Conforme'||retailHasNC(x)).length;void compartirWhatsApp([`*Retail* · ${fmt(r.fechaProceso)}`,[r.productoVariedad,r.lote?'lote '+r.lote:'',r.cliente].filter(Boolean).join(' · '),`Estado: ${r.estado||'Pendiente'} · ${c.length} control(es)${obs?` · ${obs} con observación`:''}`,r.observaciones?`Obs.: ${r.observaciones}`:'','— Signum · Calidad'].filter(Boolean).join('\n'))})}
// 16-11-2026 · Ver un registro Retail completo dentro de la app (datos, controles y fotos por sección), sin descargar.
function retailNeto(row){const b=Number(row.pesoBrutoEnvase),e=Number(row.pesoEnvase);return Number.isFinite(b)&&b>0?(b-(Number.isFinite(e)?e:0)):null}
function openRetailView(id){
 const r=records.find(x=>x.id===id&&x.type==='retail');if(!r)return;
 let dlg=$('#retailViewDialog');
 if(!dlg){dlg=document.createElement('dialog');dlg.id='retailViewDialog';dlg.className='retail-view-dialog';document.body.appendChild(dlg);dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});dlg.addEventListener('close',()=>{dlg.querySelectorAll('img[data-blob]').forEach(i=>URL.revokeObjectURL(i.src));dlg.innerHTML=''})}
 const controls=r.controls||[],netos=controls.map(retailNeto).filter(v=>v!==null),avg=netos.length?netos.reduce((s,v)=>s+v,0)/netos.length:null;
 const count=s=>controls.filter(c=>c.estado===s).length,nc=controls.filter(retailHasNC).length;
 const ev=(r.evidencias||[]).filter(e=>String(e.status||'').toLowerCase()!=='retirada');
 const field=(l,v)=>`<div><small>${esc(l)}</small><b>${esc(v||'—')}</b></div>`,fd=d=>{const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${m[3]}-${m[2]}-${m[1]}`:(d||'—')};
 const estadoCls=r.estado==='Conforme'?'ok':r.estado==='Pendiente'?'':'bad';
 const rowsHtml=controls.map((c,i)=>{const n=retailNeto(c);return `<tr class="${c.estado==='Conforme'?'':'is-obs'}"><td>${i+1}</td><td>${esc(c.hora||'—')}</td><td class="num">${esc(c.pesoBrutoEnvase??'—')}</td><td class="num">${esc(c.pesoEnvase??'—')}</td><td class="num"><b>${n===null?'—':n}</b></td><td class="num">${esc(c.pesoCaja||'—')}</td><td class="num">${esc(c.unidadesCaja||'—')}</td><td>${esc(c.pesosCajas||'')}</td><td><span class="retail-badge ${c.estado==='Conforme'?'ok':'bad'}">${esc(c.estado||'—')}</span></td></tr>${c.accionCorrectiva?`<tr class="is-obs"><td></td><td colspan="8"><small>Acción correctiva:</small> ${esc(c.accionCorrectiva)}</td></tr>`:''}`}).join('');
 const missing=RETAIL_PHOTO_SECTIONS.filter(([n])=>!ev.some(e=>e.section===n)).map(([,l])=>l);const gallery=RETAIL_PHOTO_SECTIONS.filter(([n])=>ev.some(e=>e.section===n)).map(([name,label])=>{const list=ev.filter(e=>e.section===name);return `<section class="rv-photos"><h4>${esc(label)} <span>${list.length}</span></h4><div class="rv-grid">${list.map(e=>`<button type="button" class="rv-thumb" data-ev="${esc(e.localPhotoId||e.storagePath||e.name)}" title="${esc(e.name||label)}"><span class="rv-loading">Cargando…</span></button>`).join('')}</div></section>`}).join('')+(missing.length?`<p class="rv-empty">Sin fotografía: ${esc(missing.join(' · '))}</p>`:'');
 dlg.innerHTML=`<div class="rv-head"><div><p class="eyebrow">RG-CL-058 · RETAIL</p><h2>${esc(r.productoVariedad||'Retail')}</h2><p>Lote ${esc(r.lote||'—')} · ${esc(fd(r.fechaProceso))} · ${esc(r.cliente||'—')}</p></div><div class="rv-actions"><span class="retail-badge ${estadoCls}">${esc(r.estado||'Pendiente')}</span><button type="button" class="secondary" data-rv="pdf">PDF</button><button type="button" class="secondary" data-rv="xlsx">Excel</button><button type="button" class="secondary" data-rv="edit">Editar</button><button type="button" class="ghost" data-rv="close" aria-label="Cerrar">Cerrar</button></div></div>
 <div class="rv-body">
 <div class="rv-fields">${field('Productor',r.productor)}${field('Fecha proceso',fd(r.fechaProceso))}${field('Producto / variedad',r.productoVariedad)}${field('Lote',r.lote)}${field('Cliente',r.cliente)}${field('Tipo de envase',r.tipoEnvase)}${field('Peso nominal',r.pesoNominal?r.pesoNominal+' g':'')}${field('Realizado por',r.realizadoPor)}</div>
 <div class="rv-kpis"><div><b>${controls.length}</b><small>Controles</small></div><div><b>${count('Conforme')}</b><small>Conformes</small></div><div><b>${count('Observado')+count('No conforme')}</b><small>Observados / N.C.</small></div><div><b>${avg===null?'—':avg.toFixed(1)+' g'}</b><small>Peso neto promedio</small></div><div><b>${netos.length?Math.min(...netos)+' – '+Math.max(...netos)+' g':'—'}</b><small>Rango peso neto</small></div><div><b>${ev.length}</b><small>Fotografías</small></div></div>
 <h3>Controles por hora</h3><div class="rv-table-wrap"><table class="rv-table"><thead><tr><th>#</th><th>Hora</th><th class="num">Bruto (g)</th><th class="num">Envase (g)</th><th class="num">Neto (g)</th><th class="num">Caja (g)</th><th class="num">Unid./caja</th><th>Pesos cajas (g)</th><th>Estado</th></tr></thead><tbody>${rowsHtml||'<tr><td colspan="9">Sin controles</td></tr>'}</tbody></table></div>
 ${r.observaciones?`<h3>Observaciones</h3><p class="rv-obs">${esc(r.observaciones)}</p>`:''}
 <h3>Evidencia fotográfica</h3>${gallery}
 </div>`;
 dlg.querySelector('[data-rv="close"]').onclick=()=>dlg.close();
 dlg.querySelector('[data-rv="pdf"]').onclick=()=>exportRetailPdf(r);
 dlg.querySelector('[data-rv="xlsx"]').onclick=()=>exportRetailExcel(r);
 dlg.querySelector('[data-rv="edit"]').onclick=()=>{dlg.close();loadRetailRecord(r.id)};
 dlg.showModal();
 const thumbs=[...dlg.querySelectorAll('.rv-thumb')];let k=0;
 const work=async()=>{while(k<thumbs.length&&dlg.open){const btn=thumbs[k++],meta=ev.find(e=>(e.localPhotoId||e.storagePath||e.name)===btn.dataset.ev);let blob=null;try{const local=await rgPhotoGet(meta?.localPhotoId);blob=local?.blob||await remoteBlobFromMeta(meta)}catch(e){console.warn('Foto Retail',e)}if(!blob){btn.innerHTML='<span class="rv-loading">No disponible</span>';continue}const url=URL.createObjectURL(blob);btn.innerHTML=`<img data-blob src="${url}" alt="">`;btn.onclick=()=>{const big=document.createElement('div');big.className='rv-zoom';big.innerHTML=`<img src="${url}" alt="">`;big.onclick=()=>big.remove();dlg.appendChild(big)}}};
 work();work();work();
}
function loadRetailRecord(id){const r=records.find(x=>x.id===id&&x.type==='retail');if(!r)return;const form=$('#retailForm');for(const [k,v] of Object.entries(r)){if(['controls','evidencias','type'].includes(k)||typeof v==='object')continue;if(form.elements[k])form.elements[k].value=v??''}form.elements.id.value=r.id;$('#retailControls').innerHTML='';(r.controls||[]).forEach(addRetailControl);if(!(r.controls||[]).length)addRetailControl();$('#retailFormStatus').textContent='Editando';showRetailTab('formulario');for(const [name,label] of RETAIL_PHOTO_SECTIONS){const n=retailEvidenceCount(r,label),badge=$(`[data-retail-photo="${name}"]`);if(badge){badge.textContent=n?`${n} foto(s) guardada(s)`:'Sin fotos';badge.closest('.retail-photo-card')?.classList.toggle('has-photo',n>0)}}go('retail')}
function retailPhotoInputs(){return RETAIL_PHOTO_SECTIONS.map(([name])=>$('#retailForm')?.elements[name]).filter(Boolean)}
retailPhotoInputs().forEach(input=>input.addEventListener('change',()=>{const badge=$(`[data-retail-photo="${input.name}"]`),n=input.files?.length||0;if(badge){badge.textContent=n?`${n} foto(s) seleccionada(s)`:'Sin fotos';badge.closest('.retail-photo-card')?.classList.toggle('has-photo',n>0)}}));
$('#addRetailControl')?.addEventListener('click',()=>addRetailControl());$('#newRetailRecord')?.addEventListener('click',resetRetailForm);$('#clearRetailBtn')?.addEventListener('click',resetRetailForm);$('#retailSearch')?.addEventListener('input',renderRetailHistory);
// 12-12-2026 · Turno Retail: 1 Datos → 2 Controles por hora → 3 Fotos → 4 Cierre, con «qué toca ahora». Sale del mismo formulario (no se escribe nada dos veces).
let retailTuStep='';
function renderRetailTurno(){const box=$('#retailTurno'),form=$('#retailForm');if(!box||!form)return;
 const f=form.elements,val=n=>String(f[n]?.value||'').trim(),ctl=$$('#retailControls .retail-control').length,rec=records.find(r=>r.id===val('id'));
 const fotos=RETAIL_PHOTO_SECTIONS.filter(([n,l])=>(f[n]?.files?.length||0)>0||(rec?retailEvidenceCount(rec,l)>0:false));
 const faltanFotos=RETAIL_PHOTO_SECTIONS.filter(x=>!fotos.includes(x)).map(x=>x[1]);
 const datosOk=val('productoVariedad')&&val('lote');
 const ahora=!datosOk?{t:'Completa producto y lote del proceso. Puedes dictarlos con 🎤.'}:!ctl?{t:'Agrega el primer control del proceso.'}:faltanFotos.length?{t:`Faltan fotos de: ${faltanFotos.join(', ')}.`}:{t:'Todo listo: guarda el registro y compártelo desde «Registros guardados».'};
 const paso=retailTuStep||(!datosOk?'datos':!ctl?'ctl':faltanFotos.length?'fotos':'cierre');
 const sec=i=>()=>$$('#retailForm .retail-section')[i]?.scrollIntoView({behavior:'smooth',block:'start'});
 box.innerHTML=turnoHtml({activo:paso,ahora,pasos:[
  {k:'datos',label:'Datos del proceso',info:datosOk?`${val('productoVariedad')} · lote ${val('lote')}`:'por completar',acciones:[{id:'dictar',label:'🎤 Dictar datos',primary:true},{id:'s0',label:'Ir a datos generales'}]},
  {k:'ctl',label:'Controles por hora',info:`${ctl} control(es)`,acciones:[{id:'addc',label:'＋ Agregar control',primary:true},{id:'s1',label:'Ver controles'}]},
  {k:'fotos',label:'Fotos',info:`${fotos.length}/${RETAIL_PHOTO_SECTIONS.length} secciones`,acciones:[{id:'s2',label:'📷 Ir a las fotos',primary:true}]},
  {k:'cierre',label:'Guardar y compartir',info:val('id')?'editando':'nuevo',acciones:[{id:'save',label:'Guardar Retail',primary:true},{id:'hist',label:'🟢 Compartir desde Registros guardados'}]}]});
 bindTurno(box,{onStep:k=>{retailTuStep=k;renderRetailTurno()},acciones:{dictar:()=>{const v=form.querySelector('.cg-voz');v?.scrollIntoView({behavior:'smooth',block:'center'});v?.querySelector('.cg-mic')?.focus()},s0:sec(0),s1:sec(1),s2:sec(2),addc:()=>{$('#addRetailControl')?.click();sec(1)()},save:()=>form.requestSubmit(),hist:()=>showRetailTab('registros')}});
}
$('#retailForm')?.addEventListener('input',()=>renderRetailTurno());$('#retailForm')?.addEventListener('change',()=>renderRetailTurno());
if($('#retailControls')&&'MutationObserver' in window)new MutationObserver(()=>renderRetailTurno()).observe($('#retailControls'),{childList:true});
function showRetailTab(tab){if(tab==='formulario')setTimeout(renderRetailTurno,0);document.querySelectorAll('[data-retail-tab]').forEach(b=>{const on=b.dataset.retailTab===tab;b.classList.toggle('active',on);b.setAttribute('aria-selected',on?'true':'false')});document.querySelectorAll('[data-retail-pane]').forEach(p=>p.classList.toggle('active',p.dataset.retailPane===tab));document.querySelector('#retail .qh-tabs')?.scrollIntoView({behavior:'smooth',block:'start'})}document.querySelectorAll('[data-retail-tab]').forEach(b=>b.addEventListener('click',()=>showRetailTab(b.dataset.retailTab)));$('#newRetailRecord')?.addEventListener('click',()=>showRetailTab('formulario'));document.querySelectorAll('[data-dispatch-tab]').forEach(b=>b.addEventListener('click',()=>{showDispatchTab(b.dataset.dispatchTab);if(b.dataset.dispatchTab==='registros')renderDispatchList()}));$('#dispatchSearch')?.addEventListener('input',e=>{dispatchListQuery=e.target.value;dispatchListLimit=50;renderDispatchList()});$('#dispatchMonth')?.addEventListener('change',e=>{dispatchListMonth=e.target.value;dispatchListLimit=50;renderDispatchList()});$('#dispatchNew')?.addEventListener('click',()=>showDispatchTab('form'));$('#dispatchImportBtn')?.addEventListener('click',()=>$('#dispatchImportFile')?.click());$('#dispatchImportFile')?.addEventListener('change',async e=>{const f=e.target.files?.[0];e.target.value='';if(f)await importPakitDispatches(f)});$('#dispatchQuickPhoto')?.addEventListener('change',async e=>{const fs=[...(e.target.files||[])];e.target.value='';if(fs.length&&quickPhotoTarget)try{await addDispatchPhotos(quickPhotoTarget,fs)}catch(err){alert('No fue posible guardar las fotos: '+err.message)}});$('#dispatchWaBtn')?.addEventListener('click',()=>$('#dispatchWaFile')?.click());$('#dispatchWaFile')?.addEventListener('change',async e=>{const f=e.target.files?.[0];e.target.value='';if(f)try{await importWhatsappDispatchPhotos(f)}catch(err){alert('No fue posible leer el .zip: '+err.message)}});$('#retailForm')?.addEventListener('submit',async e=>{e.preventDefault();const existing=records.find(r=>r.id===e.target.elements.id.value&&r.type==='retail')||{};try{const data=validateRetail(existing);data.id=e.target.elements.id.value||undefined;const rec=await saveRecord('retail',data,e.target);alert(saveNotice(rec,'Registro Retail'));resetRetailForm();renderRetailHistory();showRetailTab('registros')}catch(err){alert('No fue posible guardar Retail: '+err.message)}});
function retailRecordFromForm(){const id=$('#retailForm')?.elements?.id?.value;const existing=records.find(r=>r.id===id&&r.type==='retail')||{};return {...existing,...validateRetail(existing),id:id||existing.id||'PREVIA',type:'retail',evidencias:existing.evidencias||[]}}
function exportRetailExcel(record){const r=record||retailRecordFromForm();if(!r)return;if(!window.XLSX)return alert('No se pudo cargar la biblioteca Excel.');const wb=XLSX.utils.book_new();const head=[['REGISTRO CONTROL PROCESO Y PRODUCTO TERMINADO RETAIL'],['Código','RG-CL-058','Versión','05'],['Productor',r.productor||'','Fecha proceso',r.fechaProceso||''],['Producto/Variedad',r.productoVariedad||'','Humedad materia prima',r.humedadMateriaPrima||''],['Lote',r.lote||'','Cliente',r.cliente||''],['Tipo envase',r.tipoEnvase||'','Peso nominal',r.pesoNominal||'']];const controls=[['HORA','M.PRIMA','PESO ENVASE (g)','PESO BRUTO ENVASE (g)','SELLADO','ROTULADO','F.ENVASADO','F.VENCIMIENTO','PESO CAJA (g)','UNIDADES POR CAJA','PESOS CAJAS (g)','ESTADO','ACCION CORRECTIVA'],...(r.controls||[]).map(x=>[x.hora,x.materiaPrima,x.pesoEnvase,x.pesoBrutoEnvase,x.sellado,x.rotulado,x.fechaEnvasado,x.fechaVencimiento,x.pesoCaja,x.unidadesCaja,x.pesosCajas,x.estado,x.accionCorrectiva])];const ws=XLSX.utils.aoa_to_sheet(xlsxSafeRows([...head,[],...controls,[],['OBSERVACIONES',r.observaciones||''],['Realizado por',r.realizadoPor||'','Jefe de sección',r.jefeSeccion||'','Verificado por',r.verificadoPor||''],[],['EVIDENCIAS',...(r.evidencias||[]).map(e=>e.label||'Foto')]]));ws['!cols']=[{wch:14},{wch:16},{wch:18},{wch:22},{wch:14},{wch:14},{wch:14},{wch:16},{wch:16},{wch:18},{wch:24},{wch:16},{wch:34}];XLSX.utils.book_append_sheet(wb,ws,'RG-CL-058');XLSX.writeFile(wb,`RG-CL-058_Retail_${clean(r.lote||r.fechaProceso||'registro')}.xlsx`)}
async function retailPhotoForPdf(meta){try{const local=await rgPhotoGet(meta.localPhotoId);if(local?.blob)return await fileToDataUrl(local.blob);const blob=await remoteBlobFromMeta(meta);if(blob)return await fileToDataUrl(blob)}catch(error){console.warn('Foto Retail PDF',error)}return ''}
async function exportRetailPdf(record){const r=record||retailRecordFromForm();if(!r)return;const jsPDF=window.jspdf?.jsPDF;if(!jsPDF)return alert('No se pudo cargar PDF.');const docp=new jsPDF({unit:'mm',format:'a4'}),margin=10,w=190;let y=10;const text=(t,x,yy,size=8,style='normal')=>{docp.setFont('helvetica',style);docp.setFontSize(size);docp.text(String(t??'—'),x,yy)};docp.setFont('helvetica','bold');docp.setFontSize(13);docp.text('REGISTRO CONTROL PROCESO Y PRODUCTO TERMINADO RETAIL',105,y,{align:'center'});y+=7;text('RG-CL-058 · Versión 05',105,y,8,'normal');y+=7;const line=(label,val,x,yy,width=90)=>{docp.setDrawColor(210);docp.rect(x,yy,width,10);text(label,x+2,yy+3,6.5,'bold');text(val||'—',x+2,yy+7.5,8)};line('Productor',r.productor,10,y);line('Fecha proceso',r.fechaProceso,105,y);y+=10;line('Producto / Variedad',r.productoVariedad,10,y);line('Humedad MP',r.humedadMateriaPrima?`${r.humedadMateriaPrima}%`:'—',105,y);y+=10;line('Lote',r.lote,10,y);line('Cliente',r.cliente,105,y);y+=14;text('CONTROLES DEL PROCESO',10,y,9,'bold');y+=5;const headers=['Hora','MP','P.Env','P.Bruto','Sell.','Rot.','F.Env','F.Venc','P.Caja','U/Caja','Estado'];const widths=[13,13,18,19,14,14,14,14,18,16,20];let x=10;docp.setFillColor(245,245,245);for(let i=0;i<headers.length;i++){docp.rect(x,y,widths[i],8,'FD');text(headers[i],x+1,y+5,5.5,'bold');x+=widths[i]}y+=8;for(const row of r.controls||[]){if(y>265){docp.addPage();y=12}x=10;const vals=[row.hora,row.materiaPrima,row.pesoEnvase,row.pesoBrutoEnvase,row.sellado,row.rotulado,row.fechaEnvasado,row.fechaVencimiento,row.pesoCaja,row.unidadesCaja,row.estado];for(let i=0;i<vals.length;i++){docp.rect(x,y,widths[i],8);text(vals[i]||'—',x+1,y+5,5.5);x+=widths[i]}y+=8;if(row.accionCorrectiva){docp.rect(10,y,w,9);text('Acción correctiva: '+row.accionCorrectiva,12,y+5.5,6);y+=9}}y+=4;text('Observaciones',10,y,8,'bold');y+=4;const obs=docp.splitTextToSize(r.observaciones||'—',185);text(obs,10,y,7);y+=Math.max(8,obs.length*3.5+3);text(`Realizado por: ${r.realizadoPor||'—'}`,10,y,7);text(`Jefe de sección: ${r.jefeSeccion||'—'}`,80,y,7);text(`Verificado por: ${r.verificadoPor||'—'}`,145,y,7);y+=8;const evidence=r.evidencias||[];if(evidence.length){docp.addPage();y=12;text('EVIDENCIA FOTOGRÁFICA RETAIL',10,y,11,'bold');y+=7;for(const meta of evidence){const data=await retailPhotoForPdf(meta);if(!data)continue;if(y>230){docp.addPage();y=12}text(meta.label||'Evidencia',10,y,8,'bold');y+=3;try{const fmt=/png/i.test(meta.type||'')?'PNG':'JPEG';docp.addImage(data,fmt,10,y,80,60,undefined,'FAST');y+=65}catch(error){console.warn('Imagen PDF Retail',error)}}}docp.save(`RG-CL-058_Retail_${clean(r.lote||r.fechaProceso||'registro')}.pdf`)}
$('#retailPdfBtn')?.addEventListener('click',()=>{try{void exportRetailPdf()}catch(err){alert(err.message)}});$('#retailExcelBtn')?.addEventListener('click',()=>{try{exportRetailExcel()}catch(err){alert(err.message)}});
if($('#retailControls')&&!$('#retailControls').children.length)addRetailControl();if($('#retailForm [name="fechaProceso"]'))$('#retailForm [name="fechaProceso"]').value=today();

let complianceRequested=false;
function renderAll(){try{renderReviewInbox()}catch(e){console.error('Bandeja de revisión',e)}try{if(!$('#dispatchFlow')?.classList.contains('hidden'))renderDispatchList()}catch(e){console.error('Despachos',e)}try{renderReclamos()}catch(e){console.error('Reclamos',e)}if(!$('#rg063AnalyticsPanel')?.classList.contains('hidden')){try{refreshAlmondDashboard()}catch(e){console.error(e)}}if(currentUser&&!complianceRequested){complianceRequested=true;void loadComplianceCatalog()}setupGlobalSearch();try{renderRoleDashboard()}catch(e){console.error('Dashboard por rol',e);const b=$('#qhdBody');if(b)b.innerHTML=`<div class="qhv-error" role="alert"><b>No se pudo calcular el dashboard</b><p>${esc(e.message)}. Los registros siguen disponibles en «Registros».</p></div>`}renderKpis();renderAttention();renderQualityReminders();$('#usersNavBtn')?.classList.toggle('hidden',String(currentRole)!=='administrador');renderRecords();renderRequirements();renderBlocked();renderLife();renderLifeReports();renderOvInbox();renderLevantamientoHistory();renderGeneratedDocumentsHistory();renderRetailHistory();updateRelease()}
let qhPeriod='week';
$('#qhPeriods')?.addEventListener('click',event=>{
 const button=event.target.closest('[data-period]');if(!button)return;
 qhPeriod=button.dataset.period;
 $('#qhPeriods').querySelectorAll('[data-period]').forEach(tab=>tab.setAttribute('aria-selected',String(tab===button)));
 renderKpis();
});
function qhDate(value){const text=String(value||'').slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(text))return null;const date=new Date(`${text}T12:00:00`);return Number.isFinite(date.getTime())&&qhDateKey(date)===text?date:null}
function qhDateKey(date){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`}
function qhPeriodRange(){
 const current=qhDate(today())||new Date(),start=new Date(current),end=new Date(current);let label='esta semana';
 if(qhPeriod==='week'){start.setDate(current.getDate()-((current.getDay()+6)%7));end.setDate(start.getDate()+6)}
 else if(qhPeriod==='month'){start.setDate(1);label='este mes'}
 else if(qhPeriod==='quarter'){start.setMonth(Math.floor(current.getMonth()/3)*3,1);label='este trimestre'}
 else{start.setMonth(0,1);label='este año'}
 return {start,end,label,startKey:qhDateKey(start),endKey:qhDateKey(end)}
}
function qhInPeriod(record,range){const date=qhDate(record.type==='despacho'?(record.fechaFinal||record.fecha):record.fecha);if(!date)return false;const key=qhDateKey(date);return key>=range.startKey&&key<=range.endKey}
function qhDispatchSeries(dispatches,range){
 const slots=[];
 if(qhPeriod==='week'){
  const cursor=new Date(range.start);
  for(let i=0;i<7;i++){const start=new Date(cursor);start.setDate(start.getDate()+i);const key=qhDateKey(start);slots.push({label:new Intl.DateTimeFormat('es-CL',{weekday:'short'}).format(start).replace('.',''),start:key,end:key})}
 }else if(qhPeriod==='month'){
  for(let i=0;i<5;i++){const from=i*7+1;if(from>range.end.getDate())break;const to=Math.min(from+6,range.end.getDate());slots.push({label:`${from}–${to}`,start:qhDateKey(new Date(range.start.getFullYear(),range.start.getMonth(),from,12)),end:qhDateKey(new Date(range.start.getFullYear(),range.start.getMonth(),to,12))})}
 }else if(qhPeriod==='quarter'){
  for(let i=0;i<3;i++){const date=new Date(range.start.getFullYear(),range.start.getMonth()+i,1,12);if(date>range.end)break;const last=new Date(date.getFullYear(),date.getMonth()+1,0,12);slots.push({label:new Intl.DateTimeFormat('es-CL',{month:'short'}).format(date).replace('.',''),start:qhDateKey(date),end:qhDateKey(last>range.end?range.end:last)})}
 }else{
  for(let i=0;i<12;i++){const date=new Date(range.start.getFullYear(),i,1,12);if(date>range.end)break;const last=new Date(date.getFullYear(),i+1,0,12);slots.push({label:new Intl.DateTimeFormat('es-CL',{month:'short'}).format(date).replace('.',''),start:qhDateKey(date),end:qhDateKey(last>range.end?range.end:last)})}
 }
 return slots.map(slot=>({...slot,count:dispatches.filter(record=>{const date=qhDate(record.fechaFinal||record.fecha);if(!date)return false;const key=qhDateKey(date);return key>=slot.start&&key<=slot.end}).length}))
}
function renderKpis(){
 const range=qhPeriodRange(),periodRecords=records.filter(record=>record.estado!=='Anulado'&&qhInPeriod(record,range));
 const dispatches=periodRecords.filter(record=>record.type==='despacho'&&record.estado==='Despachado'),receipts=periodRecords.filter(record=>record.type==='recepcion');
 const clients=new Set(dispatches.map(record=>String(record.cliente||'').trim().toLocaleLowerCase('es-CL')).filter(Boolean));
 const blocked=periodRecords.filter(record=>['Bloqueado','Rechazado'].includes(record.estado)).length,pending=periodRecords.filter(record=>record.estado==='Pendiente').length;
 const lifeRows=[...allLifeRows('materia'),...allLifeRows('terminado')],lifeAlerts=lifeRows.filter(row=>row.alert).sort((a,b)=>(a.days??Infinity)-(b.days??Infinity));
 const hasRecordData=records.length>0,hasDispatchData=hasRecordData,hasReceiptData=hasRecordData;
 const hasInboxData=ovCache.length>0,hasOperationalData=hasRecordData||requirements.length>0||lifeReports.length>0||lifeLevantamientos.length>0||generatedDocs.length>0||aqlInspections.length>0||hasInboxData||qualityEvidence.length>0;
 $('#qhPeriodLabel').textContent=range.label;
 $('#kpis').innerHTML=[[hasDispatchData?dispatches.length:'Sin datos','Despachos confirmados'],[hasDispatchData?clients.size:'Sin datos','Clientes atendidos'],[hasReceiptData?receipts.length:'Sin datos','Recepciones']].map(([count,label])=>`<div class="kpi"><b>${count}</b><span>${label}</span></div>`).join('');
 const series=qhDispatchSeries(dispatches,range),max=Math.max(1,...series.map(item=>item.count));
 $('#qhDispatchChart').innerHTML=hasDispatchData?series.map(item=>`<div class="qh-chart-column" title="${esc(item.label)}: ${item.count} despacho(s)"><b>${item.count||''}</b><span class="qh-bar" style="--bar-height:${Math.max(4,item.count/max*100)}%"></span><small>${esc(item.label)}</small></div>`).join(''):'<p class="qh-empty">Sin datos</p>';
 $('#qhDispatchChart').setAttribute('aria-label',`Despachos por intervalo, ${range.label}`);
 $('#qhSummaryCaption').textContent=`${range.label} · datos disponibles`;
 $('#qhSummary').innerHTML=[["Recepciones",hasReceiptData?receipts.length:'Sin datos'],["Despachos confirmados",hasDispatchData?dispatches.length:'Sin datos'],["Lotes bloqueados",hasRecordData?blocked:'Sin datos'],["Pendientes de cierre",hasRecordData?pending:'Sin datos'],["Alertas de vida útil",lifeRows.length?lifeAlerts.length:'Sin datos']].map(([label,count])=>`<div class="qh-summary-row"><span>${label}</span><b>${count}</b></div>`).join('');
 $('#qhUpcoming').innerHTML=lifeRows.length?(lifeAlerts.length?lifeAlerts.slice(0,4).map(row=>`<button class="qh-upcoming-row" data-go="vida"><span class="qh-upcoming-mark"></span><span class="qh-upcoming-copy"><b>${esc(row.product||'Producto sin nombre')}</b><small>${esc(row.provider||row.client||row.lote||'Registro de vida útil')}</small></span><strong>${row.days===0?'Hoy':Number.isFinite(row.days)?`${row.days} d`:'Revisar'}</strong></button>`).join(''):'<p class="qh-empty">Sin vencimientos próximos registrados.</p>'):'<p class="qh-empty">Sin datos</p>';
 $('#qhUpcoming').querySelectorAll('[data-go]').forEach(button=>button.onclick=()=>go(button.dataset.go));
 $('#qhSummaryCaption').textContent=hasOperationalData?`${range.label} · datos disponibles`:`${range.label} · Sin datos`;
}
function monthsFromToday(months){const d=new Date();d.setHours(12,0,0,0);d.setMonth(d.getMonth()+months);return d}
function lifeRowStatus(elab,venc){return lifeStatus(elab,venc,today())}
function lifeKey(...values){return values.map(value=>String(value||'').trim().toLowerCase()).join('\u001f')}
function allLifeRows(type){
 const rows=[],seen=new Set();
 const cierres=vidaLive?vidaLive.cierres():new Map();
 const add=r=>{const key=lifeKey(r.provider||r.client,r.product,r.loteInterno,r.loteExterno,r.elab,r.venc,r.factura);if((r.loteInterno||r.loteExterno)&&seen.has(key))return;seen.add(key);const c=cierres.get(key);if(c&&c.data.estado==='extendido'&&c.data.nuevaVenc){rows.push({...r,_key:key,vencOriginal:r.venc,venc:c.data.nuevaVenc,extendido:c,...lifeRowStatus(r.elab,c.data.nuevaVenc)});return}if(c){rows.push({...r,_key:key,...lifeRowStatus(r.elab,r.venc),cerrado:c,status:'closed',label:VU_CIERRES[c.data.estado]||'Cerrado',color:'gray',alert:false});return}rows.push({...r,_key:key,...lifeRowStatus(r.elab,r.venc)})};
 // 09-11-2026: RG-CL-001/063 son controles de calidad de recepción, no vida útil; sin fechas no hay vida útil que calcular.
 if(type==='materia')records.filter(r=>r.type==='recepcion'&&r.kind!=='materiales'&&!['rg-cl-001','rg-cl-063'].includes(r.kind)&&r.estado!=='Anulado'&&r.eliminado!==true&&(r.fechaVencimiento||r.vencimiento||r.fechaElaboracion||r.elaboracion)).forEach(r=>add({provider:r.proveedor,product:r.producto,lote:r.lote,loteInterno:r.loteInterno||r.lote||'',loteExterno:r.loteExterno||'',elab:r.fechaElaboracion||r.elaboracion||'',venc:r.fechaVencimiento||r.vencimiento||'',factura:r.documento||'',source:'Recepción'}));
 else records.filter(r=>r.type==='despacho'&&r.estado!=='Anulado').forEach(r=>(r.items||[]).forEach(it=>add({client:r.cliente,ov:r.ovNumero||'',factura:r.documentoFinal||r.documento||'',product:it.producto,lote:it.lote,loteInterno:it.loteInterno||it.lote||'',loteExterno:it.loteExterno||'',elab:it.elaboracion||'',venc:it.vencimiento||'',dispatched:r.estado==='Despachado',source:'Despacho'})));
 [...lifeLevantamientos].sort((a,b)=>String(b.updatedAt||b.createdAt||'').localeCompare(String(a.updatedAt||a.createdAt||'')))
.filter(r=>r.section===type||(type==='materia'&&r.section==='recepcion')).forEach(r=>add({provider:type==='materia'?r.clienteProveedor:'',client:type==='terminado'?r.clienteProveedor:'',product:r.producto,lote:r.loteInterno||r.loteExterno||'',loteInterno:r.loteInterno||'',loteExterno:r.loteExterno||'',elab:r.fechaElaboracion||'',venc:r.fechaVencimiento||'',factura:r.factura||'',source:r.section==='recepcion'?'Levantamiento recepción':'Levantamiento',id:r.id}));
 return rows.sort((a,b)=>(a.days??Infinity)-(b.days??Infinity));
}
function renderAttention(){const host=$('#attention');if(!host)return;const life=[...allLifeRows('materia'),...allLifeRows('terminado')],lr=life.filter(lifeOpen).length,bl=records.filter(r=>r.estado==='Bloqueado').length,pe=records.filter(r=>r.estado==='Pendiente').length;host.innerHTML=`<span class="attention-chip ${lr?'alert':''}">Vida útil: ${life.length?`${lr} alerta(s)`:'Sin datos'}</span><span class="attention-chip ${bl?'alert':''}">Bloqueados: ${records.length?bl:'Sin datos'}</span><span class="attention-chip">Pendientes: ${records.length?pe:'Sin datos'}</span>`}
function renderQualityReminders(){const host=$('#qualityReminders');if(!host)return;const rows=[];const life=[...allLifeRows('materia'),...allLifeRows('terminado')].filter(lifeOpen);if(life.length)rows.push({tag:'Vida útil',text:`${life.length} lote(s) con un mes o menos o vencidos`,go:'vida',level:'alert'});const blocked=records.filter(r=>['Bloqueado','Rechazado'].includes(r.estado));if(blocked.length)rows.push({tag:'Lotes',text:`${blocked.length} lote(s) bloqueado(s) o rechazado(s)`,go:'bloqueados',level:'alert'});const pend=records.filter(r=>r.estado==='Pendiente');if(pend.length)rows.push({tag:'Registros',text:`${pend.length} registro(s) pendientes de cierre`,go:'registros'});const localPending=qualityEvidence.filter(e=>!isRemoteMeta(e)&&!e.dataUrl);if(localPending.length)rows.push({tag:'Evidencias',text:`${localPending.length} evidencia(s) pendientes de respaldo`,go:'registros'});if(!rows.length){const hasData=records.length||requirements.length||lifeReports.length||lifeLevantamientos.length||generatedDocs.length||aqlInspections.length||ovCache.length||qualityEvidence.length;rows.push(hasData?{tag:'Hoy',text:'Sin acciones críticas pendientes para hoy',go:'home',level:'ok'}:{tag:'Datos',text:'Sin datos operacionales para mostrar',go:'home',level:'nodata'})}host.innerHTML=rows.map(r=>`<button class="reminder-row ${r.level||''}" data-go="${r.go}"><span class="reminder-dot"></span><b>${esc(r.tag)}</b><span>${esc(r.text)}</span><strong>Ver</strong></button>`).join('');const count=$('#qualityReminderCount');if(count)count.textContent=rows[0].level==='ok'?'Al día':rows[0].level==='nodata'?'Sin datos':`${rows.length} pendiente(s)`;host.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));}

async function openEvidenceItem(evidence,{download=false}={}){
 let blob=null;
 // Download the confirmed remote copy when connected; do not hide a server failure with local bytes.
 if(download&&navigator.onLine&&isRemoteMeta(evidence))blob=await remoteBlobFromMeta(evidence);
 else{if(evidence?.localPhotoId){try{blob=(await rgPhotoGet(evidence.localPhotoId))?.blob||null}catch{}}if(!blob)blob=await remoteBlobFromMeta(evidence);}
 if(!blob){alert(navigator.onLine?'La evidencia aún no tiene respaldo remoto (está solo en el equipo donde se tomó).':'Sin conexión: la evidencia está en la nube; conéctese para abrirla.');return}
 if(download){downloadBlob(blob,evidence?.name||'evidencia');return}
 // 09-11-2026: Ver abre la evidencia DENTRO de la aplicación (foto, PDF o Excel); Descargar es otra acción.
 openEvidenceViewer({title:evidence?.name||'Evidencia',items:[evidenceViewItem(evidence,{blob})]});
}
async function loadEvidenceBlob(evidence){let blob=null;if(evidence?.localPhotoId){try{blob=(await rgPhotoGet(evidence.localPhotoId))?.blob||null}catch{}}if(!blob)blob=await remoteBlobFromMeta(evidence);return blob}
function evidenceViewItem(e,{recordId=null,blob=null}={}){const doc=recordId?recordEvidenceDoc(recordId,e):null;return {name:e?.name||'archivo',kind:evidenceKind(e||{}),label:e?.label||'',where:recordId?evidenceWhere(recordId,e):'',by:doc?.createdBy||e?.createdBy||'',at:doc?.createdAt?.toDate?.()?.toISOString?.()||e?.createdAt||e?.addedAt||'',
 unavailable:navigator.onLine?'La evidencia no tiene copia en el servidor ni en este equipo (posible archivo ausente o pendiente de respaldo desde el equipo donde se tomó).':'Sin conexión: la evidencia está en la nube; conéctese para verla.',
 load:async()=>blob||loadEvidenceBlob(e),download:()=>openEvidenceItem(e,{download:true}).catch(err=>alert('No se pudo descargar: '+err.message))}}
function editOperationalRecord(id){if(!canCurrentUserWrite())return alert('Tu perfil es de consulta: no puedes editar registros.');const r=records.find(x=>String(x.id)===String(id));if(!r)return;if(r.estado==='Anulado')return alert('Un registro anulado es inmutable.');if(r.type==='despacho'&&r.estado==='Despachado')return alert('Un despacho Despachado es inmutable. Cree un registro de corrección en lugar de sobrescribirlo.');if(r.type==='retail')return loadRetailRecord(r.id);if(r.type==='recepcion'){const kind=receptionKindOf(r);const f=kind==='rg-cl-001'?$('#rg001Form'):kind==='rg-cl-063'?$('#rg063Form'):$('#recepcionForm');
 // Cargar el registro existente sobre un formulario limpio (sin restos de borradores) y conservar sus valores históricos.
 f.reset();clearRecordId(f);fillForm(f,r);f.elements.id.value=r.id;if(f.elements.kind)f.elements.kind.value=kind;
 if(kind==='rg-cl-001'){if(!f.elements.rg001_jefeSeccion.value)f.elements.rg001_jefeSeccion.value='CRISTINA PARRAGUEZ';if(!f.elements.rg001_revisadoPor.value)f.elements.rg001_revisadoPor.value='GERALDINE ZAMORANO';updateRg001Results(f);}
 if(kind==='rg-cl-063')$('#rg063Form [data-rg063-total]').textContent=`${calculateRg063Total(r).toFixed(1).replace('.',',')}%`;
 setReceptionKind(kind);go('recepcion');showEditingBanner(f,r);return}if(r.type==='despacho'){const f=$('#despachoForm');f.reset();clearRecordId(f);fillForm(f,r);f.elements.id.value=r.id;setDispatchKind(r.kind||'nacional','form');$('#items').innerHTML='';(r.items||[]).forEach(addItem);if(!$('#items').children.length)addItem();$('#weightRows').innerHTML='';(r.controlPesos||[]).forEach(addWeightRow);updateWeightControl();go('despacho');showEditingBanner(f,r)}}
// Registros antiguos sin «kind»: se deduce por los campos realmente guardados (no por el nombre del producto).
function receptionKindOf(r){if(['rg-cl-001','rg-cl-063','materiales'].includes(r.kind))return r.kind;if(Object.keys(r).some(k=>k.startsWith('rg001_')))return 'rg-cl-001';if(['humedadPepa','gemelas','pesajeIzquierdaPeso1_1'].some(k=>k in r))return 'rg-cl-063';return 'materiales'}
function showEditingBanner(form,r){form.querySelector('.qh-editing')?.remove();const b=document.createElement('div');b.className='qh-editing';b.setAttribute('role','status');b.innerHTML=`<b>Editando registro existente</b><span>${esc([recordTitle(r),recordLot(r)&&'Lote '+recordLot(r),dmyDate(recordDateIso(r)),r.estado].filter(Boolean).join(' · '))}</span><small>Los cambios quedan en el historial con autor, fecha y valores anteriores.</small>`;form.prepend(b)}
async function annulOperationalRecord(id){const r=records.find(x=>String(x.id)===String(id));if(!r)return;try{requireAuthorizationRole()}catch(e){return alert(e.message)}if(r.estado==='Anulado')return alert('El registro ya está anulado.');
 const reason=await confirmDialog({title:'Anular registro',confirmLabel:'Anular registro',reason:true,reasonLabel:'Motivo de anulación (obligatorio)',html:`<p>Se anulará <b>${esc(recordTitle(r))}</b>${recordLot(r)?` · lote ${esc(recordLot(r))}`:''} (${esc(dmyDate(recordDateIso(r)))} · ${esc(recordKindLabel(r))}).</p><p>El registro y sus archivos <b>se conservan</b> como «Anulado», con su motivo y auditoría. No se puede deshacer.</p>`});
 if(reason===null)return;const next={...r,estado:'Anulado',motivoAnulacion:reason};delete next._pending;try{await saveRecord(r.type,next)}catch(e){return alert('No fue posible anular: '+e.message)}/* AUD-B03: saveRecord ya escribe la auditoría atómica de anulación. */alert('Registro anulado con trazabilidad.')}
// ===== Registros de Calidad (23-10-2026, h4): tarjetas ordenadas, filtros, gestión de archivos y borradores =====
// Reglas de trazabilidad (BRCGS): quitar un archivo NO borra el registro; deja motivo, autor y hora en el registro
// (evidenciasRetiradas), marca la evidencia en la nube como «retirada» (nunca se elimina) y crea un evento de auditoría.
// Solo los BORRADORES que nunca llegaron a Firebase se pueden descartar; lo oficial se ANULA con motivo.
const RECORD_CLOSED_FOR_FILES=['Anulado','Despachado'];
// h5 (decisión 23-10-2026): en un registro Conforme solo una Administradora puede retirar o reemplazar evidencias,
// con motivo y auditoría; el registro sigue Conforme y queda marcado «Requiere revisión».
const RECORD_CONFORME_STATES=['Conforme','Conforme con observación'];
// h6/h7: cuentas de una misma persona en review-identity.js (igual que personKey() en firestore.rules).
const isEvidenceReviewAuthor=rv=>Boolean(rv&&currentUser&&reviewAuthors(rv).includes(personKey(currentUser.email)));
const isConformeException=r=>r?.conformado===true||RECORD_CONFORME_STATES.includes(r?.estado); // «conformado» es permanente (reglas: conformeRecord)
function recordKindLabel(r){return r.type==='despacho'?(r.kind==='exportacion'?'Despacho exportación':'Despacho nacional'):r.type==='retail'?'Proceso retail · RG-CL-058':r.kind==='rg-cl-001'?'Recepción materia prima · RG-CL-001':r.kind==='rg-cl-063'?'Recepción · RG-CL-063':'Recepción de materiales'}
function recordDateIso(r){return String((r.type==='despacho'?(r.fechaFinal||r.fecha):(r.fecha||r.fechaProceso||r.fechaFinal))||r.createdAt||'').slice(0,10)}
function dmyDate(iso){return /^\d{4}-\d{2}-\d{2}$/.test(iso)?`${iso.slice(8,10)}-${iso.slice(5,7)}-${iso.slice(0,4)}`:iso}
function recordTitle(r){if(r.type==='despacho')return r.items?.[0]?.producto||r.producto||(r.kind==='exportacion'?'Despacho exportación':'Despacho');if(r.type==='retail')return r.productoVariedad||'Proceso retail';return r.producto||(r.kind==='rg-cl-001'?'Materia prima':r.kind==='rg-cl-063'?'Recepción RG-CL-063':'Recepción')}
function recordParty(r){return r.type==='despacho'?(r.cliente||''):r.type==='retail'?(r.cliente||r.productor||''):(r.proveedor||r.productor||'')}
function recordLot(r){return String(r.lote||r.rg001_recepcion||r.loteInterno||'')}
function recordRefs(r){return [r.ovNumero?`OV ${r.ovNumero}`:'',r.documentoFinal||r.factura?`Factura ${r.documentoFinal||r.factura}`:''].filter(Boolean).join(' · ')}
function recordSyncState(r){const rej=currentUser&&rejectedJobs.get(`${currentUser.uid}/qualityRecords/${r.id}`);if(rej)return {k:'rechazado',icon:'⚠',text:`No guardado en el servidor: ${rej.message||rej.code} · sigue solo en este equipo`};if(r._pending)return {k:'pendiente',icon:'⏳',text:'Pendiente de sincronización · aún no está en Firebase'};return {k:'ok',icon:'✓',text:'Confirmado en el servidor'}}
function recordSearchText(r){const iso=recordDateIso(r);return [recordTitle(r),recordParty(r),recordLot(r),recordRefs(r),r.producto,r.productoVariedad,r.proveedor,r.productor,r.cliente,r.variedad,r.ovNumero,r.documentoFinal,r.factura,r.estado,recordKindLabel(r),iso,dmyDate(iso),...(r.items||[]).flatMap(i=>[i.producto,i.lote])].filter(Boolean).join(' ').toLowerCase()}
let draftRecordIds=new Set();
async function refreshDraftIds(){if(!currentUser)return new Set();try{const jobs=await pending(currentUser.uid);return new Set(jobs.filter(j=>j.collection==='qualityRecords'&&j.payload?._atomicAudit?.action==='creación').map(j=>String(j.id)).filter(id=>{const r=records.find(x=>String(x.id)===id);return r&&!r.createdAtServer}))}catch{return new Set()}}
function renderRecords(){
 const host=$('#recordsList');if(!host)return;
 const tokens=($('#searchInput')?.value||'').toLowerCase().split(/\s+/).filter(Boolean),t=$('#filterType')?.value||'all',st=$('#filterSync')?.value||'all';
 const list=records.filter(r=>{if(t!=='all'&&r.type!==t)return false;const s=recordSyncState(r).k;
   if(st==='borrados'){if(r.eliminado!==true)return false}else if(r.eliminado===true)return false;if(st==='pendientes'&&s==='ok')return false;if(st==='rechazados'&&s!=='rechazado')return false;if(st==='anulados'&&r.estado!=='Anulado')return false;if(st==='activos'&&r.estado==='Anulado')return false;if(st==='revision'&&!r.revisionEvidencia?.pendiente)return false;
   if(!tokens.length)return true;const hay=recordSearchText(r);return tokens.every(x=>hay.includes(x))})
  .sort((a,b)=>(recordDateIso(b)+String(b.updatedAt||'')).localeCompare(recordDateIso(a)+String(a.updatedAt||'')));
 const nPend=records.filter(r=>recordSyncState(r).k!=='ok').length,nAnul=records.filter(r=>r.estado==='Anulado'&&r.eliminado!==true).length,nDel=records.filter(r=>r.eliminado===true).length,nRev=records.filter(r=>r.revisionEvidencia?.pendiente).length;
 const sum=$('#recordsSummary');if(sum)sum.textContent=`${list.length} de ${records.length} registros · ${nPend} pendiente(s) de sincronización · ${nAnul} anulado(s)${nDel?` · ${nDel} borrado(s)`:''}${nRev?` · ${nRev} requiere(n) revisión`:''}`;
 const admin=canCurrentUserAuthorize(),write=canCurrentUserWrite();
 host.innerHTML=list.map(r=>{const sync=recordSyncState(r),evidence=enrichWithRemote(r.evidencias,evidenceFor('qualityRecords',r.id)),ev=evidence.length,local=evidence.filter(e=>e.localOnly&&!isRemoteMeta(e)).length,lot=recordLot(r),party=recordParty(r),refs=recordRefs(r);
  const estado=String(r.estado||'Sin estado'),cls=estado.toLowerCase().normalize('NFD').replace(/[^a-z]/g,'');
  const closed=r.estado==='Anulado'||(r.type==='despacho'&&r.estado==='Despachado');
  return `<article class="rec-card sync-${sync.k}${r.estado==='Anulado'?' is-annulled':''}" data-record="${esc(r.id)}">
   <div class="rec-head"><div class="rec-title"><b>${esc(recordTitle(r))}</b>${lot?`<span class="rec-lot">Lote ${esc(lot)}</span>`:''}</div><span class="rec-status st-${cls}">${esc(estado)}</span></div>
   <p class="rec-meta">${[dmyDate(recordDateIso(r)),recordKindLabel(r),party].filter(Boolean).map(esc).join(' · ')}</p>
   ${refs?`<p class="rec-meta">${esc(refs)}</p>`:''}
   <p class="rec-sync"><span aria-hidden="true">${sync.icon}</span> ${esc(sync.text)}${local?` · ${local} archivo(s) solo en este equipo`:''}</p>
   ${r.eliminado===true?`<p class="rec-meta rec-deleted">🗑 Borrado por ${esc(r.eliminadoPor||r.updatedBy||'')} el ${esc(dmyDate(String(r.eliminadoAt||r.updatedAt||'').slice(0,10)))} · Motivo: ${esc(r.motivoAnulacion||'')}</p>`:r.estado==='Anulado'&&r.motivoAnulacion?`<p class="rec-meta">Motivo de anulación: ${esc(r.motivoAnulacion)}</p>`:''}
   ${r.revisionEvidencia?.pendiente?`<p class="rec-review">🔎 Requiere revisión: ${esc(r.revisionEvidencia.tipo==='reemplazo'?'archivo reemplazado':'archivo retirado')} por ${esc(r.revisionEvidencia.por||'')} el ${esc(dmyDate(String(r.revisionEvidencia.at||'').slice(0,10)))} · ${esc(r.revisionEvidencia.motivo||'')}</p>`:''}
   <div class="rec-actions">
    <button type="button" class="primary" data-view-record="${esc(r.id)}">Ver</button>
    <button type="button" class="secondary" data-edit="${esc(r.id)}" ${closed||!write?'disabled title="'+(closed?'Registro cerrado: no se edita':(document.body?.dataset?.role==='gerencia'?'Tu perfil es de Gerencia (solo lectura): no puedes editar registros.':'Tu perfil es de consulta: no puedes editar registros.'))+'"':''}>Editar</button>
    <button type="button" class="secondary" data-evidence="${esc(r.id)}">Evidencias (${ev})</button>
    ${['rg-cl-001','rg-cl-063'].includes(r.kind)?`<button type="button" class="secondary" data-xls-view="${esc(r.id)}">Ver Excel</button><button type="button" class="secondary" data-xls-dl="${esc(r.id)}">Descargar Excel</button>`:`<button type="button" class="secondary" data-pdf="${esc(r.id)}">Descargar PDF</button>`}
    <span class="rec-actions-end">
     <button type="button" class="danger-outline hidden" data-discard="${esc(r.id)}" title="Borrador que nunca llegó a Firebase">Descartar borrador</button>
     ${admin&&write&&r.revisionEvidencia?.pendiente&&!closed?(isEvidenceReviewAuthor(r.revisionEvidencia)?`<small class="rec-review-note">La revisión debe hacerla otra Administradora</small>`:`<button type="button" class="secondary" data-reviewed="${esc(r.id)}">Marcar revisado</button>`):''}
     ${featureOn('borrarFormularios')&&write&&!closed&&sync.k==='ok'&&(admin||r.ownerUid===currentUser?.uid)?`<button type="button" class="danger-outline" data-softdel="${esc(r.id)}">Borrar</button>`:''}
     ${featureOn('borrarFormularios')&&admin&&write&&r.eliminado===true&&sync.k==='ok'?`<button type="button" class="secondary" data-restore="${esc(r.id)}">Restaurar</button><button type="button" class="danger" data-harddel="${esc(r.id)}">Borrar definitivamente</button>`:''}
     ${admin&&write&&!closed&&sync.k==='ok'?`<button type="button" class="danger-outline" data-annul="${esc(r.id)}">Anular</button>`:''}
    </span>
   </div></article>`}).join('')||'<div class="muted rec-empty">Sin registros para la búsqueda o filtros seleccionados.</div>';
 host.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editOperationalRecord(b.dataset.edit));
 host.querySelectorAll('[data-view-record]').forEach(b=>b.onclick=()=>void viewOperationalRecord(b.dataset.viewRecord));
 host.querySelectorAll('[data-xls-view]').forEach(b=>b.onclick=()=>{const r=records.find(x=>x.id===b.dataset.xlsView);if(r)void openReceptionBook(r.kind,r.id)});
 host.querySelectorAll('[data-xls-dl]').forEach(b=>b.onclick=()=>{const r=records.find(x=>x.id===b.dataset.xlsDl);if(r)downloadReceptionExcel(r).catch(e=>alert('No se pudo descargar el Excel: '+e.message))});
 host.querySelectorAll('[data-annul]').forEach(b=>b.onclick=()=>void annulOperationalRecord(b.dataset.annul));
 host.querySelectorAll('[data-softdel]').forEach(b=>b.onclick=()=>void softDeleteRecord(b.dataset.softdel));
 host.querySelectorAll('[data-restore]').forEach(b=>b.onclick=()=>void restoreDeletedRecord(b.dataset.restore));
 host.querySelectorAll('[data-harddel]').forEach(b=>b.onclick=()=>void hardDeleteRecord(b.dataset.harddel));
 host.querySelectorAll('[data-evidence]').forEach(b=>b.onclick=()=>void manageRecordEvidence(b.dataset.evidence));
 host.querySelectorAll('[data-discard]').forEach(b=>b.onclick=()=>void discardDraftRecord(b.dataset.discard));
 host.querySelectorAll('[data-reviewed]').forEach(b=>b.onclick=()=>void markEvidenceReviewed(b.dataset.reviewed));
 host.querySelectorAll('[data-pdf]').forEach(b=>b.onclick=()=>{const r=records.find(x=>x.id===b.dataset.pdf);if(r?.kind==='rg-cl-001')exportRg001Excel(r).catch(e=>alert('No se pudo exportar RG-CL-001: '+e.message));else if(r?.kind==='rg-cl-063')exportRg063Excel(r).catch(e=>alert('No se pudo exportar RG-CL-063: '+e.message));else if(r?.type==='retail')void exportRetailPdf(r);else makePdf(r,false).catch(e=>alert('No se pudo generar el PDF: '+e.message))});
 // Los borradores se identifican en la cola local (asíncrona): se muestran sus botones al terminar.
 void refreshDraftIds().then(ids=>{draftRecordIds=ids;if(!write)return;host.querySelectorAll('[data-discard]').forEach(b=>b.classList.toggle('hidden',!ids.has(String(b.dataset.discard))))});
}
$('#searchInput').oninput=renderRecords;$('#filterType').onchange=renderRecords;$('#filterSync')?.addEventListener('change',renderRecords);

/** Diálogo de confirmación con motivo opcional/obligatorio y palabra de seguridad. Devuelve el motivo (o '') o null si se cancela. */
function confirmDialog({title,html,confirmLabel='Confirmar',reason=false,reasonLabel='Motivo (obligatorio)',word=''}){return new Promise(resolve=>{
 const dlg=document.createElement('dialog');dlg.className='confirm-dialog';
 dlg.innerHTML=`<form method="dialog" novalidate><h3>${esc(title)}</h3><div class="confirm-body">${html}</div>${reason?`<label>${esc(reasonLabel)}<textarea name="reason" rows="3" maxlength="1000" required minlength="5" placeholder="Ej.: foto de otro lote, archivo duplicado, error de carga"></textarea></label>`:''}${word?`<label>Para confirmar escriba <b>${esc(word)}</b><input name="word" autocomplete="off" required></label>`:''}<p class="confirm-error" role="alert"></p><div class="row"><button type="button" class="secondary" data-cancel>Cancelar</button><button type="submit" class="danger" data-ok>${esc(confirmLabel)}</button></div></form>`;
 document.body.appendChild(dlg);let done=false;const finish=v=>{if(done)return;done=true;resolve(v);try{dlg.close()}catch{}dlg.remove()};
 dlg.querySelector('[data-cancel]').onclick=()=>finish(null);dlg.addEventListener('cancel',e=>{e.preventDefault();finish(null)});
 dlg.querySelector('form').onsubmit=e=>{e.preventDefault();const f=e.target;const rs=reason?f.elements.reason.value.trim():'';const err=dlg.querySelector('.confirm-error');
  if(reason&&rs.length<5){err.textContent='Indique un motivo de al menos 5 caracteres.';return}
  if(word&&f.elements.word.value.trim().toUpperCase()!==word){err.textContent=`Escriba ${word} para confirmar.`;return}
  finish(rs)};
 dlg.showModal();(dlg.querySelector('textarea,input')||dlg.querySelector('[data-cancel]')).focus();
})}

function recordEvidenceDoc(recordId,e){return qualityEvidence.find(x=>x.entityCollection==='qualityRecords'&&String(x.entityId)===String(recordId)&&((e.remoteEvidenceId&&x.id===e.remoteEvidenceId)||(e.localPhotoId&&x.id===evidenceId('qualityRecords',recordId,e.localPhotoId))||(e.driveFileId&&x.driveFileId===e.driveFileId)||(e.storageRef&&x.storageRef===e.storageRef)))}
/** Motivo por el que NO se puede quitar el archivo ('' = se puede). Coincide con las reglas de Firestore (evidenceRetirementAllowed). */
function evidenceRemovalBlock(record,e){
 if(!currentUser||!canCurrentUserWrite())return 'Su perfil es de consulta.';
 if(RECORD_CLOSED_FOR_FILES.includes(record.estado))return `Registro ${record.estado}: sus evidencias forman parte del registro cerrado y se conservan. Para corregir, cree un registro de corrección.`;
 const ev=recordEvidenceDoc(record.id,e),admin=canCurrentUserAuthorize();
 if(ev&&ev.status&&ev.status!=='respaldada')return 'Este archivo ya fue retirado o reemplazado.';
 // Fotos obligatorias del RG-CL-058 (manifiesto y controles N/C): las reglas exigen que sigan activas.
 if(record.type==='retail'&&ev&&[...Object.values(record.evidenceManifest||{}),...(record.controls||[]).map(c=>c?.evidenceId)].includes(ev.id))return 'Foto obligatoria del RG-CL-058: se conserva. Si es errónea, anule el registro con motivo y vuelva a registrarlo.';
 if(isConformeException(record))return admin?'':`Registro ${record.conformado&&!RECORD_CONFORME_STATES.includes(record.estado)?'que ya fue Conforme':record.estado}: solo una Administradora puede retirar o reemplazar sus evidencias (con motivo; el registro queda en revisión).`;
 if(ev&&!admin&&ev.ownerUid!==currentUser.uid)return `Archivo subido por ${ev.createdBy||'otra persona'}: solo esa persona o una Administradora puede quitarlo o reemplazarlo.`;
 if(!ev&&!e.localPhotoId&&!admin)return 'Solo una Administradora puede quitar este archivo.';
 return '';
}
function evidenceKind(e){const t=String(e.type||'').toLowerCase(),n=String(e.name||'').toLowerCase();return t.startsWith('image/')||/\.(jpe?g|png|webp|heic)$/.test(n)?'Foto':t.includes('pdf')||n.endsWith('.pdf')?'PDF':/sheet|excel/.test(t)||/\.xlsx?$/.test(n)?'Excel':'Archivo'}
function evidenceWhere(recordId,e){return recordEvidenceDoc(recordId,e)||isRemoteMeta(e)?'En la nube':e.localPhotoId?'Solo en este equipo (pendiente de respaldo)':'Sin copia disponible en este equipo'}
const fmtSize=n=>!n?'':n>1048576?`${(n/1048576).toFixed(1).replace('.',',')} MB`:`${Math.max(1,Math.round(n/1024))} KB`;
async function evidenceThumb(e){try{if(evidenceKind(e)!=='Foto')return '';let blob=e.localPhotoId?(await rgPhotoGet(e.localPhotoId))?.blob:null;if(blob)return URL.createObjectURL(blob);const du=e.dataUrl||qualityEvidence.find(x=>(e.remoteEvidenceId&&x.id===e.remoteEvidenceId)||(e.localPhotoId&&x.localPhotoId===e.localPhotoId))?.dataUrl;if(typeof du==='string'&&du.startsWith('data:image/'))return du}catch{}return ''}

async function manageRecordEvidence(recordId){
 const record=records.find(r=>r.id===recordId);if(!record)return;const evidence=record.evidencias||[],retired=record.evidenciasRetiradas||[];
 const dlg=document.createElement('dialog');dlg.className='evidence-manager-dialog';const urls=[];
 const rows=await Promise.all(evidence.map(async(e,i)=>{const thumb=await evidenceThumb(e);if(thumb.startsWith('blob:'))urls.push(thumb);const block=evidenceRemovalBlock(record,e),kind=evidenceKind(e),doc=recordEvidenceDoc(recordId,e);
  return `<article class="ev-item"><div class="ev-thumb ${thumb?'':'ev-icon'}">${thumb?`<img src="${esc(thumb)}" alt="">`:`<span>${kind}</span>`}</div>
  <div class="ev-info"><b>${esc(e.name||'archivo')}</b><small>${esc([kind,e.label,fmtSize(e.size)].filter(Boolean).join(' · '))}</small><small>${esc(evidenceWhere(recordId,e))}${doc?.createdBy?` · subido por ${esc(doc.createdBy)}`:''}</small></div>
  <div class="ev-actions"><button type="button" class="secondary" data-open="${i}">${kind==='Foto'||kind==='PDF'?'Ver':'Descargar'}</button>${kind==='Foto'||kind==='PDF'?`<button type="button" class="secondary" data-download="${i}">Descargar</button>`:''}${block?`<button type="button" class="secondary" disabled title="${esc(block)}">Reemplazar</button><button type="button" class="danger-outline" disabled title="${esc(block)}">Quitar archivo</button>`:`<button type="button" class="secondary" data-replace="${i}">Reemplazar</button><button type="button" class="danger-outline" data-remove="${i}">Quitar archivo</button>`}</div>
  ${block?`<small class="ev-block">${esc(block)}</small>`:''}</article>`}));
 dlg.innerHTML=`<div class="dialog-head"><div><b>Evidencias · ${esc(recordTitle(record))}</b><small>${esc([recordLot(record)&&`Lote ${recordLot(record)}`,dmyDate(recordDateIso(record)),record.estado].filter(Boolean).join(' · '))}</small></div><button type="button" class="secondary" data-close>Cerrar</button></div>
 ${isConformeException(record)&&canCurrentUserAuthorize()?`<p class="ev-exception">Registro <b>${esc(record.estado)}</b>: como Administradora puede retirar o reemplazar archivos con motivo. El registro <b>seguirá ${esc(record.estado)}</b>, el archivo original se conserva y el registro quedará marcado <b>«Requiere revisión»</b>.</p>`:''}${record.revisionEvidencia?.pendiente?`<p class="ev-review">🔎 Requiere revisión: ${esc(record.revisionEvidencia.tipo==='reemplazo'?'archivo reemplazado':'archivo retirado')} por ${esc(record.revisionEvidencia.por||'')} el ${esc(String(record.revisionEvidencia.at||'').slice(0,16).replace('T',' '))}.</p>`:''}
 <div class="evidence-manager-list">${rows.join('')||'<p class="muted">Este registro no tiene archivos activos.</p>'}</div>
 ${retired.length?`<details class="ev-history"><summary>Historial de archivos retirados o reemplazados (${retired.length})</summary><ul>${retired.map(x=>`<li><b>${esc(x.name||'archivo')}</b> · ${esc(x.label||'')} — ${x.tipo==='reemplazo'?`reemplazado por «${esc(x.reemplazadoPor||'')}»`:'quitado'} por ${esc(x.removedBy||'')} el ${esc(String(x.removedAt||'').slice(0,16).replace('T',' '))}${x.excepcionConforme?` · excepción en registro ${esc(x.estadoRegistro||'Conforme')}`:''}. Motivo: ${esc(x.reason||'')}${x.evidenceDocId?` · original conservado en la nube como «${x.tipo==='reemplazo'?'reemplazada':'retirada'}»`:''}</li>`).join('')}</ul></details>`:''}
 <small class="muted">Quitar un archivo no borra el registro. El archivo deja de contar como evidencia activa; en la nube se conserva marcado como «retirado», con motivo, autor y hora, para auditoría.</small>`;
 document.body.appendChild(dlg);
 const close=()=>{try{dlg.close()}catch{}};dlg.querySelector('[data-close]').onclick=close;
 dlg.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openEvidenceItem(evidence[Number(b.dataset.open)]));
 dlg.querySelectorAll('[data-download]').forEach(b=>b.onclick=()=>openEvidenceItem(evidence[Number(b.dataset.download)],{download:true}).catch(error=>alert('No se pudo descargar el archivo: '+error.message)));
 dlg.querySelectorAll('[data-remove]').forEach(b=>b.onclick=async()=>{const i=Number(b.dataset.remove);close();const ok=await removeRecordEvidence(recordId,i);if(ok!==undefined)void manageRecordEvidence(recordId)});
 dlg.querySelectorAll('[data-replace]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.replace);const pick=document.createElement('input');pick.type='file';pick.accept='image/*,.pdf,.xlsx,.xls';pick.onchange=async()=>{const f=pick.files?.[0];if(!f)return;close();const ok=await removeRecordEvidence(recordId,i,{replaceWith:f});if(ok!==undefined)void manageRecordEvidence(recordId)};pick.click()});
 dlg.addEventListener('close',()=>{urls.forEach(u=>URL.revokeObjectURL(u));dlg.remove()},{once:true});dlg.showModal();
}
async function removeRecordEvidence(recordId,index,{replaceWith=null}={}){
 const record=records.find(r=>r.id===recordId),e=record?.evidencias?.[index];if(!record||!e)return;
 const block=evidenceRemovalBlock(record,e);if(block){alert(block);return false}
 const exception=isConformeException(record),replacing=Boolean(replaceWith),verb=replacing?'Reemplazar':'Quitar';
 if(replacing&&replaceWith.size>25*1024*1024){alert('El archivo de reemplazo supera 25 MB.');return false}
 const reason=await confirmDialog({title:`${verb} archivo${exception?' · excepción en registro '+record.estado:''}`,confirmLabel:`${verb} archivo`,reason:true,html:`<p>${replacing?`Se reemplazará <b>${esc(e.name||'archivo')}</b> por <b>${esc(replaceWith.name)}</b>`:`Se quitará <b>${esc(e.name||'archivo')}</b>`} (${esc(evidenceKind(e))}${e.label?` · ${esc(e.label)}`:''}) del registro <b>${esc(recordTitle(record))}</b>${recordLot(record)?` · lote ${esc(recordLot(record))}`:''}.</p><p>El registro <b>no</b> se borra. El archivo original se conserva en la nube marcado como «${replacing?'reemplazada':'retirada'}», con motivo, autor y hora.</p>${exception?`<p class="ev-exception">Excepción de Administradora: el registro <b>seguirá ${esc(record.estado)}</b> (no cambia de estado) y quedará marcado <b>«Requiere revisión»</b> hasta que una Administradora registre la revisión.</p>`:''}`});
 if(reason===null)return false;
 try{requireWriteAccess();if(exception)requireAuthorizationRole()}catch(err){alert(err.message);return false}
 try{
  const draft=(await refreshDraftIds()).has(String(recordId));const now=new Date().toISOString(),status=replacing?'reemplazada':'retirada',scope=exception?'excepcion-conforme':'';
  const evDoc=recordEvidenceDoc(recordId,e);let queuedEv=null;
  if(!evDoc&&e.localPhotoId&&currentUser)queuedEv=(await pending(currentUser.uid)).find(j=>j.collection==='qualityEvidence'&&j.id===evidenceId('qualityRecords',recordId,e.localPhotoId))||null;
  const evTarget=evDoc||(queuedEv&&!draft?{...queuedEv.payload,id:queuedEv.id}:null);
  const retiredEntry={name:e.name||'',label:e.label||'',type:e.type||'',size:Number(e.size||0),localPhotoId:e.localPhotoId||'',driveFileId:e.driveFileId||'',storageRef:e.storageRef||'',evidenceDocId:evTarget?.id||'',tipo:replacing?'reemplazo':'retiro',...(replacing?{reemplazadoPor:replaceWith.name}:{}),...(exception?{excepcionConforme:true,estadoRegistro:record.estado}:{}),reason,removedAt:now,removedBy:currentUser?.email||'',removedByName:currentUser?.displayName||currentUser?.email||''};
  const next={...record,evidenciasRetiradas:[...(record.evidenciasRetiradas||[]),retiredEntry]};delete next._pending;
  if(exception){const prev=record.revisionEvidencia?.pendiente?record.revisionEvidencia:null;
   const autores=[...new Set([...(prev?(prev.autores||[personKey(prev.por)]):[]),personKey(currentUser.email)])];
   next.revisionEvidencia={pendiente:true,autores,tipo:replacing?'reemplazo':'retiro',archivo:e.name||'',...(replacing?{nuevoArchivo:replaceWith.name}:{}),motivo:reason,por:currentUser.email||'',porNombre:currentUser.displayName||currentUser.email||'',at:now,estadoRegistro:record.estado,cambios:Math.min(999,Number(prev?.cambios||0)+1)}}
  // El archivo nuevo entra por el mismo camino que cualquier evidencia (respaldo local → nube).
  let form=null;if(replacing){form=document.createElement('form');const input=document.createElement('input');input.type='file';input.name=/^image\//.test(replaceWith.type)?'fotos':'adjuntos';const dt=new DataTransfer();dt.items.add(replaceWith);input.files=dt.files;form.appendChild(input)}
  // FINAL: primero el registro (con su historial), después la evidencia. Mientras tanto la evidencia se marca
  // localmente para que la sincronización no la vuelva a mostrar; si el guardado falla, se revierte y no queda nada en cola.
  const localEv=evTarget&&qualityEvidence.find(x=>x.id===evTarget.id),prevStatus=localEv?.status;if(localEv)localEv.status=status;
  try{  await saveRecord(record.type,next,form,{evidencias:record.evidencias.filter((_,i)=>i!==index),newEvidenceExtra:replacing?{label:e.label||'',section:e.section||'',item:e.item||''}:null,auditReason:`${replacing?`Archivo reemplazado: ${e.name||'archivo'} → ${replaceWith.name}`:`Archivo quitado: ${e.name||'archivo'}`}${exception?` (excepción Administradora, registro ${record.estado}; queda en revisión)`:''} — ${reason}`});}
  catch(err){if(localEv)localEv.status=prevStatus;throw err}
  if(localEv)localEv.status=prevStatus;
  if(evTarget)await queueEvidenceRetirement(localEv||evTarget,reason,{status,scope});
  else if(queuedEv&&draft)await removeJobs(currentUser.uid,j=>j.key===queuedEv.key);
  void flushPending();
  // Solo en un borrador que nunca llegó a Firebase se libera la copia local; en registros oficiales se conserva.
  if(draft&&e.localPhotoId&&!evTarget)try{await rgPhotoDelete(e.localPhotoId)}catch(err){console.warn(err)}
  return true;
 }catch(err){alert(`No fue posible ${verb.toLowerCase()} el archivo: `+err.message);return false}
}
async function markEvidenceReviewed(id){
 const r=records.find(x=>String(x.id)===String(id));if(!r?.revisionEvidencia?.pendiente)return;
 try{requireAuthorizationRole()}catch(e){return alert(e.message)}
 const rv=r.revisionEvidencia;
 if(isEvidenceReviewAuthor(rv))return alert('La revisión debe realizarla otra Administradora (otra persona). No puede aprobar un retiro o reemplazo en el que participó, aunque use su segunda cuenta.');
 const note=await confirmDialog({title:'Registrar revisión de evidencias',confirmLabel:'Marcar revisado',reason:true,reasonLabel:'Resultado de la revisión (obligatorio)',html:`<p><b>${esc(recordTitle(r))}</b>${recordLot(r)?` · lote ${esc(recordLot(r))}`:''} · ${esc(r.estado)}</p><p>Cambio pendiente: ${esc(rv.tipo==='reemplazo'?`reemplazo de «${rv.archivo}» por «${rv.nuevoArchivo||''}»`:`retiro de «${rv.archivo}»`)} por ${esc(rv.por)} el ${esc(String(rv.at||'').slice(0,16).replace('T',' '))}. Motivo: ${esc(rv.motivo||'')}${rv.cambios>1?` (${rv.cambios} cambios)`:''}.</p><p>El estado del registro no cambia. Si la revisión concluye que el registro no es válido, anúlelo o cree uno de corrección.</p>`});
 if(note===null)return;
 const now=new Date().toISOString(),done={...rv,pendiente:false,revisadoPor:currentUser.email||'',revisadoNombre:currentUser.displayName||currentUser.email||'',revisadoAt:now,resultado:note};
 const next={...r,revisionEvidencia:done,historialRevisionEvidencia:[...(r.historialRevisionEvidencia||[]),done]};
 delete next._pending; // el historial no se recorta: las reglas exigen que solo crezca
 try{await saveRecord(r.type,next,null,{auditReason:`Revisión de evidencias registrada — ${note}`})}catch(e){return alert('No fue posible registrar la revisión: '+e.message)}
}
// 24-10-2026 · Borrar formularios. «Borrar»: queda oculto (Anulado + eliminado) con motivo y auditoría; se puede restaurar.
async function softDeleteRecord(id){
 if(!featureOn('borrarFormularios'))return alert('Función no habilitada todavía (requiere publicar las reglas nuevas).');
 const r=records.find(x=>String(x.id)===String(id));if(!r||!currentUser)return;
 try{requireWriteAccess()}catch(e){return alert(e.message)}
 const admin=canCurrentUserAuthorize();
 if(!admin&&r.ownerUid!==currentUser.uid)return alert('Control de Calidad solo puede borrar los registros que creó. Pida a la Administradora que lo borre.');
 if(r.estado==='Anulado')return alert('El registro ya está anulado o borrado.');
 if(r.type==='despacho'&&r.estado==='Despachado')return alert('Un despacho ya Despachado no se borra: cree un registro de corrección.');
 if(recordSyncState(r).k!=='ok')return alert('El registro aún no está confirmado en Firebase. Si nunca se sincronizó, use «Descartar borrador».');
 const reason=await confirmDialog({title:'Borrar formulario',confirmLabel:'Borrar',reason:true,reasonLabel:'Motivo (obligatorio)',html:`<p>Se borrará <b>${esc(recordTitle(r))}</b>${recordLot(r)?` · lote ${esc(recordLot(r))}`:''} (${esc(dmyDate(recordDateIso(r)))} · ${esc(recordKindLabel(r))}).</p><p>Dejará de aparecer en Registros y búsquedas. Queda una copia oculta con quién, cuándo y por qué, y la Administradora puede <b>restaurarlo</b> desde el filtro «Borrados».</p>`});
 if(reason===null)return;
 const now=new Date().toISOString();
 const next={...r,estado:'Anulado',motivoAnulacion:reason,eliminado:true,estadoAntesDeBorrar:r.estado||'',eliminadoPor:currentUser.email||'',eliminadoAt:now};delete next._pending;
 try{await saveRecord(r.type,next,null,{softDelete:true,auditReason:`Borrado — ${reason}`})}catch(e){return alert('No fue posible borrar: '+e.message)}
 alert('Formulario borrado. La Administradora puede restaurarlo desde Registros → «Borrados».');
}
async function restoreDeletedRecord(id){
 if(!featureOn('borrarFormularios'))return alert('Función no habilitada todavía (requiere publicar las reglas nuevas).');
 const r=records.find(x=>String(x.id)===String(id));if(!r||!currentUser)return;
 try{requireAuthorizationRole()}catch(e){return alert(e.message)}
 if(r.eliminado!==true||!r.estadoAntesDeBorrar)return alert('Este registro no fue borrado con «Borrar»; no se puede restaurar.');
 const ok=await confirmDialog({title:'Restaurar formulario',confirmLabel:'Restaurar',html:`<p>Se restaurará <b>${esc(recordTitle(r))}</b>${recordLot(r)?` · lote ${esc(recordLot(r))}`:''} a su estado anterior: <b>${esc(r.estadoAntesDeBorrar)}</b>.</p>`});
 if(ok===null)return;
 const next={...r,estado:r.estadoAntesDeBorrar,eliminado:false,restauradoPor:currentUser.email||'',restauradoAt:new Date().toISOString()};delete next._pending;
 try{await saveRecord(r.type,next,null,{restore:true,auditReason:'Restaurado desde Borrados'})}catch(e){return alert('No fue posible restaurar: '+e.message)}
 alert('Formulario restaurado.');
}
// «Borrado definitivo»: solo Administradora, solo registros ya borrados. Deja auditoría permanente del_<id> con lote, producto y motivo.
async function hardDeleteRecord(id){
 if(!featureOn('borrarFormularios'))return alert('Función no habilitada todavía (requiere publicar las reglas nuevas).');
 const r=records.find(x=>String(x.id)===String(id));if(!r||!currentUser)return;
 try{requireAuthorizationRole()}catch(e){return alert(e.message)}
 if(r.eliminado!==true)return alert('Primero use «Borrar»; el borrado definitivo solo se aplica a registros que están en «Borrados».');
 if(!navigator.onLine||!db)return alert('El borrado definitivo necesita conexión con Firebase.');
 const reason=await confirmDialog({title:'Borrado definitivo',confirmLabel:'Borrar definitivamente',word:'BORRAR',reason:true,reasonLabel:'Motivo del borrado definitivo (obligatorio)',html:`<p>Se eliminará <b>para siempre</b> de Firebase <b>${esc(recordTitle(r))}</b>${recordLot(r)?` · lote ${esc(recordLot(r))}`:''} (${esc(dmyDate(recordDateIso(r)))}).</p><p>No se puede deshacer. Solo quedará en Auditoría quién lo borró, cuándo, el lote y el motivo. Los archivos de evidencia ya respaldados se conservan.</p>`});
 if(reason===null)return;
 const aid=`del_${id}`,now=new Date().toISOString();
 const audit={id:aid,entityCollection:'qualityRecords',entityId:String(id),entityRevision:Number(r.revision||1),action:'eliminación definitiva',atClient:now,byUid:currentUser.uid,by:currentUser.email||'',byName:currentUser.displayName||currentUser.email||'',role:String(currentRole||'').toLowerCase(),fromState:'Anulado',toState:'Eliminado',reason:String(reason).slice(0,1000),product:String(recordTitle(r)||'').slice(0,200),batch:String(recordLot(r)||'').slice(0,160),atServer:serverTimestamp()};
 try{const b=writeBatch(db);b.set(doc(db,'qualityAudit',aid),audit);b.delete(doc(db,'qualityRecords',String(id)));await b.commit()}catch(e){return alert('No fue posible borrar definitivamente: '+(e.code==='permission-denied'?'Firebase rechazó la operación (¿reglas publicadas?). ':'')+e.message)}
 const ix=records.findIndex(x=>String(x.id)===String(id));if(ix>=0)records.splice(ix,1);
 local.set('acsa_records',records);renderAll();alert('Formulario eliminado definitivamente. Queda constancia en Auditoría.');
}
async function discardDraftRecord(id){
 const r=records.find(x=>String(x.id)===String(id));if(!r||!currentUser)return;
 try{requireWriteAccess()}catch(e){return alert(e.message)}
 if(flushing){try{await flushing}catch{}}
 if(!(await refreshDraftIds()).has(String(id)))return alert('Este registro ya llegó a Firebase (o no es un borrador de este equipo). No se puede descartar: use «Anular» con motivo para conservar la trazabilidad.');
 if(navigator.onLine&&db){try{const snap=await getDocFromServer(doc(db,'qualityRecords',String(id)));if(snap.exists())return alert('Firebase ya tiene este registro: no se descarta. Recargue la página y use «Anular» si corresponde.')}catch(e){console.warn('Comprobación de borrador',e)}}
 const ev=(r.evidencias||[]).length;
 const ok=await confirmDialog({title:'Descartar borrador',confirmLabel:'Descartar borrador',word:'DESCARTAR',html:`<p>Se eliminará de <b>este equipo</b> el borrador <b>${esc(recordTitle(r))}</b>${recordLot(r)?` · lote ${esc(recordLot(r))}`:''} (${esc(dmyDate(recordDateIso(r)))}), que <b>nunca llegó a Firebase</b>${ev?`, junto con ${ev} archivo(s) adjunto(s)`:''}.</p><p>No afecta a ningún registro oficial. Esta acción no se puede deshacer.</p>`});
 if(ok===null)return;
 // FINAL: volver a comprobar después del diálogo (pudo sincronizarse mientras tanto).
 if(flushing){try{await flushing}catch{}}
 if(!(await refreshDraftIds()).has(String(id)))return alert('Mientras confirmaba, el registro llegó a Firebase: ya no es un borrador. No se descartó nada; use «Anular» si corresponde.');
 if(navigator.onLine&&db){try{if((await getDocFromServer(doc(db,'qualityRecords',String(id)))).exists())return alert('Firebase ya tiene este registro: no se descartó nada.')}catch(e){console.warn('Comprobación de borrador',e)}}
 const isMine=j=>(j.collection==='qualityRecords'&&String(j.id)===String(id))||(j.collection==='qualityEvidence'&&j.payload?.entityCollection==='qualityRecords'&&String(j.payload?.entityId)===String(id))||(j.collection==='qualityAudit'&&j.payload?.entityCollection==='qualityRecords'&&String(j.payload?.entityId)===String(id));
 const removed=await removeJobs(currentUser.uid,isMine);
 for(const e of r.evidencias||[])if(e.localPhotoId&&!recordEvidenceDoc(id,e))try{await rgPhotoDelete(e.localPhotoId)}catch(err){console.warn(err)}
 const ix=records.findIndex(x=>String(x.id)===String(id));if(ix>=0)records.splice(ix,1);rejectedJobs.delete(`${currentUser.uid}/qualityRecords/${id}`);
 try{const log=local.get('acsa_borradores_descartados',[]);log.push({id:String(id),titulo:recordTitle(r),lote:recordLot(r),fecha:recordDateIso(r),tipo:recordKindLabel(r),archivos:ev,trabajosEliminados:removed,por:currentUser.email||'',at:new Date().toISOString()});local.set('acsa_borradores_descartados',log.slice(-300))}catch{}
 local.set('acsa_records',records);pendingStatus();renderAll();
}

async function retireRequirementEvidence(id){
 const req=requirements.find(r=>r.id===id);if(!req?.archivo)return;const reason=correctionReason('retirar FT / requisito');if(reason===null)return;if(!confirm('¿Retirar este archivo? La corrección quedará registrada en auditoría.'))return;
 try{requireWriteAccess()}catch(e){return alert(e.message)}
 const file=req.archivo;if(file.driveFileId){const ev=qualityEvidence.find(x=>x.entityCollection==='qualityRequirements'&&String(x.entityId)===String(id)&&x.driveFileId===file.driveFileId);if(ev)await queueEvidenceRetirement(ev,reason)}
 if(file.localPhotoId)try{await rgPhotoDelete(file.localPhotoId)}catch(e){console.warn(e)}
 req.archivoRetirado={name:file.name||'',driveFileId:file.driveFileId||'',reason,removedAt:new Date().toISOString(),removedBy:currentUser?.email||''};req.archivo=null;req.revision=Number(req.revision||0)+1;req.updatedAt=new Date().toISOString();req.updatedBy=currentUser?.email||'';local.set('acsa_requirements',requirements);
 if(currentUser){await enqueue(currentUser.uid,'qualityRequirements',req.id,req);await enqueueAudit('qualityRequirements',req.id,'retiro de evidencia',{evidenceName:file.name||'',evidenceLabel:'FT / requisito',reason})}
 renderRequirements();pendingStatus();void flushPending();
}
function renderRequirements(){$('#reqList').innerHTML=requirements.map(r=>`<div class="record"><div><b>${esc(r.cliente)}</b><small>${esc(r.producto||'Todos los productos')} · Vida útil mínima ${esc(r.vidaMin||60)}%</small></div><div>${(r.archivo?.localPhotoId||r.archivo?.storageRef||r.archivo?.storageUploaded||r.archivo?.driveUrl||r.archivo?.url||r.archivo?.downloadURL||r.archivo?.downloadUrl||r.archivo?.storageUrl)?`<button type="button" class="secondary linkbtn" data-ft="${esc(r.id)}">Ver FT</button><button type="button" class="danger-outline" data-ft-remove="${esc(r.id)}">Retirar</button>`:''}</div></div>`).join('')||'<div class="muted">Aún no hay FT / requisitos cargados.</div>';$$('[data-ft]',$('#reqList')).forEach(b=>b.onclick=()=>openRequirementFile(b.dataset.ft).catch(e=>alert(e.message)));$$('[data-ft-remove]',$('#reqList')).forEach(b=>b.onclick=()=>retireRequirementEvidence(b.dataset.ft))}
function renderBlocked(){const list=records.filter(r=>['Bloqueado','Rechazado'].includes(r.estado));$('#blockedList').innerHTML=list.map(r=>{const key=r.kind==='exportacion'?(r.lote||'Registro'):(r.lote||r.ovNumero||'Registro');return `<div class="record"><div><b>${esc(key)}</b><small>${esc(r.producto||r.cliente||r.proveedor||'')}</small></div><b class="bad">${esc(r.estado)}</b></div>`}).join('')||'<div class="panel muted">No hay lotes bloqueados.</div>'}
function lifeTable(rows,kind){return `<div style="overflow:auto"><table class="life-table"><thead><tr><th>${kind==='materia'?'Proveedor':'Cliente'}</th><th>Producto</th><th>Lote interno / externo</th><th>Elaboración</th><th>Vencimiento</th><th>Vida útil restante</th><th>Estado</th><th>Origen</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.provider||r.client||'—')}</td><td>${esc(r.product||'')}</td><td>${esc(r.loteInterno||'—')} / ${esc(r.loteExterno||'—')}</td><td>${esc(r.elab||'Sin fecha')}</td><td>${esc(r.venc||'Sin fecha')}</td><td><b>${r.pct===null?'Sin cálculo':r.pct.toFixed(1)+'%'} · ${r.days===null?'Sin días calculados':r.days<0?Math.abs(r.days)+' días vencido':r.days+' días'}</b></td><td><span class="life-pill life-${esc(r.color||'gray')}">${esc(r.label)}</span>${r.missing?'<small>Faltan fechas</small>':''}${r.extendido?`<small>Extendida desde ${esc(r.vencOriginal||'')}</small>`:''}${r.cerrado?`<small>${esc(r.cerrado.by||'')}${r.cerrado.data.nota?' · '+esc(r.cerrado.data.nota):''}</small>`:''}${accionLote(r)?`<small class="vu-accion">${esc(accionLote(r))}</small>`:''}${!r.cerrado&&canCurrentUserWrite()?`<button type="button" class="link" data-vu-cierre="${esc(r._key)}">Cerrar lote</button>`:''}</td><td>${esc(r.source)}${r.source==='Despacho'?(r.dispatched?' · Despachado':' · Salida no confirmada'):''}</td></tr>`).join('')||'<tr><td colspan="8">Sin registros para estos filtros.</td></tr>'}</tbody></table></div>`}
function filteredLifeRows(kind){const prefix=kind==='materia'?'raw':'finished',query=($('#'+prefix+'LifeSearch')?.value||'').trim().toLowerCase(),filter=$('#'+prefix+'LifeFilter')?.value||'all';return allLifeRows(kind).filter(r=>(filter==='all'||filter==='alert'&&r.alert||filter===r.status)&&[r.product,r.loteInterno,r.loteExterno,r.provider,r.client,r.factura].join(' ').toLowerCase().includes(query))}
function renderLifeSection(kind,searchId,filterId,tableId){const all=allLifeRows(kind),rows=filteredLifeRows(kind);const host=$('#'+tableId);if(!host)return;host.onclick=e=>{const b=e.target.closest('[data-vu-cierre]');if(b)vidaLive?.cerrarLote(b.dataset.vuCierre)};host.innerHTML=`<p>Al ${esc(today())} · ${rows.length} de ${all.length} registros · ${all.filter(r=>r.status==='expired').length} vencidos · ${all.filter(r=>r.cerrado).length} cerrados · ${all.filter(r=>['soon','today','orange'].includes(r.status)).length} próximos a vencer · ${all.filter(r=>r.missing||r.invalid).length} con fechas por revisar</p>`+lifeTable(rows,kind)}
function renderLife(){renderLifeSection('materia','rawLifeSearch','rawLifeFilter','rawLifeTable');renderLifeSection('terminado','finishedLifeSearch','finishedLifeFilter','finishedLifeTable');try{vidaLive?.render()}catch(e){console.warn(e)}}
['rawLifeSearch','rawLifeFilter','finishedLifeSearch','finishedLifeFilter'].forEach(id=>$('#'+id)?.addEventListener('input',renderLife));
['rawLifeFilter','finishedLifeFilter'].forEach(id=>$('#'+id)?.addEventListener('change',renderLife));
function excelDate(date){if(!date)return '';const [y,m,d]=String(date).split('-');return y&&m&&d?`${d}-${m}-${y}`:String(date)}
function reportStamp(date){const pad=v=>String(v).padStart(2,'0');return {date:`${pad(date.getDate())}-${pad(date.getMonth()+1)}-${date.getFullYear()}`,time:`${pad(date.getHours())}-${pad(date.getMinutes())}`,year:date.getFullYear()}}
async function verifyPdfBlob(blob){if(!(blob instanceof Blob)||!blob.size||!blob.type||blob.type!=='application/pdf')return false;const head=await blob.slice(0,5).arrayBuffer();const bytes=new Uint8Array(head);const sig=String.fromCharCode(...bytes);return sig==='%PDF-'}
function downloadBlob(blob,filename){const mime=blob?.type||'application/octet-stream';const safe=blob instanceof Blob?blob:new Blob([blob],{type:mime});const url=URL.createObjectURL(safe),a=document.createElement('a');a.href=url;a.download=filename;a.type=mime;if(mime==='application/pdf')a.rel='noopener';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}
function dateLabelWithPads(d){return `${String(d.getDate()).padStart(2,'0')}-${String(d.getMonth()+1).padStart(2,'0')}-${d.getFullYear()}`}
function timeLabelWithPads(d){return `${String(d.getHours()).padStart(2,'0')}-${String(d.getMinutes()).padStart(2,'0')}-${String(d.getSeconds()).padStart(2,'0')}`}
function sanitizeNamePart(value=''){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'_').replace(/^_+|_+$/g,'')}
function dateForStorageParts(d){const year=d.getFullYear();const month=String(d.getMonth()+1).padStart(2,'0');return {year,month}}
function storageRootForModule(module){return {exportacion:`reportes/exportacion`,nacionales:`reportes/nacionales`,'vida-util':`reportes/vida-util`}[module]||`reportes/${module}`}
async function persistGeneratedDocument(blob,filename,module,documentType,contentType,extra={}){
 // Fecha de Chile (antes UTC: después de las 21:00 quedaba registrado el día siguiente).
 const now=new Date(),id=uid(),chileDate=today(),year=Number(chileDate.slice(0,4)),month=chileDate.slice(5,7);
 const localPhotoId=await rgPhotoPut(new File([blob],filename,{type:contentType}),id,'Documento');
 const meta={id,filename,module,documentType,fecha:chileDate,hora:timeLabelWithPads(now),usuario:currentUser?.displayName||currentUser?.email||'',cliente:extra.cliente||'',factura:extra.factura||'',storagePath:`${storageRootForModule(module)}/${year}/${month}/${filename}`,downloadUrl:'',localPhotoId,ownerUid:currentUser?.uid||'',createdAt:now.toISOString(),createdBy:currentUser?.email||'',updatedAt:now.toISOString(),updatedBy:currentUser?.email||'',year,month,_isNew:true};
 generatedDocs.unshift(meta);local.set('acsa_generated_docs',generatedDocs);renderGeneratedDocumentsHistory();
 if(currentUser&&canCurrentUserWrite()){await enqueue(currentUser.uid,'documentosGenerados',id,meta);await flushPending()}
 const stillQueued=async()=>Boolean((await pending(currentUser.uid)).find(j=>j.collection==='documentosGenerados'&&j.id===id));
 if(navigator.onLine&&currentUser&&canCurrentUserWrite()&&!(await stillQueued())){try{meta.storageRef=await uploadNeonFile(meta.storagePath,blobWithType(blob,filename),{parentCollection:'documentosGenerados',parentId:id,name:filename});meta._isNew=false;meta.updatedAt=new Date().toISOString();meta.updatedBy=currentUser.email||'';local.set('acsa_generated_docs',generatedDocs);await enqueue(currentUser.uid,'documentosGenerados',id,meta);await flushPending();}catch(error){console.warn('Documento conservado en este equipo:',error)}}
 return meta;
}
async function downloadGenerated(id){
 const entry=generatedDocs.find(d=>d.id===id);if(!entry)return;
 const saved=entry.localPhotoId?await rgPhotoGet(entry.localPhotoId):null;
 if(saved?.blob){downloadBlob(saved.blob,entry.filename);return}
 if(entry.storageRef&&navigator.onLine){try{downloadBlob(await downloadNeonFile(entry.storageRef),entry.filename);return}catch(error){console.warn('Descarga Storage',error)}}
 const url=entry.downloadUrl;
 if(url){window.open(url,'_blank','noopener');return}
 alert('El archivo no está disponible en este equipo. Genere el PDF nuevamente desde el registro original.');
}

function renderGeneratedDocumentsHistory(){const box=$('#generatedDocumentsHistory');if(!box)return;const module=$('#docHistoryModule')?.value||'all',typ=$('#docHistoryType')?.value||'all',date=($('#docHistoryDate')?.value||'').trim(),cliente=($('#docHistoryCliente')?.value||'').trim().toLowerCase(),factura=($('#docHistoryFactura')?.value||'').trim().toLowerCase(),q=($('#docHistorySearch')?.value||'').trim().toLowerCase();const items=generatedDocs.filter(d=>((module==='all'||d.module===module))&&((typ==='all'||d.documentType===typ))&&(!date||d.fecha===date||d.createdAt?.slice(0,10)===date)&&(!cliente||`${d.cliente||''}`.toLowerCase().includes(cliente))&&(!factura||`${d.factura||''}`.toLowerCase().includes(factura))&&`${d.filename||''} ${d.storagePath||''} ${d.module||''} ${d.cliente||''} ${d.factura||''} ${d.fecha||''}`.toLowerCase().includes(q));box.innerHTML=items.map(d=>`<div class="record"><div><b>${esc(d.filename||'Documento')}</b><small>${esc(d.module||'')} · ${esc(d.documentType||'')} · ${esc(d.fecha||'')} ${esc(d.hora||'')} · ${esc(d.usuario||'')}</small><small>${esc(d.storagePath||'')}</small></div><div><button class="secondary" data-generated="${esc(d.id)}">Descargar</button></div></div>`).join('')||'<div class="muted">Sin documentos generados.</div>';$$('[data-generated]',box).forEach(b=>b.onclick=()=>downloadGenerated(b.dataset.generated).catch(e=>alert(e.message)))}
$('#docHistoryModule')?.addEventListener('change',renderGeneratedDocumentsHistory);$('#docHistoryType')?.addEventListener('change',renderGeneratedDocumentsHistory);$('#docHistoryDate')?.addEventListener('change',renderGeneratedDocumentsHistory);$('#docHistoryCliente')?.addEventListener('input',renderGeneratedDocumentsHistory);$('#docHistoryFactura')?.addEventListener('input',renderGeneratedDocumentsHistory);$('#docHistorySearch')?.addEventListener('input',renderGeneratedDocumentsHistory);
function renderLifeReports(){const box=$('#lifeReportsList');if(!box)return;box.innerHTML=[...lifeReports].sort((a,b)=>String(b.generatedAt||'').localeCompare(String(a.generatedAt||''))).map(r=>`<div class="record"><div><b>${esc(r.filename)}</b><small>${esc(r.type||'')} · ${esc(r.generatedAt||'')}</small></div><button class="secondary" data-life-report="${esc(r.id)}">Descargar</button></div>`).join('')||'<p>Sin reportes Excel generados.</p>';$$('[data-life-report]',box).forEach(b=>b.onclick=async()=>{const r=lifeReports.find(x=>x.id===b.dataset.lifeReport);try{const saved=r.localPhotoId?await rgPhotoGet(r.localPhotoId):null;if(saved?.blob)return downloadBlob(saved.blob,r.filename);if(r.downloadUrl){window.open(r.downloadUrl,'_blank','noopener');return}alert('La copia no está disponible en este equipo. Genere el Excel nuevamente.')}catch(e){alert(e.message)}})}
async function exportLifeExcel(type){
 if(!window.XLSX)return alert('No se pudo cargar la biblioteca Excel.');
 const rows=filteredLifeRows(type),control=today();
 const data=rows.map(r=>({'Fecha de control':control,'Producto':r.product||'','Proveedor / Cliente':r.provider||r.client||'','Documento / Factura':r.factura||'','Lote interno':r.loteInterno||'','Lote externo':r.loteExterno||'','Elaboración':r.elab||'','Vencimiento':r.venc||'','Días restantes':r.days??'','Vida útil restante':r.pct===null?'':r.pct/100,'Estado':r.label,'Origen':r.source}));
 const sheet=XLSX.utils.json_to_sheet(xlsxSafeObjects(data),{header:['Fecha de control','Producto','Proveedor / Cliente','Documento / Factura','Lote interno','Lote externo','Elaboración','Vencimiento','Días restantes','Vida útil restante','Estado','Origen']});
 for(let i=2;i<=data.length+1;i++)if(sheet['J'+i]?.t==='n')sheet['J'+i].z='0.0%';sheet['!cols']=[18,30,28,22,20,20,16,16,16,18,28,18].map(wch=>({wch}));
 const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,sheet,type==='materia'?'Materia prima':'Producto terminado');
 const blob=new Blob([XLSX.write(book,{bookType:'xlsx',type:'array'})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),filename=`Vida_Util_${type==='materia'?'Materia_Prima':'Producto_Terminado'}_${control}_${Date.now()}.xlsx`;
 downloadBlob(blob,filename);
 try{const meta=await persistGeneratedDocument(blob,filename,'vida-util','Excel',blob.type);lifeReports.unshift({...meta,type:type==='materia'?'Materia prima':'Producto terminado',generatedAt:meta.createdAt,createdBy:meta.usuario});local.set('acsa_life_reports',lifeReports);renderLifeReports()}catch(error){alert('Excel descargado; no se pudo conservar una copia local: '+error.message)}
}
$('#exportRawLife')?.addEventListener('click',()=>exportLifeExcel('materia'));$('#exportFinishedLife')?.addEventListener('click',()=>exportLifeExcel('terminado'));
function lifePdfEscape(v=''){return String(v??'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]))}
async function exportLifePdf(type){
 const rows=filteredLifeRows(type),control=today(),title=type==='materia'?'Materia Prima':'Producto Terminado';
 if(!rows.length){alert('No hay registros para exportar con los filtros actuales.');return}
 const html=`<!doctype html><html><head><meta charset="utf-8"><title>Vida útil · ${title}</title><style>body{font-family:Arial,sans-serif;color:#202428;padding:28px}h1{font-size:22px;margin:0}p{color:#667078}.head{border-bottom:3px solid #b08a32;padding-bottom:12px;margin-bottom:18px}.legend{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0 18px}.legend span{padding:5px 8px;border-radius:12px;border:1px solid #ccc;font-size:11px}table{width:100%;border-collapse:collapse;font-size:9px}th,td{border:1px solid #d7dadd;padding:6px;text-align:left;vertical-align:top}th{background:#f1f2f3}.green{background:#e8f6ee}.yellow{background:#fff6cc}.orange{background:#fff0dd}.red{background:#fde7e7}.gray{background:#eef0f1}.foot{margin-top:14px;font-size:9px;color:#667078}@media print{body{padding:0}@page{size:A4 landscape;margin:10mm}}</style></head><body><div class="head"><h1>ACC GLOBAL FOOD · VIDA ÚTIL</h1><p>${title} · Fecha de control ${control} · ${rows.length} registro(s)</p></div><div class="legend"><span class="green">Verde ≥60%</span><span class="yellow">Amarillo 30–&lt;60%</span><span class="orange">Naranjo &lt;30% y ≥30 días</span><span class="red">Rojo &lt;30 días o vencido</span><span class="gray">Gris fechas por revisar</span></div><table><thead><tr><th>Producto</th><th>Proveedor / Cliente</th><th>Documento</th><th>Lote interno</th><th>Lote externo</th><th>Elaboración</th><th>Vencimiento</th><th>Días</th><th>% VU</th><th>Estado</th><th>Origen</th></tr></thead><tbody>${rows.map(r=>`<tr class="${lifePdfEscape(r.color||'gray')}"><td>${lifePdfEscape(r.product)}</td><td>${lifePdfEscape(r.provider||r.client)}</td><td>${lifePdfEscape(r.factura)}</td><td>${lifePdfEscape(r.loteInterno)}</td><td>${lifePdfEscape(r.loteExterno)}</td><td>${lifePdfEscape(r.elab)}</td><td>${lifePdfEscape(r.venc)}</td><td>${r.days??''}</td><td>${r.pct===null?'':r.pct.toFixed(1)+'%'}</td><td>${lifePdfEscape(r.label)}</td><td>${lifePdfEscape(r.source)}</td></tr>`).join('')}</tbody></table><div class="foot">Reporte generado desde Signum. Los filtros visibles al momento de exportar determinan los registros incluidos.</div><script>window.onload=()=>window.print()<\/script></body></html>`;
 const win=window.open('','_blank');if(!win){alert('El navegador bloqueó la vista de impresión.');return}win.document.open();win.document.write(html);win.document.close();
}
$('#exportRawLifePdf')?.addEventListener('click',()=>exportLifePdf('materia'));
$('#exportFinishedLifePdf')?.addEventListener('click',()=>exportLifePdf('terminado'));

// Semana ISO 8601 (lunes a domingo; la semana 1 contiene el primer jueves del año).
function isoWeekFromDate(date){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date||''));if(!m)return '';const dt=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));const day=dt.getUTCDay()||7;dt.setUTCDate(dt.getUTCDate()+4-day);const start=Date.UTC(dt.getUTCFullYear(),0,1);return `${dt.getUTCFullYear()}-S${Math.ceil(((dt-start)/86400000+1)/7)}`}
function normalizeSection(section){return section==='terminado'?'Producto terminado':(section==='recepcion'?'Recepciones':'Materia prima')}
function openLevantamientoDialog(section){const p=$('#lifePhotoDialog');if(!p)return;$('#lifePhotoForm [name="section"]').value=section||'materia';$('#lifePhotoForm [name="producto"]').value='';$('#lifePhotoForm [name="loteInterno"]').value='';$('#lifePhotoForm [name="loteExterno"]').value='';$('#lifePhotoForm [name="fechaElaboracion"]').value='';$('#lifePhotoForm [name="fechaVencimiento"]').value='';$('#lifePhotoForm [name="clienteProveedor"]').value='';$('#lifePhotoForm [name="paisOrigen"]').value='';$('#lifePhotoForm [name="fecha"]').value=today();$('#lifePhotoForm [name="hora"]').value=new Date().toTimeString().slice(0,5);$('#lifePhotoForm [name="semana"]').value=isoWeekFromDate(today());$('#lifePhotoForm [name="usuario"]').value=currentUser?.email||'local';$('#lifePhotoFiles').value='';if($('#lifeCameraFile'))$('#lifeCameraFile').value='';if($('#lifePhotoCount'))$('#lifePhotoCount').textContent='Sin fotografías seleccionadas.';$('#lifePhotoPreview').removeAttribute('src');$('#lifePhotoPreviewOpen').classList.add('hidden');$('#lifeAnalysisStatus').textContent='Sin lectura';$('#detectedLifeData').innerHTML='';p.showModal();}
async function compressImage(file){return new Promise((resolve,reject)=>{const url=URL.createObjectURL(file);const img=new Image();img.onload=()=>{const maxSide=1200,ratio=Math.min(1,maxSide/Math.max(img.width,img.height));const w=Math.max(1,Math.round(img.width*ratio)),h=Math.max(1,Math.round(img.height*ratio));const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,w,h);canvas.toBlob(blob=>{if(!blob){reject(new Error('No se pudo comprimir la imagen.'));return}const compressed=new File([blob],`${clean(file.name.replace(/\.[^/.]+$/,''))}_${Date.now()}.jpg`,{type:'image/jpeg',lastModified:Date.now()});resolve(compressed)},'image/jpeg',0.68);URL.revokeObjectURL(url)};img.onerror=reject;img.src=url})}
// Vida útil: la foto se guarda en IndexedDB (mismo almacén que RG-CL-004); Firestore recibe solo metadatos.
async function uploadLevantamientoPhotos(files,section,docId,producto,lote,fecha){const list=[];const date=new Date(fecha+'T00:00:00');const year=date.getFullYear();const weekNo=String(Number(isoWeekFromDate(fecha).split('-S')[1])||1);const productPart=sanitizeNamePart(producto||'Producto');const lotePart=sanitizeNamePart(lote||'Lote');for(let i=0;i<files.length;i++){const file=files[i];const compressed=await prepareRgPhoto(file);const correlativo=i+1;const name=`${productPart}_${lotePart}_Semana${weekNo}_${year}_${correlativo}.jpg`;const path=`vida-util/${section}/${year}/semana-${weekNo}/${docId}/${name}`;const localPhotoId=await rgPhotoPut(compressed,docId,'Levantamiento vida útil',section);list.push({name,storagePath:path,type:compressed.type||'image/jpeg',size:compressed.size,localPhotoId,storageUploaded:false,localOnly:true,driveFileId:'',driveUrl:'',uploadPending:true});}return list}
function lifeCloudPayload(item){const {_pending,...rest}=item;return {...rest,fotos:(rest.fotos||[]).map(f=>{const {url,...meta}=f;return String(url||'').startsWith('data:')?meta:(url?{...meta,url}:meta)})}}
function parseDateValue(value){if(!value)return '';const cleaned=String(value).trim();if(/\d{4}-\d{2}-\d{2}/.test(cleaned)){const [y,m,d]=cleaned.split('-');return `${y}-${m}-${d}`;}const ddm=/^(\d{1,2})[\-/](\d{1,2})[\-/](\d{4})$/.exec(cleaned);if(ddm){const [,d,m,y]=ddm;return `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;}return ''}
function parseLifeDateFromLine(line){const s=String(line||'').trim();const m=s.match(/(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}|\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2})/);if(!m)return '';return parseDateValue(m[1]);}
function normalizeOCRText(text=''){return String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();}
function parseOCRLifeText(text=''){const raw=String(text||'');const lines=raw.replace(/\r/g,'').split(/\n|\s*\n/).map(l=>l.trim()).filter(Boolean);const out={producto:'',fechaElaboracion:'',fechaVencimiento:'',loteExterno:'',loteInterno:'',clienteProveedor:'',paisOrigen:''};
const findField=(field, patterns)=>{let lineFound='';for(let i=0;i<lines.length;i++){const line=lines[i];if(patterns.some(p=>p.test(line))){lineFound=line;break;}}if(!lineFound)return '';let m=lineFound.match(/(?:N[º°]|NRO|NRO DE|NO|N?°)?\s?LOTE[^:]*[:\-]?\s*([^\n]+)/i) || lineFound.match(/(?:LOTE|LOTE EXTERNO|LOTE INTERNO|NRO DE LOTE)[^:]*[:\-]?\s*([^\n]+)/i);return m?m[1].trim():'';};
// Producto y nombre
for(const line of lines){const low=line.toLowerCase();if(/nombre del producto|producto/.test(low)) {out.producto=normalizeOCRText(line.replace(/nombre del producto|producto|PRODUCTO/gi,'').trim()).replace(/^[\s:\-]+/,'');break;}}
const corr = raw.match(/(?:nombre del producto|producto)[^\n:]*[:\-]?\s*([A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ\-\s\.]+?)(?:\n|\r|\s{2,}|\s{3,})/i);
if(!out.producto && corr) out.producto=normalizeOCRText(corr[1]);
for(const line of lines){if(/nombre del producto|producto/.test(line) && !out.producto) {out.producto=line.replace(/.*PRODUCTO[:\-]?\s*/i,'').trim();break;}}
// Fechas y lotes de etiqueta: fecha elaboracion y vencimiento
for(const line of lines){if(/elaboracion|fecha de elaboracion|fecha de.*elaboración/.test(line.toLowerCase())) {const neg=line.replace(/.*(?:elaboracion|fecha de elaboración|fecha de elaboraci[óo]n)\s*[:\-]?\s*/i,'').trim();out.fechaElaboracion=parseDateValue(neg) || parseLifeDateFromLine(line);break;}}
for(const line of lines){if(/vencimiento|fecha de vencimiento|fecha vencimiento/.test(line.toLowerCase())) {const neg=line.replace(/.*(?:vencimiento|fecha de vencimiento)\s*[:\-]?\s*/i,'').trim();out.fechaVencimiento=parseDateValue(neg) || parseLifeDateFromLine(line);break;}}
const dates=raw.match(/\d{1,2}[\/-]\d{1,2}[\/-]\d{4}|\d{4}[\/-]\d{1,2}[\/-]\d{1,2}/g)||[];
if(!out.fechaElaboracion){const idx=lines.findIndex(l=>/elaboracion|fecha de elaboracion|fecha .*elabor/.test(l.toLowerCase()));if(idx>=0){const nxt=lines[idx+1]||'';out.fechaElaboracion=parseDateValue(nxt)||parseLifeDateFromLine(lines[idx])||parseDateValue(dates.find(d=>d));}}
if(!out.fechaVencimiento){const idx=lines.findIndex(l=>/vencimiento|fecha de vencimiento/.test(l.toLowerCase()));if(idx>=0){const nxt=lines[idx+1]||'';out.fechaVencimiento=parseDateValue(nxt)||parseLifeDateFromLine(lines[idx])||parseDateValue(dates.find(d=>d));}}
// Nro/n° lote / lote externo
for(const line of lines){if(/(?:nro de lote|n[º°] lote|n\s*lote|lote externo|lote no\.|lote|nro de lote).*/i.test(line)){const clean=line.replace(/.*(?:nro de lote|n[º°] lote|n\s*lote|lote externo|lote no\.|lote)[^0-9A-Za-zÁÉÍÓÚÜÑáéíóúüñ]*\s*/i,'').trim();out.loteExterno=clean.replace(/[^A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ\-\/\. ]/g,'').trim();break;}}
if(!out.loteExterno){const t=raw.match(/(?:nro de lote|n[º°] lote|n\s*lote|lote externo)(?:\s*[:\-]?\s*)([^\n]+)/i);if(t)out.loteExterno=normalizeOCRText(t[1]);}
// Lote interno si aparece en la etiqueta
for(const line of lines){if(/lote interno|interno/.test(line.toLowerCase())){out.loteInterno=line.replace(/.*(?:lote interno|interno)\s*[:\-]?\s*/i,'').trim();break;}}
// Cliente o proveedor
for(const line of lines){if(/cliente|proveedor|proveedora/.test(line.toLowerCase())){out.clienteProveedor=line.replace(/.*(?:cliente|proveedor|proveedora)\s*[:\-]?\s*/i,'').trim();break;}}
// País origen
for(const line of lines){if(/pais de origen|origen|pa[íi]s/.test(line.toLowerCase())){out.paisOrigen=line.replace(/.*(?:pais de origen|origen|pa[íi]s de origen)\s*[:\-]?\s*/i,'').trim();break;}}
return out;}
function recoverInternalLotFromRecords(product,loteExterno){if(!product&& !loteExterno)return '';const prod=normalizeSearch(product||'');const ext=normalizeSearch(loteExterno||'');if(!prod&& !ext)return '';const candidates=[];
for(const r of records){
 if(r.type==='recepcion'){
  const rowProduct=normalizeSearch(r.producto||r.item||'');
  const rowLoteExterno=normalizeSearch(r.loteExterno||r.lote||'');
  if((prod && rowProduct.includes(prod)) || (ext && rowLoteExterno.includes(ext))){
   const lot=r.loteInterno||r.lote||'';
   if(lot)candidates.push(lot)
  }
 }
 if(r.type==='despacho'){
  for(const item of r.items||[]){
   const rowProduct=normalizeSearch(item.producto||r.producto||'');
   const rowLoteExterno=normalizeSearch(item.loteExterno||item.lote||r.loteExterno||r.lote||'');
   if((prod && rowProduct.includes(prod)) || (ext && rowLoteExterno.includes(ext))){
    const lot=item.loteInterno||item.lote||'';
    if(lot)candidates.push(lot)
   }
  }
 }
}
return candidates.find(Boolean)||''}
function normalizeSearch(value=''){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,' ').trim().toLowerCase();}
function applyDetectedLifeData(parsed){const form=$('#lifePhotoForm');if(!form)return;const producto=parsed.producto||'';const lotExt=parsed.loteExterno||'';const lotInt=parsed.loteInterno||recoverInternalLotFromRecords(producto,lotExt);if(producto)form.producto.value=producto;if(parsed.fechaElaboracion)form.fechaElaboracion.value=parseDateValue(parsed.fechaElaboracion);if(parsed.fechaVencimiento)form.fechaVencimiento.value=parseDateValue(parsed.fechaVencimiento);if(lotExt)form.loteExterno.value=lotExt;if(lotInt)form.loteInterno.value=lotInt;if(parsed.clienteProveedor)form.clienteProveedor.value=parsed.clienteProveedor;if(parsed.paisOrigen)form.paisOrigen.value=parsed.paisOrigen;const computed={pct:lifePct(form.fechaElaboracion.value,form.fechaVencimiento.value,today()),meses:lifeMonthsRemaining(form.fechaVencimiento.value,today())};$('#detectedLifeData').innerHTML=`<span class="detected-row">Producto: ${esc(producto||'—')}</span><span class="detected-row">Elab: ${esc(form.fechaElaboracion.value||'—')}</span><span class="detected-row">Venc: ${esc(form.fechaVencimiento.value||'—')}</span><span class="detected-row">Lote ext: ${esc(lotExt||'—')}</span><span class="detected-row">Lote int: ${esc(lotInt||'—')}</span><span class="detected-row">${computed.pct===null?'Vida útil: —':`Vida útil: ${Number(computed.pct).toFixed(1)}%`}</span><span class="detected-row">${computed.meses===null?'Meses: —':`Meses: ${computed.meses}`}</span>`}
function lifeMonthsRemaining(venc,control=today()){if(!venc||!control)return null;const a=new Date(control+'T12:00:00');const b=new Date(venc+'T12:00:00');const months=(b.getFullYear()-a.getFullYear())*12+(b.getMonth()-a.getMonth());return Math.max(0,months)}
async function analyzeLifeLabelFromImage(file){if(!file)throw new Error('Seleccione una foto de etiqueta.');if(!window.Tesseract || !window.Tesseract.recognize)throw new Error('No se pudo cargar Tesseract.js en este navegador.');$('#lifeAnalysisStatus').textContent='Analizando etiqueta…';$('#detectedLifeData').innerHTML='<span class="detected-row">Analizando etiqueta…</span>';
try{const res=await window.Tesseract.recognize(file,'spa+eng',{logger:m=>{if(m.status==='recognizing text')$('#lifeAnalysisStatus').textContent='Analizando etiqueta…';}});const text=res.data.text||'';const parsed=parseOCRLifeText(text);return parsed}catch(e){throw e}}
async function analyzeLifeLabel(){const files=$('#lifePhotoFiles').files||[];const first=files[0];if(!first){$('#lifeAnalysisStatus').textContent='Primero cargue una fotografía de etiqueta.';return;}try{$('#lifeAnalysisStatus').textContent='Analizando etiqueta…';const parsed=await analyzeLifeLabelFromImage(first);if(parsed.producto||parsed.fechaElaboracion||parsed.fechaVencimiento||parsed.loteExterno||parsed.loteInterno||parsed.clienteProveedor||parsed.paisOrigen){applyDetectedLifeData(parsed);$('#lifeAnalysisStatus').textContent='Datos detectados';}else{$('#lifeAnalysisStatus').textContent='No se detectó información útil. Repita la foto.';$('#detectedLifeData').innerHTML='<span class="detected-row">No se detectó información útil</span>'}}catch(e){$('#lifeAnalysisStatus').textContent='La lectura de etiqueta falló.';console.error(e);$('#detectedLifeData').innerHTML=`<span class="detected-row bad">No se pudo leer la etiqueta: ${esc(e.message||e)}</span>`}}
async function saveLevantamiento(e){e.preventDefault();const f=e.target;if(f.dataset.saving)return;const d=formPlain(f);const files=[...($('#lifePhotoFiles').files||[])];if(!d.seccion&&d.section)d.seccion=d.section;if(!d.producto||!d.fecha||!d.hora){alert('Ingrese producto, fecha y hora.');return}if(!currentUser){alert('Inicie sesión antes de guardar.');return}
try{requireWriteAccess()}catch(err){alert(err.message);return}
const buttons=$$('button[type="submit"]',f);f.dataset.saving='true';buttons.forEach(b=>b.disabled=true);
try{const id=uid();const payload={id,section:d.section,producto:d.producto,loteInterno:d.loteInterno||'',loteExterno:d.loteExterno||'',fechaElaboracion:d.fechaElaboracion||'',fechaVencimiento:d.fechaVencimiento||'',clienteProveedor:d.clienteProveedor||'',paisOrigen:d.paisOrigen||'',fecha:d.fecha,hora:d.hora,semana:d.semana||isoWeekFromDate(d.fecha),usuario:d.usuario||currentUser?.email||'local',fotos:[],ownerUid:currentUser.uid,revision:1,createdAt:new Date().toISOString(),createdBy:currentUser?.email||'local',updatedAt:new Date().toISOString(),updatedBy:currentUser?.email||'',_isNew:true};
payload.fotos=files.length?await uploadLevantamientoPhotos(files,d.section,id,d.producto,d.loteInterno||d.loteExterno||'',d.fecha):[];
await enqueue(currentUser.uid,'vidaUtilLevantamientos',id,lifeCloudPayload(payload));
await enqueueAudit('vidaUtilLevantamientos',id,'creación');
lifeLevantamientos.unshift({...payload,_pending:true});
try{local.set('acsa_life_levantamientos',lifeLevantamientos)}catch(error){console.warn('Levantamiento recuperable desde la cola local.',error)}
renderLife();renderAttention();renderLevantamientoHistory();pendingStatus();{const saved=lifeLevantamientos[0];void Promise.resolve(flushPending()).then(()=>syncLifeMedia(saved)).catch(e=>console.warn(e))}
const photos=payload.fotos.length?' Las fotografías quedaron guardadas localmente y su respaldo remoto se intentará sin bloquear este guardado.':' Sin fotografías.';
alert('Levantamiento guardado en este equipo. Pendiente de confirmación del servidor.'+photos);
f.reset();$('#lifePhotoDialog').close();}
catch(err){alert('No fue posible guardar el levantamiento: '+err.message)}
finally{delete f.dataset.saving;buttons.forEach(b=>b.disabled=false)}}
function renderLevantamientoHistory(){
  renderLevantamientoHistoryForSection('materia');
  renderLevantamientoHistoryForSection('terminado');
  renderLevantamientoHistoryForSection('recepcion');
}
function rawHistoryItemMatchesType(item){return normalizeLifeSection(item.section)==='materia'}
function finishedHistoryItemMatchesType(item){return normalizeLifeSection(item.section)==='terminado'}
function normalizeLifeSection(section){return section==='recepcion'?'recepcion':(section==='terminado'||section==='producto'?'terminado':'materia');}
function lifeHistoryElements(section){
  const prefix=section==='materia'?'raw':(section==='terminado'?'finished':'reception');
  return {listBox:$(`#${prefix}LifeHistoryList`),searchBox:$(`#${prefix}LifeHistorySearch`),weekBox:$(`#${prefix}LifeHistoryWeek`),dateBox:$(`#${prefix}LifeHistoryDate`),panelBox:$(`#${prefix}LifeHistory`)};
}
function exportLifeLevantamientoHistory(section){
  if(!window.XLSX)return alert('No se pudo cargar la biblioteca Excel.');
  const {searchBox,weekBox,dateBox}=lifeHistoryElements(section);
  const q=(searchBox?.value||'').trim().toLowerCase();
  const week=(weekBox?.value||'').trim();
  const date=(dateBox?.value||'').trim();
  const rows=lifeLevantamientos.filter(item=>normalizeLifeSection(item.section)===section).filter(item=>{
    const text=`${item.producto||''} ${item.loteInterno||''} ${item.loteExterno||''} ${item.clienteProveedor||''}`.toLowerCase();
    return text.includes(q)&&(!week||item.semana===week)&&(!date||item.fecha===date);
  });
  if(!rows.length){alert('No hay registros para exportar con los filtros actuales.');return;}
  const data=rows.map(item=>({
    'Sección':normalizeSection(item.section),
    'Producto':item.producto||'',
    'Lote interno':item.loteInterno||'',
    'Lote externo':item.loteExterno||'',
    'Cliente / Proveedor':item.clienteProveedor||'',
    'País de origen':item.paisOrigen||'',
    'Fecha elaboración':item.fechaElaboracion||'',
    'Fecha vencimiento':item.fechaVencimiento||'',
    'Fecha levantamiento':item.fecha||'',
    'Semana':item.semana||'',
    'Hora':item.hora||'',
    'Usuario':item.usuario||'',
    'Cantidad de fotografías':item.fotos?.length||0
  }));
  const sheet=window.XLSX.utils.json_to_sheet(xlsxSafeObjects(data));
  const book=window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(book,sheet,normalizeSection(section));
  const blob=new Blob([window.XLSX.write(book,{bookType:'xlsx',type:'array'})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  const now=new Date(),stamp=reportStamp(now),label=section==='materia'?'Materia_Prima':(section==='terminado'?'Producto_Terminado':'Recepciones');
  downloadBlob(blob,`Vida_Util_Levantamientos_${label}_${stamp.date}_${stamp.time}.xlsx`);
}
function renderLevantamientoHistoryForSection(section){
  const {listBox,searchBox,weekBox,dateBox,panelBox}=lifeHistoryElements(section);
  if(!listBox||!searchBox||!weekBox||!dateBox||!panelBox)return;
  const q=(searchBox.value||'').trim().toLowerCase();
  const week=(weekBox.value||'').trim();
  const date=(dateBox.value||'').trim();
  const weeks=[...new Set(lifeLevantamientos.filter(x=>normalizeLifeSection(x.section)===section).map(x=>x.semana).filter(Boolean))].sort();
  {const selectedWeek=weekBox.value;
    weekBox.innerHTML='<option value="">Todas las semanas</option>'+weeks.map(w=>`<option value="${esc(w)}">${esc(w)}</option>`).join('');
    weekBox.value=weeks.includes(selectedWeek)?selectedWeek:'';}
  const filtered=lifeLevantamientos.filter(item=>normalizeLifeSection(item.section)===section).filter(item=>{
    const text=`${item.producto||''} ${item.loteInterno||''} ${item.loteExterno||''} ${item.clienteProveedor||''}`.toLowerCase();
    const matchText=text.includes(q);
    const matchWeek=!week||item.semana===week;
    const matchDate=!date||item.fecha===date;
    return matchText&&matchWeek&&matchDate;
  });
  if(!filtered.length){listBox.innerHTML='<div class="muted">Sin levantamientos con fotografías.</div>';return;}
  listBox.innerHTML=filtered.map(item=>`<div class="life-levant-card">
    <div class="card-content">
      <div class="card-title"><b>${esc(normalizeSection(item.section))}</b></div>
      <div class="card-meta">
        <span><b>Producto:</b> ${esc(item.producto||'—')}</span>
        <span><b>Lote interno:</b> ${esc(item.loteInterno||'—')}</span>
        <span><b>Lote externo:</b> ${esc(item.loteExterno||'—')}</span>
        <span><b>Cliente/Proveedor:</b> ${esc(item.clienteProveedor||'—')}</span>
        <span><b>Fecha:</b> ${esc(item.fecha||'—')}</span>
        <span><b>Semana:</b> ${esc(item.semana||'—')}</span>
        <span><b>Usuario:</b> ${esc(item.usuario||'—')}</span>
        <span><b>Cantidad de fotografías:</b> ${esc(item.fotos?.length||0)}</span>
        <span><b>Estado:</b> ${item._pending?'Guardado en este equipo; pendiente de nube':'Datos confirmados en nube'}${(item.fotos||[]).some(f=>f.localOnly)?' · Fotos solo en este equipo':''}</span>
      </div>
    </div>
    <div class="card-actions">
      <button type="button" class="secondary" data-life-edit="${esc(item.id)}">Editar</button>
      <button type="button" class="secondary" data-life-photo="${esc(item.id)}">📷 Ver ${item.fotos?.length||0} ${item.fotos?.length===1?'foto':'fotos'}</button>
      <button type="button" class="danger-outline" data-life-delete="${esc(item.id)}">Eliminar registro</button>
    </div>
  </div>`).join('');
  $$('[data-life-photo]',listBox).forEach(btn=>btn.onclick=()=>{const item=lifeLevantamientos.find(x=>x.id===btn.dataset.lifePhoto);if(!item)return;openLifeGallery(item).catch(e=>alert(e.message));});
  $$('[data-life-delete]',listBox).forEach(btn=>btn.onclick=()=>deleteLifeRecord(btn.dataset.lifeDelete));
  $$('[data-life-edit]',listBox).forEach(btn=>btn.onclick=()=>{const item=lifeLevantamientos.find(x=>x.id===btn.dataset.lifeEdit);if(!item)return;openLevantamientoEditDialog(item);});
}
function correctionReason(action){
 const reason=prompt(`Motivo de la corrección (${action}):\nEj.: fotografía borrosa, archivo equivocado, registro duplicado.`);
 if(reason===null)return null;const cleanReason=reason.trim();if(cleanReason.length<5){alert('Ingrese un motivo de corrección claro.');return null}return cleanReason;
}
async function markLifeEvidenceRemoved(item,photo,reason){
 const ev=qualityEvidence.find(x=>x.entityCollection==='vidaUtilLevantamientos'&&String(x.entityId)===String(item.id)&&(x.localPhotoId===photo.localPhotoId||x.driveFileId&&x.driveFileId===photo.driveFileId));
 if(!ev)return;
 await queueEvidenceRetirement(ev,reason);
}
async function deleteLifeRecord(id){
 const item=lifeLevantamientos.find(x=>x.id===id);if(!item)return;
 const reason=correctionReason('retirar registro');if(reason===null)return;
 if(!confirm('¿Retirar este levantamiento? Se ocultará del uso operativo, pero la corrección quedará en auditoría.'))return;
 try{requireWriteAccess()}catch(e){alert(e.message);return}
 for(const photo of item.fotos||[])await markLifeEvidenceRemoved(item,photo,reason);
 lifeLevantamientos=lifeLevantamientos.filter(x=>x.id!==id);local.set('acsa_life_levantamientos',lifeLevantamientos);
 if(currentUser){await enqueue(currentUser.uid,'vidaUtilLevantamientos',id,{...item,deleted:true,deletedAt:new Date().toISOString(),deletedBy:currentUser.email||'',deleteReason:reason,revision:Number(item.revision||0)+1,updatedAt:new Date().toISOString(),updatedBy:currentUser.email||''});await enqueueAudit('vidaUtilLevantamientos',id,'retiro de registro por corrección',{reason,recordSnapshot:{producto:item.producto||'',loteInterno:item.loteInterno||'',loteExterno:item.loteExterno||'',fecha:item.fecha||'',photos:(item.fotos||[]).map(p=>({name:p.name||'',localPhotoId:p.localPhotoId||'',driveFileId:p.driveFileId||''}))}});}
 renderLife();renderAttention();renderLevantamientoHistory();void flushPending();
}
async function deleteLifePhoto(recordId,index){
 const item=lifeLevantamientos.find(x=>x.id===recordId),photo=item?.fotos?.[index];if(!item||!photo)return;
 const reason=correctionReason('retirar fotografía');if(reason===null)return;
 if(!confirm('¿Retirar esta fotografía? La evidencia quedará identificada como retirada en la auditoría.'))return;
 try{requireWriteAccess()}catch(e){alert(e.message);return}
 await markLifeEvidenceRemoved(item,photo,reason);
 item.fotos.splice(index,1);item.revision=Number(item.revision||0)+1;item.updatedAt=new Date().toISOString();item.updatedBy=currentUser?.email||'local';
 local.set('acsa_life_levantamientos',lifeLevantamientos);
 if(currentUser){await enqueue(currentUser.uid,'vidaUtilLevantamientos',item.id,lifeCloudPayload(item));await enqueueAudit('vidaUtilLevantamientos',item.id,'retiro de fotografía por corrección',{reason,evidenceName:photo.name||'',localPhotoId:photo.localPhotoId||'',driveFileId:photo.driveFileId||''});}
 renderLevantamientoHistory();void flushPending();
}
function openLevantamientoEditDialog(item){
  const form=$('#lifeEditForm');
  if(!form||!item)return;
  form.id.value=item.id||'';
  form.producto.value=item.producto||'';
  form.loteInterno.value=item.loteInterno||'';
  form.loteExterno.value=item.loteExterno||'';
  form.fechaElaboracion.value=item.fechaElaboracion||'';
  form.fechaVencimiento.value=item.fechaVencimiento||'';
  form.clienteProveedor.value=item.clienteProveedor||'';
  form.paisOrigen.value=item.paisOrigen||'';
  $('#lifeEditDialog')?.showModal();
}
async function saveLevantamientoEdit(e){
  e.preventDefault();
  const form=e.target;
  if(!form||!form.id.value)return;
  const index=lifeLevantamientos.findIndex(x=>x.id===form.id.value);
  if(index<0)return;
  const current=lifeLevantamientos[index];
  const patch={
    producto:form.producto.value.trim(),
    loteInterno:form.loteInterno.value.trim(),
    loteExterno:form.loteExterno.value.trim(),
    fechaElaboracion:form.fechaElaboracion.value,
    fechaVencimiento:form.fechaVencimiento.value,
    clienteProveedor:form.clienteProveedor.value.trim(),
    paisOrigen:form.paisOrigen.value.trim(),
    revision:Number(current.revision||0)+1,
    updatedAt:new Date().toISOString(),
    updatedBy:currentUser?.email||''
  };
  if(!patch.producto){alert('Debe ingresar producto.');return;}
  if(!currentUser){alert('Inicie sesión antes de guardar.');return;}
  try{requireWriteAccess()}catch(err){alert(err.message);return;}
  const merged={...current,...patch};
  try{
    // Solo los campos editados; si ya había un envío pendiente, se combina con él.
    const queued=(await pending(currentUser.uid)).find(j=>j.collection==='vidaUtilLevantamientos'&&j.id===current.id);
    await enqueue(currentUser.uid,'vidaUtilLevantamientos',current.id,{...(queued?.payload||{id:current.id}),...patch});
    await enqueueAudit('vidaUtilLevantamientos',current.id,'actualización');
  }catch(err){alert('No fue posible guardar la edición: '+err.message);return;}
  lifeLevantamientos[index]={...merged,_pending:true};
  try{local.set('acsa_life_levantamientos',lifeLevantamientos)}catch(error){console.warn('Edición recuperable desde la cola local.',error)}
  renderLife();renderAttention();renderLevantamientoHistory();pendingStatus();void flushPending();
  $('#lifeEditDialog')?.close();
  alert('Levantamiento actualizado en este equipo. Pendiente de confirmación del servidor.');
}
$('#lifeEditForm')?.addEventListener('submit',saveLevantamientoEdit);
$('#closeLifeEditDialog')?.addEventListener('click',()=>$('#lifeEditDialog')?.close());
$('#cancelLifeEdit')?.addEventListener('click',()=>$('#lifeEditDialog')?.close());
async function openLifeGallery(item){
  const dialog=$('#lifeGalleryDialog');
  if(!dialog)return;
  const grid=$('#lifeGalleryGrid'),img=$('#lifeGalleryImage'),caption=$('#lifeGalleryCaption');
  const files=[];
  for(const f of item.fotos||[]){let url='';if(f.localPhotoId){try{const saved=await rgPhotoGet(f.localPhotoId);if(saved?.blob)url=URL.createObjectURL(saved.blob)}catch(error){console.warn(error)}}if(!url){try{const remote=await remoteBlobFromMeta(f);if(remote)url=URL.createObjectURL(remote)}catch(error){console.warn(error)}}if(url)files.push({name:f.name||'Foto',url,storagePath:f.storagePath||'',originalIndex:(item.fotos||[]).indexOf(f)})}
  const missing=(item.fotos||[]).length-files.length;
  if(!files.length){grid.innerHTML=`<div class="no-img muted">${missing?'Las fotografías están guardadas en el equipo de origen; no están disponibles aquí.':'Sin fotos'}</div>`;caption.textContent='';img.removeAttribute('src');dialog.showModal();return;}
  let idx=0;
  grid.innerHTML='';
  files.forEach((file,i)=>{const thumb=document.createElement('img');thumb.className='gallery-thumb';thumb.src=file.url;thumb.alt=file.name;thumb.title=file.name;thumb.onclick=()=>{idx=i;renderGalleryFile(file,i,files,img,caption,grid)};grid.appendChild(thumb)});
  function renderGalleryFile(file,i,list,imgEl,cap,gridEl){
    idx=i;
    imgEl.src=file.url;
    imgEl.alt=file.name;
    cap.textContent=`${esc(item.producto||'Levantamiento')} · ${esc(item.loteInterno||item.loteExterno||'—')}`;
    $$('img.gallery-thumb',gridEl).forEach((t,j)=>t.classList.toggle('active',j===i));
  }
  img.src=files[0].url;
  img.alt=files[0].name;
  caption.textContent=`${item.producto||'Levantamiento'} · ${item.loteInterno||item.loteExterno||'—'}`;
  img.className='life-gallery-full';
  const prev=$('#lifeGalleryPrev'),next=$('#lifeGalleryNext'),download=$('#lifeGalleryDownload'),close=$('#lifeGalleryClose');
  prev.onclick=()=>{if(!files.length)return;idx=(idx-1+files.length)%files.length;renderGalleryFile(files[idx],idx,files,img,caption,grid)};
  next.onclick=()=>{if(!files.length)return;idx=(idx+1)%files.length;renderGalleryFile(files[idx],idx,files,img,caption,grid)};
  download.onclick=()=>{const file=files[idx];if(!file)return;const a=document.createElement('a');a.href=file.url;a.download=file.name||`foto_${idx+1}.jpg`;a.target='_blank';a.rel='noopener';a.click();};
  const del=$('#lifeGalleryDelete');if(del)del.onclick=async()=>{const file=files[idx];if(!file)return;await deleteLifePhoto(item.id,file.originalIndex);dialog.close();};
  close.onclick=()=>dialog.close();
  const closeLifeGallery=$('#closeLifeGallery');
  if(closeLifeGallery){closeLifeGallery.onclick=()=>dialog.close();}
  dialog.showModal();
}
function ensureReceptionLifePanel(){
  const vida=$('#vida'),reports=$('#lifeReportsList')?.closest('.panel');
  if(!vida||$('#receptionLifeHistory'))return;
  const panel=document.createElement('div');panel.className='panel life-section';panel.innerHTML='<h2>Recepciones</h2><p class="muted">Levantamientos de vida útil tomados durante la recepción.</p><div class="filters"><button type="button" id="receptionLifeTakePhoto" class="primary">Nuevo levantamiento de recepción</button><button type="button" id="receptionLifeShowHistory" class="secondary">Ver historial</button></div><div id="receptionLifeHistory" class="life-history-panel hidden"><div class="filters"><input id="receptionLifeHistorySearch" placeholder="Buscar por producto, lote o proveedor"><select id="receptionLifeHistoryWeek"></select><input id="receptionLifeHistoryDate" type="date"><button type="button" id="exportReceptionLevantamientoHistory" class="secondary">Exportar filtros</button></div><div id="receptionLifeHistoryList" class="records"></div></div>';
  vida.insertBefore(panel,reports||null);
}
function openSectionLevantamiento(section){
  const selector=$('#lifePhotoForm [name="section"]');
  if(selector&&!selector.querySelector(`option[value="${section}"]`)){const option=document.createElement('option');option.value=section;option.textContent=normalizeSection(section);selector.appendChild(option)}
  openLevantamientoDialog(section);
  const label=selector?.closest('label');if(label)label.classList.add('hidden');
  let context=$('#lifePhotoSectionName');if(!context){context=document.createElement('div');context.id='lifePhotoSectionName';context.className='wide life-section-context';label?.after(context)}
  if(context)context.innerHTML=`<span>Sección</span><b>${esc(normalizeSection(section))}</b>`;
}
function toggleLifeHistory(section){const {panelBox}=lifeHistoryElements(section),prefix=section==='materia'?'raw':(section==='terminado'?'finished':'reception'),btn=$(`#${prefix}LifeShowHistory`);panelBox?.classList.toggle('hidden');if(btn)btn.textContent=panelBox?.classList.contains('hidden')?'Ver historial':'Ocultar historial';renderLevantamientoHistoryForSection(section)}
ensureReceptionLifePanel();
$('#rawLifeTakePhoto')?.addEventListener('click',()=>openSectionLevantamiento('materia'));
$('#finishedLifeTakePhoto')?.addEventListener('click',()=>openSectionLevantamiento('terminado'));
$('#receptionLifeTakePhoto')?.addEventListener('click',()=>openSectionLevantamiento('recepcion'));
$('#rawLifeShowHistory')?.addEventListener('click',()=>{const panel=$('#rawLifeHistory');const btn=$('#rawLifeShowHistory');if(panel){panel.classList.toggle('hidden');}if(btn){btn.textContent=panel?.classList.contains('hidden')?'Ver historial':'Ocultar historial';}renderLevantamientoHistoryForSection('materia');});
$('#finishedLifeShowHistory')?.addEventListener('click',()=>{const panel=$('#finishedLifeHistory');const btn=$('#finishedLifeShowHistory');if(panel){panel.classList.toggle('hidden');}if(btn){btn.textContent=panel?.classList.contains('hidden')?'Ver historial':'Ocultar historial';}renderLevantamientoHistoryForSection('terminado');});
$('#receptionLifeShowHistory')?.addEventListener('click',()=>toggleLifeHistory('recepcion'));
$('#rawLifeHistorySearch')?.addEventListener('input',()=>renderLevantamientoHistoryForSection('materia'));
$('#rawLifeHistoryWeek')?.addEventListener('change',()=>renderLevantamientoHistoryForSection('materia'));
$('#rawLifeHistoryDate')?.addEventListener('change',()=>renderLevantamientoHistoryForSection('materia'));
$('#finishedLifeHistorySearch')?.addEventListener('input',()=>renderLevantamientoHistoryForSection('terminado'));
$('#finishedLifeHistoryWeek')?.addEventListener('change',()=>renderLevantamientoHistoryForSection('terminado'));
$('#finishedLifeHistoryDate')?.addEventListener('change',()=>renderLevantamientoHistoryForSection('terminado'));
$('#receptionLifeHistorySearch')?.addEventListener('input',()=>renderLevantamientoHistoryForSection('recepcion'));
$('#receptionLifeHistoryWeek')?.addEventListener('change',()=>renderLevantamientoHistoryForSection('recepcion'));
$('#receptionLifeHistoryDate')?.addEventListener('change',()=>renderLevantamientoHistoryForSection('recepcion'));
$('#exportRawLevantamientoHistory')?.addEventListener('click',()=>exportLifeLevantamientoHistory('materia'));
$('#exportFinishedLevantamientoHistory')?.addEventListener('click',()=>exportLifeLevantamientoHistory('terminado'));
$('#exportReceptionLevantamientoHistory')?.addEventListener('click',()=>exportLifeLevantamientoHistory('recepcion'));
$('#closeLifePhotoDialog')?.addEventListener('click',()=>$('#lifePhotoDialog').close());
$('#cancelLifePhoto')?.addEventListener('click',()=>$('#lifePhotoDialog').close());
async function handleLifePhotoSelection(input){
 const files=[...(input?.files||[])];if(!files.length)return;
 const target=$('#lifePhotoFiles');
 if(input?.id==='lifeCameraFile'&&target){try{const dt=new DataTransfer();files.forEach(f=>dt.items.add(f));target.files=dt.files}catch{}}
 const selected=[...(target?.files||files)];$('#lifePhotoCount').textContent=selected.length+` fotografía(s) seleccionada(s).`;
 const first=selected[0],url=URL.createObjectURL(first);$('#lifePhotoPreview').src=url;$('#lifePhotoPreview').classList.add('life-photo-thumb');$('#lifePhotoPreview').style.display='inline-block';$('#lifePhotoPreviewOpen').classList.remove('hidden');$('#lifePhotoPreviewOpen').onclick=()=>{const win=window.open('', '_blank');if(win)win.document.write('<img src="'+url+'" style="max-width:100%">')};
 $('#lifeAnalysisStatus').textContent='Foto cargada · leyendo etiqueta automáticamente…';
 await analyzeLifeLabel();
}
$('#lifeTakePhoto')?.addEventListener('click',()=>$('#lifeCameraFile')?.click());
$('#lifeUploadPhoto')?.addEventListener('click',()=>$('#lifePhotoFiles')?.click());
$('#lifeCameraFile')?.addEventListener('change',e=>handleLifePhotoSelection(e.currentTarget));
$('#lifePhotoFiles')?.addEventListener('change',e=>handleLifePhotoSelection(e.currentTarget));
// La cámara personalizada asigna el archivo con DataTransfer. Al cerrarse, disparamos
// el mismo flujo automático usado al seleccionar una imagen desde el teléfono.
$('#cameraDialog')?.addEventListener('close',()=>{
  const input=$('#lifePhotoFiles');
  if($('#lifePhotoDialog')?.open&&input?.files?.length)input.dispatchEvent(new Event('change',{bubbles:true}));
});
$('#analyzeLifeLabel')?.addEventListener('click',analyzeLifeLabel);
$('#lifePhotoForm')?.addEventListener('submit',saveLevantamiento);
$('#closeLifeGallery')?.addEventListener('click',()=>$('#lifeGalleryDialog').close());
$('#lifeGalleryClose')?.addEventListener('click',()=>$('#lifeGalleryDialog').close());
$('#lifeGalleryDialog')?.addEventListener('click',(e)=>{if(e.target.id==='lifeGalleryDialog'){$('#lifeGalleryDialog').close();}});
$('#traceBtn')?.addEventListener('click',()=>{
 const raw=$('#traceInput').value.trim(),q=raw.toLowerCase();if(!q){$('#traceResult').innerHTML='<div class="muted">Ingrese un lote para buscar.</div>';return}
 // 09-11-2026: solo campos de lote/recepción/OV; antes cualquier número dentro del registro producía coincidencias falsas.
 const lotHits=searchByLot(raw,{records,analyses:receptionAnalysesCache}).hits;const operational=lotHits.filter(h=>h.source==='registro').map(h=>h.record),analysisHits=lotHits.filter(h=>h.source==='analisis').map(h=>h.analysis);
 const life=lifeLevantamientos.filter(r=>[r.loteInterno,r.loteExterno,r.producto,r.clienteProveedor].join(' ').toLowerCase().includes(q));
 const lifeRows=[...allLifeRows('materia'),...allLifeRows('terminado')].filter(r=>[r.loteInterno,r.loteExterno,r.lote,r.product].join(' ').toLowerCase().includes(q));
 const poolTrace=pools.trace?.(raw)||[];
 const opHtml=operational.map(r=>`<div class="record trace-hit"><div><b>${esc(recordKindLabel(r))} · ${esc(recordTitle(r))}</b><small>Lote ${esc(recordLot(r)||'—')} · ${esc(dmyDate(recordDateIso(r)))} · ${esc(recordParty(r))} · ${esc(r.estado||'')}</small></div><button type="button" class="secondary" data-trace-view="${esc(r.id)}">Ver registro</button></div>`).join('')+analysisHits.map(a=>`<div class="record"><div><b>Análisis RG-CL-001 importado · Lote ${esc(a.lote)}</b><small>${esc(dmyDate(a.fecha||''))} · ${esc(a.productor||'')} · ${esc(a.variedad||'')}</small></div></div>`).join('');
 const seen=new Set(),lifeHtml=lifeRows.filter(r=>{const k=[r.product,r.loteInterno,r.loteExterno,r.elab,r.venc].join('|');if(seen.has(k))return false;seen.add(k);return true}).map(r=>`<div class="record"><div><b>Vida útil · ${esc(r.product||'Producto')}</b><small>Lote interno ${esc(r.loteInterno||'—')} · externo ${esc(r.loteExterno||'—')} · vence ${esc(r.venc||'sin fecha')}</small></div><span class="life-pill life-${esc(r.color||'gray')}">${r.pct===null?'Sin cálculo':r.pct.toFixed(1)+'%'} · ${esc(r.label)}</span></div>`).join('');
 const photoHtml=life.filter(x=>!lifeRows.some(r=>r.id===x.id)).map(r=>`<div class="record"><div><b>Levantamiento · ${esc(r.producto||'Producto')}</b><small>${esc(r.loteInterno||r.loteExterno||'')} · ${esc(r.fecha||'')} · ${(r.fotos||[]).length} evidencia(s)</small></div></div>`).join('');
 const poolHtml=poolTrace.map(p=>`<div class="record"><div><b>Piscinas · Piscina ${esc(p.pool)}</b><small>${p.loads.map(x=>`Lote ${esc(x.lote||'—')} · ${esc(x.productor||'')}`).join(' | ')||'Sin carga identificada'}</small><small>Etapa: ${esc(p.stage||'sin control')} · Madre: ${esc(p.mother||'—')} · Hijas: ${esc((p.children||[]).join(', ')||'—')}</small></div><div><small>Salidas: ${esc((p.outputs||[]).map(x=>x.kilos?x.kilos+' kg':'').filter(Boolean).join(', ')||'—')}</small></div></div>`).join('');
 const total=operational.length+analysisHits.length+lifeRows.length+poolTrace.length;
 $('#traceResult').innerHTML=`<div class="trace-summary"><b>Trazabilidad del lote: ${esc(raw)}</b><span>${operational.length} registro(s) operativo(s) · ${analysisHits.length} análisis · ${lifeRows.length} vida útil · ${poolTrace.length} piscina(s)</span></div>${total?opHtml+poolHtml+lifeHtml+photoHtml:`<div class="muted">No se encontraron coincidencias para el lote «${esc(raw)}» en los datos disponibles.</div>`}<p class="muted trace-note">Solo se muestran relaciones registradas (lote, N° de recepción, OV o factura). Sin relación documentada no se asocian registros.</p>`;
 $$('#traceResult [data-trace-view]').forEach(b=>b.onclick=()=>void viewOperationalRecord(b.dataset.traceView));
});

// Recepciones: guardar un registro parcial como Pendiente antes de descargar el Excel.
// No equivale a aprobación ni liberación del formulario.
async function saveReceptionBeforeExcel(form){
 if(!form)throw new Error('No se encontró el formulario de recepción.');
 const data=stripExportOvFields(formPlain(form));
 data.estado='Pendiente';
 if(data.kind==='rg-cl-001'){
  data.rg001_jefeSeccion='CRISTINA PARRAGUEZ';
  data.rg001_revisadoPor='GERALDINE ZAMORANO';
  const control=calculateRg001(data);
  // No escribir pesos calculados inexistentes ni bloquear el borrador por secciones sin completar.
  if(control.sampleWeight>0&&control.kernelWeight>0&&control.kernelWeight<=control.sampleWeight){
   data.rg001_pesoPepaMedido=control.kernelWeight;
   data.rg001_pesoCascaraMedido=control.shellWeight;
  }
  data.producto='Nuez con Cáscara Seca';data.lote=data.rg001_recepcion||'';
 }
 if(data.kind==='rg-cl-063')data.proveedor=data.productor||data.proveedor||'';
 validateReceptionDraft(data);
 confirmRecordIdentity(data);
 const rec=await saveRecord('recepcion',data,form);
 pendingStatus(rec._pending?'Recepción guardada en este equipo; pendiente de sincronizar con Firebase.':'Recepción sincronizada con Firebase.');
 // Conservar el ID para futuras revisiones en vez de crear un registro nuevo con cada descarga.
 let idInput=form.querySelector('input[name="id"]');
 if(!idInput){idInput=document.createElement('input');idInput.type='hidden';idInput.name='id';form.appendChild(idInput)}
 idInput.value=rec.id;
 return rec;
}
async function exportOperationalExcel(type,record=null){if(type==='recepcion'&&!record){try{record=await saveReceptionBeforeExcel(activeReceptionForm())}catch(e){alert('No se pudo guardar la recepción antes de descargar: '+e.message);return}}if(type==='recepcion'){const kind=record?.kind||activeReceptionForm()?.dataset.receptionRecord;if(kind==='rg-cl-001'){exportRg001Excel(record).catch(e=>alert('No se pudo exportar RG-CL-001: '+e.message));return}if(kind==='rg-cl-063'){exportRg063Excel(record).catch(e=>alert('No se pudo exportar RG-CL-063: '+e.message));return}}if(!window.XLSX)return alert('No se pudo cargar la biblioteca Excel.');const r=record||(()=>{const f=type==='recepcion'?$('#recepcionForm'):$('#despachoForm');const d=formPlain(f);if(type==='despacho'){d.items=itemData();d.controlPesos=weightData()}return {type,...d}})();const wb=XLSX.utils.book_new();let rows=[];if(type==='recepcion'){rows=[['REGISTRO RECEPCIÓN'],['Fecha',r.fecha||'','Tipo',r.kind||''],['Proveedor',r.proveedor||'','Producto',r.producto||''],['Lote',r.lote||'','Documento',r.documento||''],['Cantidad esperada',r.cantidadEsperada||'','Cantidad recibida',r.cantidadRecibida||''],['Estado',r.estado||''],['Observaciones',r.observaciones||'']]}else{rows=[['RG-CL-004 REGISTRO RECEPCIÓN Y DESPACHOS'],['Cliente',r.cliente||'','Fecha despacho',r.fecha||r.fechaFinal||''],['OV',r.ovNumero||'','Factura',r.documentoFinal||r.documento||r.factura||''],['Condiciones transporte',r.condiciones||''],['Estado',r.estado||''],[],['PRODUCTO','LOTE','CANTIDAD','ELABORACIÓN','VENCIMIENTO','DUN/EAN','CONTROL PESO','AQL','RESULTADO'],...(r.items||[]).map(it=>[it.producto,it.lote,it.cantidad,it.elaboracion,it.vencimiento,it.dun,it.peso,it.aql,it.resultado]),[],['Observaciones',r.otros||r.observaciones||'']]};const ws=XLSX.utils.aoa_to_sheet(xlsxSafeRows(rows));ws['!cols']=Array.from({length:9},()=>({wch:20}));XLSX.utils.book_append_sheet(wb,ws,type==='recepcion'?'Recepción':'RG-CL-004');XLSX.writeFile(wb,`${type==='recepcion'?'Recepcion':'RG-CL-004_Despacho'}_${clean(r.lote||r.ovNumero||r.fecha||'registro')}.xlsx`)}
$$('.excel-current').forEach(b=>b.onclick=()=>exportOperationalExcel(b.dataset.type));
// 09-11-2026: construir el Excel (plantilla real + datos guardados) está separado de descargarlo,
// para poder VERLO dentro de la aplicación sin descargar y sin modificar el registro.
const XLSX_MIME='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
async function buildReceptionExcel(record){
 if(record?.kind==='rg-cl-063'){
  const data={...record};data.proveedor=data.productor||data.proveedor||'';data.estado=data.estado||'Pendiente';
  const response=await fetch('./assets/reception-templates/TEMPLATE_RG-CL-063.xlsx');
  if(!response.ok)throw new Error(`No se pudo cargar la plantilla Excel original (HTTP ${response.status}).`);
  return {bytes:await buildRg063Workbook(await response.arrayBuffer(),data,window.JSZip),filename:`RG-CL-063_${clean(data.lote||'registro')}.xlsx`};
 }
 const data={...record};
 // Firmas: se respetan las guardadas en el registro; la plantilla solo se completa si el registro no las trae.
 data.rg001_jefeSeccion=data.rg001_jefeSeccion||'CRISTINA PARRAGUEZ';data.rg001_revisadoPor=data.rg001_revisadoPor||'GERALDINE ZAMORANO';
 const c=calculateRg001(data);
 // Permitir Excel parcial; no inventar pesos calculados si aún faltan datos.
 if(c.sampleWeight>0&&c.kernelWeight>0&&c.kernelWeight<=c.sampleWeight){data.rg001_pesoPepaMedido=c.kernelWeight;data.rg001_pesoCascaraMedido=c.shellWeight;}
 const response=await fetch('./assets/reception-templates/TEMPLATE_RG-CL-001.xlsx');
 if(!response.ok)throw new Error('No se pudo cargar la plantilla original RG-CL-001.');
 return {bytes:await buildRg001OriginalWorkbook(await response.arrayBuffer(),data,window.JSZip),filename:`RG-CL-001_${clean(data.rg001_recepcion||'registro')}.xlsx`};
}
async function downloadReceptionExcel(record){const {bytes,filename}=await buildReceptionExcel(record);downloadBlob(new Blob([bytes],{type:XLSX_MIME}),filename)}
function viewReceptionExcel(record){
 const code=record.kind==='rg-cl-001'?'RG-CL-001':'RG-CL-063';
 return openWorkbookViewer({title:`${code} · ${recordTitle(record)}`,subtitle:[recordLot(record)&&`Lote ${recordLot(record)}`,dmyDate(recordDateIso(record)),record.estado].filter(Boolean).join(' · '),
  note:`Planilla generada desde la plantilla oficial con los datos guardados del registro (una hoja por registro). Vista de solo lectura.${importedFor(record).length?' Este lote también tiene un Excel original importado: ábralo con «Ver Excel original» en el detalle.':''}`,
  load:async()=>(await buildReceptionExcel(record)).bytes,onDownload:()=>downloadReceptionExcel(record).catch(e=>alert('No se pudo descargar el Excel: '+e.message))});
}
async function exportRg063Excel(record=null){return downloadReceptionExcel({...(record||await saveReceptionBeforeExcel($('#rg063Form'))),kind:'rg-cl-063'})}
async function exportRg001Excel(record=null){return downloadReceptionExcel({...(record||await saveReceptionBeforeExcel($('#rg001Form'))),kind:'rg-cl-001'})}
$('#rg001Form .rg001-export').onclick=async e=>{const b=e.currentTarget;if(b.disabled)return;b.disabled=true;try{await exportRg001Excel()}catch(error){alert(`No se pudo guardar y exportar RG-CL-001: ${error.message}`)}finally{b.disabled=false}};
$('#rg063Form .rg063-export').onclick=async e=>{const b=e.currentTarget;if(b.disabled)return;b.disabled=true;try{await exportRg063Excel()}catch(error){alert(`No se pudo guardar y exportar RG-CL-063: ${error.message}`)}finally{b.disabled=false}};
async function currentPdfRecord(type){
 const f=type==='recepcion'?activeReceptionForm():$('#despachoForm'),d=formPlain(f);
 if(type==='recepcion'&&d.kind==='rg-cl-001'){d.producto='Nuez con Cáscara Seca';d.lote=d.rg001_recepcion;d.estado=d.estado||'Pendiente'}
 if(type==='recepcion'&&d.kind==='rg-cl-063'){d.proveedor=d.productor;d.estado=d.estado||'Pendiente'}
 if(type==='despacho'){d.items=itemData();if(d.kind==='exportacion'){stripExportOvFields(d);d.controlPesos=weightData();}const evidencias=[];const add=async(input,label,section='',item='')=>{for(const file of [...(input?.files||[])]){const prepared=await prepareRgPhoto(file);evidencias.push({name:prepared.name,type:prepared.type,size:prepared.size,label,section,item,previewData:await fileToDataUrl(prepared)})}};await add($('#despachoForm [name="fotos"]'),'Evidencia general');for(const [name,label] of [['fotosCondiciones','Condiciones de transporte'],['fotosCargaAprobada','Carga aprobada'],['fotosCargaObservada','Carga observada / acción tomada'],['fotosControlPeso','Control de peso / estiba'],['fotosOtros','Otros / observaciones']])await add($(`#despachoForm [name="${name}"]`),label,name);for(const [i,el] of $$('#items .item').entries())await add($('[data-f="etiqueta"]',el),'Etiqueta','',i+1);return {id:'VISTA_PREVIA',type,...d,lifeException,createdAt:new Date().toISOString(),evidencias}}return {id:'VISTA_PREVIA',type,...d,lifeException,createdAt:new Date().toISOString(),evidencias:[]}
}
const pdfError=e=>alert('No se pudo generar el PDF: '+(e?.message||e));
$$('.preview-current').forEach(b=>b.onclick=async()=>{try{if(b.dataset.type==='recepcion'&&activeReceptionForm()?.dataset.receptionRecord==='rg-cl-001'){await exportRg001Excel();alert('Se descargó la planilla RG-CL-001 original. Ábrala en Excel para revisar o imprimir sin alterar el formato.');return}await makePdf(await currentPdfRecord(b.dataset.type),true)}catch(e){pdfError(e)}});$$('.download-current').forEach(b=>b.onclick=async()=>{try{if(b.dataset.type==='recepcion'&&['rg-cl-001','rg-cl-063'].includes(activeReceptionForm()?.dataset.receptionRecord)){const saved=await saveReceptionBeforeExcel(activeReceptionForm());if(activeReceptionForm().dataset.receptionRecord==='rg-cl-001')await exportRg001Excel(saved);else await exportRg063Excel(saved);return}await makePdf(await currentPdfRecord(b.dataset.type),false)}catch(e){pdfError(e)}});$('#closePreview').onclick=()=>$('#previewDialog').close();
async function imageData(url){const r=await fetch(url),b=await r.blob();return new Promise((ok,no)=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.onerror=no;fr.readAsDataURL(b)})}
async function evidenceImageData(ev){if(ev.previewData)return ev.previewData;if(ev.localPhotoId){const saved=await rgPhotoGet(ev.localPhotoId);if(saved?.blob)return fileToDataUrl(saved.blob)}const remote=await remoteBlobFromMeta(ev);if(remote)return fileToDataUrl(remote);throw new Error('Fotografía no disponible en este equipo.')}
// RG-CL-063: PDF con la disposición de la planilla original (una hoja A4 horizontal),
// tomando como referencia RG-CL-063_lote2549.pdf exportado desde la plantilla Excel.
async function makeRg063OriginalPdf(record,preview){
 const {jsPDF}=window.jspdf,doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a4'});
 const X0=18,X1=279,lw=0.25;doc.setLineWidth(lw);doc.setDrawColor(0);doc.setTextColor(0);
 const font=(size,bold=false)=>{doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size)};
 const cell=(x,y,w,h,txt='',o={})=>{if(o.fill){doc.setFillColor(...o.fill);doc.rect(x,y,w,h,'FD')}else if(o.border!==false)doc.rect(x,y,w,h);if(txt===''||txt==null)return;font(o.size||7,o.bold);const lines=doc.splitTextToSize(String(txt),w-1.5);const lh=(o.size||7)*0.38;const ty=y+h/2-(lines.length-1)*lh/2+(o.size||7)*0.13;const align=o.align||'center',tx=align==='left'?x+1:align==='right'?x+w-1:x+w/2;doc.text(lines,tx,ty,{align})};
 const vcell=(x,y,w,h,txt)=>{doc.rect(x,y,w,h);font(6.5,false);const words=String(txt).split(' ');let lines=[],cur='';for(const w2 of words){const t=cur?cur+' '+w2:w2;if(doc.getTextWidth(t)>h-2&&cur){lines.push(cur);cur=w2}else cur=t}if(cur)lines.push(cur);lines=lines.slice(0,3);const lh=2.6,start=x+w/2-(lines.length-1)*lh/2+0.9;lines.forEach((l,i)=>doc.text(l,start+i*lh,y+h/2+doc.getTextWidth(l)/2,{angle:90}))};
 const num=v=>{const n=Number(String(v??'').replace(',','.'));return v===''||v==null||!Number.isFinite(n)?null:n};
 const pct=v=>{const n=num(v);return n==null?'':`${n.toFixed(1)}%`};
 const usDate=v=>{const m=String(v||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${Number(m[2])}/${Number(m[3])}/${m[1]}`:String(v||'')};
 const logo=await imageData('assets/acsa-logo.png').catch(()=>null);
 // Encabezado
 let y=12;cell(X0,y,57,15);if(logo){try{doc.addImage(logo,'PNG',X0+10,y+2,36,11)}catch{}}
 cell(X0+57,y,155,15,'REGISTRO RECEPCION ALMENDRAS SIN CÁSCARA',{bold:true,size:11});
 [['Código:','RG-CL-063'],['Fecha:','4/24/2023'],['Versión:','2']].forEach(([a,b],i)=>{cell(X0+212,y+i*5,22,5,a,{bold:true,size:7,align:'right'});cell(X0+234,y+i*5,27,5,b,{bold:true,size:7})});
 // Identificación
 y=31;const rows=[['PRODUCTOR',record.productor,'TAM. MUESTRA','500 GRS'],['FECHA',usDate(record.fecha),'TOLERANCIA','5 - 6%'],['TAM . LOTE',record.tamLote,'MARQUE CON X',null]];
 rows.forEach(([a,b,c,d],i)=>{const yy=y+i*5;cell(X0,yy,30,5,a,{bold:true,align:'left'});cell(X0+30,yy,100,5,b||'');cell(X0+137,yy,30,5,c,{bold:true,align:'left'});
  if(d!==null)cell(X0+167,yy,94,5,d);else{cell(X0+167,yy,38,5,'MERCADO NACIONAL',{bold:true,size:6.5});cell(X0+205,yy,10,5,record.mercado==='nacional'?'X':'');cell(X0+215,yy,36,5,'EXPORTACIÓN',{bold:true,size:6.5});cell(X0+251,yy,10,5,record.mercado==='exportacion'?'X':'')}});
 // Tabla principal
 y=51;const hTop=5,hNames=27,hVal=7;
 const ident=[['PRODUCTO',11,record.producto],['LOTE',9,record.lote],['HUMEDAD PEPA',9,pct(record.humedadPepa)],['VARIEDAD',9,record.variedad],['CALIBRE',9,record.calibre]];
 let x=X0;for(const [t,w,v] of ident){vcell(x,y,w,hTop+hNames,t);cell(x,y+hTop+hNames,w,hVal,v||'',{size:6.5});x+=w}
 const dw=9.4;cell(x,y,dw*10,hTop,'DEFECTOS LEVES',{bold:true,size:7});cell(x+dw*10,y,dw*4,hTop,'DEFECTOS GRAVES',{bold:true,size:7});
 RG063_DEFECTS.forEach(([key,label])=>{vcell(x,y+hTop,dw,hNames,label.toUpperCase());cell(x,y+hTop+hNames,dw,hVal,pct(record[key]),{size:6.5});x+=dw});
 const total=calculateRg063Total(record);
 const tail=[['TOTAL DEFECTOS',9,`${total.toFixed(1)}%`],['IMPUREZAS',9,record.impurezas],['MATERIA EXTRAÑA',9,record.materiaExtrana],['CONDICIÓN A: APROBADO R:RECHAZADO',13,record.condicion]];
 for(const [t,w,v] of tail){vcell(x,y,w,hTop+hNames,t);cell(x,y+hTop+hNames,w,hVal,v??'',{size:6.5});x+=w}
 const ow=X1-x;vcell(x,y,ow,hTop+hNames,'OBSERVACIONES');cell(x,y+hTop+hNames,ow,hVal,record.observacionesFila||'',{size:6});
 // Verificación pesaje
 y=98;font(7,false);doc.text('VERIFICACION PESAJE',X0,y+3.5);
 [['Izquierda',X0+45],['Derecha',X0+45+12+8*9]].forEach(([side,bx])=>{[['HORA','Hora'],['PESO','Peso1_'],['PESO','Peso2_']].forEach(([lab,suf],r)=>{const yy=y+r*5;cell(bx,yy,12,5,lab,{size:6.5});for(let i=1;i<=8;i++){const v=record[`pesaje${side}${suf}${i}`];cell(bx+12+(i-1)*9,yy,9,5,v===''||v==null?'-':v,{size:6})}})});
 // Observación
 y=119;doc.rect(X0,y,X1-X0,14);font(7,false);doc.text(doc.splitTextToSize(`OBSERVACIÓN: ${record.observacion||''}`,X1-X0-3),X0+1.5,y+4);
 // Firmas
 y=145;font(7,false);doc.text(String(record.realizadoPor||''),X0+40,y,{align:'center'});doc.text(String(record.verificadoPor||''),X1-55,y,{align:'center'});
 doc.line(X0,y+1.5,X0+80,y+1.5);doc.line(X1-95,y+1.5,X1-15,y+1.5);font(7,true);doc.text('REALIZADO POR',X0+40,y+5,{align:'center'});doc.text('VERIFICADO POR',X1-55,y+5,{align:'center'});
 const blob=doc.output('blob');if(!await verifyPdfBlob(blob))throw new Error('No se generó un PDF válido.');
 const filename=`RG-CL-063_${clean(record.lote||'registro')}.pdf`,url=URL.createObjectURL(blob);
 if(preview){$('#pdfFrame').src=url;$('#previewDialog').showModal();setTimeout(()=>URL.revokeObjectURL(url),10000)}
 else{const link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),10000)}
 if(!preview&&currentUser)try{await persistGeneratedDocument(blob,filename,'recepcion','PDF','application/pdf',{cliente:record.productor||'',factura:record.lote||''})}catch(error){console.error('No se pudo respaldar el PDF de recepción',error)}
}
async function makeReceptionRecordPdf(record,preview){
 if(record.kind==='rg-cl-063')return makeRg063OriginalPdf(record,preview);
 const {jsPDF}=window.jspdf,doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a4'});
 const width=297,height=210,margin=9,content=width-margin*2;
 let y=10,page=1;
 const title=record.kind==='rg-cl-001'?'REGISTRO NUEZ CON CÁSCARA SECA':'REGISTRO RECEPCIÓN ALMENDRAS SIN CÁSCARA';
 const header=()=>{
  doc.setFillColor(26,26,26);doc.rect(margin,y,content,13,'F');
  doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(11);doc.text(title,margin+4,y+8.5);
  doc.setFontSize(8);doc.text(record.kind==='rg-cl-001'?'RG-CL-001':'RG-CL-063',width-margin-4,y+8.5,{align:'right'});
  y+=18;
 };
 const nextPage=(needed=10)=>{
  if(y+needed<=height-9)return;
  doc.addPage();page++;y=10;header();
 };
 const section=(label)=>{
  nextPage(13);doc.setFillColor(230,225,218);doc.rect(margin,y,content,7,'F');
  doc.setTextColor(40,38,35);doc.setFont('helvetica','bold');doc.setFontSize(8);doc.text(label,margin+2,y+4.8);y+=9;
 };
 const table=(heads,rows,widths)=>{
  const cols=widths||heads.map(()=>content/heads.length),font=6.5,lineHeight=3.1;
  const renderRow=(cells,head=false)=>{
   const wrapped=cells.map((cell,index)=>doc.splitTextToSize(String(cell??'—'),Math.max(10,cols[index]-2)));
   const rowHeight=Math.max(6,Math.max(...wrapped.map(value=>value.length))*lineHeight+2);
   nextPage(rowHeight);
   if(head){doc.setFillColor(245,242,237);doc.rect(margin,y,content,rowHeight,'F')}
   doc.setDrawColor(210,205,198);doc.setLineWidth(.15);
   let x=margin;
   wrapped.forEach((value,index)=>{
    doc.rect(x,y,cols[index],rowHeight);
    doc.setTextColor(35,35,35);doc.setFont('helvetica',head?'bold':'normal');doc.setFontSize(font);
    doc.text(value,x+1,y+2.8);
    x+=cols[index];
   });
   y+=rowHeight;
  };
  renderRow(heads,true);rows.forEach(row=>renderRow(row,false));y+=2;
 };
 const val=value=>value===undefined||value===null||value===''?'—':String(value);
 const fmt=value=>Number(value||0).toFixed(1);
 const p=value=>`${fmt(value)} %`;
 const rg001=record.kind==='rg-cl-001';
 header();
 if(rg001){
  section('ENCABEZADO DE LOTE');
  table(['PRODUCTOR','VARIEDAD','FECHA','TAM. LOTE','TAM. MUESTRA','H° INICIAL','H° FINAL','TOLERANCIA','N° RECEPCIÓN','N° SECADO','SERVICIO / INTERNO'],[
   [record.proveedor,record.variedad,record.fecha,record.tamLote,record.tamMuestra,record.rg001_humedadInicial,record.rg001_humedadFinal,'4-5%',record.rg001_recepcion,record.rg001_secado,record.rg001_tipoRecepcion]
  ]);
  const c=calculateRg001(record);
  const extLabels=[['pelonAdherido','PELÓN ADHERIDO'],['hongoExterno','HONGO EXTERNO'],['cascoAbierto','CASCO ABIERTO'],['danoInsecto','DAÑO DE INSECTO'],['cascaraImperfecta','CÁSCARA IMPERFECTA'],['nuezQuebrada','NUEZ QUEBRADA'],['manchaGrave','MANCHA GRAVE'],['mezclaVariedades','MEZCLA VARIEDADES'],['nuezTrizada','NUEZ TRIZADA'],['manchaLeve','MANCHA LEVE'],['tierraAdherida','TIERRA ADHERIDA']];
  const sizes=[['menor28','<28 mm'],['mm28a30','28,1 - 30 mm'],['mm30a32','30,1 - 32 mm'],['mm32a34','32,1 - 34 mm'],['mm34a36','34,1 - 36 mm'],['mayor36','> 36,1 mm']];
  section('2. CALIBRE · MUESTRA 1.000 g');
  table(['CALIBRE','PESO (g)','%'],[...sizes.map(([key,label],i)=>[label,val(record[`rg001_size_${key}`]),p(c.sizePercentages[i])]),['TOTAL',fmt(c.generalWeight),p(c.generalWeight/10)]],[content*.55,content*.22,content*.23]);
  section('3. ANÁLISIS EXTERNO · MUESTRA 1.000 g');
  table(['DEFECTO','PESO (g)','%'],[...extLabels.map(([key,label],i)=>[label,val(record[`rg001_ext_${key}`]),p(c.externalPercentages[i])]),['TOTAL NUECES CON DEFECTOS',fmt(c.externalDefectWeight),p(c.externalDefectWeight/10)],['TOTAL NUECES SANAS',fmt(c.healthyWeight),p(c.healthyWeight/10)],['TOTAL GENERAL','1.000','100 %']],[content*.55,content*.22,content*.23]);
  const colorNames=[['extraLight','EXTRA LIGHT'],['light','LIGHT'],['lightAmbar','LIGHT ÁMBAR'],['ambar','ÁMBAR'],['yellowI','YELLOW (I)'],['yellowII','YELLOW (II)']];
  section('4. ANÁLISIS DE COLOR');
  table(['CATEGORÍA',...colorNames.map(([,label])=>`${label} (g)`),'TOTAL (g)','%'],[
   ...[['mariposa','MARIPOSA'],['cuarto','CUARTO'],['cuartillo','CUARTILLO']].map(([group,label],i)=>[label,...colorNames.map(([color])=>val(record[`rg001_color_${group}_${color}`])),fmt(c.colorRowTotals[i]),p(c.categoryPercentages[i])]),
   ['TOTAL EXPORTACIÓN',...colorNames.map(([,],i)=>fmt(c.colorTotals[i])),fmt(c.exportWeight),p(c.colorPercent)]
  ],[content*.18,...colorNames.map(()=>content*.095),content*.12,content*.09]);
  section('5. ANÁLISIS DE PEPA CON DEFECTOS');
  const defectLabels=[['hongoInactivo','HONGO INACTIVO'],['hongoActivo','HONGO ACTIVO'],['resecaGrave','RESECA GRAVE'],['resecaLeve','RESECA LEVE'],['danoInsecto','DAÑO POR INSECTO'],['manchaNaranja','MANCHA NARANJA'],['mancha','MANCHA'],['ranciaCristalina','RANCIA O CRISTALINA'],['danoMecanico','DAÑO MECÁNICO'],['vana','VANA']];
  table(['DEFECTO','PESO (g)','%'],[...defectLabels.map(([key,label],i)=>[label,val(record[`rg001_defect_${key}`]),p(c.kernelWeight?c.defectWeights[i]*100/c.kernelWeight:0)]),['TOTAL DEFECTOS',fmt(c.kernelDefectWeight),p(c.defectPercent)],['COLOR + DEFECTOS',fmt(c.kernelWeight),c.kernelWeight?'100 %':'0 %']],[content*.55,content*.22,content*.23]);
  section('6. PESO PEPA · CLARA / OSCURO');
  table(['CATEGORÍA','CLARA (g)','OSCURO (g)','TOTAL (g)','%'],[
   ...[['mariposa','MARIPOSA'],['cuarto','CUARTO'],['cuartillo','CUARTILLO']].map(([group,label],i)=>[label,val(record[`rg001_clarity_${group}_clara`]),val(record[`rg001_clarity_${group}_oscuro`]),fmt(c.clarityWeights[i][0]+c.clarityWeights[i][1]),p(c.kernelWeight?(c.clarityWeights[i][0]+c.clarityWeights[i][1])*100/c.kernelWeight:0)]),
   ['PEPA CON DEFECTOS','—','—',fmt(c.kernelDefectWeight),p(c.defectPercent)]
  ],[content*.4,content*.15,content*.15,content*.15,content*.15]);
  section('7. MARIPOSAS POR KILO');
  table(['MARIPOSAS X KILO','MARIPOSAS XS (%)'],[[val(record.rg001_mariposasKilo),val(record.rg001_mariposasXs)]]);
  section('8. ANÁLISIS INTERNO (PEPA) · RENDIMIENTO');
  table(['PESO MUESTRA (g)','CÁSCARA (g)','PEPA (g)','RENDIMIENTO (%)'],[[val(record.rg001_pesoMuestra),val(record.rg001_pesoCascaraMedido),val(record.rg001_pesoPepaMedido),p(c.kernelYield)]]);
  section('9. ESPECIFICACIÓN TÉCNICA / NORMA DE CALIDAD Y FIRMAS');
  table(['RESULTADO','ACCIÓN CORRECTIVA'],[[val(record.rg001_cumplimiento),val(record.rg001_accionCorrectiva)]]);
  table(['OBSERVACIONES'],[[val(record.rg001_observaciones)]]);
  table(['REALIZADO POR','REVISADO POR','VERIFICADO POR'],[[val(record.rg001_realizadoPor),val(record.rg001_jefeSeccion),val(record.rg001_revisadoPor)]]);
  doc.setFont('helvetica','normal');doc.setFontSize(6);doc.setTextColor(110,80,45);
  doc.text('RG-CL-001: los resultados deben revisarse antes de aprobar el registro.',margin,height-5);
 }else{
  section('IDENTIFICACIÓN');
  table(['PRODUCTOR','FECHA','TAM. LOTE','PRODUCTO','LOTE','HUMEDAD PEPA','VARIEDAD','CALIBRE','MERCADO'],[[val(record.productor),val(record.fecha),val(record.tamLote),val(record.producto),val(record.lote),val(record.humedadPepa),val(record.variedad),val(record.calibre),val(record.mercado==='nacional'?'MERCADO NACIONAL':'EXPORTACIÓN')]]);
  doc.setFont('helvetica','normal');doc.setFontSize(7);doc.text('TAM. MUESTRA: 500 GRS · TOLERANCIA: 5 - 6%',margin,y);y+=5;
  section('DEFECTOS (%)');
  table(['DEFECTO','PORCENTAJE','DEFECTO','PORCENTAJE'],Array.from({length:7},(_,i)=>{const left=RG063_DEFECTS[i],right=RG063_DEFECTS[i+7];return [left[1],`${val(record[left[0]])}%`,right[1],`${val(record[right[0]])}%`]}),[content*.4,content*.1,content*.4,content*.1]);
  table(['TOTAL DEFECTOS','FÓRMULA ORIGINAL'],[[`${calculateRg063Total(record).toFixed(1)}%`,'=+SUM(F12:V12)']],[content*.4,content*.6]);
  section('VERIFICACIÓN PESAJE');
  for(const side of ['Izquierda','Derecha']){
   table([`${side} · N°`,'HORA','PESO','PESO'],Array.from({length:8},(_,i)=>[String(i+1),val(record[`pesaje${side}Hora${i+1}`]),val(record[`pesaje${side}Peso1_${i+1}`]),val(record[`pesaje${side}Peso2_${i+1}`])]),[content*.3,content*.25,content*.225,content*.225]);
  }
  section('OBSERVACIÓN Y RESPONSABLES');
  table(['OBSERVACIÓN','REALIZADO POR','VERIFICADO POR'],[[val(record.observacion),val(record.realizadoPor),val(record.verificadoPor)]]);
 }
 doc.setTextColor(120,120,120);doc.setFontSize(6);doc.text(`ACC Global Food · ${page} página(s)`,width-margin,height-5,{align:'right'});
 const blob=doc.output('blob'),valid=await verifyPdfBlob(blob);
 if(!valid)throw new Error('No se generó un PDF válido.');
 const filename=`${record.kind==='rg-cl-001'?'RG-CL-001':'RG-CL-063'}_${clean(record.lote||record.rg001_recepcion||'registro')}.pdf`;
 const url=URL.createObjectURL(blob);
 if(preview){$('#pdfFrame').src=url;$('#previewDialog').showModal();setTimeout(()=>URL.revokeObjectURL(url),10000)}
 else{const link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),10000)}
 if(!preview&&currentUser)try{await persistGeneratedDocument(blob,filename,'recepcion','PDF','application/pdf',{cliente:record.productor||record.proveedor||'',factura:record.lote||record.rg001_recepcion||''})}catch(error){console.error('No se pudo respaldar el PDF de recepción',error)}
}
async function makePdf(r,preview=false){
  if(!r)return;
  if(!window.jspdf?.jsPDF){alert('No se ha cargado la herramienta PDF. Abra la aplicación con conexión una vez antes de usarla sin internet.');return}
  if(r.type==='recepcion'&&['rg-cl-001','rg-cl-063'].includes(r.kind))return makeReceptionRecordPdf(r,preview);
  const {jsPDF}=window.jspdf;
  const docp=new jsPDF({unit:'mm',format:'a4'});
  const pageW=210, margin=12, contentW=186;
  let y=12;

  const fmt=v=>v===undefined||v===null||v===''?'—':String(v);
  const pageBreak=(need=12)=>{if(y+need>282){docp.addPage();y=14;drawPageHeader(false)}};
  const line=(x1,y1,x2,y2,c=215)=>{docp.setDrawColor(c);docp.line(x1,y1,x2,y2)};
  const box=(x,yy,w,h,fill=[255,255,255],stroke=[213,205,195])=>{docp.setFillColor(...fill);docp.setDrawColor(...stroke);docp.roundedRect(x,yy,w,h,2,2,'FD')};
  const label=(txt,x,yy,size=7)=>{docp.setFont('helvetica','bold');docp.setFontSize(size);docp.setTextColor(55,50,46);docp.text(txt,x,yy)};
  const value=(txt,x,yy,w,size=8)=>{docp.setFont('helvetica','normal');docp.setFontSize(size);docp.setTextColor(20,20,20);const t=docp.splitTextToSize(fmt(txt),w);docp.text(t,x,yy);return t.length};

  const fieldBox=(name,val,x,yy,w,h=15)=>{
    box(x,yy,w,h,[255,255,255],[220,214,206]);
    label(name,x+3,yy+5,6.5);
    const lines=value(val,x+3,yy+10.5,w-6,8);
    return Math.max(h,10+lines*3.7);
  };
  const section=(title,subtitle='')=>{
    pageBreak(14);
    docp.setFillColor(43,39,36);docp.roundedRect(margin,y,contentW,10,2,2,'F');
    docp.setTextColor(255,255,255);docp.setFont('helvetica','bold');docp.setFontSize(9);docp.text(title,margin+4,y+6.5);
    if(subtitle){docp.setFont('helvetica','normal');docp.setFontSize(6.5);docp.text(subtitle,198,y+6.5,{align:'right'});}
    y+=13;
  };
  const row2=(fields)=>{
    const gap=4,w=(contentW-gap)/2;
    pageBreak(18);
    let maxH=15;
    fields.forEach((f,i)=>{if(!f)return;maxH=Math.max(maxH,fieldBox(f[0],f[1],margin+i*(w+gap),y,w,f[2]||15))});
    y+=maxH+4;
  };
  const row4=(fields)=>{
    const gap=3,w=(contentW-gap*3)/4;
    pageBreak(18);
    let maxH=15;
    fields.forEach((f,i)=>{if(!f)return;maxH=Math.max(maxH,fieldBox(f[0],f[1],margin+i*(w+gap),y,w,f[2]||15))});
    y+=maxH+4;
  };
  const full=(name,val,h=18)=>{pageBreak(h+4);const used=fieldBox(name,val,margin,y,contentW,h);y+=used+4};

  // El logo se carga una vez: el encabezado debe dibujarse en la página correcta, sin esperas intermedias.
  const logoData=await imageData('assets/acsa-logo.png').catch(()=>null);
  const drawPageHeader=(first=true)=>{
    if(logoData){try{if(first)docp.addImage(logoData,'PNG',margin,9,36,15);else docp.addImage(logoData,'PNG',margin,7,25,10)}catch{}}
    docp.setTextColor(25,25,25);docp.setFont('helvetica','bold');docp.setFontSize(first?14:10);
    const isExp=r.type==='despacho'&&r.kind==='exportacion';
    const title=r.type==='recepcion'?'REGISTRO DE RECEPCIÓN':(isExp?'DESPACHO DE EXPORTACIÓN':'DESPACHO NACIONAL');
    docp.text(title,198,first?16:12,{align:'right'});
    docp.setFontSize(7);docp.setFont('helvetica','normal');docp.setTextColor(95,85,75);
    const code=isExp?'RG-CL-004 · VERSIÓN 01 · 12.11.2024':'Departamento de Calidad · ACSA International SpA';
    docp.text(code,198,first?22:17,{align:'right'});
    if(first){line(margin,28,198,28,205);y=33}else{line(margin,21,198,21,220);y=25}
  };

  await drawPageHeader(true);

  if(r.type==='recepcion'){
    section(r.kind==='fruta'?'1. IDENTIFICACIÓN · MATERIA PRIMA':'1. IDENTIFICACIÓN · MATERIALES E INSUMOS');
    row2([['Fecha',r.fecha],['Proveedor',r.proveedor]]);
    row2([['Guía / Factura',r.documento],['Producto',r.producto]]);
    row2([['Lote',r.lote],['Muelle',r.muelle]]);
    row2([['Cantidad esperada',r.cantidadEsperada],['Cantidad recibida',r.cantidadRecibida]]);
    row2([['Transportista',r.transportista],['Patente',r.patente]]);

    section('2. INSPECCIÓN');
    row2([['Estado',r.estado],['AQL asociado',r.aqlResumen]]);
    full('Condiciones de transporte',r.condiciones,20);
    full('Observaciones / acción',r.observaciones,22);

    section('3. EVIDENCIAS Y CIERRE');
  }else{
    const exp=r.kind==='exportacion';
    section('1. IDENTIFICACIÓN');
    if(exp){
      row2([['Fecha despacho',r.fecha||r.fechaFinal],['Marca',r.marca]]);
      row2([['Factura / Guía',r.documento||r.documentoFinal],['Sello',r.sello||r.selloFinal]]);
      row2([['DUN / EAN',r.dunEan],['Cliente',r.cliente]]);
    }else{
      row2([['N° OV',r.ovNumero],['Fecha OV',r.ovFecha]]);
      row2([['Cliente',r.cliente],['Factura / Guía',r.documentoFinal||r.documento]]);
      row2([['Fecha despacho',r.fechaFinal||r.fecha],['Sello',r.selloFinal||r.sello]]);
    }

    section('2. CONTROL DE CALIDAD');
    (r.items||[]).forEach((it,i)=>{
      pageBreak(74);
      docp.setFillColor(247,243,238);docp.setDrawColor(206,165,118);docp.roundedRect(margin,y,contentW,8,2,2,'FD');
      docp.setTextColor(130,67,24);docp.setFont('helvetica','bold');docp.setFontSize(8.5);docp.text(`Ítem ${i+1}`,margin+4,y+5.5);y+=11;
      row4([['Producto',it.producto],['Lote',it.lote],['Cantidad',it.cantidad],null]);
      row4([['Elaboración',it.elaboracion||r.fechaElaboracion],['Vencimiento',it.vencimiento||r.fechaVencimiento],['Fecha control',it.control],['Vida útil',it.vidaUtil!==''?`${it.vidaUtil}%`:'—']]);
      row4([['DUN/EAN',it.dun],['Control peso',it.peso],['Resultado',it.resultado],exp?['']:['AQL',it.aql]]);
      if(it.vidaMin)full('Vida útil mínima requerida',`${it.vidaMin}%`,13);
    });

    section('3. LIBERACIÓN');
    row2([['Fecha despacho',r.fechaFinal||r.fecha],['Factura / Guía',r.documentoFinal||r.documento]]);
    row2([['Sello',r.selloFinal||r.sello],['Patente',r.patente]]);
    full('Condiciones de transporte',r.condiciones,20);
    full('Carga aprobada',r.cargaAprobada,17);
    full('Carga observada / acción tomada',r.cargaObservada,20);
    if(exp){
      section('CONTROL DE PESO');
      row4([['Peso nominal',r.pesoNominal?`${r.pesoNominal} ${r.pesoUnidad||'kg'}`:'—'],['Tolerancia ±',r.pesoTolerancia?`${r.pesoTolerancia} ${r.pesoUnidad||'kg'}`:'—'],['Promedio',(()=>{const v=(r.controlPesos||[]).map(x=>Number(x.peso)).filter(Number.isFinite);return v.length?`${(v.reduce((a,b)=>a+b,0)/v.length).toFixed(3)} ${r.pesoUnidad||'kg'}`:'—'})()],['Resultado',(r.controlPesos||[]).some(x=>x.resultado==='No cumple')?'NO CUMPLE':(r.controlPesos||[]).length?'CUMPLE':'Pendiente']]);
      (r.controlPesos||[]).forEach((p,i)=>row4([['N°',p.n||i+1],['Caja / saco',p.envase],['Peso',p.peso?`${p.peso} ${r.pesoUnidad||'kg'}`:'—'],['Resultado',p.resultado]]));
      full('Observaciones control de peso',r.controlPeso,18);
    }
    full('Otros / observaciones',r.otros,18);
    row2([['Estado',r.estado],['Revisado por',r.revisadoPor]]);
    if(r.lifeException){
      section('EXCEPCIÓN DE VIDA ÚTIL');
      row2([['Autorizado por',r.lifeException.authorizedBy],['Fecha',r.lifeException.date]]);
      full('Motivo',r.lifeException.reason,20);
    }
    section('4. EVIDENCIAS');
  }

  const images=(r.evidencias||[]).filter(e=>(e.url||e.localPhotoId||e.previewData)&&String(e.type||'').startsWith('image/'));
  if(images.length){
    let col=0;
    for(const ev of images){
      try{
        pageBreak(col===0?58:0);
        const data=await evidenceImageData(ev),fmtImg=data.startsWith('data:image/png')?'PNG':'JPEG',x=margin+col*94;
        box(x,y,90,53,[252,250,247],[220,210,198]);
        docp.addImage(data,fmtImg,x+2,y+2,86,44,undefined,'FAST');
        docp.setTextColor(70,65,60);docp.setFontSize(7);docp.setFont('helvetica','normal');
        docp.text(`${ev.label||'Evidencia'}${ev.item?` · Ítem ${ev.item}`:''}`,x+3,y+50);
        col++;
        if(col===2){col=0;y+=58}
      }catch{const x=margin+col*94;box(x,y,90,53,[252,250,247],[220,210,198]);docp.setTextColor(150,60,40);docp.setFontSize(7);docp.setFont('helvetica','normal');docp.text(`${ev.label||'Evidencia'}${ev.item?` · Ítem ${ev.item}`:''}: fotografía no disponible en este equipo.`,x+3,y+26,{maxWidth:84});col++;if(col===2){col=0;y+=58}}
    }
    if(col)y+=58;
  }else{
    full('Evidencias fotográficas','Sin fotografías adjuntas en esta vista.',16);
  }

  pageBreak(18);
  line(margin,y,198,y,205);y+=5;
  docp.setFont('helvetica','normal');docp.setFontSize(6.8);docp.setTextColor(95,90,85);
  docp.text(`Generado: ${new Date().toLocaleString('es-CL')}`,margin,y);
  docp.text(`Responsable: ${currentUser?.email||r.updatedBy||'—'}`,198,y,{align:'right'});
  y+=4;
  docp.text('Departamento de Calidad · ACSA International SpA',margin,y);

  const rawPdfBlob=docp.output('blob');
  const blob=rawPdfBlob instanceof Blob?new Blob([rawPdfBlob],{type:'application/pdf'}):new Blob([rawPdfBlob],{type:'application/pdf'});
  const isExp=r.type==='despacho'&&r.kind==='exportacion';
  const cliente=sanitizeNamePart(r.cliente||r.proveedor||'Cliente');
  const factura=sanitizeNamePart(r.documento||r.documentoFinal||r.numeroFactura||r.factura||r.id||'Factura');
  const base=r.type==='recepcion'?`Recepcion_${cliente}_Factura_${factura}`:isExp?`Exportacion_${cliente}_Factura_${factura}`:`Nacional_${cliente}_Factura_${factura}`;
  const filename=`${base}.pdf`;
  const validHeader=await verifyPdfBlob(blob);
  if(!validHeader)throw new Error('No se generó un PDF válido.');
  const pdfDownloadUrl=URL.createObjectURL(blob);
  if(preview){$('#pdfFrame').src=pdfDownloadUrl;$('#previewDialog').showModal();setTimeout(()=>URL.revokeObjectURL(pdfDownloadUrl),10000)}
  else{const a=document.createElement('a');a.href=pdfDownloadUrl;a.download=filename;a.type='application/pdf';a.click();setTimeout(()=>URL.revokeObjectURL(pdfDownloadUrl),10000)}
  if(blob.size<=0||!validHeader){console.warn('PDF inválido: contenido vacío o cabecera PDF no válida',filename,blob.size,blob.type)}
  try{if(!preview&&currentUser){const module=r.type==='recepcion'?'recepcion':isExp?'exportacion':'nacionales';await persistGeneratedDocument(blob,filename,module,'PDF','application/pdf',{cliente:r.cliente||'',factura:r.documento||r.documentoFinal||''})}}catch(e){console.error(e)}
}

openReceptionSelector();openDispatchSelector();setDefaultDates();renderAll();


async function renderPendingUsers(){
 const host=$('#pendingUsersList');if(!host)return;
 if(currentRole!=='administrador'){host.textContent='Acceso reservado al administrador.';return}
 host.textContent='Cargando usuarios…';
 try{
  const snap=await getDocs(collection(db,'usuariosAutorizados'));
  const clientes=new Map();await Promise.all(snap.docs.filter(d=>(d.data().rol||'')==='consulta').map(async d=>{try{const c=await getDoc(doc(db,'mailProcessing','accesoCliente_'+d.id.toLowerCase()));if(c.exists())clientes.set(d.id.toLowerCase(),c.data())}catch(e){console.warn('Acceso de cliente',e)}}));
  const users=snap.docs.map(d=>({...d.data(),email:d.id})).map(x=>{const c=clientes.get(x.email.toLowerCase());return c?.activo===true&&x.rol==='consulta'?{...x,rol:'cliente',cliente:c.cliente}:{...x,clienteAntes:c}}).sort((a,b)=>(b.solicitudRol==='calidad'&&b.rol==='consulta')-(a.solicitudRol==='calidad'&&a.rol==='consulta')||String(a.nombre||a.email).localeCompare(String(b.nombre||b.email),'es'));
  const nReq=users.filter(x=>x.solicitudRol==='calidad'&&x.rol==='consulta').length;
  host.innerHTML=(nReq?`<p class="user-req-banner">🔔 ${nReq} solicitud(es) de perfil Control de Calidad por revisar.</p>`:'')+users.map((x,i)=>`<div class="user-request${x.solicitudRol==='calidad'&&x.rol==='consulta'?' has-request':''}"><div><b>${esc(x.nombre||'Sin nombre')}</b><span>${esc(x.email)}</span><small>${x.activo===true?'Activo':'Pendiente / desactivado'}</small>${x.solicitudRol==='calidad'&&x.rol==='consulta'?`<small class="user-req-tag">Solicita perfil Control de Calidad</small><button type="button" class="primary" data-approve-user="${i}">Aprobar como Control de Calidad</button>`:''}<button type="button" class="ghost user-reset" data-reset-user="${i}">Enviar enlace para cambiar contraseña</button></div><select data-role="${i}">${[['administrador','Administración'],['calidad','Control de Calidad'],['gerencia','Gerencia (solo lectura)'],['consulta','Consulta'],['cliente','Cliente externo (solo informe NSC)']].map(([value,label])=>`<option value="${value}" ${(['administrador','calidad','gerencia','consulta','cliente'].includes(x.rol)?x.rol:'consulta')===value?'selected':''}>${label}</option>`).join('')}</select><input type="text" data-client="${i}" maxlength="120" placeholder="Nombres del cliente, separados por coma (ej. NDS, Nueces del Sur)" value="${esc(x.cliente||x.clienteAntes?.cliente||'')}" ${x.rol==='cliente'?'':'hidden'}><label><input type="checkbox" data-active="${i}" ${x.activo===true?'checked':''}> Habilitado</label><button class="primary" data-save-user="${i}">Guardar perfil</button></div>`).join('')||'<p>No hay usuarios registrados.</p>';
  host.querySelectorAll('[data-approve-user]').forEach(btn=>btn.onclick=async()=>{
   const x=users[Number(btn.dataset.approveUser)];if(!x)return;btn.disabled=true;
   try{await setDoc(doc(db,'usuariosAutorizados',x.email),{rol:'calidad',activo:true,solicitudRol:'',updatedAt:serverTimestamp(),updatedBy:currentUser.email},{merge:true});try{await enqueueAudit('usuariosAutorizados',x.email,'autorización',{scope:'perfil de usuario (solicitud aprobada)',fromState:`${x.rol||''}/${x.activo===true?'activo':'inactivo'}`,toState:'calidad/activo'});void flushPending()}catch(e){console.warn('Auditoría de perfil',e)}await renderPendingUsers()}
   catch(error){alert(`No se pudo aprobar: ${authErrorMessage(error)}`);btn.disabled=false}
  });
  host.querySelectorAll('[data-reset-user]').forEach(btn=>btn.onclick=async()=>{
   const x=users[Number(btn.dataset.resetUser)];if(!x)return;
   if(!confirm(`¿Enviar a ${x.email} un correo para crear o cambiar su contraseña?\nLa Administradora no ve ni escribe la contraseña: la persona la define desde el enlace.`))return;
   try{await sendPasswordResetEmail(auth,x.email);alert(`Enlace enviado a ${x.email}. Debe revisar también la carpeta de spam.`)}catch(error){alert(`No se pudo enviar: ${authErrorMessage(error)}`)}
  });
  host.querySelectorAll('[data-role]').forEach(sel=>sel.onchange=()=>{const inp=host.querySelector(`[data-client="${sel.dataset.role}"]`);if(inp){inp.hidden=sel.value!=='cliente';if(!inp.hidden)inp.focus()}});
  host.querySelectorAll('[data-save-user]').forEach(btn=>btn.onclick=async()=>{
   const i=Number(btn.dataset.saveUser),x=users[i],rol=host.querySelector(`[data-role="${i}"]`).value,activo=host.querySelector(`[data-active="${i}"]`)?.checked===true;
   if(!['administrador','calidad','gerencia','consulta','cliente'].includes(rol))return;
   const cliente=String(host.querySelector(`[data-client="${i}"]`)?.value||'').trim();
   if(rol==='cliente'&&!cliente)return alert('Escribe el nombre del cliente como aparece en el proceso NSC. Si tiene varios, sepáralos con coma (ej. NDS, Nueces del Sur).');
   if(x.email.toLowerCase()===currentUser.email.toLowerCase()&&(rol!=='administrador'||!activo))return alert('Tu cuenta debe conservar el perfil Administrador habilitado. Otro administrador puede cambiarlo.');
   btn.disabled=true;
   try{const perfil=rol==='cliente'?'consulta':rol;await setDoc(doc(db,'usuariosAutorizados',x.email),{rol:perfil,activo,...(perfil!=='consulta'&&x.solicitudRol?{solicitudRol:''}:{}),updatedAt:serverTimestamp(),updatedBy:currentUser.email},{merge:true});
    if(rol==='cliente'||x.rol==='cliente'||x.clienteAntes)await setDoc(doc(db,'mailProcessing','accesoCliente_'+x.email.toLowerCase()),{cliente:rol==='cliente'?cliente:(x.cliente||x.clienteAntes?.cliente||'—'),activo:rol==='cliente'&&activo,updatedBy:currentUser.email,updatedAt:serverTimestamp()});try{await enqueueAudit('usuariosAutorizados',x.email,'autorización',{scope:'perfil de usuario',fromState:`${x.rol||''}/${x.activo===true?'activo':'inactivo'}`,toState:`${rol}/${activo?'activo':'inactivo'}`});void flushPending()}catch(e){console.warn('Auditoría de perfil',e)}await renderPendingUsers()}
   catch(error){alert(`No se pudo guardar el perfil: ${authErrorMessage(error)}`);btn.disabled=false}
  });
 }catch(error){host.textContent=`No se pudieron cargar los usuarios: ${authErrorMessage(error)}`}
}
$('#refreshUsersBtn')?.addEventListener('click',renderPendingUsers);
// Panel «Seguridad de registros · BRCGS 3.3».
async function renderBrcStatus(){
 const host=$('#brcStatus');if(!host)return;
 let resp=null,firm=null;
 try{const snap=await getDoc(doc(db,'systemStatus','respaldoDiario'));resp=snap.exists()?snap.data():null}catch(e){console.warn('Estado respaldo',e)}
 try{firm=(await apiCall('/api/firma/firmantes')).firmantes.filter(x=>x.activo)}catch(e){console.warn('Firmantes',e)}
 const hoy=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Santiago'});
 const age=resp?.fecha?Math.round((Date.parse(hoy)-Date.parse(resp.fecha))/86400000):null;
 const respOk=resp?.ok&&resp.pruebaRestauracion==='ok'&&age!==null&&age<=1;
 const dmy=d=>String(d||'').split('-').reverse().join('-');
 const card=(st,t,b,d)=>`<div class="brc-card ${st}"><span class="brc-dot"></span><div><b>${t}</b><p>${b}</p>${d?`<small>${d}</small>`:''}</div></div>`;
 const sinPin=firm?firm.filter(x=>!x.tienePin).length:0;
 host.innerHTML=[
  card(respOk?'ok':resp?'bad':'warn','Respaldo diario',resp?(resp.ok?`Último: ${dmy(resp.fecha)} · ${resp.documentos.toLocaleString('es-CL')} documentos · restauración probada ${resp.pruebaRestauracion==='ok'?'✔':'✘'}`:`Falló el ${dmy(resp.fecha)}: ${esc(resp.pruebaRestauracion)}`):'Aún no corre el primero (todos los días 02:17).','Copia completa fuera de la base, guardada 90 días, con prueba de restauración automática.'),
  card('ok','Retención','Sin borrado físico: «Borrar» solo oculta y deja motivo; la anulación exige Administración y motivo.','Los registros se conservan más allá de vida útil + 12 meses.'),
  card('ok','Motivo de cada cambio','Corregir un registro guardado pide el motivo y queda en su historial con el valor anterior y el nuevo.','Análisis NSC: la versión anterior se conserva.'),
  card('ok','Historial','Cada registro muestra quién, cuándo, qué cambió y por qué (pestaña Historial).',''),
  card(firm&&firm.length&&!sinPin?'ok':'warn','Firma personal con PIN',firm?(firm.length?`${firm.length} persona${firm.length>1?'s':''} · ${sinPin?sinPin+' aún sin PIN':'todas con PIN'}`:'Agrega a los controles abajo, en «Firmas personales».'):'No se pudo leer la lista.','Cuentas de área: cada registro queda firmado por la persona.'),
  card('ok','Cierre por inactividad','La sesión se cierra sola tras 30 minutos sin uso (avisa 1 minuto antes).','Sin internet no se cierra, para no dejar a planta sin acceso.')
 ].join('');
}
// Firmas personales (PIN): lista para la Administración.
async function renderFirmaAdmin(){
 const host=$('#firmaAdminList');if(!host||currentRole!=='administrador')return;const msg=$('#firmaAdminMsg');
 host.innerHTML='<p class="muted">Cargando…</p>';
 try{const {firmantes}=await apiCall('/api/firma/firmantes');
  host.innerHTML=firmantes.length?firmantes.map((x,i)=>`<div class="firma-row${x.activo?'':' off'}"><b>${esc(x.nombre)}</b><span class="firma-state ${x.tienePin?'ok':'warn'}">${!x.activo?'Desactivada':x.bloqueado?'Bloqueada 15 min':x.tienePin?'PIN creado':'Sin PIN aún'}</span><button type="button" class="primary" data-asig="${i}">${x.tienePin?'Cambiar PIN':'Asignar PIN'}</button><button type="button" class="ghost" data-reset="${i}" ${x.tienePin?'':'disabled'}>Borrar PIN</button><button type="button" class="ghost" data-act="${i}">${x.activo?'Desactivar':'Activar'}</button></div>`).join(''):'<p class="muted">Agrega a cada control de calidad para que firme con su PIN.</p>';
  host.querySelectorAll('[data-asig]').forEach(b=>b.onclick=()=>void pinAdminDialog(firmantes[Number(b.dataset.asig)]));
  host.querySelectorAll('[data-reset]').forEach(b=>b.onclick=async()=>{const x=firmantes[Number(b.dataset.reset)];if(!confirm(`¿Borrar el PIN de ${x.nombre}? Deberá crear uno nuevo al firmar.`))return;try{await apiCall('/api/firma/reset',{method:'POST',body:JSON.stringify({id:x.id})});void renderFirmaAdmin()}catch(e){msg.textContent=e.message}});
  host.querySelectorAll('[data-act]').forEach(b=>b.onclick=async()=>{const x=firmantes[Number(b.dataset.act)];try{await apiCall('/api/firma/activo',{method:'POST',body:JSON.stringify({id:x.id,activo:!x.activo})});void renderFirmaAdmin()}catch(e){msg.textContent=e.message}});
 }catch(e){host.innerHTML=`<p class="firma-err">${esc(e.message)}</p>`}
}
function pinAdminDialog(x){
 const d=document.createElement('dialog');d.className='confirm-dialog firma-dialog';
 d.innerHTML=`<form novalidate><div class="firma-top"><h3>${x.tienePin?'Cambiar':'Asignar'} PIN</h3><button type="button" class="ghost" data-x aria-label="Cerrar">✕</button></div><p class="firma-who"><b>${esc(x.nombre)}</b> · 4 a 6 números. Entrégaselo en privado; ella puede cambiarlo después.</p><label>PIN<input name="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off"></label><label>Repetir PIN<input name="pin2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off"></label><p class="firma-err" role="alert"></p><div class="firma-actions"><button type="button" class="secondary" data-x>Cancelar</button><button type="submit" class="primary">Guardar PIN</button></div></form>`;
 document.body.appendChild(d);const close=()=>{try{d.close()}catch{}d.remove()};d.querySelectorAll('[data-x]').forEach(b=>b.onclick=close);
 const f=d.querySelector('form'),err=d.querySelector('.firma-err');
 f.onsubmit=async e=>{e.preventDefault();const p=f.pin.value.trim();if(!/^\d{4,6}$/.test(p))return err.textContent='El PIN son 4 a 6 números.';if(p!==f.pin2.value.trim())return err.textContent='Los PIN no coinciden.';
  const btn=f.querySelector('[type=submit]');btn.disabled=true;try{await apiCall('/api/firma/asignar',{method:'POST',body:JSON.stringify({id:x.id,nuevo:p})});close();void renderFirmaAdmin();const m=$('#firmaAdminMsg');if(m){m.textContent=`PIN guardado para ${x.nombre}.`;m.style.color='var(--ok)'}}catch(x2){err.textContent=x2.message}finally{btn.disabled=false}};
 d.showModal();setTimeout(()=>f.pin.focus(),30);
}
$('#firmaAddForm')?.addEventListener('submit',async e=>{e.preventDefault();const f=e.target,msg=$('#firmaAdminMsg');msg.textContent='';
 try{await apiCall('/api/firma/alta',{method:'POST',body:JSON.stringify({nombre:f.nombre.value})});f.reset();void renderFirmaAdmin()}catch(err){msg.textContent=err.message}});
// Crear usuario de cliente externo (p. ej. NDS). Se crea en una instancia aparte de Firebase para no cerrar la sesión de la Administradora.
$('#cliNewForm')?.addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target,m=$('#cliNewMsg'),say=(t,ok)=>{m.textContent=t;m.style.color=ok?'var(--ok)':'var(--bad)'};
 if(currentRole!=='administrador')return say('Solo la Administración puede crear usuarios.');
 const email=toLoginEmail(f.elements.usuario.value),nombre=String(f.elements.nombre.value||'').trim().slice(0,250),clientes=String(f.elements.clientes.value||'').trim(),pw=f.elements.pw.value;
 if(!email||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return say('Escribe un usuario válido (ej. nds).');
 if(!clientes)return say('Escribe el nombre del cliente como aparece en los procesos.');
 if(pw.length<8)return say('La contraseña inicial debe tener al menos 8 caracteres.');
 if(pw!==f.elements.pw2.value)return say('Las contraseñas no coinciden.');
 const btn=f.querySelector('button[type=submit]');btn.disabled=true;say('Creando…',true);
 let alta=null;
 try{
  alta=initializeApp(firebaseApp.options,'alta-cliente-'+Date.now());const altaAuth=initializeAuth(alta,{persistence:inMemoryPersistence});
  const cred=await createUserWithEmailAndPassword(altaAuth,email,pw);
  try{if(nombre)await updateProfile(cred.user,{displayName:nombre})}catch{}
  const uid=cred.user.uid;await signOut(altaAuth);
  await setDoc(doc(db,'usuariosAutorizados',email),{email,uid,nombre:nombre||email,rol:'consulta',activo:true,createdAt:serverTimestamp(),createdBy:currentUser.email});
  await setDoc(doc(db,'mailProcessing','accesoCliente_'+email),{cliente:clientes,activo:true,updatedBy:currentUser.email,updatedAt:serverTimestamp()});
  try{await enqueueAudit('usuariosAutorizados',email,'autorización',{scope:'usuario de cliente externo',fromState:'nuevo',toState:`cliente ${clientes}`});void flushPending()}catch(err){console.warn('Auditoría',err)}
  f.elements.pw.value='';f.elements.pw2.value='';
  say(`Listo. Usuario: ${email.endsWith('@'+AREA_USER_DOMAIN)?email.split('@')[0]:email} · entra con la contraseña inicial y la cambia en «Cambiar contraseña».`,true);
  void renderPendingUsers();
 }catch(err){say(err?.code==='auth/email-already-in-use'?'Ese usuario ya existe. Búscalo en la lista de arriba y asígnale «Cliente externo».':`No se pudo crear: ${authErrorMessage(err)}`)}
 finally{btn.disabled=false;if(alta)try{await deleteApp(alta)}catch{}}
});
// 23-12-2026 · Crear usuario de área SIN correo (p. ej. «congelado») para controles de planta.
// Reusa el mismo patrón seguro que el usuario de cliente: se crea en una instancia aparte de Firebase
// (no cierra la sesión de la Administradora), se captura el uid y se escribe el perfil ACTIVO con su rol.
// Así identityOk() valida por uid (no hace falta verificar correo, que estos usuarios no tienen).
$('#areaNewForm')?.addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target,m=$('#areaNewMsg'),say=(t,ok)=>{m.textContent=t;m.style.color=ok?'var(--ok)':'var(--bad)'};
 if(currentRole!=='administrador')return say('Solo la Administración puede crear usuarios.');
 const usuario=String(f.elements.usuario.value||'').trim(),email=toLoginEmail(usuario),nombre=String(f.elements.nombre.value||'').trim().slice(0,250),rol=f.elements.rol.value,pw=f.elements.pw.value;
 if(!isAreaUser(email))return say('Escribe un usuario de área (sin @). Ej: congelado');
 if(!['calidad','consulta'].includes(rol))return say('Elige un perfil válido.');
 if(pw.length<6)return say('La contraseña debe tener al menos 6 caracteres.');
 if(pw!==f.elements.pw2.value)return say('Las contraseñas no coinciden.');
 const btn=f.querySelector('button[type=submit]');btn.disabled=true;say('Creando…',true);
 let alta=null;
 try{
  alta=initializeApp(firebaseApp.options,'alta-area-'+Date.now());const altaAuth=initializeAuth(alta,{persistence:inMemoryPersistence});
  let uid='';
  try{const cred=await createUserWithEmailAndPassword(altaAuth,email,pw);try{if(nombre)await updateProfile(cred.user,{displayName:nombre})}catch{}uid=cred.user.uid}
  catch(err){if(err?.code==='auth/email-already-in-use'){const cred=await signInWithEmailAndPassword(altaAuth,email,pw);uid=cred.user.uid}else throw err}
  await signOut(altaAuth);
  await setDoc(doc(db,'usuariosAutorizados',email),{email,uid,nombre:nombre||usuario,rol,activo:true,createdAt:serverTimestamp(),createdBy:currentUser.email});
  try{await enqueueAudit('usuariosAutorizados',email,'autorización',{scope:'usuario de área',fromState:'nuevo',toState:`${rol}/activo`});void flushPending()}catch(err){console.warn('Auditoría',err)}
  f.elements.pw.value='';f.elements.pw2.value='';
  say(`Listo. Usuario «${usuario}» activo con perfil ${rol==='calidad'?'Control de Calidad':'Consulta'}. Ya puede entrar con su usuario y contraseña.`,true);
  void renderPendingUsers();
 }catch(err){const c=err?.code;say(c==='auth/wrong-password'||c==='auth/invalid-credential'?'Ese usuario ya existe con OTRA contraseña. Escribe la contraseña correcta para vincularlo.':`No se pudo crear: ${authErrorMessage(err)}`)}
 finally{btn.disabled=false;if(alta)try{await deleteApp(alta)}catch{}}
});
// 23-10-2026 · Respaldo en plan Spark (sin Blaze): exportación completa por la Administradora.
// Se restaura con scripts/restaurar-respaldo.mjs (solo crea documentos faltantes; nunca sobrescribe).
const BACKUP_COLLECTIONS=['receptionAnalyses','receptionImports','qualityRecords','qualityAudit','qualityEvidence','qualityRequirements','vidaUtilLevantamientos','vidaUtilReportes','documentosGenerados','aqlInspections','piscinasEventos','usuariosAutorizados','systemCatalog','mailInbox','mailProcessing','systemStatus'];
function backupValue(v){
 if(v===null||v===undefined)return v;
 if(typeof v?.toDate==='function'){try{return {__ts:v.toDate().toISOString()}}catch{return null}}
 if(v instanceof Date)return {__ts:v.toISOString()};
 if(Array.isArray(v))return v.map(backupValue);
 if(typeof v==='object'){const o={};for(const [k,x] of Object.entries(v))o[k]=backupValue(x);return o}
 return v;
}
async function exportFullBackup(){
 const status=$('#backupExportStatus'),btn=$('#backupExportBtn');
 try{requireAuthorizationRole()}catch(e){return alert(e.message)}
 if(!navigator.onLine)return alert('Se requiere conexión para leer la base de datos.');
 btn.disabled=true;const out={formato:'acsa-quality-hub-respaldo-v1',proyecto:cfg.projectId||'',generadoEn:new Date().toISOString(),generadoPor:currentUser?.email||'',colecciones:{}},errores=[];let total=0;
 try{
  for(const name of BACKUP_COLLECTIONS){
   if(status)status.textContent=`Leyendo ${name}…`;
   try{const snap=await getDocs(collection(db,name));out.colecciones[name]={};snap.docs.forEach(d=>{out.colecciones[name][d.id]=backupValue(d.data());total++})}
   catch(error){errores.push(`${name}: ${error.code||error.message}`)}
  }
  out.totalDocumentos=total;out.errores=errores;
  const text=JSON.stringify(out),hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
  out.sha256=[...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('');
  const blob=new Blob([JSON.stringify(out)],{type:'application/json'}),stamp=today()+'_'+new Date().toTimeString().slice(0,5).replace(':','');
  const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=`ACSA_respaldo_${stamp}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
  try{await enqueueAudit('usuariosAutorizados',currentUser.email.toLowerCase(),'autorización',{scope:'respaldo completo',reason:`${total} documentos${errores.length?'; errores: '+errores.join(', '):''}`.slice(0,1000)});void flushPending()}catch(e){console.warn('Auditoría de respaldo',e)}
  if(status)status.textContent=`Respaldo descargado: ${total} documentos${errores.length?` · ${errores.length} colección(es) con error: ${errores.join('; ')}`:''}.`;
 }finally{btn.disabled=false}
}
$('#backupExportBtn')?.addEventListener('click',()=>exportFullBackup().catch(e=>alert('No se pudo generar el respaldo: '+e.message)));

// Instalar como app del teléfono: Android/Chrome usa el aviso del sistema; iPhone muestra los pasos.
(()=>{
 const btn=document.getElementById('installAppBtn');if(!btn)return;
 const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 let deferred=null;
 const refresh=()=>btn.classList.toggle('hidden',standalone());
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;refresh()});
 window.addEventListener('appinstalled',()=>{deferred=null;refresh()});
 const help=()=>{let d=document.getElementById('qhInstallHelp');if(!d){d=document.createElement('dialog');d.id='qhInstallHelp';d.className='qh-install-help';d.innerHTML=`<div class="qh-ih-card"><img src="assets/app/icon-192.png" alt="" width="64" height="64"><h3>Instalar Signum</h3>${ios?'<ol><li>Abre esta página en <b>Safari</b>.</li><li>Toca el botón <b>Compartir</b> <span class="qh-ih-ico">⬆︎</span> (abajo al centro).</li><li>Elige <b>«Agregar a inicio»</b> y luego <b>Agregar</b>.</li><li>Abre la app desde el ícono <b>Signum</b> de tu pantalla.</li></ol>':'<ol><li>Toca el menú <b>⋮</b> de Chrome (arriba a la derecha).</li><li>En el computador: <b>Transmitir, guardar y compartir › Instalar página como app</b>.</li><li>En el teléfono: <b>«Instalar aplicación»</b> o <b>«Agregar a la pantalla principal»</b>.</li><li>Abre la app desde el ícono <b>Signum</b>.</li></ol>'}<button type="button" class="primary">Entendido</button></div>`;d.querySelector('button').onclick=()=>d.close();document.body.appendChild(d)}d.showModal()};
 btn.addEventListener('click',async()=>{if(deferred){deferred.prompt();try{await deferred.userChoice}catch{}deferred=null;refresh()}else help()});
 refresh();
})();
if('serviceWorker' in navigator){
 // Versión nueva publicada: se busca al volver a la pestaña y cada 15 min; si llega, aviso para recargar (no se recarga solo para no perder lo que se está escribiendo).
 const hadController=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.register('./sw.js').then(reg=>{const check=()=>reg.update().catch(()=>{});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check()});setInterval(check,3*60*1000);window.addEventListener('online',check);window.addEventListener('focus',check)}).catch(error=>console.warn('Inicio sin conexión no disponible:',error));
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!hadController||document.getElementById('qhUpdateBar'))return;const bar=document.createElement('div');bar.id='qhUpdateBar';bar.className='qh-update-bar';bar.setAttribute('role','status');bar.innerHTML='<span>Hay una versión nueva de la app.</span><button type="button" class="primary">Actualizar</button>';bar.querySelector('button').onclick=()=>location.reload();document.body.appendChild(bar);// 14-12-2026: se actualiza sola si nadie está llenando un formulario (tablet que queda abierta todo el turno).
 const auto=()=>{const ocupado=document.querySelector('dialog[open]')||document.activeElement?.matches?.('input,textarea,select');if(ocupado)return setTimeout(auto,20000);location.reload()};setTimeout(auto,4000)});
}

// Prevalidación de importación: no iniciar 57 escrituras si el perfil no tiene permisos.
// Este control mejora el diagnóstico; las reglas de Firestore siguen siendo la autoridad.
let receptionImportPreflight = null;
// 24-10-2026 · Diagnóstico ANTES de importar (solo lecturas; no escribe nada).
// Distingue las tres causas posibles de «permission-denied» en receptionAnalyses:
//  (c) el correo del token tiene mayúsculas: las reglas buscan usuariosAutorizados/<correo tal cual> y el perfil está en minúsculas;
//  (b) el servidor no reconoce el perfil como Calidad/Administración activo (rol, activo, uid);
//  (a) las reglas PUBLICADAS no incluyen receptionAnalyses (lectura de qualityRecords permitida, de receptionAnalyses rechazada).
async function checkReceptionImportPermission(){
 if(!db || !currentUser?.email)throw new Error('Inicia sesión en Firebase antes de importar recepciones.');
 const email=String(currentUser.email).toLowerCase(), uid=currentUser.uid;
 if(receptionImportPreflight?.uid===uid && receptionImportPreflight?.email===email)return;
 const stop=m=>{throw Object.assign(new Error(`${m} No se ha iniciado la importación (no se escribió nada).`),{code:'acsa/preflight'})};
 const denied=e=>e?.code==='permission-denied'||/insufficient permissions/i.test(String(e?.message||''));
 // (c) correo exacto que usan las reglas
 let tokenEmail=String(currentUser.email),tokenVerified=currentUser.emailVerified===true;
 try{const t=await currentUser.getIdTokenResult();if(t?.claims?.email)tokenEmail=String(t.claims.email);if(typeof t?.claims?.email_verified==='boolean')tokenVerified=t.claims.email_verified}catch{}
 // Las reglas buscan usuariosAutorizados/<correo EXACTO del token>: se lee ese mismo documento.
 const ruleId=tokenEmail;
 // (b) perfil
 let snap;
 try {snap=await getDocFromServer(doc(db,'usuariosAutorizados',ruleId));}
 catch(e){stop(`No se pudo consultar tu perfil de permisos en Firebase (${e?.code||e?.message||'error'}).`)}
 if(!snap.exists())stop(ruleId!==email
  ?`Causa: tu cuenta entra con el correo «${tokenEmail}» (con mayúsculas) y las reglas buscan usuariosAutorizados/${tokenEmail}, que no existe (el perfil está como «${email}»). Corrección: en Firebase Authentication, cambiar el correo de la cuenta a minúsculas.`
  :`Causa: no existe un perfil autorizado para ${email} en usuariosAutorizados.`);
 const profile=snap.data();
 if(profile.activo!==true)stop(`Causa: el perfil ${email} está inactivo.`);
 if(!['calidad','administrador'].includes(profile.rol))stop(`Causa: el perfil ${email} tiene rol «${profile.rol||'sin rol'}», no Control de Calidad/Administrador. Una Administradora debe asignarlo en Usuarios.`);
 if(tokenVerified!==true && profile.uid!==uid)stop(`Causa: el correo no está verificado y el uid del perfil (${profile.uid||'vacío'}) no coincide con el de esta sesión (${uid}).`);
 // (a) reglas publicadas: misma condición de lectura (authorized()) en ambas colecciones
 let recordsOk=true,analysesOk=true;
 try{await getDocFromServer(doc(db,'qualityRecords','__acsa_diagnostico__'))}catch(e){if(denied(e))recordsOk=false;else stop(`No se pudo comprobar el acceso (${e?.code||e?.message}).`)}
 try{await getDocFromServer(doc(db,'receptionAnalyses','__acsa_diagnostico__'))}catch(e){if(denied(e))analysesOk=false;else stop(`No se pudo comprobar el acceso (${e?.code||e?.message}).`)}
 if(recordsOk&&!analysesOk)stop('Causa: las reglas PUBLICADAS en Firebase no incluyen la colección receptionAnalyses (el perfil es válido y puede leer registros, pero el servidor rechaza esta colección). Corrección: publicar las reglas del proyecto con «npm run publicar:reglas» (requiere autorización de la Administradora).');
 if(!recordsOk)stop(`Causa: el servidor no reconoce a ${tokenEmail} como usuario autorizado aunque el perfil parece correcto. Ejecute «npm run diagnosticar:permisos» en un PC con Firebase CLI para comparar perfil y reglas publicadas.`);
 receptionImportPreflight={uid,email};
}
// 16-11-2026 · Registro propio de errores (colección appErrors en el servidor). Vercel gratuito guarda sus registros solo 1 hora;
// aquí queda cada importación o envío rechazado con módulo, archivo, hoja, lote y motivo. Nunca interrumpe el trabajo.
async function logAppError(entry){
 try{
  if(!currentUser||!db||!canCurrentUserWrite())return;
  const id=`err_${Date.now()}_${Math.random().toString(36).slice(2,10).padEnd(6,'0')}`;
  const cut=(v,n)=>v===undefined||v===null||v===''?undefined:String(v).slice(0,n);
  const data={modulo:cut(entry.modulo,60)||'App',mensaje:cut(entry.mensaje,600)||'Error sin detalle',usuario:String(currentUser.email||'').toLowerCase(),
   detalle:cut(entry.detalle,2000),archivo:cut(entry.archivo,250),hoja:cut(entry.hoja,250),lote:cut(entry.lote,250),codigo:cut(entry.codigo,250),
   at:serverTimestamp(),pagina:cut(location.hash||location.pathname,250)};
  for(const k of Object.keys(data))if(data[k]===undefined)delete data[k];
  delete data.pagina;
  await setDoc(doc(db,'appErrors',id),data);
  void refreshErrorLog();
 }catch(e){console.warn('No se pudo registrar el error',e)}
}
window.ACSA_LOG_ERROR=logAppError;
async function refreshErrorLog(){
 const hosts=[...document.querySelectorAll('[data-app-errors]')];if(!hosts.length||!currentUser||!db||!canCurrentUserWrite())return;
 let list=[];try{list=(await getDocs(collection(db,'appErrors'))).docs.map(d=>({id:d.id,...d.data()}))}catch(e){hosts.forEach(h=>h.innerHTML=`<p class="muted">No se pudo leer el registro: ${esc(e.message)}</p>`);return}
 list.sort((a,b)=>b.id.localeCompare(a.id));
 const when=id=>{const ms=Number(String(id).split('_')[1]);if(!ms)return '';const d=new Date(ms);return d.toLocaleDateString('es-CL')+' '+d.toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'})};
 for(const host of hosts){const code=host.dataset.appErrors;
  const rows=list.filter(e=>String(e.modulo||'').includes(code)||String(e.modulo||'').startsWith('Sincronización')).slice(0,40);
  const count=document.querySelector(`[data-app-errors-count="${code}"]`);
  if(count)count.textContent=rows.length?`${rows.length} error(es) registrado(s) · el último ${when(rows[0].id)}`:`Sin errores registrados en ${code}`;
  host.innerHTML=rows.length?`<div class="rgd-scroll"><table class="rgd-table app-errors-table"><thead><tr><th>Fecha</th><th>Módulo</th><th>Archivo · hoja</th><th>Lote</th><th>Qué pasó</th><th>Usuario</th></tr></thead><tbody>${rows.map(e=>`<tr><td>${esc(when(e.id))}</td><td>${esc(e.modulo||'')}</td><td>${esc([e.archivo,e.hoja&&`hoja «${e.hoja}»`].filter(Boolean).join(' · ')||'—')}</td><td>${esc(e.lote||'—')}</td><td title="${esc(e.detalle||'')}">${esc(e.mensaje||'')}</td><td>${esc(e.usuario||'')}</td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">Sin errores registrados.</p>';
 }
}
document.querySelectorAll('[data-app-errors-refresh]').forEach(b=>b.addEventListener('click',()=>void refreshErrorLog()));
document.querySelectorAll('details.app-errors').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)void refreshErrorLog()}));
// Dashboard de recepción RG-CL-001. Colección independiente para no alterar los registros originales.
initReceptionAnalytics({
 openBook:a=>void openReceptionBook('rg-cl-001',a?.source?.format==='app'?a.recordId:null,a),
 openRow:a=>{if(a?.source?.format==='app'&&a.recordId)return void viewOperationalRecord(a.recordId);return viewImportedOriginal(a)},
 preflight:()=>checkReceptionImportPermission(),
 canWrite:()=>Boolean(currentUser&&canCurrentUserWrite()),
 who:()=>String(currentUser?.email||'').toLowerCase(),
 list:async()=>{if(!currentUser||!db)return [];const snap=await getDocs(collection(db,'receptionAnalyses'));receptionAnalysesCache=snap.docs.map(d=>d.data());return mergeAnalyses(receptionAnalysesCache,records)},
 save:async(id,data,source)=>{requireWriteAccess();await checkReceptionImportPermission();if(!db||!currentUser)throw Error('Inicia sesión y verifica la conexión Firebase');
  if(!/^\d{3,8}$/.test(data.lote)||!/^20\d\d-\d\d-\d\d$/.test(data.fecha))throw Error(`Lote o fecha no válidos (${data.lote} ${data.fecha})`);
  if(id!==analysisId(data,source?.hoja))throw Error('Identificador de análisis inconsistente');
  const ref=doc(db,'receptionAnalyses',id),me=String(currentUser.email||'').toLowerCase();
  // Reimportar actualiza los indicadores, pero conserva quién y cuándo lo importó por primera vez.
  const prev=await getDocFromServer(ref);const first=prev.exists()?prev.data():null;
  await setDoc(ref,{...data,source:{...source,format:'RG-CL-001'},ownerEmail:first?.ownerEmail||me,createdAt:first?.createdAt||serverTimestamp(),updatedBy:me,updatedAt:serverTimestamp(),schemaVersion:1});
 },
 // Lee desde el servidor (no la caché local) para confirmar que el lote quedó guardado con este archivo.
 verify:async(id,sha256)=>{const snap=await getDocFromServer(doc(db,'receptionAnalyses',id));if(!snap.exists())return 'no existe en el servidor';const d=snap.data();return d.source?.sha256===sha256?true:'el servidor tiene datos de otro archivo'},
 backupOriginal:async(file,sha256)=>{requireWriteAccess();const id=currentUser.uid+'_'+sha256,ref=doc(db,'receptionOriginals',id);if(!(await getDoc(ref)).exists())await setDoc(ref,{sha256,name:file.name,size:file.size,ownerUid:currentUser.uid});/* 09-11-2026: el servidor exige ownerUid; sin él se rechazaba el respaldo y no se importaba ninguna recepción. */const storageRef=await uploadNeonFile('importaciones/'+id,file,{parentCollection:'receptionOriginals',parentId:id,name:file.name});return {storageRef};},
 logError:e=>logAppError({modulo:'Importación RG-CL-001',...e}),
 logImport:async(meta)=>{requireWriteAccess();const id=`imp_${Date.now()}_${meta.sha256.slice(0,12)}`;
  const detalle=(meta.detalle||[]).slice(0,300).map(r=>({hoja:String(r.hoja||'').slice(0,60),lote:String(r.lote||''),fecha:String(r.fecha||''),estado:String(r.estado||''),motivo:String(r.motivo||'').slice(0,200)}));
  await setDoc(doc(db,'receptionImports',id),{formato:'RG-CL-001',archivo:meta.archivo,sha256:meta.sha256,tamano:Number(meta.tamano)||0,hojas:meta.hojas,unicas:meta.unicas,verificados:meta.verificados,fallidos:meta.fallidos,sinConfirmar:meta.sinConfirmar,omitidas:meta.omitidas,requierenCorreccion:Number(meta.requierenCorreccion)||0,repetidas:meta.repetidas,reintento:Boolean(meta.reintento),sourceFileRef:meta.storageRef||'',detalle,importedBy:currentUser.email,at:serverTimestamp()});
 }
});

// Integración Jev: componente optativo, separado del flujo de guardado y liberación.
(function mountJevReception(){
 const btn=document.getElementById('jevEvaluate'),status=document.getElementById('jevStatus'),out=document.getElementById('jevResult');
 if(!btn||!status||!out)return;
 const base=String(window.ACSA_JEV_GATEWAY_URL||'').trim().replace(/\/$/,'');
 if(!base){status.textContent='Sin configurar: falta URL de pasarela segura';return;}
 if(!/^https:\/\/[^\s]+$/i.test(base)){status.textContent='URL segura de pasarela inválida';return;}
 btn.disabled=false;status.textContent='Disponible para personal autorizado';
 btn.addEventListener('click',async()=>{
  out.replaceChildren();
  if(!currentUser||!['administrador','calidad'].includes(currentRole)){
   status.textContent='Esta función requiere un perfil de Calidad autorizado';return;
  }
  const input={formulario:document.getElementById('jevForm').value,estado:document.getElementById('jevState').value,producto:document.getElementById('jevProduct').value,observaciones:document.getElementById('jevObservations').value,camposPendientes:document.getElementById('jevPending').value==='true'};
  btn.disabled=true;status.textContent='Evaluando...';
  try{
   const token=await currentUser.getIdToken();
   const res=await fetch(base+'/api/jev/recepcion',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(input),signal:AbortSignal.timeout(18000)});
   if(!res.ok)throw new Error(res.status===403?'Su cuenta no tiene permiso':res.status===429?'Se alcanzó el límite de solicitudes':'Servicio temporalmente no disponible');
   const v=await res.json();
   if(v.estado!=='SUGERENCIA_NO_VINCULANTE'||!['documental','calidad','inocuidad','sin_alerta'].includes(v.clasificacion))throw new Error('Respuesta no reconocida');
   const labels={documental:'Revisión documental',calidad:'Revisión de calidad',inocuidad:'Revisión de inocuidad prioritaria',sin_alerta:'Sin alerta complementaria identificada'};
   const title=document.createElement('strong');title.textContent=labels[v.clasificacion];
   const detail=document.createElement('p');detail.textContent='Sugerencia IA no vinculante. Confianza del modelo: '+(typeof v.confianza==='number'?Math.round(v.confianza*100)+'%':'no informada')+'. Requiere valoración del equipo de Calidad.';
   out.append(title,detail);status.textContent='Evaluación completada; no se han modificado registros';
  }catch(error){status.textContent=error.message||'No fue posible evaluar; use los controles habituales'}
  finally{btn.disabled=false}
 });
})();

// ===== 09-11-2026 · Ver registro, perfiles y dashboard por rol =====
function formLabel(form,k){const el=form?.elements?.[k];const node=el?.length&&!el.tagName?el[0]:el;const lab=node?.closest?.('label');const t=(lab?.childNodes?.[0]?.textContent||lab?.textContent||'').trim();return t&&t.length<60?t:''}
function recordFormFor(r){return r.type==='despacho'?$('#despachoForm'):r.type==='retail'?$('#retailForm'):r.kind==='rg-cl-001'||receptionKindOf(r)==='rg-cl-001'?$('#rg001Form'):receptionKindOf(r)==='rg-cl-063'?$('#rg063Form'):$('#recepcionForm')}
function editPermission(r){if(!canCurrentUserWrite())return {ok:false,reason:`Perfil ${roleInfo(currentRole).label}: solo lectura.`};if(r.estado==='Anulado')return {ok:false,reason:'Registro anulado: es inmutable.'};if(r.type==='despacho'&&r.estado==='Despachado')return {ok:false,reason:'Despacho Despachado: es inmutable; cree un registro de corrección.'};return {ok:true}}
async function viewOperationalRecord(id){
 const r=records.find(x=>String(x.id)===String(id));if(!r)return alert('No se encontró el registro.');
 const evidence=enrichWithRemote(r.evidencias,evidenceFor('qualityRecords',r.id));const form=recordFormFor(r);
 const items=await Promise.all(evidence.map(async e=>({...evidenceViewItem(e,{recordId:r.id}),thumb:await evidenceThumb(e)})));
 const isRg=['rg-cl-001','rg-cl-063'].includes(r.kind);
 openRecordDetail(r,{kindLabel:recordKindLabel(r),title:recordTitle(r),party:recordParty(r),lot:recordLot(r),dateIso:recordDateIso(r),sync:recordSyncState(r),
  evidence:items,retired:r.evidenciasRetiradas||[],labelFor:k=>formLabel(form,k),canEdit:editPermission(r),catalog:complianceCatalog(),
  audit:async()=>{if(currentUser&&db&&navigator.onLine){try{const snap=await getDocs(collection(db,'qualityAudit'));qualityAudit=snap.docs.map(d=>({...d.data(),id:d.id}))}catch(e){if(!qualityAudit.length)throw e}}
   return qualityAudit.filter(a=>a.entityCollection==='qualityRecords'&&String(a.entityId)===String(r.id)).sort((a,b)=>auditTime(a)-auditTime(b)).map(a=>({action:a.action,user:a.firmadoPor?`${a.firmadoPor} ✍ (cuenta ${a.by})`:(a.byName||a.by),at:auditTime(a).toLocaleString('es-CL',{timeZone:'America/Santiago'}),reason:a.reason,changes:a.changes}))},
  onEdit:()=>editOperationalRecord(r.id),onExcel:isRg?()=>openReceptionBook(r.kind,r.id):null,onOriginal:importedFor(r)[0]?()=>viewImportedOriginal(importedFor(r)[0]):null,
  downloadLabel:isRg?'Descargar Excel':'Descargar PDF',onDownload:()=>{if(isRg)return downloadReceptionExcel(r).catch(e=>alert('No se pudo descargar el Excel: '+e.message));if(r.type==='retail')return void exportRetailPdf(r);makePdf(r,false).catch(e=>alert('No se pudo generar el PDF: '+e.message))}});
}
// Catálogo normativo: solo lo publicado en systemCatalog/requisitosNormativos (aprobado por Calidad). Sin catálogo no se evalúa.
let complianceItems=[];function complianceCatalog(){return complianceItems}
async function loadComplianceCatalog(){if(!currentUser||!db)return;try{const s=await getDoc(doc(db,'systemCatalog','requisitosNormativos'));complianceItems=s.exists()&&Array.isArray(s.data()?.items)?s.data().items:[]}catch{complianceItems=[]}}

// Perfiles: la interfaz cambia según el rol; el servidor y las reglas aplican los mismos límites.
function applyRoleUi(){
 const role=String(currentRole||'').toLowerCase(),info=roleInfo(role);
 document.body.dataset.role=role||'none';
 $$('.side button[data-view],[data-go]').forEach(b=>{const v=b.dataset.view||b.dataset.go;let hide=Boolean(info.views&&!info.views.includes(v));if(v==='asistente'&&!featureOn('asistente'))hide=true;if(v==='auditoria'&&!info.audit)hide=true;if(v==='usuarios')hide=!info.users;b.classList.toggle('hidden',hide)});
 $$('.excel-current,.rg001-export,form button[type="submit"]').forEach(b=>{if(b.closest('#loginForm,#registerForm,.account-sec,dialog'))return;if(!info.write){b.disabled=true;b.title=`Perfil ${info.label}: solo lectura`}});
 const tag=$('#qhRoleTag');if(tag)tag.textContent=`${info.label} · ${info.home}`;
}

// Dashboard por rol (Gerencia / Calidad / Administración / Consulta). Cifras calculadas solo con registros reales.
function dashFilters(){const g=id=>$('#'+id)?.value?.trim()||'';return {from:g('qhdFrom'),to:g('qhdTo'),producto:g('qhdProducto'),proveedor:g('qhdProveedor'),cliente:g('qhdCliente'),estado:g('qhdEstado'),type:g('qhdTipo'),lote:g('qhdLote')}}
function bars(rows,{limit=8,total}={}){if(!rows.length)return '<p class="muted">Sin datos disponibles.</p>';const max=Math.max(...rows.map(r=>r[1]));return `<ul class="qhd-bars">${rows.slice(0,limit).map(([k,v])=>`<li><span class="qhd-bl" title="${esc(k)}">${esc(k)}</span><span class="qhd-bt"><i style="width:${Math.max(3,v*100/max)}%"></i></span><b>${v}${total?` · ${(v*100/total).toFixed(0)}%`:''}</b></li>`).join('')}</ul>`}
function renderRoleDashboard(){
 const host=$('#qhDashboard');if(!host||!currentUser)return;const role=String(currentRole||'').toLowerCase(),info=roleInfo(role);
 if(!host.dataset.ready){host.dataset.ready='1';host.innerHTML=`<div class="qhd-head"><div><p class="eyebrow">DASHBOARD</p><h2 id="qhdTitle"></h2><p class="muted" id="qhdSub"></p></div><span class="qhd-role" id="qhRoleTag"></span></div>
  <form class="qhd-filters" id="qhdForm" onsubmit="return false"><label>Desde<input type="date" id="qhdFrom"></label><label>Hasta<input type="date" id="qhdTo"></label><label>Tipo<select id="qhdTipo"><option value="">Todos</option><option value="recepcion">Recepciones</option><option value="despacho">Despachos</option><option value="retail">Procesos retail</option></select></label><label>Estado<select id="qhdEstado"><option value="">Todos</option>${['Pendiente','Conforme','Conforme con observación','Observado','Revisión','Aprobado','Despachado','Bloqueado','Rechazado'].map(x=>`<option>${x}</option>`).join('')}</select></label><label>Producto<input id="qhdProducto"></label><label>Proveedor<input id="qhdProveedor"></label><label>Cliente<input id="qhdCliente"></label><label>Lote<input id="qhdLote"></label><button type="button" class="secondary" id="qhdClear">Limpiar</button></form>
  <div id="qhdBody"></div>`;
  host.querySelectorAll('input,select').forEach(x=>x.addEventListener('input',renderRoleDashboard));$('#qhdClear').onclick=()=>{$('#qhdForm').reset();renderRoleDashboard()}}
 $('#qhdTitle').textContent=info.home;$('#qhdSub').textContent=role==='gerencia'?'Indicadores, tendencias y acceso al detalle. Perfil de solo lectura.':role==='administrador'?'Usuarios, sincronización, auditoría y estado del sistema, además de los indicadores de Calidad.':role==='calidad'?'Registros, resultados, evidencias y pendientes de revisión.':'Consulta de información. Perfil de solo lectura.';
 const evCount=r=>enrichWithRemote(r.evidencias,evidenceFor('qualityRecords',r.id)).length;
 const d=computeDashboard(records,dashFilters(),{evidenceCount:evCount});
 const kpi=(label,value,help,filter)=>`<button type="button" class="qhd-kpi" ${filter?`data-qhd-drill="${esc(filter)}"`:''}><b>${value===null?'—':value}</b><span>${esc(label)}</span><small>${esc(help)}</small></button>`;
 const none=!d.hasData;
 let html=none?`<div class="qhd-empty"><b>Sin datos disponibles</b><p>${records.length?`Hay ${records.length} registro(s) cargados, pero ninguno coincide con los filtros.`:'Aún no se han cargado registros en este equipo. Revise el estado de sincronización (arriba a la derecha).'} Los indicadores no se muestran en cero para no inducir a error.</p></div>`:`<div class="qhd-kpis">
  ${kpi('Registros',d.total,'Total en el período y filtros','all')}${kpi('Recepciones',d.recepciones,'Recepciones registradas','recepcion')}
  ${kpi('Conformes',d.recepciones?`${d.conformes} · ${d.pctConformes.toFixed(0)}%`:null,'Conforme o con observación sobre recepciones','conformes')}${kpi('No conformes',d.recepciones?d.noConformes:null,'Rechazadas o bloqueadas','noconf')}
  ${kpi('Pendientes',d.pendientes,'Estado Pendiente','Pendiente')}${kpi('Bloqueados',d.bloqueados,'Bloqueados o rechazados','bloq')}
  ${kpi('Con observaciones',d.observaciones,'Estado observado o con observación escrita','obs')}${kpi('Sin evidencia',d.sinEvidencia,'Registros sin archivo adjunto','sinev')}
  ${kpi('Requieren revisión',d.revision,'Evidencia retirada o reemplazada','rev')}</div>
  <div class="qhd-grid"><section class="panel qhd-wide"><h3>Evolución mensual de registros</h3>${columnChart(d.porMes)}</section>${d.recepciones?`<section class="panel"><h3>Estado de las recepciones</h3><div class="qhd-stack">${d.estadosRecepcion.map(([k,v])=>`<i class="st-${esc(k.toLowerCase().normalize('NFD').replace(/[^a-z]/g,''))}" style="flex:${v}" title="${esc(k)}: ${v}"></i>`).join('')}</div>${bars(d.estadosRecepcion,{total:d.recepciones})}</section>`:''}<section class="panel"><h3>Todos los estados</h3>${bars(d.porEstado,{total:d.total})}</section>
  <section class="panel"><h3>Por producto</h3>${bars(d.porProducto,{total:d.total})}</section><section class="panel"><h3>Por proveedor</h3>${bars(d.porProveedor)}</section>${role!=='calidad'?`<section class="panel"><h3>Por cliente (despachos)</h3>${bars(d.porCliente)}</section>`:''}</div>`;
 if(role==='administrador'){const nPend=records.filter(r=>recordSyncState(r).k!=='ok').length,nRej=records.filter(r=>recordSyncState(r).k==='rechazado').length;html+=`<section class="panel qhd-admin"><h3>Administración del sistema</h3><div class="qhd-kpis">${kpi('Pendientes de sincronizar',nPend,'Registros aún no confirmados en el servidor')}${kpi('Rechazados por el servidor',nRej,'Requieren corrección')}${kpi('Eventos de auditoría cargados',qualityAudit.length||null,'Abra Auditoría para el detalle')}</div><p class="muted">Usuarios y roles: menú «Usuarios». Las contraseñas y tokens nunca se muestran.</p></section>`}
 html+=`<section class="panel qhd-detail" id="qhdDetail" hidden></section>`;
 $('#qhdBody').innerHTML=html;
 const drills={all:()=>true,recepcion:r=>r.type==='recepcion',conformes:r=>r.type==='recepcion'&&['Conforme','Conforme con observación'].includes(r.estado),noconf:r=>r.type==='recepcion'&&['Rechazado','Bloqueado'].includes(r.estado),Pendiente:r=>r.estado==='Pendiente',bloq:r=>['Bloqueado','Rechazado'].includes(r.estado),obs:r=>/observ/i.test(String(r.estado||''))||Boolean(r.rg001_observaciones||r.observacion||r.observaciones),sinev:r=>d.sinEvidenciaIds.includes(r.id),rev:r=>r.revisionEvidencia?.pendiente};
 $$('#qhdBody [data-qhd-drill]').forEach(b=>b.onclick=()=>{const list=d.list.filter(drills[b.dataset.qhdDrill]||(()=>true));const box=$('#qhdDetail');box.hidden=false;box.innerHTML=`<h3>${esc(b.querySelector('span').textContent)} · ${list.length} registro(s)</h3><div class="qhv-table-wrap"><table class="qhv-table"><thead><tr><th>Fecha</th><th>Tipo</th><th>Producto</th><th>Lote</th><th>Proveedor / cliente</th><th>Estado</th><th></th></tr></thead><tbody>${list.map(r=>`<tr><td>${esc(dmyDate(recordDateIso(r)))}</td><td>${esc(recordKindLabel(r))}</td><td>${esc(recordTitle(r))}</td><td>${esc(recordLot(r))}</td><td>${esc(recordParty(r))}</td><td>${esc(r.estado||'')}</td><td><button type="button" class="secondary" data-trace-view="${esc(r.id)}">Ver</button></td></tr>`).join('')}</tbody></table></div>`;box.querySelectorAll('[data-trace-view]').forEach(x=>x.onclick=()=>void viewOperationalRecord(x.dataset.traceView));box.scrollIntoView({block:'start'})});
 applyRoleUi();
}
// Buscador global (barra superior): lote, producto, proveedor, cliente, fecha, OV, estado.
function setupGlobalSearch(){const input=$('#qhGlobalSearch');if(!input||input.dataset.ready)return;input.dataset.ready='1';const box=$('#qhGlobalResults');
 const run=()=>{const q=input.value.trim();if(!q){box.hidden=true;return}const byLot=searchByLot(q,{records}).hits.map(h=>h.record);const rest=globalSearch(q,records).filter(r=>!byLot.includes(r));const list=[...byLot,...rest].slice(0,30);
  box.hidden=false;box.innerHTML=list.length?`<p class="muted">${byLot.length?`${byLot.length} por lote · `:''}${list.length} resultado(s)</p>`+list.map(r=>`<button type="button" class="qh-gs-item" data-trace-view="${esc(r.id)}"><b>${esc(recordTitle(r))}${recordLot(r)?` · Lote ${esc(recordLot(r))}`:''}</b><small>${esc([recordKindLabel(r),dmyDate(recordDateIso(r)),recordParty(r),r.estado].filter(Boolean).join(' · '))}</small></button>`).join('')+`<button type="button" class="secondary qh-gs-trace">Ver trazabilidad del lote «${esc(q)}»</button>`:`<p class="muted">No se encontraron coincidencias para «${esc(q)}» en los datos disponibles.</p>`;
  box.querySelectorAll('[data-trace-view]').forEach(b=>b.onclick=()=>{box.hidden=true;void viewOperationalRecord(b.dataset.traceView)});box.querySelector('.qh-gs-trace')?.addEventListener('click',()=>{box.hidden=true;$('#traceInput').value=q;go('trazabilidad');$('#traceBtn').click()})};
 input.addEventListener('input',run);input.addEventListener('keydown',e=>{if(e.key==='Escape'){input.value='';box.hidden=true}});document.addEventListener('click',e=>{if(!e.target.closest('.qh-gsearch'))box.hidden=true})}

// Excel ORIGINAL importado (todas sus pestañas), respaldado en el servidor con huella. Se abre en la hoja del lote.
function viewImportedOriginal(a){const ref=a?.source?.sourceFileRef;if(!ref)return alert('Este análisis no tiene el Excel original respaldado en el servidor (se importó antes del respaldo automático).');
 return openWorkbookViewer({title:`Excel original · ${a.source.archivo||'RG-CL-001'}`,subtitle:[a.lote&&`Lote ${a.lote}`,a.fecha&&dmyDate(a.fecha),a.source.hoja&&`hoja «${a.source.hoja}»`].filter(Boolean).join(' · '),startSheet:a.source.hoja,
  note:'Archivo original tal como se importó (todas sus pestañas). Vista de solo lectura; el archivo no se modifica.',
  load:async()=>new Uint8Array(await (await downloadNeonFile(ref)).arrayBuffer()),onDownload:async()=>{try{downloadBlob(await downloadNeonFile(ref),a.source.archivo||'RG-CL-001.xlsx')}catch(e){alert('No se pudo descargar: '+e.message)}}})}
function importedFor(r){const lot=String(r?.rg001_recepcion||r?.lote||'');return lot?receptionAnalysesCache.filter(a=>String(a.lote)===lot&&a.source?.sourceFileRef):[]}

// ===== Libro de recepciones: «Ver Excel» abre el libro completo, una pestaña por recepción (como la planilla 01) =====
const originalFileCache=new Map();
async function originalBytes(ref){if(!originalFileCache.has(ref))originalFileCache.set(ref,downloadNeonFile(ref).then(b=>b.arrayBuffer()).then(a=>new Uint8Array(a)).catch(e=>{originalFileCache.delete(ref);throw e}));return originalFileCache.get(ref)}
async function ensureAnalysesLoaded(){if(receptionAnalysesCache.length||!currentUser||!db)return;try{const snap=await getDocs(collection(db,'receptionAnalyses'));receptionAnalysesCache=snap.docs.map(x=>x.data())}catch(e){console.warn('Análisis importados',e)}}
// 16-11-2026: las pestañas del libro se arman en una función propia; las usan el visor y el «Correo del día».
async function receptionBookTabs(kind){
 const code=kind==='rg-cl-063'?'RG-CL-063':'RG-CL-001';
 if(kind==='rg-cl-001')await ensureAnalysesLoaded();
 const lotOf=r=>String(kind==='rg-cl-001'?(r.rg001_recepcion||r.lote||''):(r.lote||''));
 const app=records.filter(r=>r.kind===kind&&r.eliminado!==true&&r.estado!=='Anulado').map(r=>({r,iso:recordDateIso(r),lot:lotOf(r)}));
 const appLots=new Set(app.map(x=>x.lot+'|'+x.iso));
 const imported=kind==='rg-cl-001'?receptionAnalysesCache.filter(a=>a?.source?.sourceFileRef&&a.source.hoja&&!appLots.has(String(a.lote)+'|'+a.fecha)):[];
 const tabs=[...app.map(({r,iso,lot})=>({sort:iso,id:r.id,name:lot?`LOTE ${lot}`:`Sin lote · ${dmyDate(iso)}`,info:[`Ingresada en la app`,dmyDate(iso),recordParty(r),r.variedad,r.estado,kind==='rg-cl-001'&&!(calculateRg001(r).kernelWeight>0)?'⚠ Registro incompleto: faltan los resultados del análisis (pesos de pepa)':''].filter(Boolean).join(' · '),
   book:{name:lot?`LOTE ${lot}`:`Sin lote ${iso||''}`.trim(),load:async()=>({bytes:(await buildReceptionExcel(r)).bytes})},
   load:async()=>({bytes:(await buildReceptionExcel(r)).bytes,sheet:null}),download:()=>downloadReceptionExcel(r).catch(e=>alert('No se pudo descargar: '+e.message)),lot,iso})),
  ...imported.map(a=>({sort:a.fecha||'',id:null,name:a.source.hoja,info:[`Importada de «${a.source.archivo||'Excel'}»`,dmyDate(a.fecha||''),a.productor,a.variedad].filter(Boolean).join(' · '),
   book:{name:a.source.hoja,sheet:a.source.hoja,key:'orig:'+(typeof a.source.sourceFileRef==='string'?a.source.sourceFileRef:JSON.stringify(a.source.sourceFileRef)),load:async()=>({bytes:await originalBytes(a.source.sourceFileRef),sheet:a.source.hoja})},
   load:async()=>({bytes:await originalBytes(a.source.sourceFileRef),sheet:a.source.hoja}),download:async()=>{try{downloadBlob(new Blob([await originalBytes(a.source.sourceFileRef)],{type:XLSX_MIME}),a.source.archivo||`${code}.xlsx`)}catch(e){alert('No se pudo descargar: '+e.message)}},lot:String(a.lote||''),iso:a.fecha||''}))]
  .sort((x,y)=>String(x.sort).localeCompare(String(y.sort)));
 return tabs;
}
async function downloadReceptionBook(kind,{onlyDate='',lots=null}={}){
 const code=kind==='rg-cl-063'?'RG-CL-063':'RG-CL-001';
 let tabs=await receptionBookTabs(kind);
 if(onlyDate)tabs=tabs.filter(t=>t.iso===onlyDate&&(!lots||lots.includes(String(t.lot))));
 if(!tabs.length)throw new Error(onlyDate?'No hay pestañas de esos lotes en el libro.':'El libro está vacío.');
 const {buildBook}=await import('./workbook-merge.js?v=20261110-1');const res=await buildBook(window.JSZip,tabs.map(t=>t.book));
 const name=onlyDate?`${code} RECEPCION ${kind==='rg-cl-063'?'ALMENDRAS':'NCC SECA'} ${dmyDate(onlyDate)}.xlsx`:`${code}_Libro_completo_${new Date().toISOString().slice(0,10)}.xlsx`;
 downloadBlob(new Blob([res.bytes],{type:XLSX_MIME}),name);return res;
}
async function openReceptionBook(kind,startRecordId=null,startLot=null){
 const code=kind==='rg-cl-063'?'RG-CL-063':'RG-CL-001';
 const tabs=await receptionBookTabs(kind);
 const byLot=startLot?tabs.findIndex(t=>t.name===startLot.hoja||t.name===`LOTE ${startLot.lote}`||(t.info||'').includes(startLot.lote)):-1;
 const start=startRecordId?Math.max(0,tabs.findIndex(t=>t.id===startRecordId)):byLot>=0?byLot:tabs.length-1;
 return openBookViewer({title:`Libro ${code} · ${kind==='rg-cl-063'?'Almendra sin cáscara':'Nuez con cáscara seca'}`,subtitle:`${tabs.length} recepción(es), ordenadas por fecha`,tabs,start,
  note:'Este es el libro oficial: cada recepción ingresada en la app aparece aquí como una pestaña nueva, con la planilla oficial. «Descargar libro completo» entrega un solo Excel con todas las pestañas, en orden de fecha.',
  onDownloadBook:async progress=>{const {buildBook}=await import('./workbook-merge.js?v=20261110-1');const res=await buildBook(window.JSZip,tabs.map(t=>t.book),{onProgress:progress});
   downloadBlob(new Blob([res.bytes],{type:XLSX_MIME}),`${code}_Libro_completo_${new Date().toISOString().slice(0,10)}.xlsx`);return res}});
}
$('#rgBookBtn')?.addEventListener('click',()=>void openReceptionBook('rg-cl-001'));
// 16-11-2026 · Correo del día (RECEPCION NCC / RECEPCION DE ALMENDRAS)
// Solo para la jefa de Calidad (cparraguez): el botón no aparece a otros usuarios y no se abre aunque se fuerce.
const DAILY_MAIL_USERS=['cparraguez@acc-globalfood.com'];
function canDailyMail(u=currentUser){return DAILY_MAIL_USERS.includes(String(u?.email||'').toLowerCase())}
function syncDailyMailAccess(u){document.querySelectorAll('[data-daily-mail]').forEach(b=>{b.hidden=!canDailyMail(u)})}
syncDailyMailAccess(null);
$$('[data-daily-mail]').forEach(b=>b.addEventListener('click',()=>{if(!canDailyMail())return;const kind=b.dataset.dailyMail;openDailyMail({kind,rows:kind==='rg-cl-063'?rg063Rows:rg001Rows,downloadBook:opts=>downloadReceptionBook(kind,opts)})}));

// ===== 09-11-2026 · Asistente con DeepSeek vía servidor (la clave nunca llega al navegador) =====
async function askDeepSeek(question,history){
 const base=window.ACSA_API_BASE_URL;if(!base)throw Object.assign(new Error('Servicio no configurado.'),{code:'ai_no_backend'});
 const token=await currentUser.getIdToken();
 const r=await fetch(new URL('/api/ai/ask',base),{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({question,history:history.map(h=>({role:h.role==='model'?'assistant':h.role,text:h.text}))})});
 let data=null;try{data=await r.json()}catch{}
 if(!r.ok)throw Object.assign(new Error(data?.error||`Error ${r.status} del servidor`),{code:data?.code||'ai_http_'+r.status,friendly:data?.error||`El servidor respondió con error ${r.status}.`});
 return {text:data.answer,model:data.model};
}

// ===== 09-11-2026 · Dashboard RG-CL-063 (almendra) =====
initAlmondDashboard({records:()=>records,save:data=>saveRecord('recepcion',data),logError:e=>logAppError({modulo:'Importación RG-CL-063',...e}),
 // 16-11-2026: espera la respuesta del servidor y dice qué quedó guardado de verdad (antes «guardado» podía ser solo en este equipo).
 confirm:async ids=>{try{await Promise.race([flushPending(),new Promise(r=>setTimeout(r,20000))])}catch{}return ids.map(id=>{const rej=currentUser&&rejectedJobs.get(`${currentUser.uid}/qualityRecords/${id}`);const r=records.find(x=>String(x.id)===String(id));return {id,estado:rej?'rechazado':r&&!r._pending?'confirmado':'pendiente',motivo:rej?.message||''}})},openRecord:id=>void viewOperationalRecord(id),openBook:()=>void openReceptionBook('rg-cl-063')});
$$('[data-rg-dash]').forEach(b=>b.addEventListener('click',()=>openReceptionDashboard(b.dataset.rgDash)));
$$('[data-rg-back]').forEach(b=>b.addEventListener('click',()=>$('#rgAnalyticsBack')?.click()));
// Rayadas = leve + grave cuando se informan por separado (el total no las cuenta dos veces).
(()=>{const f=$('#rg063Form');if(!f)return;const sync=()=>{const l=f.elements.rayadaLeve?.value,g=f.elements.rayadaGrave?.value;const split=String(l||'').trim()!==''||String(g||'').trim()!=='';const r=f.elements.rayadas;if(!r)return;r.readOnly=split;r.title=split?'Calculado: rayada leve + rayada grave':'';if(split)r.value=String(Math.round(((Number(String(l||0).replace(',','.'))||0)+(Number(String(g||0).replace(',','.'))||0))*100)/100);const out=f.querySelector('[data-rg063-total]');if(out)out.textContent=`${calculateRg063Total(Object.fromEntries(new FormData(f))).toFixed(1).replace('.',',')}%`};f.addEventListener('input',e=>{if(['rayadaLeve','rayadaGrave'].includes(e.target.name))sync();if(RG063_INSECTO.some(([k])=>k===e.target.name)||/^unidades(?:100g|Onza)_/.test(e.target.name))syncMore()});
 // Daño de insecto = tela + chícharo + orificio; unid/100 g = promedio de las lecturas.
 const syncMore=()=>{const d=Object.fromEntries(new FormData(f));const ins=f.elements.danoInsecto,split=RG063_INSECTO.some(([k])=>String(d[k]||'').trim()!=='');if(ins){ins.readOnly=split;ins.title=split?'Calculado: tela + chícharo + orificio':'';if(split)ins.value=String(rg063Insecto(d))}
  for(const [base,fn] of [['unidades100g',rg063Unidades100],['unidadesOnza',rg063UnidadesOnza]]){const u=f.elements[base],lect=[1,2,3,4,5].some(i=>String(d[base+'_'+i]||'').trim()!=='');if(u){u.readOnly=lect;u.title=lect?'Promedio de las lecturas':'';if(lect){const v=fn(d);u.value=v===null?'':String(v)}}}
  const out=f.querySelector('[data-rg063-total]');if(out)out.textContent=`${calculateRg063Total(Object.fromEntries(new FormData(f))).toFixed(1).replace('.',',')}%`};
 f.addEventListener('change',()=>{syncMore()});
 // Informe como imagen (para WhatsApp): datos del formulario + fotos adjuntas.
 const actions=f.querySelector('.rg063-export')?.parentElement;if(actions&&!f.querySelector('.rg063-image')){const b=document.createElement('button');b.type='button';b.className='primary rg063-image';b.textContent='Descargar informe (imagen)';actions.prepend(b);
  b.onclick=async()=>{if(b.disabled)return;b.disabled=true;const old=b.textContent;b.textContent='Generando imagen…';try{const d=Object.fromEntries(new FormData(f));const files=[...(f.elements.fotos?.files||[])];let blobs=files.filter(x=>x.type.startsWith('image/'));
   if(!blobs.length&&d.id){const rec=records.find(r=>r.id===d.id);for(const meta of (rec?.evidencias||[]).filter(e=>String(e.type||'').startsWith('image/')).slice(0,6)){try{const local=await rgPhotoGet(meta.localPhotoId);const bl=local?.blob||await remoteBlobFromMeta(meta);if(bl)blobs.push(bl)}catch{}}}
   await rg063ImageReport({...d,danoInsecto:rg063Insecto(d),unidades100g:rg063Unidades100(d),unidadesOnza:rg063UnidadesOnza(d),lect100:rg063Lecturas100(d),lectOnza:rg063LecturasOnza(d),rayadas:rg063Rayadas(d),totalDefectos:calculateRg063Total(d)},blobs.slice(0,6))}catch(err){console.error(err);alert('No se pudo generar la imagen: '+(err?.message||err))}finally{b.disabled=false;b.textContent=old}}}
})();

// ===== 09-11-2026 · Bandeja de revisión y firma (Jefatura de Calidad) =====
const RV_LABEL={liberar:'Liberar',liberarObs:'Liberar con observación',retener:'Retener',rechazar:'Rechazar',observar:'Observar'};
function reviewRow(x,{signed=false}={}){const r=x.record||x,alerts=x.alerts||[];const red=alerts.some(a=>a.nivel==='rojo');
 const ev=enrichWithRemote(r.evidencias,evidenceFor('qualityRecords',r.id)).length;
 return `<article class="rv-card${red?' red':alerts.length?' amber':''}" data-rv="${esc(r.id)}"><div class="rv-main"><div class="rv-title"><b>${esc(recordTitle(r))}</b>${recordLot(r)?`<span>Lote ${esc(recordLot(r))}</span>`:''}<span class="rec-status">${esc(r.decisionLote?`Decisión: ${r.decisionLote}`:r.estado||'')}</span></div>
  <p class="rv-meta">${esc([recordKindLabel(r),dmyDate(recordDateIso(r)),recordParty(r),`${ev} evidencia(s)`,r.createdBy&&`creado por ${r.createdBy}`].filter(Boolean).join(' · '))}</p>
  ${alerts.length?`<ul class="rv-alerts">${alerts.map(a=>`<li class="${a.nivel}" title="${esc(a.regla)}">${esc(a.texto)}</li>`).join('')}</ul>`:'<p class="rv-ok">Sin alertas automáticas</p>'}
  ${signed&&r.firma?`<p class="rv-sign">Firmado por <b>${esc(r.firma.nombre||r.firma.por)}</b> el ${esc(String(r.firma.fecha).slice(0,16).replace('T',' '))} · ${esc(RV_LABEL[r.firma.decision]||r.firma.decision)} → ${esc(r.firma.estadoNuevo)}${r.firma.motivo?` · «${esc(r.firma.motivo)}»`:''}</p>`:''}
  ${x.propio?'<p class="rv-warn">Usted creó este registro: idealmente debe verificarlo otra persona.</p>':''}</div>
  <div class="rv-actions"><button type="button" class="secondary" data-rv-view="${esc(r.id)}">Ver</button>${!signed&&canCurrentUserWrite()?`<button type="button" class="primary" data-rv-sign="${esc(r.id)}">Decidir y firmar</button>`:''}${alerts.some(a=>/laboratorio/.test(a.texto))&&canCurrentUserWrite()?`<button type="button" class="secondary" data-rv-lab="${esc(r.id)}">Muestra enviada</button>`:''}</div></article>`}
function renderReviewInbox(){
 const host=$('#reviewList');if(!host)return;
 const inbox=buildInbox(records,{today:today(),me:currentUser?.email||''});
 const badge=$('#reviewBadge');if(badge){const n=inbox.porFirmar.length;badge.hidden=!n;badge.textContent=n>99?'99+':String(n)}
 $('#rvCount1').textContent=inbox.porFirmar.length;$('#rvCount2').textContent=inbox.alertas.length;$('#rvCount3').textContent=inbox.firmados.length;
 $('#reviewSummary').textContent=`${inbox.porFirmar.length} por firmar · ${inbox.rojos} con alerta roja · reglas: vida útil mínima ${REVIEW_POLICY.vidaMinimaRecepcion} % al recibir y laboratorio a ${REVIEW_POLICY.diasLaboratorio} días del vencimiento.`;
 $$('[data-rv-tab]').forEach(b=>b.classList.toggle('active',b.dataset.rvTab===reviewTab));
 const list=reviewTab==='firmados'?inbox.firmados.map(r=>({record:r,alerts:[]})):inbox[reviewTab];
 host.innerHTML=list.length?list.map(x=>reviewRow(x,{signed:reviewTab==='firmados'})).join(''):`<div class="qhd-empty"><b>${reviewTab==='porFirmar'?'Nada pendiente de firma':reviewTab==='alertas'?'Sin alertas activas':'Sin firmas en los últimos 7 días'}</b><p>${reviewTab==='porFirmar'?'Todos los registros abiertos están revisados.':'Se actualiza solo al llegar nuevos registros.'}</p></div>`;
 host.querySelectorAll('[data-rv-view]').forEach(b=>b.onclick=()=>void viewOperationalRecord(b.dataset.rvView));
 host.querySelectorAll('[data-rv-sign]').forEach(b=>b.onclick=()=>openSignDialog(b.dataset.rvSign));
 host.querySelectorAll('[data-rv-lab]').forEach(b=>b.onclick=()=>void markLabSample(b.dataset.rvLab));
}
function openSignDialog(id){
 const r=records.find(x=>x.id===id);if(!r)return;const opts=allowedDecisions(r);
 if(!opts.length)return alert('Este registro no admite una decisión desde su estado actual.');
 const d=document.createElement('dialog');d.className='qhv-dialog rv-dialog';
 d.innerHTML=`<form method="dialog" class="rv-form"><header class="qhv-head"><div><b>Decidir y firmar</b><small>${esc(recordTitle(r))}${recordLot(r)?' · Lote '+esc(recordLot(r)):''} · estado actual: ${esc(r.estado)}</small></div></header>
  <div class="qhv-body"><fieldset class="rv-options"><legend>Decisión</legend>${opts.map((o,i)=>`<label class="rv-opt ${o.key}"><input type="radio" name="decision" value="${o.key}" ${i===0?'checked':''}><b>${esc(RV_LABEL[o.key]||o.key)}</b><small>queda «${esc(o.to)}»</small></label>`).join('')}</fieldset>
  <label class="rv-reason">Motivo <small>(obligatorio para retener, rechazar u observar)</small><textarea name="motivo" rows="3" maxlength="1000" placeholder="Ej.: humedad 6,2 % sobre la tolerancia; se reseca y se vuelve a medir"></textarea></label>
  <p class="muted">Al firmar quedan registrados su usuario, la fecha y la hora, el estado anterior y el nuevo. El cambio queda en el historial del registro.</p><p class="rv-error" role="alert"></p></div>
  <footer class="rv-foot"><button type="button" class="secondary" value="cancel" data-qhv-close>Cancelar</button><button type="submit" class="primary" value="ok">Firmar decisión</button></footer></form>`;
 document.body.appendChild(d);d.showModal();const close=()=>{try{d.close()}catch{}d.remove()};d.querySelector('[data-qhv-close]').onclick=close;
 d.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=e.target,err=d.querySelector('.rv-error');err.textContent='';
  try{const next=signDecision(r,{key:f.decision.value,motivo:f.motivo.value,user:currentUser.email,name:currentUser.displayName||currentUser.email});
   f.querySelector('[type=submit]').disabled=true;await saveRecord(r.type,next,null,{auditReason:`Decisión: ${RV_LABEL[f.decision.value]||f.decision.value}${f.motivo.value.trim()?' — '+f.motivo.value.trim():''}`});close();renderAll()}
  catch(ex){err.textContent=ex.message;f.querySelector('[type=submit]').disabled=false}};
}
async function markLabSample(id){const r=records.find(x=>x.id===id);if(!r)return;const lab=prompt('Laboratorio al que se envió la muestra (por ejemplo ALS, Analab):','');if(lab===null)return;
 try{await saveRecord(r.type,{...r,muestraLaboratorio:{fecha:new Date().toISOString(),laboratorio:String(lab).trim().slice(0,120),por:currentUser.email}});renderAll()}catch(e){alert('No se pudo registrar: '+e.message)}}
$$('[data-rv-tab]').forEach(b=>b.addEventListener('click',()=>{reviewTab=b.dataset.rvTab;renderReviewInbox()}));

// 10-11-2026 · Original del correo guardado en Neon (sin Drive): se abre desde la app con el mismo control de acceso.
async function openMailOriginal(el){
 const ref=el.dataset.mailOriginal,win=window.open('','_blank');
 try{const blob=await downloadNeonFile(ref);const typed=/\.pdf$/i.test(el.dataset.name||'')?new Blob([blob],{type:'application/pdf'}):blob;const url=URL.createObjectURL(typed);
  if(win){win.location.href=url}else{const a=document.createElement('a');a.href=url;a.download=el.dataset.name||'original';a.click()}setTimeout(()=>URL.revokeObjectURL(url),120000)}
 catch(e){win?.close();alert('No se pudo abrir el original: '+e.message)}
}
document.addEventListener('click',e=>{const el=e.target.closest?.('[data-mail-original]');if(!el)return;e.preventDefault();e.stopPropagation();void openMailOriginal(el)},true);
document.addEventListener('keydown',e=>{if(e.key!=='Enter')return;const el=e.target.closest?.('[data-mail-original]');if(!el)return;e.preventDefault();e.stopPropagation();void openMailOriginal(el)},true);

// ===== 10-11-2026 · Conexión directa con Outlook / Microsoft 365 (solo lectura; el servidor guarda los originales en Neon) =====
function classifyMailText(text){const c=String(text||'').toLowerCase();if(!c)return '';const inv=/factura\s+electr[oó]nica|\bfactura\b|\binvoice\b/.test(c),ov=/pedido\s+de\s+ventas|orden\s+de\s+venta|nota\s+de\s+venta|\bsales\s+order\b/.test(c);return inv&&!ov?'factura':ov&&!inv?'ov':''}
async function textFromStoredOriginal(ref,name){const blob=await downloadNeonFile(ref);const bytes=new Uint8Array(await blob.arrayBuffer());
 if(/\.pdf$/i.test(name||''))return extractPdfText(bytes);
 if(/\.xlsx?$/i.test(name||'')&&window.XLSX){const wb=window.XLSX.read(bytes,{type:'array'});return wb.SheetNames.map(n=>window.XLSX.utils.sheet_to_csv(wb.Sheets[n])).join('\n')}
 return ''}
async function outlookApi(path,method='GET'){const base=window.ACSA_API_BASE_URL;if(!base||!currentUser)throw new Error('Sin sesión');const token=await currentUser.getIdToken();
 const r=await fetch(new URL('/api/outlook/'+path,base),{method,headers:{authorization:'Bearer '+token}});let data=null;try{data=await r.json()}catch{}
 if(!r.ok)throw Object.assign(new Error(data?.error||'Error '+r.status),{code:data?.code});return data}
let outlookState=null,outlookLastAuto=0;
async function refreshOutlookCard(){const card=$('#outlookCard');if(!card)return null;
 if(!canCurrentUserWrite()){card.hidden=true;return null}card.hidden=false;
 const info=$('#outlookConnState'),connect=$('#outlookConnect'),sync=$('#outlookSync');
 try{outlookState=await outlookApi('status')}catch(e){info.textContent='No se pudo consultar la conexión con Outlook: '+e.message;info.dataset.level='bad';return null}
 if(!outlookState.configured){info.textContent='Pendiente: falta registrar la aplicación en Microsoft 365 (una sola vez). Mientras tanto, la OV y la factura se ingresan manualmente.';info.dataset.level='warn';connect.hidden=true;sync.hidden=true}
 else if(!outlookState.connected){info.textContent='Outlook aún no está conectado. Conecte el buzón de Calidad una vez (permiso de solo lectura).';info.dataset.level='warn';connect.hidden=false;sync.hidden=true}
 else{info.textContent=`Conectado a ${outlookState.account} · solo lectura · remitentes autorizados: ${outlookState.senders.length}`;info.dataset.level='ok';connect.hidden=false;connect.textContent='Reconectar';sync.hidden=false}
 return outlookState}
async function outlookAutoSync(interactive){
 if(!currentUser||!canCurrentUserWrite())return;
 const st=outlookState||await refreshOutlookCard();if(!st?.connected)return;
 if(!interactive&&Date.now()-outlookLastAuto<3*60*1000)return;outlookLastAuto=Date.now();
 try{const r=await outlookApi('sync','POST');if(interactive)setMailStatus(`Outlook revisado: ${r.guardados} documento(s) nuevo(s).`,'ok')}
 catch(e){console.warn('Outlook',e);if(interactive||e.code==='outlook_reconnect')setMailStatus('Outlook: '+e.message,'bad')}}
$('#outlookConnect')?.addEventListener('click',async e=>{const b=e.currentTarget;b.disabled=true;try{const {url}=await outlookApi('connect','POST');location.href=url}catch(err){alert('No se pudo iniciar la conexión con Outlook: '+err.message);b.disabled=false}});
$('#outlookSync')?.addEventListener('click',async e=>{const b=e.currentTarget;b.disabled=true;const t=b.textContent;b.textContent='Revisando…';try{await refreshCorporateMail(true)}finally{b.disabled=false;b.textContent=t}});
{const q=new URLSearchParams(location.search).get('outlook');if(q){const msg={conectado:'Outlook quedó conectado. Las OV y facturas de los remitentes autorizados llegarán solas a Despachos.',cancelado:'Se canceló la conexión con Outlook.',vencido:'El enlace de conexión venció. Vuelva a apretar «Conectar Outlook».',sin_permiso:'Microsoft no entregó el permiso de acceso continuo. Vuelva a conectar y acepte los permisos.',no_configurado:'La conexión con Outlook aún no está configurada en el servidor.',error:'No se pudo completar la conexión con Outlook. Intente nuevamente.'}[q];
 history.replaceState(null,'',location.pathname+location.hash);if(msg)setTimeout(()=>alert(msg),800)}}

// ===== 10-11-2026 · Reclamos a proveedores (RG-CL-114 · PPT mensual · RG-PL-140) =====
async function blobToDataUrl(blob){return new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>ko(r.error);r.readAsDataURL(blob)})}
initReclamos({
 records:()=>records,canWrite:()=>canCurrentUserWrite(),newId:()=>uid(),
 userName:()=>String(currentUser?.displayName||currentUser?.email||'').trim(),
 save:data=>saveRecord('reclamo',data,null,{askReason:true,evidencias:Array.isArray(data.evidencias)?data.evidencias:[]}),
 attachPhotos:async(files,id)=>{const out=[];for(const file of files){const prepared=await prepareRgPhoto(file),localPhotoId=await rgPhotoPut(prepared,id,'Foto reclamo','reclamo');out.push({name:prepared.name||file.name,type:prepared.type||file.type,size:prepared.size||file.size,localPhotoId,storagePath:`reclamos/${id}/${clean(prepared.name||file.name)}`,localOnly:true,uploadPending:true,driveFileId:'',driveUrl:'',label:'Foto reclamo'})}return out},
 photosFor:async r=>{const out=[];for(const e of (r.evidencias||[]).slice(0,6)){try{const blob=(await rgPhotoGet(e.localPhotoId))?.blob||await remoteBlobFromMeta(e);if(blob)out.push({data:await blobToDataUrl(blob),format:/png/i.test(blob.type)?'PNG':'JPEG'})}catch(err){console.warn('Foto reclamo',err)}}return out},
 logo:async()=>{try{return await blobToDataUrl(await (await fetch('./assets/globalfood-logo.png')).blob())}catch{return null}}
});
