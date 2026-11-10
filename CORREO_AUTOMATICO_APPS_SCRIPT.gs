/**
 * ACSA Quality Hub — Puente de correo (OV y facturas) sin Firebase Functions ni plan Blaze.
 * Versión 2026-10-23-d (sobre c: clasificación ambigua → Por revisar, temporales de Drive garantizados,
 * reparación de operaciones incompletas). Versión 2026-10-23-c. Corrige los hallazgos 01-11 de la auditoría del puente y la revisión 23-10 11:48
 * (simulación con extracción real, errores de extracción reintentables, cola verificada, autenticación
 * obligatoria, recuperación de operaciones incompletas, números validados, permisos mínimos y conservación).
 *
 * VERSIÓN NEON (2026-11-09): ya no escribe en Firestore (cerrado tras la migración); envía el índice y el texto
 * al servidor de Quality Hub (/api/mail/bridge) con la clave MAIL_BRIDGE_SECRET guardada en Propiedades del script.
 *
 * Flujo: Outlook (Reenviar o Redirigir) → buzón Google de Calidad → este script →
 *   · archivo ORIGINAL en el servidor Quality Hub (Neon), verificado por huella SHA-256
 *   · índice y texto extraído en el servidor Quality Hub → Neon /mailInbox (sin PDF en Base64)
 *   · estado individual de cada adjunto en el servidor (Neon) /mailProcessing
 *   · resumen de la ejecución en /systemStatus/mailBridge
 *
 * Requisitos (ver CONFIGURAR_CORREO_AUTOMATICO_SIN_BLAZE.md):
 *   - Servicios avanzados habilitados: Gmail API (v1) y Drive API (v3).
 *   - Propiedad del script MAIL_BRIDGE_SECRET = la misma clave configurada en Vercel (no se escribe en el código).
 *   - Ejecute primero probarSinGuardar() y luego syncMail() a mano; instale el activador solo después.
 */
const PROJECT_ID = 'recepciones-despachos';
const AUTHORIZED_SENDERS = [
  'mfarias@acc-globalfood.com',
  'calvarado@acc-globalfood.com',
  'mdiaz@acc-globalfood.com',
  'flehuede@acc-globalfood.com'
];
// Buzones Outlook que reenvían. Solo de ellos se acepta un "De:" declarado en el cuerpo.
const FORWARDING_MAILBOXES = ['cparraguez@acc-globalfood.com'];
// 10-11-2026: el PDF original ya NO se guarda en Drive; se guarda en el servidor Quality Hub (Neon), junto a su registro.
// Drive solo se usa para la conversión temporal a texto (archivo temporal en el Drive propio, se borra al instante).
const VERSION = '2026-11-10-neon-pdf';
const FILE_CHUNK = 262144;         // mismo tamaño de bloque que el servidor (256 KB)
const MAX_FILE_BYTES = 20971520;   // 20 MB
const BRIDGE_URL = 'https://acsa-quality-hub-backend.vercel.app/api/mail/bridge';
const TMP_PREFIX = 'tmp-acsa-';
const PROCESSED_LABEL = 'ACSA-procesado';
const ERROR_LABEL = 'ACSA-error';
const MAX_ATTEMPTS = 5;            // reintentos por mensaje antes de etiquetarlo ACSA-error
const MAX_MESSAGES_PER_RUN = 300;  // tope por ejecución (límite de 6 min de Apps Script)
const MAX_RUN_MS = 4.5 * 60 * 1000;
const SEARCH_WINDOW = 'newer_than:30d';
const MAX_TEXT_CHARS = 20000;      // texto extraído guardado en el servidor (no el archivo)
const TEXT_RETENTION_DAYS = 90;    // depurarTextoAntiguo(): borra el texto extraído; el original queda en el servidor
const ACCEPTED = /\.(pdf|xlsx|xls)$/i;

