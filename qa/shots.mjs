import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch();
const errs = [];
for (const w of [1440, 390]) {
  const pg = await b.newPage({ viewport: { width: w, height: 900 } });
  pg.on('pageerror', (e) => errs.push(`${w}: ${e.message}`));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(`${w} console: ${m.text()}`); });
  await pg.goto('http://127.0.0.1:8080/qa/labs.html', { waitUntil: 'load', timeout: 60000 });
  await pg.waitForTimeout(2000);
  await pg.screenshot({ path: `qa-out/labs-${w}.png`, fullPage: true });
  if (w === 1440) {
    await pg.click('[data-c="Cliente ejemplo A"][data-p="Cereza IQF"]'); await pg.waitForTimeout(300);
    await pg.screenshot({ path: 'qa-out/labs-carpeta.png', fullPage: true });
    await pg.click('[data-lb-clasif="m1"]'); await pg.waitForTimeout(400);
    await pg.screenshot({ path: 'qa-out/labs-clasificar.png' });
  }
  await pg.close();
}
await b.close();
fs.writeFileSync('qa-out/errors.txt', errs.join('\n') || 'sin errores');
