/* Dictado por voz para todos los formularios de procesos.
   Se habla seguido («pedicelo 4, carozo 3…») y las casillas se llenan al instante con una lectura local;
   la IA (Gemini, la misma de las fotos) solo completa lo que faltó. */
const NUM = { cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100 };
const SIN = { 'fuera de color': 'desviacion de color', 'partida': 'aplastado y partido', 'c/p': 'con pedicelo', 's/p': 'sin pedicelo', 'p/c': 'pedicelo corto', 'p/d': 'pedicelo deshidratado', 'ph': 'ph', 'ppm': 'peracetico' };
const MODELS = ['gemini-flash-latest', 'gemini-3-flash-preview', 'gemini-3.1-flash-lite-preview', 'gemini-flash-lite-latest'];
const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const rx = (v) => v.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const hhmm = (v) => { const m = String(v || '').match(/(\d{1,2})[:.h ](\d{2})/); return m ? `${m[1].padStart(2, '0')}:${m[2]}` : String(v || ''); };

/** Números dichos con palabras → cifras («treinta y dos coma cinco» → 32.5). */
export function vozNumeros(t) {
  return ' ' + norm(t)
    .replace(/\b(veinti|treinta y |cuarenta y |cincuenta y |sesenta y |setenta y |ochenta y |noventa y )(uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)\b/g, (m, a, b) => String((a === 'veinti' ? 20 : NUM[a.replace(' y ', '').trim()]) + NUM[b]))
    .replace(/\b(cero|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieciseis|diecisiete|dieciocho|diecinueve|veinte|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa|cien)\b/g, (w) => NUM[w])
    .replace(/(\d)\s*coma\s*(\d)/g, '$1.$2').replace(/(\d),(\d)/g, '$1.$2').replace(/\bpor ?ciento\b|\bporciento\b/g, '%')
    .replace(/\b(hora|a las|las)\s+(\d{1,2})(?:\s*(?:y|:|\.|h)\s*|\s+)(\d{2})\b/g, '$1 $2:$3') + ' ';
}
/** Rangos de calibre de las casillas («18–20 mm» → [18, 20]). */
const rangosDe = (labels) => labels.map(([k, l]) => { const r = String(l).match(/(?:^|\s)(\d{1,2})\s*[–—-]\s*(\d{1,2})(?:\s*mm)?\s*$/); return r ? [k, r[1], r[2]] : null; }).filter(Boolean);
const RANGO_SEP = '\\s*(?:[–—-]|\\s(?:a|al|y|hasta|guion)\\s|\\s)\\s*';
/** Agrega a las etiquetas el atajo de cada rango y lo marca en el texto (uso interno de los lectores de voz). */
export function marcarRangos(t, labels) {
  const rs = rangosDe(labels);
  for (const [k, x, y] of rs) labels.push([k, `rg${x}x${y}`]);
  for (const [, x, y] of rs) t = t.replace(new RegExp(`([^\\d.,:])${x}${RANGO_SEP}${y}(?![\\d]|[.,]\\d)`, 'g'), `$1 rg${x}x${y} `);
  return t;
}
/** Un calibre dicho como «18 20», «18 a 20», «18 al 20» o «dieciocho veinte» se escribe «18-20» (solo si existe esa casilla). */
export function vozRangos(texto, campos) {
  const rs = rangosDe(campos.map(([k, l]) => [k, norm(l)]));
  let t = String(texto || '');
  for (const [, a, b] of rs) t = t.replace(new RegExp(`(^|[^\\d.,])${a}${RANGO_SEP}${b}(?![\\d]|[.,]\\d)`, 'gi'), `$1${a}-${b}`);
  return t;
}
/** Lectura local: «etiqueta número» → { campo: valor }. Sin internet. */
export function vozLocal(texto, campos) {
  let t = vozNumeros(texto);
  const out = {};
  const tipo = Object.fromEntries(campos.map(([k, , ty]) => [k, ty || 'number']));
  const labels = campos.filter(([, l]) => l).map(([k, l]) => [k, norm(l).replace(/\(.*?\)/g, '').replace(/^n[°º]?\s+|^numero de\s+|^n[°º]\s*/, '').replace(/[·:*°º]/g, ' ').replace(/\s+/g, ' ').trim()]);
  for (const [k, l] of [...labels]) {
    const d = l.match(/^descarozadora (\d)$/); if (d) labels.push([k, `desc ${d[1]}`], [k, `d${d[1]}`], [k, `la ${d[1]}`], [k, `maquina ${d[1]}`]);
    const r = l.match(/^(.+?) remuestreo$/); if (r) labels.push([k, `remuestreo de ${r[1]}`], [k, `remuestreo ${r[1]}`]);
    const tn = l.match(/^tina (\d)/); if (tn) labels.push([k, `tina ${tn[1]}`]);
  }
  // Calibres por rango: la casilla «18–20 mm» se reconoce como «18-20», «18 a 20», «18 20» o «dieciocho veinte».
  t = marcarRangos(t, labels);
  // Atajos: la primera palabra (o las dos primeras) de una etiqueta, si no se repite en otra casilla.
  // «humedad 6,5» llena «Humedad materia prima (%)» cuando es la única casilla que parte con «humedad».
  const STOPW = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'por', 'en', 'y', 'o', 'n', 'no', 'si', 'con', 'sin']);
  for (const n of [1, 2]) {
    const pref = {};
    for (const [k, l] of labels) { const w = l.split(/[ /]+/); if (w.length <= n) continue; const p = w.slice(0, n).join(' '); if (p.length < 4 || STOPW.has(w[n - 1])) continue; (pref[p] ||= new Set()).add(k); }
    for (const [p, ks] of Object.entries(pref)) if (ks.size === 1 && !labels.some(([, l]) => l === p)) labels.push([[...ks][0], p]);
  }
  for (const [syn, real] of Object.entries(SIN)) { const hit = labels.find(([, l]) => l.startsWith(real)); if (hit && !labels.some(([, l]) => l === syn)) labels.push([hit[0], syn]); }
  if (labels.some(([k]) => k === 'podridaUn')) { for (let i = labels.length - 1; i >= 0; i--) if (labels[i][0] === 'podrida') labels[i] = ['podrida', 'porcentaje de fruta podrida']; labels.push(['podridaUn', 'podrida'], ['podridaUn', 'pudricion'], ['podridaUn', 'fruta podrida']); }
  labels.sort((a, b) => b[1].length - a[1].length);
  const stop = labels.map(([, l]) => rx(l)).join('|');
  for (const [k, l] of labels) {
    if (out[k] !== undefined || l.length < 2) continue;
    if (['text', 'textarea', 'select-one'].includes(tipo[k])) {
      const mt = t.match(new RegExp(`([^a-z])${rx(l)}\\s*(?:es|son|:)?\\s+(.+?)(?=\\s*(?:[,;]|$)|\\s(?:${stop})\\b)`));
      if (mt && mt[2].trim()) { out[k] = mt[2].trim(); t = t.slice(0, mt.index + 1) + ' '.repeat(mt[0].length - 1) + t.slice(mt.index + mt[0].length); }
      continue;
    }
    const m = t.match(new RegExp(`([^a-z])${rx(l)}[^0-9a-z]{0,6}(?:(?:de|en|un|una|es|son|a las)\\s+)?(-?\\d+(?:[.:]\\d+)?)\\s*(?:%|unidades?\\b|un\\b|grados?\\b|kilos?\\b|kg\\b)?`));
    if (!m) continue;
    out[k] = m[2].includes(':') ? m[2] : m[2].replace('.', ',');
    t = t.slice(0, m.index + 1) + ' '.repeat(m[0].length - 1) + t.slice(m.index + m[0].length);
  }
  return out;
}
/** La IA completa lo que la lectura local no ubicó. */
export async function vozIA(texto, campos, getApp) {
  if (!getApp) return {};
  const prompt = `Eres digitador de control de calidad de una planta de fruta (cereza, nuez). Te dictaron por voz (español de Chile, puede tener errores):
"""${texto}"""
Casillas disponibles (clave: etiqueta):
${campos.map(([k, l]) => `${k}: ${l}`).join('\n')}
Asigna cada valor dicho a UNA casilla. Solo lo que se dijo; no inventes ni calcules. Calibres: se dictan como rango («18-20», «18 a 20», «dieciocho veinte») y van a la casilla de ese rango (18–20 mm); el número que sigue es su porcentaje. Defectos, color y calibres van en %, salvo casillas que digan unidades (un). Números con coma decimal. Horas "HH:MM". "fuera de color" = desviación de color; "partida" = aplastado y partido o partida; "podrida/pudrición" = fruta podrida o pudrición (si existe podridaUn y se dijo en unidades, va ahí); C/P S/P P/C P/D = con pedicelo, sin pedicelo, pedicelo corto, pedicelo deshidratado.
Responde SOLO un JSON plano {clave:"valor"}.`;
  const { getAI, getGenerativeModel, GoogleAIBackend } = await import('https://www.gstatic.com/firebasejs/12.19.0/firebase-ai.js');
  const ai = getAI(getApp(), { backend: new GoogleAIBackend() });
  for (const model of MODELS) {
    try {
      const m = getGenerativeModel(ai, { model, generationConfig: { temperature: 0, responseMimeType: 'application/json' } });
      const r = await Promise.race([m.generateContent(prompt), new Promise((_, j) => setTimeout(() => j(new Error('lento')), 20000))]);
      const o = JSON.parse(r.response.text().replace(/^```(json)?|```$/g, '').trim()); const ok = new Set(campos.map(([k]) => k));
      return Object.fromEntries(Object.entries(o).filter(([k, v]) => ok.has(k) && v !== null && v !== '').map(([k, v]) => [k, String(v)]));
    } catch { /* siguiente modelo */ }
  }
  return {};
}

