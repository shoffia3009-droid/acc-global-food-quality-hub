// Retired integration. This file deliberately performs no mail, file or data operations.
// The former implementation is retained only in legacy/mail-drive-bridge.gs.txt.
// Enter OV and invoice data manually until an authenticated replacement is configured.
function retiredMailBridge() {
  throw new Error('El puente de correo heredado está retirado. Ingrese OV y factura manualmente en ACSA.');
}
function syncMail() { return retiredMailBridge(); }
function installTrigger() { return retiredMailBridge(); }
function probarSinGuardar() { return retiredMailBridge(); }
function repararIncompletos() { return retiredMailBridge(); }
function limpiarTemporales() { return retiredMailBridge(); }
function depurarTextoAntiguo() { return retiredMailBridge(); }
