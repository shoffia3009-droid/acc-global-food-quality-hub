import { turnoHtml, bindTurno } from './turno.js?v=20261222-s2';
import { vozNumeros } from './voz.js?v=20261222-s2';
const escape = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const date = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Santiago" }).format(
    new Date(),
  );
const uid = () => crypto.randomUUID();
async function database() {
  return new Promise((ok, no) => {
    const r = indexedDB.open("acsa-piscinas-v1", 1);
    r.onupgradeneeded = () =>
      r.result.createObjectStore("events", { keyPath: "key" });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
async function store(mode, run) {
  const db = await database();
  return new Promise((ok, no) => {
    const tx = db.transaction("events", mode);
    let result;
    const req = run(tx.objectStore("events"));
    req.onsuccess = () => (result = req.result);
    tx.oncomplete = () => {
      db.close();
      ok(result);
    };
    tx.onerror = tx.onabort = () => {
      db.close();
      no(tx.error || new Error("No se pudo guardar en este equipo."));
    };
  });
}
const field = (label, name, type = "text", extra = "") =>
  `<label>${label}<input name="${name}" type="${type}" ${extra}></label>`;
const select = (label, name, options) =>
  `<label>${label}<select name="${name}"><option value="">Sin registro</option>${options.map((x) => `<option>${escape(x)}</option>`).join("")}</select></label>`;
// 16-11-2026: en los registros digitales se muestran los campos en el orden de la planilla y sin los vacíos.
const eventEntries = (e) => {
  const spec = e.kind === "digital" ? digitalForms[e.data?.formKey] : null;
  if (!spec) return Object.entries(e.data || {});
  const order = ["formCode", ...spec.fields.filter((f) => f[2] !== "section").map((f) => f[1]), "observaciones", "responsable"];
  const filled = ([, v]) => !(v === "" || v == null);
  const known = order.filter((k) => Object.hasOwn(e.data, k)).map((k) => [k, e.data[k]]);
  const rest = Object.entries(e.data).filter(([k]) => !order.includes(k));
  return [...known, ...rest].filter(filled);
};
const val = (v) => (v === "" || v == null ? "Sin registro" : escape(v));
const PROCESS_STAGES = [
  "Fruta fresca",
  "Sulfitado",
  "Mantención sulfitado",
  "Lavado previo a blanqueado",
  "Blanqueado / clorito",
  "Lavado post blanqueado",
  "Estabilización",
  "Liberada a proceso",
];
const daysBetween = (from, to = date()) => {
  if (!from) return null;
  const a = new Date(`${from}T12:00:00`), b = new Date(`${to}T12:00:00`);
  if (!Number.isFinite(a.getTime()) || !Number.isFinite(b.getTime())) return null;
  return Math.max(0, Math.floor((b - a) / 86400000));
};

export const MASTER_POOL_IDS = Object.freeze(
  Array.from({ length: 111 }, (_, index) => String(index + 1)),
);
const MASTER_POOL_SET = new Set(MASTER_POOL_IDS);
export const DAILY_POOL_CONDITIONS = Object.freeze([
  "Buena",
  "Mala",
  "Vacía",
  "Drenada",
  "Sucia",
  "Tapa rota",
  "Sin tapa",
  "Tapa sucia",
  "Sin agua",
  "Restos de fruta",
  "Mal olor / fermentación",
  "Fruta deshidratada",
  "Fruta con burbujas",
  "Rebalse",
  "En clorito",
  "Lista para lavar",
]);

const isReviewEventForDay = (event, day) =>
  event.data?.fecha === day &&
  (event.kind === "daily_review" ||
    (event.kind === "control" && event.data?.tipoControl === "revision-diaria"));

/* 15-12-2026 · Revisión diaria por dictado: «piscina 1 buena, piscina 2 fruta deshidratada sin agua…» → piscina y condiciones, ordenadas solas. */
const DICT_ALIAS = [
  ['Tapa rota', /\btapa rota\b/], ['Tapa sucia', /\btapa sucia\b/], ['Sin tapa', /\bsin tapa\b/], ['Sin agua', /\bsin agua\b/],
  ['Restos de fruta', /\brestos?( de fruta)?\b/], ['Mal olor / fermentación', /\bmal olor\b|\bfermentaci[oó]n\b|\bfermentad[ao]\b|\bolor\b/],
  ['Fruta deshidratada', /\bdeshidratad[ao]s?\b/], ['Fruta con burbujas', /\bburbujas?\b/], ['Lista para lavar', /\b(lista )?para lavar\b/],
  ['En clorito', /\bclorito\b/], ['Rebalse', /\brebals[ea]\w*\b/], ['Drenada', /\bdrenad[ao]\b/], ['Vacía', /\bvac[ií][ao]\b/],
  ['Sucia', /\bsuci[ao]\b/], ['Mala', /\bmal[ao]\b/], ['Buena', /\bbuen[ao]\b|\bbien\b/],
];
export function parseDictadoPiscinas(texto) {
  let t = vozNumeros(String(texto || '')).replace(/\bcien\b/g, '100').replace(/\bciento\s+(\d{1,2})\b/g, (m, n) => String(100 + Number(n))).replace(/\bciento\b/g, '100');
  const out = new Map();
  for (const seg of t.split(/\bpiscinas?\b|\bpisc\b/).slice(1)) {
    const m = seg.match(/^\s*(?:n(?:u|ú)mero\s+)?(\d{1,3})\b(.*)$/s); if (!m) continue;
    const pool = String(Number(m[1])); if (!MASTER_POOL_SET.has(pool)) continue;
    let rest = ' ' + m[2] + ' '; const conds = [];
    for (const [c, re] of DICT_ALIAS) { const g = new RegExp(re.source, 'g'); if (g.test(rest)) { conds.push(c); rest = rest.replace(g, ' '); } }
    if (conds.length) out.set(pool, DAILY_POOL_CONDITIONS.filter((c) => conds.includes(c)));
  }
  return [...out.entries()].sort((a, b) => Number(a[0]) - Number(b[0])).map(([pool, condiciones]) => ({ pool, condiciones }));
}
export function dailyReviewId(day, pool) {
  const poolId = String(pool);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(day)) || !MASTER_POOL_SET.has(poolId))
    throw new RangeError("La revisión diaria requiere una fecha válida y una piscina del 1 al 111.");
  return `daily-review-${String(day).replaceAll("-", "")}-${poolId.padStart(3, "0")}`;
}

export function dailyReviewProgress(events, day) {
  const reviewedPools = new Set(
    events
      .filter((event) => isReviewEventForDay(event, day))
      .map((event) => String(event.pool || ""))
      .filter((pool) => MASTER_POOL_SET.has(pool)),
  );
  return {
    reviewed: reviewedPools.size,
    total: MASTER_POOL_IDS.length,
    pending: MASTER_POOL_IDS.length - reviewedPools.size,
    reviewedPools,
  };
}

export function isDuplicateDailyReview(remote, local) {
  return Boolean(
    remote?.kind === "daily_review" &&
      local?.kind === "daily_review" &&
      remote.id === local.id &&
      String(remote.pool) === String(local.pool) &&
      remote.data?.fecha === local.data?.fecha,
  );
}

const digitalForms = {
  ppm:{code:"RG-CL-072",title:"Medición PPM",fields:[["Etapa","etapa","select","Inicial|Chequeo|Recambio|Final"],["SO₂ (ppm)","so2","number"],["Cal (ppm)","cal","number"],["pH","ph","number"],["°Brix solución","brixS","number"],["°Brix fruta","brixF","number"]]},
  pedicelo:{code:"RG-CL-073",title:"Control de pedicelo",fields:[["Con pedicelo (%)","pedicelo","number"],["Sin pedicelo (%)","sinPedicelo","number"],["Pedicelo corto (%)","pediceloCorto","number"],["Nota","nota","text"]]},
  calidad:{code:"RG-CL-095",title:"Análisis de calidad piscinas",fields:[["Deshidratada (%)","deshidratada","number"],["Partida (%)","partida","number"],["Blanda (%)","blanda","number"],["Trozo (%)","trozo","number"],["Pudrición (%)","pudricion","number"],["Aplastadas (%)","aplastadas","number"],["Machucada (%)","machucada","number"],["Doble (%)","doble","number"],["Buena (%)","buena","number"],["Defectos (%)","defectos","number"],["Total","total","number"]]},
  recepcion:{code:"RG-CL-023",title:"Recepción cerezas · calidad",fields:[["Productor","productor","text"],["Lote","lote","text"],["Tamaño de lote","tamanoLote","number"],["Temperatura (°C)","temperatura","number"],["°Brix","brix","number"],["Variación de color (%)","variacionColor","number"],["Daño mecánico (%)","danoMecanico","number"],["Sobremadurez (%)","sobremadurez","number"],["Daño de insecto (%)","danoInsecto","number"],["Botritis (%)","botritis","number"],["Cicatriz / Russet (%)","russet","number"],["Partidas o trozos (%)","partidas","number"],["Hongos (%)","hongos","number"],["Machucón (%)","machucon","number"]]},
  // 16-11-2026: igual a la planilla RG-CL-023a versión 3 (datos, calibre, pedicelo y defectos). La fecha y las observaciones las pone el formulario común.
  calibre:{code:"RG-CL-023a",title:"Recepción cerezas · calibre, pedicelo y defectos",fields:[["Datos de la recepción","","section"],["Productor","productor","text"],["Kilos","kilos","number"],["Lote","lote","text"],["Guía","guia","text"],["Unidad","unidad","select","%|GRS"],["°Brix","brix","number"],["Calibre (%)","","section"],["14/16","c1416","number"],["16/18","c1618","number"],["18/20","c1820","number"],["20/22","c2022","number"],["22/24","c2224","number"],["24/26","c2426","number"],["26/28","c2628","number"],["28/30","c2830","number"],["30/32","c3032","number"],["32/34","c3234","number"],["Sobre 34","c34","number"],["Pedicelo (%)","","section"],["Con pedicelo","pedicelo","number"],["Sin pedicelo","sinPedicelo","number"],["Pedicelo corto","pediceloCorto","number"],["Pedicelo deshidratado","pediceloDeshidratado","number"],["Defectos (%)","","section"],["Dobles","dobles","number"],["Pudrición","pudricion","number"],["Daño de insecto","danoInsecto","number"],["Pitting","pitting","number"],["Machucón","machucon","number"],["Cicatriz","cicatriz","number"],["Russet","russet","number"],["Golpe de sol","golpeSol","number"],["Deformes","deformes","number"],["Falta de color","faltaColor","number"],["Picada de pájaro","picadaPajaro","number"],["Sobremadura","sobremadura","number"],["Herida abierta / blanda","heridaAbierta","number"],["Deshidratadas","deshidratadas","number"],["Hijuelos","hijuelos","number"],["Hongos","hongos","number"],["Media luna","mediaLuna","number"],["Textura suave","texturaSuave","number"],["Color (%)","","section"],["Rojo","colorRojo","number"],["Rojo caoba","colorRojoCaoba","number"]]},
  // 16-11-2026: igual a la hoja «ANÁLISIS X PISCINA» de la planilla de Calidad (recepción vs revisión).
  revision:{code:"Revisión piscina",title:"Análisis por piscina · calibre, pedicelo, color y defectos",fields:[["Datos","","section"],["Kilos","kilos","number"],["Calibre (%)","","section"],["Inmaduro","rInmo","number"],["16/18","r1618","number"],["18/20","r1820","number"],["20/22","r2022","number"],["22/24","r2224","number"],["24/26","r2426","number"],["26/28","r2628","number"],["28/30","r2830","number"],["30/32","r3032","number"],["32/34","r3234","number"],["34/36","r3436","number"],["Pedicelo (%)","","section"],["Con pedicelo","rPedicelo","number"],["Sin pedicelo","rSinPedicelo","number"],["Pedicelo corto","rPediceloCorto","number"],["Pedicelo deshidratado","rPediceloDeshidratado","number"],["Pedicelo suelto","rPediceloSuelto","number"],["Color (%)","","section"],["Canela 1","canela1","number"],["Canela 2","canela2","number"],["Canela 3","canela3","number"],["Canela 4","canela4","number"],["Amarillo 1","amarillo1","number"],["Amarillo 2","amarillo2","number"],["Fuera de color","fueraColor","number"],["Defectos (%)","","section"],["Cicatriz","rCicatriz","number"],["Mancha leve","manchaLeve","number"],["Mancha grave","manchaGrave","number"],["Russet","rRusset","number"],["Golpe de sol","rGolpeSol","number"],["Dobles","rDobles","number"],["Deformes","rDeformes","number"],["Textura suave","texturaSuave","number"],["Partida","rPartida","number"],["Herida abierta","rHeridaAbierta","number"],["Deshidratadas","rDeshidratadas","number"],["Hijuelo","rHijuelo","number"],["Hongo","rHongo","number"],["Pudrición","rPudricion","number"],["Trozo","rTrozo","number"],["Media luna","rMediaLuna","number"],["Machucón","rMachucon","number"],["Fruta con químico","frutaQuimico","number"],["Pitting","rPitting","number"],["Picadura de pájaro","rPicadaPajaro","number"],["Sobremadura","rSobremadura","number"],["Mancha roja","manchaRoja","number"],["Daño de insecto","rDanoInsecto","number"],["Burbuja","burbuja","number"],["Brix","rBrix","number"]]}
};

const measurement = [
  ["SO₂ (ppm)", "so2"],
  ["Cal (ppm)", "cal"],
  ["pH", "ph"],
  ["°Brix fruta", "brixF"],
  ["°Brix solución", "brixS"],
  ["Con pedicelo (%)", "pedicelo"],
  ["Defectos (%)", "defectos"],
];
// Compartir por WhatsApp (gratis): en celular abre el menú Compartir del sistema con texto y fotos;
// en computador abre WhatsApp (web o escritorio) con el texto. La persona elige el chat y confirma el envío.
const SHARE_LABELS = { so2:"SO₂ (ppm)", cal:"Cal (ppm)", ph:"pH", brixF:"°Brix fruta", brixS:"°Brix solución", clorito:"Clorito activo (ppm)", pedicelo:"Con pedicelo (%)", defectos:"Defectos (%)" };
export function formatPoolShare({ pool, day, loads = [], control = null, review = null, attention = [], photos = 0 }) {
  const lines = [`*Piscina ${pool}* · ${day}`];
  for (const l of loads) lines.push(`Carga: ${l.productor || "s/i"} · Lote ${l.lote || "s/i"} · ${l.kilos || "s/i"} kg`);
  if (!loads.length) lines.push("Sin carga activa");
  if (control) {
    const d = control.data || {};
    lines.push(`Último control: ${d.fecha || ""}${d.hora ? " " + d.hora : ""}${d.estadoFruta ? " · " + d.estadoFruta : ""}`);
    const m = Object.entries(SHARE_LABELS).filter(([k]) => d[k] !== "" && d[k] != null).map(([k, label]) => `${label}: ${d[k]}`);
    if (m.length) lines.push(m.join(" · "));
    if (d.accionSeguimiento) lines.push(`Acción: ${d.accionSeguimiento}`);
    if (d.observaciones) lines.push(`Obs.: ${d.observaciones}`);
  } else lines.push("Sin controles registrados");
  if (review) lines.push(`Revisión diaria: ${review.data?.condicion || ""}${review.data?.observaciones ? " · " + review.data.observaciones : ""}`);
  if (attention.length) lines.push(`⚠ ${attention.map((a) => a.text).join(" · ")}`);
  if (photos) lines.push(`📷 ${photos} foto(s) adjunta(s)`);
  lines.push("— ACC Global Food · Calidad");
  return lines.join("\n");
}
export async function shareToWhatsApp(text, blobs = [], nav = globalThis.navigator, open = (u) => globalThis.open(u, "_blank", "noopener")) {
  const files = blobs.filter((b) => b && /^image\//.test(b.type || "")).slice(0, 4)
    .map((b, i) => (typeof File !== "undefined" && b instanceof File) ? b : new File([b], `piscina_foto_${i + 1}.jpg`, { type: b.type || "image/jpeg" }));
  const mobile = /Android|iPhone|iPad|iPod/i.test(nav?.userAgent || "");
  try {
    if (files.length && nav?.canShare?.({ files, text })) { await nav.share({ files, text }); return "files"; }
    if (mobile && nav?.share) { await nav.share({ text }); return "text"; }
  } catch (error) { if (error?.name === "AbortError") return "cancel"; }
  open(`https://wa.me/?text=${encodeURIComponent(text)}`);
  return files.length ? "link-sin-fotos" : "link";
}

export function mountPools(host, api) {
  let owner = null,
    events = [],
    selected = "",
    loading = false,
    syncing = false,
    filter = "",
    state = "mov",
    retryTimer = null,
    retryAttempt = 0,
    urls = [],
    generation = 0,
    markingReviews = new Set();
  host.innerHTML = `<header class="qhp qhp-pisc"><div class="qhp-photo" style="--img:url('assets/piscinas-portada.jpg?v=20261222-s2')"></div><div class="qhp-glow"></div><div class="qhp-grain"></div><div class="qhp-scrim"></div><div class="qhp-top"><div class="qhp-brand"><span class="qhp-mark">ACC</span><span class="qhp-brandtxt">Global&nbsp;Food</span></div><span class="nx-live qhp-live"><i></i>En vivo</span></div><div class="qhp-body"><p class="qhp-eyebrow">Procesos · Cereza sulfitada</p><h1 class="qhp-title">Piscinas</h1><div class="qhp-meta"><span>Recepción y revisión diaria</span><span>Trazabilidad por piscina</span><span>v2026.09.30</span></div><div class="qhp-actions"><button class="secondary" data-action="sync">Sincronizar</button><button class="primary" data-action="new">+ Registrar piscina</button></div></div></header><section id="poolTurno" aria-label="Turno de piscinas"></section><nav class="qh-tabs" role="tablist" aria-label="Secciones de Piscinas"><button type="button" role="tab" class="active" data-pool-tab="resumen">Resumen</button><button type="button" role="tab" data-pool-tab="recepciones">Recepciones <span id="poolTabRx"></span></button><button type="button" role="tab" data-pool-tab="analisis">Análisis por piscina <span id="poolTabRv"></span></button><button type="button" role="tab" data-pool-tab="comparativo">Recepción vs revisión</button><button type="button" role="tab" data-pool-tab="piscinas">Piscinas <span id="poolTabActive"></span></button><button type="button" role="tab" data-pool-tab="registros">Registros y archivos</button><label class="qh-season">Temporada<select id="poolSeason" aria-label="Temporada"></select></label><span class="qh-tabs-status" id="poolSync" role="status">Inicie sesión para consultar registros.</span></nav><div class="qh-pane active" data-pool-pane="resumen"><div id="poolDashboard"></div><div id="poolOverview"></div></div><div class="qh-pane" data-pool-pane="recepciones"><div id="poolReceptions"></div></div><div class="qh-pane" data-pool-pane="analisis"><div id="poolAnalysis"></div></div><div class="qh-pane" data-pool-pane="comparativo"><div id="poolCompare"></div></div><div class="qh-pane" data-pool-pane="registros-a"><div class="panel pool-digital"><h2>Registros digitales</h2><p>Complete los registros dentro de la aplicación. Los Excel originales se mantienen como respaldo sin modificaciones.</p><div class="pool-form-cards">${Object.entries(digitalForms).map(([key,f])=>`<button class="pool-form-card" data-action="digital" data-form="${key}"><b>${f.code}</b><span>${f.title}</span></button>`).join("")}</div></div></div><div class="qh-pane" data-pool-pane="piscinas"><div class="panel"><div class="filters"><input id="poolSearch" aria-label="Buscar piscina, productor o lote" placeholder="Piscina, productor o lote"><select id="poolFilter" aria-label="Filtrar ocupación"><option value="mov">Con fruta o movimiento</option><option value="">Todas (1–100)</option><option>Ocupada</option><option>Vacía</option></select><button class="primary" data-action="daily">Revisión diaria</button><button class="secondary" data-action="summary">Resumen diario</button></div><div id="poolList"></div></div><div id="poolDetail"></div></div><div class="qh-pane" data-pool-pane="registros-b"><div class="panel"><h2>Archivos originales</h2><p>Respaldo documental: descarga sin modificaciones. El trabajo diario se realiza en los registros digitales de arriba.</p><div id="poolOriginals"></div></div></div><dialog id="poolDialog"><div class="dialog-head"><b id="poolDialogTitle"></b><button type="button" class="secondary" data-action="close">Cerrar</button></div><form id="poolForm" class="form-grid pool-form"></form></dialog><dialog id="poolPhoto"><div class="dialog-head"><b>Fotografía original</b><button type="button" class="secondary" data-action="closePhoto">Cerrar</button></div><img id="poolPhotoImage" alt="Evidencia del control" style="width:100%;height:calc(100% - 54px);object-fit:contain"></dialog>`;
  const q = (s) => host.querySelector(s),
    message = (s) => (q("#poolSync").textContent = s);
  const createPoolButton = host.querySelector('.pool-head button[data-action="new"]');
  if (createPoolButton) {
    createPoolButton.dataset.action = "focus-master";
    createPoolButton.textContent = "Maestro Piscinas 1–111";
  }
  const technicalDailyButton = host.querySelector('.filters button[data-action="daily"]');
  if (technicalDailyButton) technicalDailyButton.textContent = "Control técnico diario";
  q("#poolOverview").insertAdjacentHTML(
    "afterend",
    `<section id="poolDailyReview" class="panel pool-daily-master" aria-labelledby="poolDailyTitle">
      <div class="pool-daily-head"><div><p class="eyebrow">REVISIÓN DIARIA</p><h2 id="poolDailyTitle">Revisión diaria de piscinas</h2><p>Registre la condición real de cada piscina durante la revisión diaria. Una piscina puede tener más de una condición; este registro no reemplaza los controles técnicos.</p></div>
        <span id="poolDailyReviewStats" class="pool-daily-stats" role="status" aria-live="polite"></span>
        <button type="button" class="primary pool-dictar" data-action="dictarRevision">Dictar revisión</button></div>
      <div id="poolDailyGrid" class="pool-daily-grid"></div>
    </section>`,
  );
  fetch("./assets/piscinas-originales.json")
    .then((r) => {
      if (!r.ok) throw Error();
      return r.json();
    })
    .then((files) => {
      q("#poolOriginals").innerHTML = files
        .map(
          (f) =>
            `<p><a href="${escape(f.path)}" download="${escape(f.name)}" data-original>${escape(f.code)} · ${escape(f.name)}</a></p>`,
        )
        .join("");
    })
    .catch(
      () =>
        (q("#poolOriginals").textContent =
          "No fue posible cargar el listado de originales."),
    );
  // Descarga mediante fetch: pasa por la copia sin conexión y entrega los bytes originales sin modificar.
  q("#poolOriginals").addEventListener("click", async (e) => {
    const a = e.target.closest("a[data-original]");
    if (!a) return;
    e.preventDefault();
    try {
      const response = await fetch(a.getAttribute("href"));
      if (!response.ok) throw Error(String(response.status));
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = a.getAttribute("download");
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      alert("No fue posible descargar el archivo original. Abra la aplicación con conexión al menos una vez en este equipo.");
    }
  });
  const poolIds = () => MASTER_POOL_IDS;
  const isReviewedToday = (pool) =>
    dailyReviewProgress(events, date()).reviewedPools.has(String(pool));
  // 15-12-2026: la revisión se puede corregir. La corrección es un evento nuevo (append-only) que reemplaza a la anterior del día.
  async function saveDailyReview(pool, condiciones, observaciones = "", corrige = null) {
    const user = api.user(), day = date(), id = corrige ? `${dailyReviewId(day, pool)}-c${Date.now().toString(36)}` : dailyReviewId(day, pool);
    if (!user || user.uid !== owner) {
      message("Inicie sesión para registrar la revisión diaria.");
      render();
      return;
    }
    const cleanConditions = [...new Set((Array.isArray(condiciones) ? condiciones : [condiciones])
      .map((item) => String(item || "").trim())
      .filter((item) => DAILY_POOL_CONDITIONS.includes(item)))];
    if (!cleanConditions.length) throw Error("Seleccione al menos una condición observada de la piscina.");
    if ((!corrige && isReviewedToday(pool)) || markingReviews.has(id)) {
      render();
      return;
    }
    markingReviews.add(id);
    try {
      const now = new Date();
      const entry = {
        id,
        key: `${owner}/${id}`,
        owner,
        pool: String(pool),
        kind: "daily_review",
        load: "",
        data: {
          fecha: day,
          hora: new Intl.DateTimeFormat("es-CL", {
            timeZone: "America/Santiago",
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          }).format(now),
          responsable: user.displayName || user.email || "",
          condicion: cleanConditions.join(" · "),
          condiciones: cleanConditions,
          observaciones: String(observaciones || "").trim(),
          ...(corrige ? { reemplaza: corrige.id, corregido: true } : {}),
        },
        at: now.toISOString(),
        by: user.displayName || user.email || "",
        files: [],
        synced: false,
      };
      await store("readwrite", (s) => s.put(entry));
      if (owner !== user.uid) return;
      events = events.filter((event) => event.id !== id);
      events.push(entry);
      render();
      void sync();
    } catch (error) {
      message(error.message || "No se pudo guardar la revisión en este equipo.");
      render();
    } finally {
      markingReviews.delete(id);
    }
  }

  function openDictadoRevision() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const dialog = document.createElement("dialog");
    dialog.className = "pool-daily-dialog pool-dict-dialog";
    dialog.innerHTML = `<form method="dialog" class="pool-daily-form">
      <div class="dialog-head"><div><small>REVISIÓN DIARIA · DICTADO</small><b>Dicta piscina por piscina</b></div><button type="button" class="ghost" data-close-daily>×</button></div>
      <p class="muted">Ejemplo: «piscina 1 buena, piscina 2 fruta deshidratada sin agua, piscina 3 sin tapa». Se ordena sola por número. Revisa la lista antes de guardar.</p>
      <div class="row">${SR ? '<button type="button" class="primary" data-mic>🎤 Empezar a dictar</button>' : '<span class="muted">Este navegador no tiene micrófono para dictar: escribe o pega el texto.</span>'}</div>
      <label>Lo dictado <span class="muted">(puedes corregir el texto)</span><textarea name="texto" rows="4"></textarea></label>
      <div class="pool-dict-list" aria-live="polite"></div>
      <div class="row"><button type="submit" class="primary" disabled>Guardar</button><button type="button" class="secondary" data-close-daily>Cancelar</button></div>
    </form>`;
    document.body.appendChild(dialog);
    const ta = dialog.querySelector("textarea"), list = dialog.querySelector(".pool-dict-list"), save = dialog.querySelector('button[type="submit"]');
    let rec = null, items = [];
    const close = () => { try { rec?.stop(); } catch {} dialog.close(); dialog.remove(); };
    const pinta = () => {
      items = parseDictadoPiscinas(ta.value);
      const ya = dailyReviewProgress(events, date()).reviewedPools;
      list.innerHTML = items.length ? `<table class="pool-dict-table"><thead><tr><th>Piscina</th><th>Condición</th><th></th></tr></thead><tbody>${items.map((i) => `<tr><td><b>${escape(i.pool)}</b></td><td>${escape(i.condiciones.join(" · "))}</td><td>${ya.has(i.pool) ? '<span class="muted">corrige</span>' : ""}</td></tr>`).join("")}</tbody></table>` : '<p class="muted">Aún no se reconoce ninguna piscina con su condición.</p>';
      save.disabled = !items.length; save.textContent = items.length ? `Guardar ${items.length} piscina(s)` : "Guardar";
    };
    ta.addEventListener("input", pinta);
    dialog.querySelectorAll("[data-close-daily]").forEach((b) => b.addEventListener("click", close));
    dialog.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
    const mic = dialog.querySelector("[data-mic]");
    if (mic) mic.onclick = () => {
      if (rec) { rec.stop(); return; }
      rec = new SR(); rec.lang = "es-CL"; rec.continuous = true; rec.interimResults = true;
      const base = ta.value ? ta.value.trim() + " " : "";
      rec.onresult = (ev) => { let txt = ""; for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript + " "; ta.value = base + txt.trim(); pinta(); };
      rec.onend = () => { rec = null; mic.textContent = "🎤 Seguir dictando"; mic.classList.remove("on"); };
      rec.onerror = (ev) => { if (ev.error === "not-allowed") message("Permite el micrófono para dictar."); };
      rec.start(); mic.textContent = "⏹ Detener"; mic.classList.add("on");
    };
    dialog.querySelector("form").addEventListener("submit", async (ev) => {
      ev.preventDefault(); save.disabled = true;
      try {
        for (const i of items) {
          const prev = isReviewedToday(i.pool) ? events.filter((e) => isReviewEventForDay(e, date()) && String(e.pool) === i.pool).sort((a, b) => String(a.at || "").localeCompare(String(b.at || ""))).at(-1) : null;
          await saveDailyReview(i.pool, i.condiciones, "", prev);
        }
        message(`${items.length} piscina(s) guardada(s).`); close();
      } catch (e) { message(e.message || "No se pudo guardar."); save.disabled = false; }
    });
    dialog.showModal(); pinta();
  }

  function openDailyReview(pool) {
    const prev = isReviewedToday(pool) ? events.filter((e) => isReviewEventForDay(e, date()) && String(e.pool) === String(pool)).sort((a, b) => String(a.at || '').localeCompare(String(b.at || ''))).at(-1) : null;
    const prevCond = new Set(Array.isArray(prev?.data?.condiciones) ? prev.data.condiciones : String(prev?.data?.condicion || '').split(' · ').filter(Boolean));
    const dialog = document.createElement("dialog");
    dialog.className = "pool-daily-dialog";
    dialog.innerHTML = `<form method="dialog" class="pool-daily-form">
      <div class="dialog-head"><div><small>${prev ? "CORREGIR REVISIÓN DIARIA" : "REVISIÓN DIARIA"}</small><b>Piscina ${escape(pool)}</b></div><button type="button" class="ghost" data-close-daily>×</button></div>
      <fieldset class="pool-condition-fieldset"><legend>Condición observada</legend>
        <div class="pool-condition-options">
          ${DAILY_POOL_CONDITIONS.map((item) => `<label><input type="checkbox" name="condiciones" value="${escape(item)}" ${prevCond.has(item) ? "checked" : ""}><span>${escape(item)}</span></label>`).join("")}
        </div>
      </fieldset>
      <label>Observación <span class="muted">(opcional)</span>
        <textarea name="observaciones" rows="3" placeholder="Detalle solo cuando sea necesario">${escape(prev?.data?.observaciones || "")}</textarea>
      </label>
      <div class="row"><button type="submit" class="primary">${prev ? "Guardar corrección" : "Guardar revisión"}</button><button type="button" class="secondary" data-close-daily>Cancelar</button></div>
    </form>`;
    document.body.appendChild(dialog);
    const close = () => { dialog.close(); dialog.remove(); };
    dialog.querySelectorAll("[data-close-daily]").forEach((button) => button.addEventListener("click", close));
    dialog.addEventListener("cancel", (event) => { event.preventDefault(); close(); });
    dialog.querySelector("form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const condiciones = [...form.querySelectorAll('input[name="condiciones"]:checked')].map((input) => input.value);
      if (!condiciones.length) {
        message("Seleccione al menos una condición observada.");
        return;
      }
      form.querySelector('button[type="submit"]').disabled = true;
      try {
        await saveDailyReview(pool, condiciones, form.elements.observaciones.value, prev);
        close();
      } catch (error) {
        message(error.message || "No se pudo guardar la revisión.");
        form.querySelector('button[type="submit"]').disabled = false;
      }
    });
    dialog.showModal();
  }

  const retiredEvidenceIds = () => new Set(events.filter(e=>e.kind==="evidence_correction"&&e.data?.action==="retire").map(e=>String(e.data.fileId||"")).filter(Boolean));
  const rows = (p) =>
    events
      .filter((e) => e.pool === p)
      .sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
  const loads = (p) => rows(p).filter((e) => e.kind === "load");
  const activeLoads = (p) =>
    loads(p).filter(
      (e) => !events.some((x) => x.kind === "close" && x.load === e.id),
    );
  const latestControl = (p) =>
    rows(p)
      .filter((e) => e.kind === "control")
      .at(-1);
  const activePoolIds = () => poolIds().filter((p) => activeLoads(p).length);
  const latestStage = (p) => latestControl(p)?.data?.estadoFruta || "";
  const stageCounts = () => PROCESS_STAGES.map((stage) => [
    stage,
    activePoolIds().filter((p) => latestStage(p) === stage).length,
  ]).filter(([, count]) => count > 0);
  const genealogy = (p) => {
    const controls = rows(p).filter((e) => e.kind === "control");
    const last = controls.at(-1)?.data || {};
    const mother = String(last.piscinaMadre || "").trim();
    const children = String(last.piscinasHijas || "").split(",").map((x) => x.trim()).filter(Boolean);
    return { mother, children };
  };
  const measurementProfile = (stage) => {
    if (["Fruta fresca"].includes(stage)) return ["brixF"];
    if (["Sulfitado", "Mantención sulfitado"].includes(stage)) return ["so2", "cal", "ph", "brixS", "brixF"];
    if (["Lavado previo a blanqueado"].includes(stage)) return ["ph"];
    if (["Blanqueado / clorito"].includes(stage)) return ["clorito", "ph"];
    return [];
  };
  const measurementLabel = { so2:"SO₂ (ppm)", cal:"Cal (ppm)", ph:"pH", brixF:"°Brix fruta", brixS:"°Brix solución", clorito:"Clorito activo (ppm)" };
  const attentionFor = (p) => {
    const c = latestControl(p), out = [];
    if (!c) return [{ type:"pending", text:"Sin revisión registrada" }];
    const d=c.data||{};
    if (c.data.fecha !== date()) out.push({type:"pending",text:"Pendiente de revisión hoy"});
    const action=String(d.accionSeguimiento||"").trim();
    if(action){
      const controls=rows(p).filter(e=>e.kind==="control").slice().reverse();
      let days=0,last="";
      for(const x of controls){ if(String(x.data.accionSeguimiento||"").trim()!==action) break; const dt=x.data.fecha||x.at.slice(0,10); if(dt!==last){days++;last=dt;} }
      if(days>1) out.push({type:"followup",text:`${action} · ${days} día(s) registrado(s)`});
    }
    if(d.estadoFruta==="Blanqueado / clorito"){
      if(d.ph!==""&&d.ph!=null&&(Number(d.ph)<3||Number(d.ph)>3.5)) out.push({type:"procedure",text:"Revisar pH de blanqueado"});
      if(d.clorito!==""&&d.clorito!=null&&Number(d.clorito)<4000) out.push({type:"procedure",text:"Revisar clorito activo"});
    }
    if(["Sulfitado","Mantención sulfitado"].includes(d.estadoFruta) && (d.etapa==="Chequeo" || d.tipoControl==="revision-diaria")){
      if(d.so2!==""&&d.so2!=null&&Number(d.so2)<=3500) out.push({type:"procedure",text:"Revisar SO₂ de mantención"});
      if(d.cal!==""&&d.cal!=null&&Number(d.cal)<=3500) out.push({type:"procedure",text:"Revisar calcio de mantención"});
      if(d.ph!==""&&d.ph!=null&&(Number(d.ph)<3.2||Number(d.ph)>3.6)) out.push({type:"procedure",text:"Revisar pH de mantención"});
      if(d.brixS!==""&&d.brixS!=null&&Number(d.brixS)>10) out.push({type:"procedure",text:"Revisar °Brix de solución"});
    }
    return out;
  };
  let faBannerData = [];

  /* ── Turno: 1 Recepción de cereza → 2 Revisión diaria → 3 Controles → 4 Resumen (12-12-2026) ── */
  let tuStep = "", lastSum = null;
  function turno(reviewProgress, today) {
    const box = q("#poolTurno"); if (!box) return;
    const dia = (e) => e.data?.fecha || String(e.at || "").slice(0, 10);
    const rxHoy = events.filter((e) => isRx(e) && dia(e) === today).length;
    const ctlHoy = events.filter((e) => e.kind === "digital" && ["ppm", "pedicelo", "calidad", "revision"].includes(e.data?.formKey) && dia(e) === today).length;
    const pend = Number(reviewProgress?.pending || 0), late = (faBannerData || []).filter((x) => x.left <= 0);
    const ahora = late.length ? { t: `Primer análisis de cereza sulfitada: piscina ${late.map((x) => x.p).join(", ")} ${late.some((x) => x.left < 0) ? "atrasado" : "corresponde hoy"}.`, bad: true }
      : pend ? { t: `Faltan ${pend} piscina(s) por revisar hoy. Toca «Ir a la revisión diaria».` }
      : !rxHoy ? { t: "Si llegó fruta, registra la recepción de cereza (dictar, Excel o a mano)." }
      : { t: `Revisión diaria al día y ${rxHoy} recepción(es) hoy. Registra los controles o envía el resumen.` };
    lastSum = { pend, late: late.length, rxHoy, ctlHoy };
    const W = !!owner;
    const paso = tuStep || (late.length || pend ? "rev" : "rx");
    box.innerHTML = turnoHtml({ activo: paso, ahora, pasos: [
      { k: "rx", label: "Recepción de cereza", info: `${rxHoy} hoy`, acciones: W ? [{ id: "x", label: "＋ Nueva recepción (dictar o escribir)", primary: true, attrs: 'data-action="digital" data-form="calibre"' }, { id: "excel", label: "📎 Subir planilla Excel" }] : [] },
      { k: "rev", label: "Revisión diaria", info: pend ? `${pend} pendiente(s)` : "al día", bad: !!late.length, acciones: [{ id: "x", label: "Ir a la revisión diaria", primary: true, attrs: 'data-action="focus-master"' }, ...(W ? [{ id: "x", label: "Control técnico diario (con foto)", attrs: 'data-action="daily"' }] : [])] },
      { k: "ctl", label: "Controles", info: `${ctlHoy} hoy`, acciones: W ? [{ id: "x", label: "RG-CL-072 · Medición PPM", primary: true, attrs: 'data-action="digital" data-form="ppm"' }, { id: "x", label: "RG-CL-073 · Pedicelo", attrs: 'data-action="digital" data-form="pedicelo"' }, { id: "x", label: "RG-CL-095 · Calidad", attrs: 'data-action="digital" data-form="calidad"' }, { id: "x", label: "Revisión de piscina", attrs: 'data-action="digital" data-form="revision"' }] : [] },
      { k: "res", label: "Resumen", info: "WhatsApp", acciones: [{ id: "x", label: "🟢 Resumen diario por WhatsApp", primary: true, attrs: 'data-action="summary"' }] }
    ] });
    bindTurno(box, { onStep: (k) => { tuStep = k; turno(reviewProgress, today); }, acciones: { excel: () => host.querySelector("[data-qh-import-file]")?.click() } });
  }
  function render() {
    const ids = poolIds(),
      busy = ids.filter((p) => activeLoads(p).length),
      pending = events.filter((e) => !e.synced).length;
    const activeIds = activePoolIds();
    const today = date();
    const reviewProgress = dailyReviewProgress(events, today);
    const reviewsByPool = new Map();
    for (const event of events) {
      const pool = String(event.pool || "");
      if (!MASTER_POOL_SET.has(pool) || !isReviewEventForDay(event, today)) continue;
      const previous = reviewsByPool.get(pool);
      if (!previous || String(event.at || "") > String(previous.at || "")) reviewsByPool.set(pool, event);
    }
    q("#poolDailyReviewStats").textContent =
      `Revisadas: ${reviewProgress.reviewed} / ${reviewProgress.total} · Pendientes: ${reviewProgress.pending} · ${today}`;
    q("#poolDailyGrid").innerHTML = MASTER_POOL_IDS.map((p) => {
      const reviewEvent = reviewsByPool.get(p);
      const condition = (Array.isArray(reviewEvent?.data?.condiciones) ? reviewEvent.data.condiciones.join(" · ") : String(reviewEvent?.data?.condicion || "")).trim();
      const reviewed = Boolean(reviewEvent);
      const label = reviewed ? (condition || "Revisada") : "Pendiente";
      const conditionClass = reviewed
        ? (condition === "Buena" ? "good" : ["Vacía","Drenada"].includes(condition) ? "neutral" : "attention")
        : "pending";
      return `<button type="button" class="pool-daily-tile ${reviewed ? "reviewed" : ""} ${conditionClass}" data-daily-pool="${p}" ${!owner ? "disabled" : ""} aria-label="Piscina ${p}: ${escape(label)}${reviewed ? " · tocar para corregir" : ""}">
        <b>${p}</b>
        <span>${escape(label)}</span>
      </button>`;
    }).join("");
    const followups = activeIds.map((p) => {
      const controls = rows(p).filter((e) => e.kind === "control").slice().reverse();
      const action = controls[0]?.data.accionSeguimiento || "";
      let repeated = 0, lastDate = "";
      if (action) for (const c of controls) {
        if (c.data.accionSeguimiento !== action) break;
        const controlDate = c.data.fecha || c.at.slice(0,10);
        if (controlDate !== lastDate) { repeated++; lastDate = controlDate; }
      }
      return { p, c: controls[0], action, repeated };
    }).filter((x) => x.action && x.repeated > 1);
    // Alerta de primer análisis: 15 días desde la última recepción echada a la piscina (temporada actual).
    const fa = (() => {
      const [cy, cm] = today.split("-").map(Number), seasonY = cm >= 7 ? cy : cy - 1;
      const inS = (d) => { const m = String(d || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m && (Number(m[2]) >= 7 ? Number(m[1]) : Number(m[1]) - 1) === seasonY; };
      const repl = new Set(events.map((e) => e.data?.reemplaza).filter(Boolean));
      const dOf = (e) => String(e.data?.fecha || e.at || "").slice(0, 10);
      const out = [];
      for (const p of MASTER_POOL_IDS) {
        const ev = events.filter((e) => !repl.has(e.id) && String(e.pool) === String(p) && e.kind === "digital");
        const rx = ev.filter((e) => ["calibre", "recepcion"].includes(e.data?.formKey) && inS(dOf(e))).map(dOf).sort();
        if (!rx.length) continue;
        const last = rx[rx.length - 1];
        const analysed = ev.some((e) => ["calidad", "revision"].includes(e.data?.formKey) && dOf(e) >= last);
        if (analysed) continue;
        const due = new Date(last + "T12:00:00"); due.setDate(due.getDate() + 15);
        const dueS = due.toISOString().slice(0, 10), left = Math.round((due - new Date(today + "T12:00:00")) / 864e5);
        out.push({ p, last, dueS, left });
      }
      return out.sort((a, b) => a.left - b.left);
    })();
    const faFmt = (d) => d.split("-").reverse().join("-");
    faBannerData = fa;
    const faHtml = fa.length ? `<div class="panel pool-fa"><h3>Primer análisis de cereza sulfitada <small>15 días desde la última recepción</small></h3><div class="pool-fa-list">${fa.map(({p,last,dueS,left}) => {
      const cls = left < 0 ? "late" : left <= 2 ? "soon" : "ok";
      const txt = left < 0 ? `Atrasado ${-left} día(s)` : left === 0 ? "Corresponde hoy" : `Faltan ${left} día(s)`;
      return `<button type="button" class="pool-fa-item ${cls}" data-pool="${escape(p)}"><b>Piscina ${escape(p)}</b><span class="pool-fa-st">${txt}</span><small>Última recepción ${faFmt(last)} · análisis ${faFmt(dueS)}</small></button>`;
    }).join("")}</div></div>` : "";
    q("#poolOverview").innerHTML = `<div class="pool-kpis">${[
      [new Set([...activeIds, ...events.filter((e) => { if (!(e.kind === "digital" && e.data?.formKey === "calibre")) return false; const m = String(e.data.fecha || "").match(/^(\d{4})-(\d{2})/); const [y, mo] = date().split("-").map(Number); return !m || (Number(m[2]) >= 7 ? +m[1] : +m[1] - 1) === (mo >= 7 ? y : y - 1); }).map((e) => String(e.pool || ""))].filter(Boolean)).size, "Piscinas con fruta"],
      [fa.filter((x) => x.left <= 0).length, "Primer análisis vencido / hoy"],
      [reviewProgress.reviewed, "Revisadas hoy"],
      [reviewProgress.pending, "Pendientes hoy"],
      [followups.length, "Seguimientos repetidos"],
      [activeIds.filter((p)=>attentionFor(p).some((x)=>x.type==="procedure")).length, "Revisar por procedimiento"],
    ].map(([n, t]) => `<div><strong>${n}</strong><span>${t}</span></div>`).join("")}</div>
    ${faHtml}
    ${followups.length ? `<div class="panel"><h3>Seguimientos que se repiten</h3>${followups.map(({p,c,action,repeated}) => `<p><button class="secondary" data-pool="${escape(p)}">Piscina ${escape(p)}</button> · ${escape(action)} · ${repeated} día(s) registrado(s)${c?.data.estadoFruta ? ` · ${escape(c.data.estadoFruta)}` : ""}</p>`).join("")}</div>` : ""}
    ${stageCounts().length ? `<div class="panel"><h3>Activas por etapa</h3><div class="pool-kpis">${stageCounts().map(([stage,count]) => `<div><strong>${count}</strong><span>${escape(stage)}</span></div>`).join("")}</div></div>` : ""}
    ${activeIds.some((p)=>attentionFor(p).length) ? `<div class="panel"><h3>Atención y seguimiento</h3>${activeIds.flatMap((p)=>attentionFor(p).map((a)=>`<p><button class="secondary" data-pool="${escape(p)}">Piscina ${escape(p)}</button> · ${escape(a.text)}</p>`)).join("")}</div>` : ""}`;
    const seasonNow = (() => { const [y, m] = date().split("-").map(Number); return m >= 7 ? y : y - 1; })(), sameSeason = (d) => { const m = String(d || "").match(/^(\d{4})-(\d{2})/); return m ? (Number(m[2]) >= 7 ? Number(m[1]) : Number(m[1]) - 1) === seasonNow : true; };
    const replaced = new Set(events.map((e) => e.data?.reemplaza).filter(Boolean));
    const rxOf = (p) => events.filter((e) => !replaced.has(e.id) && e.pool === p && e.kind === "digital" && e.data?.formKey === "calibre" && sameSeason(e.data.fecha || String(e.at || "").slice(0, 10)));
    const matches = ids.filter((p) => {
      const occupied = activeLoads(p).length || rxOf(p).length ? "Ocupada" : "Vacía";
      return (
        (state === "mov" ? rows(p).length > 0 : !state || occupied === state) &&
        JSON.stringify(rows(p)).toLowerCase().includes(filter.toLowerCase())
      );
    });
    q("#poolList").innerHTML = matches.length
      ? `<div class="pool-table rh-wrap"><table class="rh-table"><thead><tr><th>Piscina</th><th>Ocupación</th><th>Productor / lote</th><th class="num">Kilos de ingreso</th><th>Último control</th><th>Etapa actual</th><th>Días en etapa</th><th>Acción</th><th>Atención</th><th>Evidencia</th></tr></thead><tbody>${matches
          .map((p) => {
            const current = activeLoads(p),
              c = latestControl(p);
            return `<tr><td><button class="secondary" data-pool="${escape(p)}">${escape(p)}</button></td><td>${current.length ? '<span class="retail-badge ok">Ocupada</span>' : rxOf(p).length ? `<span class="retail-badge ok">Con fruta</span><small>${rxOf(p).length} recepción(es)</small>` : '<span class="retail-badge neutral">Vacía</span>'}${current.length > 1 ? " · Revisar cargas simultáneas" : ""}</td><td>${current.map((x) => escape(x.data.productor) + " / " + escape(x.data.lote)).join("<br>") || (() => { const g = new Map(); for (const x of rxOf(p)) { const k = x.data.productor || "—"; g.set(k, [...(g.get(k) || []), x.data.lote || "—"]); } return [...g].map(([pr, ls]) => `<b>${escape(pr)}</b><small>Lote ${ls.map(escape).join(" · ")}</small>`).join(""); })() || "—"}</td><td class="num">${current.length ? current.map((x) => escape(x.data.kilos)).join(" + ") : (() => { const k = rxOf(p).reduce((a, x) => a + (Number(x.data.kilos) || 0), 0); return k ? Math.round(k).toLocaleString("es-CL") + " kg" : "—"; })()}</td><td>${c ? escape(c.data.fecha) : "Sin registro"}</td><td>${val(c?.data.estadoFruta)}</td><td>${c?.data.fechaEtapa ? daysBetween(c.data.fechaEtapa) : "—"}</td><td>${val(c?.data.accionSeguimiento)}</td><td>${attentionFor(p).map((a)=>escape(a.text)).join("<br>") || "—"}</td><td><button class="pool-photo-quick" data-photo-pool="${escape(p)}">Agregar / tomar foto</button></td></tr>`;
          })
          .join("")}</tbody></table></div>`
      : (state === "mov" ? "<p class=\"muted\">Ninguna piscina tiene fruta o movimiento registrado. Elija «Todas (1–111)» para ver el maestro completo.</p>" : "<p>No hay piscinas que coincidan con el filtro.</p>");
    renderReceptions();
    { const rxN = receptionEvents().length, act = ids.filter((p) => activeLoads(p).length || rxOf(p).length).length;
      const a = q("#poolTabRx"), b = q("#poolTabActive"); if (a) a.textContent = rxN ? String(rxN) : ""; if (b) b.textContent = act ? String(act) : ""; }
    if (selected) detail(selected);
    else q("#poolDetail").innerHTML = "";
    api.changed?.();
    if (!syncing)
      message(
        `${pending ? pending + " registro(s) pendientes de nube" : "Registros locales al día"} · ${events.reduce((n,e)=>n+(e.files||[]).filter((f)=>f.blob&&!(f.driveFileId||f.storageRef)).length,0)} evidencia(s) pendiente(s) de respaldo.`,
      );
    turno(reviewProgress, today);
  }

  // 16-11-2026 · Recepción vs revisión de piscinas (planilla de Calidad «RECEPCIÓN VS REVISIÓN PISCINAS») dentro de la app.
  const RX_SIZES=[["14/16","c1416"],["16/18","c1618"],["18/20","c1820"],["20/22","c2022"],["22/24","c2224"],["24/26","c2426"],["26/28","c2628"],["28/30","c2830"],["30/32","c3032"],["32/34","c3234"],["Sobre 34","c34"]];
  const RX_PED=[["Con pedicelo","pedicelo"],["Sin pedicelo","sinPedicelo"],["Pedicelo corto","pediceloCorto"],["Pedicelo deshidratado","pediceloDeshidratado"]];
  const RX_DEF=[["Dobles","dobles"],["Pudrición","pudricion"],["Daño de insecto","danoInsecto"],["Pitting","pitting"],["Machucón","machucon"],["Cicatriz","cicatriz"],["Russet","russet"],["Golpe de sol","golpeSol"],["Deformes","deformes"],["Falta de color","faltaColor"],["Picada de pájaro","picadaPajaro"],["Sobremadura","sobremadura"],["Herida abierta / blanda","heridaAbierta"],["Deshidratadas","deshidratadas"],["Hijuelos","hijuelos"],["Hongos","hongos"],["Media luna","mediaLuna"],["Textura suave","texturaSuave"]];
  const RX_COLOR=[["Rojo","colorRojo"],["Rojo caoba","colorRojoCaoba"]];
  const RV_SIZES=[["Inmaduro","rInmo"],["16/18","r1618"],["18/20","r1820"],["20/22","r2022"],["22/24","r2224"],["24/26","r2426"],["26/28","r2628"],["28/30","r2830"],["30/32","r3032"],["32/34","r3234"],["34/36","r3436"]];
  const RV_PED=[["Con pedicelo","rPedicelo"],["Sin pedicelo","rSinPedicelo"],["Pedicelo corto","rPediceloCorto"],["Pedicelo deshidratado","rPediceloDeshidratado"],["Pedicelo suelto","rPediceloSuelto"]];
  const RV_COLOR=[["Canela 1","canela1"],["Canela 2","canela2"],["Canela 3","canela3"],["Canela 4","canela4"],["Amarillo 1","amarillo1"],["Amarillo 2","amarillo2"],["Fuera de color","fueraColor"]];
  const RV_DEF=[["Cicatriz","rCicatriz"],["Mancha leve","manchaLeve"],["Mancha grave","manchaGrave"],["Russet","rRusset"],["Golpe de sol","rGolpeSol"],["Dobles","rDobles"],["Deformes","rDeformes"],["Textura suave","texturaSuave"],["Partida","rPartida"],["Herida abierta","rHeridaAbierta"],["Deshidratadas","rDeshidratadas"],["Hijuelo","rHijuelo"],["Hongo","rHongo"],["Pudrición","rPudricion"],["Trozo","rTrozo"],["Media luna","rMediaLuna"],["Machucón","rMachucon"],["Fruta con químico","frutaQuimico"],["Pitting","rPitting"],["Picadura de pájaro","rPicadaPajaro"],["Sobremadura","rSobremadura"],["Mancha roja","manchaRoja"],["Daño de insecto","rDanoInsecto"],["Burbuja","burbuja"]];
  const CMP=[["°Brix","brix","rBrix","brix"],...[["16/18","c1618","r1618"],["18/20","c1820","r1820"],["20/22","c2022","r2022"],["22/24","c2224","r2224"],["24/26","c2426","r2426"],["26/28","c2628","r2628"],["28/30","c2830","r2830"],["30/32","c3032","r3032"],["32/34","c3234","r3234"]].map((x)=>[...x,"cal"]),["Con pedicelo","pedicelo","rPedicelo","ped"],["Sin pedicelo","sinPedicelo","rSinPedicelo","ped"],["Pedicelo corto","pediceloCorto","rPediceloCorto","ped"],["Pedicelo deshidratado","pediceloDeshidratado","rPediceloDeshidratado","ped"],...[["Dobles","dobles","rDobles"],["Pudrición","pudricion","rPudricion"],["Daño de insecto","danoInsecto","rDanoInsecto"],["Pitting","pitting","rPitting"],["Machucón","machucon","rMachucon"],["Cicatriz","cicatriz","rCicatriz"],["Russet","russet","rRusset"],["Golpe de sol","golpeSol","rGolpeSol"],["Deformes","deformes","rDeformes"],["Picada de pájaro","picadaPajaro","rPicadaPajaro"],["Sobremadura","sobremadura","rSobremadura"],["Herida abierta","heridaAbierta","rHeridaAbierta"],["Deshidratadas","deshidratadas","rDeshidratadas"],["Hijuelos","hijuelos","rHijuelo"],["Hongos","hongos","rHongo"],["Media luna","mediaLuna","rMediaLuna"]].map((x)=>[...x,"def"])];
  const rxNum=(v)=>{const n=Number(String(v??"").replace(",","."));return v===""||v==null||!Number.isFinite(n)?null:n};
  const rxDate=(d)=>{const m=String(d||"").match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${m[3]}-${m[2]}-${m[1]}`:(d||"—")};
  const rxFmt=(n,dec=1)=>n===null||n===undefined?"—":(Math.round(n*10**dec)/10**dec).toLocaleString("es-CL");
  const rxKg=(n)=>n===null?"—":Math.round(n).toLocaleString("es-CL");
  const isRx=(e)=>e.kind==="digital"&&e.data?.formKey==="calibre";
  const isRv=(e)=>e.kind==="digital"&&e.data?.formKey==="revision";
  const byDate=(a,b)=>String(a.data.fecha||a.at).localeCompare(String(b.data.fecha||b.at))||String(a.at).localeCompare(String(b.at));
  // 17-11-2026 · Temporada de cereza: de julio a junio. Ej.: nov-2026 → 2026-2027; mar-2026 → 2025-2026.
  const seasonOf=(d)=>{const m=String(d||"").match(/^(\d{4})-(\d{2})/);if(!m)return "";const y=Number(m[1]),mo=Number(m[2]);return mo>=7?`${y}-${y+1}`:`${y-1}-${y}`};
  const currentSeason=()=>seasonOf(date());
  let qhSeason="";
  let editPrefill=null;
  const evDate=(e)=>e.data?.fecha||String(e.at||"").slice(0,10);
  const inSeason=(e)=>!qhSeason||qhSeason==="todas"||seasonOf(evDate(e))===qhSeason;
  const seasonsAvailable=()=>[...new Set([currentSeason(),...events.filter((e)=>isRx(e)||isRv(e)).map((e)=>seasonOf(evDate(e))).filter(Boolean)])].sort().reverse();
  // 17-11-2026 · Corrección: los eventos son de solo agregar; una corrección es un evento nuevo con data.reemplaza = id anterior.
  const replacedIds=()=>new Set(events.map((e)=>e.data?.reemplaza).filter(Boolean));
  const current=(list)=>{const r=replacedIds();return list.filter((e)=>!r.has(e.id))};
  // Llave estable de recepción (no cambia entre importaciones): fecha+productor+lote+guía+kilos.
  const rxKey=(d)=>[String(d.fecha||""),String(d.productor||"").toUpperCase().trim(),String(d.lote||"").trim(),String(d.guia||"").trim(),String(d.kilos||"").trim()].join("|");
  // Quitar recepciones duplicadas (solo admin): deja la más antigua y anula el resto (append-only, auditable).
  async function limpiarDuplicadasRx(){
    const u=api.user();if(!u||u.uid!==owner){alert("Inicie sesión como administrador para limpiar duplicadas.");return;}
    const rx=current(events.filter(isRx)),groups=new Map();
    for(const e of rx){const k=rxKey(e.data);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(e);}
    const extras=[];
    for(const [,arr] of groups){if(arr.length<2)continue;arr.sort((a,b)=>String(a.createdAtServer||a.at||"").localeCompare(String(b.createdAtServer||b.at||"")));extras.push(...arr.slice(1));}
    if(!extras.length){alert("No se encontraron recepciones duplicadas. Todo cuadrado.");return;}
    const kg=extras.reduce((a,e)=>a+(rxNum(e.data.kilos)||0),0);
    if(!confirm(`Se encontraron ${extras.length} recepción(es) duplicada(s) = ${rxKg(kg)} kg.\n\nSe deja una de cada una y se anulan las repetidas (quedan en el historial como anuladas, no se borran). ¿Continuar?`))return;
    for(const e of extras)await save("anulacion",e.pool,{reemplaza:e.id,motivo:"Duplicado (limpieza automática)"});
    renderReceptions();
    alert(`Listo: ${extras.length} duplicada(s) anulada(s) = ${rxKg(kg)} kg. El total quedó cuadrado.`);
  }
  const receptionEvents=()=>current(events.filter(isRx)).filter(inSeason).sort(byDate);
  const revisionEvents=()=>current(events.filter(isRv)).filter(inSeason).sort(byDate);
  function renderSeasonSelect(){const sel=q("#poolSeason");if(!sel)return;if(!qhSeason)qhSeason="todas";const lab=sel.closest(".qh-season");if(lab){lab.hidden=false;lab.style.display=""}const opts=seasonsAvailable();sel.innerHTML=opts.map((x)=>`<option value="${x}" ${x===qhSeason?"selected":""}>Temporada ${x}${x===currentSeason()?" (actual)":""}</option>`).join("")+`<option value="todas" ${qhSeason==="todas"?"selected":""}>Todas las temporadas</option>`;sel.onchange=()=>{qhSeason=sel.value;renderReceptions()}}
  const sumOf=(d,list)=>{const v=list.map(([,k])=>rxNum(d[k])).filter((x)=>x!==null);return v.length?v.reduce((a,b)=>a+b,0):null};
  function rxSummary(d){
    const sizes=RX_SIZES.map(([l,k])=>[l,rxNum(d[k])]).filter(([,v])=>v!==null&&v>0);
    const top=sizes.slice().sort((a,b)=>b[1]-a[1])[0];
    const defs=RX_DEF.map(([l,k])=>[l,rxNum(d[k])]).filter(([,v])=>v!==null&&v>0);
    const totalDef=defs.reduce((a,[,v])=>a+v,0);
    const camion=(String(d.observaciones||"").match(/Cami[oó]n\s*\d+/i)||[""])[0];
    return {sizes,top,defs,totalDef,camion};
  }
  // Promedio ponderado por kilos (si falta kilos en alguna recepción, se usa promedio simple y se indica).
  const ZERO_FILL=new Set([...RX_SIZES,...RX_PED,...RX_DEF,...RV_SIZES,...RV_PED,...RV_COLOR,...RV_DEF].map(([,k])=>k));
  function weighted(list,key){
    // Como en la planilla: en calibre, pedicelo, color y defectos una celda vacía vale 0 si la fila tiene datos de ese análisis.
    const rowsK=list.map((e)=>[rxNum(e.data[key])??(ZERO_FILL.has(key)&&list.some(()=>true)?0:null),rxNum(e.data.kilos)]).filter(([v])=>v!==null);
    if(ZERO_FILL.has(key)&&!hasData(list,key))return null;
    if(!rowsK.length)return null;
    if(rowsK.every(([,k])=>k&&k>0)){const t=rowsK.reduce((a,[,k])=>a+k,0);return rowsK.reduce((a,[v,k])=>a+v*k,0)/t}
    return rowsK.reduce((a,[v])=>a+v,0)/rowsK.length;
  }
  const hasData=(list,key)=>list.some((e)=>rxNum(e.data[key])!==null);
  let qhUnit="pct";
  function sheetTable(list,{groups,num,kind}){
    // groups: [[title,[[label,key]...]],...] — sólo columnas con datos para que la tabla sea legible.
    const g=groups.map(([t,cols])=>[t,cols.filter(([,k])=>hasData(list,k))]).filter(([,c])=>c.length);
    const kg=qhUnit==="kg";
    const cell=(e,k)=>{const v=rxNum(e.data[k]);if(v===null)return "—";if(!kg)return rxFmt(v);const kil=rxNum(e.data.kilos);return kil?rxKg(v*kil/100):"—"};
    const totalKilos=list.reduce((a,e)=>a+(rxNum(e.data.kilos)||0),0);
    const tot=(k)=>{const w=weighted(list,k);if(w===null)return "—";return kg?(totalKilos?rxKg(w*totalKilos/100):"—"):rxFmt(w)};
    const fixed=kind==="rx"?[["N°"],["Fecha"],["Productor"],["Kilos",1],["Lote"],["Guía"],["Piscina"],["°Brix",1]]:[["N°"],["Fecha"],["Piscina"],["Kilos",1]];
    const fixedRow=(e,i)=>kind==="rx"?[i+1,escape(rxDate(e.data.fecha||e.at)),`<b>${escape(e.data.productor||"—")}</b>${rxSummary(e.data).camion?`<small>${escape(rxSummary(e.data).camion)}</small>`:""}`,rxKg(rxNum(e.data.kilos)),escape(e.data.lote||"—"),escape(e.data.guia||"—"),`<b>${e.pool?escape(e.pool):"Sin piscina"}</b>`,rxFmt(rxNum(e.data.brix))]:[i+1,escape(rxDate(e.data.fecha||e.at)),`<b>${escape(e.pool||"—")}</b>`,rxKg(rxNum(e.data.kilos))];
    const totalRow=kind==="rx"?["",`<b>Total</b>`,`<small>${list.length} recepción(es)</small>`,`<b>${rxKg(totalKilos||null)}</b>`,"","","",`<b>${rxFmt(weighted(list,"brix"))}</b>`]:["","<b>Total</b>","",`<b>${rxKg(totalKilos||null)}</b>`];
    const view=kind==="rx"?"data-rx-view":"data-rv-view";
    return `<div class="qs-wrap"><table class="qs-table"><thead><tr><th colspan="${fixed.length}" class="qs-group">Datos</th>${g.map(([t,c])=>`<th colspan="${c.length+(t.startsWith("Defectos")?1:0)}" class="qs-group">${escape(t)} ${kg?"(kg)":"(%)"}</th>`).join("")}<th class="qs-group"></th></tr><tr>${fixed.map(([l,n],i)=>`<th class="${n?"num":""} ${i<3?"qs-sticky qs-s"+i:""}">${escape(l)}</th>`).join("")}${g.map(([t,c])=>c.map(([l])=>`<th class="num">${escape(l)}</th>`).join("")+(t.startsWith("Defectos")?'<th class="num qs-strong">Total</th>':"")).join("")}<th></th></tr></thead><tbody>${list.map((e,i)=>`<tr>${fixedRow(e,i).map((v,j)=>`<td class="${j===3||(kind==="rx"&&j===7)?"num":""} ${j<3?"qs-sticky qs-s"+j:""}">${v}</td>`).join("")}${g.map(([t,c])=>c.map(([,k])=>`<td class="num">${cell(e,k)}</td>`).join("")+(t.startsWith("Defectos")?`<td class="num qs-strong">${(()=>{const sdef=sumOf(e.data,c);if(sdef===null)return "—";if(!kg)return rxFmt(sdef);const kil=rxNum(e.data.kilos);return kil?rxKg(sdef*kil/100):"—"})()}</td>`:"")).join("")}<td class="qs-act"><button type="button" class="primary" ${view}="${escape(e.id)}">Ver</button>${e.data.reemplaza?'<small>Corregida</small>':""}</td></tr>`).join("")}</tbody><tfoot><tr>${totalRow.map((v,j)=>`<td class="${j===3||(kind==="rx"&&j===7)?"num":""} ${j<3?"qs-sticky qs-s"+j:""}">${v}</td>`).join("")}${g.map(([t,c])=>c.map(([,k])=>`<td class="num">${tot(k)}</td>`).join("")+(t.startsWith("Defectos")?`<td class="num qs-strong">${(()=>{const w=c.map(([,k])=>weighted(list,k)).filter((x)=>x!==null);if(!w.length)return "—";const v=w.reduce((a,b)=>a+b,0);return kg?(totalKilos?rxKg(v*totalKilos/100):"—"):rxFmt(v)})()}</td>`:"")).join("")}<td></td></tr></tfoot></table></div>`;
  }
  function unitToggle(){return `<div class="qs-unit" role="group" aria-label="Unidad"><button type="button" data-qh-unit="pct" class="${qhUnit==="pct"?"active":""}">%</button><button type="button" data-qh-unit="kg" class="${qhUnit==="kg"?"active":""}">Kilos</button></div>`}
  function renderReceptions(){
    try{renderSeasonSelect()}catch(e){console.error(e)}
    try{renderQualityDashboard()}catch(e){console.error("Panel calidad",e)}
    const rx=receptionEvents(),rv=revisionEvents();
    const hostR=q("#poolReceptions"),hostA=q("#poolAnalysis"),hostC=q("#poolCompare");
    const kilos=rx.reduce((a,e)=>a+(rxNum(e.data.kilos)||0),0),missingK=rx.filter((e)=>rxNum(e.data.kilos)===null).length;
    if(hostR)hostR.innerHTML=`<div class="panel qs-panel"><div class="qs-head"><div><p class="eyebrow">CALIDAD · RECEPCIONES</p><h2>Recepciones de cerezas</h2><p>Una fila por recepción, como la hoja «RECEPCIONES» de la planilla. El total pondera por kilos.</p></div><div class="qs-tools">${unitToggle()}<button type="button" class="secondary" data-action="digital" data-form="calibre">+ Nueva recepción</button><button type="button" class="secondary" data-qh-import>Cargar Excel</button><input type="file" accept=".xlsx,.xls" data-qh-import-file hidden aria-label="Planilla de recepciones"><button type="button" class="primary" data-qh-export>Descargar Excel</button>${api.user()?.uid===owner?'<button type="button" class="secondary" data-qh-dedup>Quitar duplicadas</button>':""}</div></div><p class="qs-note" data-qh-import-status hidden></p><div hidden><div></div></div>
      <div class="qs-kpis"><div><b>${rx.length}</b><small>Recepciones</small></div><div><b>${kilos?rxKg(kilos):"—"}</b><small>Kilos recibidos</small></div><div><b>${rxFmt(weighted(rx,"brix"))}</b><small>°Brix promedio</small></div><div><b>${(()=>{const w=weighted(rx,"pedicelo");return w===null?"—":rxFmt(w)+" %"})()}</b><small>Con pedicelo</small></div><div><b>${(()=>{const w=RX_DEF.map(([,k])=>weighted(rx,k)).filter((x)=>x!==null);return w.length?rxFmt(w.reduce((a,b)=>a+b,0))+" %":"—"})()}</b><small>Defectos (total)</small></div><div><b>${new Set(rx.map((e)=>e.pool).filter(Boolean)).size}</b><small>Piscinas con fruta</small></div></div>
      ${missingK?`<p class="qs-note">${missingK} recepción(es) sin kilos: el total usa promedio simple hasta completar los kilos.</p>`:""}
      ${rx.length?sheetTable(rx,{kind:"rx",groups:[["Calibre",RX_SIZES],["Pedicelo",RX_PED],["Defectos",RX_DEF]]}):'<p class="muted">Aún no hay recepciones registradas.</p>'}</div>`;
    if(hostR){const late=faBannerData.filter((x)=>x.left<=2);if(late.length)hostR.insertAdjacentHTML('afterbegin',`<div class="pool-fa-banner"><b>⏱ Primer análisis de cereza sulfitada</b>${late.map(({p,left,dueS})=>`<button type="button" class="pool-fa-item ${left<0?'late':'soon'}" data-pool="${escape(p)}"><b>Piscina ${escape(p)}</b><span class="pool-fa-st">${left<0?`Atrasado ${-left} día(s)`:left===0?'Corresponde hoy':`Faltan ${left} día(s)`}</span><small>Fecha ${dueS.split('-').reverse().join('-')}</small></button>`).join('')}</div>`)}
    if(hostA)hostA.innerHTML=`<div class="panel qs-panel"><div class="qs-head"><div><p class="eyebrow">CALIDAD · REVISIÓN</p><h2>Análisis por piscina</h2><p>Una fila por revisión de piscina, como la hoja «ANÁLISIS X PISCINA»: calibre, pedicelo, color y defectos.</p></div><div class="qs-tools">${unitToggle()}<button type="button" class="primary" data-action="digital" data-form="revision">+ Nueva revisión</button></div></div>
      ${rv.length?sheetTable(rv,{kind:"rv",groups:[["Calibre",RV_SIZES],["Pedicelo",RV_PED],["Color",RV_COLOR],["Defectos",RV_DEF]]}):'<div class="qs-empty"><b>Aún no hay revisiones de piscina.</b><span>Cuando se revise una piscina, regístrela con «+ Nueva revisión». Aquí quedará la tabla y en «Recepción vs revisión» se comparará con lo recibido.</span></div>'}</div>`;
    if(hostC){
      const pools=[...new Set([...rx,...rv].map((e)=>e.pool).filter(Boolean))].sort((a,b)=>Number(a)-Number(b));
      hostC.innerHTML=`<div class="panel qs-panel"><div class="qs-head"><div><p class="eyebrow">CALIDAD · RECEPCIÓN VS REVISIÓN</p><h2>Recepción vs revisión por piscina</h2><p>Lo recibido (promedio ponderado por kilos de las recepciones de la piscina) comparado con la última revisión. Se marcan diferencias de 5 puntos o más.</p></div></div>
      ${pools.length?pools.map((p)=>{const r=rx.filter((e)=>e.pool===p),v=rv.filter((e)=>e.pool===p),last=v[v.length-1];const kin=r.reduce((a,e)=>a+(rxNum(e.data.kilos)||0),0);
        const rowsC=CMP.map(([l,a,b,grp])=>{const z=grp!=="brix";let x=weighted(r,a),y=last?rxNum(last.data[b]):null;if(z&&x===null&&y!==null&&r.length)x=0;if(z&&y===null&&x!==null&&last)y=0;if(x===null&&y===null)return "";const d=x!==null&&y!==null?y-x:null;const flag=d!==null&&grp!=="brix"&&Math.abs(d)>=5;return `<tr class="${flag?"qs-flag":""}"><td>${escape(l)}</td><td class="num">${rxFmt(x)}${x!==null&&grp!=="brix"?" %":""}</td><td class="num">${rxFmt(y)}${y!==null&&grp!=="brix"?" %":""}</td><td class="num"><b>${d===null?"—":(d>0?"+":"")+rxFmt(d)}</b></td></tr>`}).join("");
        return `<article class="qs-cmp"><header><h3>Piscina ${escape(p)}</h3><span>${r.length} recepción(es) · ${kin?rxKg(kin)+" kg recibidos":"kilos por completar"}</span><span>${last?"Revisión "+escape(rxDate(last.data.fecha||last.at))+(rxNum(last.data.kilos)?" · "+rxKg(rxNum(last.data.kilos))+" kg":""):'<em>Sin revisión registrada</em>'}</span><button type="button" class="ghost" data-pool="${escape(p)}">Ver piscina</button></header><div class="qs-wrap"><table class="qs-table qs-cmp-table"><thead><tr><th>Indicador</th><th class="num">Recepción</th><th class="num">Revisión</th><th class="num">Diferencia</th></tr></thead><tbody>${rowsC}</tbody></table></div></article>`}).join(""):'<p class="muted">Sin recepciones ni revisiones registradas.</p>'}</div>`;
    }
    const a=q("#poolTabRv");if(a)a.textContent=rv.length?String(rv.length):"";
    host.querySelectorAll("[data-rx-view]").forEach((b)=>b.onclick=()=>openReception(b.dataset.rxView));
    host.querySelectorAll("[data-rv-view]").forEach((b)=>b.onclick=()=>openReception(b.dataset.rvView));
    host.querySelectorAll("[data-qh-unit]").forEach((b)=>b.onclick=()=>{qhUnit=b.dataset.qhUnit;renderReceptions()});
    host.querySelectorAll("[data-qh-export]").forEach((b)=>b.onclick=()=>exportQualitySheet());host.querySelectorAll("[data-qh-dedup]").forEach((b)=>b.onclick=()=>limpiarDuplicadasRx());host.querySelectorAll("[data-qh-import]").forEach((b)=>b.onclick=()=>host.querySelector("[data-qh-import-file]")?.click());host.querySelectorAll("[data-qh-import-file]").forEach((i)=>i.onchange=async()=>{const f=i.files?.[0];i.value="";if(f)await importQualitySheet(f)});
  }

  // 17-11-2026 · Cargar recepciones desde la planilla de Calidad (hoja RECEPCIONES, mismo formato que «Descargar Excel»).

  // 02-12-2026 · Panel de calidad de recepciones (rediseño): solo temporada actual, sin color (no se registra en la planilla).
  let dashPeriod="temporada",dashProd="";
  function renderQualityDashboard(){
    const hostD=q("#poolDashboard");if(!hostD)return;
    const season=currentSeason();
    const all=current(events.filter(isRx)).filter((e)=>seasonOf(evDate(e))===season).sort(byDate);
    if(!all.length){hostD.innerHTML="";return}
    const today=date(),from=dashPeriod==="hoy"?today:dashPeriod==="7d"?new Date(Date.now()-6*864e5).toISOString().slice(0,10):"";
    const up=(e)=>String(e.data.productor||"").trim().toUpperCase();
    const prods=[...new Set(all.map(up).filter(Boolean))].sort();
    if(dashProd&&!prods.includes(dashProd))dashProd="";
    const list=all.filter((e)=>(!from||String(e.data.fecha||"")>=from)&&(!dashProd||up(e)===dashProd));
    const w=(k)=>weighted(list,k),pc=(v)=>v===null||v===undefined?"—":rxFmt(v)+"<small>%</small>";
    const kg=(e)=>rxNum(e.data.kilos)||0,f1=(v)=>v===null||v===undefined?"—":v.toLocaleString("es-CL",{minimumFractionDigits:1,maximumFractionDigits:1});
    const kilos=list.reduce((a,e)=>a+kg(e),0);
    const sizes=RX_SIZES.map(([l,k])=>[l,w(k)||0]);
    const top=sizes.filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1])[0];
    const ped=RX_PED.map(([l,k])=>[l,w(k)]).filter(([,v])=>v!==null&&v>0);
    const defs=RX_DEF.map(([l,k])=>[l,w(k)]).filter(([,v])=>v!==null&&v>0).sort((a,b)=>b[1]-a[1]),totalDef=defs.reduce((a,[,v])=>a+v,0);
    const camiones=list.filter((e)=>kg(e)>0).length;
    const days=[...new Set(list.map((e)=>e.data.fecha).filter(Boolean))].sort();
    const perDay=days.map((d)=>[d,list.filter((e)=>e.data.fecha===d).reduce((a,e)=>a+kg(e),0)]);
    const last=days[days.length-1];
    const periodLbl=dashPeriod==="hoy"?"Hoy":dashPeriod==="7d"?"Últimos 7 días":"Temporada "+season;
    const empty='<p class="qx-empty">Sin datos en el período</p>';
    const cols=(rows,unit="%")=>{const mx=Math.max(1,...rows.map(([,v])=>v));const tp=rows.reduce((m,r,i)=>r[1]>rows[m][1]?i:m,0);return `<div class="qx-cols" style="--n:${rows.length}">${rows.map(([l,v],i)=>`<div class="qx-col${i===tp&&v>0?" top":""}" title="${escape(l)}: ${rxFmt(v)} ${unit}"><em>${v>0?rxFmt(v):""}</em><i style="height:${(v/mx*100).toFixed(1)}%"></i><span>${escape(l)}</span></div>`).join("")}</div>`};
    const hbars=(rows)=>{const mx=Math.max(1,...rows.map(([,v])=>v));return rows.length?`<div class="qx-hbars">${rows.map(([l,v],i)=>`<div class="qx-hbar${i===0?" top":""}"><span>${escape(l)}</span><i><b style="width:${(v/mx*100).toFixed(1)}%"></b></i><em>${rxFmt(v)} %</em></div>`).join("")}</div>`:empty};
    const PEDC=["#c8202e","#17191b","#8a8f96","#d6d8dc"];
    const pedT=ped.reduce((a,[,v])=>a+v,0)||1;
    const pedHtml=ped.length?`<div class="qx-ring" style="background:conic-gradient(${(()=>{let acc=0;return ped.map(([,v],i)=>{const s=acc;acc+=v/pedT*100;return `${PEDC[i%4]} ${s.toFixed(2)}% ${acc.toFixed(2)}%`}).join(",")})()})"><div><b>${rxFmt(w("pedicelo"))}<small>%</small></b><span>con pedicelo</span></div></div><ul class="qx-legend">${ped.map(([l,v],i)=>`<li><i style="background:${PEDC[i%4]}"></i>${escape(l)}<b>${rxFmt(v)} %</b></li>`).join("")}</ul>`:empty;
    const byProd=prods.filter((p)=>!dashProd||p===dashProd).map((pr)=>{const L=list.filter((e)=>up(e)===pr);if(!L.length)return null;const wk=(k)=>weighted(L,k),sz=RX_SIZES.map(([l,k])=>[l,wk(k)]).filter(([,v])=>v).sort((a,b)=>b[1]-a[1])[0],df=RX_DEF.map(([,k])=>wk(k)).filter((v)=>v!==null).reduce((a,b)=>a+b,0);return {pr,n:L.length,kg:L.reduce((a,e)=>a+kg(e),0),brix:wk("brix"),ped:wk("pedicelo"),sz,df}}).filter(Boolean).sort((a,b)=>b.kg-a.kg||b.n-a.n);
    const mxKg=Math.max(1,...byProd.map((r)=>r.kg));
    const mxDay=Math.max(1,...perDay.map(([,v])=>v));
    hostD.innerHTML=`<div class="qx">
    <div class="qx-hero" role="banner">
      <div class="qx-title"><p>PANEL DE CALIDAD · RECEPCIÓN DE CEREZAS</p><h2>Indicadores de recepción</h2><span>${escape(periodLbl)}${dashProd?" · "+escape(dashProd):""}${last?" · último análisis "+escape(rxDate(last)):""}</span></div>
      <div class="qx-tools"><div class="qx-seg" role="group" aria-label="Período">${[["temporada","Temporada"],["7d","7 días"],["hoy","Hoy"]].map(([v,l])=>`<button type="button" data-qd-period="${v}" class="${dashPeriod===v?"on":""}" aria-pressed="${dashPeriod===v}">${l}</button>`).join("")}</div><select data-qd-prod aria-label="Productor"><option value="">Todos los productores</option>${prods.map((p)=>`<option ${p===dashProd?"selected":""}>${escape(p)}</option>`).join("")}</select></div>
      <div class="qx-kpis">
        <div class="qx-main"><small>Kilos recibidos</small><b>${kilos?rxKg(kilos):"—"}</b><span>${list.length} análisis · ${camiones} con kilos</span></div>
        <div><small>°Brix promedio</small><b>${f1(w("brix"))}</b></div>
        <div><small>Con pedicelo</small><b>${pc(w("pedicelo"))}</b></div>
        <div><small>Calibre principal</small><b>${top?escape(top[0]):"—"}</b><span>${top?rxFmt(top[1])+" % de la fruta":""}</span></div>
        <div class="qx-alert"><small>Defectos (total)</small><b>${defs.length?pc(totalDef):"—"}</b><span>${defs[0]?"Principal: "+escape(defs[0][0]):""}</span></div>
      </div>
    </div>
    ${list.length?`<div class="qx-grid">
      <section class="qx-card qx-span2"><h3>Curva de calibre <small>% ponderado por kilos</small></h3>${cols(sizes)}</section>
      <section class="qx-card"><h3>Pedicelo</h3>${pedHtml}</section>
      <section class="qx-card qx-span2"><h3>Defectos principales <small>% sobre la fruta analizada</small></h3>${hbars(defs.slice(0,8))}</section>
      <section class="qx-card"><h3>Kilos por día</h3>${perDay.length>1?`<div class="qx-days">${perDay.map(([d,v])=>`<div title="${escape(rxDate(d))}: ${rxKg(v)} kg"><i style="height:${(v/mxDay*100).toFixed(1)}%"></i><span>${escape(rxDate(d).slice(0,2))}</span></div>`).join("")}</div>`:perDay.length?`<p class="qx-big">${rxKg(perDay[0][1])} kg<small>${escape(rxDate(perDay[0][0]))}</small></p>`:empty}</section>
    </div>
    ${byProd.length?`<section class="qx-card qx-prod"><h3>Por productor <small>ordenado por kilos</small></h3><div class="rh-wrap"><table class="qx-table"><thead><tr><th>Productor</th><th class="num">Análisis</th><th>Kilos</th><th class="num">°Brix</th><th class="num">Con pedicelo</th><th>Calibre principal</th><th class="num">Defectos <small>vs prom.</small></th></tr></thead><tbody>${byProd.map((r)=>`<tr><td><b>${escape(r.pr)}</b></td><td class="num">${r.n}</td><td><div class="qx-kgcell"><i><b style="width:${(r.kg/mxKg*100).toFixed(1)}%"></b></i><span>${r.kg?rxKg(r.kg):"—"}</span></div></td><td class="num">${f1(r.brix)}</td><td class="num">${r.ped===null?"—":rxFmt(r.ped)+" %"}</td><td>${r.sz?escape(r.sz[0])+` <small>${rxFmt(r.sz[1])} %</small>`:"—"}</td><td class="num"><span class="qx-pill${r.df>=totalDef+5?" hi":r.df<=totalDef-5?"":" mid"}" title="Promedio del período: ${rxFmt(totalDef)} %">${rxFmt(r.df)} %</span></td></tr>`).join("")}</tbody></table></div></section>`:""}`:`<div class="qx-card">${empty}</div>`}
    </div>`;
    hostD.querySelectorAll("[data-qd-period]").forEach((b)=>b.onclick=()=>{dashPeriod=b.dataset.qdPeriod;renderQualityDashboard()});
    hostD.querySelector("[data-qd-prod]").onchange=(e)=>{dashProd=e.target.value;renderQualityDashboard()};
  }
  async function importQualitySheet(file){
    const box=host.querySelector("[data-qh-import-status]");const say=(t,c="")=>{if(box){box.hidden=false;box.className="qs-note "+c;box.textContent=t}};
    const X=window.XLSX;if(!X)return say("No se pudo cargar la biblioteca Excel. Recargue la página.","bad");
    const user=api.user();if(!user||user.uid!==owner)return say("Inicie sesión para cargar la planilla.","bad");
    let wb;try{wb=X.read(await file.arrayBuffer(),{cellDates:true})}catch{return say("No se pudo leer el archivo Excel.","bad")}
    const ws=wb.Sheets[wb.SheetNames.find((n)=>/recep/i.test(n))||wb.SheetNames[0]];
    const rows=X.utils.sheet_to_json(ws,{header:1,raw:true,defval:""});
    const hi=rows.findIndex((r)=>r.some((c)=>/productor/i.test(String(c)))&&r.some((c)=>/piscina/i.test(String(c))));
    if(hi<0)return say("La hoja no tiene las columnas PRODUCTOR y PISCINA de la planilla.","bad");
    const norm=(t)=>String(t).normalize("NFD").replace(/[̀-ͯ]/g,"").toUpperCase().replace(/[^A-Z0-9/<+]/g,"");
    const H=rows[hi].map(norm),col=(...names)=>{for(const n of names){const i=H.indexOf(norm(n));if(i>=0)return i}return -1};
    const map={fecha:col("FECHA ANALISIS","FECHA"),productor:col("PRODUCTOR"),kilos:col("KILOS"),lote:col("LOTE"),guia:col("GUIA"),piscina:col("PISCINA"),brix:col("BRIX"),
      c1416:col("% 14/16"),c1618:col("% 16/18"),c1820:col("% 18/20"),c2022:col("% 20/22"),c2224:col("% 22/24"),c2426:col("% 24/26"),c2628:col("% 26/28"),c2830:col("% 28/30"),c3032:col("% 30/32"),c3234:col("% 32/34"),c34:col("% <34","% +34","% >34"),
      pedicelo:col("CON PEDICELO"),sinPedicelo:col("SIN PEDICELO"),pediceloCorto:col("PEDICELO CORTO"),pediceloDeshidratado:col("PEDICELO DESHIDRATADO"),
      dobles:col("DOBLES"),pudricion:col("PUDRICION"),danoInsecto:col("DAÑO DE INSECTO"),pitting:col("PITTING"),machucon:col("MACHUCON"),cicatriz:col("CICATRIZ"),russet:col("RUSSET"),golpeSol:col("GOLPE DE SOL"),deformes:col("DEFORMES"),faltaColor:col("FALTA DE COLOR"),picadaPajaro:col("PICADA DE PAJARO"),sobremadura:col("SOBRE MADURA","SOBREMADURA"),heridaAbierta:col("HERIDA ABIERTA-BLANDA","HERIDA ABIERTA"),deshidratadas:col("DESHIDRATADAS"),hijuelos:col("HIJUELOS"),hongos:col("HONGO","HONGOS"),mediaLuna:col("MEDIA LUNA"),texturaSuave:col("TEXTURA SUAVE"),colorRojo:col("ROJO"),colorRojoCaoba:col("ROJO CAOBA"),observaciones:col("OBSERVACIONES")};
    const PCT=new Set(["brix",...RX_SIZES.map(([,k])=>k),...RX_PED.map(([,k])=>k),...RX_DEF.map(([,k])=>k),"texturaSuave","colorRojo","colorRojoCaoba"]);
    const fmtDate=(v)=>{if(v instanceof Date&&!isNaN(v))return new Date(v.getTime()-v.getTimezoneOffset()*6e4).toISOString().slice(0,10);if(typeof v==="number"&&v>30000){const d=new Date(Math.round((v-25569)*864e5));return d.toISOString().slice(0,10)}const m=String(v).match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/);if(m)return `${m[3].length===2?"20"+m[3]:m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`;const iso=String(v).match(/^\d{4}-\d{2}-\d{2}/);return iso?iso[0]:""};
    // Planilla: porcentajes como fracción (0,448) o como número (44,8); °Brix como 0,144 o 14,4.
    const pctVal=(v)=>{if(v===""||v==null)return "";const n=Number(String(v).replace("%","").replace(",","."));if(!Number.isFinite(n))return "";return String(Math.round((n<=1.5?n*100:n)*100)/100)};
    const existing=new Set(events.filter(isRx).map((e)=>rxKey(e.data)));
    let ok=0,skip=0,noPool=0,errors=[];
    for(const r of rows.slice(hi+1)){
      const get=(k)=>map[k]>=0?r[map[k]]:"";const productor=String(get("productor")).trim();if(!productor)continue;
      const pool=String(Number(String(get("piscina")).trim().split(/\s|,|\//)[0])||"");
      const rawPool=String(get("piscina")).trim();if(rawPool&&!MASTER_POOL_SET.has(pool)){errors.push(`${productor}: piscina «${rawPool}» fuera de 1–111`);continue}const poolOk=MASTER_POOL_SET.has(pool)?pool:"";if(!poolOk)noPool++;
      const data={formKey:"calibre",formCode:digitalForms.calibre.code,formTitle:digitalForms.calibre.title,fecha:fmtDate(get("fecha"))||date(),productor,unidad:"%",responsable:user.displayName||user.email||""};
      for(const k of Object.keys(map)){if(["fecha","productor","piscina","kilos"].includes(k))continue;const v=get(k);if(v===""||v==null)continue;data[k]=PCT.has(k)?pctVal(v):String(v).trim()}
      {const kv=get("kilos");if(kv!==""&&kv!=null){let kn=null;if(typeof kv==="number")kn=kv;else{let s=String(kv).trim().replace(/[^\d.,-]/g,"");if(s.includes(",")){s=s.replace(/\./g,"").replace(",",".");}else{const p=s.split(".");if(p.length>2||(p.length===2&&p[1].length===3))s=s.replace(/\./g,"");}const n=Number(s);if(Number.isFinite(n))kn=n;}if(kn!=null)data.kilos=String(kn);}}
      const key=rxKey(data);
      if(existing.has(key)){skip++;continue}
      try{await save("digital",poolOk,data,[],poolOk?(activeLoads(poolOk)[0]?.id||""):"");existing.add(key);ok++}catch(e){errors.push(`${productor}: ${e.message}`)}
    }
    render();if(api.changed)try{api.changed()}catch{}
    say(`Planilla cargada: ${ok} recepción(es) nueva(s)${noPool?` (${noPool} sin piscina en la planilla: quedan como «Sin piscina»)`:""}${skip?` · ${skip} ya existían`:""}${errors.length?` · ${errors.length} sin cargar (${errors.slice(0,3).join(" | ")})`:""}.`,errors.length?"bad":"ok");
  }
  async function openReception(id){
    const e=events.find((x)=>x.id===id);if(!e)return;const d=e.data||{},isR=isRv(e),u=d.unidad==="GRS"?"g":"%";
    let dlg=q("#poolReceptionDialog");
    if(!dlg){dlg=document.createElement("dialog");dlg.id="poolReceptionDialog";dlg.className="retail-view-dialog";document.body.appendChild(dlg);dlg.addEventListener("click",(ev)=>{if(ev.target===dlg)dlg.close()});dlg.addEventListener("close",()=>{dlg.querySelectorAll("img[data-blob]").forEach((i)=>URL.revokeObjectURL(i.src));dlg.innerHTML=""})}
    const field=(l,v)=>`<div><small>${escape(l)}</small><b>${escape(v||"—")}</b></div>`;
    const sizesL=isR?RV_SIZES:RX_SIZES,pedL=isR?RV_PED:RX_PED,defL=isR?RV_DEF:RX_DEF;
    const sizes=sizesL.map(([l,k])=>[l,rxNum(d[k])]).filter(([,v])=>v!==null&&v>0),max=Math.max(1,...sizes.map(([,v])=>v)),top=sizes.slice().sort((a,b)=>b[1]-a[1])[0];
    const kil=rxNum(d.kilos),kgOf=(v)=>kil?` <small>${rxKg(v*kil/100)} kg</small>`:"";
    const bars=sizes.length?`<div class="rx-bars">${sizes.map(([l,v])=>`<div class="rx-bar"><span>${escape(l)}</span><i style="width:${(v/max*100).toFixed(1)}%"></i><b>${rxFmt(v)} ${u}</b></div>`).join("")}</div>`:'<p class="rv-empty">Sin datos de calibre</p>';
    const list=(L)=>L.map(([l,k])=>[l,rxNum(d[k])]).filter(([,v])=>v!==null&&v>0).sort((a,b)=>b[1]-a[1]);
    const table=(rows)=>rows.length?`<div class="rv-table-wrap"><table class="rv-table"><tbody>${rows.map(([l,v])=>`<tr><td>${escape(l)}</td><td class="num"><b>${rxFmt(v)} ${u}</b>${kgOf(v)}</td></tr>`).join("")}</tbody></table></div>`:'<p class="rv-empty">Sin registro</p>';
    const defs=list(defL),totalDef=defs.reduce((a,[,v])=>a+v,0),camion=(String(d.observaciones||"").match(/Cami[oó]n\s*\d+/i)||[""])[0];
    const files=(e.files||[]).filter((f)=>f.blob||f.storageRef||f.storagePath||f.driveFileId);
    const fields=isR?`${field("Fecha",rxDate(d.fecha||e.at))}${field("Piscina",e.pool)}${field("Kilos",kil?rxKg(kil)+" kg":"")}${field("Registrado por",d.responsable||e.by)}`:`${field("Fecha",rxDate(d.fecha||e.at))}${field("Piscina",e.pool)}${field("Productor",d.productor)}${field("Kilos",kil?rxKg(kil)+" kg":"")}${field("Lote",d.lote)}${field("Guía",d.guia)}${field("Camión",camion)}${field("Registrado por",d.responsable||e.by)}`;
    dlg.innerHTML=`<div class="rv-head"><div><p class="eyebrow">${isR?"ANÁLISIS POR PISCINA · REVISIÓN":"RG-CL-023a · RECEPCIÓN DE CEREZAS"}</p><h2>${isR?"Piscina "+escape(e.pool||"—"):escape(d.productor||"Recepción")}</h2><p>${isR?"":"Lote "+escape(d.lote||"—")+" · "}${escape(rxDate(d.fecha||e.at))}${isR?"":" · Piscina "+escape(e.pool||"—")}</p></div><div class="rv-actions"><button type="button" class="primary pool-wa" data-rx="share">🟢 Compartir por WhatsApp</button>${api.user()?.uid===owner?'<button type="button" class="secondary" data-rx="edit">Editar</button>':""}<button type="button" class="ghost" data-rx="close">Cerrar</button></div></div>
    <div class="rv-body"><div class="rv-fields">${fields}</div>
    <div class="rv-kpis"><div><b>${rxFmt(rxNum(isR?d.rBrix:d.brix))}</b><small>°Brix</small></div><div><b>${top?escape(top[0]):"—"}</b><small>Calibre principal</small></div><div><b>${top?rxFmt(top[1])+" "+u:"—"}</b><small>En calibre principal</small></div><div><b>${rxNum(d[isR?"rPedicelo":"pedicelo"])===null?"—":rxFmt(rxNum(d[isR?"rPedicelo":"pedicelo"]))+" "+u}</b><small>Con pedicelo</small></div><div><b>${rxFmt(totalDef)} ${u}</b><small>Defectos (total)</small></div><div><b>${kil?rxKg(totalDef*kil/100):"—"}</b><small>Kilos con defecto</small></div></div>
    <div class="rx-cols"><div><h3>Calibre</h3>${bars}<h3>Color</h3>${table(list(isR?RV_COLOR:RX_COLOR))}</div><div><h3>Pedicelo</h3>${table(list(pedL))}<h3>Defectos</h3>${table(defs)}</div></div>
    ${d.observaciones?`<h3>Observaciones</h3><p class="rv-obs">${escape(d.observaciones)}</p>`:""}
    ${files.length?`<h3>Fotografías</h3><div class="rv-grid">${files.map((f,i)=>`<button type="button" class="rv-thumb" data-i="${i}"><span class="rv-loading">Cargando…</span></button>`).join("")}</div>`:""}</div>`;
    dlg.querySelector('[data-rx="close"]').onclick=()=>dlg.close();
    // Compartir el registro guardado: el texto sale de lo guardado; la persona elige el chat y confirma.
    dlg.querySelector('[data-rx="share"]').onclick=async()=>{
      const L=[isR?`*Revisión piscina ${e.pool||"—"}* · ${rxDate(d.fecha||e.at)}`:`*Recepción de cereza* · ${d.productor||""} · ${rxDate(d.fecha||e.at)}`];
      if(!isR)L.push(`Lote ${d.lote||"—"} · Piscina ${e.pool||"—"}${kil?` · ${rxKg(kil)} kg`:""}`);
      L.push(`°Brix ${rxFmt(rxNum(isR?d.rBrix:d.brix))}${top?` · calibre principal ${top[0]} (${rxFmt(top[1])} ${u})`:""}`);
      if(defs.length)L.push(`Defectos: ${defs.slice(0,4).map(([l,v])=>`${l} ${rxFmt(v)} ${u}`).join(", ")}`);
      if(d.observaciones)L.push(`Obs.: ${d.observaciones}`);
      L.push("— ACC Global Food · Calidad");
      const r=await shareToWhatsApp(L.join("\n"));
      if(r==="cancel")return;
    };
    dlg.querySelector('[data-rx="edit"]')?.addEventListener('click',()=>{dlg.close();editPrefill={ev:e,pool:e.pool};dialog("digital",e.data.formKey)});
    dlg.showModal();
    for(const btn of [...dlg.querySelectorAll(".rv-thumb")]){const f=files[Number(btn.dataset.i)];let blob=f.blob||null;if(!blob&&api.download){try{blob=await api.download(f.storageRef||f.storagePath)}catch{}}if(!dlg.open)return;if(!blob){btn.innerHTML='<span class="rv-loading">No disponible</span>';continue}const url=URL.createObjectURL(blob);btn.innerHTML=`<img data-blob src="${url}" alt="">`;btn.onclick=()=>{const z=document.createElement("div");z.className="rv-zoom";z.innerHTML=`<img src="${url}" alt="">`;z.onclick=()=>z.remove();dlg.appendChild(z)}}
  }
  // Excel con el mismo formato de la planilla «CALIDAD - RECEPCIÓN VS REVISIÓN PISCINAS» (fracciones y fórmulas).
  function exportQualitySheet(){
    const X=window.XLSX;if(!X){message("No se pudo cargar la biblioteca Excel. Recargue la página.");return}
    const col=(n)=>X.utils.encode_col(n),pct=(v)=>{const n=rxNum(v);return n===null?null:n/100},dt=(e)=>{const m=String(e.data.fecha||e.at).match(/^(\d{4})-(\d{2})-(\d{2})/);return m?new Date(Date.UTC(+m[1],+m[2]-1,+m[3])):null};
    const rx=receptionEvents(),rv=revisionEvents();
    // Hoja 1: RECEPCIONES (A..BY)
    const s1=[["DATOS"],["N°","FECHA ANALISIS","PRODUCTOR","KILOS","LOTE","GUÍA","PISCINA","BRIX","% 14/16","% 16/18","% 18/20","% 20/22","% 22/24","% 24/26","% 26/28","% 28/30","% 30/32","% 32/34","% <34","VAL 1","CON PEDICELO ","SIN PEDICELO","PEDICELO CORTO","PEDICELO DESHIDRATADO","VAL 2","DOBLES","PUDRICION ","DAÑO DE INSECTO","PITTING","MACHUCON","CICATRIZ","RUSSET","GOLPE DE SOL","DEFORMES ","FALTA DE COLOR","PICADA DE PAJARO","SOBRE MADURA","HERIDA ABIERTA-BLANDA","DESHIDRATADAS","HIJUELOS","HONGO","MEDIA LUNA","TOTAL DEFECTOS (%)","14-16 (KGS)","16-18 (KGS)","18-20 (KGS)","20-22 (KGS)","22-24 (KGS)","24-26 (KGS)","26-28 (KGS)","28-30 (KGS)","30-32(KGS)","32-34(KGS)","<34","C/P (KGS)","S/P (KGS)","P/C (KGS)","P/DH (KGS)","DOBLES (KGS)","PUDRICION (KGS)","DAÑO DE INSECTO (KGS)","PITTING (KGS)","MACHUCON (KGS)","CICATRIZ (KGS)","RUSSET (KGS)","GOLPE DE SOL (KGS)","DEFORMES (KGS)","FALTA DE COLOR (KGS)","SOBRE MADURA (KGS)","HERIDA ABIERTA -BLANDA(KGS)","DESHIDRATADAS (KGS)","HIJUELOS (KGS)","HONGO (KGS)","MEDIA LUNA (KGS)","TOTAL DEFECTOS (KG)","VAL. DEF.","VAL 3"]];
    const ws1=X.utils.aoa_to_sheet(s1);
    const defKeys1=["dobles","pudricion","danoInsecto","pitting","machucon","cicatriz","russet","golpeSol","deformes","faltaColor","picadaPajaro","sobremadura","heridaAbierta","deshidratadas","hijuelos","hongos","mediaLuna"];
    const sizeKeys1=["c1416","c1618","c1820","c2022","c2224","c2426","c2628","c2830","c3032","c3234","c34"],pedKeys1=["pedicelo","sinPedicelo","pediceloCorto","pediceloDeshidratado"];
    rx.forEach((e,i)=>{const r=i+3,d=e.data,set=(c,v)=>{if(v===null||v===undefined||v==="")return;ws1[col(c)+r]=typeof v==="object"&&v.f?{t:"n",f:v.f}:v instanceof Date?{t:"d",v,z:"dd-mm-yyyy"}:typeof v==="number"?{t:"n",v,z:c>=7&&c<=42?"0.0%":"#,##0"}:{t:"s",v:String(v)}};
      set(0,i+1);set(1,dt(e));set(2,d.productor||"");set(3,rxNum(d.kilos));set(4,rxNum(d.lote)??d.lote);set(5,rxNum(d.guia)??d.guia);set(6,rxNum(e.pool)??e.pool);set(7,pct(d.brix));
      sizeKeys1.forEach((k,j)=>set(8+j,pct(d[k])));set(19,{f:`SUM(I${r}:S${r})`});pedKeys1.forEach((k,j)=>set(20+j,pct(d[k])));set(24,{f:`SUM(U${r}:X${r})`});
      defKeys1.forEach((k,j)=>set(25+j,pct(d[k])));set(42,{f:`SUM(Z${r}:AP${r})`});
      for(let j=0;j<11;j++)set(43+j,{f:`$D${r}*${col(8+j)}${r}`});for(let j=0;j<4;j++)set(54+j,{f:`$D${r}*${col(20+j)}${r}`});
      const kgSrc=[25,26,27,28,29,30,31,32,33,34,36,37,38,39,40,41];kgSrc.forEach((c,j)=>set(58+j,{f:`$D${r}*${col(c)}${r}`}));
      set(74,{f:`SUM(BG${r}:BV${r})`});set(75,{f:`BW${r}/D${r}`});set(76,{f:`IF((BW${r}/D${r})=AQ${r},"OK","REV")`});});
    ws1["!ref"]=`A1:BY${Math.max(2,rx.length+2)}`;
    ws1["!merges"]=[["A1:H1","DATOS"],["I1:T1","CALIBRE (%)"],["U1:Y1","PEDICELO (%)"],["Z1:AQ1","DEFECTOS (%)"],["AR1:BB1","CALIBRES (KG)"],["BC1:BF1","PEDICELO (KG)"],["BG1:BY1","DEFECTOS (KGS)"]].map(([rg,t])=>{const R=X.utils.decode_range(rg);ws1[X.utils.encode_cell(R.s)]={t:"s",v:t};return R});
    ws1["!cols"]=[{wch:5},{wch:12},{wch:30},{wch:9},{wch:8},{wch:9},{wch:8},...Array(70).fill({wch:10})];ws1["!freeze"]={xSplit:3,ySplit:2};
    // Hoja 2: ANÁLISIS X PISCINA (B..DC)
    const h2=["","FECHA","KILOS","PISCINA","inmo %","16/18 %","18/20 %","20/22 %","22/24 %","24/26 %","26/28 %","28/30 %","30/32 %","32/34 %","34/36 %","VAL 1","% CON PEDICELO ","% SIN PEDICELO","% PEDICELO CORTO","% PEDICELO DESHIDRATADO","% PEDICELO SUELTO","VAL 2","% CANELA 1","% CANELA 2","% CANELA 3","% CANELA 4","% AMARILLO 1","% AMARRILLO 2 ","% FUERA DE COLOR","VAL 3","% CICATRIZ","% MANCHA LEVE","% MANCHA GRAVE","% RUSSET","% GOLPE DE SOL","% DOBLES","% DEFORMES ","% TEXTURA SUAVE","% PARTIDA","% HERIDA ABIERTA","% DESHIDRATADAS","% HIJUELO","% HONGO","% PUDRICION","% TROZO","% MEDIA LUNA","% MACHUCON","% FRUTA CON QUIMICO","% PITTING","% PICADURA DE PAJARO","% SOBREMADURA","% MANCHA ROJA","% DAÑO DE INSECTO","% BURBUJA","% BRIX","TOTAL DEFECTO (%)"];
    const kgH=["inmo","16/18","18/20","20/22","22/24","24/26","26/28","28/30","30/32","32/34","34/36","CON PEDICELO ","SIN PEDICELO","PEDICELO CORTO","PEDICELO DESHIDRATADO","PEDICELO SUELTO","CANELA 1","CANELA 2","CANELA 3","CANELA 4","AMARILLO 1","AMARRILLO 2 ","FUERA DE COLOR","CICATRIZ","MANCHA LEVE","MANCHA GRAVE","RUSSET","GOLPE DE SOL","DOBLES","DEFORMES ","TEXTURA SUAVE","PARTIDA","HERIDA ABIERTA","DESHIDRATADAS","HIJUELO","HONGO","PUDRICION","TROZO","MEDIA LUNA","MACHUCON","FUTA CON QUIMICO","PITTING","PICADURA DE PAJARO","SOBREMADURA","MANCHA ROJA","DAÑO DE INSECTO","BURBUJA","BRIX","TOTAL DEFECTOS (KG)","VAL. DEF.","VAL 3"];
    const ws2=X.utils.aoa_to_sheet([[],[...h2,...kgH]]);
    const sz2=RV_SIZES.map(([,k])=>k),pd2=RV_PED.map(([,k])=>k),co2=RV_COLOR.map(([,k])=>k),df2=[...RV_DEF.map(([,k])=>k),"rBrix"];
    rv.forEach((e,i)=>{const r=i+3,d=e.data,set=(c,v)=>{if(v===null||v===undefined||v==="")return;ws2[col(c)+r]=typeof v==="object"&&v.f?{t:"n",f:v.f}:v instanceof Date?{t:"d",v,z:"dd-mm-yyyy"}:typeof v==="number"?{t:"n",v,z:c>=4&&c<=55?"0.0%":"#,##0.00"}:{t:"s",v:String(v)}};
      set(1,dt(e));set(2,rxNum(d.kilos));set(3,rxNum(e.pool)??e.pool);sz2.forEach((k,j)=>set(4+j,pct(d[k])));set(15,{f:`SUM(F${r}:O${r})`});pd2.forEach((k,j)=>set(16+j,pct(d[k])));set(21,{f:`SUM(Q${r}:U${r})`});co2.forEach((k,j)=>set(22+j,pct(d[k])));set(29,{f:`SUM(W${r}:AC${r})`});df2.forEach((k,j)=>set(30+j,pct(d[k])));set(55,{f:`SUM(AE${r}:BC${r})`});
      const src=[...Array(11).keys()].map((x)=>4+x).concat([16,17,18,19,20],[22,23,24,25,26,27,28],[...Array(25).keys()].map((x)=>30+x));src.forEach((c,j)=>set(56+j,{f:`$C${r}*${col(c)}${r}`}));
      set(104,{f:`SUM(CB${r}:CZ${r})`});set(105,{f:`DA${r}/C${r}`});set(106,{f:`IF(DB${r}=BD${r},"OK","REV")`});});
    ws2["!ref"]=`A1:DC${Math.max(2,rv.length+2)}`;
    ws2["!merges"]=[["B1:D1","DATOS"],["E1:P1","CALIBRE (%)"],["Q1:U1","PEDICELO (%)"],["W1:AC1","COLOR (%)"],["AE1:BD1","DEFECTOS (%)"],["BE1:BO1","CALIBRES (KG)"],["BP1:BS1","PEDICELO (KG)"],["BU1:BZ1","COLOR (KG)"],["CB1:DC1","DEFECTOS (KG)"]].map(([rg,t])=>{const R=X.utils.decode_range(rg);ws2[X.utils.encode_cell(R.s)]={t:"s",v:t};return R});
    ws2["!cols"]=[{wch:2},{wch:12},{wch:11},{wch:8},...Array(103).fill({wch:10})];
    const wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws1,"RECEPCIONES");X.utils.book_append_sheet(wb,ws2,"ANALISIS X PISCINA");
    X.writeFile(wb,`CALIDAD - RECEPCION VS REVISION PISCINAS ${qhSeason&&qhSeason!=="todas"?"TEMPORADA "+qhSeason:"TODAS"} ${date()}.xlsx`);
  }
  function showPoolTab(tab) {
    host.querySelectorAll("[data-pool-tab]").forEach((b) => { const on = b.dataset.poolTab === tab; b.classList.toggle("active", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
    host.querySelectorAll("[data-pool-pane]").forEach((p) => p.classList.toggle("active", p.dataset.poolPane.replace(/-[ab]$/, "") === tab));
  }
  async function detail(p) {
    urls.forEach(URL.revokeObjectURL);
    urls = [];
    const history = rows(p),
      current = activeLoads(p);
    const remoteUrls = new Map();
    if (navigator.onLine && api.download) {
      for (const e of history) for (const f of e.files || []) {
        if (!f.blob && (f.storageRef || f.driveFileId || f.storagePath)) {
          try { const ref=f.storageRef||f.storagePath; const b = await api.download(ref); const u = URL.createObjectURL(b); urls.push(u); remoteUrls.set(`${e.id}:${f.id}`, u); } catch {}
        }
      }
    }
    q("#poolDetail").innerHTML =
      `<div class="panel"><h2>Piscina ${escape(p)}</h2><div class="row"><button class="primary" data-action="control">Registrar control</button><button class="secondary" data-action="transition">Cambiar etapa / madre-hijas</button><button class="secondary" data-action="output">Registrar salida / proceso</button><button class="secondary" data-action="photos">📷 Agregar fotos</button><button class="secondary" data-action="sharePool">🟢 Compartir por WhatsApp</button><button class="secondary" data-action="load" ${current.length ? "disabled" : ""}>Nueva carga</button><button class="secondary" data-action="closeLoad" ${current.length ? "" : "disabled"}>Cerrar carga vacía</button></div><h3>Carga actual</h3>${current.length ? current.map((e) => `<p>${escape(e.data.productor)} · Lote ${escape(e.data.lote)} · ${escape(e.data.kilos)} kg ingresados · ${escape(e.data.fecha)} · ${escape(e.data.condicion)}</p>`).join("") : "<p>Sin carga activa.</p>"}${(() => { const g=genealogy(p); return (g.mother||g.children.length) ? `<div class="pool-genealogy"><h3>Genealogía</h3>${g.mother ? `<p>Proviene de <button class="secondary" data-pool="${escape(g.mother)}">Piscina madre ${escape(g.mother)}</button></p>` : ""}${g.children.length ? `<p>Hijas: ${g.children.map((x)=>`<button class="secondary" data-pool="${escape(x)}">Piscina ${escape(x)}</button>`).join(" ")}</p>` : ""}</div>` : ""; })()}<p class="muted">Los movimientos madre → hijas son trazabilidad de proceso, no división de kilos. El balance se obtiene por piscina comparando el peso real de ingreso con el peso real de salida.</p>${current.length ? (() => { const ingreso=Number(current[0].data.kilos||0); const outs=history.filter((e)=>e.kind==="output" && e.load===current[0].id); const salida=outs.reduce((a,e)=>a+Number(e.data.kilosSalida||0),0); const perdida=ingreso&&salida ? ingreso-salida : null; const pct=perdida!==null&&ingreso ? (perdida/ingreso)*100 : null; return `<div class="pool-mass"><h3>Balance por piscina</h3><p>Ingreso pesado: <b>${ingreso ? ingreso.toFixed(3)+" kg" : "pendiente"}</b> · Salida pesada acumulada: <b>${salida ? salida.toFixed(3)+" kg" : "pendiente"}</b>${perdida!==null ? ` · Diferencia: <b>${perdida.toFixed(3)} kg (${pct.toFixed(2)}%)</b>` : ""}</p><small>La diferencia corresponde a pérdida de peso entre ingreso y salida. Se registra separada de su interpretación como pérdida de azúcar/solubles.</small></div>`; })() : ""}${(() => { const c=latestControl(p); if(!c) return ""; const d=c.data||{}, alerts=[]; if(d.estadoFruta==="Blanqueado / clorito"){ if(d.ph!=="" && d.ph!=null && (Number(d.ph)<3 || Number(d.ph)>3.5)) alerts.push("pH de blanqueado fuera de 3,0–3,5"); if(d.clorito!=="" && d.clorito!=null && Number(d.clorito)<4000) alerts.push("Clorito activo bajo 4.000 ppm"); } if(["Sulfitado","Mantención sulfitado"].includes(d.estadoFruta) && d.etapa==="Chequeo"){ if(d.so2!==""&&d.so2!=null&&Number(d.so2)<=3500) alerts.push("SO₂ de mantención requiere revisión"); if(d.cal!==""&&d.cal!=null&&Number(d.cal)<=3500) alerts.push("Calcio de mantención requiere revisión"); if(d.ph!==""&&d.ph!=null&&(Number(d.ph)<3.2||Number(d.ph)>3.6)) alerts.push("pH de mantención fuera de 3,2–3,6"); if(d.brixS!==""&&d.brixS!=null&&Number(d.brixS)>10) alerts.push("°Brix solución sobre 10"); } return alerts.length ? `<div class="panel"><h3>Revisión según procedimiento</h3>${alerts.map(x=>`<p class="bad">${escape(x)}</p>`).join("")}</div>` : ""; })()}<h3>Historial</h3>${history
        .slice()
        .reverse()
        .map(
          (e) =>
            `<article class="pool-event"><b>${{ pool: "Alta de piscina", load: "Ingreso de carga", control: "Control", photo: "Evidencia fotográfica", digital: "Registro digital", output: "Salida / proceso", close: "Cierre de carga" }[e.kind] || "Registro"}</b> · ${escape(e.data.fecha || e.at.slice(0, 10))}${e.kind === "control" && e.load && events.some((x) => x.kind === "close" && x.load === e.load && x.at < e.at) ? '<p class="bad">⚠ Control registrado después del cierre de esta carga (probablemente desde un equipo sin actualizar). Revíselo.</p>' : ""}<p>${escape(e.by)} · ${e.synced ? "Datos confirmados en nube" : "Guardado en este equipo; pendiente de nube"}</p>${e.load ? `<small>Carga: ${escape(e.load)}</small>` : ""}<dl>${eventEntries(e)
              .filter(([k]) => !["fecha","formKey","formTitle"].includes(k))
              .map(
                ([k, v]) =>
                  `<div><dt>${escape({ so2: "SO₂ ppm", cal: "Cal ppm", ph: "pH", brixF: "°Brix fruta", brixS: "°Brix solución", pedicelo: "Con pedicelo %", defectos: "Defectos %", clorito: "Clorito activo ppm", estadoFruta: "Estado / etapa", fechaEtapa: "Inicio de etapa", relacion: "Relación", piscinaMadre: "Piscina madre", piscinasHijas: "Piscinas hijas", accionSeguimiento: "Acción / seguimiento", recepcion: "Recepción vinculada", observaciones: "Observaciones", formCode: "Registro" }[k] || (digitalForms[e.data.formKey]?.fields.find((f) => f[1] === k)?.[0]) || k)}</dt><dd>${val(v)}</dd></div>`,
              )
              .join("")}</dl><div class="pool-files">${(e.files || []).filter(f=>!retiredEvidenceIds().has(String(f.id||f.localPhotoId||"")))
              .map((f) => {
                const href = f.blob ? URL.createObjectURL(f.blob) : (remoteUrls.get(`${e.id}:${f.id}`) || (f.url && /^https?:/i.test(f.url) ? f.url : ''));
                if (f.blob) urls.push(href);
                const remote = Boolean(f.storageRef || f.driveFileId || f.driveUrl || (f.url && /^https?:/i.test(f.url)));
                return `<div>${href && f.type?.startsWith("image/") ? `<button type="button" class="ghost" data-photo="${escape(href)}"><img src="${escape(href)}" alt="${escape(f.name)}"></button>` : ""}${href ? `<a href="${escape(href)}" download="${escape(f.name)}">${escape(f.name)}</a>` : `<span>${escape(f.name)}</span>`}<small>${remote ? "Archivo confirmado en nube" : "Archivo solo en este equipo"}</small><button type="button" class="danger-outline" data-retire-evidence="${escape(e.id)}" data-file-id="${escape(f.id||f.localPhotoId||"")}">Retirar evidencia</button></div>`;
              })
              .join("")}</div></article>`,
        )
        .join("")}</div>`;
  }
  async function refreshSession() {
    const user = api.user();
    if (user?.uid === owner) return;
    if (loading) return;
    loading = true;
    generation++;
    owner = user?.uid || null;
    events = [];
    selected = "";
    q("#poolDialog").close();
    render();
    try {
      if (owner) {
        const key = owner;
        const all = await store("readonly", (s) => s.getAll());
        if (owner === key) events = all.filter((e) => e.owner === key);
        render();
      }
    } catch (e) {
      message(e.message);
    } finally {
      loading = false;
    }
  }
  async function save(kind, pool, data, files = [], load = "") {
    const user = api.user();
    if (!user || user.uid !== owner) throw Error("Inicie sesión para guardar.");
    const id = uid(),
      entry = {
        id,
        key: `${owner}/${id}`,
        owner,
        pool,
        kind,
        load,
        data,
        at: new Date().toISOString(),
        by: user.displayName || data.responsable || user.email,
        files: files.map((f) => {
          const evidenceId = uid();
          return {
            id: evidenceId,
            localPhotoId: evidenceId,
            name: f.name,
            type: f.type,
            blob: f,
            url: "",
            uploadPending: true,
          };
        }),
        synced: false,
      };
    await store("readwrite", (s) => s.put(entry));
    if (owner !== user.uid) return;
    events.push(entry);
    render();
    void sync();
  }
  function scheduleRetry(){
    if(retryTimer || !owner) return;
    const delay=Math.min(60000,2000*(2**Math.min(retryAttempt++,5)));
    retryTimer=setTimeout(()=>{retryTimer=null;if(navigator.onLine)void sync()},delay);
  }
  function clearRetry(){if(retryTimer){clearTimeout(retryTimer);retryTimer=null}retryAttempt=0}
  async function sync() {
    await refreshSession();
    if (!owner || syncing) return;
    if (!navigator.onLine) {
      message("Sin conexión: registros y archivos conservados en este equipo.");
      return;
    }
    syncing = true;
    const user = owner,
      g = generation;
    message("Sincronizando piscinas…");
    try {
      for (const entry of events.filter((e) => !e.synced)) {
        if (api.user()?.uid !== user || g !== generation) return;
        const copy = { ...entry, files: entry.files.map((f) => ({ ...f })) };
        // Evento operativo append-only: Firestore recibe una sola creación.
        // Las evidencias no provocan una segunda escritura del evento.
        const remote = { ...copy, files: copy.files.map(({ blob, ...rest }) => rest) };
        delete remote.key; delete remote.synced;
        try {
          await api.push(entry.id, remote);
        } catch (error) {
          if (
            copy.kind === "daily_review" &&
            navigator.onLine &&
            ["permission-denied", "already-exists"].includes(error?.code)
          ) {
            try {
              const duplicate = (await api.pull()).find((item) =>
                isDuplicateDailyReview(item, copy),
              );
              if (duplicate) {
                copy.synced = true;
                delete copy.syncError;
                await store("readwrite", (s) => s.put(copy));
                events = events.map((e) => (e.id === copy.id ? copy : e));
                continue;
              }
            } catch {}
          }
          copy.syncError = error?.code || error?.message || String(error);
          await store("readwrite", (s) => s.put(copy));
          events = events.map((e) => (e.id === copy.id ? copy : e));
          continue; // un rechazo no detiene los demás eventos ni la descarga
        }
        copy.synced = true;
        // La evidencia se respalda fuera del evento append-only y queda asociada por eventId.
        if (api.evidence) {
          for (const f of copy.files || []) {
            if (!f.blob || f.driveFileId || f.storageRef) continue;
            try {
              const meta = await api.evidence(copy.id, f);
              if (meta?.driveFileId || meta?.storageRef) Object.assign(f, { driveFileId: meta.driveFileId || '', driveUrl: meta.driveUrl || '', storageRef: meta.storageRef || '', uploadPending: false });
            } catch (error) {
              f.uploadPending = true; f.uploadError = error?.message || String(error);
            }
          }
        }
        await store("readwrite", (s) => s.put(copy));
        if (g !== generation) return;
        events = events.map((e) => (e.id === copy.id ? copy : e));
      }
      // Reintento independiente de evidencias: un evento ya sincronizado NO se vuelve a
      // escribir en Firestore. Si no había conexión al primer intento,
      // sus archivos locales se vuelven a intentar en cada sincronización posterior.
      if (api.evidence) {
        for (const entry of events.filter((e) => e.synced && (e.files || []).some((f) => f.blob && !(f.driveFileId || f.storageRef)))) {
          if (api.user()?.uid !== user || g !== generation) return;
          const copy = { ...entry, files: (entry.files || []).map((f) => ({ ...f })) };
          let changed = false;
          for (const f of copy.files) {
            if (!f.blob || f.driveFileId || f.storageRef) continue;
            try {
              const meta = await api.evidence(copy.id, f);
              if (meta?.driveFileId || meta?.storageRef) {
                Object.assign(f, { driveFileId: meta.driveFileId || '', driveUrl: meta.driveUrl || '', storageRef: meta.storageRef || '', uploadPending: false, uploadError: '' });
                changed = true;
              } else {
                f.uploadPending = true;
              }
            } catch (error) {
              f.uploadPending = true;
              f.uploadError = error?.message || String(error);
            }
          }
          if (changed || copy.files.some((f) => f.uploadPending)) {
            await store("readwrite", (st) => st.put(copy));
            events = events.map((e) => (e.id === copy.id ? copy : e));
          }
        }
      }
      const remote = await api.pull();
      if (g !== generation || api.user()?.uid !== user) return;
      for (const item of remote) {
        if (!item.id || !item.pool || !item.data) continue;
        const existing = events.find((e) => e.id === item.id);
        if (existing && !existing.synced) continue;
        const remoteEvidence = api.evidencePull ? await api.evidencePull(item.id) : [];
        const copy = {
          ...item,
          key: `${user}/${item.id}`,
          owner: user,
          synced: true,
          files: (() => {
            const local = item.files || [];
            const merged = [...local];
            for (const r of remoteEvidence) {
              const match = merged.find(f =>
                (r.driveFileId && f.driveFileId === r.driveFileId) ||
                (r.localPhotoId && (f.localPhotoId === r.localPhotoId || f.id === r.localPhotoId)) ||
                (r.id && f.id === r.id)
              );
              if (match) Object.assign(match, r, { id: match.id || r.localPhotoId || r.id });
              else merged.push(r);
            }
            return merged.map(f => ({
              ...f,
              blob: existing?.files?.find(x => x.id === f.id || (f.localPhotoId && x.id === f.localPhotoId))?.blob,
            }));
          })(),
        };
        await store("readwrite", (s) => s.put(copy));
        events = events.filter((e) => e.id !== copy.id);
        events.push(copy);
      }
      render();
      clearRetry();
      const pendingEvents = events.filter((e) => !e.synced).length;
      const pendingEvidence = events.reduce((n,e)=>n+(e.files||[]).filter((f)=>f.blob&&!(f.driveFileId||f.storageRef)).length,0);
      message(
        "Consulta de nube completada. Registros pendientes: " + pendingEvents +
        " · evidencias pendientes: " + pendingEvidence,
      );
    } catch (error) {
      scheduleRetry();
      render();
      message(
        "Guardado local disponible. Nube pendiente: " +
          (error.code || error.message),
      );
    } finally {
      syncing = false;
    }
  }
  function dialog(kind, formKey="") {
    const f = q("#poolForm");
    f.dataset.kind = kind; f.dataset.formKey=formKey;
    const receps = api
      .receptions()
      .filter(
        (r) =>
          r.type === "recepcion" &&
          r.kind === "fruta" &&
          !["Anulado", "Rechazado", "Bloqueado"].includes(r.estado),
      );
    q("#poolDialogTitle").textContent = {
      new: "Registrar piscina",
      load: "Nueva carga de fruta",
      control: "Registrar control",
      closeLoad: "Cerrar carga vacía",
      photos: "Agregar fotografías a piscina " + selected,
      digital: "Registro digital",
      daily: "Control técnico diario · piscinas activas",
      transition: "Cambio de etapa / genealogía",
      output: "Salida de piscina / proceso",
    }[kind];
    let html = field(
      "Fecha",
      "fecha",
      "date",
      `required max="${date()}" value="${date()}"`,
    );
    const active = activeLoads(selected);
    // Cargas simultáneas (p. ej. dos equipos sin conexión): se elige la carga en lugar de bloquear la piscina.
    if ((kind === "control" || kind === "closeLoad") && active.length > 1)
      html += `<label class="wide">Carga<select name="carga" required><option value="">Hay ${active.length} cargas activas: seleccione una</option>${active.map((x) => `<option value="${escape(x.id)}">${escape(x.data.productor)} · Lote ${escape(x.data.lote)} · ${escape(x.data.kilos)} kg · ${escape(x.data.fecha)}</option>`).join("")}</select></label>`;
    const usedLoads = (id) => events.filter((x) => x.kind === "load" && x.data.recepcion === id);
    if (kind === "new")
      html += '<p class="wide">El maestro físico ya contiene las Piscinas 1–111. Seleccione una piscina desde la revisión diaria o la tabla para abrir su historial.</p>';
    if (kind === "load")
      html +=
        `<label>Recepción de fruta<select name="recepcion" required><option value="">Seleccione una recepción existente</option>${receps.map((r) => `<option value="${escape(r.id)}">${escape(r.fecha)} · ${escape(r.proveedor)} · ${escape(r.lote)}${usedLoads(r.id).length ? ` · ya cargada ${usedLoads(r.id).length} vez/veces` : ""}</option>`).join("")}</select></label>` +
        field("Productor", "productor", "text", "required readonly") +
        field("Lote", "lote", "text", "required readonly") +
        field(
          "Kilos efectivamente ingresados",
          "kilos",
          "number",
          'required min="0.001" step="0.001"',
        ) +
        select("Condición", "condicion", [
          "Con pedicelo",
          "Sin pedicelo",
          "Mixta",
        ]);
    if (kind === "output") {
      const currentLoad = activeLoads(selected)[0];
      const ingreso = Number(currentLoad?.data?.kilos || 0);
      html += `<div class="wide"><p><b>Peso de ingreso registrado:</b> ${ingreso ? escape(ingreso) + " kg" : "sin peso"}</p><p class="muted">Pese la fruta al retirarla de esta piscina antes de continuar el proceso.</p></div>` +
        field("Peso real de salida (kg)", "kilosSalida", "number", 'required min="0" step="0.001"') +
        select("Destino", "destinoProceso", ["Proceso", "Blanqueado", "Otra piscina", "Otro"]) +
        field("Piscina destino (si corresponde)", "piscinaDestino", "number", 'min="1" step="1"');
    }
    if (kind === "transition") {
      const previous = latestControl(selected)?.data || {};
      html += select("Nueva etapa", "estadoFruta", PROCESS_STAGES) +
        field("Fecha inicio de nueva etapa", "fechaEtapa", "date", `required max="${date()}" value="${date()}"`) +
        select("Relación", "relacion", ["Sin relación", "Piscina madre", "Piscina hija"]) +
        field("Piscina madre", "piscinaMadre", "number", `min="1" step="1" value="${escape(previous.piscinaMadre || "")}"`) +
        field("Piscinas hijas", "piscinasHijas", "text", `placeholder="Ej. 44, 45, 46" value="${escape(previous.piscinasHijas || "")}"`) +
        field("Acción / seguimiento", "accionSeguimiento", "text", "") +
        '<p class="wide muted">Use madre/hijas para mantener la genealogía del proceso. Los kilos no se reparten por esta relación: ingreso y salida se pesan por piscina.</p>';
    }
    if (kind === "daily") {
      const activeIds = activePoolIds();
      html += `<div class="wide"><p><b>${activeIds.length} piscina(s) activa(s)</b>. Seleccione las piscinas a las que registrará controles técnicos. El check de revisión diaria está separado.</p><div class="pool-daily-select">${activeIds.map((p) => {
        const c = latestControl(p);
        return `<label><input type="checkbox" name="dailyPools" value="${escape(p)}"> Piscina ${escape(p)} · ${escape(c?.data.estadoFruta || "etapa sin registrar")}${c?.data.fecha === date() ? " · revisada hoy" : ""}</label>`;
      }).join("") || "<p>No hay piscinas activas.</p>"}</div></div>`;
      html += select("Estado / etapa actual", "estadoFruta", PROCESS_STAGES) +
        field("Fecha inicio de esta etapa", "fechaEtapa", "date", `max="${date()}"`) +
        field("Acción / seguimiento solicitado", "accionSeguimiento", "text", 'placeholder="Ej. Revolver"') +
        field("SO₂ (ppm)", "so2", "number", 'step="0.01" data-process-measure="so2"') +
        field("Cal (ppm)", "cal", "number", 'step="0.01" data-process-measure="cal"') +
        field("pH", "ph", "number", 'min="0" max="14" step="0.01" data-process-measure="ph"') +
        field("°Brix fruta", "brixF", "number", 'min="0" max="100" step="0.01" data-process-measure="brixF"') +
        field("°Brix solución", "brixS", "number", 'min="0" max="100" step="0.01" data-process-measure="brixS"') +
        field("Clorito activo (ppm)", "clorito", "number", 'min="0" step="0.01" data-process-measure="clorito"') +
        '<p class="wide muted" id="poolMeasureHint">Seleccione la etapa para mostrar los controles de proceso correspondientes.</p>' +
        '<label class="wide">Fotografías (opcional)<input type="file" name="archivos" multiple accept="image/*" capture="environment"><small>Solo adjunte evidencia cuando aporte al seguimiento. No es requisito para completar la revisión diaria.</small></label>';
    }
    if (kind === "digital") {
      const key=f.dataset.formKey, spec=digitalForms[key];
      q("#poolDialogTitle").textContent=`${spec.code} · ${spec.title}`;
      if (key === "ppm") html += '<p class="wide muted">RG-CL-072 conserva Inicial / Chequeo / Recambio / Final. Los límites se evalúan según la etapa del proceso; no se aplica un único límite PPM a todas las piscinas.</p>';
      html += `<input type="hidden" name="formKey" value="${escape(key)}"><label>Piscina<select name="numero" required><option value="">Seleccione</option>${MASTER_POOL_IDS.map(p=>`<option ${p===selected?"selected":""}>${escape(p)}</option>`).join("")}</select></label>`;
      html += spec.fields.map(([label,name,type,opts])=>{
        if(type==="section") return `<h4 class="wide pool-form-section">${escape(label)}</h4>`;
        if(type==="select") return select(label,name,String(opts).split("|"));
        if(type==="date") return field(label,name,"date",`required max="${date()}" value="${date()}"`);
        if(type!=="number") return field(label,name,type,name==="observaciones"?'class="wide"':"");
        const pct=/^(c\d|r[A-Z0-9]|canela|amarillo|fueraColor|mancha|textura|frutaQuimico|burbuja|deformes|faltaColor|picadaPajaro|colorRojo)/.test(name)||["pediceloDeshidratado","dobles","pitting","cicatriz","golpeSol","hijuelos","sobremadura","heridaAbierta","deshidratadas","mediaLuna","pedicelo","sinPedicelo","pediceloCorto","deshidratada","partida","blanda","trozo","pudricion","aplastadas","machucada","doble","buena","defectos","variacionColor","danoMecanico","sobremadurez","danoInsecto","botritis","russet","partidas","hongos","machucon"].includes(name);
        const brix=["brix","brixS","brixF"].includes(name);
        const ppm=["so2","cal"].includes(name);
        const extra=ppm?'step="0.01"':name==="ph"?'min="0" max="14" step="0.01"':(pct||brix)?'min="0" max="100" step="0.01"':'step="0.01"';
        return field(label,name,type,extra);
      }).join("");
    }
    if (kind === "control")
      html +=
        select("Limpieza", "limpieza", [
          "Limpia",
          "Sucia",
          "Pendiente de limpieza",
        ]) +
        select("Tapa", "tapa", [
          "Íntegra y cerrada",
          "Abierta",
          "Rota",
          "Sin tapa",
        ]) +
        select("Solución cubre la fruta", "cobertura", [
          "Sí",
          "No",
          "No aplica",
        ]) +
        select("Estado / etapa actual de la fruta", "estadoFruta", PROCESS_STAGES) +
        field("Fecha inicio de esta etapa", "fechaEtapa", "date", `max="${date()}"`) +
        select("Relación de piscina", "relacion", ["Sin relación", "Piscina madre", "Piscina hija"]) +
        field("Piscina madre (si corresponde)", "piscinaMadre", "number", 'min="1" step="1"') +
        field("Piscinas hijas (si corresponde)", "piscinasHijas", "text", 'placeholder="Ej. 44, 45, 46"') +
        field("Acción / seguimiento solicitado", "accionSeguimiento", "text", 'placeholder="Ej. Revolver"') +
        select("Etapa de medición", "etapa", [
          "Inicial",
          "Chequeo",
          "Recambio",
          "Final",
        ]) +
        field("Clorito activo (ppm)", "clorito", "number", 'min="0" step="0.01"') +
        measurement
          .map(([label, name]) =>
            field(
              label,
              name,
              "number",
              `${["so2","cal"].includes(name) ? '' : 'min="0"'} step="0.01" ${name === "ph" ? 'max="14"' : ["brixF", "brixS", "pedicelo", "defectos"].includes(name) ? 'max="100"' : ""}`,
            ),
          )
          .join("");
    if (kind === "digital") html += '<div class="wide pool-ev"><span>Evidencia (opcional)</span><label class="pool-ev-btn">📷 Tomar foto<input type="file" name="archivosCam" accept="image/*" capture="environment" multiple hidden></label><label class="pool-ev-btn">📎 Subir planilla o imagen<input type="file" name="archivos" accept="image/*,.pdf,.xlsx,.xls" multiple hidden></label><small class="pool-ev-n" aria-live="polite"></small></div>';
    if (kind === "photos") html += '<label class="wide">Fotografías (opcional)<input type="file" name="archivos" multiple accept="image/*" capture="environment"><small>Puede tomar varias fotos. La ausencia de foto no bloquea el registro ni marca la piscina como pendiente.</small></label>';
    if (kind === "closeLoad")
      html +=
        '<p class="wide">Confirme el vaciado completo. La carga y todos sus controles permanecerán en el historial.</p><label class="wide">Confirmación<select name="vacia" required><option value="">Seleccione</option><option>Sí, la piscina quedó sin fruta</option></select></label>';
    html +=
      field(
        "Realizado por",
        "responsable",
        "text",
        `required value="${escape(api.user()?.displayName || "")}"`,
      ) +
      `<label class="wide">Observaciones<textarea name="observaciones" ${kind === "closeLoad" ? "required" : ""}></textarea></label>`;
    if (kind === "control")
      html +=
        '<label class="wide">Fotografías y archivos completados<input type="file" name="archivos" multiple accept="image/*,.xlsx,.xls,.pdf,.doc,.docx"><small>Los originales se conservan sin modificaciones.</small></label>';
    html +=
      '<p id="poolFormError" class="wide" role="alert"></p><div class="row wide"><button class="primary" type="submit">Guardar</button><button class="secondary" type="button" data-action="close">Cancelar</button></div>';
    f.innerHTML = html;
    if (kind === "daily") {
      const stage = f.elements.estadoFruta;
      const applyStage = () => {
        const allowed = new Set(measurementProfile(stage.value));
        f.querySelectorAll("[data-process-measure]").forEach((input) => {
          const show = allowed.has(input.dataset.processMeasure);
          input.closest("label").style.display = show ? "" : "none";
          if (!show) input.value = "";
        });
        const hint = f.querySelector("#poolMeasureHint");
        if (hint) hint.textContent = allowed.size ? "Controles para esta etapa: " + [...allowed].map((x)=>measurementLabel[x]).join(" · ") : "Esta etapa no tiene mediciones químicas configuradas en la revisión rápida.";
      };
      stage.onchange = applyStage;
      applyStage();
    }
    if (kind === "load")
      f.elements.recepcion.onchange = () => {
        const r = receps.find((x) => x.id === f.elements.recepcion.value);
        f.elements.productor.value = r?.proveedor || "";
        f.elements.lote.value = r?.lote || "";
      };
    f.dataset.editId = "";
    if (kind === "digital" && editPrefill) {
      const { ev, pool: pp } = editPrefill; editPrefill = null;
      f.dataset.editId = ev.id;
      if (f.elements.numero) f.elements.numero.value = pp || "";
      for (const [k, v] of Object.entries(ev.data || {})) { const el = f.elements[k]; if (el && typeof v !== "object" && el.type !== "file") el.value = v; }
      const h = f.querySelector("h2,h3"); if (h) h.textContent = "Corregir: " + h.textContent;
    }
    q("#poolDialog").querySelectorAll(".pool-ev input").forEach((i)=>i.onchange=()=>{const n=[...q("#poolDialog").querySelectorAll(".pool-ev input")].reduce((t,x)=>t+(x.files?.length||0),0);q("#poolDialog").querySelector(".pool-ev-n").textContent=n?`${n} archivo(s) listo(s) para guardar`:"";});
    q("#poolDialog").showModal();
  }
  q("#poolForm").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.currentTarget,
      button = e.submitter;
    button.disabled = true;
    q("#poolFormError").textContent = "";
    try {
      const kind = f.dataset.kind,
        data = Object.fromEntries(
          [...new FormData(f)].filter(([, v]) => typeof v === "string"),
        ),
        current = activeLoads(selected),
        files = [...(f.elements.archivos?.files || []), ...(f.elements.archivosCam?.files || [])];
      let pool = selected,
        load = current[0]?.id || "";
      if (kind === "output") {
        if (!selected || !current.length) throw Error("La piscina no tiene una carga activa.");
        const ingreso = Number(current[0].data.kilos || 0);
        const salida = Number(data.kilosSalida || 0);
        const salidasPrevias = rows(selected).filter((e)=>e.kind==="output" && e.load===current[0].id).reduce((a,e)=>a+Number(e.data.kilosSalida||0),0);
        const salidaAcumulada = salidasPrevias + salida;
        if (!Number.isFinite(salida) || salida < 0) throw Error("Ingrese un peso de salida válido.");
        if (ingreso && salidaAcumulada > ingreso && !confirm(`La salida acumulada (${salidaAcumulada} kg) supera el peso de ingreso (${ingreso} kg). ¿Guardar igualmente?`)) throw Error("Salida no registrada.");
        data.kilosIngreso = String(ingreso || "");
        data.salidaAcumuladaKg = String(salidaAcumulada);
        data.diferenciaKg = ingreso ? String(ingreso - salidaAcumulada) : "";
        data.diferenciaPct = ingreso ? String(((ingreso - salidaAcumulada) / ingreso) * 100) : "";
        await save("output", selected, data, [], current[0].id);
        q("#poolDialog").close();
        render();
        return;
      }
      if (kind === "transition") {
        if (!selected || !activeLoads(selected).length) throw Error("Seleccione una piscina activa.");
        if (!data.estadoFruta) throw Error("Seleccione la nueva etapa.");
        const mother = String(data.piscinaMadre || "").trim();
        const children = String(data.piscinasHijas || "").split(",").map((x) => String(Number(x.trim()))).filter((x) => x && x !== "NaN");
        if (mother && mother === selected) throw Error("Una piscina no puede ser su propia piscina madre.");
        if (children.includes(selected)) throw Error("Una piscina no puede ser su propia hija.");
        if (mother && children.length) throw Error("Registre la piscina como madre o como hija, no ambas relaciones en el mismo cambio.");
        if (data.relacion === "Piscina hija" && !mother) throw Error("Indique la piscina madre.");
        if (data.relacion === "Piscina madre" && !children.length) throw Error("Indique al menos una piscina hija.");
        if (mother && !MASTER_POOL_SET.has(mother)) throw Error("La piscina madre debe ser una piscina del 1 al 111.");
        for (const child of children) if (!MASTER_POOL_SET.has(child)) throw Error(`La piscina hija ${child} debe estar entre 1 y 100.`);
        data.piscinasHijas = children.join(", ");
        await save("control", selected, data, [], activeLoads(selected)[0]?.id || "");
        if (mother) {
          const md = latestControl(mother)?.data || {};
          const existing = String(md.piscinasHijas || "").split(",").map((x)=>x.trim()).filter(Boolean);
          if (!existing.includes(selected)) existing.push(selected);
          await save("control", mother, { fecha:data.fecha, estadoFruta:md.estadoFruta||"", fechaEtapa:md.fechaEtapa||"", relacion:"Piscina madre", piscinasHijas:existing.join(", "), observaciones:`Vinculación automática: piscina ${selected} registrada como hija.`, responsable:data.responsable }, [], activeLoads(mother)[0]?.id || "");
        }
        for (const child of children) {
          const cd = latestControl(child)?.data || {};
          await save("control", child, { fecha:data.fecha, estadoFruta:cd.estadoFruta||"", fechaEtapa:cd.fechaEtapa||"", relacion:"Piscina hija", piscinaMadre:selected, observaciones:`Vinculación automática: proviene de piscina madre ${selected}.`, responsable:data.responsable }, [], activeLoads(child)[0]?.id || "");
        }
        q("#poolDialog").close();
        render();
        return;
      }
      if (kind === "daily") {
        const pools = [...f.querySelectorAll('input[name="dailyPools"]:checked')].map((x) => x.value);
        if (!pools.length) throw Error("Seleccione al menos una piscina activa.");
        if (files.length && pools.length > 1) throw Error("Para adjuntar fotografías, revise una piscina a la vez. La foto debe quedar vinculada a la piscina correcta.");
        delete data.dailyPools;
        for (const p of pools) {
          const currentLoad = activeLoads(p)[0]?.id || "";
          const previous = latestControl(p)?.data || {};
          const merged = { ...data, tipoControl: "revision-diaria" };
          if (!merged.estadoFruta) merged.estadoFruta = previous.estadoFruta || "";
          if (!merged.fechaEtapa) merged.fechaEtapa = previous.fechaEtapa || "";
          const dailyFiles = pools.length === 1 ? files : [];
          await save("control", p, merged, dailyFiles, currentLoad);
        }
        selected = pools.at(-1) || "";
        q("#poolDialog").close();
        render();
        return;
      }
      if (kind === "digital") {
        pool=String(data.numero); delete data.numero; if(f.dataset.editId){data.reemplaza=f.dataset.editId;data.corregidoEl=new Date().toISOString();} data.formKey=f.dataset.formKey; data.formCode=digitalForms[f.dataset.formKey]?.code||""; data.formTitle=digitalForms[f.dataset.formKey]?.title||"";
        for(const [name,value] of Object.entries(data)){
          if(value==="" || !f.elements[name] || f.elements[name].type!=="number") continue;
          const n=Number(value), min=f.elements[name].min!==""?Number(f.elements[name].min):null, max=f.elements[name].max!==""?Number(f.elements[name].max):null;
          if(!Number.isFinite(n) || (min!==null&&n<min) || (max!==null&&n>max)) throw Error(`Valor fuera de rango en ${name}.`);
        }
      }
      if (kind === "new") {
        pool = String(Number(data.numero));
        if (!MASTER_POOL_SET.has(pool))
          throw Error("La piscina debe estar entre 1 y 100; el maestro físico es fijo.");
        if (poolIds().includes(pool))
          throw Error("Esta piscina ya está registrada.");
      }
      if (kind === "load" && current.length)
        throw Error("La piscina ya tiene una carga activa.");
      if ((kind === "control" || kind === "closeLoad") && current.length > 1) {
        if (!current.some((x) => x.id === data.carga))
          throw Error("Seleccione a qué carga corresponde.");
        load = data.carga;
      }
      delete data.carga;
      if (kind === "closeLoad" && !current.length)
        throw Error("La piscina no tiene cargas activas.");
      if (kind === "load") {
        const r = api.receptions().find((x) => x.id === data.recepcion);
        if (!r || ["Anulado", "Rechazado", "Bloqueado"].includes(r.estado))
          throw Error("La recepción ya no está disponible.");
        data.productor = r.proveedor;
        data.lote = r.lote;
        const previous = events.filter((x) => x.kind === "load" && x.data.recepcion === r.id);
        if (previous.length) {
          const total = previous.reduce((a, x) => a + Number(x.data.kilos || 0), 0);
          // No se compara con la cantidad recibida: la recepción no declara su unidad.
          if (!confirm(`Esta recepción ya fue cargada ${previous.length} vez/veces (${total} kg en total, piscina(s) ${[...new Set(previous.map((x) => x.pool))].join(", ")}). ¿Registrar otra carga?`))
            throw Error("Carga no registrada.");
        }
      }
      await save(
        { new: "pool", closeLoad: "close", photos: "photo", digital: "digital" }[kind] || kind,
        pool,
        data,
        files,
        load,
      );
      selected = pool;
      q("#poolDialog").close();
      render();
    } catch (error) {
      q("#poolFormError").textContent = error.message;
    } finally {
      button.disabled = false;
    }
  };
  host.onclick = async (e) => {
    const target = e.target.closest("button");
    if (!target) return;
    if (target.dataset.dailyPool) {
      openDailyReview(target.dataset.dailyPool);
      return;
    }
    if (target.dataset.poolTab) {
      showPoolTab(target.dataset.poolTab);
      return;
    }
    if (target.dataset.pool) {
      selected = target.dataset.pool;
      showPoolTab("piscinas");
      await detail(selected);
      q("#poolDetail")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (target.dataset.photo) {
      q("#poolPhotoImage").src = target.dataset.photo;
      q("#poolPhoto").showModal();
      return;
    }
    if (target.dataset.retireEvidence) {
      const event=events.find(x=>x.id===target.dataset.retireEvidence),file=event?.files?.find(x=>String(x.id||x.localPhotoId||"")===String(target.dataset.fileId||""));if(!event||!file)return;
      const reason=prompt("Motivo de retiro de la evidencia:");if(reason===null)return;if(reason.trim().length<5)return alert("Ingrese un motivo de corrección claro.");
      if(!confirm("¿Retirar esta evidencia? El evento original no se modificará y la corrección quedará en la trazabilidad."))return;
      try{await api.retireEvidence?.(event.id,file,reason.trim());await save("evidence_correction",event.pool,{action:"retire",sourceEventId:event.id,fileId:file.id||file.localPhotoId||"",fileName:file.name||"",reason:reason.trim()},[],event.load||"");selected=event.pool;await detail(selected)}catch(error){alert(error.message||String(error))}
      return;
    }
    if (target.dataset.photoPool) {
      if (!owner) return message("Inicie sesión para registrar.");
      selected = target.dataset.photoPool;
      detail(selected);
      dialog("photos");
      return;
    }
    const action = target.dataset.action;
    if (action === "focus-master") {
      showPoolTab("resumen");
      q("#poolDailyReview").scrollIntoView({ behavior: "smooth", block: "start" });
      q('#poolDailyGrid input:not(:checked)')?.focus({ preventScroll: true });
    }
    else if (action === "close") q("#poolDialog").close();
    else if (action === "closePhoto") q("#poolPhoto").close();
    else if (action === "sync") void sync();
    else if (action === "output") { if(!owner)return message("Inicie sesión para registrar."); if(!selected)return message("Seleccione una piscina."); dialog("output"); }
    else if (action === "transition") { if(!owner)return message("Inicie sesión para registrar."); if(!selected)return message("Seleccione una piscina."); dialog("transition"); }
    else if (action === "daily") { if(!owner)return message("Inicie sesión para registrar."); dialog("daily"); }
    else if (action === "digital") { if(!owner)return message("Inicie sesión para registrar."); dialog("digital",target.dataset.form); }
    else if (action === "photos") { if(!owner)return message("Inicie sesión para registrar."); if(!selected)return message("Seleccione una piscina."); dialog("photos"); }
    else if (action === "dictarRevision") { if(!owner)return message("Inicie sesión para registrar."); openDictadoRevision(); }
    else if (action === "summary") {
      const active = poolIds().filter((p) => activeLoads(p).length);
      const reviewed = active.filter((p)=>latestControl(p)?.data.fecha===date());
      const pendingToday = active.filter((p)=>latestControl(p)?.data.fecha!==date());
      const day = date(), byPool = new Map();
      for (const e of events.filter((e) => isReviewEventForDay(e, day)).sort((a, b) => String(a.at || "").localeCompare(String(b.at || "")))) byPool.set(String(e.pool), e);
      const condOf = (e) => Array.isArray(e?.data?.condiciones) ? e.data.condiciones : String(e?.data?.condicion || "").split(" · ").filter(Boolean);
      const grupos = new Map(); for (const [p, e] of byPool) for (const c of condOf(e)) { if (!grupos.has(c)) grupos.set(c, []); grupos.get(c).push(Number(p)); }
      const pendientes = MASTER_POOL_IDS.filter((p) => !byPool.has(p));
      const text = [
        "*Revisión diaria de piscinas* · " + day,
        `Revisadas: ${byPool.size} de ${MASTER_POOL_IDS.length} · Pendientes: ${pendientes.length}`,
        "",
        ...DAILY_POOL_CONDITIONS.filter((c) => grupos.has(c)).map((c) => `• ${c} (${grupos.get(c).length}): ${grupos.get(c).sort((a, b) => a - b).join(", ")}`),
        ...(pendientes.length && pendientes.length < MASTER_POOL_IDS.length ? ["", `Pendientes: ${pendientes.join(", ")}`] : []),
        "",
        `Piscinas activas: ${active.length} · Con control técnico hoy: ${reviewed.length} · Sin control hoy: ${pendingToday.length}`,
        ...active.map((p) => {
          const c = latestControl(p);
          if (!c || c.data.fecha !== date()) return `Piscina ${p}: pendiente de revisión hoy`;
          const d = daysBetween(c.data.fechaEtapa);
          return `Piscina ${p}: ${c.data.estadoFruta || "estado sin registrar"}${d !== null ? ` · ${d} día(s) en etapa` : ""}${c.data.accionSeguimiento ? ` · Acción: ${c.data.accionSeguimiento}` : ""}. ${c.data.observaciones || ""}`;
        }),
      ].join("\n");
      q("#poolDialogTitle").textContent = "Resumen diario para WhatsApp";
      q("#poolForm").innerHTML = '<label class="wide">Resumen<textarea id="poolSummary" rows="14" readonly></textarea></label><div class="row wide"><button type="button" class="primary" data-action="whatsapp">Enviar por WhatsApp</button><button type="button" class="secondary" data-action="close">Cerrar</button></div>';
      q("#poolSummary").value = text;
      q("#poolDialog").showModal();
    } else if (action === "whatsapp") {
      const summary = q("#poolSummary")?.value || "";
      if (summary) void shareToWhatsApp(summary);
    } else if (action === "sharePool") {
      if (!selected) return message("Seleccione una piscina.");
      const p = selected, today = date();
      const review = rows(p).filter((e) => e.kind === "daily_review" && e.data?.fecha === today).at(-1) || null;
      const retired = retiredEvidenceIds();
      const recentFiles = rows(p).slice().reverse().filter((e) => (e.files || []).length).slice(0, 3)
        .flatMap((e) => (e.files || []).filter((f) => !retired.has(String(f.id || f.localPhotoId || "")) && String(f.type || "").startsWith("image/")));
      const blobs = [];
      for (const f of recentFiles.slice(0, 4)) {
        if (f.blob) blobs.push(f.blob);
        else if (navigator.onLine && api.download && (f.storageRef || f.driveFileId || f.storagePath)) {
          try { blobs.push(await api.download(f.storageRef||f.storagePath)); } catch {}
        }
      }
      const text = formatPoolShare({ pool: p, day: today, loads: activeLoads(p).map((e) => e.data || {}), control: latestControl(p) || null, review, attention: attentionFor(p), photos: blobs.length });
      const result = await shareToWhatsApp(text, blobs);
      if (result === "link-sin-fotos") message("Desde el computador WhatsApp solo recibe el texto. Para enviar también las fotos, comparta desde el celular.");
    } else if (["new", "load", "control", "closeLoad"].includes(action)) {
      if (!owner) return message("Inicie sesión para registrar.");
      dialog(action);
    }
  };
  q("#poolSearch").oninput = (e) => {
    filter = e.target.value;
    render();
  };
  q("#poolFilter").onchange = (e) => {
    state = e.target.value;
    render();
  };
  window.addEventListener("online", () => void sync());
  setInterval(() => {
    if (api.user()?.uid !== owner) void refreshSession();
    else if (navigator.onLine && !q("#poolDialog").open) void sync();
  }, 30000);
  return {
    summary: () => lastSum,
    refresh: refreshSession,
    sync,
    pending: () => events.filter((e) => !e.synced).length,
    trace: (term) => {
      const qterm=String(term||"").trim().toLowerCase();if(!qterm)return [];
      const matched=events.filter(e=>[e.pool,e.load,e.data?.lote,e.data?.loteInterno,e.data?.loteExterno,e.data?.productor,e.data?.producto,e.data?.piscinaMadre,e.data?.piscinasHijas].join(" ").toLowerCase().includes(qterm));
      const pools=[...new Set(matched.map(e=>String(e.pool||"")).filter(Boolean))];
      const related=new Set(pools);
      for(const p of pools){const g=genealogy(p);if(g.mother)related.add(g.mother);g.children.forEach(x=>related.add(x))}
      return [...related].map((pool) => {
        const rowsPool = rows(pool);
        const loads = rowsPool.filter((e) => e.kind === "load");
        const controls = rowsPool.filter((e) => e.kind === "control");
        const outputs = rowsPool.filter((e) => e.kind === "output");
        const g = genealogy(pool);
        return {
          pool,
          mother: g.mother,
          children: g.children,
          loads: loads.map((e) => ({
            id: e.id,
            lote: e.data?.lote || "",
            productor: e.data?.productor || "",
            kilos: e.data?.kilos || "",
            fecha: e.data?.fecha || e.at?.slice(0, 10) || "",
          })),
          stage: controls.at(-1)?.data?.estadoFruta || "",
          lastControl: controls.at(-1)?.data?.fecha || "",
          outputs: outputs.map((e) => ({
            kilos: e.data?.kilosSalida || "",
            fecha: e.data?.fecha || e.at?.slice(0, 10) || "",
          })),
        };
      });
    },
  };
}