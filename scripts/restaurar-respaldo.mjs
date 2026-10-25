// Restauración de un respaldo JSON descargado desde «Usuarios y accesos → Respaldo» (plan Spark, sin Blaze).
// Seguridad: por defecto SOLO SIMULA. Con --aplicar, crea únicamente los documentos que FALTAN en Firestore;
// nunca sobrescribe ni borra un documento existente. Usa la sesión de Firebase CLI (npx firebase login) de una
// cuenta Propietaria del proyecto.
//
//   node scripts/restaurar-respaldo.mjs ACSA_respaldo_2026-10-30_0900.json            (simulación)
//   node scripts/restaurar-respaldo.mjs ACSA_respaldo_2026-10-30_0900.json --aplicar  (crea faltantes)
//   Opcional: --coleccion=qualityRecords   para restaurar solo una colección.
import fs from 'node:fs';
import crypto from 'node:crypto';

export function toFirestoreValue(v) {
  if (v === null || v === undefined) return {nullValue: null};
  if (typeof v === 'boolean') return {booleanValue: v};
  if (typeof v === 'number') return Number.isInteger(v) ? {integerValue: String(v)} : {doubleValue: v};
  if (typeof v === 'string') return {stringValue: v};
  if (Array.isArray(v)) return {arrayValue: {values: v.map(toFirestoreValue)}};
  if (typeof v === 'object' && typeof v.__ts === 'string' && Object.keys(v).length === 1) return {timestampValue: v.__ts};
  const fields = {};
  for (const [k, x] of Object.entries(v)) fields[k] = toFirestoreValue(x);
  return {mapValue: {fields}};
}
export function verifyBackup(backup) {
  if (backup?.formato !== 'acsa-quality-hub-respaldo-v1') throw new Error('El archivo no es un respaldo de ACSA Quality Hub.');
  const {sha256, ...rest} = backup;
  const actual = crypto.createHash('sha256').update(JSON.stringify(rest)).digest('hex');
  if (sha256 && sha256 !== actual) throw new Error('La huella SHA-256 del respaldo no coincide: el archivo fue modificado o está incompleto.');
  return {ok: true, sha256: actual};
}
/** Crea documentos faltantes. fetchImpl y token inyectables para pruebas. */
export async function restore(backup, {projectId, token, apply = false, only = '', fetchImpl = fetch, log = console.log}) {
  verifyBackup(backup);
  const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
  const summary = {creados: 0, existentes: 0, simulados: 0, errores: 0};
  for (const [col, docs] of Object.entries(backup.colecciones || {})) {
    if (only && col !== only) continue;
    for (const [id, data] of Object.entries(docs)) {
      const fields = toFirestoreValue(data).mapValue.fields;
      if (!apply) {
        const r = await fetchImpl(`${base}/${col}/${encodeURIComponent(id)}`, {headers: {Authorization: `Bearer ${token}`}});
        if (r.status === 404) summary.simulados++; else if (r.ok) summary.existentes++; else summary.errores++;
        continue;
      }
      const r = await fetchImpl(`${base}/${col}?documentId=${encodeURIComponent(id)}`, {method: 'POST', headers: {Authorization: `Bearer ${token}`, 'Content-Type': 'application/json'}, body: JSON.stringify({fields})});
      if (r.status === 409) summary.existentes++;
      else if (r.ok) summary.creados++;
      else { summary.errores++; log(`Error ${r.status} en ${col}/${id}`); }
    }
  }
  return summary;
}

export async function cliToken() {
  // API publica de Google. No depende de rutas internas (inestables) de firebase-tools.
  // Inicio de sesion local: gcloud auth application-default login
  const {GoogleAuth} = await import('google-auth-library');
  const auth = new GoogleAuth({scopes: ['https://www.googleapis.com/auth/cloud-platform']});
  try {
    const client = await auth.getClient();
    const token = await client.getAccessToken();
    if (!token?.token) throw new Error('No se obtuvo un token de Google');
    return token.token;
  } catch (error) {
    throw new Error('No se encontraron credenciales Google ADC. Ejecute: gcloud auth application-default login. Detalle: ' + error.message);
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('restaurar-respaldo.mjs')) {
  const file = process.argv[2];
  if (!file) { console.error('Uso: node scripts/restaurar-respaldo.mjs <respaldo.json> [--aplicar] [--coleccion=nombre]'); process.exit(1); }
  const apply = process.argv.includes('--aplicar');
  const only = (process.argv.find(a => a.startsWith('--coleccion=')) || '').split('=')[1] || '';
  const backup = JSON.parse(fs.readFileSync(file, 'utf8'));
  const projectId = backup.proyecto || 'recepciones-despachos';
  console.log(`${apply ? 'RESTAURANDO (solo faltantes)' : 'SIMULACIÓN'} · proyecto ${projectId} · respaldo ${backup.generadoEn} · ${backup.totalDocumentos} documentos`);
  const summary = await restore(backup, {projectId, token: await cliToken(), apply, only});
  console.log(JSON.stringify(summary));
  if (!apply) console.log('Nada fue escrito. Para crear los documentos faltantes agregue --aplicar.');
}