// Publicación CONTROLADA de firestore.rules (solo reglas de Firestore; no Hosting, no Storage, no datos).
//   npm run verificar:reglas            → solo pruebas con el emulador oficial (no publica)
//   npm run publicar:reglas             → pruebas + diferencias + copia de las reglas vigentes + confirmación + publicación + verificación
//   npm run revertir:reglas             → vuelve a activar el conjunto de reglas anterior guardado (sin tocar firestore.rules)
// Requisitos: Node 20+, Java 21, npx firebase login (cuenta Propietaria/Editora).
import {spawnSync} from 'node:child_process';
import {createInterface} from 'node:readline/promises';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const project = 'recepciones-despachos';
const RULES = 'firestore.neon.rules';
const RELEASE = `projects/${project}/releases/cloud.firestore`;
const BK = path.join(root, 'scripts', 'respaldos-reglas'); // scripts/** no se publica en Hosting
const STATE = path.join(BK, 'ultimo.json');
const win = process.platform === 'win32';
const norm = s => String(s).replace(/\r\n/g, '\n').trim();
const sha = s => crypto.createHash('sha256').update(norm(s)).digest('hex');
// En Windows (cmd.exe) el comando del emulador debe ir entre comillas; en macOS/Linux se pasa tal cual (sin shell).
const run = args => spawnSync(win ? 'npx.cmd' : 'npx', args, {cwd: root, stdio: 'inherit', shell: win});
const quoteCmd = c => win ? `"${c}"` : c;
const ask = async q => { const rl = createInterface({input: process.stdin, output: process.stdout}); try { return (await rl.question(q)).trim(); } finally { rl.close(); } };
const rc = JSON.parse(fs.readFileSync(path.join(root, '.firebaserc'), 'utf8'));
if (rc.projects?.default !== project) { console.error('BLOQUEADO: .firebaserc no apunta a recepciones-despachos.'); process.exit(1); }

async function api(token) {
  const H = {Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'x-goog-user-project': project};
  const j = async (url, opt = {}) => { const r = await fetch(url, {...opt, headers: H}); if (!r.ok) throw new Error(`${url} → HTTP ${r.status} ${await r.text()}`); return r.json(); };
  return {
    release: () => j(`https://firebaserules.googleapis.com/v1/${RELEASE}`),
    source: async name => ((await j(`https://firebaserules.googleapis.com/v1/${name}`)).source?.files || []).map(f => f.content).join('\n'),
    setRelease: rulesetName => j(`https://firebaserules.googleapis.com/v1/${RELEASE}`, {method: 'PATCH', body: JSON.stringify({release: {name: RELEASE, rulesetName}})})
  };
}
function matchBlocks(src) { return new Set([...norm(src).matchAll(/match\s+(\/[^\s{]+\/\{[^}]+\})/g)].map(m => m[1])); }
function lineDiff(a, b) {
  const A = norm(a).split('\n'), B = norm(b).split('\n'), SA = new Set(A), SB = new Set(B);
  return {quitadas: A.filter(l => l.trim() && !SB.has(l)), agregadas: B.filter(l => l.trim() && !SA.has(l))};
}

// ---- Reversión: reactiva el conjunto de reglas anterior (no modifica firestore.rules)
if (process.argv.includes('--revertir')) {
  if (!fs.existsSync(STATE)) { console.error('No hay una publicación anterior registrada (scripts/respaldos-reglas/ultimo.json).'); process.exit(1); }
  const prev = JSON.parse(fs.readFileSync(STATE, 'utf8'));
  const {cliToken} = await import('./restaurar-respaldo.mjs');
  const R = await api(await cliToken());
  const cur = await R.release();
  console.log(`Vigente: ${cur.rulesetName} (${cur.updateTime})\nAnterior guardado: ${prev.anterior} (${prev.anteriorFecha})`);
  if (await ask('Escriba REVERTIR REGLAS para reactivar el conjunto anterior: ') !== 'REVERTIR REGLAS') { console.log('Cancelado.'); process.exit(2); }
  await R.setRelease(prev.anterior);
  const now = await R.release();
  if (now.rulesetName !== prev.anterior) { console.error('ATENCIÓN: no se confirmó la reversión.'); process.exit(1); }
  console.log(`LISTO: reglas revertidas a ${now.rulesetName}.`);
  process.exit(0);
}

