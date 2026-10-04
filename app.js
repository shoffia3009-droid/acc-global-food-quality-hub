import {chileToday, lifeStatus} from './life-engine.js';
import {mountPools} from './piscinas.js?v=20261004-home-piscinas-4';
import {resolveAqlInspection, decideAqlInspection} from './aql-engine.js';
import {enqueue, pending, acknowledge} from './sync-store.js';
import {buildExpertAnswer} from './ai-expert.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, signOut, GoogleAuthProvider, signInWithPopup, reauthenticateWithPopup } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js';
import { getFirestore, collection, doc, setDoc, getDoc, getDocs, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';

const cfg = window.ACSA_FIREBASE_CONFIG || {};
const NCH = window.NCH44_DATA || null;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
// Datos locales separados por usuario: el siguiente usuario del mismo equipo no ve los datos del anterior.
const USER_KEYS=new Set(['acsa_records','acsa_requirements','acsa_ov_cache','acsa_life_reports','acsa_life_levantamientos','acsa_generated_docs','acsa_aql_inspections','draft_recepcion','draft_despacho','acsa_drive_folders']);
let storageOwner=null;
const storageKey=k=>USER_KEYS.has(k)?(storageOwner?`${k}::${storageOwner}`:null):k;
const local={get(k,d=[]){const key=storageKey(k);if(!key)return d;try{return JSON.parse(localStorage.getItem(key))??d}catch{return d}},set(k,v){const key=storageKey(k);if(!key)return;localStorage.setItem(key,JSON.stringify(v))},remove(k){const key=storageKey(k);if(key)localStorage.removeItem(key)}};
const esc=(s='')=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const today=chileToday;
const clean=(s='archivo')=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9._-]+/g,'_').slice(0,100);
const uid=()=>`${Date.now()}_${Math.random().toString(36).slice(2,8)}`;

let auth,db,currentUser=null,currentRole='',cloudReady=false,gmailToken=sessionStorage.getItem('acsa_gmail_token')||'',driveToken=sessionStorage.getItem('acsa_drive_token')||'';
const DRIVE_ROOT_FOLDER_ID=String(window.ACSA_DRIVE_ROOT_FOLDER_ID||'').trim();
let qualityEvidence=[], qualityAudit=[];
let records=local.get('acsa_records',[]), requirements=local.get('acsa_requirements',[]), ovCache=local.get('acsa_ov_cache',[]), lifeReports=local.get('acsa_life_reports',[]), lifeLevantamientos=local.get('acsa_life_levantamientos',[]), generatedDocs=local.get('acsa_generated_docs',[]), aqlInspections=local.get('acsa_aql_inspections',[]);
let lastAql=null, pendingLifeAlert=null, lifeException=null;
try{const app=initializeApp(cfg);auth=getAuth(app);db=getFirestore(app);cloudReady=true}catch(e){console.error('Firebase init',e)}

