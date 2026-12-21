// 21-12-2026 · Proceso almendra: crear día, registrar PT (RG-CL-026), verlo en la lista y generar la imagen de WhatsApp.
import {startHarness} from './harness.mjs';import {writeFileSync} from 'node:fs';
const h=await startHarness({users:{uq:{email:'calidad@test.local',role:'administrador',nombre:'Cristina Demo'}}});
const out=[];const ok=(n,c,d='')=>{out.push({prueba:n,resultado:c?'APROBADA':'FALLIDA',detalle:String(d).slice(0,140)});if(!c)process.exitCode=1};
const {page,errors}=await h.open('uq',{viewport:{width:390,height:844},isMobile:true,hasTouch:true});await page.waitForTimeout(2500);
// ir a Almendra
await page.evaluate(()=>{const b=[...document.querySelectorAll('[data-go="almendra"]')][0];b&&b.click();});
await page.waitForTimeout(1500);
ok('La vista Almendra se monta',await page.evaluate(()=>!!document.querySelector('#almendra #almBody')));
// crear día y ponerle ficha técnica (Nestlé + USDA No.1)
await page.evaluate(()=>document.querySelector('#almEditDia')?.click());await page.waitForTimeout(500);
await page.evaluate(()=>{const f=document.querySelector('#almForm');if(!f)return;const n=f.querySelector('[name="ftNestle"]');if(n&&!n.checked)n.click();const u=f.querySelector('[name="ftUsda"]');if(u){u.value='no1';u.dispatchEvent(new Event('change',{bubbles:true}));}f.querySelector('#almOk').click();});
await page.waitForTimeout(900);
ok('Ficha técnica aplicada al día (Nestlé + USDA No.1)',await page.evaluate(()=>{const t=document.querySelector('.alm-ft-panel')?.textContent||'';return /Nestl/.test(t)&&/No\. 1/.test(t);}));
ok('Norma USDA completa cargada (5 grados)',await page.evaluate(()=>document.querySelectorAll('.alm-usda tbody tr').length===5));
// hook para capturar el blob de la imagen
await page.evaluate(()=>{window.__blobs=[];const o=URL.createObjectURL;URL.createObjectURL=(b)=>{window.__blobs.push(b);return o(b);};});
// registrar análisis PT
await page.click('#almAddPt');await page.waitForTimeout(600);
ok('Abre el formulario de análisis',await page.evaluate(()=>!!document.querySelector('#almForm [name="humedadPepa"]')));
await page.evaluate(()=>{const f=document.querySelector('#almForm');const set=(n,v)=>{const el=f.querySelector(`[name="${n}"]`);if(el){el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));}};
  set('hora','10:30');set('linea','1');set('humedadPepa','5,4');set('calibre','27/30');set('unidadesOnza','27');set('uni100g','95 97 96');
  set('gemelas','0,006');set('partidas','0,244');set('hongoActivo','0,024');set('impurezas','2');set('materiaExtrana','0');});
await page.evaluate(()=>{const b=[...document.querySelectorAll('#almForm [data-cond]')].find(x=>x.dataset.cond==='Aprobado');b&&b.click();});
await page.evaluate(()=>{const f=document.querySelector('#almForm');f.querySelector('#almOk').click();});
await page.waitForTimeout(1200);
const shown=await page.evaluate(()=>document.querySelector('#almBody .cg-tiempo')?.textContent||'');
ok('El análisis aparece en la lista del día',/Producto terminado/.test(shown)&&/submuestra/.test(shown),shown.slice(0,80));
ok('Promedio de 3 submuestras calculado',await page.evaluate(()=>/3 submuestra/.test(document.querySelector('#almBody').textContent)));
// compartir: generar imagen
await page.evaluate(()=>{const b=document.querySelector('#almBody [data-wa]');b&&b.click();});
await page.waitForFunction(()=>window.__blobs&&window.__blobs.length,null,{timeout:15000}).catch(()=>{});
const b64=await page.evaluate(async()=>{const b=window.__blobs.at(-1);if(!b)return null;const buf=await b.arrayBuffer();let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s);});
ok('Genera la imagen PNG para WhatsApp',!!b64);
if(b64)writeFileSync('/tmp/alm-app.png',Buffer.from(b64,'base64'));
const bad=errors.filter(e=>/pageerror|TypeError|ReferenceError/.test(e));ok('Sin errores de página',!bad.length,bad.join(' | '));
console.table(out);await h.close();
