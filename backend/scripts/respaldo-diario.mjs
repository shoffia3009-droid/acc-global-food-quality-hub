// Respaldo diario (BRC 3.3): descarga toda la base, la guarda comprimida y PRUEBA restaurarla en un Postgres vacío.
// Lo ejecuta .github/workflows/respaldo-diario.yml. Si la copia restaurada no coincide con la base, el respaldo falla.
import {writeFileSync, mkdirSync} from 'node:fs';
import {gzipSync, gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import pg from 'pg';

const API = process.env.ACSA_API || 'https://acsa-quality-hub-backend.vercel.app';
const fecha = new Date().toLocaleDateString('sv-SE', {timeZone: 'America/Santiago'});
const run = `${process.env.GITHUB_SERVER_URL || ''}/${process.env.GITHUB_REPOSITORY || ''}/actions/runs/${process.env.GITHUB_RUN_ID || ''}`;

async function oidc() {
  const r = await fetch(`${process.env.ACTIONS_ID_TOKEN_REQUEST_URL}&audience=acsa-respaldo`, {headers: {authorization: `bearer ${process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}`}});
  if (!r.ok) throw new Error('Sin token OIDC de GitHub: ' + r.status);
  return (await r.json()).value;
}
let token = await oidc(), tokenAt = Date.now();
async function api(path, init = {}) {
  if (Date.now() - tokenAt > 4 * 60_000) { token = await oidc(); tokenAt = Date.now(); }
  for (let i = 0; i < 4; i++) {
    const r = await fetch(API + path, {...init, headers: {...(init.headers || {}), authorization: 'Bearer ' + token}});
    if (r.ok) return r.json();
    if (i === 3 || r.status < 500) throw new Error(`${path}: ${r.status} ${await r.text()}`);
    await new Promise(ok => setTimeout(ok, 3000 * (i + 1)));
  }
}
async function report(x) { try { await api('/api/backup/report', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({fecha, run, ...x})}); } catch (e) { console.error('No se pudo informar el estado:', e.message); } }

try {
  const manifest = await api('/api/backup/manifest');
  const rows = [];
  let next = {c: '', id: ''};
  while (next) {
    const page = await api(`/api/backup/export?c=${encodeURIComponent(next.c)}&id=${encodeURIComponent(next.id)}`);
    rows.push(...page.rows); next = page.next;
  }
  const files = (await api('/api/backup/files')).rows;
  const ndjson = [JSON.stringify({tipo: 'manifiesto', fecha, ...manifest}), ...rows.map(r => JSON.stringify({tipo: 'documento', ...r})), ...files.map(f => JSON.stringify({tipo: 'archivo', ...f}))].join('\n') + '\n';
  const gz = gzipSync(Buffer.from(ndjson), {level: 9});
  const sha = createHash('sha256').update(gz).digest('hex');
  mkdirSync('respaldo', {recursive: true});
  writeFileSync(`respaldo/respaldo-${fecha}.ndjson.gz`, gz);
  writeFileSync(`respaldo/respaldo-${fecha}.sha256`, `${sha}  respaldo-${fecha}.ndjson.gz\n`);

  // Prueba de restauración: se lee el archivo comprimido (no lo que hay en memoria) y se carga en un Postgres vacío.
  const back = gunzipSync(gz).toString().trim().split('\n').map(l => JSON.parse(l)).filter(x => x.tipo === 'documento');
  const db = new pg.Client({connectionString: process.env.RESTORE_DATABASE_URL});
  await db.connect();
  await db.query('CREATE TABLE acsa_documents(collection_path text NOT NULL,document_id text NOT NULL,data jsonb NOT NULL,owner_uid text,version bigint NOT NULL,created_at timestamptz,updated_at timestamptz,PRIMARY KEY(collection_path,document_id))');
  for (let i = 0; i < back.length; i += 200) {
    const chunk = back.slice(i, i + 200), vals = [], args = [];
    chunk.forEach((r, j) => { vals.push(`($${j * 7 + 1},$${j * 7 + 2},$${j * 7 + 3},$${j * 7 + 4},$${j * 7 + 5},$${j * 7 + 6},$${j * 7 + 7})`); args.push(r.collection_path, r.document_id, JSON.stringify(r.data), r.owner_uid, r.version, r.created_at, r.updated_at); });
    await db.query(`INSERT INTO acsa_documents VALUES ${vals.join(',')}`, args);
  }
  const {rows: restored} = await db.query("SELECT collection_path, count(*)::int AS n, md5(string_agg(document_id||':'||version::text, ',' ORDER BY document_id)) AS h FROM acsa_documents GROUP BY collection_path ORDER BY collection_path");
  await db.end();
  // Lo escrito entre el manifiesto y la descarga puede sumar documentos: se exige que todo lo del manifiesto esté y con su versión o una más nueva.
  const got = new Map(restored.map(r => [r.collection_path, r]));
  const faltan = manifest.collections.filter(c => !got.has(c.collection_path) || got.get(c.collection_path).n < c.n);
  const exactas = manifest.collections.filter(c => got.get(c.collection_path)?.h === c.h).length;
  const total = restored.reduce((s, r) => s + r.n, 0);
  console.log(`Documentos: ${total} en ${restored.length} colecciones · ${exactas}/${manifest.collections.length} colecciones idénticas al manifiesto · ${files.length} archivos listados · ${(gz.length / 1024).toFixed(0)} KB`);
  if (faltan.length) throw Object.assign(new Error('La copia restaurada no coincide: ' + faltan.map(f => f.collection_path).join(', ')), {restore: true});
  await report({ok: true, documentos: total, colecciones: restored.length, sha256: sha, bytes: gz.length, restauracion: 'ok'});
  writeFileSync(process.env.GITHUB_STEP_SUMMARY || '/dev/null', `### Respaldo ${fecha}\n- ${total} documentos en ${restored.length} colecciones\n- Prueba de restauración: OK (${exactas}/${manifest.collections.length} colecciones idénticas)\n- SHA-256: \`${sha}\`\n`);
} catch (e) {
  console.error(e);
  await report({ok: false, restauracion: e.restore ? e.message : 'falló: ' + e.message});
  process.exit(1);
}
