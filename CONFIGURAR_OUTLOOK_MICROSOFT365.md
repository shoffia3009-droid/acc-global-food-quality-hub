# Conexión directa con Outlook (Microsoft 365) — activación única

**Qué hace:** el servidor de Quality Hub lee el buzón de Calidad con permiso de **solo lectura**. Toma solo los correos con adjunto PDF/Excel de los remitentes autorizados (Muriel Farías, Cristian Alvarado, M. Díaz, F. Lehuede), guarda el original en Neon y la OV/factura aparece en Despachos. No puede enviar, mover ni borrar correos. Reemplaza al reenvío a Gmail y al script de Google.

## 1. Registrar la aplicación en Microsoft (10 minutos, una sola vez)
Con la cuenta laboral (cparraguez@acc-globalfood.com) en https://entra.microsoft.com:
1. **Aplicaciones → Registros de aplicaciones → Nuevo registro**.
   - Nombre: `ACC Quality Hub – Correo`
   - Tipos de cuenta: **Solo cuentas de este directorio organizativo**
   - URI de redirección: **Web** → `https://acsa-quality-hub-backend.vercel.app/api/outlook/callback`
   - **Registrar**.
2. En **Información general**, copie el **Id. de aplicación (cliente)** y el **Id. de directorio (inquilino)**.
3. **Certificados y secretos → Nuevo secreto de cliente** → descripción `Quality Hub`, vence en 24 meses → copie el **Valor** (se muestra una sola vez; no lo envíe por chat ni correo).
4. **Permisos de API → Agregar un permiso → Microsoft Graph → Permisos delegados**: `Mail.Read`, `User.Read`, `offline_access` → **Agregar permisos**.
   - Si aparece «Se requiere consentimiento del administrador», pídale al encargado de TI que apriete **Conceder consentimiento de administrador** (o que haga estos pasos).

Si la opción «Nuevo registro» no está disponible, la empresa lo tiene restringido: el encargado de TI puede hacer los pasos 1–4 con este mismo documento.

## 2. Guardar los datos en Vercel
Proyecto `acsa-quality-hub-backend` → Settings → Environment Variables (Production):
- `MS_CLIENT_ID` = Id. de aplicación (cliente)
- `MS_TENANT_ID` = Id. de directorio (inquilino)
- `MS_CLIENT_SECRET` = Valor del secreto (marcar **Sensitive**)
- Opcional: `CRON_SECRET` = frase larga (activa además una revisión diaria automática aunque nadie abra la app)

Luego volver a publicar el servidor.

## 3. Conectar
En la app: **Despachos → Correo Outlook · Microsoft 365 → Conectar Outlook** → entrar con la cuenta del buzón de Calidad → aceptar. La app vuelve sola y muestra «Conectado a … · solo lectura».

## Funcionamiento diario
- Cada vez que Calidad abre Despachos, el servidor revisa el correo (como máximo cada 3 minutos) y con «Revisar correo ahora» se fuerza la revisión.
- Lo pendiente se retoma en la siguiente revisión (no se pierde ni se duplica: cada original se identifica por su huella SHA-256).
- Si Microsoft retira el permiso (cambio de contraseña, vencimiento del secreto), Despachos muestra «Reconectar Outlook».

## Seguridad
- Permiso delegado de **solo lectura** (`Mail.Read`); nada de envío ni borrado.
- El token de Microsoft se guarda **cifrado** (AES-256-GCM) con una clave derivada del secreto de la app, que solo existe en el servidor; nunca llega al navegador.
- El regreso desde Microsoft va firmado y vence a los 10 minutos.
- Solo se guardan adjuntos de los remitentes autorizados; el resto del buzón no se lee.
- Cuando esto funcione, el script de Google (Apps Script) puede apagarse: borrar su activador en «Activadores».
