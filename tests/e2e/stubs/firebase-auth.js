// Stub de pruebas E2E: simula Firebase Auth con el usuario sembrado en window.__QH_MOCK.user.
const listeners=new Set();let authObj=null;
function mkUser(u){return u?{...u,emailVerified:true,providerData:[{providerId:'password'}],getIdToken:async()=>'test-token:'+u.uid,reload:async()=>{}}:null;}
export function getAuth(app){if(!authObj)authObj={app,currentUser:mkUser(window.__QH_MOCK?.user),languageCode:'es'};return authObj;}
export const initializeAuth=(app)=>getAuth(app);
export const inMemoryPersistence={},browserPopupRedirectResolver={};
export function onAuthStateChanged(auth,cb){listeners.add(cb);setTimeout(()=>cb(auth.currentUser),0);return ()=>listeners.delete(cb);}
export async function signOut(auth){auth.currentUser=null;listeners.forEach(cb=>cb(null));}
export async function signInWithEmailAndPassword(auth){auth.currentUser=mkUser(window.__QH_MOCK?.user);listeners.forEach(cb=>cb(auth.currentUser));return {user:auth.currentUser};}
const no=async()=>{throw Object.assign(new Error('No disponible en pruebas'),{code:'auth/operation-not-allowed'});};
export const createUserWithEmailAndPassword=no,signInWithPopup=no,reauthenticateWithPopup=no,reauthenticateWithCredential=no,updatePassword=no,sendPasswordResetEmail=no;
export const updateProfile=async()=>{},sendEmailVerification=async()=>{};
export class GoogleAuthProvider{setCustomParameters(){}addScope(){}}
export class OAuthProvider{constructor(id){this.providerId=id;}setCustomParameters(){}addScope(){}}
export const EmailAuthProvider={credential:(e,p)=>({e,p})};
// Añadidos: exports que usa app.js hoy.
export const signInWithRedirect=no,linkWithCredential=no;
export async function getRedirectResult(){return null;}
