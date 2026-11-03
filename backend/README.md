# Backend ACSA: estado verificado en Preview

Node 24, Firebase Authentication y Neon PostgreSQL. La aplicación usa /api/data y /api/files; Firebase conserva la identidad y los perfiles de acceso. Cada solicitud verifica el token con revocación y lee el perfil vigente de usuariosAutorizados. No se confía en un rol enviado por el navegador.

Los registros se guardan en transacciones con versión esperada, respuesta idempotente y auditoría del servidor. Calidad puede editar registros compartidos abiertos según las reglas de negocio; Consulta sólo lee y conserva su borrador privado. Los registros cerrados, inspecciones AQL finales y eventos de auditoría no admiten reemplazos por la aplicación.

Los archivos se transfieren en partes de 256 KiB; el servidor comprueba tamaño y SHA-256 antes de confirmar. Se conservan localmente los adjuntos pendientes. La aplicación no usa Drive, Firebase Storage ni Supabase para sus nuevos archivos. Las referencias históricas externas permanecen únicamente como procedencia archivada.

## Comprobaciones

`npm ci`, `npm test` y `npm run check`. La suite local contiene 66 pruebas; las pruebas remotas documentadas usan cuentas sintéticas ya deshabilitadas. El análisis de dependencias del backend obtuvo cero avisos conocidos en la consulta realizada.

## Entornos y credenciales

No se incluyen secretos. DATABASE_URL debe pertenecer a un rol limitado, nunca al dueño de esquemas o archivos originales. Las migraciones 003 y 004 describen el esquema operativo y los permisos de la rama de prueba. Los eventos son de sólo inserción para el rol de la aplicación y las políticas impiden reescribir auditoría, catálogos y manifiestos inmutables.

Preview usa federación de identidad Vercel → Google, con un sujeto restringido al proyecto acsa-quality-hub-backend y al entorno preview. La cuenta de servicio sólo tiene lectura de perfiles y verificación de usuarios. No hay una clave privada de servicio almacenada en Vercel. La identidad de producción debe configurarse y validarse por separado antes de cualquier publicación.

El proyecto mantiene su protección adicional de Vercel. La conexión directa desde Firebase Hosting Preview queda pendiente: se propuso aceptar tokens Firebase de identidades concretas sólo para Preview y permitir las comprobaciones OPTIONS; la usuaria eligió conservar la protección actual. Ese cambio no se aplicó. No se debe etiquetar Hosting como probado de extremo a extremo.

## Migración

Aplicar los esquemas 001/002 del directorio raíz migrations y 003 del backend en una rama aislada. Los importadores verifican manifiestos y hashes, y rechazan sustituir ediciones existentes. El archivo original de Firestore se conserva tipado y separado de los documentos operativos.

Se conciliaron 1606 documentos originales; cuatro perfiles sintéticos se excluyeron de la copia operativa. Ocho Excel externos se recuperaron y verificaron contra sus copias en Neon. De los archivos históricos, 556 estaban completos; 15 tienen una recuperación documentada mediante duplicados cuyos candidatos completos comparten hash. Una fotografía ya carecía de contenido en el origen; no se inventó ni sustituyó.

## Publicación

El PR permanece como candidato. No fusionar ni publicar producción hasta cerrar la conexión de Hosting, conciliar los cambios posteriores al corte del origen y validar la configuración definitiva de producción. Los registros sintéticos permanecen identificados en la rama de prueba para conservar la evidencia de auditoría.
