import assert from 'node:assert/strict';
import {renderMarkdownSafe,aiErrorMessage,SYSTEM_PROMPT} from '../ai-llm.js';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const html=renderMarkdownSafe('**Lote 2549**\n- uno\n- dos\n<img src=x onerror=alert(1)>',esc);
assert.ok(html.includes('<b>Lote 2549</b>')&&html.includes('<ul><li>uno</li><li>dos</li></ul>'));
assert.ok(!html.includes('<img')&&html.includes('&lt;img'));
assert.match(aiErrorMessage({message:'Firebase AI Logic API has not been used in project'}),/AI Logic/);
assert.match(aiErrorMessage({message:'429 RESOURCE_EXHAUSTED'}),/límite gratuito/);
assert.match(aiErrorMessage({message:'Failed to fetch'}),/conectar/);
for(const rule of ['DATOS_APP','Nunca declares','NCh 44','No cites'])assert.ok(SYSTEM_PROMPT.includes(rule),rule);
console.log('Asistente IA: formato seguro, mensajes de error e instrucciones de sistema verificados.');
import {isModelUnavailable,aiErrorDetail} from '../ai-llm.js';
assert.match(aiErrorMessage({message:'Requests to this API firebasevertexai.googleapis.com method ... are blocked. API_KEY_SERVICE_BLOCKED'}),/Firebase AI Logic API/);
assert.match(aiErrorMessage({message:'Firebase App Check token is invalid'}),/App Check/);
assert.ok(isModelUnavailable({message:'404 models/gemini-2.5-flash is not found for API version v1beta'}));
assert.ok(!isModelUnavailable({message:'429 RESOURCE_EXHAUSTED'}));
assert.match(aiErrorDetail({code:'AI/fetch-error',message:'[403 ] PERMISSION_DENIED'}),/AI\/fetch-error · \[403 \] PERMISSION_DENIED/);
console.log('Asistente IA: diagnóstico de clave, App Check y modelos retirados verificado.');
import {askQualityAi,DEFAULT_MODELS} from '../ai-llm.js';
const fake=(behaviour)=>{const calls=[];return {calls,factory:async(app,name)=>({generateContent:async()=>{calls.push(name);const b=behaviour[name];if(typeof b==='function')return b();if(b instanceof Error)throw b;if(b)return {response:{text:()=>b}};throw Object.assign(new Error(`[404 ] models/${name} is not found`),{code:'AI/fetch-error'})}})}};
const e500=()=>Object.assign(new Error('[500 ] Internal error encountered.'),{code:'AI/fetch-error'});
const e404lite=Object.assign(new Error('[404 ] This model models/gemini-2.5-flash-lite is no longer available to new users.'),{code:'AI/fetch-error'});
assert.equal(DEFAULT_MODELS[0],'gemini-flash-latest');
// Caso real reportado: 2.5-flash da 500 y 2.5-flash-lite 404 -> debe usar el alias vigente.
{const f=fake({'gemini-2.5-flash':e500(),'gemini-2.5-flash-lite':e404lite,'gemini-flash-latest':'ok alias'});
 const r=await askQualityAi({question:'q',snapshot:{},models:['gemini-2.5-flash','gemini-2.5-flash-lite'],retryDelayMs:1,modelFactory:f.factory});
 assert.equal(r.model,'gemini-flash-latest');assert.equal(r.text,'ok alias');assert.deepEqual(f.calls.slice(0,3),['gemini-2.5-flash','gemini-2.5-flash','gemini-2.5-flash-lite']);}
// 500 transitorio: reintenta el mismo modelo una vez y responde.
{let n=0;const f=fake({'gemini-flash-latest':()=>{if(n++===0)throw e500();return {response:{text:()=>'segundo intento'}}}});
 const r=await askQualityAi({question:'q',snapshot:{},retryDelayMs:1,modelFactory:f.factory});assert.equal(r.text,'segundo intento');}
// Todo falla: el error relevante es el 500 (no el último 404) y el detalle lista cada intento.
{const f=fake({'gemini-flash-latest':e500(),'gemini-2.5-flash':e500()});
 await assert.rejects(askQualityAi({question:'q',snapshot:{},retryDelayMs:1,modelFactory:f.factory}),err=>{assert.match(aiErrorMessage(err),/temporal del servidor/);assert.match(aiErrorDetail(err),/gemini-flash-latest: .*500.*\| gemini-flash-latest/);return true});}
// Error de configuración (clave bloqueada): no prueba otros modelos.
{const f=fake({'gemini-flash-latest':Object.assign(new Error('API_KEY_SERVICE_BLOCKED'),{code:'AI/fetch-error'})});
 await assert.rejects(askQualityAi({question:'q',snapshot:{},retryDelayMs:1,modelFactory:f.factory}));assert.equal(f.calls.length,1);}
console.log('Asistente IA: alias vigente, reintento 500, detalle por modelo y corte en errores de configuración verificados.');