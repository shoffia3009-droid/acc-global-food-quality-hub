// Despliegue conservador: solo Hosting al proyecto existente.
// Nunca altera Firestore, Storage, usuarios ni datos.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const project = 'recepciones-despachos';
const fb = JSON.parse(fs.readFileSync(path.join(root,'firebase.json'),'utf8'));
const rc = JSON.parse(fs.readFileSync(path.join(root,'.firebaserc'),'utf8'));
if (rc.projects?.default !== project || fb.hosting?.site !== project) {
  console.error('BLOQUEADO: el proyecto Hosting no coincide con recepciones-despachos.');
  process.exit(1);
}
for (const file of ['index.html','config.js','reception-records.js','firestore.rules']) {
  if (!fs.existsSync(path.join(root,file))) {console.error(`BLOQUEADO: falta ${file}`);process.exit(1)}
}
// Barrera anti-regresión: nunca publicar un Hosting sin ambos formularios y sus plantillas.
const requiredMarkers = [
  ['index.html', ['data-reception-record-kind="rg-cl-001"', 'data-reception-record-kind="rg-cl-063"', 'id="rg001Panel"', 'id="rg063Panel"']],
  ['reception-records.js', ['renderRg001Form', 'renderRg063Form', 'buildRg001OriginalWorkbook', 'buildRg063Workbook']],
  ['app.js', ['renderRg001Form()', 'renderRg063Form()', 'setReceptionRecordKind']]
];
for (const [file, markers] of requiredMarkers) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  for (const marker of markers) {
    if (!source.includes(marker)) {
      console.error('BLOQUEADO: falta '+marker+' en '+file+'. No se puede publicar una version sin RG-CL-001 y RG-CL-063.');
      process.exit(1);
    }
  }
}
const tests = ['reception-forms-test.mjs','modules-test.mjs','reception-analytics-test.mjs','security-hardening-test.mjs'];
for (const test of tests) {
  const p=spawnSync(process.execPath,[path.join(root,'tests',test)],{cwd:root,stdio:'inherit'});
  if (p.status!==0) {console.error(`BLOQUEADO: falló ${test}`);process.exit(1)}
}
if (process.argv.includes('--check')) {console.log('OK: Hosting listo para despliegue conservador (sin publicar).');process.exit(0)}
// 24-10-2026 · Canal de vista previa: URL temporal (vence en 7 días) con el Firebase REAL (Auth y Firestore).
// NO reemplaza https://recepciones-despachos.web.app. Sirve para probar con datos reales antes de publicar.
if (process.argv.includes('--canal-prueba')) {
  const p=spawnSync('npx',['firebase','hosting:channel:deploy','prueba-etapa1','--expires','7d','--project',project,'--non-interactive'],{cwd:root,stdio:'inherit',shell:process.platform==='win32'});
  if (p.status===0) console.log('\nListo: use la URL «Channel URL» indicada arriba. El sitio oficial NO cambió.');
  process.exit(p.status??1);
}
if (!process.argv.includes('--confirmar-produccion')) {
  console.error('No se publicó. Para publicar use npm run publicar:hosting -- --confirmar-produccion');
  process.exit(2);
}
const p=spawnSync('npx',['firebase','deploy','--project',project,'--only','hosting','--non-interactive'],{cwd:root,stdio:'inherit',shell:process.platform==='win32'});
process.exit(p.status??1);