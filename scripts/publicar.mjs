// Publicación en el proyecto EXISTENTE recepciones-despachos (plan Spark: hosting + reglas de Firestore).
// Equivalente multiplataforma de scripts/desplegar.sh. Primero ejecuta la verificación completa; si algo falla, no publica.
import {spawnSync} from 'node:child_process';
import {createInterface} from 'node:readline/promises';
import fs from 'node:fs';
const run = cmd => { const r = spawnSync(cmd, {shell: true, stdio: 'inherit'}); if (r.status !== 0) { console.error(`Falló: ${cmd}. NO se publicó.`); process.exit(1); } };
const PROJECT = 'recepciones-despachos';
run('node scripts/verificar-todo.mjs');
run('npx firebase login');
run(`npx firebase use ${PROJECT}`);
const rl = createInterface({input: process.stdin, output: process.stdout});
const ok = await rl.question(`¿Publicar en ${PROJECT}? Escriba PUBLICAR: `); rl.close();
if (ok !== 'PUBLICAR') { console.log('Cancelado. No se publicó nada.'); process.exit(0); }
const storage = /ACSA_STORAGE\s*=\s*window\.ACSA_STORAGE\s*\|\|\s*\{\s*enabled:\s*true/.test(fs.readFileSync('config.js', 'utf8'));
run(`npx firebase deploy --project ${PROJECT} --only hosting,firestore:rules${storage ? ',storage' : ''}`);
run('npm run seed:aql');
console.log('Publicado. Siga ahora la lista «Comprobar con Firebase real» de INFORME_FINAL.md.');