const keyOf = (el) => el.name || el.id;
/** Etiqueta de una casilla dentro de una tabla: encabezado de su columna (+ «porcentaje» en la fila de %). */
function celdaDe(el) {
  const td = el.closest('td'), tr = td?.parentElement, table = td?.closest('table');
  if (!td || !table) return '';
  const head = table.tHead?.rows[0]?.cells[td.cellIndex]?.textContent.trim() || '';
  if (!head) return '';
  const fila = (tr.cells[0]?.textContent || '').trim();
  const grupo = (table.closest('[class*="wrap"]')?.parentElement?.querySelector('h5,h4')?.textContent || '').trim();
  const base = /^total$/i.test(head) ? `total ${grupo}`.trim() : head;
  return fila === '%' ? `${base} porcentaje` : base;
}
function camposDe(form) {
  return [...form.querySelectorAll('input,select,textarea')].filter((el) => keyOf(el) && !el.closest('.cg-voz') && !['hidden', 'file', 'radio', 'checkbox', 'submit', 'button', 'password', 'date', 'datetime-local'].includes(el.type) && el.name !== 'motivo' && !el.disabled && !el.readOnly).map((el) => {
    const lab = el.closest('label') || (el.id ? form.querySelector(`label[for="${CSS.escape(el.id)}"]`) : null);
    const span = lab?.querySelector('span');
    const txt = (span ? (span.childNodes[0]?.textContent || span.textContent) : lab ? [...lab.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ') : '') || el.getAttribute('aria-label') || celdaDe(el) || el.placeholder || keyOf(el);
    return [keyOf(el), txt.replace(/\s+/g, ' ').trim(), el.tagName === 'TEXTAREA' ? 'textarea' : el.tagName === 'SELECT' ? 'select-one' : (el.getAttribute('inputmode') === 'decimal' || el.getAttribute('inputmode') === 'numeric' || el.type === 'number') ? 'number' : el.type];
  }).filter(([, l]) => l);
}
const panelHtml = () => `<div class="cg-voz voz-g"><div class="cg-voz-h"><button type="button" class="cg-mic"><span>🎤</span><b>Dictar</b></button><p>Toca y habla seguido, rápido: <i>«nombre del dato y número…»</i>. Las casillas se llenan mientras hablas.</p></div>
  <textarea rows="2" placeholder="Aquí aparece lo dictado. También puedes escribir o usar el micrófono del teclado."></textarea><div class="cg-voz-f"><span class="nx-muted vz-st"></span><button type="button" class="nx-btn vz-go">Ordenar de nuevo</button></div></div>`;

/** Pone el panel de dictado al inicio de un formulario y lo conecta. */
export function attachVoz(form, { getApp, before = null } = {}) {
  if (!form || form.querySelector('.cg-voz') || camposDe(form).length < 2) return;
  const wrap = document.createElement('div'); wrap.innerHTML = panelHtml(); const box = wrap.firstElementChild;
  const ref = before || form.querySelector('h2,h3')?.nextSibling || form.firstChild;
  form.insertBefore(box, ref?.parentNode === form ? ref : form.firstChild);
  const mic = box.querySelector('.cg-mic'), txt = box.querySelector('textarea'), st = box.querySelector('.vz-st');
  const filled = new Set();
  const put = (vals) => {
    for (const [k, v] of Object.entries(vals)) {
      const el = form.elements[k] || form.querySelector(`#${CSS.escape(k)}`); if (!el || el.type === 'file') continue;
      let nv = el.type === 'time' ? hhmm(v) : v;
      if (el.type === 'number') nv = String(nv).replace(',', '.');
      if (el.tagName === 'SELECT') { const o = [...el.options].find((op) => norm(op.text).includes(norm(nv)) || op.value === nv); if (!o) continue; nv = o.value; }
      if (el.value === nv) continue;
      el.value = nv; el.classList.add('cg-vozok'); const det = el.closest('details'); if (det) det.open = true; filled.add(k);
      el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    st.textContent = filled.size ? `✔ ${filled.size} casilla(s) llenadas` : '';
  };
  const rapido = () => put(vozLocal(txt.value, camposDe(form)));
  let iaT = null;
  const completar = () => {
    clearTimeout(iaT);
    iaT = setTimeout(async () => {
      const t = txt.value.trim(); if (!t) return;
      if ((t.match(/\d+(?:[.,]\d+)?/g) || []).length <= filled.size) return;
      st.textContent = `✔ ${filled.size} casilla(s) · completando con IA…`;
      try { const vals = await vozIA(t, camposDe(form), getApp); put(Object.fromEntries(Object.entries(vals).filter(([k]) => !filled.has(k) && !(form.elements[k]?.value)))); } catch { /* queda lo rápido */ }
      st.textContent = `✔ ${filled.size} casilla(s) llenadas. Revisa las verdes y guarda.`;
    }, 600);
  };
  txt.addEventListener('input', () => { rapido(); completar(); });
  box.querySelector('.vz-go').onclick = () => { rapido(); completar(); };
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { mic.disabled = true; st.textContent = 'Dictado directo no disponible aquí: usa el micrófono del teclado en el cuadro.'; return; }
  let rec = null, on = false, base = '';
  const start = () => {
    rec = new SR(); rec.lang = 'es-CL'; rec.continuous = true; rec.interimResults = true; base = txt.value ? txt.value + ' ' : '';
    rec.onresult = (e) => { let fin = '', tmp = ''; for (let i = 0; i < e.results.length; i++) (e.results[i].isFinal ? (fin += e.results[i][0].transcript + ' ') : (tmp += e.results[i][0].transcript)); txt.value = vozRangos((base + fin + tmp).trim(), camposDe(form)); rapido(); };
    rec.onerror = (e) => { if (/not-allowed/.test(e.error)) { on = false; st.textContent = 'El micrófono está bloqueado en este equipo.'; } };
    rec.onend = () => { rec = null; if (on && box.isConnected) { try { start(); } catch { on = false; } return; } mic.classList.remove('on'); mic.querySelector('b').textContent = 'Dictar'; completar(); };
    rec.start();
  };
  mic.onclick = () => {
    if (on) { on = false; rec?.stop(); return; }
    on = true; mic.classList.add('on'); mic.querySelector('b').textContent = 'Escuchando… toca para parar'; st.textContent = 'Habla seguido; se va llenando solo.';
    try { start(); } catch { on = false; }
  };
  form.closest('dialog')?.addEventListener('close', () => { on = false; rec?.stop(); }, { once: true });
}

/** Activa el dictado en todos los formularios de procesos: diálogos que se abren y formularios de página. */
export function initVozGlobal({ getApp, sections = ['recepcion', 'despacho', 'procesos', 'piscinas', 'nsc', 'congelado', 'retail'], pageForms = ['recepcionForm', 'despachoForm', 'retailForm'] } = {}) {
  const visible = (id) => { const s = document.getElementById(id); return s && !s.hidden && s.offsetParent !== null; };
  const orig = HTMLDialogElement.prototype.showModal;
  if (!orig.__voz) {
    const patched = function (...a) {
      const r = orig.apply(this, a);
      try {
        const enProceso = sections.some((id) => this.closest('#' + id)) || sections.some(visible);
        if (enProceso) setTimeout(() => { const f = this.querySelector('form') || this; if (f && !f.querySelector('.cg-voz') && !f.closest('[data-novoz]')) attachVoz(f, { getApp }); }, 30);
      } catch { /* sin dictado */ }
      return r;
    };
    patched.__voz = true; HTMLDialogElement.prototype.showModal = patched;
  }
  for (const id of pageForms) { const f = document.getElementById(id); if (f) attachVoz(f, { getApp }); }
}
