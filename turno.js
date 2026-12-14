// 12-12-2026 · Barra del turno para los procesos (mismo diseño que Cereza congelada):
// pasos en el orden del turno, qué toca ahora y las acciones de cada paso a un toque.
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * @param {{pasos:{k:string,label:string,info?:string,bad?:boolean,acciones?:{id:string,label:string,primary?:boolean,attrs?:string}[]}[], activo?:string, ahora?:{t:string,bad?:boolean}}} o
 * Cada acción se dibuja como botón con data-tu="id" (más atributos extra si se dan), para que el módulo la conecte.
 */
export function turnoHtml({ pasos, activo, ahora }) {
  const act = pasos.find((p) => p.k === activo) || pasos[0];
  return `<div class="tu" role="region" aria-label="Turno">
    <nav class="tu-steps" aria-label="Pasos del turno">${pasos.map((p, i) => `<button type="button" data-tu-step="${esc(p.k)}" class="${p.k === act.k ? 'on' : ''} ${p.bad ? 'bad' : ''}" ${p.k === act.k ? 'aria-current="step"' : ''}><i>${i + 1}</i><b>${esc(p.label)}</b><small>${esc(p.info || '')}</small></button>`).join('')}</nav>
    ${ahora ? `<p class="tu-now ${ahora.bad ? 'bad' : ''}"><b>Ahora:</b> ${esc(ahora.t)}</p>` : ''}
    ${act.acciones?.length ? `<div class="tu-acts">${act.acciones.map((a) => `<button type="button" class="${a.primary ? 'tu-main' : 'tu-btn'}" data-tu="${esc(a.id)}"${a.primary ? ' data-fab' : ''} ${a.attrs || ''}>${esc(a.label)}</button>`).join('')}</div>` : ''}
  </div>`;
}

/** Conecta los pasos (cambia el paso activo) y las acciones del turno. */
export function bindTurno(root, { onStep, acciones }) {
  root.querySelectorAll('[data-tu-step]').forEach((b) => b.onclick = () => onStep(b.dataset.tuStep));
  root.querySelectorAll('[data-tu]').forEach((b) => { const fn = acciones[b.dataset.tu]; if (fn) b.onclick = (e) => fn(e, b); });
}
