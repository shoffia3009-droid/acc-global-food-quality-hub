// Asistente de Calidad · DeepSeek (09-11-2026).
// La clave vive SOLO en el servidor (variable DEEPSEEK_API_KEY en Vercel). El navegador nunca la ve.
// Alcance autorizado por la usuaria: preguntas generales (normas RSA, Codex, BRCGS, conversiones...).
// NO se envían datos internos de la empresa (registros, lotes, proveedores) a DeepSeek.
const ROLES=new Set(['administrador','calidad','gerencia','consulta']);
const MAX_Q=2000,MAX_TURNS=6,WINDOW_MS=10*60*1000,MAX_PER_WINDOW=30;
const hits=new Map();

export const SYSTEM_PROMPT=`Eres el asistente de Calidad e Inocuidad de ACC Global Food SpA (Chile), empresa de frutos secos (nuez con y sin cáscara, almendra, pasas y otros).
Respondes en español de Chile, en tono profesional y adulto, de forma clara y breve.
Temas: Reglamento Sanitario de los Alimentos de Chile (RSA, DS 977/96), Normas Chilenas (NCh), Codex Alimentarius, BRCGS Food Safety (Issue 9), FDA/FSMA, reglamentos de la UE, ANVISA, HACCP, buenas prácticas, microbiología, alérgenos, muestreo (AQL), conversiones de unidades y cálculos de calidad.
Reglas obligatorias:
1. Cuando cites una norma indica cuál es, y el artículo, cláusula o sección y la versión o año si los conoces. Si no estás seguro del número exacto, dilo explícitamente y recomienda verificar en el texto oficial vigente.
2. Nunca inventes límites, artículos ni valores. Si no sabes, responde que no lo sabes con certeza.
3. Distingue requisito legal, norma voluntaria/certificación y especificación de cliente.
4. En conversiones y cálculos muestra la operación (por ejemplo: 1 lb = 453,592 g).
5. No tienes acceso a los registros de la empresa; si te preguntan por lotes o resultados internos, indica que esa consulta se hace en los módulos de la aplicación.
6. Tus respuestas son orientativas: no apruebas lotes ni declaras cumplimiento.`;

function rateLimited(uid,now=Date.now()){const list=(hits.get(uid)||[]).filter(t=>now-t<WINDOW_MS);if(list.length>=MAX_PER_WINDOW){hits.set(uid,list);return true}list.push(now);hits.set(uid,list);return false}

export function buildMessages(question,history=[]){
 const turns=(Array.isArray(history)?history:[]).slice(-MAX_TURNS).filter(t=>t&&['user','assistant','model'].includes(t.role)&&typeof t.text==='string').map(t=>({role:t.role==='model'?'assistant':t.role,content:t.text.slice(0,MAX_Q)}));
 return [{role:'system',content:SYSTEM_PROMPT},...turns,{role:'user',content:question}];
}

const friendly=(status,detail='')=>status===401?'La clave de DeepSeek no es válida. Revise DEEPSEEK_API_KEY en Vercel.':status===402?'La cuenta de DeepSeek no tiene saldo. Recargue saldo en platform.deepseek.com.':status===429?'DeepSeek está recibiendo demasiadas consultas. Intente en un minuto.':status>=500?'DeepSeek no está disponible en este momento. Intente más tarde.':`DeepSeek rechazó la consulta (${status}). ${detail}`.trim();

export async function handleAiApi({req,res,url,user,body,send,env=process.env,fetchImpl=globalThis.fetch}){
 if(url.pathname!=='/api/ai/ask')return false;
 if(req.method!=='POST'){send(res,405,{error:'Method not allowed'});return true}
 if(!user||!ROLES.has(user.role)){send(res,403,{error:'Cuenta no autorizada'});return true}
 const key=String(env.DEEPSEEK_API_KEY||'').trim();
 if(!key){send(res,503,{error:'El asistente aún no está configurado: falta la clave DEEPSEEK_API_KEY en el servidor.',code:'ai_not_configured'});return true}
 let input;try{input=await body(req)}catch{send(res,400,{error:'Solicitud inválida'});return true}
 const question=String(input?.question||'').trim();
 if(!question){send(res,400,{error:'Escriba una pregunta.'});return true}
 if(question.length>MAX_Q){send(res,400,{error:`La pregunta supera ${MAX_Q} caracteres.`});return true}
 if(rateLimited(user.uid)){send(res,429,{error:'Demasiadas consultas seguidas. Espere unos minutos.'});return true}
 const model=String(env.DEEPSEEK_MODEL||'deepseek-flash');
 const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),45000);
 try{
  const r=await fetchImpl('https://api.deepseek.com/chat/completions',{method:'POST',signal:ctl.signal,headers:{'content-type':'application/json',authorization:'Bearer '+key},
   body:JSON.stringify({model,messages:buildMessages(question,input?.history),temperature:0.2,max_tokens:1400,stream:false})});
  const text=await r.text();let data=null;try{data=JSON.parse(text)}catch{}
  if(!r.ok){send(res,502,{error:friendly(r.status,data?.error?.message||''),code:'ai_upstream_'+r.status});return true}
  const answer=String(data?.choices?.[0]?.message?.content||'').trim();
  if(!answer){send(res,502,{error:'DeepSeek respondió vacío. Intente reformular la pregunta.',code:'ai_empty'});return true}
  send(res,200,{answer,model:data?.model||model,usage:data?.usage?{prompt:data.usage.prompt_tokens,completion:data.usage.completion_tokens}:null});
 }catch(e){send(res,504,{error:e?.name==='AbortError'?'DeepSeek tardó demasiado en responder. Intente nuevamente.':'No se pudo contactar a DeepSeek.',code:'ai_network'})}
 finally{clearTimeout(timer)}
 return true;
}
export const _test={hits};
