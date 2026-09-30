# ACSA Quality Hub v38.1 — correcciones de auditoría

- Piscinas: los eventos Firestore son append-only y se crean una sola vez. Una evidencia pendiente no reescribe el evento.
- Un rechazo de sincronización no detiene los eventos siguientes ni la descarga desde otros equipos.
- Compatibilidad de lectura con evidencias históricas (`url`, `downloadURL`, `downloadUrl`, `storageUrl`).
- Calidad solo puede modificar registros propios; jefatura/administrador pueden intervenir según reglas.
- El indicador de pendientes no cuenta medios pertenecientes a otros usuarios.
- El respaldo de medios no modifica autor/fecha del registro operativo.
- No publicar reglas directamente en producción: probar primero en proyecto Firebase de pruebas/emulador.


> HISTÓRICO: sustituido por CAMBIOS_V38_2.md.
