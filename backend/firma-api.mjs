// BRC 3.3 / 2.10.2 · Firma personal con PIN: aunque varios controles usen la cuenta del área, cada registro queda
// firmado por la persona. El PIN se guarda solo como hash (scrypt + sal) en mailProcessing/firmante_<id>,
// colección que el navegador no puede leer salvo la Administración (y aun así el servidor nunca devuelve el hash).
import {scryptSync, randomBytes, timingSafeEqual, createHmac} from 'node:crypto';

const KIND = 'firmante_';
const MAX_FAILS = 5, LOCK_MS = 15 * 60_000, TOKEN_MS = 12 * 3600_000, ACCEPT_MS = 7 * 24 * 3600_000;
const fail = (m, s = 400) => { throw Object.assign(new Error(m), {status: s}); };
const isWriter = u => ['administrador', 'calidad'].includes(u.role);
const slug = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const hashPin = (pin, salt) => scryptSync(String(pin), Buffer.from(salt, 'hex'), 32).toString('hex');
const validPin = p => /^\d{4,6}$/.test(String(p || '')) && !/^(\d)\1+$/.test(p) && !['1234', '12345', '123456', '4321', '654321'].includes(p);
const key = () => createHmac('sha256', 'acsa-firma-v1').update(String(process.env.FIRMA_SECRET || process.env.DATABASE_URL || '')).digest();
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');

export function signFirma(payload) { const p = b64(payload); return p + '.' + createHmac('sha256', key()).update(p).digest('base64url'); }
/** Valida la firma de turno que viene con un registro: firmada por el servidor, del mismo usuario, emitida hace ≤ 7 días. */
export function readFirma(token, user, now = Date.now()) {
  const [p, s] = String(token || '').split('.');
  if (!p || !s) return null;
  const want = createHmac('sha256', key()).update(p).digest('base64url');
  if (want.length !== s.length || !timingSafeEqual(Buffer.from(want), Buffer.from(s))) return null;
  let c; try { c = JSON.parse(Buffer.from(p, 'base64url')); } catch { return null; }
  if (c.u !== user.uid || !(c.iat <= now + 60_000) || now - c.iat > ACCEPT_MS) return null;
  return {id: c.f, nombre: c.n};
}

async function load(pool, id) {
  const {rows} = await pool.query("SELECT data FROM acsa_documents WHERE collection_path='mailProcessing' AND document_id=$1", [KIND + id]);
  return rows[0]?.data || null;
}
async function save(pool, id, data) {
  await pool.query("INSERT INTO acsa_documents(collection_path,document_id,data,version) VALUES('mailProcessing',$1,$2,1) ON CONFLICT(collection_path,document_id) DO UPDATE SET data=EXCLUDED.data,version=acsa_documents.version+1,updated_at=now()", [KIND + id, JSON.stringify(data)]);
}

