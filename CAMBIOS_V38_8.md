# v38.8 — corrección de hallazgos de auditoría

- Se verificó que `firestore.rules` ya aplica lista blanca, roles, propiedad de registros, evidencia append-only y cierre por defecto. No se impuso el rango incorrecto PPM 0–10.
- La evidencia continúa en Google Drive institucional + índice `qualityEvidence`; Firebase Storage no forma parte del flujo operativo.
- Se añadió reintento automático con backoff exponencial (2, 4, 8, 16, 32 y máximo 60 s) a la cola general de Firebase y a la sincronización de Piscinas.
- Se añadieron restricciones y validación de rangos en los registros digitales de Piscinas: pH 0–14; porcentajes y Brix 0–100; mediciones PPM no negativas sin tope artificial de 10 ppm.
- Se mantiene validación previa al guardado y funcionamiento offline.
- `app.js` sigue siendo una deuda técnica de modularización; no se realizó una refactorización riesgosa antes de la demostración.
- No se desplegaron reglas ni se modificó el proyecto Firebase.
- Build/cache: 20260929-8.