// Evidencias sin Firebase Storage de pago. Los blobs se conservan primero en IndexedDB.
// Cuando el usuario conecta Google Drive, se respaldan allí; Firestore guarda solo metadatos.
// La falta de Drive nunca debe impedir guardar el registro operativo.
const cloud={
 async upload(path,blob){
  if(!currentUser)throw new Error('Debe iniciar sesión antes de respaldar archivos.');
  requireWriteAccess();
  if(!driveToken)throw new Error('Google Drive no está conectado; la evidencia permanece segura en este equipo.');
  const filename=String(path||'archivo').split('/').pop()||'archivo';
  const drive=await uploadBlobToDrive(blob,filename,path);
  if(!drive?.id)throw new Error('Drive no confirmó el respaldo del archivo.');
  return `drive:${drive.id}`;
 },
 async blob(path){
  if(!driveToken)throw new Error('Google Drive no está conectado.');
  const id=String(path||'').startsWith('drive:')?String(path).slice(6):'';
  if(!id)throw new Error('La evidencia no tiene identificador Drive.');
  return driveBlob(id);
 },
 async exists(path){
  const id=String(path||'').startsWith('drive:')?String(path).slice(6):'';
  if(!id||!driveToken)return false;
  try{await driveRequest(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?fields=id`);return true}catch{return false}
 }
};

const pools=mountPools($('#piscinas'),{
 user:()=>currentUser,
 receptions:()=>records,
 push:(id,data)=>{requireWriteAccess();return setDoc(doc(db,'piscinasEventos',id),{...data,createdAtServer:serverTimestamp()})},
 pull:async()=>{const result=await getDocs(collection(db,'piscinasEventos'));return result.docs.map(d=>({...d.data(),id:d.id}))},
 changed:()=>{if(currentUser)pendingStatus()},
 upload:(path,blob)=>cloud.upload(path,blob),
 download:(path)=>cloud.blob(path),
 evidence:async(eventId,file)=>{const meta={name:file.name,type:file.type,size:file.blob?.size||0,storagePath:`piscinas/${eventId}/${file.id}_${clean(file.name)}`,localPhotoId:file.id};const next=await uploadLocalMedia({...meta,_blob:file.blob});if(next.driveFileId)await saveEvidenceLink('piscinasEventos',eventId,next,{label:'Evidencia Piscinas'});return next},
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

function loadUserData(owner){
 if(storageOwner===owner)return;
 const changed=storageOwner!==null;storageOwner=owner;
 const legacy={};
 // Datos de la versión anterior (sin separación): los adopta el primer usuario que ingresa.
 for(const k of USER_KEYS){const raw=localStorage.getItem(k);if(raw===null)continue;try{if(localStorage.getItem(`${k}::${owner}`)===null)localStorage.setItem(`${k}::${owner}`,raw);localStorage.removeItem(k)}catch(error){console.warn('Migración local pendiente',k,error);try{legacy[k]=JSON.parse(raw)}catch{}}}
 const get=(k,d)=>legacy[k]??local.get(k,d);
 records=get('acsa_records',[]);requirements=get('acsa_requirements',[]);ovCache=get('acsa_ov_cache',[]);lifeReports=get('acsa_life_reports',[]);lifeLevantamientos=get('acsa_life_levantamientos',[]);generatedDocs=get('acsa_generated_docs',[]);aqlInspections=get('acsa_aql_inspections',[]);
 if(changed)resetWorkspace();
}
function resetWorkspace(){
 draftTimers.forEach(t=>clearTimeout(t));draftTimers.clear();
 lifeException=null;pendingLifeAlert=null;lastAql=null;
 $('#recepcionForm')?.reset();$('#despachoForm')?.reset();
 if($('#items')){$('#items').innerHTML='';addItem()}
 if($('#weightRows')){$('#weightRows').innerHTML='';updateWeightControl()}
 if($('#aqlResult'))$('#aqlResult').textContent='';
 $$('dialog[open]').forEach(d=>d.close());
 setReceptionKind('materiales');setDispatchKind('nacional');setDefaultDates();
}
async function showApp(u){currentUser=u;$('#pendingView').classList.add('hidden');loadUserData(u.uid);await pools.refresh();void pools.sync();await recoverPending();$('#loginView').classList.add('hidden');$('#appView').classList.remove('hidden');$('#userEmail').textContent=u?.email||'';ensureDriveButton();updateDriveButton();setFirebaseState('● Sincronizando','warn');await syncCloud();void syncPendingMedia();await restoreDrafts();renderAll()}
function showLogin(message=''){$('#pendingView').classList.add('hidden');currentUser=null;currentRole='';storageOwner=null;records=[];requirements=[];ovCache=[];lifeReports=[];lifeLevantamientos=[];generatedDocs=[];aqlInspections=[];resetWorkspace();renderAll();void pools.refresh();$('#appView').classList.add('hidden');$('#loginView').classList.remove('hidden');if(message&&$('#loginMsg'))$('#loginMsg').textContent=message}
function showPending(u,message=''){currentUser=u;$('#loginView').classList.add('hidden');$('#appView').classList.add('hidden');$('#pendingView').classList.remove('hidden');$('#pendingEmail').textContent=u?.email||'';$('#pendingMsg').textContent=message}
function authCacheKey(u){return u?.uid?`acsa_authorized_${u.uid}`:''}
const AUTH_CACHE_TTL_MS=12*60*60*1000; // máximo un turno sin revalidar autorización
function readAuthCache(u){
 const key=authCacheKey(u);if(!key)return null;
 try{const data=JSON.parse(localStorage.getItem(key)||'null');if(!data?.allowed||!data?.validatedAt)return null;const now=Date.now(),validatedAt=Number(data.validatedAt),expiresAt=Number(data.expiresAt||validatedAt+AUTH_CACHE_TTL_MS);if(!Number.isFinite(validatedAt)||!Number.isFinite(expiresAt)||now<validatedAt-5*60*1000||now>expiresAt){localStorage.removeItem(key);return null}return data}catch{localStorage.removeItem(key);return null}
}
function writeAuthCache(u,data){const key=authCacheKey(u);if(!key)return;const now=Date.now(),role=String(data?.rol||'calidad').toLowerCase();localStorage.setItem(key,JSON.stringify({allowed:true,role,validatedAt:now,expiresAt:now+AUTH_CACHE_TTL_MS}))}
const WRITE_ROLES=new Set(['administrador','jefatura','calidad']);
const APPROVE_ROLES=new Set(['administrador','jefatura']);
function canCurrentUserWrite(){return WRITE_ROLES.has(String(currentRole||'').toLowerCase())}
function canCurrentUserAuthorize(){return APPROVE_ROLES.has(String(currentRole||'').toLowerCase())}
function requireWriteAccess(){if(!canCurrentUserWrite())throw new Error('Su perfil es de consulta y no permite modificar registros de Calidad.')}
function requireAuthorizationRole(){if(!canCurrentUserAuthorize())throw new Error('Esta acción requiere perfil Jefatura o Administrador.')}
async function isAuthorizedUser(u){
 if(!u?.email)return false;
 if(!db)throw new Error('Firebase no está disponible. Recarga la página e inténtalo de nuevo.');
 const cached=readAuthCache(u);
 if(!navigator.onLine){currentRole=cached?.role||'';return Boolean(cached)}
 try{
  const snap=await getDoc(doc(db,'usuariosAutorizados',u.email));
  const data=snap.exists()?snap.data():null;
  const allowed=data?.activo===true;
  if(allowed){currentRole=String(data?.rol||'calidad').toLowerCase();writeAuthCache(u,{...data,rol:currentRole})}else{currentRole='';localStorage.removeItem(authCacheKey(u))}
  return allowed;
 }catch(error){
  console.error('Validación de acceso',error);
  if(cached){currentRole=cached.role||'';return true}
  throw error;
 }
}

function authErrorMessage(error){
 const messages={
  'auth/invalid-credential':'El correo o la contraseña no son correctos.',
  'auth/invalid-login-credentials':'El correo o la contraseña no son correctos.',
  'auth/wrong-password':'El correo o la contraseña no son correctos.',
  'auth/user-not-found':'No existe una cuenta con ese correo. Crea una cuenta o revisa la dirección.',
  'auth/invalid-email':'El correo electrónico no tiene un formato válido.',
  'auth/user-disabled':'Esta cuenta está deshabilitada. Contacta a Calidad.',
  'auth/too-many-requests':'Hubo demasiados intentos. Espera unos minutos antes de volver a intentarlo.',
  'auth/network-request-failed':'No se pudo conectar con Firebase. Revisa tu conexión e inténtalo de nuevo.',
  'auth/operation-not-allowed':'Este método de acceso no está habilitado. Contacta al administrador del sistema.',
  'auth/unauthorized-domain':'Este dominio no está autorizado en Firebase Authentication. Contacta al administrador.',
  'auth/popup-blocked':'El navegador bloqueó la ventana de Google. Permite las ventanas emergentes para este sitio.',
  'auth/popup-closed-by-user':'Se cerró la ventana de Google antes de completar el acceso.',
  'permission-denied':'No se pudo consultar tu autorización. Contacta a Calidad o al administrador.',
  'unavailable':'Firebase no está disponible en este momento. Revisa tu conexión e inténtalo de nuevo.'
 };
 return messages[error?.code]||error?.message||error?.code||'Ocurrió un error inesperado.';
}

async function ensureAccessRequest(u){
 if(!db||!u?.uid||!u?.email)return;
 const ref=doc(db,'solicitudesAcceso',u.uid),snap=await getDoc(ref);
 if(!snap.exists())await setDoc(ref,{uid:u.uid,email:u.email.toLowerCase(),nombre:u.displayName||'',estado:'pendiente',createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
}

if(auth)onAuthStateChanged(auth,async u=>{
 if(!u)return showLogin();
 try{
  if(await isAuthorizedUser(u))return showApp(u);
  if(navigator.onLine){try{await ensureAccessRequest(u)}catch(error){console.warn('Solicitud de acceso',error)}}
  showPending(u,navigator.onLine?'Tu cuenta está activa y esperando aprobación de Calidad.':'Conéctate a Internet para revisar la aprobación.');
 }catch(error){
  console.error('Verificación de acceso',error);
  showPending(u,`No se pudo verificar tu autorización: ${authErrorMessage(error)} Revisa la conexión y vuelve a intentarlo.`);
 }
});else showLogin('Firebase no está disponible. Recarga la página e inténtalo de nuevo.');

$('#loginBtn')?.addEventListener('click',async e=>{
 e.preventDefault();e.stopPropagation();
 const msg=$('#loginMsg'),email=$('#email').value.trim(),password=$('#password').value;
 msg.textContent='';
 if(!email){msg.textContent='Ingresa tu correo electrónico.';return}
 if(!password){msg.textContent='Ingresa tu contraseña.';return}
 if(!auth){msg.textContent='Firebase no está disponible. Recarga la página e inténtalo de nuevo.';return}
 try{await signInWithEmailAndPassword(auth,email,password)}
 catch(error){console.error('Inicio de sesión',error);msg.textContent=`No fue posible ingresar: ${authErrorMessage(error)}`}
});

function toggleRegister(show){$('#registerBox')?.classList.toggle('hidden',!show);if(show){$('#registerEmail').value=$('#email')?.value.trim()||'';$('#registerMsg').textContent='';}}
$('#showRegisterBtn')?.addEventListener('click',()=>toggleRegister(true));
$('#cancelRegisterBtn')?.addEventListener('click',()=>toggleRegister(false));
$('#registerBtn')?.addEventListener('click',async()=>{
 const name=$('#registerName').value.trim(),email=$('#registerEmail').value.trim().toLowerCase(),password=$('#registerPassword').value,password2=$('#registerPassword2').value,msg=$('#registerMsg');
 msg.textContent='';
 if(!name)return msg.textContent='Ingrese nombre y apellido.';
 if(!email)return msg.textContent='Ingrese un correo electrónico.';
 if(password.length<6)return msg.textContent='La contraseña debe tener al menos 6 caracteres.';
 if(password!==password2)return msg.textContent='Las contraseñas no coinciden.';
 try{
   const cred=await createUserWithEmailAndPassword(auth,email,password);
   await updateProfile(cred.user,{displayName:name});
   try{await ensureAccessRequest({...cred.user,displayName:name})}
   catch(error){
    console.error('Solicitud de acceso',error);
    toggleRegister(false);
    showPending(cred.user,`La cuenta se creó, pero no se pudo enviar la solicitud de acceso: ${authErrorMessage(error)} Contacta a Calidad.`);
    return;
   }
   toggleRegister(false);
   showPending(cred.user,'Cuenta creada correctamente. Tu solicitud ya quedó enviada a Calidad.');
 }catch(e){
   const map={'auth/email-already-in-use':'Ese correo ya tiene una cuenta.','auth/invalid-email':'El correo no es válido.','auth/weak-password':'La contraseña es demasiado débil.','auth/operation-not-allowed':'El registro por correo y contraseña no está habilitado en Firebase Authentication.'};
   msg.textContent=map[e.code]||`No fue posible crear la cuenta: ${e.code||e.message}`;
 }
});
async function googlePopup(withGmail=false){const p=new GoogleAuthProvider();p.setCustomParameters({prompt:withGmail?'consent select_account':'select_account'});if(withGmail)p.addScope('https://www.googleapis.com/auth/gmail.readonly');const res=(withGmail&&currentUser)?await reauthenticateWithPopup(currentUser,p):await signInWithPopup(auth,p);const cred=GoogleAuthProvider.credentialFromResult(res);if(withGmail){if(!cred?.accessToken)throw new Error('Google no entregó el permiso de Gmail. Revise que Gmail esté habilitado para esta cuenta.');gmailToken=cred.accessToken;sessionStorage.setItem('acsa_gmail_token',gmailToken)}return res}

$('#pendingLogoutBtn')?.addEventListener('click',()=>signOut(auth));
$('#pendingRefreshBtn')?.addEventListener('click',async()=>{
 const u=auth?.currentUser;if(!u)return showLogin();
 const msg=$('#pendingMsg');msg.textContent='Revisando…';
 try{
  if(await isAuthorizedUser(u))return showApp(u);
  msg.textContent='Aún pendiente de aprobación.';
 }catch(error){
  console.error('Revisión de autorización',error);
  msg.textContent=`No se pudo verificar tu autorización: ${authErrorMessage(error)} Revisa la conexión y vuelve a intentarlo.`;
 }
});

$('#googleLoginBtn')?.addEventListener('click',async e=>{
 e.preventDefault();e.stopPropagation();const msg=$('#loginMsg');msg.textContent='';
 if(!auth){msg.textContent='Firebase no está disponible. Recarga la página e inténtalo de nuevo.';return}
 try{await signInWithPopup(auth,new GoogleAuthProvider())}
 catch(error){console.error('Inicio con Google',error);msg.textContent=`No fue posible ingresar con Google: ${authErrorMessage(error)}`}
});
$('#logoutBtn')?.addEventListener('click',()=>{gmailToken='';driveToken='';sessionStorage.removeItem('acsa_gmail_token');sessionStorage.removeItem('acsa_drive_token');return signOut(auth)});

const DRIVE_SCOPE='https://www.googleapis.com/auth/drive';
function ensureDriveButton(){const host=$('.header-right');if(!host||$('#driveBackupBtn'))return;const button=document.createElement('button');button.id='driveBackupBtn';button.type='button';button.className='status-pill warn';button.addEventListener('click',connectGoogleDrive);host.insertBefore(button,$('#userEmail'))}
function updateDriveButton(message=''){const button=$('#driveBackupBtn');if(!button)return;button.textContent=message||(driveToken?'● Drive conectado':'○ Conectar Drive');button.className=`status-pill ${driveToken?'':'warn'}`.trim();button.title=driveToken?'Respaldo en Google Drive activo':'Autorizar respaldo en Google Drive'}
async function connectGoogleDrive(){
  if(!currentUser)return alert('Primero debe iniciar sesión.');
  const isGoogle=currentUser.providerData?.some(p=>p.providerId==='google.com');
  if(!isGoogle)return alert('Para conectar Drive, cierre la sesión e ingrese con “Continuar con Google” usando la cuenta corporativa.');
  try{updateDriveButton('Conectando Drive…');const provider=new GoogleAuthProvider();provider.addScope(DRIVE_SCOPE);provider.setCustomParameters({prompt:'consent',login_hint:currentUser.email||''});const result=await reauthenticateWithPopup(currentUser,provider);const credential=GoogleAuthProvider.credentialFromResult(result);if(!credential?.accessToken)throw new Error('Google no entregó autorización para Drive.');driveToken=credential.accessToken;sessionStorage.setItem('acsa_drive_token',driveToken);if(!DRIVE_ROOT_FOLDER_ID)throw new Error('Falta configurar ACSA_DRIVE_ROOT_FOLDER_ID con la carpeta institucional de evidencias.');await driveRequest(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(DRIVE_ROOT_FOLDER_ID)}?fields=id,name,mimeType&supportsAllDrives=true`);updateDriveButton();alert('Google Drive institucional conectado. Los nuevos archivos se respaldarán automáticamente.')}catch(error){console.error(error);driveToken='';sessionStorage.removeItem('acsa_drive_token');updateDriveButton();alert(`No se pudo conectar Drive: ${error.code||error.message}`)}
}
async function driveRequest(url,options={}){if(!driveToken)throw new Error('Drive no está conectado.');const response=await fetch(url,{...options,headers:{Authorization:`Bearer ${driveToken}`,...(options.headers||{})}});if(response.status===401){driveToken='';sessionStorage.removeItem('acsa_drive_token');updateDriveButton();throw new Error('La autorización de Drive venció. Presione “Conectar Drive”.')}if(!response.ok)throw new Error(`Drive respondió ${response.status}: ${await response.text()}`);return response.status===204?null:response.json()}
async function driveBlob(fileId){if(!driveToken)throw new Error('Drive no está conectado.');const response=await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,{headers:{Authorization:`Bearer ${driveToken}`}});if(response.status===401){driveToken='';sessionStorage.removeItem('acsa_drive_token');updateDriveButton();throw new Error('La autorización de Drive venció. Presione “Conectar Drive”.')}if(!response.ok)throw new Error(`No se pudo descargar evidencia desde Drive (${response.status}).`);return response.blob()}
function driveQuote(value){return String(value||'').replace(/\\/g,'\\\\').replace(/'/g,"\\'")}
async function ensureDriveFolder(name,parentId='root'){const cache=local.get('acsa_drive_folders',{}),key=`${parentId}/${name}`;if(cache[key])return cache[key];const query=`name='${driveQuote(name)}' and mimeType='application/vnd.google-apps.folder' and '${driveQuote(parentId)}' in parents and trashed=false`;const found=await driveRequest(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name)&spaces=drive&supportsAllDrives=true&includeItemsFromAllDrives=true`);let id=found.files?.[0]?.id;if(!id){const created=await driveRequest('https://www.googleapis.com/drive/v3/files?fields=id,name&supportsAllDrives=true',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,mimeType:'application/vnd.google-apps.folder',parents:[parentId]})});id=created.id}cache[key]=id;local.set('acsa_drive_folders',cache);return id}
async function ensureDrivePath(parts=[]){if(!DRIVE_ROOT_FOLDER_ID)throw new Error('Repositorio institucional de evidencias no configurado.');let parent=DRIVE_ROOT_FOLDER_ID;for(const part of parts.filter(Boolean))parent=await ensureDriveFolder(part,parent);return parent}
function driveSectionFromPath(path=''){const value=String(path).toLowerCase();if(value.includes('vida-util')&&value.includes('materia'))return ['Vida Útil','Materia Prima'];if(value.includes('vida-util')&&value.includes('terminado'))return ['Vida Útil','Producto Terminado'];if(value.includes('vida-util')||value.includes('levantamiento'))return ['Vida Útil','Recepciones'];if(value.includes('despacho')||value.includes('nacionales')||value.includes('exportacion'))return ['Despachos'];if(value.includes('recepcion'))return ['Recepciones'];if(value.includes('aql'))return ['AQL'];if(value.includes('piscina'))return ['Piscinas'];return ['Documentos']}
function driveEvidenceKey(path=''){let h=2166136261;for(const ch of String(path)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return `acsa_${(h>>>0).toString(16)}`}
async function uploadBlobToDrive(blob,filename,path=''){if(!driveToken)return null;const parent=await ensureDrivePath(driveSectionFromPath(path)),key=driveEvidenceKey(path||filename);const q=`'${driveQuote(parent)}' in parents and trashed=false and appProperties has { key='acsaEvidenceKey' and value='${driveQuote(key)}' }`;const found=await driveRequest(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,webViewLink)&supportsAllDrives=true&includeItemsFromAllDrives=true`);if(found.files?.[0])return found.files[0];const boundary=`acsa_${Date.now()}_${Math.random().toString(36).slice(2)}`,metadata={name:filename,parents:[parent],appProperties:{acsaEvidenceKey:key}},body=new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${blob.type||'application/octet-stream'}\r\n\r\n`,blob,`\r\n--${boundary}--`],{type:`multipart/related; boundary=${boundary}`});return driveRequest('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink&supportsAllDrives=true',{method:'POST',headers:{'Content-Type':`multipart/related; boundary=${boundary}`},body})}

let flushing=null, syncRetryTimer=null, syncRetryAttempt=0;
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
  const row={...job.payload,_pending:true};if(ix<0)records.unshift(row);else records[ix]=row;
 }
 for(const job of jobs.filter(j=>j.collection==='aqlInspections')){const ix=aqlInspections.findIndex(r=>r.id===job.id);if(ix<0)aqlInspections.unshift({...job.payload,_pending:true});else aqlInspections[ix]={...aqlInspections[ix],...job.payload,_pending:true};}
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
 const mediaCount=records.filter(r=>r.ownerUid===currentUser?.uid).reduce((n,r)=>n+(r.evidencias||[]).filter(e=>e?.localPhotoId&&!(e.driveFileId||evidenceFor('qualityRecords',r.id).some(x=>x.id===evidenceId('qualityRecords',r.id,e.localPhotoId)))).length,0)
  +requirements.filter(r=>r.createdBy===currentUser?.email).reduce((n,r)=>n+(r.archivo?.localPhotoId&&!(r.archivo?.storageUploaded||r.archivo?.driveUrl||r.archivo?.driveFileId)?1:0),0)
  +lifeLevantamientos.filter(r=>r.createdBy===currentUser?.email).reduce((n,r)=>n+(r.fotos||[]).filter(e=>e?.localPhotoId&&!(e.storageUploaded||e.driveUrl||e.driveFileId)).length,0)
  +aqlInspections.filter(r=>r.ownerUid===currentUser?.uid).reduce((n,r)=>n+(r.evidence||[]).filter(e=>e?.localPhotoId&&!(e.driveFileId||e.driveUrl)).length,0);
 const count=dataCount+mediaCount;
 const autoDetail=dataCount&&mediaCount?`${dataCount} registro(s) y ${mediaCount} evidencia(s) pendientes de nube.`:dataCount?`${dataCount} registro(s) pendiente(s) de confirmación en Firebase.`:mediaCount?`${mediaCount} evidencia(s) guardada(s) localmente pendiente(s) de respaldo remoto.`:'Registros y evidencias confirmados.';
 setFirebaseState(count?`● ${count} pendiente(s)`:'● Datos sincronizados',count?'warn':'ok',detail||autoDetail);
}
async function flushPending(){
 if(flushing)return flushing;
 if(!currentUser||!cloudReady||!navigator.onLine){pendingStatus('Sin conexión. Los registros pendientes se conservan en este equipo.');return}
 const owner=currentUser.uid;
 flushing=(async()=>{let failure=null;for(const job of await pending(owner)){
  if(currentUser?.uid!==owner)break;
  try{
   const wirePayload=job.collection==='qualityEvidence'?{...job.payload}:{...job.payload,updatedAtServer:serverTimestamp()};
   if(job.collection==='qualityAudit'){delete wirePayload.updatedAtServer;wirePayload.atServer=serverTimestamp();}
   await setDoc(doc(db,job.collection,job.id),wirePayload,{merge:true});
   await acknowledge(job);
   if(job.collection==='qualityRecords'){
    const row=records.find(r=>r.id===job.id);
    if(row&&row.updatedAt===job.payload.updatedAt)row._pending=false;
    local.set('acsa_records',records);
   }
   if(job.collection==='aqlInspections'){const row=aqlInspections.find(r=>r.id===job.id);if(row)row._pending=false;local.set('acsa_aql_inspections',aqlInspections);}
   if(job.collection==='vidaUtilLevantamientos'){
    const row=lifeLevantamientos.find(r=>r.id===job.id);
    if(row&&row.updatedAt===job.payload.updatedAt)row._pending=false;
    try{local.set('acsa_life_levantamientos',lifeLevantamientos)}catch(error){console.warn(error)}
   }
  }catch(error){failure=failure||error}
 }
 if(failure){pendingStatus(`Guardado en este equipo. Firebase: ${failure.code||failure.message}. Reintento automático programado.`);scheduleSyncRetry()}else{clearSyncRetry();pendingStatus()}})().finally(()=>{flushing=null;renderRecords();renderLevantamientoHistory();renderAqlHistory()});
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
  if(cloudReady&&currentUser&&db){
    records.forEach(async r=>{if(r.producto===next&&r.id){try{await setDoc(doc(db,'qualityRecords',r.id),{...r,updatedAtServer:serverTimestamp()},{merge:true});}catch(e){console.error(e)}}});
    lifeLevantamientos.forEach(async item=>{if(item.producto===next&&item.id){try{await setDoc(doc(db,'vidaUtilLevantamientos',item.id),{...item,updatedAtServer:serverTimestamp()},{merge:true});}catch(e){console.error(e)}}});
  }
}
$('#firebaseStatus').onclick=async()=>{await syncCloud();alert($('#firebaseStatus').title)};

function go(id){if(id==='usuarios')void renderPendingUsers();if(id==='auditoria')void loadAudit();$$('.view').forEach(v=>v.classList.remove('active-view'));$('#'+id)?.classList.add('active-view');const activeKind=id==='despacho'?($('#despachoForm [name=\"kind\"]')?.value||'nacional'):(id==='recepcion'?($('#recepcionForm [name=\"kind\"]')?.value||'materiales'):'');$$('.side button').forEach(b=>{const sameView=b.dataset.view===id;const sameKind=!b.dataset.kind||!activeKind||b.dataset.kind===activeKind;b.classList.toggle('active',sameView&&sameKind)});document.body.classList.remove('menu-open');scrollTo(0,0);renderAll()}

// Asistente IA de Calidad e Inocuidad
function qualityAiSnapshot(){
 const recs=Array.isArray(records)?records:[], life=Array.isArray(lifeReports)?lifeReports:[], reqs=Array.isArray(requirements)?requirements:[];
 return {records:recs.length,life:life.length,requirements:reqs.length,
   blocked:recs.filter(r=>/bloque/i.test(String(r.estado||r.status||''))).length,
   pending:recs.filter(r=>/borrador|pendiente|revision|revisión/i.test(String(r.estado||r.status||''))).length,
   online:navigator.onLine};
}
function renderQualityAi(result){
 const out=$('#qualityAiResponse'); if(!out)return;
 out.innerHTML='<strong>'+esc(result.title)+'</strong><pre>'+esc(result.body)+'</pre>'+
   (result.sources?.length?'<div class="ai-source-list">'+result.sources.map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener"><b>'+esc(s.name)+'</b><small>'+esc(s.authority)+' · '+esc(s.jurisdiction)+'</small></a>').join('')+'</div>':'')+
   '<small class="ai-caveat">'+esc(result.caveat||'')+'</small>';
 out.classList.add('visible');
}
function initQualityAi(){
 const ask=$('#qualityAiAsk'), input=$('#qualityAiQuestion'); if(!ask||!input)return;
 let out=$('#qualityAiResponse'); if(!out){out=document.createElement('div');out.id='qualityAiResponse';out.className='ai-response';input.insertAdjacentElement('afterend',out);}
 const run=()=>renderQualityAi(buildExpertAnswer(input.value,qualityAiSnapshot()));
 ask.onclick=run;
 $$('.ai-prompt').forEach(b=>b.onclick=()=>{input.value=b.textContent.trim();run();});
}
initQualityAi();

$$('[data-view]').forEach(b=>b.onclick=()=>{if(b.dataset.kind){if(b.dataset.view==='recepcion')setReceptionKind(b.dataset.kind);else setDispatchKind(b.dataset.kind)}go(b.dataset.view)});
$$('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
$('#menuBtn').onclick=()=>document.body.classList.toggle('menu-open');$('#menuOverlay').onclick=()=>document.body.classList.remove('menu-open');
function setReceptionKind(k){$('#recepcionForm').kind.value=k;$('#recepTitle').textContent=k==='fruta'?'Recepción de Fruta / Materia Prima':'Recepción de Materiales e Insumos'}
function stripExportOvFields(data={}){if(data?.kind==='exportacion'){delete data.ovNumero;delete data.ovFecha;}return data}
function setDispatchKind(k){const f=$('#despachoForm');f.kind.value=k;const exp=k==='exportacion';$('#despTitle').textContent=exp?'Despacho de Exportación':'Despachos Nacionales';$('#despEyebrow').textContent=exp?'RG-CL-004 · VERSIÓN 01 · 12.11.2024':'DESPACHOS NACIONALES';$('#despSubtitle').textContent=exp?'Registro completo RG-CL-004 para exportación.':'OV desde correo → control por ítems → liberación.';$('#nationalOnly').classList.toggle('hidden',exp);$('#exportIdent').classList.toggle('hidden',!exp);$('#exportWeightControl')?.classList.toggle('hidden',!exp);if(exp&&!$('#weightRows')?.children.length)addWeightRow();const ovNumeroLabel=$('#despachoForm [name="ovNumero"]')?.closest('label');const ovFechaLabel=$('#despachoForm [name="ovFecha"]')?.closest('label');if(ovNumeroLabel)ovNumeroLabel.classList.toggle('hidden',exp);if(ovFechaLabel)ovFechaLabel.classList.toggle('hidden',exp);syncAqlVisibilityInItems(exp)}

function initWizard(name){const box=$(`[data-wizard="${name}"]`), form=name==='recepcion'?$('#recepcionForm'):$('#despachoForm');if(!box||!form)return;const activate=n=>{$$('button',box).forEach(b=>b.classList.toggle('active',b.dataset.step===String(n)));$$('.wizard-step',form).forEach(s=>s.classList.toggle('active',s.dataset.step===String(n)))};$$('button',box).forEach(b=>b.onclick=()=>activate(b.dataset.step));activate(1)}
initWizard('recepcion');initWizard('despacho');
// Campos obligatorios en pasos ocultos: sin esto, Guardar no hacía nada y no mostraba mensaje.
for(const [name,form] of [['recepcion',$('#recepcionForm')],['despacho',$('#despachoForm')]]){if(!form)continue;let reported=false;form.addEventListener('invalid',e=>{if(reported)return;reported=true;setTimeout(()=>{reported=false},0);const field=e.target,step=field.closest('.wizard-step');if(step&&!step.classList.contains('active'))$(`[data-wizard="${name}"] button[data-step="${step.dataset.step}"]`)?.click();const labels=$$(':invalid',form).filter(x=>x.name).map(x=>(x.closest('label')?.childNodes[0]?.textContent||x.name).trim());alert('Complete los campos obligatorios: '+[...new Set(labels)].join(', ')+'.');setTimeout(()=>field.focus(),0)},true)}

async function saveCloudDraft(key,data){if(!cloudReady||!currentUser||!db)return;try{await setDoc(doc(db,'borradoresUsuarios',currentUser.uid),{[key]:data,usuario:currentUser.email||'',actualizadoEn:serverTimestamp()},{merge:true});setFirebaseState('● Borrador sincronizado','ok',`Borrador ${key==='draft_recepcion'?'de recepción':'de despacho'} guardado en Firestore`)}catch(e){console.error('Cloud draft',e);setFirebaseState('● Guardado local','warn',`El borrador está en este equipo. Nube: ${e.code||e.message}`)}}
const draftTimers=new Map();
function autoSave(form,key,extra=()=>({})){let t;const save=()=>{const d=stripExportOvFields({...formPlain(form),...extra(),savedAt:new Date().toISOString()});local.set(key,d);clearTimeout(t);t=setTimeout(()=>saveCloudDraft(key,d),900);draftTimers.set(key,t)};form.addEventListener('input',save);form.addEventListener('change',save)}
autoSave($('#recepcionForm'),'draft_recepcion');autoSave($('#despachoForm'),'draft_despacho',()=>({items:itemData(),controlPesos:weightData()}));
function newestDraft(localDraft,cloudDraft){if(!localDraft)return cloudDraft;if(!cloudDraft)return localDraft;return String(cloudDraft.savedAt||'')>String(localDraft.savedAt||'')?cloudDraft:localDraft}
async function restoreDrafts(){let cloud={};if(cloudReady&&currentUser&&db){try{const snap=await getDoc(doc(db,'borradoresUsuarios',currentUser.uid));if(snap.exists())cloud=snap.data()||{}}catch(e){console.error('Restore cloud draft',e)}}const r=newestDraft(local.get('draft_recepcion',null),cloud.draft_recepcion);if(r){local.set('draft_recepcion',r);fillForm($('#recepcionForm'),r)}const d=newestDraft(local.get('draft_despacho',null),cloud.draft_despacho);if(d){local.set('draft_despacho',d);fillForm($('#despachoForm'),d);$('#items').innerHTML='';(d.items||[]).forEach(addItem);setDispatchKind(d.kind||'nacional');$('#weightRows').innerHTML='';(d.controlPesos||[]).forEach(addWeightRow);updateWeightControl()}if(!$('#items').children.length)addItem();setDefaultDates();ensurePhotoControls()}
async function clearDraft(key){clearTimeout(draftTimers.get(key));local.remove(key);if(cloudReady&&currentUser&&db){try{await setDoc(doc(db,'borradoresUsuarios',currentUser.uid),{[key]:null,usuario:currentUser.email||'',actualizadoEn:serverTimestamp()},{merge:true})}catch(e){console.error('Clear cloud draft',e)}}}
function fillForm(form,data){Object.entries(data||{}).forEach(([k,v])=>{if(k==='items'||typeof v==='object')return;const el=form.elements[k];if(el&&typeof v!=='undefined')el.value=v})}
function setDefaultDates(){for(const n of ['fecha','fechaFinal']){const e=$(`#despachoForm [name="${n}"]`);if(e&&!e.value)e.value=today()}const rf=$('#recepcionForm [name="fecha"]');if(rf&&!rf.value)rf.value=today()}

function findRequirement(client,product){const c=String(client||'').toLowerCase().trim(),p=String(product||'').toLowerCase().trim();return requirements.find(r=>String(r.cliente||'').toLowerCase().trim()===c&&(String(r.producto||'').trim()===''||p.includes(String(r.producto||'').toLowerCase().trim())))||requirements.find(r=>String(r.cliente||'').toLowerCase().trim()===c)}
function lifePct(elab,venc,control=today()){return lifeStatus(elab,venc,control).pct}
function itemLifeThreshold(it,client){const req=findRequirement(client,it.producto);return Math.max(60,Number(req?.vidaMin||it.vidaMin||60))}

function syncAqlVisibilityInItems(exp=false){const formKind=exp?'exportacion':'nacional';$$('#items .item').forEach(el=>{const aql=$('[data-f="aql"]',el);const weight=$('[data-f="peso"]',el);if(aql){aql.closest('label')?.classList.toggle('hidden',formKind==='exportacion');aql.disabled=formKind==='exportacion';}if(weight){weight.closest('label')?.classList.toggle('hidden',false)}})}
function addItem(data={}){const el=document.createElement('div');el.className='item';el.innerHTML=`<div class="item-title"><b>Ítem</b><button type="button" class="ghost remove">Eliminar</button></div><div class="item-grid">
<label>Código<input data-f="codigo" value="${esc(data.codigo||'')}"></label><label>Producto<input data-f="producto" value="${esc(data.producto||'')}"></label><label>Lote<input data-f="lote" value="${esc(data.lote||'')}"></label><label>Cantidad<input data-f="cantidad" value="${esc(data.cantidad||'')}"></label>
<label>Elaboración<input data-f="elaboracion" type="date" value="${esc(data.elaboracion||'')}"></label><label>Vencimiento<input data-f="vencimiento" type="date" value="${esc(data.vencimiento||'')}"></label><label>Fecha control<input data-f="control" type="date" value="${esc(data.control||today())}"></label><label>DUN/EAN<input data-f="dun" value="${esc(data.dun||'')}"></label>
<label>Control peso<input data-f="peso" value="${esc(data.peso||'')}"></label><label>AQL<input data-f="aql" value="${esc(data.aql||'')}" readonly placeholder="Desde módulo AQL"></label><label>Resultado<select data-f="resultado"><option>Pendiente</option><option>Conforme</option><option>No conforme</option></select></label><div class="life-box" data-life>Vida útil: —</div>
<label class="upload"><span class="photo-tools"><button type="button" class="secondary photo-take">📷 Tomar fotografía</button><button type="button" class="secondary photo-choose">⬆ Subir fotografías</button></span><span>Etiqueta<input data-f="etiqueta" type="file" accept="image/*" capture="environment"></span><small data-label-status>Suba foto de etiqueta.</small></label><div class="label-tools"><button type="button" class="secondary read-label">✨ Analizar etiqueta</button></div></div>`;$('#items').append(el);$('[data-f="resultado"]',el).value=data.resultado||'Pendiente';$('.remove',el).onclick=()=>{el.remove();renumber();updateRelease();renderLife()};$$('input,select',el).forEach(x=>{x.addEventListener('input',()=>{calcLifeEl(el);updateRelease()});x.addEventListener('change',()=>{calcLifeEl(el);updateRelease()})});$('.read-label',el).onclick=()=>assistLabel(el);renumber();calcLifeEl(el);syncAqlVisibilityInItems($('#despachoForm [name="kind"]')?.value==='exportacion');const eta=$('[data-f="etiqueta"]',el);attachPhotoControls(eta)}
function renumber(){$$('.item').forEach((e,i)=>$('.item-title b',e).textContent=`Ítem ${i+1}`)}
$('#addItem').onclick=()=>addItem();
function itemData(){const kind=$('#despachoForm [name="kind"]')?.value||'nacional';return $$('#items .item').map(el=>{const o={};$$('[data-f]',el).forEach(x=>{if(x.type!=='file')o[x.dataset.f]=x.value});if(kind==='exportacion')delete o.aql;const pct=lifePct(o.elaboracion,o.vencimiento,o.control);o.vidaUtil=pct==null?'':Number(pct.toFixed(1));o.vidaMin=itemLifeThreshold(o,$('#despachoForm [name="cliente"]').value);o.etiquetaNombre=$('[data-f="etiqueta"]',el).files[0]?.name||'';return o})}
function calcLifeEl(el){const g=f=>$(`[data-f="${f}"]`,el)?.value,p=lifePct(g('elaboracion'),g('vencimiento'),g('control'));const it={producto:g('producto'),vidaMin:''},min=itemLifeThreshold(it,$('#despachoForm [name="cliente"]').value);const box=$('[data-life]',el);if(p==null){box.textContent='Vida útil: —';box.className='life-box';return}box.textContent=`Vida útil: ${p.toFixed(1)}% · mínimo ${min}%`;box.className=`life-box ${p<min?'alert':''}`}
async function assistLabel(el){const f=$('[data-f="etiqueta"]',el).files[0],st=$('[data-label-status]',el);if(!f){st.textContent='Primero tome o suba la foto de la etiqueta.';return}st.textContent='Leyendo etiqueta…';
 try{const parsed=await analyzeLifeLabelFromImage(f);const put=(k,v,label)=>{const x=$(`[data-f="${k}"]`,el);if(x&&v&&!x.value){x.value=v;return label}return ''};
  const filled=[put('producto',parsed.producto,'producto'),put('lote',parsed.loteExterno||parsed.loteInterno,'lote'),put('elaboracion',parseDateValue(parsed.fechaElaboracion),'elaboración'),put('vencimiento',parseDateValue(parsed.fechaVencimiento),'vencimiento')].filter(Boolean);
  calcLifeEl(el);st.textContent=filled.length?`Leído de la etiqueta: ${filled.join(', ')}. Confirme los datos: la lectura automática puede tener errores.`:'No se detectaron datos nuevos en la etiqueta. Complete los campos manualmente.'}
 catch(e){st.textContent='No se pudo leer la etiqueta: '+(e.message||e)+'. Complete los campos manualmente.'}
 updateRelease()}
$('#applyDatesAll').onclick=()=>{const items=$$('#items .item');if(!items.length)return;for(const f of ['elaboracion','vencimiento','control']){const v=$(`[data-f="${f}"]`,items[0]).value;items.slice(1).forEach(el=>$(`[data-f="${f}"]`,el).value=v)}items.forEach(calcLifeEl);updateRelease()};

function addWeightRow(data={}){const tb=$('#weightRows');if(!tb)return;const tr=document.createElement('tr');tr.className='weight-row';tr.innerHTML=`<td class="weight-n"></td><td><input data-w="envase" value="${esc(data.envase||'')}" placeholder="Caja / saco"></td><td><input data-w="peso" type="number" min="0" step="0.001" value="${esc(data.peso||'')}"></td><td data-w-result>Pendiente</td><td><button type="button" class="weight-remove" title="Eliminar">×</button></td>`;tb.appendChild(tr);$('[data-w="peso"]',tr).addEventListener('input',updateWeightControl);$('[data-w="envase"]',tr).addEventListener('input',updateWeightControl);$('.weight-remove',tr).onclick=()=>{tr.remove();updateWeightControl()};updateWeightControl()}
function weightData(){return $$('#weightRows .weight-row').map((tr,i)=>({n:i+1,envase:$('[data-w="envase"]',tr)?.value||'',peso:$('[data-w="peso"]',tr)?.value||'',resultado:$('[data-w-result]',tr)?.textContent||'Pendiente'})).filter(x=>x.envase||x.peso)}
function updateWeightControl(){const f=$('#despachoForm'),nom=Number(f?.pesoNominal?.value),tol=Number(f?.pesoTolerancia?.value),unit=f?.pesoUnidad?.value||'kg',rows=$$('#weightRows .weight-row');const vals=[];rows.forEach((tr,i)=>{const n=$('.weight-n',tr);if(n)n.textContent=i+1;const raw=$('[data-w="peso"]',tr)?.value,v=Number(raw),res=$('[data-w-result]',tr);if(raw!==''&&Number.isFinite(v)){vals.push(v);const ok=nom>0&&Number.isFinite(tol)?Math.abs(v-nom)<=tol:null;res.textContent=ok===null?'Registrado':ok?'Cumple':'No cumple';res.className=ok===false?'weight-bad':ok===true?'weight-ok':''}else{res.textContent='Pendiente';res.className=''}});const fmt=v=>Number.isFinite(v)?`${v.toFixed(3)} ${unit}`:'—';$('#weightAvg').textContent=vals.length?fmt(vals.reduce((a,b)=>a+b,0)/vals.length):'—';$('#weightMin').textContent=vals.length?fmt(Math.min(...vals)):'—';$('#weightMax').textContent=vals.length?fmt(Math.max(...vals)):'—';const bad=rows.some(tr=>$('[data-w-result]',tr)?.textContent==='No cumple'),all=vals.length&&rows.filter(tr=>$('[data-w="peso"]',tr)?.value!=='').every(tr=>$('[data-w-result]',tr)?.textContent==='Cumple');const out=$('#weightOverall');out.textContent=bad?'NO CUMPLE':all?'CUMPLE':'Pendiente';out.className=bad?'weight-bad':all?'weight-ok':''}
function releaseChecks(){const f=formPlain($('#despachoForm')),items=itemData(),national=f.kind==='nacional',exp=f.kind==='exportacion';const exceptionCovers=i=>['administrador','jefatura'].includes(String(lifeException?.authorizedRole||'').toLowerCase())&&lifeException?.items?.some(x=>x.producto===i.producto&&x.lote===i.lote&&String(x.vidaUtil)===String(i.vidaUtil)&&String(x.vidaMin)===String(i.vidaMin));const checks=[['Identificación',national?!!f.ovNumero:!!(f.documento||f.documentoFinal)],['Cliente',!!f.cliente],['Ítems',items.length>0&&items.every(i=>i.producto&&i.lote&&i.cantidad)],['Etiquetas',items.every((i,idx)=>$('[data-f="etiqueta"]',$('#items .item')[idx])?.files[0]||i.elaboracion&&i.vencimiento)],['Vida útil',items.every(i=>i.vidaUtil!==''&&(Number(i.vidaUtil)>=Number(i.vidaMin)||exceptionCovers(i)))],['Transporte',!!f.condiciones],['Control de peso',!exp||(weightData().length>0&&$('#weightOverall')?.textContent==='CUMPLE')]];return checks}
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
async function collectEvidence(type,id){const out=[];const main=type==='recepcion'?$('#recepcionForm [name="fotos"]'):$('#despachoForm [name="fotos"]');for(const f of [...(main?.files||[])]){const label='Evidencia general';out.push({...await uploadFile(f,`registros/${id}/evidencias/${Date.now()}_${clean(f.name)}`,{rgLocal:true,recordId:id,label}),label})}if(type==='despacho'){const sections=[['fotosCondiciones','Condiciones de transporte'],['fotosCargaAprobada','Carga aprobada'],['fotosCargaObservada','Carga observada / acción tomada'],['fotosControlPeso','Control de peso / estiba'],['fotosOtros','Otros / observaciones']];for(const [name,label] of sections){const input=$(`#despachoForm [name="${name}"]`);for(const f of [...(input?.files||[])])out.push({...await uploadFile(f,`registros/${id}/evidencias/${name}_${Date.now()}_${clean(f.name)}`,{rgLocal:true,recordId:id,label,section:name}),label,section:name})}for(const [i,el] of $$('#items .item').entries()){const f=$('[data-f="etiqueta"]',el)?.files[0];if(f){const label='Etiqueta';out.push({...await uploadFile(f,`registros/${id}/etiquetas/item_${i+1}_${Date.now()}_${clean(f.name)}`,{rgLocal:true,recordId:id,label,item:i+1}),label,item:i+1})}}}return out}

function evidenceId(entityCollection,entityId,fileId){return `${entityCollection}__${entityId}__${fileId||uid()}`.replace(/[^a-zA-Z0-9_-]/g,'_')}
function evidenceFor(entityCollection,entityId){const inactive=new Set(['reemplazada','retirada','eliminada','deleted','removed']);return qualityEvidence.filter(e=>e.entityCollection===entityCollection&&String(e.entityId)===String(entityId)&&!inactive.has(String(e.status||'').toLowerCase()))}
async function saveEvidenceLink(entityCollection,entityId,meta,extra={}){
 if(!currentUser||!meta?.driveFileId)return null;
 const id=evidenceId(entityCollection,entityId,meta.localPhotoId||meta.id||meta.driveFileId);
 const row={id,entityCollection,entityId:String(entityId),driveFileId:meta.driveFileId,driveUrl:meta.driveUrl||'',name:meta.name||'archivo',type:meta.type||'application/octet-stream',size:Number(meta.size||0),storagePath:meta.storagePath||'',label:meta.label||extra.label||'',section:meta.section||extra.section||'',item:meta.item||extra.item||'',createdBy:currentUser.email||'',ownerUid:currentUser.uid,createdAt:extra.createdAt||new Date().toISOString(),status:'respaldada'};
 try{await setDoc(doc(db,'qualityEvidence',id),{...row,createdAtServer:serverTimestamp()})}
 catch(error){await enqueue(currentUser.uid,'qualityEvidence',id,row);console.warn('Metadatos de evidencia pendientes de Firebase',error)}
 const ix=qualityEvidence.findIndex(x=>x.id===id);if(ix<0)qualityEvidence.push(row);else qualityEvidence[ix]={...qualityEvidence[ix],...row};
 return row;
}
async function syncEvidenceMeta(entityCollection,entityId,meta,extra={}){
 const existing=evidenceFor(entityCollection,entityId).find(e=>(meta.localPhotoId&&e.id===evidenceId(entityCollection,entityId,meta.localPhotoId))||(meta.driveFileId&&e.driveFileId===meta.driveFileId));
 if(existing)return {...meta,driveFileId:existing.driveFileId,driveUrl:existing.driveUrl||'',localOnly:false,uploadPending:false};
 const next=await uploadLocalMedia(meta);if(next.driveFileId)await saveEvidenceLink(entityCollection,entityId,next,extra);return next;
}
function mergeEvidenceIntoLocal(){
 for(const r of records){const remote=evidenceFor('qualityRecords',r.id);if(remote.length){const localItems=r.evidencias||[];r.evidencias=[...localItems,...remote.filter(e=>!localItems.some(x=>x.driveFileId&&x.driveFileId===e.driveFileId))]}}
 for(const r of requirements){const remote=evidenceFor('qualityRequirements',r.id)[0];if(remote&&!r.archivo?.driveFileId)r.archivo={...(r.archivo||{}),...remote,localOnly:false,uploadPending:false}}
 for(const r of lifeLevantamientos){const remote=evidenceFor('vidaUtilLevantamientos',r.id);if(remote.length){const localItems=r.fotos||[];r.fotos=[...localItems,...remote.filter(e=>!localItems.some(x=>x.driveFileId&&x.driveFileId===e.driveFileId))]}}
 for(const r of aqlInspections){const remote=evidenceFor('aqlInspections',r.id);if(remote.length){const localItems=r.evidence||[];r.evidence=[...localItems,...remote.filter(e=>!localItems.some(x=>x.driveFileId&&x.driveFileId===e.driveFileId))]}}
}
const mediaSyncing=new Set();
async function uploadLocalMedia(meta){
 if(!meta?.localPhotoId||!meta?.storagePath)return meta;
 if(meta.storageUploaded||meta.driveUrl||meta.driveFileId)return {...meta,url:'',localOnly:false,uploadPending:false};
 if(!navigator.onLine)return {...meta,url:'',localOnly:true,uploadPending:true};
 const saved=meta._blob?{blob:meta._blob}:await rgPhotoGet(meta.localPhotoId);if(!saved?.blob)return {...meta,url:'',localOnly:true,uploadPending:true,uploadError:'Copia local no disponible'};
 let driveUrl=meta.driveUrl||'',driveFileId=meta.driveFileId||'',lastError='';
 // Drive es el respaldo remoto opcional. No existe dependencia de Firebase Storage.
 try{const drive=await uploadBlobToDrive(saved.blob,meta.name||saved.name||'archivo',meta.storagePath);if(drive){driveFileId=drive.id||'';driveUrl=drive.webViewLink||''}}catch(error){lastError=error.message||String(error);console.warn('Drive pendiente',error)}
 const remote=Boolean(driveUrl||driveFileId);
 return {...meta,url:'',storageUploaded:false,driveUrl,driveFileId,localOnly:!remote,uploadPending:!remote,uploadError:remote?'':lastError};
}
async function remoteBlobFromMeta(meta){
 if(!meta)return null;
 const embedded=meta.dataUrl||meta.dataURL||meta.base64||meta.content||meta.data||(typeof meta.url==='string'&&meta.url.startsWith('data:')?meta.url:'')||'';if(typeof embedded==='string'&&embedded){try{if(embedded.startsWith('data:')){const r=await fetch(embedded);return await r.blob()}const raw=embedded.replace(/^data:[^;]+;base64,/,''),bin=atob(raw),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new Blob([u],{type:meta.type||meta.mimeType||'application/octet-stream'})}catch(error){console.warn('Evidencia embebida histórica',error)}}
 const legacyUrl=meta.url||meta.downloadURL||meta.downloadUrl||meta.storageUrl||'';
 if(legacyUrl&&/^https?:/i.test(legacyUrl)){try{const r=await fetch(legacyUrl);if(r.ok)return r.blob()}catch(error){console.warn('Evidencia histórica',error)}}
 if(meta.driveFileId&&navigator.onLine&&driveToken){try{return await driveBlob(meta.driveFileId)}catch(error){console.warn('Descarga Drive',error)}}
 if(meta.storagePath?.startsWith('drive:')&&navigator.onLine&&driveToken){try{return await cloud.blob(meta.storagePath)}catch(error){console.warn('Descarga Drive',error)}}
 return null;
}
async function syncRecordMedia(record){
 if(!record?.id||mediaSyncing.has(`record:${record.id}`))return;
 const pendingMedia=(record.evidencias||[]).some(e=>e?.localPhotoId&&!(e.storageUploaded||e.driveUrl||e.driveFileId));if(!pendingMedia)return;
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

async function queueEvidenceRetirement(ev,reason){
 if(!ev||!currentUser)return;
 const retirement={status:'retirada',removedAt:new Date().toISOString(),removedBy:currentUser.email||'',removeReason:reason};
 Object.assign(ev,retirement);
 const queued=(await pending(currentUser.uid)).find(j=>j.collection==='qualityEvidence'&&j.id===ev.id);
 const payload=queued?{...queued.payload,...retirement}:retirement;
 await enqueue(currentUser.uid,'qualityEvidence',ev.id,payload);
}
async function enqueueAudit(entityCollection,entityId,action,extra={}){
 if(!currentUser)return;
 const id=`${Date.now()}_${Math.random().toString(36).slice(2,10)}`;
 const safeExtra={};
 for(const key of ['fromState','toState','evidenceName','evidenceLabel','reason','product','batch','result','authorizedBy','authorizedRole','scope'])if(extra[key]!=null)safeExtra[key]=String(extra[key]).slice(0,1000);
 const event={id,entityCollection:String(entityCollection),entityId:String(entityId),action,atClient:new Date().toISOString(),byUid:currentUser.uid,by:currentUser.email||'',byName:currentUser.displayName||currentUser.email||'',role:String(currentRole||'calidad').toLowerCase(),...safeExtra};
 await enqueue(currentUser.uid,'qualityAudit',id,event);
}
async function saveRecord(type,data){
 if(!currentUser)throw new Error('Inicie sesión antes de guardar.');
 requireWriteAccess();
 if(data?.estado==='Anulado')requireAuthorizationRole();
 if(data?.lifeException)requireAuthorizationRole();
 const id=data.id||uid(),cleanData=stripExportOvFields({...data});
 const previous=records.find(x=>x.id===id);const nowIso=new Date().toISOString();const byName=currentUser.displayName||cleanData.realizadoPor||currentUser.email||'';
 const rec={...cleanData,id,type,updatedAt:nowIso,updatedBy:currentUser.email||'',updatedByName:byName};
 // Metadatos protegidos: en registros nuevos se crean una sola vez. En registros legados
 // solo se conservan si ya existían, evitando que una edición intente 'rellenarlos' y sea
 // rechazada por las reglas de Firestore.
 if(previous){
  if(Object.prototype.hasOwnProperty.call(previous,'createdAt'))rec.createdAt=previous.createdAt;
  if(Object.prototype.hasOwnProperty.call(previous,'createdBy'))rec.createdBy=previous.createdBy;
  if(Object.prototype.hasOwnProperty.call(previous,'ownerUid'))rec.ownerUid=previous.ownerUid;
  if(Object.prototype.hasOwnProperty.call(previous,'auditTrail'))rec.auditTrail=previous.auditTrail;
 }else{
  rec.createdAt=cleanData.createdAt||nowIso;rec.createdBy=cleanData.createdBy||currentUser.email||'';rec.ownerUid=currentUser.uid;
 }
 const newEvidence=await collectEvidence(type,id);
 rec.evidencias=previous?[...(previous.evidencias||[]),...newEvidence]:newEvidence;
 await enqueue(currentUser.uid,'qualityRecords',id,rec);
 await enqueueAudit('qualityRecords',id,previous?'actualización':'creación',{fromState:previous?.estado||'',toState:cleanData.estado||''});
 if(cleanData.lifeException)await enqueueAudit('qualityRecords',id,'autorización',{reason:cleanData.lifeException.reason||'',authorizedBy:cleanData.lifeException.authorizedBy||'',authorizedRole:cleanData.lifeException.authorizedRole||'',scope:'vida útil'});
 rec._pending=true;
 const ix=records.findIndex(x=>x.id===id);if(ix>=0)records[ix]=rec;else records.unshift(rec);
 try{local.set('acsa_records',records)}catch(error){console.warn('Registro recuperable desde la cola local.',error)}
 pendingStatus();renderAll();void flushPending();void syncRecordMedia(rec);return rec;
}
function saveNotice(rec,label){return `${label} guardado en este equipo. ${rec._pending?'Pendiente de confirmación en Firebase.':'Datos confirmados en Firebase.'}${rec.evidencias.some(e=>e.localOnly)?' Las fotografías sin respaldo permanecen solo en este equipo.':''}`}
function validateReception(data){
 if(data.fechaElaboracion&&data.fechaVencimiento&&data.fechaVencimiento<=data.fechaElaboracion)throw new Error('La fecha de vencimiento debe ser posterior a la fecha de elaboración.');
 for(const key of ['cantidadEsperada','cantidadRecibida']){if(data[key]!==''&&data[key]!=null){const n=Number(String(data[key]).replace(',','.'));if(!Number.isFinite(n)||n<0)throw new Error('Las cantidades de recepción deben ser números iguales o mayores que cero.')}}
}
function validateDispatch(data){
 if(!data.items?.length)throw new Error('Agregue al menos un ítem.');
 for(const [i,it] of data.items.entries()){
  if(!it.producto.trim()||!it.lote.trim())throw new Error(`Ítem ${i+1}: complete producto y lote.`);
  const qty=Number(String(it.cantidad).replace(',','.'));
  if(!Number.isFinite(qty)||qty<=0)throw new Error(`Ítem ${i+1}: la cantidad debe ser mayor que cero.`);
  if(it.elaboracion&&it.vencimiento&&it.vencimiento<=it.elaboracion)throw new Error(`Ítem ${i+1}: vencimiento debe ser posterior a elaboración.`);
 }
 if(data.estado==='Anulado'&&!data.motivoAnulacion?.trim())throw new Error('Indique el motivo de anulación.');
}
async function submitRecord(event,type){
 event.preventDefault();const form=event.target;if(form.dataset.saving)return;
 const buttons=$$('button[type="submit"]',form);form.dataset.saving='true';buttons.forEach(b=>b.disabled=true);
 try{
  const data=stripExportOvFields(formPlain(form));
  if(type==='recepcion')validateReception(data);
  if(type==='despacho'){
   data.items=itemData();if(data.kind==='exportacion')data.controlPesos=weightData();validateDispatch(data);
   const alerts=lifeAlertsForDispatch();
   // La excepción solo cubre los ítems que se autorizaron; un ítem nuevo o modificado vuelve a pedirla.
   const covered=a=>['administrador','jefatura'].includes(String(lifeException?.authorizedRole||'').toLowerCase())&&lifeException?.items?.some(x=>x.producto===a.producto&&x.lote===a.lote&&String(x.vidaUtil)===String(a.vidaUtil)&&String(x.vidaMin)===String(a.vidaMin));
   if(['Aprobado','Despachado'].includes(data.estado)&&alerts.length&&!alerts.every(covered)){lifeException=null;showLifeAlert(alerts);return}
   if(!alerts.length)lifeException=null;
   if(['Aprobado','Despachado'].includes(data.estado)&&$('#releaseChecklist').dataset.complete!=='true')throw new Error('No se puede liberar el despacho: existen controles pendientes. Complete el checklist antes de aprobar o despachar.');
   data.lifeException=lifeException;
  }
  const rec=await saveRecord(type,data);
  // A committed local record survives a failed or delayed cloud draft cleanup.
  void clearDraft(`draft_${type}`);
  alert(saveNotice(rec,type==='despacho'?'Despacho':'Recepción'));
  const kind=data.kind;form.reset();
  if(type==='despacho'){lifeException=null;$('#items').innerHTML='';addItem();$('#weightRows').innerHTML='';setDispatchKind(kind);updateWeightControl()}
  else setReceptionKind(kind);
  setDefaultDates();go('registros');
 }catch(error){alert('No fue posible guardar: '+error.message)}
 finally{delete form.dataset.saving;buttons.forEach(b=>b.disabled=false)}
}
$('#recepcionForm').onsubmit=e=>submitRecord(e,'recepcion');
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
  box.innerHTML=`<div class="aql-summary"><div><small>Código</small><strong>${esc(plans.major.letter)}</strong></div><div><small>Muestra máxima</small><strong>${maxSample}</strong></div><div><small>Resultado</small><strong class="${result.overall==='ACEPTAR'?'ok':result.overall==='RECHAZAR'?'bad':''}">${result.overall}</strong></div></div><p>El lote se acepta solo cuando las tres categorías quedan dentro de sus respectivos puntos de aceptación.</p><div class="row"><button id="useAqlDispatch" class="secondary" type="button">Usar en despacho</button><button id="useAqlRecep" class="secondary" type="button">Usar en recepción</button></div>`;
  const txt=`AQL · Lote ${lot} · Nivel ${input.level} · ${input.type} · Crítico ${input.critical} Ac${plans.critical.ac}/Re${plans.critical.re} · Mayor ${input.major} Ac${plans.major.ac}/Re${plans.major.re} · Menor ${input.minor} Ac${plans.minor.ac}/Re${plans.minor.re} · ${result.overall}`;
  $('#useAqlDispatch').onclick=()=>{if($('#despachoForm [name="kind"]').value==='exportacion')return alert('AQL se mantiene separado del despacho de exportación.');$$('#items [data-f="aql"]').forEach(x=>x.value=txt);go('despacho');updateRelease()};
  $('#useAqlRecep').onclick=()=>{$('#recepcionForm [name="aqlResumen"]').value=txt;go('recepcion')};
 }catch(error){box.textContent=error.message}
}
function aqlIdentity(){return {product:$('#aqlProduct')?.value.trim()||'',batch:$('#aqlBatch')?.value.trim()||'',party:$('#aqlParty')?.value.trim()||'',document:$('#aqlDocument')?.value.trim()||'',observations:$('#aqlObservations')?.value.trim()||''}}
async function collectAqlEvidence(id){
 const out=[];for(const file of [...($('#aqlEvidence')?.files||[])]){const prepared=await prepareRgPhoto(file),localPhotoId=await rgPhotoPut(prepared,id,'Evidencia AQL','aql');out.push({name:prepared.name,type:prepared.type,size:prepared.size,localPhotoId,storagePath:`aql/${id}/${clean(prepared.name)}`,localOnly:true,uploadPending:true,driveFileId:'',driveUrl:'',label:'Evidencia AQL'})}return out;
}
async function syncAqlMedia(item){
 if(!item?.id)return;let changed=false;const evidence=[];for(const ev of item.evidence||[]){const next=await syncEvidenceMeta('aqlInspections',item.id,ev,{label:'Evidencia AQL'});evidence.push(next);if(JSON.stringify(next)!==JSON.stringify(ev))changed=true}if(changed){item.evidence=evidence;const i=aqlInspections.findIndex(x=>x.id===item.id);if(i>=0)aqlInspections[i]=item;local.set('acsa_aql_inspections',aqlInspections);renderAqlHistory();pendingStatus()}
}
async function retireAqlEvidence(id,index){
 const item=aqlInspections.find(x=>x.id===id),ev=item?.evidence?.[index];if(!item||!ev)return;const reason=correctionReason('retirar evidencia AQL');if(reason===null)return;if(!confirm('¿Retirar esta evidencia AQL? La corrección quedará registrada en auditoría.'))return;
 try{requireWriteAccess()}catch(e){return alert(e.message)}
 if(ev.driveFileId){const meta=qualityEvidence.find(x=>x.entityCollection==='aqlInspections'&&String(x.entityId)===String(id)&&x.driveFileId===ev.driveFileId);if(meta)await queueEvidenceRetirement(meta,reason)}
 if(ev.localPhotoId)try{await rgPhotoDelete(ev.localPhotoId)}catch(e){console.warn(e)}
 item.evidence.splice(index,1);item.evidenceRetired=[...(item.evidenceRetired||[]),{name:ev.name||'',driveFileId:ev.driveFileId||'',reason,removedAt:new Date().toISOString(),removedBy:currentUser?.email||''}];item.updatedAt=new Date().toISOString();local.set('acsa_aql_inspections',aqlInspections);
 if(currentUser){await enqueue(currentUser.uid,'aqlInspections',item.id,item);await enqueueAudit('aqlInspections',item.id,'retiro de evidencia',{evidenceName:ev.name||'',evidenceLabel:'Evidencia AQL',reason})}
 renderAqlHistory();pendingStatus();void flushPending();
}
async function manageAqlEvidence(id){
 const item=aqlInspections.find(x=>x.id===id),evidence=item?.evidence||[];if(!evidence.length)return alert('Esta inspección no tiene evidencias activas.');
 const dlg=document.createElement('dialog');dlg.className='evidence-manager-dialog';dlg.innerHTML=`<div class="dialog-head"><div><b>Evidencias AQL</b><small>${esc(item.product||'')} · ${esc(item.batch||'')}</small></div><button type="button" class="secondary" data-close>Cerrar</button></div><div class="evidence-manager-list">${evidence.map((e,i)=>`<article><div><b>${esc(e.name||'Evidencia')}</b><small>Evidencia AQL</small></div><div class="row"><button type="button" class="secondary" data-open="${i}">Ver</button><button type="button" class="danger-outline" data-remove="${i}">Retirar</button></div></article>`).join('')}</div>`;document.body.appendChild(dlg);dlg.querySelector('[data-close]').onclick=()=>dlg.close();dlg.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openEvidenceItem(evidence[Number(b.dataset.open)]));dlg.querySelectorAll('[data-remove]').forEach(b=>b.onclick=async()=>{await retireAqlEvidence(id,Number(b.dataset.remove));dlg.close()});dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.showModal();
}
function renderAqlHistory(){
 const list=$('#aqlHistory');if(!list)return;const q=($('#aqlHistorySearch')?.value||'').trim().toLowerCase(),result=$('#aqlHistoryResult')?.value||'all';
 const rows=aqlInspections.filter(x=>(result==='all'||x.overall===result)&&[x.product,x.batch,x.party,x.document,x.lot].join(' ').toLowerCase().includes(q));
 list.innerHTML=rows.length?rows.slice().reverse().map(x=>`<article class="record-card"><div><b>${esc(x.product||'Inspección AQL')} · ${esc(x.batch||'Sin lote identificado')}</b><span>${esc(x.party||'')} ${x.document?'· '+esc(x.document):''}</span><span>${esc(x.dateLabel||'')} · lote de ${esc(x.lot)} unidades · Nivel ${esc(x.level)} · ${esc(x.type)}</span></div><div><b class="${x.overall==='ACEPTAR'?'ok':'bad'}">${esc(x.overall)}</b><span>Muestra ${esc(x.maxSample)} · Críticos ${esc(x.counts?.critical||0)} · Mayores ${esc(x.counts?.major||0)} · Menores ${esc(x.counts?.minor||0)}</span><span>${(x.evidence||[]).length} evidencia(s) · ${esc(x.user||'')}</span>${(x.evidence||[]).length?`<button type="button" class="secondary" data-aql-evidence="${esc(x.id)}">Gestionar evidencias</button>`:''}</div></article>`).join(''):'<p class="muted">Aún no hay inspecciones AQL que coincidan con los filtros.</p>';$$('[data-aql-evidence]',list).forEach(b=>b.onclick=()=>manageAqlEvidence(b.dataset.aqlEvidence));
}
$('#aqlHistorySearch')?.addEventListener('input',renderAqlHistory);$('#aqlHistoryResult')?.addEventListener('change',renderAqlHistory);
$('#calcAql').onclick=calculateAql;
for(const id of ['aqlLot','aqlLevel','aqlType','aqlCritical','aqlMajor','aqlMinor','aqlCriticalFound','aqlMajorFound','aqlMinorFound'])$('#'+id)?.addEventListener('change',calculateAql);
function renderAqlEvidenceSelection(){
 const input=$('#aqlEvidence'),box=$('#aqlEvidencePreview'),count=$('[data-photo-for="aqlEvidence"]');if(!input||!box)return;const files=[...(input.files||[])];if(count)count.textContent=files.length?`${files.length} archivo(s) seleccionado(s)`:'Sin archivos';
 box.innerHTML=files.map((f,i)=>{const preview=f.type?.startsWith('image/')?URL.createObjectURL(f):'';return `<span class="aql-evidence-chip">${preview?`<img src="${esc(preview)}" alt="${esc(f.name)}" data-aql-temp-preview>`:''}<b>${esc(f.name)}</b><small>${Math.max(1,Math.round(f.size/1024))} KB</small><button type="button" data-aql-file-remove="${i}" aria-label="Quitar ${esc(f.name)}">×</button></span>`}).join('');
 $$('[data-aql-temp-preview]',box).forEach(img=>img.onload=()=>URL.revokeObjectURL(img.src));
 $$('[data-aql-file-remove]',box).forEach(btn=>btn.onclick=()=>{const dt=new DataTransfer();files.forEach((f,i)=>{if(i!==Number(btn.dataset.aqlFileRemove))dt.items.add(f)});input.files=dt.files;renderAqlEvidenceSelection()});
}
$('#aqlEvidence')?.addEventListener('change',renderAqlEvidenceSelection);
$('#saveAqlInspection').onclick=async()=>{
 calculateAql();if(!lastAql)return;
 if(lastAql.overall==='PENDIENTE')return alert('Ingrese los defectos encontrados en las tres categorías antes de guardar la inspección.');
 if(!currentUser)return alert('Inicie sesión antes de guardar la inspección.');
 try{requireWriteAccess()}catch(e){return alert(e.message)}
 const identity=aqlIdentity();if(!identity.product||!identity.batch)return alert('Complete Producto y Lote / código antes de guardar.');
 const id=uid(),evidence=await collectAqlEvidence(id),row={...lastAql,...identity,id,evidence,dateLabel:new Date().toLocaleString('es-CL'),createdAt:new Date().toISOString(),user:currentUser.email||'',ownerUid:currentUser.uid,_pending:true};
 aqlInspections.push(row);local.set('acsa_aql_inspections',aqlInspections);
 await enqueue(currentUser.uid,'aqlInspections',id,{...row,_pending:undefined});await enqueueAudit('aqlInspections',id,'creación de inspección AQL',{product:identity.product,batch:identity.batch,result:row.overall});
 renderAqlHistory();pendingStatus();void flushPending();void syncAqlMedia(row);$('#aqlEvidence').value='';renderAqlEvidenceSelection();alert('Inspección AQL guardada con trazabilidad.');
};
initAql();

