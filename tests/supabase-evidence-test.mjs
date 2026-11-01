// Evidencias en Supabase: la referencia guardada en qualityEvidence debe cumplir la regla publicada de Firestore.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const rules = fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
const config = fs.readFileSync(new URL('../config.js', import.meta.url), 'utf8');
const fn = fs.readFileSync(new URL('../supabase/functions/acsa-evidence/handler.ts', import.meta.url), 'utf8');
// La regla exige storageRef = evidencias/{uid}/...
assert.ok(rules.includes("storageRef.matches('^evidencias/' + request.auth.uid + '/.+')"), 'regla de storageRef vigente');
const uid = 'AbCdEf1234567890XyZ987654321';
const ruleRe = new RegExp('^evidencias/' + uid + '/.+');
// uploadBlobToSupabase devuelve la ruta simple (antes «supabase:evidencias/…», rechazada por la regla).
const fnBody = app.slice(app.indexOf('async function uploadBlobToSupabase'), app.indexOf('function isSupabaseRef'));
assert.ok(/return result\.path;/.test(fnBody) && !/return `supabase:/.test(fnBody), 'referencia compatible con reglas');
const storageObjectPath = new Function('currentUser', 'path', app.match(/function storageObjectPath\(path\)\{(return [^\n]*?)\}\n/)[1]);
const ref = storageObjectPath({ uid }, 'registros/R-1/evidencias/1730000000_Foto Camión ñ.jpg');
assert.ok(ruleRe.test(ref), ref);
assert.ok(/^evidencias\/[A-Za-z0-9]{10,128}\/[A-Za-z0-9._\/-]{1,700}$/.test(ref), 'la Edge Function acepta la misma ruta');
assert.ok(fn.includes('PATH_RE = /^evidencias\\/([A-Za-z0-9]{10,128})\\/[A-Za-z0-9._\\/-]{1,700}$/'), 'regex de la función sin cambios');
// Metadatos llevan proveedor y la descarga lo usa.
assert.ok(app.includes("storageProvider:meta.storageRef?(meta.storageProvider||'firebase'):''"));
assert.ok(app.includes('if(isSupabaseRef(meta)&&navigator.onLine)'));
assert.ok(/ACSA_SUPABASE_STORAGE[^}]*enabled: true/.test(config), 'Supabase activado en config.js');
assert.ok(/AbortSignal\.timeout\(action==='upload'\?120000:60000\)/.test(app), 'tiempo límite en subidas/descargas');
// Drive retirado por completo: sin OAuth, Picker, API, botón ni configuración.
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
for (const re of [/googleapis\.com\/(?:auth|upload)?\/?drive/, /driveToken/, /connectGoogleDrive|Conectar Drive|Conectando Drive/, /uploadBlobToDrive|driveBlob\(|driveRequest|pickDriveFolders|google\.picker/, /ensureDriveButton|driveBackupBtn/])
  assert.ok(!re.test(app) && !re.test(html), `sin rastro de Drive: ${re}`);
assert.ok(!/ACSA_DRIVE/.test(config), 'sin configuración de Drive');
// Archivos antiguos de Drive: solo enlace directo.
const legacyDriveLink = new Function('m', app.match(/function legacyDriveLink\(m\)\{([\s\S]*?)\}\n/)[1]);
assert.equal(legacyDriveLink({ driveFileId: '1AbCdEfGhIjKlMnOp' }), 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/view');
assert.equal(legacyDriveLink({ storagePath: 'drive:1AbCdEfGhIjKlMnOp' }), 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/view');
assert.equal(legacyDriveLink({ driveUrl: 'https://evil.example/x' }), '', 'no abre enlaces ajenos');
assert.equal(legacyDriveLink({ storageRef: 'evidencias/x/y.jpg' }), '');
// Piscinas: «storage:…» se descarga de Supabase cuando Firebase Storage está apagado.
assert.ok(app.includes("if(ref.startsWith('storage:')){const objectPath=ref.slice(8);if(isSupabaseRef({storageRef:objectPath}))return supabaseEvidenceRequest('download',objectPath)"), 'Piscinas descarga desde Supabase');
assert.ok(!/docs\.google\.com https:\/\/drive\.google\.com/.test(fs.readFileSync(new URL('../firebase.json', import.meta.url), 'utf8')), 'CSP sin marcos de Drive');
// Documentos generados (reportes) también van a Supabase y se descargan desde allí.
assert.ok(app.includes("const ref=await uploadBlobToSupabase(blob,meta.storagePath,filename);if(ref){meta.storageRef=ref;meta.storageProvider='supabase'"), 'reportes a Supabase');
assert.ok(app.includes("if(isSupabaseRef(entry)&&navigator.onLine){try{downloadBlob(await supabaseEvidenceRequest('download'"), 'descarga de reportes desde Supabase');
assert.ok(fn.includes('const REFERENCING = ["qualityEvidence", "documentosGenerados"];'), 'la función autoriza reportes referenciados');
const fbj = fs.readFileSync(new URL('../firebase.json', import.meta.url), 'utf8');
assert.ok(fbj.includes('connect-src \'self\' https://vgvqgjxihnbasbttapdx.supabase.co'), 'CSP permite Supabase');
assert.ok(fbj.includes('"supabase/**"'), 'código de la función no se publica en Hosting');
console.log('Evidencias Supabase: referencia compatible con reglas de Firestore, ruta aceptada por la función, proveedor, tiempos límite, reportes y Drive retirado por completo verificados.');
