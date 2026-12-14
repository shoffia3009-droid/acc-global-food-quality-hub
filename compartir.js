// 12-12-2026 · Compartir un registro guardado por WhatsApp (gratis, sin servicios externos).
// Celular: abre el menú «Compartir» del sistema; la persona elige WhatsApp, el chat y confirma.
// Computador: abre WhatsApp (web o escritorio) con el texto; la persona elige el chat y envía.
// Nada se envía solo.
export async function compartirWhatsApp(texto, archivos = [], nav = globalThis.navigator, abrir = (u) => globalThis.open(u, '_blank', 'noopener')) {
  const files = archivos.filter(Boolean);
  try {
    if (files.length && nav?.canShare?.({ files })) { await nav.share({ files, text: texto }); return 'archivos'; }
    if (/Android|iPhone|iPad|iPod/i.test(nav?.userAgent || '') && nav?.share) { await nav.share({ text: texto }); return 'texto'; }
  } catch (e) { if (e?.name === 'AbortError') return 'cancelado'; }
  abrir('https://wa.me/?text=' + encodeURIComponent(texto));
  return 'enlace';
}
