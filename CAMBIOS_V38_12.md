# v38.13 — Autoregistro seguro

- Se agrega Crear cuenta con nombre, correo y contraseña.
- Firebase Authentication crea la identidad del usuario.
- Una cuenta nueva no obtiene permisos de Calidad automáticamente.
- El acceso continúa sujeto a usuariosAutorizados, evitando que un registro público pueda modificar información auditable.
- Mensaje explícito de cuenta pendiente de autorización.
- No se modifican límites de PPM ni reglas Firestore.
