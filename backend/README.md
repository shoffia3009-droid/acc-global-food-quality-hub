# ACC Global Food Quality Hub backend

La aplicación y la API se sirven en el mismo origen de Vercel. Firebase Hosting mantiene la entrada al dominio protegido. Firebase Authentication verifica la identidad; cada solicitud vuelve a consultar el perfil activo y el rol de usuariosAutorizados. Los roles enviados por el navegador o por claims adicionales no autorizan operaciones.

Los nuevos perfiles se crean como Consulta inactiva y requieren aprobación administrativa. No existe autoactivación al reintentar. firestore.neon.rules y firebase.neon.json son la configuración del corte: Firestore conserva solamente el control de acceso de la aplicación y bloquea las lecturas y escrituras operativas de clientes antiguos. El contenido histórico permanece conservado; las herramientas administrativas autenticadas no dependen de reglas de cliente.

La API de Neon comprueba permisos por colección, versión esperada, estado del registro y metadatos de autor. Los cambios y su auditoría se guardan en una transacción. La inicialización de adjuntos también guarda archivo y evento de auditoría de forma atómica. Los archivos se verifican por longitud y SHA-256 antes de confirmar y al descargar. Los archivos nuevos no usan Drive ni Firebase Storage. Las referencias históricas se conservan como procedencia, sin reutilizar puentes retirados.

## Verificación

Desde backend: npm ci --ignore-scripts, npm test, npm run check y npm audit. Las pruebas de reglas requieren Java y Firebase CLI: npm run test:control-rules. El workflow acsa-backend-check ejecuta los controles y el emulador aislado demo-acsa-control. Las pruebas de interfaz usan identidades sintéticas y datos de prueba identificados, separados de la base operativa.

## Publicación

Verificar el commit exacto y el entorno antes de desplegar. Producción y Preview usan federación de identidad de Vercel a Google con sujetos restringidos; no hay una clave privada de servicio en el repositorio. La conexión de producción conserva su rol limitado y los datos operativos vigentes. No restaurar una copia del Preview sobre producción. Publicar reglas con firebase.neon.json; la entrada de Hosting se genera con backend/scripts/build-hosting-entry.mjs y contiene únicamente tres archivos estáticos.

## Integridad histórica conocida

Se conservan los 1606 documentos originales. La conciliación del 5 de noviembre de 2026 no encontró cambios ni eliminaciones del origen; las altas posteriores hasta ese control eran perfiles sintéticos de pruebas. De 572 archivos históricos, 556 reconstruyen su longitud declarada y 15 recuperaciones coinciden con su SHA-256. El metadato qualityFiles/1789141426963_wqzghv ya carecía de contenido en Firestore y no tiene referencias operativas activas: una imagen de 242900 bytes sigue sin recuperarse. Su estado se documenta en auditorias/historical-source-gap.json. No se inventa el archivo ni se declara una recuperación total.