export async function handleFirmaApi({req, res, url, pool, user, body, send}) {
  if (!url.pathname.startsWith('/api/firma/')) return false;
  const path = url.pathname.slice('/api/firma/'.length);
  if (!isWriter(user) && user.role !== 'gerencia') fail('Sin permiso', 403);
  if (path === 'firmantes' && req.method === 'GET') {
    const {rows} = await pool.query("SELECT document_id,data FROM acsa_documents WHERE collection_path='mailProcessing' AND document_id LIKE 'firmante\\_%' ORDER BY document_id");
    send(res, 200, {firmantes: rows.map(r => ({id: r.document_id.slice(KIND.length), nombre: r.data.nombre, activo: r.data.activo !== false, tienePin: !!r.data.hash, bloqueado: (r.data.bloqueadoHasta || 0) > Date.now()})).filter(f => f.activo || user.role === 'administrador')});
    return true;
  }
  if (req.method !== 'POST') fail('Método no permitido', 405);
  const b = await body(req) || {};
  if (path === 'alta') {
    if (user.role !== 'administrador') fail('Solo la Administración agrega personas', 403);
    const nombre = String(b.nombre || '').trim().replace(/\s+/g, ' ').slice(0, 80), id = slug(nombre);
    if (nombre.length < 3 || !id) fail('Escribe nombre y apellido');
    if (await load(pool, id)) fail('Esa persona ya está en la lista', 409);
    await save(pool, id, {nombre, activo: true, creadoPor: user.email, creadoEn: new Date().toISOString()});
    send(res, 200, {ok: true, id}); return true;
  }
  const id = slug(b.id || ''), f = id && await load(pool, id);
  if (!f) fail('Persona no encontrada', 404);
  if (path === 'asignar') {
    // La Administración asigna el PIN (la persona puede cambiarlo después con su PIN actual).
    if (user.role !== 'administrador') fail('Solo la Administración asigna PIN', 403);
    if (!validPin(b.nuevo)) fail('El PIN debe tener 4 a 6 números, sin repetir el mismo número ni 1234/123456.');
    const salt = randomBytes(16).toString('hex');
    await save(pool, id, {...f, salt, hash: hashPin(b.nuevo, salt), fallos: 0, bloqueadoHasta: 0, pinAsignadoPor: user.email, pinAsignadoEn: new Date().toISOString()});
    send(res, 200, {ok: true}); return true;
  }
  if (path === 'reset' || path === 'activo') {
    if (user.role !== 'administrador') fail('Solo la Administración', 403);
    const next = path === 'reset' ? {...f, hash: '', salt: '', fallos: 0, bloqueadoHasta: 0, pinBorradoPor: user.email, pinBorradoEn: new Date().toISOString()} : {...f, activo: b.activo === true};
    await save(pool, id, next); send(res, 200, {ok: true}); return true;
  }
  if (f.activo === false) fail('Persona desactivada', 403);
  if ((f.bloqueadoHasta || 0) > Date.now()) fail('PIN bloqueado por intentos fallidos. Espera 15 minutos o pide a la Administración que lo reinicie.', 423);
  const check = async () => {
    const ok = f.hash && timingSafeEqual(Buffer.from(hashPin(b.pin, f.salt), 'hex'), Buffer.from(f.hash, 'hex'));
    if (!ok) {
      const fallos = (f.fallos || 0) + 1;
      await save(pool, id, {...f, fallos, bloqueadoHasta: fallos >= MAX_FAILS ? Date.now() + LOCK_MS : 0});
      fail(fallos >= MAX_FAILS ? 'PIN bloqueado 15 minutos por 5 intentos fallidos.' : `PIN incorrecto (${MAX_FAILS - fallos} intento${MAX_FAILS - fallos === 1 ? '' : 's'} más).`, 401);
    }
  };
  if (path === 'pin') {
    if (f.hash) await check();
    if (!validPin(b.nuevo)) fail('El PIN debe tener 4 a 6 números, sin repetir el mismo número ni 1234/123456.');
    const salt = randomBytes(16).toString('hex');
    await save(pool, id, {...f, salt, hash: hashPin(b.nuevo, salt), fallos: 0, bloqueadoHasta: 0, pinCambiadoEn: new Date().toISOString(), pinCambiadoDesde: user.email});
    send(res, 200, {ok: true, firma: signFirma({f: id, n: f.nombre, u: user.uid, iat: Date.now()}), nombre: f.nombre, expira: Date.now() + TOKEN_MS}); return true;
  }
  if (path === 'sesion') {
    if (!f.hash) fail('Primero crea tu PIN', 409);
    await check();
    if (f.fallos) await save(pool, id, {...f, fallos: 0, bloqueadoHasta: 0});
    send(res, 200, {firma: signFirma({f: id, n: f.nombre, u: user.uid, iat: Date.now()}), nombre: f.nombre, expira: Date.now() + TOKEN_MS}); return true;
  }
  fail('No encontrado', 404);
}
