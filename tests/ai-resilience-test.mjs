// Resiliencia del Asistente IA (omniout): tiempos límite, reintentos, backoff, retry-after y respaldo entre modelos.
import assert from 'node:assert/strict';
import { askQualityAi, aiErrorMessage, aiErrorDetail, retryAfterMs, backoffMs, isRateLimitError, isTemporaryAiError, isConfigAiError, isModelUnavailable } from '../ai-llm.js';

const err = (message, extra = {}) => Object.assign(new Error(message), { code: 'AI/fetch-error', ...extra });
const e429 = (retryDelay) => err('[429 ] Resource has been exhausted (e.g. check quota).', retryDelay ? { customErrorData: { status: 429, errorDetails: [{ '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay }] } } : {});
const e500 = () => err('[500 ] Internal error encountered.');
const e529 = () => err('[529 ] Overloaded');
const e404 = (n) => err(`[404 ] models/${n} is not found for API version v1beta`);

// Cliente simulado: cada modelo devuelve una secuencia de respuestas (texto, Error o 'hang').
function harness(plan, { clockStart = 0 } = {}){
  let clock = clockStart; const calls = [], sleeps = [], events = [];
  const seq = Object.fromEntries(Object.entries(plan).map(([k, v]) => [k, Array.isArray(v) ? [...v] : [v]]));
  const factory = async (app, name) => ({ generateContent: async (req) => {
    calls.push(name);
    assert.ok(req.contents.at(-1).parts[0].text.includes('PREGUNTA'), 'la consulta llega al modelo');
    const list = seq[name];
    const b = list ? (list.length > 1 ? list.shift() : list[0]) : e404(name);
    if (b === 'hang') return new Promise(() => {});
    if (typeof b === 'function') return b();
    if (b instanceof Error) throw b;
    return { response: { text: () => b } };
  } });
  return {
    calls, sleeps, events,
    opts: { question: 'pregunta confidencial lote 2549', snapshot: { secreto: 'dato-interno' }, retryDelayMs: 1000, modelFactory: factory,
      sleep: async (ms) => { sleeps.push(ms); clock += ms; }, now: () => clock, random: () => 1, log: (e) => events.push(e) },
    advance: (ms) => { clock += ms; }
  };
}

// 1. Clasificación de errores.
assert.ok(isRateLimitError(e429()) && !isTemporaryAiError(e429()));
for (const e of [e500(), e529(), err('[503 ] The model is overloaded'), err('[502 ] Bad Gateway'), err('[504 ] Deadline exceeded'), new TypeError('Failed to fetch'), { code: 'timeout', message: 'x' }])
  assert.ok(isTemporaryAiError(e), `transitorio: ${e.message}`);
for (const e of [err('[400 ] INVALID_ARGUMENT'), err('[401 ] UNAUTHENTICATED'), err('[403 ] PERMISSION_DENIED'), err('API_KEY_SERVICE_BLOCKED'), err('Firebase App Check token is invalid')])
  assert.ok(isConfigAiError(e) && !isTemporaryAiError(e) && !isRateLimitError(e), `configuración: ${e.message}`);
assert.ok(isModelUnavailable(e404('x')));

// 2. retry-after: RetryInfo de Google, cabecera numérica, fecha HTTP y texto "retry in".
assert.equal(retryAfterMs(e429('7s')), 7000);
assert.equal(retryAfterMs(e429('2.5s')), 2500);
assert.equal(retryAfterMs({ headers: { 'retry-after': '3' } }), 3000);
assert.equal(retryAfterMs({ headers: new Map([['retry-after', '4']]) }), 4000);
assert.ok(retryAfterMs({ headers: { 'retry-after': new Date(Date.now() + 5000).toUTCString() } }) > 3000);
assert.equal(retryAfterMs({ message: 'Quota exceeded. Please retry in 12.4s.' }), 12400);
assert.equal(retryAfterMs(e500()), null);

// 3. Backoff exponencial con jitter acotado.
assert.equal(backoffMs(1, 1000, 8000, () => 1), 1000);
assert.equal(backoffMs(1, 1000, 8000, () => 0), 500);
assert.equal(backoffMs(3, 1000, 8000, () => 1), 4000);
assert.equal(backoffMs(10, 1000, 8000, () => 1), 8000, 'tope máximo');
for (let i = 0; i < 200; i++){ const v = backoffMs(2, 1000); assert.ok(v >= 1000 && v <= 2000); }

// 4. 429 con retryDelay corto: espera lo indicado por Google y reintenta el mismo modelo.
{ const h = harness({ 'gemini-flash-latest': [e429('3s'), 'ok tras 429'] });
  const r = await askQualityAi(h.opts);
  assert.equal(r.text, 'ok tras 429'); assert.equal(r.model, 'gemini-flash-latest');
  assert.deepEqual(h.sleeps, [3000]); assert.deepEqual(h.calls, ['gemini-flash-latest', 'gemini-flash-latest']); }

// 5. 429 con espera larga (60 s): no bloquea a la persona, pasa al siguiente modelo de inmediato.
{ const h = harness({ 'gemini-flash-latest': e429('60s'), 'gemini-3-flash-preview': 'respaldo' });
  const r = await askQualityAi(h.opts);
  assert.equal(r.model, 'gemini-3-flash-preview'); assert.deepEqual(r.fallbackFrom, ['gemini-flash-latest']);
  assert.deepEqual(h.sleeps, []); }

// 6. 429 sin retry-after: backoff, luego siguiente modelo; si todos agotan cuota, mensaje de límite.
{ const h = harness({ 'gemini-flash-latest': e429(), 'gemini-3-flash-preview': e429(), 'gemini-2.5-flash': e429(), 'gemini-flash-lite-latest': e429() });
  await assert.rejects(askQualityAi(h.opts), (e) => { assert.match(aiErrorMessage(e), /límite gratuito/); assert.equal(e.attempts.length, 8); return true; });
  assert.deepEqual(h.sleeps, [1000, 1000, 1000, 1000]); }

// 7. 500 → backoff → 529 → siguiente modelo responde. Orden exacto de llamadas.
{ const h = harness({ 'a': [e500(), e529()], 'b': 'ok b' });
  const r = await askQualityAi({ ...h.opts, models: ['a', 'b'] });
  assert.equal(r.model, 'b'); assert.deepEqual(h.calls, ['a', 'a', 'b']); assert.deepEqual(h.sleeps, [1000]);
  assert.deepEqual(h.events.map(e => e.type), ['retry', 'fallback', 'success']); }

// 8. Más intentos por modelo: backoff crece (1 s, 2 s, 4 s).
{ const h = harness({ 'a': [e500(), e500(), e500(), 'ok cuarto'] });
  const r = await askQualityAi({ ...h.opts, models: ['a'], maxAttemptsPerModel: 4 });
  assert.equal(r.text, 'ok cuarto'); assert.deepEqual(h.sleeps, [1000, 2000, 4000]); }

// 9. Error de red: se reintenta y se informa como problema de conexión, no de servidor.
{ const net = () => new TypeError('Failed to fetch');
  const h = harness({ 'a': [net(), 'ok red'] });
  assert.equal((await askQualityAi({ ...h.opts, models: ['a'] })).text, 'ok red');
  assert.match(aiErrorMessage(net()), /conectar/); }

// 10. Tiempo límite por llamada: un modelo colgado se abandona y responde el siguiente.
{ const h = harness({ 'lento': 'hang', 'rapido': 'ok rápido' });
  const t0 = Date.now();
  const r = await askQualityAi({ ...h.opts, models: ['lento', 'rapido'], timeoutMs: 40, maxAttemptsPerModel: 1, now: Date.now });
  assert.equal(r.model, 'rapido'); assert.ok(Date.now() - t0 < 1500, 'no espera más del límite');
  assert.match(r.attempts[0], /lento: timeout · Tiempo de espera agotado/); }

// 11. Todos se cuelgan: mensaje de tiempo agotado (no "error 500").
{ const h = harness({ 'x': 'hang', 'y': 'hang' });
  await assert.rejects(askQualityAi({ ...h.opts, models: ['x', 'y'], timeoutMs: 20, maxAttemptsPerModel: 1, now: Date.now }),
    (e) => { assert.match(aiErrorMessage(e), /no respondió a tiempo/); return true; }); }

// 12. Presupuesto total: deja de probar modelos cuando se agota y lo deja registrado.
{ let h; const slow500 = () => { h.advance(1000); throw e500(); };
  h = harness({ 'a': slow500, 'b': slow500, 'c': 'nunca llega' });
  // cada llamada tarda 1 s y cada espera también; con 2,5 s de presupuesto no alcanza a llegar a "c".
  await assert.rejects(askQualityAi({ ...h.opts, models: ['a', 'b', 'c'], totalBudgetMs: 2500 }),
    (e) => { assert.ok(e.attempts.some(a => /tiempo total agotado/.test(a))); return true; });
  assert.ok(!h.calls.includes('c')); }

// 13. 400 / 403 / clave bloqueada: se detiene en el primer intento, sin esperas ni otros modelos.
for (const bad of [err('[400 ] INVALID_ARGUMENT: bad request'), err('[403 ] PERMISSION_DENIED'), err('API_KEY_SERVICE_BLOCKED')]){
  const h = harness({ 'a': bad, 'b': 'no debería usarse' });
  await assert.rejects(askQualityAi({ ...h.opts, models: ['a', 'b'] }));
  assert.deepEqual(h.calls, ['a']); assert.deepEqual(h.sleeps, []); }

// 14. Fallo al cargar el SDK (firewall): se detiene sin recorrer los 7 modelos.
{ let n = 0; const factory = async () => { n++; throw new TypeError('Failed to fetch dynamically imported module: https://www.gstatic.com/firebasejs/12.19.0/firebase-ai.js'); };
  await assert.rejects(askQualityAi({ question: 'q', snapshot: {}, modelFactory: factory, log: () => {} }), (e) => { assert.match(aiErrorMessage(e), /conectar/); return true; });
  assert.equal(n, 1); }

// 15. Respuesta vacía: pasa al siguiente modelo.
{ const h = harness({ 'a': '   ', 'b': 'ok b' });
  assert.equal((await askQualityAi({ ...h.opts, models: ['a', 'b'] })).model, 'b'); }

// 16. El registro técnico nunca contiene la pregunta ni los datos de la app.
{ const h = harness({ 'a': [e500(), e429('1s'), 'ok'] });
  await askQualityAi({ ...h.opts, models: ['a'], maxAttemptsPerModel: 3 });
  const dump = JSON.stringify(h.events);
  assert.ok(!dump.includes('confidencial') && !dump.includes('dato-interno') && !dump.includes('PREGUNTA'), 'sin datos sensibles en logs');
  assert.ok(h.events.some(e => e.type === 'success' && e.model === 'a')); }

// 17. aiErrorDetail sigue listando cada intento para soporte.
{ const h = harness({ 'a': e500() });
  await assert.rejects(askQualityAi({ ...h.opts, models: ['a'], maxAttemptsPerModel: 2 }).catch(e => { throw e; }), (e) => /a: .*500.*\| a: .*500/.test(aiErrorDetail(e))); }

console.log('Asistente IA: tiempos límite, backoff con jitter, retry-after, 429/5xx/529/red, presupuesto total, corte en 4xx y registro sin datos sensibles verificados (17 escenarios).');
