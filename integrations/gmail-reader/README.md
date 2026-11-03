# Lector de OV y facturas de Calidad

Origen: `calidad@chilefood.com`, incluidos los reenvíos de `cparraguez@acc-globalfood.com`.
El lector se ejecuta cada cinco minutos en Google Apps Script bajo la cuenta de Calidad,
también con ACSA cerrada. Solo consulta Gmail; no modifica mensajes ni utiliza Drive
para archivos, OCR o almacenamiento. El proyecto de código de Apps Script pertenece
a la cuenta de Calidad y no se comparte públicamente.

## Configuración

1. Aplicar `backend/migrations/005_mail_reader.sql` primero en una rama de prueba,
   después en la base de producción. Conserva los permisos anteriores y permite solo
   inserciones de originales del servicio y actualización de su fila de estado.
2. Configurar `ACSA_MAIL_BRIDGE_SECRET` como secreto de Vercel. Usar un valor aleatorio
   de al menos 32 caracteres, diferente en pruebas y producción. Nunca incluirlo en Git.
3. Mantener la protección Vercel. Crear una credencial de automatización para el lector
   y guardarla exclusivamente como propiedad privada del proyecto de Apps Script.
4. Copiar `Code.gs` y `appsscript.json` al proyecto de Calidad. Establecer propiedades
   `ACSA_URL`, `ACSA_MAIL_SECRET`, `ACSA_VERCEL_BYPASS`.
   `ACSA_URL` debe ser exactamente la dirección de producción definida en el código.
5. La cuenta de Calidad debe autorizar Gmail de solo lectura, las solicitudes al backend
   y la ejecución del activador. Ejecutar `installAcsaReader` una vez. No aceptar
   permisos de envío, modificación de correo o acceso a archivos de Drive.
6. Verificar una ejecución real y el activador de cinco minutos. Confirmar en ACSA que
   la OV carga cliente, número, productos, cantidad y unidad. No crear ni liberar un
   despacho durante esta verificación. La lectura automática siempre requiere revisión.

## Integridad y límites

- Cada solicitud lleva HMAC SHA-256 del cuerpo exacto y fecha; ventana máxima: cinco minutos.
- Buzón y remitentes están restringidos en el script y en el backend.
- PDFs de hasta 3 MB y cinco páginas; diez adjuntos por ejecución. Los fallos no se
  marcan procesados: se reintentan y el estado muestra documentos pendientes.
- Texto nativo cuando existe; OCR local al backend para páginas escaneadas. El PDF
  nunca se envía a un proveedor externo de OCR.
- Mensaje y adjunto determinan un identificador estable. Reintentos conservan un único
  original y evento de auditoría; un contenido diferente para el mismo origen se rechaza.
- Original, partes binarias, metadatos y auditoría se guardan en una transacción.
- Los originales entrantes no admiten actualización con el rol de la aplicación.
- El selector muestra treinta días; esto no borra los originales más antiguos de Neon.
  El plazo mínimo acordado es 48 meses, pendiente de cerrar el respaldo y restauración.

## Operación y revocación

Un latido actualiza `systemStatus/mailBridge` después de cada lectura del buzón,
incluso si no hay mensajes nuevos. Un fallo del lector deja de actualizarlo y ACSA
muestra la antigüedad. Revisar ejecuciones fallidas en Apps Script.

Para detener el lector, desactivar su activador y revocar su credencial de automatización.
Rotar después el secreto HMAC en Vercel y Apps Script. No borrar originales ni auditoría.

## Evidencia de desarrollo

La OV real `SM-000003580.pdf`, de una página escaneada, se probó en una rama aislada:
lectura OCR, cantidad `45,00`, unidad `CSC`, descripción en dos líneas, cliente y fecha.
El PDF recuperado coincide byte por byte; el reintento conserva un original y un evento.
Los documentos comerciales y sus textos no se incluyen como fixtures en el repositorio.
La revisión npm de dependencias de producción terminó con cero vulnerabilidades conocidas.
