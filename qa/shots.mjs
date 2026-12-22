import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch();
const errs = [];
for (const w of [1600, 390]) {
  const pg = await b.newPage({ viewport: { width: w, height: w === 390 ? 1700 : 950 } });
  pg.on('pageerror', (e) => errs.push(`${w}: ${e.message}`));
  await pg.goto('http://127.0.0.1:8080/qa/home.html?temporada=navidad', { waitUntil: 'load', timeout: 60000 });
  await pg.waitForTimeout(4000);
  const st = await pg.evaluate(() => { const v = document.querySelector('.sg-arbol-video'); return v ? `${v.tagName} ready=${v.readyState} src=${v.currentSrc} paused=${v.paused}` : 'sin video'; });
  errs.push(`${w}: ${st}`);
  await pg.screenshot({ path: `qa-out/inicio-video-${w}.png` });
  await pg.close();
}
await b.close();
fs.writeFileSync('qa-out/errors.txt', errs.join('\n'));
