import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch();
const errs = [];
for (const w of [1440, 390]) {
  const pg = await b.newPage({ viewport: { width: w, height: 900 } });
  pg.on('pageerror', (e) => errs.push(`${w}: ${e.message}`));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(`${w} console: ${m.text()}`); });
  await pg.goto('http://127.0.0.1:8080/qa/vida.html', { waitUntil: 'load', timeout: 60000 });
  await pg.waitForTimeout(2500);
  await pg.screenshot({ path: `qa-out/vida-${w}.png`, fullPage: true });
  if (w === 1440) {
    await pg.click('[data-vu-cierre="k1"]'); await pg.waitForTimeout(400);
    await pg.screenshot({ path: 'qa-out/vida-cierre.png' });
    await pg.keyboard.press('Escape');
    await pg.click('[data-vu-ver="mani-tostado"]'); await pg.waitForTimeout(400);
    await pg.screenshot({ path: 'qa-out/vida-historial.png' });
  }
  await pg.close();
}
const p2 = await b.newPage({ viewport: { width: 1600, height: 950 } });
p2.on('pageerror', (e) => errs.push(`home: ${e.message}`));
await p2.goto('http://127.0.0.1:8080/qa/home.html?temporada=navidad', { waitUntil: 'load', timeout: 60000 });
await p2.waitForTimeout(3000);
await p2.screenshot({ path: 'qa-out/home-1600.png' });
await b.close();
fs.writeFileSync('qa-out/errors.txt', errs.join('\n') || 'sin errores');