// Gmail: OAuth solo lectura + lectura de OV adjuntas. No guarda contraseñas.
$('#connectGmail')?.addEventListener('click',async()=>{const b=$('#connectGmail');try{b.disabled=true;$('#gmailStatus').textContent='Solicitando permiso de solo lectura…';await googlePopup(true);$('#gmailStatus').textContent='✓ Gmail conectado. Ya puede sincronizar las OV.';b.textContent='✓ Gmail conectado'}catch(e){console.error(e);const code=e.code||'';const detail=code==='auth/popup-blocked'?'El navegador bloqueó la ventana de Google. Habilite ventanas emergentes para este sitio.':code==='auth/popup-closed-by-user'?'La autorización se cerró antes de terminar.':(e.message||code);$('#gmailStatus').textContent=`No se pudo conectar Gmail: ${detail}`}finally{b.disabled=false}});
const b64url=s=>{const b64=s.replace(/-/g,'+').replace(/_/g,'/');const bin=atob(b64);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u};
async function gmailFetch(path){if(!gmailToken)throw new Error('Conecte Gmail primero.');const r=await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/${path}`,{headers:{Authorization:`Bearer ${gmailToken}`}});if(r.status===401){gmailToken='';sessionStorage.removeItem('acsa_gmail_token');throw new Error('Permiso Gmail vencido. Vuelva a conectar Gmail.')}if(!r.ok)throw new Error(`Gmail ${r.status}: ${await r.text()}`);return r.json()}
function headersObj(payload){return Object.fromEntries((payload.headers||[]).map(h=>[h.name.toLowerCase(),h.value]))}
function allParts(payload,arr=[]){for(const p of payload.parts||[]){arr.push(p);allParts(p,arr)}return arr}
async function extractPdfText(bytes){const pdfjs=await import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs';const pdf=await pdfjs.getDocument({data:bytes}).promise;let t='';for(let i=1;i<=pdf.numPages;i++){const c=await (await pdf.getPage(i)).getTextContent();t+=' '+c.items.map(x=>x.str).join(' ')}return t.replace(/\s+/g,' ')}
function parseOvText(text,filename=''){const get=(re)=>text.match(re)?.[1]?.trim()||'';let num=get(/(?:Pedido de ventas|Pedido venta)\s*([A-Z0-9-]+)/i)||get(/\b(SM-?\d{6,})\b/i)||filename.replace(/\.pdf$/i,'');const fecha=get(/Fecha\s+(\d{1,2}\/\d{1,2}\/\d{4})/i)||get(/\b(\d{2}\/\d{2}\/\d{4})\b/);let ovDate='';if(fecha){const [d,m,y]=fecha.split('/');ovDate=`${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`}const client=get(/Dirección de envío\s+(.+?)(?:\s+[A-Z0-9-]{4,}|\s+SAN\s|\s+REGION)/i);const product=get(/Descripción\s+Fecha de envío\s+Cantidad\s+Unidad[\s\S]*?\d{6,}\s+(.+?)\s+\d{1,2}\/\d{1,2}\/\d{4}\s+([\d.,]+)\s+(KG|UN|CAJ|SAC)/i);return {ovNumero:num,ovFecha:ovDate,cliente:client,raw:text,product}}
$('#syncOv')?.addEventListener('click',async()=>{try{$('#gmailStatus').textContent='Buscando OV nuevas…';const q=encodeURIComponent('(from:mfarias@chilefood.com OR from:calvarado@agrocommerce.cl) has:attachment -in:spam -in:trash newer_than:30d');const list=await gmailFetch(`messages?q=${q}&maxResults=30`);const found=[];for(const x of list.messages||[]){const msg=await gmailFetch(`messages/${x.id}?format=full`),h=headersObj(msg.payload),parts=allParts(msg.payload);for(const p of parts){if(!/application\/pdf/i.test(p.mimeType||'')||!p.filename)continue;const aid=p.body?.attachmentId;if(!aid)continue;const att=await gmailFetch(`messages/${x.id}/attachments/${aid}`),bytes=b64url(att.data),text=await extractPdfText(bytes),parsed=parseOvText(text,p.filename);found.push({id:`${x.id}_${p.filename}`,messageId:x.id,threadId:msg.threadId,filename:p.filename,from:h.from||'',subject:h.subject||'',date:h.date||'',...parsed})}}ovCache=found;local.set('acsa_ov_cache',ovCache);$('#gmailStatus').textContent=`✓ ${found.length} OV encontrada(s) en los últimos 30 días.`;renderOvInbox()}catch(e){console.error(e);$('#gmailStatus').textContent=e.message}});
function renderOvInbox(){const box=$('#ovInbox');if(!box)return;box.innerHTML=ovCache.slice(0,18).map((o,i)=>`<button class="ov-card" data-ovi="${i}"><b>${esc(o.ovNumero||o.filename)}</b><small>${esc(o.subject)}</small><small>${esc(o.from)}</small><span class="badge">${esc(o.filename)}</span></button>`).join('')||'<div class="muted">Conecte Gmail y sincronice para ver OV.</div>';$$('[data-ovi]',box).forEach(b=>b.onclick=()=>loadOv(ovCache[Number(b.dataset.ovi)]))}
function loadOv(o){const f=$('#despachoForm');setDispatchKind('nacional');f.ovNumero.value=o.ovNumero||'';f.ovFecha.value=o.ovFecha||'';f.cliente.value=o.cliente||'';$('#items').innerHTML='';addItem({producto:o.product||''});initWizard('despacho');go('despacho');updateRelease()}

function ensurePhotoControls(){const imageInputs=$$('input[type="file"][accept*="image/"]');imageInputs.forEach(inp=>attachPhotoControls(inp));}
function renderPhotoSelection(input){
 const host=input.closest('label.upload')||input.closest('span.upload')||input.parentElement;if(!host)return;let box=host.querySelector('.photo-staged');if(!box){box=document.createElement('span');box.className='photo-staged';host.appendChild(box)}
 const files=[...(input.files||[])],count=input.closest('form')?.querySelector(`[data-photo-for="${input.name}"]`);if(count)count.textContent=files.length?`${files.length} foto(s)`:'Sin fotos';
 box.innerHTML=files.map((f,i)=>{const preview=f.type?.startsWith('image/')?URL.createObjectURL(f):'';return `<span class="photo-staged-item">${preview?`<img src="${esc(preview)}" alt="${esc(f.name)}" data-temp-preview>`:''}<b>${esc(f.name)}</b><button type="button" data-photo-remove="${i}" title="Quitar antes de guardar">×</button></span>`}).join('');$$('[data-temp-preview]',box).forEach(img=>img.onload=()=>URL.revokeObjectURL(img.src));
 $$('[data-photo-remove]',box).forEach(btn=>btn.onclick=()=>{const dt=new DataTransfer();files.forEach((f,i)=>{if(i!==Number(btn.dataset.photoRemove))dt.items.add(f)});input.files=dt.files;renderPhotoSelection(input)});
}
function attachPhotoControls(input){if(!input||input.dataset.photoUiAttached)return;const host=input.closest('label.upload')||input.closest('span.upload')||input.parentElement;if(!host)return;input.dataset.photoUiAttached='1';let tools=host.querySelector('.photo-tools');if(!tools){tools=document.createElement('span');tools.className='photo-tools';tools.innerHTML=`<button type="button" class="secondary photo-take">📷 Tomar fotografía</button><button type="button" class="secondary photo-choose">⬆ Subir fotografías</button>`;host.insertBefore(tools,input)}const take=tools.querySelector('.photo-take'),choose=tools.querySelector('.photo-choose');if(take)take.onclick=()=>openCamera(input);if(choose)choose.onclick=()=>input.click();input.addEventListener('change',()=>renderPhotoSelection(input));renderPhotoSelection(input);}
function openCamera(input){const dialog=$('#cameraDialog');if(!dialog)return;const preview=$('#cameraPreview'),canvas=$('#cameraCanvas'),msg=$('#cameraMessage');const capture=$('#captureCameraPhoto'),repeat=$('#repeatCameraPhoto'),use=$('#useCameraPhoto');let stream=null,capturedDataUrl='';const stopStream=()=>{if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}if(preview)preview.srcObject=null;};const open=async()=>{try{if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){throw new Error('La cámara no está disponible en este navegador.');}stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'},audio:false});preview.srcObject=stream;await preview.play();dialog.showModal();msg.textContent='Cámara lista. Capture la fotografía.';}catch(err){msg.textContent='No fue posible abrir la cámara: '+(err.message||err);}};
try{open();}catch(err){msg.textContent=err.message||err}
repeat.onclick=()=>{capture.disabled=false;use.disabled=true;capturedDataUrl='';canvas.width=preview.videoWidth||640;canvas.height=preview.videoHeight||480;msg.textContent='Reintentar fotografía.'};capture.onclick=()=>{try{canvas.width=preview.videoWidth||640;canvas.height=preview.videoHeight||480;const ctx=canvas.getContext('2d');ctx.drawImage(preview,0,0,canvas.width,canvas.height);capturedDataUrl=canvas.toDataURL('image/jpeg',0.82);capture.disabled=true;use.disabled=false;msg.textContent='Fotografía capturada. Puede reutilizarla o usarla.';}catch(e){msg.textContent='No fue posible capturar: '+(e.message||e)}};use.onclick=()=>{if(!capturedDataUrl){msg.textContent='Capture primero una fotografía.';return}canvas.toBlob(blob=>{if(!blob){msg.textContent='No se pudo crear la imagen.';return}const file=new File([blob],`captura_${Date.now()}.jpg`,{type:'image/jpeg',lastModified:Date.now()});const dataTransfer=new DataTransfer();for(const existing of Array.from(input.files||[]))dataTransfer.items.add(existing);dataTransfer.items.add(file);input.files=dataTransfer.files;const count=input.closest('form')?.querySelector(`[data-photo-for="${input.name}"]`);renderPhotoSelection(input);msg.textContent='Fotografía agregada al registro.';stopStream();dialog.close();},'image/jpeg',0.82)};
$('#closeCameraDialog')?.addEventListener('click',()=>{stopStream();dialog.close();});
}

function renderRequirementFileSelection(){
 const input=$('#reqFile');if(!input)return;let box=$('#reqFilePreview');if(!box){box=document.createElement('div');box.id='reqFilePreview';box.className='aql-evidence-preview';input.closest('label')?.appendChild(box)}
 const file=input.files?.[0];box.innerHTML=file?`<span class="aql-evidence-chip"><b>${esc(file.name)}</b><small>${Math.max(1,Math.round(file.size/1024))} KB</small><button type="button" data-req-file-remove aria-label="Quitar ${esc(file.name)}">×</button></span>`:'';
 box.querySelector('[data-req-file-remove]')?.addEventListener('click',()=>{input.value='';renderRequirementFileSelection()});
}
$('#reqFile')?.addEventListener('change',renderRequirementFileSelection);
$('#reqForm').onsubmit=async e=>{e.preventDefault();const form=e.target;if(form.dataset.saving)return;form.dataset.saving='true';const d=formPlain(form),id=uid(),file=$('#reqFile').files[0];
 try{if(!currentUser)throw new Error('Inicie sesión antes de guardar.');
  requireWriteAccess();
  const vidaMin=Number(d.vidaMin||60);if(!Number.isFinite(vidaMin)||vidaMin<60||vidaMin>100)throw new Error('La vida útil mínima debe estar entre 60% y 100%.');d.vidaMin=vidaMin;
  // El archivo queda en IndexedDB (original, sin modificar); a Firestore van solo los datos.
  let archivo=null;if(file){const path=`registros/requisitos/${id}_${clean(file.name)}`;archivo=await uploadFile(file,path,{recordId:id,label:'FT / requisito'})}
  const rec={id,...d,archivo,createdAt:new Date().toISOString(),createdBy:currentUser.email||''};
  await enqueue(currentUser.uid,'qualityRequirements',id,rec);
  await enqueueAudit('qualityRequirements',id,'creación',{cliente:rec.cliente||'',producto:rec.producto||''});
  requirements.unshift(rec);try{local.set('acsa_requirements',requirements)}catch(error){console.warn(error)}
  form.reset();renderRequirementFileSelection();renderRequirements();void flushPending();void syncRequirementMedia(rec);
  alert('FT / requisito guardado en este equipo. Pendiente de confirmación en Firebase.'+(archivo?' El archivo quedó guardado localmente y su respaldo remoto se intentará sin bloquear este guardado.':''))}
 catch(err){alert('No se pudo guardar la FT: '+err.message)}
 finally{delete form.dataset.saving}};
async function openRequirementFile(id){const r=requirements.find(x=>x.id===id);const saved=r?.archivo?.localPhotoId?await rgPhotoGet(r.archivo.localPhotoId):null;let blob=saved?.blob||null;if(!blob)blob=await remoteBlobFromMeta(r?.archivo);if(blob){const url=URL.createObjectURL(blob);window.open(url,'_blank','noopener');setTimeout(()=>URL.revokeObjectURL(url),60000);return}const legacy=r?.archivo?.url||r?.archivo?.downloadURL||r?.archivo?.downloadUrl||r?.archivo?.storageUrl;if(legacy){window.open(legacy,'_blank','noopener');return}if(r?.archivo?.driveUrl){window.open(r.archivo.driveUrl,'_blank','noopener');return}alert('El archivo de esta FT está en otro equipo y no tiene respaldo remoto disponible.')}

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

function renderAll(){renderKpis();renderAttention();renderQualityReminders();$('#usersNavBtn')?.classList.toggle('hidden',String(currentRole)!=='administrador');renderRecords();renderRequirements();renderBlocked();renderLife();renderLifeReports();renderOvInbox();renderLevantamientoHistory();renderGeneratedDocumentsHistory();updateRelease()}
let qhPeriod='week';
$('#qhPeriods')?.addEventListener('click',event=>{
 const button=event.target.closest('[data-period]');if(!button)return;
 qhPeriod=button.dataset.period;
 $('#qhPeriods').querySelectorAll('[data-period]').forEach(tab=>tab.setAttribute('aria-selected',String(tab===button)));
 renderKpis();
});
function qhDate(value){const text=String(value||'').slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(text))return null;const date=new Date(`${text}T12:00:00`);return Number.isFinite(date.getTime())?date:null}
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
 const blocked=records.filter(record=>['Bloqueado','Rechazado'].includes(record.estado)).length,pending=records.filter(record=>record.estado==='Pendiente').length;
 const lifeRows=[...allLifeRows('materia'),...allLifeRows('terminado')],lifeAlerts=lifeRows.filter(row=>row.alert).sort((a,b)=>(a.days??Infinity)-(b.days??Infinity));
 const hasDispatchData=records.some(record=>record.type==='despacho'&&record.estado==='Despachado'),hasReceiptData=records.some(record=>record.type==='recepcion'&&record.estado!=='Anulado'),hasRecordData=records.length>0;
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
 const add=r=>{const key=lifeKey(r.provider||r.client,r.product,r.loteInterno,r.loteExterno,r.elab,r.venc,r.factura);if((r.loteInterno||r.loteExterno)&&seen.has(key))return;seen.add(key);rows.push({...r,...lifeRowStatus(r.elab,r.venc)})};
 if(type==='materia')records.filter(r=>r.type==='recepcion'&&r.kind!=='materiales'&&r.estado!=='Anulado').forEach(r=>add({provider:r.proveedor,product:r.producto,lote:r.lote,loteInterno:r.loteInterno||r.lote||'',loteExterno:r.loteExterno||'',elab:r.fechaElaboracion||r.elaboracion||'',venc:r.fechaVencimiento||r.vencimiento||'',factura:r.documento||'',source:'Recepción'}));
 else records.filter(r=>r.type==='despacho'&&r.estado!=='Anulado').forEach(r=>(r.items||[]).forEach(it=>add({client:r.cliente,ov:r.ovNumero||'',factura:r.documentoFinal||r.documento||'',product:it.producto,lote:it.lote,loteInterno:it.loteInterno||it.lote||'',loteExterno:it.loteExterno||'',elab:it.elaboracion||'',venc:it.vencimiento||'',dispatched:r.estado==='Despachado',source:'Despacho'})));
 [...lifeLevantamientos].sort((a,b)=>String(b.updatedAt||b.createdAt||'').localeCompare(String(a.updatedAt||a.createdAt||'')))
.filter(r=>r.section===type||(type==='materia'&&r.section==='recepcion')).forEach(r=>add({provider:type==='materia'?r.clienteProveedor:'',client:type==='terminado'?r.clienteProveedor:'',product:r.producto,lote:r.loteInterno||r.loteExterno||'',loteInterno:r.loteInterno||'',loteExterno:r.loteExterno||'',elab:r.fechaElaboracion||'',venc:r.fechaVencimiento||'',factura:r.factura||'',source:r.section==='recepcion'?'Levantamiento recepción':'Levantamiento',id:r.id}));
 return rows.sort((a,b)=>(a.days??Infinity)-(b.days??Infinity));
}
function renderAttention(){const life=[...allLifeRows('materia'),...allLifeRows('terminado')],lr=life.filter(x=>x.alert).length,bl=records.filter(r=>r.estado==='Bloqueado').length,pe=records.filter(r=>r.estado==='Pendiente').length;$('#attention').innerHTML=`<span class="attention-chip ${lr?'alert':''}">Vida útil: ${life.length?`${lr} alerta(s)`:'Sin datos'}</span><span class="attention-chip ${bl?'alert':''}">Bloqueados: ${records.length?bl:'Sin datos'}</span><span class="attention-chip">Pendientes: ${records.length?pe:'Sin datos'}</span><span class="attention-chip">OV en bandeja: ${ovCache.length||'Sin datos'}</span>`}
function renderQualityReminders(){const host=$('#qualityReminders');if(!host)return;const rows=[];const life=[...allLifeRows('materia'),...allLifeRows('terminado')].filter(x=>x.alert);if(life.length)rows.push({tag:'Vida útil',text:`${life.length} producto(s) requieren revisión`,go:'vida',level:'alert'});const blocked=records.filter(r=>['Bloqueado','Rechazado'].includes(r.estado));if(blocked.length)rows.push({tag:'Lotes',text:`${blocked.length} lote(s) bloqueado(s) o rechazado(s)`,go:'bloqueados',level:'alert'});const pend=records.filter(r=>r.estado==='Pendiente');if(pend.length)rows.push({tag:'Registros',text:`${pend.length} registro(s) pendientes de cierre`,go:'registros'});if(ovCache.length)rows.push({tag:'Despachos',text:`${ovCache.length} OV disponibles en bandeja`,go:'despacho'});const localPending=qualityEvidence.filter(e=>!e.driveFileId);if(localPending.length)rows.push({tag:'Evidencias',text:`${localPending.length} evidencia(s) pendientes de respaldo`,go:'registros'});if(!rows.length){const hasData=records.length||requirements.length||lifeReports.length||lifeLevantamientos.length||generatedDocs.length||aqlInspections.length||ovCache.length||qualityEvidence.length;rows.push(hasData?{tag:'Hoy',text:'Sin acciones críticas pendientes para hoy',go:'home',level:'ok'}:{tag:'Datos',text:'Sin datos operacionales para mostrar',go:'home',level:'nodata'})}host.innerHTML=rows.map(r=>`<button class="reminder-row ${r.level||''}" data-go="${r.go}"><span class="reminder-dot"></span><b>${esc(r.tag)}</b><span>${esc(r.text)}</span><strong>Ver</strong></button>`).join('');$('#qualityReminderCount').textContent=rows[0].level==='ok'?'Al día':rows[0].level==='nodata'?'Sin datos':`${rows.length} pendiente(s)`;host.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));}

async function removeRecordEvidence(recordId,index){
 const record=records.find(r=>r.id===recordId),evidence=record?.evidencias?.[index];if(!record||!evidence)return;
 const reason=correctionReason('retirar evidencia');if(reason===null)return;
 if(!confirm('¿Retirar esta evidencia? La corrección quedará registrada en auditoría.'))return;
 try{requireWriteAccess()}catch(e){alert(e.message);return}
 if(evidence.driveFileId){const ev=qualityEvidence.find(x=>x.driveFileId===evidence.driveFileId&&x.entityCollection==='qualityRecords'&&String(x.entityId)===String(recordId));if(ev)await queueEvidenceRetirement(ev,reason)}
 if(evidence.localPhotoId)try{await rgPhotoDelete(evidence.localPhotoId)}catch(e){console.warn(e)}
 const retired={name:evidence.name||'',label:evidence.label||'',localPhotoId:evidence.localPhotoId||'',driveFileId:evidence.driveFileId||'',reason,removedAt:new Date().toISOString(),removedBy:currentUser?.email||''};
 record.evidencias.splice(index,1);record.evidenciasRetiradas=[...(record.evidenciasRetiradas||[]),retired];record.updatedAt=new Date().toISOString();record.updatedBy=currentUser?.email||'';
 local.set('acsa_records',records);
 if(currentUser){await enqueue(currentUser.uid,'qualityRecords',record.id,record);await enqueueAudit('qualityRecords',record.id,'retiro de evidencia',{evidenceName:evidence.name||'',evidenceLabel:evidence.label||'',reason});}
 renderRecords();pendingStatus();void flushPending();
}
async function openEvidenceItem(evidence){
 const blob=evidence?.localPhotoId?(await rgPhotoGet(evidence.localPhotoId))?.blob:await remoteBlobFromMeta(evidence);if(!blob){alert('La evidencia no está disponible en este equipo. Conecte Drive si necesita recuperar el respaldo remoto.');return}
 const url=URL.createObjectURL(blob);window.open(url,'_blank','noopener');setTimeout(()=>URL.revokeObjectURL(url),60000);
}
async function manageRecordEvidence(recordId){
 const record=records.find(r=>r.id===recordId);if(!record)return;const evidence=record.evidencias||[];
 if(!evidence.length){alert('Este registro no tiene evidencias activas.');return}
 const dlg=document.createElement('dialog');dlg.className='evidence-manager-dialog';dlg.innerHTML=`<div class="dialog-head"><div><b>Evidencias del registro</b><small>${esc(record.producto||record.cliente||record.proveedor||record.lote||record.id)}</small></div><button type="button" class="secondary" data-close>Cerrar</button></div><div class="evidence-manager-list">${evidence.map((e,i)=>`<article><div><b>${esc(e.label||'Evidencia')}</b><small>${esc(e.name||'archivo')}</small></div><div class="row"><button type="button" class="secondary" data-open="${i}">Ver</button><button type="button" class="danger-outline" data-remove="${i}">Retirar</button></div></article>`).join('')}</div><small class="muted">Retirar una evidencia exige motivo y deja trazabilidad. Los respaldos remotos no se borran silenciosamente.</small>`;document.body.appendChild(dlg);
 dlg.querySelector('[data-close]').onclick=()=>dlg.close();dlg.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openEvidenceItem(evidence[Number(b.dataset.open)]));dlg.querySelectorAll('[data-remove]').forEach(b=>b.onclick=async()=>{await removeRecordEvidence(recordId,Number(b.dataset.remove));dlg.close();dlg.remove();manageRecordEvidence(recordId)});dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.showModal();
}
function renderRecords(){const q=($('#searchInput')?.value||'').toLowerCase(),t=$('#filterType')?.value||'all';const list=records.filter(r=>(t==='all'||r.type===t)&&JSON.stringify(r).toLowerCase().includes(q));$('#recordsList').innerHTML=list.map(r=>{const label=r.type==='despacho'?(r.kind==='exportacion'?r.cliente||'Despacho':(r.ovNumero||r.cliente||'Despacho')):(r.producto||r.proveedor||'Recepción');return `<div class="record"><div><b>${esc(label)}</b><small>${esc(r.lote||r.cliente||r.proveedor||'')} · ${esc(r.createdAt?.slice(0,10)||'')}</small></div><div><b>${esc(r.estado||'')}</b><small>${r._pending?'Pendiente de sincronización':'Registro guardado'}${(r.evidencias||[]).some(e=>e.localOnly)?' · Fotos en este equipo':''}</small><button class="secondary evidencebtn" data-evidence="${r.id}">Evidencias ${(r.evidencias||[]).length}</button><button class="secondary pdfbtn" data-pdf="${r.id}">PDF</button></div></div>`}).join('')||'<div class="muted">Sin registros.</div>';$$('[data-evidence]').forEach(b=>b.onclick=()=>manageRecordEvidence(b.dataset.evidence));$$('[data-pdf]').forEach(b=>b.onclick=()=>makePdf(records.find(r=>r.id===b.dataset.pdf),false).catch(e=>alert('No se pudo generar el PDF: '+e.message)))}
$('#searchInput').oninput=renderRecords;$('#filterType').onchange=renderRecords;
async function retireRequirementEvidence(id){
 const req=requirements.find(r=>r.id===id);if(!req?.archivo)return;const reason=correctionReason('retirar FT / requisito');if(reason===null)return;if(!confirm('¿Retirar este archivo? La corrección quedará registrada en auditoría.'))return;
 try{requireWriteAccess()}catch(e){return alert(e.message)}
 const file=req.archivo;if(file.driveFileId){const ev=qualityEvidence.find(x=>x.entityCollection==='qualityRequirements'&&String(x.entityId)===String(id)&&x.driveFileId===file.driveFileId);if(ev)await queueEvidenceRetirement(ev,reason)}
 if(file.localPhotoId)try{await rgPhotoDelete(file.localPhotoId)}catch(e){console.warn(e)}
 req.archivoRetirado={name:file.name||'',driveFileId:file.driveFileId||'',reason,removedAt:new Date().toISOString(),removedBy:currentUser?.email||''};req.archivo=null;local.set('acsa_requirements',requirements);
 if(currentUser){await enqueue(currentUser.uid,'qualityRequirements',req.id,req);await enqueueAudit('qualityRequirements',req.id,'retiro de evidencia',{evidenceName:file.name||'',evidenceLabel:'FT / requisito',reason})}
 renderRequirements();pendingStatus();void flushPending();
}
function renderRequirements(){$('#reqList').innerHTML=requirements.map(r=>`<div class="record"><div><b>${esc(r.cliente)}</b><small>${esc(r.producto||'Todos los productos')} · Vida útil mínima ${esc(r.vidaMin||60)}%</small></div><div>${(r.archivo?.localPhotoId||r.archivo?.storageUploaded||r.archivo?.driveUrl||r.archivo?.url||r.archivo?.downloadURL||r.archivo?.downloadUrl||r.archivo?.storageUrl)?`<button type="button" class="secondary linkbtn" data-ft="${esc(r.id)}">Ver FT</button><button type="button" class="danger-outline" data-ft-remove="${esc(r.id)}">Retirar</button>`:''}</div></div>`).join('')||'<div class="muted">Aún no hay FT / requisitos cargados.</div>';$$('[data-ft]',$('#reqList')).forEach(b=>b.onclick=()=>openRequirementFile(b.dataset.ft).catch(e=>alert(e.message)));$$('[data-ft-remove]',$('#reqList')).forEach(b=>b.onclick=()=>retireRequirementEvidence(b.dataset.ft))}
function renderBlocked(){const list=records.filter(r=>['Bloqueado','Rechazado'].includes(r.estado));$('#blockedList').innerHTML=list.map(r=>{const key=r.kind==='exportacion'?(r.lote||'Registro'):(r.lote||r.ovNumero||'Registro');return `<div class="record"><div><b>${esc(key)}</b><small>${esc(r.producto||r.cliente||r.proveedor||'')}</small></div><b class="bad">${esc(r.estado)}</b></div>`}).join('')||'<div class="panel muted">No hay lotes bloqueados.</div>'}
function lifeTable(rows,kind){return `<div style="overflow:auto"><table class="life-table"><thead><tr><th>${kind==='materia'?'Proveedor':'Cliente'}</th><th>Producto</th><th>Lote interno / externo</th><th>Elaboración</th><th>Vencimiento</th><th>Vida útil restante</th><th>Estado</th><th>Origen</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.provider||r.client||'—')}</td><td>${esc(r.product||'')}</td><td>${esc(r.loteInterno||'—')} / ${esc(r.loteExterno||'—')}</td><td>${esc(r.elab||'Sin fecha')}</td><td>${esc(r.venc||'Sin fecha')}</td><td><b>${r.pct===null?'Sin cálculo':r.pct.toFixed(1)+'%'} · ${r.days===null?'Sin días calculados':r.days<0?Math.abs(r.days)+' días vencido':r.days+' días'}</b></td><td><span class="life-pill life-${esc(r.color||'gray')}">${esc(r.label)}</span>${r.missing?'<small>Faltan fechas</small>':''}</td><td>${esc(r.source)}${r.source==='Despacho'?(r.dispatched?' · Despachado':' · Salida no confirmada'):''}</td></tr>`).join('')||'<tr><td colspan="8">Sin registros para estos filtros.</td></tr>'}</tbody></table></div>`}
function filteredLifeRows(kind){const prefix=kind==='materia'?'raw':'finished',query=($('#'+prefix+'LifeSearch')?.value||'').trim().toLowerCase(),filter=$('#'+prefix+'LifeFilter')?.value||'all';return allLifeRows(kind).filter(r=>(filter==='all'||filter==='alert'&&r.alert||filter===r.status)&&[r.product,r.loteInterno,r.loteExterno,r.provider,r.client,r.factura].join(' ').toLowerCase().includes(query))}
function renderLifeSection(kind,searchId,filterId,tableId){const all=allLifeRows(kind),rows=filteredLifeRows(kind);$('#'+tableId).innerHTML=`<p>Al ${esc(today())} · ${rows.length} de ${all.length} registros · ${all.filter(r=>r.status==='expired').length} vencidos · ${all.filter(r=>['soon','today','orange'].includes(r.status)).length} próximos a vencer · ${all.filter(r=>r.missing||r.invalid).length} con fechas por revisar</p>`+lifeTable(rows,kind)}
function renderLife(){renderLifeSection('materia','rawLifeSearch','rawLifeFilter','rawLifeTable');renderLifeSection('terminado','finishedLifeSearch','finishedLifeFilter','finishedLifeTable')}
['rawLifeSearch','rawLifeFilter','finishedLifeSearch','finishedLifeFilter'].forEach(id=>$('#'+id)?.addEventListener('input',renderLife));
['rawLifeFilter','finishedLifeFilter'].forEach(id=>$('#'+id)?.addEventListener('change',renderLife));
function excelDate(date){if(!date)return '';const [y,m,d]=String(date).split('-');return y&&m&&d?`${d}-${m}-${y}`:String(date)}
function reportStamp(date){const pad=v=>String(v).padStart(2,'0');return {date:`${pad(date.getDate())}-${pad(date.getMonth()+1)}-${date.getFullYear()}`,time:`${pad(date.getHours())}-${pad(date.getMinutes())}`,year:date.getFullYear()}}
async function verifyPdfBlob(blob){if(!(blob instanceof Blob)||!blob.size||!blob.type||blob.type!=='application/pdf')return false;const head=await blob.slice(0,5).arrayBuffer();const bytes=new Uint8Array(head);const sig=String.fromCharCode(...bytes);return sig==='%PDF-'}
function downloadBlob(blob,filename){const mime=blob?.type||'application/octet-stream';const safe=blob instanceof Blob?blob:new Blob([blob],{type:mime});const url=URL.createObjectURL(safe),a=document.createElement('a');a.href=url;a.download=filename;a.type=mime;if(mime==='application/pdf')a.rel='noopener';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);if(driveToken)uploadBlobToDrive(safe,filename,filename).catch(error=>console.error('Drive backup',error))}
function dateLabelWithPads(d){return `${String(d.getDate()).padStart(2,'0')}-${String(d.getMonth()+1).padStart(2,'0')}-${d.getFullYear()}`}
function timeLabelWithPads(d){return `${String(d.getHours()).padStart(2,'0')}-${String(d.getMinutes()).padStart(2,'0')}-${String(d.getSeconds()).padStart(2,'0')}`}
function sanitizeNamePart(value=''){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'_').replace(/^_+|_+$/g,'')}
function dateForStorageParts(d){const year=d.getFullYear();const month=String(d.getMonth()+1).padStart(2,'0');return {year,month}}
function storageRootForModule(module){return {exportacion:`reportes/exportacion`,nacionales:`reportes/nacionales`,'vida-util':`reportes/vida-util`}[module]||`reportes/${module}`}
async function persistGeneratedDocument(blob,filename,module,documentType,contentType,extra={}){
 // Fecha de Chile (antes UTC: después de las 21:00 quedaba registrado el día siguiente).
 const now=new Date(),id=uid(),chileDate=today(),year=Number(chileDate.slice(0,4)),month=chileDate.slice(5,7);
 const localPhotoId=await rgPhotoPut(new File([blob],filename,{type:contentType}),id,'Documento');
 const meta={id,filename,module,documentType,fecha:chileDate,hora:timeLabelWithPads(now),usuario:currentUser?.displayName||currentUser?.email||'',cliente:extra.cliente||'',factura:extra.factura||'',storagePath:`${storageRootForModule(module)}/${year}/${month}/${filename}`,downloadUrl:'',localPhotoId,createdAt:now.toISOString(),createdBy:currentUser?.email||'',year,month};
 generatedDocs.unshift(meta);local.set('acsa_generated_docs',generatedDocs);renderGeneratedDocumentsHistory();
 if(currentUser&&canCurrentUserWrite()){await enqueue(currentUser.uid,'documentosGenerados',id,meta);void flushPending()}
 if(driveToken&&navigator.onLine){try{const remote=await uploadBlobToDrive(blob,filename,meta.storagePath);if(remote){meta.driveUrl=remote.webViewLink||'';local.set('acsa_generated_docs',generatedDocs);if(currentUser&&canCurrentUserWrite()){await enqueue(currentUser.uid,'documentosGenerados',id,meta);void flushPending()}}}catch(error){console.warn('Documento conservado en este equipo:',error)}}
 return meta;
}
async function downloadGenerated(id){
 const entry=generatedDocs.find(d=>d.id===id);if(!entry)return;
 const saved=entry.localPhotoId?await rgPhotoGet(entry.localPhotoId):null;
 if(saved?.blob){downloadBlob(saved.blob,entry.filename);return}
 const url=entry.downloadUrl||entry.driveUrl;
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
 const sheet=XLSX.utils.json_to_sheet(data,{header:['Fecha de control','Producto','Proveedor / Cliente','Documento / Factura','Lote interno','Lote externo','Elaboración','Vencimiento','Días restantes','Vida útil restante','Estado','Origen']});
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
 const html=`<!doctype html><html><head><meta charset="utf-8"><title>Vida útil · ${title}</title><style>body{font-family:Arial,sans-serif;color:#202428;padding:28px}h1{font-size:22px;margin:0}p{color:#667078}.head{border-bottom:3px solid #b08a32;padding-bottom:12px;margin-bottom:18px}.legend{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0 18px}.legend span{padding:5px 8px;border-radius:12px;border:1px solid #ccc;font-size:11px}table{width:100%;border-collapse:collapse;font-size:9px}th,td{border:1px solid #d7dadd;padding:6px;text-align:left;vertical-align:top}th{background:#f1f2f3}.green{background:#e8f6ee}.yellow{background:#fff6cc}.orange{background:#fff0dd}.red{background:#fde7e7}.gray{background:#eef0f1}.foot{margin-top:14px;font-size:9px;color:#667078}@media print{body{padding:0}@page{size:A4 landscape;margin:10mm}}</style></head><body><div class="head"><h1>ACC GLOBAL FOOD · VIDA ÚTIL</h1><p>${title} · Fecha de control ${control} · ${rows.length} registro(s)</p></div><div class="legend"><span class="green">Verde ≥60%</span><span class="yellow">Amarillo 30–&lt;60%</span><span class="orange">Naranjo &lt;30% y ≥30 días</span><span class="red">Rojo &lt;30 días o vencido</span><span class="gray">Gris fechas por revisar</span></div><table><thead><tr><th>Producto</th><th>Proveedor / Cliente</th><th>Documento</th><th>Lote interno</th><th>Lote externo</th><th>Elaboración</th><th>Vencimiento</th><th>Días</th><th>% VU</th><th>Estado</th><th>Origen</th></tr></thead><tbody>${rows.map(r=>`<tr class="${lifePdfEscape(r.color||'gray')}"><td>${lifePdfEscape(r.product)}</td><td>${lifePdfEscape(r.provider||r.client)}</td><td>${lifePdfEscape(r.factura)}</td><td>${lifePdfEscape(r.loteInterno)}</td><td>${lifePdfEscape(r.loteExterno)}</td><td>${lifePdfEscape(r.elab)}</td><td>${lifePdfEscape(r.venc)}</td><td>${r.days??''}</td><td>${r.pct===null?'':r.pct.toFixed(1)+'%'}</td><td>${lifePdfEscape(r.label)}</td><td>${lifePdfEscape(r.source)}</td></tr>`).join('')}</tbody></table><div class="foot">Reporte generado desde Quality Hub. Los filtros visibles al momento de exportar determinan los registros incluidos.</div><script>window.onload=()=>window.print()<\/script></body></html>`;
 const win=window.open('','_blank');if(!win){alert('El navegador bloqueó la vista de impresión.');return}win.document.open();win.document.write(html);win.document.close();
}
$('#exportRawLifePdf')?.addEventListener('click',()=>exportLifePdf('materia'));
$('#exportFinishedLifePdf')?.addEventListener('click',()=>exportLifePdf('terminado'));

