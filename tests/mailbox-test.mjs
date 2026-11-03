import fs from 'node:fs';
import assert from 'node:assert/strict';
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const config=fs.readFileSync(new URL('../config.js',import.meta.url),'utf8');
const firebase=JSON.parse(fs.readFileSync(new URL('../firebase.json',import.meta.url),'utf8'));
assert.match(app,/gmail\.googleapis\.com\/gmail\/v1\/users\/me/);
assert.match(app,/gmail\.readonly/);
assert.match(app,/calvarado@acc-globalfood\.com/);
assert.match(app,/mfarias@acc-globalfood\.com/);
// 23-10-2026: remitentes autorizados actualizados por Calidad (iquintanilla retirado; mdiaz en acc-globalfood.com).
assert.match(app,/mdiaz@acc-globalfood\.com/);
assert.doesNotMatch(`${app}\n${config}`,/iquintanilla@|mdiaz@acc-chilefood/);
assert.match(app,/flehuede@acc-globalfood\.com/);
assert.match(app,/refreshCorporateMail/);
assert.match(html,/connectIntegrationMailbox/);
assert.match(html,/cualquier correo \(Gmail, Outlook u otro\)/i);
assert.match(config,/calidad@chilefood\.com/);

assert.match(html,/Gmail \/ Google Workspace/);
// El buzón de OV está en Outlook: proveedor 'bridge' (Apps Script). 'gmail' sigue soportado como alternativa.
assert.match(config,/provider: '(?:bridge|gmail)'/);
assert.match(app,/mailBridgeDiagnosis/);
assert.match(app,/scope:GMAIL_SCOPE/);
assert.match(app,/gmail\.readonly/);
assert.doesNotMatch(`${app}\n${html}\n${config}`,/graph\.microsoft\.com|login\.microsoftonline\.com|msClientId|msTenantId/i);
assert.match(config,/359985396536-j3d2mobum6r3sjlu8s76pbbrbagtkrcu\.apps\.googleusercontent\.com/);
assert.equal(firebase.functions,undefined);
assert.match(html,/Seleccione el tipo de despacho/);
assert.match(html,/data-dispatch-kind="nacional"/);
assert.match(html,/data-dispatch-kind="exportacion"/);
assert.match(html,/RG-CL-004/);
assert.match(app,/function setReceptionKind\(k\)\{\s*if\(k==='materiales'\)\{setReceptionSection\('materiales'\);return\}/);
assert.match(app,/data-reception-section/);
assert.match(app,/data-reception-record-kind/);
assert.doesNotMatch(app,/setReceptionKind\('materiales'\);setDispatchKind\('nacional'\)/);
console.log('Acceso separado, sincronización Gmail y selector de despachos verificados.');
