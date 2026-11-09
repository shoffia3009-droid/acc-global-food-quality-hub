import { evaluateReception } from './quality-evaluator.mjs';

// Server-side boundary: catalog MUST come from authenticated, access-controlled storage.
// Never accept catalog, approval flags, or requirement limits from a reception form payload.
const clean = v => typeof v === 'string' ? v.trim() : '';
const key = v => clean(v).toLocaleLowerCase('es-CL');
// Only ISO calendar dates or timezone-qualified ISO instants are accepted.
// Date.parse alone silently normalizes impossible dates (e.g. February 30).
const isValidDate = v => {
  if (typeof v !== 'string') return false;
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
    const date = new Date(v);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === v;
  }
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(v)) return false;
  const parsed = new Date(v);
  if (!Number.isFinite(parsed.getTime())) return false;
  const local = v.slice(0, 19);
  const offset = v.endsWith('Z') ? 0 : (v.slice(-6, -5) === '-' ? -1 : 1) * (Number(v.slice(-5, -3)) * 60 + Number(v.slice(-2)));
  if (Math.abs(offset) > 14 * 60 || (Math.abs(offset) === 14 * 60 && offset % 60 !== 0)) return false;
  return new Date(parsed.getTime() + offset * 60000).toISOString().slice(0, 19) === local;
};

export function evaluateReceptionFromCatalog({ reception, catalog, evaluatedAt } = {}) {
  if (!reception || typeof reception !== 'object' || !clean(reception.lot) || !clean(reception.productCode)) {
    throw new TypeError('Reception lot and productCode are required');
  }
  if (!Array.isArray(reception.measurements) || !Array.isArray(catalog)) {
    throw new TypeError('Reception measurements and trusted catalog are required');
  }
  const timestamp = evaluatedAt ?? new Date().toISOString();
  if (!isValidDate(timestamp)) throw new TypeError('Invalid evaluation date');
  // Exact SKU match only: never fall back to a different product or an older version.
  const matching = catalog.filter(entry => entry && key(entry.productCode) === key(reception.productCode));
  const active = matching.filter(entry =>
    entry.approvalStatus === 'approved' &&
    clean(entry.approvedBy) &&
    isValidDate(entry.approvedAt) &&
    Date.parse(entry.approvedAt) <= Date.parse(timestamp) &&
    (!entry.expiresAt || Date.parse(entry.approvedAt) <= Date.parse(entry.expiresAt)) &&
    (!entry.effectiveFrom || (isValidDate(entry.effectiveFrom) && Date.parse(entry.effectiveFrom) <= Date.parse(timestamp))) &&
    (!entry.expiresAt || (isValidDate(entry.expiresAt) && Date.parse(entry.expiresAt) >= Date.parse(timestamp))) &&
    (!entry.effectiveFrom || !entry.expiresAt || Date.parse(entry.effectiveFrom) <= Date.parse(entry.expiresAt)) &&
    Array.isArray(entry.requirements) &&
    entry.requirements.every(r => r && typeof r === 'object' && !Array.isArray(r))
  );
  // More than one active specification for the same SKU is a governance conflict,
  // not an invitation to choose whichever happens to pass.
  if (active.length !== 1) {
    return {
      lot:reception.lot,productCode:reception.productCode,evaluatedAt:timestamp,
      decision:'EVALUACION_HUMANA_REQUERIDA',automaticRelease:false,automaticBlock:false,
      catalogStatus:active.length ? 'ESPECIFICACIONES_ACTIVAS_AMBIGUAS' : 'SIN_FICHA_APROBADA_VIGENTE',
      summary:{cumple:0,fueraDeLimite:0,pendiente:Math.max(1,reception.measurements.length)},
      results:[],action:'Calidad debe revisar la ficha técnica aprobada antes de evaluar'
    };
  }
  const entry = active[0];
  // Ignore all approval/source/limit fields that might arrive inside reception measurements.
  const requirements = entry.requirements.map(r => ({
    code:r.code,label:r.label,unit:r.unit,min:r.min,max:r.max,
    approved:true,effectiveFrom:entry.effectiveFrom,expiresAt:entry.expiresAt,
    source:{document:entry.document,version:entry.version,clause:r.clause}
  }));
  const evaluated = evaluateReception({
    lot:reception.lot,
    measurements:reception.measurements.map(m=>({code:m.code,label:m.label,value:m.value,unit:m.unit})),
    requirements,evaluatedAt:timestamp
  });
  return {...evaluated,productCode:reception.productCode,catalogStatus:'FICHA_SELECCIONADA',specification:{id:entry.id ?? null,document:entry.document,version:entry.version,approvedBy:entry.approvedBy,approvedAt:entry.approvedAt}};
}
