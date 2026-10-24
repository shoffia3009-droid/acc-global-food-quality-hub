// Habilita como Administradoras SOLO las dos cuentas de Cristina Parraguez en usuariosAutorizados.
// Sin dependencias extra: usa la sesión de Firebase CLI (npx firebase login) de una cuenta Propietaria del proyecto
// y las API REST de Firestore e Identity Toolkit. No toca otros usuarios ni reglas.
//
//   node scripts/recuperar-administradoras.mjs            (muestra el estado y pide escribir HABILITAR)
//
// Qué hace por cada correo: lee el perfil, verifica que el correo coincida, toma el uid real de Firebase Auth
// (si la cuenta ya ingresó alguna vez), escribe rol='administrador' y activo=true, vuelve a leer para comprobar
// y deja un evento en qualityAudit (acción «autorización»).
import {createInterface} from 'node:readline/promises';

export const PROJECT_ID = 'recepciones-despachos';
export const ADMIN_EMAILS = ['cparraguez@acc-globalfood.com', 'calidad@chilefood.com'];
const fsv = v => typeof v === 'boolean' ? {booleanValue: v} : v && v.__ts ? {timestampValue: v.__ts} : {stringValue: String(v ?? '')};
const plain = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, v.stringValue ?? v.booleanValue ?? v.timestampValue ?? v.integerValue ?? null]));

export async function recover({token, fetchImpl = fetch, confirm, log = console.log, projectId = PROJECT_ID, emails = ADMIN_EMAILS, now = () => new Date().toISOString()}) {
  const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
  const H = {Authorization: `Bearer ${token}`, 'Content-Type': 'application/json'};
  const lookup = await fetchImpl(`https://identitytoolkit.googleapis.com/v1/projects/${projectId}/accounts:lookup`, {method: 'POST', headers: H, body: JSON.stringify({email: emails})});
  if (!lookup.ok) throw new Error(`No se pudo consultar Firebase Auth (HTTP ${lookup.status}). ¿La sesión es de una cuenta Propietaria?`);
  const users = ((await lookup.json()).users || []);
  const plan = [];
  for (const email of emails) {
    const user = users.find(u => String(u.email || '').toLowerCase() === email) || null;
    const r = await fetchImpl(`${base}/usuariosAutorizados/${encodeURIComponent(email)}`, {headers: H});
    if (!r.ok && r.status !== 404) throw new Error(`No se pudo leer el perfil ${email} (HTTP ${r.status})`);
    const old = r.ok ? plain((await r.json()).fields) : null;
    if (old?.email && String(old.email).toLowerCase() !== email) throw new Error(`Correo inconsistente en el perfil ${email}: no se modifica nada.`);
    if (old?.uid && user && old.uid !== user.localId && !user.emailVerified) throw new Error(`El uid del perfil ${email} no coincide y el correo no está verificado: no se modifica nada.`);
    log(`${email}: cuenta en Auth=${user ? 'sí' : 'no (aún no ingresa)'} · perfil=${old ? `${old.rol} / activo=${old.activo}` : 'no existe'}`);
    plan.push({email, user, old});
  }
  if ((await confirm('Para habilitar SOLO estos dos correos como Administradoras, escriba HABILITAR: ')) !== 'HABILITAR') { log('Cancelado: no se modificó nada.'); return {changed: 0}; }
  let changed = 0;
  for (const {email, user, old} of plan) {
    const fields = {email, rol: 'administrador', activo: true, updatedAt: {__ts: now()}, updatedBy: 'recuperacion-administrativa'};
    if (user) fields.uid = user.localId;
    if (!old) Object.assign(fields, {nombre: user?.displayName || '', createdAt: {__ts: now()}, createdBy: 'recuperacion-administrativa'});
    const mask = Object.keys(fields).map(k => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
    const w = await fetchImpl(`${base}/usuariosAutorizados/${encodeURIComponent(email)}?${mask}`, {method: 'PATCH', headers: H, body: JSON.stringify({fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, fsv(v)]))})});
    if (!w.ok) throw new Error(`No se pudo escribir el perfil ${email} (HTTP ${w.status})`);
    const v = await fetchImpl(`${base}/usuariosAutorizados/${encodeURIComponent(email)}`, {headers: H});
    const check = v.ok ? plain((await v.json()).fields) : {};
    if (check.rol !== 'administrador' || check.activo !== true || check.email !== email) throw new Error(`Verificación fallida en ${email}`);
    const auditId = `${Date.now()}_recuperacion_${email.replace(/[^a-z0-9]/g, '_')}`;
    const audit = {id: auditId, entityCollection: 'usuariosAutorizados', entityId: email, action: 'autorización', atClient: now(), atServer: {__ts: now()}, byUid: 'recuperacion-administrativa', by: 'recuperacion-administrativa (Propietaria del proyecto)', byName: 'Script recuperar-administradoras', role: 'propietario', fromState: old ? `${old.rol}/${old.activo}` : 'sin perfil', toState: 'administrador/true', reason: 'Habilitación de Administradora decidida por Calidad'};
    await fetchImpl(`${base}/qualityAudit?documentId=${encodeURIComponent(auditId)}`, {method: 'POST', headers: H, body: JSON.stringify({fields: Object.fromEntries(Object.entries(audit).map(([k, x]) => [k, fsv(x)]))})});
    log(`VERIFICADO: ${email} → administrador / activo`);
    changed++;
  }
  log('Listo. Cada persona debe cerrar sesión y volver a ingresar (Ctrl+Shift+R).');
  return {changed};
}

if (process.argv[1]?.endsWith('recuperar-administradoras.mjs')) {
  const {cliToken} = await import('./restaurar-respaldo.mjs');
  const rl = createInterface({input: process.stdin, output: process.stdout});
  try { await recover({token: await cliToken(), confirm: q => rl.question(q)}); }
  catch (e) { console.error('ERROR:', e.message); process.exitCode = 1; }
  finally { rl.close(); }
}