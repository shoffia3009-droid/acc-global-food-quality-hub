const AUTHORIZED_ROLES=new Set(['administrador','calidad','gerencia','consulta']);
const ONLINE_AUTH_CACHE_TTL_MS=60*60*1000;
const OFFLINE_AUTH_CACHE_TTL_MS=3*24*60*60*1000;

export function isAuthCacheFresh(data,now=Date.now(),offline=false){
 if(!data?.allowed||!data?.validatedAt)return false;
 const validatedAt=Number(data.validatedAt);
 const expiresAt=Number(offline
  ?data.offlineExpiresAt||data.expiresAt||validatedAt+ONLINE_AUTH_CACHE_TTL_MS
  :data.expiresAt||validatedAt+ONLINE_AUTH_CACHE_TTL_MS);
 return Number.isFinite(validatedAt)&&Number.isFinite(expiresAt)&&now>=validatedAt-5*60*1000&&now<=expiresAt;
}

export function evaluateAuthAccess(user,profile){
 const email=String(user?.email||'').trim().toLowerCase();
 if(!email)return {allowed:false,role:'',reason:'email missing'};
 if(!profile)return {allowed:false,role:'',reason:'authorized document missing'};
 // Sin verificación obligatoria: el perfil debe ser de esta cuenta (uid) o el correo estar verificado.
 if(!user?.emailVerified&&String(profile.uid||'')!==String(user?.uid||''))return {allowed:false,role:'',reason:'email not verified'};
 if(String(profile.email||'').trim().toLowerCase()!==email)return {allowed:false,role:'',reason:'authorized email mismatch'};
 if(profile.uid&&String(profile.uid)!==String(user?.uid||''))return {allowed:false,role:'',reason:'authorized uid mismatch'};
 if(profile.activo!==true)return {allowed:false,role:'',reason:'account inactive'};
 const role=String(profile.rol||'').trim().toLowerCase();
 if(!AUTHORIZED_ROLES.has(role))return {allowed:false,role:'',reason:'invalid role'};
 return {allowed:true,role,reason:'authorized'};
}
