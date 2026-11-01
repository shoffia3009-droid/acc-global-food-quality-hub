# ACSA Neon backend — auditoría en curso

Servidor Node separado de Firebase Hosting. No está autorizado para producción.
No se ha cambiado ningún recurso ni despliegue de producción.

## Configuración

- Node >=22.15; CI usa Node 24. Firebase Admin 14 requiere Node >=22 y APIs modulares.
- `npm ci` instala las versiones de `package-lock.json`.
- Variables privadas: `DATABASE_URL`, `FIREBASE_PROJECT_ID` y credenciales Admin mediante
  `FIREBASE_SERVICE_ACCOUNT_JSON`, ADC o identidad de carga de trabajo. Nunca ponerlas en el navegador.
- Para pruebas usar exclusivamente Neon `little-butterfly-93755451`, rama
  `br-green-glitter-b5qv2nyq`, base `neondb`.
- Preview necesita credencial Firebase Admin y usuarios sintéticos con custom claim `role`:
  `Administrador`, `Calidad` o `Consulta`. Confirmar compatibilidad con la fuente de roles de la aplicación actual.
- No establecer `FIREBASE_AUTH_EMULATOR_HOST` en Preview ni producción.

## Rutas y permisos actuales

`GET /health` es público. `GET /api/health/db` requiere Administrador.
`GET /api/records?module=recepciones` devuelve hasta 200 registros no eliminados:
Administrador puede ver todos; Calidad y Consulta solo los creados por su UID.
`POST /api/records` permite Administrador y Calidad; actor, versión y estado borrador
se fijan en servidor. `PATCH /api/records/:uuid` permite Administrador o Calidad propietaria,
solo sobre borradores y con versión vigente; los conflictos devuelven 409.
Creación y modificación guardan auditoría en la misma transacción que el registro.
No se implementan eliminación, aprobación, archivos, importación ni paginación completa.

## Verificaciones reproducibles

```sh
cd backend
npm ci
npm run check
npm test
npm audit --omit=dev --audit-level=moderate
npx --yes --package firebase-tools@15.34.2 firebase emulators:exec --project demo-acsa-backend-audit --only auth --config tests/firebase.json 'node tests/auth-emulator.test.mjs'
```

`npm test`: handler real con SDKs Firebase y PostgreSQL sustituidos únicamente en el proceso de prueba.
Emulator: HTTP real y Firebase Admin real contra Auth Emulator; PostgreSQL simulado.
Los tokens de Emulator no verifican firmas de Google y no acreditan credenciales de Preview.
`tests/neon-smoke.sql`: verificación SQL real, solo en la rama indicada, con datos sintéticos
revertidos en una subtransacción. Las secuencias de auditoría pueden avanzar.

## Integración real preparada, aún pendiente

`npm run test:integration` requiere variables inyectadas de forma privada:
`DATABASE_URL`, `ACSA_TEST_BASE_URL`, `ACSA_TEST_NEON_BRANCH=br-green-glitter-b5qv2nyq`,
`ACSA_TEST_PREVIEW_VERIFIED=true` y `ACSA_TEST_{ADMIN,QUALITY_A,QUALITY_B,READER}_TOKEN`.
Estos cuatro tokens deben ser de usuarios sintéticos distintos (`uid` con prefijo `synthetic-`),
con los roles indicados. Confirmar el SHA del Preview y que `target` no sea producción antes de ejecutar.
La URL debe corresponder a un Preview cuyo `DATABASE_URL` esté verificado contra la rama de pruebas.
Si requiere acceso de Vercel, inyectar `ACSA_TEST_VERCEL_OIDC_TOKEN` temporal y autorizado.
No desactivar SSO ni los controles Firebase.

El runner prueba creación, aislamiento, denegaciones, dos PATCH concurrentes (200/409),
modificación administrativa y snapshots de auditoría consultando solo el registro sintético creado.
Conserva esos registros sintéticos para revisión; no borra datos. Falta ejecutar este flujo completo.
La comprobación del prefijo del token es solo una protección del runner; el backend valida su autenticidad.

## Bloqueos de publicación

Consultar `auditorias/BACKEND_2026-11-01.md`. La auditoría npm aún detecta seis alertas
moderadas transitivas opcionales de Firestore; no se han ocultado ni silenciado.
El CI falla ante estas alertas. No conectar la UI real, migrar datos ni fusionar/publicar
hasta resolverlas y completar las pruebas de integración, credenciales, firmas y concurrencia real.

Referencia de compatibilidad: https://firebase.google.com/support/release-notes/admin/node
