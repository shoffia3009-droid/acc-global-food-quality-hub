import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {verifyGithubOidc,REPO,AUDIENCE} from '../backup-api.mjs';
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const jwk={...publicKey.export({format:'jwk'}),kid:'k1',alg:'RS256'};
const fetchImpl=async()=>({ok:true,json:async()=>({keys:[jwk]})});
const enc=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const tok=(c,kid='k1')=>{const h=enc({alg:'RS256',kid}),p=enc(c);return h+'.'+p+'.'+sign('RSA-SHA256',Buffer.from(h+'.'+p),privateKey).toString('base64url')};
const now=Date.now(),good={iss:'https://token.actions.githubusercontent.com',aud:AUDIENCE,repository:REPO,ref:'refs/heads/main',workflow_ref:`${REPO}/.github/workflows/respaldo-diario.yml@refs/heads/main`,exp:Math.floor(now/1000)+300};
test('acepta el token de la acción de respaldo',async()=>{assert.equal((await verifyGithubOidc(tok(good),{fetchImpl,now})).repository,REPO)});
test('rechaza otro repositorio, otra rama, otro flujo, vencido o firma alterada',async()=>{
 for(const c of [{...good,repository:'otro/repo'},{...good,ref:'refs/heads/dev'},{...good,workflow_ref:`${REPO}/.github/workflows/x.yml@refs/heads/main`},{...good,exp:Math.floor(now/1000)-5},{...good,aud:'x'}])await assert.rejects(verifyGithubOidc(tok(c),{fetchImpl,now}));
 const t=tok(good).split('.');t[1]=enc({...good,repository:REPO+'x'});await assert.rejects(verifyGithubOidc(t.join('.'),{fetchImpl,now}));
 await assert.rejects(verifyGithubOidc('',{fetchImpl,now}));
});
import {signFirma,readFirma} from '../firma-api.mjs';
test('firma de turno: solo del mismo usuario y vigente 7 días',()=>{
 const now=Date.now(),t=signFirma({f:'juan-perez',n:'Juan Pérez',u:'U1',iat:now});
 assert.deepEqual(readFirma(t,{uid:'U1'},now),{id:'juan-perez',nombre:'Juan Pérez'});
 assert.equal(readFirma(t,{uid:'U2'},now),null);
 assert.equal(readFirma(t,{uid:'U1'},now+8*86400000),null);
 assert.equal(readFirma(t.slice(0,-2)+'xx',{uid:'U1'},now),null);
 assert.equal(readFirma('',{uid:'U1'}),null);
});
