import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {evaluateAuthAccess,isAuthCacheFresh} from '../auth-access.js';
const source=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const functions=source.slice(source.indexOf('async function ensureDefaultAccess('),source.indexOf('if(auth)onAuthStateChanged'));
let stored=null,writes=0,allowed=false,online=true,view='';
const context={db:{},doc:(_db,collection,id)=>({collection,id}),serverTimestamp:()=> 'timestamp',navigator:{get onLine(){return online}},currentRole:'',evaluateAuthAccess,isAuthorizedUser:async(u)=>allowed||evaluateAuthAccess(u,stored).allowed,showApp:()=>{view='app'},showPending:(_u,msg)=>{view=msg},runTransaction:async(_db,fn)=>fn({get:async()=>({exists:()=>!!stored,data:()=>stored}),set:(_ref,data)=>{stored=data;writes++},update:(_ref,data)=>{stored={...stored,...data};writes++}})};
vm.createContext(context);vm.runInContext(functions,context);
const user={uid:'u1',email:'quality@example.com',displayName:'Calidad',emailVerified:false};
const now=Date.now();
const cache={allowed:true,validatedAt:now-2*60*60*1000,expiresAt:now-60*60*1000,offlineExpiresAt:now+22*60*60*1000};
assert.equal(isAuthCacheFresh(cache,now,false),false,'Expired online cache must require revalidation');
assert.equal(isAuthCacheFresh(cache,now,true),true,'Offline session must be allowed within its 24-hour window');
assert.equal(isAuthCacheFresh({...cache,offlineExpiresAt:now-1},now,true),false,'Offline session must expire after 24 hours');
assert.equal(isAuthCacheFresh({...cache,allowed:false},now,true),false,'Denied sessions must never be cached');
// El registro de identidad no autoriza a leer datos operativos.
allowed=false;
await context.resolveUserAccess(user);assert.equal(writes,1);assert.equal(stored.rol,'consulta');assert.equal(stored.activo,false);assert.equal(stored.uid,'u1');assert.match(view,/pendiente de autorización/);
await context.resolveUserAccess(user);assert.equal(writes,1,'Reintentar no duplica el perfil');
// Reintentar no puede activar un perfil pendiente del flujo anterior.
stored={uid:'u1',email:user.email,activo:false,rol:'consulta',createdBy:'autoregistro'};writes=0;
await context.resolveUserAccess(user);assert.equal(stored.activo,false);assert.equal(writes,0);assert.match(view,/pendiente de autorización/);
// Desactivado por un administrador: NO se reactiva solo.
stored={uid:'u1',email:user.email,activo:false,rol:'consulta',createdBy:'autoregistro',updatedBy:'admin@example.com'};writes=0;
await context.resolveUserAccess(user);assert.equal(stored.activo,false);assert.equal(writes,0);assert.match(view,/desactivada/);
// Perfil creado por el administrador (sin uid) + correo sin verificar: no se hereda (evita suplantación).
stored={email:user.email,activo:true,rol:'administrador',createdBy:'admin@example.com'};writes=0;
await context.resolveUserAccess(user);assert.equal(writes,0);assert.equal(stored.rol,'administrador');assert.match(view,/verifica el correo/);
assert.equal(evaluateAuthAccess(user,stored).allowed,false);
assert.equal(evaluateAuthAccess({...user,emailVerified:true},stored).allowed,true,'Con correo verificado (o Google) sí corresponde');
assert.equal(evaluateAuthAccess(user,{...stored,uid:'u1'}).allowed,true,'Perfil propio (uid) sin verificar: permitido');
assert.equal(evaluateAuthAccess({...user,emailVerified:true},{...stored,uid:'different'}).allowed,false,'Un perfil vinculado a otro uid no se hereda por verificar el correo');
// Rol asignado por el administrador se conserva.
stored={uid:'u1',email:user.email,activo:true,rol:'calidad',createdBy:'autoregistro',updatedBy:'admin@example.com'};writes=0;await context.ensureDefaultAccess(user);assert.equal(stored.rol,'calidad');assert.equal(writes,0);
// Primer ingreso sin Internet: no se permite.
stored=null;allowed=false;online=false;await context.resolveUserAccess(user);assert.match(view,/Internet/);assert.equal(writes,0);
console.log('Acceso aprobado: autoregistro pendiente, autoactivación y suplantación bloqueadas, perfiles existentes conservados.');
