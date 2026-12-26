// 26-12-2026: página liviana, de un solo uso, para cargar los estudios del RG-CL-025 que llegan desde el OneDrive de Cristina.
// Solo Administración. Solo acepta mensajes de su OneDrive. Cada registro es nuevo (append-only); si ya existe, se omite.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js';
import { getAuth, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js';
import { getFirestore, doc, getDoc, getDocs, collection, setDoc, serverTimestamp, uploadNeonFile } from './neon-store.js';
const ORIGEN = 'https://agrocommercesa-my.sharepoint.com';
const app = initializeApp(window.ACSA_FIREBASE_CONFIG), auth = getAuth(app), db = getFirestore(app);
const st = document.getElementById('st'), log = document.getElementById('log');
const clean = (s) => String(s || 'foto.jpg').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 100);
let user = null, admin = false, hechas = 0;
const yaFotos = new Set();
onAuthStateChanged(auth, async (u) => {
  user = u; if (!u) { st.innerHTML = '<b>Entra a Signum en esta misma ventana y vuelve a abrir esta página.</b>'; return; }
  try {
    const r = await fetch(new URL('/api/session', window.ACSA_API_BASE_URL), { headers: { authorization: 'Bearer ' + await u.getIdToken() } });
    const s = await r.json(); admin = s?.user?.role === 'administrador';
  } catch { admin = false; }
  if (!admin) { st.innerHTML = '<b>Esta carga es solo para Administración.</b>'; return; }
  try { const ev = await getDocs(collection(db, 'qualityEvidence')); ev.docs.forEach((d) => { const x = d.data(); if (String(x.entityId || '').startsWith('vuimp-')) yaFotos.add(x.entityId + '|' + x.localPhotoId); }); } catch {}
  st.textContent = 'Lista para recibir la carga (' + u.email + ').';
});
addEventListener('message', async (e) => {
  if (e.origin !== ORIGEN || !e.data || e.data.vuImp !== 1) return;
  const m = e.data, reply = (r) => { try { e.source?.postMessage({ vuImp: 1, id: m.id, ...r }, e.origin); } catch {} };
  try {
    if (!user || !admin) throw new Error('Entra a Signum con tu cuenta de Administración.');
    if (m.t === 'ping') return reply({ ok: true, user: user.email });
    if (m.t === 'evento') {
      if (!/^vuimp-[a-z0-9-]{6,80}$/.test(m.id) || !['estudio', 'analisis'].includes(m.kind)) throw new Error('Registro inválido');
      const ex = await getDoc(doc(db, 'piscinasEventos', m.id)); if (ex.exists()) return reply({ ok: true, existed: true });
      await setDoc(doc(db, 'piscinasEventos', m.id), { id: m.id, at: String(m.at), by: String(m.by || ''), owner: user.uid, kind: m.kind, data: m.data, modulo: 'vidautil', createdAtServer: serverTimestamp() });
      return reply({ ok: true });
    }
    if (m.t === 'foto') {
      if (!/^vuimp-/.test(m.eventId) || !(m.blob instanceof Blob) || m.blob.size > 3e6) throw new Error('Foto inválida');
      const key = m.eventId + '|' + m.fotoId; if (yaFotos.has(key)) return reply({ ok: true, existed: true });
      const name = String(m.name || 'foto.jpg'), path = `vidautil/${m.eventId}/${m.fotoId}_${clean(name)}`;
      const storageRef = await uploadNeonFile(path, m.blob, { parentCollection: 'piscinasEventos', parentId: m.eventId, name });
      const id = `piscinasEventos__${m.eventId}__${m.fotoId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
      const row = { id, entityCollection: 'piscinasEventos', entityId: m.eventId, storageRef, driveFileId: '', driveUrl: '', dataUrl: '', localPhotoId: String(m.fotoId), name, type: 'image/jpeg', size: m.blob.size, storagePath: path, label: 'Vida útil · RG-CL-025', section: '', item: '', createdBy: user.email || '', ownerUid: user.uid, createdAt: new Date().toISOString(), status: 'respaldada' };
      await setDoc(doc(db, 'qualityEvidence', id), { ...row, createdAtServer: serverTimestamp() });
      yaFotos.add(key); hechas++; st.textContent = `Cargando… ${hechas} fotos nuevas.`; log.textContent = name;
      return reply({ ok: true });
    }
    if (m.t === 'fin') { st.textContent = `Carga terminada: ${hechas} fotos nuevas.`; return reply({ ok: true }); }
    throw new Error('Mensaje desconocido');
  } catch (x) { reply({ ok: false, error: String(x.message || x) }); }
});
