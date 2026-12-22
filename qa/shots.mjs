import { chromium } from 'playwright';
import fs from 'node:fs';
const b = await chromium.launch();
const errs = [];
const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
pg.on('pageerror', (e) => errs.push(e.message));
await pg.goto('http://127.0.0.1:8080/qa/home.html?temporada=navidad&navidad=arbol', { waitUntil: 'load', timeout: 60000 });
await pg.waitForTimeout(3500);
for (let i = 0; i < 16; i++) { await pg.screenshot({ path: `qa-out/arbol-f${String(i).padStart(2,'0')}.png` }); await pg.waitForTimeout(150); }
await pg.close();
const p2 = await b.newPage({ viewport: { width: 390, height: 844 } });
await p2.goto('http://127.0.0.1:8080/qa/home.html?temporada=navidad&navidad=arbol', { waitUntil: 'load', timeout: 60000 });
await p2.waitForTimeout(3500);
await p2.screenshot({ path: 'qa-out/arbol-390.png' });
await b.close();
fs.writeFileSync('qa-out/errors.txt', errs.join('\n') || 'sin errores');
