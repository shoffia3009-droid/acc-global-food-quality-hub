# ACSA: reparación y evidencia — 1 de noviembre de 2026

**Estado: NO PUBLICABLE. PR #17 continúa en borrador.**
No se entrega un paquete de producción ni se certifica la migración operativa.

## Correcciones implementadas

- CORS restringido a los dominios exactos de Firebase Hosting; preflight por ruta,
  método y cabeceras. La autenticación y los permisos se mantienen en servidor.
- Arranque Vercel: corrección reproducible de dos importaciones CommonJS de
  `jwks-rsa 4.1.0` hacia `jose 6`, mediante importación dinámica. El parche verifica
  SHA-256 antes y después y falla si cambia la dependencia. No se rebajó jose.
- Node 24 fijado en paquete, lock y Dockerfile.
- Se eliminó la reescritura que desviaba las peticiones al usar el framework Node.
  El registro de construcción confirma que `server.mjs` es la entrada raíz.
- Prueba con SDKs reales y RSA: firmas correctas, firmas alteradas y clave inexistente.
- Importador de archivo consistente, transaccional e idempotente en rama aislada.

## Evidencia verificada

Código probado: `da34ea4e2894cbaef444a27dfee8066b96998856`.
Preview: `dpl_688SH1WXX8h4n7r7Xci9G6FiHjaZ`, **target=null**.

| Prueba | Resultado | Alcance |
|---|---|---|
| Handler | 41 aprobadas | Firebase y PostgreSQL simulados |
| Arranque HTTP y claves RSA | 2 aprobadas | SDKs reales, claves sintéticas, sin require(esm) |
| Instalación fijada | Aprobada | 155 paquetes; auditoría npm: 0 vulnerabilidades reportadas |
| Preview GET /health | 200, ok=true | HTTP real tras sesión temporal de Vercel |
| Preview GET /api/records sin sesión | 401 | No acredita acceso con sesión Firebase real |
| Preview OPTIONS /api/records desde Hosting | 204 | Origen exacto y métodos GET, POST |
| Recuento independiente Firestore | 1.606 documentos, 0 diferencias | 17 agregaciones, mismo readTime |
| Copia archivo Neon | 1.606 documentos comparados íntegramente | Transacción en rama de pruebas |
| Segunda importación | 0 filas nuevas, 1.606 verificadas | Sin sobrescritura ni duplicación |
| Archivos completos | 556, tamaño binario verificado | 0 diferencias frente a metadatos |

Los workflows backend del commit probado finalizaron satisfactoriamente:
[CI](https://github.com/shoffia3009-droid/acc-global-food-quality-hub/actions/runs/41363143096).
Ver resultados y límites en [verification-evidence.json](verification-evidence.json).

## Preservación de datos

Origen: `recepciones-despachos/(default)`, readTime `2026-11-01T23:19:48.788Z`.
Incluye subcolecciones, documentos tipados, enteros como cadenas, bytes, referencias
y marcas temporales REST sin convertir sus valores.

Destino: `little-butterfly-93755451/br-green-glitter-b5qv2nyq/neondb`,
tablas `acsa_migration_snapshots` y `acsa_source_documents`.
SHA-256 de la copia NDJSON: `5185e707a67975931fad22c0f8a8dbf164eaf0d1cd7f5887d009ffe3bed4bd8e`.
Tamaño de copia: 193.482.855 bytes. Texto archivado en SQL: 193.481.249 bytes,
más los 1.606 saltos de línea del archivo.

**Este archivo de preservación no es el cambio de aplicación a Neon.**
Las tablas operativas `acsa_records` y `acsa_attachments` siguen con 0 filas.
No se alteró ni eliminó ningún documento Firestore. La copia local se conserva
en el área privada de trabajo y no se subió su contenido al repositorio.

## Inconsistencias previas del origen

572 metadatos de archivos declaran 578 partes; existen 562 partes.
16 archivos carecen de contenido declarado. Hay copias candidatas para 15:
coinciden nombre y tamaño y sus candidatos convergen en un único hash por archivo.
No se sustituyeron silenciosamente ni se presentan como originales comprobados.

Sin copia candidata: `17891403272281634840359240465097.jpg`,
242.900 bytes, id `1789141426963_wqzghv`.
Se necesita el original o un respaldo verificable para resolver esa ausencia.

## Bloqueos para publicación

1. Identidad de ejecución Firebase en Preview no configurada/verificada. Los
   metadatos de variables muestran DATABASE_URL y FIREBASE_PROJECT_ID, sin
   FIREBASE_SERVICE_ACCOUNT_JSON. No se verificó una identidad ADC alternativa.
2. El frontend autoriza mediante usuariosAutorizados; el backend espera token.role.
   Debe unificarse la autoridad de permisos antes de habilitar la integración.
3. Frontend todavía usa Firestore y contiene controles y código de Drive.
   Falta la conexión a Neon y la retirada funcional de Drive.
4. Faltan las operaciones de archivos y las pruebas integrales con sesión real de
   recepciones, despachos, permisos, auditoría y concurrencia.
5. No se desplegó Hosting de prueba ni se verificó la interfaz completa. Docker
   actualizado pero no construido/ejecutado en esta revisión.
6. Resolver y registrar las inconsistencias de archivos del origen.

## Acceso y producción

Vercel **sí está conectado**: lectura de proyecto, despliegues, variables por
metadatos, logs y creación de Previews funcionaron. No se identificó un permiso
Vercel faltante. La herramienta web_fetch falló; se verificó HTTP mediante una
sesión temporal de enlace compartido, sin desactivar Deployment Protection.

No se fusionó el PR, no se promovieron dominios, no se publicó Hosting y no se
escribió en la rama principal de Neon. Las credenciales locales temporales fueron
retiradas. Los enlaces de prueba tienen vencimiento limitado.
