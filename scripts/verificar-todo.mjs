// Verificación completa ANTES de publicar (Windows, macOS o Linux). No publica, no inicia sesión y no toca Firebase real:
// los emuladores usan el proyecto de demostración «demo-acsa-quality-hub».
//   Requisitos: Node 20+ y Java 21 (para los emuladores de Firebase).
//   Uso (en la carpeta del proyecto):   node scripts/verificar-todo.mjs
// Deja el resultado en INFORME_VERIFICACION_LOCAL.txt (adjúntelo si algo falla).
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
const steps = [
  ['Dependencias (npm ci o npm install)', fs.existsSync('package-lock.json') ? 'npm ci' : 'npm install --no-audit --no-fund'],
  ['Pruebas unitarias e integradas + emulador de Auth (npm test)', 'npm test --silent'],
  ['Reglas de Firestore en el emulador oficial', 'npx firebase emulators:exec --project demo-acsa-quality-hub --only firestore "node tests/firestore-rules-runtime-test.mjs"']
];
const out = [`ACSA Quality Hub — verificación local · ${new Date().toISOString()} · Node ${process.version} · ${process.platform}`, ''];
let ok = true;
for (const [name, cmd] of steps) {
  process.stdout.write(`▶ ${name}… `);
  const t = Date.now(); const r = spawnSync(cmd, {shell: true, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
  const pass = r.status === 0; ok &&= pass;
  console.log(pass ? 'APROBADO' : 'FALLÓ');
  out.push(`== ${name}: ${pass ? 'APROBADO' : 'FALLÓ'} (${Math.round((Date.now() - t) / 1000)} s) · ${cmd}`, (r.stdout || '').slice(-20000), (r.stderr || '').slice(-8000), '');
  if (!pass) break;
}
out.push(ok ? 'RESULTADO: TODO APROBADO. Puede publicar con: bash scripts/desplegar.sh  (o node scripts/publicar.mjs)' : 'RESULTADO: HAY FALLAS. NO publique. Envíe este archivo.');
fs.writeFileSync('INFORME_VERIFICACION_LOCAL.txt', out.join('\n'));
console.log(ok ? '\nTODO APROBADO. Detalle en INFORME_VERIFICACION_LOCAL.txt' : '\nHAY FALLAS: no publique. Detalle en INFORME_VERIFICACION_LOCAL.txt');
process.exit(ok ? 0 : 1);