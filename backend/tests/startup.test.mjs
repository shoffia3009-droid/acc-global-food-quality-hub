import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

// Import installed production SDKs; the handler suite alone substitutes them.
process.env.DATABASE_URL = 'postgresql://synthetic:synthetic@127.0.0.1:1/synthetic';
process.env.FIREBASE_PROJECT_ID = 'demo-acsa-startup';
delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
const { handler } = await import('../server.mjs');
test('real SDKs start HTTP handler without contacting Firebase or database', async () => {
  const server = createServer(handler);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  try {
    const health = await fetch(base + '/health');
    assert.equal(health.status, 200);
    const body=await health.json();assert.equal(body.ok,true);assert.equal(typeof body.version,'string');assert.deepEqual(Object.keys(body).sort(),['ok','version']);
    const records = await fetch(base + '/api/records?module=recepciones');
    assert.equal(records.status, 401);
    const preflight = await fetch(base + '/api/records', {method:'OPTIONS',headers:{
      origin:'https://recepciones-despachos.web.app',
      'access-control-request-method':'POST',
      'access-control-request-headers':'authorization,content-type'
    }});
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'),'https://recepciones-despachos.web.app');
    assert.equal(await preflight.text(), '');
  } finally {
    await new Promise((resolve,reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

test('patched JWKS loads jose asynchronously and preserves RSA signature verification', async () => {
  const {createRequire}=await import('node:module');
  const {generateKeyPairSync,sign,verify}=await import('node:crypto');
  const require=createRequire(import.meta.url);
  const jwks=require('jwks-rsa');
  const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048});
  const publicJwk={...publicKey.export({format:'jwk'}),kid:'synthetic-key',use:'sig',alg:'RS256'};
  const server=createServer((req,res)=>{res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({keys:[publicJwk]}));});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    const client=jwks({jwksUri:'http://127.0.0.1:'+server.address().port,cache:false,rateLimit:false});
    const key=await client.getSigningKey('synthetic-key');
    const payload=Buffer.from('synthetic signature verification fixture');
    const signature=sign('RSA-SHA256',payload,privateKey);
    assert.equal(verify('RSA-SHA256',payload,key.getPublicKey(),signature),true);
    assert.equal(verify('RSA-SHA256',Buffer.from('tampered'),key.getPublicKey(),signature),false);
    await assert.rejects(client.getSigningKey('missing-key'));
    const provider=jwks.passportJwtSecret({jwksUri:'http://127.0.0.1:'+server.address().port});
    assert.equal(await new Promise((resolve,reject)=>provider({},'malformed',(error,key)=>error?reject(error):resolve(key))),null);
  }finally{await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()));}
});
