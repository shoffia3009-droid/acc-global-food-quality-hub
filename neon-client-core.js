import {explainServerError} from './server-errors.js';
export function encodeData(value){
 if(value instanceof Date)return {__acsaTimestamp:value.toISOString()};
 if(value&&typeof value.toDate==='function'&&typeof value.seconds==='number'){const frac=String(value.nanoseconds||0).padStart(9,'0').replace(/0+$/,'').padEnd(3,'0');return {__acsaTimestamp:new Date(value.seconds*1000).toISOString().replace('.000Z','.'+frac+'Z')};}
 if(Array.isArray(value))return value.map(encodeData);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([,v])=>v!==undefined).map(([k,v])=>[k,encodeData(v)]));
 return value;
}
export class NeonClient{
 constructor({baseUrl,user,fetcher=fetch,trustedOidc=false}){this.baseUrl=baseUrl;this.trustedOidc=trustedOidc;this.user=user;this.fetcher=fetcher.bind(globalThis);this.versions=new Map();}
 identity(){const user=this.user();if(!user?.uid)throw Object.assign(new Error('Inicie sesión para consultar los datos.'),{code:'unauthenticated'});return user;}
 key(collection,id){return this.identity().uid+'/'+collection+'/'+id;}
 remember(collection,document){this.versions.set(this.key(collection,document.id),document.version);}
 async request(path,options={},binary=false){
  const user=this.identity(),token=await user.getIdToken();
  let response;try{response=await this.fetcher(new URL(path,this.baseUrl),{...options,headers:{authorization:'Bearer '+token,...(this.trustedOidc?{'x-vercel-trusted-oidc-idp-token':token}:{}),...(options.body?{'content-type':'application/json'}:{}),...options.headers},cache:'no-store',redirect:'error'});}catch(error){const info=explainServerError('',0);throw Object.assign(new Error(info.texto),{code:'unavailable',status:0,serverMessage:String(error?.message||error),hint:info.hacer,cause:error});}
  if(!response.ok){let data={};try{data=await response.json();}catch{}const code=response.status===409?'failed-precondition':response.status===403?'permission-denied':response.status===401?'unauthenticated':response.status===400?'invalid-argument':'unavailable';const info=explainServerError(data.error,response.status);throw Object.assign(new Error(info.texto),{code,status:response.status,serverMessage:String(data.error||''),hint:info.hacer});}
  return binary?response:response.json();
 }
 async get(collection,id){const result=await this.request('/api/data/'+encodeURIComponent(collection)+'/'+encodeURIComponent(id));if(result.document)this.remember(collection,result.document);else this.versions.set(this.key(collection,id),0);return result.document;}
 async list(collection,filtro=''){
  // Lectura incremental: la primera vez trae todo; después solo lo nuevo o cambiado (con 2 min de margen). No hay borrados.
  // filtro: «modulo=x&familias=a,b» opcional (solo piscinasEventos); cada filtro guarda su propia caché.
  this._inc??=new Map();const ck=collection+(filtro?'?'+filtro:'');const c=this._inc.get(ck);
  const since=c?.at?new Date(Date.parse(c.at)-120000).toISOString():null;
  let after=null;const got=[];
  do{const qs=[filtro,after?'after='+encodeURIComponent(after):'',since?'since='+encodeURIComponent(since):''].filter(Boolean).join('&');const page=await this.request('/api/data/'+encodeURIComponent(collection)+(qs?'?'+qs:''));for(const doc of page.documents){this.remember(collection,doc);got.push(doc);}if(page.next&&page.next===after)throw new Error('La paginación no avanzó.');after=page.next;}while(after);
  const docs=since&&c?c.docs:new Map();for(const d of got)docs.set(d.id,d);
  let at=since&&c?c.at:null;for(const d of got)if(d.u&&(!at||d.u>at))at=d.u;
  if(!since&&got.some(d=>!d.u))at=null;
  this._inc.set(ck,{docs,at});
  return [...docs.values()];
 }
 async commit(operations,checks=[]){
  const owner=this.identity().uid;
  for(const op of operations)if(!this.versions.has(this.key(op.collection,op.id)))await this.get(op.collection,op.id);
  if(this.identity().uid!==owner)throw Object.assign(new Error('La sesión cambió durante el guardado.'),{code:'unauthenticated'});
  const wire=operations.map(op=>({...op,data:encodeData(op.data),version:this.versions.get(this.key(op.collection,op.id))}));
  let result;try{result=await this.request('/api/data/commit',{method:'POST',body:JSON.stringify({operations:wire,checks})});}catch(error){if(error.status===409)await Promise.allSettled(operations.map(op=>this.get(op.collection,op.id)));throw error;}
  for(const doc of result.documents)this.remember(doc.collection,doc);return result;
 }
 async upload(path,blob,{parentCollection,parentId,name}={}){
  if(!parentCollection||!parentId)throw new Error('El archivo debe estar vinculado a un registro guardado.');
  const buffer=await blob.arrayBuffer(),digest=await crypto.subtle.digest('SHA-256',buffer),sha256=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  const bytes=new Uint8Array(buffer),chunkSize=262144;
  const {file}=await this.request('/api/files',{method:'POST',body:JSON.stringify({parentCollection,parentId:String(parentId),filename:name||blob.name||path.split('/').at(-1)||'archivo',contentType:blob.type||'application/octet-stream',storagePath:path,size:blob.size,sha256,chunkCount:Math.ceil(blob.size/chunkSize)})});
  if(file.status!=='complete'){
   for(let offset=0,index=0;offset<bytes.length;offset+=chunkSize,index++){
    const part=bytes.subarray(offset,offset+chunkSize);let raw='';for(let start=0;start<part.length;start+=8192)raw+=String.fromCharCode(...part.subarray(start,start+8192));
    await this.request('/api/files/'+file.id+'/parts/'+index,{method:'PUT',body:JSON.stringify({base64:btoa(raw)})});
   }
  }
  const result=await this.request('/api/files/'+file.id+'/complete',{method:'POST',body:'{}'});if(result.sha256!==sha256||result.size!==blob.size)throw new Error('La huella del archivo no coincide.');return result.storageRef;
 }
 async download(reference){const legacy=reference.startsWith('legacy:'),id=reference.slice(reference.indexOf(':')+1);if(!legacy&&!reference.startsWith('neon:'))throw new Error('Referencia de archivo no reconocida.');const response=await this.request('/api/files/'+(legacy?'legacy/':'')+encodeURIComponent(id),{},true);const blob=await response.blob(),expected=response.headers.get('x-acsa-sha256');if(!expected)throw new Error('El servidor no confirmó la huella del archivo.');const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()),actual=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');if(actual!==expected)throw new Error('El contenido descargado no coincide con su huella.');return blob;}
}
