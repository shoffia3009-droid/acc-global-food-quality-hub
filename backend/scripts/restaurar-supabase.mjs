// Envía el último respaldo diario al backend, que lo carga en la base nueva (Supabase). Sin claves: token OIDC de GitHub.
import {readFileSync, readdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const API = process.env.ACSA_API || 'https://acsa-quality-hub-backend.vercel.app';
const dir = process.argv[2];
const f = readdirSync(dir).filter((x) => x.endsWith('.ndjson.gz')).sort().pop();
const rows = gunzipSync(readFileSync(`${dir}/${f}`)).toString().trim().split('\n').map((l) => JSON.parse(l)).filter((x) => x.tipo === 'documento').map(({tipo, ...r}) => r);
console.log('Respaldo', f, '·', rows.length, 'documentos');
async function oidc() { const r = await fetch(`${process.env.ACTIONS_ID_TOKEN_REQUEST_URL}&audience=acsa-respaldo`, {headers: {authorization: `bearer ${process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}`}}); return (await r.json()).value; }
let batch = [], size = 0, total = 0, grandes = 0;
async function send() {
  if (!batch.length) return;
  for (let i = 0; i < 4; i++) {
    const r = await fetch(API + '/api/backup/import', {method: 'POST', headers: {'content-type': 'application/json', authorization: 'Bearer ' + await oidc()}, body: JSON.stringify({rows: batch})});
    if (r.ok) { const j = await r.json(); total += j.cargados; console.log('lote', batch.length, '→ total en Supabase', j.total, 'vía', j.host); batch = []; size = 0; return; }
    const t = await r.text(); console.log('error', r.status, t.slice(0, 300));
    if (r.status < 500) process.exit(1);
    await new Promise((ok) => setTimeout(ok, 4000 * (i + 1)));
  }
  process.exit(1);
}
for (const r of rows) {
  const s = JSON.stringify(r).length;
  if (s > 900_000) { grandes++; console.log('Documento muy grande, se omite:', r.collection_path, r.document_id, s); continue; }
  if (size + s > 800_000) await send();
  batch.push(r); size += s;
}
await send();
console.log('Listo · cargados', total, '· omitidos por tamaño', grandes);
