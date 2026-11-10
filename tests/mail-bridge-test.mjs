// Prueba del puente de correo (CORREO_AUTOMATICO_APPS_SCRIPT.gs) con servicios de Google SIMULADOS.
// Ejecuta el script real dentro de un entorno con Gmail, Drive y Firestore REST en memoria.
// NO reemplaza la prueba manual con el buzón real (ver CONFIGURAR_CORREO_AUTOMATICO_SIN_BLAZE.md).
import assert from 'node:assert/strict';
import vm from 'node:vm';
import crypto from 'node:crypto';
import {readFileSync} from 'node:fs';

// 09-11-2026: el puente instalable vuelve a funcionar, ahora contra el servidor Quality Hub (Neon) y no contra Firestore.
// Se ejecutan los mismos escenarios históricos sobre el script NUEVO; la parte de servidor usa la validación REAL
// de backend/mail-api.mjs (clave en tiempo constante y limpieza de campos).
import {secretOk,cleanData} from '../backend/mail-api.mjs';
const SECRET = 'clave-de-prueba-del-puente-de-correo-0123456789';
const BRIDGE = 'https://acsa-quality-hub-backend.vercel.app/api/mail/bridge';
const source = readFileSync(new URL('../CORREO_AUTOMATICO_APPS_SCRIPT.gs', import.meta.url), 'utf8');
assert.doesNotMatch(source, /firestore\.googleapis/, 'el script ya no accede a Firestore');
assert.match(source, /MAIL_BRIDGE_SECRET/);assert.doesNotMatch(source, /clave-de-prueba/, 'la clave no va en el código');
const toFields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v === null ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : { stringValue: String(v) }]));
const fromFields = f => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.stringValue ?? (v.integerValue !== undefined ? Number(v.integerValue) : undefined) ?? v.booleanValue ?? v.timestampValue ?? null]));
const resp = (code, body) => ({ getResponseCode: () => code, getContentText: () => body });
function makeEnv({failFirestoreTimes = 0, failExtraction = 0, failRemove = 0, failFileInit = 0, secret = SECRET} = {}) {
  const files = {}; let fileFailures = failFileInit;
  let extractionFailures = failExtraction, removeFailures = failRemove; const tmpTexts = {}, tmpNames = {};
  const fs = {}; let fsFailures = failFirestoreTimes; const calls = [];
  const labels = {}; let labelSeq = 0;
  const messages = new Map(); const drive = {}; let fileSeq = 0;
  const props = { MAIL_BRIDGE_SECRET: secret };
  const blob = (name, bytes) => ({ getName: () => name, setName(n) { name = n; return this; }, getBytes: () => bytes, _text: Buffer.from(bytes).toString('utf8') });
  const env = {
    console: { log() {}, warn() {}, error() {} },
    ScriptApp: { getOAuthToken: () => 't', getProjectTriggers: () => [], newTrigger: () => ({ timeBased: () => ({ everyMinutes: () => ({ create() {} }) }) }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; } }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' },
      base64Encode: (bytes) => Buffer.from(bytes.map(b => (b + 256) % 256)).toString('base64'),
      computeDigest: (_a, bytes) => [...crypto.createHash('sha256').update(Buffer.from(bytes)).digest()].map(b => b > 127 ? b - 256 : b),
      formatDate: (d) => d.toISOString().slice(0, 7)
    },
    MimeType: { GOOGLE_DOCS: 'doc', GOOGLE_SHEETS: 'sheet' },
    UrlFetchApp: { fetch(url, opt = {}) {
      calls.push([opt.method || 'get', url]);
      if (url === BRIDGE) {
        if (!secretOk(opt.headers && opt.headers['x-acsa-mail-secret'], SECRET)) return resp(401, '{"error":"clave"}');
        const p = JSON.parse(opt.payload);
        if (fsFailures > 0 && (p.op === 'create' || p.op === 'set')) { fsFailures--; return resp(503, 'UNAVAILABLE'); }
        try { if (p.data) p.data = cleanData(p.data); } catch (e) { if (process.env.DBG) console.log('RECHAZO', p.collection, p.id, e.message); return resp(400, JSON.stringify({ error: e.message })); }
        // Archivos originales: misma regla que el servidor real (registro padre obligatorio, huella verificada).
        if (p.op === 'fileInit') { if (fileFailures > 0) { fileFailures--; return resp(503, 'UNAVAILABLE'); }
          if (!fs['mailInbox/' + p.id]) return resp(409, '{"error":"falta el registro padre"}');
          const ex = Object.values(files).find(f => f.parent === p.id && f.sha === p.sha256);
          if (ex) return resp(200, JSON.stringify(ex.status === 'complete' ? { fileId: ex.id, storageRef: 'neon:' + ex.id } : { fileId: ex.id }));
          const id = crypto.randomUUID(); files[id] = { id, parent: p.id, sha: p.sha256, size: p.size, name: p.filename, parts: {}, status: 'pending' };
          return resp(200, JSON.stringify({ fileId: id, chunkSize: 262144 })); }
        if (p.op === 'filePart') { const f = files[p.fileId]; if (!f) return resp(404, '{}'); f.parts[p.index] = Buffer.from(p.base64, 'base64'); return resp(200, '{}'); }
        if (p.op === 'fileComplete') { const f = files[p.fileId]; const all = Buffer.concat(Object.keys(f.parts).sort((a, b) => a - b).map(k => f.parts[k]));
          if (all.length !== f.size || crypto.createHash('sha256').update(all).digest('hex') !== f.sha) return resp(409, '{"error":"huella"}');
          f.status = 'complete'; f.bytes = all; return resp(200, JSON.stringify({ storageRef: 'neon:' + f.id })); }
        const key = p.collection + '/' + p.id;
        if (p.op === 'create') { if (fs[key]) return resp(200, '{"result":"existe"}'); fs[key] = toFields(p.data); return resp(200, '{"result":"creado"}'); }
        if (p.op === 'set') { fs[key] = p.merge ? { ...fs[key], ...toFields(p.data) } : toFields(p.data); return resp(200, '{"result":"guardado"}'); }
        if (p.op === 'get') return resp(200, JSON.stringify({ document: fs[key] ? fromFields(fs[key]) : null }));
        if (p.op === 'query') { const { field, cmp, value } = p.where;
          const list = Object.entries(fs).filter(([k]) => k.startsWith(p.collection + '/')).map(([k, f]) => ({ id: k.slice(p.collection.length + 1), data: fromFields(f) }))
            .filter(d => typeof d.data[field] === 'string' && (cmp === 'eq' ? d.data[field] === value : d.data[field] < value)).slice(0, p.limit || 50);
          return resp(200, JSON.stringify({ documents: list })); }
        return resp(400, '{"error":"op"}');
      }
      if (url.includes('/drive/v3/files/') && url.includes('/export')) { const id = url.split('/files/')[1].split('/')[0]; const t = tmpTexts[id];
        if (extractionFailures > 0) { extractionFailures--; return { getResponseCode: () => 500, getContentText: () => '' }; }
        return { getResponseCode: () => 200, getContentText: () => t }; }
      if (url.includes('/drive/v3/files/')) return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ name: 'raiz', capabilities: { canAddChildren: driveWritable } }) };
      if (url.endsWith(':runQuery')) { const q = JSON.parse(opt.payload).structuredQuery, ff = q.where.fieldFilter, col = q.from[0].collectionId, want = ff.value.stringValue;
        const test = f => { const v = f[ff.field.fieldPath]?.stringValue; return v !== undefined && (ff.op === 'EQUAL' ? v === want : v < want); };
        return { getResponseCode: () => 200, getContentText: () => JSON.stringify(Object.entries(fs).filter(([k, f]) => k.startsWith(col + '/') && test(f)).map(([k, f]) => ({ document: { name: 'projects/x/databases/(default)/documents/' + k, fields: f } }))) }; }
      if (url.startsWith('https://firestore.googleapis.com/v1/projects/x/')) { const k = decodeURIComponent(url.split('/documents/')[1].split('?')[0]); fs[k] = { ...fs[k], ...JSON.parse(opt.payload).fields }; return { getResponseCode: () => 200, getContentText: () => '{}' }; }
      opt.method = opt.method || 'get';
      if (fsFailures > 0 && opt.method === 'post') { fsFailures--; return { getResponseCode: () => 503, getContentText: () => 'UNAVAILABLE' }; }
      const path = decodeURIComponent(url.split('/documents/')[1]);
      if (opt.method === 'post') { const [col, q] = path.split('?documentId='); const key = col + '/' + q; if (fs[key]) return { getResponseCode: () => 409, getContentText: () => 'ALREADY_EXISTS' }; fs[key] = JSON.parse(opt.payload).fields; return { getResponseCode: () => 200, getContentText: () => '{}' }; }
      if (opt.method === 'patch') { fs[path] = JSON.parse(opt.payload).fields; return { getResponseCode: () => 200, getContentText: () => '{}' }; }
      if (opt.method === 'get') { return fs[path] ? { getResponseCode: () => 200, getContentText: () => JSON.stringify({ fields: fs[path] }) } : { getResponseCode: () => 404, getContentText: () => '' }; }
      throw new Error('método ' + opt.method);
    } },
    Gmail: { Users: {
      Labels: { list: () => ({ labels: Object.entries(labels).map(([name, id]) => ({ name, id })) }), create: (r) => { labels[r.name] = 'L' + (++labelSeq); return { id: labels[r.name] }; } },
      Messages: {
        list(_me, { q, maxResults, pageToken }) {
          const nameOf = l => Object.keys(labels).find(n => labels[n] === l);
          const must = [...q.matchAll(/(?:^|\s)label:(\S+)/g)].map(x => x[1]);
          const pending = [...messages.values()].filter(m => !m.labels.some(l => q.includes('-label:' + nameOf(l))) && must.every(n => m.labels.some(l => nameOf(l) === n))).map(m => ({ id: m.id }));
          const start = Number(pageToken || 0); const page = pending.slice(start, start + maxResults);
          return { messages: page, nextPageToken: start + maxResults < pending.length ? String(start + maxResults) : undefined };
        },
        modify(r, _me, id) { const m = messages.get(id); if (r.addLabelIds) m.labels.push(...r.addLabelIds); if (r.removeLabelIds) m.labels = m.labels.filter(l => r.removeLabelIds.indexOf(l) < 0); },
        get(_me, id) { return { id, labelIds: [...messages.get(id).labels] }; }
      }
    } },
    GmailApp: { getMessageById(id) { const m = messages.get(id); return {
      getDate: () => m.date, getFrom: () => m.from, getPlainBody: () => m.body, getSubject: () => m.subject,
      getHeader: () => m.auth, getThread: () => ({ getId: () => 'T' + id }),
      getAttachments: () => m.atts.map(a => ({ getName: () => a.name, getBytes: () => a.bytes, copyBlob: () => blob(a.name, a.bytes) }))
    }; } },
    Drive: { Files: { create: (r, b) => { const id = 'tmp' + (++fileSeq); tmpTexts[id] = b._text.replace(/^%PDF-1\.4\n/, ''); tmpNames[id] = r.name; return { id }; },
      remove(id) { if (removeFailures > 0) { removeFailures--; throw new Error('Drive 500'); } delete tmpTexts[id]; delete tmpNames[id]; } } },
    DriveApp: {
      getFolderById: (id) => folder(id),
      getFileById: (id) => ({ setTrashed() { if (removeFailures > 0) { removeFailures--; throw new Error('Drive 500'); } delete tmpTexts[id]; delete tmpNames[id]; } }),
      searchFiles: () => { const ids = Object.keys(tmpNames); let i = 0; return { hasNext: () => i < ids.length, next: () => { const id = ids[i++]; return { getId: () => id, getName: () => tmpNames[id] }; } }; }
    }
  };
  const iter = arr => { let i = 0; return { hasNext: () => i < arr.length, next: () => arr[i++] }; };
  function folder(path) { return {
    getName: () => path.split('/').pop(),
    getFoldersByName: (n) => { const p = path + '/' + n; const has = !!drive[p + '/']; return { hasNext: () => has, next: () => folder(p) }; },
    createFolder: (n) => { drive[path + '/' + n + '/'] = true; return folder(path + '/' + n); },
    getFilesByName: (n) => { const k = path + '/' + n; return { hasNext: () => !!drive[k], next: () => drive[k] }; },
    getFiles: () => iter(Object.keys(drive).filter(k => !k.endsWith('/') && k.slice(0, k.lastIndexOf('/')) === path).map(k => drive[k])),
    getFolders: () => iter(Object.keys(drive).filter(k => k.endsWith('/') && k.slice(0, -1).slice(0, k.slice(0, -1).lastIndexOf('/')) === path).map(k => folder(k.slice(0, -1)))),
    createFile: (b) => { const k = path + '/' + b.getName(); let desc = ''; const f = { getId: () => 'F' + (++fileSeq), getUrl: () => 'https://drive.google.com/' + k, getName: () => b.getName(), setDescription: d => { desc = d; }, getDescription: () => desc }; drive[k] = f; return f; }
  }; }
  vm.createContext(env); vm.runInContext(source, env);
  const add = (id, m) => messages.set(id, { id, labels: [], date: new Date('2026-10-23T12:00:00Z'), auth: 'mx.google.com; dkim=pass; spf=pass; dmarc=pass header.from=acc-globalfood.com', body: '', ...m });
  const val = v => v?.stringValue ?? v?.integerValue ?? v?.booleanValue ?? v?.timestampValue;
  const docs = col => Object.entries(fs).filter(([k]) => k.startsWith(col + '/')).map(([k, f]) => ({ id: k, ...Object.fromEntries(Object.entries(f).map(([a, b]) => [a, val(b)])) }));
  return { env, add, docs, messages, drive, files, props, calls, temps: () => Object.keys(tmpNames).length, labels, removeInbox: id => { delete fs[id]; } };
}
const pdf = text => [...Buffer.from('%PDF-1.4\n' + text)];
const results = [];
const check = (id, name, fn) => { try { fn(); results.push([id, name, 'Aprobado']); } catch (e) { results.push([id, name, 'Rechazado: ' + e.message]); } };

