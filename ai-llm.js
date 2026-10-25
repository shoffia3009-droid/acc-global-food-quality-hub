// Asistente con IA generativa (Gemini) mediante Firebase AI Logic — Gemini Developer API.
// Funciona en el plan gratuito Spark: no requiere Blaze ni Cloud Functions.
// Requisito externo: activar "AI Logic" en la consola de Firebase (proveedor Gemini Developer API).
// Si la IA no está disponible, app.js usa el motor de reglas local (ai-expert.js).

const SDK = 'https://www.gstatic.com/firebasejs/12.19.0/firebase-ai.js';
let modelPromise = null, modelKey = '';

export const SYSTEM_PROMPT = `Eres el Asistente de Calidad e Inocuidad Alimentaria de ACC Global Food (planta de frutos secos en Chile: nueces, almendras, avellanas, maní, pasas).
Respondes en español de Chile, de forma clara, técnica y breve, a usuarios del Departamento de Calidad.

Reglas obligatorias:
1. Para preguntas sobre la operación (registros, recepciones, despachos, AQL, vida útil, pendientes, bloqueos, OV) usa SOLO los datos del bloque DATOS_APP. Si un dato no está, dilo; nunca inventes registros, lotes, cifras ni resultados.
2. Para preguntas normativas: indica jurisdicción, norma o documento, y versión/fecha si la conoces (RSA DS 977/96, Codex, BRCGS, NCh 44 / ISO 2859-1, FDA/FSMA, Reglamentos UE, ANVISA). Distingue requisito legal, norma de certificación, requisito de cliente y buena práctica. Si no estás seguro de un límite, valor o artículo, dilo explícitamente y recomienda verificar el texto oficial vigente. No cites números de artículo o límites que no conozcas con certeza.
3. Nunca declares que un lote, producto o proceso "cumple" o "está liberado": eso lo decide el personal autorizado con evidencia.
4. No des instrucciones para modificar, borrar o falsificar registros.
5. Para AQL usa NCh 44 / ISO 2859-1 (planes simples por atributos); el cálculo oficial lo hace el módulo AQL de la aplicación.
6. Formato: párrafos cortos o listas con guiones; usa **negrita** solo para lo esencial. Máximo ~250 palabras salvo que pidan detalle.`;

function compact(snapshot){
  const s = JSON.stringify(snapshot ?? {});
  return s.length > 12000 ? s.slice(0, 12000) + '…(recortado)' : s;
}

async function getModel(app, modelName){
  const key = modelName;
  if (modelPromise && modelKey === key) return modelPromise;
  modelKey = key;
  modelPromise = (async () => {
    const { getAI, getGenerativeModel, GoogleAIBackend } = await import(SDK);
    const ai = getAI(app, { backend: new GoogleAIBackend() });
    return getGenerativeModel(ai, {
      model: modelName,
      systemInstruction: SYSTEM_PROMPT,
      generationConfig: { temperature: 0.2, maxOutputTokens: 1200 }
    });
  })();
  modelPromise.catch(() => { modelPromise = null; });
  return modelPromise;
}

// Modelos a intentar en orden: si Google retira uno (404 / not found), se usa el siguiente.
// Primero los alias que Google mantiene apuntando al modelo vigente (no quedan "retirados" para
// proyectos nuevos); luego modelos con versión fija como respaldo.
export const DEFAULT_MODELS = ['gemini-flash-latest', 'gemini-3-flash-preview', 'gemini-2.5-flash', 'gemini-flash-lite-latest'];
export function isModelUnavailable(error){
  const t = `${error?.code || ''} ${error?.status || ''} ${error?.message || ''}`.toLowerCase();
  return /not.?found|404|is not supported|unsupported model|no longer available|deprecated|retired/.test(t);
}
export function isTemporaryAiError(error){
  const t = `${error?.code || ''} ${error?.status || ''} ${error?.message || ''} ${JSON.stringify(error?.customErrorData || {})}`.toLowerCase();
  return /(?:\b500\b|\b502\b|\b503\b|\b504\b|internal|unavailable|high demand|overloaded|temporar)/.test(t);
}
export function aiErrorDetail(error){
  if (Array.isArray(error?.attempts) && error.attempts.length) return error.attempts.join(' | ').slice(0, 900);
  const parts = [error?.code, error?.customErrorData?.status, error?.customErrorData?.statusText, error?.message].filter(Boolean).map(String);
  return [...new Set(parts)].join(' · ').slice(0, 300);
}

