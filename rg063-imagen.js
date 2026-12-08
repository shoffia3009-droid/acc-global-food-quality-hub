// Informe de recepción de almendra (RG-CL-063) como imagen PNG, para compartir por WhatsApp.
// Se dibuja en un canvas: funciona sin internet y no depende de librerías externas.
const INK = '#17191b', MUT = '#837d71', LINE = '#e7e2d6', SOFT = '#faf8f3', Y = '#F2B705', OK = '#2f7d32', OKBG = '#e8f4e8', BAD = '#c92a2a', BADBG = '#fff1f1';
const FONT = '"DM Sans", Archivo, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const LEVES = [['gemelas', 'Gemelas'], ['deshidratadaLeve', 'Deshidratada leve'], ['goma', 'Goma'], ['puntaGoma', 'Punta goma'], ['fueraDeColor', 'Fuera de color'], ['mancha', 'Mancha'], ['mezclaVariedad', 'Mezcla de variedad'], ['rayadas', 'Rayadas'], ['partidas', 'Partidas']];
const GRAVES = [['deshidratadaGrave', 'Deshidratada grave'], ['hongoInactivo', 'Hongo inactivo'], ['hongoActivo', 'Hongo activo'], ['danoInsecto', 'Daño de insecto'], ['rancidez', 'Rancidez']];
const INSECTO = [['danoInsectoTela', 'Tela'], ['danoInsectoChicharo', 'Chícharo'], ['danoInsectoOrificio', 'Orificio']];

const n = (v) => { if (v === null || v === undefined || String(v).trim() === '') return null; const x = Number(String(v).replace(',', '.')); return Number.isFinite(x) ? x : null; };
const pct = (v) => { const x = n(v); return x === null ? '—' : `${x.toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} %`; };
const num1 = (v) => { const x = n(v); return x === null ? '—' : x.toLocaleString('es-CL', { maximumFractionDigits: 1 }); };
const dmy = (s) => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : (s || '—'); };

function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function fit(c, text, max) { let t = String(text ?? ''); if (c.measureText(t).width <= max) return t; while (t.length > 1 && c.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; }
function wrap(c, text, max) { const words = String(text || '').split(/\s+/); const lines = []; let line = ''; for (const w of words) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > max && line) { lines.push(line); line = w; } else line = t; } if (line) lines.push(line); return lines; }
async function bitmap(blob) { try { return await createImageBitmap(blob); } catch { return await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = URL.createObjectURL(blob); }); } }

