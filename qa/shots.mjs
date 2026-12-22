import { chromium } from 'playwright';
const b = await chromium.launch();
const errs = [];
for (const w of [1600, 390]) {
  const pg = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 950 } });
  pg.on('pageerror', (e) => errs.push(`${w}: ${e.message}`));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(`${w} console: ${m.text()}`); });
  await pg.goto('http://127.0.0.1:8080/qa/congelado.html', { waitUntil: 'load', timeout: 60000 });
  await pg.waitForTimeout(2500);
  for (const st of ['tinas']) {
    const btn = pg.locator(`#congelado .cg-etapas [data-step="${st}"]`).first();
    if (await btn.count()) { await btn.click(); await pg.waitForTimeout(800); await pg.evaluate(() => document.querySelectorAll('#congelado details').forEach((d) => d.open = true)); }
    await pg.screenshot({ path: `qa-out/${st}-${w}.png`, fullPage: true });
  }
  await pg.close();
}
await b.close();
import('node:fs').then((fs) => fs.writeFileSync('qa-out/errors.txt', errs.join('\n') || 'sin errores'));
