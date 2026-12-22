import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch();
const errs = [];
for (const w of [1280, 1600, 1880, 1024, 390]) {
  const pg = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 1000 } });
  pg.on('pageerror', (e) => errs.push(`${w}: ${e.message}`));
  await pg.goto('http://127.0.0.1:8080/qa/home.html?temporada=navidad', { waitUntil: 'load', timeout: 60000 });
  await pg.waitForTimeout(2500); await pg.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=400){scrollTo(0,y);await new Promise(r=>setTimeout(r,120))}scrollTo(0,0)}); await pg.waitForTimeout(1200);
  await pg.screenshot({ path: `qa-out/v5-${w}.png`, fullPage: true });
  await pg.close();
}
const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
await p.goto('http://127.0.0.1:8080/qa/home.html?temporada=anonuevo', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(2500);
await p.screenshot({ path: 'qa-out/v5-sinarbol-1600.png', fullPage: true });
await b.close();
fs.writeFileSync('qa-out/errors.txt', errs.join('\n') || 'sin errores');