// Semana ISO 8601 (lunes a domingo; la semana 1 contiene el primer jueves del año).
function isoWeekFromDate(date){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date||''));if(!m)return '';const dt=new Date(Date.UTC(+m[1],+m[2]-1,+m[3]));const day=dt.getUTCDay()||7;dt.setUTCDate(dt.getUTCDate()+4-day);const start=Date.UTC(dt.getUTCFullYear(),0,1);return `${dt.getUTCFullYear()}-S${Math.ceil(((dt-start)/86400000+1)/7)}`}
function normalizeSection(section){return section==='terminado'?'Producto terminado':(section==='recepcion'?'Recepciones':'Materia prima')}
function openLevantamientoDialog(section){const p=$('#lifePhotoDialog');if(!p)return;$('#lifePhotoForm [name="section"]').value=section||'materia';$('#lifePhotoForm [name="producto"]').value='';$('#lifePhotoForm [name="loteInterno"]').value='';$('#lifePhotoForm [name="loteExterno"]').value='';$('#lifePhotoForm [name="fechaElaboracion"]').value='';$('#lifePhotoForm [name="fechaVencimiento"]').value='';$('#lifePhotoForm [name="clienteProveedor"]').value='';$('#lifePhotoForm [name="paisOrigen"]').value='';$('#lifePhotoForm [name="fecha"]').value=today();$('#lifePhotoForm [name="hora"]').value=new Date().toTimeString().slice(0,5);$('#lifePhotoForm [name="semana"]').value=isoWeekFromDate(today());$('#lifePhotoForm [name="usuario"]').value=currentUser?.email||'local';$('#lifePhotoFiles').value='';if($('#lifeCameraFile'))$('#lifeCameraFile').value='';if($('#lifePhotoCount'))$('#lifePhotoCount').textContent='Sin fotografías seleccionadas.';$('#lifePhotoPreview').removeAttribute('src');$('#lifePhotoPreviewOpen').classList.add('hidden');$('#lifeAnalysisStatus').textContent='Sin lectura';$('#detectedLifeData').innerHTML='';p.showModal();}
async function compressImage(file){return new Promise((resolve,reject)=>{const url=URL.createObjectURL(file);const img=new Image();img.onload=()=>{const maxSide=1600,ratio=Math.min(1,maxSide/Math.max(img.width,img.height));const w=Math.max(1,Math.round(img.width*ratio)),h=Math.max(1,Math.round(img.height*ratio));const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,w,h);canvas.toBlob(blob=>{if(!blob){reject(new Error('No se pudo comprimir la imagen.'));return}const compressed=new File([blob],`${clean(file.name.replace(/\.[^/.]+$/,''))}_${Date.now()}.jpg`,{type:'image/jpeg',lastModified:Date.now()});resolve(compressed)},'image/jpeg',0.74);URL.revokeObjectURL(url)};img.onerror=reject;img.src=url})}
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
try{const id=uid();const payload={id,section:d.section,producto:d.producto,loteInterno:d.loteInterno||'',loteExterno:d.loteExterno||'',fechaElaboracion:d.fechaElaboracion||'',fechaVencimiento:d.fechaVencimiento||'',clienteProveedor:d.clienteProveedor||'',paisOrigen:d.paisOrigen||'',fecha:d.fecha,hora:d.hora,semana:d.semana||isoWeekFromDate(d.fecha),usuario:d.usuario||currentUser?.email||'local',fotos:[],createdAt:new Date().toISOString(),createdBy:currentUser?.email||'local'};
payload.fotos=files.length?await uploadLevantamientoPhotos(files,d.section,id,d.producto,d.loteInterno||d.loteExterno||'',d.fecha):[];
await enqueue(currentUser.uid,'vidaUtilLevantamientos',id,lifeCloudPayload(payload));
await enqueueAudit('vidaUtilLevantamientos',id,'creación');
lifeLevantamientos.unshift({...payload,_pending:true});
try{local.set('acsa_life_levantamientos',lifeLevantamientos)}catch(error){console.warn('Levantamiento recuperable desde la cola local.',error)}
renderLife();renderAttention();renderLevantamientoHistory();pendingStatus();void flushPending();void syncLifeMedia(lifeLevantamientos[0]);
const photos=payload.fotos.length?' Las fotografías quedaron guardadas localmente y su respaldo remoto se intentará sin bloquear este guardado.':' Sin fotografías.';
alert('Levantamiento guardado en este equipo. Pendiente de confirmación en Firebase.'+photos);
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
  const sheet=window.XLSX.utils.json_to_sheet(data);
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
 if(currentUser){await enqueue(currentUser.uid,'vidaUtilLevantamientos',id,{id,deleted:true,deletedAt:new Date().toISOString(),deletedBy:currentUser.email||'',deleteReason:reason});await enqueueAudit('vidaUtilLevantamientos',id,'retiro de registro por corrección',{reason,recordSnapshot:{producto:item.producto||'',loteInterno:item.loteInterno||'',loteExterno:item.loteExterno||'',fecha:item.fecha||'',photos:(item.fotos||[]).map(p=>({name:p.name||'',localPhotoId:p.localPhotoId||'',driveFileId:p.driveFileId||''}))}});}
 renderLife();renderAttention();renderLevantamientoHistory();void flushPending();
}
async function deleteLifePhoto(recordId,index){
 const item=lifeLevantamientos.find(x=>x.id===recordId),photo=item?.fotos?.[index];if(!item||!photo)return;
 const reason=correctionReason('retirar fotografía');if(reason===null)return;
 if(!confirm('¿Retirar esta fotografía? La evidencia quedará identificada como retirada en la auditoría.'))return;
 try{requireWriteAccess()}catch(e){alert(e.message);return}
 await markLifeEvidenceRemoved(item,photo,reason);
 item.fotos.splice(index,1);item.updatedAt=new Date().toISOString();item.updatedBy=currentUser?.email||'local';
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
    updatedAt:new Date().toISOString()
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
  alert('Levantamiento actualizado en este equipo. Pendiente de confirmación en Firebase.');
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
  if(!files.length){grid.innerHTML=`<div class="no-img muted">${missing?'Las fotografías están guardadas en otro equipo o en Drive; no están disponibles aquí.':'Sin fotos'}</div>`;caption.textContent='';img.removeAttribute('src');dialog.showModal();return;}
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
 const operational=records.filter(r=>JSON.stringify(r).toLowerCase().includes(q));
 const life=lifeLevantamientos.filter(r=>[r.loteInterno,r.loteExterno,r.producto,r.clienteProveedor].join(' ').toLowerCase().includes(q));
 const lifeRows=[...allLifeRows('materia'),...allLifeRows('terminado')].filter(r=>[r.loteInterno,r.loteExterno,r.lote,r.product].join(' ').toLowerCase().includes(q));
 const poolTrace=pools.trace?.(raw)||[];
 const opHtml=operational.map(r=>{const traceKey=r.kind==='exportacion'?(r.lote||r.id||''):(r.ovNumero||r.lote||'');return `<div class="record"><div><b>${esc(r.type)} · ${esc(traceKey)}</b><small>${esc(r.producto||r.cliente||r.proveedor||'')} · ${esc(r.estado||'')}</small></div></div>`}).join('');
 const seen=new Set(),lifeHtml=lifeRows.filter(r=>{const k=[r.product,r.loteInterno,r.loteExterno,r.elab,r.venc].join('|');if(seen.has(k))return false;seen.add(k);return true}).map(r=>`<div class="record"><div><b>Vida útil · ${esc(r.product||'Producto')}</b><small>Lote interno ${esc(r.loteInterno||'—')} · externo ${esc(r.loteExterno||'—')} · vence ${esc(r.venc||'sin fecha')}</small></div><span class="life-pill life-${esc(r.color||'gray')}">${r.pct===null?'Sin cálculo':r.pct.toFixed(1)+'%'} · ${esc(r.label)}</span></div>`).join('');
 const photoHtml=life.filter(x=>!lifeRows.some(r=>r.id===x.id)).map(r=>`<div class="record"><div><b>Levantamiento · ${esc(r.producto||'Producto')}</b><small>${esc(r.loteInterno||r.loteExterno||'')} · ${esc(r.fecha||'')} · ${(r.fotos||[]).length} evidencia(s)</small></div></div>`).join('');
 const poolHtml=poolTrace.map(p=>`<div class="record"><div><b>Piscinas · Piscina ${esc(p.pool)}</b><small>${p.loads.map(x=>`Lote ${esc(x.lote||'—')} · ${esc(x.productor||'')}`).join(' | ')||'Sin carga identificada'}</small><small>Etapa: ${esc(p.stage||'sin control')} · Madre: ${esc(p.mother||'—')} · Hijas: ${esc((p.children||[]).join(', ')||'—')}</small></div><div><small>Salidas: ${esc((p.outputs||[]).map(x=>x.kilos?x.kilos+' kg':'').filter(Boolean).join(', ')||'—')}</small></div></div>`).join('');
 const total=operational.length+lifeRows.length+poolTrace.length;
 $('#traceResult').innerHTML=`<div class="trace-summary"><b>Trazabilidad del lote: ${esc(raw)}</b><span>${operational.length} registro(s) operativo(s) · ${lifeRows.length} vida útil · ${poolTrace.length} piscina(s)</span></div>${total?opHtml+poolHtml+lifeHtml+photoHtml:'<div class="muted">Sin coincidencias.</div>'}`;
});

