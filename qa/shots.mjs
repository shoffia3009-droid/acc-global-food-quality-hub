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
    await pg.click(`[data-pc="${t}"]`); await pg.waitForTimeout(900);
    if (t !== 'nsc') { const proc = await pg.$('[data-pcp="ncc"]:not([hidden]) [data-proc]'); if (proc) { await proc.click(); await pg.waitForTimeout(500); } }
    else { const proc = await pg.$('[data-pcp="nsc"] [data-proc]'); if (proc) { await proc.click(); await pg.waitForTimeout(500); } }
    await pg.screenshot({ path: `qa-out/portal-${t}-${w}.png`, fullPage: true });
  }
  await pg.close();
}
await b.close();
fs.writeFileSync('qa-out/errors.txt', errs.join('\n') || 'sin errores');
