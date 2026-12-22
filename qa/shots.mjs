import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch();
const errs = [];
for (const [w, q, n] of [[1600, '?temporada=navidad&navidad=arbol', 'arbol'], [1600, '?temporada=navidad&navidad=nieve', 'nieve'], [1600, '?temporada=navidad&navidad=guirnalda', 'guirnalda'], [390, '?temporada=navidad&navidad=arbol', 'arbol'], [390, '?temporada=navidad&navidad=nieve', 'nieve'], [390, '?temporada=navidad&navidad=guirnalda', 'guirnalda']]) {
  const pg = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 950 } });
  pg.on('pageerror', (e) => errs.push(`${n} ${w}: ${e.message}`));
  await pg.goto('http://127.0.0.1:8080/qa/home.html' + q, { waitUntil: 'load', timeout: 60000 });
  await pg.waitForTimeout(3500);
  await pg.screenshot({ path: `qa-out/nav-${n}-${w}.png` });
  await pg.close();
}
await b.close();
fs.writeFileSync('qa-out/errors.txt', errs.join('\n') || 'sin errores');
