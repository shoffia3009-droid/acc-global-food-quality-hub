// Acceso de clientes (p. ej. NDS): solo lectura de lo suyo: procesos NSC y NCC, despachos e informes de laboratorio.
// Todo lo demás se rechaza en server.mjs con 403; aquí no se lee ninguna otra colección.
const procKey = (v) => String(v ?? '').replace(/[^\dA-Za-z-]/g, '');
const norm = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** Nombres del cliente separados por coma («NDS, Nueces del Sur»). Calza si el nombre aparece como palabras completas. */
export function clienteCalza(nombreEnRegistro, cliente) {
  const c = ' ' + norm(nombreEnRegistro) + ' ';
  return String(cliente ?? '').split(/[,;/|]/).map(norm).filter(Boolean).some((n) => c.includes(' ' + n + ' '));
}
/** Eventos de procesos (NSC o NCC) cuyo encabezado vigente dice ese cliente (en Cliente o en Mandante). Sin pesajes ni impurezas ni firmas. */
export function clienteProcesoEvents(events, cliente, modulo = 'nsc') {
  const dead = new Set(events.map((e) => e.reemplaza).filter(Boolean));
  const anuladas = new Set(events.filter((e) => e.kind === 'anulacion').map((e) => e.reemplaza || e.data?.id).filter(Boolean));
  const live = events.filter((e) => !dead.has(e.id) && !anuladas.has(e.id) && e.kind !== 'anulacion');
  const owner = new Map();
  for (const e of live.filter((x) => x.kind === 'proceso').sort((a, b) => String(a.at).localeCompare(String(b.at)))) {
    if (!e.data) continue;
    const k = procKey(e.proceso), cur = owner.get(k) || {};
    owner.set(k, { cliente: Object.hasOwn(e.data, 'cliente') ? e.data.cliente : cur.cliente, mandante: Object.hasOwn(e.data, 'mandante') ? e.data.mandante : cur.mandante });
  }
  // Es del cliente si el proceso lo dice en «Cliente» o en «Mandante» (p. ej. mandante «nds»).
  const allowed = new Set([...owner].filter(([, o]) => clienteCalza(o.cliente, cliente) || clienteCalza(o.mandante, cliente)).map(([k]) => k));
  return live
    .filter((e) => ['proceso', 'analisis'].includes(e.kind) && allowed.has(procKey(e.proceso)))
    .map((e) => ({ id: e.id, at: e.at, kind: e.kind, proceso: procKey(e.proceso), data: e.data, ...(e.reemplaza ? { reemplaza: e.reemplaza } : {}), modulo }));
}
export const clienteNscEvents = (events, cliente) => clienteProcesoEvents(events, cliente, 'nsc');
/** Despachos del cliente: solo lo que corresponde mostrarle (sin proveedores, estados internos ni observaciones). */
export function clienteDespachos(records, cliente) {
  return records.filter((r) => r.type === 'despacho' && clienteCalza(r.cliente, cliente)).map((r) => ({
    id: r.id, fecha: String(r.fechaFinal || r.fecha || '').slice(0, 10), documento: r.documentoFinal || r.documento || '', tipo: r.kind === 'exportacion' ? 'Exportación' : 'Nacional',
    items: (Array.isArray(r.items) ? r.items : []).map((i) => ({ producto: i.producto || '', variedad: i.variedad || '', lote: i.lote || '', envase: i.envase || '', bultos: i.bultos ?? '', cantidad: i.cantidad ?? '' })),
  })).sort((a, b) => b.fecha.localeCompare(a.fecha));
}
/** Informes de laboratorio del cliente (la versión vigente de cada uno; sin observaciones internas). */
export function clienteLaboratorio(events, cliente) {
  const m = new Map();
  for (const e of events.filter((x) => x.modulo === 'labs' && x.kind === 'informe').sort((a, b) => String(a.at).localeCompare(String(b.at)))) m.set(e.data?.ref || e.id, e);
  return [...m.values()].filter((e) => !e.data?.anulado && clienteCalza(e.data?.cliente, cliente)).map((e) => ({
    id: e.id, lab: e.data.lab || '', producto: e.data.producto || '', lote: e.data.lote || '', entrega: e.data.entrega || '', salida: e.data.salida || '', analisis: e.data.analisis || '', resultado: e.data.resultado || 'Pendiente', pdf: !!(e.data.archivo || e.data.archivoMail), pdfDe: e.data.archivo?.de || '',
  })).sort((a, b) => String(b.salida).localeCompare(String(a.salida)));
}

export async function handleClienteApi({ req, res, url, pool, user, send }) {
  if (user.role !== 'cliente') return false;
  const route = url.pathname.replace(/^\/api\/cliente\//, '');
  if (req.method === 'GET' && (route === 'nsc' || route === 'ncc')) {
    const { rows } = await pool.query("SELECT document_id,data FROM acsa_documents WHERE collection_path='piscinasEventos' AND data->>'modulo'=$1", [route]);
    send(res, 200, { cliente: user.cliente || '', events: clienteProcesoEvents(rows.map(r => ({ ...r.data, id: r.document_id })), user.cliente, route) });
    return true;
  }
  if (req.method === 'GET' && route === 'despachos') {
    const { rows } = await pool.query("SELECT document_id,data FROM acsa_documents WHERE collection_path='qualityRecords' AND data->>'type'='despacho'");
    send(res, 200, { cliente: user.cliente || '', despachos: clienteDespachos(rows.map(r => ({ ...r.data, id: r.document_id })), user.cliente) });
    return true;
  }
  if (req.method === 'GET' && route === 'laboratorio') {
    const { rows } = await pool.query("SELECT document_id,data FROM acsa_documents WHERE collection_path='piscinasEventos' AND data->>'modulo'='labs'");
    send(res, 200, { cliente: user.cliente || '', informes: clienteLaboratorio(rows.map(r => ({ ...r.data, id: r.document_id })), user.cliente) });
    return true;
  }
  send(res, 403, { error: 'Cliente: acceso solo a sus informes' });
  return true;
}
