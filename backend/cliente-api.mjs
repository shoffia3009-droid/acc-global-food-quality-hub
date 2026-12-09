// Acceso de clientes (p. ej. NDS): solo lectura de los procesos de nuez sin cáscara (NSC) cuyo cliente es el suyo.
// Todo lo demás se rechaza en server.mjs con 403; aquí no se lee ninguna otra colección.
const procKey = v => String(v ?? '').replace(/[^\dA-Za-z-]/g, '');
const norm = v => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');

/** Eventos NSC que puede ver el cliente: los de procesos cuyo encabezado vigente dice ese cliente. Sin pesajes. */
export function clienteNscEvents(events, cliente) {
  // Varios nombres del mismo cliente separados por coma (ej. «NDS, Nueces del Sur»); también calza «Nueces del Sur SpA».
  const names = String(cliente ?? '').split(/[,;/|]/).map(norm).filter(Boolean);
  if (!names.length) return [];
  const match = (c) => names.some((n) => c === n || c.startsWith(n + ' '));
  const dead = new Set(events.map(e => e.reemplaza).filter(Boolean));
  const anuladas = new Set(events.filter(e => e.kind === 'anulacion').map(e => e.reemplaza || e.data?.id).filter(Boolean));
  const live = events.filter(e => !dead.has(e.id) && !anuladas.has(e.id) && e.kind !== 'anulacion');
  const owner = new Map();
  for (const e of live.filter(x => x.kind === 'proceso').sort((a, b) => String(a.at).localeCompare(String(b.at)))) {
    if (e.data && Object.hasOwn(e.data, 'cliente')) owner.set(procKey(e.proceso), norm(e.data.cliente));
  }
  const allowed = new Set([...owner].filter(([, c]) => match(c)).map(([k]) => k));
  return live
    .filter(e => ['proceso', 'analisis'].includes(e.kind) && allowed.has(procKey(e.proceso)))
    .map(e => ({ id: e.id, at: e.at, kind: e.kind, proceso: procKey(e.proceso), data: e.data, ...(e.reemplaza ? { reemplaza: e.reemplaza } : {}), modulo: 'nsc' }));
}

export async function handleClienteApi({ req, res, url, pool, user, send }) {
  if (user.role !== 'cliente') return false;
  if (url.pathname === '/api/cliente/nsc' && req.method === 'GET') {
    const { rows } = await pool.query("SELECT document_id,data FROM acsa_documents WHERE collection_path='piscinasEventos' AND data->>'modulo'='nsc'");
    send(res, 200, { cliente: user.cliente || '', events: clienteNscEvents(rows.map(r => ({ ...r.data, id: r.document_id })), user.cliente) });
    return true;
  }
  send(res, 403, { error: 'Cliente: acceso solo al informe NSC' });
  return true;
}
