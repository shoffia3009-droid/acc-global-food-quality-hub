// Prueba de COMPORTAMIENTO del guardado de evidencias: ejecuta las funciones reales de app.js
// (extraídas con un analizador de JavaScript) con la red simulada y registra cada URL contactada.
// Demuestra que una evidencia nueva va a Supabase, nunca a Google Drive, y qué pasa si Supabase falla.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as acorn from 'acorn';

const src = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module' });
const wanted = ['MIME_BY_EXT', 'blobWithType', 'storageObjectPath', 'uploadBlobToStorage', 'supabaseStorageConfigured',
  'supabaseEvidenceRequest', 'uploadBlobToSupabase', 'isSupabaseRef', 'isRemoteMeta', 'uploadLocalMedia', 'remoteBlobFromMeta', 'legacyDriveLink'];
const pieces = {};
for (const node of ast.body) {
  const name = node.type === 'FunctionDeclaration' ? node.id.name
    : node.type === 'VariableDeclaration' && node.declarations.length === 1 ? node.declarations[0].id.name : null;
  if (name && wanted.includes(name)) pieces[name] = src.slice(node.start, node.end);
}
for (const n of wanted) assert.ok(pieces[n], `función ${n} encontrada en app.js`);

function harness({ supabase = 'ok', online = true } = {}) {
  const calls = [];
  const stored = new Map();
  const fetchStub = async (url, init = {}) => {
    calls.push(String(url));
    const u = String(url);
    if (!u.startsWith('https://vgvqgjxihnbasbttapdx.supabase.co/functions/v1/acsa-evidence')) throw new Error(`conexión no esperada: ${u}`);
    if (supabase === 'down') throw new TypeError('Failed to fetch');
    if (supabase === '502') return new Response(JSON.stringify({ error: 'No se pudo guardar' }), { status: 502 });
    const path = init.headers['X-ACSA-Path'];
    if (init.headers['X-ACSA-Action'] === 'upload') { stored.set(path, init.body); return new Response(JSON.stringify({ path }), { status: 201 }); }
    return new Response(stored.get(path) || null, { status: stored.has(path) ? 200 : 404 });
  };
  const env = {
    window: { ACSA_SUPABASE_STORAGE: { enabled: true, url: 'https://vgvqgjxihnbasbttapdx.supabase.co', functionName: 'acsa-evidence' }, open: (u) => calls.push(`window.open ${u}`) },
    navigator: { onLine: online },
    fetch: fetchStub,
    AbortSignal,
    auth: { currentUser: { getIdToken: async () => 'token-de-prueba' } },
    currentUser: { uid: 'AbCdEf1234567890XyZ987654321', email: 'calidad@acc-globalfood.com' },
    storage: null, // Firebase Storage apagado (sin plan Blaze)
    storageRefFn: () => { throw new Error('no debe usarse Firebase Storage'); },
    uploadBytes: () => { throw new Error('no'); }, getMetadata: () => { throw new Error('no'); },
    qualityEvidence: [],
    rgPhotoGet: async (id) => env._local.get(id) || null,
    fileToDataUrl: async (blob) => `data:${blob.type};base64,` + Buffer.from(await blob.arrayBuffer()).toString('base64'),
    storageBlob: async () => { throw new Error('no debe usarse Firebase Storage'); },
    cloud: { blob: async () => { throw new Error('no'); } },
    _local: new Map(),
  };
  const names = Object.keys(env).filter((k) => k !== '_local');
  const code = `${wanted.map((n) => pieces[n]).join('\n')}\nreturn {uploadLocalMedia, remoteBlobFromMeta, legacyDriveLink};`;
  const api = new Function(...names, code)(...names.map((k) => env[k]));
  return { api, calls, env, stored };
}
const img = (kb) => new Blob([new Uint8Array(kb * 1024).fill(7)], { type: 'image/jpeg' });
const pdf = (kb) => new Blob([new Uint8Array(kb * 1024).fill(1)], { type: 'application/pdf' });
const docx = (kb) => new Blob([new Uint8Array(kb * 1024)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
const meta = (id, name, extra = {}) => ({ localPhotoId: id, storagePath: `registros/R-1/evidencias/${id}_${name}`, name, label: 'Evidencia general', ...extra });

// 1. Foto nueva → Supabase. Solo se contacta la función de Supabase; sin copia en Firestore ni Drive.
{ const h = harness(); h.env._local.set('f1', { blob: img(300), name: 'foto.jpg' });
  const r = await h.api.uploadLocalMedia(meta('f1', 'foto.jpg'));
  assert.equal(r.storageProvider, 'supabase'); assert.match(r.storageRef, /^evidencias\/AbCdEf1234567890XyZ987654321\/registros\/R-1\//);
  assert.equal(r.dataUrl, ''); assert.equal(r.driveFileId, ''); assert.equal(r.localOnly, false); assert.equal(r.uploadPending, false);
  assert.equal(h.calls.length, 1); assert.ok(h.calls.every((u) => u.includes('supabase.co'))); }

// 2. PDF de 5 MB y Word → Supabase (antes quedaban solo en el equipo).
for (const [blob, name] of [[pdf(5 * 1024), 'informe.pdf'], [docx(800), 'acta.docx']]) {
  const h = harness(); h.env._local.set('x', { blob, name });
  const r = await h.api.uploadLocalMedia(meta('x', name));
  assert.equal(r.storageProvider, 'supabase', name); assert.equal(r.localOnly, false, name);
  assert.equal(h.stored.size, 1); }

// 3. Supabase caído + foto pequeña → respaldo en Firestore (dataUrl), sin Drive.
{ const h = harness({ supabase: 'down' }); h.env._local.set('f2', { blob: img(200), name: 'foto.jpg' });
  const r = await h.api.uploadLocalMedia(meta('f2', 'foto.jpg'));
  assert.equal(r.storageRef, ''); assert.match(r.dataUrl, /^data:image\/jpeg;base64,/); assert.equal(r.localOnly, false);
  assert.ok(h.calls.every((u) => u.includes('supabase.co'))); }

// 4. Supabase con error + PDF grande → queda en el equipo, pendiente, con motivo claro (se reintenta después).
{ const h = harness({ supabase: '502' }); h.env._local.set('p', { blob: pdf(3000), name: 'grande.pdf' });
  const r = await h.api.uploadLocalMedia(meta('p', 'grande.pdf'));
  assert.equal(r.localOnly, true); assert.equal(r.uploadPending, true);
  assert.match(r.uploadError, /Supabase \(502\)/); assert.match(r.uploadError, /se reintentará en la nube/); assert.ok(!/Drive/i.test(r.uploadError)); }

// 5. Sin conexión → no intenta nada y queda pendiente.
{ const h = harness({ online: false }); h.env._local.set('o', { blob: img(10), name: 'a.jpg' });
  const r = await h.api.uploadLocalMedia(meta('o', 'a.jpg'));
  assert.equal(r.uploadPending, true); assert.equal(h.calls.length, 0); }

// 6. Descarga: una evidencia en Supabase se baja desde Supabase; una antigua solo-Drive no llama a la API de Drive.
{ const h = harness(); h.env._local.set('d', { blob: img(50), name: 'd.jpg' });
  const up = await h.api.uploadLocalMedia(meta('d', 'd.jpg'));
  const blob = await h.api.remoteBlobFromMeta({ ...up, localPhotoId: '' });
  assert.ok(blob && blob.size === 50 * 1024, 'descarga desde Supabase');
  const legacy = await h.api.remoteBlobFromMeta({ driveFileId: '1AbCdEfGhIjKlMnOp', name: 'vieja.jpg' });
  assert.equal(legacy, null, 'sin API de Drive');
  assert.ok(h.calls.every((u) => u.includes('supabase.co')), 'nunca contacta googleapis/Drive'); }

console.log('Flujo de evidencias (comportamiento real de app.js): foto/PDF 5 MB/Word → Supabase; Supabase caído → Firestore o pendiente; sin red → pendiente; descarga desde Supabase; ninguna conexión a Google Drive.');