export async function rg063ImageReport(r, photoBlobs = []) {
  try { await document.fonts?.ready; } catch {}
  const W = 1080, P = 48, IW = W - P * 2;
  const photos = (await Promise.all(photoBlobs.map(bitmap))).filter(Boolean);
  const obs = [r.observacionesFila, r.observacion].filter((x) => String(x || '').trim()).join(' · ');
  const meas = document.createElement('canvas').getContext('2d'); meas.font = `500 22px ${FONT}`;
  const obsLines = obs ? wrap(meas, obs, IW - 40).slice(0, 6) : [];
  const rows = Math.max(LEVES.length, GRAVES.length + INSECTO.length);
  // Fotos en filas parejas, sin recortar: horizontales de a 2 y verticales de a 3; cada fila llena el ancho.
  const GAP = 16, land = photos.filter((im) => im.width >= im.height), port = photos.filter((im) => im.width < im.height);
  const rowsOf = (list, k) => Array.from({ length: Math.ceil(list.length / k) }, (_, i) => list.slice(i * k, i * k + k));
  const placed = []; let photosH = 0;
  for (const rowIms of [...rowsOf(land, 2), ...rowsOf(port, 3)]) {
    const sumAR = rowIms.reduce((t, im) => t + im.width / im.height, 0), full = rowIms.length >= (rowIms[0].width >= rowIms[0].height ? 2 : 3);
    const h = Math.round(full ? (IW - GAP * (rowIms.length - 1)) / sumAR : Math.min(420, (IW - GAP * 2) / 3 / (rowIms[0].width / rowIms[0].height)));
    let x = 0; for (const im of rowIms) { const w = Math.round(h * im.width / im.height); placed.push({ im, x, y: photosH, w, h }); x += w + GAP; }
    photosH += h + GAP;
  }
  const H = 210 + 230 + 150 + 70 + rows * 46 + 70 + (photos.length ? 64 + photosH : 0) + (obsLines.length ? 70 + obsLines.length * 32 : 0) + 170;
  const cv = document.createElement('canvas'); const S = 2; cv.width = W * S; cv.height = H * S;
  const c = cv.getContext('2d'); c.scale(S, S); c.textBaseline = 'alphabetic';
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);

  // Encabezado negro con el código de la planilla
  c.fillStyle = INK; c.fillRect(0, 0, W, 180);
  c.fillStyle = Y; rr(c, P, 44, 92, 74, 12); c.fill();
  c.fillStyle = INK; c.font = `800 34px ${FONT}`; c.fillText('acc', P + 16, 92);
  c.fillStyle = Y; c.font = `800 15px ${FONT}`; c.fillText('ACC GLOBAL FOOD · CONTROL DE CALIDAD', P + 120, 66);
  c.fillStyle = '#fff'; c.font = `800 33px ${FONT}`; c.fillText('Recepción almendra sin cáscara', P + 120, 106);
  c.fillStyle = '#bdb7aa'; c.font = `500 20px ${FONT}`; c.fillText(fit(c, `${r.productor || 'Productor sin indicar'} · ${dmy(r.fecha)}`, 520), P + 120, 138);
  const bx = W - P - 230; c.strokeStyle = '#3a3d41'; c.lineWidth = 1.5; rr(c, bx, 36, 230, 108, 12); c.stroke();
  [['Código', 'RG-CL-063'], ['Versión', '3'], ['Fecha', '08-12-2026']].forEach(([l, v], i) => { c.fillStyle = '#8f897d'; c.font = `700 15px ${FONT}`; c.fillText(l, bx + 16, 66 + i * 30); c.fillStyle = i ? '#e8e3d8' : Y; c.font = `${i ? 700 : 900} ${i ? 16 : 18}px ${FONT}`; c.fillText(v, bx + 100, 66 + i * 30); });
  // Identificación
  let y = 210;
  const condTxt = { A: 'A · Aprobado', R: 'R · Rechazado' }[String(r.condicion || '').toUpperCase()] || '—';
  const ids = [['Condición', condTxt], ['Lote', r.lote], ['Producto', r.producto || 'Almendra sin cáscara'], ['Variedad', r.variedad], ['Calibre', r.calibre], ['Mercado', r.mercado === 'exportacion' ? 'Exportación' : r.mercado === 'nacional' ? 'Mercado nacional' : r.mercado]];
  const cwid = IW / 3;
  ids.forEach(([l, v], i) => { const x = P + (i % 3) * cwid, yy = y + Math.floor(i / 3) * 86; c.fillStyle = MUT; c.font = `800 14px ${FONT}`; c.fillText(l.toUpperCase(), x, yy + 18);
    const isCond = l === 'Condición', cu = String(r.condicion || '').toUpperCase();
    c.fillStyle = isCond ? (cu === 'A' ? OK : cu === 'R' ? BAD : INK) : INK; c.font = `${isCond ? 900 : 700} 26px ${FONT}`; c.fillText(fit(c, v || '—', cwid - 24), x, yy + 54); });
  y += 190; c.fillStyle = LINE; c.fillRect(P, y, IW, 1); y += 30;

  // Indicadores
  const hum = n(r.humedadPepa), humOk = hum === null ? null : hum >= 5 && hum <= 6;
  const k = [
    ['Humedad pepa', pct(r.humedadPepa), hum === null ? 'Tolerancia 5–6 %' : humOk ? 'Dentro de 5–6 %' : 'Fuera de 5–6 %', humOk === false],
    ['Unidades en 100 g', num1(r.unidades100g), (r.lect100 || []).length > 1 ? (r.lect100 || []).join(' · ') : 'unid/100 g', false],
    ['Unidades por onza', num1(r.unidadesOnza), (r.lectOnza || []).length > 1 ? (r.lectOnza || []).join(' · ') : 'unid/oz', false],
    ['Total defectos', pct(r.totalDefectos), 'leves + graves', false],
  ];
  const kw = (IW - 36) / 4;
  k.forEach(([l, v, sub, warn], i) => {
    const x = P + i * (kw + 12), main = i === 3;
    c.fillStyle = main ? INK : warn ? BADBG : SOFT; rr(c, x, y, kw, 120, 16); c.fill();
    c.fillStyle = main ? '#bdb7aa' : MUT; c.font = `800 13px ${FONT}`; c.fillText(l.toUpperCase(), x + 18, y + 30);
    c.fillStyle = main ? Y : warn ? BAD : INK; c.font = `900 36px ${FONT}`; c.fillText(fit(c, v, kw - 30), x + 18, y + 76);
    c.fillStyle = main ? '#bdb7aa' : warn ? BAD : MUT; c.font = `600 14px ${FONT}`; if (c.measureText(sub).width > kw - 30) c.font = `600 12px ${FONT}`; c.fillText(fit(c, sub, kw - 30), x + 18, y + 104);
  });
  y += 150;

  // Defectos: leves | graves (+ desglose de insecto)
  const colW = (IW - 24) / 2;
  const head = (x, t) => { c.fillStyle = INK; rr(c, x, y, colW, 50, 12); c.fill(); c.fillStyle = Y; c.font = `900 18px ${FONT}`; c.fillText(t, x + 18, y + 32); };
  head(P, 'DEFECTOS LEVES'); head(P + colW + 24, 'DEFECTOS GRAVES');
  y += 70;
  const row = (x, yy, label, v, sub = false) => {
    c.fillStyle = sub ? MUT : INK; c.font = `${sub ? 600 : 600} ${sub ? 19 : 21}px ${FONT}`; c.fillText((sub ? '↳ ' : '') + label, x + (sub ? 34 : 18), yy + 28);
    const has = n(v) !== null && n(v) > 0; c.font = `${has ? 800 : 500} ${sub ? 19 : 21}px ${FONT}`; c.fillStyle = has ? (sub ? '#5f5a50' : INK) : '#b9b4a8'; const t = pct(v); c.fillText(t, x + colW - 18 - c.measureText(t).width, yy + 28);
    c.fillStyle = '#f0ece3'; c.fillRect(x + 12, yy + 42, colW - 24, 1);
  };
  LEVES.forEach(([key, l], i) => row(P, y + i * 46, l, r[key]));
  let gi = 0; GRAVES.forEach(([key, l]) => { row(P + colW + 24, y + gi * 46, l, r[key]); gi++; if (key === 'danoInsecto') INSECTO.forEach(([k2, l2]) => { row(P + colW + 24, y + gi * 46, l2, r[k2], true); gi++; }); });
  y += rows * 46 + 20;
  c.fillStyle = SOFT; rr(c, P, y, IW, 50, 12); c.fill();
  c.fillStyle = MUT; c.font = `700 18px ${FONT}`; c.fillText(`Impurezas: ${r.impurezas || '0'}   ·   Materia extraña: ${r.materiaExtrana || '0'}`, P + 18, y + 32);
  y += 70;

  // Fotos
  if (photos.length) {
    c.fillStyle = INK; c.font = `900 20px ${FONT}`; c.fillText('FOTOGRAFÍAS', P, y + 24); y += 44;
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    placed.forEach(({ im, x: px, y: py, w, h }, i) => {
      const x = P + px, yy = y + py;
      c.save(); rr(c, x, yy, w, h, 14); c.clip(); c.drawImage(im, x, yy, w, h); c.restore();
      c.strokeStyle = 'rgba(23,25,27,.12)'; c.lineWidth = 1; rr(c, x + .5, yy + .5, w - 1, h - 1, 14); c.stroke();
      c.fillStyle = 'rgba(23,25,27,.8)'; rr(c, x + 12, yy + 12, 32, 28, 8); c.fill(); c.fillStyle = Y; c.font = `900 15px ${FONT}`; const t = String(i + 1); c.fillText(t, x + 28 - c.measureText(t).width / 2, yy + 32);
    });
    y += photosH + 4;
  }

  // Observaciones (siempre al final, antes de las firmas)
  if (obsLines.length) {
    c.fillStyle = INK; c.font = `900 20px ${FONT}`; c.fillText('OBSERVACIONES', P, y + 24); y += 44;
    c.fillStyle = '#3d3a34'; c.font = `500 22px ${FONT}`; obsLines.forEach((l, i) => c.fillText(l, P, y + 22 + i * 32)); y += obsLines.length * 32 + 26;
  }

  // Firmas
  y += 10; c.fillStyle = LINE; c.fillRect(P, y, IW, 1); y += 40;
  [['REALIZADO POR', r.realizadoPor], ['VERIFICADO POR', r.verificadoPor]].forEach(([l, v], i) => { const x = P + i * (IW / 2); c.fillStyle = MUT; c.font = `800 14px ${FONT}`; c.fillText(l, x, y); c.fillStyle = INK; c.font = `800 24px ${FONT}`; c.fillText(fit(c, v || '—', IW / 2 - 30), x, y + 36); });
  c.fillStyle = '#b9b4a8'; c.font = `500 14px ${FONT}`; const gen = `Quality Hub · generado ${new Date().toLocaleString('es-CL')}`; c.fillText(gen, W - P - c.measureText(gen).width, H - 24);

  const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
  if (!blob) throw new Error('El navegador no pudo crear la imagen.');
  const name = `RG-CL-063_${String(r.lote || r.productor || 'recepcion').replace(/[^\w.-]+/g, '_')}_${r.fecha || ''}.png`;
  const file = new File([blob], name, { type: 'image/png' });
  // En el teléfono se abre el menú de compartir (WhatsApp); en el computador se descarga.
  if (navigator.canShare?.({ files: [file] }) && /android|iphone|ipad/i.test(navigator.userAgent)) { try { await navigator.share({ files: [file], title: 'Recepción almendra' }); return blob; } catch (e) { if (e?.name === 'AbortError') return blob; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  return blob;
}
