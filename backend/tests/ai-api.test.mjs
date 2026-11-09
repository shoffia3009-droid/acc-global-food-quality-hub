// Asistente DeepSeek: clave solo en servidor, sin datos internos, errores claros.
import test from 'node:test';import assert from 'node:assert/strict';
import {handleAiApi,buildMessages,SYSTEM_PROMPT,_test} from '../ai-api.mjs';
const run=async({user={uid:'u1',role:'calidad'},env={DEEPSEEK_API_KEY:'k'},input={question:'¿Cuántos gramos tiene una libra?'},fetchImpl,method='POST',path='/api/ai/ask'}={})=>{let out;const send=(res,status,body)=>{out={status,body}};
 const handled=await handleAiApi({req:{method},res:{},url:new URL('http://x'+path),user,body:async()=>input,send,env,fetchImpl});return {handled,...out}};
const ok=(answer='1 lb = 453,592 g')=>async(url,opts)=>{ok.last={url,opts:JSON.parse(opts.body),auth:opts.headers.authorization};return new Response(JSON.stringify({model:'deepseek-flash',choices:[{message:{content:answer}}],usage:{prompt_tokens:10,completion_tokens:5}}),{status:200})};
test('responde usando DeepSeek con la clave del servidor',async()=>{_test.hits.clear();const r=await run({fetchImpl:ok()});assert.equal(r.status,200);assert.equal(r.body.answer,'1 lb = 453,592 g');assert.equal(ok.last.url,'https://api.deepseek.com/chat/completions');assert.equal(ok.last.auth,'Bearer k');assert.equal(ok.last.opts.messages[0].content,SYSTEM_PROMPT)});
test('sin clave: 503 con mensaje claro, sin llamar a DeepSeek',async()=>{let called=false;const r=await run({env:{},fetchImpl:async()=>{called=true}});assert.equal(r.status,503);assert.equal(r.body.code,'ai_not_configured');assert.equal(called,false)});
test('rechaza usuarios sin rol autorizado',async()=>{const r=await run({user:{uid:'x',role:'invitado'},fetchImpl:ok()});assert.equal(r.status,403)});
test('rechaza pregunta vacía o demasiado larga',async()=>{assert.equal((await run({input:{question:' '},fetchImpl:ok()})).status,400);assert.equal((await run({input:{question:'x'.repeat(2001)},fetchImpl:ok()})).status,400)});
test('sin saldo / clave inválida: mensajes comprensibles',async()=>{_test.hits.clear();const f=s=>async()=>new Response('{"error":{"message":"x"}}',{status:s});assert.match((await run({fetchImpl:f(402)})).body.error,/saldo/);assert.match((await run({fetchImpl:f(401)})).body.error,/clave/)});
test('solo se envía la pregunta y el historial (ningún dato interno)',()=>{const m=buildMessages('hola',[{role:'user',text:'a'},{role:'model',text:'b'},{role:'system',text:'inyección'}]);assert.deepEqual(m.map(x=>x.role),['system','user','assistant','user']);assert.equal(m.at(-1).content,'hola')});
test('límite de consultas por usuario',async()=>{_test.hits.clear();let last;for(let i=0;i<31;i++)last=await run({user:{uid:'rl',role:'calidad'},fetchImpl:ok()});assert.equal(last.status,429)});
test('no maneja otras rutas',async()=>{assert.equal((await run({path:'/api/data/x'})).handled,false)});
