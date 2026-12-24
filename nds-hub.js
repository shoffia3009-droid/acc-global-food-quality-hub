import { mountNsc } from './nsc-proceso.js?v=20261224-s32';
import { mountNcc } from './ncc-proceso.js?v=20261224-s32';
// 24-12-2026 · Módulo APARTE para Nueces del Sur (pedido de Cristina): su propio espacio, separado de nuestros procesos.
// Muestra solo lo marcado como Mandante = NDS. En solo lectura: es el mismo espacio que verán Marcos y Rodrigo.
// Reutiliza los módulos NSC y NCC en modo cliente (solo lectura). Despachos y Laboratorio: siguientes etapas.

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const TABS = [
  { k: 'ncc', label: 'Nuez con cáscara', icon: '◍' },
  { k: 'nsc', label: 'Nuez sin cáscara', icon: '◒' },
  { k: 'desp', label: 'Despachos', icon: '🚚' },
  { k: 'lab', label: 'Laboratorio', icon: '⚗' }
];

export function mountNdsHub(host, api) {
  host.innerHTML = `<div class="nds" id="ndsRoot">
    <header class="nds-brand">
      <div class="nds-mark">
        <span class="nds-logo" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="nds-name"><b>NUECES DEL SUR</b><small>Portal de calidad · ACC Global Food</small></span>
      </div>
      <div class="nds-note">Solo lo de Nueces del Sur · en vivo</div>
    </header>
    <nav class="nds-tabs" role="tablist" aria-label="Secciones de Nueces del Sur">
      ${TABS.map((t, i) => `<button type="button" role="tab" data-tab="${t.k}" class="${i ? '' : 'on'}" aria-selected="${i ? 'false' : 'true'}"><span>${t.icon}</span>${esc(t.label)}</button>`).join('')}
    </nav>
    <div class="nds-panels">
      ${TABS.map((t, i) => `<section class="nds-panel${i ? '' : ' on'}" data-panel="${t.k}"></section>`).join('')}
    </div>
  </div>`;

  const panel = (k) => host.querySelector(`[data-panel="${k}"]`);
  const mods = {}; // módulos ya montados (perezoso)
  let tab = 'ncc';

  // Cada pestaña reusa el módulo correspondiente en SOLO LECTURA (cliente), con los datos filtrados a NDS.
  function ensure(k) {
    if (mods[k]) return mods[k];
    if (k === 'ncc') mods[k] = mountNcc(panel(k), cliApi(api.pullNcc));
    else if (k === 'nsc') mods[k] = mountNsc(panel(k), cliApi(api.pullNsc));
    else if (k === 'desp') { panel(k).innerHTML = soon('Despachos', 'Aquí verás los despachos de Nueces del Sur, en vivo. Lo activo en la siguiente etapa.'); mods[k] = { refresh() {} }; }
    else if (k === 'lab') { panel(k).innerHTML = soon('Laboratorio', 'Aquí verás los resultados de laboratorio de Nueces del Sur. Lo activo en la siguiente etapa.'); mods[k] = { refresh() {} }; }
    return mods[k];
  }
  const cliApi = (pull) => ({
    cliente: true,
    user: api.user,
    canWrite: () => false,
    pull,
    download: api.download,
    getApp: api.getApp
  });
  const soon = (t, s) => `<div class="nds-soon"><span class="nds-logo big"><i></i><i></i><i></i></span><h3>${esc(t)} de Nueces del Sur</h3><p>${esc(s)}</p></div>`;

  function show(k) {
    tab = k;
    host.querySelectorAll('[data-tab]').forEach((b) => { const on = b.dataset.tab === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    host.querySelectorAll('[data-panel]').forEach((p) => p.classList.toggle('on', p.dataset.panel === k));
    ensure(k).refresh?.();
  }
  host.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => show(b.dataset.tab));

  return {
    refresh: () => { ensure(tab).refresh?.(); },
    summary: () => { try { return mods.ncc?.summary?.() || null; } catch { return null; } }
  };
}
