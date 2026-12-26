import * as sdk from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';
import {getAuth} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js';
import {NeonClient} from './neon-client-core.js';
const control=new Set(['usuariosAutorizados','solicitudesAcceso']);
const clients=new WeakMap();
function client(db){if(!clients.has(db)){const configured=window.ACSA_API_BASE_URL;if(!configured)throw new Error('Falta configurar el servicio de datos.');const base=new URL(configured,location.href);if(base.protocol!=='https:'&&base.origin!==location.origin)throw new Error('El servicio de datos requiere HTTPS.');clients.set(db,new NeonClient({baseUrl:base.href,trustedOidc:window.ACSA_API_TRUSTED_OIDC===true,user:()=>getAuth(db.app).currentUser}));}return clients.get(db);}
function identity(ref){const parts=ref.path.split('/');return {collection:parts.slice(0,-1).join('/'),id:parts.at(-1)};}
const isControl=ref=>control.has(ref.path.split('/')[0]);
function revive(value){if(Array.isArray(value))return value.map(revive);if(value&&typeof value==='object'){if(typeof value.__acsaTimestamp==='string'){const ms=Date.parse(value.__acsaTimestamp),seconds=Math.floor(ms/1000),fraction=(value.__acsaTimestamp.match(/\.(\d+)Z$/)||[])[1]||'';return new sdk.Timestamp(seconds,Number(fraction.padEnd(9,'0').slice(0,9)));}return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,revive(v)]));}return value;}
function firebaseValue(value){if(Array.isArray(value))return value.map(firebaseValue);if(value&&typeof value==='object'){if(value.__acsaServerTimestamp===true)return sdk.serverTimestamp();if(typeof value.toDate==='function')return value;return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,firebaseValue(v)]));}return value;}
function snapshot(ref,document){return {id:ref.id,ref,metadata:{fromCache:false,hasPendingWrites:false},exists:()=>Boolean(document),data:()=>document?revive(document.data):undefined,get:key=>document?revive(document.data[key]):undefined};}
export const getFirestore=sdk.getFirestore,collection=sdk.collection,doc=sdk.doc,Timestamp=sdk.Timestamp;
export const serverTimestamp=()=>({__acsaServerTimestamp:true});
export async function getDoc(ref){if(isControl(ref))return sdk.getDocFromServer(ref);const {collection,id}=identity(ref);return snapshot(ref,await client(ref.firestore).get(collection,id));}
export const getDocFromServer=getDoc;
// Lista filtrada en el servidor (solo piscinasEventos): filtro «modulo=x&familias=a,b».
export async function getDocsFiltrado(ref,filtro){if(isControl(ref))throw new Error('Filtro no disponible.');const docs=await client(ref.firestore).list(ref.path,filtro);return docs.map(d=>({...snapshot(sdk.doc(ref.firestore,ref.path,d.id),d).data(),id:d.id}));}
export async function getDocs(ref){if(isControl(ref))return sdk.getDocs(ref);const docs=await client(ref.firestore).list(ref.path);const snapshots=docs.map(d=>snapshot(sdk.doc(ref.firestore,ref.path,d.id),d));return {docs:snapshots,size:snapshots.length,empty:!snapshots.length,metadata:{fromCache:false,hasPendingWrites:false},forEach:fn=>snapshots.forEach(fn)};}
export async function setDoc(ref,data,options={}){if(isControl(ref))return sdk.setDoc(ref,firebaseValue(data),options);const {collection,id}=identity(ref);await client(ref.firestore).commit([{op:'set',collection,id,data,merge:options.merge===true}]);}
export function writeBatch(db){const operations=[];return {set(ref,data,options={}){if(isControl(ref))throw new Error('Los perfiles de acceso se administran por separado.');operations.push({op:'set',...identity(ref),data,merge:options.merge===true});return this;},delete(){throw Object.assign(new Error('Los registros auditados se conservan; use la anulación.'),{code:'permission-denied'});},async commit(){return client(db).commit(operations);}};}
// The only Firestore transaction retained by the application is registration of
// an authorized access profile. Business writes use the audited Neon commit API.
export const runTransaction=(db,work,options)=>sdk.runTransaction(db,transaction=>work({get:ref=>{if(!isControl(ref))throw new Error('Transacción de perfil inválida.');return transaction.get(ref);},set:(ref,data,opts)=>{if(!isControl(ref))throw new Error('Transacción de perfil inválida.');transaction.set(ref,firebaseValue(data),opts);},update:(ref,data)=>{if(!isControl(ref))throw new Error('Transacción de perfil inválida.');transaction.update(ref,firebaseValue(data));}}),options);
export function onSnapshot(ref,next,error){if(isControl(ref))return sdk.onSnapshot(ref,next,error);let stopped=false,busy=false;const run=async()=>{if(stopped||busy)return;busy=true;try{const snap=await getDocs(ref);if(!stopped)next(snap);}catch(e){if(!stopped)error?.(e);}finally{busy=false;}};void run();const timer=setInterval(run,15000);return ()=>{stopped=true;clearInterval(timer);};}
export const uploadNeonFile=(path,blob,meta)=>client(getFirestore()).upload(path,blob,meta);
export const downloadNeonFile=reference=>client(getFirestore()).download(reference);
