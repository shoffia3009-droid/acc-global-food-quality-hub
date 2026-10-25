window.ACSA_FIREBASE_CONFIG = {
  apiKey: "AIzaSyDcOD3EHFsp5bA3mMcnGh4ydshBmn7Hh60",
  authDomain: "recepciones-despachos.firebaseapp.com",
  projectId: "recepciones-despachos",
  storageBucket: "recepciones-despachos.firebasestorage.app",
  messagingSenderId: "359985396536",
  appId: "1:359985396536:web:cd813e77e2d441358a1fcd"
};

// Carpeta institucional compartida de ACSA para evidencias. Debe configurarse antes de pruebas reales.
// No usar una carpeta personal de un operador.
window.ACSA_DRIVE_ROOT_FOLDER_ID = window.ACSA_DRIVE_ROOT_FOLDER_ID || '1ahUnfs2Okxu4bkBT8BSJclnFVeQbBgVy';
window.ACSA_DRIVE_ROOT_FOLDER_NAME = window.ACSA_DRIVE_ROOT_FOLDER_NAME || 'ACSA Quality Hub - Evidencias';
// Google Picker (24-10-2026). Con el permiso mínimo drive.file, Google solo deja usar las carpetas que la persona
// selecciona en el Picker. apiKey: clave de navegador del proyecto con «Google Picker API» habilitada.
// appId: número del proyecto de Google Cloud (debe ser el mismo proyecto del cliente OAuth de Firebase).
window.ACSA_DRIVE_PICKER = window.ACSA_DRIVE_PICKER || { apiKey: (window.ACSA_FIREBASE_CONFIG || {}).apiKey || '', appId: '359985396536' };

// Remitentes exactos indicados por Calidad.
// 23-10-2026: los cuatro envían OV y facturas; debe coincidir con AUTHORIZED_SENDERS del Apps Script.
window.ACSA_MAIL_SOURCES = {
  autorizados: ['mfarias@acc-globalfood.com', 'calvarado@acc-globalfood.com', 'mdiaz@acc-globalfood.com', 'flehuede@acc-globalfood.com']
};

// Cuenta corporativa de integración. Es independiente del usuario que inicia sesión.
// provider: 'bridge' = OV y facturas llegan por el puente automático (Outlook → "Redirigir a" una cuenta
// Google institucional → Apps Script → Firestore). Ver CONFIGURAR_CORREO_AUTOMATICO_SIN_BLAZE.md.
// El buzón de las OV está en Outlook / Microsoft 365: la conexión Gmail desde el navegador no aplica.
window.ACSA_CORPORATE_MAIL = {
  account: 'cparraguez@acc-globalfood.com',
  provider: 'bridge',
  gmail: {
    clientId: '359985396536-j3d2mobum6r3sjlu8s76pbbrbagtkrcu.apps.googleusercontent.com'
  }
};

// Asistente con IA (Firebase AI Logic · Gemini Developer API, plan gratuito Spark).
// Requiere activar AI Logic en la consola de Firebase. Se prueban en orden; si Google retira uno, se usa el siguiente.
window.ACSA_AI = window.ACSA_AI || { enabled: true, models: ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3-flash-preview', 'gemini-2.5-flash', 'gemini-flash-lite-latest'] };

// Clave PUBLICA de sitio reCAPTCHA Enterprise (no es una clave secreta).
window.ACSA_APP_CHECK_SITE_KEY = "6LduUe8tAAAAAMq1euaPYj9utJakFjWiJ2aIuZA7";

// Evidencias (23-10-2026): Firebase Storage como respaldo principal; requiere plan Blaze y Storage activado
// en la consola. Si se desactiva (enabled:false), las evidencias usan Drive institucional y fotos en Firestore.
// Sin plan Blaze (decisión 23-10-2026): desactivado. Cambiar a true solo tras activar Blaze y Storage.
window.ACSA_STORAGE = window.ACSA_STORAGE || { enabled: false };

// Jev: URL pública de pasarela propia; NO colocar la clave en este archivo.
// Ejemplo tras desplegar la pasarela: window.ACSA_JEV_GATEWAY_URL = 'https://servidor-institucional.example';
window.ACSA_JEV_GATEWAY_URL = window.ACSA_JEV_GATEWAY_URL || 'https://acsa-jev-gateway.vercel.app';

// Funciones que REQUIEREN publicar las reglas nuevas de Firestore (propuestas/etapa2-reglas).
// Dejar en false mientras firestore.rules publicado no las incluya: con las reglas actuales fallarían
// (y la solicitud de perfil impediría crear la cuenta). Activar solo después de verificar y publicar esas reglas.
window.ACSA_FUNCIONES = window.ACSA_FUNCIONES || {
  borrarFormularios: false,   // «Borrar», «Restaurar» y «Borrar definitivamente» en Registros
  solicitudPerfil: false     // elegir «Control de Calidad» al crear cuenta / solicitarlo en Mi cuenta
};

// Supabase Storage: habilitar SOLO despues de desplegar y probar la Edge Function segura.
// El proyecto y el bucket ya existen. NO colocar claves secretas aquí.
window.ACSA_SUPABASE_STORAGE = window.ACSA_SUPABASE_STORAGE || {
  enabled: false,
  url: 'https://vgvqgjxihnbasbttapdx.supabase.co',
  functionName: 'acsa-evidence'
};