/* ---------- Funciones puras (probadas en tests/mail-bridge-test.mjs) ---------- */
function senderAddress(value) {
  const m = String(value || '').match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  return m ? m[0].toLowerCase() : '';
}
/** Primer bloque de reenvío de Outlook/Gmail: devuelve el remitente declarado o ''. */
function forwardedSender(body) {
  const text = String(body || '').slice(0, 20000).replace(/\r/g, '');
  const markers = /(?:^|\n)\s*(?:-{2,}\s*(?:Original Message|Mensaje original|Forwarded message|Mensaje reenviado)\s*-{2,}|_{10,})\s*\n/i;
  const start = text.search(markers);
  const block = start >= 0 ? text.slice(start, start + 3000) : text.slice(0, 3000);
  const m = block.match(/(?:^|\n)\s*\*?(?:De|From|Remitente)\s*:\*?\s*([^\n]+)/i);
  return m ? senderAddress(m[1]) : '';
}
/** Autenticación del mensaje externo según cabeceras de Gmail (SPF/DKIM/DMARC). */
/**
 * Origen confiable SOLO si Gmail certifica DMARC=pass para el dominio del remitente, o DKIM=pass con firma
 * del mismo dominio. Cabecera ausente, SPF solo, o firmas de otro dominio se rechazan.
 */
function authenticationResult(headerValue, domain) {
  const h = String(headerValue || '').toLowerCase();
  if (!h) return 'sin-cabecera';
  const d = String(domain || '').toLowerCase().replace(/[.]/g, '[.]');
  if (d && new RegExp('dmarc=pass[^;]*header[.]from=' + d).test(h)) return 'dmarc-pass';
  if (d && new RegExp('dkim=pass[^;]*header[.](?:i=@|d=|s=[^ ;]* header[.]d=)' + d).test(h)) return 'dkim-alineado';
  return /dmarc=fail|dkim=fail|spf=fail/.test(h) ? 'fallida' : 'no-verificable';
}
const TRUSTED_AUTH = ['dmarc-pass', 'dkim-alineado'];
/**
 * Remitente efectivo. Directo: remitente autorizado y autenticado.
 * Reenvío: el externo debe ser un buzón de reenvío autenticado; el "De:" interno es declarado.
 */
