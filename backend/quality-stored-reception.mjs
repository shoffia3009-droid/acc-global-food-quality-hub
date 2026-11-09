import { evaluateReceptionFromCatalog } from './quality-catalog-evaluator.mjs';

// Server-only adapter. The caller must authenticate and authorize the actor before
// invoking this function. No approval data or limits may come from reception input.
export async function evaluateStoredReception({ receptionId, actor, loadReception, loadApprovedCatalog, evaluatedAt } = {}) {
  if (typeof receptionId !== 'string' || !receptionId.trim()) throw new TypeError('receptionId is required');
  if (!actor || typeof actor !== 'object' || !['Administrador', 'Calidad'].includes(actor.role) || typeof actor.uid !== 'string' || !actor.uid.trim()) {
    throw new Error('Unauthorized quality evaluation');
  }
  if (typeof loadReception !== 'function' || typeof loadApprovedCatalog !== 'function') {
    throw new TypeError('Trusted storage loaders are required');
  }
  const reception = await loadReception(receptionId, actor);
  if (!reception || reception.id !== receptionId) throw new Error('Reception not found or identifier mismatch');
  const { lot, productCode, measurements } = reception;
  // Fail closed before consulting the approved catalog when a stored record is incomplete.
  if (typeof lot !== 'string' || !lot.trim() || typeof productCode !== 'string' || !productCode.trim() || !Array.isArray(measurements)) {
    throw new TypeError('Stored reception requires lot, productCode and measurements');
  }
  // Only the trusted storage result is used. The incoming request never supplies limits.
  const catalog = await loadApprovedCatalog({ productCode, actor });
  if (!Array.isArray(catalog)) throw new TypeError('Trusted catalog must be an array');
  const result = evaluateReceptionFromCatalog({
    reception: { lot, productCode, measurements }, catalog, evaluatedAt
  });
  return { ...result, receptionId, evaluatedBy: actor.uid };
}
