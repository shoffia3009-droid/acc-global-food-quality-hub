import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch();
const errs = [];
for (const [w, l] of [[1600,'borde'],[1600,'reloj'],[390,'borde'],[390,'reloj']]) {
  const pg = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 950 } });
  pg.on('pageerror', (e) => errs.push(`${l} ${w}: ${e.message}`));
  await pg.goto('http://127.0.0.1:8080/qa/home.html?temporada=navidad&navidad=arbol&arbol=' + l, { waitUntil: 'load', timeout: 60000 });
  await pg.waitForTimeout(3500);
  await pg.screenshot({ path: `qa-out/lado-${l}-${w}.png` });
  await pg.close();
}
await b.close();
fs.writeFileSync('qa-out/errors.txt', errs.join('\n') || 'sin errores');
