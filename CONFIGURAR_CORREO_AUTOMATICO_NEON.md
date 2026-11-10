# Correo automático de OV y facturas → Quality Hub (versión Neon, 09-11-2026)

**Por qué dejó de funcionar:** el script de Google escribía directo en Firestore. Al migrar los datos a Neon esa vía se cerró y el script quedó retirado; desde entonces nada llenaba la bandeja de OV y facturas.

**Cómo funciona ahora:** Outlook (reenvío) → buzón Google de Calidad → script de Google → **servidor Quality Hub** (`/api/mail/bridge`, con clave secreta) → Neon → Despachos. **Desde el 10-11-2026 el PDF original se guarda en el servidor (Neon)**, junto a su registro, verificado por huella SHA-256; ya no se usa la carpeta de Drive ni hay que compartirla. En Despachos, cada OV/factura tiene «Ver PDF original».

## Activación (una sola vez)

1. **Crear la clave secreta** (mínimo 32 caracteres, por ejemplo una frase larga sin espacios o una contraseña generada). No la envíe por chat ni correo.
2. **Vercel** → proyecto `acsa-quality-hub-backend` → Settings → Environment Variables → `MAIL_BRIDGE_SECRET` = la clave, marcar *Production* → guardar. Luego desplegar el servidor desde `main`.
3. **Script de Google** (el mismo proyecto del buzón de Calidad) → reemplazar el código por el de `CORREO_AUTOMATICO_APPS_SCRIPT.gs`.
4. En el script: **Configuración del proyecto → Propiedades del script** → agregar `MAIL_BRIDGE_SECRET` con la **misma** clave.
5. Ejecutar `probarSinGuardar()` y revisar el registro: debe listar los correos que procesaría, sin errores de «Servidor Quality Hub».
6. Ejecutar `syncMail()` una vez a mano. En la app, Despachos → «OV desde correo» debe mostrar las OV.
7. Ejecutar `installTrigger()` para que revise el buzón automáticamente.

## Seguridad

- La clave vive solo en Vercel y en las Propiedades del script; nunca en el código.
- El servidor solo permite al script crear, leer, actualizar y buscar en `mailInbox`, `mailProcessing` y el estado `systemStatus/mailBridge`. No puede tocar registros, usuarios ni auditoría.
- El original se sube en bloques de 256 KB (máx. 20 MB) y el servidor comprueba la huella antes de darlo por completo. Solo se aceptan enlaces de Google Drive (registros antiguos), textos de hasta 20.000 caracteres y campos simples.
- Remitentes autorizados y verificación DKIM/DMARC se mantienen como antes.
- La OV leída nunca se usa sin que la control de calidad confirme el número.

## Si la primera sincronización falla con «row-level security»
Ejecutar `backend/migrations/005_mail_bridge_policies.sql` en Neon → SQL Editor (usuario dueño). Es idempotente y solo habilita al servidor a escribir mailInbox, mailProcessing y systemStatus.
