import fs from 'node:fs';
import {createRequire} from 'node:module';
import {isDeepStrictEqual} from 'node:util';

const require=createRequire(import.meta.url);
const projectId='recepciones-despachos';
const version='NCH44-ISO2859-1-v2-20261008';
const checksum='507f31ace047b30d20678147e63809223d97526661468be9ac404e6ddc4f8521';
const catalog=JSON.parse(fs.readFileSync(new URL('./aql-catalog.json',import.meta.url),'utf8'));
const entries=[];

for(const [rangeKey,range] of Object.entries(catalog.ranges)){
 for(const level of ['I','II','III','S-1','S-2','S-3','S-4']){
  for(const type of ['Normal','Rigurosa','Reducida']){
   const letter=range[level];
   const plans=catalog.plans[type][letter];
   const id=`nch44-plan-${type}-${level}-${rangeKey}`;
   entries.push({id,data:{kind:'nch44-plan-set',version,checksum,type,level,rangeKey,minLot:range.min,maxLot:range.max,letter,plans}});
  }
 }
}

let created=0;
let existingCount=0;
let existingVerified=false;
let errorCount=0;
let authMechanism='sesión local de Firebase CLI; fallback a ADC';

function errorMessage(error){
 return error instanceof Error?error.message:String(error);
}

async function getAccessToken(){
 const cliAuth=require('firebase-tools/lib/auth');
 const cliScopes=require('firebase-tools/lib/scopes');
 const account=cliAuth.getGlobalDefaultAccount();

 if(account?.tokens?.refresh_token){
  try{
   const tokens=await cliAuth.getAccessToken(account.tokens.refresh_token,[cliScopes.CLOUD_PLATFORM]);
   if(tokens?.access_token){
    authMechanism='sesión de Firebase CLI';
    return tokens.access_token;
   }
   throw new Error('Firebase CLI no devolvió un access token.');
  }catch(cliError){
   const cliMessage=errorMessage(cliError);
   try{
    const {GoogleAuth}=require('google-auth-library');
    const googleAuth=new GoogleAuth({scopes:[cliScopes.CLOUD_PLATFORM]});
    const client=await googleAuth.getClient();
    const result=await client.getAccessToken();
    if(result.token){
     authMechanism='Application Default Credentials (ADC)';
     return result.token;
    }
    throw new Error('ADC no devolvió un access token.');
   }catch(adcError){
    throw new Error(`No se pudo autenticar con Firebase CLI (${cliMessage}) ni con ADC (${errorMessage(adcError)}). Reautentica la sesión local con "firebase login --reauth" o configura ADC fuera del proyecto.`);
   }
  }
 }

 try{
  const {GoogleAuth}=require('google-auth-library');
  const googleAuth=new GoogleAuth({scopes:[cliScopes.CLOUD_PLATFORM]});
  const client=await googleAuth.getClient();
  const result=await client.getAccessToken();
  if(result.token){
   authMechanism='Application Default Credentials (ADC)';
   return result.token;
  }
  throw new Error('ADC no devolvió un access token.');
 }catch(error){
  throw new Error(`No hay una sesión usable de Firebase CLI ni ADC (${errorMessage(error)}). Reautentica la sesión local con "firebase login --reauth" o configura ADC fuera del proyecto.`);
 }
}

function encodeValue(value){
 if(value===null)return {nullValue:null};
 if(typeof value==='string')return {stringValue:value};
 if(typeof value==='boolean')return {booleanValue:value};
 if(typeof value==='number'){
  return Number.isInteger(value)?{integerValue:String(value)}:{doubleValue:value};
 }
 if(Array.isArray(value))return {arrayValue:{values:value.map(encodeValue)}};
 if(typeof value==='object'){
  return {mapValue:{fields:Object.fromEntries(Object.entries(value).map(([key,item])=>[key,encodeValue(item)]))}};
 }
 throw new Error(`Tipo de dato no compatible con Firestore: ${typeof value}`);
}

