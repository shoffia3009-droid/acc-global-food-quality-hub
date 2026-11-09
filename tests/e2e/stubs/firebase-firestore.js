// Stub de Firestore para colecciones de control (usuariosAutorizados, solicitudesAcceso). Datos en window.__QH_MOCK.control.
export class Timestamp{constructor(s,n=0){this.seconds=s;this.nanoseconds=n;}toDate(){return new Date(this.seconds*1000+this.nanoseconds/1e6);}toMillis(){return this.seconds*1000+Math.floor(this.nanoseconds/1e6);}static now(){return Timestamp.fromDate(new Date());}static fromDate(d){const ms=d.getTime();return new Timestamp(Math.floor(ms/1000),(ms%1000)*1e6);}static fromMillis(ms){return Timestamp.fromDate(new Date(ms));}}
const store=()=>(window.__QH_MOCK.control ||= {});
export const getFirestore=app=>({app,type:'firestore'});
export const doc=(db,...p)=>{const path=p.join('/');return {firestore:db,path,id:path.split('/').at(-1),type:'document'};};
export const collection=(db,...p)=>{const path=p.join('/');return {firestore:db,path,id:path.split('/').at(-1),type:'collection'};};
const snap=ref=>{const d=store()[ref.path];return {id:ref.id,ref,exists:()=>Boolean(d),data:()=>d?{...d}:undefined,get:k=>d?.[k],metadata:{fromCache:false}};};
export async function getDocFromServer(ref){return snap(ref);}export const getDoc=getDocFromServer;
export async function getDocs(ref){const docs=Object.keys(store()).filter(k=>k.startsWith(ref.path+'/')&&!k.slice(ref.path.length+1).includes('/')).map(k=>snap(doc(ref.firestore,k)));return {docs,size:docs.length,empty:!docs.length,forEach:f=>docs.forEach(f)};}
const clean=v=>v&&v.__ts?Timestamp.now():v;
export async function setDoc(ref,data,opt={}){const prev=opt.merge?store()[ref.path]||{}:{};store()[ref.path]={...prev,...Object.fromEntries(Object.entries(data).map(([k,v])=>[k,clean(v)]))};}
export const serverTimestamp=()=>({__ts:true});
export function onSnapshot(ref,next){setTimeout(async()=>next(ref.type==='collection'?await getDocs(ref):snap(ref)),0);return ()=>{};}
export async function runTransaction(db,work){return work({get:async r=>snap(r),set:(r,d,o)=>setDoc(r,d,o),update:(r,d)=>setDoc(r,d,{merge:true})});}
