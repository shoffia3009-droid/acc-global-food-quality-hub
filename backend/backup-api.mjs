// BRC 3.3 · Respaldo diario fuera de la base: lo descarga la acción «Respaldo diario» de GitHub (repositorio privado).
// Sin claves guardadas: la acción se identifica con su token OIDC de GitHub, firmado por GitHub y válido minutos.
// Solo lectura de la base, salvo el estado del último respaldo (systemStatus/respaldoDiario) que ve todo el equipo.
import {createPublicKey, verify as verifySig, createHash} from 'node:crypto';

export const REPO = 'shoffia3009-droid/acc-global-food-quality-hub';
export const AUDIENCE = 'acsa-respaldo';
const ISSUER = 'https://token.actions.githubusercontent.com';
const WORKFLOW = `${REPO}/.github/workflows/respaldo-diario.yml@refs/heads/main`;
let jwksCache = { at: 0, keys: [] };

const b64 = s => Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64');
const deny = (m = 'Respaldo no autorizado') => { throw Object.assign(new Error(m), { status: 401 }); };

async function githubKeys(fetchImpl, force) {
  if (!force && jwksCache.keys.length && Date.now() - jwksCache.at < 3600_000) return jwksCache.keys;
  const r = await fetchImpl(`${ISSUER}/.well-known/jwks`);
  if (!r.ok) throw Object.assign(new Error('No se pudo validar con GitHub'), { status: 503 });
  jwksCache = { at: Date.now(), keys: (await r.json()).keys || [] };
  return jwksCache.keys;
}

/** Verifica el token OIDC de la acción: firma RS256 de GitHub, este repositorio, rama main, este flujo, vigente. */
export async function verifyGithubOidc(token, { fetchImpl = fetch, now = Date.now() } = {}) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) deny();
  let head, claims;
  try { head = JSON.parse(b64(parts[0])); claims = JSON.parse(b64(parts[1])); } catch { deny(); }
  if (head.alg !== 'RS256' || !head.kid) deny();
  let jwk = (await githubKeys(fetchImpl)).find(k => k.kid === head.kid);
  if (!jwk) jwk = (await githubKeys(fetchImpl, true)).find(k => k.kid === head.kid);
  if (!jwk) deny();
  const ok = verifySig('RSA-SHA256', Buffer.from(parts[0] + '.' + parts[1]), createPublicKey({ key: jwk, format: 'jwk' }), b64(parts[2]));
  if (!ok) deny();
  const t = Math.floor(now / 1000);
  if (claims.iss !== ISSUER || claims.aud !== AUDIENCE || claims.repository !== REPO || claims.ref !== 'refs/heads/main' || claims.workflow_ref !== WORKFLOW) deny();
  if (!(claims.exp > t) || (claims.nbf && claims.nbf > t + 60)) deny('Token de respaldo vencido');
  return claims;
}

/** Huella por colección: cantidad y md5 de id:versión. La acción la recalcula sobre la copia restaurada. */
export const MANIFEST_SQL = "SELECT collection_path, count(*)::int AS n, md5(string_agg(document_id||':'||version::text, ',' ORDER BY document_id)) AS h FROM acsa_documents GROUP BY collection_path ORDER BY collection_path";

export async function handleBackupApi({ req, res, url, pool, body, send, fetchImpl = fetch }) {
  if (!url.pathname.startsWith('/api/backup/')) return false;
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  await verifyGithubOidc(m?.[1], { fetchImpl });
  if (url.pathname === '/api/backup/manifest' && req.method === 'GET') {
    const { rows } = await pool.query(MANIFEST_SQL);
    const { rows: [f] } = await pool.query("SELECT count(*)::int AS n, coalesce(sum(byte_length),0)::bigint AS bytes FROM acsa_files WHERE status='complete'");
    send(res, 200, { at: new Date().toISOString(), collections: rows, files: { n: f.n, bytes: Number(f.bytes) } });
    return true;
  }
  if (url.pathname === '/api/backup/export' && req.method === 'GET') {
    const afterC = url.searchParams.get('c') || '', afterId = url.searchParams.get('id') || '';
    const { rows } = await pool.query('SELECT collection_path,document_id,version,data,owner_uid,created_at,updated_at FROM acsa_documents WHERE (collection_path,document_id)>($1,$2) ORDER BY collection_path,document_id LIMIT 400', [afterC, afterId]);
    const out = []; let bytes = 0;
    for (const r of rows) { const s = JSON.stringify(r).length; if (out.length && bytes + s > 3_000_000) break; out.push(r); bytes += s; }
    const last = out.at(-1);
    send(res, 200, { rows: out, next: out.length < rows.length || rows.length === 400 ? (last ? { c: last.collection_path, id: last.document_id } : null) : null });
    return true;
  }
  if (url.pathname === '/api/backup/files' && req.method === 'GET') {
    const { rows } = await pool.query("SELECT id,parent_collection,parent_id,filename,content_type,byte_length,sha256,created_at FROM acsa_files WHERE status='complete' ORDER BY created_at,id");
    send(res, 200, { rows });
    return true;
  }
  if (url.pathname === '/api/backup/report' && req.method === 'POST') {
    const r = await body(req);
    const text = (v, n) => String(v ?? '').slice(0, n);
    const data = {
      ok: r?.ok === true, fecha: text(r?.fecha, 10), documentos: Number(r?.documentos) || 0, colecciones: Number(r?.colecciones) || 0,
      archivoSha256: /^[a-f0-9]{64}$/.test(r?.sha256) ? r.sha256 : '', bytes: Number(r?.bytes) || 0,
      pruebaRestauracion: r?.restauracion === 'ok' ? 'ok' : text(r?.restauracion || 'falló', 300),
      ejecucion: text(r?.run, 300), registradoEn: new Date().toISOString()
    };
    const id = 'respaldoDiario';
    const prev = await pool.query("SELECT data,version FROM acsa_documents WHERE collection_path='systemStatus' AND document_id=$1", [id]);
    const historial = [data, ...((prev.rows[0]?.data?.historial) || [])].map(({ historial: _h, ...x }) => x).slice(0, 30);
    const doc = { ...data, historial };
    await pool.query("INSERT INTO acsa_documents(collection_path,document_id,data,version) VALUES('systemStatus',$1,$2,1) ON CONFLICT(collection_path,document_id) DO UPDATE SET data=EXCLUDED.data,version=acsa_documents.version+1,updated_at=now()", [id, JSON.stringify(doc)]);
    send(res, 200, { ok: true });
    return true;
  }
  send(res, 404, { error: 'Not found' });
  return true;
}
export const sha256 = b => createHash('sha256').update(b).digest('hex');
