# ACSA Quality Hub v38 · Base QMS auditable
Fecha: 29-09-2026
Frontend: 20260929-1

## Cambios implementados
- Eliminada la dependencia operativa y de despliegue de Firebase Storage.
- Evidencias fotográficas/documentales: guardado local primero en IndexedDB; respaldo remoto opcional en Google Drive.
- Firestore conserva metadatos y registros operativos, no blobs pesados.
- Descarga de evidencias Drive corregida mediante API `alt=media` usando `driveFileId`.
- Piscinas: una foto pendiente ya no bloquea la sincronización del evento/control a Firestore.
- Se mantiene cola durable offline para registros y auditoría append-only.
- Se mantiene RBAC: consulta / calidad / jefatura / administrador.
- Se mantienen controles AQL NCh 44 / ISO 2859-1 ya probados, incluida variación de muestra por tamaño de lote.
- Se mantiene Vida Útil con mínimo, excepción restringida y trazabilidad.
- Cache/service worker actualizado a `20260929-1`.
- `firebase.json` despliega Hosting + Firestore rules, sin Storage.

## Principio de arquitectura
Dato crítico y evidencia se desacoplan: el registro de Calidad debe poder guardarse y sincronizarse aunque una fotografía siga pendiente de respaldo remoto.

## Validaciones locales ejecutadas
- `node --check app.js`: OK
- `node --check piscinas.js`: OK
- `node tests/modules-test.mjs`: OK
- Sin import de Firebase Storage en runtime: OK

## Validación real todavía necesaria antes de declarar producción
- Login/Auth y roles en Firebase real.
- Reglas Firestore por rol.
- Modo avión -> guardar registro + foto -> cerrar/reabrir -> reconectar.
- Conectar Google Drive -> confirmar respaldo -> abrir evidencia desde segundo equipo.
- Hosting real y dominio autorizado.