function resolveSender(from, body, authHeader) {
  const direct = senderAddress(from);
  const domain = direct.split('@')[1] || '';
  const auth = authenticationResult(authHeader, domain);
  if (AUTHORIZED_SENDERS.indexOf(direct) >= 0) {
    return TRUSTED_AUTH.indexOf(auth) < 0 ? { ok: false, reason: 'remitente autorizado sin autenticación confiable (' + auth + ')', direct, auth }
      : { ok: true, sender: direct, mode: 'directo', verification: auth, direct, auth };
  }
  if (FORWARDING_MAILBOXES.indexOf(direct) >= 0) {
    if (TRUSTED_AUTH.indexOf(auth) < 0) return { ok: false, reason: 'buzón de reenvío sin autenticación confiable (' + auth + ')', direct, auth };
    const declared = forwardedSender(body);
    if (AUTHORIZED_SENDERS.indexOf(declared) >= 0) {
      return { ok: true, sender: declared, mode: 'reenvio', verification: 'reenvio-declarado/' + auth, direct, auth };
    }
    return { ok: false, reason: declared ? 'remitente original no autorizado: ' + declared : 'reenvío sin cabecera De/From reconocible', direct, auth };
  }
  return { ok: false, reason: 'remitente no autorizado: ' + (direct || 'desconocido'), direct, auth };
}
/** Clasificación por contenido primero; asunto y nombre de archivo solo como respaldo. */
function classify(subject, filename, text) {
  const content = String(text || '').toLowerCase();
  const meta = (String(subject || '') + ' ' + String(filename || '')).toLowerCase();
  const inv = /factura\s+electr[oó]nica|\bfactura\b|\binvoice\b/;
  const ov = /pedido\s+de\s+ventas|orden\s+de\s+venta|\bsales\s+order\b/;
  const c = inv.test(content), o = ov.test(content);
  // Contenido con referencias a factura Y a OV: no se clasifica automáticamente (revisión 23-10 12:06).
  if (c && o) return { kind: 'revisar', basis: 'contenido ambiguo (factura y OV)' };
  if (c && !o) return { kind: 'factura', basis: 'contenido' };
  if (o && !c) return { kind: 'ov', basis: 'contenido' };
  const m1 = /(?:factura|invoice|\bfact\.?\s*\d+)/i.test(meta);
  const m2 = /(?:orden\s+de\s+venta|\bov\s*[-:#]?\s*\d+|\bpedido\s*[-:#]?\s*\d+)/i.test(meta);
  if (m1 && !m2) return { kind: 'factura', basis: 'asunto/archivo (contenido sin referencias)' };
  if (m2 && !m1) return { kind: 'ov', basis: 'asunto/archivo (contenido sin referencias)' };
  return { kind: 'revisar', basis: 'no reconocido' };
}
/**
 * Número de la OV o factura con formato validado. Devuelve {value, confidence}:
 *  - factura: folio de 3 a 10 dígitos (SII) tras "factura"/"invoice"/"folio"/"N°".
 *  - ov: código tipo SM-0012345 o número de 4+ dígitos tras "pedido de ventas"/"orden de venta"/"OV".
 * Contenido > asunto > nombre de archivo. Si no hay coincidencia válida, value = '' (revisión manual).
 */
function documentNumber(kind, subject, filename, text) {
  const sources = [['contenido', String(text || '').slice(0, 8000)], ['asunto', String(subject || '')], ['archivo', String(filename || '')]];
  const re = kind === 'factura'
    ? /(?:factura(?:\s+electr[oó]nica)?|invoice|folio)\s*(?:n[°ºo.]*\s*)?(?:folio\s*)?[:#-]?\s*(\d{3,10})(?![\d/])/i
    : /(?:pedido\s+de\s+ventas|pedido\s+venta|orden\s+de\s+venta|\bov)\s*(?:n[°ºo.]*\s*)?[:#-]?\s*((?:SM-?)?\d{4,12})(?![\d/])/i;
  for (const [where, src] of sources) {
    const m = src.match(re);
    if (m) return { value: m[1].toUpperCase(), confidence: where === 'contenido' ? 'alta' : 'media', source: where };
  }
  if (kind === 'ov') { const sm = String(text || subject || filename || '').match(/\b(SM-?\d{6,})\b/i); if (sm) return { value: sm[1].toUpperCase(), confidence: 'media', source: 'patron SM' }; }
  return { value: '', confidence: 'ninguna', source: '' };
}
function hex(bytes) { return bytes.map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join(''); }

/* ---------- Servidor Quality Hub (Neon). Reemplaza el acceso directo a Firestore. ---------- */
function bridge(payload) {
  const secret = PropertiesService.getScriptProperties().getProperty('MAIL_BRIDGE_SECRET');
  if (!secret) throw new Error('Falta la propiedad del script MAIL_BRIDGE_SECRET (Configuración del proyecto → Propiedades del script).');
  const res = UrlFetchApp.fetch(BRIDGE_URL, { method: 'post', contentType: 'application/json', headers: { 'x-acsa-mail-secret': secret },
    payload: JSON.stringify(payload), muteHttpExceptions: true });
  const code = res.getResponseCode(), body = res.getContentText();
  if (code >= 300) throw new Error('Servidor Quality Hub ' + code + ': ' + body.slice(0, 300));
  return JSON.parse(body);
}
/** Solo valores simples: las fechas viajan como texto ISO y los objetos como JSON. */
function plain(obj) {
  const o = {};
  Object.keys(obj).forEach(k => { const v = obj[k];
    o[k] = v instanceof Date ? v.toISOString() : v === undefined ? null : (v !== null && typeof v === 'object') ? JSON.stringify(v) : v; });
  return o;
}
/** Crea un documento SOLO si no existe (hallazgo 02). Devuelve 'creado' | 'existe' | lanza error. */
function fsCreate(collection, id, data) { return bridge({ op: 'create', collection, id, data: plain(data) }).result; }
function fsGet(collection, id) { return bridge({ op: 'get', collection, id }).document; }
/** Escribe un documento de estado propio del puente (sobrescritura intencional). */
function fsSet(collection, id, data, merge) { bridge({ op: 'set', collection, id, merge: merge === true, data: plain(data) }); }
function fsQuery(collection, field, cmp, value, limit) { return bridge({ op: 'query', collection, where: { field, cmp, value }, limit }).documents || []; }

/* ---------- Archivo original → servidor Quality Hub (Neon), en bloques verificados ---------- */
function contentTypeOf(name) { return /\.pdf$/i.test(name) ? 'application/pdf' : /\.xlsx$/i.test(name) ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : /\.xls$/i.test(name) ? 'application/vnd.ms-excel' : 'application/octet-stream'; }
/** Sube el original y devuelve 'neon:<id>'. Idempotente: el mismo archivo (misma huella) no se duplica. */
function uploadOriginal(bytes, docId, sha, name) {
  if (bytes.length > MAX_FILE_BYTES) throw new Error('Archivo mayor a 20 MB: ' + name);
  const init = bridge({ op: 'fileInit', collection: 'mailInbox', id: docId, filename: name, contentType: contentTypeOf(name), size: bytes.length, sha256: sha });
  if (init.storageRef) return init.storageRef; // ya estaba completo
  const parts = Math.ceil(bytes.length / FILE_CHUNK);
  for (let i = 0; i < parts; i++) bridge({ op: 'filePart', fileId: init.fileId, index: i, base64: Utilities.base64Encode(bytes.slice(i * FILE_CHUNK, (i + 1) * FILE_CHUNK)) });
  return bridge({ op: 'fileComplete', fileId: init.fileId }).storageRef;
}
/**
 * Texto del PDF/Excel: conversión temporal de Drive y exportación a texto. Lanza error si falla o si el
 * resultado está vacío: el mensaje NO se marca como procesado y se reintenta (máx. MAX_ATTEMPTS).
 */
function extractText(blob, name) {
  const isSheet = /\.(xlsx|xls)$/i.test(name);
  let tmp = null;
  try {
    tmp = Drive.Files.create({ name: TMP_PREFIX + name, mimeType: isSheet ? MimeType.GOOGLE_SHEETS : MimeType.GOOGLE_DOCS }, blob,
      isSheet ? { fields: 'id' } : { ocrLanguage: 'es', fields: 'id' });
    const url = 'https://www.googleapis.com/drive/v3/files/' + tmp.id + '/export?mimeType=' + encodeURIComponent(isSheet ? 'text/csv' : 'text/plain');
    const res = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    if (res.getResponseCode() >= 300) throw new Error('Drive export ' + res.getResponseCode());
    const text = res.getContentText().trim();
    if (!text) throw new Error('la conversión no produjo texto (¿PDF escaneado ilegible?)');
    return text;
  } finally {
    if (tmp && tmp.id) removeTemp(tmp.id); // se ejecuta también cuando la exportación o la lectura fallan
  }
}
/** Borra un temporal; si falla, lo envía a la papelera y lo anota para limpiarTemporales(). */
function removeTemp(id) {
  try { Drive.Files.remove(id); return true; } catch (e) {
    try { DriveApp.getFileById(id).setTrashed(true); return true; } catch (e2) {
      const props = PropertiesService.getScriptProperties(), list = JSON.parse(props.getProperty('tmpPendientes') || '[]');
      if (list.indexOf(id) < 0) list.push(id); props.setProperty('tmpPendientes', JSON.stringify(list.slice(-200)));
      console.error('Temporal no eliminado ' + id + ': ' + (e2.message || e2)); return false;
    }
  }
}
/**
 * Elimina temporales que hayan quedado (p. ej. si Apps Script cortó la ejecución por tiempo).
 * Se ejecuta al inicio de cada syncMail/probarSinGuardar; solo toca archivos propios con prefijo tmp-acsa-.
 */
function limpiarTemporales() {
  const props = PropertiesService.getScriptProperties();
  let removed = 0, left = [];
  JSON.parse(props.getProperty('tmpPendientes') || '[]').forEach(id => { if (removeTempQuiet(id)) removed++; else left.push(id); });
  const it = DriveApp.searchFiles("title contains '" + TMP_PREFIX + "' and trashed = false and 'me' in owners");
  while (it.hasNext()) { const f = it.next(); if (f.getName().indexOf(TMP_PREFIX) === 0 && removeTempQuiet(f.getId())) removed++; }
  props.setProperty('tmpPendientes', JSON.stringify(left));
  return { eliminados: removed, pendientes: left.length };
}
function removeTempQuiet(id) { try { Drive.Files.remove(id); return true; } catch (e) { try { DriveApp.getFileById(id).setTrashed(true); return true; } catch (e2) { return false; } } }
/** Verifica, antes de procesar, que el script llega al servidor Quality Hub con la clave correcta. */
function preflight() {
  const problems = [];
  try { fsGet('systemStatus', 'mailBridge'); }
  catch (e) { problems.push('Servidor Quality Hub: ' + (e.message || e) + ' (revise MAIL_BRIDGE_SECRET y que el servidor esté publicado)'); }
  return problems;
}

/* ---------- Procesamiento ---------- */
function labelId(name) {
  const found = (Gmail.Users.Labels.list('me').labels || []).filter(l => l.name === name)[0];
  return found ? found.id : Gmail.Users.Labels.create({ name, labelListVisibility: 'labelShow', messageListVisibility: 'show' }, 'me').id;
}
/** Lista paginada de MENSAJES (no hilos) pendientes (hallazgos 05 y 06). */
function pendingQuery() { return 'has:attachment ' + SEARCH_WINDOW + ' -in:spam -in:trash -label:' + PROCESSED_LABEL + ' -label:' + ERROR_LABEL; }
function countMessages(q, cap) {
  let n = 0, pageToken = null;
  do { const page = Gmail.Users.Messages.list('me', { q, maxResults: 100, pageToken }); n += (page.messages || []).length; pageToken = page.nextPageToken; } while (pageToken && n < cap);
  return n;
}
function pendingMessageIds(limit) {
  const q = pendingQuery();
  const ids = []; let pageToken = null;
  do {
    const page = Gmail.Users.Messages.list('me', { q, maxResults: 100, pageToken });
    (page.messages || []).forEach(m => ids.push(m.id));
    pageToken = page.nextPageToken;
  } while (pageToken && ids.length < limit);
  return ids.slice(0, limit);
}
function attempts(props, msgId, increment) {
  const key = 'try_' + msgId; const n = Number(props.getProperty(key) || 0) + (increment ? 1 : 0);
  if (increment) props.setProperty(key, String(n)); return n;
}

/**
 * Procesa un mensaje. Devuelve {terminal, results[]} — terminal=true cuando todos los adjuntos
 * quedaron en un estado final (guardado, duplicado, no reconocido, no autorizado).
 */
function processMessage(msgId, dryRun) {
  const msg = GmailApp.getMessageById(msgId);
  const receivedAt = msg.getDate();
  const who = resolveSender(msg.getFrom(), msg.getPlainBody(), msg.getHeader('Authentication-Results'));
  const atts = msg.getAttachments({ includeInlineImages: false, includeAttachments: true });
  const results = [];
  atts.forEach((att, index) => {
    const name = att.getName() || ('adjunto_' + (index + 1));
    const procId = msgId + '_' + index;
    const base = { messageId: msgId, threadId: msg.getThread().getId(), attachmentIndex: index, filename: name,
      subject: msg.getSubject(), fromHeader: msg.getFrom(), receivedAt: receivedAt.toISOString(), processedAt: new Date() };
    if (!ACCEPTED.test(name)) { results.push({ procId, data: { ...base, status: 'omitido_formato' } }); return; }
    if (!who.ok) { results.push({ procId, data: { ...base, status: 'remitente_no_autorizado', reason: who.reason, authentication: who.auth } }); return; }
    const bytes = att.getBytes();
    const sha = hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes));
    // La extracción también se ejecuta en probarSinGuardar (crea y borra un archivo temporal en Drive).
    // Un fallo detiene el mensaje completo: queda sin etiquetar y se reintenta.
    let text;
    try { text = extractText(att.copyBlob(), name); }
    catch (e) { throw new Error('Extracción de texto fallida en ' + name + ': ' + (e.message || e)); }
    const cls = classify(msg.getSubject(), name, text);
    const num = cls.kind === 'revisar' ? { value: '', confidence: 'ninguna', source: '' } : documentNumber(cls.kind, msg.getSubject(), name, text);
    if (dryRun) { results.push({ procId, data: { ...base, status: 'simulado', kind: cls.kind, classification: cls.basis, number: num.value, numberConfidence: num.confidence, sender: who.sender, senderVerification: who.verification, sha256: sha, textChars: text.length, textSample: text.slice(0, 160) } }); return; }
    const docId = 'sha_' + sha; // misma huella = mismo documento aunque llegue en otro correo (hallazgo 02)
    // Trazabilidad del paso intermedio: si algo falla a mitad de camino, este registro permite a
    // repararIncompletos() encontrar el correo de origen. Se reemplaza por el estado final.
    fsSet('mailProcessing', procId, { ...base, status: 'en_proceso', kind: cls.kind, sha256: sha, sender: who.sender });
    // 1) Registro (el archivo en Neon necesita su registro "padre"). Los no reconocidos también quedan registrados
    //    (kind 'revisar'), así su original se puede abrir; la app solo los muestra como OV/factura si se reclasifican.
    const created = fsCreate('mailInbox', docId, {
      kind: cls.kind, classification: cls.basis, number: num.value, numberConfidence: num.confidence, numberSource: num.source,
      numberStatus: num.value ? 'por_confirmar' : 'no_detectado', // la app exige confirmar el número antes de usarlo
      messageId: msgId, threadId: base.threadId, attachmentIndex: index, from: who.sender, sendMode: who.mode,
      senderVerification: who.verification, forwardedBy: who.mode === 'reenvio' ? who.direct : '',
      subject: base.subject, filename: name, receivedAt: base.receivedAt, sha256: sha, size: bytes.length,
      storageRef: '', text: text.slice(0, MAX_TEXT_CHARS),
      textTruncated: text.length > MAX_TEXT_CHARS, textStatus: 'ok', status: cls.kind === 'revisar' ? 'por_revisar' : 'nuevo', createdAtServer: new Date(), source: 'Apps Script'
    });
    const prev = created === 'existe' ? fsGet('mailInbox', docId) : null;
    // 2) Original en Neon (idempotente por huella) y enlace en el registro.
    let storageRef = prev && prev.storageRef ? prev.storageRef : '';
    if (!storageRef) { storageRef = uploadOriginal(bytes, docId, sha, name); fsSet('mailInbox', docId, { storageRef }, true); }
    if (cls.kind === 'revisar') {
      results.push({ procId, data: { ...base, status: 'no_reconocido', mailInboxId: docId, sha256: sha, storageRef, sender: who.sender, basis: cls.basis } });
      return;
    }
    // "existe" por un reintento de ESTE mismo adjunto no es duplicado.
    let status = created === 'creado' ? 'guardado' : 'duplicado';
    if (prev && prev.messageId === msgId && String(prev.attachmentIndex) === String(index)) status = 'guardado';
    results.push({ procId, data: { ...base, status, kind: cls.kind, mailInboxId: docId,
      sha256: sha, storageRef, sender: who.sender, senderVerification: who.verification } });
  });
  return { terminal: true, results };
}

function runBridge(dryRun) {
  const started = Date.now(), props = PropertiesService.getScriptProperties();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) { console.warn('Otra ejecución en curso.'); return null; }
  const totals = { revisados: 0, guardados: 0, duplicados: 0, noReconocidos: 0, noAutorizados: 0, omitidos: 0, errores: 0, reintentoPendiente: 0, aErrorDefinitivo: 0 };
  try {
    const temporales = limpiarTemporales();
    const problems = preflight();
    if (problems.length) {
      const fail = { lastRun: new Date().toISOString(), status: 'error', source: 'Apps Script', version: VERSION, preflight: problems.join(' | ') };
      console.error('Verificación previa fallida: ' + fail.preflight);
      if (!dryRun) { try { fsSet('systemStatus', 'mailBridge', fail); } catch (e) { console.error(e); } }
      return fail;
    }
    const done = dryRun ? null : labelId(PROCESSED_LABEL), failed = dryRun ? null : labelId(ERROR_LABEL);
    const ids = pendingMessageIds(MAX_MESSAGES_PER_RUN);
    for (const msgId of ids) {
      if (Date.now() - started > MAX_RUN_MS) break; // los restantes se cuentan abajo desde la cola real
      totals.revisados++;
      try {
        const out = processMessage(msgId, dryRun);
        out.results.forEach(r => {
          const s = r.data.status;
          if (s === 'guardado') totals.guardados++; else if (s === 'duplicado') totals.duplicados++;
          else if (s === 'no_reconocido') totals.noReconocidos++; else if (s === 'remitente_no_autorizado') totals.noAutorizados++;
          else if (s === 'omitido_formato') totals.omitidos++;
          if (dryRun) console.log(JSON.stringify(r.data)); else fsSet('mailProcessing', r.procId, r.data);
        });
        if (!dryRun) { Gmail.Users.Messages.modify({ addLabelIds: [done] }, 'me', msgId); props.deleteProperty('try_' + msgId); }
      } catch (error) {
        totals.errores++;
        console.error('Mensaje ' + msgId + ': ' + (error.stack || error));
        if (dryRun) continue;
        const n = attempts(props, msgId, true);
        try { fsSet('mailProcessing', msgId + '_error', { messageId: msgId, status: 'error', attempts: n, error: String(error.message || error).slice(0, 500), processedAt: new Date() }); } catch (e) { console.error(e); }
        if (n >= MAX_ATTEMPTS) { Gmail.Users.Messages.modify({ addLabelIds: [failed] }, 'me', msgId); totals.aErrorDefinitivo++; props.deleteProperty('try_' + msgId); }
        else totals.reintentoPendiente++;
      }
    }
    // Estado honesto: se consulta la COLA REAL de Gmail después de procesar. "ok" solo si la cola quedó vacía
    // y no hay correos en ACSA-error. Una simulación nunca informa "ok".
    const remaining = countMessages(pendingQuery(), 500);
    const withError = countMessages('label:' + ERROR_LABEL + ' ' + SEARCH_WINDOW, 500);
    totals.pendientesEnCola = remaining; totals.conErrorDefinitivo = withError;
    const status = dryRun ? 'simulacion' : withError || totals.aErrorDefinitivo ? 'error' : (remaining || totals.errores) ? 'pendiente' : 'ok';
    const after = limpiarTemporales();
    totals.temporalesEliminados = temporales.eliminados + after.eliminados; totals.temporalesPendientes = after.pendientes;
    const summary = { lastRun: new Date().toISOString(), status: after.pendientes && status === 'ok' ? 'pendiente' : status, source: 'Apps Script', version: VERSION, durationMs: Date.now() - started };
    Object.keys(totals).forEach(k => { summary[k] = totals[k]; });
    if (status === 'ok') summary.lastSuccessfulRun = summary.lastRun;
    if (dryRun) { console.log('SIMULACIÓN (no se guardó nada): ' + JSON.stringify(summary)); return summary; }
    fsSet('systemStatus', 'mailBridge', summary);
    return summary;
  } finally { lock.releaseLock(); }
}

/**
 * Recuperación: busca adjuntos que quedaron 'en_proceso' (el original se subió pero el registro no se completó).
 * Con reparar=true les quita las etiquetas al correo de origen para que syncMail lo vuelva a procesar.
 * El resultado queda en systemStatus/mailBridgeRecovery.
 */
function revisarIncompletos(reparar) {
  const pending = fsQuery('mailProcessing', 'status', 'eq', 'en_proceso', 500).filter(d => d.data && d.data.messageId);
  const out = { revisadoEn: new Date().toISOString(), incompletos: pending.length, ejemplos: pending.slice(0, 20).map(d => d.data.filename || d.id).join(' | ') };
  if (reparar && pending.length) {
    const done = labelId(PROCESSED_LABEL), failed = labelId(ERROR_LABEL);
    let requeued = 0, inQueue = 0;
    pending.map(d => d.data.messageId).filter((v, i, a) => a.indexOf(v) === i).forEach(msgId => {
      const m = Gmail.Users.Messages.get('me', msgId, { format: 'minimal' });
      const labels = m.labelIds || [];
      if (labels.indexOf(done) >= 0 || labels.indexOf(failed) >= 0) {
        Gmail.Users.Messages.modify({ removeLabelIds: [done, failed] }, 'me', msgId); PropertiesService.getScriptProperties().deleteProperty('try_' + msgId); requeued++;
      } else inQueue++;
    });
    out.reencolados = requeued; out.yaEnCola = inQueue;
  }
  fsSet('systemStatus', 'mailBridgeRecovery', out);
  console.log(JSON.stringify(out));
  return out;
}
/** Detecta y repara: deja en cola los correos cuyo registro quedó incompleto. Luego ejecute syncMail. */
function repararIncompletos() { return revisarIncompletos(true); }
/** Mensajes de origen de una huella según mailProcessing (incluye intentos con error). */
function processingMessageIds(sha) {
  const ids = [];
  fsQuery('mailProcessing', 'sha256', 'eq', sha, 20).forEach(d => { const v = d.data && d.data.messageId; if (v && ids.indexOf(v) < 0) ids.push(v); });
  return ids;
}
/** Conservación: borra el texto extraído de registros con más de TEXT_RETENTION_DAYS (el original sigue en el servidor). */
function depurarTextoAntiguo() {
  const cutoff = new Date(Date.now() - TEXT_RETENTION_DAYS * 86400000).toISOString();
  let n = 0;
  fsQuery('mailInbox', 'receivedAt', 'lt', cutoff, 500).forEach(d => {
    if (!d.data || !d.data.text) return;
    try { fsSet('mailInbox', d.id, { text: '', textPurgedAt: new Date() }, true); n++; } catch (e) { console.error(e); }
  });
  console.log('Texto depurado en ' + n + ' registro(s) anteriores a ' + cutoff);
  return n;
}

/** Ejecutar primero: muestra en el registro qué haría (incluida la extracción real), sin guardar ni etiquetar. */
function probarSinGuardar() { return runBridge(true); }
/** Sincronización real (manual o por activador). */
function syncMail() { return runBridge(false); }
function installTrigger() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'syncMail').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('syncMail').timeBased().everyMinutes(5).create();
}
