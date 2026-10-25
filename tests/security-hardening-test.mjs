import assert from 'node:assert/strict';
import fs from 'node:fs';
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const rules=fs.readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
const firebase=JSON.parse(fs.readFileSync(new URL('../firebase.json',import.meta.url),'utf8'));
const storage=fs.readFileSync(new URL('../storage.rules',import.meta.url),'utf8');

assert.match(rules,/function validAllowedState\(\)/);
assert.match(rules,/function validStateTransition\(\)/);
assert.match(rules,/from in \['Despachado','Anulado'\]/);
assert.match(rules,/request\.resource\.data\.revision == resource\.data\.revision \+ 1/);
assert.match(rules,/linkedRecordAuditOk\(id, resource\.data\.get\('estado', ''\)\)/);
assert.match(rules,/allow update, delete: if false;/);
assert.match(app,/writeBatch\(db\)/);
assert.match(app,/_atomicAudit/);

// AQL: lookup determinístico tipo/nivel/rango, planes indexados por AQL y auditoría enlazada.
assert.match(rules,/function aqlPlanKey\(/);
assert.match(rules,/function aqlPlanPath\(/);
assert.match(rules,/function validAqlCatalog\(/);
assert.match(rules,/function validAqlPlanReferences\(/);
assert.match(rules,/function validAqlOutcomes\(/);
assert.match(rules,/match \/systemCatalog\/\{id\}/);
assert.match(rules,/nch44-plan-/);
assert.match(rules,/data\.catalogVersion == 'NCH44-ISO2859-1-v2-20261008'/);
assert.match(rules,/linkedAqlAuditOk\(/);
assert.doesNotMatch(app,/provisionAqlCatalog/);

// Vida útil derivada contra tiempo de servidor y requisito controlado.
assert.match(rules,/remainingMs \* 100\.0 >= totalMs \* item\.vidaMin/);
assert.match(rules,/requirementPath\(item\.requirementId\)/);
assert.match(rules,/item\.vidaMin >= 60/);
assert.match(rules,/data\.authorizedBy == request\.auth\.token\.email/);

// Peso exportación: el backend deriva el Cumple contra nominal ± tolerancia.
assert.match(rules,/row\.peso >= nominal - tolerance/);
assert.match(rules,/row\.peso <= nominal \+ tolerance/);

// Retail final requiere referencias de evidencia remota reales.
assert.match(rules,/retailManifestOk/);
for (const key of ['fotoProducto','fotoEnvase','fotoFruta','fotoPesos','fotoFormato','fotoCajasPT','fotoEtiquetas']) assert.match(rules,new RegExp(key));
assert.match(rules,/retailEvidenceRefOk\(row\.evidenceId/);

// Evidencias ligadas a entidad existente y propietaria.
assert.match(rules,/evidenceEntityOwnedAndExists\(\)/);
assert.match(rules,/request\.resource\.data\.entityCollection in \['qualityRecords'/);

// Hosting + Storage + headers.
const ignore=firebase.hosting.ignore||[];
for (const pattern of ['**/*.md','**/*.gs','tests/**','package.json','package-lock.json']) assert.ok(ignore.includes(pattern),`Falta ignorar ${pattern}`);
assert.equal(firebase.storage?.rules,'storage.rules');
const headerText=JSON.stringify(firebase.hosting.headers||[]);
for(const h of ['Content-Security-Policy','X-Content-Type-Options','Referrer-Policy','Permissions-Policy'])assert.ok(headerText.includes(h),`Falta ${h}`);
assert.match(storage,/match \/evidencias\/\{uid\}/);
assert.match(storage,/request\.auth\.uid == uid/);

// Excel injection.
assert.match(app,/const xlsxSafe=/);
assert.match(app,/xlsxSafeRows/);
assert.match(app,/xlsxSafeObjects/);

console.log('Hardening adversarial reforzado: controles estáticos presentes.');