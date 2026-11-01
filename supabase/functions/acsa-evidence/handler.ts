// ACSA Quality Hub · Edge Function "acsa-evidence" (Supabase Storage para evidencias).
// - Autenticación: token de Firebase Auth (proyecto recepciones-despachos), verificado con las claves públicas de Google.
// - Permisos: se consultan con el MISMO token en Firestore, así que deciden las reglas publicadas:
//     subir    → perfil activo con rol administrador o calidad, y solo bajo evidencias/{uid propio}/
//     descargar→ archivo propio, o archivo referenciado en qualityEvidence (Firestore aplica authorized()).
// - No usa claves de servicio de Google. La service_role de Supabase vive solo en el servidor (variable del entorno).
// - Nunca sobrescribe ni borra: los archivos de evidencia son inmutables.
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "npm:jose@5.9.6";

export const MAX_BYTES = 50 * 1024 * 1024;
export const ALLOWED_TYPES = new Set([
  "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/msword",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/csv", "text/plain", "video/mp4", "video/quicktime",
]);
const ORIGIN_RE = /^https:\/\/(recepciones-despachos(--[a-z0-9-]+)?\.web\.app|recepciones-despachos\.firebaseapp\.com)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const PATH_RE = /^evidencias\/([A-Za-z0-9]{10,128})\/[A-Za-z0-9._\/-]{1,700}$/;

export interface Store {
  upload(path: string, body: Uint8Array, contentType: string): Promise<{ ok: true } | { ok: false; exists?: boolean; message: string }>;
  download(path: string): Promise<{ ok: true; body: Blob } | { ok: false; status: number; message: string }>;
}
export interface Deps {
  projectId: string;
  bucket: string;
  store: Store;
  jwks?: JWTVerifyGetKey;
  fetchFn?: typeof fetch;
  log?: (event: Record<string, unknown>) => void;
}

const GOOGLE_JWKS = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

