// Recuperación de Administradoras (REST simulado): solo los dos correos, verificación y auditoría; cancelar no escribe.
import assert from 'node:assert/strict';
import {recover,ADMIN_EMAILS} from '../scripts/recuperar-administradoras.mjs';
function fake(db){const calls=[];return {calls,db,fetchImpl:async(url,opt={})=>{const m=opt.method||'GET';calls.push([m,url]);
 if(url.includes('accounts:lookup'))return {ok:true,status:200,json:async()=>({users:[{email:'cparraguez@acc-globalfood.com',localId:'uid-cp',emailVerified:true}]})};
 const path=decodeURIComponent(url.split('/documents/')[1].split('?')[0]);
 if(m==='GET'){const d=db[path];return d?{ok:true,status:200,json:async()=>({fields:Object.fromEntries(Object.entries(d).map(([k,v])=>[k,typeof v==='boolean'?{booleanValue:v}:{stringValue:v}]))})}:{ok:false,status:404}}
 const fields=JSON.parse(opt.body).fields,vals=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.booleanValue??v.stringValue??v.timestampValue]));
 if(m==='PATCH'){db[path]={...(db[path]||{}),...vals};return {ok:true,status:200}}
 if(m==='POST'){const id=decodeURIComponent(url.split('documentId=')[1]);db[path+'/'+id]=vals;return {ok:true,status:200}}
 return {ok:false,status:405}}}}
const start={'usuariosAutorizados/cparraguez@acc-globalfood.com':{email:'cparraguez@acc-globalfood.com',rol:'consulta',activo:true,uid:'uid-cp'},'usuariosAutorizados/otra@x.cl':{email:'otra@x.cl',rol:'calidad',activo:true}};
const f1=fake(structuredClone(start));
assert.deepEqual(await recover({token:'t',fetchImpl:f1.fetchImpl,confirm:async()=>'no',log(){}}),{changed:0});
assert(!f1.calls.some(([m])=>m==='PATCH'),'cancelar no escribe');
const f2=fake(structuredClone(start));
assert.deepEqual(await recover({token:'t',fetchImpl:f2.fetchImpl,confirm:async()=>'HABILITAR',log(){}}),{changed:2});
for(const e of ADMIN_EMAILS){assert.equal(f2.db['usuariosAutorizados/'+e].rol,'administrador');assert.equal(f2.db['usuariosAutorizados/'+e].activo,true)}
assert.equal(f2.db['usuariosAutorizados/cparraguez@acc-globalfood.com'].uid,'uid-cp');
assert.equal(f2.db['usuariosAutorizados/calidad@chilefood.com'].uid,undefined,'sin cuenta en Auth: no se inventa uid');
assert.deepEqual(f2.db['usuariosAutorizados/otra@x.cl'],start['usuariosAutorizados/otra@x.cl'],'no toca otros usuarios');
assert.equal(Object.keys(f2.db).filter(k=>k.startsWith('qualityAudit/')).length,2,'auditoría por cada cambio');
const f3=fake({'usuariosAutorizados/calidad@chilefood.com':{email:'otro@x.cl',rol:'consulta',activo:true}});
await assert.rejects(recover({token:'t',fetchImpl:f3.fetchImpl,confirm:async()=>'HABILITAR',log(){}}),/inconsistente/);
assert(!f3.calls.some(([m])=>m==='PATCH'));
console.log('Recuperación de Administradoras (simulada): cancelar no escribe; solo 2 correos; uid real; verificación; auditoría; inconsistencia detiene todo.');