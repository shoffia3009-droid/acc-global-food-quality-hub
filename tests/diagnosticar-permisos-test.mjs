// Prueba del diagnóstico de solo lectura con respuestas de Google simuladas (no toca Firebase).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {diagnose} from '../scripts/diagnosticar-permisos.mjs';
const local = fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const OLD = local.replace(/match \/receptionAnalyses\/\{id\}/g, 'match /otra/{id}').replace(/match \/receptionImports\/\{id\}/g, 'match /otra2/{id}');
function fake({deployed = local, user = {email: 'cparraguez@acc-globalfood.com', emailVerified: true, localId: 'U1'}, profile = {rol: 'administrador', activo: true, uid: 'U1'}} = {}) {
  const calls = [];
  const fetchImpl = async (url, opt = {}) => {
    calls.push([opt.method || 'GET', url, opt.headers]);
    assert.equal(opt.headers?.['x-goog-user-project'], 'recepciones-despachos');
    const J = (o, ok = true, status = 200) => ({ok, status, json: async () => o});
    if (url.includes('/releases/cloud.firestore')) return J({rulesetName: 'projects/p/rulesets/abc', updateTime: '2026-10-07T12:00:00Z'});
    if (url.includes('/rulesets/abc')) return J({source: {files: [{content: deployed}]}});
    if (url.includes('accounts:lookup')) return J({users: user ? [user] : []});
    if (url.includes('/usuariosAutorizados/')) { const id = decodeURIComponent(url.split('/usuariosAutorizados/')[1]); return profile && id === id.toLowerCase() ? J({fields: Object.fromEntries(Object.entries(profile).map(([k, v]) => [k, typeof v === 'boolean' ? {booleanValue: v} : {stringValue: v}]))}) : J({}, false, 404); }
    if (url.includes('runAggregationQuery')) return J([{result: {aggregateFields: {n: {integerValue: '0'}}}}]);
    throw new Error('URL no esperada ' + url);
  };
  return {fetchImpl, calls};
}
const quiet = () => {};
const onlyReads = calls => calls.every(([m, u]) => m === 'GET' || u.includes('accounts:lookup') || u.includes('runAggregationQuery'));
// (a) reglas publicadas antiguas
{ const f = fake({deployed: OLD}); const r = await diagnose({token: 't', email: 'cparraguez@acc-globalfood.com', localRules: local, fetchImpl: f.fetchImpl, log: quiet});
  assert.equal(r.hechos.reglas.incluyenReceptionAnalyses, false); assert.ok(r.causas.some(c => c.codigo === 'a')); assert.ok(onlyReads(f.calls)); }
// (b) rol consulta
{ const f = fake({profile: {rol: 'consulta', activo: true, uid: 'U1'}}); const r = await diagnose({token: 't', email: 'cparraguez@acc-globalfood.com', localRules: local, fetchImpl: f.fetchImpl, log: quiet});
  assert.deepEqual(r.causas.map(c => c.codigo), ['b']); assert.match(r.causas[0].texto, /consulta/); }
// (b) inactivo + uid distinto sin verificar
{ const f = fake({user: {email: 'x@y.com', emailVerified: false, localId: 'U9'}, profile: {rol: 'calidad', activo: false, uid: 'U1'}}); const r = await diagnose({token: 't', email: 'x@y.com', localRules: local, fetchImpl: f.fetchImpl, log: quiet});
  assert.equal(r.causas.filter(c => c.codigo === 'b').length, 2); }
// (c) correo con mayúsculas: las reglas no encuentran el perfil
{ const f = fake({user: {email: 'CParraguez@acc-globalfood.com', emailVerified: true, localId: 'U1'}}); const r = await diagnose({token: 't', email: 'cparraguez@acc-globalfood.com', localRules: local, fetchImpl: f.fetchImpl, log: quiet});
  assert.ok(r.causas.some(c => c.codigo === 'c')); assert.ok(r.causas.some(c => c.codigo === 'b' && /No existe usuariosAutorizados\/CParraguez/.test(c.texto))); }
// todo correcto
{ const f = fake(); const r = await diagnose({token: 't', email: 'cparraguez@acc-globalfood.com', localRules: local, fetchImpl: f.fetchImpl, log: quiet});
  assert.equal(r.causas.length, 0); assert.equal(r.hechos.reglas.igualesALocales, true); assert.ok(onlyReads(f.calls)); }
// reglas publicadas con receptionAnalyses pero distintas (versión anterior)
{ const f = fake({deployed: local + '\n// versión anterior'}); const r = await diagnose({token: 't', email: 'cparraguez@acc-globalfood.com', localRules: local, fetchImpl: f.fetchImpl, log: quiet});
  assert.ok(r.causas.some(c => c.codigo === 'a' && /DISTINTAS/.test(c.texto))); }
// 403 en Authentication: error explícito, no «no existe la cuenta»
{ const f = fake(); const orig = f.fetchImpl; const fi = async (u, o) => u.includes('accounts:lookup') ? {ok: false, status: 403, json: async () => ({})} : orig(u, o);
  await assert.rejects(diagnose({token: 't', email: 'cparraguez@acc-globalfood.com', localRules: local, fetchImpl: fi, log: quiet}), /HTTP 403/); }
console.log('Diagnóstico de permisos: causas (a), (b), (c) y caso correcto identificados; solo lecturas.');