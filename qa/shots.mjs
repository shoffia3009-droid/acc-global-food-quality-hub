import { chromium } from 'playwright';
const b = await chromium.launch();
const errs = [];
for (const w of [1280, 1600, 1920, 390]) {
  const pg = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 950 } });
  pg.on('pageerror', (e) => errs.push(`${w}: ${e.message}`));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(`${w} console: ${m.text()}`); });
  await pg.goto('http://127.0.0.1:8080/qa/congelado.html', { waitUntil: 'load', timeout: 60000 });
  await pg.waitForTimeout(2500);
  for (const st of ['rec', 'tinas', 'desc', 'pt']) {
    const btn = pg.locator(`#congelado .cg-etapas [data-step="${st}"]`).first();
    if (await btn.count()) { await btn.click(); await pg.waitForTimeout(800); }
    await pg.screenshot({ path: `qa-out/${st}-${w}.png`, fullPage: true });
  }
  await pg.close();
}
for (const [w, q] of [[1600, ''], [1280, ''], [390, ''], [1600, '?temporada=anonuevo']]) {
  const pg = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 950 } });
  pg.on('pageerror', (e) => errs.push(`home ${w}: ${e.message}`));
  await pg.goto('http://127.0.0.1:8080/qa/home.html' + q, { waitUntil: 'load', timeout: 60000 });
  await pg.waitForTimeout(2500);
  await pg.screenshot({ path: `qa-out/home-${w}${q ? '-anonuevo' : ''}.png`, fullPage: false });
  await pg.close();
}
await b.close();
import('node:fs').then((fs) => fs.writeFileSync('qa-out/errors.txt', errs.join('\n') || 'sin errores'));
