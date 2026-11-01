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

// Tiempo máximo por llamada a Gemini. El SDK lo aplica con AbortController y, además,
// askQualityAi corta la espera por su cuenta (por si el SDK no respeta el límite).
export const DEFAULT_TIMEOUT_MS = 25000;

async function getModel(app, modelName, { timeoutMs = DEFAULT_TIMEOUT_MS } = {}){
  const key = `${modelName}|${timeoutMs}`;
  if (modelPromise && modelKey === key) return modelPromise;
  modelKey = key;
  modelPromise = (async () => {
    const { getAI, getGenerativeModel, GoogleAIBackend } = await import(SDK);
    const ai = getAI(app, { backend: new GoogleAIBackend() });
    return getGenerativeModel(ai, {
      model: modelName,
      systemInstruction: SYSTEM_PROMPT,
      generationConfig: { temperature: 0.2, maxOutputTokens: 1200 }
    }, { timeout: timeoutMs });
  })();
  modelPromise.catch(() => { modelPromise = null; });
  return modelPromise;
}

export const DEFAULT_MODELS = ['gemini-flash-latest', 'gemini-3-flash-preview', 'gemini-2.5-flash', 'gemini-flash-lite-latest'];
export function isModelUnavailable(error){
  const t = `${error?.code || ''} ${error?.status || ''} ${error?.message || ''}`.toLowerCase();
  return /not.?found|404|is not supported|unsupported model|no longer available|deprecated|retired/.test(t);
}
const errorText = (error) => `${error?.code || ''} ${error?.status || ''} ${error?.customErrorData?.status || ''} ${error?.name || ''} ${error?.message || ''} ${JSON.stringify(error?.customErrorData || {})}`.toLowerCase();
// Errores transitorios del servidor o de la red: se reintentan con espera y luego se pasa al siguiente modelo.
export function isTemporaryAiError(error){
  if (error?.code === 'timeout') return true;
  const t = errorText(error);
  return /(?:\b500\b|\b502\b|\b503\b|\b504\b|\b529\b|internal|unavailable|high demand|overloaded|temporar|timed? ?out|deadline|aborted|econnreset|etimedout|socket hang up|network ?error|failed to fetch|load failed)/.test(t);
}
// Límite de uso (429 / RESOURCE_EXHAUSTED). En Gemini la cuota es por modelo, así que otro modelo puede responder.
export function isRateLimitError(error){
  return /\b429\b|resource_exhausted|rate.?limit|too many requests|quota/.test(errorText(error));
}
// Errores de configuración o de la consulta (400/401/403, clave, App Check, filtros): reintentar no sirve.
export function isConfigAiError(error){
  return /\b400\b|\b401\b|\b403\b|invalid_argument|permission|unauthenticated|api_key|api key|app.?check|appcheck|referer|api-not-enabled|service_disabled|has not been enabled|not been used|safety|user location|not available in your country/.test(errorText(error));
}
// Espera sugerida por Google (RetryInfo.retryDelay "23s", cabecera retry-after o "retry in 23.5s"), en ms.
export function retryAfterMs(error){
  const details = error?.customErrorData?.errorDetails || error?.errorDetails || [];
  for (const d of Array.isArray(details) ? details : []){
    const m = String(d?.retryDelay || '').match(/^([\d.]+)s$/);
    if (m) return Math.round(parseFloat(m[1]) * 1000);
  }
  const h = error?.headers?.get?.('retry-after') ?? error?.headers?.['retry-after'] ?? error?.customErrorData?.headers?.['retry-after'];
  if (h != null && h !== ''){
    const n = Number(h);
    if (Number.isFinite(n)) return Math.round(n * 1000);
    const date = Date.parse(h); if (Number.isFinite(date)) return Math.max(0, date - Date.now());
  }
  const m = String(error?.message || '').match(/retry in ([\d.]+)\s*s/i);
  return m ? Math.round(parseFloat(m[1]) * 1000) : null;
}
// Backoff exponencial con jitter "igual": entre la mitad y el total del tramo, con tope.
export function backoffMs(attempt, baseMs, maxMs = 8000, random = Math.random){
  const span = Math.min(maxMs, baseMs * 2 ** Math.max(0, attempt - 1));
  return Math.round(span / 2 + random() * span / 2);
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
  if (error?.code === 'timeout' || /tiempo de espera agotado|tiempo total agotado/.test(t + ' ' + (error?.attempts || []).join(' ').toLowerCase()))
    return 'Gemini no respondió a tiempo (se esperó hasta el límite configurado y se probaron los modelos de respaldo). Vuelve a consultar en unos minutos; mientras tanto se muestra la respuesta local.';
  if (/network|failed to fetch|load failed|offline|econnreset|etimedout|socket hang up|dynamically imported|importing a module/.test(t) && !/\b50[0234]\b|\b529\b/.test(t))
    return 'No se pudo conectar con el servicio de IA (red, bloqueo del navegador o del firewall de la empresa).';
  if (isTemporaryAiError(error))
    return 'Gemini respondió con un error temporal del servidor (500/503) en todos los modelos probados, incluso tras reintentar. Vuelve a consultar en unos minutos; si persiste más de una hora, envía el detalle técnico.';
  if (/quota|429|resource_exhausted|rate.?limit/.test(t))
    return 'Se alcanzó el límite gratuito de consultas a la IA en los modelos disponibles (429). Espera unos minutos e inténtalo de nuevo.';
  if (/location|region|not available in your country|user location/.test(t))
    return 'Gemini no está disponible para la ubicación desde la que se consulta.';
  if (isModelUnavailable(error))
    return 'Ningún modelo de IA configurado está disponible. Revise window.ACSA_AI.models en config.js.';
  if (/safety|blocked/.test(t))
    return 'La IA no respondió a esta consulta por sus filtros de seguridad. Reformúlala.';
  if (/permission|403/.test(t))
    return 'Google rechazó el permiso para usar la IA (403). Revise que AI Logic esté activado y que la clave web permita "Firebase AI Logic API".';
  return 'La IA no pudo responder en este momento.';
}

