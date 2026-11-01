// Only server evidence can acknowledge a queued revision. Conflicts retain the local job.
function canonical(value) {
  if (value === null || typeof value !== 'object') return value;
  if (value instanceof Date) return {date: value.toISOString()};
  if (Number.isInteger(value.seconds) && Number.isInteger(value.nanoseconds)) {
    return {seconds: value.seconds, nanoseconds: value.nanoseconds};
  }
  if (Array.isArray(value)) return value.map(canonical);
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
}

function matchesPayload(expected, actual, ignored) {
  return actual && Object.keys(expected).filter(k => !k.startsWith('_') && !ignored.includes(k))
    .every(k => Object.hasOwn(actual, k) && JSON.stringify(canonical(expected[k])) === JSON.stringify(canonical(actual[k])));
}

export function assessRecordSync({id, owner, payload, audit, remoteRecord, remoteAudit}) {
  const fail = () => { throw Object.assign(new Error('La revisión local y la del servidor no coinciden. El envío se conserva para revisión; no se sobrescribieron datos.'), {code: 'acsa/sync-conflict'}); };
  const revision = payload.revision;
  if (!Number.isInteger(revision) || revision < 1 || !audit || audit.entityCollection !== 'qualityRecords'
    || audit.entityId !== id || audit.entityRevision !== revision || audit.byUid !== owner
    || payload.id !== id || payload.lastAuditId !== audit.id || audit.toState !== payload.estado) return fail();

  if (remoteAudit) {
    if (remoteRecord && remoteRecord.revision === revision && remoteRecord.lastAuditId === audit.id
      && matchesPayload(audit, remoteAudit, ['atServer'])
      && matchesPayload(payload, remoteRecord, ['createdAtServer', 'updatedAtServer'])) return 'acknowledge';
    return fail();
  }
  if (!remoteRecord) {
    if (payload._isNew !== true || revision !== 1 || audit.fromState !== '') return fail();
  } else if (payload._isNew === true || !Number.isInteger(remoteRecord.revision)
    || remoteRecord.revision + 1 !== revision || audit.fromState !== (remoteRecord.estado || '')) return fail();
  return 'write';
}
