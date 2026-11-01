// deno test -A supabase/functions/acsa-evidence/handler.test.ts
import { strict as A } from "node:assert";
const assertEquals = (a: unknown, b: unknown, m?: string) => A.deepStrictEqual(a, b, m);
const assert = (v: unknown, m?: string) => A.ok(v, m);
import { SignJWT, generateKeyPair, exportJWK, createLocalJWKSet } from "npm:jose@5.9.6";
import { createHandler, validPath, type Store } from "./handler.ts";

const PROJECT = "recepciones-despachos";
const { publicKey, privateKey } = await generateKeyPair("RS256");
const jwk = { ...(await exportJWK(publicKey)), kid: "k1", alg: "RS256" };
const jwks = createLocalJWKSet({ keys: [jwk] });
const other = await generateKeyPair("RS256");

const UID_CAL = "calidadUid0000001", UID_CON = "consultaUid000001", UID_ADM = "adminUid000000001";
async function token(sub: string, email: string, { verified = true, key = privateKey, iss = `https://securetoken.google.com/${PROJECT}`, aud = PROJECT, exp = "1h" } = {}) {
  return await new SignJWT({ email, email_verified: verified }).setProtectedHeader({ alg: "RS256", kid: "k1" })
    .setSubject(sub).setIssuer(iss).setAudience(aud).setIssuedAt().setExpirationTime(exp).sign(key);
}
const profiles: Record<string, any> = {
  "calidad@acc-globalfood.com": { activo: true, rol: "calidad", uid: UID_CAL },
  "consulta@acc-globalfood.com": { activo: true, rol: "consulta", uid: UID_CON },
  "admin@acc-globalfood.com": { activo: true, rol: "administrador", uid: UID_ADM },
  "inactivo@acc-globalfood.com": { activo: false, rol: "calidad", uid: "inactivoUid000001" },
};
const evidenceRefs = new Set<string>();
const docRefs = new Set<string>();
const fsCalls: string[] = [];
const fetchFn = (async (url: string | URL, init?: RequestInit) => {
  const u = String(url); fsCalls.push(u);
  if (u.includes(":runQuery")) {
    const q = JSON.parse(String(init?.body));
    const path = q.structuredQuery.where.fieldFilter.value.stringValue;
    const col = q.structuredQuery.from[0].collectionId;
    const hit = col === "documentosGenerados" ? docRefs.has(path) : evidenceRefs.has(path);
    return new Response(JSON.stringify(hit ? [{ document: { name: "x" } }] : [{ readTime: "t" }]), { status: 200 });
  }
  const email = decodeURIComponent(u.split("/usuariosAutorizados/")[1] || "");
  if (email === "caido@acc-globalfood.com") return new Response("{}", { status: 503 });
  const p = profiles[email];
  if (!p) return new Response("{}", { status: 404 });
  return new Response(JSON.stringify({ fields: { activo: { booleanValue: p.activo }, rol: { stringValue: p.rol }, uid: { stringValue: p.uid } } }), { status: 200 });
}) as typeof fetch;
const files = new Map<string, { body: Uint8Array; type: string }>();
const store: Store = {
  async upload(path, body, type) { if (files.has(path)) return { ok: false, exists: true, message: "The resource already exists" }; files.set(path, { body, type }); return { ok: true }; },
  async download(path) { const f = files.get(path); return f ? { ok: true, body: new Blob([f.body as BlobPart], { type: f.type }) } : { ok: false, status: 404, message: "Object not found" }; },
};
const logs: any[] = [];
const handle = createHandler({ projectId: PROJECT, bucket: "acsa-quality-hub", store, jwks, fetchFn, log: (e) => logs.push(e) });
const ORIGIN = "https://recepciones-despachos.web.app";
const up = (tok: string | null, path: string, body: BodyInit = new Uint8Array([1, 2, 3]), type = "image/jpeg", origin = ORIGIN) =>
  handle(new Request("https://x/functions/v1/acsa-evidence", { method: "POST", body, headers: { ...(tok ? { Authorization: `Bearer ${tok}` } : {}), "X-ACSA-Action": "upload", "X-ACSA-Path": path, "Content-Type": type, Origin: origin } }));
const down = (tok: string, path: string) =>
  handle(new Request("https://x/functions/v1/acsa-evidence", { method: "GET", headers: { Authorization: `Bearer ${tok}`, "X-ACSA-Action": "download", "X-ACSA-Path": path, Origin: ORIGIN } }));

const tCal = await token(UID_CAL, "calidad@acc-globalfood.com");
const tCon = await token(UID_CON, "consulta@acc-globalfood.com");
const tAdm = await token(UID_ADM, "admin@acc-globalfood.com");
const pCal = `evidencias/${UID_CAL}/registros/R1/evidencias/1730000000_foto.jpg`;

Deno.test("rutas: solo evidencias/{uid}/..., sin '..' ni '//'", () => {
  assert(validPath(pCal, UID_CAL));
  assert(!validPath(pCal, UID_CON));
  assert(!validPath(`evidencias/${UID_CAL}/../${UID_CON}/x.jpg`));
  assert(!validPath(`evidencias/${UID_CAL}//x.jpg`));
  assert(!validPath(`otros/${UID_CAL}/x.jpg`));
  assert(!validPath(`evidencias/${UID_CAL}/a b.jpg`));
});

Deno.test("CORS: preflight del sitio y de canales de prueba; otro origen rechazado", async () => {
  const pre = await handle(new Request("https://x", { method: "OPTIONS", headers: { Origin: "https://recepciones-despachos--prueba-abc123.web.app" } }));
  assertEquals(pre.status, 204);
  assertEquals(pre.headers.get("Access-Control-Allow-Origin"), "https://recepciones-despachos--prueba-abc123.web.app");
  assert(pre.headers.get("Access-Control-Allow-Headers")!.includes("x-acsa-path"));
  const bad = await up(tCal, pCal, undefined, "image/jpeg", "https://evil.example");
  assertEquals(bad.status, 403);
  assertEquals(bad.headers.get("Access-Control-Allow-Origin"), null);
});