function decodeValue(value){
 if('nullValue' in value)return null;
 if('stringValue' in value)return value.stringValue;
 if('booleanValue' in value)return value.booleanValue;
 if('integerValue' in value)return Number(value.integerValue);
 if('doubleValue' in value)return value.doubleValue;
 if('arrayValue' in value)return (value.arrayValue.values??[]).map(decodeValue);
 if('mapValue' in value)return decodeFields(value.mapValue.fields??{});
 throw new Error('Firestore devolvió un tipo de campo no reconocido.');
}

function decodeFields(fields){
 return Object.fromEntries(Object.entries(fields).map(([key,value])=>[key,decodeValue(value)]));
}

async function apiRequest(url,token,options={}){
 const response=await fetch(url,{
  ...options,
  headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json',...options.headers},
 });
 const body=await response.text();
 let result={};
 if(body){
  try{
   result=JSON.parse(body);
  }catch{
   try{
    result=body.trim().split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line));
   }catch{
    throw new Error(`Respuesta JSON inválida del servicio Firebase (HTTP ${response.status}).`);
   }
  }
 }
 if(!response.ok){
  const detail=result.error?.message??body??response.statusText;
  throw new Error(`Firebase API respondió HTTP ${response.status}: ${detail}`);
 }
 return result;
}

async function getExistingDocuments(token){
 const endpoint=`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)`;
 await apiRequest(endpoint,token);

 const names=entries.map(({id})=>`projects/${projectId}/databases/(default)/documents/systemCatalog/${id}`);
 const response=await apiRequest(`${endpoint}/documents:batchGet`,token,{
  method:'POST',
  body:JSON.stringify({documents:names}),
 });
 const rows=Array.isArray(response)?response:[response];
 const existing=new Map();

 for(const row of rows){
  if(row.found){
   const id=row.found.name.split('/').pop();
   existing.set(id,decodeFields(row.found.fields??{}));
  }else if(row.missing){
   continue;
  }else{
   throw new Error('Firestore devolvió un resultado batchGet sin found ni missing.');
  }
 }

 if(existing.size+rows.filter(row=>row.missing).length!==entries.length){
  throw new Error(`Firestore devolvió ${rows.length} respuestas para ${entries.length} documentos solicitados.`);
 }
 return existing;
}

async function createDocuments(token,missing){
 for(let offset=0;offset<missing.length;offset+=500){
  const writes=missing.slice(offset,offset+500).map(({id,data})=>({
   update:{
    name:`projects/${projectId}/databases/(default)/documents/systemCatalog/${id}`,
    fields:Object.fromEntries(Object.entries(data).map(([key,value])=>[key,encodeValue(value)])),
   },
   currentDocument:{exists:false},
  }));
  await apiRequest(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:commit`,token,{
   method:'POST',
   body:JSON.stringify({writes}),
  });
  created+=writes.length;
 }
}

async function main(){
 console.log(`Project ID: ${projectId}`);
 console.log(`Documentos requeridos en el catálogo: ${entries.length}`);

 const token=await getAccessToken();
 console.log(`Autenticación: ${authMechanism}`);

 const existing=await getExistingDocuments(token);
 existingCount=existing.size;
 existingVerified=true;
 const missing=[];
 const mismatches=[];

 for(const entry of entries){
  const data=existing.get(entry.id);
  if(data===undefined){
   missing.push(entry);
  }else if(!isDeepStrictEqual(data,entry.data)){
   mismatches.push(entry.id);
  }
 }

 console.log(`Documentos existentes: ${existingCount}`);
 console.log(`Documentos que se crearán: ${missing.length}`);

 if(mismatches.length){
  throw new Error(`Hay ${mismatches.length} documentos existentes con contenido distinto; no se escribió ningún documento. Ejemplos: ${mismatches.slice(0,5).join(', ')}.`);
 }

 await createDocuments(token,missing);
 console.log('El catálogo quedó completo; los documentos existentes no se sobrescribieron.');
}

try{
 await main();
}catch(error){
 errorCount++;
 console.error(`Error al sembrar el catálogo AQL: ${errorMessage(error)}`);
}finally{
 console.log(`Mecanismo de autenticación: ${authMechanism}`);
 console.log(`Resumen: Project ID=${projectId}; requeridos=${entries.length}; creados=${created}; existentes=${existingCount}${existingVerified?'':' (no verificado)'}; errores=${errorCount}.`);
}

if(errorCount)process.exitCode=1;