async function currentPdfRecord(type){const f=type==='recepcion'?$('#recepcionForm'):$('#despachoForm'),d=formPlain(f);if(type==='despacho'){d.items=itemData();if(d.kind==='exportacion'){stripExportOvFields(d);d.controlPesos=weightData();}const evidencias=[];const add=async(input,label,section='',item='')=>{for(const file of [...(input?.files||[])]){const prepared=await prepareRgPhoto(file);evidencias.push({name:prepared.name,type:prepared.type,size:prepared.size,label,section,item,previewData:await fileToDataUrl(prepared)})}};await add($('#despachoForm [name="fotos"]'),'Evidencia general');for(const [name,label] of [['fotosCondiciones','Condiciones de transporte'],['fotosCargaAprobada','Carga aprobada'],['fotosCargaObservada','Carga observada / acción tomada'],['fotosControlPeso','Control de peso / estiba'],['fotosOtros','Otros / observaciones']])await add($(`#despachoForm [name="${name}"]`),label,name);for(const [i,el] of $$('#items .item').entries())await add($('[data-f="etiqueta"]',el),'Etiqueta','',i+1);return {id:'VISTA_PREVIA',type,...d,lifeException,createdAt:new Date().toISOString(),evidencias}}return {id:'VISTA_PREVIA',type,...d,lifeException,createdAt:new Date().toISOString(),evidencias:[]}}
const pdfError=e=>alert('No se pudo generar el PDF: '+(e?.message||e));
$$('.preview-current').forEach(b=>b.onclick=async()=>{try{await makePdf(await currentPdfRecord(b.dataset.type),true)}catch(e){pdfError(e)}});$$('.download-current').forEach(b=>b.onclick=async()=>{try{await makePdf(await currentPdfRecord(b.dataset.type),false)}catch(e){pdfError(e)}});$('#closePreview').onclick=()=>$('#previewDialog').close();
async function imageData(url){const r=await fetch(url),b=await r.blob();return new Promise((ok,no)=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.onerror=no;fr.readAsDataURL(b)})}
async function evidenceImageData(ev){if(ev.previewData)return ev.previewData;if(ev.localPhotoId){const saved=await rgPhotoGet(ev.localPhotoId);if(saved?.blob)return fileToDataUrl(saved.blob)}const remote=await remoteBlobFromMeta(ev);if(remote)return fileToDataUrl(remote);throw new Error('Fotografía no disponible en este equipo.')}
async function makePdf(r,preview=false){
  if(!r)return;
  if(!window.jspdf?.jsPDF){alert('No se ha cargado la herramienta PDF. Abra la aplicación con conexión una vez antes de usarla sin internet.');return}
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
    section('1. IDENTIFICACIÓN');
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
      row4([['Código',it.codigo],['Producto',it.producto],['Lote',it.lote],['Cantidad',it.cantidad]]);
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

setReceptionKind('materiales');setDispatchKind('nacional');setDefaultDates();renderAll();


async function renderPendingUsers(){
 const host=$('#pendingUsersList');if(!host)return;if(String(currentRole)!=='administrador'){host.innerHTML='<p>Acceso reservado al administrador.</p>';return}
 host.innerHTML='<p>Cargando solicitudes…</p>';
 try{const snap=await getDocs(collection(db,'solicitudesAcceso'));const rows=snap.docs.map(d=>({id:d.id,...d.data()})).filter(x=>x.estado==='pendiente');
 if(!rows.length){host.innerHTML='<div class="empty-state">No hay solicitudes pendientes.</div>';return}
 host.innerHTML=rows.map(x=>`<div class="user-request"><div><b>${esc(x.nombre||'Sin nombre')}</b><span>${esc(x.email||'')}</span></div><select data-role="${x.id}"><option value="calidad">Calidad</option><option value="consulta">Consulta</option><option value="jefatura">Jefatura</option></select><button class="primary" data-approve="${x.id}">Aprobar</button><button class="secondary" data-reject="${x.id}">Rechazar</button></div>`).join('');
 host.querySelectorAll('[data-approve]').forEach(btn=>btn.onclick=async()=>{const x=rows.find(r=>r.id===btn.dataset.approve),role=host.querySelector(`[data-role="${x.id}"]`).value;if(!x?.email)return;btn.disabled=true;try{await setDoc(doc(db,'usuariosAutorizados',x.email.toLowerCase()),{email:x.email.toLowerCase(),nombre:x.nombre||'',activo:true,rol:role,approvedAt:serverTimestamp(),approvedBy:currentUser.email});await setDoc(doc(db,'solicitudesAcceso',x.id),{...x,estado:'aprobado',rol:role,updatedAt:serverTimestamp(),approvedBy:currentUser.email});await renderPendingUsers()}catch(e){alert(`No se pudo aprobar: ${e.code||e.message}`);btn.disabled=false}});
 host.querySelectorAll('[data-reject]').forEach(btn=>btn.onclick=async()=>{const x=rows.find(r=>r.id===btn.dataset.reject);if(!x)return;await setDoc(doc(db,'solicitudesAcceso',x.id),{...x,estado:'rechazado',updatedAt:serverTimestamp(),approvedBy:currentUser.email});await renderPendingUsers()});
 }catch(e){host.innerHTML=`<p class="msg">No se pudieron cargar solicitudes: ${esc(e.code||e.message)}</p>`}
}
$('#refreshUsersBtn')?.addEventListener('click',renderPendingUsers);

if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(error=>console.warn('Inicio sin conexión no disponible:',error));