Deno.test("calidad sube a su carpeta → 201; repetir es idempotente → 200 sin sobrescribir", async () => {
  const r = await up(tCal, pCal, new Uint8Array([9, 9, 9, 9]));
  assertEquals(r.status, 201);
  const j = await r.json(); assertEquals(j.path, pCal); assertEquals(j.size, 4);
  const again = await up(tCal, pCal, new Uint8Array([7]));
  assertEquals(again.status, 200); assertEquals((await again.json()).path, pCal);
  assertEquals(files.get(pCal)!.body.length, 4, "no se sobrescribe");
});

Deno.test("archivo grande (5 MB, PDF) y Word se aceptan", async () => {
  const big = new Uint8Array(5 * 1024 * 1024);
  assertEquals((await up(tCal, `evidencias/${UID_CAL}/req/ficha.pdf`, big, "application/pdf")).status, 201);
  assertEquals((await up(tCal, `evidencias/${UID_CAL}/req/informe.docx`, new Uint8Array([1]), "application/vnd.openxmlformats-officedocument.wordprocessingml.document")).status, 201);
});

Deno.test("rechazos de subida: sin sesión, token falso/expirado/otro proyecto, consulta, carpeta ajena, tipo, vacío, >50 MB", async () => {
  assertEquals((await up(null, pCal)).status, 401);
  assertEquals((await up(await token(UID_CAL, "calidad@acc-globalfood.com", { key: other.privateKey }), pCal)).status, 401);
  assertEquals((await up(await token(UID_CAL, "calidad@acc-globalfood.com", { exp: "-1m" }), pCal)).status, 401);
  assertEquals((await up(await token(UID_CAL, "calidad@acc-globalfood.com", { aud: "otro-proyecto", iss: "https://securetoken.google.com/otro-proyecto" }), pCal)).status, 401);
  assertEquals((await up(tCon, `evidencias/${UID_CON}/x.jpg`)).status, 403, "rol consulta no sube");
  assertEquals((await up(tCal, `evidencias/${UID_ADM}/x.jpg`)).status, 403, "carpeta ajena");
  assertEquals((await up(await token("inactivoUid000001", "inactivo@acc-globalfood.com"), "evidencias/inactivoUid000001/x.jpg")).status, 403);
  assertEquals((await up(await token("desconocidoUid001", "nadie@acc-globalfood.com"), "evidencias/desconocidoUid001/x.jpg")).status, 403);
  assertEquals((await up(tCal, `evidencias/${UID_CAL}/x.exe`, new Uint8Array([1]), "application/x-msdownload")).status, 415);
  assertEquals((await up(tCal, `evidencias/${UID_CAL}/vacio.jpg`, new Uint8Array([]))).status, 400);
  assertEquals((await up(tCal, `evidencias/${UID_CAL}/enorme.mp4`, new Uint8Array(50 * 1024 * 1024 + 1), "video/mp4")).status, 413);
});

Deno.test("identidad: correo sin verificar solo pasa si el perfil tiene el mismo uid", async () => {
  assertEquals((await up(await token(UID_CAL, "calidad@acc-globalfood.com", { verified: false }), `evidencias/${UID_CAL}/nv.jpg`)).status, 201);
  assertEquals((await up(await token("intrusoUid0000001", "calidad@acc-globalfood.com", { verified: false }), "evidencias/intrusoUid0000001/nv.jpg")).status, 403);
});

Deno.test("Firestore caído al leer perfil → 502 (la app reintenta)", async () => {
  assertEquals((await up(await token("caidoUid000000001", "caido@acc-globalfood.com"), "evidencias/caidoUid000000001/x.jpg")).status, 502);
});

Deno.test("descarga: dueño sí; otro usuario solo si qualityEvidence la referencia; inexistente 404", async () => {
  const own = await down(tCal, pCal);
  assertEquals(own.status, 200); assertEquals(new Uint8Array(await own.arrayBuffer()).length, 4);
  assertEquals((await down(tCon, pCal)).status, 403, "sin referencia en Firestore");
  evidenceRefs.add(pCal);
  const shared = await down(tCon, pCal);
  assertEquals(shared.status, 200, "consulta ve evidencia registrada"); await shared.body?.cancel();
  assertEquals((await down(tCal, `evidencias/${UID_CAL}/no-existe.jpg`)).status, 404);
  assertEquals((await handle(new Request("https://x", { method: "POST", headers: { Authorization: `Bearer ${tCal}`, "X-ACSA-Action": "download", "X-ACSA-Path": pCal } }))).status, 405);
});

Deno.test("documento generado: otro usuario lo descarga si documentosGenerados lo referencia", async () => {
  const pDoc = `evidencias/${UID_CAL}/reportes/exportacion/2026/11/informe.pdf`;
  assertEquals((await up(tCal, pDoc, new Uint8Array([5, 5]), "application/pdf")).status, 201);
  assertEquals((await down(tCon, pDoc)).status, 403);
  docRefs.add(pDoc);
  const ok = await down(tCon, pDoc); assertEquals(ok.status, 200); await ok.body?.cancel();
});

Deno.test("registros sin datos sensibles (sin token, correo ni contenido)", () => {
  const dump = JSON.stringify(logs);
  assert(!dump.includes("eyJ"), "sin tokens"); assert(!dump.includes("@acc-globalfood.com"), "sin correos");
  assert(logs.some((l) => l.ev === "upload"));
});
