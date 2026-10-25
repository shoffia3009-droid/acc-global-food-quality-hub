// Verificación INDEPENDIENTE de una importación RG-CL-001 contra Firestore real (solo lectura).
// No usa la app ni su caché: lee por la API REST de Firestore con la sesión de Firebase CLI
// (npx firebase login de una cuenta Propietaria). No escribe, no modifica, no borra.
//
//   node scripts/verificar-importacion.mjs              (última importación)
//   node scripts/verificar-importacion.mjs imp_17...    (una importación concreta)
import {analysisId} from '../reception-analytics.js';

const fromFs = v => v == null ? null : 'stringValue' in v ? v.stringValue : 'integerValue' in v ? Number(v.integerValue)
  : 'doubleValue' in v ? v.doubleValue : 'booleanValue' in v ? v.booleanValue : 'timestampValue' in v ? v.timestampValue
  : 'nullValue' in v ? null : 'arrayValue' in v ? (v.arrayValue.values || []).map(fromFs)
  : 'mapValue' in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, fromFs(x)])) : null;
const docData = d => fromFs({mapValue: {fields: d.fields || {}}});

export async function verifyImport({projectId, token, importId = '', fetchImpl = fetch, log = console.log}) {
  const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
  const get = async url => { const r = await fetchImpl(url, {headers: {Authorization: `Bearer ${token}`}}); return {status: r.status, ok: r.ok, body: r.ok ? await r.json() : null}; };
  let imp;
  if (importId) { const r = await get(`${base}/receptionImports/${encodeURIComponent(importId)}`); if (!r.ok) throw new Error(`No existe la importación ${importId} (HTTP ${r.status})`); imp = {id: importId, ...docData(r.body)}; }
  else {
    const all = []; let page = '';
    do { const r = await get(`${base}/receptionImports?pageSize=300${page ? `&pageToken=${encodeURIComponent(page)}` : ''}`); if (!r.ok) throw new Error(`No se pudo leer receptionImports (HTTP ${r.status})`);
      for (const d of r.body.documents || []) all.push({id: d.name.split('/').pop(), ...docData(d)}); page = r.body.nextPageToken || ''; } while (page);
    if (!all.length) throw new Error('No hay importaciones registradas en receptionImports.');
    imp = all.sort((a, b) => String(a.at).localeCompare(String(b.at))).pop();
  }
  const out = {importacion: imp.id, archivo: imp.archivo, sha256: imp.sha256, por: imp.importedBy, at: imp.at,
    informadosVerificados: 0, existenEnServidor: 0, faltan: [], otroArchivo: [], informadosConProblema: []};
  for (const r of imp.detalle || []) {
    if (r.estado !== 'verificado') { if (['fallido', 'sin confirmar', 'requiere corrección'].includes(r.estado)) out.informadosConProblema.push(`${r.hoja} (${r.estado})`); continue; }
    out.informadosVerificados++;
    const id = analysisId({lote: r.lote, fecha: r.fecha}, r.hoja);
    const d = await get(`${base}/receptionAnalyses/${encodeURIComponent(id)}`);
    if (!d.ok) { out.faltan.push(`${r.hoja} → ${id} (HTTP ${d.status})`); continue; }
    const data = docData(d.body);
    if (data.source?.sha256 !== imp.sha256) out.otroArchivo.push(`${r.hoja} → ${id}`); else out.existenEnServidor++;
  }
  out.resultado = out.faltan.length || out.otroArchivo.length ? 'NO COINCIDE' : out.informadosConProblema.length ? 'COINCIDE (con hojas pendientes de corregir o reintentar)' : 'COINCIDE';
  return out;
}

if (process.argv[1]?.endsWith('verificar-importacion.mjs')) {
  const {cliToken} = await import('./restaurar-respaldo.mjs');
  const res = await verifyImport({projectId: 'recepciones-despachos', token: await cliToken(), importId: process.argv[2] || ''});
  console.log(JSON.stringify(res, null, 1));
  console.log(res.resultado === 'NO COINCIDE' ? 'ATENCIÓN: el servidor no tiene lo que la app informó.' : 'Lectura directa del servidor coincide con el informe. Nada fue escrito.');
  if (res.resultado === 'NO COINCIDE') process.exitCode = 2;
}