export function aiErrorMessage(error){
  const t = `${error?.code || ''} ${error?.message || ''} ${JSON.stringify(error?.customErrorData || {})}`.toLowerCase();
  if (/api_key_service_blocked|are blocked|api key not valid|api_key_invalid|requests from referer/.test(t))
    return 'La clave web de Firebase no permite usar la IA. En Google Cloud → APIs y servicios → Credenciales, edite la "Browser key" del proyecto y agregue "Firebase AI Logic API" a las APIs permitidas (y el dominio recepciones-despachos.web.app si tiene restricción de sitios).';
  if (/app.?check|appcheck/.test(t))
    return 'App Check está exigido para AI Logic pero la aplicación aún no envía tokens de App Check. Desactive temporalmente la aplicación forzosa de App Check para AI Logic o registre la app en App Check.';
  if (/api-not-enabled|not been used|service_disabled|has not been enabled|is disabled/.test(t))
    return 'La IA no está activada en el proyecto Firebase. Un administrador debe activar "AI Logic" (Gemini Developer API) en la consola de Firebase.';
  if (isTemporaryAiError(error))
    return 'Gemini respondió con un error temporal del servidor (500/503) en todos los modelos probados, incluso tras reintentar. Vuelve a consultar en unos minutos; si persiste más de una hora, envía el detalle técnico.';
  if (/quota|429|resource_exhausted|rate.?limit/.test(t))
    return 'Se alcanzó el límite gratuito de consultas a la IA. Espera unos minutos e inténtalo de nuevo.';
  if (/location|region|not available in your country|user location/.test(t))
    return 'Gemini no está disponible para la ubicación desde la que se consulta.';
  if (isModelUnavailable(error))
    return 'Ningún modelo de IA configurado está disponible. Revise window.ACSA_AI.models en config.js.';
  if (/network|failed to fetch|offline|import|dynamically imported/.test(t))
    return 'No se pudo conectar con el servicio de IA (red, bloqueo del navegador o del firewall de la empresa).';
  if (/safety|blocked/.test(t))
    return 'La IA no respondió a esta consulta por sus filtros de seguridad. Reformúlala.';
  if (/permission|403/.test(t))
    return 'Google rechazó el permiso para usar la IA (403). Revise que AI Logic esté activado y que la clave web permita "Firebase AI Logic API".';
  return 'La IA no pudo responder en este momento.';
}

// history: [{role:'user'|'model', text}] de la conversación actual (en memoria).
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export async function askQualityAi({ app, question, snapshot, history = [], modelName, models, retryDelayMs = 1500, modelFactory = getModel }){
  const list = [...new Set([...(models || []), modelName, ...DEFAULT_MODELS].filter(Boolean))];
  const contents = history.slice(-6).map(h => ({ role: h.role, parts: [{ text: h.text }] }));
  const today = new Date().toLocaleDateString('es-CL', { timeZone: 'America/Santiago' });
  contents.push({ role: 'user', parts: [{ text: `Fecha actual: ${today}\nDATOS_APP (JSON sincronizado del Quality Hub, solo lectura):\n${compact(snapshot)}\n\nPREGUNTA:\n${question}` }] });
  const attempts = [];
  let lastError = null, lastTemporary = null;
  for (const name of list){
    for (let attempt = 1; attempt <= 2; attempt++){
      try {
        const model = await modelFactory(app, name);
        const result = await model.generateContent({ contents });
        const text = result?.response?.text?.() || '';
        if (!text.trim()) throw Object.assign(new Error('respuesta vacía'), { code: 'empty' });
        return { text: text.trim(), model: name, attempts };
      } catch (error) {
        lastError = error;
        attempts.push(`${name}: ${aiErrorDetail(error) || 'error'}`);
        if (isTemporaryAiError(error)){ lastTemporary = error; if (attempt === 1){ await wait(retryDelayMs); continue; } break; }
        if (isModelUnavailable(error)) break;
        error.attempts = attempts; throw error;
      }
    }
  }
  // Si algún modelo existe pero estaba saturado, ese es el error relevante (no el 404 del último alias).
  const finalError = lastTemporary || lastError || new Error('Sin modelos configurados');
  finalError.attempts = attempts;
  throw finalError;
}

// Markdown mínimo y seguro: escapa todo y luego aplica negrita, listas y saltos de línea.
export function renderMarkdownSafe(md, esc){
  const lines = esc(md).split('\n');
  let html = '', inList = false;
  for (const raw of lines){
    const line = raw.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    const m = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (m){ if (!inList){ html += '<ul>'; inList = true } html += `<li>${m[1]}</li>`; continue }
    if (inList){ html += '</ul>'; inList = false }
    const h = line.match(/^#{1,4}\s+(.*)$/);
    html += h ? `<p><b>${h[1]}</b></p>` : (line.trim() ? `<p>${line}</p>` : '');
  }
  if (inList) html += '</ul>';
  return html;
}