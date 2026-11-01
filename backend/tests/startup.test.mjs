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
    assert.deepEqual(await health.json(), {ok:true});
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
