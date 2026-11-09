// Asistente de Calidad: pantalla → servidor real (backend/ai-api.mjs) → DeepSeek simulado.
import {startHarness} from './harness.mjs';
const out=[];const ok=(n,c,d='')=>{out.push({prueba:n,resultado:c?'APROBADA':'FALLIDA',detalle:String(d).slice(0,110)});if(!c)process.exitCode=1};
let sent=null;const fake=async(url,o)=>{sent=JSON.parse(o.body);return new Response(JSON.stringify({model:'deepseek-flash',choices:[{message:{content:'**1 libra = 453,592 g** (1 lb = 0,45359237 kg, definición internacional).'}}]}),{status:200})};
{const h=await startHarness({users:{uq:{email:'calidad@test.local',role:'calidad'}},seed:{qualityRecords:[{id:'r1',type:'recepcion',kind:'rg-cl-001',lote:'SECRETO-77',proveedor:'PROVEEDOR CONFIDENCIAL',fecha:'2026-11-01',estado:'Pendiente'}]},aiEnv:{DEEPSEEK_API_KEY:'clave-de-prueba'},aiFetch:fake});
 const {page,errors}=await h.open('uq');await page.waitForTimeout(2500);
 ok('Menú IA visible',await page.isVisible('.side button[data-view="asistente"]'));
 await page.click('.side button[data-view="asistente"]');await page.click('.ai-prompt:has-text("libra")');
 await page.waitForFunction(()=>/453/.test(document.querySelector('#qualityAiResponse')?.textContent||''),null,{timeout:15000}).catch(()=>{});
 const t=await page.textContent('#qualityAiResponse');ok('Pregunta de ejemplo → respuesta de DeepSeek en pantalla',/453,592/.test(t),t);
 ok('Respuesta con formato (negrita)',await page.locator('#qualityAiResponse strong, #qualityAiResponse b').count()>0);
 const payload=JSON.stringify(sent);ok('No se envían datos internos (lote/proveedor) a DeepSeek',!/SECRETO-77|CONFIDENCIAL/.test(payload));
 ok('La clave no llega al navegador',!(await page.content()).includes('clave-de-prueba'));
 await page.fill('#qualityAiQuestion','¿Y 2 libras?');await page.click('#qualityAiAsk');await page.waitForTimeout(800);ok('Conversación: envía el historial previo',sent?.messages?.length>=4,sent?.messages?.length);
 await page.screenshot({path:process.env.SHOTS+'/ia.png'});
 console.log(errors.filter(x=>/pageerror|TypeError/.test(x)));await h.close();}
{const h=await startHarness({users:{uq:{email:'calidad@test.local',role:'calidad'}},aiEnv:{}});const {page}=await h.open('uq');await page.waitForTimeout(2500);
 await page.click('.side button[data-view="asistente"]');await page.fill('#qualityAiQuestion','hola');await page.click('#qualityAiAsk');await page.waitForTimeout(1200);
 ok('Sin clave configurada: mensaje claro (no se cae)',/DEEPSEEK_API_KEY/.test(await page.textContent('#qualityAiResponse')));await h.close();}
console.table(out);