// history: [{role:'user'|'model', text}] de la conversación actual (en memoria).
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function withTimeout(promise, ms){
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(Object.assign(new Error(`Tiempo de espera agotado (${Math.round(ms / 1000)} s)`), { code: 'timeout' })), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
// Registro técnico: modelo, motivo y espera. Nunca la pregunta, los datos de la app ni claves.
const defaultLog = (event) => { try { (event.type === 'success' ? console.info : console.warn)('[Asistente IA]', event); } catch {} };

/**
 * Consulta a Gemini con reintentos y respaldo entre modelos.
 * - Tiempo límite por llamada (timeoutMs) y presupuesto total (totalBudgetMs) para que la persona
 *   reciba la respuesta local pronto si Google no responde.
 * - 500/502/503/504/529, red y tiempo agotado: reintento con backoff exponencial + jitter; luego siguiente modelo.
 * - 429: respeta la espera sugerida por Google si cabe en maxRetryAfterMs; si no, pasa al siguiente modelo.
 * - 404 / modelo retirado: siguiente modelo sin reintentar.
 * - 400/401/403, clave, App Check, filtros de seguridad: se detiene (otro modelo no lo arregla).
 */
export async function askQualityAi({
  app, question, snapshot, history = [], modelName, models,
  retryDelayMs = 1500, maxAttemptsPerModel = 2, timeoutMs = DEFAULT_TIMEOUT_MS,
  totalBudgetMs = 60000, maxRetryAfterMs = 10000,
  modelFactory = getModel, log = defaultLog, sleep = wait, now = Date.now, random = Math.random
}){
  const list = [...new Set([...(models || []), modelName, ...DEFAULT_MODELS].filter(Boolean))];
  const contents = history.slice(-6).map(h => ({ role: h.role, parts: [{ text: h.text }] }));
  const today = new Date().toLocaleDateString('es-CL', { timeZone: 'America/Santiago' });
  contents.push({ role: 'user', parts: [{ text: `Fecha actual: ${today}\nDATOS_APP (JSON sincronizado del Quality Hub, solo lectura):\n${compact(snapshot)}\n\nPREGUNTA:\n${question}` }] });
  const started = now();
  const remaining = () => totalBudgetMs - (now() - started);
  const attempts = [];
  let lastError = null, lastTemporary = null, lastRate = null, budgetExhausted = false;
  outer:
  for (const name of list){
    for (let attempt = 1; attempt <= maxAttemptsPerModel; attempt++){
      if (remaining() <= 500){ budgetExhausted = true; break outer; }
      let model;
      try {
        model = await modelFactory(app, name, { timeoutMs });
      } catch (error) {
        // No se pudo cargar el SDK de Firebase AI (red/bloqueo): ningún otro modelo funcionará.
        attempts.push(`${name}: ${aiErrorDetail(error) || 'no se pudo cargar el SDK'}`);
        log({ type: 'sdk-error', model: name, reason: aiErrorDetail(error) });
        error.attempts = attempts; throw error;
      }
      try {
        const result = await withTimeout(model.generateContent({ contents }), Math.min(timeoutMs, Math.max(1000, remaining())));
        const text = result?.response?.text?.() || '';
        if (!text.trim()) throw Object.assign(new Error('respuesta vacía'), { code: 'empty' });
        const fallbackFrom = list.slice(0, list.indexOf(name));
        log({ type: 'success', model: name, attempt, fallbackFrom, ms: now() - started });
        return { text: text.trim(), model: name, attempts, fallbackFrom };
      } catch (error) {
        lastError = error;
        const detail = aiErrorDetail(error) || 'error';
        attempts.push(`${name}: ${detail}`);
        // 404 se evalúa primero: "models/x is not found" no debe tratarse como error de configuración.
        if (isModelUnavailable(error)){ log({ type: 'fallback', model: name, reason: 'modelo no disponible' }); break; }
        if (isConfigAiError(error) && !isRateLimitError(error)){
          log({ type: 'stop', model: name, reason: detail.slice(0, 120) });
          error.attempts = attempts; throw error;
        }
        if (isRateLimitError(error)){
          lastRate = error;
          const hinted = retryAfterMs(error);
          const delay = hinted ?? backoffMs(attempt, retryDelayMs, 8000, random);
          if (attempt < maxAttemptsPerModel && delay <= maxRetryAfterMs && delay < remaining() - 1000){
            log({ type: 'retry', model: name, attempt, reason: 'límite de uso (429)', waitMs: delay });
            await sleep(delay); continue;
          }
          log({ type: 'fallback', model: name, reason: 'límite de uso (429)', retryAfterMs: hinted });
          break;
        }
        if (isTemporaryAiError(error)){
          lastTemporary = error;
          const delay = backoffMs(attempt, retryDelayMs, 8000, random);
          if (attempt < maxAttemptsPerModel && delay < remaining() - 1000){
            log({ type: 'retry', model: name, attempt, reason: detail.slice(0, 120), waitMs: delay });
            await sleep(delay); continue;
          }
          log({ type: 'fallback', model: name, reason: 'error temporal' });
          break;
        }
        if (error?.code === 'empty'){ log({ type: 'fallback', model: name, reason: 'respuesta vacía' }); break; }
        // Configuración o consulta inválida (o error desconocido): no tiene sentido seguir probando.
        log({ type: 'stop', model: name, reason: detail.slice(0, 120) });
        error.attempts = attempts; throw error;
      }
    }
  }
  // Prioridad del mensaje: servidor saturado > límite de uso > último error (p. ej. 404 del último alias).
  const finalError = lastTemporary || lastRate || lastError || new Error('Sin modelos configurados');
  if (budgetExhausted){ attempts.push(`tiempo total agotado (${Math.round(totalBudgetMs / 1000)} s)`); if (!lastError) Object.assign(finalError, { code: 'timeout' }); }
  finalError.attempts = attempts;
  log({ type: 'failed', attempts: attempts.length, budgetExhausted });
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