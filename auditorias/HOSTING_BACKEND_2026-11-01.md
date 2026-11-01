# Corrección de comunicación Hosting → backend — 2026-11-01

Estado: corrección parcial probada; PR todavía NO publicable.

Se reprodujeron cinco fallos en nuevas pruebas del handler: OPTIONS recibía 401,
faltaban cabeceras CORS en respuestas autenticadas y no se validaba el origen.
Se implementó una lista exacta de los dos dominios Firebase Hosting, preflight por
ruta/método y rechazo de cabeceras no admitidas. Las operaciones conservan la
verificación Firebase con revocación y la autorización por registro. Los orígenes
HTTPS adicionales se configuran mediante ACSA_ALLOWED_ORIGINS; no se admiten comodines.

Verificación local Node 24.19.0:
- Línea base: 34/34 pruebas existentes aprobadas.
- Reproducción ampliada: 35/40 aprobadas, cinco fallos CORS.
- Resultado corregido: 41/41 aprobadas. Firebase Admin y PostgreSQL simulados.
- Sintaxis: server.mjs, api/index.mjs y local.mjs aprobada.

No se instalaron nuevas dependencias. No se ejecutó una nueva auditoría npm.
No se verificaron firmas reales Google, interfaz en navegador, carga/descarga de
archivos, migración, conciliación ni despliegue de esta corrección.

Comprobaciones conectadas:
- Neon little-butterfly-93755451, br-green-glitter-b5qv2nyq: 0 registros,
  0 eventos de auditoría, 0 adjuntos, consulta de solo lectura.
- Vercel proyecto prj_oXlq9OUpbNaRO80Et9jxLyLL5a3w, equipo
  team_B2yz7TS9fTQ1hcWJR3a7qPEX: último preview observado
  dpl_9N66PTMSLU13mLr7qCQpzJPU3H7S, target=null, SHA anterior bac3fec1.
- Acceso autenticado /health del preview: la conexión devolvió que no encontró
  el despliegue o carece de acceso. No es una respuesta del backend.
- Variables Preview observadas por metadatos, sin descifrar secretos:
  DATABASE_URL y FIREBASE_PROJECT_ID. No se encontró
  FIREBASE_SERVICE_ACCOUNT_JSON ni una identidad federada configurada/verificada.
- El frontend obtiene permisos de usuariosAutorizados (rol/activo/uid);
  el backend actual espera token.role. Debe resolverse esa incompatibilidad
  antes de habilitar la integración.

Pendiente: acceso real al origen Firestore/Drive, identidad de backend, usuarios
sintéticos de prueba, almacenamiento de archivos, paginación, operaciones de
negocio y migración con conciliación. Drive sigue en el frontend.
No se modificó producción ni se eliminó información de origen.
