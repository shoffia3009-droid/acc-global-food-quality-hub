import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch();
const errs = [];
for (const w of [1440, 390]) {
  const pg = await b.newPage({ viewport: { width: w, height: 900 } });
  pg.on('pageerror', (e) => errs.push(`${w}: ${e.message}`));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(`${w} console: ${m.text()}`); });
  await pg.goto('http://127.0.0.1:8080/qa/portal.html', { waitUntil: 'load', timeout: 60000 });
  await pg.waitForTimeout(2500);
  for (const t of ['nsc', 'ncc', 'despachos', 'laboratorio']) {
    await pg.evaluate((t) => document.querySelector(`[data-pc="${t}"]`).click(), t); await pg.waitForTimeout(900);
    await pg.evaluate((t) => document.querySelector(`[data-pcp="${t}"] [data-proc]`)?.click(), t); await pg.waitForTimeout(500);
    await pg.evaluate(() => window.scrollTo(0, 0));
    await pg.screenshot({ path: `qa-out/portal-${t}-${w}.png`, fullPage: true });
  }
  await pg.close();
}
for (const w of [1440, 390]) {
  const pg = await b.newPage({ viewport: { width: w, height: 900 } });
  pg.on('pageerror', (e) => errs.push(`vista ${w}: ${e.message}`));
  await pg.goto('http://127.0.0.1:8080/qa/vista.html', { waitUntil: 'load', timeout: 60000 });
  await pg.waitForTimeout(2500);
  await pg.evaluate(() => document.querySelector('[data-pcp="nsc"] [data-proc]')?.click()); await pg.waitForTimeout(500);
  await pg.evaluate(() => { window.scrollTo(0, 0); document.querySelectorAll('*').forEach((e) => { if (e.scrollTop) e.scrollTop = 0; }); }); await pg.waitForTimeout(300);
  await pg.screenshot({ path: `qa-out/vista-${w}.png`, fullPage: false });
  await pg.close();
}
await b.close();
fs.writeFileSync('qa-out/errors.txt', errs.join('\n') || 'sin errores');
