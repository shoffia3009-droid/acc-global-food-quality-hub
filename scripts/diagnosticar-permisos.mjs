// Diagnóstico de SOLO LECTURA del error «permission-denied» en la importación RG-CL-001.
// Usa la sesión de Firebase CLI (npx firebase login) de una cuenta Propietaria/Editora del proyecto.
// No escribe nada: ni reglas, ni datos, ni usuarios.
//
//   npm run diagnosticar:permisos -- correo@empresa.com
//
// Compara:
//  1) Reglas PUBLICADAS en Firebase vs firestore.rules de esta carpeta (¿incluyen receptionAnalyses?).
//  2) Cuenta en Firebase Authentication (correo exacto, verificado, uid, deshabilitada).
//  3) Perfil usuariosAutorizados tal como lo leen las reglas (ruta con el correo EXACTO del token).
//  4) Documentos ya existentes en receptionAnalyses / receptionImports.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const PROJECT_ID = 'recepciones-despachos';
const sha = s => crypto.createHash('sha256').update(String(s).replace(/\r\n/g, '\n').trim()).digest('hex');
const plain = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, v.stringValue ?? v.booleanValue ?? v.timestampValue ?? v.integerValue ?? null]));

export async function diagnose({token, email, localRules, fetchImpl = fetch, projectId = PROJECT_ID, log = console.log}) {
  const H = {Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'x-goog-user-project': projectId};
  const get = async url => { const r = await fetchImpl(url, {headers: H}); return {ok: r.ok, status: r.status, json: r.ok ? await r.json() : await r.json().catch(() => ({}))}; };
  const out = {causas: [], hechos: {}};
  // 1) Reglas publicadas
  const rel = await get(`https://firebaserules.googleapis.com/v1/projects/${projectId}/releases/cloud.firestore`);
  if (!rel.ok) throw new Error(`No se pudieron leer las reglas publicadas (HTTP ${rel.status}): ${JSON.stringify(rel.json).slice(0, 1300)}. Revise API habilitada, permisos y proyecto de cuota.`);
  const rs = await get(`https://firebaserules.googleapis.com/v1/${rel.json.rulesetName}`);
  if (!rs.ok) throw new Error(`No se pudo leer el conjunto de reglas ${rel.json.rulesetName} (HTTP ${rs.status}): ${JSON.stringify(rs.json).slice(0, 1300)}.`);
  const deployed = (rs.json.source?.files || []).map(f => f.content).join('\n');
  const deployedHasRA = /match\s+\/receptionAnalyses\/\{/.test(deployed);
  const deployedHasRI = /match\s+\/receptionImports\/\{/.test(deployed);
  const same = sha(deployed) === sha(localRules);
  out.hechos.reglas = {publicadasEl: rel.json.updateTime, conjunto: rel.json.rulesetName, igualesALocales: same, incluyenReceptionAnalyses: deployedHasRA, incluyenReceptionImports: deployedHasRI};
  log(`1) Reglas publicadas: ${rel.json.updateTime} · ${same ? 'IGUALES' : 'DISTINTAS'} a firestore.rules local · receptionAnalyses: ${deployedHasRA ? 'sí' : 'NO'} · receptionImports: ${deployedHasRI ? 'sí' : 'NO'}`);
  if (!deployedHasRA || !deployedHasRI) out.causas.push({codigo: 'a', texto: 'Las reglas publicadas NO incluyen receptionAnalyses/receptionImports: Firestore rechaza por defecto. Corrección: npm run publicar:reglas (con autorización).'});
  else if (!same) out.causas.push({codigo: 'a', texto: 'Las reglas publicadas incluyen receptionAnalyses pero son DISTINTAS de firestore.rules (posible versión anterior con otro formato de identificador o de campos). Corrección: npm run publicar:reglas (con autorización), que muestra las diferencias antes de confirmar.'});
  // 2) Cuenta en Authentication
  if (email) {
    const lk = await fetchImpl(`https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:lookup`, {method: 'POST', headers: H, body: JSON.stringify({email: [email]})});
    if (!lk.ok) throw new Error(`No se pudo consultar Firebase Authentication (HTTP ${lk.status}). ¿La sesión de Firebase CLI tiene permisos en el proyecto?`);
    const users = (await lk.json()).users || [];
    const u = users[0] || null;
    out.hechos.cuenta = u ? {correoExacto: u.email, verificado: !!u.emailVerified, uid: u.localId, deshabilitada: !!u.disabled, proveedores: (u.providerUserInfo || []).map(p => p.providerId)} : null;
    log(`2) Authentication: ${u ? `correo «${u.email}» · verificado=${!!u.emailVerified} · uid=${u.localId} · deshabilitada=${!!u.disabled}` : 'NO existe una cuenta con ese correo'}`);
    if (!u) out.causas.push({codigo: 'b', texto: `No existe una cuenta ${email} en Firebase Authentication.`});
    else {
      if (u.disabled) out.causas.push({codigo: 'b', texto: 'La cuenta está deshabilitada en Authentication.'});
      if (u.email !== u.email.toLowerCase()) out.causas.push({codigo: 'c', texto: `El correo de la cuenta tiene mayúsculas («${u.email}»): las reglas buscan usuariosAutorizados/${u.email} y el perfil está en minúsculas. Corrección: cambiar el correo de la cuenta a minúsculas en Authentication.`});
      // 3) Perfil tal como lo leen las reglas
      const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/usuariosAutorizados/`;
      const exact = await get(base + encodeURIComponent(u.email));
      if (!exact.ok && exact.status !== 404) throw new Error(`No se pudo leer el perfil (HTTP ${exact.status}).`);
      const prof = exact.ok ? plain(exact.json.fields) : null;
      out.hechos.perfil = prof ? {rol: prof.rol, activo: prof.activo, uid: prof.uid || '', correo: prof.email} : null;
      log(`3) Perfil que leen las reglas (usuariosAutorizados/${u.email}): ${prof ? `rol=${prof.rol} · activo=${prof.activo} · uid=${prof.uid || '(vacío)'}` : 'NO EXISTE'}`);
      if (!prof) out.causas.push({codigo: 'b', texto: `No existe usuariosAutorizados/${u.email}.`});
      else {
        if (prof.activo !== true) out.causas.push({codigo: 'b', texto: 'El perfil está inactivo (activo ≠ true).'});
        if (!['administrador', 'calidad'].includes(prof.rol)) out.causas.push({codigo: 'b', texto: `El rol del perfil es «${prof.rol}»; para importar debe ser calidad o administrador.`});
        if (!u.emailVerified && (prof.uid || '') !== u.localId) out.causas.push({codigo: 'b', texto: `Correo no verificado y el uid del perfil (${prof.uid || 'vacío'}) no coincide con el de la cuenta (${u.localId}).`});
      }
    }
  }
  // 4) Documentos existentes (conteo, solo lectura)
  for (const col of ['receptionAnalyses', 'receptionImports']) {
    const r = await fetchImpl(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:runAggregationQuery`, {method: 'POST', headers: H, body: JSON.stringify({structuredAggregationQuery: {structuredQuery: {from: [{collectionId: col}]}, aggregations: [{alias: 'n', count: {}}]}})});
    const n = r.ok ? Number((await r.json())?.[0]?.result?.aggregateFields?.n?.integerValue ?? 0) : null;
    out.hechos[col] = n;
    log(`4) ${col}: ${n === null ? 'no se pudo contar' : n + ' documento(s)'}`);
  }
  log('');
  if (!out.causas.length) log('VEREDICTO: no se encontró la causa con estos datos. Revise la consola del navegador durante la importación (código exacto del error).');
  else for (const c of out.causas) log(`CAUSA (${c.codigo}): ${c.texto}`);
  return out;
}

if (process.argv[1]?.endsWith('diagnosticar-permisos.mjs')) {
  const email = (process.argv[2] || '').trim();
  const {cliToken} = await import('./restaurar-respaldo.mjs');
  const localRules = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'firestore.rules'), 'utf8');
  try { await diagnose({token: await cliToken(), email, localRules}); }
  catch (e) { console.error('ERROR:', e.message); process.exitCode = 1; }
}