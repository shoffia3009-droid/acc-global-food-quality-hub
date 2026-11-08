// Pure, fail-closed evaluation of approved product specifications against reception measurements.
// This module never changes inventory, releases lots, or makes automatic blocking decisions.
const isNumber = value => typeof value === 'number' && Number.isFinite(value);
const normalize = value => typeof value === 'string' ? value.trim() : '';
const round = n => Math.round(n * 1e9) / 1e9;
const validDate = value => typeof value === 'string' && value.trim() && Number.isFinite(Date.parse(value));

export function evaluateReception({ lot, measurements, requirements, evaluatedAt } = {}) {
  if (!normalize(lot)) throw new TypeError('lot is required');
  if (!Array.isArray(measurements) || !Array.isArray(requirements)) throw new TypeError('measurements and requirements must be arrays');
  const timestamp = evaluatedAt ?? new Date().toISOString();
  if (!Number.isFinite(Date.parse(timestamp))) throw new TypeError('Invalid evaluation date');
  const byCode = new Map();
  // Identifiers are canonicalized to prevent silent mismatches from Excel whitespace.
  const key = code => normalize(code).toLocaleLowerCase('es-CL');
  for (const m of measurements) {
    if (!m || !normalize(m.code) || !isNumber(m.value) || !normalize(m.unit)) throw new TypeError('Invalid measurement');
    if (byCode.has(key(m.code))) throw new TypeError('Duplicate measurement code: ' + m.code);
    byCode.set(key(m.code), m);
  }
  const seen = new Set();
  const results = requirements.map(r => {
    if (!r || !normalize(r.code) || seen.has(key(r.code))) throw new TypeError('Invalid or duplicate requirement');
    seen.add(key(r.code));
    const m = byCode.get(key(r.code));
    const source = {document:normalize(r.source?.document),version:normalize(r.source?.version),clause:normalize(r.source?.clause)};
    const approved = Boolean(r.approved === true && source.document && source.version && source.clause && (!r.effectiveFrom || (validDate(r.effectiveFrom) && Date.parse(r.effectiveFrom) <= Date.parse(timestamp))) && (!r.expiresAt || (validDate(r.expiresAt) && Date.parse(r.expiresAt) >= Date.parse(timestamp))) && (!r.effectiveFrom || !r.expiresAt || Date.parse(r.effectiveFrom) <= Date.parse(r.expiresAt)));
    const limitsValid = (isNumber(r.min) || isNumber(r.max)) && (r.min === undefined || isNumber(r.min)) && (r.max === undefined || isNumber(r.max)) && (!isNumber(r.min) || !isNumber(r.max) || r.min <= r.max);
    const comparable = m && normalize(r.unit) && normalize(m.unit) === normalize(r.unit) && limitsValid;
    const status = !approved ? 'SIN_ESPECIFICACION_APROBADA' : !m ? 'SIN_RESULTADO' : !comparable ? 'NO_COMPARABLE' : ((isNumber(r.min) && m.value < r.min) || (isNumber(r.max) && m.value > r.max)) ? 'FUERA_DE_LIMITE' : 'CUMPLE';
    return {code:r.code, label:r.label || r.code, value:m?.value ?? null, unit:m?.unit || r.unit || null, min:isNumber(r.min)?r.min:null, max:isNumber(r.max)?r.max:null, status, deviation:status==='FUERA_DE_LIMITE'?round(isNumber(r.min)&&m.value<r.min?m.value-r.min:m.value-r.max):null, source, action:status==='FUERA_DE_LIMITE'?'Evaluar desviación y eventual bloqueo por Calidad':status==='CUMPLE'?'Sin acción por este parámetro':'Revisión de Calidad requerida'};
  });
  for (const m of measurements) if (!seen.has(key(m.code))) results.push({code:m.code,label:m.label||m.code,value:m.value,unit:m.unit,min:null,max:null,status:'SIN_ESPECIFICACION_APROBADA',deviation:null,source:null,action:'Revisión de Calidad requerida'});
  if (results.length === 0) results.push({code:'__sin_requisitos__',label:'Sin parámetros para evaluar',value:null,unit:null,min:null,max:null,status:'SIN_ESPECIFICACION_APROBADA',deviation:null,source:null,action:'Revisión de Calidad requerida'});
  const summary={cumple:results.filter(r=>r.status==='CUMPLE').length,fueraDeLimite:results.filter(r=>r.status==='FUERA_DE_LIMITE').length,pendiente:results.filter(r=>!['CUMPLE','FUERA_DE_LIMITE'].includes(r.status)).length};
  return {lot,evaluatedAt:timestamp,summary,results,decision:'EVALUACION_HUMANA_REQUERIDA',automaticRelease:false,automaticBlock:false};
}
