# ACC Global Food Quality Hub v38.6 — 29-09-2026

Corrección sobre v38.5.

- Piscinas: eliminado el bloque duplicado que renderizaba dos veces los campos de RG-CL-072, RG-CL-073, RG-CL-095, RG-CL-023 y RG-CL-023a y provocaba guardados en blanco.
- RG-CL-004/PDF: agregado `assets/globalfood-logo.png`; el generador PDF usa PNG en lugar de intentar insertar el SVG como PNG.
- Inicio: se conserva camión, avión y barco, ahora como tarjetas estáticas de logística; se elimina la animación de glifos que podía dejar caracteres sueltos en pantalla.
- Caché/build: `20260929-6`.
- No se modificaron reglas Firestore ni configuración del proyecto Firebase.
- Gmail no se declara corregido en esta revisión; requiere validación OAuth real y desacoplar autorización Gmail del método de inicio de sesión si se exige soporte para usuarios email/password.