const local = fs.readFileSync(path.join(root, RULES), 'utf8');
console.log('1/6 Pruebas de reglas con el EMULADOR OFICIAL de Firestore…');
const checks = [['demo-acsa-control', 'node backend/tests/firestore-neon.test.mjs']];
for (const [demoProject, command] of checks) {
  const t = run(['firebase', 'emulators:exec', '--project', demoProject, '--only', 'firestore', '--config', 'firebase.neon.json', quoteCmd(command)]);
  if (t.status !== 0) { console.error('BLOQUEADO: falló ' + command + ' en ' + demoProject + '. No se publicó nada.'); process.exit(1); }
}
if (process.argv.includes('--check')) { console.log('OK: reglas aprobadas en el emulador oficial (no se publicó nada).'); process.exit(0); }

console.log('2/6 Leyendo las reglas vigentes (solo lectura)…');
const {cliToken} = await import('./restaurar-respaldo.mjs');
const R = await api(await cliToken());
const rel = await R.release();
const deployed = await R.source(rel.rulesetName);
if (!deployed) { console.error('BLOQUEADO: no se pudieron leer las reglas vigentes.'); process.exit(1); }
if (sha(deployed) === sha(local)) { console.log('Las reglas vigentes ya son iguales a firestore.rules. No hay nada que publicar.'); process.exit(0); }
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
fs.mkdirSync(BK, {recursive: true});
const backup = path.join(BK, `reglas-vigentes_${stamp}.rules`);
fs.writeFileSync(backup, deployed);

console.log('3/6 Diferencias (vigentes → nuevas). Se publica el ARCHIVO COMPLETO, no solo receptionAnalyses:');
const mb0 = matchBlocks(deployed), mb1 = matchBlocks(local);
const newBlocks = [...mb1].filter(x => !mb0.has(x)), goneBlocks = [...mb0].filter(x => !mb1.has(x));
console.log(`   Vigentes desde: ${rel.updateTime}`);
console.log(`   Colecciones nuevas: ${newBlocks.join(', ') || '—'}`);
console.log(`   Colecciones que dejan de tener regla (quedarían bloqueadas): ${goneBlocks.join(', ') || '—'}`);
const dl = lineDiff(deployed, local);
console.log(`   Líneas distintas: ${dl.quitadas.length} quitadas, ${dl.agregadas.length} agregadas. Detalle completo en ${path.basename(backup)} (vigentes) vs firestore.rules.`);
for (const l of dl.quitadas.slice(0, 25)) console.log('   - ' + l.trim());
for (const l of dl.agregadas.slice(0, 25)) console.log('   + ' + l.trim());
if (dl.quitadas.length > 25 || dl.agregadas.length > 25) console.log('   … (más líneas; revise los archivos)');
if (goneBlocks.length) console.log('   ⚠ ATENCIÓN: hay colecciones que quedarían sin regla. Revise antes de continuar.');

console.log('4/6 Confirmación');
console.log('   Estas reglas requieren que el sitio publicado sea la versión del 23-10-2026 o posterior (Etapa 1).');
if (await ask('   ¿El sitio publicado es la Etapa 1 o posterior? (escriba SI): ') !== 'SI') { console.log('Cancelado. Publique primero el sitio (npm run publicar:hosting).'); process.exit(2); }
if (await ask('   Requiere autorización de la Administradora. Escriba PUBLICAR REGLAS para continuar: ') !== 'PUBLICAR REGLAS') { console.log('Cancelado. No se publicó nada.'); process.exit(2); }
// Se publica exactamente lo que se probó.
if (sha(fs.readFileSync(path.join(root, RULES), 'utf8')) !== sha(local)) { console.error('BLOQUEADO: firestore.rules cambió después de las pruebas. Vuelva a ejecutar el comando.'); process.exit(1); }

console.log('5/6 Publicando…');
fs.writeFileSync(STATE, JSON.stringify({anterior: rel.rulesetName, anteriorFecha: rel.updateTime, copia: path.basename(backup), publicadoEl: new Date().toISOString()}, null, 1));
const d = run(['firebase', 'deploy', '--only', 'firestore:rules', '--project', project, '--config', 'firebase.neon.json', '--non-interactive']);
if (d.status !== 0) { console.error('ERROR: la publicación falló. Las reglas anteriores siguen vigentes.'); process.exit(1); }

console.log('6/6 Verificando lo publicado…');
const rel2 = await R.release();
const now = await R.source(rel2.rulesetName);
if (sha(now) !== sha(local)) { console.error(`ATENCIÓN: las reglas vigentes no coinciden con firestore.rules. Para volver atrás: npm run revertir:reglas`); process.exit(1); }
console.log(`LISTO: reglas publicadas y verificadas (${rel2.updateTime}).`);
console.log('Para volver atrás (reactiva el conjunto anterior sin tocar firestore.rules): npm run revertir:reglas');
