# Publicación protegida de ACSA

La aplicación y su API se sirven juntas en Vercel. Firebase Hosting ofrece una entrada que lleva a esa dirección protegida. No se usa una llamada entre dominios ni se amplía la protección de Vercel. Los usuarios necesitan el acceso de Vercel ya autorizado y su perfil activo de Firebase.

## Preparación

El build del backend incluye los recursos de la aplicación tanto en Preview como en producción. La interfaz usa location.origin para la API. Las direcciones únicas, de rama y de producción de Vercel se reconocen mediante variables administradas por Vercel, sin confiar en cabeceras Host enviadas por el cliente. El rol de Firebase se vuelve a comprobar por solicitud.

La entrada de Hosting se genera con:

    node backend/scripts/build-hosting-entry.mjs DIRECTORIO https://acsa-quality-hub-backend.vercel.app

Para un canal de prueba, utilizar la dirección de rama y agregar --preview. Publicar únicamente el directorio generado; no publicar fuentes del backend ni archivos de credenciales.

## Verificación de la usuaria antes de activar producción

La usuaria eligió probar el adjunto con su propia cuenta. Abrir la entrada de prueba, acceder por Vercel y Firebase, crear una recepción marcada PRUEBA PUBLICACIÓN, adjuntar un PDF de prueba y guardar. Comprobar la confirmación del servidor, abrir el registro desde Historial y descargar su evidencia. Esa confirmación está pendiente; no se presenta como realizada por la agente.

## Activación de producción

No está activada. Antes del corte: conciliar el origen posterior al snapshot, seleccionar una base definitiva sin mezclar pruebas, configurar y comprobar la identidad de Google para el entorno production, y validar el despliegue de producción preparado antes de asignar su dirección pública. La federación actualmente configurada está restringida a Preview; nunca copiar credenciales ni presumir que esa identidad sirve para production.

Los originales de Firestore permanecen archivados y los ocho Excel fueron conciliados. La fotografía histórica ausente sigue identificada, sin inventar una recuperación.
