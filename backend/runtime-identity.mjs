import {AsyncLocalStorage} from 'node:async_hooks';
import {IdentityPoolClient} from 'google-auth-library';
import {applicationDefault,cert} from 'firebase-admin/app';
const requestIdentity=new AsyncLocalStorage();
export function withRuntimeIdentity(req,work){
  return requestIdentity.run({oidcToken:req.headers['x-vercel-oidc-token']},work);
}
export function runtimeCredential(){
  const audience=process.env.GCP_WORKLOAD_IDENTITY_AUDIENCE;
  const email=process.env.GCP_SERVICE_ACCOUNT_EMAIL;
  if(audience||email){
    if(!audience||!email)throw new Error('Incomplete Google workload identity configuration');
    if(!/^\/\/iam\.googleapis\.com\/projects\/\d+\/locations\/global\/workloadIdentityPools\/[a-z0-9-]+\/providers\/[a-z0-9-]+$/.test(audience))throw new Error('Invalid workload identity audience');
    if(!/^[a-z0-9-]+@recepciones-despachos\.iam\.gserviceaccount\.com$/.test(email))throw new Error('Unexpected runtime service account');
    const client=new IdentityPoolClient({
      audience,subject_token_type:'urn:ietf:params:oauth:token-type:jwt',
      token_url:'https://sts.googleapis.com/v1/token',
      service_account_impersonation_url:'https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/'+email+':generateAccessToken',
      scopes:['https://www.googleapis.com/auth/cloud-platform'],
      subject_token_supplier:{async getSubjectToken(){
        const token=requestIdentity.getStore()?.oidcToken;
        if(typeof token!=='string'||!token)throw new Error('Vercel runtime identity unavailable');
        return token;
      }}
    });
    return {async getAccessToken(){
      const {token}=await client.getAccessToken();
      if(!token)throw new Error('Google workload token unavailable');
      return {access_token:token,expires_in:Math.max(1,Math.floor(((client.credentials.expiry_date||Date.now()+300000)-Date.now())/1000))};
    }};
  }
  if(process.env.VERCEL)throw new Error('Vercel backend requires workload identity configuration');
  return process.env.FIREBASE_SERVICE_ACCOUNT_JSON?cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)):applicationDefault();
}
export async function readAuthorizedProfile(credential,email){
  const {access_token}=await credential.getAccessToken();
  const path='https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(process.env.FIREBASE_PROJECT_ID)+'/databases/(default)/documents/usuariosAutorizados/'+encodeURIComponent(email);
  const response=await fetch(path,{headers:{authorization:'Bearer '+access_token},signal:AbortSignal.timeout(10000),redirect:'error'});
  if(response.status===404)return null;
  if(!response.ok)throw Object.assign(new Error('Authorization service unavailable'),{status:503});
  const {fields={}}=await response.json();
  return {email:fields.email?.stringValue,uid:fields.uid?.stringValue,activo:fields.activo?.booleanValue,rol:fields.rol?.stringValue};
}

export async function readMigrationSource(credential,query){
 if(process.env.ACSA_MIGRATION_READ_ENABLED!=='true'||process.env.VERCEL_ENV!=='preview')throw Object.assign(new Error('Not found'),{status:404});
 const kind=query.get('kind'),relative=query.get('path')||'';
 const pieces=relative?relative.split('/'):[];
 if(pieces.some(p=>!p||p==='.'||p==='..'||p.length>500||/[\u0000-\u001f]/.test(p))||!['collections','documents'].includes(kind)||(kind==='collections'&&pieces.length%2!==0)||(kind==='documents'&&pieces.length%2!==1))throw Object.assign(new Error('Invalid source path'),{status:400});
 const readTime=query.get('readTime');
 if(!readTime||!Number.isFinite(Date.parse(readTime))||Date.parse(readTime)>Date.now()+5000||Date.parse(readTime)<Date.now()-3600000)throw Object.assign(new Error('Invalid snapshot time'),{status:400});
 const base='https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(process.env.FIREBASE_PROJECT_ID)+'/databases/(default)/documents';
 const path=pieces.map(encodeURIComponent).join('/');
 const {access_token}=await credential.getAccessToken();
 const pageToken=query.get('pageToken')||undefined;
 let url=base+(path?'/'+path:'');
 let options={headers:{authorization:'Bearer '+access_token},redirect:'error',signal:AbortSignal.timeout(20000)};
 if(kind==='collections'){
  url+=':listCollectionIds';options={...options,method:'POST',headers:{...options.headers,'content-type':'application/json'},body:JSON.stringify({readTime,pageSize:1000,...(pageToken?{pageToken}:{})})};
 }else{
  const pageSize=['qualityFiles','systemCatalog','usuariosAutorizados'].includes(relative)?100:2;
  url+='?'+new URLSearchParams({readTime,pageSize:String(pageSize),showMissing:'true',...(pageToken?{pageToken}:{})});
 }
 const response=await fetch(url,options);
 if(!response.ok)throw Object.assign(new Error('Source read failed ('+response.status+')'),{status:503});
 return response.json();
}