// 1. Cuatro remitentes autorizados directos; uno ajeno rechazado.
check('M-01', 'Reconoce los cuatro remitentes corporativos', () => {
  const t = makeEnv();
  ['mfarias', 'calvarado', 'mdiaz', 'flehuede'].forEach((u, i) => t.add('d' + i, { from: `Nombre <${u}@acc-globalfood.com>`, subject: 'Factura 10' + i, atts: [{ name: `F10${i}.pdf`, bytes: pdf('FACTURA ELECTRONICA N° 10' + i) }] }));
  t.add('x', { from: 'iquintanilla@acc-globalfood.com', subject: 'Factura 999', atts: [{ name: 'F999.pdf', bytes: pdf('FACTURA 999') }] });
  t.env.syncMail();
  assert.equal(t.docs('mailInbox').length, 4);
  assert.equal(t.docs('mailProcessing').find(d => d.messageId === 'x').status, 'remitente_no_autorizado');
});
// 2. Reenvío real de Outlook desde cparraguez con bloque "De:"; reenvío sin cabecera rechazado.
check('M-02', 'Detecta un correo reenviado desde Outlook', () => {
  const t = makeEnv();
  t.add('f1', { from: 'Cristina Parraguez <cparraguez@acc-globalfood.com>', subject: 'RV: Pedido de ventas SM-0012345',
    body: 'Te reenvío\n\n________________________________\nDe: Marcela Farías <mfarias@acc-globalfood.com>\nEnviado: jueves\nPara: Cristina\nAsunto: Pedido',
    atts: [{ name: 'SM-0012345.pdf', bytes: pdf('Pedido de ventas SM-0012345 Dirección de envío CLIENTE X') }] });
  t.add('f2', { from: 'cparraguez@acc-globalfood.com', subject: 'RV: Factura 77', body: 'sin cabecera', atts: [{ name: 'F77.pdf', bytes: pdf('FACTURA 77') }] });
  t.env.syncMail();
  const d = t.docs('mailInbox'); assert.equal(d.length, 1);
  assert.equal(d[0].from, 'mfarias@acc-globalfood.com'); assert.equal(d[0].sendMode, 'reenvio'); assert.match(d[0].senderVerification, /reenvio-declarado/);
  assert.equal(t.docs('mailProcessing').find(x => x.messageId === 'f2').status, 'remitente_no_autorizado');
});
// 3-4. OV y factura con número, texto extraído, archivo original en Drive y sin Base64 en Firestore.
check('M-03', 'Registra una OV (número, texto y original en Neon con huella verificada)', () => {
  const t = makeEnv();
  t.add('o', { from: 'calvarado@acc-globalfood.com', subject: 'Pedido', atts: [{ name: 'doc.pdf', bytes: pdf('Pedido de ventas SM-0099887 Fecha 22/10/2026') }] });
  t.env.syncMail(); const d = t.docs('mailInbox')[0];
  assert.equal(d.kind, 'ov'); assert.equal(d.number, 'SM-0099887'); assert.match(d.storageRef, /^neon:/); assert.ok(d.text.includes('SM-0099887'));
  const f = Object.values(t.files)[0]; assert.equal(f.status, 'complete'); assert.equal(f.bytes.toString(), '%PDF-1.4\nPedido de ventas SM-0099887 Fecha 22/10/2026'); assert.equal(d.driveFileId, undefined);
  assert.equal(d.pdfBase64, undefined);
});
check('M-04', 'Registra una factura', () => {
  const t = makeEnv();
  t.add('i', { from: 'mdiaz@acc-globalfood.com', subject: 'Documento', atts: [{ name: 'dte.pdf', bytes: pdf('FACTURA ELECTRONICA N° 445566') }] });
  t.env.syncMail(); const d = t.docs('mailInbox')[0];
  assert.equal(d.kind, 'factura'); assert.equal(d.number, '445566'); assert.equal(d.classification, 'contenido');
});
// 5. Dos ejecuciones y el mismo PDF reenviado en otro correo: sin duplicados.
check('M-05', 'Evita duplicados al ejecutar dos veces y en reenvíos', () => {
  const t = makeEnv(); const bytes = pdf('FACTURA 123');
  t.add('a', { from: 'flehuede@acc-globalfood.com', subject: 'Factura 123', atts: [{ name: 'F123.pdf', bytes }] });
  t.env.syncMail(); t.env.syncMail();
  t.add('b', { from: 'mdiaz@acc-globalfood.com', subject: 'Factura 123 (reenvío)', atts: [{ name: 'F123.pdf', bytes }] });
  t.env.syncMail();
  assert.equal(t.docs('mailInbox').length, 1);
  assert.equal(t.docs('mailProcessing').find(x => x.messageId === 'b').status, 'duplicado');
  assert.equal(Object.values(t.files).length, 1, 'el mismo PDF se guarda una sola vez');
});
// 6. Varios adjuntos (mismo nombre, distinto contenido) en un mensaje.
check('M-06', 'Procesa varios adjuntos del mismo mensaje', () => {
  const t = makeEnv();
  t.add('m', { from: 'mfarias@acc-globalfood.com', subject: 'Facturas', atts: [{ name: 'factura.pdf', bytes: pdf('FACTURA 1') }, { name: 'factura.pdf', bytes: pdf('FACTURA 2') }, { name: 'foto.jpg', bytes: [1, 2] }] });
  t.env.syncMail();
  assert.equal(t.docs('mailInbox').length, 2);
  assert.deepEqual(t.docs('mailProcessing').map(x => x.status).sort(), ['guardado', 'guardado', 'omitido_formato']);
});
// 7. Error de Firestore: no se etiqueta, se reintenta y no se pierde nada.
check('M-07', 'Se recupera de un error de Firestore sin perder documentos', () => {
  const t = makeEnv({ failFirestoreTimes: 1 });
  t.add('e', { from: 'calvarado@acc-globalfood.com', subject: 'Factura 5', atts: [{ name: 'F5.pdf', bytes: pdf('FACTURA 5') }] });
  t.env.syncMail();
  assert.equal(t.docs('mailInbox').length, 0); assert.equal(t.docs('systemStatus')[0].status, 'pendiente');
  assert.equal(t.messages.get('e').labels.length, 0);
  t.env.syncMail();
  assert.equal(t.docs('mailInbox').length, 1); assert.equal(t.docs('systemStatus')[0].status, 'ok');
});
// 8. Más de 100 mensajes pendientes (paginación).
check('M-08', 'Procesa más de 100 mensajes pendientes', () => {
  const t = makeEnv();
  for (let i = 0; i < 150; i++) t.add('p' + i, { from: 'mdiaz@acc-globalfood.com', subject: 'Factura ' + i, atts: [{ name: `F${i}.pdf`, bytes: pdf('FACTURA ' + (1000 + i)) }] });
  t.env.syncMail();
  assert.equal(t.docs('mailInbox').length, 150);
});
// 9. Lectura protegida: mailInbox solo para Calidad/Administrador.
check('M-09', 'Protege la lectura de documentos comerciales (reglas)', () => {
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
  assert.match(rules, /match \/mailInbox\/\{id\} \{\s*allow read: if canWriteQuality\(\);\s*allow write: if false;/);
  assert.match(rules, /match \/mailProcessing\/\{id\} \{\s*allow read: if isAdmin\(\);\s*allow write: if false;/);
});
// 10. Última sincronización real y estado honesto.
check('M-10', 'Registra la última sincronización con contadores', () => {
  const t = makeEnv();
  t.add('s', { from: 'mdiaz@acc-globalfood.com', subject: 'Hola', atts: [{ name: 'otro.pdf', bytes: pdf('documento sin tipo') }] });
  t.env.syncMail(); const st = t.docs('systemStatus')[0];
  assert.ok(st.lastRun); assert.equal(st.status, 'ok'); assert.equal(st.noReconocidos, '1'); assert.equal(st.version, '2026-11-10-neon-pdf');
});
check('M-11', 'Rechaza remitente autorizado con autenticación fallida (suplantación)', () => {
  const t = makeEnv();
  t.add('s', { from: 'mdiaz@acc-globalfood.com', auth: 'mx.google.com; spf=fail; dkim=fail; dmarc=fail', subject: 'Factura 9', atts: [{ name: 'F9.pdf', bytes: pdf('FACTURA 9') }] });
  t.env.syncMail();
  assert.equal(t.docs('mailInbox').length, 0);
  assert.equal(t.docs('mailProcessing')[0].status, 'remitente_no_autorizado');
});
check('M-12', 'Acepta OV/factura en Excel', () => {
  const t = makeEnv();
  t.add('x', { from: 'calvarado@acc-globalfood.com', subject: 'OV', atts: [{ name: 'ov.xlsx', bytes: [...Buffer.from('Orden de venta 5544')] }] });
  t.env.syncMail(); const d = t.docs('mailInbox')[0];
  assert.equal(d.kind, 'ov'); assert.equal(d.number, '5544');
});

check('M-13', 'probarSinGuardar ejecuta la extracción real y no guarda ni etiqueta', () => {
  const t = makeEnv();
  t.add('d', { from: 'mdiaz@acc-globalfood.com', subject: 'Documento', atts: [{ name: 'x.pdf', bytes: pdf('FACTURA ELECTRONICA N° 778899') }] });
  const out = t.env.probarSinGuardar();
  assert.equal(t.docs('mailInbox').length, 0); assert.equal(t.docs('mailProcessing').length, 0); assert.equal(t.messages.get('d').labels.length, 0);
  assert.ok(t.calls.some(c => c[1].includes('/export')), 'no se ejecutó la extracción');
  assert.equal(out.status, 'simulacion'); assert.equal(out.pendientesEnCola, 1); // en simulación nada queda procesado
});
check('M-14', 'Error de extracción: no se marca procesado; tras 5 intentos queda en ACSA-error', () => {
  const t = makeEnv({ failExtraction: 99 });
  t.add('e', { from: 'mdiaz@acc-globalfood.com', subject: 'Factura 4', atts: [{ name: 'F4.pdf', bytes: pdf('FACTURA 4444') }] });
  t.env.syncMail();
  assert.equal(t.docs('mailInbox').length, 0); assert.equal(t.messages.get('e').labels.length, 0);
  assert.equal(t.docs('systemStatus')[0].status, 'pendiente');
  for (let i = 0; i < 4; i++) t.env.syncMail();
  assert.equal(t.messages.get('e').labels.length, 1);
  assert.equal(t.docs('systemStatus').find(d => d.id === 'systemStatus/mailBridge').status, 'error');
  assert.match(t.docs('mailProcessing').find(d => d.id.endsWith('_error')).error, /Extracción de texto fallida/);
});
check('M-15', 'Estado no es ok mientras quedan correos en la cola de Gmail', () => {
  const t = makeEnv();
  for (let i = 0; i < 320; i++) t.add('q' + i, { from: 'mdiaz@acc-globalfood.com', subject: 'Factura', atts: [{ name: `F${i}.pdf`, bytes: pdf('FACTURA ' + (5000 + i)) }] });
  t.env.syncMail(); let st = t.docs('systemStatus')[0];
  assert.equal(st.status, 'pendiente'); assert.equal(st.pendientesEnCola, '20');
  t.env.syncMail(); st = t.docs('systemStatus')[0];
  assert.equal(st.status, 'ok'); assert.equal(t.docs('mailInbox').length, 320);
});
check('M-16', 'Exige autenticación confiable (sin cabecera o solo SPF se rechaza; DKIM alineado se acepta)', () => {
  const t = makeEnv();
  t.add('a', { from: 'mdiaz@acc-globalfood.com', auth: '', subject: 'Factura 1', atts: [{ name: 'a.pdf', bytes: pdf('FACTURA 1111') }] });
  t.add('b', { from: 'mdiaz@acc-globalfood.com', auth: 'mx.google.com; spf=pass smtp.mailfrom=acc-globalfood.com', subject: 'Factura 2', atts: [{ name: 'b.pdf', bytes: pdf('FACTURA 2222') }] });
  t.add('c', { from: 'mdiaz@acc-globalfood.com', auth: 'mx.google.com; dkim=pass header.i=@otro.com; spf=pass', subject: 'Factura 3', atts: [{ name: 'c.pdf', bytes: pdf('FACTURA 3333') }] });
  t.add('d', { from: 'mdiaz@acc-globalfood.com', auth: 'mx.google.com; dkim=pass header.i=@acc-globalfood.com header.s=sel; spf=pass; dmarc=none', subject: 'Factura 4', atts: [{ name: 'd.pdf', bytes: pdf('FACTURA 4444') }] });
  t.env.syncMail();
  const st = id => t.docs('mailProcessing').find(x => x.messageId === id).status;
  assert.equal(st('a'), 'remitente_no_autorizado'); assert.equal(st('b'), 'remitente_no_autorizado'); assert.equal(st('c'), 'remitente_no_autorizado');
  assert.equal(st('d'), 'guardado');
});
check('M-17', 'Recupera operaciones incompletas (registro creado, original aún no subido)', () => {
  const t = makeEnv({ failFileInit: 1 });
  t.add('r', { from: 'mdiaz@acc-globalfood.com', subject: 'Factura 8', atts: [{ name: 'F8.pdf', bytes: pdf('FACTURA 8888') }] });
  t.env.syncMail();
  assert.equal(t.env.revisarIncompletos().incompletos, 1); assert.equal(t.messages.get('r').labels.length, 0);
  t.env.syncMail();
  assert.equal(t.env.revisarIncompletos().incompletos, 0);
  assert.match(t.docs('mailInbox')[0].storageRef, /^neon:/); assert.equal(Object.values(t.files).length, 1);
});
check('M-18', 'Números validados: no captura palabras', () => {
  const ctx = makeEnv().env;
  assert.equal(ctx.documentNumber('factura', 'Envío factura', 'doc.pdf', 'FACTURA ELECTRONICA\nFecha 22/10/2026').value, '');
  assert.equal(ctx.documentNumber('factura', '', '', 'FACTURA ELECTRONICA N° 123456\nFecha').value, '123456');
  assert.equal(ctx.documentNumber('factura', 'Factura folio 98765', '', 'sin datos').confidence, 'media');
  assert.equal(ctx.documentNumber('ov', '', '', 'Pedido de ventas SM-0012345').value, 'SM-0012345');
  assert.equal(ctx.documentNumber('ov', 'Pedido de ventas urgente', '', 'Pedido de ventas cliente').value, '');
});
check('M-19', 'Verifica la clave del servidor antes de procesar', () => {
  const t = makeEnv({ secret: 'otra-clave-que-no-coincide-con-la-del-servidor-xx' });
  t.add('p', { from: 'mdiaz@acc-globalfood.com', subject: 'Factura 9', atts: [{ name: 'F9.pdf', bytes: pdf('FACTURA 9999') }] });
  const out = t.env.syncMail();
  assert.equal(out.status, 'error'); assert.match(out.preflight, /Servidor Quality Hub/);
  assert.equal(t.docs('mailInbox').length, 0); assert.equal(t.messages.get('p').labels.length, 0);
});
check('M-20', 'Conservación: depura el texto extraído antiguo (el original sigue en el servidor)', () => {
  const t = makeEnv();
  t.add('v', { from: 'mdiaz@acc-globalfood.com', date: new Date(Date.now() - 120 * 86400000), subject: 'Factura 7', atts: [{ name: 'F7.pdf', bytes: pdf('FACTURA 7777') }] });
  t.add('w', { from: 'mdiaz@acc-globalfood.com', date: new Date(), subject: 'Factura 6', atts: [{ name: 'F6.pdf', bytes: pdf('FACTURA 6666') }] });
  t.env.syncMail();
  assert.equal(t.env.depurarTextoAntiguo(), 1);
  const d = t.docs('mailInbox'); assert.equal(d.find(x => x.number === '7777').text, ''); assert.ok(d.find(x => x.number === '6666').text);
  assert.match(d.find(x => x.number === '7777').storageRef, /^neon:/);
});

check('M-21', 'Fallo parcial: si falla el 2.º adjunto, el mensaje no queda completado y se completa al reintentar', () => {
  const t = makeEnv();
  t.add('pp', { from: 'mdiaz@acc-globalfood.com', subject: 'Facturas', atts: [{ name: 'A.pdf', bytes: pdf('FACTURA 1001') }, { name: 'B.pdf', bytes: pdf('') }] });
  t.env.syncMail();
  assert.equal(t.messages.get('pp').labels.length, 0, 'no debe etiquetarse');
  assert.equal(t.docs('systemStatus')[0].status, 'pendiente');
  assert.ok(t.docs('mailProcessing').some(d => d.id.endsWith('pp_error')));
  t.messages.get('pp').atts[1].bytes = pdf('FACTURA 1002'); // segundo intento con lectura correcta
  t.env.syncMail();
  assert.equal(t.messages.get('pp').labels.length, 1);
  assert.deepEqual(t.docs('mailProcessing').filter(d => d.messageId === 'pp' && d.attachmentIndex !== undefined).map(d => d.status).sort(), ['guardado', 'guardado']);
  assert.equal(t.docs('mailInbox').length, 2);
});
check('M-22', 'Temporales de Drive se eliminan aunque falle la extracción (también en probarSinGuardar)', () => {
  const t = makeEnv({ failExtraction: 1 });
  t.add('t1', { from: 'mdiaz@acc-globalfood.com', subject: 'Factura', atts: [{ name: 'F.pdf', bytes: pdf('FACTURA 3003') }] });
  t.env.probarSinGuardar();
  assert.equal(t.temps(), 0, 'quedaron temporales tras error');
  const t2 = makeEnv({ failRemove: 2 }); // remove y papelera fallan: se anota y se limpia en la siguiente ejecución
  t2.add('t2', { from: 'mdiaz@acc-globalfood.com', subject: 'Factura', atts: [{ name: 'F.pdf', bytes: pdf('FACTURA 3004') }] });
  t2.env.syncMail();
  assert.equal(t2.temps(), 0, 'limpiarTemporales al final de la ejecución no eliminó el temporal');
  assert.equal(t2.docs('systemStatus')[0].temporalesPendientes, '0');
});
check('M-23', 'Contenido con factura y OV queda Por revisar aunque el asunto diga factura', () => {
  const t = makeEnv();
  t.add('am', { from: 'mdiaz@acc-globalfood.com', subject: 'Factura 5005', atts: [{ name: 'factura_5005.pdf', bytes: pdf('FACTURA ELECTRONICA N° 5005 referencia Pedido de ventas SM-0012345') }] });
  t.env.syncMail();
  const d = t.docs('mailInbox'); assert.equal(d.length, 1); assert.equal(d[0].kind, 'revisar'); assert.equal(d[0].status, 'por_revisar'); assert.match(d[0].storageRef, /^neon:/);
  const pr = t.docs('mailProcessing').find(d => d.messageId === 'am');
  assert.equal(pr.status, 'no_reconocido'); assert.match(pr.basis, /ambiguo/);
});
check('M-24', 'repararIncompletos reencola el correo cuyo proceso quedó a medias', () => {
  const t = makeEnv();
  t.add('rr', { from: 'mdiaz@acc-globalfood.com', subject: 'Factura', atts: [{ name: 'F.pdf', bytes: pdf('FACTURA 6006') }] });
  t.env.syncMail(); assert.equal(t.messages.get('rr').labels.length, 1);
  // Simula un corte después de etiquetar: el estado intermedio quedó 'en_proceso'.
  t.env.fsSet('mailProcessing', 'rr_0', { messageId: 'rr', status: 'en_proceso', filename: 'F.pdf' });
  const rep = t.env.repararIncompletos();
  assert.equal(rep.incompletos, 1); assert.equal(rep.reencolados, 1);
  assert.equal(t.messages.get('rr').labels.length, 0);
  t.env.syncMail();
  assert.equal(t.env.revisarIncompletos().incompletos, 0);
  assert.equal(t.docs('mailInbox').length, 1); assert.equal(Object.values(t.files).length, 1);
});
check('M-25', 'Archivo grande en varios bloques: se reconstruye idéntico', () => {
  const t = makeEnv();
  const big = pdf('FACTURA ELECTRONICA N° 990011 ' + 'x'.repeat(600000));
  t.add('g', { from: 'mdiaz@acc-globalfood.com', subject: 'Factura', atts: [{ name: 'G.pdf', bytes: big }] });
  t.env.syncMail();
  const f = Object.values(t.files)[0]; assert.equal(Object.keys(f.parts).length, 3); assert.ok(f.bytes.equals(Buffer.from(big)));
});
for (const r of results) console.log(r.join(' · '));
const failed = results.filter(r => !r[2].startsWith('Aprobado'));
if (failed.length) { console.error(`${failed.length} prueba(s) rechazada(s)`); process.exit(1); }
console.log(`Puente de correo → servidor Quality Hub (Neon), servicios simulados: ${results.length}/${results.length} pruebas aprobadas.`);
