import assert from 'node:assert/strict';
import fs from 'node:fs';
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const rules=fs.readFileSync(new URL('../firestore.rules',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
// Política 14-10-2026: el autoregistro entra activo, pero solo como Consulta.
assert.match(app,/activo:true,rol:'consulta',createdAt:serverTimestamp\(\),createdBy:'autoregistro'/);
assert.match(rules,/request\.resource\.data\.activo == true\s*&& request\.resource\.data\.rol == 'consulta'\s*&& request\.resource\.data\.createdBy == 'autoregistro'/);
assert.match(app,/sendEmailVerification/);
assert.match(app,/profile created by admin, email not verified/);
assert.match(app,/onSnapshot\(collection\(db,name\)/);
assert.match(app,/exportOperationalExcel/);
assert.match(html,/excel-current/);
assert.match(rules,/function identityOk\(\)[\s\S]*email_verified == true[\s\S]*get\('uid', ''\) == request\.auth\.uid/);
// (14-10-2026) el autoregistro ya no se crea inactivo; ver aserción de política más arriba.
assert.match(rules,/function validAllowedState\(\)/);
assert.match(rules,/function dispatchReleaseValid\(\)/);
assert.match(rules,/items\.size\(\) <= 3/);
assert.match(rules,/item\.resultado == 'Conforme'/);
assert.match(rules,/item\.aqlResultado == 'ACEPTAR'/);
assert.match(rules,/aqlInspectionOkForItem/);
assert.match(rules,/inspection\.overall == 'ACEPTAR'/);
assert.match(rules,/request\.resource\.data\.createdAtServer == request\.time/);
assert.match(rules,/request\.resource\.data\.updatedAtServer == request\.time/);
assert.match(rules,/revisionUpdateOk/);
assert.match(app,/aqlInspectionId/);
assert.match(app,/applySavedAqlToDispatch/);
// Marrasquinos/Sulfitado no deben existir como módulo independiente (la foto del carrusel sí está permitida).
assert.doesNotMatch(html,/data-(?:view|go)="(?:sulfitado|marrasquinos?)"/i);
assert.doesNotMatch(app,/auth\/drive';/);
// 01-11-2026: integración con Drive retirada: la app no solicita ningún permiso de Google Drive.
assert.doesNotMatch(app,/googleapis\.com\/auth\/drive/);
assert.doesNotMatch(app,/sessionStorage\.setItem\('acsa_(?:drive|integration)/);
assert.match(app,/adjunte fotografía de evidencia de la N\/C/);
assert.match(rules,/state in \['Pendiente','Revisión','Aprobado','Observado','Despachado','Bloqueado','Anulado'\]/);
assert.match(rules,/nonBlank\(request\.resource\.data\.documentoFinal/);
assert.match(rules,/nonBlank\(request\.resource\.data\.condiciones/);
assert.match(rules,/nonBlank\(request\.resource\.data\.revisadoPor/);
assert.match(rules,/exportWeightOk\(\)/);
assert.match(rules,/validReceptionRecord\(\)/);
assert.match(rules,/validRetailRecord\(\)/);
assert.match(rules,/validAqlFinalCreate\(id\)/);
assert.match(rules,/allow create: if canWriteQuality\(\) && validAqlFinalCreate\(id\)/);
assert.match(rules,/allow update, delete: if false/);
assert.match(rules,/data\.overall == \(\(decisions\.critical/);
assert.match(rules,/resource\.data\.ownerUid == request\.auth\.uid/);
assert.match(rules,/request\.resource\.data\.removedBy == request\.auth\.token\.email/);
assert.match(rules,/request\.resource\.data\.removedAt == request\.time/);
console.log('Correcciones críticas de auditoría: verificaciones estáticas aprobadas.');