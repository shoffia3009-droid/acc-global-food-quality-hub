import assert from 'node:assert/strict';
import {deleteApp,initializeApp} from 'firebase/app';
import {applyActionCode,connectAuthEmulator,createUserWithEmailAndPassword,GoogleAuthProvider,initializeAuth,inMemoryPersistence,sendEmailVerification,signInWithCredential,signInWithEmailAndPassword,signOut} from 'firebase/auth';
import {evaluateAuthAccess} from '../auth-access.js';

const projectId='demo-acsa-quality-hub';
const authHost=process.env.FIREBASE_AUTH_EMULATOR_HOST||'127.0.0.1:9099';
const app=initializeApp({apiKey:'fake-api-key',authDomain:'localhost',projectId},'auth-emulator-test');
const auth=initializeAuth(app,{persistence:inMemoryPersistence});
connectAuthEmulator(auth,`http://${authHost}`,{disableWarnings:true});

const password='emulator-test-pass-2026';
const passwordEmail='password.authorized@example.test';
const passwordUser=await createUserWithEmailAndPassword(auth,passwordEmail,password);
await sendEmailVerification(passwordUser.user);
const codesResponse=await fetch(`http://${authHost}/emulator/v1/projects/${projectId}/oobCodes`);
assert.equal(codesResponse.ok,true,'Could not retrieve Auth Emulator verification codes');
const codes=await codesResponse.json();
const verificationCode=codes.oobCodes.find(code=>code.email===passwordEmail&&code.requestType==='VERIFY_EMAIL')?.oobCode;
assert.ok(verificationCode,'Auth Emulator did not issue an email verification code');
await applyActionCode(auth,verificationCode);
await signOut(auth);
const signedPassword=await signInWithEmailAndPassword(auth,passwordEmail,password);
await signedPassword.user.getIdToken(true);
await signedPassword.user.reload();
assert.equal(signedPassword.user.emailVerified,true);
assert.equal(evaluateAuthAccess(signedPassword.user,{email:passwordEmail,activo:true,rol:'administrador'}).allowed,true);
console.log('B) Email/password autorizado -> permitido por Auth Emulator.');

const googleToken=JSON.stringify({sub:'google-emulator-user',email:'google.authorized@example.test',email_verified:true});
const googleCredential=GoogleAuthProvider.credential(googleToken);
const signedGoogle=await signInWithCredential(auth,googleCredential);
assert.equal(signedGoogle.user.email,'google.authorized@example.test');
assert.equal(signedGoogle.user.providerData.some(provider=>provider.providerId==='google.com'),true);
assert.equal(evaluateAuthAccess(signedGoogle.user,{email:signedGoogle.user.email,activo:true,rol:'administrador'}).allowed,true);
console.log('A) Google autorizado -> permitido por Auth Emulator (credencial federada simulada).');

assert.equal(evaluateAuthAccess(signedPassword.user,null).allowed,false,'An account without usuariosAutorizados must be blocked');
assert.equal(evaluateAuthAccess(signedPassword.user,{email:passwordEmail,activo:false,rol:'administrador'}).allowed,false,'An inactive account must be blocked');
await signOut(auth);
const unverified=(await createUserWithEmailAndPassword(auth,'unverified@example.test',password)).user;
assert.equal(unverified.emailVerified,false);
assert.equal(evaluateAuthAccess(unverified,{email:unverified.email,activo:true,rol:'administrador'}).allowed,false,'Unverified email must not inherit a profile created by an admin');
assert.equal(evaluateAuthAccess(unverified,{uid:unverified.uid,email:unverified.email,activo:true,rol:'consulta'}).allowed,true,'Own self-registered profile works without verification');
console.log('C) Sin usuariosAutorizados -> bloqueado.');
console.log('D) activo=false -> bloqueado.');
console.log('E) emailVerified=false: perfil propio permitido; perfil creado por admin bloqueado.');

await signOut(auth);
await deleteApp(app);