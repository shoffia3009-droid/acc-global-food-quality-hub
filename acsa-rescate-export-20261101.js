// Export only this signed-in user's outbox and its referenced local attachments.
// No server calls, deletion, acknowledgement, tokens or browser session storage.
export async function buildPendingRescue({owner, readPending, readPhoto, generatedAt = new Date().toISOString()}) {
  if (!owner) throw new Error('Inicie sesión para copiar sus pendientes.');
  const pending = await readPending(owner);
  if (pending.some(job => job.owner !== owner)) throw new Error('La cola contiene datos de otra sesión. No se generó el archivo.');
  const ids = new Set();
  const visit = value => {
    if (!value || typeof value !== 'object') return;
    if (typeof value.localPhotoId === 'string' && value.localPhotoId) ids.add(value.localPhotoId);
    Object.values(value).forEach(visit);
  };
  pending.forEach(job => visit(job.payload));
  const attachments = [], missingAttachments = [];
  for (const id of ids) {
    const photo = await readPhoto(id);
    if (!photo?.blob) { missingAttachments.push(id); continue; }
    const bytes = new Uint8Array(await photo.blob.arrayBuffer());
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    attachments.push({id, name: photo.name || '', type: photo.blob.type || photo.type || 'application/octet-stream', size: bytes.length, base64: btoa(binary)});
  }
  return {format: 'acsa-pending-rescue-v1', owner, generatedAt, pending, attachments, missingAttachments};
}
