# Entrega de reparación ACSA · 2 de noviembre de 2026

**Candidato verificado en Vercel Preview. No liberado para producción.**

El backend, la integración del cliente y los archivos funcionan en la vista previa protegida de Vercel. El cambio está en el PR #17. No se fusionó ni publicó producción.

## Evidencia

- 66 pruebas locales de backend y cliente aprobadas.
- 20 suites de regresión del repositorio aprobadas; esta cifra no incluye los emuladores de reglas.
- 39 comprobaciones contra el backend real: sesión, perfiles, recepciones, despachos, versiones, concurrencia, archivos y auditoría.
- Recepción y despacho guardados desde la interfaz; ambos confirmados en Neon con eventos de auditoría.
- Ocho Excel recuperados y descargados desde Neon con tamaño y SHA-256 coincidentes.
- 1606 documentos originales preservados y conciliados; cuatro perfiles sintéticos excluidos de la copia operativa.
- Cuatro cuentas de prueba deshabilitadas y sesiones revocadas al terminar.

## Alcance de los archivos históricos

556 archivos estaban completos en el origen. Para 15 entradas incompletas se documentó una copia candidata del mismo nombre y tamaño, con un único hash entre todos sus candidatos completos; se conserva la procedencia y el original incompleto. Una fotografía de 242900 bytes, identificador 1789141426963_wqzghv, ya no tenía contenido recuperable en el origen. No se inventó ni sustituyó.

## Pendiente que impide liberar producción

Firebase Hosting Preview fue desplegado, pero la conexión directa a la API conserva el bloqueo adicional de Vercel. La usuaria decidió mantener la protección actual. La regla propuesta de identidades Firebase y la autorización OPTIONS no se aplicaron. Esta parte no se presenta como verificada de extremo a extremo.

La carga visual mediante selector de archivos no quedó confirmada; sí se verificaron las operaciones autenticadas de archivos en el backend y sus hashes. Antes del corte definitivo se deben conciliar cambios posteriores al 2 de noviembre de 2026 a las 11:34:56 UTC y comprobar la identidad y configuración final de producción.

## Uso del paquete

La carpeta application contiene fuentes, recursos, migraciones y pruebas. Los secretos, documentos crudos de Firestore, contraseñas sintéticas y node_modules no están incluidos. El backend se instala con npm ci dentro de application/backend y se verifica con npm test. La configuración de producción se debe suministrar fuera de Git. No ejecutar una publicación de producción basándose sólo en este paquete.

La vista previa de Vercel requiere el acceso normal de Vercel y una cuenta Firebase autorizada. No se entregan enlaces con secretos para saltar protecciones.