function cors(origin: string | null): Record<string, string> {
  const h: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, content-type, x-acsa-action, x-acsa-path, apikey, x-client-info",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Max-Age": "3600",
    "Vary": "Origin",
  };
  if (origin && ORIGIN_RE.test(origin)) h["Access-Control-Allow-Origin"] = origin;
  return h;
}
const json = (body: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json", "Cache-Control": "no-store" } });

export function validPath(path: string, uid?: string): boolean {
  const m = PATH_RE.exec(path || "");
  if (!m || path.includes("..") || path.includes("//")) return false;
  return uid ? m[1] === uid : true;
}

function fsValue(v: any): any {
  if (!v || typeof v !== "object") return undefined;
  if ("stringValue" in v) return v.stringValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("integerValue" in v) return Number(v.integerValue);
  return undefined;
}

export function createHandler(deps: Deps) {
  const jwks = deps.jwks ?? createRemoteJWKSet(new URL(GOOGLE_JWKS));
  const f = deps.fetchFn ?? fetch;
  const log = deps.log ?? ((e) => console.log(JSON.stringify(e)));
  const fsBase = `https://firestore.googleapis.com/v1/projects/${deps.projectId}/databases/(default)/documents`;

  async function verify(token: string) {
    const { payload } = await jwtVerify(token, jwks, {
      issuer: `https://securetoken.google.com/${deps.projectId}`,
      audience: deps.projectId,
      algorithms: ["RS256"],
    });
    if (!payload.sub || typeof payload.email !== "string") throw new Error("token sin usuario");
    return { uid: String(payload.sub), email: String(payload.email).toLowerCase(), verified: payload.email_verified === true };
  }

  async function profile(token: string, email: string) {
    const r = await f(`${fsBase}/usuariosAutorizados/${encodeURIComponent(email)}`, { headers: { Authorization: `Bearer ${token}` } });
    if (r.status === 404) return null;
    if (!r.ok) throw Object.assign(new Error(`Firestore perfil ${r.status}`), { status: r.status });
    const doc = await r.json();
    const fields = doc?.fields || {};
    return { activo: fsValue(fields.activo) === true, rol: String(fsValue(fields.rol) || ""), uid: String(fsValue(fields.uid) || "") };
  }

  // Colecciones cuyos documentos apuntan a archivos del bucket (evidencias y documentos generados).
  const REFERENCING = ["qualityEvidence", "documentosGenerados"];
  async function referencedIn(token: string, path: string, collectionId: string) {
    const body = {
      structuredQuery: {
        from: [{ collectionId }],
        where: { fieldFilter: { field: { fieldPath: "storageRef" }, op: "EQUAL", value: { stringValue: path } } },
        limit: 1,
      },
    };
    const r = await f(`${fsBase}:runQuery`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) return false; // reglas: sin permiso de lectura → no autorizado
    const rows = await r.json();
    return Array.isArray(rows) && rows.some((x: any) => x?.document);
  }
  async function referencedEvidence(token: string, path: string) {
    for (const c of REFERENCING) if (await referencedIn(token, path, c)) return true;
    return false;
  }

  return async function handle(req: Request): Promise<Response> {
    const origin = req.headers.get("Origin");
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
    if (origin && !ORIGIN_RE.test(origin)) return json({ error: "Origen no permitido." }, 403, origin);
    const action = (req.headers.get("X-ACSA-Action") || "").toLowerCase();
    const path = req.headers.get("X-ACSA-Path") || "";
    if (!["upload", "download"].includes(action)) return json({ error: "Acción no reconocida." }, 400, origin);
    if ((action === "upload" && req.method !== "POST") || (action === "download" && req.method !== "GET")) return json({ error: "Método no permitido." }, 405, origin);
    if (!validPath(path)) return json({ error: "Ruta de evidencia no válida." }, 400, origin);

    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Sesión requerida." }, 401, origin);
    let user;
    try { user = await verify(token); } catch { return json({ error: "Sesión no válida o expirada. Vuelva a iniciar sesión." }, 401, origin); }

    let p;
    try { p = await profile(token, user.email); }
    catch (e) { log({ ev: "perfil-error", status: (e as any).status }); return json({ error: "No se pudo verificar el perfil en Firebase." }, 502, origin); }
    const identityOk = p && (user.verified || p.uid === user.uid);
    if (!p || !p.activo || !identityOk) { log({ ev: "denegado", action, motivo: "perfil" }); return json({ error: "Su perfil no está autorizado en el Quality Hub." }, 403, origin); }

    if (action === "upload") {
      if (!["administrador", "calidad"].includes(p.rol)) return json({ error: "Su rol no permite subir evidencias." }, 403, origin);
      if (!validPath(path, user.uid)) return json({ error: "Solo puede subir evidencias en su propia carpeta." }, 403, origin);
      const contentType = (req.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
      if (!ALLOWED_TYPES.has(contentType)) return json({ error: `Tipo de archivo no permitido (${contentType || "sin tipo"}).` }, 415, origin);
      const declared = Number(req.headers.get("Content-Length") || 0);
      if (declared > MAX_BYTES) return json({ error: "El archivo supera 50 MB." }, 413, origin);
      const body = new Uint8Array(await req.arrayBuffer());
      if (!body.byteLength) return json({ error: "Archivo vacío." }, 400, origin);
      if (body.byteLength > MAX_BYTES) return json({ error: "El archivo supera 50 MB." }, 413, origin);
      const r = await deps.store.upload(path, body, contentType);
      if (!r.ok && !r.exists) { log({ ev: "upload-error", message: r.message }); return json({ error: "No se pudo guardar el archivo. Reintente." }, 502, origin); }
      log({ ev: "upload", uid: user.uid, bytes: body.byteLength, type: contentType, duplicado: !r.ok });
      return json({ path, bucket: deps.bucket, size: body.byteLength, contentType, alreadyExisted: !r.ok }, r.ok ? 201 : 200, origin);
    }

    const own = validPath(path, user.uid);
    if (!own && !(await referencedEvidence(token, path))) { log({ ev: "denegado", action, motivo: "sin referencia" }); return json({ error: "No tiene acceso a esta evidencia." }, 403, origin); }
    const d = await deps.store.download(path);
    if (!d.ok) return json({ error: d.status === 404 ? "Archivo no encontrado." : "No se pudo leer el archivo." }, d.status === 404 ? 404 : 502, origin);
    log({ ev: "download", uid: user.uid, own });
    return new Response(d.body, { status: 200, headers: { ...cors(origin), "Content-Type": d.body.type || "application/octet-stream", "Cache-Control": "private, no-store" } });
  };
}
